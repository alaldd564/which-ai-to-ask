# GenRank API v2 — 실제 응답 필드 정리

수집: 2026-12-21, `node scripts/explore-genrank.mjs` (6회 호출, 모두 200, stale 없음)
원본: `data/raw/_explore/` (gitignore — 전체 카테고리 목록은 공개 저장소에 올리지 않음)
API 버전 2.11.2 · methodology_version **7.2**

## 측정 주차
- `/runs` → `runs[].{week_start, scope, status, completed_at}`
- 최신: **2026-12-20 national completed** (completed_at 2026-12-19T16:32Z = 12-20 01:32 KST)
  → 일요일 새벽에 확정됨. 월요일 12:00 KST 갱신이면 충분
- 데이터 응답의 `meta.week_start`도 2026-12-20 → 화면에 보여줄 주차는 `meta.week_start` (또는 rankings `week_start`)
- 화면 표기 예: "2026년 12월 20일 주 측정" (ISO 주차 `2026-W52`보다 GenRank 방식인 일요일 날짜가 정확)

## 측정 표면 6개 (`/models` = matrix `surfaces` 순서 동일)
| model_id | API name | 화면 이름(안) | weight |
|---|---|---|---|
| `openai/gpt-6-luna` | GPT-6 Luna | ChatGPT | 0.25 |
| `serpapi/naver-ai-overview` | Naver AI Briefing | 네이버 AI 브리핑 | 0.23 |
| `anthropic/claude-haiku-5.5` | Claude Haiku 5.5 | Claude | 0.19 |
| `google/gemini-3.5-flash-lite` | Gemini 3.5 Flash-Lite | Gemini | 0.16 |
| `serpapi/google-ai-overview` | Google AI Overviews | 구글 AI 개요 | 0.09 |
| `serpapi/naver-ai-mode` | Naver AI Tab | 네이버 AI탭 | 0.08 |

- model_id는 모델 교체 시 바뀜(retired 목록에 GPT-5.6 Luna 등) → **유형 키는 model_id가 아니라 provider 기반 고정 키**
  (`chatgpt`, `claude`, `gemini`, `google-aio`, `naver-briefing`, `naver-aitab`)로 매핑하고, 매핑은 `provider`+`collection`/이름으로 함
- `/models.models[]`: `model_id, name, provider, weight, effective_from, web_search, collection(api|serp)`

## `/categories`
- `total` 622, `categories[]`: `key, name_ko, name_en, level(1~3), geo_mode(null), parent_key, questions, regional_questions, brands, leaders[{id,slug,name,score}], match`
- level 1: 12개, 2: 141개, 3: 469개

## `/categories/{key}`
- `category`(위와 같은 형태), `ancestors[]`, `children[]`, `rollup{weeks_measured, latest_week, methodology_version}`

## `/categories/{key}/rankings`
- `week_start`, `previous_week`, `methodology_version`, `total`, `offset`
- `rankings[]`: `id, slug, name, rank, score, previous_rank`

## `/categories/{key}/matrix` (핵심)
- `window{from_week, to_week}` = 최근 4주 (2026-11-29 ~ 2026-12-20)
- `surfaces[]`: `model_id, name, role(scored), weight(정수 %)`
- `rows[]`: `id, slug, name, rank, pinned?, cells[{model_id, trials, mentions}], total{trials, mentions}`
- `trials`는 카테고리 전체 값으로 모든 행이 같음 (커피: 표면당 32 = 질문 8 × 4주)

### 커피(`products-food-coffee`) 예시 — 관찰
- 1위 스타벅스: 3/4/5/11/6/5 (ChatGPT/네이버브리핑/Claude/Gemini/구글/네이버탭)
- 행에 브랜드가 아닌 항목이 섞임: "Brazil Cerrado coffee bean", "브라질", "스타벅스 하우스 블렌드"
- 프랜차이즈(메가커피, 컴포즈커피)와 스페셜티 로스터(모모스, 프릳츠)가 한 카테고리에 섞임
- mentions 값이 작음(0~11) → 표면별 점유율 차이는 크지만 노이즈도 큼

## 다음 단계(Phase 2)에 주는 시사점
1. 선택지 브랜드는 matrix 상위를 자동으로 쓰지 말고 **카테고리별로 친숙한 브랜드 4~5개를 골라 id로 고정**(`pin` 파라미터로 순위 밖이어도 행 확보 가능)
2. 일반명사·제품 행(원두, 국가명) 제외 규칙 필요
3. 결과 차별화를 위해 **표면 간 언급 분포 차이가 큰 카테고리**를 우선
4. 점수: API는 count만 주고 share를 안 줌 → share/일치율은 "이 서비스가 GenRank.com 데이터로 계산한 값"으로 표기 (라이선스)

## URL 규칙 (링크용)
- 카테고리 `https://www.genrank.com/ko-kr/c/{key}` → `.../c/products-food-coffee`
- 브랜드 `https://www.genrank.com/ko-kr/e/{encodeURIComponent(slug)}` → slug가 한글(`스타벅스`)인 경우 인코딩 필수
- 실제 링크 열림 확인은 Phase 7 QA에서 (브라우저로 genrank.com은 링크 확인만)

## 한도 메모
- 6회 호출 후 남은 한도: 분 24 / 일 994 (해커톤 키 분당 30·하루 1,000 확인)
