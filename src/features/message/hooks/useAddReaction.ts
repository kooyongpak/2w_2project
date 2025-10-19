'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import {
  AddReactionRequestSchema,
  type AddReactionRequest,
  type AddReactionResponse,
} from '../lib/dto';

export const useAddReaction = (roomId: string) => {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async (request: AddReactionRequest) => {
      // 클라이언트 측 검증
      AddReactionRequestSchema.parse(request);

      const response = await apiClient.post<AddReactionResponse>(
        '/api/messages/reactions',
        request,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    },
    onSuccess: () => {
      // 메시지 목록 캐시 무효화 (Realtime이 처리하지만 즉시 반영을 위해)
      queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
    },
  });
};
