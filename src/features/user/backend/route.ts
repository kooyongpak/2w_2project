import type { Hono } from 'hono';
import { getSupabase, getLogger, type AppEnv } from '@/backend/hono/context';
import { requireAuth } from '@/backend/middleware/auth';
import { UpdateNicknameRequestSchema } from './schema';
import { getCurrentUser, updateNickname } from './service';
import { respond, failure } from '@/backend/http/response';
import { userErrorCodes } from './error';

export const registerUserRoutes = (app: Hono<AppEnv>) => {
  // GET /api/users/me - 현재 사용자 정보 조회
  app.get('/users/me', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const userId = c.get('userId');

    if (!userId) {
      return respond(
        c,
        failure(401, userErrorCodes.unauthorized, '인증이 필요합니다.')
      );
    }

    const result = await getCurrentUser(supabase, userId);
    return respond(c, result);
  });

  // PATCH /api/users/me/nickname - 닉네임 변경
  app.patch('/users/me/nickname', requireAuth(), async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);
    const userId = c.get('userId');

    if (!userId) {
      return respond(
        c,
        failure(401, userErrorCodes.unauthorized, '인증이 필요합니다.')
      );
    }

    const body = await c.req.json();
    const parseResult = UpdateNicknameRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Nickname update validation failed', parseResult.error);
      return respond(
        c,
        failure(
          400,
          userErrorCodes.validationError,
          '입력된 정보가 올바르지 않습니다.',
          parseResult.error.errors
        )
      );
    }

    const result = await updateNickname(supabase, userId, parseResult.data);

    if (!result.ok) {
      logger.error('Nickname update failed', result);
    } else {
      logger.info('Nickname updated', { userId, newNickname: result.data.nickname });
    }

    return respond(c, result);
  });
};
