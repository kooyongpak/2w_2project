# 회원가입 페이지 모듈화 설계

## 개요

회원가입 기능 구현을 위한 모듈 목록입니다. AGENTS.md의 디렉토리 구조를 따르며, 공통 모듈과 기능별 모듈로 분리합니다.

### 1. Backend Layer (Hono + Supabase)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Signup Routes** | `src/features/signup/backend/route.ts` | 회원가입 관련 API 엔드포인트 정의 |
| **Signup Schema** | `src/features/signup/backend/schema.ts` | 요청/응답 Zod 스키마 정의 |
| **Signup Service** | `src/features/signup/backend/service.ts` | 회원가입 비즈니스 로직 및 DB 작업 |
| **Signup Error Codes** | `src/features/signup/backend/error.ts` | 회원가입 관련 에러 코드 정의 |

### 2. Frontend Layer (React + Next.js)

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Signup Page** | `src/app/signup/page.tsx` | 회원가입 페이지 라우트 |
| **Signup Form** | `src/features/signup/components/signup-form.tsx` | 회원가입 폼 컴포넌트 |
| **Form Fields** | `src/features/signup/components/form-fields.tsx` | 재사용 가능한 폼 필드 컴포넌트 |
| **Signup Hook** | `src/features/signup/hooks/useSignup.ts` | 회원가입 React Query mutation |
| **Availability Check Hook** | `src/features/signup/hooks/useCheckAvailability.ts` | 중복 확인 React Query hook |
| **DTO Export** | `src/features/signup/lib/dto.ts` | 백엔드 스키마 클라이언트 재노출 |
| **Validation Utils** | `src/features/signup/lib/validation.ts` | 클라이언트 측 유효성 검사 규칙 |

### 3. Shared Modules

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Auth Constants** | `src/constants/auth.ts` | 인증 관련 상수 (이미 존재) |
| **Password Hashing** | `src/lib/auth/password.ts` | 비밀번호 해싱 유틸리티 |
| **Form Validation** | `src/lib/validation/forms.ts` | 공통 폼 검증 유틸리티 |

### 4. Database

| 모듈 | 위치 | 설명 |
|------|------|------|
| **Users Table Migration** | `supabase/migrations/0002_create_users_table.sql` | users 테이블 생성 마이그레이션 |

---

## Diagram

### 1. 전체 아키텍처 다이어그램

```mermaid
graph TB
    subgraph "Client Layer"
        A[SignupPage<br/>src/app/signup/page.tsx]
        B[SignupForm<br/>src/features/signup/components/signup-form.tsx]
        C[FormFields<br/>src/features/signup/components/form-fields.tsx]
        D[useSignup Hook<br/>src/features/signup/hooks/useSignup.ts]
        E[useCheckAvailability Hook<br/>src/features/signup/hooks/useCheckAvailability.ts]
    end

    subgraph "API Client"
        F[API Client<br/>src/lib/remote/api-client.ts]
    end

    subgraph "Backend Layer (Hono)"
        G[Signup Routes<br/>src/features/signup/backend/route.ts]
        H[Signup Service<br/>src/features/signup/backend/service.ts]
        I[Signup Schema<br/>src/features/signup/backend/schema.ts]
        J[Error Codes<br/>src/features/signup/backend/error.ts]
    end

    subgraph "Database"
        K[(Supabase<br/>users table)]
    end

    subgraph "Shared Utilities"
        L[Password Hashing<br/>src/lib/auth/password.ts]
        M[Validation Utils<br/>src/lib/validation/forms.ts]
    end

    A --> B
    B --> C
    B --> D
    B --> E
    B --> M

    D --> F
    E --> F

    F --> G

    G --> I
    G --> H
    G --> J

    H --> K
    H --> L
    H --> I

    K -.migration.-> N[Migration SQL]
```

### 2. 회원가입 플로우 다이어그램

```mermaid
sequenceDiagram
    participant User
    participant SignupForm
    participant useCheckAvailability
    participant useSignup
    participant APIClient
    participant HonoRouter
    participant SignupService
    participant Supabase

    User->>SignupForm: 이메일 입력
    SignupForm->>useCheckAvailability: 이메일 중복 확인
    useCheckAvailability->>APIClient: GET /api/auth/check-email
    APIClient->>HonoRouter: HTTP Request
    HonoRouter->>SignupService: checkEmailAvailability()
    SignupService->>Supabase: SELECT email WHERE...
    Supabase-->>SignupService: 결과 반환
    SignupService-->>HonoRouter: success/failure
    HonoRouter-->>APIClient: JSON Response
    APIClient-->>useCheckAvailability: Data
    useCheckAvailability-->>SignupForm: 사용 가능 여부
    SignupForm-->>User: 실시간 피드백 표시

    Note over User,SignupForm: 닉네임, 전화번호도 동일한 플로우

    User->>SignupForm: 모든 정보 입력 완료
    User->>SignupForm: 가입하기 버튼 클릭
    SignupForm->>useSignup: mutation.mutate(data)
    useSignup->>APIClient: POST /api/auth/signup
    APIClient->>HonoRouter: HTTP Request
    HonoRouter->>SignupService: createUser()
    SignupService->>SignupService: 비밀번호 해싱
    SignupService->>Supabase: INSERT INTO users...
    Supabase-->>SignupService: 생성된 user_id
    SignupService-->>HonoRouter: success(userId)
    HonoRouter-->>APIClient: JSON Response
    APIClient-->>useSignup: Data
    useSignup-->>SignupForm: onSuccess callback
    SignupForm->>SignupForm: router.push('/login')
    SignupForm-->>User: 로그인 페이지로 리디렉션
```

