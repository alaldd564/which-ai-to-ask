// 빌드한 사이트(out/)를 실제 Chrome으로 열어 휴대폰·태블릿·데스크톱 배치를 잰다: node scripts/check-phone.mjs
// 가로 넘침, 버튼 높이, 글자 크기, 글자 대비(형광펜 위 포함), 줄 끝에서 잘린 버튼, 콘솔 오류, 휴대폰 첫 화면에 핵심 버튼이 다 들어오는지 보고 하나라도 어긋나면 실패로 끝난다 (CI에서 매번 실행).
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WIDTHS = [360, 390, 768, 1440];
const PATHS = ['/', '/meet/sinchon/', '/meet/gwanghwamun/', '/walk/', '/tour/', '/tour/gwanghwamun/', '/near/', '/check/', '/play/', '/findings/', '/c/places-cafes/', '/b/0dcec988/', '/ai/claude/', '/start/', '/status/'];
const LIMIT = { button: 44, font: 12, contrast: 4.5 };
const root = fileURLToPath(new URL('../out/', import.meta.url));
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

// 페이지 안에서 실행: 보이는 요소만 잰다
function measure() {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const name = (e) => `${e.className?.baseVal ?? e.className ?? e.tagName}`.slice(0, 24) + ' "' + e.textContent.trim().slice(0, 14) + '"';
  const rgb = (c) => { const m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0]; return m.length < 4 ? [...m, 1] : m; };
  const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const min = { button: [Infinity, ''], font: [Infinity, ''], contrast: [Infinity, ''] };
  const low = (k, v, e) => { if (v < min[k][0]) min[k] = [Math.round(v * 10) / 10, name(e)]; };
  document.querySelectorAll('button, .btn, summary, input:not([type=hidden]), select, textarea').forEach((e) => {
    if (seen(e) && !['checkbox', 'radio'].includes(e.type)) low('button', e.getBoundingClientRect().height, e);
  });
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const e = n.parentElement;
    if (!n.data.trim() || !seen(e) || e.closest('svg, script, style, [disabled]')) continue;
    const s = getComputedStyle(e);
    low('font', parseFloat(s.fontSize), e);
    let bg = null; let drawn = false;
    for (let p = e; p && !bg; p = p.parentElement) { const q = getComputedStyle(p); if (q.backgroundImage !== 'none') drawn = true; const c = rgb(q.backgroundColor); if (c[3] === 1) bg = c; }
    const pen = e.closest('.mark, .hl'); // 형광펜 위 글자는 펜 색과 견준다
    const hex = pen && getComputedStyle(pen).getPropertyValue('--hl').trim().match(/^#(..)(..)(..)$/);
    if (hex) bg = hex.slice(1).map((x) => parseInt(x, 16)); else if (drawn) continue;
    const a = lum(rgb(s.color)); const b = lum(bg ?? [255, 255, 255]);
    low('contrast', (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), e);
  }
  const out = [...document.querySelectorAll('svg text')].filter((t) => { const r = t.getBoundingClientRect(); const k = t.ownerSVGElement.getBoundingClientRect(); return r.width && (r.bottom > k.bottom + 0.5 || r.top < k.top - 0.5 || r.left < k.left - 0.5 || r.right > k.right + 0.5); }).map((t) => t.textContent);
  const cut = [...document.querySelectorAll('button')].filter((e) => { const p = e.parentElement; return seen(e) && p.scrollWidth > p.clientWidth + 1 && getComputedStyle(p).overflowX !== 'visible'; }).map(name);
  return { cut, over: document.documentElement.scrollWidth - innerWidth, height: document.documentElement.scrollHeight, out, go: Math.round(document.querySelector('.ht-go')?.getBoundingClientRect().bottom + scrollY), ...min };
}

const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.includes('..')) return res.writeHead(400).end();
  if (p.endsWith('/')) p += 'index.html';
  // Windows에서 빌드하면 미리 읽기 파일이 __next.tour.__PAGE__.txt 대신 __next.tour/__PAGE__.txt 로 나온다 (배포는 Linux라 해당 없음)
  if (!existsSync(join(root, p))) p = p.replace(/__next\.([^/]+)\.txt$/, (_, x) => `__next.${x.replaceAll('.', '/')}.txt`);
  try { const body = await readFile(join(root, p)); return res.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream' }).end(body); } catch { return res.writeHead(404).end(); }
});
await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
const base = `http://127.0.0.1:${server.address().port}`;

