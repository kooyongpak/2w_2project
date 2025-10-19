# 채팅 애플리케이션 상태 관리 설계서

## 개요

본 문서는 채팅 애플리케이션의 상태 관리를 Flux 패턴 기반으로 설계한 문서입니다.
`useReducer`를 활용하여 예측 가능하고 유지보수 가능한 상태 관리를 구현합니다.

---

## 1. 상태 데이터 분류

### 1.1 관리해야 할 상태 데이터 목록

| 상태 | 타입 | 설명 |
|------|------|------|
| `user` | `User \| null` | 현재 로그인한 사용자 정보 |
| `chatRoomTitle` | `string` | 채팅방의 제목 |
| `messages` | `Message[]` | 전송된 모든 채팅 메시지 (텍스트/이모티콘, 원본/답장 구분) |
| `currentInput` | `string` | 사용자가 입력하고 있는 텍스트 또는 선택한 이모티콘 |
| `inputType` | `'text' \| 'emoticon'` | 현재 입력 모드 |
| `replyTarget` | `Message \| null` | 답장 모드일 때 답장 대상이 되는 원본 메시지 |
| `showEmoticonPicker` | `boolean` | 이모티콘 선택 UI 표시/숨김 여부 |
| `activeMenuMessageId` | `string \| null` | 현재 메뉴가 열려있는 메시지의 ID |

### 1.2 화면상에 보여지는 데이터지만 상태가 아닌 것

다음 데이터는 서버 데이터 또는 파생 데이터(derived data)로, 별도의 상태로 관리하지 않습니다:

1. **메시지 전송 시간 포맷팅** (derived data)
   - 서버에서 받은 timestamp를 "분 단위까지" 포맷팅한 문자열
   - `date-fns`를 사용하여 렌더링 시 계산

2. **메시지 작성자 정보** (server data)
   - 사용자 이름, 프로필 이미지 등
   - 서버에서 조인하여 전달

3. **좋아요 개수** (server data)
   - 각 메시지에 달린 좋아요 수
   - React Query를 통해 서버 상태로 관리

4. **메시지 정렬 순서** (derived data)
   - messages 배열을 시간순으로 정렬한 결과
   - 렌더링 시 계산

5. **내 메시지 여부** (derived data)
   - 현재 로그인 사용자와 메시지 작성자를 비교한 결과
   - 렌더링 시 계산

---

## 2. 상태 변경 조건 및 화면 변화

| 상태 | 변경 조건 | 화면 변화 |
|------|-----------|-----------|
| **user** | 로그인/로그아웃 시 | 로그인 전: 채팅방 이용 불가<br/>로그인 후: 채팅방 개설 및 이용 가능 |
| **chatRoomTitle** | 채팅방 개설 시 | 상단에 채팅방 제목 표시 |
| **messages** | - 메시지 전송 시<br/>- 답장 전송 시<br/>- 답장 삭제 시<br/>- Realtime 이벤트 수신 시 | - 새 메시지가 목록에 추가됨<br/>- 답장은 원본 메시지와 구별되어 표시됨<br/>- 삭제된 답장이 목록에서 제거됨 |
| **currentInput** | - 텍스트 입력 시<br/>- 이모티콘 선택 시<br/>- 전송 버튼 클릭 시 | - 입력창에 텍스트 표시<br/>- 선택한 이모티콘 미리보기<br/>- 전송 후 입력창 초기화 |
| **inputType** | - 텍스트 입력 모드 전환<br/>- 이모티콘 선택 모드 전환 | - 텍스트 입력창 표시<br/>- 이모티콘 선택 UI 표시 |
| **replyTarget** | - "답장" 버튼 클릭 시 설정<br/>- 답장 전송 후 초기화<br/>- 답장 취소 시 초기화 | - null: 일반 메시지 입력 모드<br/>- 설정됨: 입력창 위에 원본 메시지 미리보기 표시 |
| **showEmoticonPicker** | - 이모티콘 버튼 클릭 시<br/>- 이모티콘 선택 후<br/>- 외부 영역 클릭 시 | - true: 이모티콘 선택 팝업 표시<br/>- false: 이모티콘 선택 팝업 숨김 |
| **activeMenuMessageId** | - 메시지의 메뉴 버튼 클릭 시<br/>- 메뉴 항목 선택 시<br/>- 외부 영역 클릭 시 | - null: 모든 메뉴 숨김<br/>- 설정됨: 해당 메시지에 "답장/좋아요" 메뉴 표시 |

---

## 3. Flux 패턴 아키텍처

### 3.1 전체 Flux 흐름도

