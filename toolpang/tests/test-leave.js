// 연차 계산 검사. 화면의 셈(leave.js)과 엑셀 수식(leave-xlsx.js)을 견준다
const assert = require('assert/strict'), L = require('../site/leave.js'), X = require('../site/leave-xlsx.js'), Book = require('../site/xlsx.js'), d = s => L.date(s).at;
// 근로기준법 제60조: 1년 15일, 3년부터 2년마다 하루, 25일까지. 1년 미만은 한 달에 하루, 11일까지
assert.deepEqual([0, 1, 2, 3, 4, 5, 20, 21, 22, 40].map(L.yearly), [0, 15, 15, 16, 16, 17, 24, 25, 25, 25]);
assert.equal(L.whole(d('2025-01-01'), d('2025-12-31')), 11); assert.equal(L.whole(d('2025-01-01'), d('2026-01-01')), 26); // 365일이면 11일, 366일째에 15일이 더(대법원 2021다227100)
// 노동OK에 나온 회계연도 예시: 2017-11-12 입사자와 2021-01-01 입사자
assert.deepEqual([1, 2, 3, 4].map(k => L.fiscal(d('2017-11-12'), k)), [2.1, 15, 15, 16]); assert.deepEqual([1, 2, 3].map(k => L.fiscal(d('2021-01-01'), k)), [15, 15, 16]);
assert.deepEqual([.1, .5, 1].map(unit => L.fiscal(d('2026-07-01'), 1, { unit })), [7.6, 8, 8]); assert.equal(L.fiscal(d('2026-01-02'), 1), 15); assert.equal(L.fiscal(d('2024-03-04'), 1), 12.5); // 15 × 303 ÷ 366 = 12.42를 올림
// 노동OK 계산기에 같은 날짜를 넣어 견준 값(2026-12-27): 2020-07-01 입사자의 2027-01-01까지, 2017-11-12 입사자의 입사일 기준
assert.deepEqual([2, 3, 4, 5, 6, 7].map(k => L.fiscal(d('2020-07-01'), k)), [15, 15, 16, 16, 17, 17]); assert.equal(L.whole(d('2020-07-01'), d('2027-01-01')), 107); assert.equal(L.whole(d('2017-11-12'), d('2021-01-01')), 57); assert.equal(L.now(d('2026-05-20'), d('2027-01-01'), { by: 'year' }).total, 16.3);
// 그달에 같은 날이 없으면 다음 달 1일
assert.deepEqual([1, 2, 3].map(k => L.iso(L.after(d('2026-01-31'), k))), ['2026-03-01', '2026-03-31', '2026-05-01']); assert.equal(L.iso(L.after(d('2024-02-29'), 12)), '2025-03-01');
assert.equal(L.months(d('2026-01-31'), d('2026-02-28')), 0); assert.equal(L.months(d('2026-01-31'), d('2026-03-01')), 1);
for (const [s, want] of [['2024-03-04', '2024-03-04'], ['24.3.4', '2024-03-04'], ['99/12/31', '1999-12-31'], ['20240304', '2024-03-04'], ['2024년 3월 4일', '2024-03-04'], ['2024. 03. 04.', '2024-03-04']]) assert.equal(L.iso(d(s)), want, s);
for (const s of ['2026-02-31', '20260231', '홍길동', '010-1234-5678', '1234567890', '']) assert.equal(L.date(s), null, s);
assert.deepEqual(L.people('이름\t입사일\n1. 홍길동\t2024-03-04\n김철수 24.3.4 입사\n2025년 7월 1일, 이영희\n\n박민수\n최유진 20260231\n<b>\t2020-1-1').list.map(p => p.name + L.iso(p.hire)), ['홍길동2024-03-04', '김철수2024-03-04', '이영희2025-07-01', '<b>2020-01-01']);
assert.deepEqual(L.people('이름\t입사일\n박민수\n최유진 20260231').bad, [2, 3]); assert.equal(L.pay(2090000, 1), 80000);
// 받는 날이 지나면 생긴 만큼 정확히 늘고, 다음 날짜는 앞으로 나올 첫 연차와 같다
let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648, Math.floor(seed / 2147483648 * n));
const cases = Array.from({ length: 1200 }, (_, i) => { const hire = d('1998-01-01') + rnd(10800), p = L.parts(hire), first = i % 7 === 0 ? L.day(p[0], p[1], 1) : i % 11 === 0 ? L.day(p[0], p[1] + 1, 1) - 1 : hire; return { hire: first, on: first + (i % 3 ? rnd(900) : rnd(11000)), by: i % 2 ? 'year' : 'hire', month: [1, 1, 3, 4, 7][rnd(5)], unit: [.1, .5, 1][rnd(3)], miss: i % 5 ? 0 : rnd(4) }; });
for (const c of cases) { const next = L.coming(c.hire, c.on, 3, c); assert.ok(next.length === 3 && next[0].at > c.on && next[0].at <= next[1].at); const a = L.whole(c.hire, next[0].at - 1, c), b = L.whole(c.hire, next[0].at, c), gain = next.filter(g => g.at === next[0].at).reduce((s, g) => s + (g.kind === 'month' ? 0 : g.days), 0); if (!c.miss) assert.ok(Math.abs(b - a - gain - (next[0].kind === 'month' || next[1].at === next[0].at && next[1].kind === 'month' ? 1 : 0)) < .01, JSON.stringify(c)); }
// 엑셀 수식과 화면이 같은지. 설정이 같은 사람끼리 한 파일에 넣는다
{ let seen = 0; for (const c of cases) { const r = X.FIRST, read = Book.calc(X.sheets({ people: [{ name: '가', hire: c.hire, miss: c.miss }], on: c.on, by: c.by, month: c.month, unit: c.unit })), n = L.now(c.hire, c.on, c), cell = k => read('관리대장', k + r);
    assert.equal(cell('E'), n.months, JSON.stringify(c)); assert.equal(Math.round(cell('F') * 10) / 10, n.total, JSON.stringify(c)); assert.equal(cell('I') - X.SERIAL, n.from, JSON.stringify(c)); assert.equal(cell('J') - X.SERIAL, L.coming(c.hire, c.on, 1, c)[0].at, JSON.stringify(c)); assert.equal(read('관리대장', 'F' + (r + 1)), ''); seen++; } assert.equal(seen, cases.length); }
