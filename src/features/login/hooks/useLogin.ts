'use client';

import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/remote/api-client';
import { LoginRequestSchema, type LoginRequest, type LoginResponse } from '../lib/dto';
import { useAuthStore } from './useAuthStore';
import { useRouter } from 'next/navigation';

export const useLogin = () => {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async (request: LoginRequest) => {
      LoginRequestSchema.parse(request);

      const response = await apiClient.post<LoginResponse>('/api/auth/login', request);

      return response.data;
    },
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      router.push('/dashboard');
    },
  });
};
