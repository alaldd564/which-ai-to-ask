// 휴대폰 두 대로 만나는 과정을 실제 Chrome에서 끝까지 걸어 본다: node scripts/walk-two-phones.mjs [주소]
// 흔들리는 GPS와 나침반 값을 넣고, 걷는 쪽은 카페 위치를 모른 채 화면의 화살표 각도만 읽어 따라간다.
// 주소를 주지 않으면 배포된 사이트를 연다. 위치와 나침반은 흉내 낸 값이라 실제 거리에서 걸은 시험은 아니다.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] ?? 'https://which-ai-to-ask.vercel.app').replace(/\/$/, '');
const SPOTS = { sinchon: [37.5552, 126.9369], hongdae: [37.5572, 126.9245], gwanghwamun: [37.571, 126.9769], seongsu: [37.5446, 127.0559], jamsil: [37.5133, 127.1001], gangnam: [37.4979, 127.0276], seomyeon: [35.1577, 129.0591], 'daejeon-city-hall': [36.3515, 127.3849], geumnamro: [35.1468, 126.9197] };
const only = process.env.ONLY?.split(',');
const sleep = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const rad = Math.PI / 180;
const gauss = (s) => s * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const move = ([la, lo], deg, m) => [la + (m * Math.cos(deg * rad)) / 111320, lo + (m * Math.sin(deg * rad)) / (111320 * Math.cos(la * rad))];
const dist = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * rad));

const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
const profile = mkdtempSync(join(tmpdir(), 'walk-'));
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-sandbox', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const url = await new Promise((ok, no) => { let log = ''; setTimeout(() => no(new Error('Chrome이 열리지 않음')), 30000).unref(); proc.stderr.on('data', (d) => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
const ws = new WebSocket(url); await new Promise((ok) => { ws.onopen = ok; });
let slowest = 0; let id = 0; const wait = new Map(); const on = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); if (d.error) w.no(new Error(d.error.message)); else w.ok(d.result); } else on.get(d.sessionId)?.(d); };
const within = (job, what, ms = 15000) => { let t; return Promise.race([job, new Promise((_, no) => { t = setTimeout(() => no(new Error(`${what}: ${ms / 1000}초 동안 응답 없음`)), ms); })]).finally(() => clearTimeout(t)); };
const send = (method, params = {}, sessionId) => within(new Promise((ok, no) => { id += 1; wait.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); }), method);

