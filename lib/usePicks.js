'use client';
// 내 취향(picks)을 브라우저 localStorage 에 저장한다. 로그인·서버 없음.
// 여러 탭·컴포넌트가 같은 값을 보도록 useSyncExternalStore 로 구독한다.

import { useCallback, useSyncExternalStore } from 'react';

const KEY = 'which-ai:picks:v1';
const EVENT = 'which-ai:picks';
const EMPTY = {};
let cacheRaw = null;
let cacheVal = EMPTY;

function read() {
  let raw = null;
  try { raw = window.localStorage.getItem(KEY); } catch {}
  if (raw === cacheRaw) return cacheVal;
  cacheRaw = raw;
  try {
    const v = raw ? JSON.parse(raw) : EMPTY;
    cacheVal = v && typeof v === 'object' && !Array.isArray(v) ? v : EMPTY;
  } catch { cacheVal = EMPTY; }
  return cacheVal;
}

function write(next) {
  try {
    if (Object.keys(next).length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb) {
  const onStorage = (e) => { if (e.key === null || e.key === KEY) cb(); };
  window.addEventListener('storage', onStorage);
  window.addEventListener(EVENT, cb);
  return () => { window.removeEventListener('storage', onStorage); window.removeEventListener(EVENT, cb); };
}

/** [picks, { pick(categoryKey, brandId|null), merge(obj), clear() }, ready] */
export function usePicks() {
  const picks = useSyncExternalStore(subscribe, read, () => null);
  const pick = useCallback((cat, id) => {
    const next = { ...read() };
    if (id) next[cat] = id; else delete next[cat];
    write(next);
  }, []);
  const merge = useCallback((obj) => write({ ...read(), ...obj }), []);
  const clear = useCallback(() => write({}), []);
  return [picks ?? EMPTY, { pick, merge, clear }, picks !== null];
}