### 3. 모듈 간 의존성 다이어그램

```mermaid
graph LR
    subgraph Frontend
        A[signup/page.tsx]
        B[signup-form.tsx]
        C[form-fields.tsx]
        D[useSignup.ts]
        E[useCheckAvailability.ts]
        F[dto.ts]
        G[validation.ts]
    end

    subgraph Backend
        H[route.ts]
        I[service.ts]
        J[schema.ts]
        K[error.ts]
    end

    subgraph Shared
        L[api-client.ts]
        M[password.ts]
        N[forms.ts]
    end

    A --> B
    B --> C
    B --> D
    B --> E
    B --> G
    C --> G

    D --> F
    E --> F
    D --> L
    E --> L

    F --> J

    H --> I
    H --> J
    H --> K
    I --> J
    I --> K
    I --> M

    L --> H
```

---

## Implementation Plan

### Backend Layer

#### 1. Signup Routes (`src/features/signup/backend/route.ts`)

**목적**: 회원가입 관련 API 엔드포인트 정의

**엔드포인트**:
1. `POST /api/auth/signup` - 회원가입
2. `GET /api/auth/check-email` - 이메일 중복 확인
3. `GET /api/auth/check-nickname` - 닉네임 중복 확인
4. `GET /api/auth/check-phone` - 전화번호 중복 확인

**구현 세부사항**:
```typescript
import type { Hono } from 'hono';
import { failure, respond, success } from '@/backend/http/response';
import { getLogger, getSupabase, type AppEnv } from '@/backend/hono/context';
import {
  SignupRequestSchema,
  CheckEmailSchema,
  CheckNicknameSchema,
  CheckPhoneSchema,
} from './schema';
import {
  createUser,
  checkEmailAvailability,
  checkNicknameAvailability,
  checkPhoneAvailability,
} from './service';
import { signupErrorCodes } from './error';

export const registerSignupRoutes = (app: Hono<AppEnv>) => {
  // POST /api/auth/signup
  app.post('/auth/signup', async (c) => {
    // 1. 요청 바디 검증
    const body = await c.req.json();
    const parsedBody = SignupRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '입력값이 올바르지 않습니다.', parsedBody.error.format())
      );
    }

    // 2. 서비스 추출
    const supabase = getSupabase(c);
    const logger = getLogger(c);

    // 3. 비즈니스 로직 실행
    const result = await createUser(supabase, parsedBody.data);

    // 4. 결과 반환
    if (!result.ok) {
      logger.error('Signup failed', result.error);
    }

    return respond(c, result);
  });

  // GET /api/auth/check-email
  app.get('/auth/check-email', async (c) => {
    const email = c.req.query('email');
    const parsed = CheckEmailSchema.safeParse({ email });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '이메일 형식이 올바르지 않습니다.')
      );
    }

    const supabase = getSupabase(c);
    const result = await checkEmailAvailability(supabase, parsed.data.email);

    return respond(c, result);
  });

  // GET /api/auth/check-nickname
  app.get('/auth/check-nickname', async (c) => {
    const nickname = c.req.query('nickname');
    const parsed = CheckNicknameSchema.safeParse({ nickname });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '닉네임 형식이 올바르지 않습니다.')
      );
    }

    const supabase = getSupabase(c);
    const result = await checkNicknameAvailability(supabase, parsed.data.nickname);

    return respond(c, result);
  });

  // GET /api/auth/check-phone
  app.get('/auth/check-phone', async (c) => {
    const phone = c.req.query('phone');
    const parsed = CheckPhoneSchema.safeParse({ phone });

    if (!parsed.success) {
      return respond(
        c,
        failure(400, signupErrorCodes.validationError, '전화번호 형식이 올바르지 않습니다.')
      );
    }

    const supabase = getSupabase(c);
    const result = await checkPhoneAvailability(supabase, parsed.data.phone);

    return respond(c, result);
  });
};
```

**Unit Tests**:
```typescript
describe('registerSignupRoutes', () => {
  describe('POST /auth/signup', () => {
    it('유효한 데이터로 회원가입 성공', async () => {
      const response = await app.request('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          nickname: 'testuser',
          phoneNumber: '01012345678',
          password: 'Password123!',
          passwordConfirm: 'Password123!',
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('userId');
    });

    it('중복된 이메일로 회원가입 실패', async () => {
      const response = await app.request('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: 'existing@example.com',
          nickname: 'newuser',
          phoneNumber: '01098765432',
          password: 'Password123!',
          passwordConfirm: 'Password123!',
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      expect(response.status).toBe(409);
      const data = await response.json();
      expect(data.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('비밀번호 불일치로 회원가입 실패', async () => {
      const response = await app.request('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          nickname: 'testuser',
          phoneNumber: '01012345678',
          password: 'Password123!',
          passwordConfirm: 'DifferentPassword123!',
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error.code).toBe('PASSWORD_MISMATCH');
    });

    it('유효하지 않은 이메일 형식으로 실패', async () => {
      const response = await app.request('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: 'invalid-email',
          nickname: 'testuser',
          phoneNumber: '01012345678',
          password: 'Password123!',
          passwordConfirm: 'Password123!',
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /auth/check-email', () => {
    it('사용 가능한 이메일 확인', async () => {
      const response = await app.request('/auth/check-email?email=available@example.com');

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.available).toBe(true);
    });

    it('이미 사용 중인 이메일 확인', async () => {
      const response = await app.request('/auth/check-email?email=existing@example.com');

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.available).toBe(false);
    });
  });

  describe('GET /auth/check-nickname', () => {
    it('사용 가능한 닉네임 확인', async () => {
      const response = await app.request('/auth/check-nickname?nickname=availableuser');

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.available).toBe(true);
    });
  });

  describe('GET /auth/check-phone', () => {
    it('사용 가능한 전화번호 확인', async () => {
      const response = await app.request('/auth/check-phone?phone=01099999999');

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.available).toBe(true);
    });
  });
});
```

