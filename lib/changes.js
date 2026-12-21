// 다시 찾아올 이유: 지난번에 본 길잡이와 새 주차 길잡이 비교 (순수 함수, 테스트 대상)
//
// 내 길잡이를 볼 때마다 { week, asks: { 카테고리: { b: 브랜드, a: 물어볼 AI | 'even' } } } 를 브라우저에 남긴다.
// 새 주차 데이터가 들어온 뒤 다시 보면, 같은 브랜드를 골랐는데 물어볼 AI가 바뀐 카테고리를 알려 준다.
// (취향을 바꿔서 생긴 차이는 데이터 변화가 아니므로 세지 않는다.)

/** summarize() 결과 → 저장용 스냅숏 */
export function snapshot(week, result) {
  const asks = {};
  for (const { category, guide } of result?.items ?? []) {
    asks[category.key] = { b: guide.brand.id, a: guide.even ? 'even' : guide.ask };
  }
  return { week, asks };
}

/**
 * 두 스냅숏 사이에 데이터 때문에 바뀐 카테고리
 * @returns [{ key, brand, before, after }] before/after = AI 키 또는 'even'
 */
export function diffSnapshots(prev, curr) {
  if (!prev?.asks || !curr?.asks || prev.week === curr.week) return [];
  const out = [];
  for (const [key, now] of Object.entries(curr.asks)) {
    const was = prev.asks[key];
    if (!was || was.b !== now.b || was.a === now.a) continue;
    out.push({ key, brand: now.b, before: was.a, after: now.a });
  }
  return out;
}

/**
 * 저장된 기록과 지금 스냅숏으로 다음 기록과 보여 줄 내용을 정한다.
 * 주차가 바뀌면 변화를 계산해 last 에 담아 그 주 내내 다시 보여 주고, 같은 주에는 asks 만 갱신한다.
 * @param stored 이전 기록 { week, asks, last?: { from, to, changes } } | null
 * @returns { next, last } last = 이번 주에 보여 줄 { from, to, changes } | null
 */
export function advanceRecord(stored, curr) {
  if (!stored?.week || !stored.asks) return { next: { ...curr }, last: null };
  if (stored.week === curr.week) {
    const last = stored.last?.to === curr.week ? stored.last : null;
    return { next: { ...curr, ...(last ? { last } : {}) }, last };
  }
  const last = { from: stored.week, to: curr.week, changes: diffSnapshots(stored, curr) };
  return { next: { ...curr, last }, last };
}

/** 홈에서 쓸 요약: 새 주차가 나왔는데 아직 내 길잡이를 안 봤는지, 이번 주 바뀐 곳이 몇 곳인지 */
export function recordStatus(stored, week) {
  if (!stored?.week) return { seen: false, newWeek: false, changed: 0 };
  if (stored.week !== week) return { seen: true, newWeek: true, changed: 0 };
  return { seen: true, newWeek: false, changed: stored.last?.to === week ? stored.last.changes.length : 0 };
}
