# 채팅방 생성 페이지 구현 계획

## 개요

채팅방 생성 페이지는 로그인한 사용자가 새로운 채팅방을 만드는 기능을 제공합니다. 채팅방 이름의 유효성 검증 및 중복 확인을 수행하고, 생성 성공 시 해당 채팅방으로 자동 이동합니다.

### 구현 모듈 목록

| 모듈 이름 | 위치 | 설명 |
|----------|------|------|
| **Backend - ChatRoom Schema 확장** | `src/features/chat-room/backend/schema.ts` | 채팅방 생성 요청/응답 스키마 추가 |
| **Backend - ChatRoom Service 확장** | `src/features/chat-room/backend/service.ts` | 채팅방 생성 비즈니스 로직 추가 |
| **Backend - ChatRoom Route 확장** | `src/features/chat-room/backend/route.ts` | POST /api/chat-rooms 엔드포인트 추가 |
| **Frontend - ChatRoom DTO 확장** | `src/features/chat-room/lib/dto.ts` | 생성 관련 스키마 재노출 |
| **Frontend - useCreateChatRoom Hook** | `src/features/chat-room/hooks/useCreateChatRoom.ts` | 채팅방 생성 mutation 훅 |
| **Frontend - CreateChatRoomForm Component** | `src/features/chat-room/components/CreateChatRoomForm.tsx` | 채팅방 생성 폼 |
| **Frontend - CreateChatRoom Page** | `src/app/(protected)/chat-rooms/create/page.tsx` | 채팅방 생성 페이지 |

---

## 다이어그램

### 모듈 간 관계도

```mermaid
graph TB
    subgraph Frontend
        A[create-chat-room/page.tsx] --> B[CreateChatRoomForm]
        B --> C[useCreateChatRoom]

        C --> D[API Client]
        B --> E[react-hook-form]
        B --> F[zod validation]
    end

    subgraph Backend
        D --> G[Auth Middleware]
        G --> H[POST /api/chat-rooms]

        H --> I[ChatRoom Service]
        I --> J[Check Duplicate]
        I --> K[Create Room]

        J --> L[(chat_rooms table)]
        K --> L
    end

    subgraph Shared
        M[useAuthStore] --> D
        F --> N[CreateChatRoomRequestSchema]
    end
```

### 채팅방 생성 플로우

```mermaid
sequenceDiagram
    participant U as User
    participant P as CreateChatRoomPage
    participant F as CreateChatRoomForm
    participant H as useCreateChatRoom
    participant A as API Client
    participant M as Auth Middleware
    participant R as ChatRoom Route
    participant S as ChatRoom Service
    participant DB as Supabase

    U->>P: /chat-rooms/create 접속
    P->>F: 폼 렌더링
    U->>F: 채팅방 이름 입력
    F->>F: 클라이언트 검증 (zod)
    U->>F: 생성 버튼 클릭
    F->>H: mutate({ room_name })
    H->>A: POST /api/chat-rooms
    A->>M: Request with JWT token
    M->>M: verifyToken(token)
    alt Invalid token
        M-->>A: 401 Unauthorized
        A-->>H: Error
        H->>F: 에러 표시
    else Valid token
        M->>R: Request with userId
        R->>S: createChatRoom(userId, { room_name })
        S->>DB: SELECT WHERE room_name = ?
        DB-->>S: Existing room check
        alt Room name exists
            S-->>R: failure(ROOM_NAME_ALREADY_EXISTS)
            R-->>A: 409 Conflict
            A-->>H: Error response
            H->>F: "이미 존재하는 채팅방 이름입니다" 표시
        else Room name available
            S->>DB: INSERT INTO chat_rooms
            DB-->>S: Created room
            S-->>R: success(room)
            R-->>A: 201 Created
            A-->>H: Success response
            H->>P: onSuccess callback
            P->>U: router.push(`/chat-rooms/${room_id}`)
        end
    end
```

---

## Implementation Plan

### 1. Backend - ChatRoom Schema 확장

**목적**: 채팅방 생성 요청/응답 스키마 추가

**위치**: `src/features/chat-room/backend/schema.ts` (기존 파일에 추가)

