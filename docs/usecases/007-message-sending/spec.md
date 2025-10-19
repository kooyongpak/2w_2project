# UC-007: 메시지 전송

## 1. 기능 개요

채팅방에 참여한 사용자가 텍스트 메시지와 이모티콘을 전송하는 기능입니다. 전송된 메시지는 데이터베이스에 저장되며, 동일한 채팅방의 모든 참여자에게 실시간으로 전달됩니다.

---

## 2. 관련 유저 플로우

- **유저 플로우 17**: 텍스트 메시지 전송 (성공)
- **유저 플로우 18**: 이모티콘 메시지 전송 (성공)

---

## 3. 필요한 페이지

### 3.1 채팅방 페이지 (메시지 전송 기능 포함)

**페이지 구성 요소:**
- 텍스트 메시지 입력 필드
- 전송 버튼
- 이모티콘 선택 버튼
- 이모티콘 선택 팝업/패널
- 채팅 메시지 표시 영역 (전송된 메시지 실시간 표시)

**페이지 동작:**
- 텍스트 입력 필드에서 Enter 키 입력 시 메시지 전송
- 전송 버튼 클릭 시 메시지 전송
- 이모티콘 버튼 클릭 시 이모티콘 선택 팝업 표시
- 이모티콘 선택 시 즉시 메시지 전송
- 전송 후 입력 필드 초기화
- 전송된 메시지가 채팅 영역에 즉시 표시
- 메시지 전송 중 로딩 상태 표시 (선택 사항)

---

## 4. 필요한 API

### 4.1 텍스트 메시지 전송 API

**엔드포인트:** `POST /api/chat-rooms/{room_id}/messages` 또는 `POST /api/rooms/{room_id}/messages`

**Headers:**
```
Authorization: Bearer {jwt-token}
```

**요청 데이터:**
```json
{
  "message_type": "text",
  "content": "안녕하세요! 반갑습니다."
}
```

**응답 데이터 (성공):**
```json
{
  "success": true,
  "message": "메시지가 전송되었습니다.",
  "data": {
    "message_id": "uuid-string",
    "room_id": "room-uuid",
    "sender_id": "user-uuid",
    "sender_nickname": "사용자1",
    "message_type": "text",
    "content": "안녕하세요! 반갑습니다.",
    "sent_at": "2024-01-01T00:00:00Z"
  }
}
```

**응답 데이터 (실패 - 빈 메시지):**
```json
{
  "success": false,
  "message": "메시지 내용을 입력해주세요."
}
```

**응답 데이터 (실패 - 채팅방 없음):**
```json
{
  "success": false,
  "message": "존재하지 않는 채팅방입니다."
}
```

### 4.2 이모티콘 메시지 전송 API

**엔드포인트:** `POST /api/chat-rooms/{room_id}/messages` (동일 엔드포인트)

**Headers:**
```
Authorization: Bearer {jwt-token}
```

**요청 데이터:**
```json
{
  "message_type": "emoji",
  "content": "😊"
}
```

**응답 데이터 (성공):**
```json
{
  "success": true,
  "message": "이모티콘이 전송되었습니다.",
  "data": {
    "message_id": "uuid-string",
    "room_id": "room-uuid",
    "sender_id": "user-uuid",
    "sender_nickname": "사용자1",
    "message_type": "emoji",
    "content": "😊",
    "sent_at": "2024-01-01T00:00:00Z"
  }
}
```

### 4.3 WebSocket 이벤트 (실시간 메시지 전송)

**연결 엔드포인트:** `wss://domain/api/chat-rooms/{room_id}/ws` 또는 Socket.io

**WebSocket 이벤트 - 메시지 전송:**
```json
{
  "event": "message:send",
  "data": {
    "message_type": "text",
    "content": "안녕하세요!"
  }
}
```

**WebSocket 이벤트 - 메시지 수신:**
```json
{
  "event": "message:receive",
  "data": {
    "message_id": "uuid-string",
    "room_id": "room-uuid",
    "sender_id": "user-uuid",
    "sender_nickname": "사용자1",
    "message_type": "text",
    "content": "안녕하세요!",
    "sent_at": "2024-01-01T00:00:00Z"
  }
}
```

---

## 5. 데이터베이스 작업

### 5.1 사용 테이블
- `chat_messages` 테이블
- `chat_rooms` 테이블 (채팅방 존재 여부 확인)
- `users` 테이블 (사용자 정보 조회)

### 5.2 수행 작업

**1. 채팅방 존재 여부 확인:**
```sql
SELECT EXISTS(
  SELECT 1 FROM chat_rooms
  WHERE room_id = ?
)
```

