import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { userErrorCodes, type UserErrorCode } from './error';
import type { UserMeResponse, UpdateNicknameRequest, UpdateNicknameResponse } from './schema';

const USERS_TABLE = 'users';

/**
 * 현재 사용자 정보 조회
 */
export const getCurrentUser = async (
  client: SupabaseClient,
  userId: string
): Promise<HandlerResult<UserMeResponse, UserErrorCode, unknown>> => {
  const { data: user, error } = await client
    .from(USERS_TABLE)
    .select('user_id, email, nickname, phone_number, created_at, updated_at')
    .eq('user_id', userId)
    .single();

  if (error || !user) {
    return failure(
      404,
      userErrorCodes.userNotFound,
      '사용자를 찾을 수 없습니다.',
      error
    );
  }

  return success(user as UserMeResponse, 200);
};

/**
 * 닉네임 변경
 */
export const updateNickname = async (
  client: SupabaseClient,
  userId: string,
  request: UpdateNicknameRequest
): Promise<HandlerResult<UpdateNicknameResponse, UserErrorCode, unknown>> => {
  const { nickname } = request;

  // 1. 현재 사용자 정보 조회
  const currentUserResult = await getCurrentUser(client, userId);
  if (!currentUserResult.ok) {
    return currentUserResult as any;
  }

  const currentUser = currentUserResult.data;

  // 2. 현재 닉네임과 동일한지 확인
  if (currentUser.nickname === nickname) {
    return failure(
      400,
      userErrorCodes.nicknameUnchanged,
      '현재 닉네임과 동일합니다. 다른 닉네임을 입력해주세요.'
    );
  }

  // 3. 닉네임 중복 확인 (다른 사용자)
  const { data: existingUser, error: checkError } = await client
    .from(USERS_TABLE)
    .select('nickname')
    .eq('nickname', nickname)
    .neq('user_id', userId)
    .maybeSingle();

  if (checkError) {
    return failure(
      500,
      userErrorCodes.databaseError,
      '닉네임 확인 중 오류가 발생했습니다.',
      checkError
    );
  }

  if (existingUser) {
    return failure(
      409,
      userErrorCodes.nicknameAlreadyExists,
      '이미 사용 중인 닉네임입니다.'
    );
  }

  // 4. 닉네임 업데이트
  const { data: updatedUser, error: updateError } = await client
    .from(USERS_TABLE)
    .update({ nickname, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select('nickname, updated_at')
    .single();

  if (updateError || !updatedUser) {
    return failure(
      500,
      userErrorCodes.databaseError,
      '닉네임 변경 중 오류가 발생했습니다.',
      updateError
    );
  }

  return success(updatedUser as UpdateNicknameResponse, 200);
};
