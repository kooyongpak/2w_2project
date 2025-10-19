import type { MessageItem } from '../backend/schema';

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
