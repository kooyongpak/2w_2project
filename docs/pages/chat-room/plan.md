# 채팅방 페이지 구현 계획

## 개요

채팅방 페이지(`/chat-rooms/[room_id]`)는 사용자가 실시간으로 텍스트 메시지와 이모티콘을 주고받을 수 있는 1-페이지 채팅 애플리케이션입니다.

**상태 관리 전략** (`@docs/state-management.md` 기반):
- **로컬 UI 상태**: `useReducer` (Flux 패턴) - 입력값, 답장 대상, 이모티콘 피커, 메뉴 표시 등
- **서버 상태**: `@tanstack/react-query` - 메시지 목록, 좋아요 수, 사용자 정보
- **실시간 상태**: `Supabase Realtime` + React Query invalidation

---

## 모듈 목록

### Backend Modules (7개)

1. **Module 1: Database Migration (chat_messages 테이블)**
   - 위치: `supabase/migrations/0004_create_chat_messages_table.sql`
   - 설명: 채팅 메시지 저장을 위한 테이블 생성

2. **Module 2: Database Migration (message_reactions 테이블)**
   - 위치: `supabase/migrations/0005_create_message_reactions_table.sql`
   - 설명: 메시지 반응(좋아요) 저장을 위한 테이블 생성

3. **Module 3: Backend Error Codes**
   - 위치: `src/features/message/backend/error.ts` (신규)
   - 설명: 메시지 관련 에러 코드 정의

4. **Module 4: Backend Schema**
   - 위치: `src/features/message/backend/schema.ts` (신규)
   - 설명: 메시지 전송/조회/반응 Zod 스키마 정의

5. **Module 5: Backend Service**
   - 위치: `src/features/message/backend/service.ts` (신규)
   - 설명: 메시지 CRUD 및 반응 비즈니스 로직

6. **Module 6: Backend Route**
   - 위치: `src/features/message/backend/route.ts` (신규)
   - 설명: Hono 라우터 정의 (메시지 관련 엔드포인트)

7. **Module 7: ChatRoom Backend Extension**
   - 위치: `src/features/chat-room/backend/service.ts`, `route.ts`, `schema.ts` (확장)
   - 설명: 채팅방 상세 조회 API 추가

### Frontend State Management (1개) - UI 상태만

8. **Module 8: Chat UI State (Reducer)**
   - 위치: `src/features/message/lib/chatReducer.ts` (신규)
   - 설명: Flux 패턴 기반 **로컬 UI 상태** 관리 (입력값, 답장 대상, 이모티콘 피커, 메뉴)

### Frontend Hooks (5개) - 서버 상태 관리

9. **Module 9: useChatRoomDetail Hook**
   - 위치: `src/features/chat-room/hooks/useChatRoomDetail.ts` (신규)
   - 설명: 채팅방 상세 정보 조회 (React Query)

10. **Module 10: useMessages Hook**
    - 위치: `src/features/message/hooks/useMessages.ts` (신규)
    - 설명: 메시지 목록 조회 + Realtime 구독 (React Query)

11. **Module 11: useSendMessage Hook**
    - 위치: `src/features/message/hooks/useSendMessage.ts` (신규)
    - 설명: 메시지 전송 mutation (React Query)

12. **Module 12: useAddReaction Hook**
    - 위치: `src/features/message/hooks/useAddReaction.ts` (신규)
    - 설명: 좋아요 추가 mutation (React Query)

13. **Module 13: useDeleteReaction Hook**
    - 위치: `src/features/message/hooks/useDeleteReaction.ts` (신규)
    - 설명: 좋아요 삭제 mutation (React Query)

### Frontend Components (7개)

14. **Module 14: ChatRoomHeader Component**
    - 위치: `src/features/message/components/ChatRoomHeader.tsx` (신규)
    - 설명: 채팅방 이름, 뒤로가기 버튼

15. **Module 15: MessageList Component**
    - 위치: `src/features/message/components/MessageList.tsx` (신규)
    - 설명: 메시지 목록 렌더링, 자동 스크롤

16. **Module 16: MessageItem Component**
    - 위치: `src/features/message/components/MessageItem.tsx` (신규)
    - 설명: 개별 메시지 아이템 (텍스트/이모티콘, 답장, 좋아요)

17. **Module 17: MessageMenu Component**
    - 위치: `src/features/message/components/MessageMenu.tsx` (신규)
    - 설명: 메시지 메뉴 (답장/좋아요/삭제)

18. **Module 18: MessageInput Component**
    - 위치: `src/features/message/components/MessageInput.tsx` (신규)
    - 설명: 텍스트 입력 필드, 전송 버튼, Enter 키 처리

19. **Module 19: EmoticonPicker Component**
    - 위치: `src/features/message/components/EmoticonPicker.tsx` (신규)
    - 설명: 이모티콘 선택 팝업

20. **Module 20: ReplyPreview Component**
    - 위치: `src/features/message/components/ReplyPreview.tsx` (신규)
    - 설명: 답장 미리보기 (입력창 위)

### Frontend Page & DTO (2개)

21. **Module 21: ChatRoomPage**
    - 위치: `src/app/(protected)/chat-rooms/[room_id]/page.tsx` (수정)
    - 설명: 채팅방 메인 페이지

22. **Module 22: Message DTO**
    - 위치: `src/features/message/lib/dto.ts` (신규)
    - 설명: Backend schema 재노출

23. **Module 23: ChatRoom DTO Extension**
    - 위치: `src/features/chat-room/lib/dto.ts` (확장)
    - 설명: 채팅방 상세 schema 추가

### Shared (1개)

24. **Module 24: Emoticon Constants**
    - 위치: `src/constants/emoticons.ts` (신규)
    - 설명: 이모티콘 목록 정의

---

## Diagram

### 전체 아키텍처 (상태 관리 분리)

