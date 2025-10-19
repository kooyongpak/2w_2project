'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import type { ChatRoomsListResponse } from '../lib/dto';

/**
 * 채팅방 목록 조회 훅
 */
export const useChatRooms = () => {
  const { token, isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['chat-rooms'],
    queryFn: async (): Promise<ChatRoomsListResponse> => {
      const response = await apiClient.get<ChatRoomsListResponse>('/api/chat-rooms', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
    enabled: isAuthenticated && !!token,
    staleTime: 1000 * 60, // 1분
    gcTime: 1000 * 60 * 5, // 5분
  });
};
