'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import {
  DeleteReactionRequestSchema,
  type DeleteReactionRequest,
  type DeleteReactionResponse,
} from '../lib/dto';

export const useDeleteReaction = (roomId: string) => {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async (request: DeleteReactionRequest) => {
      // 클라이언트 측 검증
      DeleteReactionRequestSchema.parse(request);

      const response = await apiClient.delete<DeleteReactionResponse>(
        '/api/messages/reactions',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          data: request,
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
