# UC-006: 채팅방 참여

## 1. 기능 개요

로그인한 사용자가 채팅방 목록에서 특정 채팅방을 선택하여 참여하는 기능입니다. 채팅방에 참여하면 기존 채팅 내역을 조회하고 실시간으로 메시지를 주고받을 수 있습니다.

---

## 2. 관련 유저 플로우

- **유저 플로우 16**: 채팅방 참여 (성공)

---

## 3. 필요한 페이지

### 3.1 채팅방 페이지 (`/chat-rooms/{room_id}` 또는 `/rooms/{room_id}`)

**페이지 구성 요소:**
- 채팅방 이름 표시 영역
- 채팅 메시지 표시 영역 (스크롤 가능)
- 텍스트 입력 필드
- 전송 버튼
- 이모티콘 입력 버튼
- 채팅방 나가기/목록으로 돌아가기 버튼 (선택 사항)
- 참여자 목록 (선택 사항)

**페이지 동작:**
- 페이지 로드 시 채팅방 정보 및 기존 메시지 내역 조회
- WebSocket 연결 초기화 (실시간 메시지 수신)
- 새 메시지 수신 시 자동으로 채팅 영역에 추가
- 스크롤을 최신 메시지 위치로 자동 이동
- 메시지 전송 기능 활성화

**인증 요구사항:**
- 로그인 필수
- 미인증 사용자 접근 시 로그인 페이지로 리디렉션

---

## 4. 필요한 API

### 4.1 채팅방 상세 정보 조회 API

**엔드포인트:** `GET /api/chat-rooms/{room_id}` 또는 `GET /api/rooms/{room_id}`

**Headers:**
```
Authorization: Bearer {jwt-token}
```

**요청 파라미터:**
- `room_id`: 채팅방 UUID (URL 경로)

**응답 데이터 (성공):**
```json
{
  "success": true,
  "data": {
    "room_id": "uuid-string",
    "room_name": "채팅방 이름",
    "creator_id": "user-uuid",
    "creator_nickname": "생성자 닉네임",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

**응답 데이터 (실패 - 채팅방 없음):**
```json
{
  "success": false,
  "message": "존재하지 않는 채팅방입니다."
}
```

### 4.2 채팅방 메시지 내역 조회 API

**엔드포인트:** `GET /api/chat-rooms/{room_id}/messages` 또는 `GET /api/rooms/{room_id}/messages`

**Headers:**
```
Authorization: Bearer {jwt-token}
```

**요청 파라미터:**
- `room_id`: 채팅방 UUID (URL 경로)
- `limit`: 조회할 메시지 개수 (선택 사항, 기본값: 50)
- `before`: 특정 메시지 ID 이전 메시지 조회 (페이지네이션, 선택 사항)

**응답 데이터 (성공):**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "message_id": "uuid-string",
        "room_id": "room-uuid",
        "sender_id": "user-uuid",
        "sender_nickname": "사용자1",
        "message_type": "text",
        "content": "안녕하세요!",
        "sent_at": "2024-01-01T00:00:00Z"
      },
      {
        "message_id": "uuid-string-2",
        "room_id": "room-uuid",
        "sender_id": "user-uuid-2",
        "sender_nickname": "사용자2",
        "message_type": "emoji",
        "content": "😊",
        "sent_at": "2024-01-01T00:01:00Z"
      }
    ],
    "has_more": false
  }
}
```

---

## 5. 데이터베이스 작업

### 5.1 사용 테이블
- `chat_rooms` 테이블
- `chat_messages` 테이블
- `users` 테이블 (JOIN으로 사용자 정보 조회)

### 5.2 수행 작업

**1. 채팅방 존재 여부 및 정보 조회:**
```sql
SELECT 
  cr.room_id, 
  cr.room_name, 
  cr.creator_id, 
  u.nickname AS creator_nickname,
  cr.created_at
FROM chat_rooms cr
LEFT JOIN users u ON cr.creator_id = u.user_id
WHERE cr.room_id = ?
```

