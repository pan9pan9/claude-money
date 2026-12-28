const assert = require('assert'), P = require('../site/percent.js'), at = id => P.LINES.find(l => l.id === id).now, val = (id, a, b) => P.clean(at(id)(a, b).value);
assert.equal(val('of', 80000, 15), 12000); assert.equal(val('rate', 250, 45), 18); assert.equal(val('change', 40000, 50000), 25); assert.equal(at('change')(50000, 40000).sub, '줄었어요'); assert.equal(val('change', 50000, 40000), 20); assert.equal(val('off', 39000, 30), 27300); assert.equal(val('add', 50000, 10), 55000); assert.equal(val('before', 27300, 30), 39000);
for (const [id, a, b] of [['rate', 0, 3], ['change', 0, 3], ['off', 10, 101], ['before', 10, 100]]) assert.ok(at(id)(a, b).stop);
// 정수 셈(BigInt)으로 따로 견준다. 퍼센트는 소수 둘째 자리까지
let seed = 13; const any = n => (seed = (seed * 48271) % 2147483647) % n, close = (x, top, bottom) => { const want = Number(top * 10n ** 9n / bottom) / 1e9; assert.ok(Math.abs(x - want) <= Math.max(1e-8, Math.abs(want) * 1e-10), x + ' ' + want); };
for (let i = 0; i < 10000; i++) { const a = 1 + any(1e9), p = any(9999), b = p / 100, A = BigInt(a), Q = BigInt(p), c = any(1e9), C = BigInt(c);
  close(val('of', a, b), A * Q, 10000n); close(val('off', a, b), A * (10000n - Q), 10000n); close(val('add', a, b), A * (10000n + Q), 10000n); close(val('before', a, b), A * 10000n, 10000n - Q); close(val('rate', a, c), C * 100n, A); close(val('change', a, c), (c > a ? C - A : A - C) * 100n, A);
  // 뺀 뒤 원래 값을 찾으면 처음으로 돌아온다
  assert.ok(Math.abs(val('before', val('off', a, b), b) - a) < a * 1e-8 + 1e-6); }
assert.deepEqual(['0012345.6.7', '.5', '1234567', 'abc', '3.', '-20%'].map(P.tidy), ['12,345.67', '0.5', '1,234,567', '', '3.', '20']); assert.equal(P.read('12,345.6'), 12345.6); assert.equal(P.read(''), null);
assert.deepEqual([P.show(100 / 3), P.rough(100 / 3), P.show(12.5), P.rough(12.5), P.show(.1 + .2), P.rough(.1 + .2), P.show(.00123456)], ['33.33', true, '12.5', false, '0.3', false, '0.00123']);
assert.deepEqual([['45', '은/는 몇'], ['250', '은/는'], ['50,000', '으로/로'], ['7', '으로/로'], ['7', '이/가'], ['3', '으로/로'], ['12.5', '이/가'], ['0.6', '은/는'], ['1,000,000,000,000', '은/는'], ['5', '% 빼면?']].map(x => P.josa(...x)), ['는 몇', '은', '으로', '로', '이', '으로', '가', '은', '는', '% 빼면?']);
console.log('퍼센트 검사 통과');
