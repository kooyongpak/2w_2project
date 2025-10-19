'use client';

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Users } from 'lucide-react';
import type { ChatRoomItem } from '../lib/dto';

interface ChatRoomItemProps {
  room: ChatRoomItem;
}

/**
 * 채팅방 아이템 컴포넌트
 */
export const ChatRoomItemComponent = ({ room }: ChatRoomItemProps) => {
  const createdDate = format(new Date(room.created_at), 'yyyy년 MM월 dd일 HH:mm', {
    locale: ko,
  });

  return (
    <Link href={`/chat-rooms/${room.room_id}`}>
      <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-1">{room.room_name}</h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>방장: {room.creator_nickname}</span>
              </div>
            </div>
            <div className="text-xs text-muted-foreground">{createdDate}</div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};
