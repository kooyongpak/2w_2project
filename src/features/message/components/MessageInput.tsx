'use client';

import { Send, Smile } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface MessageInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onToggleEmoticonPicker: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export const MessageInput = ({
  value,
  onChange,
  onSend,
  onToggleEmoticonPicker,
  disabled = false,
  placeholder = '메시지를 입력하세요...',
}: MessageInputProps) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !disabled) {
        onSend();
      }
    }
  };

  return (
    <div className="border-t bg-white p-4">
      <div className="flex gap-2 items-end">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleEmoticonPicker}
          disabled={disabled}
          className="shrink-0"
        >
          <Smile className="h-5 w-5" />
        </Button>

        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="min-h-[44px] max-h-[120px] resize-none"
          rows={1}
        />

        <Button
          type="button"
          onClick={onSend}
          disabled={!value.trim() || disabled}
          className="shrink-0"
          size="icon"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground mt-1 px-1">
        Enter: 전송, Shift+Enter: 줄바꿈
      </p>
    </div>
  );
};
