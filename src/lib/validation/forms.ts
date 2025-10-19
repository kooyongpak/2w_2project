export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidPhoneNumber = (phone: string): boolean => {
  // 010으로 시작하는 11자리 숫자
  const phoneRegex = /^010\d{8}$/;
  return phoneRegex.test(phone);
};

export const isStrongPassword = (password: string): boolean => {
  // 최소 4자
  return password.length >= 4;
};

export const getPasswordStrength = (password: string): 'weak' | 'medium' | 'strong' => {
  if (password.length < 4) return 'weak';
  if (password.length >= 8) return 'strong';
  return 'medium';
};
