#!/usr/bin/env node
// Phase 1 — GenRank API v2 원본 탐색.
// 응답 본문을 그대로 data/raw/_explore/ 에 저장해 실제 필드 구조를 확인한다.
// 사용: node scripts/explore-genrank.mjs [후보카테고리검색어=커피]
// 키는 .env.local 의 GENRANK_API_KEY 에서만 읽고, 어디에도 출력·저장하지 않는다.

import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const BASE = 'https://www.genrank.com/api/v2';
const OUT_DIR = path.join('data', 'raw', '_explore');
const GAP_MS = 2500; // 대회 한도(분당 30) 안쪽으로 호출 간격 유지
const MAX_RETRY = 3;

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const KEY = process.env.GENRANK_API_KEY;
if (!KEY || !KEY.startsWith('grk_')) {
  console.error('GENRANK_API_KEY 가 없거나 형식(grk_...)이 아닙니다. .env.local 을 확인하세요.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];
let lastCall = 0;

async function get(route, params = {}) {
  const url = new URL(BASE + route);
  url.searchParams.set('language', 'ko');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    const wait = lastCall + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();

    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
    const text = await res.text();
    const h = (n) => res.headers.get(n);
    const entry = {
      route: url.pathname.replace('/api/v2', '') + url.search,
      status: res.status,
      at: new Date().toISOString(),
      rateRemaining: h('x-ratelimit-remaining'),
      quotaRemaining: h('x-quota-remaining'),
      monthRemaining: h('x-quota-month-remaining'),
      stale: h('x-genrank-stale'),
    };
    log.push(entry);
    console.log(`${entry.status} ${entry.route} (분 ${entry.rateRemaining ?? '-'} / 일 ${entry.quotaRemaining ?? '-'} 남음)`);

    if (res.status === 429 || res.status === 503) {
      let body = {};
      try { body = JSON.parse(text); } catch {}
      if (body.code === 'QUOTA_EXCEEDED') throw new Error(`쿼터 소진: ${body.error}`);
      const secs = Number(h('retry-after') ?? body.retry_after_seconds ?? 30);
      console.log(`  → ${res.status} ${body.code ?? ''}: ${secs}초 대기 후 재시도 (${attempt}/${MAX_RETRY})`);
      await sleep(secs * 1000 + 500);
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${entry.route}: ${text.slice(0, 300)}`);
    return JSON.parse(text);
  }
  throw new Error(`재시도 초과: ${route}`);
}

async function save(name, data) {
  await writeFile(path.join(OUT_DIR, `${name}.json`), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

async function main() {
  const query = process.argv[2] ?? '커피';
  await mkdir(OUT_DIR, { recursive: true });

  const categories = await get('/categories');
  await save('categories', categories);

  await save('models', await get('/models'));
  await save('runs', await get('/runs'));

  // 후보 카테고리: 이름에 검색어가 들어간 카테고리 중 브랜드가 가장 많은 것
  const list = categories.categories ?? [];
  const cand = list
    .filter((c) => (c.name_ko ?? '').includes(query) || (c.key ?? '').includes(query))
    .sort((a, b) => (b.brands ?? 0) - (a.brands ?? 0))[0];
  if (!cand) {
    console.log(`"${query}" 에 맞는 카테고리가 없습니다. categories.json 을 보고 다른 검색어로 다시 실행하세요.`);
  } else {
    console.log(`후보 카테고리: ${cand.key} (${cand.name_ko}, 브랜드 ${cand.brands})`);
    const k = encodeURIComponent(cand.key);
    await save(`category-${cand.key}`, await get(`/categories/${k}`));
    await save(`rankings-${cand.key}`, await get(`/categories/${k}/rankings`, { limit: 20 }));
    await save(`matrix-${cand.key}`, await get(`/categories/${k}/matrix`, { limit: 15 }));
  }

  await save('_log', log);
  console.log(`완료: ${OUT_DIR} 에 저장 (호출 ${log.length}회)`);
}

main().catch(async (err) => {
  console.error('실패:', err.message);
  try { await save('_log', log); } catch {}
  process.exit(1);
});
