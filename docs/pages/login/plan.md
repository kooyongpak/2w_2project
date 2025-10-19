# 로그인 기능 구현 계획

## 개요

로그인 기능은 이메일 또는 전화번호와 비밀번호를 사용하여 사용자를 인증하고, JWT 토큰을 발급하는 기능입니다. 회원가입 기능과 유사한 구조를 따르되, 토큰 관리 및 인증 상태 관리가 추가됩니다.

### 구현 모듈 목록

| 모듈 이름 | 위치 | 설명 |
|----------|------|------|
| **Backend - Error Codes** | `src/features/login/backend/error.ts` | 로그인 관련 에러 코드 정의 |
| **Backend - Schema** | `src/features/login/backend/schema.ts` | 요청/응답 Zod 스키마 정의 |
| **Backend - Service** | `src/features/login/backend/service.ts` | 로그인 비즈니스 로직 (사용자 조회, 비밀번호 검증, JWT 생성) |
| **Backend - Route** | `src/features/login/backend/route.ts` | Hono 라우터 정의 (`POST /api/auth/login`) |
| **Shared - JWT Utils** | `src/lib/auth/jwt.ts` | JWT 토큰 생성, 검증, 디코딩 유틸리티 |
| **Shared - Identifier Validator** | `src/features/login/lib/validation.ts` | 이메일/전화번호 식별 및 검증 함수 |
| **Frontend - DTO** | `src/features/login/lib/dto.ts` | 클라이언트용 스키마 재노출 |
| **Frontend - Hook** | `src/features/login/hooks/useLogin.ts` | React Query 기반 로그인 mutation |
| **Frontend - Auth Store** | `src/features/login/hooks/useAuthStore.ts` | Zustand 기반 인증 상태 관리 (토큰, 사용자 정보) |
| **Frontend - Login Form** | `src/features/login/components/login-form.tsx` | 로그인 폼 컴포넌트 (react-hook-form + zod) |
| **Frontend - Page** | `src/app/login/page.tsx` | 로그인 페이지 |

---

## 다이어그램

### 모듈 간 관계도

```mermaid
graph TB
    subgraph Frontend
        A[login/page.tsx] --> B[LoginForm Component]
        B --> C[useLogin Hook]
        B --> D[useAuthStore Hook]
        C --> E[API Client]
        D --> F[localStorage/Cookie]
    end

    subgraph Backend
        E --> G[POST /api/auth/login]
        G --> H[Login Route Handler]
        H --> I[Login Service]
        I --> J[Identifier Validation]
        I --> K[Supabase Query]
        I --> L[Password Verification]
        I --> M[JWT Generation]
    end

    subgraph Shared
        J --> N[validation.ts]
        L --> O[password.ts]
        M --> P[jwt.ts]
    end

    K --> Q[(users table)]
    M --> R[JWT Token]
    R --> C
    C --> D
```

### 로그인 플로우

```mermaid
sequenceDiagram
    participant U as User
    participant F as LoginForm
    participant H as useLogin Hook
    participant A as API Client
    participant R as Login Route
    participant S as Login Service
    participant DB as Supabase
    participant J as JWT Utils
    participant ST as AuthStore

    U->>F: 이메일/전화번호 + 비밀번호 입력
    U->>F: 로그인 버튼 클릭
    F->>H: mutate({ identifier, password })
    H->>A: POST /api/auth/login
    A->>R: Request
    R->>S: authenticateUser(identifier, password)
    S->>S: detectIdentifierType(identifier)
    alt Email
        S->>DB: SELECT * FROM users WHERE email = ?
    else Phone
        S->>DB: SELECT * FROM users WHERE phone_number = ?
    end
    DB-->>S: User data or null
    alt User not found
        S-->>R: failure (INVALID_CREDENTIALS)
    else User found
        S->>S: verifyPassword(password, hash)
        alt Password mismatch
            S-->>R: failure (INVALID_CREDENTIALS)
        else Password match
            S->>J: generateToken(user)
            J-->>S: JWT token
            S-->>R: success({ user, token })
        end
    end
    R-->>A: Response
    A-->>H: Response
    alt Success
        H->>ST: setAuth({ user, token })
        ST->>ST: Store token in localStorage
        H->>F: onSuccess callback
        F->>F: router.push('/dashboard')
    else Failure
        H->>F: Error message
        F->>U: Display error
    end
```

