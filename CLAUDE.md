# GenRank AI 성향 테스트 — GenRank.com 개발·영상 공모전 2027 (개발 트랙)

1인 참가작. 사용자가 브랜드 취향을 고르면, 6개 AI 서비스의 실제 브랜드 언급 데이터(GenRank.com API)와 비교해
"당신은 Claude형" 같은 결과 카드를 보여주는 웹 서비스.

## 마감과 일정
- 접수 마감: 2027-01-11(월) 23:59 KST · 결과 발표: 2027-01-19
- 확산(인기상) 점수 집계: 2027-01-15(목) 18:00 기준 → 최대한 일찍 배포·공개할 것
- 목표: 2026-12-22 ~ 2027-01-04 제작·배포, 01-05 이후는 영상 트랙 작업

## 제출물 (예선 필수 조건)
1. 누구나 열 수 있는 배포 주소 (Vercel)
2. GitHub **공개** 저장소의 커밋 주소 (제출한 커밋만 심사)
3. 공개 시연 영상 주소
4. 작품 이름과 설명
- GenRank.com API를 실제로 사용해야 함
- 화면에 **"출처: GenRank.com"** 표기
- 저장소에 API 키 절대 커밋 금지 (실격·키 정지 사유)
- 사이트 화면 스크래핑, 키 공유, 지수 전체 재배포 금지

## 심사 (10개 항목 × 10점, AI 심사 60 + 대표 40)
독창성 / **데이터의 새 쓰임**(동점 시 우선) / 사용자와 문제 / 핵심 기능 / 디자인과 만듦새 /
검색 노출 / **GenRank.com 연결** / 안정성 / 확산(2개: GitHub 스타·포크, 시연 영상·소개 글 조회·반응)

"GenRank.com 연결" 만점 조건:
- 데이터를 보여주는 **모든 곳**에 해당 GenRank.com 페이지 링크 (카테고리/브랜드/질문)
- **측정 주차** 표시
- API 응답을 **저장**해 두고 **새 주차 데이터로 갱신**

주의: AI 추천 순위를 품질·판매 순위처럼 표현하면 감점. 결과 화면에
"AI 답변에 자주 등장하는 정도이며 품질 순위가 아닙니다" 류의 안내를 넣는다.
AI 코딩 도구 사용 가능하나 README에 사용한 도구와 사용 범위를 밝힌다.

## GenRank API v2
- Base: `https://www.genrank.com/api/v2` · 모두 GET
- 인증: `Authorization: Bearer grk_...` — 키는 `.env.local`의 `GENRANK_API_KEY` (gitignore), CI는 GitHub Secrets
- 데이터 경로는 `language=ko` 필수
- 대회 등록 계정 한도: 분당 30 / 하루 1,000 / 월 10,000 (일요일은 주간 측정일이라 기본 한도) → 호출 사이 2.5초 간격
- 오류: `{ "error", "code" }` — 400 VALIDATION_ERROR, 401, 404, 429 RATE_LIMITED/QUOTA_EXCEEDED, 503
- 전체 문서: https://www.genrank.com/api/v2/docs.md , OpenAPI: https://www.genrank.com/api/v2/docs
  → **필드 이름은 추측하지 말고 실제 응답을 먼저 받아 `data/raw/`에 저장한 뒤 확인할 것**

주요 엔드포인트:
| 경로 | 용도 |
|---|---|
| `/categories` (`q`, `limit`, `offset`) | 카테고리 목록, 질문·브랜드 수, 상위 3개(leaders) |
| `/categories/{key}` | 카테고리 상세 |
| `/categories/{key}/rankings` (`week`, `limit`) | 순위와 이전 순위 |
| `/categories/{key}/matrix` (`limit`, `pin`) | **AI 서비스(표면)별 브랜드 언급·시도 횟수 — 핵심 데이터** |
| `/categories/{key}/history` | 주차별 순위 추이 |
| `/models` | 측정 표면(AI 서비스) 목록과 가중치 |
| `/entities/{id}`, `/entities/{id}/overview` | 브랜드 상세 |
| `/questions/{slug}/results` | 질문별 모델 답변 |
| `/runs` | 주차별 실행 상태 (최신 주차 확인용) |

