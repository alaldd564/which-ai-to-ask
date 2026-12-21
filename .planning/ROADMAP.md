# Roadmap: AI 추천 길잡이 (GenRank AI 성향 테스트)

## Overview

GenRank API 응답을 실제로 받아 구조를 확인하는 것에서 시작해, 카테고리를 확정하고, 주간 갱신 가능한 데이터 파이프라인과 테스트된 점수 로직을 만든 뒤, 화면(랜딩 → 테스트 → 결과 → 유형)을 올리고, SEO·자동 갱신·Vercel 배포를 거쳐 예선 체크리스트와 브라우저 QA로 마무리한다. 목표: 2027-01-04 배포 완료.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: API 탐색** - 실제 API 응답을 `data/raw/`에 저장하고 필드 구조 확인
- [x] **Phase 2: 카테고리 확정** - 데이터 근거로 친숙한 카테고리 8~10개 선정
- [x] **Phase 3: 데이터 파이프라인** - fetch 스크립트와 `data/genrank.json` 생성
- [x] **Phase 4: 점수 로직** - `lib/score.js`와 단위 테스트
- [x] **Phase 5: 화면** - 랜딩·테스트·결과·유형 페이지와 디자인
- [x] **Phase 5.1: 데이터 확장** (INSERTED) - 카테고리 20~30개, 그룹, 선택지 자동+수동
- [x] **Phase 5.2: 서비스 화면** (INSERTED) - 홈 탐색, 카테고리 페이지, 내 길잡이, 빠른 시작, AI 프로필
- [x] **Phase 6: SEO·자동화·배포** - 메타·sitemap·OG, GitHub Actions, Vercel
- [x] **Phase 7: 예선 점검·QA** - README, 브라우저 QA, 제출 체크리스트

## Phase Details

### Phase 1: API 탐색
**Goal**: 실제 GenRank API v2 응답을 원본 그대로 저장하고, 필드 이름·주차 표기·표면 키를 문서로 확정한다
**Depends on**: Nothing (first phase)
**Requirements**: DATA-01, DATA-02, DATA-03
**Success Criteria** (what must be TRUE):
  1. `data/raw/`(탐색분은 `data/raw/_explore/`, gitignore)에 `/categories`, `/models`, `/runs`, 후보 카테고리 `/rankings`·`/matrix` 응답 JSON이 있다
  2. 실제 필드 구조와 6개 표면 키가 문서(`data/raw/README.md` 또는 phase 노트)로 정리되어 있다
  3. `git grep grk_`에 실제 키가 없고(자리표시자만) `.env.local`은 git 추적 대상이 아니다
**Plans**: 1 plan
**Note**: 사용자가 `.env.local`에 키를 직접 넣어야 시작 가능 (키 값은 채팅에 요구하지 않음)

### Phase 2: 카테고리 확정
**Goal**: 테스트에 넣을 카테고리 8~10개와 카테고리별 선택지 브랜드를 데이터 근거로 확정한다
**Depends on**: Phase 1
**Requirements**: CAT-01, CAT-02
**Success Criteria** (what must be TRUE):
  1. `config/categories.json`에 8~10개 카테고리 키가 있다
  2. 각 카테고리에 표면 간 언급 차이가 있는 상위 4~5개 브랜드가 있다 (전부 0인 카테고리 제외)
  3. 선정 근거(후보·제외 이유)가 기록되어 있다
**Plans**: 1 plan

### Phase 3: 데이터 파이프라인
**Goal**: 한 번의 명령으로 API를 안전하게 호출해 원본과 가공 데이터를 저장한다
**Depends on**: Phase 2
**Requirements**: PIPE-01, PIPE-02, PIPE-03, PIPE-04
**Success Criteria** (what must be TRUE):
  1. `node scripts/fetch-genrank.mjs` 실행 후 CLAUDE.md 형태의 `data/genrank.json`이 생긴다
  2. 카테고리·브랜드 URL과 측정 주차가 가공본에 들어 있다
  3. 키가 없거나 API가 실패하면 기존 `data/genrank.json`이 그대로 남는다
  4. 호출 간격 2.5초와 429 재시도가 지켜진다
**Plans**: 1 plan

### Phase 4: 점수 로직
**Goal**: 선택 → AI 유형·일치율·카테고리별 근거를 계산하는 순수 함수를 테스트와 함께 만든다
**Depends on**: Phase 3
**Requirements**: SCORE-01, SCORE-02, SCORE-03
**Success Criteria** (what must be TRUE):
  1. `npm test`로 `lib/score.js` 단위 테스트가 통과한다
  2. 분모 0·동점·누락 케이스 테스트가 있다
  3. 실제 `data/genrank.json`으로 임의 선택을 넣으면 6개 표면 점수와 결과 유형이 나온다
**Plans**: 1 plan

