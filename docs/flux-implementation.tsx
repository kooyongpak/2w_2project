/**
 * Flux 패턴 기반 채팅 상태 관리
 * useReducer를 사용한 구현
 */

import { useReducer, Dispatch } from 'react';

// ============================================================================
// Types & Interfaces
// ============================================================================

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

// ============================================================================
// Action Types
// ============================================================================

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

// ============================================================================
// Initial State
// ============================================================================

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

// ============================================================================
// Reducer
// ============================================================================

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

// ============================================================================
// Action Creators (선택적 - 타입 안정성 향상)
// ============================================================================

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

// ============================================================================
// Custom Hook
// ============================================================================

export function useChatReducer() {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);

  return { state, dispatch };
}

// ============================================================================
// 사용 예제
// ============================================================================

/*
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

    // API 호출 (예시)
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
*/
