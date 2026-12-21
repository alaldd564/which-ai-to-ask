---
phase: 04-score-logic
plan: 01
status: complete
completed: 2026-12-21
branch: feat/FE/score-logic
requirements: [SCORE-01, SCORE-02, SCORE-03]
---

# Plan 04-01 Summary — 점수 로직

## 만든 것
- `lib/score.js` `computeResult(data, picks, {alpha})` → 결과 유형, 동점 여부, 6개 표면 순위(score·rate), 카테고리별 share·최다 언급 표면, 건너뛴 카테고리
- `lib/picks.js` 선택 ↔ `p` 파라미터 (`"1"` 버전 + 카테고리 순서대로 선택지 번호 한 자리). 잘못된 p → null (Phase 5 RES-06에서 사용)
- `scripts/simulate-types.mjs` 무작위 선택 분포 점검 (주간 갱신 후 확인용)
- `test/score.test.mjs` 11개 (전체 `npm test` 19개 통과)

## 계산 규칙
- share(s,c) = (m(s,b)+α) / (Σ선택지 m(s,·) + α·n), **α=1** (가산 평활). α=0 이면 CLAUDE.md 원식, 분모 0 → 0
- score(s) = 답한 카테고리 share 평균 → 최고점이 유형 (CLAUDE.md 그대로)
- rate(s) = 100 × score(s) / M, M = 표면별 "가장 맞게 골랐을 때 점수"의 최댓값 → 모든 표면 같은 분모라 순위 보존, 0~100
- 동점(1e-9): 카테고리별 1위 횟수 → surfaces 순서(ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭)
- 누락: 없는 카테고리·브랜드는 skipped, 유효 0개면 null. 특정 카테고리에 표면 데이터 없으면 그 표면 평균에서만 제외

## 시뮬레이션 (2026-12-20 주, 무작위 20,000회)
| 방식 | ChatGPT | Claude | Gemini | 구글 AI 개요 | 네이버 브리핑 | 네이버 AI탭 |
|---|---|---|---|---|---|---|
| 평균 share, α=1 (채택) | 16.5 | 23.1 | 14.3 | 9.7 | 16.9 | 19.5 |
| 평균 share, α=0 | 15.2 | 21.0 | 13.7 | 8.8 | 20.3 | 21.0 |
| 표면별 정규화, α=1 (기각) | 3.4 | 43.6 | 21.0 | 18.2 | 7.3 | 6.4 |
- 1위 일치율 분포(α=1): 최소 53 · 중앙 72 · 최대 98. 동점 0%
- α=1은 분포를 거의 바꾸지 않으면서 표본 작은 셀(과자 네이버 브리핑 합 5 등)의 흔들림을 줄임

## Verification
| Criterion | Result |
|---|---|
| `npm test` 통과 | ✓ 19/19 |
| 분모 0·동점·누락 테스트 | ✓ |
| 실제 genrank.json으로 6개 점수·유형 산출 | ✓ (테스트 + 시뮬레이션) |
