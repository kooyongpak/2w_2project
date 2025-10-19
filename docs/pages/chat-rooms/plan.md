# 채팅방 목록 페이지 구현 계획

## 개요

채팅방 목록 페이지는 로그인한 사용자가 개설된 모든 채팅방을 조회하고, 원하는 채팅방에 참여하거나 새 채팅방을 생성할 수 있는 페이지입니다. 인증이 필요하며, 채팅방 이름과 개설자 정보를 표시합니다.

### 구현 모듈 목록

| 모듈 이름 | 위치 | 설명 |
|----------|------|------|
| **Migration - chat_rooms Table** | `supabase/migrations/0003_create_chat_rooms_table.sql` | 채팅방 테이블 생성 |
| **Backend - ChatRoom Error Codes** | `src/features/chat-room/backend/error.ts` | 채팅방 관련 에러 코드 정의 |
| **Backend - ChatRoom Schema** | `src/features/chat-room/backend/schema.ts` | 채팅방 목록 조회 스키마 |
| **Backend - ChatRoom Service** | `src/features/chat-room/backend/service.ts` | 채팅방 목록 조회 비즈니스 로직 |
| **Backend - ChatRoom Route** | `src/features/chat-room/backend/route.ts` | Hono 라우터 (`GET /api/chat-rooms`) |
| **Frontend - ChatRoom DTO** | `src/features/chat-room/lib/dto.ts` | 클라이언트용 스키마 재노출 |
| **Frontend - useChatRooms Hook** | `src/features/chat-room/hooks/useChatRooms.ts` | 채팅방 목록 조회 React Query 훅 |
| **Frontend - ChatRoomList Component** | `src/features/chat-room/components/chat-room-list.tsx` | 채팅방 목록 표시 컴포넌트 |
| **Frontend - ChatRoomItem Component** | `src/features/chat-room/components/chat-room-item.tsx` | 개별 채팅방 항목 컴포넌트 |
| **Frontend - EmptyRoomList Component** | `src/features/chat-room/components/empty-room-list.tsx` | 빈 목록 표시 컴포넌트 |
| **Frontend - ChatRooms Page** | `src/app/(protected)/chat-rooms/page.tsx` | 채팅방 목록 페이지 |

---

## 다이어그램

### 모듈 간 관계도

```mermaid
graph TB
    subgraph Frontend
        A[chat-rooms/page.tsx] --> B[ChatRoomList]
        B --> C[useChatRooms]
        B --> D[ChatRoomItem]
        B --> E[EmptyRoomList]
        B --> F[CreateRoomButton]

        C --> G[API Client]
        D --> H[Next Link]
        F --> H
    end

    subgraph Backend
        G --> I[Auth Middleware]
        I --> J[GET /api/chat-rooms]

        J --> K[ChatRoom Service]
        K --> L[(chat_rooms table)]
        K --> M[(users table)]
    end

    subgraph Shared
        I --> N[useAuthStore]
    end
```

### 채팅방 목록 조회 플로우

```mermaid
sequenceDiagram
    participant U as User
    participant P as ChatRoomsPage
    participant H as useChatRooms
    participant A as API Client
    participant M as Auth Middleware
    participant R as ChatRoom Route
    participant S as ChatRoom Service
    participant DB as Supabase

    U->>P: 페이지 접속
    P->>H: useQuery 실행
    H->>A: GET /api/chat-rooms
    A->>M: Request with JWT token
    M->>M: verifyToken(token)
    alt Invalid token
        M-->>A: 401 Unauthorized
        A-->>H: Error
        H->>U: 로그인 페이지로 리디렉션
    else Valid token
        M->>R: Request with user info
        R->>S: getChatRooms()
        S->>DB: SELECT chat_rooms JOIN users
        DB-->>S: Chat rooms data
        S-->>R: success(rooms)
        R-->>A: Response
        A-->>H: Response
        alt Empty list
            H->>P: rooms = []
            P->>U: "개설된 채팅방이 없습니다" 표시
        else Has rooms
            H->>P: rooms data
            P->>U: 채팅방 목록 표시
        end
    end
```

---

## Implementation Plan

### 1. Migration - chat_rooms Table (`supabase/migrations/0003_create_chat_rooms_table.sql`)

**목적**: 채팅방 테이블 생성

