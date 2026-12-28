// 세계 시간의 셈. 정답 tests/world-tz.json은 IANA tzdata 2026f에서 뽑았다
const assert = require('assert'), W = require('../site/world.js'), TZ = require('./world-tz.json'), C = W.CITIES, all = Object.values(C), t = (...a) => Date.UTC(...a);
{ // 모든 도시의 시차가 새 시간대 자료와 같다. 바뀌는 때의 앞뒤와, 그 사이 다달이
  for (const zone of new Set(all.map(c => c.zone))) { const list = TZ[zone]; assert.ok(list, zone); const is = m => list.findLast(x => x[0] <= m)[1], end = t(2028, 11, 31) / 6e4;
    for (const [m] of list) for (const d of [0, 15, 60, -15, -60]) if (m + d >= list[0][0]) assert.equal(W.offset(zone, (m + d) * 6e4), is(m + d), zone + ' ' + new Date((m + d) * 6e4).toISOString());
    for (let m = list[0][0]; m < end; m += 1440 * 23 + 60) assert.equal(W.offset(zone, m * 6e4), is(m), zone + ' ' + new Date(m * 6e4).toISOString()); }
  assert.ok(all.length > 180); assert.equal(new Set(all.map(c => c.name)).size, all.length); for (const c of all) { assert.ok(W.find(c.name).some(x => x.id === c.id), c.name); assert.ok(W.find(c.id).some(x => x.id === c.id), c.id); }
  for (const f of Object.values(W.FIX)) assert.ok(f[0] < f[1]); }
{ // 한 낱말이 두 도시를 가리키지 않는다. '선전 광주시'처럼 한국 땅 이름과 겹치는 말도 없다
  const seen = {}; for (const c of all) for (const w of c.words) { assert.ok(!seen[w], `${w}: ${seen[w]}, ${c.id}`); seen[w] = c.id; }
  for (const [k, a] of Object.entries(W.ABBR)) { assert.ok(!a[2] || C[a[2]], k); if (a[0] !== null && a[2]) assert.ok([W.offset(C[a[2]].zone, t(2027, 0, 15)), W.offset(C[a[2]].zone, t(2027, 6, 15))].includes(a[0]), k); }
  for (const l of Object.values(W.WIDE)) l.forEach(i => assert.ok(C[i], i)); }

const now = t(2026, 11, 28, 15), home = C.seoul, say = q => { const r = W.read(q, now, home); if (!r) return null; const f = p => { const l = W.local(p, r.t ?? now); return `${W.label(p)} ${l.m}/${l.d} ${W.clock(l.h, l.i)}`; }; return (r.t === null ? '지금 ' : '') + f(r.from) + ' = ' + f(r.to || home); };
for (const [q, a] of Object.entries({
  '뉴욕 12월 30일 오후 3시': '뉴욕 12/30 오후 3:00 = 서울 12/31 오전 5:00', '뉴욕 12월 30일 오후 3시는 한국 몇 시?': '뉴욕 12/30 오후 3:00 = 서울 12/31 오전 5:00',
  '3pm PST': 'PST 12/28 오후 3:00 = 서울 12/29 오전 8:00', '한국시간 3pm pst': 'PST 12/28 오후 3:00 = 서울 12/29 오전 8:00', '5pm. PST 한국시간': 'PST 12/28 오후 5:00 = 서울 12/29 오전 10:00', '8pm est to kst': 'EST 12/28 오후 8:00 = KST 12/29 오전 10:00',
  '10am est tomorrow': 'EST 12/29 오전 10:00 = 서울 12/30 오전 0:00', '14 utc 한국시간': 'UTC 12/28 오후 2:00 = 서울 12/28 오후 11:00', '1400 UTC': 'UTC 12/28 오후 2:00 = 서울 12/28 오후 11:00', '2026-12-30T14:00:00Z': 'UTC 12/30 오후 2:00 = 서울 12/30 오후 11:00',
  '2026-12-30 14:00+05:30': 'UTC+5:30 12/30 오후 2:00 = 서울 12/30 오후 5:30', 'GMT-5 9am': 'UTC-5 12/28 오전 9:00 = 서울 12/28 오후 11:00', '서울 오후 9시 런던': '서울 12/29 오후 9:00 = 런던 12/29 오후 12:00', '한국 시간으로 뉴욕 오후 3시': '뉴욕 12/28 오후 3:00 = 서울 12/29 오전 5:00',
  '뉴욕': '지금 뉴욕 12/28 오전 10:00 = 서울 12/29 오전 0:00', '로마에서 다음 주 금요일 저녁 7시 반': '로마 1/8 오후 7:30 = 서울 1/9 오전 3:30', 'LA 3시': '로스앤젤레스 12/28 오후 3:00 = 서울 12/29 오전 8:00', 'july 4 7pm ET': 'ET 7/4 오후 7:00 = 서울 7/5 오전 8:00',
  '빈 밤 12시': '빈 12/29 오전 0:00 = 서울 12/29 오전 8:00', 'midnight PST': 'PST 12/28 오전 0:00 = 서울 12/28 오후 5:00', '런던 정오': '런던 12/28 오후 12:00 = 서울 12/28 오후 9:00', '말레이시아 12/30 15:00': '쿠알라룸푸르 12/30 오후 3:00 = 서울 12/30 오후 4:00', '인도네시아 아침 8시': '자카르타 12/28 오전 8:00 = 서울 12/28 오전 10:00',
  'new york 3 pm': '뉴욕 12/28 오후 3:00 = 서울 12/29 오전 5:00', '밴쿠버 1월 5일 오전 9시': '밴쿠버 1/5 오전 9:00 = 서울 1/6 오전 1:00', '니스 어제 21:30': '니스 12/27 오후 9:30 = 서울 12/28 오전 5:30', '미국 서부 시간 오후 1시': null, '두바이 30일 14:00': '두바이 12/30 오후 2:00 = 서울 12/30 오후 7:00', '안녕하세요': null, '25시 뉴욕': null, '뉴욕 2월 30일 3시': null, '': null }))
  if (q !== '미국 서부 시간 오후 1시') assert.equal(say(q), a, q); else assert.match(say(q), /^로스앤젤레스 12\/28 오후 1:00/);
{ const kinds = q => W.read(q, now, home).notes.map(n => n.kind).join(); assert.equal(kinds('미국 7시'), 'half,wide'); assert.equal(kinds('뉴욕 오전 7시'), ''); assert.equal(kinds('파리 1월 5일 자정'), 'midnight'); assert.equal(kinds('파리 1월 5일 밤 12시'), 'night'); assert.equal(kinds('usa 7am'), 'wide'); }

