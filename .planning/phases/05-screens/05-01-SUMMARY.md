---
phase: 05-screens
plan: 01
status: complete
completed: 2026-12-21
branch: feat/FE/screens
requirements: [LAND-01, TEST-01, TEST-02, RES-01, RES-02, RES-03, RES-04, RES-05, RES-06, RES-07, TYPE-01]
---

# Plan 05-01 Summary — 화면

## 디자인 (frontend-design)
- 콘셉트: 형광펜. AI 답변 속 브랜드 "언급"을 형광펜으로 칠하는 은유. AI마다 형광 색 하나(ChatGPT 민트, Claude 살구, Gemini 페리윙클, 구글 AI 개요 노랑, 네이버 브리핑 라임, 네이버 AI탭 핑크)
- 서체: 제목 Black Han Sans, 본문 IBM Plex Sans KR (next/font 자체 호스팅)
- 색: 종이 #F7F8FA, 잉크 #1B2030, 보조 #5B6275
- 피한 기본값: 보라 그라데이션, 그림자 카드, 대문자 라벨, → 버튼, 크림 배경

## 화면
- `/` 랜딩: 실제 카페 데이터로 "AI마다 유독 자주 꺼내는 이름" 형광펜 문장(브랜드·카테고리 GenRank 링크), 시작 버튼, 결과 유형 6개 목록, 데이터 설명, 출처·주차
- `/test` 10문항, 진행 바, 이전/다음, 선택 시 형광펜 애니메이션(reduced motion 존중), 질문 바뀔 때 제목으로 초점 이동
- `/result?p=` 결과 카드(유형·별명·6개 AI 일치율 막대·출처·주차), 공유(navigator.share → 클립보드), 이미지 저장(html-to-image), 다시 하기, 카테고리별 내 픽·가장 자주 언급한 AI·GenRank 카테고리/브랜드 링크, 계산 방법, 품질 순위 아님·자체 계산 안내. 잘못된 p → 테스트 처음으로 안내. 결과 페이지는 noindex
- `/type/[key]` 6개 정적 페이지: 유형 설명(재미용, 깎아내리지 않음), 그 AI가 6개 AI 중 가장 큰 비중으로 언급한 보기 브랜드(실제 데이터·링크), 다른 유형 링크
- 한국어 조사 자동 처리(`josa`): "네이버 AI 브리핑은", "Claude가"

## taste 다듬기 (design-taste-frontend)
- 점검 도구로 랜딩·유형 페이지 1440/390 확인
- 고친 것: 히어로 위 긴 설명문 → 질문 한 줄 + 아래 출처 캡션, 유형 링크 모음 → 별명 포함 목록(터치 영역 확대), 데스크톱 2단 히어로, "결과는 실제 AI 답변에서 나와요" 데이터 설명 섹션, 데스크톱 제목 3줄 → 2줄
- 최종 점검 결과 지적 사항 0
- taste의 "랜딩 8개 섹션" 기준은 1분 퀴즈 랜딩 성격에 맞지 않아 적용하지 않음 (CLAUDE.md: 충돌 시 frontend-design 결정 우선)

## Verification
| Criterion | Result |
|---|---|
| 모바일 폭 랜딩 → 테스트 → 결과 | ✓ 브라우저에서 10문항 진행, `/result/?p=12242302403` 이동 |
| 결과: 유형·일치율·6개 막대·카테고리별 근거·링크·주차·출처·안내 | ✓ |
| 잘못된 p → 안내 | ✓ `p=1999` |
| 이미지 저장 | ✓ "결과 카드 이미지를 저장했어요" (다운로드 시작 확인) |
| 유형 페이지 6개 | ✓ 정적 생성 |
| 콘솔 오류 | 없음 |
| `npm run build` 정적 export, 빌드 결과에 키 없음 | ✓ |
| 공유(navigator.share) 실제 기기 | 미확인 — Phase 7 QA에서 모바일로 확인 |

## 남은 일
- `SITE.url` 기본값은 임시(`genrank-ai-type.vercel.app`) → Phase 6 배포 주소로 교체(`NEXT_PUBLIC_SITE_URL`)
- 유형 설명 문구는 재미용 초안 — 사용자 검토 권장
