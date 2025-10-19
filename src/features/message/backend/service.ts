import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { messageErrorCodes, type MessageErrorCode } from './error';
import type {
  MessagesListResponse,
  MessageItem,
  SendMessageRequest,
  SendMessageResponse,
  AddReactionRequest,
  AddReactionResponse,
  DeleteReactionRequest,
  DeleteReactionResponse,
} from './schema';

const MESSAGES_TABLE = 'chat_messages';
const REACTIONS_TABLE = 'message_reactions';
const ROOMS_TABLE = 'chat_rooms';

/**
 * 채팅방의 메시지 목록 조회
 */
export const getMessages = async (
  client: SupabaseClient,
  roomId: string,
  userId: string
): Promise<HandlerResult<MessagesListResponse, MessageErrorCode, unknown>> => {
  // 1. 채팅방 존재 확인
  const { data: room, error: roomError } = await client
    .from(ROOMS_TABLE)
    .select('room_id')
    .eq('room_id', roomId)
    .maybeSingle();

  if (roomError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '채팅방 확인 중 오류가 발생했습니다.',
      roomError
    );
  }

  if (!room) {
    return failure(404, messageErrorCodes.roomNotFound, '채팅방을 찾을 수 없습니다.');
  }

  // 2. 메시지 목록 조회 (JOIN으로 필요한 데이터 모두 가져오기)
  const { data: messages, error: messagesError } = await client
    .from(MESSAGES_TABLE)
    .select(
      `
      message_id,
      room_id,
      user_id,
      message_type,
      content,
      parent_message_id,
      created_at,
      users!user_id (
        nickname
      )
    `
    )
    .eq('room_id', roomId)
    .order('created_at', { ascending: true });

  if (messagesError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '메시지 목록 조회 중 오류가 발생했습니다.',
      messagesError
    );
  }

  // 3. 각 메시지에 대한 부모 메시지 정보와 반응 정보 가져오기
  const messageIds = (messages || []).map((m: any) => m.message_id);
  const parentMessageIds = (messages || [])
    .filter((m: any) => m.parent_message_id)
    .map((m: any) => m.parent_message_id);

  // 부모 메시지 정보 조회
  let parentMessages: any[] = [];
  if (parentMessageIds.length > 0) {
    const { data, error } = await client
      .from(MESSAGES_TABLE)
      .select(
        `
        message_id,
        content,
        users!user_id (
          nickname
        )
      `
      )
      .in('message_id', parentMessageIds);

    if (!error && data) {
      parentMessages = data;
    }
  }

  // 반응 정보 조회 (좋아요 개수 및 내가 좋아요 했는지)
  let reactions: any[] = [];
  if (messageIds.length > 0) {
    const { data, error } = await client
      .from(REACTIONS_TABLE)
      .select('message_id, user_id')
      .in('message_id', messageIds);

    if (!error && data) {
      reactions = data;
    }
  }

  // 4. 데이터 변환
  const transformedMessages: MessageItem[] = (messages || []).map((message: any) => {
    const parentMsg = parentMessages.find((p: any) => p.message_id === message.parent_message_id);
    const messageReactions = reactions.filter((r: any) => r.message_id === message.message_id);
    const likeCount = messageReactions.length;
    const isLikedByMe = messageReactions.some((r: any) => r.user_id === userId);

    return {
      message_id: message.message_id,
      room_id: message.room_id,
      user_id: message.user_id,
      user_nickname: message.users?.nickname || '알 수 없음',
      message_type: message.message_type,
      content: message.content,
      parent_message_id: message.parent_message_id,
      parent_message_content: parentMsg?.content || null,
      parent_message_user_nickname: parentMsg?.users?.nickname || null,
      like_count: likeCount,
      is_liked_by_me: isLikedByMe,
      created_at: message.created_at,
    };
  });

  const response: MessagesListResponse = {
    messages: transformedMessages,
    total: transformedMessages.length,
  };

  return success(response, 200);
};

/**
 * 메시지 전송
 */
