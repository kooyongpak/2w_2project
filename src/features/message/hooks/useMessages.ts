'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { apiClient } from '@/lib/remote/api-client';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import type { MessagesListResponse } from '../lib/dto';

/**
 * 메시지 목록 조회 + Realtime 구독 훅
 */
export const useMessages = (roomId: string) => {
  const { token, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['messages', roomId],
    queryFn: async (): Promise<MessagesListResponse> => {
      const response = await apiClient.get<MessagesListResponse>(`/api/messages/${roomId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
    enabled: isAuthenticated && !!token && !!roomId,
    staleTime: 0, // 항상 최신 데이터 유지
    gcTime: 1000 * 60 * 5, // 5분
  });

  // Supabase Realtime 구독
  useEffect(() => {
    if (!roomId || !isAuthenticated) return;

    const supabase = getSupabaseBrowserClient();

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          // 새 메시지 삽입 시 React Query 캐시 무효화
          queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          // 메시지 삭제 시 React Query 캐시 무효화
          queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'message_reactions',
        },
        () => {
          // 반응 변경 시 React Query 캐시 무효화 (모든 메시지의 like_count 업데이트)
          queryClient.invalidateQueries({ queryKey: ['messages', roomId] });
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [roomId, isAuthenticated, queryClient]);

  return query;
};
