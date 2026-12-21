#!/usr/bin/env node
// 무작위 선택 N번으로 결과 유형 분포·일치율 범위·동점 비율을 확인 (데이터 갱신 후 점검용)
// 사용: node scripts/simulate-types.mjs [N=20000] [alpha=1]
import { readFileSync } from 'node:fs';
import { computeResult } from '../lib/score.js';

const N = Number(process.argv[2] ?? 20000);
const alpha = Number(process.argv[3] ?? 1);
const data = JSON.parse(readFileSync('data/genrank.json', 'utf8'));

let seed = 42;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

const count = Object.fromEntries(data.surfaces.map((s) => [s.key, 0]));
let ties = 0;
const topRates = [];
for (let k = 0; k < N; k++) {
  const picks = Object.fromEntries(data.categories.map((c) => [c.key, c.brands[Math.floor(rnd() * c.brands.length)].id]));
  const r = computeResult(data, picks, { alpha });
  count[r.type]++;
  if (r.tie) ties++;
  topRates.push(r.ranking[0].rate);
}
topRates.sort((a, b) => a - b);
const pct = (q) => topRates[Math.floor(q * (N - 1))];

console.log(`주차 ${data.week} · N=${N} · α=${alpha}`);
for (const s of data.surfaces) console.log(`  ${s.name.padEnd(12)} ${(100 * count[s.key] / N).toFixed(1).padStart(5)}%`);
console.log(`1위 일치율: 최소 ${topRates[0]} · 10% ${pct(0.1)} · 중앙 ${pct(0.5)} · 90% ${pct(0.9)} · 최대 ${topRates.at(-1)}`);
console.log(`동점 비율: ${(100 * ties / N).toFixed(2)}%`);
