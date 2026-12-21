#!/usr/bin/env node
// 카테고리 고르기용: 후보 카테고리의 matrix(상위 30개 브랜드)를 data/raw/_explore/candidates/ 에 저장한다.
// 사용: node scripts/fetch-candidates.mjs <카테고리키> [<카테고리키> ...]
// 이미 받은 후보는 건너뛴다(--force 로 다시 받기). 키는 출력·저장하지 않는다. _explore 는 gitignore.

import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const BASE = 'https://www.genrank.com/api/v2';
const OUT_DIR = path.join('data', 'raw', '_explore', 'candidates');
const GAP_MS = 2500;

if (!process.env.GENRANK_API_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local');
const KEY = process.env.GENRANK_API_KEY;
if (!KEY || !KEY.startsWith('grk_')) {
  console.error('GENRANK_API_KEY 가 없거나 형식(grk_...)이 아닙니다.');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const force = process.argv.includes('--force');
const keys = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (keys.length === 0) {
  console.error('사용: node scripts/fetch-candidates.mjs <카테고리키> ...');
  process.exit(1);
}

await mkdir(OUT_DIR, { recursive: true });
for (const key of keys) {
  const out = path.join(OUT_DIR, `${key}.json`);
  if (existsSync(out) && !force) { console.log(`건너뜀 ${key} (이미 있음)`); continue; }
  for (let attempt = 1; attempt <= 3; attempt++) {
    const url = new URL(`${BASE}/categories/${encodeURIComponent(key)}/matrix`);
    url.searchParams.set('language', 'ko');
    url.searchParams.set('limit', '30');
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
    const text = await res.text();
    console.log(`${res.status} ${key} · 일 잔여 ${res.headers.get('x-quota-remaining') ?? '-'}`);
    if (res.ok) { await writeFile(out, text, 'utf8'); break; }
    let body = {};
    try { body = JSON.parse(text); } catch {}
    if (body.code === 'QUOTA_EXCEEDED') { console.error('쿼터 소진, 중단'); process.exit(1); }
    if (res.status === 429 || res.status >= 500) {
      const secs = Number(res.headers.get('retry-after') ?? 20 * attempt);
      await sleep(secs * 1000 + 500);
      continue;
    }
    console.error(`  실패: ${body.code ?? ''} ${body.error ?? text.slice(0, 200)}`);
    break;
  }
  await sleep(GAP_MS);
}
