---
phase: 02-category-selection
plan: 01
status: complete
completed: 2026-12-21
branch: feat/BE/Batch/select-categories
requirements: [CAT-01, CAT-02]
---

# Plan 02-01 Summary

- 후보 20개 카테고리 matrix 수집(20회 호출, 모두 200, 일 잔여 974)
- 10개 카테고리 × 4~5개 선택지(총 48개)를 `config/categories.json`에 id·slug·화면 라벨·질문 문구와 함께 고정
- 선정 근거·제외 이유·다음 단계 메모: `02-SELECTION.md`

## Verification
| Criterion | Result |
|---|---|
| 8~10개 카테고리 | ✓ 10개 |
| 카테고리별 4~5개, 표면 간 언급 차이 | ✓ 각 카테고리에서 1위 표면 4~5종, 전부 0인 카테고리 없음 |
| 선정 근거 기록 | ✓ 02-SELECTION.md |

## Decisions
- CLAUDE.md 예시 중 편의점(데이터 없음), 배달앱·패스트푸드(분별력 낮음)는 제외, 과자·탄산·음악 앱·쇼핑 앱 추가
- share 분모 = 선택지 브랜드 언급 합
- 노이즈 큰 카테고리 스무딩은 Phase 4에서 결정
