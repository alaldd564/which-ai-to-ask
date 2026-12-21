# GenRank AI 성향 테스트

## What This Is

사용자가 친숙한 카테고리(커피, 편의점, 배달앱 등)마다 마음에 드는 브랜드를 고르면, 6개 AI 서비스(ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭)가 실제로 어떤 브랜드를 많이 언급하는지(GenRank.com API 데이터)와 비교해 "당신은 Claude형" 같은 결과 카드를 보여주는 웹 서비스. GenRank.com 개발·영상 공모전 2027 개발 트랙 1인 출품작.

## Core Value

내 브랜드 취향이 어느 AI의 실제 언급 패턴과 가장 닮았는지, GenRank.com 데이터로 근거를 보여주며 공유하고 싶은 결과로 돌려준다.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] GenRank API v2 응답을 저장·가공해 정적 데이터(`data/genrank.json`)로 만든다 (주간 자동 갱신)
- [ ] 8~10개 카테고리 브랜드 선택 테스트 (모바일 우선)
- [ ] 6개 AI별 일치율과 결과 유형, 카테고리별 근거를 보여주는 결과 화면 (URL 공유 = 같은 결과)
- [ ] 데이터가 보이는 모든 곳에 GenRank.com 링크·측정 주차·출처 표기
- [ ] AI 유형별 정적 페이지 6개 + SEO(메타, sitemap, robots, OG)
- [ ] Vercel 배포 + GitHub Actions 주간 갱신
- [ ] README(작품 소개, 데이터 출처, 동작 원리, AI 도구 사용 범위)

### Out of Scope

- 클라이언트에서 GenRank API 직접 호출 — API 키 노출 위험
- genrank.com 화면 스크래핑 — 대회 규정 위반(키 정지 사유)
- 지수 전체 재배포·원본 데이터 일괄 다운로드 기능 — 대회 규정 금지
- 로그인/계정, 서버 DB — 정적 사이트로 충분, 마감 짧음
- AI 순위를 품질·판매 순위로 표현 — 감점 요인
- 시연 영상 제작 자체 — 2027-01-05 이후 영상 트랙 작업으로 분리

## Context

- 공모전: 접수 마감 2027-01-11 23:59 KST, 확산(인기상) 집계 2027-01-15 18:00 → 최대한 일찍 배포
- 제작 목표 기간: 2026-12-22 ~ 2027-01-04
- 심사 10개 항목 중 "데이터의 새 쓰임"(동점 시 우선)과 "GenRank.com 연결"이 핵심
- "GenRank.com 연결" 만점: 모든 데이터 표시 위치에 카테고리/브랜드/질문 페이지 링크, 측정 주차 표시, API 응답 저장 + 새 주차 갱신
- API 필드 이름은 추측하지 않고 실제 응답을 `data/raw/`에 저장한 뒤 확인
- 상세 스펙: 저장소 루트 `CLAUDE.md` (이 문서의 기준 스펙)

## Constraints

- **Tech stack**: Next.js App Router + `output: 'export'` 정적 사이트, Vercel 배포 — 서버 없이 키를 숨기기 위해
- **API 한도**: 분당 30 / 하루 1,000 / 월 10,000, 호출 간 2.5초 — 대회 계정 한도
- **Security**: API 키는 `.env.local`(gitignore)과 GitHub Secrets에만. 코드·커밋·채팅에 절대 노출 금지 — 노출 시 실격
- **Data access**: GenRank 데이터는 오직 API로. 브라우저로 genrank.com은 링크 동작 확인만
- **Timeline**: 2027-01-04까지 배포, 1인 작업 — 단계는 7개 이하
- **Compliance**: 화면에 "출처: GenRank.com", "AI 답변에 자주 등장하는 정도이며 품질 순위가 아닙니다" 안내
- **Repo**: GitHub 공개 저장소, 제출 커밋만 심사

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| 정적 export + 빌드 시 데이터 내장 | 키 노출 방지, 안정성, 무료 호스팅 | — Pending |
| GitHub Actions 주간 갱신 커밋 | "새 주차 데이터로 갱신" 증거가 커밋 이력으로 남음 | — Pending |
| 점수 = 카테고리별 언급 점유율 평균 (α=1 평활), 일치율은 공통 분모로 0~100 | 단순·설명 가능, 시뮬레이션상 유형 분포 9.7~23.1%로 고름 | ✓ Good (Phase 4) |
| 선택을 URL `p` 파라미터에 인코딩 | 서버 없이 공유 링크 = 같은 결과 | — Pending |
| GSD 사전 리서치 생략 | 스펙이 구체적이고 API 구조는 실제 응답으로 확인 | — Pending |
| 디자인: frontend-design 주도, 랜딩·유형 페이지는 taste로 다듬기 | CLAUDE.md 스킬 역할 분담 | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-21 after initialization*
