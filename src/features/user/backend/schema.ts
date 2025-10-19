import { z } from 'zod';

// 사용자 정보 응답
export const UserMeResponseSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  nickname: z.string(),
  phone_number: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UserMeResponse = z.infer<typeof UserMeResponseSchema>;

// 닉네임 변경 요청
export const UpdateNicknameRequestSchema = z.object({
  nickname: z
    .string()
    .min(2, { message: '닉네임은 최소 2자 이상이어야 합니다.' })
    .max(50, { message: '닉네임은 최대 50자까지 가능합니다.' }),
});

export type UpdateNicknameRequest = z.infer<typeof UpdateNicknameRequestSchema>;

// 닉네임 변경 응답
export const UpdateNicknameResponseSchema = z.object({
  nickname: z.string(),
  updated_at: z.string(),
});

export type UpdateNicknameResponse = z.infer<typeof UpdateNicknameResponseSchema>;
