import { z } from 'zod';

// 로그인 요청
export const LoginRequestSchema = z.object({
  identifier: z
    .string()
    .min(1, { message: '이메일 또는 전화번호를 입력해주세요.' }),
  password: z
    .string()
    .min(1, { message: '비밀번호를 입력해주세요.' }),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

// 로그인 응답 - 사용자 정보
export const UserInfoSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  nickname: z.string(),
  phone_number: z.string(),
});

export type UserInfo = z.infer<typeof UserInfoSchema>;

// 로그인 응답
export const LoginResponseSchema = z.object({
  user: UserInfoSchema,
  token: z.string(),
});

export type LoginResponse = z.infer<typeof LoginResponseSchema>;
