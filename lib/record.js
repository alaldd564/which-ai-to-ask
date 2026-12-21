'use client';
// 지난번에 본 내 길잡이 기록 (브라우저 localStorage). 계산은 lib/changes.js
const KEY = 'which-ai:seen:v1';

export function readRecord() {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    return v && typeof v === 'object' && typeof v.week === 'string' ? v : null;
  } catch { return null; }
}

export function writeRecord(rec) {
  try { window.localStorage.setItem(KEY, JSON.stringify(rec)); } catch {}
}

export function clearRecord() {
  try { window.localStorage.removeItem(KEY); } catch {}
}
