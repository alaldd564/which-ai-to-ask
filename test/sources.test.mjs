import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slimData } from '../lib/guide.js';
import { sourceSummary, sourceSplit, typeName } from '../lib/sources.js';

const cat = (key, domains) => ({
  key, label: key, url: `https://g/c/${key}`,
  sources: { domains, byType: domains.reduce((a, d) => ({ ...a, [d.type]: (a[d.type] ?? 0) + d.answers }), {}) },
});
const d = (domain, type, answers) => ({ domain, type, answers });

test('sourceSummary: 상위 사이트와 종류별 비중', () => {
  const s = sourceSummary(cat('c', [d('blog.naver.com', 'portal', 60), d('youtube.com', 'social', 30), d('x.kr', 'zzz', 10)]));
  assert.equal(s.total, 100);
  assert.deepEqual(s.types.map((t) => [t.name, t.share]), [['포털·블로그', 0.6], ['SNS·영상', 0.3], ['기타 사이트', 0.1]]);
  assert.equal(sourceSummary({ sources: null }), null);
  assert.equal(sourceSummary(cat('e', [])), null);
  assert.equal(typeName('directory'), '앱·리뷰·예약 목록');
});

test('sourceSplit: 가장 흔한 1위 사이트는 빼고, 1위 비중 큰 순, 같은 사이트는 한 번만', () => {
  const slim = { categories: [
    cat('cafe', [d('blog.naver.com', 'portal', 50), d('a', 'other', 50)]),
    cat('bank', [d('blog.naver.com', 'portal', 70), d('b', 'other', 30)]),
    cat('skin', [d('hwahae.co.kr', 'directory', 40), d('blog.naver.com', 'portal', 60 - 30)]),
    cat('ramen', [d('youtube.com', 'social', 30), d('blog.naver.com', 'portal', 25)]),
    cat('tv', [d('youtube.com', 'social', 90), d('c', 'other', 10)]),
    cat('none', []),
  ] };
  const r = sourceSplit(slim);
  assert.deepEqual(r.common, { domain: 'blog.naver.com', count: 2, total: 5 });
  assert.deepEqual(r.rows.map((x) => [x.category.key, x.domain]), [['tv', 'youtube.com'], ['skin', 'hwahae.co.kr']]);
});

test('sourceSplit: 출처 데이터가 없으면 null', () => {
  assert.equal(sourceSplit({ categories: [{ key: 'a' }, { key: 'b' }] }), null);
});

test('실데이터: 26개 카테고리 모두 출처가 있고, 발견 카드가 만들어짐', () => {
  const data = JSON.parse(readFileSync(new URL('../data/genrank.json', import.meta.url), 'utf8'));
  const slim = slimData(data);
  assert.equal(slim.categories.filter((c) => sourceSummary(c)).length, slim.categories.length);
  const r = sourceSplit(slim);
  assert.ok(r && r.rows.length >= 3);
  for (const row of r.rows) assert.ok(row.share > 0 && row.share <= 1);
});
