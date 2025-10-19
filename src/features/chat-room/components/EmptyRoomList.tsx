'use client';

import { Card, CardContent } from '@/components/ui/card';
import { MessageSquare } from 'lucide-react';

/**
 * 채팅방이 없을 때 표시되는 컴포넌트
 */
export const EmptyRoomList = () => {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12">
        <MessageSquare className="h-16 w-16 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">채팅방이 없습니다</h3>
        <p className="text-sm text-muted-foreground text-center">
          아직 생성된 채팅방이 없습니다.
          <br />
          새로운 채팅방을 만들어보세요!
        </p>
      </CardContent>
    </Card>
  );
};
