# UC-008: 로그아웃

## 1. 기능 개요

로그인한 사용자가 현재 세션을 종료하고 로그아웃하는 기능입니다. 로그아웃 시 사용자의 인증 토큰이 무효화되며, 보호된 페이지에 접근할 수 없게 됩니다.

---

## 2. 관련 유저 플로우

- **유저 플로우 19**: 로그아웃

---

## 3. 필요한 페이지

### 3.1 모든 페이지 (로그아웃 버튼 포함)

**로그아웃 버튼 위치:**
- 헤더 네비게이션 바
- 대시보드 페이지
- 사이드바 메뉴 (선택 사항)
- 사용자 프로필 드롭다운 메뉴

**로그아웃 버튼 동작:**
- 클릭 시 로그아웃 확인 다이얼로그 표시 (선택 사항)
- 확인 시 로그아웃 API 호출
- 성공 시 로그인 페이지로 리디렉션
- 실패 시 오류 메시지 표시

### 3.2 로그인 페이지 (리디렉션 대상)

**로그아웃 후 이동:**
- 로그아웃 성공 시 로그인 페이지로 자동 이동
- 로그아웃 성공 메시지 표시 (선택 사항): "로그아웃되었습니다."

---

## 4. 필요한 API

### 4.1 로그아웃 API

**엔드포인트:** `POST /api/auth/logout` 또는 `DELETE /api/auth/session`

**Headers:**
```
Authorization: Bearer {jwt-token}
```

**요청 데이터:**
```json
{}
```
(요청 본문 없음 또는 빈 객체)

**응답 데이터 (성공):**
```json
{
  "success": true,
  "message": "로그아웃되었습니다."
}
```

**응답 데이터 (실패 - 이미 로그아웃됨):**
```json
{
  "success": false,
  "message": "이미 로그아웃된 상태입니다."
}
```

---

## 5. 데이터베이스 작업

### 5.1 사용 테이블
- `sessions` 테이블 (세션 관리를 별도 테이블로 구현하는 경우)
- Supabase Auth의 경우 `auth.sessions` 테이블 (내부 관리)

### 5.2 수행 작업

**Option 1: JWT 기반 (Stateless)**
- 데이터베이스 작업 불필요
- 클라이언트에서 JWT 토큰 삭제
- 서버에서는 토큰 블랙리스트 관리 (선택 사항)

**Option 2: Session 기반 (Stateful)**
```sql
DELETE FROM sessions
WHERE session_token = ? AND user_id = ?
```

**Option 3: Supabase Auth**
```javascript
// Supabase 클라이언트에서 처리
await supabase.auth.signOut()
```

---

## 6. 시나리오

### 6.1 성공 시나리오 (유저 플로우 19)

**사전 조건:**
- 사용자가 로그인된 상태
- 유효한 JWT 토큰 또는 세션 보유
- 서비스 내 어느 페이지에든 접속 가능

**실행 단계:**
1. 사용자가 페이지의 로그아웃 버튼 클릭
2. (선택 사항) 시스템이 로그아웃 확인 다이얼로그 표시
3. 사용자가 확인 버튼 클릭
4. 시스템이 현재 JWT 토큰으로 사용자 인증 상태 확인
5. 시스템이 세션 무효화 처리
   - JWT 기반: 클라이언트에서 토큰 삭제, 서버에서 블랙리스트 추가 (선택 사항)
   - Session 기반: 데이터베이스에서 세션 레코드 삭제
   - Supabase Auth: `signOut()` 호출
6. 시스템이 클라이언트의 인증 토큰 제거
   - 쿠키 삭제
   - localStorage/sessionStorage 삭제
7. 시스템이 전역 인증 상태 업데이트
8. (선택 사항) 시스템이 WebSocket 연결 종료

**예상 결과:**
- 로그아웃 성공
- 사용자 세션이 무효화됨
- 클라이언트에서 인증 토큰이 제거됨
- 사용자가 로그인 페이지로 리디렉션됨
- (선택 사항) "로그아웃되었습니다." 메시지 표시
- 보호된 페이지 접근 불가
- 다시 로그인 페이지에서 로그인 가능

### 6.2 실패 시나리오 - 이미 로그아웃됨

**사전 조건:**
- 사용자가 이미 로그아웃된 상태
- 만료된 토큰 또는 토큰 없음

**실행 단계:**
1. 사용자가 로그아웃 버튼 클릭 시도 (또는 URL로 직접 접근)
2. 시스템이 JWT 토큰 확인
3. 시스템이 유효한 토큰을 찾지 못함 또는 이미 무효화된 토큰 확인

**예상 결과:**
- 로그아웃 처리 실패 (또는 무시)
- 로그인 페이지로 리디렉션
- 오류 메시지 표시: "이미 로그아웃된 상태입니다." (선택 사항)

### 6.3 특수 시나리오 - 채팅방에서 로그아웃

**사전 조건:**
- 사용자가 채팅방에 참여 중
- WebSocket 연결이 활성 상태

**실행 단계:**
1. 사용자가 채팅방 페이지에서 로그아웃 버튼 클릭
2. 시스템이 로그아웃 처리 진행
3. 시스템이 현재 참여 중인 채팅방의 WebSocket 연결 종료
4. 시스템이 세션 무효화
5. 시스템이 사용자를 로그인 페이지로 리디렉션

**예상 결과:**
- 로그아웃 성공
- 채팅방 WebSocket 연결이 정상적으로 종료됨
- 다른 채팅방 참여자에게 사용자 퇴장 알림 (선택 사항)
- 사용자가 로그인 페이지로 이동

---