---

## Implementation Plan

### 1. Backend - Error Codes (`src/features/login/backend/error.ts`)

**목적**: 로그인 관련 에러 코드 정의

**구현 내용**:
```typescript
export const loginErrorCodes = {
  validationError: 'LOGIN_VALIDATION_ERROR',
  invalidCredentials: 'INVALID_CREDENTIALS', // 보안상 계정 존재 여부를 노출하지 않음
  databaseError: 'LOGIN_DATABASE_ERROR',
  tokenGenerationError: 'TOKEN_GENERATION_ERROR',
} as const;

export type LoginErrorCode = (typeof loginErrorCodes)[keyof typeof loginErrorCodes];
```

**QA Sheet**:
- [ ] 모든 에러 코드가 const assertion으로 정의되어 있는가?
- [ ] TypeScript 타입 추론이 올바르게 작동하는가?

---

### 2. Backend - Schema (`src/features/login/backend/schema.ts`)

**목적**: 요청/응답 Zod 스키마 정의

**구현 내용**:
```typescript
import { z } from 'zod';

// 로그인 요청
export const LoginRequestSchema = z.object({
  identifier: z
    .string()
    .min(1, { message: '이메일 또는 전화번호를 입력해주세요.' }),
  password: z
    .string()
    .min(1, { message: '비밀번호를 입력해주세요.' }),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

// 로그인 응답 - 사용자 정보
export const UserInfoSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  nickname: z.string(),
  phone_number: z.string(),
});

export type UserInfo = z.infer<typeof UserInfoSchema>;

// 로그인 응답
export const LoginResponseSchema = z.object({
  user: UserInfoSchema,
  token: z.string(),
});

export type LoginResponse = z.infer<typeof LoginResponseSchema>;
```

**Unit Tests**:
```typescript
describe('LoginRequestSchema', () => {
  it('should validate correct login request', () => {
    const data = {
      identifier: 'user@example.com',
      password: 'password123',
    };
    expect(() => LoginRequestSchema.parse(data)).not.toThrow();
  });

  it('should reject empty identifier', () => {
    const data = {
      identifier: '',
      password: 'password123',
    };
    expect(() => LoginRequestSchema.parse(data)).toThrow();
  });

  it('should reject empty password', () => {
    const data = {
      identifier: 'user@example.com',
      password: '',
    };
    expect(() => LoginRequestSchema.parse(data)).toThrow();
  });
});
```

**QA Sheet**:
- [ ] 모든 필수 필드가 정의되어 있는가?
- [ ] 에러 메시지가 한국어로 작성되어 있는가?
- [ ] TypeScript 타입이 올바르게 추론되는가?

---

### 3. Shared - JWT Utils (`src/lib/auth/jwt.ts`)

**목적**: JWT 토큰 생성, 검증, 디코딩

**필요 라이브러리**: `jsonwebtoken`, `@types/jsonwebtoken`

**구현 내용**:
```typescript
import jwt from 'jsonwebtoken';
import type { UserInfo } from '@/features/login/backend/schema';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-in-production';
const JWT_EXPIRES_IN = '24h'; // 24시간

export interface JwtPayload {
  user_id: string;
  email: string;
  nickname: string;
  iat?: number;
  exp?: number;
}

export const generateToken = (user: UserInfo): string => {
  const payload: JwtPayload = {
    user_id: user.user_id,
    email: user.email,
    nickname: user.nickname,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

export const verifyToken = (token: string): JwtPayload | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch (error) {
    return null;
  }
};

export const decodeToken = (token: string): JwtPayload | null => {
  try {
    return jwt.decode(token) as JwtPayload;
  } catch (error) {
    return null;
  }
};
```

