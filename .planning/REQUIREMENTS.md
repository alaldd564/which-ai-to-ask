# Requirements: GenRank AI 성향 테스트

**Defined:** 2026-12-21
**Core Value:** 내 브랜드 취향이 어느 AI의 실제 언급 패턴과 가장 닮았는지, GenRank.com 데이터로 근거를 보여주며 공유하고 싶은 결과로 돌려준다.

## v1 Requirements

### 데이터 탐색 (DATA)

- [x] **DATA-01**: 개발자가 `.env.local`의 키로 `/categories`, `/models`, `/runs` 응답을 받아 `data/raw/`에 원본 그대로 저장할 수 있다
- [x] **DATA-02**: 후보 카테고리 하나의 `/rankings`, `/matrix` 원본이 `data/raw/`에 저장되고, 실제 필드 구조(표면 키, 브랜드 id/slug, mentions/attempts, 주차 표기)가 문서로 정리된다
- [x] **DATA-03**: 키 값이 코드·로그·커밋 어디에도 나타나지 않는다 (`.gitignore`, `.env.example`만 커밋)

### 카테고리 (CAT)

- [x] **CAT-01**: 실제 데이터(브랜드 수, 표면별 언급 분포)를 근거로 친숙한 카테고리 8~10개가 `config/categories.json`에 확정된다
- [x] **CAT-02**: 각 카테고리에 사용자가 고를 상위 4~5개 브랜드가 있고, 6개 표면 중 언급이 전부 0인 카테고리는 제외된다

### 데이터 파이프라인 (PIPE)

- [x] **PIPE-01**: `scripts/fetch-genrank.mjs` 실행 시 설정된 카테고리의 원본은 `data/raw/`, 가공본은 CLAUDE.md 형태의 `data/genrank.json`에 저장된다
- [x] **PIPE-02**: `config/categories.json`이 비어 있으면 `/categories` 전체를 저장하고 종료한다
- [x] **PIPE-03**: 호출 간 2.5초 간격, 429면 대기 후 재시도, 실패 시 기존 `data/genrank.json`을 덮어쓰지 않는다
- [x] **PIPE-04**: `genrank.json`에 측정 주차, 수집 시각, 카테고리·브랜드 GenRank URL(slug URL 인코딩)이 포함된다

### 점수 계산 (SCORE)

- [x] **SCORE-01**: `lib/score.js`가 카테고리별 언급 점유율 `share(s,c)`과 평균 `score(s)`를 계산하고 0~100 일치율로 변환한다
- [x] **SCORE-02**: 카테고리별 그 브랜드를 가장 많이 언급한 표면(`argmax_s share`)을 반환한다
- [x] **SCORE-03**: 분모 0, 동점, 브랜드·카테고리 누락이 정해진 규칙대로 처리되고 단위 테스트로 검증된다

### 랜딩 (LAND)

- [x] **LAND-01**: 사용자가 `/`에서 한 줄 소개, 시작 버튼, "출처: GenRank.com", 측정 주차를 본다

### 테스트 (TEST)

- [x] **TEST-01**: 사용자가 `/test`에서 카테고리마다 브랜드 하나를 고르며 진행 바로 진행 상황을 본다 (모바일 우선)
- [x] **TEST-02**: 마지막 선택 후 선택이 `p` 파라미터에 인코딩된 `/result` 주소로 이동한다

### 결과 (RES)

- [x] **RES-01**: 사용자가 "당신은 ○○형"과 일치율, 6개 AI 순위 막대를 본다
- [x] **RES-02**: 카테고리별로 내 픽, 그 브랜드를 가장 많이 언급한 AI, GenRank 카테고리·브랜드 링크를 본다
- [x] **RES-03**: 측정 주차, "출처: GenRank.com", "AI 답변에 자주 등장하는 정도이며 품질 순위가 아닙니다" 안내가 보인다
- [x] **RES-04**: 사용자가 결과 카드를 이미지로 저장할 수 있다 (html-to-image)
- [x] **RES-05**: 사용자가 navigator.share 또는 링크 복사로 공유하고, 받은 사람은 같은 결과를 본다
- [x] **RES-06**: 잘못된 `p` 파라미터는 오류 대신 테스트 처음으로 안내한다
- [x] **RES-07**: 사용자가 "다시 하기"로 테스트를 처음부터 할 수 있다

### 유형 페이지 (TYPE)

- [x] **TYPE-01**: `/type/[key]` 정적 페이지 6개가 재미 위주 유형 설명을 보여주며 특정 AI를 깎아내리지 않는다
- [x] **TYPE-02**: 각 유형(AI 프로필) 페이지에 고유 title/description/OG 메타데이터가 있다

### 서비스 전환 (SVC) — 2026-12-21 추가

