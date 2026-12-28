// 새 데이터로 테스트·빌드가 깨졌을 때: data/ 는 이전 것으로 되돌린 뒤 이 스크립트로 실패만 기록한다 → 화면 맨 위에 알린다
import { readFile, writeFile } from 'node:fs/promises';

const read = async (p) => JSON.parse(await readFile(p, 'utf8'));
const prev = await read('data/status.json');
const { week } = await read('data/genrank.json');
await writeFile('data/status.json', `${JSON.stringify({ checkedAt: new Date().toISOString(), ok: false, code: 'BUILD', dataWeek: week, lastSuccessAt: prev.lastSuccessAt ?? null, calls: prev.calls ?? 0 }, null, 2)}\n`);
console.log(`빌드 실패를 기록했습니다 (보여 줄 주차 ${week})`);