**Unit Tests**:
```typescript
describe('JWT Utils', () => {
  const mockUser: UserInfo = {
    user_id: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com',
    nickname: 'testuser',
    phone_number: '01012345678',
  };

  it('should generate valid JWT token', () => {
    const token = generateToken(mockUser);
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });

  it('should verify valid token', () => {
    const token = generateToken(mockUser);
    const payload = verifyToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.user_id).toBe(mockUser.user_id);
    expect(payload?.email).toBe(mockUser.email);
  });

  it('should return null for invalid token', () => {
    const payload = verifyToken('invalid-token');
    expect(payload).toBeNull();
  });

  it('should decode token without verification', () => {
    const token = generateToken(mockUser);
    const payload = decodeToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.user_id).toBe(mockUser.user_id);
  });
});
```

**QA Sheet**:
- [ ] JWT_SECRET이 환경 변수에서 로드되는가?
- [ ] 토큰 만료 시간이 설정되어 있는가?
- [ ] 토큰 검증 실패 시 null을 반환하는가?

---

### 4. Shared - Identifier Validator (`src/features/login/lib/validation.ts`)

**목적**: 이메일/전화번호 식별 및 검증

**구현 내용**:
```typescript
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^010\d{8}$/;

export type IdentifierType = 'email' | 'phone' | 'unknown';

export const detectIdentifierType = (identifier: string): IdentifierType => {
  if (emailRegex.test(identifier)) {
    return 'email';
  }
  if (phoneRegex.test(identifier)) {
    return 'phone';
  }
  return 'unknown';
};

export const validateIdentifier = (identifier: string): boolean => {
  const type = detectIdentifierType(identifier);
  return type === 'email' || type === 'phone';
};
```

**Unit Tests**:
```typescript
describe('Identifier Validation', () => {
  it('should detect email correctly', () => {
    expect(detectIdentifierType('user@example.com')).toBe('email');
  });

  it('should detect phone number correctly', () => {
    expect(detectIdentifierType('01012345678')).toBe('phone');
  });

  it('should return unknown for invalid input', () => {
    expect(detectIdentifierType('invalid')).toBe('unknown');
  });

  it('should validate email as true', () => {
    expect(validateIdentifier('user@example.com')).toBe(true);
  });

  it('should validate phone as true', () => {
    expect(validateIdentifier('01012345678')).toBe(true);
  });

  it('should validate invalid identifier as false', () => {
    expect(validateIdentifier('invalid')).toBe(false);
  });
});
```

**QA Sheet**:
- [ ] 이메일 정규식이 올바른가?
- [ ] 전화번호 정규식이 010으로 시작하는 11자리를 검증하는가?
- [ ] 타입 추론이 정확한가?

---

### 5. Backend - Service (`src/features/login/backend/service.ts`)

**목적**: 로그인 비즈니스 로직

**구현 내용**:
```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LoginRequest, UserInfo } from './schema';
import { detectIdentifierType } from '../lib/validation';
import { verifyPassword } from '@/lib/auth/password';
import { generateToken } from '@/lib/auth/jwt';
import type { HandlerResult } from '@/backend/http/response';
import { loginErrorCodes } from './error';

export const authenticateUser = async (
  supabase: SupabaseClient,
  request: LoginRequest
): Promise<HandlerResult<{ user: UserInfo; token: string }>> => {
  const { identifier, password } = request;

  // 1. Identifier 타입 감지
  const identifierType = detectIdentifierType(identifier);

  if (identifierType === 'unknown') {
    return {
      success: false,
      error: {
        code: loginErrorCodes.invalidCredentials,
        message: '입력된 계정 정보와 비밀번호가 일치하지 않습니다.',
      },
    };
  }

  // 2. 사용자 조회
  const column = identifierType === 'email' ? 'email' : 'phone_number';
  const { data: user, error: dbError } = await supabase
    .from('users')
    .select('user_id, email, nickname, phone_number, password_hash')
    .eq(column, identifier)
    .single();

  if (dbError || !user) {
    // 보안상 계정 존재 여부를 노출하지 않음
    return {
      success: false,
      error: {
        code: loginErrorCodes.invalidCredentials,
        message: '입력된 계정 정보와 비밀번호가 일치하지 않습니다.',
      },
    };
  }

  // 3. 비밀번호 검증
  const isPasswordValid = await verifyPassword(password, user.password_hash);

  if (!isPasswordValid) {
    return {
      success: false,
      error: {
        code: loginErrorCodes.invalidCredentials,
        message: '입력된 계정 정보와 비밀번호가 일치하지 않습니다.',
      },
    };
  }

  // 4. JWT 토큰 생성
  const userInfo: UserInfo = {
    user_id: user.user_id,
    email: user.email,
    nickname: user.nickname,
    phone_number: user.phone_number,
  };

  const token = generateToken(userInfo);

  return {
    success: true,
    data: {
      user: userInfo,
      token,
    },
  };
};
```

