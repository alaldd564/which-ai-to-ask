#!/usr/bin/env node
// GenRank API v2 → data/raw/*.json (원본) + data/genrank.json (가공본)
// 사용: npm run fetch   (키: .env.local 또는 환경변수 GENRANK_API_KEY — CI는 GitHub Secrets)
//
// 안전 규칙
// - 호출 간 2.5초, 429 RATE_LIMITED·503 은 Retry-After 만큼 기다렸다 재시도, QUOTA_EXCEEDED 는 즉시 중단
// - 모든 호출·검증이 성공했을 때만 파일 교체. 실패하면 기존 data/ 그대로 두고 exit 1
// - 가공 결과가 이전과 같으면(fetchedAt 제외) 아무 파일도 바꾸지 않음 → 빈 갱신 커밋 방지
// - 키는 출력·저장하지 않음

import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { buildGenrankData, sameContent } from '../lib/genrank-transform.mjs';

const BASE = 'https://www.genrank.com/api/v2';
const CONFIG_PATH = path.join('config', 'categories.json');
const RAW_DIR = path.join('data', 'raw');
const OUT_PATH = path.join('data', 'genrank.json');
const EXPLORE_DIR = path.join(RAW_DIR, '_explore'); // gitignore: 전체 목록은 공개 저장소에 올리지 않음
const GAP_MS = Number(process.env.GENRANK_GAP_MS ?? 2500);
const MAX_RETRY = 4;
const PIN_MAX = 5;
const TOP_N = 10; // 카테고리 페이지 비교용 상위 브랜드 수

if (!process.env.GENRANK_API_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local');
const KEY = process.env.GENRANK_API_KEY;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastCall = 0;
let calls = 0;

class QuotaError extends Error {}

async function get(route, params = []) {
  const url = new URL(BASE + route);
  url.searchParams.set('language', 'ko');
  for (const [k, v] of params) url.searchParams.append(k, String(v));
  const label = url.pathname.replace('/api/v2', '');

  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    const wait = lastCall + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    calls++;

    let res;
    try {
      res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
    } catch (err) {
      console.warn(`  네트워크 오류 ${label}: ${err.message} (${attempt}/${MAX_RETRY})`);
      await sleep(5000 * attempt);
      continue;
    }
    const text = await res.text();
    let body = null;
    try { body = JSON.parse(text); } catch {}
    const stale = res.headers.get('x-genrank-stale');
    console.log(`${res.status} ${label}${stale ? ` (stale ${stale})` : ''} · 일 잔여 ${res.headers.get('x-quota-remaining') ?? '-'}`);

    if (res.ok) {
      if (!body) throw new Error(`${label}: JSON 아님`);
      return body;
    }
    if (res.status === 429 && body?.code === 'QUOTA_EXCEEDED') throw new QuotaError(`쿼터 소진: ${body.error}`);
    if (res.status === 429 || res.status === 503 || res.status >= 500) {
      const secs = Number(res.headers.get('retry-after') ?? body?.retry_after_seconds ?? 20 * attempt);
      console.warn(`  ${res.status} ${body?.code ?? ''} → ${secs}초 대기 후 재시도 (${attempt}/${MAX_RETRY})`);
      await sleep(secs * 1000 + 500);
      continue;
    }
    throw new Error(`${res.status} ${body?.code ?? ''} ${label}: ${body?.error ?? text.slice(0, 200)}`);
  }
  throw new Error(`재시도 초과: ${label}`);
}

async function readJson(p) {
  try { return JSON.parse(await readFile(p, 'utf8')); } catch { return null; }
}

async function writeAtomic(p, data) {
  const tmp = `${p}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  await rename(tmp, p);
}

async function main() {
  if (!KEY || !KEY.startsWith('grk_')) {
    throw new Error('GENRANK_API_KEY 가 없거나 형식(grk_...)이 아닙니다 (.env.local 또는 환경변수)');
  }
  const config = await readJson(CONFIG_PATH);
  const cats = config?.categories ?? [];

  // config 가 비어 있으면: 카테고리 고르기용 전체 목록만 저장하고 종료
  if (cats.length === 0) {
    await mkdir(EXPLORE_DIR, { recursive: true });
    const all = await get('/categories');
    await writeAtomic(path.join(EXPLORE_DIR, 'categories.json'), all);
    console.log(`config 가 비어 있어 /categories ${all.total ?? ''}개를 ${EXPLORE_DIR}/categories.json 에 저장했습니다.`);
    return;
  }

  // 1) 받기 — 이 단계에서는 아무 파일도 쓰지 않는다
  const runs = await get('/runs');
  const models = await get('/models');
  const matrices = {};
  for (const c of cats) {
    const pins = c.brands.slice(0, PIN_MAX).map((b) => ['pin', b.id]);
    if (c.brands.length > PIN_MAX) console.warn(`  ${c.key}: 선택지 ${c.brands.length}개 중 앞 ${PIN_MAX}개만 pin`);
    matrices[c.key] = await get(`/categories/${encodeURIComponent(c.key)}/matrix`, [['limit', TOP_N], ...pins]);
  }

  // 2) 가공·검증 — 실패하면 throw (기존 파일 유지)
  const { data, warnings } = buildGenrankData({ config, runs, models, matrices, fetchedAt: new Date().toISOString(), topN: TOP_N });
  for (const w of warnings) console.warn(`  경고: ${w}`);

  // 3) 변경 없으면 그대로 둔다
  const prev = await readJson(OUT_PATH);
  if (sameContent(prev, data)) {
    console.log(`변경 없음 (주차 ${data.week}) — 파일을 바꾸지 않았습니다. 호출 ${calls}회`);
    return;
  }

  // 4) 저장
  await mkdir(RAW_DIR, { recursive: true });
  await writeAtomic(path.join(RAW_DIR, 'runs.json'), runs);
  await writeAtomic(path.join(RAW_DIR, 'models.json'), models);
  for (const [key, m] of Object.entries(matrices)) await writeAtomic(path.join(RAW_DIR, `matrix-${key}.json`), m);
  await writeAtomic(OUT_PATH, data);
  console.log(`저장 완료: ${OUT_PATH} (주차 ${data.week}, 카테고리 ${data.categories.length}개, 호출 ${calls}회)${prev ? ` · 이전 주차 ${prev.week}` : ''}`);
}

main().catch((err) => {
  console.error(`실패: ${err.message}`);
  console.error(existsSync(OUT_PATH) ? `기존 ${OUT_PATH} 를 그대로 유지합니다.` : `${OUT_PATH} 가 아직 없습니다.`);
  process.exit(1);
});
