# 어느 AI에게 물어볼까

**AI가 고른 동네 카페를, 어느 AI가 골랐는지 가린 채 다녀와서 점수 매기는 블라인드 투어.** 낯선 동네에서 카페를 찾는 사람이 씁니다. AI 6곳이 한 곳씩 고른 카페를 가·나·다로만 보고 다녀와 "또 갈래요 / 괜찮았어요 / 아쉬웠어요"를 누르면, 그 동네에서 내 입맛에 맞는 AI가 드러나고 그 AI에게 바로 물어볼 수 있습니다.

- 배포 주소: **https://which-ai-to-ask.vercel.app** (첫 화면이 바로 투어, 13개 동네)
- 시연 영상: **https://www.youtube.com/watch?v=MD160okdQEU** (7분 54초, 실제 배포 사이트 녹화. 녹화 뒤 이름만 다른 같은 상호를 합쳐서, 영상 속 "1,176곳 중 82%"는 지금 "1,107곳 중 80%"입니다)
- 데이터: [GenRank.com](https://www.genrank.com/ko-kr) API v2 `GET /runs`, `/models`, `/categories/{key}/matrix`, `/categories/{key}/graph`, `/questions/places-cafes--{지역}/results` ([전체 표](#호출하는-genrankcom-api), 호출 코드 [`scripts/fetch-genrank.mjs`](scripts/fetch-genrank.mjs))
- 갱신: 매주 월요일 12:00 KST, GitHub Actions `cron: '0 3 * * 1'` ([`.github/workflows/update-data.yml`](.github/workflows/update-data.yml)) → `data/` 커밋 → 자동 재배포. 지금 화면은 2026년 12월 20일 주 측정
- GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작 (1인) · MIT 라이선스

## 이번 주 데이터에서 찾은 것

13개 동네의 "○○ 카페 추천해 줘" 답변(최근 4주)을 합쳐 이 서비스가 계산했습니다 ([`lib/tour.js` 101행](lib/tour.js#L101) `regionalFacts`, 화면은 홈과 [/tour](https://which-ai-to-ask.vercel.app/tour/)).

- **AI 6곳이 모두 부른 카페는 1,107곳 중 3곳뿐**: 신촌 [파이홀](https://www.genrank.com/ko-kr/e/%ED%8C%8C%EC%9D%B4%ED%99%80-seoul-seodaemun), 서면 [블랙업커피](https://www.genrank.com/ko-kr/e/%EB%B8%94%EB%9E%99%EC%97%85%EC%BB%A4%ED%94%BC-%EC%84%9C%EB%A9%B4%EB%B3%B8%EC%A0%90-busan-seomyeon), 둔산 [프랭크커핀바](https://www.genrank.com/ko-kr/e/%ED%94%84%EB%9E%AD%ED%81%AC%EC%BB%A4%ED%95%80%EB%B0%94-%EB%8C%80%EC%A0%84%EB%91%94%EC%82%B0%EC%A0%90-daejeon-dunsan). 884곳(80%)은 한 AI만 불렀습니다
- **같은 네이버인데 AI 브리핑과 AI탭이 함께 부른 카페는 6%** (491곳 중 30곳)
- **종로와 송파에서는 AI 6곳이 가장 자주 부른 카페가 전부 달랐습니다** ([종로 질문](https://www.genrank.com/ko-kr/q/places-cafes--seoul-jongno), [송파 질문](https://www.genrank.com/ko-kr/q/places-cafes--seoul-songpa))
- **ChatGPT는 카페 추천 답 32번에서 스타벅스를 한 번도 꺼내지 않았습니다.** 다른 AI 5곳은 5~10번 꺼냈습니다 ([카페 카테고리](https://www.genrank.com/ko-kr/c/places-cafes), [/findings](https://which-ai-to-ask.vercel.app/findings/))

어느 AI에게 묻느냐가 듣게 될 가게를 거의 정합니다. 그래서 순위를 보여 주는 대신, 직접 다녀와서 가려내게 했습니다.

> AI 답변에 자주 등장하는 정도를 비교한 것이며, 품질이나 판매 순위가 아닙니다. 비중·점수는 GenRank.com 공개 데이터로 이 서비스가 직접 계산한 값으로, GenRank.com의 공식 지표가 아닙니다.

## 어디서 확인하나

| 항목 | 내용과 코드 위치 |
|---|---|
| 느린 응답 | 지도 응답이 6초를 넘으면 "지도 서버가 붐벼서 평소보다 오래 걸려요" ([`app/near/NearClient.jsx` 89행](app/near/NearClient.jsx#L89)) |
| API 오류 | "지도 데이터를 불러오지 못했어요" + 다시 시도 (92행), GenRank.com 갱신 실패는 모든 페이지 위에 "주간 갱신에 실패했어요" ([`lib/freshness.js`](lib/freshness.js)) |
| 빈 결과 | "반경 500m 안에 … 없어요" + 1000m로 넓히기 (101행), "15km 안에 투어 동네가 없어요" ([`components/HomeTour.jsx` 46행](components/HomeTour.jsx#L46)) |
| 휴대폰 화면 | 360·390px에서 가로 넘침 0. 버튼 높이 44px 이상, 점수 버튼 3칸 한 줄, "열어 보기"는 화면 아래 고정 ([스타일 코드](#휴대폰-화면과-스타일-코드)) |
| 페이지별 제목·설명·공유 그림 | `generateMetadata`로 페이지마다 다르게: [`app/tour/[spot]`](app/tour/%5Bspot%5D/page.jsx#L25), [`app/near/[spot]`](app/near/%5Bspot%5D/page.jsx#L31), [`app/b/[key]`](app/b/%5Bkey%5D/page.jsx#L28), [`app/c/[key]`](app/c/%5Bkey%5D/page.jsx#L22), [`app/ai/[key]`](app/ai/%5Bkey%5D/page.jsx#L30). 공유 그림 325장, sitemap 327개 |
| GenRank.com 링크 | 카페·브랜드·카테고리·질문마다 바로 옆에. 배포 HTML 331쪽에 2,177개 |
| API 키 비공개 | 브라우저는 GenRank.com을 부르지 않음. 키는 `.env.local`과 GitHub Secrets에만, CI가 빌드 결과에서 `grk_` 검사 |

![휴대폰 화면: 첫 화면에서 동네 고르기, 이름표 가린 카페에 점수 매기기, 어느 AI였는지 열어 보기, 이 동네에서 물어볼 AI](docs/screenshots/01-tour-phones.png)

## 실행 방법

Node.js 22 이상. API 키 없이 저장된 `data/`로 바로 돌아갑니다.

```bash
git clone https://github.com/alaldd564/which-ai-to-ask && cd which-ai-to-ask
npm install
npm run dev          # http://localhost:3000  (투어: /tour/, 내 주변: /near/, 답 점검: /check/)
npm test             # 단위 테스트 92개
npm run build        # 정적 사이트 → out/
```

GenRank.com 데이터를 새로 받을 때만 키가 필요합니다 (`.env.local`은 gitignore, 저장소에 키 없음):

```bash
cp .env.example .env.local   # GENRANK_API_KEY 입력
npm run fetch                # GenRank.com API 67회 호출(2.5초 간격) → data/raw/*.json 원본 + data/genrank.json
```

## 무엇이 새로운가: AI 블라인드 카페 투어 ([/tour](https://which-ai-to-ask.vercel.app/tour/))

1. **동네 고르기**: 첫 화면에서 동네를 누르거나 "내 위치로"를 누르면 그 동네의 카페 6곳이 바로 바뀝니다 ([`components/HomeTour.jsx`](components/HomeTour.jsx))
2. **이름표 가린 카페 6곳**: GenRank.com 지역 질문(예: "종로 카페 추천해 줘")에서 AI마다 **그 AI만 부른 가게 중 가장 자주 부른 곳**을 한 곳씩, 겹치지 않게 고르고 순서를 섞어 가·나·다…로만 보여 줍니다 ([`lib/tour.js` 39행](lib/tour.js#L39) `buildTour`). 각 카페는 카카오맵 검색으로 연결
3. **다녀와서 점수**: "또 갈래요 / 괜찮았어요 / 아쉬웠어요". 점수는 이 기기와 공유 주소(`?r=301203`)에만 남습니다
4. **어느 AI였는지 열기**: 두 곳 이상 다녀오면 AI별 평균 점수로 **이 동네에서 내 입맛에 맞는 AI**를 알려 주고 ([`lib/tour.js` 70행](lib/tour.js#L70) `tourResult`), 각 카페를 고른 AI와 "4번 중 4번 부름", GenRank.com 가게 페이지를 공개합니다
5. **다음 행동**: 그 AI에게 "종로 카페 추천해 줘"를 바로 묻기(질문 복사 + 새 탭), 결과 공유, 매주 월요일 새 측정 캘린더 알림(.ics)

| | 흔한 형식 (AI 추천 점검·순위 대시보드·AI끼리 비교·취향 궁합) | 이 서비스의 투어 |
|---|---|---|
| 결과를 정하는 것 | 브랜드·가게 이름이나 취향 문답 | **내가 실제로 다녀온 가게에 매긴 점수** (블라인드) |
| 쓰는 사람과 순간 | 브랜드 담당자가 순위를 볼 때 | 낯선 동네에서 카페를 찾는 손님이, 다녀온 뒤 |
| 데이터 | GenRank.com 순위를 다시 보여 줌 | GenRank.com 지역 질문 × 휴대폰 위치 × 카카오맵 × 내 방문 기록 |
| 같은 사람이 받는 결과 | 같은 취향이면 같은 결과 | 동네마다, 다녀온 곳마다 다른 결과 (같은 사람도 종로와 성수에서 다름) |

## 빈 결과·느린 응답·오류를 화면에서 알림

![빈 결과, 느린 응답, 지도 서버 오류, 위치 거부, 답 점검 빈 입력·인식 실패, 투어 잘못된 공유 주소·한 곳만 다녀옴 화면](docs/screenshots/states.png)

| 상황 | 화면 문구 | 코드 |
|---|---|---|
| 느린 응답 (지도 API 6초 초과) | "지도 서버가 붐벼서 평소보다 오래 걸려요. 서버마다 20초까지 기다린 뒤 다른 서버로" | [`app/near/NearClient.jsx` 89행](app/near/NearClient.jsx#L89) (기준 9행) |
| API 오류 (지도 서버 4곳 모두 실패) | "지도 데이터를 불러오지 못했어요" + 다시 시도 버튼 | [`app/near/NearClient.jsx` 92행](app/near/NearClient.jsx#L92) |
| 빈 결과 (반경 안 매장 0곳) | "반경 500m 안에 … 없어요" + 반경 1000m로 넓혀 보기 | [`app/near/NearClient.jsx` 101행](app/near/NearClient.jsx#L101) |
| 위치 권한 거부·실패 | "위치 권한이 꺼져 있어요…" / 투어 "위치 권한을 허용하지 않아서…" | [`app/near/NearClient.jsx` 85행](app/near/NearClient.jsx#L85), [`components/TourFinder.jsx` 30행](components/TourFinder.jsx#L30) |
| 답 점검 빈 입력 / 아는 브랜드 0개 | "점검할 답이 비어 있어요" / "아는 브랜드 이름을 찾지 못했어요" | [`app/check/CheckClient.jsx` 77행](app/check/CheckClient.jsx#L77), 78행 |
| 투어 잘못된 공유 주소 / 한 곳만 다녀옴 | "공유 주소의 점수를 읽지 못해서 처음부터" / "1곳 더 다녀오면 비교할 수 있어요" | [`components/TourClient.jsx` 27행](components/TourClient.jsx#L27), 99행 |
| GenRank.com 주간 갱신 실패·지연 | 모든 페이지 위 안내 "주간 갱신에 실패했어요 (503). 지난 측정을 보여 드려요", 지연 시 "○일째 갱신되지 않았어요" | [`lib/freshness.js`](lib/freshness.js), 실제 문구 [/status](https://which-ai-to-ask.vercel.app/status/) |
| 카테고리 데이터 없음, 아무 AI도 언급 안 한 브랜드, 잘린 공유 링크, 이미지 저장 실패, 화면 오류 | 각 화면에 안내 (근거 없는 추천은 내지 않음) | [`app/error.jsx`](app/error.jsx), [`test/freshness.test.mjs`](test/freshness.test.mjs) |

## 휴대폰 화면과 스타일 코드

![휴대폰 화면: 홈, 우리 동네 지도, 지금 있는 곳 결과, 받은 답 점검](docs/screenshots/00-phones.png)

모바일 우선으로 짰고, 360·390px에서 가로 넘침 0을 확인했습니다. 차가운 흰 종이(#f7f8fa)에 남색 잉크(#1b2030), AI마다 형광펜 색 하나, 제목은 Black Han Sans, 본문은 IBM Plex Sans KR. 실제 [`app/globals.css`](app/globals.css)에서 그대로 발췌:

```css
body { word-break: keep-all; overflow-wrap: anywhere; }                         /* 한국어 낱말 단위 줄바꿈 */
.choice { min-height: 3.5rem; }  .site-nav a, .btn-small { min-height: 2.75rem; }   /* 손가락 크기 44px 이상 */
@media (max-width: 26rem) { .site-nav .nav-cat { display: none; } }          /* 416px 이하 메뉴 줄이기 (211행) */
@media (min-width: 60rem) { .landing-hero { grid-template-columns: 1fr 1fr; } } /* 960px 이상만 두 단 (114행) */
.near-map { width: 100%; max-width: 380px; aspect-ratio: 1; }                 /* 지도는 화면 폭 정사각 SVG (536행) */
.tour-rate { display: grid; grid-template-columns: repeat(3, 1fr); }          /* 점수 버튼 3개를 한 줄에 (577행~) */
.tour-cta { position: sticky; bottom: 0; }                                      /* 엄지 닿는 곳에 "열어 보기" 고정 */
@media (min-width: 60rem) { .tour-stops { grid-template-columns: repeat(2, minmax(0, 1fr)); } } /* 960px부터 카페 두 줄 */
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; } }
```

## 페이지마다 다른 제목·설명·공유 그림

동적 페이지는 모두 `generateMetadata`로 그 페이지의 실제 데이터를 넣어 제목·설명·og:image를 만듭니다: 투어 [`app/tour/[spot]/page.jsx` 25행](app/tour/%5Bspot%5D/page.jsx#L25), 동네 [`app/near/[spot]/page.jsx` 31행](app/near/%5Bspot%5D/page.jsx#L31), 브랜드 [`app/b/[key]/page.jsx` 28행](app/b/%5Bkey%5D/page.jsx#L28), 카테고리 [`app/c/[key]/page.jsx` 22행](app/c/%5Bkey%5D/page.jsx#L22), AI [`app/ai/[key]/page.jsx` 30행](app/ai/%5Bkey%5D/page.jsx#L30). 공유 그림 325장은 [`app/og/[file]/route.jsx` 42행](app/og/%5Bfile%5D/route.jsx#L42)에서 빌드 때 페이지마다 그립니다. sitemap 327개 주소.

| 주소 | `<title>` | 공유 그림 |
|---|---|---|
| [/tour/gwanghwamun/](https://which-ai-to-ask.vercel.app/tour/gwanghwamun/) (동네 13곳) | 종로 카페 블라인드 투어: AI 6곳이 한 곳씩 고른 카페 | [tour-gwanghwamun.png](https://which-ai-to-ask.vercel.app/og/tour-gwanghwamun.png) |
| [/near/gwanghwamun/](https://which-ai-to-ask.vercel.app/near/gwanghwamun/) | 광화문역 카페, AI에게 물으면 몇 곳이 나올까 | [near-gwanghwamun.png](https://which-ai-to-ask.vercel.app/og/near-gwanghwamun.png) |
| [/b/0dcec988/](https://which-ai-to-ask.vercel.app/b/0dcec988/) (브랜드 261개) | 스타벅스를 좋아한다면 어느 AI에게 물어볼까 | [b-0dcec988.png](https://which-ai-to-ask.vercel.app/og/b-0dcec988.png) |
| [/c/places-cafes/](https://which-ai-to-ask.vercel.app/c/places-cafes/) (카테고리 26개) | 카페 추천, 어느 AI에게 물어볼까 | [c-places-cafes.png](https://which-ai-to-ask.vercel.app/og/c-places-cafes.png) |
| [/check/](https://which-ai-to-ask.vercel.app/check/) | 받은 AI 답 점검: 다른 AI라면 뭐라고 했을까 | [check.png](https://which-ai-to-ask.vercel.app/og/check.png) |

## GenRank.com 링크와 측정 주

데이터가 보이는 자리마다 바로 옆에 그 데이터의 GenRank.com 페이지가 붙습니다: 투어 결과의 카페마다 **가게 페이지**(`/ko-kr/e/…`), 투어·동네 화면 아래 **질문 페이지**(`/ko-kr/q/places-cafes--seoul-jongno`), 브랜드 줄마다 **브랜드 페이지**, 카테고리 제목 옆 **카테고리 페이지**(`/ko-kr/c/…`). 배포된 HTML 331쪽 전체에 GenRank.com 링크 2,177개. 모든 화면에 "2026년 12월 20일 주 측정"과 답변 기간(11월 29일~12월 20일)을 적고, 응답 원본은 [`data/raw/`](data/raw/)에 저장해 매주 월요일 [GitHub Actions](.github/workflows/update-data.yml)가 새 주로 다시 받습니다.

## 호출하는 GenRank.com API

모두 `GET https://www.genrank.com/api/v2…`, 헤더 `Authorization: Bearer $GENRANK_API_KEY`, 쿼리에 항상 `language=ko`. 호출 코드는 [`scripts/fetch-genrank.mjs` 40행 `get`](scripts/fetch-genrank.mjs#L40)입니다.

| 호출 (실제 경로와 파라미터) | 무엇에 쓰나 | 저장 위치 |
|---|---|---|
| `GET /api/v2/runs?language=ko` | 최신 측정 주차 확인 (화면의 "2026년 12월 20일 주 측정") | [`data/raw/runs.json`](data/raw/runs.json) |
| `GET /api/v2/models?language=ko` | 측정 AI 6곳의 키와 이름 | [`data/raw/models.json`](data/raw/models.json) |
| `GET /api/v2/categories/{key}/matrix?language=ko&limit=10&pin={brandId}…` | **핵심.** AI별 브랜드 언급·시도 횟수 → 물어볼 AI, 퀴즈, 발견 | `data/raw/matrix-<key>.json` 26개 (예: [카페](data/raw/matrix-places-cafes.json)) |
| `GET /api/v2/categories/{key}/graph?language=ko&nodes=50&domains=15` | 한 답변에 함께 나온 브랜드, AI 답변이 출처로 든 사이트 | `data/raw/graph-<key>.json` 26개 (예: [카페](data/raw/graph-places-cafes.json)) |
| `GET /api/v2/questions/places-cafes--{지역}/results?language=ko` (13곳: seoul-jongno, seoul-seodaemun, busan-seomyeon, jeju …) | **동네 질문 "○○ 카페 추천해 줘"**: AI별 최근 4주 가게 언급(`cells_4w`) → 내 주변 지도의 "AI가 부른 가게", 80% 발견 | `data/raw/question-cafes-<동네>.json` 13개 (예: [신촌](data/raw/question-cafes-sinchon.json)), 가공본 `data/genrank.json`의 `regional` |
| `GET /api/v2/categories?language=ko` | 카테고리 고르기용 (`config/categories.json`이 비었을 때만) | `data/raw/_explore/` (전체 목록 재배포 금지 규정 때문에 저장소에 올리지 않음) |

한 번 갱신에 67회(runs 1 + models 1 + 26 × matrix·graph + 동네 질문 13), 호출 사이 2.5초. 429·503은 `Retry-After`만큼 기다렸다 재시도하고, 하나라도 실패하면 기존 데이터를 덮어쓰지 않습니다. 가공 결과는 [`data/genrank.json`](data/genrank.json), 실행 결과는 [`data/status.json`](data/status.json).

**새 주차 자동 갱신** ([`.github/workflows/update-data.yml`](.github/workflows/update-data.yml))

```yaml
on:
  schedule:
    - cron: '0 3 * * 1'   # 매주 월요일 03:00 UTC = 12:00 KST (GenRank 일요일 측정 이후)
  workflow_dispatch:
```

받은 데이터가 바뀌었으면 `chore/BE/Batch/weekly-data-update-<주차>` 브랜치 → 테스트·빌드 → PR 병합 → Vercel 재배포. 최근 실행: [2026-12-21 수동 실행, 54/54 성공](https://github.com/alaldd564/which-ai-to-ask/actions/runs/50761391897).

## AI 눈으로 본 우리 동네 ([/near](https://which-ai-to-ask.vercel.app/near/))

"지금 있는 곳으로 보기"를 누르면 휴대폰 위치 반경 500m의 카페·은행을 OpenStreetMap에서 받아, GenRank.com의 AI별 언급 수와 겹칩니다.

1. 지도 위 매장마다 브랜드를 찾고 (지도 이름과 GenRank.com 이름이 다른 곳은 별칭으로 맞춤: 메가MGC커피 → 메가커피, 국민은행 → KB국민은행)
2. AI마다 **단골 브랜드**(그 AI가 카페 답에서 가장 자주 꺼낸 3위까지)의 매장을 그 AI의 형광펜 색으로 칠하고
3. 그 동네의 GenRank.com 지역 질문(예: "신촌 카페 추천해 줘")에서 **AI마다 실제로 이름을 부른 가게**를 지도 매장과 맞춰 마름모로 찍고, AI별로 부른 가게 수·혼자만 부른 가게·여기서 거리를 보여 주고
4. AI 버튼을 누르면 지도가 그 AI의 눈으로 바뀌며, **단골 매장 수**, 가장 가까운 매장까지 거리(카카오맵으로 열기), 그 AI에게 바로 묻기 버튼, 단골 10개 브랜드 밖의 동네 가게를 보여 줍니다

**발견 (13개 동네 미리 받아 둔 지도 × 2026년 12월 20일 주 측정):** 카페 499곳 가운데 AI 답에 자주 나오는 10개 브랜드의 매장은 105곳, 나머지 394곳은 동네 가게입니다. AI마다 단골 브랜드 매장은 **네이버 AI탭 90곳, Claude 87곳, 구글 AI 개요·네이버 AI 브리핑 29곳, ChatGPT 26곳, Gemini 19곳**. 광화문역 반경 500m에서는 Claude 기준 20곳, Gemini 기준 3곳입니다. Claude와 네이버 AI탭의 단골에는 매장이 많은 스타벅스가 있고, ChatGPT는 스타벅스를 한 번도 꺼내지 않았기 때문입니다.
같은 골목도 어느 AI에게 묻느냐에 따라 "보이는" 매장이 4배 넘게 차이 납니다. 지도와 측정 데이터를 겹쳐야만 보이는 사실이라, 이 서비스에서 처음 계산한 값입니다.

미리 받아 둔 동네 13곳은 각자 주소와 공유 그림이 있습니다: [강남역](https://which-ai-to-ask.vercel.app/near/gangnam/) · [홍대입구역](https://which-ai-to-ask.vercel.app/near/hongdae/) · [성수역](https://which-ai-to-ask.vercel.app/near/seongsu/) · [여의도역](https://which-ai-to-ask.vercel.app/near/yeouido/) · [광화문역](https://which-ai-to-ask.vercel.app/near/gwanghwamun/) · [잠실역](https://which-ai-to-ask.vercel.app/near/jamsil/) · [신촌역](https://which-ai-to-ask.vercel.app/near/sinchon/) · [판교역](https://which-ai-to-ask.vercel.app/near/pangyo/) · [서면역](https://which-ai-to-ask.vercel.app/near/seomyeon/) · [동성로](https://which-ai-to-ask.vercel.app/near/dongseongro/) · [대전 시청역](https://which-ai-to-ask.vercel.app/near/daejeon-city-hall/) · [금남로4가역](https://which-ai-to-ask.vercel.app/near/geumnamro/) · [제주시청](https://which-ai-to-ask.vercel.app/near/jeju-city-hall/)

| 단계 | 코드 |
|---|---|
| 지도 받기 (서버 4곳 돌아가며, 20초 제한) | [`app/near/NearClient.jsx` 12행 `fetchPlaces`](app/near/NearClient.jsx#L12), 위치 권한 [62행](app/near/NearClient.jsx#L62) |
| 매장 × GenRank.com 겹치기 | [`lib/near.js` 105행 `buildNear`](lib/near.js#L105), 단골 브랜드(3위 동점 포함) [133행](lib/near.js#L133), 지도 별칭 [22행](lib/near.js#L22), 13개 동네 합계 [160행 `nearSummary`](lib/near.js#L160) |
| 동네 질문 가공 (AI별 4주 언급, 6개 AI 밖 표면 제외) | [`lib/genrank-transform.mjs` 171행 `buildRegional`](lib/genrank-transform.mjs#L171), 수집 [`scripts/fetch-genrank.mjs` 127행](scripts/fetch-genrank.mjs#L127) |
| 동네 질문 × 지도 매장 (브랜드 이름만 있는 매장은 안 맞춤) | [`lib/near.js` 168행 `regionalNear`](lib/near.js#L168), 13개 동네 합계 [195행 `regionalSummary`](lib/near.js#L195), 화면 [`components/NearResult.jsx` 48행](components/NearResult.jsx#L48) |
| 매주 알림 (캘린더 .ics, 매주 월요일 12:30) | [`components/WeeklyReminder.jsx` 10행](components/WeeklyReminder.jsx#L10) |
| 지도 그림 (SVG, 지도 타일 없이) | [`components/NearResult.jsx` 13행 `NearMap`](components/NearResult.jsx#L13) |
| 미리 받아 둔 동네 | [`scripts/fetch-osm.mjs`](scripts/fetch-osm.mjs) → [`data/osm-spots.json`](data/osm-spots.json) |
| 테스트 | [`test/near.test.mjs`](test/near.test.mjs) (지도 응답 파싱·중복 제거, 별칭, AI별 단골 매장 수, 빈 동네, 합계) |

위치는 소수 넷째 자리(약 10m)로 줄여 지도 서버에 반경 질의를 보낼 때만 쓰고, 이 서비스는 저장하지 않습니다.

## 받은 AI 답 점검 ([/check](https://which-ai-to-ask.vercel.app/check/))

순위표나 AI 비교표를 보여 주는 대신, **사람이 실제로 AI에게 받은 답**을 입력으로 받습니다.

| 순간 | 할 일 | 이 서비스가 하는 일 |
|---|---|---|
| 동네에서 | "지금 있는 곳으로 보기" ([/near](https://which-ai-to-ask.vercel.app/near/)) | 반경 500m 실제 매장 지도에서 AI마다 단골 브랜드 매장을 칠하고, 가장 가까운 곳과 그 AI로 묻기 |
| 묻기 전 | 좋아하는 브랜드 하나 누르기 | 그 취향을 가장 자주 꺼내는 AI를 알려 주고, 그 AI로 질문을 넘김 (복사 + 새 탭) |
| **물은 뒤** | **받은 답 붙여 넣기** ([/check](https://which-ai-to-ask.vercel.app/check/)) | 답에서 브랜드를 찾아 **어느 AI의 평소 답과 닮았는지**, 다른 AI들이 자주 꺼내는데 **빠진 이름**, 빠진 이름까지 보려면 **두 번째로 물어볼 AI**를 알려 주고 그 AI로 질문을 넘김 |
| 다음 주 | 다시 열기 | 새 측정이 나오면 "물어볼 AI가 바뀐 곳"을 알림 |

예: ChatGPT에게 "카페 추천해 줘"라고 물어 스타벅스, 투썸플레이스, 이디야를 받았다면 → 평소 **네이버 AI탭** 답과 닮은 조합이고, 다른 AI들이 자주 꺼내는 **컴포즈커피(57번), 빽다방, 메가커피**가 빠졌으니 두 번째 의견은 **네이버 AI 브리핑**에게. (이 예시 문장은 서비스가 쓴 것이고, 결과는 [/check](https://which-ai-to-ask.vercel.app/check/) 첫 화면에 정적으로 들어 있습니다.)
붙여 넣은 글은 브라우저 안에서만 읽고 어디에도 보내지 않습니다.

## 디자인 결정

"형광펜으로 AI마다 다른 답에 줄을 긋는다"는 한 가지 콘셉트로 정했습니다. 흔한 AI 서비스 모양(보라·파랑 그라데이션, 이모지 아이콘, 한쪽에 색 띠를 두른 카드, 유리 효과, 숫자 상자 격자)은 쓰지 않았습니다. 위 휴대폰 화면 4장이 실제 배포 화면(390px)입니다.

- **색**: 차가운 흰 종이 `#f7f8fa` 위에 남색 잉크 `#1b2030`. AI 6곳은 형광펜 6색으로 구분해 막대·강조·버튼 점에 같은 색을 씁니다 — ChatGPT `#6fe3b4`, Claude `#ffb472`, Gemini `#aebbff`, 구글 AI 개요 `#ffe14d`, 네이버 AI 브리핑 `#bdf26b`, 네이버 AI탭 `#ffa3d1` ([`app/globals.css`](app/globals.css))
- **글꼴**: 제목은 Black Han Sans(굵은 한글 간판체), 본문은 IBM Plex Sans KR. 한국어 줄바꿈은 `word-break: keep-all` ([35행](app/globals.css#L35))
- **휴대폰 우선**: 본문 폭 30rem 한 단, 선택지는 손가락으로 누르기 쉬운 큰 줄(높이 3.5rem, [`app/globals.css` 140행](app/globals.css#L140)), 버튼·메뉴는 최소 2.6~2.75rem, 416px 이하에서는 메뉴 간격을 줄이고 한 항목을 숨김([211행](app/globals.css#L211)), 960px 이상에서만 홈이 두 단([114행](app/globals.css#L114)). 지도는 정사각 SVG라 화면 폭에 맞춰 줄어듭니다([523행~](app/globals.css#L523))
- **정보 순서**: 모든 결과 화면이 같은 순서 — 답(○○에게 물어보세요 / 평소 ○○ 답과 닮았어요) → 근거(AI별 비중 막대와 횟수) → 할 일(그 AI에서 묻기 / 두 번째 의견) → 출처(GenRank.com 링크·측정 주)
- **지도**: 지도 타일 대신 반경 원과 점만 그린 SVG. AI 버튼을 누르면 그 AI의 단골 매장만 형광펜 색으로 차고, 꺼낸 적만 있는 브랜드는 테두리, 동네 가게는 회색 점. 색 말고도 크기·채움으로 구분
- **확인**: 홈·내 주변·동네 13곳·카테고리·브랜드·점검·발견·상태 페이지를 360px·390px에서 열어 가로 넘침 0, 콘솔 오류 0을 확인 (agent-browser). 서버와 브라우저의 소수 끝자리 차이로 생긴 hydration 경고도 좌표를 소수 첫째 자리로 맞춰 없앰
- **접근성**: 키보드 포커스 표시, `prefers-reduced-motion` 존중([286행](app/globals.css#L286)), 막대마다 숫자를 함께 표시해 색에만 의존하지 않음



## 이번 주 발견: GenRank.com 순위표만 봐서는 모르는 것

- **ChatGPT는 카페 추천 답 32번에서 스타벅스를 한 번도 꺼내지 않았습니다.** 같은 질문에 다른 AI 5곳은 5~10번씩 꺼냈습니다. ([근거](https://which-ai-to-ask.vercel.app/findings/#blind), [GenRank.com 카페](https://www.genrank.com/ko-kr/c/places-cafes))
- 이렇게 **다른 AI들은 꺼내는데 혼자만 빠뜨리는 이름**이 네이버 AI탭 9개, ChatGPT 6개, 네이버 AI 브리핑 4개 있습니다 (26개 카테고리 보기 브랜드 기준). AI 한 곳에만 물으면 놓치는 이름이 생기는 이유이고, [받은 답 점검](https://which-ai-to-ask.vercel.app/check/)이 필요한 이유입니다.
- 26개 카테고리 중 24곳에서 AI마다 1위 브랜드가 다르고, 모바일 게임은 6곳이 1위를 6가지로 꼽았습니다. 지니뮤직은 Claude가 24번 중 19번 꺼냈지만 ChatGPT는 0번. ([이번 주 발견 전체](https://which-ai-to-ask.vercel.app/findings/))

모든 문장은 매주 새 데이터로 다시 계산됩니다 ([`lib/findings.js` 64행 `blindSpots`](lib/findings.js#L64)).

## 누가, 언제 여나

AI에게 일상 추천을 물어보기 **직전**, 어느 AI 앱을 열지 정하는 순간에 씁니다. 홈 아래쪽 "[이럴 때 열어 보세요](https://which-ai-to-ask.vercel.app/#moments-title)"에 그대로 있습니다 (결과는 매주 데이터로 다시 계산).

| 사람과 순간 | AI에게 하려는 질문 | 이 서비스의 답 (2026년 12월 20일 주) |
|---|---|---|
| 밤 11시, 편의점 가기 전 자취생 | "야식 라면 뭐 먹지?" | 평소 신라면파라면 [**네이버 AI탭**](https://which-ai-to-ask.vercel.app/b/2513eb23/)에게: 네이버 AI탭 답변의 라면 언급 중 24%가 신라면, 6개 AI 평균의 1.7배 |
| 올리브영 가기 전날 밤, 선크림이 떨어진 사람 | "순한 선크림 추천해 줘" | 구달 어성초를 써 왔다면 [**Gemini**](https://which-ai-to-ask.vercel.app/b/50a882bc/)에게: 23%, 평균의 1.7배 |
| 연차 이틀 붙여 쓸 곳을 찾는 직장인 | "이번 휴가 어디 갈까?" | 제주가 늘 끌린다면 [**ChatGPT**](https://which-ai-to-ask.vercel.app/b/3ac3ce7a/)에게: 17%, 평균의 1.7배 |

답 옆 **묻기** 버튼을 누르면 그 질문을 복사하고 그 AI를 새 탭으로 엽니다. 매주 월요일 측정이 바뀌면 [내 길잡이](https://which-ai-to-ask.vercel.app/me/)가 "물어볼 AI가 바뀐 곳"을 알려 주므로, 다음 질문 전에 다시 엽니다.

## 심사 조건별 확인 위치

| 조건 | 배포 화면에서 | 코드에서 |
|---|---|---|
| 핵심 결과를 GenRank.com API로 만든다 | 아무 카테고리, 예: [/c/products-food-instant](https://which-ai-to-ask.vercel.app/c/products-food-instant/) | 수집 [`scripts/fetch-genrank.mjs`](scripts/fetch-genrank.mjs) → 원본 [`data/raw/`](data/raw) → 가공 [`data/genrank.json`](data/genrank.json) → 계산 [`lib/guide.js` 62행 `categoryGuide`](lib/guide.js#L62) |
| 고른 브랜드에 따라 결과가 달라진다 | 라면에서 신라면 → "네이버 AI탭", 불닭볶음면 → "ChatGPT", 짜파게티 → "Claude". 카테고리 페이지마다 **"브랜드별로 물어볼 AI"** 목록에 모든 브랜드의 결과와 묻기 링크가 미리 들어 있어, 누르지 않아도 첫 HTML에서 보입니다 (예: [/c/products-food-instant](https://which-ai-to-ask.vercel.app/c/products-food-instant/)) | 정적 생성 [`app/c/%5Bkey%5D/page.jsx`](app/c/%5Bkey%5D/page.jsx) (`categoryGuide`를 빌드 때 브랜드마다 실행), 계산 [`lib/guide.js` 62행](lib/guide.js#L62), 테스트 [`test/guide.test.mjs`](test/guide.test.mjs) |
| 결과를 보고 바로 할 일을 화면에서 잇는다 (AI에게 질문 넘기기) | 답 아래 **"○○에서 묻기"** 버튼: 질문 복사 + 그 AI를 새 탭으로 열기, 나머지 5개 AI 버튼 ([스크린샷](docs/screenshots/07-ask.png)) | 링크 생성 [`lib/ask.js` 34행 `askLink`](lib/ask.js#L34) (`chatgpt.com/?q=`, `claude.ai/new?q=`, `google.com/search?q=`, `search.naver.com/search.naver?query=`), 버튼 [`components/AskAI.jsx`](components/AskAI.jsx), 테스트 [`test/ask.test.mjs`](test/ask.test.mjs) |
| 쓰는 사람과 여는 순간 | 홈 "이럴 때 열어 보세요": 밤 11시 편의점 가기 전 자취생(신라면 → 네이버 AI탭), 올리브영 가기 전날 밤(구달 어성초 → Gemini), 연차 휴가지를 찾는 직장인(제주 → ChatGPT) | [`lib/moments.js`](lib/moments.js), 테스트 [`test/moments.test.mjs`](test/moments.test.mjs) |
| 다시 찾아올 이유 | **매주 월요일 12:30 캘린더 알림**(.ics, /near·동네·/me), 새 측정 주가 반영되면 [/me](https://which-ai-to-ask.vercel.app/me/)에서 "물어볼 AI가 바뀐 곳 N개" | [`lib/changes.js`](lib/changes.js), 테스트 [`test/changes.test.mjs`](test/changes.test.mjs) |
| 데이터에서 찾은 사실과 근거 | [/findings](https://which-ai-to-ask.vercel.app/findings/) 맨 앞: **"ChatGPT는 카페 추천 답 32번에서 스타벅스를 한 번도 꺼내지 않았어요"** (다른 AI 5곳은 5~10번), 혼자만 빠뜨리는 이름 AI별 개수. 홈 "이번 주 발견" 미리보기에도 | [`lib/findings.js` 64행 `blindSpots`](lib/findings.js#L64), [163행 `buildFindings`](lib/findings.js#L163), 테스트 [`test/blind.test.mjs`](test/blind.test.mjs), [`test/findings.test.mjs`](test/findings.test.mjs) |
| **GenRank.com 데이터 + 지도 + 기기 위치** | [/near](https://which-ai-to-ask.vercel.app/near/) "지금 있는 곳으로 보기": 휴대폰 위치 → OpenStreetMap 반경 500m 카페·은행 → GenRank.com AI별 언급과 겹쳐 AI마다 단골 매장 수·지도·가장 가까운 매장(카카오맵)·그 AI로 묻기. 13개 동네는 [미리 만든 페이지](https://which-ai-to-ask.vercel.app/near/gwanghwamun/) | [`lib/near.js` 105행](lib/near.js#L105), [`app/near/NearClient.jsx`](app/near/NearClient.jsx#L62), [`components/NearResult.jsx`](components/NearResult.jsx), 테스트 [`test/near.test.mjs`](test/near.test.mjs) |
| **이 서비스에서만 나오는 사실** | "○○ 카페 추천해 줘"에 AI 6곳이 부른 카페 1,107곳 중 **80%는 한 AI만 불렀다** (13개 동네). 카페 499곳 중 AI 단골 브랜드 매장: 네이버 AI탭 90곳 vs Gemini 19곳. 홈·/tour·/near·동네 페이지마다 | [`lib/near.js` 195행 `regionalSummary`](lib/near.js#L195), [`nearSummary`](lib/near.js) |
| **새 형식: 받은 AI 답 점검 + 업무 흐름** | [/check](https://which-ai-to-ask.vercel.app/check/): AI에게 받은 답을 붙여 넣으면(클립보드 붙여넣기 버튼) 닮은 AI, 빠진 이름, 두 번째로 물어볼 AI → 그 AI로 질문 넘기기. 첫 HTML에 예시 결과가 정적으로 들어 있음 | 계산 [`lib/check.js` 76행 `checkAnswer`](lib/check.js#L76), 브랜드 찾기 [39행](lib/check.js#L39), 화면 [`app/check/CheckClient.jsx`](app/check/CheckClient.jsx), [`components/CheckResult.jsx`](components/CheckResult.jsx), 테스트 [`test/check.test.mjs`](test/check.test.mjs) |
| GenRank.com 데이터 + 게임 | [/play](https://which-ai-to-ask.vercel.app/play/) 주간 퀴즈 "이 답은 어느 AI가 했을까?": 측정 주차를 씨앗으로 매주 새 5문제, 정답마다 언급 횟수 근거와 GenRank.com 링크, 결과를 🟩🟥 칸으로 공유 ([스크린샷](docs/screenshots/09-play.png)) | 문제 생성 [`lib/quiz.js`](lib/quiz.js) (동점·근소한 차이·표본 적은 문제는 내지 않음), 화면 [`app/play/PlayClient.jsx`](app/play/PlayClient.jsx), 테스트 [`test/quiz.test.mjs`](test/quiz.test.mjs) |
| GenRank.com 데이터의 새 쓰임: 출처와 함께 나온 이름 | 카테고리마다 **"AI 답변이 근거로 든 사이트"** (예: [선크림](https://which-ai-to-ask.vercel.app/c/products-beauty-suncare/)은 glowpick.com 185번, oliveyoung.co.kr 91번), 브랜드를 고르면 **"AI 답변에서 함께 자주 나온 이름"** (스타벅스 → 투썸플레이스 30번, 컴포즈커피 22번), [/findings](https://which-ai-to-ask.vercel.app/findings/#sources) "AI 답의 출처도 카테고리마다 달라요" (26곳 중 16곳은 네이버 블로그, 선크림·영양제·스킨케어는 리뷰 앱) | `/graph` 수집 [`scripts/fetch-genrank.mjs`](scripts/fetch-genrank.mjs) → 가공 [`lib/genrank-transform.mjs` `buildGraph`](lib/genrank-transform.mjs) → 요약 [`lib/sources.js`](lib/sources.js), 테스트 [`test/sources.test.mjs`](test/sources.test.mjs), [`test/genrank-transform.test.mjs`](test/genrank-transform.test.mjs) |
| **빈 결과·API 오류를 화면에 알린다** | [/status](https://which-ai-to-ask.vercel.app/status/) **데이터 상태 페이지**: 마지막 수집 결과와, 갱신 실패(503·한도 초과)·지연 때 모든 페이지 위에 뜨는 **실제 안내 문구**를 같은 코드로 만든 미리보기(첫 HTML에 있음). 빈 결과는 바로 열어 볼 수 있는 링크: [아는 브랜드가 없는 답](https://which-ai-to-ask.vercel.app/check/?q=그냥%20집%20근처%20아무%20데나), [빈 답](https://which-ai-to-ask.vercel.app/check/?q=), [잘린 공유 링크](https://which-ai-to-ask.vercel.app/me/?s=broken-link), [없는 주소](https://which-ai-to-ask.vercel.app/b/zzzzzzzz/). 모든 페이지 아래 "데이터 상태: 정상 · 마지막 수집 성공" 줄 | 상태 페이지 [`app/status/page.jsx`](app/status/page.jsx), 판단 [`lib/freshness.js`](lib/freshness.js#L48), 표시 [`components/DataNotice.jsx`](components/DataNotice.jsx), 하단 줄 [`components/SourceNote.jsx`](components/SourceNote.jsx), 빈 답 처리 [`app/check/CheckClient.jsx`](app/check/CheckClient.jsx), 실패 기록 [`scripts/fetch-genrank.mjs`](scripts/fetch-genrank.mjs#L149) |
| **느린 응답을 화면에 알린다** | [/near](https://which-ai-to-ask.vercel.app/near/)는 화면에서 바깥 지도 서버를 기다립니다: 불러오는 중 안내 → 6초가 넘으면 **"지도 서버가 붐벼서 평소보다 오래 걸려요"** → 서버마다 20초 제한, 4곳 돌아가며 시도 → 모두 실패하면 **"지도 데이터를 불러오지 못했어요"**와 다시 시도 버튼. 같은 문구를 [/status](https://which-ai-to-ask.vercel.app/status/#slow-title)에 그려 둠. GenRank.com 데이터는 미리 받아 둔 정적 페이지라 기다리지 않음. 카드 이미지 저장은 12초 제한 | 느림 [`app/near/NearClient.jsx` 89행](app/near/NearClient.jsx#L89), 실패 [94행](app/near/NearClient.jsx#L94), 빈 반경 [103행](app/near/NearClient.jsx#L103), [`app/me/MeClient.jsx` 84행](app/me/MeClient.jsx#L84) |
| 브랜드·카테고리마다 따로 열리는 주소 | 브랜드 261개마다 [/b/…](https://which-ai-to-ask.vercel.app/b/0dcec988/) (예: 스타벅스 → "네이버 AI탭에게 물어보세요", AI별 비중·언급 횟수, 묻기 버튼, 함께 나온 이름, 같은 카테고리의 다른 브랜드, GenRank.com 브랜드·카테고리 링크). 카테고리 26개는 /c/…. 카테고리의 브랜드 목록, AI 프로필, 브랜드를 고른 뒤 답에서 연결 | [`app/b/%5Bkey%5D/page.jsx`](app/b/%5Bkey%5D/page.jsx), [`lib/brands.js`](lib/brands.js), 테스트 [`test/brands.test.mjs`](test/brands.test.mjs) |
| 페이지마다 제목·설명·공유 그림 | 브랜드 261 + 카테고리 26 + AI 6 + 동네 13 + 홈·내 주변·받은 답 점검·빠른 시작·퀴즈·발견·데이터 상태·내 길잡이가 각각 다름. 아래 [표](#페이지마다-다른-제목설명공유-그림)에 실제 값 | 페이지별 `generateMetadata`: 브랜드 [`app/b/[key]/page.jsx` 28행](app/b/%5Bkey%5D/page.jsx#L28), 카테고리 [`app/c/[key]/page.jsx` 22행](app/c/%5Bkey%5D/page.jsx#L22), AI [`app/ai/[key]/page.jsx` 30행](app/ai/%5Bkey%5D/page.jsx#L30), 동네 [`app/near/[spot]/page.jsx` 30행](app/near/%5Bspot%5D/page.jsx#L30). 공유 그림 [`app/og/[file]/route.jsx`](app/og/%5Bfile%5D/route.jsx) |
| GenRank.com 링크·측정 주 | **배포 HTML 331쪽에 GenRank.com 링크 2,177개**(서로 다른 주소 542개: 카테고리 26개, 질문 13개, 브랜드·가게 502개 페이지 등). 첫 HTML에 바로 들어 있음: 홈 63개(질문 카드 머리 "카페 · GenRank.com 순위", 카페 예시의 브랜드 6개, 퀴즈 1번 문제 데이터, 발견 미리보기마다 "근거:", 카테고리 목록 줄마다 "GenRank", AI별 대표 브랜드), [카테고리](https://which-ai-to-ask.vercel.app/c/places-cafes/) 30개(제목 바로 아래 "데이터: GenRank.com 카페 및 베이커리 순위", 브랜드 줄마다, 출처 사이트, 비교표), 빠른 시작·퀴즈 질문마다 카테고리 링크. 측정 주는 모든 페이지에 "2026년 12월 20일 주 측정" | [`app/page.jsx`](app/page.jsx), [`app/c/%5Bkey%5D/page.jsx`](app/c/%5Bkey%5D/page.jsx), [`components/HomeQuick.jsx`](components/HomeQuick.jsx), [`components/SourceNote.jsx`](components/SourceNote.jsx) |
| 매주 갱신 | 매주 월요일 12:00 KST | [`.github/workflows/update-data.yml`](.github/workflows/update-data.yml), 실패해도 기존 데이터 유지 |
| README에 쓴 API 경로 | 위 [호출하는 GenRank.com API](#호출하는-genrankcom-api) 표: 실제 경로·파라미터·저장 파일 | [`scripts/fetch-genrank.mjs`](scripts/fetch-genrank.mjs) |
| API 키 비공개 | 브라우저는 API를 부르지 않음 | 키는 `.env.local`(gitignore)과 GitHub Secrets에만, CI가 매번 빌드 결과물에서 `grk_` 패턴 검사 ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) |
| 휴대폰 화면 | 맨 위 휴대폰 4장과 아래 [휴대폰 화면](#휴대폰-화면) 10장 (390×844, 실제 화면) | [디자인 결정](#디자인-결정), 휴대폰 CSS [`app/globals.css` 211행](app/globals.css#L211), [140행](app/globals.css#L140) |

## 휴대폰 화면 더 보기

390×844 휴대폰 크기로 찍은 실제 화면입니다 (2026년 12월 20일 주 측정 데이터). 01~06은 배포 사이트, 07~10은 같은 코드를 로컬에서 실행해 찍었습니다.

<table>
<tr>
<td width="33%" valign="top"><img src="docs/screenshots/01-home.png" alt="홈의 질문 카드에서 스타벅스를 누르자 네이버 AI탭에게 물어보라는 답과 바로 묻기 버튼이 나온 모습" width="260"><br><b>홈의 브랜드 카드</b> 브랜드 하나를 누르면 바로 답과 "○○에서 묻기"</td>
<td width="33%" valign="top"><img src="docs/screenshots/02-category.png" alt="라면 카테고리: 신라면을 고르면 네이버 AI탭에게 물어보라는 답, AI별 언급 비중 막대, 질문 문구와 바로 묻기 버튼" width="260"><br><b>카테고리</b> AI별 언급 비중 근거 → 추천 AI로 질문 넘기기</td>
<td width="33%" valign="top"><img src="docs/screenshots/03-me.png" alt="내 길잡이 카드: 내 취향에 가장 잘 맞는 AI와 6개 AI의 맞는 정도 막대, 출처와 측정 주차" width="260"><br><b>내 길잡이</b> 가장 잘 맞는 AI 카드, 공유·이미지 저장</td>
</tr>
<tr>
<td valign="top"><img src="docs/screenshots/04-me-list.png" alt="내 길잡이 목록: 주간 변화 안내와 카테고리별 물어볼 AI, 줄마다 묻기 버튼" width="260"><br><b>카테고리별로 물어볼 AI</b> 줄마다 묻기 버튼, 매주 바뀐 곳 알림</td>
<td valign="top"><img src="docs/screenshots/05-findings.png" alt="이번 주 발견: 지니뮤직을 Claude는 19번, ChatGPT는 0번 꺼냈다는 사실과 AI별 언급 횟수 막대, GenRank.com 링크" width="260"><br><b>이번 주 발견</b> 데이터에서 자동으로 뽑은 사실과 근거</td>
<td valign="top"><img src="docs/screenshots/06-ai.png" alt="Claude 프로필: Claude가 유독 자주 꺼내는 브랜드 목록과 비중, 6개 AI 평균 대비 배수" width="260"><br><b>AI 프로필</b> 그 AI가 유독 자주 꺼내는 이름</td>
</tr>
<tr>
<td valign="top"><img src="docs/screenshots/07-ask.png" alt="라면에서 신라면을 고른 뒤 네이버 AI탭에서 묻기 버튼을 누르자 '질문을 복사했어요. 새 탭에서 검색창 옆 AI탭을 누르세요' 안내가 나온 모습" width="260"><br><b>바로 묻기</b> 버튼을 누르면 질문을 복사하고 그 AI를 새 탭으로 엽니다</td>
<td valign="top"><img src="docs/screenshots/08-update-failed.png" alt="주간 갱신이 503 오류로 실패했을 때 페이지 맨 위에 나오는 빨간 안내: 지난 측정 데이터를 그대로 보여 준다는 설명" width="260"><br><b>갱신 실패 안내</b> API가 실패하면 모든 페이지 맨 위에 알리고 지난 데이터를 유지 (로컬에서 실패 기록을 넣어 찍음)</td>
<td valign="top"><img src="docs/screenshots/09-play.png" alt="주간 퀴즈: 레드불을 가장 자주 꺼낸 AI를 묻는 문제에 Claude를 골라 틀리고, 정답 Gemini와 AI별 언급 횟수 막대, GenRank.com 링크가 나온 모습" width="260"><br><b>주간 퀴즈</b> "이 답은 어느 AI가 했을까?" 정답마다 언급 횟수 근거</td>
</tr>
<tr>
<td valign="top"><img src="docs/screenshots/10-play-result.png" alt="퀴즈 결과: 5문제 중 3개 맞힘, 맞힘·틀림 칸, 다시 풀기와 결과 공유하기 버튼, 정답과 근거 목록" width="260"><br><b>퀴즈 결과</b> 🟩🟥 칸으로 공유, 문제마다 내가 물어볼 AI 찾기로 이어짐</td>
<td></td><td></td>
</tr>
</table>

## 왜 만들었나

AI에게 "카페 추천해 줘", "선크림 뭐가 좋아?"라고 묻는 사람이 늘었지만, 어느 AI에 묻느냐에 따라 먼저 나오는 이름이 다르다는 건 잘 알려져 있지 않습니다.
GenRank.com은 매주 6개 AI 서비스에 같은 질문을 하고 답변에 나온 브랜드를 셉니다. 이 서비스는 그 데이터를 **브랜드 순위가 아니라 "AI 고르기"** 에 씁니다.
내가 이미 좋아하는 브랜드를 가장 큰 비중으로 언급하는 AI라면, 그 카테고리에서 내 취향과 가까운 추천을 해 줄 가능성이 큽니다.

## 할 수 있는 것

| 화면 | 내용 |
|---|---|
| 홈 `/` | **첫 화면이 투어**: 동네를 누르면 AI 6곳이 한 곳씩 고른 카페가 이름표 없이 바로 나오고, 점수를 매기던 동네가 있으면 이어서 하기. 그 아래 "카페 말고 다른 것도 물어볼 거라면" 카드에서 브랜드 하나를 누르면 그 자리에서 "○○에게 물어보세요"와 그 AI로 바로 묻기 버튼. 다음 질문으로 넘기며 10개 카테고리를 고를 수 있고, 고른 것은 내 길잡이에 저장. 아래에 26개 카테고리 둘러보기(5개 그룹, 1위가 몇 가지로 갈리는지), 이번 주 발견 미리보기 |
| 카테고리 `/c/[key]` | 브랜드별로 물어볼 AI 목록(모든 브랜드, 줄마다 묻기), AI 답변이 근거로 든 사이트(상위 5곳과 종류별 비중). 브랜드를 고르면 즉시 **"○○에게 물어보세요"** 와 AI별 언급 비중 막대. 차이가 작으면 "어느 AI든 비슷"이라고 안내. **답 아래 "○○에서 묻기" 버튼으로 추천 AI를 새 탭에서 바로 열어 질문을 이어 갑니다**(다른 5개 AI에서도 견줘 보기). 그 아래 AI 답변에서 고른 브랜드와 **함께 자주 나온 이름**(누르면 그 브랜드로 다시 보기). AI마다 가장 자주 꺼낸 이름, 브랜드×AI 언급 비교표, GenRank.com 카테고리·브랜드 링크 |
| 내 길잡이 `/me` | **다시 올 이유**: 볼 때마다 길잡이를 브라우저에 기록해 두고, 매주 새 측정이 반영된 뒤 다시 들어오면 "물어볼 AI가 바뀐 곳"을 알려 줌(같은 브랜드인데 데이터 때문에 바뀐 경우만, [`lib/changes.js`](lib/changes.js)). 홈에도 "새 측정이 나왔어요" 표시. 고른 취향을 모아 카테고리별 "물어볼 AI" 목록(줄마다 **묻기** 버튼)과 나에게 가장 잘 맞는 AI 카드. 링크 공유(같은 결과), 카드 이미지 저장, 친구 링크의 취향 담기 |
| 이번 주 발견 `/findings` | 같은 측정 숫자를 **AI끼리** 견줘 순위표만으로는 모르는 사실을 자동으로 뽑아 근거와 함께 보여 줌: 가장 닮은·다른 AI 쌍(같은 회사 AI끼리도 비교), 1위가 가장 많이 갈린 카테고리, 같은 브랜드를 두고 AI 사이 차이가 가장 큰 경우, 한 AI만 꺼내는 브랜드, AI별 브랜드 언급량, GenRank 종합 1위와 겹치는 정도. 모든 사실에 언급 수/답변 수와 GenRank.com 링크, 매주 새 데이터로 다시 계산 ([`lib/findings.js`](lib/findings.js)) |
| 주간 퀴즈 `/play` | **"이 답은 어느 AI가 했을까?"** 그 주 측정 데이터로 자동으로 만든 5문제: "에너지 음료에서 레드불을 가장 자주 꺼낸 AI는?"(보기 AI 6곳), "Claude에게 스킨케어 추천을 물으면 가장 자주 나오는 이름은?"(보기 브랜드 4개). 고르면 바로 정답과 AI별 언급 횟수 막대, GenRank.com 링크. 다 풀면 점수를 🟩🟥 칸으로 공유하고, 문제마다 그 카테고리에서 내가 물어볼 AI 찾기로 이어집니다. 새 측정이 들어오는 매주 월요일 문제가 바뀌고, 정답이 애매한 문제(동점, 1·2등 차이 30% 미만, 언급 4~5번 미만)는 내지 않습니다 ([`lib/quiz.js`](lib/quiz.js)) |
| 빠른 시작 `/start` | 10문항으로 취향을 한 번에 설정 |
| AI 프로필 `/ai/[key]` | AI마다 다른 AI보다 유독 자주 꺼내는 이름(비중, 6개 AI 평균, 배수) |

**바로 묻기** ([`lib/ask.js`](lib/ask.js), 테스트 [`test/ask.test.mjs`](test/ask.test.mjs)): 고른 브랜드로 "스타벅스를 좋아하는 사람에게 맞는 카페 추천해 줘." 같은 질문을 만들고, 누를 때마다 클립보드에 복사한 뒤 AI를 엽니다. ChatGPT·Claude는 질문을 채운 채로, 구글·네이버는 그 질문의 검색 결과(AI 개요·AI 브리핑)로 열고, 주소로 질문을 넘길 수 없는 Gemini·네이버 AI탭은 붙여 넣기·AI탭 누르기를 안내합니다.

**누가, 언제 쓰나**: 위 [누가, 언제 여나](#누가-언제-여나) 참고. AI에게 일상 추천을 묻기 직전, 어느 AI를 열지 고민되는 순간에 엽니다.

로그인과 서버가 없습니다. 고른 취향은 브라우저(localStorage)와 공유 링크에만 남습니다.

## 데이터 출처와 GenRank.com 연결

- 출처: **GenRank.com API v2** (`https://www.genrank.com/api/v2`, `language=ko`)
- 현재 데이터: **2026년 12월 20일 주** 측정, 방법론 7.2, 언급 집계 기간 2026-11-29 ~ 2026-12-20 (최근 4주)
- 사용 엔드포인트: `/runs`(최신 측정 주차), `/models`(측정 AI 6개), `/categories/{key}/matrix`(AI별 브랜드 언급·시도 횟수), `/categories/{key}/graph`(한 답변에 함께 나온 브랜드, AI 답변이 출처로 든 사이트)
- 데이터가 보이는 모든 곳에 GenRank.com 카테고리·브랜드 페이지 링크와 측정 주차, "출처: GenRank.com"을 표시합니다
- 원본 응답은 [`data/raw/`](data/raw), 가공본은 [`data/genrank.json`](data/genrank.json)에 저장합니다
- **매주 월요일 12:00(KST) GitHub Actions가 새 주차 데이터로 갱신**합니다 ([`update-data.yml`](.github/workflows/update-data.yml)). 바뀐 게 있으면 `chore/BE/Batch/weekly-data-update-<주차>` 브랜치 → PR → 병합 → Vercel 자동 재배포. 커밋 이력이 갱신 기록입니다
- 측정 AI(표면): ChatGPT(GPT-6 Luna), Claude(Claude Haiku 5.5), Gemini(Gemini 3.5 Flash-Lite), 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭

카테고리 26개와 선택지는 후보 40개의 실제 데이터를 비교해 골랐습니다(AI 간 차이가 있고, 누구나 하나쯤 고를 수 있는 것). 근거는 [Phase 2](.planning/phases/02-category-selection/02-SELECTION.md), [Phase 5.1](.planning/phases/05.1-data-expansion/05.1-SELECTION.md) 문서에 있습니다.

## 동작 원리

```
GenRank.com API v2 ──(GitHub Actions, 매주)──▶ scripts/fetch-genrank.mjs ──▶ data/raw/*.json + data/genrank.json
                                                                                     │ (커밋 → Vercel 재배포)
                                                                                     ▼
                                              Next.js 정적 사이트 (output: 'export'), 브라우저에서 lib/guide.js 계산
```

- 브라우저는 API를 직접 부르지 않습니다(키 노출 없음). API 키는 GitHub Secrets에만 있습니다
- 수집 스크립트: 호출 간 2.5초, 429/503은 대기 후 재시도, 쿼터 소진 시 즉시 중단. **하나라도 실패하면 기존 데이터를 그대로 둡니다.** 데이터 내용이 같으면 `data/genrank.json`·`data/raw/`는 바꾸지 않습니다. 주간 호출 54회 (runs 1 + models 1 + 카테고리 26개 × matrix·graph)
- 실행 결과(성공·변경 없음·실패와 오류 종류: `QUOTA_EXCEEDED`, `RATE_LIMITED`, `HTTP_503`, `NETWORK`, `VALIDATION` 등)는 매번 [`data/status.json`](data/status.json)에 남깁니다. 키나 원문 오류 메시지는 남기지 않습니다. 실패해도 이 기록은 PR로 반영되고 작업은 실패로 표시됩니다

**계산** ([`lib/guide.js`](lib/guide.js), 테스트 [`test/guide.test.mjs`](test/guide.test.mjs))

카테고리의 브랜드 풀(선택지 + GenRank 상위 10개)에서, AI *s* 가 브랜드 *b* 를 언급한 비중

```
share(s, b) = (언급 수(s, b) + 1) / (풀 전체 언급 수(s) + 풀 크기)
```

- **물어볼 AI** = share가 가장 큰 AI. 그 값이 6개 AI 평균의 1.15배보다 작으면 "어느 AI든 비슷"
- **나에게 맞는 정도** = 고른 카테고리마다 (각 AI의 share ÷ 그 카테고리 최대 share)를 평균해 0~100
- +1 평활은 언급이 0인 AI도 0%가 되지 않게 하고, 표본이 적을 때 극단값을 줄입니다

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `app/` | 화면 (Next.js App Router): 홈, `c/[key]`, `b/[key]`(브랜드), `me`, `start`, `ai/[key]`, `near`·`near/[spot]`(내 주변·동네 13곳), `og/[file]`(공유 이미지), sitemap, robots |
| `lib/guide.js` | 길잡이 계산·공유 링크 인코딩 |
| `lib/genrank-transform.mjs` | API 응답 → `data/genrank.json` 가공 |
| `scripts/fetch-genrank.mjs` | 주간 수집 |
| `config/categories.json` | 카테고리·그룹·선택지 |
| `data/` | 저장된 API 응답과 가공본 |
| `.planning/` | 단계별 계획·검증 기록 |

## 사용한 AI 도구와 범위

이 프로젝트는 **Claude Code**(Anthropic, 모델 Claude Opus 5.5)와 함께 만들었습니다.

- 만든 사람(참가자)이 정한 것: 서비스 방향(1회성 테스트 → 추천 길잡이로 전환), 저장소 이름과 브랜치 규칙, 단계별 승인, API 키 관리·GitHub·Vercel 설정, 결과 검토
- Claude Code가 한 것: 계획 문서, 데이터 탐색과 카테고리 후보 평가, 수집·가공 스크립트, 계산 로직과 테스트, 화면 구현과 디자인, SEO·공유 이미지, GitHub Actions, 브라우저 QA, 이 README 초안
- 사용한 Claude Code 스킬: get-shit-done(단계 계획·검증), frontend-design(디자인 방향·화면), design-taste-frontend(홈·AI 프로필 점검), agent-browser(배포 사이트 QA)
- 시연 영상: 슬라이드·화면 녹화·편집은 Claude Code가 스크립트로 만들었습니다(agent-browser 녹화, ffmpeg 편집). 내레이션은 Microsoft Edge 신경망 음성(ko-KR-SunHiNeural, edge-tts), 배경음악은 샘플 없이 Python으로 합성한 자작곡입니다. 슬라이드 글꼴은 Pretendard(SIL OFL)
- 규칙: GenRank.com 데이터는 API로만 받았고 화면 스크래핑은 하지 않았습니다. API 키는 저장소·채팅·로그 어디에도 넣지 않았습니다

## 라이선스

- 코드: [MIT](LICENSE)
- 데이터(`data/`)의 출처는 GenRank.com이며 GenRank.com API 이용 약관을 따릅니다. 이 저장소의 MIT 라이선스는 데이터에 적용되지 않습니다
- 지도 데이터(`data/osm-spots.json`, /near 화면): © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/)
- 글꼴: Black Han Sans, IBM Plex Sans KR (SIL Open Font License, Google Fonts)
