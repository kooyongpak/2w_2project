'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { useQueryClient } from '@tanstack/react-query';

export const useLogout = () => {
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const queryClient = useQueryClient();

  const logout = () => {
    // 1. Zustand 스토어 초기화 (localStorage도 자동 초기화)
    clearAuth();

    // 2. React Query 캐시 초기화
    queryClient.clear();

    // 3. 로그인 페이지로 리디렉션
    router.push('/login');
  };

  return { logout };
};