**구현 내용**:
```typescript
// 기존 코드 유지 후 아래 추가

// 채팅방 생성 요청
export const CreateChatRoomRequestSchema = z.object({
  room_name: z
    .string()
    .min(2, { message: '채팅방 이름은 최소 2자 이상이어야 합니다.' })
    .max(100, { message: '채팅방 이름은 최대 100자까지 가능합니다.' })
    .trim(),
});

export type CreateChatRoomRequest = z.infer<typeof CreateChatRoomRequestSchema>;

// 채팅방 생성 응답
export const CreateChatRoomResponseSchema = z.object({
  room_id: z.string().uuid(),
  room_name: z.string(),
  creator_id: z.string().uuid(),
  created_at: z.string(),
});

export type CreateChatRoomResponse = z.infer<typeof CreateChatRoomResponseSchema>;
```

**Unit Tests**:
```typescript
describe('CreateChatRoomRequestSchema', () => {
  it('should validate correct room name', () => {
    const data = { room_name: '테스트 채팅방' };
    expect(() => CreateChatRoomRequestSchema.parse(data)).not.toThrow();
  });

  it('should trim whitespace from room name', () => {
    const data = { room_name: '  테스트 채팅방  ' };
    const result = CreateChatRoomRequestSchema.parse(data);
    expect(result.room_name).toBe('테스트 채팅방');
  });

  it('should reject room name shorter than 2 characters', () => {
    const data = { room_name: 'a' };
    expect(() => CreateChatRoomRequestSchema.parse(data)).toThrow();
  });

  it('should reject room name longer than 100 characters', () => {
    const data = { room_name: 'a'.repeat(101) };
    expect(() => CreateChatRoomRequestSchema.parse(data)).toThrow();
  });

  it('should reject empty room name after trim', () => {
    const data = { room_name: '   ' };
    expect(() => CreateChatRoomRequestSchema.parse(data)).toThrow();
  });
});
```

**QA Sheet**:
- [ ] 최소 길이 검증이 작동하는가?
- [ ] 최대 길이 검증이 작동하는가?
- [ ] 공백 문자가 trim되는가?
- [ ] 에러 메시지가 한국어로 작성되어 있는가?
- [ ] TypeScript 타입이 올바르게 추론되는가?

---

### 2. Backend - ChatRoom Service 확장

**목적**: 채팅방 생성 비즈니스 로직 추가

**위치**: `src/features/chat-room/backend/service.ts` (기존 파일에 추가)

**구현 내용**:
```typescript
// 기존 import 및 코드 유지 후 아래 추가
import type { CreateChatRoomRequest, CreateChatRoomResponse } from './schema';

/**
 * 채팅방 생성
 */
export const createChatRoom = async (
  client: SupabaseClient,
  userId: string,
  request: CreateChatRoomRequest
): Promise<HandlerResult<CreateChatRoomResponse, ChatRoomErrorCode, unknown>> => {
  const { room_name } = request;

  // 1. 채팅방 이름 중복 확인
  const { data: existingRoom, error: checkError } = await client
    .from(CHAT_ROOMS_TABLE)
    .select('room_id')
    .eq('room_name', room_name)
    .maybeSingle();

  if (checkError) {
    return failure(
      500,
      chatRoomErrorCodes.databaseError,
      '채팅방 이름 확인 중 오류가 발생했습니다.',
      checkError
    );
  }

  if (existingRoom) {
    return failure(
      409,
      chatRoomErrorCodes.roomNameAlreadyExists,
      '이미 존재하는 채팅방 이름입니다.'
    );
  }

  // 2. 채팅방 생성
  const { data: newRoom, error: createError } = await client
    .from(CHAT_ROOMS_TABLE)
    .insert({
      room_name,
      creator_id: userId,
    })
    .select('room_id, room_name, creator_id, created_at')
    .single();

  if (createError || !newRoom) {
    return failure(
      500,
      chatRoomErrorCodes.databaseError,
      '채팅방 생성 중 오류가 발생했습니다.',
      createError
    );
  }

  const response: CreateChatRoomResponse = {
    room_id: newRoom.room_id,
    room_name: newRoom.room_name,
    creator_id: newRoom.creator_id,
    created_at: newRoom.created_at,
  };

  return success(response, 201);
};
```

