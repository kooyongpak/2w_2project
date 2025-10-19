'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useUpdateNickname } from '../hooks/useUpdateNickname';
import { UpdateNicknameRequestSchema, type UpdateNicknameRequest } from '../lib/dto';
import { useState } from 'react';
import { extractApiErrorMessage } from '@/lib/remote/api-client';

export function NicknameUpdateForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UpdateNicknameRequest>({
    resolver: zodResolver(UpdateNicknameRequestSchema),
  });

  const { mutate: updateNickname, isPending, error } = useUpdateNickname();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const onSubmit = (data: UpdateNicknameRequest) => {
    setSuccessMessage(null);
    updateNickname(data, {
      onSuccess: () => {
        setSuccessMessage('닉네임이 변경되었습니다.');
        reset();
      },
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>닉네임 변경</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nickname">새 닉네임</Label>
            <Input
              id="nickname"
              type="text"
              placeholder="2~50자 닉네임"
              {...register('nickname')}
              className={errors.nickname ? 'border-red-500' : ''}
              disabled={isPending}
            />
            {errors.nickname && (
              <p className="text-sm text-red-500">{errors.nickname.message}</p>
            )}
          </div>

          {error && (
            <p className="text-sm text-red-500">
              {extractApiErrorMessage(error, '닉네임 변경에 실패했습니다.')}
            </p>
          )}

          {successMessage && (
            <p className="text-sm text-green-500">{successMessage}</p>
          )}

          <Button type="submit" disabled={isPending}>
            {isPending ? '변경 중...' : '저장'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
