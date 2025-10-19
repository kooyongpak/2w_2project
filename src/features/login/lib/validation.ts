const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^010\d{8}$/;

export type IdentifierType = 'email' | 'phone' | 'unknown';

export const detectIdentifierType = (identifier: string): IdentifierType => {
  if (emailRegex.test(identifier)) {
    return 'email';
  }
  if (phoneRegex.test(identifier)) {
    return 'phone';
  }
  return 'unknown';
};

export const validateIdentifier = (identifier: string): boolean => {
  const type = detectIdentifierType(identifier);
  return type === 'email' || type === 'phone';
};