**Unit Tests**:
```typescript
describe('createChatRoom', () => {
  it('should create chat room successfully', async () => {
    const request = { room_name: '새 채팅방' };
    mockSupabase.from().select().eq().maybeSingle.mockResolvedValue({ data: null, error: null });
    mockSupabase.from().insert().select().single.mockResolvedValue({
      data: {
        room_id: 'new-room-id',
        room_name: '새 채팅방',
        creator_id: 'user-1',
        created_at: '2024-01-01T00:00:00Z',
      },
      error: null,
    });

    const result = await createChatRoom(mockSupabase, 'user-1', request);

    expect(result.ok).toBe(true);
    expect(result.data.room_name).toBe('새 채팅방');
    expect(result.statusCode).toBe(201);
  });

  it('should reject duplicate room name', async () => {
    const request = { room_name: '기존 채팅방' };
    mockSupabase.from().select().eq().maybeSingle.mockResolvedValue({
      data: { room_id: 'existing-room' },
      error: null,
    });

    const result = await createChatRoom(mockSupabase, 'user-1', request);

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(chatRoomErrorCodes.roomNameAlreadyExists);
    expect(result.statusCode).toBe(409);
  });

  it('should handle database error during duplicate check', async () => {
    const request = { room_name: '테스트방' };
    mockSupabase.from().select().eq().maybeSingle.mockResolvedValue({
      data: null,
      error: new Error('DB Error'),
    });

    const result = await createChatRoom(mockSupabase, 'user-1', request);

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(chatRoomErrorCodes.databaseError);
    expect(result.statusCode).toBe(500);
  });

  it('should handle database error during creation', async () => {
    const request = { room_name: '새방' };
    mockSupabase.from().select().eq().maybeSingle.mockResolvedValue({ data: null, error: null });
    mockSupabase.from().insert().select().single.mockResolvedValue({
      data: null,
      error: new Error('Insert Error'),
    });

    const result = await createChatRoom(mockSupabase, 'user-1', request);

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(chatRoomErrorCodes.databaseError);
    expect(result.statusCode).toBe(500);
  });
});
```

**QA Sheet**:
- [ ] 채팅방 이름 중복 확인이 수행되는가?
- [ ] 중복된 이름일 때 409 에러를 반환하는가?
- [ ] 채팅방이 성공적으로 생성되는가?
- [ ] creator_id가 올바르게 저장되는가?
- [ ] 생성된 채팅방 정보를 반환하는가?
- [ ] 데이터베이스 에러를 적절히 처리하는가?

---

### 3. Backend - ChatRoom Route 확장

**목적**: POST /api/chat-rooms 엔드포인트 추가

**위치**: `src/features/chat-room/backend/route.ts` (기존 파일에 추가)

**구현 내용**:
```typescript
// 기존 import에 추가
import { CreateChatRoomRequestSchema } from './schema';
import { createChatRoom } from './service';

// registerChatRoomRoutes 함수 내부에 추가
export const registerChatRoomRoutes = (app: Hono<AppEnv>) => {
  // 기존 GET /chat-rooms 코드 유지

  // POST /api/chat-rooms - 채팅방 생성
  app.post('/chat-rooms', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;

    const body = await c.req.json();
    const parseResult = CreateChatRoomRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Chat room creation validation failed', parseResult.error);
      return respond(
        c,
        failure(
          400,
          chatRoomErrorCodes.validationError,
          '입력된 정보가 올바르지 않습니다.',
          parseResult.error.errors
        )
      );
    }

    const result = await createChatRoom(supabase, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Failed to create chat room', result);
    } else {
      logger.info('Chat room created', { roomId: result.data.room_id, roomName: result.data.room_name });
    }

    return respond(c, result);
  });
};
```

**QA Sheet**:
- [ ] requireAuth 미들웨어가 적용되어 있는가?
- [ ] 요청 바디 검증이 수행되는가?
- [ ] userId가 JWT 토큰에서 추출되는가?
- [ ] 성공 시 201 상태 코드를 반환하는가?
- [ ] 실패 시 적절한 HTTP 상태 코드를 반환하는가? (400, 401, 409, 500)
- [ ] 로거가 적절히 사용되고 있는가?

---