```mermaid
graph TB
    subgraph "Page Layer"
        Page[ChatRoomPage<br/>/chat-rooms/room_id]
    end

    subgraph "Component Layer"
        Header[ChatRoomHeader]
        MessageList[MessageList]
        MessageItem[MessageItem]
        MessageMenu[MessageMenu]
        MessageInput[MessageInput]
        EmoticonPicker[EmoticonPicker]
        ReplyPreview[ReplyPreview]
    end

    subgraph "Server State Layer (React Query)"
        DetailHook[useChatRoomDetail<br/>채팅방 상세]
        MessagesHook[useMessages<br/>메시지 목록 + Realtime]
        SendHook[useSendMessage<br/>메시지 전송]
        ReactionAddHook[useAddReaction<br/>좋아요 추가]
        ReactionDelHook[useDeleteReaction<br/>좋아요 삭제]
    end

    subgraph "Local UI State Layer (Flux)"
        Reducer[chatReducer<br/>UI State Only]
        State["ChatUIState<br/>- currentInput<br/>- inputType<br/>- replyTarget<br/>- showEmoticonPicker<br/>- activeMenuMessageId"]
    end

    subgraph "Backend API"
        Route[route.ts<br/>GET :id<br/>GET :id/messages<br/>POST :id/messages<br/>POST/DELETE reactions]
        Service[service.ts]
        Schema[schema.ts]
    end

    subgraph "Database"
        ChatRoomsTable[(chat_rooms)]
        MessagesTable[(chat_messages)]
        ReactionsTable[(message_reactions)]
    end

    Page --> Header
    Page --> MessageList
    Page --> MessageInput

    MessageList --> MessageItem
    MessageItem --> MessageMenu
    MessageInput --> EmoticonPicker
    MessageInput --> ReplyPreview

    Page --> DetailHook
    Page --> MessagesHook
    MessageInput --> SendHook
    MessageMenu --> ReactionAddHook
    MessageMenu --> ReactionDelHook

    MessageInput --> Reducer
    EmoticonPicker --> Reducer
    MessageMenu --> Reducer
    ReplyPreview --> Reducer
    Reducer --> State
    State --> MessageInput
    State --> EmoticonPicker
    State --> MessageMenu
    State --> ReplyPreview

    DetailHook --> Route
    MessagesHook --> Route
    SendHook --> Route
    ReactionAddHook --> Route
    ReactionDelHook --> Route

    MessagesHook -.Supabase Realtime.-> MessagesTable

    Route --> Service
    Service --> Schema
    Service --> ChatRoomsTable
    Service --> MessagesTable
    Service --> ReactionsTable
```

### Flux 패턴 데이터 흐름 (UI 상태만)

```mermaid
sequenceDiagram
    participant User
    participant View as MessageInput
    participant Dispatch as dispatch (UI)
    participant Reducer as chatReducer
    participant State as ChatUIState
    participant RQ as React Query
    participant API as Backend API

    Note over User,API: 텍스트 입력 (로컬 UI 상태)
    User->>View: 텍스트 입력
    View->>Dispatch: UPDATE_INPUT
    Dispatch->>Reducer: action
    Reducer->>State: currentInput 업데이트
    State->>View: 리렌더링

    Note over User,API: 메시지 전송 (서버 상태)
    User->>View: 전송 버튼 클릭
    View->>RQ: useSendMessage.mutate()
    RQ->>API: POST /api/chat-rooms/:id/messages
    API-->>RQ: 성공
    RQ->>RQ: invalidateQueries(['messages'])
    RQ->>View: 리렌더링 (새 메시지 포함)
    View->>Dispatch: CLEAR_INPUT
    Dispatch->>Reducer: action
    Reducer->>State: input 초기화

    Note over User,API: 답장 선택 (로컬 UI 상태)
    User->>View: 메시지 메뉴 > 답장 클릭
    View->>Dispatch: SET_REPLY_TARGET
    Dispatch->>Reducer: action
    Reducer->>State: replyTarget 설정
    State->>View: 답장 미리보기 표시
```

### 서버 상태 vs 로컬 UI 상태

```mermaid
graph LR
    subgraph "서버 상태 (React Query)"
        RQ1[messages 목록]
        RQ2[like_count]
        RQ3[is_liked_by_me]
        RQ4[채팅방 상세 정보]
    end

    subgraph "로컬 UI 상태 (useReducer)"
        UI1[currentInput]
        UI2[inputType]
        UI3[replyTarget]
        UI4[showEmoticonPicker]
        UI5[activeMenuMessageId]
    end

    RQ1 -.fetch/invalidate.-> DB[(Database)]
    RQ2 -.fetch/invalidate.-> DB
    RQ3 -.fetch/invalidate.-> DB
    RQ4 -.fetch/invalidate.-> DB

    UI1 --> Component[Components]
    UI2 --> Component
    UI3 --> Component
    UI4 --> Component
    UI5 --> Component
```

---

## Implementation Plan

### Module 1: Database Migration (chat_messages 테이블)

**파일:** `supabase/migrations/0004_create_chat_messages_table.sql`

**구현 내용:**
```sql
-- Migration: create chat_messages table
create extension if not exists "pgcrypto";

create table if not exists public.chat_messages (
  message_id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(room_id) on delete cascade,
  sender_id uuid not null references public.users(user_id) on delete cascade,
  message_type varchar(20) not null check (message_type in ('text', 'emoticon')),
  content text not null,
  reply_to_message_id uuid references public.chat_messages(message_id) on delete set null,
  sent_at timestamptz not null default now()
);

comment on table public.chat_messages is 'Chat messages in chat rooms';
comment on column public.chat_messages.message_id is 'Unique message identifier';
comment on column public.chat_messages.room_id is 'Room this message belongs to';
comment on column public.chat_messages.sender_id is 'User who sent this message';
comment on column public.chat_messages.message_type is 'Type of message: text or emoticon';
comment on column public.chat_messages.content is 'Message content';
comment on column public.chat_messages.reply_to_message_id is 'Original message ID if this is a reply';

-- Indexes for performance
create index if not exists idx_chat_messages_room_id on public.chat_messages(room_id, sent_at desc);
create index if not exists idx_chat_messages_sender_id on public.chat_messages(sender_id);
create index if not exists idx_chat_messages_reply_to on public.chat_messages(reply_to_message_id);

-- Disable RLS
alter table if exists public.chat_messages disable row level security;
```

**Unit Tests:**
- [ ] chat_messages 테이블이 정상적으로 생성되는지 확인
- [ ] message_type enum이 'text', 'emoticon' 값만 허용하는지 확인
- [ ] room_id, sender_id의 foreign key 제약이 작동하는지 확인
- [ ] reply_to_message_id self-reference FK가 작동하는지 확인
- [ ] 인덱스가 정상적으로 생성되는지 확인

---

### Module 2: Database Migration (message_reactions 테이블)

**파일:** `supabase/migrations/0005_create_message_reactions_table.sql`

**구현 내용:**
```sql
-- Migration: create message_reactions table
create extension if not exists "pgcrypto";

create table if not exists public.message_reactions (
  reaction_id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.chat_messages(message_id) on delete cascade,
  user_id uuid not null references public.users(user_id) on delete cascade,
  reaction_type varchar(20) not null check (reaction_type in ('like')),
  created_at timestamptz not null default now(),
  unique(message_id, user_id, reaction_type)
);

comment on table public.message_reactions is 'User reactions to messages (likes)';
comment on column public.message_reactions.reaction_id is 'Unique reaction identifier';
comment on column public.message_reactions.message_id is 'Message being reacted to';
comment on column public.message_reactions.user_id is 'User who added the reaction';
comment on column public.message_reactions.reaction_type is 'Type of reaction (currently only like)';

-- Indexes for performance
create index if not exists idx_message_reactions_message_id on public.message_reactions(message_id);
create index if not exists idx_message_reactions_user_id on public.message_reactions(user_id);

-- Disable RLS
alter table if exists public.message_reactions disable row level security;
```

