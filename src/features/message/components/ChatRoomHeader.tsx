'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ChatRoomHeaderProps {
  roomName: string;
  creatorNickname: string;
}

export const ChatRoomHeader = ({ roomName, creatorNickname }: ChatRoomHeaderProps) => {
  const router = useRouter();

  const handleBack = () => {
    router.push('/chat-rooms');
  };

  return (
    <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={handleBack} className="shrink-0">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold truncate">{roomName}</h1>
          <p className="text-xs text-muted-foreground truncate">방장: {creatorNickname}</p>
        </div>
      </div>
    </header>
  );
};