/** 저장소가 따로인 휴대폰 한 대 */
async function phone({ allow = true } = {}) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const errors = []; let loaded = () => {};
  on.set(s, (d) => { if (d.method === 'Page.loadEventFired') loaded(); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.split('\n')[0]); });
  await Promise.all(['Page.enable', 'Runtime.enable'].map((m) => send(m, {}, s)));
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, s);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }, s);
  await send(allow ? 'Browser.grantPermissions' : 'Browser.setPermission', allow ? { permissions: ['geolocation'], origin: base, browserContextId } : { permission: { name: 'geolocation' }, setting: 'denied', origin: base, browserContextId });
  // 공유 창 대신 보낸 내용을 모아 둔다
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__sent=[];window.__locks=0;Object.defineProperty(navigator,"wakeLock",{value:{request:async()=>{window.__locks+=1;return{release:async()=>{window.__locks-=1}}}}});navigator.share=async(x)=>{window.__sent.push(x)};' }, s);
  const p = {
    errors, facing: 0,
    async js(fn, ...a) { const r = await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; },
    async open(path) { const done = new Promise((ok) => { loaded = ok; }); await send('Page.navigate', { url: base + path }, s); await within(done, '화면 열기'); await sleep(700); },
    async reload() { const done = new Promise((ok) => { loaded = ok; }); await send('Page.reload', {}, s); await within(done, '화면 열기'); await sleep(700); },
    gps: ([latitude, longitude], accuracy) => send('Emulation.setGeolocationOverride', { latitude, longitude, accuracy }, s),
    before: (source) => send('Page.addScriptToEvaluateOnNewDocument', { source }, s),
    noGps: () => send('Emulation.setGeolocationOverride', {}, s),
    compass: (h) => p.js((x) => { window.dispatchEvent(new DeviceOrientationEvent('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', { alpha: (360 - x) % 360, beta: 40, gamma: 0, absolute: true })); }, ((h % 360) + 360) % 360),
    text: () => p.js(() => document.querySelector('.wk')?.innerText ?? ''),
    /** 화면 좌표를 눌러서, 다른 것에 가려진 버튼이면 실패한다 */
    async tap(label) {
      // 화면은 먼저 보이고 버튼은 스크립트가 붙은 뒤에 움직인다. 붙을 때까지 기다린 시간도 잰다
      const t0 = Date.now();
      while (Date.now() - t0 < 8000 && !(await p.js((t) => [...document.querySelectorAll('button')].some((e) => e.textContent.includes(t) && Object.keys(e).some((k) => k.startsWith('__reactProps'))), label))) await sleep(50);
      slowest = Math.max(slowest, Date.now() - t0);
      const r = await p.js((t) => { const b = [...document.querySelectorAll('button')].find((e) => e.textContent.includes(t) && e.checkVisibility() && !e.disabled); if (!b) return null; b.scrollIntoView({ block: 'center', behavior: 'instant' }); const q = b.getBoundingClientRect(); const x = q.x + q.width / 2; const y = q.y + q.height / 2; return { x, y, hit: b.contains(document.elementFromPoint(x, y)) }; }, label);
      if (!r) throw new Error(`"${label}" 버튼이 없음. 화면: ${await p.js(() => { const b = document.querySelector('.wk button'); return `${document.querySelector('.wk')?.innerText.replace(/\s+/g, ' ').slice(0, 90)} / 스크립트 ${b && Object.keys(b).some((k) => k.startsWith('__react')) ? '붙음' : '안 붙음'} / 받은 js ${performance.getEntriesByType('resource').filter((x) => x.name.includes('.js') && x.responseEnd).length} / 태그 ${document.querySelectorAll('script[src]').length}`; })}`); if (!r.hit) throw new Error(`"${label}" 버튼이 가려짐`);
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 }, s);
      await sleep(120);
    },
    view: () => p.js(() => { const a = document.querySelector('.wk-arrow'); return { on: Boolean(a), deg: a ? Number(a.style.transform.match(/-?[\d.]+/)[0]) : null, north: Boolean(document.querySelector('.wk-n')), left: document.querySelector('.wk-left')?.textContent, half: document.querySelector('.hf-name')?.textContent ?? null, name: document.querySelector('#wk-name')?.textContent ?? null, over: document.documentElement.scrollWidth - innerWidth }; }),
    async until(ok, ms = 4000) { const t = Date.now(); let v; do { v = await p.view(); if (ok(v)) return v; await sleep(60); } while (Date.now() - t < ms); return v; },
    shot: async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' }, s)).data, 'base64'),
    close: () => send('Target.disposeBrowserContext', { browserContextId }),
  };
  return p;
}

/** 화살표만 보고 걷기. 도착 화면이 나오거나 걸음이 다 떨어지면 끝 */
async function follow(p, start, { step = 12, noise = 6, acc = 14, compass = true, max = 260 } = {}) {
  let at = start; let n = 0; let v = await p.until((x) => x.on || x.half || x.name);
  while (v.on && n < max) {
    if (compass) { await p.compass(p.facing + gauss(6)); await sleep(20); v = await p.view(); if (!v.on) break; }
    const go = v.deg + (compass && !v.north ? p.facing : 0);
    p.facing = go; at = move(at, go, step); n += 1;
    await p.gps(move(at, Math.random() * 360, Math.abs(gauss(noise))), acc);
    await sleep(35); v = await p.view();
  }
  return { at, steps: n, meters: n * step, ...v };
}
const out = []; const note = (name, ok, more = '') => { out.push(ok); console.log(`${ok ? '통과' : '실패'}  ${name}  ${more}`); };
const code = (u) => u.replace(/^https?:\/\/[^/]+/, '');

