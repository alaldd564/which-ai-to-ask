// 빌드한 모든 페이지(out/)를 읽어 제목·설명·공유 그림·GenRank.com 링크·측정 주를 검사한다: node scripts/check-pages.mjs
// 하나라도 어긋나면 실패로 끝난다 (CI에서 매번 실행).
import { readdir, readFile, access } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const attr = (tag, name) => tag?.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? null;
const meta = (html, key) => attr((html.match(/<meta[^>]+>/g) ?? []).find((t) => t.includes(`="${key}"`)), 'content');

/** 한 페이지의 첫 HTML에서 검색·공유·출처에 쓰는 값만 뽑는다 */
export function readPage(path, html) {
  return {
    path,
    title: html.match(/<title>([^<]*)<\/title>/)?.[1] ?? null,
    description: meta(html, 'description'),
    image: meta(html, 'og:image')?.replace(/^https?:\/\/[^/]+/, '') ?? null,
    canonical: attr((html.match(/<link[^>]+>/g) ?? []).find((t) => t.includes('rel="canonical"')), 'href')?.replace(/^https?:\/\/[^/]+/, '') ?? null,
    noindex: /noindex/.test(meta(html, 'robots') ?? ''),
    links: (html.match(/<a [^>]*href="https:\/\/www\.genrank\.com\/ko-kr\/[ceq]\/[^"]+"/g) ?? []).length,
    week: /20\d\d년 \d+월 \d+일 주/.test(html),
  };
}

/** 페이지 목록에서 어긋난 것을 문장으로 돌려준다. 색인하는 페이지끼리는 제목·설명·그림이 겹치면 안 된다 */
export function pageProblems(pages) {
  const bad = [];
  const seen = { title: new Map(), description: new Map(), image: new Map() };
  for (const p of pages.filter((x) => !x.noindex)) {
    for (const k of ['title', 'description', 'image']) {
      if (!p[k]) bad.push(`${p.path}: ${k} 없음`);
      else if (seen[k].has(p[k])) bad.push(`${p.path}: ${k}가 ${seen[k].get(p[k])}와 같음`);
      else seen[k].set(p[k], p.path);
    }
    if (p.canonical !== p.path) bad.push(`${p.path}: canonical이 ${p.canonical}`);
    if (!p.links) bad.push(`${p.path}: GenRank.com 원본 링크 없음`);
    if (!p.week) bad.push(`${p.path}: 측정 주 없음`);
  }
  return bad;
}

async function main() {
  const root = fileURLToPath(new URL('../out/', import.meta.url));
  const files = (await readdir(root, { recursive: true })).filter((f) => f === 'index.html' || (f.endsWith(`${sep}index.html`) && !/^(404|_)/.test(f)));
  const pages = await Promise.all(files.map(async (f) => readPage(`/${relative('.', f).split(sep).slice(0, -1).map((x) => `${x}/`).join('')}`, await readFile(join(root, f), 'utf8'))));
  const bad = pageProblems(pages);
  for (const p of pages) if (p.image) await access(join(root, p.image)).catch(() => bad.push(`${p.path}: 공유 그림 파일 ${p.image} 없음`));
  const index = pages.filter((p) => !p.noindex);
  console.log(`색인하는 페이지 ${index.length}개: 제목 ${new Set(index.map((p) => p.title)).size}가지, 설명 ${new Set(index.map((p) => p.description)).size}가지, 공유 그림 ${new Set(index.map((p) => p.image)).size}가지, GenRank.com 원본 링크 ${pages.reduce((n, p) => n + p.links, 0).toLocaleString()}개`);
  for (const b of bad) console.error(`어긋남  ${b}`);
  if (bad.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
