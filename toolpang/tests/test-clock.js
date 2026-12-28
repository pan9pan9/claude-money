// 현재 시간 시계 검사: 한국 시각은 Intl과, 서버와 견주기는 일부러 틀린 시계와 느린 인터넷을 흉내 내어 견준다
const assert = require('assert/strict'), C = require('../site/clock.js'), D = require('../site/date.js');
let seed = 5; const any = n => (seed = (seed * 48271) % 2147483647) % n;
const kr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short' });
for (let i = 0; i < 20000; i++) {
  const t = Date.UTC(2000 + any(60), any(12), 1 + any(28), any(24), any(60), any(60), any(1000)), p = C.parts(t), w = Object.fromEntries(kr.formatToParts(t).map(x => [x.type, x.value]));
  assert.deepEqual([p.y, p.m, p.d, p.h, p.i, p.s, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][p.w]], [+w.year, +w.month, +w.day, +w.hour, +w.minute, +w.second, w.weekday]);
  const a = C.hands(t); assert.ok(Math.abs(a.h - ((p.h % 12) * 30 + p.i / 2 + p.s / 120)) < 1e-9 && Math.abs(a.m - (p.i * 6 + p.s / 10)) < 1e-9 && a.s === p.s * 6); for (const [s, u] of [['on', 1000], ['tenth', 100]]) { const n = C.next(t, s); assert.ok(n > 0 && n <= u && (t + n) % u === 0); }
}
const at = (h, i, s, ms = 0) => Date.UTC(2026, 11, 29, h - 9, i, s, ms), f = (t, o) => { const x = C.face(t, o); return x.half + x.list.join(':') + (x.tenth && '.' + x.tenth); };
assert.deepEqual([f(at(0, 5, 9)), f(at(0, 5, 9), { half: true }), f(at(12, 0, 0), { half: true }), f(at(23, 59, 59, 987), { half: true, sec: 'tenth' }), f(at(9, 7, 3), { sec: 'off' })], ['00:05:09', '오전12:05:09', '오후12:00:00', '오후11:59:59.9', '09:07']);
const m = D.lunar(D.day(2027, 2, 7)); assert.deepEqual([m.m, m.d], [1, 1]); // 2027년 설날
assert.deepEqual([C.gap(2340), C.gap(-1000), C.gap(12e3), C.gap(192e3), C.gap(372e4), C.gap(864e5 * 3)], ['2.3초', '1초', '12초', '3분 12초', '1시간 2분', '3일 0시간']); assert.match(C.say(3000), /3초 느려서/); assert.match(C.say(-3000), /3초 빨라서/); assert.match(C.say(100), /잘 맞아요/);
// 서버: 초까지만 알려 준다. skew만큼 이 기기가 느리다. 가는 길과 오는 길의 시간은 제멋대로
const world = (skew, trip, wild = 0) => { let real = 1.8e12 + any(1e6), asked = 0; return { get asked() { return asked; }, now: () => real - skew, nap: async ms => { real += ms + any(12); }, ask: async () => { asked++; const sent = real - skew; real += trip * (.2 + any(60) / 100) + any(wild + 1); const date = Math.floor(real / 1000) * 1000; real += trip * .4; return { sent, got: real - skew, date }; } }; };
(async () => {
  let worst = 0, most = 0; for (let i = 0; i < 3000; i++) {
    const skew = [0, 40, 2300, -7400, 6e5, -3.6e6][any(6)] + any(900), trip = 8 + any(120), w = world(skew, trip, any(4) ? 0 : 200), r = await C.sync({ ask: w.ask, nap: w.nap, now: w.now });
    assert.ok(r && r.lo <= skew + 1 && r.hi >= skew - 1, `참값이 범위 밖: ${skew} ${JSON.stringify(r)}`); assert.ok(w.asked <= 8); most = Math.max(most, w.asked); if (trip <= 60) worst = Math.max(worst, w.wild ? 0 : (r.hi - r.lo) / 2);
  }
  // 끊기거나 도중에 시계가 바뀌거나 답이 이상하면 이 기기의 시계를 그대로 쓴다
  let n = 0; assert.equal(await C.sync({ ask: async () => { n++; throw Error('끊김'); }, nap: async () => {}, now: () => 0 }), null); assert.equal(n, 2); assert.equal(C.shift(null), 0); assert.equal(await C.sync({ ask: async () => ({ sent: 0, got: 1, date: NaN }), nap: async () => {}, now: () => 0 }), null);
  assert.equal(C.shift({ lo: -30, hi: 20 }), 0); assert.equal(C.shift({ lo: 1000, hi: 1100 }), 1050); assert.equal(C.meet({ lo: 0, hi: 10 }, { sent: 0, got: 5, date: 5000 }), null);
  const w = world(5000, 40), good = await C.sync({ ask: w.ask, nap: w.nap, now: w.now }); assert.ok(C.meet(good, await w.ask()));
  console.log(`현재 시간 시계 검사 통과 (물은 횟수 많아야 ${most}번, 오가는 데 60ms 아래면 오차 많아야 ${Math.round(worst)}ms)`);
})();
