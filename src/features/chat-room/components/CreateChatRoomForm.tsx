'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useCreateChatRoom } from '../hooks/useCreateChatRoom';
import { CreateChatRoomRequestSchema, type CreateChatRoomRequest } from '../lib/dto';
import { extractApiErrorMessage } from '@/lib/remote/api-client';

export function CreateChatRoomForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateChatRoomRequest>({
    resolver: zodResolver(CreateChatRoomRequestSchema),
  });

  const { mutate: createChatRoom, isPending, error } = useCreateChatRoom();

  const onSubmit = (data: CreateChatRoomRequest) => {
    createChatRoom(data);
  };

  const handleCancel = () => {
    router.push('/chat-rooms');
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>새 채팅방 만들기</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="room_name">채팅방 이름</Label>
            <Input
              id="room_name"
              type="text"
              placeholder="2~100자 채팅방 이름"
              {...register('room_name')}
              className={errors.room_name ? 'border-red-500' : ''}
              disabled={isPending}
              autoFocus
            />
            {errors.room_name && (
              <p className="text-sm text-red-500">{errors.room_name.message}</p>
            )}
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3">
              <p className="text-sm text-red-600">
                {extractApiErrorMessage(error, '채팅방 생성에 실패했습니다.')}
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-end pt-4">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isPending}>
              취소
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? '생성 중...' : '생성'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
