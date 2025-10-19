'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import {
  CreateChatRoomRequestSchema,
  type CreateChatRoomRequest,
  type CreateChatRoomResponse,
} from '../lib/dto';

export const useCreateChatRoom = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async (request: CreateChatRoomRequest) => {
      // 클라이언트 측 검증
      CreateChatRoomRequestSchema.parse(request);

      const response = await apiClient.post<CreateChatRoomResponse>('/api/chat-rooms', request, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data;
    },
    onSuccess: (data) => {
      // 1. 채팅방 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['chat-rooms'] });

      // 2. 생성된 채팅방으로 이동
      router.push(`/chat-rooms/${data.room_id}`);
    },
  });
};
