# 대시보드 기능 구현 계획

## 개요

대시보드 페이지는 로그인한 사용자의 정보를 표시하고, 닉네임 변경 및 로그아웃 기능을 제공합니다. 인증이 필요한 첫 번째 페이지로, 채팅방 목록으로 이동하는 진입점 역할도 합니다.

### 구현 모듈 목록

| 모듈 이름 | 위치 | 설명 |
|----------|------|------|
| **Backend - User API Error Codes** | `src/features/user/backend/error.ts` | 사용자 관련 에러 코드 정의 |
| **Backend - User API Schema** | `src/features/user/backend/schema.ts` | 사용자 정보 조회 및 닉네임 변경 스키마 |
| **Backend - User API Service** | `src/features/user/backend/service.ts` | 사용자 정보 조회, 닉네임 변경 비즈니스 로직 |
| **Backend - User API Route** | `src/features/user/backend/route.ts` | Hono 라우터 (`GET /api/users/me`, `PATCH /api/users/me/nickname`) |
| **Backend - Auth Middleware** | `src/backend/middleware/auth.ts` | JWT 토큰 검증 미들웨어 (공통 모듈) |
| **Frontend - User DTO** | `src/features/user/lib/dto.ts` | 클라이언트용 스키마 재노출 |
| **Frontend - useCurrentUser Hook** | `src/features/user/hooks/useCurrentUser.ts` | 현재 사용자 정보 조회 React Query 훅 |
| **Frontend - useUpdateNickname Hook** | `src/features/user/hooks/useUpdateNickname.ts` | 닉네임 변경 React Query mutation |
| **Frontend - useLogout Hook** | `src/features/user/hooks/useLogout.ts` | 로그아웃 처리 훅 |
| **Frontend - UserInfoCard Component** | `src/features/user/components/user-info-card.tsx` | 사용자 정보 표시 카드 |
| **Frontend - NicknameUpdateForm Component** | `src/features/user/components/nickname-update-form.tsx` | 닉네임 변경 폼 |
| **Frontend - Dashboard Page** | `src/app/dashboard/page.tsx` | 대시보드 페이지 |
| **Shared - Auth Guard Component** | `src/components/auth/auth-guard.tsx` | 인증 체크 및 리디렉션 컴포넌트 (재사용 가능) |

---

## 다이어그램

### 모듈 간 관계도

```mermaid
graph TB
    subgraph Frontend
        A[dashboard/page.tsx] --> B[AuthGuard]
        A --> C[UserInfoCard]
        A --> D[NicknameUpdateForm]
        A --> E[LogoutButton]

        C --> F[useCurrentUser]
        D --> G[useUpdateNickname]
        E --> H[useLogout]

        F --> I[API Client]
        G --> I
        H --> J[useAuthStore]
        J --> I
    end

    subgraph Backend
        I --> K[Auth Middleware]
        K --> L[GET /api/users/me]
        K --> M[PATCH /api/users/me/nickname]

        L --> N[User Service]
        M --> N

        N --> O[(users table)]
    end

    subgraph Shared
        B --> J
        K --> P[jwt.ts]
    end
```

### 닉네임 변경 플로우

```mermaid
sequenceDiagram
    participant U as User
    participant F as NicknameForm
    participant H as useUpdateNickname
    participant A as API Client
    participant M as Auth Middleware
    participant R as User Route
    participant S as User Service
    participant DB as Supabase
    participant ST as AuthStore

    U->>F: 새 닉네임 입력 후 저장 클릭
    F->>H: mutate({ nickname })
    H->>A: PATCH /api/users/me/nickname
    A->>M: Request with JWT token
    M->>M: verifyToken(token)
    alt Invalid token
        M-->>A: 401 Unauthorized
        A-->>H: Error
        H->>U: 로그인 페이지로 리디렉션
    else Valid token
        M->>R: Request with user info
        R->>S: updateNickname(userId, nickname)
        S->>S: Check if same as current
        alt Same as current
            S-->>R: failure (NICKNAME_UNCHANGED)
        else Different
            S->>DB: SELECT nickname WHERE nickname=? AND user_id!=?
            DB-->>S: Result
            alt Duplicate
                S-->>R: failure (NICKNAME_ALREADY_EXISTS)
            else Available
                S->>DB: UPDATE users SET nickname=?, updated_at=NOW()
                DB-->>S: Updated user
                S-->>R: success({ nickname, updated_at })
            end
        end
        R-->>A: Response
        A-->>H: Response
        alt Success
            H->>ST: Update user.nickname in store
            H->>F: onSuccess callback
            F->>U: 성공 메시지 표시
        else Failure
            H->>F: Error message
            F->>U: 에러 표시
        end
    end
```

