'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import type { SignupRequest, AvailabilityResponse } from '@/features/signup/lib/dto';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface FormFieldsProps {
  register: UseFormRegister<SignupRequest>;
  errors: FieldErrors<SignupRequest>;
  emailCheck?: AvailabilityResponse;
  nicknameCheck?: AvailabilityResponse;
  phoneCheck?: AvailabilityResponse;
  emailLoading: boolean;
  nicknameLoading: boolean;
  phoneLoading: boolean;
}

export function FormFields({
  register,
  errors,
  emailCheck,
  nicknameCheck,
  phoneCheck,
  emailLoading,
  nicknameLoading,
  phoneLoading,
}: FormFieldsProps) {
  return (
    <>
      {/* 이메일 */}
      <div className="space-y-2">
        <Label htmlFor="email">이메일</Label>
        <div className="relative">
          <Input
            id="email"
            type="email"
            placeholder="example@email.com"
            {...register('email')}
            className={errors.email ? 'border-red-500' : ''}
          />
          {emailLoading && (
            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-gray-400" />
          )}
          {!emailLoading && emailCheck && (
            emailCheck.available ? (
              <CheckCircle className="absolute right-3 top-3 h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-500" />
            )
          )}
        </div>
        {errors.email && (
          <p className="text-sm text-red-500">{errors.email.message}</p>
        )}
        {emailCheck && !emailCheck.available && (
          <p className="text-sm text-red-500">{emailCheck.message}</p>
        )}
      </div>

      {/* 닉네임 */}
      <div className="space-y-2">
        <Label htmlFor="nickname">닉네임</Label>
        <div className="relative">
          <Input
            id="nickname"
            type="text"
            placeholder="2~50자 닉네임"
            {...register('nickname')}
            className={errors.nickname ? 'border-red-500' : ''}
          />
          {nicknameLoading && (
            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-gray-400" />
          )}
          {!nicknameLoading && nicknameCheck && (
            nicknameCheck.available ? (
              <CheckCircle className="absolute right-3 top-3 h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-500" />
            )
          )}
        </div>
        {errors.nickname && (
          <p className="text-sm text-red-500">{errors.nickname.message}</p>
        )}
        {nicknameCheck && !nicknameCheck.available && (
          <p className="text-sm text-red-500">{nicknameCheck.message}</p>
        )}
      </div>

      {/* 전화번호 */}
      <div className="space-y-2">
        <Label htmlFor="phoneNumber">전화번호</Label>
        <div className="relative">
          <Input
            id="phoneNumber"
            type="tel"
            placeholder="01012345678"
            {...register('phoneNumber')}
            className={errors.phoneNumber ? 'border-red-500' : ''}
          />
          {phoneLoading && (
            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-gray-400" />
          )}
          {!phoneLoading && phoneCheck && (
            phoneCheck.available ? (
              <CheckCircle className="absolute right-3 top-3 h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-500" />
            )
          )}
        </div>
        {errors.phoneNumber && (
          <p className="text-sm text-red-500">{errors.phoneNumber.message}</p>
        )}
        {phoneCheck && !phoneCheck.available && (
          <p className="text-sm text-red-500">{phoneCheck.message}</p>
        )}
      </div>

      {/* 비밀번호 */}
      <div className="space-y-2">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          placeholder="4자 이상"
          {...register('password')}
          className={errors.password ? 'border-red-500' : ''}
        />
        {errors.password && (
          <p className="text-sm text-red-500">{errors.password.message}</p>
        )}
      </div>

      {/* 비밀번호 확인 */}
      <div className="space-y-2">
        <Label htmlFor="passwordConfirm">비밀번호 확인</Label>
        <Input
          id="passwordConfirm"
          type="password"
          placeholder="비밀번호를 다시 입력하세요"
          {...register('passwordConfirm')}
          className={errors.passwordConfirm ? 'border-red-500' : ''}
        />
        {errors.passwordConfirm && (
          <p className="text-sm text-red-500">{errors.passwordConfirm.message}</p>
        )}
      </div>
    </>
  );
}
