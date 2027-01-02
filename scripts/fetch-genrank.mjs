#!/usr/bin/env node
// GenRank API v2 → data/raw/*.json (원본) + data/genrank.json (가공본)
// 사용: npm run fetch   (키: .env.local 또는 환경변수 GENRANK_API_KEY — CI는 GitHub Secrets)
//
// 언제 실행되나: .github/workflows/update-data.yml 이 매주 자동으로 돌린다
//   on.schedule.cron: '0 3 * * 1'  = 매주 월요일 12:00 KST, GenRank.com 일요일 측정 다음 날
//   → npm run fetch → 응답 저장(data/raw, data/genrank.json) → npm test → npm run build → main 병합 → Vercel 재배포
//
// 안전 규칙
// - 호출 간 2.5초, 429 RATE_LIMITED·503 은 Retry-After 만큼 기다렸다 재시도, QUOTA_EXCEEDED 는 즉시 중단
// - 모든 호출·검증이 성공했을 때만 파일 교체. 실패하면 기존 data/ 그대로 두고 exit 1
// - 가공 결과가 이전과 같으면(fetchedAt 제외) 아무 파일도 바꾸지 않음 → 빈 갱신 커밋 방지
// - 키는 출력·저장하지 않음
// - 매 실행 결과(성공·변경 없음·실패와 오류 종류)를 data/status.json 에 남긴다 → 화면에서 갱신 실패를 알린다

import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { buildGenrankData, sameContent } from '../lib/genrank-transform.mjs';
import { SPOTS } from '../lib/near.js';

const BASE = 'https://www.genrank.com/api/v2';
const CONFIG_PATH = path.join('config', 'categories.json');
const RAW_DIR = path.join('data', 'raw');
const OUT_PATH = path.join('data', 'genrank.json');
const STATUS_PATH = path.join('data', 'status.json');
const EXPLORE_DIR = path.join(RAW_DIR, '_explore'); // gitignore: 전체 목록은 공개 저장소에 올리지 않음
const GAP_MS = Number(process.env.GENRANK_GAP_MS ?? 2500);
const TIMEOUT_MS = Number(process.env.GENRANK_TIMEOUT_MS ?? 30000); // 응답이 없으면 끊고 다시 시도
const MAX_RETRY = 4;
const PIN_MAX = 5;
const TOP_N = 10; // 카테고리 페이지 비교용 상위 브랜드 수

