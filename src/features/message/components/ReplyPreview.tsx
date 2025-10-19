'use client';

import { X } from 'lucide-react';
import type { MessageItem } from '../lib/dto';

interface ReplyPreviewProps {
  replyTarget: MessageItem;
  onCancel: () => void;
}

export const ReplyPreview = ({ replyTarget, onCancel }: ReplyPreviewProps) => {
  return (
    <div className="bg-blue-50 border-t border-blue-200 px-4 py-2">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-blue-600 font-medium mb-0.5">
            {replyTarget.user_nickname}님에게 답장
          </p>
          <p className="text-sm text-gray-700 truncate">{replyTarget.content}</p>
        </div>
        <button
          onClick={onCancel}
          className="shrink-0 p-1 hover:bg-blue-100 rounded transition-colors"
        >
          <X className="h-4 w-4 text-gray-500" />
        </button>
      </div>
    </div>
  );
};
