const assert = require('assert'), V = require('../site/severance.js'), M = require('../site/money-xlsx.js'), Book = require('../site/xlsx.js'), d = V.date;
// 고용노동부 퇴직금 계산기에 실린 예시(2014-10-02 입사, 2017-09-15까지 근무)
{ const r = V.count({ hire: d('2014-10-02'), last: d('2017-09-15'), wage: 2360000, extra: 2360000, bonus: 4e6, leave: 3e5, got: 7080000 }); assert.deepEqual([r.days, r.span, r.mean, V.iso(r.start)], [1080, 92, 88641.31, '2017-06-16']); assert.equal(r.pay, Math.round(88641.31 * 30 * 1080 / 365)); assert.deepEqual(V.spans(r.quit).map(x => x.days), [15, 31, 31, 15]); }
// 국세청 예시: 20년, 1억 원이면 산출세액 112만 원
{ const t = V.tax(1e8, 20); assert.deepEqual([t.less, t.turned, t.ease, t.base, t.raw], [4e7, 36e6, 248e5, 112e5, 112e4]); assert.deepEqual([t.income, t.local, t.net], [112e4, 112e3, 1e8 - 1232e3]); }
for (const [q, a] of [['2027-05-31', '2027-03-01'], ['2028-05-29', '2028-02-29'], ['2028-05-30', '2028-03-01'], ['2027-07-31', '2027-04-30'], ['2027-01-01', '2026-10-01'], ['2027-02-28', '2026-11-28'], ['2027-12-31', '2027-09-30']]) assert.equal(V.iso(V.from(d(q))), a, q);
// 석 달 나누기가 빈틈없는지. 근속연수를 달력으로 따로 센 것과 견준다
for (let q = d('2024-01-01'); q < d('2029-01-01'); q++) { const s = V.spans(q); assert.equal(s.reduce((n, x) => n + x.days, 0), q - V.from(q)); assert.ok(s.length >= 3 && s.length <= 4); assert.ok(q - V.from(q) >= 89 && q - V.from(q) <= 92, V.iso(q)); }
let seed = 11; const any = n => (seed = (seed * 48271) % 2147483647) % n;
for (let i = 0; i < 3000; i++) { const h = d('1995-01-01') + any(9000), q = h + 366 + any(9000), a = new Date(h * 864e5), b = new Date(q * 864e5); let n = b.getUTCFullYear() - a.getUTCFullYear(); const same = Date.UTC(b.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate()); if (same < +b) n++; assert.equal(V.worked(h, q), n, V.iso(h) + V.iso(q)); }
// 세금을 구간마다 잘라 더해 따로 셈한다
const cut = (x, steps) => { let a = 0, sum = 0; for (const [to, r] of steps) { if (x <= a) break; sum += (Math.min(x, to) - a) * r; a = to; } return sum; }, I = Infinity;
for (let i = 0; i < 20000; i++) { const x = any(2) ? any(2e9) : any(2e8), n = 1 + any(40); assert.ok(Math.abs(V.basic(x) - cut(x, [[14e6, 6], [5e7, 15], [88e6, 24], [15e7, 35], [3e8, 38], [5e8, 40], [1e9, 42], [I, 45]]) / 100) < .01); assert.ok(Math.abs(V.eased(x) - cut(x, [[8e6, 100], [7e7, 60], [1e8, 55], [3e8, 45], [I, 35]]) / 100) < .01); assert.equal(V.served(n), cut(n, [[5, 100], [10, 200], [20, 250], [I, 300]]) * 1e4); }
// 통상임금이 더 크면 통상임금으로, 수당이 많으면 평균임금으로
{ const o = { hire: d('2023-03-02'), last: d('2026-12-31'), wage: 3e6 }, r = V.count(o); assert.deepEqual([r.by, r.plain, r.mean, r.days], ['plain', 114832.54, 97826.09, 1401]); assert.equal(V.count({ ...o, extra: 6e5 }).by, 'mean'); }
assert.equal(V.count({ hire: d('2026-01-01'), last: d('2026-12-31'), wage: 1 }).enough, true); assert.equal(V.count({ hire: d('2026-01-01'), last: d('2026-12-30'), wage: 1 }).enough, false);
// 엑셀 수식이 화면의 셈과 같은지
for (let i = 0; i < 400; i++) { const hire = d('2000-01-01') + any(9000), o = { hire, last: hire + 364 + any(8000), wage: 1e6 + any(2e7), extra: any(2) ? any(1e6) : 0, bonus: any(3) ? 0 : any(2e7), leave: any(3) ? 0 : any(3e6) }, r = V.count(o), read = Book.calc(V.sheets(o, M)), at = c => read('퇴직금', c);
  if (!r.enough) continue; assert.deepEqual([at('B14') - 25569, at('B15'), at('B16'), at('B17'), at('B19'), at('B20'), at('B23'), at('B25'), at('B26'), at('B27')], [r.start, r.mean, r.plain, r.pay, r.tax.years, r.tax.less, r.tax.base, r.tax.income, r.tax.local, r.tax.net], JSON.stringify(o)); }
assert.ok(M.files(V.sheets({ hire: d('2023-03-02'), last: d('2026-12-31'), wage: 3e6 }, M), Book).length > 4);
console.log('퇴직금 검사 통과');