---

#### 2. Signup Schema (`src/features/signup/backend/schema.ts`)

**목적**: 요청/응답 데이터의 Zod 스키마 정의

**스키마 목록**:
1. `SignupRequestSchema` - 회원가입 요청
2. `SignupResponseSchema` - 회원가입 응답
3. `CheckEmailSchema` - 이메일 중복 확인 요청
4. `CheckNicknameSchema` - 닉네임 중복 확인 요청
5. `CheckPhoneSchema` - 전화번호 중복 확인 요청
6. `AvailabilityResponseSchema` - 중복 확인 응답
7. `UserRowSchema` - DB users 테이블 row 스키마

**구현 세부사항**:
```typescript
import { z } from 'zod';

// 회원가입 요청
export const SignupRequestSchema = z
  .object({
    email: z
      .string()
      .email({ message: '유효한 이메일 주소를 입력해주세요.' })
      .min(1, { message: '이메일은 필수 입력 항목입니다.' }),
    nickname: z
      .string()
      .min(2, { message: '닉네임은 최소 2자 이상이어야 합니다.' })
      .max(50, { message: '닉네임은 최대 50자까지 가능합니다.' }),
    phoneNumber: z
      .string()
      .regex(/^010\d{8}$/, { message: '전화번호는 010으로 시작하는 11자리 숫자여야 합니다.' }),
    password: z
      .string()
      .min(8, { message: '비밀번호는 최소 8자 이상이어야 합니다.' })
      .regex(
        /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        { message: '비밀번호는 영문, 숫자, 특수문자를 포함해야 합니다.' }
      ),
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['passwordConfirm'],
  });

export type SignupRequest = z.infer<typeof SignupRequestSchema>;

// 회원가입 응답
export const SignupResponseSchema = z.object({
  userId: z.string().uuid(),
  message: z.string(),
});

export type SignupResponse = z.infer<typeof SignupResponseSchema>;

// 이메일 중복 확인
export const CheckEmailSchema = z.object({
  email: z.string().email(),
});

// 닉네임 중복 확인
export const CheckNicknameSchema = z.object({
  nickname: z.string().min(2).max(50),
});

// 전화번호 중복 확인
export const CheckPhoneSchema = z.object({
  phone: z.string().regex(/^010\d{8}$/),
});

// 중복 확인 응답
export const AvailabilityResponseSchema = z.object({
  available: z.boolean(),
  message: z.string(),
});

export type AvailabilityResponse = z.infer<typeof AvailabilityResponseSchema>;

// DB users 테이블 row (snake_case)
export const UserRowSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  nickname: z.string(),
  phone_number: z.string(),
  password_hash: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UserRow = z.infer<typeof UserRowSchema>;
```

**Unit Tests**:
```typescript
describe('Signup Schemas', () => {
  describe('SignupRequestSchema', () => {
    it('유효한 데이터 파싱 성공', () => {
      const validData = {
        email: 'test@example.com',
        nickname: 'testuser',
        phoneNumber: '01012345678',
        password: 'Password123!',
        passwordConfirm: 'Password123!',
      };

      const result = SignupRequestSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('이메일 형식 오류', () => {
      const invalidData = {
        email: 'invalid-email',
        nickname: 'testuser',
        phoneNumber: '01012345678',
        password: 'Password123!',
        passwordConfirm: 'Password123!',
      };

      const result = SignupRequestSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('비밀번호 불일치', () => {
      const invalidData = {
        email: 'test@example.com',
        nickname: 'testuser',
        phoneNumber: '01012345678',
        password: 'Password123!',
        passwordConfirm: 'DifferentPassword!',
      };

      const result = SignupRequestSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some(issue => issue.path.includes('passwordConfirm'))).toBe(true);
      }
    });

    it('닉네임 길이 검증', () => {
      const shortNickname = {
        email: 'test@example.com',
        nickname: 'a',
        phoneNumber: '01012345678',
        password: 'Password123!',
        passwordConfirm: 'Password123!',
      };

      const result = SignupRequestSchema.safeParse(shortNickname);
      expect(result.success).toBe(false);
    });

    it('전화번호 형식 검증', () => {
      const invalidPhone = {
        email: 'test@example.com',
        nickname: 'testuser',
        phoneNumber: '010-1234-5678',
        password: 'Password123!',
        passwordConfirm: 'Password123!',
      };

      const result = SignupRequestSchema.safeParse(invalidPhone);
      expect(result.success).toBe(false);
    });
  });

  describe('CheckEmailSchema', () => {
    it('유효한 이메일 파싱 성공', () => {
      const result = CheckEmailSchema.safeParse({ email: 'test@example.com' });
      expect(result.success).toBe(true);
    });

    it('유효하지 않은 이메일 실패', () => {
      const result = CheckEmailSchema.safeParse({ email: 'invalid' });
      expect(result.success).toBe(false);
    });
  });
});
```

---

#### 3. Signup Service (`src/features/signup/backend/service.ts`)

**목적**: 회원가입 비즈니스 로직 및 DB 작업