**2. 채팅방 메시지 내역 조회:**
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
WHERE cm.room_id = ?
ORDER BY cm.sent_at DESC
LIMIT ?
```

---

## 6. 유효성 검사 규칙

### 6.1 채팅방 ID
- 필수 입력
- 유효한 UUID 형식
- 존재하는 채팅방 ID인지 확인

---

## 7. 시나리오

### 7.1 성공 시나리오 (유저 플로우 16)

**사전 조건:**
- 사용자가 로그인된 상태
- 채팅방 목록 페이지에 접속
- 선택한 채팅방이 존재함

**실행 단계:**
1. 사용자가 채팅방 목록 페이지에서 참여하고자 하는 채팅방 클릭
2. 시스템이 JWT 토큰으로 사용자 인증 상태 확인
3. 시스템이 선택한 채팅방의 ID를 수신
4. 시스템이 해당 채팅방 ID가 유효하고 존재하는지 확인
5. 시스템이 채팅방 상세 정보 조회 (room_name, creator 등)
6. 시스템이 해당 채팅방의 최신 메시지 내역 조회
7. 시스템이 WebSocket 연결 초기화 (실시간 메시지 송수신)

**예상 결과:**
- 채팅방 페이지로 이동 성공
- 채팅방 이름이 화면 상단에 표시됨
- 기존 채팅 내역이 메시지 영역에 표시됨
- 텍스트 입력 필드 및 전송 버튼 활성화
- 이모티콘 입력 버튼 활성화
- 실시간 메시지 수신 가능 상태

### 7.2 실패 시나리오 - 존재하지 않는 채팅방

**사전 조건:**
- 사용자가 로그인된 상태
- 잘못된 또는 삭제된 채팅방 ID로 접근 시도

**실행 단계:**
1. 사용자가 존재하지 않는 채팅방 ID로 접근
2. 시스템이 JWT 토큰으로 사용자 인증 상태 확인
3. 시스템이 해당 채팅방 ID로 데이터베이스 조회
4. 시스템이 채팅방을 찾지 못함

**예상 결과:**
- 채팅방 접근 실패
- 오류 페이지 또는 오류 메시지 표시: "존재하지 않는 채팅방입니다."
- 채팅방 목록 페이지로 돌아가기 버튼 제공

### 7.3 실패 시나리오 - 미인증 사용자

**사전 조건:**
- 사용자가 로그인하지 않은 상태
- 채팅방 URL로 직접 접근 시도

**실행 단계:**
1. 미인증 사용자가 채팅방 URL로 접근
2. 시스템이 JWT 토큰 확인
3. 시스템이 유효한 토큰을 찾지 못함

**예상 결과:**
- 채팅방 접근 차단
- 로그인 페이지로 자동 리디렉션
- 로그인 성공 후 원래 접근하려던 채팅방으로 리디렉션 (선택 사항)

---

## 8. 보안 고려사항

- 반드시 JWT 토큰으로 사용자 인증 확인
- 채팅방 ID 유효성 검증 (UUID 형식)
- SQL Injection 방지를 위한 파라미터화된 쿼리 사용
- 채팅방 접근 권한 확인 (향후 비공개 채팅방 기능 추가 시)
- WebSocket 연결 시에도 인증 토큰 검증

---

## 9. 외부 연동 서비스

현재 채팅방 참여 기능에는 외부 연동 서비스가 필요하지 않습니다.

향후 확장 시 고려사항:
- WebSocket 서비스 (Socket.io, Pusher 등)
- 메시지 암호화 서비스 (종단 간 암호화)

---

## 10. 후속 작업

채팅방 참여 완료 후:
- UC-007 (메시지 전송) 기능 사용 가능
- 실시간 메시지 수신 대기 상태
- 다른 사용자의 메시지가 자동으로 화면에 표시됨
- 메시지 입력 및 전송 가능


