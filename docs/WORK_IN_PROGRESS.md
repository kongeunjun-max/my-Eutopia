# 작업 재개 체크포인트

최종 갱신: 2026-07-19 (Asia/Seoul)

이 문서는 노트북 종료나 Codex 작업 중단 뒤 같은 저장소에서 안전하게 이어가기
위한 체크포인트다.

## 목표

- 비영리 인간 기억 아카이브의 배포 가능한 MVP 구축
- 로컬 VS Code 작업공간과 GitHub 저장소에 전체 소스 보존
- Cloudflare D1·R2를 사용하는 Sites 프로덕션 배포

## 현재 완료된 구현

- Next.js 16, React 19, TypeScript, vinext, Cloudflare Worker 기반 앱
- D1 16개 테이블, Drizzle 기준 스키마와 초기 SQL 마이그레이션
- 30개 기록 질문, 완전히 허구인 6개 데모 프로필과 공개 기록 시드
- SIWC 인증과 개발 전용 로컬 계정
- 온보딩, 대시보드, 프로필 편집·미리보기, 공개 인물 페이지
- 기록 작성·임시 저장·발행·수정·소프트 삭제
- 비공개·링크 전용·공개·발견 허용 공개 범위
- R2 비공개 사진 업로드와 권한 검사 전달
- 공정한 무작위 발견, 조용한 반응, 신고와 관리자 검토
- JSON·HTML·Markdown 내보내기와 체크섬 매니페스트
- 디지털 유산 기본 설정, 관리인 후보, 7일 유예 삭제 요청
- 반응형·키보드 접근성·reduced-motion·보안 응답 헤더
- README와 제품 원칙·아키텍처·개인정보/유산·후속 우선순위 문서
- 이미지 생성 결과를 사용한 1200×630 공유 카드와 파생 앱 아이콘

## 검증 결과

2026-07-19 기준 모두 통과:

```text
npm test                 7/7 통과
npm run test:render      2/2 통과
npm run typecheck        통과
npm run lint             경고·오류 없음
npm run build            프로덕션 빌드 통과
npm run db:generate      초기 SQL 마이그레이션 생성
```

실제 Chrome 검증:

- 데스크톱 홈: HTTP 200, 콘솔 오류 없음
- 모바일 `/home`: HTTP 200, 가로 넘침 없음, 콘솔 오류 없음
- 기록 API: 생성 201 → 목록 확인 → 삭제 200 전체 흐름 통과

## 저장·배포 상태

- 로컬 Git `main`에 전체 MVP 커밋 완료
- Sites 버전 1 비공개 프로덕션 배포 완료
- 배포 주소:
  `https://saram-memory-archive.tart-ox-3456.chatgpt.site`
- GitHub 플러그인은 설치됐지만 현재 연결된 GitHub 계정/조직 설치가 0개라
  GitHub 저장소 생성·push는 대기 중

## 남은 작업

1. GitHub 플러그인을 사용할 GitHub 계정 또는 조직에 연결
2. 새 비공개 저장소를 만들거나 업로드할 기존 저장소 이름을 확정
3. 로컬 `main`을 GitHub에 push
4. 공개 운영 전 `docs/NEXT_PRIORITIES.md`의 필수 항목을 별도 진행

## 재개 명령

같은 Codex 작업에서 다음처럼 요청한다.

> 계속해. `docs/WORK_IN_PROGRESS.md` 체크포인트부터 재개해.

새 터미널에서 수동 확인할 때:

```bash
npm install
npm run dev
```

개발 서버는 로컬 프로세스이므로 노트북을 끄면 종료된다. 소스·문서·Git 커밋은
디스크와 GitHub에 남는다. 노트북이 꺼져도 개발을 계속하려면 GitHub에 push한
뒤 Codex 원격 작업 또는 별도 클라우드 개발 환경에서 새 작업을 시작해야 한다.
