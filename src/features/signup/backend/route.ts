import type { Hono } from 'hono';
import { failure, respond } from '@/backend/http/response';
import { getLogger, getSupabase, type AppEnv } from '@/backend/hono/context';
import {
  SignupRequestSchema,
  CheckEmailSchema,
  CheckNicknameSchema,
  CheckPhoneSchema,
} from './schema';
import {
  createUser,
  checkEmailAvailability,
  checkNicknameAvailability,
  checkPhoneAvailability,
} from './service';
import { signupErrorCodes } from './error';

export const registerSignupRoutes = (app: Hono<AppEnv>) => {
  // Health check endpoint for debugging
  app.get('/auth/health', async (c) => {
    return c.json({ status: 'ok', message: 'Signup routes are registered' });
  });

  // POST /api/auth/signup
  app.post('/auth/signup', async (c) => {
    // 1. 요청 바디 검증
    const body = await c.req.json();
    const parsedBody = SignupRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '입력값이 올바르지 않습니다.', parsedBody.error.format())
      );
    }

    // 2. 서비스 추출
    const supabase = getSupabase(c);
    const logger = getLogger(c);

    // 3. 비즈니스 로직 실행
    const result = await createUser(supabase, parsedBody.data);

    // 4. 결과 반환
    if (!result.ok) {
      logger.error('Signup failed', result);
    }

    return respond(c, result);
  });

  // GET /api/auth/check-email
  app.get('/auth/check-email', async (c) => {
    const email = c.req.query('email');
    const parsed = CheckEmailSchema.safeParse({ email });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '이메일 형식이 올바르지 않습니다.')
      );
    }

    const supabase = getSupabase(c);
    const result = await checkEmailAvailability(supabase, parsed.data.email);

    return respond(c, result);
  });

  // GET /api/auth/check-nickname
  app.get('/auth/check-nickname', async (c) => {
    const nickname = c.req.query('nickname');
    const parsed = CheckNicknameSchema.safeParse({ nickname });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '닉네임 형식이 올바르지 않습니다.')
      );
    }

    const supabase = getSupabase(c);
    const result = await checkNicknameAvailability(supabase, parsed.data.nickname);

    return respond(c, result);
  });

  // GET /api/auth/check-phone
  app.get('/auth/check-phone', async (c) => {
    const phone = c.req.query('phone');
    const parsed = CheckPhoneSchema.safeParse({ phone });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '전화번호 형식이 올바르지 않습니다.')
      );
    }

    const supabase = getSupabase(c);
    const result = await checkPhoneAvailability(supabase, parsed.data.phone);

    return respond(c, result);
  });
};
