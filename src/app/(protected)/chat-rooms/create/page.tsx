'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CreateChatRoomForm } from '@/features/chat-room/components/CreateChatRoomForm';
import { ArrowLeft } from 'lucide-react';

export default function CreateChatRoomPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/chat-rooms">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              채팅방 목록
            </Button>
          </Link>
        </div>

        <CreateChatRoomForm />
      </div>
    </div>
  );
}
