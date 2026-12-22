# 어느 AI에게 물어볼까

**어딘지 모르는 카페까지 화살표만 따라 걷는 길 안내.** 약속까지 30분, 처음 온 동네에서 "20분"만 고르면 AI가 부른 동네 카페 하나를 **이름을 가린 채** 골라 방향과 남은 거리만 보여 줍니다. 40m 앞에 도착하면 카페 이름이, 점수를 매기면 어느 AI가 불렀는지 열립니다.

- 배포: **https://which-ai-to-ask.vercel.app** · 시연 영상: **https://www.youtube.com/watch?v=FseFEiGxY8A** (5분 12초, 배포 사이트 녹화)
- 데이터: [GenRank.com](https://www.genrank.com/ko-kr) API v2, 2026년 12월 20일 주 측정, 매주 월요일 자동 갱신 · 개발·영상 공모전 2027 개발 트랙 (1인)

**무엇이 새로운가**: 지도 앱도 AI도 이름부터 보여 줍니다. 여기서는 이름을 모르고 걷기 시작합니다. 결과는 화면 속 유형이나 궁합이 아니라 **내가 실제로 도착한 카페 한 곳**이고, 선 자리, 걸을 시간, 뽑기에 따라 달라서 같은 사람이 다시 눌러도 다른 곳으로 갑니다. 다녀올수록 이 기기에 기록이 쌓여, 다음 외출에 또 열게 됩니다.

> AI 답변에 자주 등장하는 정도이며, 품질이나 판매 순위가 아닙니다. 점수와 비중은 이 서비스가 계산한 값입니다.

## 실행 방법

```bash
git clone https://github.com/alaldd564/which-ai-to-ask.git && cd which-ai-to-ask
npm install
npm run dev      # http://localhost:3000 (저장된 데이터로 바로 실행, 키 없이 됨)
npm test         # 단위 테스트 102개
npm run build    # 정적 사이트 → out/
```

데이터를 새로 받을 때만 `.env.local`에 `GENRANK_API_KEY=`를 넣고 `npm run fetch`.

## 쓴 GenRank.com API와 화면 속 링크

`https://www.genrank.com/api/v2` + 아래 경로, 모두 `GET`, `language=ko` ([파라미터와 저장 위치](#호출하는-genrankcom-api)). 데이터 바로 옆에 측정 주와 원본 페이지 링크가 붙습니다 (홈 첫 HTML에 49개, 전체 2,193개).

| 경로 | 쓰임 | 데이터 옆 링크 |
|---|---|---|
| `/questions/places-cafes--{지역}/results` | 동네마다 AI 6곳이 부른 가게 → 걷기, 투어 | 질문 [종로 카페 추천해 줘](https://www.genrank.com/ko-kr/q/places-cafes--seoul-jongno), 가게 [카페 하이웨스트 익선점](https://www.genrank.com/ko-kr/e/%EC%B9%B4%ED%8E%98-%ED%95%98%EC%9D%B4%EC%9B%A8%EC%8A%A4%ED%8A%B8-%EC%9D%B5%EC%84%A0%EC%A0%90-seoul-jongno) |
| `/categories/{key}/matrix`, `/graph` | AI별 브랜드 언급 수, 출처 → 브랜드, 답 점검 | 분야 [카페](https://www.genrank.com/ko-kr/c/places-cafes), 브랜드 페이지 |
| `/runs`, `/models` | 최신 측정 주, AI 6곳 | 화면마다 "출처: GenRank.com" |

## 이번 주 데이터에서 찾은 것

- **한 AI는 물을 때마다(4번 중 4번) 부르는데 다른 AI 5곳은 4주 내내 한 번도 부르지 않은 카페가 39곳 있습니다.** 20곳이 Claude, 13곳이 네이버 AI탭의 단골이고 Gemini는 0곳입니다. GenRank.com 화면 하나만 봐서는 나오지 않는, 13개 동네 답을 합쳐 계산한 값입니다 ([tour.js:161](lib/tour.js#L161)). 예: 종로 [관훈 갤러리 카페](https://www.genrank.com/ko-kr/e/%EA%B4%80%ED%9B%88-%EA%B0%A4%EB%9F%AC%EB%A6%AC-%EC%B9%B4%ED%8E%98-seoul-jongno)(Claude), 마포 [더블유오앤](https://www.genrank.com/ko-kr/e/%EB%8D%94%EB%B8%94%EC%9C%A0%EC%98%A4%EC%95%A4-seoul-seodaemun)(네이버 AI탭)
- **걷기에 나오는 99곳 중 69곳도 한 AI만 부른 카페입니다.** 그 AI에게 묻지 않았다면 이름을 듣지 못했을 곳으로 걷게 됩니다. [다른 발견 4가지](#데이터에서-더-찾은-것)

## 휴대폰 화면과 디자인

![출발, 걷는 중, 도착, AI 공개 화면 4장](docs/screenshots/01-walk-phones.png)

**가릴 때는 검은 펜, 열 때는 형광펜.** 390px 휴대폰의 네 화면입니다.

```
① 출발                 ② 걷는 중 (남색 바탕)    ③ 도착                ④ 점수를 매긴 뒤
어딘지 모르는            ╭──북──╮             도착! 가려진 카페는     어땠어요?
카페까지 걸어가요         │  ➤   │ 남은 만큼     카페 수달             [또 갈래요](괜찮)(아쉬)
[10분][20분][30분]      ╰──────╯ 채워지는 원   (펜이 걷히며 이름)      이곳을 부른 AI는
[ 지금 여기서 출발 ]       460m  ← 글자 66px    [또 갈래요][괜찮][아쉬]  ▒네이버 AI탭▒ ▒Claude▒
(홍대)(신촌)(광화문)→     동쪽, 약 9분          부른 AI ▇▇▇▇          4번 중 3번, 측정 주
                       도착할 카페 ▇▇▇▇      [다음 카페로 걷기]        [다음 카페로 걷기]
```

- **크기별 배치**: 360·390px은 한 단, 버튼 폭 전체, 누르는 곳 높이 44px 이상. 800px은 한 단에 여백만 넓힘. 960px부터 제목 왼쪽, 걷기 상자 오른쪽 두 단. 16개 화면을 360·800·1000·1440px로 열어 넘침·겹침·잘림 0건
- **글꼴**: 제목과 거리 숫자는 간판 글씨 Black Han Sans, 본문은 IBM Plex Sans KR 16px
- **색**: 종이 `#f7f8fa`, 잉크 `#1b2030`. 다른 색은 AI를 뜻할 때만: ChatGPT `#6fe3b4`, Claude `#ffb472`, Gemini `#aebbff`, 구글 `#ffe14d`, 네이버 `#bdf26b` `#ffa3d1`
- **쓰지 않은 것**: 그라데이션 배경, 이모지 아이콘, 같은 카드 격자, 유리 효과, 그림자

```css
.wk-min { display: grid; grid-template-columns: repeat(3, 1fr); gap: .4rem; }
.wk-left { font-size: clamp(3.2rem, 17vw, 4.6rem); font-variant-numeric: tabular-nums; }
.wk-open { background: linear-gradient(var(--ink), var(--ink)) right / 0% 100% no-repeat; animation: unpen .7s; }
```

## 느린 응답·오류·빈 결과

| 상황 | 화면 문구 | 코드 |
|---|---|---|
| 위치 확인 중 | "위치를 확인하고 있어요" (버튼 잠금) | [WalkClient:203](components/WalkClient.jsx#L203) |
| 위치 거부 | "위치 권한이 꺼져 있어요. … 아래 역에서 미리 걸어 보세요" | [WalkClient:100](components/WalkClient.jsx#L100) |
| 걷다가 신호 끊김 | "위치 신호가 약해요. 잠시 뒤 다시 잡아요" | [WalkClient:73](components/WalkClient.jsx#L73) |
| 시간 안에 갈 카페 없음 | "가장 가까운 곳은 ○○에 있고 직선으로 …" | [WalkClient:81](components/WalkClient.jsx#L81) |
| 지도 서버 느림·오류 | "평소보다 오래 걸려요", "불러오지 못했어요 [다시 시도]" | [NearClient](app/near/NearClient.jsx) |
| GenRank.com API 갱신 실패 | "지난 측정 데이터를 그대로 보여 드려요" | [freshness.js](lib/freshness.js) |

걷다가 화면이 꺼지거나 새로고침해도 3시간 안에는 가던 카페로 이어집니다.

## 페이지마다 다른 제목·설명·공유 그림

`generateMetadata`가 페이지 데이터로 만들고, 공유 그림 326장도 따로 그립니다. sitemap 328개 주소.

| 주소 | 제목 | 설명·그림 |
|---|---|---|
| [/walk/](https://which-ai-to-ask.vercel.app/walk/) | 어딘지 모르는 카페로 걷기: 화살표만 따라가면 이름이 열려요 | 카페 99곳, `/og/walk.png` |
| [/tour/gwanghwamun/](https://which-ai-to-ask.vercel.app/tour/gwanghwamun/) (13곳) | 종로 카페 블라인드 투어: AI 6곳이 한 곳씩 고른 카페 | 그 동네 카페 6곳 이름, `/og/tour-gwanghwamun.png` |
| [/b/0dcec988/](https://which-ai-to-ask.vercel.app/b/0dcec988/) (261개) | 스타벅스를 좋아한다면 어느 AI에게 물어볼까 | 그 브랜드의 AI별 언급 |
| [/c/places-cafes/](https://which-ai-to-ask.vercel.app/c/places-cafes/) (26개) | 카페 추천, 어느 AI에게 물어볼까 | 그 분야의 AI별 1위 |

## 걷기가 하는 일

1. **카페 위치 찾기**: 동네 질문에서 AI가 부른 가게를 OpenStreetMap에서 찾습니다. 다른 곳으로 안내하지 않도록 이름이 정확히 같고 한 곳뿐일 때만 써서, 1,107곳 중 99곳이 남습니다 ([walk.js:55](lib/walk.js#L55) `matchPlaces`)
2. **뽑기**: 직선거리 × 1.3 ÷ 분속 70m로 시간 안에 갈 곳만 남기고, 방금 본 곳을 피해 하나를 뽑습니다 ([walk.js:23](lib/walk.js#L23) `walkable`)
3. **안내**: 휴대폰 위치와 나침반으로 화살표를 돌립니다. 나침반이 없으면 북쪽이 위입니다. 길이 막히면 카카오맵 길찾기로 이어 갑니다
4. **도착**: 40m 안, GPS 오차가 크면 80m까지 도착으로 봅니다 ([walk.js:6](lib/walk.js#L6))
5. **밖이 아니어도**: 역을 고르면 8초 만에 도착까지 미리 볼 수 있습니다. 미리 보기 점수는 기록에 남기지 않습니다

위치는 휴대폰 안에서만 계산하고 어디에도 보내지 않습니다. 영업 여부는 확인하지 못해, 화면에서 이름을 먼저 볼 수 있게 했습니다. 지도 데이터 © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright) (ODbL)

## 데이터에서 더 찾은 것

13개 동네 "○○ 카페 추천해 줘" 답변(최근 4주, 동네마다 AI별 4번)을 합쳐 이 서비스가 계산했습니다. GenRank.com 순위 화면 하나만 봐서는 나오지 않는 값입니다 ([tour.js:161](lib/tour.js#L161) `regionalFacts`).

- **한 AI는 물을 때마다(4번 중 4번) 부르는데, 다른 AI 5곳은 4주 내내 한 번도 부르지 않은 카페가 39곳 있습니다.** 20곳이 Claude, 13곳이 네이버 AI탭의 단골이고 Gemini는 0곳입니다. 예: 강남 [아임뮤트 로스터리](https://www.genrank.com/ko-kr/e/%EC%95%84%EC%9E%84%EB%AE%A4%ED%8A%B8-%EB%A1%9C%EC%8A%A4%ED%84%B0%EB%A6%AC-seoul-gangnam)(Claude), 마포 [더블유오앤](https://www.genrank.com/ko-kr/e/%EB%8D%94%EB%B8%94%EC%9C%A0%EC%98%A4%EC%95%A4-seoul-mapo)(네이버 AI탭), 종로 [카페 하이웨스트 익선점](https://www.genrank.com/ko-kr/e/%EC%B9%B4%ED%8E%98-%ED%95%98%EC%9D%B4%EC%9B%A8%EC%8A%A4%ED%8A%B8-%EC%9D%B5%EC%84%A0%EC%A0%90-seoul-jongno)(ChatGPT)
- **AI 6곳이 모두 부른 카페는 1,107곳 중 3곳뿐**: 신촌 [파이홀](https://www.genrank.com/ko-kr/e/%ED%8C%8C%EC%9D%B4%ED%99%80-seoul-seodaemun), 서면 [블랙업커피](https://www.genrank.com/ko-kr/e/%EB%B8%94%EB%9E%99%EC%97%85%EC%BB%A4%ED%94%BC-%EC%84%9C%EB%A9%B4%EB%B3%B8%EC%A0%90-busan-seomyeon), 둔산 [프랭크커핀바](https://www.genrank.com/ko-kr/e/%ED%94%84%EB%9E%AD%ED%81%AC%EC%BB%A4%ED%95%80%EB%B0%94-%EB%8C%80%EC%A0%84%EB%91%94%EC%82%B0%EC%A0%90-daejeon-dunsan). 884곳(80%)은 한 AI만 불렀습니다
- **같은 네이버인데 AI 브리핑과 AI탭이 함께 부른 카페는 6%** (491곳 중 30곳)
- **ChatGPT는 카페 추천 답 32번에서 스타벅스를 한 번도 꺼내지 않았습니다.** 다른 AI 5곳은 5~10번 꺼냈습니다 ([GenRank.com 카페](https://www.genrank.com/ko-kr/c/places-cafes))

그래서 어느 AI의 단골집이 내 입맛에 맞는지는 순위로 알 수 없고, 다녀와야 압니다.

## 투어가 하는 일

카페 이름은 보여 주고 어느 AI가 골랐는지만 가린 방식입니다.

1. **동네 고르기**: 홈이나 /tour에서 동네나 "내 위치로"를 누르면 카페 6곳이 바로 바뀝니다 ([`components/HomeTour.jsx`](components/HomeTour.jsx))
2. **오늘 갈 한 곳 뽑기**: 아직 안 간 카페 하나를 뽑아 카카오맵으로 보내고, 다녀와서 그 자리에서 점수를 매깁니다 ([tour.js:107](lib/tour.js#L107) `drawStop`)
3. **가린 카페 6곳**: AI마다 그 AI만 부른 가게 중 가장 자주 부른 곳을 겹치지 않게 하나씩 뽑아 순서를 섞습니다 ([tour.js:40](lib/tour.js#L40) `buildTour`)
4. **열기**: 두 곳 이상 매기면 AI별 평균으로 내 입맛에 맞는 AI를 알려 주고 ([tour.js:71](lib/tour.js#L71) `tourResult`), 카페마다 고른 AI, 부른 횟수, GenRank.com 가게 페이지를 보여 줍니다. 그 AI에게 같은 질문을 바로 물을 수 있습니다
5. **친구에게 같은 카페 보내기**: 주소(`?f=302100&w=20261220`)에는 점수만 담기고 친구 화면에서는 AI도 내 점수도 가려집니다. 친구가 두 곳을 매기면 점수를 나란히 놓습니다 ([tour.js:94](lib/tour.js#L94) `compareTours`)
6. **내 카페 기록**: 이름표를 연 점수가 동네와 주를 넘어 이 기기에 쌓입니다 ([tour.js:136](lib/tour.js#L136) `tallyTourLog`). 매주 월요일 카페 6곳이 새로 뽑혀 기록을 이어 가고, 캘린더 알림(.ics)도 받을 수 있습니다

끝 화면은 다녀오기 전에도 홈 "다녀오면 이렇게 열려요"에서 볼 수 있습니다 (제주의 실제 측정에 예시 점수를 넣은 결과).

함께 쓰는 화면: **[내 주변](https://which-ai-to-ask.vercel.app/near/)** 은 휴대폰 위치 반경 500m의 실제 카페(OpenStreetMap)를 AI별로 칠한 지도이고, **[답 점검](https://which-ai-to-ask.vercel.app/check/)** 은 AI에게 받은 답을 붙여 넣으면 빠진 이름을 알려 줍니다.

## 상황별 문구와 코드

| 상황 | 화면 문구 | 코드 |
|---|---|---|
| 위치 권한 거부 | "위치 권한이 꺼져 있어요. 동네를 골라 주세요." | [HomeTour.jsx:51](components/HomeTour.jsx#L51) |
| 근처에 투어 동네 없음 | "15km 안에 투어 동네가 없어요. 가장 가까운 곳은 …" | [HomeTour.jsx:48](components/HomeTour.jsx#L48) |
| 지난주 공유 주소 | "카페가 새로 뽑혀서 이번 주 카페로 시작해요" | [TourClient.jsx:29](components/TourClient.jsx#L29) |
| 깨진 친구 주소 | "친구의 점수를 읽지 못했어요. 투어는 그대로 할 수 있어요." | [TourClient.jsx:34](components/TourClient.jsx#L34) |
| 답 점검에 빈 입력, 아는 브랜드 0개 | "점검할 답이 비어 있어요", "아는 브랜드 이름을 찾지 못했어요" | [`app/check/CheckClient.jsx` 77행](app/check/CheckClient.jsx#L77) |
| GenRank.com API 갱신 실패(503·한도 초과)·지연 | 모든 페이지 맨 위에 "주간 갱신에 실패했어요. 지난 측정을 보여 드려요" | [`lib/freshness.js`](lib/freshness.js), 실제 문구 [/status](https://which-ai-to-ask.vercel.app/status/) |

![느린 응답, 지도 서버 오류, 빈 결과, 위치 거부, 잘못된 공유 주소 화면](docs/screenshots/states.png)

### 내 주변 화면의 상태 처리

```jsx
// app/near/NearClient.jsx 발췌 (문구 일부 줄임)
{state.phase === 'loading' && <p role="status">…카페·은행을 불러오는 중이에요.
  {slow && <strong>지도 서버가 붐벼서 평소보다 오래 걸려요.</strong>}</p>}
{state.phase === 'error' && <div role="alert"><strong>지도 데이터를 불러오지 못했어요.</strong> {state.message}
  <button onClick={() => load(state.lat, state.lon, state.radius)}>다시 시도</button></div>}
{state.phase === 'empty' && <div role="status">반경 {state.radius}m 안에 지도에 등록된 카페·은행이 없어요.
  <button onClick={() => load(state.lat, state.lon, state.radius * 2)}>반경 {state.radius * 2}m로 넓혀 보기</button></div>}
```

GenRank.com API 갱신이 실패하면 모든 페이지 위에 "주간 갱신에 실패했어요. 지난 측정 데이터를 그대로 보여 드려요"가 뜹니다 ([freshness.js](lib/freshness.js), [모든 문구](#상황별-문구와-코드)).

## GenRank.com 링크와 측정 주

데이터마다 바로 옆에 그 데이터가 나온 GenRank.com 페이지를 답니다. 배포 HTML 332쪽에 2,193개(서로 다른 주소 547개), 홈 첫 HTML에만 49개입니다.

| 화면의 데이터 | 옆에 붙는 링크 | 코드 |
|---|---|---|
| 투어 카페 6곳 | 질문 페이지 `/ko-kr/q/places-cafes--seoul-jongno` + 측정 주 | [HomeTour.jsx:74](components/HomeTour.jsx#L74), [TourClient.jsx:104](components/TourClient.jsx#L104) |
| 결과의 카페마다 (고른 AI, 부른 횟수) | 가게 페이지 `/ko-kr/e/…` | [TourClient.jsx:116](components/TourClient.jsx#L116), 예시 [SampleResult.jsx:18](components/SampleResult.jsx#L18) |
| 발견 문장마다 | 가게·질문·카페 카테고리 페이지 | [`components/TourFacts.jsx`](components/TourFacts.jsx) |
| 카테고리 26개, 브랜드 261개 | 카테고리 `/ko-kr/c/…`, 브랜드 `/ko-kr/e/…` | [page.jsx:143](app/page.jsx#L143), [`app/b/[key]/page.jsx`](app/b/%5Bkey%5D/page.jsx) |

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


## 동작 원리

```
GenRank.com API v2 ──(GitHub Actions, 매주)──▶ scripts/fetch-genrank.mjs ──▶ data/raw/*.json + data/genrank.json
                                                                                     │ (커밋 → Vercel 재배포)
                                                                                     ▼
                                                        Next.js 정적 사이트 (output: 'export'), 계산은 lib/
```

- 브라우저는 GenRank.com API를 부르지 않습니다. 키는 `.env.local`(gitignore)과 GitHub Secrets에만 있고, CI가 매번 빌드 결과에서 `grk_`를 검사합니다
- 이름만 다르게 적은 같은 상호("블랙번즈" = "카페 블랙번즈 신촌점")는 한 곳으로 합쳐 셉니다 ([`lib/genrank-transform.mjs` 181행](lib/genrank-transform.mjs#L181) `mergeShops`)
- 걷기·투어 점수는 이 기기(localStorage)와 직접 보낸 주소에만 남습니다. 위치는 가까운 동네를 고르거나 지도 서버에 반경을 물을 때만 쓰고(소수 넷째 자리), 걷는 동안에는 이어 걷기용 출발 위치만 이 기기에 두었다가 도착하면 지웁니다
- 테스트 102개: 걷기 방향·도착·지도 맞추기, 투어 뽑기·점수·친구 비교·뽑기·기록, 상호 합치기, 지도 겹치기, 답 점검, 갱신 실패 ([`test/`](test))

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
- 지도 데이터(`data/osm-spots.json`, `data/cafe-places.json`): © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/)
- 글꼴: Black Han Sans, IBM Plex Sans KR (SIL Open Font License, Google Fonts)
