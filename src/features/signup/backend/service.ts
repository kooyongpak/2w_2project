import type { SupabaseClient } from '@supabase/supabase-js';
import { failure, success, type HandlerResult } from '@/backend/http/response';
import { hashPassword } from '@/lib/auth/password';
import {
  SignupResponseSchema,
  AvailabilityResponseSchema,
  type SignupRequest,
  type SignupResponse,
  type AvailabilityResponse,
} from './schema';
import { signupErrorCodes, type SignupServiceError } from './error';

const USERS_TABLE = 'users';

/**
 * 사용자 생성
 */
export const createUser = async (
  client: SupabaseClient,
  data: SignupRequest
): Promise<HandlerResult<SignupResponse, SignupServiceError, unknown>> => {
  // 1. 이메일 중복 확인
  const emailCheck = await checkEmailAvailability(client, data.email);
  if (emailCheck.ok && !emailCheck.data.available) {
    return failure(409, signupErrorCodes.emailAlreadyExists, '이미 사용 중인 이메일입니다.');
  }

  // 2. 닉네임 중복 확인
  const nicknameCheck = await checkNicknameAvailability(client, data.nickname);
  if (nicknameCheck.ok && !nicknameCheck.data.available) {
    return failure(409, signupErrorCodes.nicknameAlreadyExists, '이미 사용 중인 닉네임입니다.');
  }

  // 3. 전화번호 중복 확인
  const phoneCheck = await checkPhoneAvailability(client, data.phoneNumber);
  if (phoneCheck.ok && !phoneCheck.data.available) {
    return failure(409, signupErrorCodes.phoneAlreadyExists, '이미 사용 중인 전화번호입니다.');
  }

  // 4. 비밀번호 해싱
  const passwordHash = await hashPassword(data.password);

  // 5. 사용자 생성
  const { data: insertedData, error } = await client
    .from(USERS_TABLE)
    .insert({
      email: data.email,
      nickname: data.nickname,
      phone_number: data.phoneNumber,
      password_hash: passwordHash,
    })
    .select('user_id')
    .single();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '회원가입 처리 중 오류가 발생했습니다.', error);
  }

  // 6. 응답 생성
  const response: SignupResponse = {
    userId: insertedData.user_id,
    message: '회원가입이 완료되었습니다.',
  };

  const parsed = SignupResponseSchema.safeParse(response);

  if (!parsed.success) {
    return failure(500, signupErrorCodes.validationError, '응답 데이터 검증 실패', parsed.error.format());
  }

  return success(parsed.data, 201);
};

/**
 * 이메일 사용 가능 여부 확인
 */
export const checkEmailAvailability = async (
  client: SupabaseClient,
  email: string
): Promise<HandlerResult<AvailabilityResponse, SignupServiceError, unknown>> => {
  const { data, error } = await client
    .from(USERS_TABLE)
    .select('email')
    .eq('email', email)
    .maybeSingle();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '이메일 확인 중 오류가 발생했습니다.', error);
  }

  const available = data === null;
  const message = available ? '사용 가능한 이메일입니다.' : '이미 사용 중인 이메일입니다.';

  return success({ available, message });
};

/**
 * 닉네임 사용 가능 여부 확인
 */
export const checkNicknameAvailability = async (
  client: SupabaseClient,
  nickname: string
): Promise<HandlerResult<AvailabilityResponse, SignupServiceError, unknown>> => {
  const { data, error } = await client
    .from(USERS_TABLE)
    .select('nickname')
    .eq('nickname', nickname)
    .maybeSingle();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '닉네임 확인 중 오류가 발생했습니다.', error);
  }

  const available = data === null;
  const message = available ? '사용 가능한 닉네임입니다.' : '이미 사용 중인 닉네임입니다.';

  return success({ available, message });
};

/**
 * 전화번호 사용 가능 여부 확인
 */
export const checkPhoneAvailability = async (
  client: SupabaseClient,
  phone: string
): Promise<HandlerResult<AvailabilityResponse, SignupServiceError, unknown>> => {
  const { data, error } = await client
    .from(USERS_TABLE)
    .select('phone_number')
    .eq('phone_number', phone)
    .maybeSingle();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '전화번호 확인 중 오류가 발생했습니다.', error);
  }

  const available = data === null;
  const message = available ? '사용 가능한 전화번호입니다.' : '이미 사용 중인 전화번호입니다.';

  return success({ available, message });
};