### 로그아웃 플로우

```mermaid
sequenceDiagram
    participant U as User
    participant B as LogoutButton
    participant H as useLogout
    participant ST as AuthStore
    participant R as Router

    U->>B: 로그아웃 버튼 클릭
    B->>H: logout()
    H->>ST: clearAuth()
    ST->>ST: localStorage 초기화
    H->>R: router.push('/login')
    R->>U: 로그인 페이지로 이동
```

---

## Implementation Plan

### 1. Backend - Auth Middleware (`src/backend/middleware/auth.ts`)

**목적**: JWT 토큰 검증 및 사용자 정보 추출 (공통 모듈)

**구현 내용**:
```typescript
import type { Context, Next } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { verifyToken } from '@/lib/auth/jwt';

export const requireAuth = () => {
  return async (c: Context<AppEnv>, next: Next) => {
    const authHeader = c.req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다.' } },
        401
      );
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);

    if (!payload) {
      return c.json(
        { error: { code: 'INVALID_TOKEN', message: '유효하지 않은 토큰입니다.' } },
        401
      );
    }

    // Context에 사용자 정보 저장
    c.set('userId', payload.user_id);
    c.set('userEmail', payload.email);
    c.set('userNickname', payload.nickname);

    await next();
  };
};
```

**Unit Tests**:
```typescript
describe('requireAuth middleware', () => {
  it('should reject request without Authorization header', async () => {
    const response = await requireAuth()(mockContext, mockNext);
    expect(response.status).toBe(401);
  });

  it('should reject request with invalid token format', async () => {
    mockContext.req.header = () => 'InvalidFormat';
    const response = await requireAuth()(mockContext, mockNext);
    expect(response.status).toBe(401);
  });

  it('should reject request with expired token', async () => {
    const expiredToken = generateExpiredToken();
    mockContext.req.header = () => `Bearer ${expiredToken}`;
    const response = await requireAuth()(mockContext, mockNext);
    expect(response.status).toBe(401);
  });

  it('should allow request with valid token', async () => {
    const validToken = generateValidToken({ user_id: '123', email: 'test@example.com' });
    mockContext.req.header = () => `Bearer ${validToken}`;
    await requireAuth()(mockContext, mockNext);
    expect(mockContext.get('userId')).toBe('123');
    expect(mockNext).toHaveBeenCalled();
  });
});
```

**QA Sheet**:
- [ ] Authorization 헤더가 없을 때 401 반환하는가?
- [ ] Bearer 형식이 아닐 때 401 반환하는가?
- [ ] 만료된 토큰일 때 401 반환하는가?
- [ ] 유효한 토큰일 때 사용자 정보를 context에 저장하는가?
- [ ] next()가 호출되는가?

---

### 2. Backend - User Error Codes (`src/features/user/backend/error.ts`)

**목적**: 사용자 관련 에러 코드 정의

**구현 내용**:
```typescript
export const userErrorCodes = {
  validationError: 'USER_VALIDATION_ERROR',
  userNotFound: 'USER_NOT_FOUND',
  nicknameAlreadyExists: 'NICKNAME_ALREADY_EXISTS',
  nicknameUnchanged: 'NICKNAME_UNCHANGED',
  databaseError: 'USER_DATABASE_ERROR',
  unauthorized: 'UNAUTHORIZED',
} as const;

export type UserErrorCode = (typeof userErrorCodes)[keyof typeof userErrorCodes];
```