```mermaid
graph TB
    subgraph "User Interactions"
        A1[로그인 버튼 클릭]
        A2[메시지 입력]
        A3[이모티콘 선택]
        A4[답장 버튼 클릭]
        A5[메뉴 버튼 클릭]
        A6[전송 버튼 클릭]
        A7[좋아요 클릭]
        A8[삭제 버튼 클릭]
    end

    subgraph "Actions"
        AC1[LOGIN_SUCCESS]
        AC2[UPDATE_INPUT]
        AC3[SELECT_EMOTICON]
        AC4[SET_REPLY_TARGET]
        AC5[TOGGLE_MENU]
        AC6[SEND_MESSAGE]
        AC7[ADD_MESSAGE]
        AC8[DELETE_REPLY]
        AC9[TOGGLE_EMOTICON_PICKER]
        AC10[CLEAR_INPUT]
    end

    subgraph "Reducer/Store"
        R1[chatReducer]
        R2[State 업데이트]
    end

    subgraph "State"
        S1[user]
        S2[messages]
        S3[currentInput]
        S4[inputType]
        S5[replyTarget]
        S6[showEmoticonPicker]
        S7[activeMenuMessageId]
    end

    subgraph "View Components"
        V1[ChatRoom]
        V2[MessageList]
        V3[MessageInput]
        V4[EmoticonPicker]
        V5[MessageMenu]
    end

    A1 --> AC1
    A2 --> AC2
    A3 --> AC3
    A4 --> AC4
    A5 --> AC5
    A6 --> AC6
    A7 --> AC7
    A8 --> AC8

    AC1 --> R1
    AC2 --> R1
    AC3 --> R1
    AC4 --> R1
    AC5 --> R1
    AC6 --> R1
    AC7 --> R1
    AC8 --> R1
    AC9 --> R1
    AC10 --> R1

    R1 --> R2
    R2 --> S1
    R2 --> S2
    R2 --> S3
    R2 --> S4
    R2 --> S5
    R2 --> S6
    R2 --> S7

    S1 --> V1
    S2 --> V2
    S3 --> V3
    S4 --> V3
    S5 --> V3
    S6 --> V4
    S7 --> V5

    V1 -.dispatch.-> AC1
    V2 -.dispatch.-> AC4
    V2 -.dispatch.-> AC5
    V3 -.dispatch.-> AC2
    V3 -.dispatch.-> AC6
    V4 -.dispatch.-> AC3
    V5 -.dispatch.-> AC8
```

### 3.2 메시지 전송 시퀀스 다이어그램

```mermaid
sequenceDiagram
    participant User
    participant View
    participant Action
    participant Reducer
    participant Store
    participant View2 as View (Re-render)

    Note over User,View2: 메시지 전송 플로우
    User->>View: 텍스트 입력
    View->>Action: dispatch(UPDATE_INPUT)
    Action->>Reducer: { type: 'UPDATE_INPUT', payload: text }
    Reducer->>Store: state.currentInput = text
    Store->>View2: 새로운 state 전달
    View2->>User: 입력창에 텍스트 표시

    User->>View: 전송 버튼 클릭
    View->>Action: dispatch(SEND_MESSAGE)
    Action->>Reducer: { type: 'SEND_MESSAGE' }
    Reducer->>Store: API 호출 후 messages 업데이트
    Store->>View2: 새로운 state 전달
    View2->>User: 메시지 목록에 새 메시지 표시

    Note over User,View2: 답장 플로우
    User->>View: 답장 버튼 클릭
    View->>Action: dispatch(SET_REPLY_TARGET)
    Action->>Reducer: { type: 'SET_REPLY_TARGET', payload: message }
    Reducer->>Store: state.replyTarget = message
    Store->>View2: 새로운 state 전달
    View2->>User: 입력창 위에 원본 메시지 표시
```

### 3.3 상태별 상세 플로우

#### 3.3.1 메시지 전송 플로우

```mermaid
graph LR
    subgraph "메시지 전송"
        U1[사용자가 텍스트 입력] --> A1[UPDATE_INPUT]
        A1 --> R1[Reducer: currentInput 업데이트]
        R1 --> V1[View: 입력창에 텍스트 표시]

        V1 --> U2[전송 버튼 클릭]
        U2 --> A2[SEND_MESSAGE_SUCCESS]
        A2 --> R2[Reducer: messages에 추가, input 초기화]
        R2 --> V2[View: 메시지 목록 업데이트]
    end
```

#### 3.3.2 답장 플로우

