// 주간 퀴즈 "이 답은 어느 AI가 했을까?" (순수 함수, 테스트 대상)
//
// 측정 주차를 씨앗으로 매주 같은 5문제를 만든다. 모든 정답은 그 주 데이터의 언급 횟수로 정해지고,
// 정답이 애매한 문제(동점·근소한 차이·표본이 적음)는 내지 않는다.
//   who  : "<카테고리>에서 <브랜드>를 가장 자주 꺼낸 AI는?"  보기 = AI 6곳
//   what : "<AI>에게 <카테고리> 추천을 물으면 가장 자주 나오는 이름은?"  보기 = 브랜드 4개
// 같은 카테고리의 답변 수(attempts)는 AI마다 같으므로 언급 횟수를 그대로 견줄 수 있다.

export const QUIZ_SIZE = 5;
const WHO_MIN = 5; // 정답 AI의 최소 언급 수
const WHAT_MIN = 4;
const MARGIN = 0.7; // 2등이 1등의 70% 이하일 때만 출제

/** 문자열 → 32비트 씨앗 */
export function seedOf(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** 같은 씨앗이면 같은 수열을 내는 난수 (mulberry32) */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 값 배열에서 뚜렷한 1등의 index (없으면 -1) */
function clearTop(values, min) {
  let top = -1;
  values.forEach((v, i) => { if (top < 0 || v > values[top]) top = i; });
  if (top < 0 || values[top] < min) return -1;
  const second = Math.max(0, ...values.filter((_, i) => i !== top));
  return second <= values[top] * MARGIN ? top : -1;
}

const cat = (c) => ({ key: c.key, label: c.label, url: c.url, attempts: c.attempts ?? 0 });
const brand = (b) => ({ id: b.id, label: b.label, url: b.url });

/** "이 브랜드를 가장 자주 꺼낸 AI는?" 후보 전부 */
export function whoCandidates(slim) {
  const out = [];
  for (const c of slim.categories) {
    for (const b of c.pool) {
      const top = clearTop(b.m, WHO_MIN);
      if (top < 0) continue;
      out.push({
        type: 'who', id: `who:${c.key}:${b.id}`, category: cat(c), brand: brand(b),
        options: slim.surfaces.map((s) => ({ key: s })),
        answer: top,
        rows: slim.surfaces.map((s, i) => ({ key: s, ai: s, n: b.m[i] ?? 0 })),
      });
    }
  }
  return out;
}

/** "이 AI에게 물으면 가장 자주 나오는 이름은?" 후보 전부. 보기는 그 카테고리에서 언급된 브랜드 4개 */
export function whatCandidates(slim, rand = Math.random) {
  const out = [];
  for (const c of slim.categories) {
    const mentioned = c.pool.filter((b) => b.m.some((v) => v > 0));
    if (mentioned.length < 4) continue;
    slim.surfaces.forEach((s, i) => {
      const counts = mentioned.map((b) => b.m[i] ?? 0);
      const top = clearTop(counts, WHAT_MIN);
      if (top < 0) return;
      const others = shuffle(mentioned.filter((_, j) => j !== top), rand).slice(0, 3);
      const picks = shuffle([mentioned[top], ...others], rand);
      out.push({
        type: 'what', id: `what:${c.key}:${s}`, category: cat(c), surface: s,
        options: picks.map((b) => ({ key: b.id, label: b.label, url: b.url })),
        answer: picks.indexOf(mentioned[top]),
        rows: picks.map((b) => ({ key: b.id, label: b.label, ai: s, n: b.m[i] ?? 0 })),
      });
    });
  }
  return out;
}

/**
 * 측정 주차 week 의 퀴즈 5문제. who 3 + what 2 를 번갈아, 카테고리가 겹치지 않게.
 * 후보가 모자라면 있는 만큼만 (빈 배열일 수 있음).
 */
export function buildQuiz(slim, week, size = QUIZ_SIZE) {
  const rand = rng(seedOf(`quiz:${week}`));
  const who = shuffle(whoCandidates(slim), rand);
  const what = shuffle(whatCandidates(slim, rand), rand);
  const want = Array.from({ length: size }, (_, i) => (i % 2 === 0 ? 'who' : 'what'));
  const used = new Set();
  const take = (pool) => {
    const i = pool.findIndex((q) => !used.has(q.category.key));
    if (i < 0) return null;
    const [q] = pool.splice(i, 1);
    used.add(q.category.key);
    return q;
  };
  const quiz = [];
  for (const t of want) {
    const q = take(t === 'who' ? who : what) ?? take(t === 'who' ? what : who);
    if (q) quiz.push(q);
  }
  return quiz;
}

/** 결과 공유 문구: 맞힘 🟩 / 틀림 🟥 */
export function shareText({ week, results, url, weekLabel }) {
  const score = results.filter(Boolean).length;
  const grid = results.map((r) => (r ? '🟩' : '🟥')).join('');
  return `이 답은 어느 AI가 했을까? ${weekLabel ?? week}\n${grid} ${score}/${results.length}\n${url}`;
}

/** 점수별 한 줄 (재미용, 어떤 AI도 낮추지 않음) */
export function scoreLine(score, total) {
  if (total === 0) return '';
  const r = score / total;
  if (r === 1) return 'AI마다 버릇까지 꿰고 있네요.';
  if (r >= 0.6) return 'AI마다 다른 답을 꽤 잘 알고 있어요.';
  if (r > 0) return 'AI마다 이렇게 다르다는 게 보이기 시작했어요.';
  return 'AI마다 답이 이렇게나 달라요. 다음 주에 다시 도전해 보세요.';
}
