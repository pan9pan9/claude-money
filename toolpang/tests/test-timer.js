// 타이머 셈 검사. node test.js가 함께 돌린다
const assert = require('assert'), T = require('../site/timer.js'), { SEC, MIN, HOUR } = T;
// 시간 글자
for (const [s, ms] of [['1000', 10 * MIN], ['1030', 10 * MIN + 30 * SEC], ['90', 90 * SEC], ['5', 5 * SEC], ['13000', HOUR + 30 * MIN], ['', 0], ['99:99:99', T.MAX]]) assert.equal(T.typed(s), ms, s);
for (const [ms, s] of [[10 * MIN, '10:00'], [10 * MIN - 1, '10:00'], [10 * MIN - 1000, '09:59'], [1, '00:01'], [0, '00:00'], [-5, '00:00'], [HOUR, '1:00:00'], [HOUR - 1000, '59:59']]) assert.equal(T.face(ms), s);
for (const [ms, s] of [[0, '00:00.00'], [9, '00:00.00'], [12345, '00:12.34'], [HOUR + 61230, '1:01:01.23']]) assert.equal(T.lap(ms), s);
for (const [t, ms] of [['10분', 10 * MIN], ['1시간30분', 1.5 * HOUR], ['1시간 30분', 1.5 * HOUR], ['90초', 90 * SEC], ['90분', 1.5 * HOUR], ['1분30초', 90 * SEC], ['10', 0], ['시계', 0], ['', 0]]) assert.equal(T.read(t), ms, t);
for (const ms of [10 * MIN, 90 * SEC, 1.5 * HOUR, 45 * SEC]) assert.equal(T.read(T.say(ms)), ms);
// 1초부터 100시간까지 어떤 길이든 원판 숫자가 12개를 넘지 않고, 0에서 시작한다
for (let s = 1; s < 360000; s += s < 4000 ? 1 : 977) { const l = T.ticks(s * SEC), big = l.filter(t => t.big); assert.ok(big.length >= 1 && big.length <= 12, `${s}초 ${big.length}개`); assert.ok(l.length <= 100, `${s}초 눈금 ${l.length}`); assert.equal(l[0].at, 0); assert.ok(l.every(t => t.at < 1)); }
assert.deepEqual(T.ticks(10 * MIN).filter(t => t.big).map(t => t.text), ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
assert.deepEqual(T.ticks(HOUR).filter(t => t.big).map(t => t.text), ['0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']);
// 운동: 합이 손으로 센 것과 같고, 1초씩 걸어가며 세어도 같은 자리다
for (const o of [{ ready: 10, work: 20, rest: 10, sets: 8 }, { ready: 0, work: 40, rest: 20, sets: 1 }, { ready: 5, work: 30, rest: 0, sets: 3 }]) {
  const l = T.plan(o), all = o.ready + o.work * o.sets + o.rest * (o.sets - 1); assert.equal(T.length(l), all * SEC); const walk = [];
  for (let i = 0; i < o.ready; i++) walk.push('ready1'); for (let k = 1; k <= o.sets; k++) { for (let i = 0; i < o.work; i++) walk.push('work' + k); if (k < o.sets) for (let i = 0; i < o.rest; i++) walk.push('rest' + k); }
  walk.forEach((w, s) => { const p = T.where(l, s * SEC); assert.equal(p.kind + p.set, w, `${s}초`); assert.equal(p.rest, (all - s) * SEC); }); assert.equal(T.where(l, all * SEC), null);
}
assert.equal(T.length(T.plan({ ready: 10, work: 20, rest: 10, sets: 8 })), 4 * MIN); // 타바타: 준비 10초 + 20×8 + 10×7 = 240초
// 뽀모도로 4번이면 짧게 셋, 길게 하나
{ let k = 'focus', n = 0; const seen = []; for (let i = 0; i < 16; i++) { seen.push(k); if (k === 'focus') n++; k = T.next(k, n, 4); } assert.equal(seen.join(' '), 'focus short focus short focus short focus long focus short focus short focus short focus long'); }
{ const now = +new Date(2027, 2, 1, 0, 30), w = T.week({ '2027-02-28': [3, 75], '2027-03-01': [1, 25] }, now); assert.deepEqual(w.map(d => d.n), [0, 0, 0, 0, 0, 3, 1]); assert.equal(w.at(-1).day, '월'); assert.equal(w.length, 7); }
// 구간 기록
{ const m = [61230, 120000, 185550], l = T.laps(m); assert.deepEqual(l.map(x => x.one), [61230, 58770, 65550]); assert.deepEqual(l.map(x => x.mark), ['', 'fast', 'slow']); assert.equal(l.reduce((a, x) => a + x.one, 0), m[2]);
  assert.ok(T.laps([1, 2]).every(x => !x.mark)); const c = T.lapCsv(m).split('\r\n'); assert.ok(c[0].startsWith('\ufeff구간')); assert.equal(c[1], '1,01:01.23,01:01.23,61.23,61.23'); assert.equal(c.length, 5); assert.equal(T.lapText(m).split('\n')[3], '3\t01:05.55\t03:05.55'); }
// 시험 시각: 낮, 시작 전, 끝난 뒤, 자정을 넘기는 시험
{ const at = (h, m, d = 5) => +new Date(2027, 4, d, h, m); let e = T.exam('09:00', '10:40', at(9, 30)); assert.equal(e.state, 'on'); assert.equal(e.end - at(9, 30), 70 * MIN); assert.equal(T.exam('09:00', '10:40', at(8, 0)).state, 'before'); assert.equal(T.exam('09:00', '10:40', at(10, 40)).state, 'after');
  e = T.exam('23:00', '01:00', at(23, 30)); assert.equal(e.state, 'on'); assert.equal(e.end, at(1, 0, 6)); e = T.exam('23:00', '01:00', at(0, 30)); assert.equal(e.state, 'on'); assert.equal(e.start, at(23, 0, 4)); assert.equal(T.exam('23:00', '01:00', at(12, 0)).state, 'before'); assert.equal(T.exam('09:00', '09:00', at(9, 0)), null); assert.equal(T.exam('', '09:00', at(9, 0)), null); }
// 수능 시간표: 평가원 자료에 함께 적힌 시험 시간(분)과 시각의 차가 같다
assert.deepEqual(T.EXAMS[2027].map(e => T.span(e) / MIN), [80, 100, 70, 30, 30, 30, 40]); assert.deepEqual(T.EXAMS[2028].map(e => T.span(e) / MIN), [80, 100, 70, 30, 40, 40, 30]);
for (const l of Object.values(T.EXAMS)) l.forEach((e, i) => { if (i) assert.ok(T.clock(l[i - 1][2]) < T.clock(e[1])); });
console.log('타이머 셈 통과');