**Unit Tests:**
- [ ] message_reactions 테이블이 정상적으로 생성되는지 확인
- [ ] UNIQUE 제약 조건이 작동하는지 확인 (같은 사용자가 같은 메시지에 중복 좋아요 불가)
- [ ] reaction_type 제약 조건이 작동하는지 확인
- [ ] CASCADE 삭제가 작동하는지 확인

---

### Module 3: Backend Error Codes

**파일:** `src/features/message/backend/error.ts`

**구현 내용:**
```typescript
export const messageErrorCodes = {
  validationError: 'MESSAGE_VALIDATION_ERROR',
  messageNotFound: 'MESSAGE_NOT_FOUND',
  roomNotFound: 'ROOM_NOT_FOUND',
  emptyContent: 'EMPTY_CONTENT',
  unauthorized: 'UNAUTHORIZED',
  reactionAlreadyExists: 'REACTION_ALREADY_EXISTS',
  reactionNotFound: 'REACTION_NOT_FOUND',
  notMessageOwner: 'NOT_MESSAGE_OWNER',
  databaseError: 'MESSAGE_DATABASE_ERROR',
} as const;

export type MessageErrorCode = (typeof messageErrorCodes)[keyof typeof messageErrorCodes];
```

---

### Module 4: Backend Schema

**파일:** `src/features/message/backend/schema.ts`

**구현 내용:**
```typescript
import { z } from 'zod';

// 메시지 타입
export const MessageTypeSchema = z.enum(['text', 'emoticon']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

// 메시지 전송 요청
export const SendMessageRequestSchema = z.object({
  message_type: MessageTypeSchema,
  content: z
    .string()
    .min(1, { message: '메시지 내용을 입력해주세요.' })
    .max(1000, { message: '메시지는 최대 1000자까지 가능합니다.' })
    .trim(),
  reply_to_message_id: z.string().uuid().optional(),
});

export type SendMessageRequest = z.infer<typeof SendMessageRequestSchema>;

// 메시지 아이템
export const MessageItemSchema = z.object({
  message_id: z.string().uuid(),
  room_id: z.string().uuid(),
  sender_id: z.string().uuid(),
  sender_nickname: z.string(),
  message_type: MessageTypeSchema,
  content: z.string(),
  reply_to_message_id: z.string().uuid().nullable(),
  reply_to_content: z.string().nullable(),
  reply_to_sender_nickname: z.string().nullable(),
  sent_at: z.string(),
  like_count: z.number().int().nonnegative(),
  is_liked_by_me: z.boolean(),
});

export type MessageItem = z.infer<typeof MessageItemSchema>;

// 메시지 목록 응답
export const MessagesListResponseSchema = z.object({
  messages: z.array(MessageItemSchema),
  total: z.number(),
});

export type MessagesListResponse = z.infer<typeof MessagesListResponseSchema>;

// 메시지 전송 응답
export const SendMessageResponseSchema = MessageItemSchema;
export type SendMessageResponse = z.infer<typeof SendMessageResponseSchema>;

// 반응 타입
export const ReactionTypeSchema = z.enum(['like']);
export type ReactionType = z.infer<typeof ReactionTypeSchema>;

// 반응 추가 요청
export const AddReactionRequestSchema = z.object({
  reaction_type: ReactionTypeSchema,
});

export type AddReactionRequest = z.infer<typeof AddReactionRequestSchema>;

// 반응 추가 응답
export const AddReactionResponseSchema = z.object({
  reaction_id: z.string().uuid(),
  message_id: z.string().uuid(),
  user_id: z.string().uuid(),
  reaction_type: ReactionTypeSchema,
  created_at: z.string(),
});

export type AddReactionResponse = z.infer<typeof AddReactionResponseSchema>;
```

**Unit Tests:**
```typescript
describe('SendMessageRequestSchema', () => {
  it('텍스트 메시지 유효성 검사 통과', () => {
    const data = { message_type: 'text', content: 'Hello' };
    expect(() => SendMessageRequestSchema.parse(data)).not.toThrow();
  });

  it('빈 메시지는 실패', () => {
    const data = { message_type: 'text', content: '' };
    expect(() => SendMessageRequestSchema.parse(data)).toThrow();
  });

  it('답장 메시지 검증', () => {
    const data = {
      message_type: 'text',
      content: 'Reply',
      reply_to_message_id: '123e4567-e89b-12d3-a456-426614174000',
    };
    expect(() => SendMessageRequestSchema.parse(data)).not.toThrow();
  });
});
```

---

### Module 5: Backend Service

**파일:** `src/features/message/backend/service.ts`

