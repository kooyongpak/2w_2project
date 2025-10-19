'use client';

import { useMutation } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import { SignupRequestSchema, SignupResponseSchema, type SignupRequest } from '@/features/signup/lib/dto';

const signup = async (data: SignupRequest) => {
  try {
    const validated = SignupRequestSchema.parse(data);
    const { data: responseData } = await apiClient.post('/api/auth/signup', validated);
    return SignupResponseSchema.parse(responseData);
  } catch (error) {
    const message = extractApiErrorMessage(error, '회원가입에 실패했습니다.');
    throw new Error(message);
  }
};

export const useSignup = () =>
  useMutation({
    mutationFn: signup,
  });
