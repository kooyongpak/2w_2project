export const signupErrorCodes = {
  validationError: 'SIGNUP_VALIDATION_ERROR',
  emailAlreadyExists: 'EMAIL_ALREADY_EXISTS',
  nicknameAlreadyExists: 'NICKNAME_ALREADY_EXISTS',
  phoneAlreadyExists: 'PHONE_ALREADY_EXISTS',
  passwordMismatch: 'PASSWORD_MISMATCH',
  databaseError: 'SIGNUP_DATABASE_ERROR',
} as const;

type SignupErrorValue = (typeof signupErrorCodes)[keyof typeof signupErrorCodes];
export type SignupServiceError = SignupErrorValue;
