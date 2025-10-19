import type { Hono } from 'hono';
import { getSupabase, getLogger, type AppEnv } from '@/backend/hono/context';
import { requireAuth } from '@/backend/middleware/auth';
import { getChatRooms, createChatRoom, getChatRoomDetail } from './service';
import { respond, failure } from '@/backend/http/response';
import { CreateChatRoomRequestSchema } from './schema';
import { chatRoomErrorCodes } from './error';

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

  // GET /api/chat-rooms/:roomId - 채팅방 상세 정보 조회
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
};
