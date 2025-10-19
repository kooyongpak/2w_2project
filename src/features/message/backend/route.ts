import type { Hono } from 'hono';
import { getSupabase, getLogger, type AppEnv } from '@/backend/hono/context';
import { requireAuth } from '@/backend/middleware/auth';
import { getMessages, sendMessage, addReaction, deleteReaction } from './service';
import { respond, failure } from '@/backend/http/response';
import {
  SendMessageRequestSchema,
  AddReactionRequestSchema,
  DeleteReactionRequestSchema,
} from './schema';
import { messageErrorCodes } from './error';

export const registerMessageRoutes = (app: Hono<AppEnv>) => {
  // GET /api/messages/:roomId - 채팅방의 메시지 목록 조회
  app.get('/messages/:roomId', requireAuth(), async (c) => {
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

  // POST /api/messages - 메시지 전송
  app.post('/messages', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;

    const body = await c.req.json();
    const parseResult = SendMessageRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Message send validation failed', parseResult.error);
      return respond(
        c,
        failure(
          400,
          messageErrorCodes.validationError,
          '입력된 정보가 올바르지 않습니다.',
          parseResult.error.errors
        )
      );
    }

    const result = await sendMessage(supabase, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Failed to send message', result);
    } else {
      logger.info('Message sent', { messageId: result.data.message_id, roomId: result.data.room_id });
    }

    return respond(c, result);
  });

  // POST /api/messages/reactions - 반응(좋아요) 추가
  app.post('/messages/reactions', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;

    const body = await c.req.json();
    const parseResult = AddReactionRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Add reaction validation failed', parseResult.error);
      return respond(
        c,
        failure(
          400,
          messageErrorCodes.validationError,
          '입력된 정보가 올바르지 않습니다.',
          parseResult.error.errors
        )
      );
    }

    const result = await addReaction(supabase, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Failed to add reaction', result);
    } else {
      logger.info('Reaction added', { reactionId: result.data.reaction_id, messageId: result.data.message_id });
    }

    return respond(c, result);
  });

  // DELETE /api/messages/reactions - 반응(좋아요) 삭제
  app.delete('/messages/reactions', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId')!;

    const body = await c.req.json();
    const parseResult = DeleteReactionRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Delete reaction validation failed', parseResult.error);
      return respond(
        c,
        failure(
          400,
          messageErrorCodes.validationError,
          '입력된 정보가 올바르지 않습니다.',
          parseResult.error.errors
        )
      );
    }

    const result = await deleteReaction(supabase, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Failed to delete reaction', result);
    } else {
      logger.info('Reaction deleted', { messageId: result.data.message_id });
    }

    return respond(c, result);
  });
};