const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!chrome) { console.error('Chrome을 찾지 못했습니다. CHROME_PATH에 경로를 넣어 주세요.'); process.exit(1); }
const profile = mkdtempSync(join(tmpdir(), 'phone-'));
let proc;
const launch = () => new Promise((ok, no) => {
  proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-sandbox', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let log = '';
  const t = setTimeout(() => { proc.kill(); no(new Error('Chrome이 30초 안에 열리지 않음')); }, 30000);
  proc.stderr.on('data', (d) => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } });
});
// CI 서버가 붐비면 첫 시작이 늦을 때가 있어 한 번만 더 연다
const wsUrl = await launch().catch((e) => { console.warn(`${e.message}, 다시 엽니다`); return launch(); });
const ws = new WebSocket(wsUrl);
await new Promise((ok) => { ws.onopen = ok; });
let id = 0; const wait = new Map(); const on = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) { const w = wait.get(d.id); wait.delete(d.id); if (d.error) w.no(new Error(d.error.message)); else w.ok(d.result); } else on.get(d.sessionId)?.(d);
};
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { id += 1; wait.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

const rows = []; const jobs = [...PATHS];
async function tab() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  let loaded = () => {}; let errors = [];
  on.set(s, (d) => {
    if (d.method === 'Page.loadEventFired') loaded();
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.split('\n')[0] ?? d.params.exceptionDetails.text);
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push(`${d.params.entry.text} ${d.params.entry.url ?? ''}`.trim());
  });
  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable'].map((m) => send(m, {}, s)));
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
  for (let path = jobs.shift(); path; path = jobs.shift()) {
    for (const width of WIDTHS) {
      errors = [];
      await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 768 }, s);
      const done = new Promise((ok) => { loaded = ok; });
      await send('Page.navigate', { url: base + path }, s);
      await done;
      const r = await send('Runtime.evaluate', { expression: `document.fonts.ready.then(() => new Promise((ok) => setTimeout(ok, 250))).then(${measure})`, awaitPromise: true, returnByValue: true }, s);
      if (r.exceptionDetails) throw new Error(`${path}: ${r.exceptionDetails.exception?.description}`);
      rows.push({ path, width, errors: [...errors], ...r.result.value });
    }
  }
}
let code = 0;
try {
  await Promise.all([tab(), tab(), tab(), tab()]);
  const bad = rows.flatMap((r) => [
    r.path === '/' && r.width < 768 && !(r.go <= 844) && `첫 화면(844px) 밖으로 나간 '만날 카페 숨기기' 버튼: 아래 끝 ${r.go}px`,
    r.over > 0 && `가로로 ${r.over}px 넘침`,
    r.cut.length && `줄 끝에서 잘린 버튼 ${r.cut.join(', ')}`,
    r.out.length && `그림 밖으로 나간 글자 ${r.out.join(', ')}`,
    ...Object.entries(LIMIT).map(([k, v]) => r[k][0] !== null && r[k][0] < v && `${k} ${r[k][0]} < ${v}: ${r[k][1]}`),
    ...r.errors.map((e) => `콘솔 오류 ${e}`),
  ].filter(Boolean).map((t) => `${r.path} ${r.width}px  ${t}`));
  const min = (k, set) => Math.min(...set.map((r) => r[k][0] ?? Infinity));
  console.log('화면 폭   넘침   가장 낮은 버튼   가장 작은 글자   가장 낮은 대비   콘솔 오류');
  for (const w of WIDTHS) {
    const set = rows.filter((r) => r.width === w);
    console.log(`${String(w).padStart(5)}px   ${set.filter((r) => r.over > 0).length}건    ${min('button', set)}px            ${min('font', set)}px           ${min('contrast', set)}:1           ${set.reduce((n, r) => n + r.errors.length, 0)}건`);
  }
  console.log(`${PATHS.length}개 주소 × ${WIDTHS.length}가지 폭 = ${rows.length}화면, 어긋남 ${bad.length}건`);
  for (const b of bad) console.error(`어긋남  ${b}`);
  if (bad.length || rows.length !== PATHS.length * WIDTHS.length) code = 1;
} catch (e) { console.error(e.message); code = 1; }
const gone = new Promise((ok) => { proc.once('exit', ok); });
await send('Browser.close').catch(() => {});
await gone; server.close();
try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* 임시 폴더는 남아도 된다 */ }
process.exit(code);
