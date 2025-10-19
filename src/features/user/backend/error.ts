export const userErrorCodes = {
  validationError: 'USER_VALIDATION_ERROR',
  userNotFound: 'USER_NOT_FOUND',
  nicknameAlreadyExists: 'NICKNAME_ALREADY_EXISTS',
  nicknameUnchanged: 'NICKNAME_UNCHANGED',
  databaseError: 'USER_DATABASE_ERROR',
  unauthorized: 'UNAUTHORIZED',
} as const;

export type UserErrorCode = (typeof userErrorCodes)[keyof typeof userErrorCodes];
