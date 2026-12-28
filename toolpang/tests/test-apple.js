// 사과게임 검사: node tests/test-apple.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), A = require('../site/apple.js'), { read, given } = require('../site/apple-ui.js'), { W, SIZE, SUM } = A;
for (let s = 0; s < 300; s++) { const b = A.make(s * 7919); assert.equal(b.length, 170); assert.ok(b.every(v => Number.isInteger(v) && v > 0 && v < 10)); assert.equal(b.reduce((a, v) => a + v) % SUM, 0); }
assert.deepEqual(A.make(5), A.make(5), '씨앗이 같으면 같은 판'); assert.notDeepEqual(A.make(5), A.make(6));
assert.deepEqual(A.box(W + 2, 1), [1, 2, W + 1, W + 2]); assert.deepEqual(A.box(2, W + 1), A.box(W + 2, 1), '어느 모서리에서 끌어도 같다');
{ const b = new Array(SIZE).fill(0); b[0] = 7; b[3] = 3; b[W * 2] = 3; assert.deepEqual(A.pick(b, 0, 3), { l: [0, 3], sum: 10 }, '빈자리가 끼어도 묶인다'); assert.deepEqual(A.ways(b), [[0, 3, 2], [0, W * 2, 2]]); }
// 딸 길을 하나씩 다 세어 본 것과 같다. 끝까지 따도 어긋나지 않는다
for (const s of [1, 20261228]) { const b = A.make(s); let n = 0; for (let k = 0; ; k++) {
  const l = A.ways(b); if (k % 25 === 0) { const slow = new Set(); for (let p = 0; p < SIZE; p++) for (let q = p; q < SIZE; q++) { if (q % W < p % W) continue; const x = A.pick(b, p, q); if (x.sum === SUM) slow.add(x.l.join()); } assert.deepEqual(new Set(l.map(w => A.pick(b, w[0], w[1]).l.join())), slow); assert.equal(l.length, slow.size); }
  if (!l.length) break; const x = A.pick(b, l[0][0], l[0][1]); assert.equal(x.sum, SUM); assert.equal(x.l.length, l[0][2]); for (const i of x.l) b[i] = 0; n += x.l.length; } assert.equal(b.filter(Boolean).length, SIZE - n); }
assert.equal(A.today(new Date(2027, 0, 5)), 20270105);
// 저장한 것과 친구 링크는 맞는 것만 받는다
assert.deepEqual(given('#p=123-45'), { seed: 123, score: 45 }); for (const bad of ['', '#p=1', '#p=1-171', '#p=4294967296-1', '#p=-1-3', '#p=1-2x']) assert.equal(given(bad), null, bad);
for (const bad of [null, 1, {}, { v: 1, mode: 'x', best: { timer: -1 }, day: ['a', 1], free: { seed: 1, cuts: [[0, 170]] } }]) { const s = read(bad); assert.equal(s.mode, 'timer'); assert.equal(s.best.timer, 0); assert.equal(s.free, null); assert.deepEqual(s.day, [0, 0]); }
assert.deepEqual(read(JSON.parse(JSON.stringify(read({ v: 1, mode: 'free', sums: 'off', best: { timer: 90, free: 3 }, free: { seed: 9, cuts: [[0, 1]] } })))).free, { seed: 9, cuts: [[0, 1]] });
console.log('사과게임 검사 통과');
