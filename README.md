# 사람의 기억

> 모든 삶은 기록할 가치가 있습니다.

사람의 기억은 개인이 자기 삶을 자기 언어로 남기고, 원할 때만 다른 사람과
나누는 비영리 인간 기억 아카이브입니다. 좋아요 수, 조회 수, 팔로워 수,
무한 스크롤 없이 기록의 존엄·통제권·맥락을 우선합니다.

## 현재 구현 범위

- Sign in with ChatGPT(SIWC) 기반 계정 식별과 로컬 개발용 데모 계정
- 5단계 온보딩, 프로필 편집·미리보기, 공개 페이지
- 질문 기반 기록 작성, 임시 저장, 발행, 수정, 소프트 삭제
- 기록별 `비공개 / 링크 전용 / 공개 / 공개·발견 허용` 범위
- JPEG·PNG·WebP 사진 업로드, R2 비공개 저장, 권한 검사 후 전달
- 30개 회고 질문과 완전히 허구인 6개 시드 프로필
- 최근 노출 이력을 피하는 공정한 무작위 발견
- 집계 숫자를 노출하지 않는 조용한 반응
- 신고 접수, 관리자 검토·숨김, 감사 로그
- JSON·HTML·Markdown 내보내기와 SHA-256 매니페스트
- 디지털 유산 기본 설정과 관리인 지정
- 7일 유예가 있는 계정 삭제 요청
- 반응형 UI, 키보드 탐색, 스킵 링크, reduced-motion 대응

## 기술 구성

- Next.js 16 App Router, React 19, TypeScript
- vinext + Cloudflare Worker
- Cloudflare D1(SQLite)과 Drizzle ORM
- Cloudflare R2 비공개 미디어 저장
- Zod 입력 검증
- Node 내장 테스트 러너 + `tsx`

## 로컬 실행

Node.js 22.13 이상이 필요합니다.

```bash
npm install
npm run dev
```

개발 서버는 기본적으로 `http://localhost:3000`에서 열립니다. 로컬에서는
SIWC 헤더가 없을 때 `dev@memory.local` 데모 사용자를 사용합니다.

검증 명령:

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run test:render
```

데이터베이스 스키마를 바꾼 뒤에는 다음 명령으로 마이그레이션을 생성합니다.

```bash
npm run db:generate
```

## 환경 변수와 바인딩

`.env.example`을 참고하세요.

- `ADMIN_EMAILS`: 쉼표로 구분한 관리자 이메일
- `DEMO_USER_EMAIL`: 개발 환경에서 사용할 데모 이메일
- D1 바인딩 `DB`
- R2 바인딩 `MEDIA`

Sites 배포용 바인딩 선언은 `.openai/hosting.json`에 있습니다. 운영에서는
SIWC가 주입하는 `oai-authenticated-user-email`을 신뢰 경계로 사용하고,
로컬 데모 폴백은 `NODE_ENV=development`에서만 동작합니다.

## 주요 경로

```text
app/                 화면과 Route Handler
app/api/             프로필·기록·업로드·신고·내보내기 API
db/schema.ts         Drizzle 기준 스키마
drizzle/             생성된 SQL 마이그레이션
lib/database.ts      D1 초기화, 시드, 데이터 접근
lib/policies.ts      공개·편집·발견·유산 전환 정책
lib/validation.ts    Zod 입력 스키마
worker/index.ts      Worker 진입점과 보안 헤더
tests/               정책·검증·렌더링 테스트
docs/                제품·아키텍처·개인정보 문서
```

## 보안과 개인정보

- 모든 변경 API는 동일 출처 요청을 확인합니다.
- 비공개 R2 객체는 원본 저장 키로 직접 공개하지 않습니다.
- 링크 공유 토큰은 평문이 아닌 SHA-256 해시로 D1에 저장합니다.
- 관리자 작업과 민감한 사용자 작업은 감사 로그에 남깁니다.
- 공개 페이지와 발견 노출은 서로 분리된 명시적 동의입니다.
- 전체 사이트는 기본 `noindex`; 사용자가 검색 노출에 별도로 동의한 공개
  프로필만 페이지 단위로 허용합니다.

상세 내용은 [제품 원칙](docs/PRODUCT_PRINCIPLES.md),
[아키텍처](docs/ARCHITECTURE.md),
[개인정보·디지털 유산 모델](docs/PRIVACY_AND_LEGACY_MODEL.md)을 참고하세요.

## 운영 전 확인 사항

현재 버전은 배포 가능한 MVP입니다. 공개 서비스로 실제 이용자를 받기 전에는
법률·개인정보 검토, 신고 대응 담당자와 SLA, 백업·복구 훈련, 관리인 신원
검증, 예약 삭제 작업, 이메일 전달 시스템을 별도로 확정해야 합니다.

## 라이선스

비영리 운영을 전제로 시작한 프로젝트입니다. 정식 오픈소스 라이선스는
재단 또는 운영 주체가 확정된 뒤 추가하세요. 그 전까지 저작권은 저장소
소유자에게 있습니다.
