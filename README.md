# 어느 AI에게 물어볼까

**둘 다 모르는 카페에서 만나는 약속.** 친구와 "종로에서 보자"까지만 정했을 때 엽니다. AI가 부른 카페 하나를 **두 사람에게 똑같이 숨기고**, 각자 화살표만 따라오면 같은 문 앞에서 만납니다. **카페 이름은 두 휴대폰에 반쪽씩 열려서, 나란히 대야 완성됩니다.**

- 배포: **https://which-ai-to-ask.vercel.app** · 시연 영상: **https://www.youtube.com/watch?v=Guwxwi-el04**
- **결과 예**: 광화문역에서 동쪽 850m, 걸어서 16분. 내 휴대폰 `카페` + 친구 휴대폰 `수달` → [카페 수달](https://www.genrank.com/ko-kr/e/%EC%B9%B4%ED%8E%98-%EC%88%98%EB%8B%AC-seoul-jongno). [종로 카페 추천해 줘](https://www.genrank.com/ko-kr/q/places-cafes--seoul-jongno)에 네이버 AI탭만 4번 중 4번, 다른 AI 5곳은 0번 (2026년 12월 27일 주 측정)
- **만날 곳을 정해 주는 서비스와 결과가 다릅니다**: 그런 서비스의 결과는 장소 이름입니다. 여기서는 **약속을 만든 사람도 어느 카페인지 모릅니다**. 받는 것은 "종로 어딘가, 오전 9:35"와 화살표뿐이고, 도착하면 두 사람이 서로 다른 반쪽을 봅니다. 같은 동네를 다시 골라도 안 가 본 카페가 새로 숨습니다
- **데이터에서 찾은 사실**: 친구와 서로 다른 AI에게 물어 카페를 하나씩 고르면, **같은 곳일 확률은 1.6%**입니다(종로 0.4%, 가장 높은 둔산도 4.9%). AI가 부른 카페 1,107곳 중 886곳(80%)은 한 AI만 불렀기 때문입니다. 그래서 하나를 정해 둘에게 똑같이 숨깁니다
- **다시 열 이유**: 첫 화면에 그 동네의 숨은 카페가 펜 자국으로 모두 깔립니다(종로 9곳). 만날 때마다 **이름과 날짜가 이 휴대폰에 저장**되고, 다시 열면 "다음 약속은 안 가 본 8곳 가운데 하나예요"라고 이어집니다. 숨은 카페는 매주 월요일 12시 GitHub Actions가 새 측정으로 **자동으로** 바꿉니다

![휴대폰 화면 3장: 동네와 시각을 고르는 첫 화면, "종로 어딘가, 오전 9:35"만 적힌 숨긴 약속, 북서쪽 650m를 가리키는 화살표](docs/screenshots/01-meet-phones.png)

![휴대폰 화면 3장: 두 휴대폰을 나란히 대면 "나무사"와 "이로"가 이어져 나무사이로가 되는 화면, 점수를 매기면 열리는 구글 AI 개요와 GenRank.com 링크](docs/screenshots/02-open-phones.png)

위 6장은 390×844 휴대폰 화면 그대로이며 모두 2026년 12월 27일 주 측정입니다.

## 실행 방법

```bash
npm install && npm run dev    # http://localhost:3000 (키 없이 바로)
npm test                      # 단위 테스트 123개
```

## 쓴 GenRank.com API와 매주 갱신

`https://www.genrank.com/api/v2`, 모두 `GET`. 데이터 옆마다 측정 주와 누를 수 있는 원본 링크(`<a href>`)를 답니다. 첫 화면의 첫 HTML에만 58개, 색인하는 341쪽 모두를 합쳐 1,968개(카테고리·브랜드·질문)입니다.

| 경로 | 쓰임 | 화면의 원본 링크 |
|---|---|---|
| `/questions/places-cafes--{지역}/results` | 만나기·걷기의 카페 | [종로 카페 질문](https://www.genrank.com/ko-kr/q/places-cafes--seoul-jongno) |
| `/categories/{key}/matrix`, `/graph` | AI별 브랜드 언급 수 | [카페](https://www.genrank.com/ko-kr/c/places-cafes) |
| `/runs`, `/models` | 최신 측정 주, AI 6곳 | |

```yaml
# .github/workflows/update-data.yml
on:
  schedule:
    - cron: '0 3 * * 1' # 매주 월요일 03:00 UTC = 12:00 KST (일요일 측정 이후)
#  → 응답을 data/에 저장 → 테스트 → 빌드 → 병합 → 재배포
```

```jsx
// components/MeetSamples.jsx: 열린 카페 이름은 브랜드 쪽, 횟수는 질문 쪽으로
<a href={c.url}>{c.name}</a> … <a href={c.qurl}>“{c.question}”</a>에 {c.trials}번 중 {c.times}번
// components/MeetBook.jsx: 숨은 카페 목록 바로 아래
<p>카페 출처 <a href={spot.url}>GenRank.com “{spot.question}”</a> {formatWeek(week)} 측정</p>
```

## 휴대폰 화면과 디자인

**가릴 때는 검은 펜, 열 때는 형광펜.** 390×844 휴대폰에서 잰 첫 화면입니다(왼쪽은 위에서부터 px). **제목부터 "만날 카페 숨기기"까지 스크롤 없이 한 화면에 들어오고**, 벗어나면 CI가 실패합니다. 약속을 잡으면 홈에서 예시·통계·카테고리를 치우고 약속, 연 카페 기록, 막힐 때 도움말만 남깁니다.

```text
  68  둘 다 모르는 카페에서 만나요   Black Han Sans 43px
 316  ➤ 나 850m  ▇▇▇▇▇▇  친구 600m ◄  펜 자국 = 숨긴 카페
 571  신촌 마포 [종로] 성수 송파 …
 710  30분 뒤 [1시간 뒤] 2시간 뒤 직접
 764  (      만날 카페 숨기기      )  큰 버튼은 하나, 818에서 끝
 ───  844 첫 화면 끝. 내리면: 종로에 숨은 카페 9곳 ▇▇ ▇▇▇ ▇▇  연 곳은 형광펜 이름
```

```css
/* app/globals.css 발췌 */
:root { --paper: #f7f8fa; --ink: #1b2030; --hl-claude: #ffb472; /* 형광 6색 = AI 6곳 */ }
body  { background: var(--paper); color: var(--ink); line-height: 1.65; word-break: keep-all; }
.tape { height: 1.15em; background: var(--ink); clip-path: polygon(0 12%, 3% 0, 40% 5%, 97% 0, …); } /* 손으로 그은 펜 */
.tour-list-link { padding: .85rem 0; border-bottom: 1px solid var(--line); } /* 목록은 카드 대신 가는 줄 */
.mt-spots { display: grid; grid-template-columns: repeat(5, 1fr); gap: .4rem; } /* 휴대폰: 동네 5칸 */
@media (min-width: 60rem) { .landing-hero { grid-template-rows: auto 1fr; } .landing-hero .mt { grid-area: quick; } } /* PC: 두 단 */
```

같은 첫 화면을 배포 사이트에서 폭마다 잰 값입니다(2027년 1월 2일, px).

| 화면 폭 | 제목 크기/줄 높이 | 본문 | 좌우 여백 | 동네 버튼(높이 44) | 큰 버튼 | 배치 |
|---|---|---|---|---|---|---|
| 360 | 40 / 47 | 16 / 25 | 16 | 폭 53, 5칸 | 289×54, 아래 끝 797 | 한 단 |
| 390 | 43 / 51 | 16 / 25 | 16 | 폭 59, 5칸 | 319×54, 아래 끝 818 | 한 단 |
| 768 | 56 / 66 | 16 / 25 | 168 | 폭 73, 5칸 | 393×54 | 가운데 한 단(432) |
| 1440 | 58 / 68 | 16 / 26 | 232 | 폭 79, 5칸 | 421×54 | 두 단(460 + 460) |

보라·파랑 그라데이션, 이모지, 색 띠 카드, 그림자, 유리 상자를 쓰지 않습니다. **CI가 PR마다 실제 Chrome으로 60화면(15개 주소 × 360·390·768·1440px)을 재서** 가로로 넘치거나, 버튼이 44px보다 낮거나, 글자 대비가 형광펜 위까지 4.5:1보다 낮거나, 버튼이 줄 끝에서 잘리면 실패합니다([check-phone.mjs](scripts/check-phone.mjs)).

## 페이지마다 다른 제목·설명·공유 그림

```jsx
// app/meet/[spot]/page.jsx generateMetadata 발췌
const title = `${s.region} 어딘가에서 만나요: 둘 다 모르는 카페 약속`;
return { title, description, openGraph: { title, description, images: [{ url: `/og/meet-${s.key}.png`, … }] } };
```

색인하는 341개 페이지의 **제목 341가지, 설명 341가지, 공유 그림 341가지**가 모두 다릅니다. 하나라도 겹치면 CI가 실패합니다([check-pages.mjs](scripts/check-pages.mjs)).

## 느린 응답·오류·빈 결과

```js
// components/WalkClient.jsx 발췌 (문구 일부 줄임)
useEffect(() => {                                  // 느린 응답: 4초가 넘으면 알린다
  if (phase !== 'locating') return undefined;
  const t = setTimeout(() => setSlow(true), 4000); // → "위치 신호를 찾는 데 평소보다 오래 걸려요"
  return () => clearTimeout(t);
}, [phase]);

const t = pickWalk(unopenedFirst(walkable(cafes, at, minutes), …), lastId);
if (!t) {                                          // 빈 결과: 가장 가까운 곳을 대신 알려 준다
  setPhase('idle');
  setMsg(`여기서 ${minutes}분 안에 걸어갈 카페를 찾지 못했어요. 가장 가까운 곳은 ${n.region}에 있고 …`);
  return null;
}

navigator.geolocation.getCurrentPosition(found, (e) => { // 실패: 12초 안에 못 잡거나 거부하면
  setPhase('idle');
  setMsg(e.code === 1 ? '위치 권한이 꺼져 있어요. …' : '위치를 확인하지 못했어요. 잠시 뒤 다시 누르세요.');
}, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
```

```js
// scripts/fetch-genrank.mjs get() 발췌: GenRank.com API가 늦거나 실패할 때
try {
  res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  text = await res.text();
} catch (err) { lastCode = err.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK'; await sleep(5000 * attempt); continue; }
if (res.status === 429 || res.status >= 500) { await sleep(retryAfter); continue; } // 네 번까지 시도
// 끝내 실패: data/genrank.json은 그대로 두고 data/status.json에 { ok: false, code }를 남긴다

// components/DataNotice.jsx: 그 기록을 읽어 모든 페이지 맨 위에 띄운다
const notice = dataNotice({ week, status, now: Date.now() }); // "주간 갱신에 실패했어요" + 이유
if (notice) return <div className="data-notice" role="alert">{notice.title} {notice.detail}</div>;
```

잘린 약속 링크와 지난 약속도 그 자리에서 알리고 새로 숨길 수 있습니다([MeetClient.jsx](components/MeetClient.jsx)). 안내 문구는 [/status](https://which-ai-to-ask.vercel.app/status/)에서 미리 볼 수 있습니다.

> AI 답변에 자주 등장하는 정도이며, 품질이나 판매 순위가 아닙니다. 점수와 비중은 이 서비스가 계산한 값입니다. GenRank.com 개발·영상 공모전 2027 개발 트랙 (1인)

## 만나기가 하는 일

1. **숨기기**: 고른 역에서 걸어서 20분 안, AI가 부른 카페 가운데 안 가 본 곳을 하나 뽑습니다. 시각은 30분·1시간·2시간 뒤나 다음 월요일 새 측정 전까지 직접 정합니다. 후보가 두 곳 이상인 동네 9곳에서만 엽니다 ([meet.js:58](lib/meet.js#L58) `hideCafe`)
2. **같은 약속 보내기**: 카페 번호 앞 8자리와 시각을 코드로 만듭니다. 두 휴대폰이 같은 코드에서 같은 카페를 찾습니다 ([meet.js:48](lib/meet.js#L48) `readMeet`)
3. **각자 화살표**: 방향과 거리는 자기 위치로 자기 휴대폰에서만 계산합니다. 3km보다 멀면 먼저 역까지 안내합니다
4. **늦지 않게**: 걷는 동안 약속보다 몇 분 일찍 또는 늦게 도착하는지 보여 주고, 늦으면 친구에게 바로 알립니다 ([meet.js:37](lib/meet.js#L37) `onTime`)
5. **반쪽 이름**: 도착하면 휴대폰이 진동하고, 약속을 만든 쪽에는 이름의 왼쪽 반, 친구 쪽에는 오른쪽 반이 열립니다 ([meet.js:82](lib/meet.js#L82) `halves`). 나란히 대서 읽고 "이름 열기"를 누르면 전체 이름이, 점수를 매기면 부른 AI가 열립니다. 친구가 늦으면 먼저 왔다고 알리거나 전체 이름을 바로 열 수 있습니다

확인한 것: 실제 Chrome 두 개를 휴대폰 두 대로 삼아, 흔들리는 GPS와 나침반 값을 넣고 **화면의 화살표만 읽어** 9개 동네 모두에서 같은 카페 앞까지 걸었습니다. 흐린 위치, 끊긴 신호, 다시 열린 화면, 늦은 약속까지 22가지를 `node scripts/walk-two-phones.mjs`로 다시 해 볼 수 있습니다([walk-two-phones.mjs](scripts/walk-two-phones.mjs)). 위치는 흉내 낸 값이며, 실제 거리에서 둘이 걸어 본 시험은 아직 하지 않았습니다.

## 걷기가 하는 일

1. **카페 위치 찾기**: 동네 질문에서 AI가 부른 가게를 OpenStreetMap에서 찾습니다. 다른 곳으로 안내하지 않도록 이름이 정확히 같고 한 곳뿐일 때만 써서, 1,107곳 중 93곳이 남습니다 ([walk.js:58](lib/walk.js#L58) `matchPlaces`)
2. **뽑기**: 직선거리 × 1.3 ÷ 분속 70m로 시간 안에 갈 곳만 남기고, 방금 본 곳을 피해 하나를 뽑습니다 ([walk.js:26](lib/walk.js#L26) `walkable`)
3. **안내**: 휴대폰 위치와 나침반으로 화살표를 돌립니다. 나침반이 없으면 북쪽이 위입니다. 길이 막히면 카카오맵 길찾기로 이어 갑니다
4. **도착**: 40m 안, GPS 오차가 크면 80m까지 도착으로 봅니다. 오차가 100m를 넘으면 도착으로 보지 않고 화살표를 멈춘 뒤 알립니다 ([walk.js:9](lib/walk.js#L9))
5. **밖이 아니어도**: 역을 고르면 8초 만에 도착까지 미리 볼 수 있습니다. 미리 보기 점수는 기록에 남기지 않습니다

위치는 휴대폰 안에서만 계산하고 어디에도 보내지 않습니다. 영업 여부는 확인하지 못해, 화면에서 이름을 먼저 볼 수 있게 했습니다. 지도 데이터 © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright) (ODbL)

## 데이터에서 더 찾은 것

13개 동네 "○○ 카페 추천해 줘" 답변(최근 4주, 동네마다 AI별 4번)을 합쳐 이 서비스가 계산했습니다. GenRank.com 순위 화면 하나만 봐서는 나오지 않는 값입니다 ([tour.js:164](lib/tour.js#L164) `regionalFacts`).

- **둘이 서로 다른 AI에게 물으면 같은 카페를 고를 확률 1.6%.** 동네마다 AI 두 곳씩 15짝에서, 각자 부른 횟수에 비례해 하나씩 고를 때 같은 카페일 확률을 구해 13개 동네를 평균 냈습니다. 제주·종로 0.4%, 둔산 4.9% ([tour.js:194](lib/tour.js#L194) `samePick`)
- **한 AI는 물을 때마다(4번 중 4번) 부르는데, 다른 AI 5곳은 4주 내내 한 번도 부르지 않은 카페가 36곳 있습니다.** 18곳이 Claude, 13곳이 네이버 AI탭의 단골이고 나머지 AI 4곳은 1~2곳입니다. 예: 강남 [아임뮤트 로스터리](https://www.genrank.com/ko-kr/e/%EC%95%84%EC%9E%84%EB%AE%A4%ED%8A%B8-%EB%A1%9C%EC%8A%A4%ED%84%B0%EB%A6%AC-seoul-gangnam)(Claude), 마포 [더블유오앤](https://www.genrank.com/ko-kr/e/%EB%8D%94%EB%B8%94%EC%9C%A0%EC%98%A4%EC%95%A4-seoul-mapo)(네이버 AI탭), 종로 [서울커피 익선](https://www.genrank.com/ko-kr/e/%EC%84%9C%EC%9A%B8%EC%BB%A4%ED%94%BC-%EC%9D%B5%EC%84%A0-seoul-jongno)(ChatGPT)
- **AI 6곳이 모두 부른 카페는 1,107곳 중 4곳뿐**: 강남 [셀렉티드닉스](https://www.genrank.com/ko-kr/e/%EC%85%80%EB%A0%89%ED%8B%B0%EB%93%9C%EB%8B%89%EC%8A%A4-seoul-gangnam), 신촌 [파이홀](https://www.genrank.com/ko-kr/e/%ED%8C%8C%EC%9D%B4%ED%99%80-seoul-seodaemun), 서면 [블랙업커피](https://www.genrank.com/ko-kr/e/%EB%B8%94%EB%9E%99%EC%97%85%EC%BB%A4%ED%94%BC-%EC%84%9C%EB%A9%B4%EB%B3%B8%EC%A0%90-busan-seomyeon), 둔산 [프랭크커핀바](https://www.genrank.com/ko-kr/e/%ED%94%84%EB%9E%AD%ED%81%AC%EC%BB%A4%ED%95%80%EB%B0%94-%EB%8C%80%EC%A0%84%EB%91%94%EC%82%B0%EC%A0%90-daejeon-dunsan). 886곳(80%)은 한 AI만 불렀습니다
- **같은 네이버인데 AI 브리핑과 AI탭이 함께 부른 카페는 6%** (471곳 중 28곳)
- **ChatGPT는 카페 추천 답 32번에서 스타벅스를 한 번도 꺼내지 않았습니다.** 다른 AI 5곳은 3~9번 꺼냈습니다 ([GenRank.com 카페](https://www.genrank.com/ko-kr/c/places-cafes))

그래서 어느 AI의 단골집이 내 입맛에 맞는지는 순위로 알 수 없고, 다녀와야 압니다.

## 투어가 하는 일

카페 이름은 보여 주고 어느 AI가 골랐는지만 가린 방식입니다.

1. **동네 고르기**: /tour에서 동네나 "내 위치로"를 누르면 카페 6곳이 바로 바뀝니다 ([`components/HomeTour.jsx`](components/HomeTour.jsx))
2. **오늘 갈 한 곳 뽑기**: 아직 안 간 카페 하나를 뽑아 카카오맵으로 보내고, 다녀와서 그 자리에서 점수를 매깁니다 ([tour.js:107](lib/tour.js#L107) `drawStop`)
3. **가린 카페 6곳**: AI마다 그 AI만 부른 가게 중 가장 자주 부른 곳을 겹치지 않게 하나씩 뽑아 순서를 섞습니다 ([tour.js:40](lib/tour.js#L40) `buildTour`)
4. **열기**: 두 곳 이상 매기면 AI별 평균으로 내 입맛에 맞는 AI를 알려 주고 ([tour.js:71](lib/tour.js#L71) `tourResult`), 카페마다 고른 AI, 부른 횟수, GenRank.com 가게 페이지를 보여 줍니다. 그 AI에게 같은 질문을 바로 물을 수 있습니다
5. **친구에게 같은 카페 보내기**: 주소(`?f=302100&w=20261227`)에는 점수만 담기고 친구 화면에서는 AI도 내 점수도 가려집니다. 친구가 두 곳을 매기면 점수를 나란히 놓습니다 ([tour.js:94](lib/tour.js#L94) `compareTours`)
6. **내 카페 기록**: 이름표를 연 점수가 동네와 주를 넘어 이 기기에 쌓입니다 ([tour.js:138](lib/tour.js#L138) `tallyTourLog`). 매주 월요일 카페 6곳이 새로 뽑혀 기록을 이어 가고, 캘린더 알림(.ics)도 받을 수 있습니다

함께 쓰는 화면: **[내 주변](https://which-ai-to-ask.vercel.app/near/)** 은 휴대폰 위치 반경 500m의 실제 카페(OpenStreetMap)를 AI별로 칠한 지도이고, **[답 점검](https://which-ai-to-ask.vercel.app/check/)** 은 AI에게 받은 답을 붙여 넣으면 빠진 이름을 알려 줍니다.

## 상황별 문구와 코드

| 상황 | 화면 문구 | 코드 |
|---|---|---|
| 위치 권한 거부 | "위치 권한이 꺼져 있어요. 동네를 골라 주세요." | [HomeTour.jsx:43](components/HomeTour.jsx#L43) |
| 근처에 투어 동네 없음 | "15km 안에 투어 동네가 없어요. 가장 가까운 곳은 …" | [HomeTour.jsx:40](components/HomeTour.jsx#L40) |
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

데이터마다 바로 옆에 그 데이터가 나온 GenRank.com 페이지를 답니다. 배포 HTML 345쪽에 첫 화면 링크까지 2,311개(서로 다른 주소 550개), 홈 첫 HTML에만 58개입니다.

| 화면의 데이터 | 옆에 붙는 링크 | 코드 |
|---|---|---|
| 투어 카페 6곳 | 질문 페이지 `/ko-kr/q/places-cafes--seoul-jongno` + 측정 주 | [HomeTour.jsx:66](components/HomeTour.jsx#L66), [TourClient.jsx:104](components/TourClient.jsx#L104) |
| 결과의 카페마다 (고른 AI, 부른 횟수) | 가게 페이지 `/ko-kr/e/…` | [TourClient.jsx:116](components/TourClient.jsx#L116) |
| 발견 문장마다 | 가게·질문·카페 카테고리 페이지 | [`components/TourFacts.jsx`](components/TourFacts.jsx) |
| 카테고리 26개, 브랜드 265개 | 카테고리 `/ko-kr/c/…`, 브랜드 `/ko-kr/e/…` | [`app/c/[key]/page.jsx`](app/c/%5Bkey%5D/page.jsx), [`app/b/[key]/page.jsx`](app/b/%5Bkey%5D/page.jsx) |

## 호출하는 GenRank.com API

모두 `GET https://www.genrank.com/api/v2…`, 헤더 `Authorization: Bearer $GENRANK_API_KEY`, 쿼리에 항상 `language=ko`. 호출 코드는 [`scripts/fetch-genrank.mjs` 46행 `get`](scripts/fetch-genrank.mjs#L46)입니다.

| 호출 (실제 경로와 파라미터) | 무엇에 쓰나 | 저장 위치 |
|---|---|---|
| `GET /api/v2/runs?language=ko` | 최신 측정 주차 확인 (화면의 "2026년 12월 27일 주 측정") | [`data/raw/runs.json`](data/raw/runs.json) |
| `GET /api/v2/models?language=ko` | 측정 AI 6곳의 키와 이름 | [`data/raw/models.json`](data/raw/models.json) |
| `GET /api/v2/categories/{key}/matrix?language=ko&limit=10&pin={brandId}…` | **핵심.** AI별 브랜드 언급·시도 횟수 → 물어볼 AI, 발견 | `data/raw/matrix-<key>.json` 26개 (예: [카페](data/raw/matrix-places-cafes.json)) |
| `GET /api/v2/categories/{key}/graph?language=ko&nodes=50&domains=15` | 한 답변에 함께 나온 브랜드, AI 답변이 출처로 든 사이트 | `data/raw/graph-<key>.json` 26개 (예: [카페](data/raw/graph-places-cafes.json)) |
| `GET /api/v2/questions/places-cafes--{지역}/results?language=ko` (13곳: seoul-jongno, seoul-seodaemun, busan-seomyeon, jeju …) | **동네 질문 "○○ 카페 추천해 줘"**: AI별 최근 4주 가게 언급(`cells_4w`) → 내 주변 지도의 "AI가 부른 가게", "36곳" 발견 | `data/raw/question-cafes-<동네>.json` 13개 (예: [신촌](data/raw/question-cafes-sinchon.json)), 가공본 `data/genrank.json`의 `regional` |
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
- 테스트 123개: 약속 코드·시각·숨기기, 걷기 방향·도착·지도 맞추기·카페 벽·방문 기록, 투어 뽑기·점수·친구 비교·뽑기·기록, 상호 합치기, 지도 겹치기, 답 점검, 갱신 실패 ([`test/`](test))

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
