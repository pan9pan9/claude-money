// 네모로직의 그림과 풀이 검사: node tests/test-nono.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), N = require('../site/nono.js'), { read } = require('../site/nono-ui.js');
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
assert.deepEqual(N.clue([1, 1, 0, 1, 0]), [2, 1]); assert.deepEqual(N.clue([0, 0]), []); assert.deepEqual(N.clue([1, 1, 1]), [3]);
assert.deepEqual(N.line([8], new Array(10).fill(-1)), [-1, -1, 1, 1, 1, 1, 1, 1, -1, -1]); assert.deepEqual(N.line([], [-1, -1]), [0, 0]); assert.equal(N.line([3], [1, 0, -1, -1, -1]), null); assert.deepEqual(N.line([1, 1], [-1, 1, -1, -1]), [0, 1, 0, 1]);
// 한 줄 풀이를 모든 놓는 법과 맞춘다
for (let t = 0; t < 1500; t++) { const n = 5 + t % 6, a = Array.from({ length: n }, () => any() < .55 ? 1 : 0), c = N.clue(a), k = a.map(v => any() < .35 ? v : -1), all = []; for (let m = 0; m < 1 << n; m++) { const l = a.map((_, i) => m >> i & 1); if (l.every((v, i) => k[i] < 0 || k[i] === v) && String(N.clue(l)) === String(c)) all.push(l); } assert.deepEqual(N.line(c, k), a.map((_, i) => all.every(l => l[i]) ? 1 : all.some(l => l[i]) ? -1 : 0)); }
// 그림마다 찍지 않고 끝까지 풀리고, 답이 그 그림이다
assert.ok(N.PICS.length >= 45); assert.equal(new Set(N.PICS.map(p => p[3])).size, N.PICS.length); for (const [n, name, color, hex] of N.PICS) { const b = N.unpack(hex, n); assert.equal(b.length, n * n, name); assert.equal(N.pack(b), hex); assert.ok(['red', 'green', 'gold', 'blue'].includes(color)); assert.deepEqual(N.solve(N.clues(b, n), n), b, name); }
// 새로 만든 무늬도 그렇고, 힌트를 따라가면 끝까지 간다
for (const n of [5, 10, 15]) for (let t = 0; t < 12; t++) { const b = N.make(n, any), c = N.clues(b, n), k = new Array(n * n).fill(-1); assert.ok(b.every((v, i) => v === b[(i / n | 0) * n + n - 1 - i % n])); for (let x; (x = N.next(c, n, k));) for (const [p, v] of x.l) { assert.equal(v, b[p]); k[p] = v; } assert.deepEqual(k, b); }
for (const bad of [null, {}, { v: 1, n: 7, done: { 5: [-1, 99, 'a'] }, game: { 5: { i: 0, k: '3'.repeat(25) }, 10: { i: 99, k: '0'.repeat(100) } } }]) { const s = read(bad); assert.equal(s.n, 5); assert.deepEqual([s.done[5], s.game], [[], {}]); }
{ const b = N.pack(N.make(5, any)), g = { i: -1, b, k: '0'.repeat(25) }; assert.deepEqual(read({ v: 1, game: { 5: g } }).game[5], g); assert.deepEqual(read({ v: 1, done: { 5: [1, 1, 2] } }).done[5], [1, 2]); }
console.log('네모로직 검사 통과');