**함수 목록**:
1. `createUser` - 사용자 생성
2. `checkEmailAvailability` - 이메일 중복 확인
3. `checkNicknameAvailability` - 닉네임 중복 확인
4. `checkPhoneAvailability` - 전화번호 중복 확인
5. `hashPassword` - 비밀번호 해싱 (내부 함수)

**구현 세부사항**:
```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import { failure, success, type HandlerResult } from '@/backend/http/response';
import { hashPassword } from '@/lib/auth/password';
import {
  SignupRequestSchema,
  SignupResponseSchema,
  AvailabilityResponseSchema,
  UserRowSchema,
  type SignupRequest,
  type SignupResponse,
  type AvailabilityResponse,
} from './schema';
import { signupErrorCodes, type SignupServiceError } from './error';

const USERS_TABLE = 'users';

/**
 * 사용자 생성
 */
export const createUser = async (
  client: SupabaseClient,
  data: SignupRequest
): Promise<HandlerResult<SignupResponse, SignupServiceError, unknown>> => {
  // 1. 이메일 중복 확인
  const emailCheck = await checkEmailAvailability(client, data.email);
  if (emailCheck.ok && !emailCheck.data.available) {
    return failure(409, signupErrorCodes.emailAlreadyExists, '이미 사용 중인 이메일입니다.');
  }

  // 2. 닉네임 중복 확인
  const nicknameCheck = await checkNicknameAvailability(client, data.nickname);
  if (nicknameCheck.ok && !nicknameCheck.data.available) {
    return failure(409, signupErrorCodes.nicknameAlreadyExists, '이미 사용 중인 닉네임입니다.');
  }

  // 3. 전화번호 중복 확인
  const phoneCheck = await checkPhoneAvailability(client, data.phoneNumber);
  if (phoneCheck.ok && !phoneCheck.data.available) {
    return failure(409, signupErrorCodes.phoneAlreadyExists, '이미 사용 중인 전화번호입니다.');
  }

  // 4. 비밀번호 해싱
  const passwordHash = await hashPassword(data.password);

  // 5. 사용자 생성
  const { data: insertedData, error } = await client
    .from(USERS_TABLE)
    .insert({
      email: data.email,
      nickname: data.nickname,
      phone_number: data.phoneNumber,
      password_hash: passwordHash,
    })
    .select('user_id')
    .single();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '회원가입 처리 중 오류가 발생했습니다.', error);
  }

  // 6. 응답 생성
  const response: SignupResponse = {
    userId: insertedData.user_id,
    message: '회원가입이 완료되었습니다.',
  };

  const parsed = SignupResponseSchema.safeParse(response);

  if (!parsed.success) {
    return failure(500, signupErrorCodes.validationError, '응답 데이터 검증 실패', parsed.error.format());
  }

  return success(parsed.data, 201);
};

/**
 * 이메일 사용 가능 여부 확인
 */
export const checkEmailAvailability = async (
  client: SupabaseClient,
  email: string
): Promise<HandlerResult<AvailabilityResponse, SignupServiceError, unknown>> => {
  const { data, error } = await client
    .from(USERS_TABLE)
    .select('email')
    .eq('email', email)
    .maybeSingle();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '이메일 확인 중 오류가 발생했습니다.', error);
  }

  const available = data === null;
  const message = available ? '사용 가능한 이메일입니다.' : '이미 사용 중인 이메일입니다.';

  return success({ available, message });
};

/**
 * 닉네임 사용 가능 여부 확인
 */
export const checkNicknameAvailability = async (
  client: SupabaseClient,
  nickname: string
): Promise<HandlerResult<AvailabilityResponse, SignupServiceError, unknown>> => {
  const { data, error } = await client
    .from(USERS_TABLE)
    .select('nickname')
    .eq('nickname', nickname)
    .maybeSingle();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '닉네임 확인 중 오류가 발생했습니다.', error);
  }

  const available = data === null;
  const message = available ? '사용 가능한 닉네임입니다.' : '이미 사용 중인 닉네임입니다.';

  return success({ available, message });
};

/**
 * 전화번호 사용 가능 여부 확인
 */
export const checkPhoneAvailability = async (
  client: SupabaseClient,
  phone: string
): Promise<HandlerResult<AvailabilityResponse, SignupServiceError, unknown>> => {
  const { data, error } = await client
    .from(USERS_TABLE)
    .select('phone_number')
    .eq('phone_number', phone)
    .maybeSingle();

  if (error) {
    return failure(500, signupErrorCodes.databaseError, '전화번호 확인 중 오류가 발생했습니다.', error);
  }

  const available = data === null;
  const message = available ? '사용 가능한 전화번호입니다.' : '이미 사용 중인 전화번호입니다.';

  return success({ available, message });
};
```

