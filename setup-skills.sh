#!/usr/bin/env bash
# GenRank AI 성향 테스트 — Claude Code 스킬 설치 (프로젝트 폴더에서 실행)
set -e

# 1) get-shit-done: 이 프로젝트(./.claude)에만 설치
npx get-shit-done-cc@latest --claude --local

# 2) find-skills
npx -y skills add vercel-labs/skills --skill find-skills --agent claude-code

# 3) agent-browser: 스킬 + CLI + 크롬
npx -y skills add vercel-labs/agent-browser --skill agent-browser --agent claude-code
npm install -g agent-browser
agent-browser install

# 4) taste (design-taste-frontend)
npx -y skills add Leonxlnx/taste-skill --skill design-taste-frontend --agent claude-code

echo ""
echo "완료. 이제 claude 를 실행하고 아래 두 줄을 입력하세요:"
echo "  /plugin install frontend-design@claude-plugins-official"
echo "  /reload-plugins"
echo "확인: /gsd:help  (GSD 명령이 보이면 정상)"