```mermaid
graph LR
    subgraph "답장"
        U3[답장 버튼 클릭] --> A3[SET_REPLY_TARGET]
        A3 --> R3[Reducer: replyTarget 설정]
        R3 --> V3[View: 입력창 위에 원본 메시지 표시]

        V3 --> U4[답장 입력 및 전송]
        U4 --> A4[SEND_MESSAGE_SUCCESS with replyToId]
        A4 --> R4[Reducer: messages에 답장 추가, replyTarget 초기화]
        R4 --> V4[View: 답장 메시지 표시, 입력창 초기화]
    end
```

#### 3.3.3 이모티콘 선택 플로우

```mermaid
graph LR
    subgraph "이모티콘"
        U5[이모티콘 버튼 클릭] --> A5[TOGGLE_EMOTICON_PICKER]
        A5 --> R5[Reducer: showEmoticonPicker = true]
        R5 --> V5[View: 이모티콘 선택 UI 표시]

        V5 --> U6[이모티콘 선택]
        U6 --> A6[SELECT_EMOTICON]
        A6 --> R6[Reducer: currentInput 설정, picker 닫기]
        R6 --> V6[View: 선택한 이모티콘 미리보기]
    end
```

#### 3.3.4 메시지 메뉴 플로우

```mermaid
graph LR
    subgraph "메시지 메뉴"
        U7[메뉴 버튼 클릭] --> A7[TOGGLE_MESSAGE_MENU]
        A7 --> R7[Reducer: activeMenuMessageId 설정]
        R7 --> V7[View: 답장/좋아요 메뉴 표시]

        V7 --> U8[답장 선택]
        U8 --> A8[SET_REPLY_TARGET]
        A8 --> R8[Reducer: replyTarget 설정, menu 닫기]
        R8 --> V8[View: 메뉴 닫고 답장 모드 전환]
    end
```

### 3.4 전체 데이터 흐름 아키텍처

```mermaid
flowchart TB
    subgraph Client["클라이언트 (React)"]
        direction TB

        subgraph View["View Layer"]
            ChatRoom[ChatRoom 컴포넌트]
            MessageList[MessageList 컴포넌트]
            MessageInput[MessageInput 컴포넌트]
            EmoticonPicker[EmoticonPicker 컴포넌트]
        end

        subgraph Action["Action Dispatch"]
            Dispatch[dispatch 함수]
            ActionCreators[Action Creators]
        end

        subgraph Store["Store (useReducer)"]
            Reducer[chatReducer]
            State[ChatState]
        end

        ChatRoom --> Dispatch
        MessageList --> Dispatch
        MessageInput --> Dispatch
        EmoticonPicker --> Dispatch

        Dispatch --> ActionCreators
        ActionCreators --> Reducer
        Reducer --> State
        State --> ChatRoom
        State --> MessageList
        State --> MessageInput
        State --> EmoticonPicker
    end

    subgraph Server["서버 (Supabase + Hono)"]
        API[API Endpoints]
        DB[(Database)]
        Realtime[Realtime Subscriptions]
    end

    Action -->|HTTP Request| API
    API --> DB
    DB -->|Realtime Event| Realtime
    Realtime -->|WebSocket| Action
```

---

## 4. 구현 코드

### 4.1 타입 정의

```typescript
export type MessageType = 'text' | 'emoticon';

export interface User {
  id: string;
  name: string;
  avatar?: string;
}

export interface Message {
  id: string;
  userId: string;
  type: MessageType;
  content: string;
  createdAt: Date;
  replyToId?: string; // 답장인 경우 원본 메시지 ID
}

export interface ChatState {
  user: User | null;
  chatRoomTitle: string;
  messages: Message[];
  currentInput: string;
  inputType: MessageType;
  replyTarget: Message | null;
  showEmoticonPicker: boolean;
  activeMenuMessageId: string | null;
}
```

### 4.2 Action 타입 정의

```typescript
export type ChatAction =
  | { type: 'LOGIN_SUCCESS'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'SET_CHAT_ROOM_TITLE'; payload: string }
  | { type: 'UPDATE_INPUT'; payload: string }
  | { type: 'SET_INPUT_TYPE'; payload: MessageType }
  | { type: 'SELECT_EMOTICON'; payload: string }
  | { type: 'SET_REPLY_TARGET'; payload: Message | null }
  | { type: 'TOGGLE_EMOTICON_PICKER' }
  | { type: 'CLOSE_EMOTICON_PICKER' }
  | { type: 'TOGGLE_MESSAGE_MENU'; payload: string | null }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'DELETE_REPLY'; payload: string }
  | { type: 'SEND_MESSAGE_START' }
  | { type: 'SEND_MESSAGE_SUCCESS'; payload: Message }
  | { type: 'SEND_MESSAGE_ERROR' }
  | { type: 'CLEAR_INPUT' }
  | { type: 'LOAD_MESSAGES'; payload: Message[] };
```