**구현 내용:**
```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { messageErrorCodes, type MessageErrorCode } from './error';
import type {
  SendMessageRequest,
  SendMessageResponse,
  MessagesListResponse,
  MessageItem,
  AddReactionRequest,
  AddReactionResponse,
} from './schema';

const MESSAGES_TABLE = 'chat_messages';
const REACTIONS_TABLE = 'message_reactions';
const USERS_TABLE = 'users';
const ROOMS_TABLE = 'chat_rooms';

/**
 * 채팅방 메시지 목록 조회
 */
export const getMessages = async (
  client: SupabaseClient,
  roomId: string,
  userId: string,
  limit: number = 100
): Promise<HandlerResult<MessagesListResponse, MessageErrorCode, unknown>> => {
  // 1. 채팅방 존재 여부 확인
  const { data: room, error: roomError } = await client
    .from(ROOMS_TABLE)
    .select('room_id')
    .eq('room_id', roomId)
    .maybeSingle();

  if (roomError || !room) {
    return failure(404, messageErrorCodes.roomNotFound, '존재하지 않는 채팅방입니다.', roomError);
  }

  // 2. 메시지 조회 (sender, reply_to 정보 포함)
  const { data: messages, error } = await client
    .from(MESSAGES_TABLE)
    .select(
      `
      message_id,
      room_id,
      sender_id,
      message_type,
      content,
      reply_to_message_id,
      sent_at,
      sender:users!sender_id(nickname),
      reply_to:chat_messages!reply_to_message_id(
        content,
        sender:users!sender_id(nickname)
      )
    `
    )
    .eq('room_id', roomId)
    .order('sent_at', { ascending: true })
    .limit(limit);

  if (error) {
    return failure(500, messageErrorCodes.databaseError, '메시지 조회 중 오류가 발생했습니다.', error);
  }

  // 3. 각 메시지의 좋아요 수 및 내가 좋아요 했는지 조회
  const messageIds = messages?.map((m: any) => m.message_id) || [];

  const { data: reactions, error: reactionsError } = await client
    .from(REACTIONS_TABLE)
    .select('message_id, user_id, reaction_type')
    .in('message_id', messageIds);

  if (reactionsError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '반응 조회 중 오류가 발생했습니다.',
      reactionsError
    );
  }

  // 4. 데이터 변환
  const transformedMessages: MessageItem[] = (messages || []).map((msg: any) => {
    const msgReactions = reactions?.filter((r: any) => r.message_id === msg.message_id) || [];
    const likeCount = msgReactions.filter((r: any) => r.reaction_type === 'like').length;
    const isLikedByMe = msgReactions.some((r: any) => r.user_id === userId && r.reaction_type === 'like');

    return {
      message_id: msg.message_id,
      room_id: msg.room_id,
      sender_id: msg.sender_id,
      sender_nickname: msg.sender?.nickname || '알 수 없음',
      message_type: msg.message_type,
      content: msg.content,
      reply_to_message_id: msg.reply_to_message_id,
      reply_to_content: msg.reply_to?.content || null,
      reply_to_sender_nickname: msg.reply_to?.sender?.nickname || null,
      sent_at: msg.sent_at,
      like_count: likeCount,
      is_liked_by_me: isLikedByMe,
    };
  });

  return success(
    {
      messages: transformedMessages,
      total: transformedMessages.length,
    },
    200
  );
};

/**
 * 메시지 전송
 */
export const sendMessage = async (
  client: SupabaseClient,
  roomId: string,
  userId: string,
  request: SendMessageRequest
): Promise<HandlerResult<SendMessageResponse, MessageErrorCode, unknown>> => {
  const { message_type, content, reply_to_message_id } = request;

  // 1. 채팅방 존재 여부 확인
  const { data: room, error: roomError } = await client
    .from(ROOMS_TABLE)
    .select('room_id')
    .eq('room_id', roomId)
    .maybeSingle();

  if (roomError || !room) {
    return failure(404, messageErrorCodes.roomNotFound, '존재하지 않는 채팅방입니다.', roomError);
  }

  // 2. 답장인 경우 원본 메시지 존재 확인
  if (reply_to_message_id) {
    const { data: originalMessage, error: msgError } = await client
      .from(MESSAGES_TABLE)
      .select('message_id')
      .eq('message_id', reply_to_message_id)
      .eq('room_id', roomId)
      .maybeSingle();

    if (msgError || !originalMessage) {
      return failure(404, messageErrorCodes.messageNotFound, '답장할 메시지를 찾을 수 없습니다.', msgError);
    }
  }

  // 3. 메시지 저장
  const { data: newMessage, error: insertError } = await client
    .from(MESSAGES_TABLE)
    .insert({
      room_id: roomId,
      sender_id: userId,
      message_type,
      content,
      reply_to_message_id: reply_to_message_id || null,
    })
    .select(
      `
      message_id,
      room_id,
      sender_id,
      message_type,
      content,
      reply_to_message_id,
      sent_at,
      sender:users!sender_id(nickname),
      reply_to:chat_messages!reply_to_message_id(
        content,
        sender:users!sender_id(nickname)
      )
    `
    )
    .single();

  if (insertError || !newMessage) {
    return failure(500, messageErrorCodes.databaseError, '메시지 전송 중 오류가 발생했습니다.', insertError);
  }

  // 4. 응답 데이터 변환
  const response: SendMessageResponse = {
    message_id: newMessage.message_id,
    room_id: newMessage.room_id,
    sender_id: newMessage.sender_id,
    sender_nickname: (newMessage as any).sender?.nickname || '알 수 없음',
    message_type: newMessage.message_type,
    content: newMessage.content,
    reply_to_message_id: newMessage.reply_to_message_id,
    reply_to_content: (newMessage as any).reply_to?.content || null,
    reply_to_sender_nickname: (newMessage as any).reply_to?.sender?.nickname || null,
    sent_at: newMessage.sent_at,
    like_count: 0,
    is_liked_by_me: false,
  };

  return success(response, 201);
};

/**
 * 메시지에 반응 추가
 */
export const addReaction = async (
  client: SupabaseClient,
  messageId: string,
  userId: string,
  request: AddReactionRequest
): Promise<HandlerResult<AddReactionResponse, MessageErrorCode, unknown>> => {
  const { reaction_type } = request;

  // 1. 메시지 존재 확인
  const { data: message, error: msgError } = await client
    .from(MESSAGES_TABLE)
    .select('message_id')
    .eq('message_id', messageId)
    .maybeSingle();

  if (msgError || !message) {
    return failure(404, messageErrorCodes.messageNotFound, '메시지를 찾을 수 없습니다.', msgError);
  }

  // 2. 이미 반응했는지 확인
  const { data: existing, error: checkError } = await client
    .from(REACTIONS_TABLE)
    .select('reaction_id')
    .eq('message_id', messageId)
    .eq('user_id', userId)
    .eq('reaction_type', reaction_type)
    .maybeSingle();

  if (checkError) {
    return failure(500, messageErrorCodes.databaseError, '반응 확인 중 오류가 발생했습니다.', checkError);
  }

  if (existing) {
    return failure(409, messageErrorCodes.reactionAlreadyExists, '이미 반응을 추가했습니다.');
  }

  // 3. 반응 추가
  const { data: reaction, error: insertError } = await client
    .from(REACTIONS_TABLE)
    .insert({
      message_id: messageId,
      user_id: userId,
      reaction_type,
    })
    .select()
    .single();

  if (insertError || !reaction) {
    return failure(500, messageErrorCodes.databaseError, '반응 추가 중 오류가 발생했습니다.', insertError);
  }

  return success(reaction as AddReactionResponse, 201);
};

/**
 * 메시지 반응 삭제
 */
export const deleteReaction = async (
  client: SupabaseClient,
  messageId: string,
  userId: string,
  reactionType: string
): Promise<HandlerResult<void, MessageErrorCode, unknown>> => {
  // 1. 반응 존재 확인 및 소유권 확인
  const { data: reaction, error: checkError } = await client
    .from(REACTIONS_TABLE)
    .select('reaction_id')
    .eq('message_id', messageId)
    .eq('user_id', userId)
    .eq('reaction_type', reactionType)
    .maybeSingle();

  if (checkError) {
    return failure(500, messageErrorCodes.databaseError, '반응 확인 중 오류가 발생했습니다.', checkError);
  }

  if (!reaction) {
    return failure(404, messageErrorCodes.reactionNotFound, '삭제할 반응을 찾을 수 없습니다.');
  }

  // 2. 반응 삭제
  const { error: deleteError } = await client.from(REACTIONS_TABLE).delete().eq('reaction_id', reaction.reaction_id);

  if (deleteError) {
    return failure(500, messageErrorCodes.databaseError, '반응 삭제 중 오류가 발생했습니다.', deleteError);
  }

  return success(undefined, 204);
};

/**
 * 답장 삭제 (본인 메시지만)
 */
export const deleteReply = async (
  client: SupabaseClient,
  messageId: string,
  userId: string
): Promise<HandlerResult<void, MessageErrorCode, unknown>> => {
  // 1. 메시지 존재 및 소유권 확인
  const { data: message, error: checkError } = await client
    .from(MESSAGES_TABLE)
    .select('message_id, sender_id, reply_to_message_id')
    .eq('message_id', messageId)
    .maybeSingle();

  if (checkError || !message) {
    return failure(404, messageErrorCodes.messageNotFound, '메시지를 찾을 수 없습니다.', checkError);
  }

  if (message.sender_id !== userId) {
    return failure(403, messageErrorCodes.notMessageOwner, '본인의 메시지만 삭제할 수 있습니다.');
  }

  if (!message.reply_to_message_id) {
    return failure(400, messageErrorCodes.validationError, '답장 메시지가 아닙니다.');
  }

  // 2. 메시지 삭제
  const { error: deleteError } = await client.from(MESSAGES_TABLE).delete().eq('message_id', messageId);

  if (deleteError) {
    return failure(500, messageErrorCodes.databaseError, '메시지 삭제 중 오류가 발생했습니다.', deleteError);
  }

  return success(undefined, 204);
};
```

