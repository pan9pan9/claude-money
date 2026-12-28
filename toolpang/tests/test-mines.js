// 지뢰찾기의 판과 풀이 검사: node tests/test-mines.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), M = require('../site/mines.js'), { read } = require('../site/mines-ui.js');
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const SIZES = [[9, 9, 10], [16, 16, 40], [30, 16, 99], [11, 23, 40], [11, 44, 99]];
// 첫 칸은 언제나 0이고 지뢰 수가 맞다. 풀이가 안전하다고 한 칸에는 지뢰가 없고, 찍지 않고 끝까지 열린다
for (const [w, h, n] of SIZES) for (let g = 0; g < 12; g++) {
  const first = Math.floor(any() * w * h), { map, fair } = M.make(w, h, n, first, { any, time: 9000 }), num = M.count(map, w, h); assert.ok(fair); assert.equal(map.reduce((a, v) => a + v, 0), n); assert.equal(num[first], 0); assert.equal(map[first], 0);
  const see = new Int8Array(w * h).fill(-1), known = new Uint8Array(w * h); M.open(see, map, num, w, h, first); for (;;) { const r = M.solve(see, w, h, n, known); if (!r || !r.safe.length && !r.mine.length) break; for (const p of r.mine) { assert.equal(map[p], 1); known[p] = 1; } for (const p of r.safe) { assert.equal(map[p], 0); M.open(see, map, num, w, h, p); } } assert.equal([...see].filter(v => v >= 0).length, w * h - n);
}
// 작은 판에서 가능성을 하나하나 다 놓아 본 것과 맞춘다
let checked = 0; for (let g = 0; g < 400; g++) {
  const w = 4, h = 4, n = 2 + g % 4, map = M.lay(w, h, n, 5, any), num = M.count(map, w, h), see = new Int8Array(16).fill(-1); for (let i = 0; i < 1 + g % 5; i++) { const p = Math.floor(any() * 16); if (!map[p]) M.open(see, map, num, w, h, p); }
  const tally = new Array(16).fill(0); let all = 0; for (let k = 0; k < 65536; k++) { let c = 0; for (let x = k; x; x &= x - 1) c++; if (c !== n) continue; let ok = true; for (let p = 0; p < 16 && ok; p++) if (see[p] >= 0) { if (k >> p & 1) ok = false; else { let s = 0; for (const q of M.around(w, h)[p]) s += k >> q & 1; ok = s === see[p]; } } if (!ok) continue; all++; for (let p = 0; p < 16; p++) tally[p] += k >> p & 1; }
  assert.ok(all); const r = M.solve(see, w, h, n); if (!r) { assert.ok([...see].every(v => v >= 0) || [...see].every((v, p) => v >= 0 || tally[p] === 0)); continue; } for (const p of r.safe) assert.equal(tally[p], 0); for (const p of r.mine) assert.equal(tally[p], all); if (r.why === 'one' || r.why === 'two') assert.ok(r.safe.length + r.mine.length);
  if (r.odds) { checked++; for (let p = 0; p < 16; p++) if (see[p] < 0) assert.ok(Math.abs(r.odds[p] - tally[p] / all) < 1e-9, `${r.odds[p]} ${tally[p] / all}`); if (r.why === 'odds') for (let p = 0; p < 16; p++) if (see[p] < 0) assert.ok(tally[p] && tally[p] < all, '확실한 칸을 빠뜨리지 않는다'); }
} assert.ok(checked > 60, String(checked));
// 깃발 꽂은 칸은 함께 열리지 않는다
{ const map = new Uint8Array(9), flag = new Uint8Array(9); map[8] = 1; flag[2] = 1; const see = new Int8Array(9).fill(-1); assert.equal(M.open(see, map, M.count(map, 3, 3), 3, 3, 0, flag).length, 7); assert.equal(see[2], -1); assert.equal(M.open(see, map, M.count(map, 3, 3), 3, 3, 2, flag).length, 0); }
// 저장한 것은 맞는 것만 받는다
for (const bad of [null, {}, { v: 1, level: 'x', best: { easy: -1 }, game: { w: 9, h: 9, map: '1', see: '' } }]) { const s = read(bad); assert.equal(s.level, 'easy'); assert.equal(s.game, null); assert.deepEqual(s.best, {}); }
{ const map = '1'.repeat(10) + '0'.repeat(71), g = { w: 9, h: 9, map, see: '.'.repeat(80) + '0', flag: '0'.repeat(81), t: 1200 }; assert.deepEqual(read({ v: 1, level: 'easy', game: g }).game, g); assert.equal(read({ v: 1, level: 'hard', game: g }).game, null, '단계와 판 크기가 맞아야 한다'); }
console.log('지뢰찾기 검사 통과');
