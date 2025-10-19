'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { UpdateNicknameRequestSchema, type UpdateNicknameRequest, type UpdateNicknameResponse } from '../lib/dto';

export const useUpdateNickname = () => {
  const queryClient = useQueryClient();
  const { token, user, setAuth } = useAuthStore();

  return useMutation({
    mutationFn: async (request: UpdateNicknameRequest) => {
      UpdateNicknameRequestSchema.parse(request);

      const response = await apiClient.patch<UpdateNicknameResponse>('/api/users/me/nickname', request, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data;
    },
    onSuccess: (data) => {
      // 1. React Query 캐시 업데이트
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });

      // 2. Zustand 스토어 업데이트
      if (user && token) {
        setAuth(
          {
            ...user,
            nickname: data.nickname,
          },
          token
        );
      }
    },
  });
};
