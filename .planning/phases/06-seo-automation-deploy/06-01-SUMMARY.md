---
phase: 06-seo-automation-deploy
plan: 01
status: code-complete (배포 대기)
completed: 2026-12-21
branches: [feat/FE/seo-og, chore/Infra/weekly-data-workflow]
requirements: [TYPE-02, SEO-01, SEO-02, OPS-01]
pending: [OPS-02]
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

## 사용자 작업 필요 (OPS-02)
1. 작업 브랜치들을 main에 병합 (PR)
2. GitHub Secrets `GENRANK_API_KEY` 등록, Actions가 PR을 만들 수 있게 설정
3. Vercel에서 저장소 연결 → 배포 주소 확인 → `NEXT_PUBLIC_SITE_URL` 설정(주소가 다르면)
4. 배포 후 확인: OG 이미지 응답 형식, 워크플로 수동 실행
