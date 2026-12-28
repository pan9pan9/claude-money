const assert = require('assert'), I = require('../site/interest.js'), M = require('../site/money-xlsx.js'), Book = require('../site/xlsx.js');
const close = (a, b, e = 1.01) => assert.ok(Math.abs(a - b) <= e, a + ' ' + b);
// 손으로 셈한 값. 1,000만 원 연 3% 1년 단리: 이자 30만, 세금 42,000 + 4,200
assert.deepEqual((({ gain, tax, net }) => [gain, tax.income, tax.local, net])(I.count({ first: 1e7, rate: 3, months: 12, grow: 'simple', tax: 'normal' })), [300000, 42000, 4200, 10253800]);
// 50만 원씩 12달 연 4% 단리: 50만 × 0.04 ÷ 12 × 78 = 130,000
assert.deepEqual((({ paid, gain, net }) => [paid, gain, net])(I.count({ monthly: 5e5, rate: 4, months: 12, grow: 'simple', tax: 'normal' })), [6e6, 130000, 6e6 + 130000 - 18200 - 1820]);
assert.deepEqual(I.tax(300000, 'low27'), { income: 27000, local: 1500, all: 28500 }); assert.deepEqual(I.tax(300000, 'low26'), { income: 15000, local: 2700, all: 17700 }); assert.equal(I.tax(300000, 'free').all, 0); assert.equal(I.tax(300000, 'low').all, 4200);
// 공식(등비수열)과 견준다
let seed = 3; const any = n => (seed = (seed * 48271) % 2147483647) % n;
for (let i = 0; i < 5000; i++) { const first = any(5e7), monthly = any(3e6), rate = (1 + any(1500)) / 100, n = 1 + any(600);
  for (const grow of ['simple', 'month', 'year']) { const r = I.count({ first, monthly, rate, months: n, grow, tax: 'free' }), s = grow === 'year' ? Math.exp(Math.log(1 + rate / 100) / 12) - 1 : rate / 1200;
    const want = grow === 'simple' ? first * s * n + monthly * s * n * (n + 1) / 2 : first * (1 + s) ** n + monthly * (1 + s) * ((1 + s) ** n - 1) / s - first - monthly * n; close(r.gain, want, 1.01 + want * 1e-9); assert.equal(r.paid, first + monthly * n); assert.equal(r.points.length, n); } }
close(I.count({ first: 1e7, rate: 7, months: 120, grow: 'year', tax: 'free' }).net, 19671513);
// 목표: 구한 금액이면 넘고, 넉넉히 줄이면 모자란다
for (let i = 0; i < 400; i++) { const key = any(2) ? 'first' : 'monthly', o = { first: key === 'monthly' ? any(1e7) : 0, monthly: 0, rate: any(1200) / 100, months: 1 + any(360), grow: ['simple', 'month', 'year'][any(3)], tax: Object.keys(I.TAXES)[any(5)] }, goal = 1e6 + any(1e9), x = I.need(goal, o, key); assert.ok(I.count({ ...o, [key]: x }).net >= goal); if (x > 40) assert.ok(I.count({ ...o, [key]: x - 40 }).net < goal, JSON.stringify([o, goal, x])); }
assert.equal(I.need(1e6, { first: 2e6, rate: 3, months: 12, grow: 'month', tax: 'free' }, 'monthly'), 0);
assert.deepEqual(I.marks(30), [12, 24, 30]); assert.equal(I.marks(24).length, 24); assert.deepEqual([I.span(12), I.span(30), I.span(7)], ['1년', '2년 6개월', '7개월']);
// 엑셀 수식이 화면의 셈과 같은지
for (let i = 0; i < 60; i++) { const o = { first: any(2) ? any(5e7) : 0, monthly: any(2e6), rate: any(1500) / 100, months: 1 + any(130), grow: ['simple', 'month', 'year'][any(3)], tax: Object.keys(I.TAXES)[any(5)] }, r = I.count(o), read = Book.calc(I.sheets(o, M)), at = c => read('계산', c); assert.equal(at('B12'), r.paid); close(at('B13'), r.gain); if (at('B13') === r.gain) assert.deepEqual([at('B14'), at('B15'), at('B16')], [r.tax.income, r.tax.local, r.net], JSON.stringify(o)); }
{ const f = M.files(I.sheets({ first: 1e7, rate: 7, months: 120, grow: 'year', tax: 'free' }, M), Book), x = new TextDecoder().decode(f.find(y => y.name.endsWith('sheet1.xml')).bytes); assert.ok(x.includes('(1+B6/100)^(1/12)-1')); }
console.log('이자 검사 통과');
