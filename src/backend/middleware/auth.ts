import type { Context, Next } from 'hono';
import type { AppEnv } from '@/backend/hono/context';
import { verifyToken } from '@/lib/auth/jwt';

export const requireAuth = () => {
  return async (c: Context<AppEnv>, next: Next) => {
    const authHeader = c.req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다.' } },
        401
      );
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);

    if (!payload) {
      return c.json(
        { error: { code: 'INVALID_TOKEN', message: '유효하지 않은 토큰입니다.' } },
        401
      );
    }

    // Context에 사용자 정보 저장
    c.set('userId', payload.user_id);
    c.set('userEmail', payload.email);
    c.set('userNickname', payload.nickname);

    await next();
  };
};
