'use client';

import { useEffect, useRef } from 'react';
import type { MessageItem } from '../lib/dto';
import { MessageItemComponent } from './MessageItem';

interface MessageListProps {
  messages: MessageItem[];
  currentUserId: string;
  activeMenuMessageId: string | null;
  onToggleMenu: (messageId: string | null) => void;
  onReply: (message: MessageItem) => void;
  onToggleLike: (message: MessageItem) => void;
}

export const MessageList = ({
  messages,
  currentUserId,
  activeMenuMessageId,
  onToggleMenu,
  onReply,
  onToggleLike,
}: MessageListProps) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  // 새 메시지가 추가될 때마다 자동 스크롤
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <p className="text-sm text-muted-foreground">아직 메시지가 없습니다. 첫 메시지를 보내보세요!</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3">
      {messages.map((message) => (
        <MessageItemComponent
          key={message.message_id}
          message={message}
          isOwnMessage={message.user_id === currentUserId}
          isMenuOpen={activeMenuMessageId === message.message_id}
          onToggleMenu={onToggleMenu}
          onReply={onReply}
          onToggleLike={onToggleLike}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
};