**QA Sheet**:
- [ ] 모든 에러 코드가 const assertion으로 정의되어 있는가?
- [ ] TypeScript 타입 추론이 올바르게 작동하는가?

---

### 3. Backend - User Schema (`src/features/user/backend/schema.ts`)

**목적**: 사용자 정보 조회 및 닉네임 변경 스키마

**구현 내용**:
```typescript
import { z } from 'zod';

// 사용자 정보 응답
export const UserMeResponseSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  nickname: z.string(),
  phone_number: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UserMeResponse = z.infer<typeof UserMeResponseSchema>;

// 닉네임 변경 요청
export const UpdateNicknameRequestSchema = z.object({
  nickname: z
    .string()
    .min(2, { message: '닉네임은 최소 2자 이상이어야 합니다.' })
    .max(50, { message: '닉네임은 최대 50자까지 가능합니다.' }),
});

export type UpdateNicknameRequest = z.infer<typeof UpdateNicknameRequestSchema>;

// 닉네임 변경 응답
export const UpdateNicknameResponseSchema = z.object({
  nickname: z.string(),
  updated_at: z.string(),
});

export type UpdateNicknameResponse = z.infer<typeof UpdateNicknameResponseSchema>;
```

**Unit Tests**:
```typescript
describe('UpdateNicknameRequestSchema', () => {
  it('should validate correct nickname', () => {
    const data = { nickname: 'newNickname' };
    expect(() => UpdateNicknameRequestSchema.parse(data)).not.toThrow();
  });

  it('should reject nickname shorter than 2 characters', () => {
    const data = { nickname: 'a' };
    expect(() => UpdateNicknameRequestSchema.parse(data)).toThrow();
  });

  it('should reject nickname longer than 50 characters', () => {
    const data = { nickname: 'a'.repeat(51) };
    expect(() => UpdateNicknameRequestSchema.parse(data)).toThrow();
  });
});
```

**QA Sheet**:
- [ ] 모든 필수 필드가 정의되어 있는가?
- [ ] 에러 메시지가 한국어로 작성되어 있는가?
- [ ] TypeScript 타입이 올바르게 추론되는가?

---

### 4. Backend - User Service (`src/features/user/backend/service.ts`)

**목적**: 사용자 정보 조회 및 닉네임 변경 비즈니스 로직

**구현 내용**:
```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { userErrorCodes, type UserErrorCode } from './error';
import type { UserMeResponse, UpdateNicknameRequest, UpdateNicknameResponse } from './schema';

const USERS_TABLE = 'users';

/**
 * 현재 사용자 정보 조회
 */
export const getCurrentUser = async (
  client: SupabaseClient,
  userId: string
): Promise<HandlerResult<UserMeResponse, UserErrorCode, unknown>> => {
  const { data: user, error } = await client
    .from(USERS_TABLE)
    .select('user_id, email, nickname, phone_number, created_at, updated_at')
    .eq('user_id', userId)
    .single();

  if (error || !user) {
    return failure(
      404,
      userErrorCodes.userNotFound,
      '사용자를 찾을 수 없습니다.',
      error
    );
  }

  return success(user as UserMeResponse, 200);
};

/**
 * 닉네임 변경
 */
export const updateNickname = async (
  client: SupabaseClient,
  userId: string,
  request: UpdateNicknameRequest
): Promise<HandlerResult<UpdateNicknameResponse, UserErrorCode, unknown>> => {
  const { nickname } = request;

  // 1. 현재 사용자 정보 조회
  const currentUserResult = await getCurrentUser(client, userId);
  if (!currentUserResult.ok) {
    return currentUserResult as any;
  }

  const currentUser = currentUserResult.data;

  // 2. 현재 닉네임과 동일한지 확인
  if (currentUser.nickname === nickname) {
    return failure(
      400,
      userErrorCodes.nicknameUnchanged,
      '현재 닉네임과 동일합니다. 다른 닉네임을 입력해주세요.'
    );
  }

  // 3. 닉네임 중복 확인 (다른 사용자)
  const { data: existingUser, error: checkError } = await client
    .from(USERS_TABLE)
    .select('nickname')
    .eq('nickname', nickname)
    .neq('user_id', userId)
    .maybeSingle();

  if (checkError) {
    return failure(
      500,
      userErrorCodes.databaseError,
      '닉네임 확인 중 오류가 발생했습니다.',
      checkError
    );
  }

  if (existingUser) {
    return failure(
      409,
      userErrorCodes.nicknameAlreadyExists,
      '이미 사용 중인 닉네임입니다.'
    );
  }

  // 4. 닉네임 업데이트
  const { data: updatedUser, error: updateError } = await client
    .from(USERS_TABLE)
    .update({ nickname, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select('nickname, updated_at')
    .single();

  if (updateError || !updatedUser) {
    return failure(
      500,
      userErrorCodes.databaseError,
      '닉네임 변경 중 오류가 발생했습니다.',
      updateError
    );
  }

  return success(updatedUser as UpdateNicknameResponse, 200);
};
```

