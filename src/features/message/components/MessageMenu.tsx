'use client';

import { useEffect, useRef, useState } from 'react';
import { Heart, Reply } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MessageItem } from '../lib/dto';

interface MessageMenuProps {
  message: MessageItem;
  isOwnMessage: boolean;
  onReply: (message: MessageItem) => void;
  onToggleLike: (message: MessageItem) => void;
  onClose: () => void;
}

export const MessageMenu = ({
  message,
  isOwnMessage,
  onReply,
  onToggleLike,
  onClose,
}: MessageMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<'top' | 'bottom'>('top');

  useEffect(() => {
    if (!menuRef.current) return;

    const rect = menuRef.current.getBoundingClientRect();
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;

    // 위쪽 공간이 부족하면 아래에 표시
    if (spaceAbove < 0 || spaceAbove < 80) {
      setPosition('bottom');
    } else {
      setPosition('top');
    }
  }, []);

  const handleReply = () => {
    onReply(message);
    onClose();
  };

  const handleToggleLike = () => {
    onToggleLike(message);
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className={cn(
        'absolute z-20 flex gap-2 bg-white border rounded-lg shadow-lg p-1',
        position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
        isOwnMessage ? 'right-0' : 'left-0'
      )}
    >
      <button
        onClick={handleReply}
        className="flex items-center gap-1.5 px-3 py-2 hover:bg-gray-100 rounded-md transition-colors whitespace-nowrap"
      >
        <Reply className="h-4 w-4 text-gray-600" />
        <span className="text-sm text-gray-700">답장</span>
      </button>

      <button
        onClick={handleToggleLike}
        className={cn(
          'flex items-center gap-1.5 px-3 py-2 hover:bg-gray-100 rounded-md transition-colors whitespace-nowrap',
          message.is_liked_by_me && 'bg-red-50'
        )}
      >
        <Heart
          className={cn(
            'h-4 w-4',
            message.is_liked_by_me ? 'fill-red-500 text-red-500' : 'text-gray-600'
          )}
        />
        <span className={cn('text-sm', message.is_liked_by_me ? 'text-red-600' : 'text-gray-700')}>
          {message.is_liked_by_me ? '좋아요 취소' : '좋아요'}
        </span>
      </button>
    </div>
  );
};