- [x] **SVC-01**: 카테고리가 20~30개로 늘고, 그룹(먹거리·앱/서비스·여행·전자기기·뷰티/패션 등)으로 묶여 홈에서 둘러볼 수 있다
- [x] **SVC-02**: 카테고리 페이지(/c/[key])에서 AI별로 가장 자주 꺼내는 브랜드와 보기 브랜드×AI 언급 비교를 본다 (GenRank 카테고리·브랜드 링크, 주차)
- [x] **SVC-03**: 카테고리 페이지에서 브랜드를 고르면 그 카테고리에서 내 취향과 맞는 AI("○○에게 물어보세요")가 즉시 나온다
- [x] **SVC-04**: 고른 취향이 브라우저에 저장되고, 내 길잡이(/me)에서 카테고리별 추천 AI와 나에게 맞는 AI 종합을 본다
- [x] **SVC-05**: 빠른 시작(10문항)으로 취향을 한 번에 저장하고 내 길잡이로 이동한다
- [x] **SVC-06**: 공유 링크(새 형식)를 열면 같은 길잡이 결과가 보이고, 옛 형식·잘못된 링크는 안내한다
- [x] **SVC-07**: AI 프로필 페이지 6개에서 그 AI가 카테고리 전반에서 유독 자주 꺼내는 브랜드를 본다

### 검색 노출 (SEO)

- [x] **SEO-01**: `sitemap.xml`, `robots.txt`가 정적 export에 포함된다
- [x] **SEO-02**: 모든 페이지에 고유 title/description과 OG 이미지가 있다

### 운영 (OPS)

- [x] **OPS-01**: GitHub Actions가 매주 월요일 03:00 UTC와 수동 실행으로 데이터를 갱신하고, 변경 시 커밋한다 (키는 `secrets.GENRANK_API_KEY`)
- [x] **OPS-02**: Vercel 배포 주소에서 누구나 사이트를 열 수 있고, 데이터 커밋 시 자동 재배포된다

### 제출 (SUBM)

- [x] **SUBM-01**: README에 작품 소개, 배포·영상 주소, 데이터 출처(GenRank.com·측정 주차·링크), 동작 원리, 로컬 실행법, 사용 AI 도구와 범위, 라이선스가 있다
- [x] **SUBM-02**: agent-browser로 로컬·배포 사이트를 처음부터 끝까지 클릭하고, 모바일 크기 스크린샷과 콘솔 오류를 확인한다
- [x] **SUBM-03**: 예선 체크리스트(공개 저장소, 배포 주소, 출처 표기, 키 미커밋, 링크·주차 표시)가 모두 통과된다

## v2 Requirements

- **V2-01**: 질문별(`/questions/{slug}/results`) 근거 보기 — 카테고리 대표 질문 링크
- **V2-02**: 주차별 추이(`/history`)로 "지난주엔 ○○형이었어요" 비교
- **V2-03**: 영어 버전

## Out of Scope

| Feature | Reason |
|---------|--------|
| 클라이언트 API 직접 호출 | 키 노출 |
| genrank.com 스크래핑 | 대회 규정 위반 |
| 지수 전체 재배포 | 대회 규정 금지 |
| 로그인·DB·랭킹 저장 | 정적 사이트로 충분, 마감 짧음 |
| 품질·판매 순위식 표현 | 감점 요인 |
| 시연 영상 제작 | 01-05 이후 영상 트랙에서 별도 진행 |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| DATA-01 | Phase 1 | Complete |
| DATA-02 | Phase 1 | Complete |
| DATA-03 | Phase 1 | Complete |
| CAT-01 | Phase 2 | Complete |
| CAT-02 | Phase 2 | Complete |
| PIPE-01 | Phase 3 | Complete |
| PIPE-02 | Phase 3 | Complete |
| PIPE-03 | Phase 3 | Complete |
| PIPE-04 | Phase 3 | Complete |
| SCORE-01 | Phase 4 | Complete |
| SCORE-02 | Phase 4 | Complete |
| SCORE-03 | Phase 4 | Complete |
| LAND-01 | Phase 5 | Complete |
| TEST-01 | Phase 5 | Complete |
| TEST-02 | Phase 5 | Complete |
| RES-01 | Phase 5 | Complete |
| RES-02 | Phase 5 | Complete |
| RES-03 | Phase 5 | Complete |
| RES-04 | Phase 5 | Complete |
| RES-05 | Phase 5 | Complete |
| RES-06 | Phase 5 | Complete |
| RES-07 | Phase 5 | Complete |
| TYPE-01 | Phase 5 | Complete |
| SVC-01 | Phase 5.1 | Complete |
| SVC-02 | Phase 5.2 | Complete |
| SVC-03 | Phase 5.2 | Complete |
| SVC-04 | Phase 5.2 | Complete |
| SVC-05 | Phase 5.2 | Complete |
| SVC-06 | Phase 5.2 | Complete |
| SVC-07 | Phase 5.2 | Complete |
| TYPE-02 | Phase 6 | Complete |
| SEO-01 | Phase 6 | Complete |
| SEO-02 | Phase 6 | Complete |
| OPS-01 | Phase 6 | Complete |
| OPS-02 | Phase 6 | Complete |
| SUBM-01 | Phase 7 | Complete |
| SUBM-02 | Phase 7 | Complete |
| SUBM-03 | Phase 7 | Complete |

**Coverage:**
- v1 requirements: 38 total
- Mapped to phases: 38
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-21*
*Last updated: 2026-12-21 after service pivot (SVC-01~07 추가)*