async function meet(key) {
  const c = SPOTS[key]; const [a, b] = await Promise.all([phone(), phone()]);
  try {
    const A = move(c, 200 + Math.random() * 60, 250); const B = move(c, Math.random() * 90, 350);
    await a.open(`/meet/${key}/`); await a.tap('1시간 뒤'); await a.tap('만날 카페 숨기기'); await a.tap('친구에게 같은 약속 보내기');
    const link = (await a.js(() => window.__sent[0])).url;
    await b.open(code(link)); await Promise.all([a.gps(A, 14), b.gps(B, 14)]);
    await Promise.all([a.tap('내 화살표 켜기'), b.tap('내 화살표 켜기')]);
    const [ra, rb] = await Promise.all([follow(a, A), follow(b, B, { compass: false })]); // 친구 휴대폰은 나침반이 없는 경우
    const apart = dist(ra.at, rb.at);
    await a.tap('이름 열기'); await b.tap('이름 열기');
    const [na, nb] = [(await a.view()).name, (await b.view()).name];
    const whole = `${ra.half}${rb.half}`;
    await a.tap('또 갈래요'); await sleep(100);
    const kept = /이 휴대폰에 남겼어요/.test(await a.text());
    note(`만나기 ${key}`, Boolean(ra.half && rb.half) && na === nb && whole.replace(/\s/g, '') === na.replace(/\s/g, '') && apart < 160 && kept && !a.errors.length && !b.errors.length && ra.over <= 0, `나 ${ra.meters}m, 친구 ${rb.meters}m 걸어 "${ra.half}"+"${rb.half}" = ${na}, 도착한 두 사람 사이 ${Math.round(apart)}m${a.errors.concat(b.errors).join(' ')}`);
  } catch (e) { note(`만나기 ${key}`, false, e.message); } finally { await Promise.allSettled([a.close(), b.close()]); }
}

