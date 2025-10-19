import { z } from 'zod';

// 회원가입 요청
export const SignupRequestSchema = z
  .object({
    email: z
      .string()
      .email({ message: '유효한 이메일 주소를 입력해주세요.' })
      .min(1, { message: '이메일은 필수 입력 항목입니다.' }),
    nickname: z
      .string()
      .min(2, { message: '닉네임은 최소 2자 이상이어야 합니다.' })
      .max(50, { message: '닉네임은 최대 50자까지 가능합니다.' }),
    phoneNumber: z
      .string()
      .regex(/^010\d{8}$/, { message: '전화번호는 010으로 시작하는 11자리 숫자여야 합니다.' }),
    password: z
      .string()
      .min(4, { message: '비밀번호는 최소 4자 이상이어야 합니다.' }),
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['passwordConfirm'],
  });

export type SignupRequest = z.infer<typeof SignupRequestSchema>;

// 회원가입 응답
export const SignupResponseSchema = z.object({
  userId: z.string().uuid(),
  message: z.string(),
});

export type SignupResponse = z.infer<typeof SignupResponseSchema>;

// 이메일 중복 확인
export const CheckEmailSchema = z.object({
  email: z.string().email(),
});

// 닉네임 중복 확인
export const CheckNicknameSchema = z.object({
  nickname: z.string().min(2).max(50),
});

// 전화번호 중복 확인
export const CheckPhoneSchema = z.object({
  phone: z.string().regex(/^010\d{8}$/),
});

// 중복 확인 응답
export const AvailabilityResponseSchema = z.object({
  available: z.boolean(),
  message: z.string(),
});

export type AvailabilityResponse = z.infer<typeof AvailabilityResponseSchema>;

// DB users 테이블 row (snake_case)
export const UserRowSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  nickname: z.string(),
  phone_number: z.string(),
  password_hash: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UserRow = z.infer<typeof UserRowSchema>;
