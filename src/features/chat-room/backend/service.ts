import type { SupabaseClient } from '@supabase/supabase-js';
import { success, failure, type HandlerResult } from '@/backend/http/response';
import { chatRoomErrorCodes, type ChatRoomErrorCode } from './error';
import type {
  ChatRoomsListResponse,
  ChatRoomItem,
  CreateChatRoomRequest,
  CreateChatRoomResponse,
  ChatRoomDetail,
} from './schema';

const CHAT_ROOMS_TABLE = 'chat_rooms';

/**
 * 채팅방 목록 조회
 */
export const getChatRooms = async (
  client: SupabaseClient
): Promise<HandlerResult<ChatRoomsListResponse, ChatRoomErrorCode, unknown>> => {
  const { data: rooms, error } = await client
    .from(CHAT_ROOMS_TABLE)
    .select(`
      room_id,
      room_name,
      creator_id,
      created_at,
      users!creator_id (
        nickname
      )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    return failure(
      500,
      chatRoomErrorCodes.databaseError,
      '채팅방 목록 조회 중 오류가 발생했습니다.',
      error
    );
  }

  // Transform data to match schema
  const transformedRooms: ChatRoomItem[] = (rooms || []).map((room: any) => ({
    room_id: room.room_id,
    room_name: room.room_name,
    creator_id: room.creator_id,
    creator_nickname: room.users?.nickname || '알 수 없음',
    created_at: room.created_at,
  }));

  const response: ChatRoomsListResponse = {
    rooms: transformedRooms,
    total: transformedRooms.length,
  };

  return success(response, 200);
};

/**
 * 채팅방 생성
 */
export const createChatRoom = async (
  client: SupabaseClient,
  userId: string,
  request: CreateChatRoomRequest
): Promise<HandlerResult<CreateChatRoomResponse, ChatRoomErrorCode, unknown>> => {
  const { room_name } = request;

  // 1. 채팅방 이름 중복 확인
  const { data: existingRoom, error: checkError } = await client
    .from(CHAT_ROOMS_TABLE)
    .select('room_id')
    .eq('room_name', room_name)
    .maybeSingle();

  if (checkError) {
    return failure(
      500,
      chatRoomErrorCodes.databaseError,
      '채팅방 이름 확인 중 오류가 발생했습니다.',
      checkError
    );
  }

  if (existingRoom) {
    return failure(
      409,
      chatRoomErrorCodes.roomNameAlreadyExists,
      '이미 존재하는 채팅방 이름입니다.'
    );
  }

  // 2. 채팅방 생성
  const { data: newRoom, error: createError } = await client
    .from(CHAT_ROOMS_TABLE)
    .insert({
      room_name,
      creator_id: userId,
    })
    .select('room_id, room_name, creator_id, created_at')
    .single();

  if (createError || !newRoom) {
    return failure(
      500,
      chatRoomErrorCodes.databaseError,
      '채팅방 생성 중 오류가 발생했습니다.',
      createError
    );
  }

  const response: CreateChatRoomResponse = {
    room_id: newRoom.room_id,
    room_name: newRoom.room_name,
    creator_id: newRoom.creator_id,
    created_at: newRoom.created_at,
  };

  return success(response, 201);
};

/**
 * 채팅방 상세 정보 조회
 */
export const getChatRoomDetail = async (
  client: SupabaseClient,
  roomId: string
): Promise<HandlerResult<ChatRoomDetail, ChatRoomErrorCode, unknown>> => {
  const { data: room, error } = await client
    .from(CHAT_ROOMS_TABLE)
    .select(
      `
      room_id,
      room_name,
      creator_id,
      created_at,
      users!creator_id (
        nickname
      )
    `
    )
    .eq('room_id', roomId)
    .maybeSingle();

  if (error) {
    return failure(
      500,
      chatRoomErrorCodes.databaseError,
      '채팅방 정보 조회 중 오류가 발생했습니다.',
      error
    );
  }

  if (!room) {
    return failure(404, chatRoomErrorCodes.roomNotFound, '채팅방을 찾을 수 없습니다.');
  }

  const response: ChatRoomDetail = {
    room_id: room.room_id,
    room_name: room.room_name,
    creator_id: room.creator_id,
    creator_nickname: (room.users as any)?.nickname || '알 수 없음',
    created_at: room.created_at,
  };

  return success(response, 200);
};