**Unit Tests:**
```typescript
describe('getMessages', () => {
  it('메시지 목록 조회 성공', async () => {
    const result = await getMessages(mockSupabase, 'room-1', 'user-1');
    expect(result.ok).toBe(true);
    expect(result.data.messages[0].like_count).toBeGreaterThanOrEqual(0);
  });

  it('존재하지 않는 채팅방은 404', async () => {
    const result = await getMessages(mockSupabase, 'invalid-room', 'user-1');
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(messageErrorCodes.roomNotFound);
  });
});

describe('sendMessage', () => {
  it('텍스트 메시지 전송 성공', async () => {
    const request = { message_type: 'text', content: 'Hello!' };
    const result = await sendMessage(mockSupabase, 'room-1', 'user-1', request);
    expect(result.ok).toBe(true);
    expect(result.data.content).toBe('Hello!');
  });

  it('답장 메시지 전송 성공', async () => {
    const request = {
      message_type: 'text',
      content: 'Reply',
      reply_to_message_id: 'original-msg-id',
    };
    const result = await sendMessage(mockSupabase, 'room-1', 'user-1', request);
    expect(result.ok).toBe(true);
    expect(result.data.reply_to_message_id).toBe('original-msg-id');
  });
});

describe('addReaction', () => {
  it('좋아요 추가 성공', async () => {
    const request = { reaction_type: 'like' };
    const result = await addReaction(mockSupabase, 'msg-1', 'user-1', request);
    expect(result.ok).toBe(true);
    expect(result.data.reaction_type).toBe('like');
  });

  it('중복 좋아요는 실패', async () => {
    const request = { reaction_type: 'like' };
    await addReaction(mockSupabase, 'msg-1', 'user-1', request);
    const result = await addReaction(mockSupabase, 'msg-1', 'user-1', request);
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(messageErrorCodes.reactionAlreadyExists);
  });
});

describe('deleteReply', () => {
  it('본인 답장 삭제 성공', async () => {
    const result = await deleteReply(mockSupabase, 'reply-msg-id', 'user-1');
    expect(result.ok).toBe(true);
  });

  it('타인 답장 삭제 실패', async () => {
    const result = await deleteReply(mockSupabase, 'reply-msg-id', 'other-user');
    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe(messageErrorCodes.notMessageOwner);
  });
});
```

---

### Module 6: Backend Route

**파일:** `src/features/message/backend/route.ts`

**구현 내용:**
```typescript
import type { Hono } from 'hono';
import { getSupabase, getLogger, type AppEnv } from '@/backend/hono/context';
import { requireAuth } from '@/backend/middleware/auth';
import { SendMessageRequestSchema, AddReactionRequestSchema } from './schema';
import { getMessages, sendMessage, addReaction, deleteReaction, deleteReply } from './service';
import { respond, failure } from '@/backend/http/response';
import { messageErrorCodes } from './error';

export const registerMessageRoutes = (app: Hono<AppEnv>) => {
  // GET /api/chat-rooms/:roomId/messages - 메시지 목록 조회
  app.get('/chat-rooms/:roomId/messages', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;
    const roomId = c.req.param('roomId');

    logger.info('Fetching messages', { roomId });

    const result = await getMessages(supabase, roomId, userId);

    if (!result.ok) {
      logger.error('Failed to fetch messages', result);
    }

    return respond(c, result);
  });

  // POST /api/chat-rooms/:roomId/messages - 메시지 전송
  app.post('/chat-rooms/:roomId/messages', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;
    const roomId = c.req.param('roomId');

    const body = await c.req.json();
    const parseResult = SendMessageRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Message send validation failed', parseResult.error);
      return respond(
        c,
        failure(400, messageErrorCodes.validationError, '입력된 정보가 올바르지 않습니다.', parseResult.error.errors)
      );
    }

    const result = await sendMessage(supabase, roomId, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Failed to send message', result);
    } else {
      logger.info('Message sent', { roomId, messageId: result.data.message_id });
    }

    return respond(c, result);
  });

  // POST /api/messages/:messageId/reactions - 반응 추가
  app.post('/messages/:messageId/reactions', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;
    const messageId = c.req.param('messageId');

    const body = await c.req.json();
    const parseResult = AddReactionRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Reaction add validation failed', parseResult.error);
      return respond(
        c,
        failure(400, messageErrorCodes.validationError, '입력된 정보가 올바르지 않습니다.', parseResult.error.errors)
      );
    }

    const result = await addReaction(supabase, messageId, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Failed to add reaction', result);
    } else {
      logger.info('Reaction added', { messageId, reactionType: parseResult.data.reaction_type });
    }

    return respond(c, result);
  });

  // DELETE /api/messages/:messageId/reactions/:reactionType - 반응 삭제
  app.delete('/messages/:messageId/reactions/:reactionType', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;
    const messageId = c.req.param('messageId');
    const reactionType = c.req.param('reactionType');

    const result = await deleteReaction(supabase, messageId, userId, reactionType);

    if (!result.ok) {
      logger.error('Failed to delete reaction', result);
    } else {
      logger.info('Reaction deleted', { messageId, reactionType });
    }

    return respond(c, result);
  });

  // DELETE /api/messages/:messageId - 답장 삭제
  app.delete('/messages/:messageId', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;
    const messageId = c.req.param('messageId');

    const result = await deleteReply(supabase, messageId, userId);

    if (!result.ok) {
      logger.error('Failed to delete reply', result);
    } else {
      logger.info('Reply deleted', { messageId });
    }

    return respond(c, result);
  });
};
```

---

### Module 7: ChatRoom Backend Extension

**파일:** `src/features/chat-room/backend/schema.ts` (확장)