**2. 메시지 저장:**
```sql
INSERT INTO chat_messages (room_id, sender_id, message_type, content)
VALUES (?, ?, ?, ?)
RETURNING message_id, room_id, sender_id, message_type, content, sent_at
```

**3. 전송된 메시지 정보 조회 (사용자 정보 포함):**
```sql
SELECT 
  cm.message_id,
  cm.room_id,
  cm.sender_id,
  u.nickname AS sender_nickname,
  cm.message_type,
  cm.content,
  cm.sent_at
FROM chat_messages cm
LEFT JOIN users u ON cm.sender_id = u.user_id
WHERE cm.message_id = ?
```

---

## 6. 유효성 검사 규칙

### 6.1 텍스트 메시지
- 필수 입력 (빈 문자열 불가)
- 길이: 1~1000자 (권장)
- 특수문자 허용
- HTML 태그 이스케이프 처리 (XSS 방지)

### 6.2 이모티콘 메시지
- 필수 입력
- 유효한 이모티콘 식별자 또는 유니코드 이모지
- 길이 제한: 10자 이내 (이모지 조합 고려)

### 6.3 공통
- 채팅방 ID: 유효한 UUID 형식
- 메시지 타입: `text` 또는 `emoji`만 허용

---

## 7. 시나리오

### 7.1 텍스트 메시지 전송 성공 (유저 플로우 17)

**사전 조건:**
- 사용자가 로그인된 상태
- 특정 채팅방 페이지에 접속하여 참여 중
- WebSocket 연결이 활성 상태

**실행 단계:**
1. 사용자가 텍스트 입력 필드에 메시지 입력
2. 사용자가 전송 버튼 클릭 또는 Enter 키 입력
3. 시스템이 JWT 토큰에서 사용자 ID (sender_id) 추출
4. 시스템이 메시지 내용 유효성 검증 (길이, 빈 값 확인)
5. 시스템이 채팅방 존재 여부 확인
6. 시스템이 메시지를 데이터베이스에 저장
7. 시스템이 WebSocket을 통해 채팅방의 모든 참여자에게 메시지 전송
8. 시스템이 성공 응답 반환

**예상 결과:**
- 메시지 전송 성공
- 메시지가 데이터베이스에 저장됨
- 전송한 사용자의 채팅창에 메시지가 즉시 표시됨
- 동일 채팅방의 다른 참여자들의 채팅창에도 메시지가 실시간으로 표시됨
- 텍스트 입력 필드가 초기화됨
- 메시지 표시 영역이 최신 메시지 위치로 자동 스크롤

### 7.2 이모티콘 메시지 전송 성공 (유저 플로우 18)

**사전 조건:**
- 사용자가 로그인된 상태
- 특정 채팅방 페이지에 접속하여 참여 중
- WebSocket 연결이 활성 상태

**실행 단계:**
1. 사용자가 이모티콘 입력 버튼 클릭
2. 시스템이 이모티콘 선택 팝업/패널 표시
3. 사용자가 원하는 이모티콘 선택
4. 시스템이 JWT 토큰에서 사용자 ID (sender_id) 추출
5. 시스템이 선택된 이모티콘 식별자 수신
6. 시스템이 채팅방 존재 여부 확인
7. 시스템이 이모티콘 메시지를 데이터베이스에 저장
8. 시스템이 WebSocket을 통해 채팅방의 모든 참여자에게 이모티콘 전송
9. 시스템이 성공 응답 반환

**예상 결과:**
- 이모티콘 전송 성공
- 이모티콘이 데이터베이스에 저장됨
- 전송한 사용자의 채팅창에 이모티콘이 즉시 표시됨
- 동일 채팅방의 다른 참여자들의 채팅창에도 이모티콘이 실시간으로 표시됨
- 이모티콘 선택 팝업/패널이 닫힘
- 메시지 표시 영역이 최신 메시지 위치로 자동 스크롤

### 7.3 실패 시나리오 - 빈 메시지

**사전 조건:**
- 사용자가 채팅방에 참여 중
- 텍스트 입력 필드가 비어 있음

**실행 단계:**
1. 사용자가 아무 내용도 입력하지 않고 전송 버튼 클릭
2. 시스템이 메시지 내용 유효성 검증
3. 시스템이 빈 메시지 감지

**예상 결과:**
- 메시지 전송 실패
- 오류 메시지 표시: "메시지 내용을 입력해주세요."
- 데이터베이스에 메시지가 저장되지 않음
- 채팅창에 메시지가 표시되지 않음

### 7.4 실패 시나리오 - 존재하지 않는 채팅방

**사전 조건:**
- 사용자가 채팅방에 접속
- 채팅방이 삭제됨 (다른 사용자에 의해)