**Unit Tests**:
```typescript
describe('Signup Service', () => {
  let mockSupabaseClient: jest.Mocked<SupabaseClient>;

  beforeEach(() => {
    mockSupabaseClient = {
      from: jest.fn(),
    } as any;
  });

  describe('createUser', () => {
    it('신규 사용자 생성 성공', async () => {
      const mockFrom = {
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: { user_id: '123e4567-e89b-12d3-a456-426614174000' },
          error: null,
        }),
      };

      mockSupabaseClient.from.mockReturnValue(mockFrom as any);

      const signupData: SignupRequest = {
        email: 'test@example.com',
        nickname: 'testuser',
        phoneNumber: '01012345678',
        password: 'Password123!',
        passwordConfirm: 'Password123!',
      };

      const result = await createUser(mockSupabaseClient, signupData);

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.userId).toBe('123e4567-e89b-12d3-a456-426614174000');
        expect(result.status).toBe(201);
      }
    });

    it('이메일 중복으로 생성 실패', async () => {
      const mockFrom = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
          data: { email: 'existing@example.com' },
          error: null,
        }),
      };

      mockSupabaseClient.from.mockReturnValue(mockFrom as any);

      const signupData: SignupRequest = {
        email: 'existing@example.com',
        nickname: 'newuser',
        phoneNumber: '01012345678',
        password: 'Password123!',
        passwordConfirm: 'Password123!',
      };

      const result = await createUser(mockSupabaseClient, signupData);

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe(signupErrorCodes.emailAlreadyExists);
        expect(result.status).toBe(409);
      }
    });
  });

  describe('checkEmailAvailability', () => {
    it('사용 가능한 이메일 확인', async () => {
      const mockFrom = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
          data: null,
          error: null,
        }),
      };

      mockSupabaseClient.from.mockReturnValue(mockFrom as any);

      const result = await checkEmailAvailability(mockSupabaseClient, 'available@example.com');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.available).toBe(true);
      }
    });

    it('이미 사용 중인 이메일 확인', async () => {
      const mockFrom = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
          data: { email: 'existing@example.com' },
          error: null,
        }),
      };

      mockSupabaseClient.from.mockReturnValue(mockFrom as any);

      const result = await checkEmailAvailability(mockSupabaseClient, 'existing@example.com');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.available).toBe(false);
      }
    });
  });

  describe('checkNicknameAvailability', () => {
    it('사용 가능한 닉네임 확인', async () => {
      const mockFrom = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
          data: null,
          error: null,
        }),
      };

      mockSupabaseClient.from.mockReturnValue(mockFrom as any);

      const result = await checkNicknameAvailability(mockSupabaseClient, 'availableuser');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.available).toBe(true);
      }
    });
  });

  describe('checkPhoneAvailability', () => {
    it('사용 가능한 전화번호 확인', async () => {
      const mockFrom = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
          data: null,
          error: null,
        }),
      };

      mockSupabaseClient.from.mockReturnValue(mockFrom as any);

      const result = await checkPhoneAvailability(mockSupabaseClient, '01099999999');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.available).toBe(true);
      }
    });
  });
});
```

---

#### 4. Signup Error Codes (`src/features/signup/backend/error.ts`)

**목적**: 회원가입 관련 에러 코드 정의

**구현 세부사항**:
```typescript
export const signupErrorCodes = {
  validationError: 'SIGNUP_VALIDATION_ERROR',
  emailAlreadyExists: 'EMAIL_ALREADY_EXISTS',
  nicknameAlreadyExists: 'NICKNAME_ALREADY_EXISTS',
  phoneAlreadyExists: 'PHONE_ALREADY_EXISTS',
  passwordMismatch: 'PASSWORD_MISMATCH',
  databaseError: 'SIGNUP_DATABASE_ERROR',
} as const;

type SignupErrorValue = (typeof signupErrorCodes)[keyof typeof signupErrorCodes];
export type SignupServiceError = SignupErrorValue;
```

---

### Frontend Layer

#### 5. Signup Page (`src/app/signup/page.tsx`)

**목적**: 회원가입 페이지 라우트

**구현 세부사항**:
```typescript
'use client';

import { SignupForm } from '@/features/signup/components/signup-form';

export default function SignupPage() {
  return (
    <div className="container mx-auto flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold">회원가입</h1>
          <p className="mt-2 text-gray-600">새로운 계정을 만들어보세요</p>
        </div>
        <SignupForm />
      </div>
    </div>
  );
}
```

**QA Sheet**:
| 테스트 케이스 | 기대 결과 | 상태 |
|--------------|----------|------|
| 페이지 접근 | 회원가입 폼이 표시됨 | ⬜ |
| 제목 표시 | "회원가입" 제목이 표시됨 | ⬜ |
| 폼 렌더링 | SignupForm 컴포넌트가 렌더링됨 | ⬜ |
| 반응형 레이아웃 | 모바일/태블릿/데스크톱에서 적절히 표시됨 | ⬜ |

---

#### 6. Signup Form (`src/features/signup/components/signup-form.tsx`)

**목적**: 회원가입 폼 컴포넌트

**구현 세부사항**:
```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useSignup } from '@/features/signup/hooks/useSignup';
import { useCheckAvailability } from '@/features/signup/hooks/useCheckAvailability';
import { SignupRequestSchema, type SignupRequest } from '@/features/signup/lib/dto';
import { FormFields } from './form-fields';

export function SignupForm() {
  const router = useRouter();
  const { toast } = useToast();
  const signupMutation = useSignup();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupRequest>({
    resolver: zodResolver(SignupRequestSchema),
    mode: 'onChange',
  });

  const email = watch('email');
  const nickname = watch('nickname');
  const phoneNumber = watch('phoneNumber');

  const { data: emailCheck, isLoading: emailLoading } = useCheckAvailability('email', email);
  const { data: nicknameCheck, isLoading: nicknameLoading } = useCheckAvailability('nickname', nickname);
  const { data: phoneCheck, isLoading: phoneLoading } = useCheckAvailability('phone', phoneNumber);

  const onSubmit = async (data: SignupRequest) => {
    // 중복 확인
    if (!emailCheck?.available) {
      toast({
        title: '이메일 오류',
        description: '이미 사용 중인 이메일입니다.',
        variant: 'destructive',
      });
      return;
    }

    if (!nicknameCheck?.available) {
      toast({
        title: '닉네임 오류',
        description: '이미 사용 중인 닉네임입니다.',
        variant: 'destructive',
      });
      return;
    }

    if (!phoneCheck?.available) {
      toast({
        title: '전화번호 오류',
        description: '이미 사용 중인 전화번호입니다.',
        variant: 'destructive',
      });
      return;
    }

    signupMutation.mutate(data, {
      onSuccess: () => {
        toast({
          title: '회원가입 성공',
          description: '회원가입이 완료되었습니다. 로그인 페이지로 이동합니다.',
        });
        router.push('/login');
      },
      onError: (error: Error) => {
        toast({
          title: '회원가입 실패',
          description: error.message,
          variant: 'destructive',
        });
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormFields
        register={register}
        errors={errors}
        emailCheck={emailCheck}
        nicknameCheck={nicknameCheck}
        phoneCheck={phoneCheck}
        emailLoading={emailLoading}
        nicknameLoading={nicknameLoading}
        phoneLoading={phoneLoading}
      />

      <Button
        type="submit"
        className="w-full"
        disabled={signupMutation.isPending}
      >
        {signupMutation.isPending ? '가입 중...' : '가입하기'}
      </Button>

      <div className="text-center text-sm">
        이미 계정이 있으신가요?{' '}
        <a href="/login" className="text-blue-600 hover:underline">
          로그인
        </a>
      </div>
    </form>
  );
}
```

