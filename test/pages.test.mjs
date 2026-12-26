import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPage, pageProblems } from '../scripts/check-pages.mjs';

const html = (o = {}) => `<title>${o.title ?? '가'}</title><meta name="description" content="${o.d ?? '설명'}"/><link rel="canonical" href="https://x.app${o.c ?? '/a/'}"/><meta property="og:image" content="https://x.app/og/${o.img ?? 'a'}.png"/>${o.robots ? '<meta name="robots" content="noindex"/>' : ''}<a class="z" href="https://www.genrank.com/ko-kr/q/places">질문</a> 2026년 12월 20일 주 측정`;

test('readPage: 첫 HTML에서 제목·설명·공유 그림·원본 링크·측정 주를 읽는다', () => {
  assert.deepEqual(readPage('/a/', html()), { path: '/a/', title: '가', description: '설명', image: '/og/a.png', canonical: '/a/', noindex: false, links: 1, week: true });
});

test('pageProblems: 겹치는 제목·그림과 빠진 링크를 잡고, 색인하지 않는 페이지는 뺀다', () => {
  const a = readPage('/a/', html());
  assert.deepEqual(pageProblems([a]), []);
  assert.deepEqual(pageProblems([a, readPage('/b/', html({ c: '/b/', d: '다름', title: '나' }))]), ['/b/: image가 /a/와 같음']);
  assert.deepEqual(pageProblems([a, readPage('/me/', html({ robots: true }))]), []);
  assert.deepEqual(pageProblems([readPage('/c/', '<title>다</title>')]), ['/c/: description 없음', '/c/: image 없음', '/c/: canonical이 null', '/c/: GenRank.com 원본 링크 없음', '/c/: 측정 주 없음']);
});