**Unit Tests**:
```typescript
describe('getCurrentUser', () => {
  it('should return user info for valid user ID', async () => {
    const result = await getCurrentUser(mockSupabase, 'valid-user-id');
    expect(result.ok).toBe(true);
    expect(result.data.user_id).toBe('valid-user-id');
  });

  it('should return error for non-existent user', async () => {
    const result = await getCurrentUser(mockSupabase, 'invalid-user-id');
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(userErrorCodes.userNotFound);
  });
});

describe('updateNickname', () => {
  it('should update nickname successfully', async () => {
    const result = await updateNickname(mockSupabase, 'user-id', { nickname: 'newNick' });
    expect(result.ok).toBe(true);
    expect(result.data.nickname).toBe('newNick');
  });

  it('should reject if nickname is same as current', async () => {
    const result = await updateNickname(mockSupabase, 'user-id', { nickname: 'currentNick' });
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(userErrorCodes.nicknameUnchanged);
  });

  it('should reject if nickname is already taken', async () => {
    const result = await updateNickname(mockSupabase, 'user-id', { nickname: 'takenNick' });
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(userErrorCodes.nicknameAlreadyExists);
  });
});
```

**QA Sheet**:
- [ ] 사용자 정보 조회가 올바르게 작동하는가?
- [ ] 현재 닉네임과 동일한 닉네임 입력 시 에러를 반환하는가?
- [ ] 다른 사용자가 사용 중인 닉네임 입력 시 에러를 반환하는가?
- [ ] 닉네임 업데이트가 정상적으로 수행되는가?
- [ ] updated_at이 자동으로 업데이트되는가?

---

### 5. Backend - User Route (`src/features/user/backend/route.ts`)

**목적**: Hono 라우터 정의

**구현 내용**:
```typescript
import type { Hono } from 'hono';
import { getSupabase, getLogger, type AppEnv } from '@/backend/hono/context';
import { requireAuth } from '@/backend/middleware/auth';
import { UpdateNicknameRequestSchema } from './schema';
import { getCurrentUser, updateNickname } from './service';
import { respond, failure } from '@/backend/http/response';
import { userErrorCodes } from './error';

export const registerUserRoutes = (app: Hono<AppEnv>) => {
  // GET /api/users/me - 현재 사용자 정보 조회
  app.get('/users/me', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const userId = c.get('userId');

    const result = await getCurrentUser(supabase, userId);
    return respond(c, result);
  });

  // PATCH /api/users/me/nickname - 닉네임 변경
  app.patch('/users/me/nickname', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId');

    const body = await c.req.json();
    const parseResult = UpdateNicknameRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Nickname update validation failed', parseResult.error);
      return respond(
        c,
        failure(
          400,
          userErrorCodes.validationError,
          '입력된 정보가 올바르지 않습니다.',
          parseResult.error.errors
        )
      );
    }

    const result = await updateNickname(supabase, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Nickname update failed', result);
    } else {
      logger.info('Nickname updated', { userId, newNickname: result.data.nickname });
    }

    return respond(c, result);
  });
};
```