{ // 서머타임이 바뀌는 날: 없는 시각, 두 번 있는 시각
  let r = W.instant(C.newyork, 2027, 3, 14, 2, 30); assert.ok(r.gap); assert.equal(r.t, t(2027, 2, 14, 7, 30)); assert.deepEqual(W.warn(C.newyork, r.t, { y: 2027, m: 3, d: 14, h: 2, i: 30 }), [{ kind: 'gap' }]); assert.equal(W.local(C.newyork, r.t).h, 3);
  r = W.instant(C.newyork, 2027, 11, 7, 1, 30); assert.deepEqual(r.list, [t(2027, 10, 7, 5, 30), t(2027, 10, 7, 6, 30)]); assert.equal(r.t, r.list[0]);
  for (const c of all) for (const [m] of TZ[c.zone].slice(1)) for (const d of [-90, -1, 0, 1, 90]) { const x = (m + d) * 6e4, l = W.local(c, x), q = W.instant(c, l.y, l.m, l.d, l.h, l.i); assert.ok(q.list.includes(x), c.id + ' ' + new Date(x).toISOString()); }
  const c = W.change(C.newyork, now); assert.deepEqual(c, { t: t(2027, 2, 14, 7), from: -300, to: -240 }); assert.equal(W.change(C.seoul, now), null); assert.equal(W.change(C.vancouver, now), null); assert.equal(W.change(C.london, now).t, t(2027, 2, 28, 1)); assert.equal(W.summer(C.sydney, now), true); assert.equal(W.summer(C.newyork, now), false); }
{ // 쓴 줄임말과 그날의 실제 시각이 다르면 알린다
  const est = W.place('est'), july = W.read('7월 15일 3pm EST', now, home); assert.deepEqual(W.warn(est, july.t), [{ kind: 'dst', city: 'newyork', twin: 'EDT', summer: true }]); assert.deepEqual(W.warn(est, now), []); assert.deepEqual(W.warn(W.place('pdt'), now), [{ kind: 'dst', city: 'losangeles', twin: 'PST', summer: false }]);
  assert.deepEqual(W.warn(W.place('et'), july.t), []); assert.equal(W.warn(W.place('cst'), now)[0].city, 'beijing'); assert.equal(W.place('utc-300').off, -300); assert.equal(W.place('없음'), null); }
assert.equal(W.gap(C.newyork, home, now), '14시간 느려요'); assert.equal(W.gap(C.mumbai, home, now), '3시간 30분 느려요'); assert.equal(W.gap(C.sydney, home, now), '2시간 빨라요'); assert.equal(W.gap(C.tokyo, home, now), '시차 없음');
{ // 띠와 만날 시간
  const f = W.frame(home, now), b = W.band(home, f); assert.equal(f.b - f.a, W.DAY); assert.deepEqual(b.runs.map(r => r[2]), [0, 1, 2, 1, 0]); assert.equal(b.runs[2][0], 9 / 24); assert.deepEqual(b.nights, []); assert.equal(W.band(C.newyork, f).nights[0], 14 / 24);
  const d = W.frame(C.newyork, t(2027, 2, 14, 12)); assert.equal(d.b - d.a, 23 * W.HOUR); assert.equal(W.frame(C.newyork, t(2027, 10, 7, 12)).b - W.frame(C.newyork, t(2027, 10, 7, 12)).a, 25 * W.HOUR);
  const m = W.meet([home, C.newyork], f, 1); assert.deepEqual(m.all.map(r => r.map(x => W.local(home, x).h)), [[7, 13], [21, 23]]); assert.deepEqual(W.meet([home, C.newyork], f, 2).all, []); assert.deepEqual(W.meet([home, C.tokyo], f, 2).all.map(r => r.map(x => W.local(home, x).h)), [[9, 18]]); }
{ const x = t(2026, 11, 30, 13), h = W.pack(['seoul', 'newyork'], x); assert.deepEqual(W.unpack('#' + h), { ids: ['seoul', 'newyork'], t: x }); assert.deepEqual(W.unpack('#c=seoul,seoul,nowhere'), { ids: ['seoul'], t: null }); assert.equal(W.unpack('#뉴욕'), null); assert.equal(W.unpack('#c=x'), null);
  assert.equal(W.note([home, C.newyork], x), '서울 12월 30일 (수) 오후 10:00\n뉴욕 12월 30일 (수) 오전 8:00'); }
console.log('세계 시간 검사 통과: 도시 ' + all.length + '곳');
