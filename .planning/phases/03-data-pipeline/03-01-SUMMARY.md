---
phase: 03-data-pipeline
plan: 01
status: complete
completed: 2026-12-21
branch: feat/BE/Batch/fetch-genrank-pipeline
requirements: [PIPE-01, PIPE-02, PIPE-03, PIPE-04]
---

# Plan 03-01 Summary

- `lib/genrank-transform.mjs`: 표면 고정 키 매핑, URL 생성(한글 slug 인코딩), 최신 completed 주차, 가공·검증, 내용 비교
- `scripts/fetch-genrank.mjs` (`npm run fetch`): `/runs`, `/models`, 카테고리 10개 `/matrix?limit=1&pin=…` = 12회 호출
- `data/genrank.json` 생성: 주차 2026-12-20, methodology 7.2, 표면 6개, 카테고리 10개·브랜드 48개, 카테고리·브랜드 GenRank URL, 집계 기간(window)
- `data/raw/`: runs, models, matrix-<key> ×10 (선택 카테고리 pin 결과만 — 전체 지수 아님)
- `npm test`: 가공 로직 단위 테스트 8개 통과

## Verification
| Criterion | Result |
|---|---|
| 실행 후 CLAUDE.md 형태 genrank.json | ✓ (week, fetchedAt, methodology, surfaces, categories[brands, matrix{brandId:{surface:{mentions,attempts}}}]) |
| URL·주차 포함 | ✓ 카테고리·브랜드 url, 전체·카테고리별 week, window |
| 키 없음/잘못된 키(401) → 기존 파일 유지 | ✓ 해시 비교로 data/ 변화 없음, exit 1 |
| 변경 없으면 파일 그대로 | ✓ 재실행 시 "변경 없음", 해시 동일 |
| 2.5초 간격 | ✓ GAP_MS 2500 (12회 ≈ 30초) |
| 429 재시도 | 코드 경로만 확인 (실제 429 유발은 한도 낭비라 생략). QUOTA_EXCEEDED는 즉시 중단 |

## Decisions
- `/categories` 전체 저장(config 비었을 때)은 gitignore 경로 `data/raw/_explore/`로 — 재배포 금지 규정
- 주차 표기는 `YYYY-MM-DD`(일요일) — CLAUDE.md 예시의 `2026-W52` 대신 GenRank 원래 표기
- 브랜드 병합 시 slug로 추적하고 경고(config 갱신 필요), 유효 브랜드 3개 미만이면 전체 실패 처리
