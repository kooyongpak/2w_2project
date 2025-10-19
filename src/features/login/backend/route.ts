import type { Hono } from 'hono';
import { getSupabase, getLogger, type AppEnv } from '@/backend/hono/context';
import { LoginRequestSchema } from './schema';
import { authenticateUser } from './service';
import { respond, failure } from '@/backend/http/response';
import { loginErrorCodes } from './error';

export const registerLoginRoutes = (app: Hono<AppEnv>) => {
  app.post('/auth/login', async (c) => {
    const supabase = getSupabase(c);
    const logger = getLogger(c);

    // 요청 파싱 및 검증
    const body = await c.req.json();
    const parseResult = LoginRequestSchema.safeParse(body);

    if (!parseResult.success) {
      logger.error('Login validation failed', parseResult.error);
      return respond(
        c,
        failure(
          400,
          loginErrorCodes.validationError,
          '입력된 정보가 올바르지 않습니다.',
          parseResult.error.errors
        )
      );
    }

    // 로그인 처리
    const result = await authenticateUser(supabase, parseResult.data);

    if (!result.ok) {
      logger.error('Login failed', result);
    }

    return respond(c, result);
  });
};
