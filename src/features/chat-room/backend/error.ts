export const chatRoomErrorCodes = {
  validationError: 'CHAT_ROOM_VALIDATION_ERROR',
  roomNotFound: 'ROOM_NOT_FOUND',
  roomNameAlreadyExists: 'ROOM_NAME_ALREADY_EXISTS',
  databaseError: 'CHAT_ROOM_DATABASE_ERROR',
  unauthorized: 'UNAUTHORIZED',
} as const;

export type ChatRoomErrorCode = (typeof chatRoomErrorCodes)[keyof typeof chatRoomErrorCodes];
