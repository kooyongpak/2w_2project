import { z } from 'zod';

// Message type enum
export const MessageTypeSchema = z.enum(['text', 'emoticon']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

// Message item with aggregated data
export const MessageItemSchema = z.object({
  message_id: z.string().uuid(),
  room_id: z.string().uuid(),
  user_id: z.string().uuid(),
  user_nickname: z.string(),
  message_type: MessageTypeSchema,
  content: z.string(),
  parent_message_id: z.string().uuid().nullable(),
  parent_message_content: z.string().nullable(),
  parent_message_user_nickname: z.string().nullable(),
  like_count: z.number().int().nonnegative(),
  is_liked_by_me: z.boolean(),
  created_at: z.string(),
});

export type MessageItem = z.infer<typeof MessageItemSchema>;

// Messages list response
export const MessagesListResponseSchema = z.object({
  messages: z.array(MessageItemSchema),
  total: z.number().int().nonnegative(),
});

export type MessagesListResponse = z.infer<typeof MessagesListResponseSchema>;

// Send message request
export const SendMessageRequestSchema = z.object({
  room_id: z.string().uuid(),
  message_type: MessageTypeSchema,
  content: z
    .string()
    .min(1, { message: '메시지 내용은 비어있을 수 없습니다.' })
    .max(1000, { message: '메시지 내용은 최대 1000자까지 가능합니다.' })
    .trim(),
  parent_message_id: z.string().uuid().optional(),
});

export type SendMessageRequest = z.infer<typeof SendMessageRequestSchema>;

// Send message response
export const SendMessageResponseSchema = z.object({
  message_id: z.string().uuid(),
  room_id: z.string().uuid(),
  user_id: z.string().uuid(),
  message_type: MessageTypeSchema,
  content: z.string(),
  parent_message_id: z.string().uuid().nullable(),
  created_at: z.string(),
});

export type SendMessageResponse = z.infer<typeof SendMessageResponseSchema>;

// Add reaction request
export const AddReactionRequestSchema = z.object({
  message_id: z.string().uuid(),
});

export type AddReactionRequest = z.infer<typeof AddReactionRequestSchema>;

// Add reaction response
export const AddReactionResponseSchema = z.object({
  reaction_id: z.string().uuid(),
  message_id: z.string().uuid(),
  user_id: z.string().uuid(),
  created_at: z.string(),
});

export type AddReactionResponse = z.infer<typeof AddReactionResponseSchema>;

// Delete reaction request
export const DeleteReactionRequestSchema = z.object({
  message_id: z.string().uuid(),
});

export type DeleteReactionRequest = z.infer<typeof DeleteReactionRequestSchema>;

// Delete reaction response
export const DeleteReactionResponseSchema = z.object({
  message_id: z.string().uuid(),
  deleted: z.boolean(),
});

export type DeleteReactionResponse = z.infer<typeof DeleteReactionResponseSchema>;
