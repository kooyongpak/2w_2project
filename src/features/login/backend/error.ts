export const loginErrorCodes = {
  validationError: 'LOGIN_VALIDATION_ERROR',
  invalidCredentials: 'INVALID_CREDENTIALS',
  databaseError: 'LOGIN_DATABASE_ERROR',
  tokenGenerationError: 'TOKEN_GENERATION_ERROR',
} as const;

export type LoginErrorCode = (typeof loginErrorCodes)[keyof typeof loginErrorCodes];