**QA Sheet**:
| 테스트 케이스 | 기대 결과 | 상태 |
|--------------|----------|------|
| 폼 필드 렌더링 | 모든 입력 필드가 표시됨 | ⬜ |
| 유효한 데이터 제출 | 회원가입 성공, 로그인 페이지로 리디렉션 | ⬜ |
| 이메일 중복 제출 | 에러 토스트 표시 | ⬜ |
| 닉네임 중복 제출 | 에러 토스트 표시 | ⬜ |
| 전화번호 중복 제출 | 에러 토스트 표시 | ⬜ |
| 비밀번호 불일치 제출 | 유효성 검사 오류 표시 | ⬜ |
| 로딩 상태 | 제출 중 버튼 비활성화 및 "가입 중..." 표시 | ⬜ |
| 로그인 링크 클릭 | 로그인 페이지로 이동 | ⬜ |

---

#### 7. Form Fields (`src/features/signup/components/form-fields.tsx`)

**목적**: 재사용 가능한 폼 필드 컴포넌트

**구현 세부사항**:
```typescript
'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import type { SignupRequest, AvailabilityResponse } from '@/features/signup/lib/dto';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface FormFieldsProps {
  register: UseFormRegister<SignupRequest>;
  errors: FieldErrors<SignupRequest>;
  emailCheck?: AvailabilityResponse;
  nicknameCheck?: AvailabilityResponse;
  phoneCheck?: AvailabilityResponse;
  emailLoading: boolean;
  nicknameLoading: boolean;
  phoneLoading: boolean;
}

export function FormFields({
  register,
  errors,
  emailCheck,
  nicknameCheck,
  phoneCheck,
  emailLoading,
  nicknameLoading,
  phoneLoading,
}: FormFieldsProps) {
  return (
    <>
      {/* 이메일 */}
      <div className="space-y-2">
        <Label htmlFor="email">이메일</Label>
        <div className="relative">
          <Input
            id="email"
            type="email"
            placeholder="example@email.com"
            {...register('email')}
            className={errors.email ? 'border-red-500' : ''}
          />
          {emailLoading && (
            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-gray-400" />
          )}
          {!emailLoading && emailCheck && (
            emailCheck.available ? (
              <CheckCircle className="absolute right-3 top-3 h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-500" />
            )
          )}
        </div>
        {errors.email && (
          <p className="text-sm text-red-500">{errors.email.message}</p>
        )}
        {emailCheck && !emailCheck.available && (
          <p className="text-sm text-red-500">{emailCheck.message}</p>
        )}
      </div>

      {/* 닉네임 */}
      <div className="space-y-2">
        <Label htmlFor="nickname">닉네임</Label>
        <div className="relative">
          <Input
            id="nickname"
            type="text"
            placeholder="2~50자 닉네임"
            {...register('nickname')}
            className={errors.nickname ? 'border-red-500' : ''}
          />
          {nicknameLoading && (
            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-gray-400" />
          )}
          {!nicknameLoading && nicknameCheck && (
            nicknameCheck.available ? (
              <CheckCircle className="absolute right-3 top-3 h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-500" />
            )
          )}
        </div>
        {errors.nickname && (
          <p className="text-sm text-red-500">{errors.nickname.message}</p>
        )}
        {nicknameCheck && !nicknameCheck.available && (
          <p className="text-sm text-red-500">{nicknameCheck.message}</p>
        )}
      </div>

      {/* 전화번호 */}
      <div className="space-y-2">
        <Label htmlFor="phoneNumber">전화번호</Label>
        <div className="relative">
          <Input
            id="phoneNumber"
            type="tel"
            placeholder="01012345678"
            {...register('phoneNumber')}
            className={errors.phoneNumber ? 'border-red-500' : ''}
          />
          {phoneLoading && (
            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-gray-400" />
          )}
          {!phoneLoading && phoneCheck && (
            phoneCheck.available ? (
              <CheckCircle className="absolute right-3 top-3 h-4 w-4 text-green-500" />
            ) : (
              <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-500" />
            )
          )}
        </div>
        {errors.phoneNumber && (
          <p className="text-sm text-red-500">{errors.phoneNumber.message}</p>
        )}
        {phoneCheck && !phoneCheck.available && (
          <p className="text-sm text-red-500">{phoneCheck.message}</p>
        )}
      </div>

      {/* 비밀번호 */}
      <div className="space-y-2">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          placeholder="영문, 숫자, 특수문자 포함 8자 이상"
          {...register('password')}
          className={errors.password ? 'border-red-500' : ''}
        />
        {errors.password && (
          <p className="text-sm text-red-500">{errors.password.message}</p>
        )}
      </div>

      {/* 비밀번호 확인 */}
      <div className="space-y-2">
        <Label htmlFor="passwordConfirm">비밀번호 확인</Label>
        <Input
          id="passwordConfirm"
          type="password"
          placeholder="비밀번호를 다시 입력하세요"
          {...register('passwordConfirm')}
          className={errors.passwordConfirm ? 'border-red-500' : ''}
        />
        {errors.passwordConfirm && (
          <p className="text-sm text-red-500">{errors.passwordConfirm.message}</p>
        )}
      </div>
    </>
  );
}
```

