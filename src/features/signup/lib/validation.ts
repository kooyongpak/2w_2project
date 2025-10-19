export const phoneRegex = /^010\d{8}$/;

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): boolean => {
  return password.length >= 4;
};

export const validatePhoneNumber = (phone: string): boolean => {
  return phoneRegex.test(phone);
};

export const validateNickname = (nickname: string): boolean => {
  return nickname.length >= 2 && nickname.length <= 50;
};