**구현 내용**:
```sql
-- Migration: create chat_rooms table
-- Ensures pgcrypto available for gen_random_uuid
create extension if not exists "pgcrypto";

-- Create chat_rooms table
create table if not exists public.chat_rooms (
  room_id uuid primary key default gen_random_uuid(),
  room_name varchar(100) unique not null,
  creator_id uuid not null references public.users(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.chat_rooms is 'Chat rooms for the chat service';
comment on column public.chat_rooms.room_id is 'Unique room identifier';
comment on column public.chat_rooms.room_name is 'Room name (unique, 2-100 characters)';
comment on column public.chat_rooms.creator_id is 'User ID who created this room';

-- Create indexes for performance
create index if not exists idx_chat_rooms_creator_id on public.chat_rooms(creator_id);
create index if not exists idx_chat_rooms_created_at on public.chat_rooms(created_at desc);

-- Create updated_at trigger
create trigger update_chat_rooms_updated_at
before update on public.chat_rooms
for each row
execute function update_updated_at_column();

-- Disable RLS (as per project guidelines)
alter table if exists public.chat_rooms disable row level security;
```

**QA Sheet**:
- [ ] 테이블이 성공적으로 생성되는가?
- [ ] room_name에 UNIQUE 제약이 있는가?
- [ ] creator_id가 users 테이블을 참조하는가?
- [ ] 인덱스가 생성되는가?
- [ ] updated_at 트리거가 작동하는가?

---

### 2. Backend - ChatRoom Error Codes (`src/features/chat-room/backend/error.ts`)

**목적**: 채팅방 관련 에러 코드 정의

**구현 내용**:
```typescript
export const chatRoomErrorCodes = {
  validationError: 'CHAT_ROOM_VALIDATION_ERROR',
  roomNotFound: 'ROOM_NOT_FOUND',
  roomNameAlreadyExists: 'ROOM_NAME_ALREADY_EXISTS',
  databaseError: 'CHAT_ROOM_DATABASE_ERROR',
  unauthorized: 'UNAUTHORIZED',
} as const;

export type ChatRoomErrorCode = (typeof chatRoomErrorCodes)[keyof typeof chatRoomErrorCodes];
```

**QA Sheet**:
- [ ] 모든 에러 코드가 const assertion으로 정의되어 있는가?
- [ ] TypeScript 타입 추론이 올바르게 작동하는가?

---

### 3. Backend - ChatRoom Schema (`src/features/chat-room/backend/schema.ts`)

**목적**: 채팅방 목록 조회 스키마

**구현 내용**:
```typescript
import { z } from 'zod';

// 채팅방 항목
export const ChatRoomItemSchema = z.object({
  room_id: z.string().uuid(),
  room_name: z.string(),
  creator_id: z.string().uuid(),
  creator_nickname: z.string(),
  created_at: z.string(),
});

export type ChatRoomItem = z.infer<typeof ChatRoomItemSchema>;

// 채팅방 목록 응답
export const ChatRoomsListResponseSchema = z.object({
  rooms: z.array(ChatRoomItemSchema),
  total: z.number(),
});

export type ChatRoomsListResponse = z.infer<typeof ChatRoomsListResponseSchema>;

// 페이지네이션 파라미터 (향후 확장)
export const ChatRoomsPaginationParamsSchema = z.object({
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(20),
});

export type ChatRoomsPaginationParams = z.infer<typeof ChatRoomsPaginationParamsSchema>;
```

**Unit Tests**:
```typescript
describe('ChatRoomItemSchema', () => {
  it('should validate correct chat room item', () => {
    const data = {
      room_id: '123e4567-e89b-12d3-a456-426614174000',
      room_name: 'Test Room',
      creator_id: '123e4567-e89b-12d3-a456-426614174001',
      creator_nickname: 'TestUser',
      created_at: '2024-01-01T00:00:00Z',
    };
    expect(() => ChatRoomItemSchema.parse(data)).not.toThrow();
  });

  it('should reject invalid room_id', () => {
    const data = {
      room_id: 'invalid-uuid',
      room_name: 'Test Room',
      creator_id: '123e4567-e89b-12d3-a456-426614174001',
      creator_nickname: 'TestUser',
      created_at: '2024-01-01T00:00:00Z',
    };
    expect(() => ChatRoomItemSchema.parse(data)).toThrow();
  });
});
```