const cafeOf = (p) => p.js(() => new URL(document.querySelector('.wk-acts a').href).pathname.split(',').slice(1).map(Number));
/** 종로에서 약속 하나를 만들고 화살표까지 켠 휴대폰 */
async function walking(opt) {
  const p = await phone(opt); const c = SPOTS.gwanghwamun; const at = move(c, 270, 500);
  await p.open('/meet/gwanghwamun/'); await p.tap('만날 카페 숨기기'); await p.gps(at, 14); await p.tap('내 화살표 켜기');
  return { p, at, cafe: await cafeOf(p) };
}
const cases = {
  async '걷는 동안 화면을 켜 두고, 도착하면 풀어 줌'() { const { p, cafe } = await walking(); const a = await p.js(() => window.__locks); await p.gps(cafe, 14); await p.until((x) => x.half); const b = await p.js(() => window.__locks); return [p, a === 1 && b === 0, `걷는 중 ${a}, 도착 뒤 ${b}`]; },
  async '아이폰: 화면을 새로 열면 나침반을 다시 켤 수 있음'() { const { p } = await walking(); await p.before('DeviceOrientationEvent.requestPermission=async()=>"granted"'); await p.reload(); const a = await p.until((x) => x.on); await p.tap('나침반 켜기'); await p.compass(90); await sleep(300); const b = await p.view(); const gone = !/나침반 켜기/.test(await p.text()); return [p, a.north && !b.north && gone && Math.abs((((a.deg - b.deg) % 360) + 360) % 360 - 90) < 1, `화살표 ${Math.round(a.deg)}도 → ${Math.round(b.deg)}도`]; },
  async '정확도 500m짜리 위치가 카페 근처로 튀어도 도착으로 보지 않음'() { const { p, cafe } = await walking(); await p.gps(move(cafe, 0, 60), 500); await sleep(400); const v = await p.view(); const said = /어긋날 수 있어/.test(await p.text()); await p.gps(move(cafe, 0, 20), 14); const w = await p.until((x) => x.half); return [p, v.on && said && Boolean(w.half), v.on ? '걷는 중이라고 알리고, 정확해지면 도착' : '멀리 있는데 도착으로 처리됨']; },
  async '정확도 30m로 카페 앞이면 도착'() { const { p, cafe } = await walking(); await p.gps(move(cafe, 0, 25), 30); const v = await p.until((x) => x.half); return [p, Boolean(v.half), v.half ?? '도착 안 됨']; },
  async '정확도가 나쁜 골목(90m)에서도 카페 앞이면 도착'() { const { p, cafe } = await walking(); await p.gps(move(cafe, 0, 45), 90); const v = await p.until((x) => x.half); return [p, Boolean(v.half), v.half ?? '도착 안 됨']; },
  async '걷다가 화면이 새로 열려도 같은 카페로 이어 감'() { const { p, cafe } = await walking(); await p.reload(); const v = await p.until((x) => x.on); const c2 = await p.js(() => { const l = document.querySelector('.wk-on .wk-acts a'); return l ? new URL(l.href).pathname.split(',').slice(1).map(Number) : null; }); return [p, v.on && String(c2) === String(cafe), v.left ?? '이어지지 않음']; },
  async '신호가 끊기면 알리고, 다시 잡히면 안내가 사라짐'() { const { p, at } = await walking(); await p.noGps(); await sleep(500); const t1 = await p.text(); await p.gps(move(at, 90, 40), 14); await sleep(400); const t2 = await p.text(); return [p, /신호가 약해요/.test(t1) && !/신호가 약해요/.test(t2), '']; },
  async '나침반이 북쪽(0도)을 넘나들 때 화살표가 한 바퀴 돌지 않음'() { const { p } = await walking(); await p.compass(356); await sleep(500); const a = await p.view(); await p.compass(4); const track = []; for (let i = 0; i < 14; i += 1) { track.push(await p.js(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('.wk-arrow')).transform); return Math.atan2(m.b, m.a) * 180 / Math.PI; })); await sleep(25); } const off = Math.max(...track.map((x) => Math.abs(((x - a.deg + 540) % 360) - 180))); return [p, off < 20, `중간에 가장 크게 벗어난 각도 ${Math.round(off)}도`]; },
  async '3km보다 멀면 역부터 안내'() { const p = await phone(); await p.open('/meet/gwanghwamun/'); await p.tap('만날 카페 숨기기'); await p.gps(SPOTS.gangnam, 14); await p.tap('내 화살표 켜기'); await sleep(400); const t = await p.text(); return [p, /떨어져 있어요. 먼저/.test(t), t.match(/아직 [^.]*\./)?.[0] ?? '']; },
  async '위치를 거부하면 켜는 방법을 알려 줌'() { const p = await phone({ allow: false }); await p.open('/meet/gwanghwamun/'); await p.tap('만날 카페 숨기기'); await p.tap('내 화살표 켜기'); await sleep(400); return [p, /위치 권한이 꺼져/.test(await p.text()), '']; },
  async '잘린 약속 링크를 알려 줌'() { const p = await phone(); await p.open('/meet/gwanghwamun/?m=abcd12'); return [p, /잘려서/.test(await p.text()), '']; },
  async '30분 뒤 약속인데 멀면 늦는다고 알리고 보낼 수 있음'() { const p = await phone(); await p.open('/meet/gwanghwamun/'); await p.tap('30분 뒤'); await p.tap('만날 카페 숨기기'); await p.gps(SPOTS.gwanghwamun, 14); await p.tap('내 화살표 켜기'); await sleep(200); await p.gps(move(await cafeOf(p), 200, 2700), 14); await sleep(400); const t = await p.text(); if (!/늦어요/.test(t)) return [p, false, t.slice(0, 80)]; await p.tap('늦는다고 알리기'); const s = await p.js(() => window.__sent.at(-1)); return [p, /걸어서 \d+분쯤 남았어요/.test(s.text), s.text]; },
  async '혼자 걷기도 화살표만 보고 도착'() { const p = await phone(); const at = SPOTS.gwanghwamun; await p.open('/walk/'); await p.gps(at, 14); await p.tap('지금 여기서 출발'); const r = await follow(p, at); return [p, Boolean(r.name), `${r.meters}m 걸어 ${r.name}`]; },
};
async function check(name) { let p; try { const [q, ok, more] = await cases[name](); p = q; note(name, ok && !p.errors.length, `${more} ${p.errors.join(' ')}`); } catch (e) { note(name, false, e.message); } finally { await p?.close().catch(() => {}); } }

const jobs = [...Object.keys(SPOTS).filter((k) => !only || only.includes(k)).map((k) => () => meet(k)), ...Object.keys(cases).map((k) => () => check(k))];
await Promise.all([0, 1, 2, 3].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
const bad = out.filter((x) => !x).length;
console.log(`${out.length}가지 중 ${out.length - bad}가지 통과. 버튼이 준비되기까지 가장 오래 기다린 시간 ${slowest}ms`);
await send('Browser.close').catch(() => {}); await sleep(500);
try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* 임시 폴더는 남아도 된다 */ }
process.exit(bad ? 1 : 0);
