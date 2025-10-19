'use client';

import { use, useReducer } from 'react';
import { useChatRoomDetail } from '@/features/chat-room/hooks/useChatRoomDetail';
import { useMessages } from '@/features/message/hooks/useMessages';
import { useSendMessage } from '@/features/message/hooks/useSendMessage';
import { useAddReaction } from '@/features/message/hooks/useAddReaction';
import { useDeleteReaction } from '@/features/message/hooks/useDeleteReaction';
import { useAuthStore } from '@/features/login/hooks/useAuthStore';
import { chatUIReducer, chatUIActions, initialChatUIState } from '@/features/message/lib/chatReducer';
import { ChatRoomHeader } from '@/features/message/components/ChatRoomHeader';
import { MessageList } from '@/features/message/components/MessageList';
import { MessageInput } from '@/features/message/components/MessageInput';
import { EmoticonPicker } from '@/features/message/components/EmoticonPicker';
import { ReplyPreview } from '@/features/message/components/ReplyPreview';
import type { MessageItem } from '@/features/message/lib/dto';

interface ChatRoomPageProps {
  params: Promise<{
    room_id: string;
  }>;
}

/**
 * 채팅방 페이지
 */
export default function ChatRoomPage({ params }: ChatRoomPageProps) {
  const { room_id } = use(params);
  const { user } = useAuthStore();

  // 서버 상태 (React Query)
  const { data: roomDetail, isLoading: isRoomLoading } = useChatRoomDetail(room_id);
  const { data: messagesData, isLoading: isMessagesLoading } = useMessages(room_id);

  // 로컬 UI 상태 (useReducer)
  const [uiState, dispatch] = useReducer(chatUIReducer, initialChatUIState);

  // Mutations
  const sendMessageMutation = useSendMessage();
  const addReactionMutation = useAddReaction(room_id);
  const deleteReactionMutation = useDeleteReaction(room_id);

  // 로딩 상태
  if (isRoomLoading || isMessagesLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">로딩 중...</p>
      </div>
    );
  }

  if (!roomDetail) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-sm text-destructive">채팅방을 찾을 수 없습니다.</p>
      </div>
    );
  }

  const messages = messagesData?.messages || [];
  const currentUserId = user?.user_id || '';

  // 이벤트 핸들러
  const handleSendMessage = async () => {
    if (!uiState.currentInput.trim()) return;

    try {
      await sendMessageMutation.mutateAsync({
        room_id,
        message_type: uiState.inputType,
        content: uiState.currentInput.trim(),
        parent_message_id: uiState.replyTarget?.message_id,
      });

      // 전송 성공 시 입력 필드 초기화
      dispatch(chatUIActions.clearInput());
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleSelectEmoticon = (emoticonCode: string) => {
    dispatch(chatUIActions.selectEmoticon(emoticonCode));
  };

  const handleReply = (message: MessageItem) => {
    dispatch(chatUIActions.setReplyTarget(message));
  };

  const handleCancelReply = () => {
    dispatch(chatUIActions.setReplyTarget(null));
  };

  const handleToggleLike = async (message: MessageItem) => {
    try {
      if (message.is_liked_by_me) {
        await deleteReactionMutation.mutateAsync({
          message_id: message.message_id,
        });
      } else {
        await addReactionMutation.mutateAsync({
          message_id: message.message_id,
        });
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
    }
  };

  const handleToggleMenu = (messageId: string | null) => {
    dispatch(chatUIActions.toggleMessageMenu(messageId));
  };

  const handleToggleEmoticonPicker = () => {
    dispatch(chatUIActions.toggleEmoticonPicker());
  };

  const handleCloseEmoticonPicker = () => {
    dispatch(chatUIActions.closeEmoticonPicker());
  };

  const handleInputChange = (value: string) => {
    dispatch(chatUIActions.updateInput(value));
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <ChatRoomHeader
        roomName={roomDetail.room_name}
        creatorNickname={roomDetail.creator_nickname}
      />

      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        activeMenuMessageId={uiState.activeMenuMessageId}
        onToggleMenu={handleToggleMenu}
        onReply={handleReply}
        onToggleLike={handleToggleLike}
      />

      <div className="relative">
        {uiState.replyTarget && (
          <ReplyPreview
            replyTarget={uiState.replyTarget}
            onCancel={handleCancelReply}
          />
        )}

        {uiState.showEmoticonPicker && (
          <EmoticonPicker
            onSelect={handleSelectEmoticon}
            onClose={handleCloseEmoticonPicker}
          />
        )}

        <MessageInput
          value={uiState.currentInput}
          onChange={handleInputChange}
          onSend={handleSendMessage}
          onToggleEmoticonPicker={handleToggleEmoticonPicker}
          disabled={sendMessageMutation.isPending}
          placeholder={
            uiState.replyTarget
              ? `${uiState.replyTarget.user_nickname}님에게 답장하기...`
              : '메시지를 입력하세요...'
          }
        />
      </div>
    </div>
  );
}