### Phase 5: 화면
**Goal**: 사용자가 랜딩에서 시작해 테스트를 마치고 결과를 저장·공유하며, 유형 페이지를 볼 수 있다
**Depends on**: Phase 4
**Requirements**: LAND-01, TEST-01, TEST-02, RES-01, RES-02, RES-03, RES-04, RES-05, RES-06, RES-07, TYPE-01
**Success Criteria** (what must be TRUE):
  1. 모바일 폭에서 랜딩 → 테스트 → 결과 흐름이 끊김 없이 동작한다
  2. 결과 화면에 유형·일치율·6개 AI 막대·카테고리별 근거와 GenRank 링크·주차·출처·품질 순위 아님 안내가 있다
  3. 공유 링크를 새 창에서 열면 같은 결과가 나오고, 잘못된 링크는 테스트 처음으로 안내된다
  4. 결과 카드 이미지 저장이 동작한다
  5. 유형 페이지 6개가 열린다
**Plans**: 2-3 plans
**UI hint**: yes
**Skills**: frontend-design 주도(톤·타이포·색·결과 카드), 랜딩·유형 페이지는 design-taste-frontend로 다듬기

### Phase 5.1: 데이터 확장 (INSERTED)
**Goal**: 서비스로 쓸 만큼 카테고리를 늘리고, 카테고리 페이지에 필요한 비교 데이터를 매주 받는다
**Depends on**: Phase 5
**Requirements**: SVC-01
**Success Criteria** (what must be TRUE):
  1. `config/categories.json`에 카테고리 20~30개가 그룹과 함께 있다 (기존 10개 포함)
  2. 카테고리마다 선택지 4~5개(수동 고정 또는 상위 브랜드 자동 + 제외 목록)와 비교용 상위 브랜드 10개 내외가 `data/genrank.json`에 있다
  3. 주간 호출 수가 한도 안(약 30회)이고 기존 실패 보존·무변경 규칙이 그대로 지켜진다
  4. 점수·가공 테스트가 통과한다
**Plans**: 1 plan

### Phase 5.2: 서비스 화면 (INSERTED)
**Goal**: 사용자가 카테고리를 둘러보고, 취향을 고르고, 카테고리마다 어느 AI에게 물을지 답을 얻어 저장·공유한다
**Depends on**: Phase 5.1
**Requirements**: SVC-02, SVC-03, SVC-04, SVC-05, SVC-06, SVC-07
**Success Criteria** (what must be TRUE):
  1. 홈에서 그룹별 카테고리를 찾아 카테고리 페이지로 들어간다
  2. 카테고리 페이지에서 AI별 자주 꺼내는 브랜드 비교를 보고, 브랜드를 고르면 "○○에게 물어보세요"가 바로 나온다
  3. 새로고침·재방문해도 고른 취향이 남아 있고, 내 길잡이에서 카테고리별 추천 AI와 종합 결과를 본다
  4. 빠른 시작 10문항이 취향을 저장하고 내 길잡이로 이어진다
  5. 공유 링크로 같은 결과가 열리고, 카드 이미지 저장이 된다
**Plans**: 2 plans
**UI hint**: yes
**Skills**: frontend-design(제품 UI), 홈·AI 프로필은 design-taste-frontend로 다듬기

### Phase 6: SEO·자동화·배포
**Goal**: 검색·공유 미리보기를 갖추고, 주간 자동 갱신과 공개 배포를 연결한다
**Depends on**: Phase 5.2
**Requirements**: TYPE-02, SEO-01, SEO-02, OPS-01, OPS-02
**Success Criteria** (what must be TRUE):
  1. 정적 빌드 결과에 `sitemap.xml`, `robots.txt`, 페이지별 메타·OG 이미지가 있다
  2. GitHub Actions 수동 실행으로 데이터 갱신 커밋이 생긴다 (변경 없으면 커밋 없음)
  3. Vercel 주소가 공개적으로 열리고 커밋 시 재배포된다
**Plans**: 2 plans
**Note**: GitHub 공개 저장소 생성, Secrets 등록, Vercel 연결은 사용자 계정 작업 — 해당 시점에 확인 요청

### Phase 7: 예선 점검·QA
**Goal**: 제출 직전 상태를 만든다 — 문서, 끝까지 클릭 QA, 예선 체크리스트 통과
**Depends on**: Phase 6
**Requirements**: SUBM-01, SUBM-02, SUBM-03
**Success Criteria** (what must be TRUE):
  1. README에 필수 항목이 모두 있다
  2. agent-browser로 로컬·배포 사이트를 끝까지 클릭했고 모바일 스크린샷·콘솔 오류 점검 결과가 남아 있다
  3. 예선 체크리스트 전 항목이 통과로 표시되어 있다
**Plans**: 1-2 plans
**Note**: 시연 영상 촬영은 이 단계 이후 영상 트랙에서 진행

## Progress

**Execution Order:** 1 → 2 → 3 → 4 → 5 → 5.1 → 5.2 → 6 → 7

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. API 탐색 | 1/1 | Complete | 2026-12-21 |
| 2. 카테고리 확정 | 1/1 | Complete | 2026-12-21 |
| 3. 데이터 파이프라인 | 1/1 | Complete | 2026-12-21 |
| 4. 점수 로직 | 1/1 | Complete | 2026-12-21 |
| 5. 화면 | 1/1 | Complete | 2026-12-21 |
| 5.1. 데이터 확장 | 1/1 | Complete | 2026-12-21 |
| 5.2. 서비스 화면 | 2/2 | Complete | 2026-12-21 |
| 6. SEO·자동화·배포 | 1/1 | Complete | 2026-12-21 |
| 7. 예선 점검·QA | 1/1 | Complete | 2026-12-21 |
