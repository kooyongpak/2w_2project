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

// 채팅방 상세 정보
export const ChatRoomDetailSchema = z.object({
  room_id: z.string().uuid(),
  room_name: z.string(),
  creator_id: z.string().uuid(),
  creator_nickname: z.string(),
  created_at: z.string(),
});

export type ChatRoomDetail = z.infer<typeof ChatRoomDetailSchema>;