### 4.3 초기 상태

```typescript
export const initialChatState: ChatState = {
  user: null,
  chatRoomTitle: '',
  messages: [],
  currentInput: '',
  inputType: 'text',
  replyTarget: null,
  showEmoticonPicker: false,
  activeMenuMessageId: null,
};
```

### 4.4 Reducer 구현

```typescript
export function chatReducer(
  state: ChatState,
  action: ChatAction
): ChatState {
  switch (action.type) {
    // 로그인/로그아웃
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: action.payload,
      };

    case 'LOGOUT':
      return {
        ...initialChatState,
      };

    // 채팅방 제목
    case 'SET_CHAT_ROOM_TITLE':
      return {
        ...state,
        chatRoomTitle: action.payload,
      };

    // 입력 관련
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

    case 'CLEAR_INPUT':
      return {
        ...state,
        currentInput: '',
        inputType: 'text',
        replyTarget: null,
      };

    // 답장 관련
    case 'SET_REPLY_TARGET':
      return {
        ...state,
        replyTarget: action.payload,
        activeMenuMessageId: null,
      };

    // 이모티콘 피커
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

    // 메시지 메뉴
    case 'TOGGLE_MESSAGE_MENU':
      return {
        ...state,
        activeMenuMessageId:
          state.activeMenuMessageId === action.payload
            ? null
            : action.payload,
      };

    // 메시지 관련
    case 'LOAD_MESSAGES':
      return {
        ...state,
        messages: action.payload,
      };

    case 'ADD_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, action.payload],
      };

    case 'SEND_MESSAGE_SUCCESS':
      return {
        ...state,
        messages: [...state.messages, action.payload],
        currentInput: '',
        inputType: 'text',
        replyTarget: null,
      };

    case 'DELETE_REPLY':
      return {
        ...state,
        messages: state.messages.filter((msg) => msg.id !== action.payload),
      };

    default:
      return state;
  }
}
```

### 4.5 Action Creators

타입 안정성 향상을 위한 Action Creator 함수들:

```typescript
export const chatActions = {
  loginSuccess: (user: User): ChatAction => ({
    type: 'LOGIN_SUCCESS',
    payload: user,
  }),

  logout: (): ChatAction => ({
    type: 'LOGOUT',
  }),

  setChatRoomTitle: (title: string): ChatAction => ({
    type: 'SET_CHAT_ROOM_TITLE',
    payload: title,
  }),

  updateInput: (text: string): ChatAction => ({
    type: 'UPDATE_INPUT',
    payload: text,
  }),

  selectEmoticon: (emoticon: string): ChatAction => ({
    type: 'SELECT_EMOTICON',
    payload: emoticon,
  }),

  setReplyTarget: (message: Message | null): ChatAction => ({
    type: 'SET_REPLY_TARGET',
    payload: message,
  }),

  toggleEmoticonPicker: (): ChatAction => ({
    type: 'TOGGLE_EMOTICON_PICKER',
  }),

  closeEmoticonPicker: (): ChatAction => ({
    type: 'CLOSE_EMOTICON_PICKER',
  }),

  toggleMessageMenu: (messageId: string | null): ChatAction => ({
    type: 'TOGGLE_MESSAGE_MENU',
    payload: messageId,
  }),

  addMessage: (message: Message): ChatAction => ({
    type: 'ADD_MESSAGE',
    payload: message,
  }),

  sendMessageSuccess: (message: Message): ChatAction => ({
    type: 'SEND_MESSAGE_SUCCESS',
    payload: message,
  }),

  deleteReply: (messageId: string): ChatAction => ({
    type: 'DELETE_REPLY',
    payload: messageId,
  }),

  loadMessages: (messages: Message[]): ChatAction => ({
    type: 'LOAD_MESSAGES',
    payload: messages,
  }),

  clearInput: (): ChatAction => ({
    type: 'CLEAR_INPUT',
  }),
};
```

### 4.6 Custom Hook

```typescript
export function useChatReducer() {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);

  return { state, dispatch };
}
```

### 4.7 사용 예제

