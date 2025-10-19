'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import { AvailabilityResponseSchema, type AvailabilityResponse } from '@/features/signup/lib/dto';

type CheckType = 'email' | 'nickname' | 'phone';

const checkAvailability = async (type: CheckType, value: string): Promise<AvailabilityResponse> => {
  try {
    const endpoints = {
      email: '/api/auth/check-email',
      nickname: '/api/auth/check-nickname',
      phone: '/api/auth/check-phone',
    };

    const params = {
      email: { email: value },
      nickname: { nickname: value },
      phone: { phone: value },
    };

    const { data } = await apiClient.get(endpoints[type], { params: params[type] });
    return AvailabilityResponseSchema.parse(data);
  } catch (error) {
    const message = extractApiErrorMessage(error, '중복 확인에 실패했습니다.');
    throw new Error(message);
  }
};

export const useCheckAvailability = (type: CheckType, value: string) =>
  useQuery({
    queryKey: ['checkAvailability', type, value],
    queryFn: () => checkAvailability(type, value),
    enabled: Boolean(value) && value.length >= 2,
    staleTime: 60 * 1000,
  });
