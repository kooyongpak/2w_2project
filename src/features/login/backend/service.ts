import type { SupabaseClient } from '@supabase/supabase-js';
import type { LoginRequest, UserInfo, LoginResponse } from './schema';
import { detectIdentifierType } from '../lib/validation';
import { verifyPassword } from '@/lib/auth/password';
import { generateToken } from '@/lib/auth/jwt';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { loginErrorCodes, type LoginErrorCode } from './error';

export const authenticateUser = async (
  supabase: SupabaseClient,
  request: LoginRequest
): Promise<HandlerResult<LoginResponse, LoginErrorCode, unknown>> => {
  const { identifier, password } = request;

  // 1. Identifier 타입 감지
  const identifierType = detectIdentifierType(identifier);

  if (identifierType === 'unknown') {
    return failure(
      401,
      loginErrorCodes.invalidCredentials,
      '입력된 계정 정보와 비밀번호가 일치하지 않습니다.'
    );
  }

  // 2. 사용자 조회
  const column = identifierType === 'email' ? 'email' : 'phone_number';
  const { data: user, error: dbError } = await supabase
    .from('users')
    .select('user_id, email, nickname, phone_number, password_hash')
    .eq(column, identifier)
    .single();

  if (dbError || !user) {
    // 보안상 계정 존재 여부를 노출하지 않음
    return failure(
      401,
      loginErrorCodes.invalidCredentials,
      '입력된 계정 정보와 비밀번호가 일치하지 않습니다.'
    );
  }

  // 3. 비밀번호 검증
  const isPasswordValid = await verifyPassword(password, user.password_hash);

  if (!isPasswordValid) {
    return failure(
      401,
      loginErrorCodes.invalidCredentials,
      '입력된 계정 정보와 비밀번호가 일치하지 않습니다.'
    );
  }

  // 4. JWT 토큰 생성
  const userInfo: UserInfo = {
    user_id: user.user_id,
    email: user.email,
    nickname: user.nickname,
    phone_number: user.phone_number,
  };

  const token = generateToken(userInfo);

  const response: LoginResponse = {
    user: userInfo,
    token,
  };

  return success(response, 200);
};
