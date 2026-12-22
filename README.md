# 어느 AI에게 물어볼까

**AI가 고른 동네 카페를, 어느 AI가 골랐는지 검은 펜으로 가린 채 다녀와서 점수 매기는 블라인드 투어.** 낯선 동네에서 카페를 찾는 사람이 씁니다. "또 갈래요 / 괜찮았어요 / 아쉬웠어요"를 누르고 열면, 그 동네에서 내 입맛에 맞는 AI가 형광펜으로 드러납니다. 같은 카페를 친구에게 가린 채 보내면 둘의 점수를 나란히 비교합니다.

- 배포 주소: **https://which-ai-to-ask.vercel.app** (첫 화면이 바로 투어, 13개 동네)
- 시연 영상: **https://www.youtube.com/watch?v=KnEr7bMQAs4** (5분 5초, 실제 배포 사이트 녹화. 검은 펜 표시와 친구 비교는 녹화 뒤에 넣었습니다)
- 데이터: [GenRank.com](https://www.genrank.com/ko-kr) API v2 `GET /runs`, `/models`, `/categories/{key}/matrix`, `/categories/{key}/graph`, `/questions/places-cafes--{지역}/results` ([전체 표](#호출하는-genrankcom-api))
- 갱신: 매주 월요일 12:00 KST, `cron: '0 3 * * 1'` ([`update-data.yml`](.github/workflows/update-data.yml)). 지금 화면은 2026년 12월 20일 주 측정
- GenRank.com 개발·영상 공모전 2027 개발 트랙 출품작 (1인) · MIT 라이선스

> AI 답변에 자주 등장하는 정도를 비교한 것이며, 품질이나 판매 순위가 아닙니다. 비중·점수는 GenRank.com 공개 데이터로 이 서비스가 직접 계산한 값으로, GenRank.com의 공식 지표가 아닙니다.

## 이번 주 데이터에서 찾은 것

13개 동네 "○○ 카페 추천해 줘" 답변(최근 4주, 동네마다 AI별 4번)을 합쳐 이 서비스가 계산했습니다. GenRank.com 순위 화면 하나만 봐서는 나오지 않는 값입니다 ([`lib/tour.js` 117행](lib/tour.js#L117) `regionalFacts`).

- **한 AI는 물을 때마다(4번 중 4번) 부르는데, 다른 AI 5곳은 4주 내내 한 번도 부르지 않은 카페가 39곳 있습니다.** 20곳이 Claude, 13곳이 네이버 AI탭의 단골이고 Gemini는 0곳입니다. 예: 강남 [아임뮤트 로스터리](https://www.genrank.com/ko-kr/e/%EC%95%84%EC%9E%84%EB%AE%A4%ED%8A%B8-%EB%A1%9C%EC%8A%A4%ED%84%B0%EB%A6%AC-seoul-gangnam)(Claude), 마포 [더블유오앤](https://www.genrank.com/ko-kr/e/%EB%8D%94%EB%B8%94%EC%9C%A0%EC%98%A4%EC%95%A4-seoul-mapo)(네이버 AI탭), 종로 [카페 하이웨스트 익선점](https://www.genrank.com/ko-kr/e/%EC%B9%B4%ED%8E%98-%ED%95%98%EC%9D%B4%EC%9B%A8%EC%8A%A4%ED%8A%B8-%EC%9D%B5%EC%84%A0%EC%A0%90-seoul-jongno)(ChatGPT)
- **AI 6곳이 모두 부른 카페는 1,107곳 중 3곳뿐**: 신촌 [파이홀](https://www.genrank.com/ko-kr/e/%ED%8C%8C%EC%9D%B4%ED%99%80-seoul-seodaemun), 서면 [블랙업커피](https://www.genrank.com/ko-kr/e/%EB%B8%94%EB%9E%99%EC%97%85%EC%BB%A4%ED%94%BC-%EC%84%9C%EB%A9%B4%EB%B3%B8%EC%A0%90-busan-seomyeon), 둔산 [프랭크커핀바](https://www.genrank.com/ko-kr/e/%ED%94%84%EB%9E%AD%ED%81%AC%EC%BB%A4%ED%95%80%EB%B0%94-%EB%8C%80%EC%A0%84%EB%91%94%EC%82%B0%EC%A0%90-daejeon-dunsan). 884곳(80%)은 한 AI만 불렀습니다
- **같은 네이버인데 AI 브리핑과 AI탭이 함께 부른 카페는 6%** (491곳 중 30곳)
- **ChatGPT는 카페 추천 답 32번에서 스타벅스를 한 번도 꺼내지 않았습니다.** 다른 AI 5곳은 5~10번 꺼냈습니다 ([GenRank.com 카페](https://www.genrank.com/ko-kr/c/places-cafes))

그래서 어느 AI의 단골집이 내 입맛에 맞는지는 순위로 알 수 없고, 다녀와야 압니다.

## 투어가 하는 일

![휴대폰 화면: 첫 화면에서 동네 고르기, 검은 펜으로 가린 카페에 점수 매기기, 형광펜으로 열린 AI, 친구와 점수 비교](docs/screenshots/01-tour-phones.png)

1. **동네 고르기**: 첫 화면에서 동네나 "내 위치로"를 누르면 카페 6곳이 바로 바뀝니다 ([`components/HomeTour.jsx`](components/HomeTour.jsx))
2. **가린 카페 6곳**: AI마다 그 AI만 부른 가게 중 가장 자주 부른 곳을 겹치지 않게 하나씩 뽑아 순서를 섞습니다 ([`lib/tour.js` 39행](lib/tour.js#L39) `buildTour`). 카카오맵으로 찾아갑니다
3. **점수와 열기**: 두 곳 이상 매기면 AI별 평균으로 내 입맛에 맞는 AI를 알려 주고 ([`lib/tour.js` 70행](lib/tour.js#L70) `tourResult`), 카페마다 고른 AI, 부른 횟수, GenRank.com 가게 페이지를 엽니다
4. **친구에게 같은 카페 보내기**: 주소(`?f=302100&w=20261220`)에는 점수만 담기고, 친구 화면에서는 AI도 내 점수도 가려집니다. 친구가 두 곳을 매기면 둘 다 간 카페의 점수를 나란히 놓고, 같이 갈 때 물어볼 AI를 알려 줍니다 ([`lib/tour.js` 93행](lib/tour.js#L93) `compareTours`)
5. **바로 묻기**: 그 AI에게 "종로 카페 추천해 줘"를 복사해 새 탭으로 엽니다. 매주 월요일 카페가 새로 뽑히면 캘린더 알림(.ics)으로 다시 옵니다

끝 화면은 다녀오기 전에도 홈 "다녀오면 이렇게 열려요"에서 볼 수 있습니다 (제주의 실제 측정에 예시 점수를 넣은 결과).

함께 쓰는 화면: **[내 주변](https://which-ai-to-ask.vercel.app/near/)** 은 휴대폰 위치 반경 500m의 실제 카페(OpenStreetMap)를 AI별로 칠한 지도이고, **[답 점검](https://which-ai-to-ask.vercel.app/check/)** 은 AI에게 받은 답을 붙여 넣으면 빠진 이름을 알려 줍니다.

## 느린 응답·오류·빈 결과 화면 코드

지도 서버를 기다리는 화면의 실제 코드입니다 ([`app/near/NearClient.jsx` 86행](app/near/NearClient.jsx#L86), 6초가 지나면 `slow`):

```jsx
{state.phase === 'loading' && (
  <p className="notice-inline" role="status">
    OpenStreetMap{state.host ? `(${state.host})` : ''}에서 반경 {state.radius}m 카페·은행을 불러오는 중이에요.
    {slow && <><br /><strong>지도 서버가 붐벼서 평소보다 오래 걸려요.</strong> 서버마다 {TIMEOUT / 1000}초까지 기다린 뒤 다른 서버로 바꿔 시도해요.</>}
  </p>
)}
{state.phase === 'error' && (
  <div className="notice-inline near-error" role="alert">
    <p style={{ margin: 0 }}><strong>지도 데이터를 불러오지 못했어요.</strong> {state.message}. 공개 지도 서버(OpenStreetMap Overpass) {OVERPASS_ENDPOINTS.length}곳을 모두 시도했어요.</p>
    <p style={{ margin: '.5rem 0 0' }}>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => load(state.lat, state.lon, state.radius)}>다시 시도</button>{' '}
      <span className="small">또는 미리 받아 둔 동네(위 목록)를 보세요.</span>
    </p>
  </div>
)}
{state.phase === 'empty' && (
  <div className="notice-inline" role="status">
    <p style={{ margin: 0 }}>반경 {state.radius}m 안에 지도에 등록된 카페·은행이 없어요.</p>
    {state.radius < 1500 && <p style={{ margin: '.5rem 0 0' }}><button type="button" className="btn btn-ghost btn-sm" onClick={() => load(state.lat, state.lon, state.radius * 2)}>반경 {state.radius * 2}m로 넓혀 보기</button></p>}
  </div>
)}
```

오류는 종류별로 다른 문구가 됩니다 ([`app/near/NearClient.jsx` 23행](app/near/NearClient.jsx#L23)):

```js
  const text = await res.text();
  if (!res.ok) throw new Error(res.status === 429 ? '요청이 많아 잠시 막혔어요 (429)' : res.status >= 500 ? `지도 서버가 붐벼요 (${res.status})` : `HTTP ${res.status}`);
  if (!text.trimStart().startsWith('{')) throw new Error('지도 서버가 오류를 돌려줬어요');
  return parseOverpass(JSON.parse(text));
} catch (e) {
  last = e.name === 'TimeoutError' ? `${TIMEOUT / 1000}초 안에 답이 없었어요` : e.message;
```

| 상황 | 화면 문구 | 코드 |
|---|---|---|
| 위치 권한 거부 | "위치 권한이 꺼져 있어요. 동네를 골라 주세요." | [`components/HomeTour.jsx` 50행](components/HomeTour.jsx#L50) |
| 근처에 투어 동네 없음 | "15km 안에 투어 동네가 없어요. 가장 가까운 곳은 …" | [`components/HomeTour.jsx` 47행](components/HomeTour.jsx#L47) |
| 지난주 공유 주소 | "카페가 새로 뽑혀서 이번 주 카페로 시작해요" | [`components/TourClient.jsx` 27행](components/TourClient.jsx#L27) |
| 깨진 친구 주소 | "친구의 점수를 읽지 못했어요. 투어는 그대로 할 수 있어요." | [`components/TourClient.jsx` 32행](components/TourClient.jsx#L32) |
| 답 점검에 빈 입력, 아는 브랜드 0개 | "점검할 답이 비어 있어요", "아는 브랜드 이름을 찾지 못했어요" | [`app/check/CheckClient.jsx` 77행](app/check/CheckClient.jsx#L77) |
| GenRank.com API 갱신 실패(503·한도 초과)·지연 | 모든 페이지 맨 위에 "주간 갱신에 실패했어요. 지난 측정을 보여 드려요" | [`lib/freshness.js`](lib/freshness.js), 실제 문구 [/status](https://which-ai-to-ask.vercel.app/status/) |

![느린 응답, 지도 서버 오류, 빈 결과, 위치 거부, 잘못된 공유 주소 화면](docs/screenshots/states.png)

## 휴대폰 화면과 디자인

콘셉트는 하나입니다. **가릴 때는 검은 펜, 열 때는 형광펜.** AI 이름은 남색 잉크로 지워져 있다가, 열면 그 AI의 형광펜 색으로 그어집니다. 형광펜 여섯 색은 막대, 지도, 버튼에서도 같은 AI를 뜻합니다.

- **색**: 흰 종이 `#f7f8fa`, 남색 잉크 `#1b2030`, ChatGPT `#6fe3b4`, Claude `#ffb472`, Gemini `#aebbff`, 구글 AI 개요 `#ffe14d`, 네이버 AI 브리핑 `#bdf26b`, 네이버 AI탭 `#ffa3d1`. 그라데이션 배경, 이모지 아이콘, 색 띠 카드, 유리 효과, 숫자 상자 격자는 쓰지 않습니다
- **글꼴**: 제목은 간판 글씨 같은 Black Han Sans, 본문은 IBM Plex Sans KR
- **순서**: 첫 화면은 한 문장, 동네 고르기, 카페 6곳, 버튼 하나. 결과는 답 → 근거 막대 → 친구 비교 → 바로 묻기 → 출처 순서
- **확인**: 15개 화면을 360·800·1000·1440px에서 열어 가로 넘침, 카드 밖으로 나간 글자, 겹친 버튼이 0건

실제 스타일 ([`app/globals.css`](app/globals.css)에서 발췌, `body`는 두 속성만):

```css
body { word-break: keep-all; overflow-wrap: anywhere; }
.tape { flex: none; display: inline-block; width: 4.6rem; height: 1.15em; vertical-align: -.2em; background: var(--ink); clip-path: polygon(0 12%, 3% 0, 40% 5%, 97% 0, 100% 20%, 98% 88%, 100% 100%, 55% 95%, 2% 100%, 1% 60%); }
.mark-sweep { background-size: 0% 100%; background-repeat: no-repeat; animation: sweep .45s cubic-bezier(.3,.7,.4,1) .05s forwards; }
.ht-spots { display: flex; gap: .4rem; overflow-x: auto; margin: 0 -1.1rem; padding: 0 1.1rem .3rem; scrollbar-width: none; }
.ht-spot { flex: none; font: inherit; font-size: var(--step--1); min-height: 2.75rem; min-width: 2.75rem; padding: .3rem .85rem; border-radius: 999px; border: 1.5px solid var(--line); background: var(--white); color: var(--ink); cursor: pointer; }
.ht-stops a { display: flex; align-items: center; gap: .7rem; min-height: 3rem; text-decoration: none; color: inherit; }
.tour-rate { display: grid; grid-template-columns: repeat(3, 1fr); gap: .35rem; margin-top: .55rem; }
.tour-cta { position: sticky; bottom: 0; z-index: 2; margin: 1rem -1rem 0; padding: .8rem 1rem; background: var(--paper); border-top: 1px solid var(--line); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
@media (max-width: 26rem) { .site-nav { gap: .85rem; } .site-nav .nav-cat { display: none; } }
```

## GenRank.com 링크와 측정 주

데이터마다 바로 옆에 그 데이터가 나온 GenRank.com 페이지를 답니다. 배포 HTML 331쪽에 2,178개(서로 다른 주소 547개), 홈 첫 HTML에만 46개입니다.

| 화면의 데이터 | 옆에 붙는 링크 | 코드 |
|---|---|---|
| 투어 카페 6곳 | 질문 페이지 `/ko-kr/q/places-cafes--seoul-jongno` + 측정 주 | [`components/HomeTour.jsx` 65행](components/HomeTour.jsx#L65), [`components/TourClient.jsx` 100행](components/TourClient.jsx#L100) |
| 결과의 카페마다 (고른 AI, 부른 횟수) | 가게 페이지 `/ko-kr/e/…` | [`components/TourClient.jsx` 112행](components/TourClient.jsx#L112), 예시 [`components/SampleResult.jsx` 18행](components/SampleResult.jsx#L18) |
| 발견 문장마다 | 가게·질문·카페 카테고리 페이지 | [`components/TourFacts.jsx`](components/TourFacts.jsx) |
| 카테고리 26개, 브랜드 261개 | 카테고리 `/ko-kr/c/…`, 브랜드 `/ko-kr/e/…` | [`app/page.jsx` 143행](app/page.jsx#L143), [`app/b/[key]/page.jsx`](app/b/%5Bkey%5D/page.jsx) |

## 호출하는 GenRank.com API

모두 `GET https://www.genrank.com/api/v2…`, 헤더 `Authorization: Bearer $GENRANK_API_KEY`, 쿼리에 항상 `language=ko`. 호출 코드는 [`scripts/fetch-genrank.mjs` 40행 `get`](scripts/fetch-genrank.mjs#L40)입니다.

| 호출 (실제 경로와 파라미터) | 무엇에 쓰나 | 저장 위치 |
|---|---|---|
| `GET /api/v2/runs?language=ko` | 최신 측정 주차 확인 (화면의 "2026년 12월 20일 주 측정") | [`data/raw/runs.json`](data/raw/runs.json) |
| `GET /api/v2/models?language=ko` | 측정 AI 6곳의 키와 이름 | [`data/raw/models.json`](data/raw/models.json) |
| `GET /api/v2/categories/{key}/matrix?language=ko&limit=10&pin={brandId}…` | **핵심.** AI별 브랜드 언급·시도 횟수 → 물어볼 AI, 발견 | `data/raw/matrix-<key>.json` 26개 (예: [카페](data/raw/matrix-places-cafes.json)) |
| `GET /api/v2/categories/{key}/graph?language=ko&nodes=50&domains=15` | 한 답변에 함께 나온 브랜드, AI 답변이 출처로 든 사이트 | `data/raw/graph-<key>.json` 26개 (예: [카페](data/raw/graph-places-cafes.json)) |
| `GET /api/v2/questions/places-cafes--{지역}/results?language=ko` (13곳: seoul-jongno, seoul-seodaemun, busan-seomyeon, jeju …) | **동네 질문 "○○ 카페 추천해 줘"**: AI별 최근 4주 가게 언급(`cells_4w`) → 내 주변 지도의 "AI가 부른 가게", "39곳" 발견 | `data/raw/question-cafes-<동네>.json` 13개 (예: [신촌](data/raw/question-cafes-sinchon.json)), 가공본 `data/genrank.json`의 `regional` |
| `GET /api/v2/categories?language=ko` | 카테고리 고르기용 (`config/categories.json`이 비었을 때만) | `data/raw/_explore/` (전체 목록 재배포 금지 규정 때문에 저장소에 올리지 않음) |

한 번 갱신에 67회(runs 1 + models 1 + 26 × matrix·graph + 동네 질문 13), 호출 사이 2.5초. 429·503은 `Retry-After`만큼 기다렸다 재시도하고, 하나라도 실패하면 기존 데이터를 덮어쓰지 않습니다. 가공 결과는 [`data/genrank.json`](data/genrank.json), 실행 결과는 [`data/status.json`](data/status.json).

**새 주차 자동 갱신** ([`.github/workflows/update-data.yml`](.github/workflows/update-data.yml))

```yaml
on:
  schedule:
    - cron: '0 3 * * 1'   # 매주 월요일 03:00 UTC = 12:00 KST (GenRank 일요일 측정 이후)
  workflow_dispatch:
```

받은 데이터가 바뀌었으면 `chore/BE/Batch/weekly-data-update-<주차>` 브랜치 → 테스트·빌드 → PR 병합 → Vercel 재배포.


## 페이지마다 다른 제목·설명·공유 그림

동적 페이지는 `generateMetadata`가 그 페이지의 실제 데이터로 만듭니다. 투어 페이지의 코드 ([`app/tour/[spot]/page.jsx` 25행](app/tour/%5Bspot%5D/page.jsx#L25)):

```js
const title = `${r.tour.region} 카페 블라인드 투어: AI 6곳이 한 곳씩 고른 카페`;
const description = `“${r.tour.question.text}”에 AI 6곳이 각자 고른 카페 ${r.tour.stops.length}곳(${r.tour.stops.map((s) => s.shop.name).join(', ')}). 어느 AI가 골랐는지 가리고 다녀온 뒤 점수를 매기면, ${r.tour.region}에서 내 입맛에 맞는 AI를 알려 드려요. 데이터 GenRank.com.`;
return {
  title, description,
  alternates: { canonical: `/tour/${key}/` },
  openGraph: { title, description, url: `/tour/${key}/`, images: [{ url: `/og/tour-${key}.png`, width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: [`/og/tour-${key}.png`] },
```

| 주소 | `<title>` | 코드 |
|---|---|---|
| [/tour/gwanghwamun/](https://which-ai-to-ask.vercel.app/tour/gwanghwamun/) 등 13곳 | 종로 카페 블라인드 투어: AI 6곳이 한 곳씩 고른 카페 | [`app/tour/[spot]/page.jsx` 25행](app/tour/%5Bspot%5D/page.jsx#L25) |
| [/near/gwanghwamun/](https://which-ai-to-ask.vercel.app/near/gwanghwamun/) 등 13곳 | 광화문역 카페, AI에게 물으면 몇 곳이 나올까 | [`app/near/[spot]/page.jsx` 31행](app/near/%5Bspot%5D/page.jsx#L31) |
| [/b/0dcec988/](https://which-ai-to-ask.vercel.app/b/0dcec988/) 등 브랜드 261개 | 스타벅스를 좋아한다면 어느 AI에게 물어볼까 | [`app/b/[key]/page.jsx` 28행](app/b/%5Bkey%5D/page.jsx#L28) |
| [/c/places-cafes/](https://which-ai-to-ask.vercel.app/c/places-cafes/) 등 카테고리 26개 | 카페 추천, 어느 AI에게 물어볼까 | [`app/c/[key]/page.jsx` 22행](app/c/%5Bkey%5D/page.jsx#L22) |
| [/ai/claude/](https://which-ai-to-ask.vercel.app/ai/claude/) 등 AI 6곳 | Claude에게 물으면 자주 나오는 브랜드 | [`app/ai/[key]/page.jsx` 30행](app/ai/%5Bkey%5D/page.jsx#L30) |

공유 그림 325장은 [`app/og/[file]/route.jsx`](app/og/%5Bfile%5D/route.jsx)가 빌드 때 페이지마다 그리고, sitemap에는 327개 주소가 있습니다. 모든 페이지는 정적 HTML이라 첫 응답에 내용이 들어 있습니다.

## 실행 방법

Node.js 22 이상. API 키 없이 저장된 `data/`로 바로 돌아갑니다.

```bash
git clone https://github.com/alaldd564/which-ai-to-ask && cd which-ai-to-ask
npm install
npm run dev          # http://localhost:3000  (투어: /tour/, 내 주변: /near/, 답 점검: /check/)
npm test             # 단위 테스트 94개
npm run build        # 정적 사이트 → out/
```

GenRank.com 데이터를 새로 받을 때만 키가 필요합니다 (`.env.local`은 gitignore, 저장소에 키 없음):

```bash
cp .env.example .env.local   # GENRANK_API_KEY 입력
npm run fetch                # GenRank.com API 67회 호출(2.5초 간격) → data/raw/*.json 원본 + data/genrank.json
```

## 동작 원리

```
GenRank.com API v2 ──(GitHub Actions, 매주)──▶ scripts/fetch-genrank.mjs ──▶ data/raw/*.json + data/genrank.json
                                                                                     │ (커밋 → Vercel 재배포)
                                                                                     ▼
                                                        Next.js 정적 사이트 (output: 'export'), 계산은 lib/
```

- 브라우저는 GenRank.com API를 부르지 않습니다. 키는 `.env.local`(gitignore)과 GitHub Secrets에만 있고, CI가 매번 빌드 결과에서 `grk_`를 검사합니다
- 이름만 다르게 적은 같은 상호("블랙번즈" = "카페 블랙번즈 신촌점")는 한 곳으로 합쳐 셉니다 ([`lib/genrank-transform.mjs` 181행](lib/genrank-transform.mjs#L181) `mergeShops`)
- 투어 점수는 이 기기(localStorage)와 직접 보낸 주소에만 남습니다. 위치는 가까운 동네를 고르거나 지도 서버에 반경을 물을 때만 쓰고(소수 넷째 자리) 저장하지 않습니다
- 테스트 94개: 투어 뽑기·점수·친구 비교, 상호 합치기, 지도 겹치기, 답 점검, 갱신 실패 ([`test/`](test))

## 사용한 AI 도구와 범위

이 프로젝트는 **Claude Code**(Anthropic, 모델 Claude Opus 5.5·5.6)와 함께 만들었습니다.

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
