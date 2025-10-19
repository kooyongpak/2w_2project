'use client';

import { LoginForm } from '@/features/login/components/login-form';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">로그인</h1>
          <p className="mt-2 text-gray-600">
            이메일 또는 전화번호로 로그인하세요
          </p>
        </div>
        <div className="rounded-lg bg-white p-8 shadow-md">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
