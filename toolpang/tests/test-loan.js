const assert = require('assert'), L = require('../site/loan.js'), M = require('../site/money-xlsx.js'), Book = require('../site/xlsx.js');
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, a + ' ' + b);
// 2억 원 4% 30년: 엑셀 =PMT(4%/12,360,-200000000)은 954,830.59
{ const r = L.count({ amount: 2e8, rate: 4, months: 360, way: 'same' }); assert.equal(r.first, 954831); near(r.interest, 954830.59 * 360 - 2e8, 200); assert.equal(r.rows.at(-1)[3], 0); }
// 원금균등 총이자 = 원금 × 월이율 × (n+1) ÷ 2, 만기일시 = 원금 × 월이율 × n
near(L.count({ amount: 12e7, rate: 5, months: 120, way: 'principal' }).interest, 12e7 * .05 / 12 * 121 / 2, 60); assert.equal(L.count({ amount: 12e7, rate: 5, months: 120, way: 'end' }).interest, 6e7);
// 체증식: 첫 달은 이자만, 달마다 같은 금액씩 는다
{ const r = L.count({ amount: 1e8, rate: 3, months: 120, way: 'rising' }), pay = r.rows.map(x => x[0] + x[1]); assert.equal(pay[0], 250000); assert.equal(r.rows[0][0], 0); for (let k = 1; k < 119; k++) near(pay[k] - pay[k - 1], L.rise(1e8, .0025, 120), 1.01); near(pay[119] - pay[118], pay[1] - pay[0], 200); near(pay.slice(0, 6).reduce((a, x) => a + x) / 6, 281659, 2); }
let seed = 9; const any = n => (seed = (seed * 48271) % 2147483647) % n, ways = Object.keys(L.WAYS);
const some = () => { const months = 6 + any(500), grace = any(3) ? 0 : any(months - 2), extra = any(2) ? 1e6 + any(1e8) : 0; return { amount: 1e6 + any(1e9), rate: any(8) ? any(1500) / 100 : 0, months, grace, way: ways[any(4)], extra, at: extra ? 1 + any(months - 1) : 0, mode: any(2) ? 'pay' : 'term' }; };
for (let t = 0; t < 4000; t++) { const o = some(), r = L.count(o); assert.equal(r.rows.reduce((a, x) => a + x[0] + x[2], 0), o.amount, '원금 합'); assert.equal(r.rows.at(-1)[3], 0); assert.ok(r.months <= o.months);
  // 낸 돈을 처음 값어치로 되돌려 더하면 빌린 돈이 된다(따로 셈)
  const i = o.rate / 1200, pv = r.rows.reduce((a, x, k) => a + (x[0] + x[1] + x[2]) / (1 + i) ** (k + 1), 0); near(pv, o.amount, 400);
  if (o.extra) { const b = L.count({ ...o, extra: 0, at: 0 }); assert.ok(r.interest <= b.interest + 300, JSON.stringify(o)); } }
// 중간에 갚고 '낼 돈 줄이기'면 남은 돈으로 새로 빌린 것과 같다
{ const o = { amount: 2e8, rate: 4, months: 360, way: 'same', extra: 5e7, at: 60, mode: 'pay' }, r = L.count(o), left = r.rows[59][3]; near(r.after, L.level(left, .04 / 12, 300), 1); assert.equal(r.months, 360); const s = L.count({ ...o, mode: 'term' }); assert.equal(s.after, 954831); assert.ok(s.months < 260 && s.interest < r.interest); }
// 엑셀 수식이 화면의 셈과 같은지
for (let t = 0; t < 60; t++) { const o = some(), r = L.count(o), s = L.sheets(o, M), read = Book.calc(s), at = c => read('계산', c); assert.deepEqual([at('B15'), at('B17')], [r.interest, r.rows.filter(x => x[0] + x[1] > 0).length], JSON.stringify(o)); }
// 엑셀에만 적는 체증식 식(등비수열 합)이 하나씩 더한 값과 같은지
for (let t = 0; t < 500; t++) { const p = 1e8, i = (1 + any(1500)) / 120000, m = 2 + any(500), v = 1 / (1 + i); const x = p * v ** m * (1 - v) ** 2 / (v ** 2 * (1 - m * v ** (m - 1) + (m - 1) * v ** m)); if (i > .001) near(x / L.rise(p, i, m), 1, 1e-6); }
assert.ok(M.files(L.sheets({ amount: 2e8, rate: 4, months: 360, way: 'rising' }, M), Book).length > 4);
console.log('대출 검사 통과');
