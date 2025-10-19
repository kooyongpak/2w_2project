'use client';

import { cn } from '@/lib/utils';
import { Heart, MoreVertical } from 'lucide-react';
import { getEmoticonLabel } from '@/constants/emoticons';
import type { MessageItem } from '../lib/dto';
import { MessageMenu } from './MessageMenu';

interface MessageItemProps {
  message: MessageItem;
  isOwnMessage: boolean;
  isMenuOpen: boolean;
  onToggleMenu: (messageId: string | null) => void;
  onReply: (message: MessageItem) => void;
  onToggleLike: (message: MessageItem) => void;
}

export const MessageItemComponent = ({
  message,
  isOwnMessage,
  isMenuOpen,
  onToggleMenu,
  onReply,
  onToggleLike,
}: MessageItemProps) => {
  const handleToggleMenu = () => {
    onToggleMenu(isMenuOpen ? null : message.message_id);
  };

  const renderContent = () => {
    if (message.message_type === 'emoticon') {
      return <span className="text-4xl">{getEmoticonLabel(message.content)}</span>;
    }
    return <span className="text-sm break-words">{message.content}</span>;
  };

  return (
    <div
      className={cn('flex gap-2', isOwnMessage ? 'justify-end' : 'justify-start')}
    >
      <div className={cn('flex flex-col max-w-[75%]', isOwnMessage && 'items-end')}>
        {!isOwnMessage && (
          <span className="text-xs text-muted-foreground mb-1 px-1">
            {message.user_nickname}
          </span>
        )}

        {message.parent_message_id && message.parent_message_content && (
          <div
            className={cn(
              'text-xs px-3 py-1.5 mb-1 rounded-lg bg-gray-100 border-l-2 border-gray-400',
              isOwnMessage && 'bg-blue-50 border-blue-400'
            )}
          >
            <p className="text-muted-foreground text-[10px] mb-0.5">
              {message.parent_message_user_nickname}님에게 답장
            </p>
            <p className="text-gray-700 truncate">{message.parent_message_content}</p>
          </div>
        )}

        <div className="flex items-end gap-2 relative">
          {!isOwnMessage && (
            <button
              onClick={handleToggleMenu}
              className="shrink-0 p-1 hover:bg-gray-100 rounded transition-colors"
            >
              <MoreVertical className="h-4 w-4 text-gray-500" />
            </button>
          )}

          <div
            className={cn(
              'px-4 py-2 rounded-2xl',
              isOwnMessage
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-900'
            )}
          >
            {renderContent()}
          </div>

          {isOwnMessage && (
            <button
              onClick={handleToggleMenu}
              className="shrink-0 p-1 hover:bg-gray-100 rounded transition-colors"
            >
              <MoreVertical className="h-4 w-4 text-gray-500" />
            </button>
          )}

          {isMenuOpen && (
            <MessageMenu
              message={message}
              isOwnMessage={isOwnMessage}
              onReply={onReply}
              onToggleLike={onToggleLike}
              onClose={() => onToggleMenu(null)}
            />
          )}
        </div>

        {message.like_count > 0 && (
          <div
            className={cn(
              'flex items-center gap-1 mt-1 px-2 py-0.5 bg-white border rounded-full shadow-sm',
              message.is_liked_by_me && 'border-red-400 bg-red-50'
            )}
          >
            <Heart
              className={cn(
                'h-3 w-3',
                message.is_liked_by_me ? 'fill-red-500 text-red-500' : 'text-gray-400'
              )}
            />
            <span className="text-xs text-gray-600">{message.like_count}</span>
          </div>
        )}
      </div>
    </div>
  );
};