**QA Sheet**:
- [ ] 모든 필수 필드가 정의되어 있는가?
- [ ] UUID 검증이 올바르게 작동하는가?
- [ ] TypeScript 타입이 올바르게 추론되는가?

---

### 4. Backend - ChatRoom Service (`src/features/chat-room/backend/service.ts`)

**목적**: 채팅방 목록 조회 비즈니스 로직

**구현 내용**:
```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { chatRoomErrorCodes, type ChatRoomErrorCode } from './error';
import type { ChatRoomsListResponse, ChatRoomItem } from './schema';

const CHAT_ROOMS_TABLE = 'chat_rooms';
const USERS_TABLE = 'users';

/**
 * 채팅방 목록 조회
 */
export const getChatRooms = async (
  client: SupabaseClient
): Promise<HandlerResult<ChatRoomsListResponse, ChatRoomErrorCode, unknown>> => {
  const { data: rooms, error } = await client
    .from(CHAT_ROOMS_TABLE)
    .select(`
      room_id,
      room_name,
      creator_id,
      created_at,
      users!creator_id (
        nickname
      )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    return failure(
      500,
      chatRoomErrorCodes.databaseError,
      '채팅방 목록 조회 중 오류가 발생했습니다.',
      error
    );
  }

  // Transform data to match schema
  const transformedRooms: ChatRoomItem[] = (rooms || []).map((room: any) => ({
    room_id: room.room_id,
    room_name: room.room_name,
    creator_id: room.creator_id,
    creator_nickname: room.users?.nickname || '알 수 없음',
    created_at: room.created_at,
  }));

  const response: ChatRoomsListResponse = {
    rooms: transformedRooms,
    total: transformedRooms.length,
  };

  return success(response, 200);
};
```

**Unit Tests**:
```typescript
describe('getChatRooms', () => {
  it('should return chat rooms list', async () => {
    const mockRooms = [
      {
        room_id: 'room-1',
        room_name: 'Room 1',
        creator_id: 'user-1',
        created_at: '2024-01-01T00:00:00Z',
        users: { nickname: 'User1' },
      },
    ];
    mockSupabase.from().select().order.mockResolvedValue({ data: mockRooms, error: null });

    const result = await getChatRooms(mockSupabase);

    expect(result.ok).toBe(true);
    expect(result.data.rooms).toHaveLength(1);
    expect(result.data.rooms[0].creator_nickname).toBe('User1');
  });

  it('should return empty list when no rooms exist', async () => {
    mockSupabase.from().select().order.mockResolvedValue({ data: [], error: null });

    const result = await getChatRooms(mockSupabase);

    expect(result.ok).toBe(true);
    expect(result.data.rooms).toHaveLength(0);
    expect(result.data.total).toBe(0);
  });

  it('should handle database error', async () => {
    mockSupabase.from().select().order.mockResolvedValue({
      data: null,
      error: new Error('DB Error'),
    });

    const result = await getChatRooms(mockSupabase);

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(chatRoomErrorCodes.databaseError);
  });
});
```

**QA Sheet**:
- [ ] 채팅방 목록이 생성 시간 역순으로 조회되는가?
- [ ] 개설자 닉네임이 JOIN되어 조회되는가?
- [ ] 빈 목록을 올바르게 처리하는가?
- [ ] 데이터베이스 에러를 올바르게 처리하는가?

---

### 5. Backend - ChatRoom Route (`src/features/chat-room/backend/route.ts`)

**목적**: Hono 라우터 정의

**구현 내용**:
```typescript
import type { Hono } from 'hono';
import { getSupabase, getLogger, type AppEnv } from '@/backend/hono/context';
import { requireAuth } from '@/backend/middleware/auth';
import { getChatRooms } from './service';
import { respond } from '@/backend/http/response';

