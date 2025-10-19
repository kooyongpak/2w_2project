import jwt from 'jsonwebtoken';
import type { UserInfo } from '@/features/login/backend/schema';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-in-production';
const JWT_EXPIRES_IN = '24h';

export interface JwtPayload {
  user_id: string;
  email: string;
  nickname: string;
  iat?: number;
  exp?: number;
}

export const generateToken = (user: UserInfo): string => {
  const payload: JwtPayload = {
    user_id: user.user_id,
    email: user.email,
    nickname: user.nickname,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

export const verifyToken = (token: string): JwtPayload | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch (error) {
    return null;
  }
};

export const decodeToken = (token: string): JwtPayload | null => {
  try {
    return jwt.decode(token) as JwtPayload;
  } catch (error) {
    return null;
  }
};
