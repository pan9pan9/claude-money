// 랜덤 숫자 뽑기 검사. node test.js가 함께 돌린다
const assert = require('assert'), N = require('../site/random-number.js'), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// 고르게 나왔을 때 카이제곱이 이 값을 넘을 확률이 백만 번에 한 번쯤인 기준(윌슨·힐퍼티 근사, z=4.75)
const limit = df => df * (1 - 2 / (9 * df) + 4.75 * Math.sqrt(2 / (9 * df))) ** 3, even = (hits, want, name) => { const v = hits.reduce((a, h) => a + (h - want) ** 2 / want, 0); assert.ok(v < limit(hits.length - 1), `${name} 치우침 ${v.toFixed(1)} (기준 ${limit(hits.length - 1).toFixed(1)})`); return v; };
{ const h = Array(30).fill(0); for (let i = 0; i < 90000; i++) h[N.draw({ from: 1, to: 30, n: 1, gone: [] })[0] - 1]++; even(h, 3000, '1~30에서 하나'); }
{ // 뺀 번호가 있어도 남은 번호가 고르고, 뺀 번호는 한 번도 안 나온다
  const gone = [1, 2, 7, 13, 20], live = range(1, 20).filter(v => !gone.includes(v)), h = {}; for (let i = 0; i < 60000; i++) { const [v] = N.draw({ from: 1, to: 20, n: 1, gone }); h[v] = (h[v] || 0) + 1; } assert.deepEqual(Object.keys(h).map(Number), live); even(Object.values(h), 60000 / live.length, '빼고 뽑기'); }
{ // 5개에서 3개: 나올 수 있는 차례 60가지가 고르다(자리마다 치우침이 없다)
  const h = {}; for (let i = 0; i < 60000; i++) { const k = N.draw({ from: 1, to: 5, n: 3, gone: [] }).join(); h[k] = (h[k] || 0) + 1; } assert.equal(Object.keys(h).length, 60); even(Object.values(h), 1000, '차례'); }
{ const h = Array(9).fill(0); for (let i = 0; i < 45000; i++) { const [a, b] = N.draw({ from: 0, to: 2, n: 2, again: true, gone: [] }); h[a * 3 + b]++; } even(h, 5000, '또 나와도 될 때'); }
// 무작위 설정: 모두 범위 안이고, 겹치지 않고, 뺀 번호가 없고, 개수가 맞다. 남은 수는 하나씩 세어 본 것과 같다
for (let i = 0; i < 4000; i++) { const r = n => Math.floor(Math.random() * n), from = r(50), to = from + r(60), gone = Array.from({ length: r(40) }, () => r(120)), n = 1 + r(80), l = N.draw({ from, to, n, gone }), free = range(from, to).filter(v => !gone.includes(v)); assert.equal(N.left({ from, to, gone }), free.length); assert.equal(l.length, Math.min(n, free.length)); assert.equal(new Set(l).size, l.length); assert.ok(l.every(v => free.includes(v))); if (l.length === free.length) assert.deepEqual([...l].sort((a, b) => a - b), free); }
// 하나씩 이어 뽑으면 30번 만에 30개가 모두 한 번씩 나온다
{ const seen = []; while (N.left({ from: 1, to: 30, gone: seen })) seen.push(...N.draw({ from: 1, to: 30, n: 1, gone: seen })); assert.deepEqual([...seen].sort((a, b) => a - b), range(1, 30)); }
assert.equal(N.draw({ from: 5, to: 5, n: 3, gone: [5] }).length, 0); assert.equal(N.draw({ from: 0, to: N.TOP, n: N.MOST, gone: [] }).length, N.MOST);
{ const b = N.ban('4, 13 20-25\n28~26, 가, 200', 1, 30); assert.deepEqual([...b.out].sort((a, c) => a - c), [4, 13, 20, 21, 22, 23, 24, 25, 26, 27, 28]); assert.deepEqual(b.bad, ['가']); assert.equal(N.ban('', 1, 9).out.size, 0); assert.deepEqual([...N.ban('1 - 3', 2, 9).out], [2, 3]); }
console.log('랜덤 숫자 검사 통과');