**QA Sheet**:
| 테스트 케이스 | 기대 결과 | 상태 |
|--------------|----------|------|
| 이메일 필드 입력 | 실시간 중복 확인 아이콘 표시 | ⬜ |
| 닉네임 필드 입력 | 실시간 중복 확인 아이콘 표시 | ⬜ |
| 전화번호 필드 입력 | 실시간 중복 확인 아이콘 표시 | ⬜ |
| 중복 확인 로딩 | 로딩 스피너 표시 | ⬜ |
| 사용 가능한 값 | 녹색 체크 아이콘 표시 | ⬜ |
| 중복된 값 | 빨간색 X 아이콘 및 메시지 표시 | ⬜ |
| 유효성 검사 오류 | 각 필드 아래 에러 메시지 표시 | ⬜ |
| 비밀번호 불일치 | 비밀번호 확인 필드에 오류 표시 | ⬜ |

---

#### 8. Signup Hook (`src/features/signup/hooks/useSignup.ts`)

**목적**: 회원가입 React Query mutation

**구현 세부사항**:
```typescript
'use client';

import { useMutation } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import { SignupRequestSchema, SignupResponseSchema, type SignupRequest } from '@/features/signup/lib/dto';

const signup = async (data: SignupRequest) => {
  try {
    const validated = SignupRequestSchema.parse(data);
    const { data: responseData } = await apiClient.post('/api/auth/signup', validated);
    return SignupResponseSchema.parse(responseData);
  } catch (error) {
    const message = extractApiErrorMessage(error, '회원가입에 실패했습니다.');
    throw new Error(message);
  }
};

export const useSignup = () =>
  useMutation({
    mutationFn: signup,
  });
```

---

#### 9. Availability Check Hook (`src/features/signup/hooks/useCheckAvailability.ts`)

**목적**: 중복 확인 React Query hook

**구현 세부사항**:
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient, extractApiErrorMessage } from '@/lib/remote/api-client';
import { AvailabilityResponseSchema, type AvailabilityResponse } from '@/features/signup/lib/dto';

type CheckType = 'email' | 'nickname' | 'phone';

const checkAvailability = async (type: CheckType, value: string): Promise<AvailabilityResponse> => {
  try {
    const endpoints = {
      email: '/api/auth/check-email',
      nickname: '/api/auth/check-nickname',
      phone: '/api/auth/check-phone',
    };

    const params = {
      email: { email: value },
      nickname: { nickname: value },
      phone: { phone: value },
    };

    const { data } = await apiClient.get(endpoints[type], { params: params[type] });
    return AvailabilityResponseSchema.parse(data);
  } catch (error) {
    const message = extractApiErrorMessage(error, '중복 확인에 실패했습니다.');
    throw new Error(message);
  }
};

export const useCheckAvailability = (type: CheckType, value: string) =>
  useQuery({
    queryKey: ['checkAvailability', type, value],
    queryFn: () => checkAvailability(type, value),
    enabled: Boolean(value) && value.length >= 2,
    staleTime: 60 * 1000,
  });
```

---

#### 10. DTO Export (`src/features/signup/lib/dto.ts`)

**목적**: 백엔드 스키마 클라이언트 재노출

**구현 세부사항**:
```typescript
export {
  SignupRequestSchema,
  SignupResponseSchema,
  CheckEmailSchema,
  CheckNicknameSchema,
  CheckPhoneSchema,
  AvailabilityResponseSchema,
  type SignupRequest,
  type SignupResponse,
  type AvailabilityResponse,
} from '@/features/signup/backend/schema';
```

---

#### 11. Validation Utils (`src/features/signup/lib/validation.ts`)

**목적**: 클라이언트 측 유효성 검사 규칙

**구현 세부사항**:
```typescript
export const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
export const phoneRegex = /^010\d{8}$/;

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): boolean => {
  return password.length >= 8 && passwordRegex.test(password);
};

export const validatePhoneNumber = (phone: string): boolean => {
  return phoneRegex.test(phone);
};