export const registerChatRoomRoutes = (app: Hono<AppEnv>) => {
  // GET /api/chat-rooms - 채팅방 목록 조회
  app.get('/chat-rooms', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);

    logger.info('Fetching chat rooms list');

    const result = await getChatRooms(supabase);

    if (!result.ok) {
      logger.error('Failed to fetch chat rooms', result);
    }

    return respond(c, result);
  });
};
```

**QA Sheet**:
- [ ] requireAuth 미들웨어가 적용되어 있는가?
- [ ] 성공 시 200 상태 코드를 반환하는가?
- [ ] 실패 시 적절한 HTTP 상태 코드를 반환하는가?
- [ ] 로거가 적절히 사용되고 있는가?

---

### 6. Hono App에 ChatRoom Routes 등록

**위치**: `src/backend/hono/app.ts`

**변경 내용**:
```typescript
import { registerChatRoomRoutes } from '@/features/chat-room/backend/route';

// ... 기존 코드 ...

registerExampleRoutes(api);
registerSignupRoutes(api);
registerLoginRoutes(api);
registerUserRoutes(api);
registerChatRoomRoutes(api); // 추가

app.route('/api', api);
```

---

### 7. Frontend - ChatRoom DTO (`src/features/chat-room/lib/dto.ts`)

**목적**: 클라이언트용 스키마 재노출

**구현 내용**:
```typescript
export {
  ChatRoomItemSchema,
  ChatRoomsListResponseSchema,
  ChatRoomsPaginationParamsSchema,
  type ChatRoomItem,
  type ChatRoomsListResponse,
  type ChatRoomsPaginationParams,
} from '../backend/schema';
```

**QA Sheet**:
- [ ] 모든 필요한 타입이 재노출되어 있는가?

---

### 8. Frontend - useChatRooms Hook (`src/features/chat-room/hooks/useChatRooms.ts`)

**목적**: 채팅방 목록 조회 React Query 훅

**구현 내용**:
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import type { ChatRoomsListResponse } from '../lib/dto';

export const useChatRooms = () => {
  const { token, isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['chat-rooms'],
    queryFn: async () => {
      const response = await apiClient.get<ChatRoomsListResponse>('/api/chat-rooms', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data;
    },
    enabled: isAuthenticated && !!token,
    staleTime: 30 * 1000, // 30초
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

### 9. Frontend - ChatRoomList Component (`src/features/chat-room/components/chat-room-list.tsx`)

**목적**: 채팅방 목록 표시 컴포넌트

**구현 내용**:
```typescript
'use client';

import { ChatRoomItem } from './chat-room-item';
import { EmptyRoomList } from './empty-room-list';
import type { ChatRoomItem as ChatRoomItemType } from '../lib/dto';

interface ChatRoomListProps {
  rooms: ChatRoomItemType[];
}

export function ChatRoomList({ rooms }: ChatRoomListProps) {
  if (rooms.length === 0) {
    return <EmptyRoomList />;
  }

  return (
    <div className="space-y-3">
      {rooms.map((room) => (
        <ChatRoomItem key={room.room_id} room={room} />
      ))}
    </div>
  );
}
```

**QA Sheet**:
- [ ] 빈 목록일 때 EmptyRoomList가 표시되는가?
- [ ] 채팅방 목록이 올바르게 렌더링되는가?
- [ ] key prop이 올바르게 설정되어 있는가?

---

### 10. Frontend - ChatRoomItem Component (`src/features/chat-room/components/chat-room-item.tsx`)

**목적**: 개별 채팅방 항목 컴포넌트

**구현 내용**:
```typescript
'use client';

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { MessageSquare, User } from 'lucide-react';
import type { ChatRoomItem as ChatRoomItemType } from '../lib/dto';

interface ChatRoomItemProps {
  room: ChatRoomItemType;
}