**Unit Tests**:
```typescript
describe('authenticateUser', () => {
  it('should authenticate user with email', async () => {
    // Mock Supabase client
    const mockSupabase = {
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                user_id: '123',
                email: 'test@example.com',
                nickname: 'test',
                phone_number: '01012345678',
                password_hash: 'hashed_password',
              },
              error: null,
            }),
          }),
        }),
      }),
    };

    // Mock verifyPassword to return true
    jest.mock('@/lib/auth/password', () => ({
      verifyPassword: jest.fn().mockResolvedValue(true),
    }));

    const result = await authenticateUser(mockSupabase as any, {
      identifier: 'test@example.com',
      password: 'password123',
    });

    expect(result.success).toBe(true);
    expect(result.data?.user.email).toBe('test@example.com');
    expect(result.data?.token).toBeDefined();
  });

  it('should return error for invalid credentials', async () => {
    const mockSupabase = {
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Not found' },
            }),
          }),
        }),
      }),
    };

    const result = await authenticateUser(mockSupabase as any, {
      identifier: 'nonexistent@example.com',
      password: 'password123',
    });

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe(loginErrorCodes.invalidCredentials);
  });

  it('should return error for wrong password', async () => {
    const mockSupabase = {
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                user_id: '123',
                email: 'test@example.com',
                nickname: 'test',
                phone_number: '01012345678',
                password_hash: 'hashed_password',
              },
              error: null,
            }),
          }),
        }),
      }),
    };

    // Mock verifyPassword to return false
    jest.mock('@/lib/auth/password', () => ({
      verifyPassword: jest.fn().mockResolvedValue(false),
    }));

    const result = await authenticateUser(mockSupabase as any, {
      identifier: 'test@example.com',
      password: 'wrongpassword',
    });

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe(loginErrorCodes.invalidCredentials);
  });
});
```

**QA Sheet**:
- [ ] 이메일과 전화번호 모두 로그인 가능한가?
- [ ] 계정이 없을 때 일반적인 에러 메시지를 반환하는가?
- [ ] 비밀번호가 틀릴 때 일반적인 에러 메시지를 반환하는가?
- [ ] JWT 토큰이 올바르게 생성되는가?
- [ ] password_hash는 응답에 포함되지 않는가?

---

### 6. Backend - Route (`src/features/login/backend/route.ts`)

**목적**: Hono 라우터 정의

**구현 내용**:
```typescript
import type { Hono } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { LoginRequestSchema } from './schema';
import { authenticateUser } from './service';
import { respond } from '@/backend/http/response';
import { loginErrorCodes } from './error';

export const registerLoginRoutes = (app: Hono<AppEnv>) => {
  app.post('/auth/login', async (c) => {
    const supabase = c.get('supabase');
    const logger = c.get('logger');

    // 요청 파싱 및 검증
    const body = await c.req.json();
    const parseResult = LoginRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Login validation failed', parseResult.error);
      return c.json(
        respond.failure({
          code: loginErrorCodes.validationError,
          message: '입력된 정보가 올바르지 않습니다.',
          details: parseResult.error.errors,
        }),
        400
      );
    }

    // 로그인 처리
    const result = await authenticateUser(supabase, parseResult.data);

    if (!result.success) {
      logger.error('Login failed', result);
      return c.json(respond.failure(result.error), 401);
    }

    logger.info('Login successful', { userId: result.data.user.user_id });
    return c.json(respond.success(result.data, '로그인에 성공했습니다.'));
  });
};
```

