---
phase: 06-seo-automation-deploy
plan: 01
status: complete
completed: 2026-12-21
branches: [feat/FE/seo-og, chore/Infra/weekly-data-workflow]
requirements: [TYPE-02, SEO-01, SEO-02, OPS-01, OPS-02]
---

# Plan 06-01 Summary — SEO·자동화 (배포 전)

## 검색 노출 (feat/FE/seo-og)
- `app/sitemap.js`: 홈, 빠른 시작, 카테고리 26, AI 프로필 6 = 34개 URL. `/me`는 제외
- `app/robots.js`: 전체 허용, `/me/` 제외, sitemap 위치
- 페이지별 title·description·canonical·OG·twitter (카테고리·AI 페이지는 실제 데이터로 설명 생성)
- OG·twitter 이미지 33개: `app/og/[file]/route.jsx` + `lib/og.jsx` + `next/og`로 빌드 때 `/og/*.png` 정적 생성(1200×630), 페이지 메타에 직접 지정. 한글 글꼴은 빌드 때 Google Fonts에서 쓰인 글자만 받음(실패해도 빌드 계속)
- 홈 JSON-LD(WebSite + 카테고리 ItemList), 404 페이지
- (배포 후 수정) 처음엔 파일 규칙 `opengraph-image`를 썼으나, 확장자가 없어 Vercel에서 trailingSlash 308 리다이렉트 + `application/octet-stream`으로 나가 `.png` 라우트로 교체 (`fix/FE/og-image-extension`)

## 자동화 (chore/Infra/weekly-data-workflow)
- `.github/workflows/update-data.yml`: 매주 월 03:00 UTC + 수동. npm ci → 테스트 → fetch(Secrets 키) → 변경 시 테스트·빌드 → `chore/BE/Batch/weekly-data-update-<주차>-<실행번호>` 브랜치 커밋 → PR → 병합(merge commit) → Vercel 자동 재배포
- `.github/workflows/ci.yml`: PR·main 푸시마다 테스트·정적 빌드·빌드 결과 키 검사

## Verification
| Criterion | Result |
|---|---|
| sitemap·robots 정적 export 포함 | ✓ `out/sitemap.xml`(34 URL), `out/robots.txt` |
| 페이지별 고유 메타·OG 이미지 | ✓ 정적 페이지 105개 생성, OG PNG 1200×630 확인(홈·카테고리·AI) |
| 워크플로 YAML 문법 | ✓ (파이썬 yaml 파서) — 실제 실행은 Secrets 등록 후 수동 실행으로 확인 |
| 404 | ✓ |
| 테스트 27/27, 빌드 결과 키 없음 | ✓ |

## 배포 (OPS-02)
- 배포 주소: https://which-ai-to-ask.vercel.app (Vercel, main 자동 배포, PR마다 미리보기 배포)
- 작업 브랜치 11개 → PR #1~#11 merge commit으로 main 병합 (gh CLI), OG 수정 PR #12
- 저장소 설정: Secret `GENRANK_API_KEY` 등록(사용자), Actions 쓰기 권한·PR 생성 허용
- 배포 확인: 모든 페이지 200, 없는 주소 404, sitemap·robots 200, `/og/*.png` 200 + image/png, 모바일 빠른 시작 → 내 길잡이 정상, 콘솔 오류 없음
- 주간 갱신 수동 실행(run 50761391897): API 28회 200, 같은 주차라 "변경 없음"으로 정상 종료
- 아직 실제로 안 탄 경로: 데이터가 바뀐 주의 브랜치→PR→병합 단계 (다음 주 월요일 2026-12-28 첫 실행에서 확인)