## 7. 보안 고려사항

### 7.1 토큰 무효화
- 클라이언트뿐만 아니라 서버에서도 토큰 무효화 처리
- 토큰 블랙리스트 관리 (JWT 기반의 경우)
- 만료 시간이 긴 Refresh Token도 함께 무효화

### 7.2 세션 정리
- 데이터베이스의 세션 레코드 완전 삭제
- 관련된 모든 인증 정보 제거

### 7.3 클라이언트 정리
- 쿠키의 `httpOnly`, `secure` 플래그 고려
- localStorage/sessionStorage의 모든 인증 관련 데이터 삭제
- 전역 상태 관리 스토어 초기화

### 7.4 리소스 정리
- WebSocket 연결 종료
- 진행 중인 API 요청 취소
- 타이머/인터벌 정리

### 7.5 CSRF 방지
- 로그아웃 API에 CSRF 토큰 검증 (POST 요청 사용)

---

## 8. 외부 연동 서비스

현재 로그아웃 기능에는 외부 연동 서비스가 필요하지 않습니다.

향후 확장 시 고려사항:
- OAuth 제공자에게 로그아웃 알림 (Single Sign-Out)
- 분석 서비스에 로그아웃 이벤트 전송 (Google Analytics 등)

---

## 9. 기술 구현 참고사항

### 9.1 JWT 기반 로그아웃 구현

**클라이언트 측:**
```typescript
const logout = async () => {
  try {
    // 서버에 로그아웃 요청
    await apiClient.post('/api/auth/logout');
    
    // 클라이언트의 토큰 제거
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    
    // 쿠키 삭제
    document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    
    // 전역 상태 초기화
    resetAuthState();
    
    // 로그인 페이지로 리디렉션
    router.push('/login');
  } catch (error) {
    console.error('로그아웃 실패:', error);
    // 에러가 발생해도 클라이언트 토큰은 제거
    localStorage.removeItem('access_token');
    router.push('/login');
  }
};
```

**서버 측 (토큰 블랙리스트):**
```typescript
// Redis를 사용한 토큰 블랙리스트
const addToBlacklist = async (token: string, expiresIn: number) => {
  await redis.setex(`blacklist:${token}`, expiresIn, '1');
};

// 미들웨어에서 블랙리스트 확인
const checkBlacklist = async (token: string) => {
  const isBlacklisted = await redis.exists(`blacklist:${token}`);
  return isBlacklisted === 1;
};
```

### 9.2 Supabase Auth 로그아웃 구현

**클라이언트 측:**
```typescript
const logout = async () => {
  try {
    // Supabase 로그아웃
    const { error } = await supabase.auth.signOut();
    
    if (error) throw error;
    
    // 전역 상태 초기화
    resetAuthState();
    
    // 로그인 페이지로 리디렉션
    router.push('/login');
  } catch (error) {
    console.error('로그아웃 실패:', error);
    // Supabase가 자동으로 로컬 세션 정리
    router.push('/login');
  }
};
```

### 9.3 미들웨어에서 로그아웃 확인

**middleware.ts:**
```typescript
export async function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  
  // 토큰이 없으면 로그인 페이지로
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  // 토큰 블랙리스트 확인
  const isBlacklisted = await checkBlacklist(token);
  if (isBlacklisted) {
    // 쿠키 삭제 후 로그인 페이지로
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('auth_token');
    return response;
  }
  
  return NextResponse.next();
}
```

### 9.4 WebSocket 연결 정리

```typescript
const logout = async () => {
  // WebSocket 연결 종료
  if (chatWebSocket) {
    chatWebSocket.close();
  }
  
  // Supabase Realtime 구독 해제
  if (realtimeChannel) {
    await supabase.removeChannel(realtimeChannel);
  }
  
  // 나머지 로그아웃 로직...
  await supabase.auth.signOut();
  router.push('/login');
};
```

### 9.5 자동 로그아웃 (토큰 만료)

**클라이언트에서 토큰 만료 감지:**
```typescript
// API 요청 인터셉터
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // 토큰 만료 또는 인증 실패
      localStorage.removeItem('access_token');
      router.push('/login?reason=session_expired');
    }
    return Promise.reject(error);
  }
);
```

---

## 10. 후속 작업

로그아웃 완료 후:
- 사용자가 로그인 페이지에 도착
- 다시 로그인하여 서비스 이용 가능
- 보호된 페이지 접근 시 자동으로 로그인 페이지로 리디렉션
- 세션 기록이 데이터베이스에서 삭제됨 (Session 기반의 경우)

---

## 11. UX 고려사항

### 11.1 로그아웃 확인 다이얼로그
- 실수로 로그아웃하는 것을 방지
- "정말 로그아웃하시겠습니까?" 메시지 표시
- "확인" / "취소" 버튼 제공

### 11.2 로그아웃 피드백
- 로그아웃 진행 중 로딩 인디케이터 표시
- 성공 시 토스트 메시지: "로그아웃되었습니다."
- 실패 시 오류 메시지 표시

### 11.3 자동 로그아웃 알림
- 토큰 만료 시 사용자에게 알림
- "세션이 만료되었습니다. 다시 로그인해주세요."
- 이전 페이지 정보 보존 (로그인 후 원래 페이지로 복귀)

### 11.4 로그인 페이지 리디렉션
- 로그아웃 이유 쿼리 파라미터 전달
  - `/login?reason=user_logout`: 사용자가 직접 로그아웃
  - `/login?reason=session_expired`: 세션 만료
  - `/login?reason=unauthorized`: 인증 실패
- 이유에 따라 다른 메시지 표시


