// 2048의 규칙과 추천 검사: node tests/test-tiles.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), M = require('../site/tiles.js'), { read } = require('../site/tiles-ui.js');
// 정해진 차례로 나오는 난수. 검사가 돌 때마다 같다
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const row = (l, d = 0) => { const n = l.length, b = [...l, ...new Array(n * n - n).fill(0)], m = M.move(b, n, d); return m && [m.b.slice(0, n), m.gain]; };
assert.deepEqual(row([1, 1, 1, 1]), [[2, 2, 0, 0], 8], '넷은 둘씩'); assert.deepEqual(row([1, 1, 2, 0]), [[2, 2, 0, 0], 4], '갓 합친 것은 또 합치지 않는다'); assert.deepEqual(row([1, 1, 1, 0]), [[2, 1, 0, 0], 4], '미는 쪽이 먼저'); assert.deepEqual(row([1, 1, 1, 0], 2), [[0, 0, 1, 2], 4]);
assert.deepEqual(row([0, 3, 0, 3]), [[4, 0, 0, 0], 16]); assert.equal(row([3, 2, 1, 0]), null, '안 움직이면 민 것이 아니다'); assert.deepEqual(row([10, 10, 0]), [[11, 0, 0], 2048]);
// 네 방향은 판을 돌린 것과 같고, 수의 합은 밀어도 그대로다
const turn = (b, n) => b.map((_, i) => b[(n - 1 - i % n) * n + (i / n | 0)]), sum = b => b.reduce((a, v) => a + (v && 2 ** v), 0);
for (let k = 0; k < 3000; k++) { const n = 3 + k % 4, b = Array.from({ length: n * n }, () => any() < .4 ? 0 : 1 + Math.floor(any() * 4)), a = M.move(b, n, 3), c = M.move(turn(b, n), n, 0); assert.equal(!!a, !!c); if (!a) continue; assert.deepEqual(turn(a.b, n), c.b); assert.equal(a.gain, c.gain); assert.equal(sum(a.b), sum(b)); assert.equal(a.go.length, b.filter(Boolean).length); for (const [, to] of a.go) assert.ok(a.b[to]); }
for (const n of [3, 4, 5, 6]) { const b = M.start(n, any); assert.equal(b.length, n * n); assert.equal(b.filter(Boolean).length, 2); }
{ let four = 0; for (let i = 0; i < 4000; i++) { const b = new Array(16).fill(0); if (b[M.drop(b, any)] === 2) four++; } assert.ok(four > 320 && four < 480, '4는 열에 하나'); assert.equal(M.drop([1, 1, 1, 1]), -1); }
assert.ok(M.over([1, 2, 1, 2, 1, 2, 1, 2, 1], 3)); assert.ok(!M.over([1, 2, 1, 2, 1, 2, 1, 2, 2], 3));
// 추천은 언제나 밀 수 있는 쪽이고, 아무렇게나 미는 것보다 훨씬 멀리 간다
{ let best = 0; for (let g = 0; g < 2; g++) { const b0 = M.start(4, any); let b = b0; for (let k = 0; k < 1500 && !M.over(b, 4); k++) { const m = M.move(b, 4, M.think(b, 4, { time: 500, deep: 2 })); assert.ok(m); b = m.b; M.drop(b, any); } best = Math.max(best, ...b); } assert.ok(best >= 10, '1024는 만든다: ' + 2 ** best); }
assert.equal(M.think([1, 2, 1, 2, 1, 2, 1, 2, 1], 3), -1);
for (const bad of [null, {}, { v: 1, n: 7, games: { 4: { b: [1], score: 1 } }, best: { 4: 'x' } }]) { const s = read(bad); assert.equal(s.n, 4); assert.deepEqual([s.games, s.best], [{}, {}]); }
{ const g = { b: [1, ...new Array(8).fill(0)], score: 4, past: [] }; assert.deepEqual(read({ v: 1, n: 3, games: { 3: g }, best: { 3: 9 } }).games[3], g); }
console.log('2048 검사 통과');
