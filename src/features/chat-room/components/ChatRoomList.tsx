'use client';

import type { ChatRoomItem } from '../lib/dto';
import { ChatRoomItemComponent } from './ChatRoomItem';

interface ChatRoomListProps {
  rooms: ChatRoomItem[];
}

/**
 * 채팅방 목록 컴포넌트
 */
export const ChatRoomList = ({ rooms }: ChatRoomListProps) => {
  return (
    <div className="space-y-3">
      {rooms.map((room) => (
        <ChatRoomItemComponent key={room.room_id} room={room} />
      ))}
    </div>
  );
};