**추가 내용:**
```typescript
// 채팅방 상세 응답
export const ChatRoomDetailResponseSchema = z.object({
  room_id: z.string().uuid(),
  room_name: z.string(),
  creator_id: z.string().uuid(),
  creator_nickname: z.string(),
  created_at: z.string(),
});

export type ChatRoomDetailResponse = z.infer<typeof ChatRoomDetailResponseSchema>;
```

**파일:** `src/features/chat-room/backend/service.ts` (확장)

**추가 내용:**
```typescript
/**
 * 채팅방 상세 정보 조회
 */
export const getChatRoomDetail = async (
  client: SupabaseClient,
  roomId: string
): Promise<HandlerResult<ChatRoomDetailResponse, ChatRoomErrorCode, unknown>> => {
  const { data: room, error } = await client
    .from(CHAT_ROOMS_TABLE)
    .select(
      `
      room_id,
      room_name,
      creator_id,
      created_at,
      users!creator_id (
        nickname
      )
    `
    )
    .eq('room_id', roomId)
    .maybeSingle();

  if (error || !room) {
    return failure(404, chatRoomErrorCodes.roomNotFound, '존재하지 않는 채팅방입니다.', error);
  }

  const response: ChatRoomDetailResponse = {
    room_id: room.room_id,
    room_name: room.room_name,
    creator_id: room.creator_id,
    creator_nickname: (room as any).users?.nickname || '알 수 없음',
    created_at: room.created_at,
  };

  return success(response, 200);
};
```

**파일:** `src/features/chat-room/backend/route.ts` (확장)

**추가 내용:**
```typescript
import { getChatRoomDetail } from './service';

// GET /api/chat-rooms/:roomId - 채팅방 상세 조회
app.get('/chat-rooms/:roomId', requireAuth(), async (c) => {
  const supabase = getSupabase(c);
  const logger = getLogger(c);
  const roomId = c.req.param('roomId');

  logger.info('Fetching chat room detail', { roomId });

  const result = await getChatRoomDetail(supabase, roomId);

  if (!result.ok) {
    logger.error('Failed to fetch chat room detail', result);
  }

  return respond(c, result);
});
```

**파일:** `src/features/chat-room/backend/error.ts` (확장)

**추가 내용:**
```typescript
export const chatRoomErrorCodes = {
  // ... 기존 코드
  roomNotFound: 'ROOM_NOT_FOUND',
} as const;
```

---

### Module 8: Chat UI State (Reducer)

**파일:** `src/features/message/lib/chatReducer.ts`

**구현 내용:**
```typescript
import type { MessageItem } from './dto';

// 메시지 타입
export type MessageType = 'text' | 'emoticon';

// **로컬 UI 상태만** (서버 상태는 React Query가 관리)
export interface ChatUIState {
  currentInput: string;
  inputType: MessageType;
  replyTarget: MessageItem | null;
  showEmoticonPicker: boolean;
  activeMenuMessageId: string | null;
}

// 액션 타입
export type ChatUIAction =
  | { type: 'UPDATE_INPUT'; payload: string }
  | { type: 'SET_INPUT_TYPE'; payload: MessageType }
  | { type: 'SELECT_EMOTICON'; payload: string }
  | { type: 'SET_REPLY_TARGET'; payload: MessageItem | null }
  | { type: 'TOGGLE_EMOTICON_PICKER' }
  | { type: 'CLOSE_EMOTICON_PICKER' }
  | { type: 'TOGGLE_MESSAGE_MENU'; payload: string | null }
  | { type: 'CLEAR_INPUT' };

// 초기 상태
export const initialChatUIState: ChatUIState = {
  currentInput: '',
  inputType: 'text',
  replyTarget: null,
  showEmoticonPicker: false,
  activeMenuMessageId: null,
};

// Reducer (UI 상태만 관리)
export function chatUIReducer(state: ChatUIState, action: ChatUIAction): ChatUIState {
  switch (action.type) {
    case 'UPDATE_INPUT':
      return {
        ...state,
        currentInput: action.payload,
        inputType: 'text',
      };

    case 'SET_INPUT_TYPE':
      return {
        ...state,
        inputType: action.payload,
      };

    case 'SELECT_EMOTICON':
      return {
        ...state,
        currentInput: action.payload,
        inputType: 'emoticon',
        showEmoticonPicker: false,
      };

    case 'SET_REPLY_TARGET':
      return {
        ...state,
        replyTarget: action.payload,
        activeMenuMessageId: null,
      };

    case 'TOGGLE_EMOTICON_PICKER':
      return {
        ...state,
        showEmoticonPicker: !state.showEmoticonPicker,
      };

    case 'CLOSE_EMOTICON_PICKER':
      return {
        ...state,
        showEmoticonPicker: false,
      };

    case 'TOGGLE_MESSAGE_MENU':
      return {
        ...state,
        activeMenuMessageId: state.activeMenuMessageId === action.payload ? null : action.payload,
      };

    case 'CLEAR_INPUT':
      return {
        ...state,
        currentInput: '',
        inputType: 'text',
        replyTarget: null,
      };

    default:
      return state;
  }
}

// Action Creators
export const chatUIActions = {
  updateInput: (text: string): ChatUIAction => ({
    type: 'UPDATE_INPUT',
    payload: text,
  }),

  setInputType: (type: MessageType): ChatUIAction => ({
    type: 'SET_INPUT_TYPE',
    payload: type,
  }),

  selectEmoticon: (emoticon: string): ChatUIAction => ({
    type: 'SELECT_EMOTICON',
    payload: emoticon,
  }),

  setReplyTarget: (message: MessageItem | null): ChatUIAction => ({
    type: 'SET_REPLY_TARGET',
    payload: message,
  }),

  toggleEmoticonPicker: (): ChatUIAction => ({
    type: 'TOGGLE_EMOTICON_PICKER',
  }),

  closeEmoticonPicker: (): ChatUIAction => ({
    type: 'CLOSE_EMOTICON_PICKER',
  }),

  toggleMessageMenu: (messageId: string | null): ChatUIAction => ({
    type: 'TOGGLE_MESSAGE_MENU',
    payload: messageId,
  }),

  clearInput: (): ChatUIAction => ({
    type: 'CLEAR_INPUT',
  }),
};
```