// 쓴 연차: 이번 연차가 시작된 뒤 쓴 것만 뺀다. 회계연도 첫해에 11일을 넘게 쓴 것은 비례 연차에서 뺀다
{ const run = (by, on, used) => { const read = Book.calc(X.sheets({ people: [{ name: '가', hire: d('2025-07-01') }, { name: '나', hire: d('2025-07-01') }], on: d(on), by, used: used.map(([at, days, name = '가']) => ({ at: d(at), name, days })) })); return ['F', 'G', 'H'].map(k => read('관리대장', k + X.FIRST)); };
  assert.deepEqual(run('hire', '2026-07-01', [['2026-06-30', 3], ['2026-07-01', .5], ['2026-07-01', 2, '나'], ['2026-07-02', 1]]), [15, .5, 14.5]);
  assert.deepEqual(run('year', '2026-08-01', [['2026-03-02', 13], ['2026-07-15', 1]]), [7.6, 3, 4.6]); assert.deepEqual(run('year', '2027-01-01', [['2026-08-02', 5]]), [15, 0, 15]); }
{ const f = X.files({ people: [{ name: '<b>&"가', hire: d('2024-03-04') }], by: 'hire' }), all = f.map(x => new TextDecoder().decode(x.bytes)); assert.ok(!all.some(t => /<b>&"|NaN|undefined/.test(t))); assert.ok(all.some(t => t.includes('<f>TODAY()</f>'))); }
console.log('연차 검사 통과');