if (!process.env.GENRANK_API_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local');
const KEY = process.env.GENRANK_API_KEY;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastCall = 0;
let calls = 0;

class QuotaError extends Error { code = 'QUOTA_EXCEEDED'; }
class ApiError extends Error {
  constructor(message, code) { super(message); this.code = code; }
}

async function get(route, params = []) {
  const url = new URL(BASE + route);
  url.searchParams.set('language', 'ko');
  for (const [k, v] of params) url.searchParams.append(k, String(v));
  const label = url.pathname.replace('/api/v2', '');

  let lastCode = 'NETWORK';
  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    const wait = lastCall + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    calls++;

    let res; let text;
    try {
      res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      text = await res.text();
    } catch (err) {
      lastCode = err.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK';
      console.warn(`  ${lastCode} ${label}: ${err.message} (${attempt}/${MAX_RETRY})`);
      await sleep(5000 * attempt);
      continue;
    }
    let body = null;
    try { body = JSON.parse(text); } catch {}
    const stale = res.headers.get('x-genrank-stale');
    console.log(`${res.status} ${label}${stale ? ` (stale ${stale})` : ''} · 일 잔여 ${res.headers.get('x-quota-remaining') ?? '-'}`);

    if (res.ok) {
      if (!body) throw new ApiError(`${label}: JSON 아님`, 'BAD_RESPONSE');
      return body;
    }
    if (res.status === 429 && body?.code === 'QUOTA_EXCEEDED') throw new QuotaError(`쿼터 소진: ${body.error}`);
    if (res.status === 429 || res.status === 503 || res.status >= 500) {
      const secs = Number(res.headers.get('retry-after') ?? body?.retry_after_seconds ?? 20 * attempt);
      console.warn(`  ${res.status} ${body?.code ?? ''} → ${secs}초 대기 후 재시도 (${attempt}/${MAX_RETRY})`);
      lastCode = body?.code || `HTTP_${res.status}`;
      await sleep(secs * 1000 + 500);
      continue;
    }
    throw new ApiError(`${res.status} ${body?.code ?? ''} ${label}: ${body?.error ?? text.slice(0, 200)}`, body?.code || `HTTP_${res.status}`);
  }
  throw new ApiError(`재시도 초과: ${label}`, lastCode);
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
  // 함께 언급된 브랜드·출처 사이트 (최근 4주)
  const graphs = {};
  for (const c of cats) {
    graphs[c.key] = await get(`/categories/${encodeURIComponent(c.key)}/graph`, [['nodes', 50], ['domains', 15]]);
  }

  // 동네 질문 "○○ 카페 추천해 줘" (내 주변 지도용). 하나가 실패해도 나머지는 계속, 이전 값 유지
  const regionals = {};
  for (const spot of SPOTS) {
    if (!spot.region) continue;
    try {
      regionals[spot.key] = await get(`/questions/${encodeURIComponent(`places-cafes--${spot.region}`)}/results`);
    } catch (err) {
      if (err.code === 'QUOTA_EXCEEDED') throw err;
      console.warn(`  동네 질문 ${spot.key}: ${err.code ?? err.message} (이전 값 유지)`);
    }
  }

  // 2) 가공·검증 — 실패하면 throw (기존 파일 유지)
  let built;
  try {
    built = buildGenrankData({ config, runs, models, matrices, graphs, regionals, fetchedAt: new Date().toISOString(), topN: TOP_N });
  } catch (err) {
    throw new ApiError(`검증 실패: ${err.message}`, 'VALIDATION');
  }
  const { data, warnings } = built;
  // 이번에 못 받은 동네는 이전 값을 그대로 둔다
  const prevData = await readJson(OUT_PATH);
  for (const [k, v] of Object.entries(prevData?.regional ?? {})) {
    if (!data.regional?.[k]) data.regional = { ...(data.regional ?? {}), [k]: v };
  }
  for (const w of warnings) console.warn(`  경고: ${w}`);

  // 3) 변경 없으면 그대로 둔다
  const prev = await readJson(OUT_PATH);
  if (sameContent(prev, data)) {
    console.log(`변경 없음 (주차 ${data.week}) — 파일을 바꾸지 않았습니다. 호출 ${calls}회`);
    return { week: data.week, changed: false };
  }

  // 4) 저장
  await mkdir(RAW_DIR, { recursive: true });
  await writeAtomic(path.join(RAW_DIR, 'runs.json'), runs);
  await writeAtomic(path.join(RAW_DIR, 'models.json'), models);
  for (const [key, m] of Object.entries(matrices)) await writeAtomic(path.join(RAW_DIR, `matrix-${key}.json`), m);
  for (const [key, g] of Object.entries(graphs)) await writeAtomic(path.join(RAW_DIR, `graph-${key}.json`), g);
  for (const [key, q] of Object.entries(regionals)) await writeAtomic(path.join(RAW_DIR, `question-cafes-${key}.json`), q);
  await writeAtomic(OUT_PATH, data);
  console.log(`저장 완료: ${OUT_PATH} (주차 ${data.week}, 카테고리 ${data.categories.length}개, 호출 ${calls}회)${prev ? ` · 이전 주차 ${prev.week}` : ''}`);
  return { week: data.week, changed: true };
}

/** 실행 결과 기록. 키·원문 오류 메시지는 남기지 않고 오류 종류(code)만 남긴다 */
async function writeStatus(result) {
  const prev = await readJson(STATUS_PATH);
  const shown = (await readJson(OUT_PATH))?.week ?? null;
  const now = new Date().toISOString();
  const status = result.ok
    ? { checkedAt: now, ok: true, changed: result.changed, dataWeek: shown, lastSuccessAt: now, calls }
    : { checkedAt: now, ok: false, code: result.code, dataWeek: shown, lastSuccessAt: prev?.lastSuccessAt ?? null, calls };
  await writeAtomic(STATUS_PATH, status);
}

main().then(async (r) => {
  if (r) await writeStatus({ ok: true, changed: r.changed });
}).catch(async (err) => {
  console.error(`실패: ${err.message}`);
  if (KEY) await writeStatus({ ok: false, code: /^[A-Z0-9_]{2,40}$/.test(err.code ?? '') ? err.code : 'UNKNOWN' }).catch(() => {});
  console.error(existsSync(OUT_PATH) ? `기존 ${OUT_PATH} 를 그대로 유지합니다.` : `${OUT_PATH} 가 아직 없습니다.`);
  process.exit(1);
});
