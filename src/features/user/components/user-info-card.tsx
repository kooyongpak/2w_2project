'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import type { UserMeResponse } from '../lib/dto';
import { format } from 'date-fns';

interface UserInfoCardProps {
  user: UserMeResponse;
}

export function UserInfoCard({ user }: UserInfoCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>내 정보</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-gray-500">이메일</p>
          <p className="font-medium">{user.email}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">닉네임</p>
          <p className="font-medium">{user.nickname}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">전화번호</p>
          <p className="font-medium">{user.phone_number}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">가입일</p>
          <p className="font-medium">
            {format(new Date(user.created_at), 'yyyy년 MM월 dd일')}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