**QA Sheet**:
- [ ] 요청 검증이 올바르게 수행되는가?
- [ ] 실패 시 적절한 HTTP 상태 코드를 반환하는가? (400, 401)
- [ ] 성공 시 200 상태 코드와 함께 사용자 정보 및 토큰을 반환하는가?
- [ ] 로거가 적절히 사용되고 있는가?
- [ ] 비밀번호가 로그에 기록되지 않는가?

---

### 7. Frontend - DTO (`src/features/login/lib/dto.ts`)

**목적**: 클라이언트용 스키마 재노출

**구현 내용**:
```typescript
export {
  LoginRequestSchema,
  LoginResponseSchema,
  UserInfoSchema,
  type LoginRequest,
  type LoginResponse,
  type UserInfo,
} from '../backend/schema';
```

**QA Sheet**:
- [ ] 모든 필요한 타입이 재노출되어 있는가?

---

### 8. Frontend - Auth Store (`src/features/login/hooks/useAuthStore.ts`)

**목적**: Zustand 기반 인증 상태 관리

**구현 내용**:
```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserInfo } from '../lib/dto';

interface AuthState {
  user: UserInfo | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: UserInfo, token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (user, token) =>
        set({
          user,
          token,
          isAuthenticated: true,
        }),
      clearAuth: () =>
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'auth-storage', // localStorage key
    }
  )
);
```

**QA Sheet**:
- [ ] 토큰이 localStorage에 저장되는가?
- [ ] 페이지 새로고침 시에도 인증 상태가 유지되는가?
- [ ] clearAuth 호출 시 모든 상태가 초기화되는가?

---

### 9. Frontend - Hook (`src/features/login/hooks/useLogin.ts`)

**목적**: React Query 기반 로그인 mutation

**구현 내용**:
```typescript
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { LoginRequestSchema, type LoginRequest, type LoginResponse } from '../lib/dto';
import { useAuthStore } from './useAuthStore';
import { useRouter } from 'next/navigation';

export const useLogin = () => {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async (request: LoginRequest) => {
      // 클라이언트 측 검증
      LoginRequestSchema.parse(request);

      const response = await apiClient.post<{
        success: boolean;
        message: string;
        data: LoginResponse;
      }>('/api/auth/login', request);

      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        setAuth(data.data.user, data.data.token);
        router.push('/dashboard');
      }
    },
  });
};
```

**QA Sheet**:
- [ ] API 요청이 올바른 엔드포인트로 전송되는가?
- [ ] 성공 시 인증 상태가 업데이트되는가?
- [ ] 성공 시 대시보드로 리디렉션되는가?
- [ ] 에러 처리가 적절히 수행되는가?

---

### 10. Frontend - Login Form (`src/features/login/components/login-form.tsx`)

**목적**: 로그인 폼 컴포넌트

**구현 내용**:
```typescript
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { useLogin } from '../hooks/useLogin';
import { LoginRequestSchema, type LoginRequest } from '../lib/dto';

export function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>({
    resolver: zodResolver(LoginRequestSchema),
  });

  const { mutate: login, isPending, error } = useLogin();

  const onSubmit = (data: LoginRequest) => {
    login(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="identifier">이메일 또는 전화번호</Label>
        <Input
          id="identifier"
          type="text"
          placeholder="example@email.com 또는 01012345678"
          {...register('identifier')}
          className={errors.identifier ? 'border-red-500' : ''}
          disabled={isPending}
        />
        {errors.identifier && (
          <p className="text-sm text-red-500">{errors.identifier.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          placeholder="비밀번호를 입력하세요"
          {...register('password')}
          className={errors.password ? 'border-red-500' : ''}
          disabled={isPending}
        />
        {errors.password && (
          <p className="text-sm text-red-500">{errors.password.message}</p>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-500">
          {error instanceof Error ? error.message : '로그인에 실패했습니다.'}
        </p>
      )}

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? '로그인 중...' : '로그인'}
      </Button>

      <div className="text-center text-sm text-gray-600">
        아직 계정이 없으신가요?{' '}
        <Link href="/signup" className="text-blue-600 hover:underline">
          회원가입
        </Link>
      </div>
    </form>
  );
}
```