**실행 단계:**
1. 사용자가 메시지 입력 후 전송 시도
2. 시스템이 채팅방 존재 여부 확인
3. 시스템이 채팅방을 찾지 못함

**예상 결과:**
- 메시지 전송 실패
- 오류 메시지 표시: "존재하지 않는 채팅방입니다."
- 채팅방 목록 페이지로 리디렉션 (선택 사항)

### 7.5 실패 시나리오 - WebSocket 연결 끊김

**사전 조건:**
- 사용자가 채팅방에 참여 중
- WebSocket 연결이 끊어진 상태

**실행 단계:**
1. 사용자가 메시지 입력 후 전송 시도
2. 시스템이 WebSocket 연결 상태 확인
3. 시스템이 연결이 끊어졌음을 감지

**예상 결과:**
- 메시지 전송 실패 (또는 재연결 시도)
- 연결 상태 표시: "연결이 끊어졌습니다. 재연결 시도 중..."
- WebSocket 자동 재연결 시도
- 재연결 성공 시 메시지 재전송 또는 사용자에게 재전송 안내

---

## 8. 보안 고려사항

- 반드시 JWT 토큰으로 사용자 인증 확인
- sender_id는 JWT 토큰에서 추출 (클라이언트 요청 데이터에서 받지 않음)
- SQL Injection 방지를 위한 파라미터화된 쿼리 사용
- XSS 공격 방지를 위한 메시지 내용 sanitization
- HTML 태그 이스케이프 처리
- Rate Limiting 적용 (과도한 메시지 전송 방지, 스팸 방지)
- WebSocket 연결 시 인증 토큰 검증
- 메시지 길이 제한 (DoS 공격 방지)

---

## 9. 외부 연동 서비스

### 9.1 WebSocket 서비스
- **용도:** 실시간 메시지 송수신
- **구현 옵션:**
  - Native WebSocket
  - Socket.io
  - Pusher
  - Supabase Realtime
- **연동 방법:**
  - 클라이언트에서 채팅방 참여 시 WebSocket 연결
  - 메시지 전송 시 WebSocket으로 브로드캐스트
  - 메시지 수신 시 채팅 영역에 자동 추가

### 9.2 향후 고려사항
- 욕설/비속어 필터링 API
- 이미지/파일 업로드 서비스 (S3, Cloudinary 등)
- 메시지 암호화 서비스

---

## 10. 후속 작업

메시지 전송 완료 후:
- 전송된 메시지가 채팅 내역에 저장됨
- 다른 사용자가 UC-006 (채팅방 참여)를 통해 접속 시 전송된 메시지 조회 가능
- 실시간으로 다른 사용자의 메시지 수신 대기
- 추가 메시지 전송 가능

---

## 11. 기술 구현 참고사항

### 11.1 실시간 메시지 전송 방식

**Option 1: HTTP API + Polling (간단하지만 비효율적)**
- 주기적으로 새 메시지 조회 API 호출
- 실시간성 낮음
- 서버 부하 높음

**Option 2: WebSocket (권장)**
- 양방향 실시간 통신
- 낮은 레이턴시
- 효율적인 리소스 사용

**Option 3: Server-Sent Events (SSE)**
- 서버에서 클라이언트로 단방향 실시간 통신
- 간단한 구현
- 메시지 전송은 HTTP API 사용

**Option 4: Supabase Realtime (권장 - 프로젝트에서 Supabase 사용 시)**
- Supabase가 제공하는 실시간 데이터베이스 구독 기능
- 별도 WebSocket 서버 구축 불필요
- PostgreSQL의 LISTEN/NOTIFY 기반

### 11.2 Supabase Realtime 구현 예시

**클라이언트에서 메시지 구독:**
```typescript
const channel = supabase
  .channel(`room:${roomId}`)
  .on('postgres_changes', 
    { 
      event: 'INSERT', 
      schema: 'public', 
      table: 'chat_messages',
      filter: `room_id=eq.${roomId}`
    }, 
    (payload) => {
      // 새 메시지 수신 시 채팅 영역에 추가
      addMessageToChat(payload.new);
    }
  )
  .subscribe();
```

**메시지 전송:**
```typescript
const { data, error } = await supabase
  .from('chat_messages')
  .insert({
    room_id: roomId,
    sender_id: userId,
    message_type: 'text',
    content: messageContent
  })
  .select('*, sender:users(nickname)')
  .single();
```

### 11.3 메시지 표시 최적화

- 가상 스크롤링 (react-window, react-virtualized) 적용
- 메시지 페이지네이션 (무한 스크롤)
- 이미지 레이지 로딩
- 메시지 그룹핑 (같은 사용자의 연속 메시지)