### 4. Backend - ChatRoom Error Codes 확장

**목적**: 채팅방 생성 관련 에러 코드 추가

**위치**: `src/features/chat-room/backend/error.ts` (기존 파일 확인 및 필요시 추가)

**구현 내용**:
```typescript
export const chatRoomErrorCodes = {
  validationError: 'CHAT_ROOM_VALIDATION_ERROR',
  roomNotFound: 'ROOM_NOT_FOUND',
  roomNameAlreadyExists: 'ROOM_NAME_ALREADY_EXISTS', // 이미 있는지 확인, 없으면 추가
  databaseError: 'CHAT_ROOM_DATABASE_ERROR',
  unauthorized: 'UNAUTHORIZED',
} as const;
```

**QA Sheet**:
- [ ] roomNameAlreadyExists 에러 코드가 정의되어 있는가?

---

### 5. Frontend - ChatRoom DTO 확장

**목적**: 생성 관련 스키마 재노출

**위치**: `src/features/chat-room/lib/dto.ts` (기존 파일에 추가)

**구현 내용**:
```typescript
export {
  ChatRoomItemSchema,
  ChatRoomsListResponseSchema,
  ChatRoomsPaginationParamsSchema,
  CreateChatRoomRequestSchema,       // 추가
  CreateChatRoomResponseSchema,      // 추가
  type ChatRoomItem,
  type ChatRoomsListResponse,
  type ChatRoomsPaginationParams,
  type CreateChatRoomRequest,        // 추가
  type CreateChatRoomResponse,       // 추가
} from '../backend/schema';
```

**QA Sheet**:
- [ ] 생성 관련 스키마가 재노출되어 있는가?

---

### 6. Frontend - useCreateChatRoom Hook

**목적**: 채팅방 생성 mutation 훅

**위치**: `src/features/chat-room/hooks/useCreateChatRoom.ts` (새 파일)

**구현 내용**:
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import {
  CreateChatRoomRequestSchema,
  type CreateChatRoomRequest,
  type CreateChatRoomResponse,
} from '../lib/dto';

export const useCreateChatRoom = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async (request: CreateChatRoomRequest) => {
      // 클라이언트 측 검증
      CreateChatRoomRequestSchema.parse(request);

      const response = await apiClient.post<CreateChatRoomResponse>('/api/chat-rooms', request, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data;
    },
    onSuccess: (data) => {
      // 1. 채팅방 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['chat-rooms'] });

      // 2. 생성된 채팅방으로 이동
      router.push(`/chat-rooms/${data.room_id}`);
    },
  });
};
```

**QA Sheet**:
- [ ] Authorization 헤더가 올바르게 설정되는가?
- [ ] 클라이언트 측 검증이 수행되는가?
- [ ] 성공 시 채팅방 목록 캐시가 무효화되는가?
- [ ] 성공 시 생성된 채팅방으로 리디렉션되는가?
- [ ] 에러가 적절히 처리되는가?

---

### 7. Frontend - CreateChatRoomForm Component

**목적**: 채팅방 생성 폼

**위치**: `src/features/chat-room/components/CreateChatRoomForm.tsx` (새 파일)

**구현 내용**:
```typescript
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { useCreateChatRoom } from '../hooks/useCreateChatRoom';
import { CreateChatRoomRequestSchema, type CreateChatRoomRequest } from '../lib/dto';
import { extractApiErrorMessage } from '@/lib/remote/api-client';

