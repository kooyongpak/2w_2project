'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import {
  SendMessageRequestSchema,
  type SendMessageRequest,
  type SendMessageResponse,
} from '../lib/dto';

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async (request: SendMessageRequest) => {
      // 클라이언트 측 검증
      SendMessageRequestSchema.parse(request);

      const response = await apiClient.post<SendMessageResponse>('/api/messages', request, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data;
    },
    onSuccess: (data) => {
      // 메시지 목록 캐시 무효화 (Realtime이 처리하지만 즉시 반영을 위해)
      queryClient.invalidateQueries({ queryKey: ['messages', data.room_id] });
    },
  });
};