**Unit Tests:**
```typescript
describe('chatUIReducer', () => {
  it('UPDATE_INPUT: 입력값 업데이트', () => {
    const newState = chatUIReducer(
      initialChatUIState,
      chatUIActions.updateInput('안녕하세요')
    );
    expect(newState.currentInput).toBe('안녕하세요');
    expect(newState.inputType).toBe('text');
  });

  it('SELECT_EMOTICON: 이모티콘 선택 시 피커 닫힘', () => {
    const stateWithPicker = { ...initialChatUIState, showEmoticonPicker: true };
    const newState = chatUIReducer(
      stateWithPicker,
      chatUIActions.selectEmoticon('😊')
    );
    expect(newState.currentInput).toBe('😊');
    expect(newState.inputType).toBe('emoticon');
    expect(newState.showEmoticonPicker).toBe(false);
  });

  it('SET_REPLY_TARGET: 답장 대상 설정 시 메뉴 닫힘', () => {
    const stateWithMenu = { ...initialChatUIState, activeMenuMessageId: 'msg-1' };
    const message: MessageItem = {
      message_id: 'msg-1',
      /* ... other fields */
    } as any;
    const newState = chatUIReducer(
      stateWithMenu,
      chatUIActions.setReplyTarget(message)
    );
    expect(newState.replyTarget).toBe(message);
    expect(newState.activeMenuMessageId).toBeNull();
  });

  it('CLEAR_INPUT: 입력 초기화', () => {
    const stateWithInput = {
      ...initialChatUIState,
      currentInput: 'Test',
      inputType: 'text' as MessageType,
      replyTarget: {} as MessageItem,
    };
    const newState = chatUIReducer(stateWithInput, chatUIActions.clearInput());
    expect(newState.currentInput).toBe('');
    expect(newState.inputType).toBe('text');
    expect(newState.replyTarget).toBeNull();
  });
});
```

---

### Module 9: useChatRoomDetail Hook

**파일:** `src/features/chat-room/hooks/useChatRoomDetail.ts`

**구현 내용:**
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import type { ChatRoomDetailResponse } from '../lib/dto';

export const useChatRoomDetail = (roomId: string) => {
  const { token, isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['chat-room-detail', roomId],
    queryFn: async (): Promise<ChatRoomDetailResponse> => {
      const response = await apiClient.get<ChatRoomDetailResponse>(
        `/api/chat-rooms/${roomId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data;
    },
    enabled: isAuthenticated && !!token && !!roomId,
    staleTime: 1000 * 60 * 5, // 5분
  });
};
```

---

### Module 10: useMessages Hook (서버 상태 + Realtime)

**파일:** `src/features/message/hooks/useMessages.ts`

**구현 내용:**
```typescript
'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createBrowserClient } from '@supabase/ssr';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import type { MessagesListResponse } from '../lib/dto';

export const useMessages = (roomId: string) => {
  const { token, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  // 메시지 목록 조회 (React Query로 서버 상태 관리)
  const query = useQuery({
    queryKey: ['messages', roomId],
    queryFn: async (): Promise<MessagesListResponse> => {
      const response = await apiClient.get<MessagesListResponse>(
        `/api/chat-rooms/${roomId}/messages`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data;
    },
    enabled: isAuthenticated && !!token && !!roomId,
    staleTime: 0, // 항상 최신 데이터 조회
  });

  // Supabase Realtime 구독 (새 메시지 수신 시 invalidate)
  useEffect(() => {
    if (!roomId) return;

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          // 새 메시지가 추가되면 React Query 캐시 무효화
          queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'message_reactions',
        },
        () => {
          // 반응이 추가/삭제되면 메시지 목록 갱신
          queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, queryClient]);

  return query;
};
```

---

### Module 11: useSendMessage Hook

**파일:** `src/features/message/hooks/useSendMessage.ts`

**구현 내용:**
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { SendMessageRequestSchema, type SendMessageRequest, type SendMessageResponse } from '../lib/dto';

export const useSendMessage = (roomId: string) => {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async (request: SendMessageRequest) => {
      SendMessageRequestSchema.parse(request);

      const response = await apiClient.post<SendMessageResponse>(
        `/api/chat-rooms/${roomId}/messages`,
        request,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    },
    onSuccess: () => {
      // 메시지 목록 캐시 무효화 (서버 상태 갱신)
      queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
    },
  });
};
```

---

### Module 12: useAddReaction Hook

**파일:** `src/features/message/hooks/useAddReaction.ts`

**구현 내용:**
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import type { AddReactionRequest, AddReactionResponse } from '../lib/dto';

export const useAddReaction = (roomId: string) => {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async ({ messageId, request }: { messageId: string; request: AddReactionRequest }) => {
      const response = await apiClient.post<AddReactionResponse>(
        `/api/messages/${messageId}/reactions`,
        request,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    },
    onSuccess: () => {
      // 메시지 목록 캐시 무효화 (좋아요 수 갱신)
      queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
    },
  });
};
```

---

### Module 13: useDeleteReaction Hook

**파일:** `src/features/message/hooks/useDeleteReaction.ts`

**구현 내용:**
```typescript
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';

export const useDeleteReaction = (roomId: string) => {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async ({ messageId, reactionType }: { messageId: string; reactionType: string }) => {
      await apiClient.delete(`/api/messages/${messageId}/reactions/${reactionType}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    },
    onSuccess: () => {
      // 메시지 목록 캐시 무효화 (좋아요 수 갱신)
      queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
    },
  });
};
```

---

### Module 14-20: Frontend Components (간략 구현 계획)

각 컴포넌트는 다음 원칙을 따릅니다:
- **서버 상태**: React Query hooks 사용 (`useMessages`, `useSendMessage` 등)
- **로컬 UI 상태**: `useReducer` + `dispatch` 사용
- **상태 전달**: Props drilling 또는 Context (필요 시)

**Module 14: ChatRoomHeader**
- Props: `roomName: string`
- 기능: 뒤로가기 버튼, 채팅방 이름 표시

**Module 15: MessageList**
- Props: `messages: MessageItem[]`, `currentUserId: string`, `onReplyClick`, `onMenuToggle`
- 기능: 메시지 목록 렌더링, 자동 스크롤

**Module 16: MessageItem**
- Props: `message: MessageItem`, `isOwnMessage: boolean`, `onReplyClick`, `onMenuToggle`
- 기능: 메시지 표시, 시간 포맷, 좋아요 수 표시

**Module 17: MessageMenu**
- Props: `messageId: string`, `isOwnMessage: boolean`, `isLikedByMe: boolean`, `onReplyClick`, `onLikeToggle`, `onDeleteClick`
- 기능: 답장/좋아요/삭제 메뉴

**Module 18: MessageInput**
- 상태: `useReducer` (currentInput, inputType, replyTarget)
- Hooks: `useSendMessage`
- 기능: 텍스트 입력, 전송, Enter 키 처리

**Module 19: EmoticonPicker**
- 상태: `useReducer` (showEmoticonPicker)
- 기능: 이모티콘 목록 표시, 선택

**Module 20: ReplyPreview**
- Props: `replyTarget: MessageItem | null`, `onCancel`
- 기능: 답장 대상 메시지 미리보기, 취소 버튼

---

### Module 21: ChatRoomPage

**파일:** `src/app/(protected)/chat-rooms/[room_id]/page.tsx`

**구현 내용:**
```typescript
'use client';