export const validateNickname = (nickname: string): boolean => {
  return nickname.length >= 2 && nickname.length <= 50;
};
```

---

### Shared Modules

#### 12. Password Hashing (`src/lib/auth/password.ts`)

**목적**: 비밀번호 해싱 유틸리티

**구현 세부사항**:
```typescript
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};
```

**Unit Tests**:
```typescript
describe('Password Utils', () => {
  describe('hashPassword', () => {
    it('비밀번호를 해싱', async () => {
      const password = 'Password123!';
      const hash = await hashPassword(password);

      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it('동일한 비밀번호에 대해 다른 해시 생성', async () => {
      const password = 'Password123!';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyPassword', () => {
    it('올바른 비밀번호 검증 성공', async () => {
      const password = 'Password123!';
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);

      expect(isValid).toBe(true);
    });

    it('잘못된 비밀번호 검증 실패', async () => {
      const password = 'Password123!';
      const wrongPassword = 'WrongPassword123!';
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(wrongPassword, hash);

      expect(isValid).toBe(false);
    });
  });
});
```

---

#### 13. Form Validation (`src/lib/validation/forms.ts`)

**목적**: 공통 폼 검증 유틸리티

**구현 세부사항**:
```typescript
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidPhoneNumber = (phone: string): boolean => {
  // 010으로 시작하는 11자리 숫자
  const phoneRegex = /^010\d{8}$/;
  return phoneRegex.test(phone);
};

export const isStrongPassword = (password: string): boolean => {
  // 최소 8자, 영문, 숫자, 특수문자 포함
  const hasMinLength = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[@$!%*?&]/.test(password);

  return hasMinLength && hasLetter && hasNumber && hasSpecial;
};

export const getPasswordStrength = (password: string): 'weak' | 'medium' | 'strong' => {
  if (password.length < 8) return 'weak';

  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[@$!%*?&]/.test(password);
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);

  const criteriaCount = [hasLetter, hasNumber, hasSpecial, hasUpperCase, hasLowerCase].filter(Boolean).length;

  if (criteriaCount >= 4) return 'strong';
  if (criteriaCount >= 2) return 'medium';
  return 'weak';
};
```

---

### Database

#### 14. Users Table Migration (`supabase/migrations/0002_create_users_table.sql`)

**목적**: users 테이블 생성 마이그레이션

**구현 세부사항**:
```sql
-- Migration: create users table for authentication
-- Ensures pgcrypto available for gen_random_uuid
create extension if not exists "pgcrypto";

-- Create users table
create table if not exists public.users (
  user_id uuid primary key default gen_random_uuid(),
  email varchar(255) unique not null,
  nickname varchar(50) unique not null,
  phone_number varchar(20) unique not null,
  password_hash varchar(255) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.users is 'User accounts for the chat room service';
comment on column public.users.user_id is 'Unique user identifier';
comment on column public.users.email is 'User email address (unique)';
comment on column public.users.nickname is 'User nickname (unique, 2-50 characters)';
comment on column public.users.phone_number is 'User phone number (unique)';
comment on column public.users.password_hash is 'Hashed password using bcrypt';

-- Create indexes for performance
create index if not exists idx_users_email on public.users(email);
create index if not exists idx_users_nickname on public.users(nickname);
create index if not exists idx_users_phone_number on public.users(phone_number);

-- Create updated_at trigger
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language 'plpgsql';

create trigger update_users_updated_at
before update on public.users
for each row
execute function update_updated_at_column();

-- Disable RLS (as per project guidelines)
alter table if exists public.users disable row level security;
```

---

## Backend Integration

### Hono App 라우터 등록

**파일**: `src/backend/hono/app.ts`

**수정 사항**:
```typescript
import { registerSignupRoutes } from '@/features/signup/backend/route';

export const createHonoApp = () => {
  // ... 기존 코드 ...

  // Register feature routes
  registerExampleRoutes(app);
  registerSignupRoutes(app); // ← 추가

  return app;
};
```

---

## Implementation Checklist

### Backend
- [ ] `src/features/signup/backend/route.ts` 작성
- [ ] `src/features/signup/backend/schema.ts` 작성
- [ ] `src/features/signup/backend/service.ts` 작성
- [ ] `src/features/signup/backend/error.ts` 작성
- [ ] `src/backend/hono/app.ts`에 라우터 등록
- [ ] Unit tests 작성 및 실행

### Frontend
- [ ] `src/app/signup/page.tsx` 작성
- [ ] `src/features/signup/components/signup-form.tsx` 작성
- [ ] `src/features/signup/components/form-fields.tsx` 작성
- [ ] `src/features/signup/hooks/useSignup.ts` 작성
- [ ] `src/features/signup/hooks/useCheckAvailability.ts` 작성
- [ ] `src/features/signup/lib/dto.ts` 작성
- [ ] `src/features/signup/lib/validation.ts` 작성
- [ ] QA 테스트 수행

### Shared
- [ ] `src/lib/auth/password.ts` 작성
- [ ] `src/lib/validation/forms.ts` 작성
- [ ] Unit tests 작성 및 실행

### Database
- [ ] `supabase/migrations/0002_create_users_table.sql` 작성
- [ ] Migration 실행 (Supabase에 적용)
- [ ] 테이블 생성 확인

### Integration
- [ ] E2E 테스트 수행
- [ ] 에러 시나리오 테스트
- [ ] 중복 확인 API 동작 확인
- [ ] 회원가입 플로우 전체 확인

---

## Notes

### 보안 고려사항
1. 비밀번호는 bcrypt로 해싱 후 저장
2. SQL Injection 방지를 위한 파라미터화된 쿼리 사용
3. Rate Limiting 고려 (향후 추가 권장)
4. HTTPS 사용 필수

### 성능 최적화
1. 중복 확인 API에 debounce 적용 (클라이언트)
2. 데이터베이스 인덱스 활용 (email, nickname, phone_number)
3. React Query 캐싱 활용 (staleTime 설정)

### 접근성
1. 모든 폼 필드에 Label 연결
2. 에러 메시지 명확하게 표시
3. 키보드 네비게이션 지원

### 확장 가능성
1. 이메일 인증 기능 추가 가능
2. SMS 인증 기능 추가 가능
3. 소셜 로그인 통합 가능