GenRank 페이지 URL 형식 (링크용):
- 카테고리 `https://www.genrank.com/ko-kr/c/{key}`
- 브랜드 `https://www.genrank.com/ko-kr/e/{slug}` (slug는 URL 인코딩)
- 질문 `https://www.genrank.com/ko-kr/q/{slug}`

측정 표면 6개: ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭 (실제 키는 `/models` 응답 기준)

## 아키텍처
- Next.js (App Router, `output: 'export'` 정적 사이트) + Vercel 배포
- 클라이언트는 API를 직접 부르지 않는다 (키 노출 방지). 대신:
  - `scripts/fetch-genrank.mjs`: API 호출 → 원본은 `data/raw/`, 가공본은 `data/genrank.json`에 저장
  - `.github/workflows/update-data.yml`: 매주 월요일 03:00 UTC(12:00 KST) + 수동 실행. 데이터 갱신 후 변경 있으면 커밋 → Vercel 자동 재배포. 커밋 이력이 "주간 갱신"의 증거
  - `permissions: contents: write`, 키는 `secrets.GENRANK_API_KEY`
- `config/categories.json`: 테스트에 넣을 카테고리 키 목록. 비어 있으면 스크립트가 `/categories` 전체를 `data/raw/categories.json`에 저장하고 종료(카테고리 고르기용)

`data/genrank.json` 목표 형태:
```json
{
  "week": "2026-W52", "fetchedAt": "...", "methodology": "...",
  "surfaces": [{ "key": "...", "name": "ChatGPT" }],
  "categories": [{
    "key": "...", "name": "커피 프랜차이즈", "url": "https://www.genrank.com/ko-kr/c/...", "week": "...",
    "brands": [{ "id": "...", "slug": "...", "name": "...", "url": "...", "rank": 1 }],
    "matrix": { "<brandId>": { "<surfaceKey>": { "mentions": 0, "attempts": 0 } } }
  }]
}
```

## 서비스 흐름
1. `/` 랜딩: 한 줄 소개, 시작 버튼, 출처·측정 주차
2. `/test`: 친숙한 카테고리 8~10개(커피, 편의점, 배달앱, 스마트폰, 무선이어폰, 패스트푸드, OTT, 국내 여행지 등 — 실제 데이터 보고 확정), 카테고리마다 상위 4~5개 브랜드 중 하나 선택. 진행 바, 모바일 우선
3. `/result?p=...`: 선택을 URL에 인코딩(공유 링크 = 같은 결과)
   - "당신은 ○○형" + 일치율, 6개 AI 순위 막대
   - 카테고리별: 내 픽, 그 브랜드를 가장 많이 언급한 AI, GenRank 카테고리·브랜드 링크
   - 측정 주차, "출처: GenRank.com", 품질 순위 아님 안내
   - 카드 이미지 저장(html-to-image), 공유(navigator.share / 링크 복사), 다시 하기
4. `/type/[key]`: AI 유형별 정적 페이지 6개(SEO·공유 미리보기용 메타데이터). 유형 설명은 재미 위주, 특정 AI를 깎아내리지 않기
5. `sitemap`, `robots`, OG 이미지, 페이지별 title/description → "검색 노출" 항목

## 점수 계산 (`lib/score.js`, 단위 테스트 필수)
카테고리 c에서 고른 브랜드 b, 표면 s에 대해
- `share(s,c) = mentions(s,b) / Σ_brands mentions(s,·)` (분모 0이면 0)
- `score(s) = 평균_c share(s,c)` → 최고점 표면이 결과 유형
- 일치율 표시는 score를 0~100으로. 카테고리별 `argmax_s share(s,c)`도 함께 반환
- 동점·데이터 없음 처리 명확히

## 안정성 체크
- API 실패 시 이전 `data/genrank.json` 유지(덮어쓰지 않음), 429면 대기 후 재시도
- 잘못된 `p` 파라미터 → 테스트 처음으로 안내
- 빈 카테고리·브랜드 누락 방어

## README에 넣을 것
작품 소개, 배포·시연 영상 주소, 데이터 출처(GenRank.com, 측정 주차, 링크), 동작 원리, 로컬 실행법,
사용한 AI 도구와 범위, 라이선스. GenRank.com과 API가 나와야 확산 점수에 반영됨.