**QA Sheet**:
- [ ] 폼 검증이 올바르게 작동하는가?
- [ ] 제출 중 버튼이 비활성화되는가?
- [ ] 에러 메시지가 표시되는가?
- [ ] 회원가입 링크가 올바르게 작동하는가?
- [ ] 로딩 상태가 시각적으로 표시되는가?

---

### 11. Frontend - Page (`src/app/login/page.tsx`)

**목적**: 로그인 페이지

**구현 내용**:
```typescript
'use client';

import { LoginForm } from '@/features/login/components/login-form';

export default async function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">로그인</h1>
          <p className="mt-2 text-gray-600">
            이메일 또는 전화번호로 로그인하세요
          </p>
        </div>
        <div className="rounded-lg bg-white p-8 shadow-md">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 페이지가 올바르게 렌더링되는가?
- [ ] 반응형 디자인이 적용되어 있는가?
- [ ] 폼이 중앙에 배치되어 있는가?

---

### 12. Hono App Integration

**위치**: `src/backend/hono/app.ts`

**변경 내용**:
```typescript
import { registerLoginRoutes } from '@/features/login/backend/route';

// ... 기존 코드 ...

registerExampleRoutes(api);
registerSignupRoutes(api);
registerLoginRoutes(api); // 추가

app.route('/api', api);
```

**QA Sheet**:
- [ ] 로그인 라우트가 등록되었는가?
- [ ] `/api/auth/login` 엔드포인트가 작동하는가?

---

## 추가 고려사항

### 환경 변수

`.env.local`에 다음 변수 추가 필요:
```
JWT_SECRET=your-secret-key-change-in-production
```

### 패키지 설치

```bash
npm install jsonwebtoken
npm install --save-dev @types/jsonwebtoken
```

### 보안 고려사항

1. **JWT_SECRET**: 프로덕션 환경에서는 반드시 강력한 시크릿 키로 변경
2. **토큰 저장**: httpOnly 쿠키 사용을 고려할 수 있으나, 현재는 localStorage 사용
3. **Rate Limiting**: 추후 브루트 포스 공격 방지를 위한 Rate Limiting 추가 고려
4. **HTTPS**: 프로덕션에서는 반드시 HTTPS 사용

### 테스트 시나리오

1. **이메일 로그인 성공**
2. **전화번호 로그인 성공**
3. **존재하지 않는 계정으로 로그인 실패**
4. **잘못된 비밀번호로 로그인 실패**
5. **빈 입력값으로 폼 제출 실패**
6. **로그인 성공 후 대시보드 리디렉션**
7. **토큰이 localStorage에 저장되는지 확인**
8. **페이지 새로고침 시 인증 상태 유지 확인**

---

## 구현 순서

1. JWT 라이브러리 설치 및 환경 변수 설정
2. Backend 레이어 구현 (error, schema, service, route)
3. Shared 유틸리티 구현 (jwt, validation)
4. Frontend 레이어 구현 (dto, store, hook, form, page)
5. Hono 앱에 라우트 등록
6. 통합 테스트 수행
7. 빌드 및 타입 체크

---

## 완료 기준

- [ ] 모든 모듈이 구현되었는가?
- [ ] TypeScript 타입 에러가 없는가?
- [ ] ESLint 에러가 없는가?
- [ ] 빌드가 성공하는가?
- [ ] 이메일 로그인이 작동하는가?
- [ ] 전화번호 로그인이 작동하는가?
- [ ] 로그인 실패 시 적절한 에러 메시지가 표시되는가?
- [ ] 로그인 성공 시 대시보드로 리디렉션되는가?
- [ ] JWT 토큰이 올바르게 생성되고 저장되는가?
- [ ] 페이지 새로고침 시 인증 상태가 유지되는가?