**QA Sheet**:
- [ ] requireAuth 미들웨어가 적용되어 있는가?
- [ ] 요청 검증이 올바르게 수행되는가?
- [ ] 성공 시 200 상태 코드를 반환하는가?
- [ ] 실패 시 적절한 HTTP 상태 코드를 반환하는가? (400, 401, 404, 409, 500)
- [ ] 로거가 적절히 사용되고 있는가?

---

### 6. Frontend - User DTO (`src/features/user/lib/dto.ts`)

**목적**: 클라이언트용 스키마 재노출

**구현 내용**:
```typescript
export {
  UserMeResponseSchema,
  UpdateNicknameRequestSchema,
  UpdateNicknameResponseSchema,
  type UserMeResponse,
  type UpdateNicknameRequest,
  type UpdateNicknameResponse,
} from '../backend/schema';
```

**QA Sheet**:
- [ ] 모든 필요한 타입이 재노출되어 있는가?

---

### 7. Frontend - useCurrentUser Hook (`src/features/user/hooks/useCurrentUser.ts`)

**목적**: 현재 사용자 정보 조회 React Query 훅

**구현 내용**:
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import type { UserMeResponse } from '../lib/dto';

export const useCurrentUser = () => {
  const { token, isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: async () => {
      const response = await apiClient.get<{
        success: boolean;
        data: UserMeResponse;
      }>('/api/users/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data.data;
    },
    enabled: isAuthenticated && !!token,
    staleTime: 5 * 60 * 1000, // 5분
    retry: 1,
  });
};
```

**QA Sheet**:
- [ ] Authorization 헤더가 올바르게 설정되는가?
- [ ] 로그인 상태일 때만 쿼리가 실행되는가?
- [ ] staleTime이 적절히 설정되어 있는가?
- [ ] 에러 처리가 적절한가?

---

### 8. Frontend - useUpdateNickname Hook (`src/features/user/hooks/useUpdateNickname.ts`)

**목적**: 닉네임 변경 React Query mutation

**구현 내용**:
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { UpdateNicknameRequestSchema, type UpdateNicknameRequest, type UpdateNicknameResponse } from '../lib/dto';

export const useUpdateNickname = () => {
  const queryClient = useQueryClient();
  const { token, user, setAuth } = useAuthStore();

  return useMutation({
    mutationFn: async (request: UpdateNicknameRequest) => {
      UpdateNicknameRequestSchema.parse(request);

      const response = await apiClient.patch<{
        success: boolean;
        data: UpdateNicknameResponse;
      }>('/api/users/me/nickname', request, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data.data;
    },
    onSuccess: (data) => {
      // 1. React Query 캐시 업데이트
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });

      // 2. Zustand 스토어 업데이트
      if (user && token) {
        setAuth(
          {
            ...user,
            nickname: data.nickname,
          },
          token
        );
      }
    },
  });
};
```

**QA Sheet**:
- [ ] Authorization 헤더가 올바르게 설정되는가?
- [ ] 성공 시 React Query 캐시가 무효화되는가?
- [ ] 성공 시 Zustand 스토어가 업데이트되는가?
- [ ] 클라이언트 측 검증이 수행되는가?

---

### 9. Frontend - useLogout Hook (`src/features/user/hooks/useLogout.ts`)

**목적**: 로그아웃 처리 훅

**구현 내용**:
```typescript
'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { useQueryClient } from '@tanstack/react-query';

export const useLogout = () => {
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const queryClient = useQueryClient();

  const logout = () => {
    // 1. Zustand 스토어 초기화 (localStorage도 자동 초기화)
    clearAuth();

    // 2. React Query 캐시 초기화
    queryClient.clear();

    // 3. 로그인 페이지로 리디렉션
    router.push('/login');
  };

  return { logout };
};
```