## 사용할 스킬과 역할
설치는 `setup-skills.sh` 참고. 같은 일을 하는 스킬이 겹치지 않게 역할을 나눈다.

| 스킬 | 언제 쓰나 |
|---|---|
| **get-shit-done (GSD)** | 전체 진행 관리. `/gsd:new-project`로 이 CLAUDE.md를 기준 스펙 삼아 단계(phase) 계획 → discuss → plan → execute → verify. 마감이 짧으므로 단계는 아래 "작업 순서" 7개를 넘기지 않는다 |
| **frontend-design** | 화면 전체의 디자인 방향(톤, 타이포, 색, 결과 카드) 결정과 구현. 테스트·결과 화면처럼 여러 단계가 있는 제품 UI는 이 스킬이 주도 |
| **taste (design-taste-frontend)** | 랜딩(`/`)과 유형 페이지(`/type/[key]`)를 다듬는 데 사용. 템플릿처럼 보이는 디자인 점검용. frontend-design과 방향이 충돌하면 frontend-design 결정을 따른다 |
| **agent-browser** | 로컬·배포 사이트 QA: 테스트 끝까지 클릭, 모바일 크기 스크린샷, 결과 공유 링크 재현, 콘솔 오류 확인, 시연 영상 전 점검 |
| **find-skills** | 위에 없는 작업이 필요할 때 스킬 검색(예: OG 이미지, Vercel 배포, SEO). 설치 전 사용자에게 확인 |

**금지:** agent-browser로 genrank.com 화면을 긁어 데이터를 얻지 않는다 (대회 규정상 API 키 정지 사유). GenRank 데이터는 오직 API로만. 브라우저로 genrank.com을 여는 건 링크 동작 확인 정도만.

## Git 브랜치 규칙 (GitHub 업로드 시 필수)
형식: `<type>/<주 브랜치>/<slug>`
- type: `feat` | `fix` | `docs` | `refactor` | `test` | `chore` | `style`
- 주 브랜치: `BE/API` | `BE/Batch` | `FE` | `Infra`
- slug: 작업 요약, 영문 kebab-case
- 예: `feat/BE/API/add-login-guard`, `fix/BE/Batch/retry-on-429`

작업은 `main`에 직접 커밋하지 않고 위 규칙의 브랜치에서 커밋 → push → `main`으로 PR.
이 프로젝트의 주 브랜치 매핑:
| 작업 | 주 브랜치 | 예시 |
|---|---|---|
| API 원본 수집·fetch 스크립트·`data/`·카테고리 설정 | `BE/Batch` | `feat/BE/Batch/fetch-genrank-raw` |
| 점수 로직 `lib/score.js` + 테스트 | `FE` (클라이언트에서 실행) | `feat/FE/score-logic`, `test/FE/score-edge-cases` |
| 화면·디자인·SEO 메타·OG | `FE` | `feat/FE/result-page`, `style/FE/landing-polish` |
| GitHub Actions·Vercel·`.gitignore` | `Infra` | `chore/Infra/weekly-data-workflow` |
| `.planning/`·README 등 문서 | 내용에 해당하는 주 브랜치 (전반적이면 `Infra`) | `docs/Infra/project-roadmap` |
| 주간 자동 갱신 커밋 (Actions) | `BE/Batch` | `chore/BE/Batch/weekly-data-update` |
`BE/API`는 서버가 없는 정적 사이트라 현재 쓰지 않는다.

## 작업 순서
1. `.env.local`에 키 넣고 `/categories`, `/models`, 후보 카테고리 하나의 `/rankings`, `/matrix` 원본 받아 `data/raw/`에 저장 → 필드 구조 확인
2. 카테고리 8~10개 확정 → `config/categories.json`
3. fetch 스크립트 + `data/genrank.json` 생성
4. `lib/score.js` + 테스트
5. 화면(랜딩 → 테스트 → 결과 → 유형 페이지), 디자인 다듬기
6. SEO(메타, sitemap, OG), GitHub Actions, Vercel 배포
7. 예선 체크리스트 전부 확인 후 시연 영상 촬영