export const sendMessage = async (
  client: SupabaseClient,
  userId: string,
  request: SendMessageRequest
): Promise<HandlerResult<SendMessageResponse, MessageErrorCode, unknown>> => {
  const { room_id, message_type, content, parent_message_id } = request;

  // 1. 채팅방 존재 확인
  const { data: room, error: roomError } = await client
    .from(ROOMS_TABLE)
    .select('room_id')
    .eq('room_id', room_id)
    .maybeSingle();

  if (roomError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '채팅방 확인 중 오류가 발생했습니다.',
      roomError
    );
  }

  if (!room) {
    return failure(404, messageErrorCodes.roomNotFound, '채팅방을 찾을 수 없습니다.');
  }

  // 2. 부모 메시지 존재 확인 (답장인 경우)
  if (parent_message_id) {
    const { data: parentMessage, error: parentError } = await client
      .from(MESSAGES_TABLE)
      .select('message_id')
      .eq('message_id', parent_message_id)
      .maybeSingle();

    if (parentError) {
      return failure(
        500,
        messageErrorCodes.databaseError,
        '부모 메시지 확인 중 오류가 발생했습니다.',
        parentError
      );
    }

    if (!parentMessage) {
      return failure(404, messageErrorCodes.parentMessageNotFound, '답장 대상 메시지를 찾을 수 없습니다.');
    }
  }

  // 3. 메시지 생성
  const { data: newMessage, error: createError } = await client
    .from(MESSAGES_TABLE)
    .insert({
      room_id,
      user_id: userId,
      message_type,
      content,
      parent_message_id: parent_message_id || null,
    })
    .select('message_id, room_id, user_id, message_type, content, parent_message_id, created_at')
    .single();

  if (createError || !newMessage) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '메시지 전송 중 오류가 발생했습니다.',
      createError
    );
  }

  const response: SendMessageResponse = {
    message_id: newMessage.message_id,
    room_id: newMessage.room_id,
    user_id: newMessage.user_id,
    message_type: newMessage.message_type,
    content: newMessage.content,
    parent_message_id: newMessage.parent_message_id,
    created_at: newMessage.created_at,
  };

  return success(response, 201);
};

/**
 * 반응(좋아요) 추가
 */
export const addReaction = async (
  client: SupabaseClient,
  userId: string,
  request: AddReactionRequest
): Promise<HandlerResult<AddReactionResponse, MessageErrorCode, unknown>> => {
  const { message_id } = request;

  // 1. 메시지 존재 확인
  const { data: message, error: messageError } = await client
    .from(MESSAGES_TABLE)
    .select('message_id')
    .eq('message_id', message_id)
    .maybeSingle();

  if (messageError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '메시지 확인 중 오류가 발생했습니다.',
      messageError
    );
  }

  if (!message) {
    return failure(404, messageErrorCodes.messageNotFound, '메시지를 찾을 수 없습니다.');
  }

  // 2. 이미 반응했는지 확인
  const { data: existingReaction, error: checkError } = await client
    .from(REACTIONS_TABLE)
    .select('reaction_id')
    .eq('message_id', message_id)
    .eq('user_id', userId)
    .maybeSingle();

  if (checkError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '반응 확인 중 오류가 발생했습니다.',
      checkError
    );
  }

  if (existingReaction) {
    return failure(409, messageErrorCodes.reactionAlreadyExists, '이미 반응을 추가했습니다.');
  }

  // 3. 반응 추가
  const { data: newReaction, error: createError } = await client
    .from(REACTIONS_TABLE)
    .insert({
      message_id,
      user_id: userId,
    })
    .select('reaction_id, message_id, user_id, created_at')
    .single();

  if (createError || !newReaction) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '반응 추가 중 오류가 발생했습니다.',
      createError
    );
  }

  const response: AddReactionResponse = {
    reaction_id: newReaction.reaction_id,
    message_id: newReaction.message_id,
    user_id: newReaction.user_id,
    created_at: newReaction.created_at,
  };

  return success(response, 201);
};

/**
 * 반응(좋아요) 삭제
 */
export const deleteReaction = async (
  client: SupabaseClient,
  userId: string,
  request: DeleteReactionRequest
): Promise<HandlerResult<DeleteReactionResponse, MessageErrorCode, unknown>> => {
  const { message_id } = request;

  // 1. 반응 존재 확인
  const { data: reaction, error: checkError } = await client
    .from(REACTIONS_TABLE)
    .select('reaction_id')
    .eq('message_id', message_id)
    .eq('user_id', userId)
    .maybeSingle();

  if (checkError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '반응 확인 중 오류가 발생했습니다.',
      checkError
    );
  }

  if (!reaction) {
    return failure(404, messageErrorCodes.reactionNotFound, '반응을 찾을 수 없습니다.');
  }

  // 2. 반응 삭제
  const { error: deleteError } = await client
    .from(REACTIONS_TABLE)
    .delete()
    .eq('message_id', message_id)
    .eq('user_id', userId);

  if (deleteError) {
    return failure(
      500,
      messageErrorCodes.databaseError,
      '반응 삭제 중 오류가 발생했습니다.',
      deleteError
    );
  }

  const response: DeleteReactionResponse = {
    message_id,
    deleted: true,
  };

  return success(response, 200);
};