```typescript
export function ChatRoomExample() {
  const { state, dispatch } = useChatReducer();

  // 로그인 처리
  const handleLogin = (user: User) => {
    dispatch(chatActions.loginSuccess(user));
  };

  // 메시지 입력
  const handleInputChange = (text: string) => {
    dispatch(chatActions.updateInput(text));
  };

  // 이모티콘 선택
  const handleEmoticonSelect = (emoticon: string) => {
    dispatch(chatActions.selectEmoticon(emoticon));
  };

  // 답장 시작
  const handleReplyClick = (message: Message) => {
    dispatch(chatActions.setReplyTarget(message));
  };

  // 메시지 전송
  const handleSendMessage = async () => {
    if (!state.currentInput.trim()) return;

    const newMessage: Message = {
      id: crypto.randomUUID(),
      userId: state.user!.id,
      type: state.inputType,
      content: state.currentInput,
      createdAt: new Date(),
      replyToId: state.replyTarget?.id,
    };

    try {
      // await sendMessageAPI(newMessage);
      dispatch(chatActions.sendMessageSuccess(newMessage));
    } catch (error) {
      console.error('메시지 전송 실패:', error);
    }
  };

  // 답장 삭제
  const handleDeleteReply = async (messageId: string) => {
    try {
      // await deleteMessageAPI(messageId);
      dispatch(chatActions.deleteReply(messageId));
    } catch (error) {
      console.error('답장 삭제 실패:', error);
    }
  };

  return (
    <div>
      <h1>{state.chatRoomTitle}</h1>

      <MessageList
        messages={state.messages}
        currentUserId={state.user?.id}
        onReplyClick={handleReplyClick}
        onDeleteClick={handleDeleteReply}
      />

      <MessageInput
        value={state.currentInput}
        replyTarget={state.replyTarget}
        showEmoticonPicker={state.showEmoticonPicker}
        onInputChange={handleInputChange}
        onEmoticonToggle={() => dispatch(chatActions.toggleEmoticonPicker())}
        onEmoticonSelect={handleEmoticonSelect}
        onSend={handleSendMessage}
      />
    </div>
  );
}
```

---

## 5. 상태 관리 라이브러리 전략

### 5.1 상태 분류

| 상태 유형 | 관리 방법 | 예시 |
|----------|----------|------|
| **전역 UI 상태** | `zustand` | 로그인 사용자, 테마 설정 |
| **로컬 UI 상태** | `useReducer` / `useState` | 입력값, 모달 표시 여부, 메뉴 활성화 |
| **서버 상태** | `@tanstack/react-query` | 메시지 목록, 좋아요 수, 사용자 정보 |
| **실시간 상태** | `Supabase Realtime` + `React Query` | 새 메시지 알림, 온라인 사용자 |

### 5.2 권장 아키텍처

```typescript
// 전역 사용자 상태 (zustand)
const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  logout: () => set({ user: null }),
}));

// 로컬 채팅 UI 상태 (useReducer)
const { state, dispatch } = useChatReducer();

// 서버 메시지 상태 (React Query)
const { data: messages } = useQuery({
  queryKey: ['messages', roomId],
  queryFn: () => fetchMessages(roomId),
});

// 실시간 구독 (Supabase Realtime)
useEffect(() => {
  const channel = supabase
    .channel('messages')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages'
    }, (payload) => {
      queryClient.invalidateQueries(['messages']);
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);
```

---

## 6. 주요 특징 및 장점

### 6.1 Flux 패턴의 이점

1. **단방향 데이터 흐름**: Action → Reducer → State → View → Action
   - 데이터 흐름이 명확하고 추적 가능
   - 디버깅이 용이함

2. **타입 안정성**: TypeScript를 활용한 강타입 Action 정의
   - 컴파일 타임에 오류 발견
   - IDE 자동완성 지원

3. **예측 가능성**: 순수 함수인 reducer로 상태 변경이 명확함
   - 동일한 input에 대해 항상 동일한 output
   - 부작용 없음

4. **확장성**: 새로운 액션 추가가 용이
   - Action 타입만 추가하면 됨
   - 기존 코드 수정 최소화

5. **테스트 용이성**: reducer는 순수 함수이므로 단위 테스트 작성이 쉬움
   - Mock 없이 테스트 가능
   - 입력과 출력만 검증

### 6.2 구현 베스트 프랙티스

1. **불변성 유지**: 항상 새로운 객체/배열 반환
2. **Action Creator 사용**: 타입 안정성 향상
3. **상태 정규화**: 중첩된 데이터 구조 피하기
4. **컨텍스트 분리**: 관련 있는 상태끼리 그룹화
5. **성능 최적화**: `useMemo`, `useCallback` 활용

---

## 7. 다음 단계

- [ ] 실제 컴포넌트 구현
- [ ] API 통합 (Hono + Supabase)
- [ ] Realtime 구독 설정
- [ ] 단위 테스트 작성
- [ ] E2E 테스트 작성
- [ ] 성능 최적화
