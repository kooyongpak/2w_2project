'use client';

import Link from 'next/link';
import { useChatRooms } from '@/features/chat-room/hooks/useChatRooms';
import { ChatRoomList } from '@/features/chat-room/components/ChatRoomList';
import { EmptyRoomList } from '@/features/chat-room/components/EmptyRoomList';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Plus } from 'lucide-react';

/**
 * 채팅방 목록 페이지
 */
export default function ChatRoomsPage() {
  const { data, isLoading, error } = useChatRooms();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-6">채팅방 목록</h1>
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-6">채팅방 목록</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-destructive mb-2">채팅방 목록을 불러오는데 실패했습니다.</p>
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasRooms = data && data.rooms.length > 0;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">채팅방 목록</h1>
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            총 {data?.total ?? 0}개의 채팅방
          </div>
          <Link href="/chat-rooms/create">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              새 채팅방
            </Button>
          </Link>
        </div>
      </div>

      {hasRooms ? <ChatRoomList rooms={data.rooms} /> : <EmptyRoomList />}
    </div>
  );
}