import { use, useReducer } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { chatUIReducer, initialChatUIState } from '@/features/message/lib/chatReducer';
import { useChatRoomDetail } from '@/features/chat-room/hooks/useChatRoomDetail';
import { useMessages } from '@/features/message/hooks/useMessages';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { ChatRoomHeader } from '@/features/message/components/ChatRoomHeader';
import { MessageList } from '@/features/message/components/MessageList';
import { MessageInput } from '@/features/message/components/MessageInput';
import { EmoticonPicker } from '@/features/message/components/EmoticonPicker';
import { ReplyPreview } from '@/features/message/components/ReplyPreview';

interface ChatRoomPageProps {
  params: Promise<{
    room_id: string;
  }>;
}

export default function ChatRoomPage({ params }: ChatRoomPageProps) {
  const { room_id } = use(params);
  const router = useRouter();
  const { userId } = useAuthStore();

  // 로컬 UI 상태 (Flux 패턴)
  const [uiState, dispatch] = useReducer(chatUIReducer, initialChatUIState);

  // 서버 상태 (React Query)
  const { data: roomDetail, isLoading: isLoadingRoom, error: roomError } = useChatRoomDetail(room_id);
  const { data: messagesData, isLoading: isLoadingMessages } = useMessages(room_id);

  // 채팅방이 존재하지 않는 경우
  if (roomError) {
    router.push('/chat-rooms');
    return null;
  }

  if (isLoadingRoom || isLoadingMessages) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!roomDetail) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <ChatRoomHeader roomName={roomDetail.room_name} />

      <MessageList
        messages={messagesData?.messages || []}
        currentUserId={userId!}
        activeMenuMessageId={uiState.activeMenuMessageId}
        dispatch={dispatch}
      />

      {uiState.replyTarget && (
        <ReplyPreview replyTarget={uiState.replyTarget} dispatch={dispatch} />
      )}

      {uiState.showEmoticonPicker && <EmoticonPicker dispatch={dispatch} />}

      <MessageInput roomId={room_id} uiState={uiState} dispatch={dispatch} />
    </div>
  );
}
```

**QA Sheet:**
- [ ] 채팅방 페이지가 정상적으로 로드되는가?
- [ ] 채팅방이 존재하지 않으면 목록 페이지로 리디렉션되는가?
- [ ] 로딩 상태가 표시되는가?
- [ ] 메시지 목록이 React Query로 관리되는가?
- [ ] UI 상태가 useReducer로 관리되는가?
- [ ] Realtime 메시지 수신이 작동하는가?

---

### Module 22-24: DTO 및 Constants

**Module 22: Message DTO**
```typescript
// src/features/message/lib/dto.ts
export {
  MessageTypeSchema,
  MessageItemSchema,
  MessagesListResponseSchema,
  SendMessageRequestSchema,
  SendMessageResponseSchema,
  ReactionTypeSchema,
  AddReactionRequestSchema,
  AddReactionResponseSchema,
  type MessageType,
  type MessageItem,
  type MessagesListResponse,
  type SendMessageRequest,
  type SendMessageResponse,
  type ReactionType,
  type AddReactionRequest,
  type AddReactionResponse,
} from '../backend/schema';
```

**Module 23: ChatRoom DTO Extension**
```typescript
// src/features/chat-room/lib/dto.ts (확장)
export {
  // ... 기존 exports
  ChatRoomDetailResponseSchema,
  type ChatRoomDetailResponse,
} from '../backend/schema';
```

**Module 24: Emoticon Constants**
```typescript
// src/constants/emoticons.ts
export const EMOTICONS = [
  { id: 'smile', emoji: '😊', label: '미소' },
  { id: 'laugh', emoji: '😄', label: '웃음' },
  { id: 'love', emoji: '😍', label: '사랑' },
  { id: 'cool', emoji: '😎', label: '멋짐' },
  { id: 'thinking', emoji: '🤔', label: '생각' },
  { id: 'sad', emoji: '😢', label: '슬픔' },
  { id: 'angry', emoji: '😠', label: '화남' },
  { id: 'surprise', emoji: '😲', label: '놀람' },
  { id: 'thumbsup', emoji: '👍', label: '좋아요' },
  { id: 'thumbsdown', emoji: '👎', label: '싫어요' },
  { id: 'clap', emoji: '👏', label: '박수' },
  { id: 'fire', emoji: '🔥', label: '불' },
  { id: 'heart', emoji: '❤️', label: '하트' },
  { id: 'star', emoji: '⭐', label: '별' },
] as const;

export type EmoticonId = (typeof EMOTICONS)[number]['id'];
```

---

## 구현 순서

1. **Supabase Migrations** (Module 1-2)
2. **Backend 레이어** (Module 3-6)
3. **ChatRoom Backend 확장** (Module 7)
4. **Hono 앱에 메시지 라우트 등록**
5. **Shared 모듈** (Module 24: emoticons)
6. **Frontend Reducer** (Module 8: UI 상태만)
7. **Frontend Hooks** (Module 9-13: 서버 상태)
8. **Frontend DTO** (Module 22-23)
9. **Frontend Components** (Module 14-20)
10. **ChatRoom Page** (Module 21: 통합)
11. **통합 테스트 수행**
12. **타입 체크 및 빌드**

---

## 완료 기준

- [ ] Migrations가 작성되고 Supabase에 적용 가능한가?
- [ ] 모든 백엔드 모듈이 구현되었는가?
- [ ] 모든 프론트엔드 모듈이 구현되었는가?
- [ ] **서버 상태**가 React Query로 관리되는가?
- [ ] **로컬 UI 상태**가 useReducer로 관리되는가?
- [ ] Realtime 구독이 React Query invalidation과 연동되는가?
- [ ] TypeScript 타입 에러가 없는가?
- [ ] ESLint 에러가 없는가?
- [ ] 빌드가 성공하는가?
- [ ] 채팅방 상세 정보가 표시되는가?
- [ ] 메시지 목록이 표시되는가?
- [ ] 메시지 전송이 작동하는가?
- [ ] 이모티콘 전송이 작동하는가?
- [ ] 답장 기능이 작동하는가?
- [ ] 좋아요 기능이 작동하는가?
- [ ] 답장 삭제가 작동하는가?
- [ ] Supabase Realtime 구독이 작동하는가?
- [ ] 실시간으로 새 메시지가 표시되는가?
- [ ] 실시간으로 반응이 업데이트되는가?

---

## 상태 관리 원칙 요약

### 서버 상태 (React Query)
- messages 목록
- like_count, is_liked_by_me
- 채팅방 상세 정보
- Realtime 이벤트 → `invalidateQueries`

### 로컬 UI 상태 (useReducer - Flux 패턴)
- currentInput
- inputType
- replyTarget
- showEmoticonPicker
- activeMenuMessageId

**분리 이유**: `@docs/state-management.md`의 권장사항에 따라 서버 상태와 UI 상태를 명확히 분리하여 관리합니다.