export function ChatRoomItem({ room }: ChatRoomItemProps) {
  return (
    <Link href={`/chat-rooms/${room.room_id}`}>
      <Card className="hover:bg-gray-50 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <MessageSquare className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-semibold">{room.room_name}</h3>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User className="h-4 w-4" />
                <span>{room.creator_nickname}</span>
                <span className="text-gray-400">•</span>
                <span>{format(new Date(room.created_at), 'yyyy.MM.dd HH:mm')}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
```

**QA Sheet**:
- [ ] 채팅방 이름이 표시되는가?
- [ ] 개설자 닉네임이 표시되는가?
- [ ] 생성 일시가 올바른 형식으로 표시되는가?
- [ ] 클릭 시 해당 채팅방으로 이동하는가?
- [ ] hover 효과가 적용되는가?

---

### 11. Frontend - EmptyRoomList Component (`src/features/chat-room/components/empty-room-list.tsx`)

**목적**: 빈 목록 표시 컴포넌트

**구현 내용**:
```typescript
'use client';

import { MessageSquare } from 'lucide-react';

export function EmptyRoomList() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <MessageSquare className="h-16 w-16 text-gray-300 mb-4" />
      <h3 className="text-xl font-semibold text-gray-700 mb-2">
        개설된 채팅방이 없습니다
      </h3>
      <p className="text-gray-500">
        새로운 채팅방을 만들어보세요!
      </p>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 빈 목록 메시지가 표시되는가?
- [ ] 아이콘이 올바르게 표시되는가?
- [ ] 텍스트가 중앙 정렬되어 있는가?

---

### 12. Frontend - ChatRooms Page (`src/app/(protected)/chat-rooms/page.tsx`)

**목적**: 채팅방 목록 페이지

**구현 내용**:
```typescript
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ChatRoomList } from '@/features/chat-room/components/chat-room-list';
import { useChatRooms } from '@/features/chat-room/hooks/useChatRooms';
import { useLogout } from '@/features/user/hooks/useLogout';
import { Loader2, Plus, Home } from 'lucide-react';

type ChatRoomsPageProps = {
  params: Promise<Record<string, never>>;
};

export default function ChatRoomsPage({ params }: ChatRoomsPageProps) {
  void params;
  const { data, isLoading, error } = useChatRooms();
  const { logout } = useLogout();

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">채팅방 목록</h1>
          <div className="flex gap-2">
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                <Home className="h-4 w-4 mr-2" />
                대시보드
              </Button>
            </Link>
            <Button onClick={logout} variant="outline" size="sm">
              로그아웃
            </Button>
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 p-4">
            <p className="text-red-600">채팅방 목록을 불러오는데 실패했습니다.</p>
          </div>
        )}

        {data && (
          <>
            <ChatRoomList rooms={data.rooms} />

            <div className="flex justify-center pt-4">
              <Link href="/chat-rooms/create">
                <Button size="lg">
                  <Plus className="h-5 w-5 mr-2" />
                  채팅방 만들기
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
```

**QA Sheet**:
- [ ] 로딩 상태가 표시되는가?
- [ ] 에러 상태가 표시되는가?
- [ ] 채팅방 목록이 올바르게 표시되는가?
- [ ] 채팅방 만들기 버튼이 작동하는가?
- [ ] 대시보드 버튼이 작동하는가?
- [ ] 로그아웃 버튼이 작동하는가?
- [ ] 반응형 디자인이 적용되어 있는가?

---

## 추가 고려사항

### 필요한 shadcn-ui 컴포넌트

이미 설치된 컴포넌트:
- card (이미 사용 중)
- button (이미 사용 중)

추가로 필요한 컴포넌트 없음.

### 향후 확장 가능 기능

1. **페이지네이션**
   - 무한 스크롤 또는 페이지 번호 방식
   - `page`, `limit` 파라미터 활용

2. **검색 및 필터링**
   - 채팅방 이름으로 검색
   - 정렬 옵션 (이름, 생성일)

3. **추가 정보 표시**
   - 참여자 수
   - 최근 메시지 시간
   - 읽지 않은 메시지 수

---

## 구현 순서

1. Migration 파일 작성 (chat_rooms 테이블)
2. Backend 레이어 구현 (error, schema, service, route)
3. Hono 앱에 라우트 등록
4. Frontend 레이어 구현 (dto, hooks, components)
5. ChatRooms 페이지 구현
6. 통합 테스트 수행
7. 타입 체크 및 빌드

---

## 완료 기준

- [ ] Migration이 작성되고 Supabase에 적용 가능한가?
- [ ] 모든 모듈이 구현되었는가?
- [ ] TypeScript 타입 에러가 없는가?
- [ ] ESLint 에러가 없는가?
- [ ] 빌드가 성공하는가?
- [ ] 인증된 사용자만 채팅방 목록에 접근 가능한가?
- [ ] 채팅방 목록이 올바르게 표시되는가?
- [ ] 빈 목록일 때 적절한 메시지가 표시되는가?
- [ ] 채팅방 클릭 시 해당 채팅방으로 이동하는가?
- [ ] 채팅방 만들기 버튼이 작동하는가?
