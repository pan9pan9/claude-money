// 주휴수당 검사. 시간은 분으로 센다
const assert = require('assert/strict'), W = require('../site/wage.js'), C = require('../site/calc.js');
const d = (s, e, r = 0) => W.day(s, e, r), days = (x, ...on) => W.NAMES.map(n => on.includes(n) ? x : null);
assert.deepEqual(d('10:00', '14:30', 30), { work: 240, night: 0 }); assert.deepEqual(d('18:00', '02:00', 60), { work: 420, night: 240 }); assert.deepEqual(d('22:00', '06:00', 60), { work: 420, night: 420 });
assert.deepEqual(d('00:00', '07:00'), { work: 420, night: 360 }); assert.deepEqual(d('23:00', '07:00'), { work: 480, night: 420 }); assert.equal(d('09:00', '09:00').work, 1440); assert.equal(d('09:00', '09:30', 30), null); assert.equal(d('', '10:00'), null);
// 주 20시간이면 4시간치 42,800원, 주 40시간이면 209시간 2,236,300원(고시된 월 환산액)
{ const w = W.week(days(d('10:00', '14:30', 30), '월', '화', '수', '목', '금')), p = W.pay(10700, w); assert.deepEqual([w.work, w.set, w.holiday, w.over], [1200, 1200, 240, 0]); assert.deepEqual([p.base, p.holiday, p.week, p.month, p.real], [214000, 42800, 256800, C.pay(10700, 20).month, 12840]); }
{ const p = W.pay(10700, W.week(days(d('09:00', '18:00', 60), '월', '화', '수', '목', '금')), true); assert.equal(p.month, 2236300); assert.equal(p.hour, 209); }
// 시간만 넣을 때는 예전 셈과 같다(주 40시간까지)
for (let h = 1; h <= 40; h += .5) for (const wage of [9870, 10320, 10700, 12345]) { const p = W.pay(wage, W.hours(h)), old = C.pay(wage, h); ['base', 'holiday', 'month'].forEach(k => assert.ok(Math.abs(p[k] - old[k]) <= 1, h + '/' + wage)); } // 1원은 예전 셈의 소수 오차(12,345원 × 4.1시간 = 50,614.5원)
assert.equal(W.hours(14.9).holiday, 0); assert.equal(W.hours(15).holiday, 180); assert.equal(W.hours(52).holiday, 480); assert.equal(W.hours(52).over, 720);
// 하루 10시간씩 이틀: 일하기로 한 시간은 하루 8시간까지라 16시간, 주휴 3.2시간. 나머지 4시간은 연장
{ const w = W.week(days(d('09:00', '20:00', 60), '토', '일')); assert.deepEqual([w.work, w.set, w.over, w.holiday], [1200, 960, 240, 192]); assert.equal(W.pay(10000, w).extra, 0); assert.equal(W.pay(10000, w, true).extra, 20000); }
// 하루 7시간 45분씩 이틀 = 15시간 30분은 되고, 하루 10시간 한 번 + 5시간은 13시간이라 안 된다
assert.equal(W.week(days(d('09:00', '17:45', 60), '월', '화')).holiday, 186); assert.equal(W.week([d('09:00', '20:00', 60), d('09:00', '14:00'), null, null, null, null, null]).holiday, 0);
// 주휴수당이 든 시급 12,840원 안의 진짜 시급은 10,700원
assert.equal(Math.round(W.bare(12840, W.hours(20))), 10700); assert.equal(W.bare(10700, W.hours(10)), 10700);
// 달력. 2027년 1월은 금요일에 시작하고 일요일이 5번(3·10·17·24·31일)
{ const five = days(d('10:00', '14:30', 30), '월', '화', '수', '목', '금'), a = W.month(2027, 1, five, {}, 10700); assert.equal(a.cells.length % 7, 0); assert.deepEqual([a.work / 240, a.weeks, a.base, a.holiday, a.total], [21, 5, 21 * 42800, 5 * 42800, 26 * 42800]);
  const b = W.month(2027, 1, five, { '2027-01-05': 'off' }, 10700); assert.deepEqual([b.work / 240, b.weeks, b.lost, b.off], [20, 4, 1, 1]);
  const c = W.month(2027, 1, five, { '2027-01-05': 'shut' }, 10700); assert.deepEqual([c.work / 240, c.weeks, c.shut], [20, 5, 1]);
  const all = W.month(2027, 1, five, Object.fromEntries([4, 5, 6, 7, 8].map(n => [W.key(2027, 1, n), 'shut'])), 10700); assert.equal(all.weeks, 4); // 한 주를 모두 쉬면 주휴도 없다
  const e = W.month(2027, 1, five, { '2027-01-09': 'add' }, 10700, true); assert.deepEqual([e.work / 240, e.add, e.extra], [22, 1, 21400]);
  assert.equal(W.month(2027, 1, five, { '2026-12-31': 'off' }, 10700).weeks, 4); assert.equal(W.month(2027, 1, five, { '2027-01-09': 'off' }, 10700).weeks, 5); // 앞달에 빠진 날도 그 주에 든다. 원래 쉬는 날의 결근 표시는 뜻이 없다
  // 주 6일 8시간: 여섯째 날은 40시간을 넘어 모두 연장. 달이 바뀌는 주도 월요일부터 센다
  const six = W.month(2027, 1, days(d('09:00', '18:00', 60), '월', '화', '수', '목', '금', '토'), {}, 10000, true); assert.deepEqual([six.over / 480, six.extra], [5, 5 * 40000]); }
for (let y = 2026; y <= 2028; y++) for (let m = 1; m <= 12; m++) { const five = days(d('09:00', '18:00', 60), '월', '화', '수', '목', '금'), a = W.month(y, m, five, {}, 10000), inn = a.cells.filter(c => c.inside); assert.equal(inn.length, W.last(y, m)); assert.equal(inn[0].d, 1); assert.equal(a.work / 480, inn.filter(c => c.plan).length); }
assert.equal(W.say(1230), '20시간 30분'); assert.equal(W.say(30), '30분'); assert.equal(W.say(0), '0시간');
console.log('주휴수당 검사 통과');
