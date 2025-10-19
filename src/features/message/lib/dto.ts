// Re-export backend schemas for frontend use
export type {
  MessageType,
  MessageItem,
  MessagesListResponse,
  SendMessageRequest,
  SendMessageResponse,
  AddReactionRequest,
  AddReactionResponse,
  DeleteReactionRequest,
  DeleteReactionResponse,
} from '../backend/schema';

export {
  MessageTypeSchema,
  MessageItemSchema,
  MessagesListResponseSchema,
  SendMessageRequestSchema,
  SendMessageResponseSchema,
  AddReactionRequestSchema,
  AddReactionResponseSchema,
  DeleteReactionRequestSchema,
  DeleteReactionResponseSchema,
} from '../backend/schema';