export function CreateChatRoomForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateChatRoomRequest>({
    resolver: zodResolver(CreateChatRoomRequestSchema),
  });

  const { mutate: createChatRoom, isPending, error } = useCreateChatRoom();

  const onSubmit = (data: CreateChatRoomRequest) => {
    createChatRoom(data);
  };

  const handleCancel = () => {
    router.push('/chat-rooms');
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>새 채팅방 만들기</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="room_name">채팅방 이름</Label>
            <Input
              id="room_name"
              type="text"
              placeholder="2~100자 채팅방 이름"
              {...register('room_name')}
              className={errors.room_name ? 'border-red-500' : ''}
              disabled={isPending}
              autoFocus
            />
            {errors.room_name && (
              <p className="text-sm text-red-500">{errors.room_name.message}</p>
            )}
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3">
              <p className="text-sm text-red-600">
                {extractApiErrorMessage(error, '채팅방 생성에 실패했습니다.')}
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isPending}>
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? '생성 중...' : '생성'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
```

**QA Sheet**:
- [ ] 폼 검증이 올바르게 작동하는가?
- [ ] 제출 중 입력 필드와 버튼이 비활성화되는가?
- [ ] 에러 메시지가 표시되는가?
- [ ] 취소 버튼이 채팅방 목록으로 이동하는가?
- [ ] 성공 시 생성된 채팅방으로 자동 이동하는가?
- [ ] autoFocus가 설정되어 있는가?
- [ ] 반응형 디자인이 적용되어 있는가?

---

### 8. Frontend - CreateChatRoom Page

**목적**: 채팅방 생성 페이지

**위치**: `src/app/(protected)/chat-rooms/create/page.tsx` (새 파일)

**구현 내용**:
```typescript
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CreateChatRoomForm } from '@/features/chat-room/components/CreateChatRoomForm';
import { ArrowLeft } from 'lucide-react';

export default function CreateChatRoomPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/chat-rooms">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              채팅방 목록
            </Button>
          </Link>
        </div>

        <CreateChatRoomForm />
      </div>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 채팅방 목록으로 돌아가기 버튼이 작동하는가?
- [ ] CreateChatRoomForm이 렌더링되는가?
- [ ] 반응형 디자인이 적용되어 있는가?
- [ ] 인증 체크가 (protected) 레이아웃에서 수행되는가?

---

## 추가 고려사항

### 필요한 shadcn-ui 컴포넌트

이미 설치된 컴포넌트:
- card
- button
- input
- label

추가로 필요한 컴포넌트 없음.

### Error Codes 확인

`src/features/chat-room/backend/error.ts` 파일에 `roomNameAlreadyExists` 에러 코드가 정의되어 있는지 확인하고, 없으면 추가해야 합니다.

---

## 구현 순서

1. Backend Error Codes 확인 및 추가 (필요시)
2. Backend Schema 확장 (CreateChatRoomRequest, CreateChatRoomResponse)
3. Backend Service 확장 (createChatRoom 함수)
4. Backend Route 확장 (POST /api/chat-rooms)
5. Frontend DTO 확장
6. Frontend Hook 구현 (useCreateChatRoom)
7. Frontend Component 구현 (CreateChatRoomForm)
8. Frontend Page 구현 (CreateChatRoomPage)
9. 통합 테스트 수행
10. 타입 체크 및 빌드

---

## 완료 기준

- [ ] 모든 백엔드 모듈이 구현되었는가?
- [ ] 모든 프론트엔드 모듈이 구현되었는가?
- [ ] TypeScript 타입 에러가 없는가?
- [ ] ESLint 에러가 없는가?
- [ ] 빌드가 성공하는가?
- [ ] 채팅방 생성 폼이 표시되는가?
- [ ] 폼 검증이 작동하는가?
- [ ] 채팅방 이름 중복 시 에러가 표시되는가?
- [ ] 채팅방 생성 성공 시 해당 채팅방으로 이동하는가?
- [ ] 취소 버튼이 작동하는가?
- [ ] 채팅방 목록 캐시가 업데이트되는가?

---

## 테스트 시나리오

1. **성공 시나리오**
   - 유효한 채팅방 이름으로 생성 성공
   - 생성된 채팅방으로 자동 이동
   - 채팅방 목록에 새 채팅방 표시

2. **실패 시나리오 - 중복 이름**
   - 이미 존재하는 채팅방 이름 입력
   - "이미 존재하는 채팅방 이름입니다" 에러 표시
   - 폼이 초기화되지 않고 유지

3. **실패 시나리오 - 유효성 검사**
   - 1자 이름 입력 → "최소 2자 이상" 에러
   - 101자 이름 입력 → "최대 100자" 에러
   - 공백만 입력 → "최소 2자 이상" 에러

4. **취소 시나리오**
   - 취소 버튼 클릭
   - 채팅방 목록으로 이동

5. **인증 시나리오**
   - 미인증 사용자 접근 → 로그인 페이지로 리디렉션 ((protected) 레이아웃에서 처리)
