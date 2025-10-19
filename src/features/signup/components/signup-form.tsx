'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useSignup } from '@/features/signup/hooks/useSignup';
import { useCheckAvailability } from '@/features/signup/hooks/useCheckAvailability';
import { SignupRequestSchema, type SignupRequest } from '@/features/signup/lib/dto';
import { FormFields } from './form-fields';

export function SignupForm() {
  const router = useRouter();
  const { toast } = useToast();
  const signupMutation = useSignup();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupRequest>({
    resolver: zodResolver(SignupRequestSchema),
    mode: 'onChange',
  });

  const email = watch('email');
  const nickname = watch('nickname');
  const phoneNumber = watch('phoneNumber');

  const { data: emailCheck, isLoading: emailLoading } = useCheckAvailability('email', email);
  const { data: nicknameCheck, isLoading: nicknameLoading } = useCheckAvailability('nickname', nickname);
  const { data: phoneCheck, isLoading: phoneLoading } = useCheckAvailability('phone', phoneNumber);

  const onSubmit = async (data: SignupRequest) => {
    // 중복 확인
    if (!emailCheck?.available) {
      toast({
        title: '이메일 오류',
        description: '이미 사용 중인 이메일입니다.',
        variant: 'destructive',
      });
      return;
    }

    if (!nicknameCheck?.available) {
      toast({
        title: '닉네임 오류',
        description: '이미 사용 중인 닉네임입니다.',
        variant: 'destructive',
      });
      return;
    }

    if (!phoneCheck?.available) {
      toast({
        title: '전화번호 오류',
        description: '이미 사용 중인 전화번호입니다.',
        variant: 'destructive',
      });
      return;
    }

    signupMutation.mutate(data, {
      onSuccess: () => {
        toast({
          title: '회원가입 성공',
          description: '회원가입이 완료되었습니다. 로그인 페이지로 이동합니다.',
        });
        router.push('/login');
      },
      onError: (error: Error) => {
        toast({
          title: '회원가입 실패',
          description: error.message,
          variant: 'destructive',
        });
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormFields
        register={register}
        errors={errors}
        emailCheck={emailCheck}
        nicknameCheck={nicknameCheck}
        phoneCheck={phoneCheck}
        emailLoading={emailLoading}
        nicknameLoading={nicknameLoading}
        phoneLoading={phoneLoading}
      />

      <Button
        type="submit"
        className="w-full"
        disabled={signupMutation.isPending}
      >
        {signupMutation.isPending ? '가입 중...' : '가입하기'}
      </Button>

      <div className="text-center text-sm">
        이미 계정이 있으신가요?{' '}
        <a href="/login" className="text-blue-600 hover:underline">
          로그인
        </a>
      </div>
    </form>
  );
}