**QA Sheet**:
- [ ] clearAuth가 호출되어 localStorage가 초기화되는가?
- [ ] React Query 캐시가 초기화되는가?
- [ ] 로그인 페이지로 리디렉션되는가?

---

### 10. Frontend - UserInfoCard Component (`src/features/user/components/user-info-card.tsx`)

**목적**: 사용자 정보 표시 카드

**구현 내용**:
```typescript
'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import type { UserMeResponse } from '../lib/dto';
import { format } from 'date-fns';

interface UserInfoCardProps {
  user: UserMeResponse;
}

export function UserInfoCard({ user }: UserInfoCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>내 정보</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-gray-500">이메일</p>
          <p className="font-medium">{user.email}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">닉네임</p>
          <p className="font-medium">{user.nickname}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">전화번호</p>
          <p className="font-medium">{user.phone_number}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">가입일</p>
          <p className="font-medium">
            {format(new Date(user.created_at), 'yyyy년 MM월 dd일')}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
```

**QA Sheet**:
- [ ] 모든 사용자 정보가 표시되는가?
- [ ] 날짜가 올바른 형식으로 표시되는가?
- [ ] 반응형 디자인이 적용되어 있는가?

---

### 11. Frontend - NicknameUpdateForm Component (`src/features/user/components/nickname-update-form.tsx`)

**목적**: 닉네임 변경 폼

**구현 내용**:
```typescript
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useUpdateNickname } from '../hooks/useUpdateNickname';
import { UpdateNicknameRequestSchema, type UpdateNicknameRequest } from '../lib/dto';
import { useState } from 'react';

export function NicknameUpdateForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UpdateNicknameRequest>({
    resolver: zodResolver(UpdateNicknameRequestSchema),
  });

  const { mutate: updateNickname, isPending, error } = useUpdateNickname();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const onSubmit = (data: UpdateNicknameRequest) => {
    setSuccessMessage(null);
    updateNickname(data, {
      onSuccess: () => {
        setSuccessMessage('닉네임이 변경되었습니다.');
        reset();
      },
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>닉네임 변경</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nickname">새 닉네임</Label>
            <Input
              id="nickname"
              type="text"
              placeholder="2~50자 닉네임"
              {...register('nickname')}
              className={errors.nickname ? 'border-red-500' : ''}
              disabled={isPending}
            />
            {errors.nickname && (
              <p className="text-sm text-red-500">{errors.nickname.message}</p>
            )}
          </div>

          {error && (
            <p className="text-sm text-red-500">
              {error.response?.data?.error?.message || '닉네임 변경에 실패했습니다.'}
            </p>
          )}

          {successMessage && (
            <p className="text-sm text-green-500">{successMessage}</p>
          )}

          <Button type="submit" disabled={isPending}>
            {isPending ? '변경 중...' : '저장'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
```

**QA Sheet**:
- [ ] 폼 검증이 올바르게 작동하는가?
- [ ] 제출 중 버튼이 비활성화되는가?
- [ ] 성공 메시지가 표시되는가?
- [ ] 에러 메시지가 표시되는가?
- [ ] 성공 후 입력 필드가 초기화되는가?

---

### 12. Shared - AuthGuard Component (`src/components/auth/auth-guard.tsx`)

**목적**: 인증 체크 및 리디렉션 (재사용 가능)

**구현 내용**:
```typescript
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push('/login');
    }
  }, [isAuthenticated, token, router]);

  if (!isAuthenticated || !token) {
    return null;
  }

  return <>{children}</>;
}
```

**QA Sheet**:
- [ ] 미인증 사용자가 로그인 페이지로 리디렉션되는가?
- [ ] 인증된 사용자는 children이 렌더링되는가?
- [ ] 로딩 중 깜박임이 없는가?

