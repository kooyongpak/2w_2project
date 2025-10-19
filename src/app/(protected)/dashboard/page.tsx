'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { UserInfoCard } from '@/features/user/components/user-info-card';
import { NicknameUpdateForm } from '@/features/user/components/nickname-update-form';
import { useCurrentUser } from '@/features/user/hooks/useCurrentUser';
import { useLogout } from '@/features/user/hooks/useLogout';
import { Loader2 } from 'lucide-react';

type DashboardPageProps = {
  params: Promise<Record<string, never>>;
};

export default function DashboardPage({ params }: DashboardPageProps) {
  void params;
  const { data: user, isLoading, error } = useCurrentUser();
  const { logout } = useLogout();

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">대시보드</h1>
          <Button onClick={logout} variant="outline">
            로그아웃
          </Button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 p-4">
            <p className="text-red-600">사용자 정보를 불러오는데 실패했습니다.</p>
          </div>
        )}

        {user && (
          <div className="grid gap-6 md:grid-cols-2">
            <UserInfoCard user={user} />
            <NicknameUpdateForm />
          </div>
        )}

        <div className="flex justify-center">
          <Link href="/chat-rooms">
            <Button size="lg">채팅방 목록으로 이동</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
