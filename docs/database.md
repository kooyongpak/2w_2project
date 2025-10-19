# 채팅방 서비스 데이터베이스 설계

이 문서는 채팅방 서비스의 구현을 위한 최소 스펙의 데이터베이스 스키마와 데이터 플로우를 정의합니다. PostgreSQL을 기반으로 설계되었습니다.

---

## 1. 데이터 플로우 (간략)

서비스의 주요 기능별 데이터베이스 상호작용을 간략하게 설명합니다.

1.  **회원가입/로그인:**
    *   `users` 테이블에 사용자 정보(이메일, 닉네임, 전화번호, 비밀번호 해시) 저장 및 조회.
2.  **개인 정보 관리 (닉네임 변경):**
    *   `users` 테이블의 닉네임 필드 업데이트.
3.  **채팅방 생성:**
    *   `chat_rooms` 테이블에 채팅방 정보(이름, 개설자 ID) 저장.
4.  **채팅방 목록 조회:**
    *   `chat_rooms` 테이블에서 모든 채팅방 정보 조회.
5.  **채팅방 참여:**
    *   `chat_rooms` 테이블에서 특정 채팅방 정보 조회.
    *   (참여자가 별도 테이블로 관리되지 않으므로, 로그인한 사용자는 모든 공개 채팅방에 즉시 참여 가능하다고 가정)
6.  **메시지 전송 (텍스트/이모티콘):**
    *   `chat_messages` 테이블에 메시지 내용(보낸 사용자 ID, 채팅방 ID, 내용, 타입, 타임스탬프) 저장.
7.  **로그아웃:**
    *   (데이터베이스에 직접적인 영향 없음, 주로 애플리케이션 레벨의 세션/토큰 관리)

---

## 2. 데이터베이스 스키마 (PostgreSQL)

유저 플로우에 명시적으로 포함된 데이터만을 기반으로 한 최소한의 스키마입니다.

### **1. `users` 테이블**

*   **설명:** 사용자 계정 정보를 저장합니다.
*   **유저 플로우 관련:** 회원가입, 로그인, 대시보드 (개인 정보 확인, 닉네임 변경)

```sql
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(), -- 사용자 고유 식별자 (UUID 사용 권장)
    email VARCHAR(255) UNIQUE NOT NULL,                -- 사용자 이메일 (로그인, 회원가입 시 중복 확인)
    nickname VARCHAR(50) UNIQUE NOT NULL,              -- 사용자 닉네임 (대시보드에서 변경, 회원가입 시 중복 확인)
    phone_number VARCHAR(20) UNIQUE NOT NULL,          -- 사용자 전화번호 (로그인, 회원가입 시 중복 확인)
    password_hash VARCHAR(255) NOT NULL,               -- 비밀번호 해시 값
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, -- 계정 생성 시각
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP  -- 계정 정보 마지막 업데이트 시각
);

-- updated_at 컬럼 자동 업데이트 트리거 (선택 사항이지만 권장)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();