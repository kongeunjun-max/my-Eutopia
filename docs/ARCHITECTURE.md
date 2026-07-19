# 아키텍처

## 요청 흐름

```text
브라우저
  ├─ 공개 페이지 ───────────────┐
  └─ SIWC 인증 페이지/API ──────┤
                                ▼
                    vinext / Next.js App Router
                       │                  │
                       ▼                  ▼
                 Cloudflare D1      Cloudflare R2
                 메타데이터·정책      비공개 사진 원본
```

Cloudflare Worker가 모든 요청을 받고 vinext App Router에 전달한다. Worker는
CSP, 클릭재킹 방지, MIME 스니핑 방지, Referrer/Permissions Policy를 응답에
적용한다.

## 신뢰 경계

- 운영 사용자 식별: Sites/SIWC가 주입한 인증 이메일 헤더
- 애플리케이션 권한: D1의 사용자 역할과 각 레코드 소유권
- 변경 요청: 동일 출처 검사와 Zod 스키마 검증
- 미디어: R2 키를 외부에 공개하지 않고 `/api/media/:id`에서 매번 권한 검사
- 공유 링크: 256비트 난수 토큰의 SHA-256 해시만 D1에 저장

`ADMIN_EMAILS`는 초기 관리자 부트스트랩 수단이다. 조직이 커지면 별도 역할
부여 승인 흐름과 2인 검토로 교체해야 한다.

## 데이터 모델

핵심 엔터티는 다음과 같다.

- `users`, `person_profiles`: 계정과 공개 가능한 인물 페이지
- `archive_sections`, `archive_entries`: 기록 구조와 본문
- `media_assets`: R2 객체의 소유권·체크섬·대체 텍스트
- `prompt_questions`: 글쓰기를 돕는 질문
- `share_tokens`: 만료·폐기 가능한 링크 전용 공유
- `legacy_settings`, `legacy_guardians`: 생전 지시와 관리인 후보
- `quiet_reactions`, `reports`, `audit_logs`: 상호작용과 안전 운영
- `export_requests`, `deletion_requests`: 이동권과 삭제 수명주기
- `discovery_history`, `rate_limits`: 공정한 발견과 남용 완화

Drizzle의 기준 스키마는 `db/schema.ts`, 배포 가능한 SQL은 `drizzle/`에 있다.
로컬 Sites 개발 환경을 바로 실행할 수 있도록 `lib/database.ts`도 동일한
테이블을 멱등적으로 초기화하고 허구의 데모 데이터를 넣는다.

## 공개 범위

기록은 다음 네 상태 중 하나다.

| 값 | 소유자 | 링크 보유자 | 공개 페이지 | 무작위 발견 |
| --- | --- | --- | --- | --- |
| `PRIVATE` | 가능 | 불가 | 불가 | 불가 |
| `LINK` | 가능 | 가능 | 불가 | 불가 |
| `PUBLIC` | 가능 | 불가 | 가능 | 불가 |
| `PUBLIC_DISCOVERABLE` | 가능 | 불가 | 가능 | 가능 |

발견에는 프로필의 `publicPageEnabled`, `discoverable`과 기록의 발행·발견
상태가 모두 필요하다. 검토 중이거나 보관된 프로필은 공개와 발견에서 빠진다.

## API 원칙

- Route Handler는 `{ ok, data }` 또는 `{ ok: false, error }` 형태를 반환한다.
- 존재 여부를 통한 비공개 자료 추측을 줄이기 위해 권한 없는 읽기는 주로
  `404`로 응답한다.
- 삭제는 먼저 소프트 삭제하고 공유 토큰과 공개 노출을 즉시 차단한다.
- 감사 로그에는 행동과 엔터티 ID만 기록하고 토큰·본문·민감한 원문은 넣지 않는다.

## 배포와 운영

`.openai/hosting.json`의 `DB`, `MEDIA` 바인딩을 Sites가 제공한다. 배포 전
마이그레이션, 타입 검사, 린트, 단위 테스트, 프로덕션 빌드를 모두 통과시킨다.
R2 버킷은 공개 버킷으로 전환하지 않는다.
