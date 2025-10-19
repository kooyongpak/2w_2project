'use client';

import { SignupForm } from '@/features/signup/components/signup-form';

export default function SignupPage() {
  return (
    <div className="container mx-auto flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold">회원가입</h1>
          <p className="mt-2 text-gray-600">새로운 계정을 만들어보세요</p>
        </div>
        <SignupForm />
      </div>
    </div>
  );
}