---

### 13. Frontend - Dashboard Page (`src/app/dashboard/page.tsx`)

**목적**: 대시보드 페이지

**구현 내용**:
```typescript
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { AuthGuard } from '@/components/auth/auth-guard';
import { UserInfoCard } from '@/features/user/components/user-info-card';
import { NicknameUpdateForm } from '@/features/user/components/nickname-update-form';
import { useCurrentUser } from '@/features/user/hooks/useCurrentUser';
import { useLogout } from '@/features/user/hooks/useLogout';
import { Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const { data: user, isLoading, error } = useCurrentUser();
  const { logout } = useLogout();

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="mx-auto max-w-4xl space-y-8">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">대시보드</h1>
            <Button onClick={logout} variant="outline">
              로그아웃
            </Button>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 p-4">
              <p className="text-red-600">사용자 정보를 불러오는데 실패했습니다.</p>
            </div>
          )}

          {user && (
            <div className="grid gap-6 md:grid-cols-2">
              <UserInfoCard user={user} />
              <NicknameUpdateForm />
            </div>
          )}

          <div className="flex justify-center">
            <Link href="/chat-rooms">
              <Button size="lg">채팅방 목록으로 이동</Button>
            </Link>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
```

**QA Sheet**:
- [ ] AuthGuard가 적용되어 있는가?
- [ ] 로딩 상태가 표시되는가?
- [ ] 에러 상태가 표시되는가?
- [ ] 사용자 정보가 올바르게 표시되는가?
- [ ] 로그아웃 버튼이 작동하는가?
- [ ] 채팅방 목록 링크가 작동하는가?
- [ ] 반응형 디자인이 적용되어 있는가?

---

## 추가 고려사항

### Hono App Integration

**위치**: `src/backend/hono/app.ts`

**변경 내용**:
```typescript
import { registerUserRoutes } from '@/features/user/backend/route';

// ... 기존 코드 ...

registerExampleRoutes(api);
registerSignupRoutes(api);
registerLoginRoutes(api);
registerUserRoutes(api); // 추가

app.route('/api', api);
```

### Context Type Extension

**위치**: `src/backend/hono/context.ts`

**변경 내용**:
```typescript
export type AppEnv = {
  Variables: {
    supabase: SupabaseClient;
    logger: Logger;
    config: Config;
    // Auth middleware에서 추가되는 변수들
    userId?: string;
    userEmail?: string;
    userNickname?: string;
  };
};
```

### 필요한 shadcn-ui 컴포넌트

```bash
npx shadcn@latest add card
```

---

## 테스트 시나리오

1. **사용자 정보 조회 성공**
2. **닉네임 변경 성공**
3. **닉네임 변경 실패 - 현재 닉네임과 동일**
4. **닉네임 변경 실패 - 이미 사용 중**
5. **로그아웃 성공**
6. **미인증 사용자 접근 시 리디렉션**
7. **만료된 토큰으로 접근 시 401 에러**

---

## 구현 순서

1. Auth 미들웨어 구현 (공통 모듈)
2. Backend 레이어 구현 (error, schema, service, route)
3. Context 타입 확장
4. Frontend 레이어 구현 (dto, hooks, components)
5. AuthGuard 컴포넌트 구현 (공통)
6. Dashboard 페이지 구현
7. Hono 앱에 라우트 등록
8. 통합 테스트 수행
9. 빌드 및 타입 체크

---

## 완료 기준

- [ ] 모든 모듈이 구현되었는가?
- [ ] TypeScript 타입 에러가 없는가?
- [ ] ESLint 에러가 없는가?
- [ ] 빌드가 성공하는가?
- [ ] 인증된 사용자만 대시보드에 접근 가능한가?
- [ ] 사용자 정보가 올바르게 표시되는가?
- [ ] 닉네임 변경이 작동하는가?
- [ ] 로그아웃이 작동하는가?
- [ ] 채팅방 목록 링크가 작동하는가?
