'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import type { ChatRoomDetail } from '../lib/dto';

/**
 * 채팅방 상세 정보 조회 훅
 */
export const useChatRoomDetail = (roomId: string) => {
  const { token, isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['chat-room-detail', roomId],
    queryFn: async (): Promise<ChatRoomDetail> => {
      const response = await apiClient.get<ChatRoomDetail>(`/api/chat-rooms/${roomId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
    enabled: isAuthenticated && !!token && !!roomId,
    staleTime: 1000 * 60 * 5, // 5분
    gcTime: 1000 * 60 * 10, // 10분
  });
};
