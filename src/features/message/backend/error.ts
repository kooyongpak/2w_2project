export const messageErrorCodes = {
  validationError: 'MESSAGE_VALIDATION_ERROR',
  messageNotFound: 'MESSAGE_NOT_FOUND',
  roomNotFound: 'ROOM_NOT_FOUND',
  parentMessageNotFound: 'PARENT_MESSAGE_NOT_FOUND',
  unauthorized: 'UNAUTHORIZED',
  databaseError: 'MESSAGE_DATABASE_ERROR',
  reactionAlreadyExists: 'REACTION_ALREADY_EXISTS',
  reactionNotFound: 'REACTION_NOT_FOUND',
} as const;

export type MessageErrorCode = (typeof messageErrorCodes)[keyof typeof messageErrorCodes];
