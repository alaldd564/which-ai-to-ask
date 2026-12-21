---
phase: 01-api-exploration
plan: 01
status: complete
completed: 2026-12-21
requirements: [DATA-01, DATA-02, DATA-03]
---

# Plan 01-01 Summary

- `scripts/explore-genrank.mjs`로 6개 엔드포인트 호출(모두 200), 원본은 `data/raw/_explore/`(gitignore)
- 필드 구조·표면 6개·측정 주차(2026-12-20)·URL 규칙을 `01-FIELDS.md`에 정리
- 키 노출 검사 통과: 실제 키 형태 문자열이 추적·미추적 파일, 저장된 응답 어디에도 없음. `.env.local` 미추적

## Verification
| Criterion | Result |
|---|---|
| raw 응답 저장 (categories, models, runs, category, rankings, matrix) | ✓ 6개 + `_log.json` |
| 필드 구조·표면 키 문서화 | ✓ `01-FIELDS.md` |
| 키 미노출 (`grk_` 실키 없음, `.env.local` 미추적) | ✓ |

## Decisions
- 탐색 원본(전체 카테고리 목록)은 지수 재배포 금지 규정 때문에 커밋하지 않음
- 유형 키는 model_id(모델 교체 시 변경) 대신 provider 기반 고정 키 사용
- 측정 주차는 GenRank 방식(일요일 날짜, `meta.week_start`)으로 표기
- 선택지 브랜드는 matrix 상위 자동 사용 대신 카테고리별 수동 고정 + `pin`

## Surprises
- matrix 행에 원두·국가명 등 비브랜드 항목이 섞임
- mentions가 작아(표면당 trials 32 중 0~11) 노이즈 큼
