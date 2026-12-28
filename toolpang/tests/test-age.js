// 나이 계산기(site/age.js) 검사. 나이는 하루씩 세는 다른 방법으로, 띠와 음력은 브라우저 음력(Intl)과 견준다
const assert = require('assert'), A = require('../site/age.js'), D = require('../site/date.js'), fs = require('fs');
const day = (y, m, d) => D.day(y, m, d), at = (y, m, d) => A.look(y, day(y, m, d), day(2026, 12, 29));
let seed = 11; const any = n => (seed = (seed * 48271) % 2147483647) % n;

// 만 나이: 태어난 날부터 생일이 몇 번 왔는지 하루씩 세어 본다. 2월 29일생은 평년에 3월 1일
for (let i = 0; i < 400; i++) {
  const b = day(1912 + any(110), 1 + any(12), 1 + any(28)) + (i % 40 ? 0 : 1), on = b + any(38000), p = new Date(b * 864e5), r = A.look(p.getUTCFullYear(), b, on); let n = 0;
  for (let t = b + 1; t <= on; t++) { const q = new Date(t * 864e5); if (q.getUTCMonth() === p.getUTCMonth() && q.getUTCDate() === p.getUTCDate()) n++; }
  assert.equal(r.full, n); assert.equal(r.old, new Date(on * 864e5).getUTCFullYear() - p.getUTCFullYear() + 1); assert.equal(r.days, on - b); assert.ok(r.turn >= on && r.turn - on <= 366);
}
{ const b = day(2008, 2, 29), n = (y, m, d) => A.look(2008, b, day(y, m, d)).full; assert.deepEqual([n(2027, 2, 28), n(2027, 3, 1), n(2028, 2, 28), n(2028, 2, 29)], [18, 19, 19, 20]); }
// 해만 알면 생일 전과 후. 그 해 모든 생일의 답이 둘 중 하나고, 12월 31일에는 하나다
for (let i = 0; i < 60; i++) {
  const y = 1920 + any(100), on = day(y + 1 + any(90), 1 + any(12), 1 + any(28)), r = A.look(y, null, on), seen = new Set(); for (let t = day(y, 1, 1); t <= day(y, 12, 31); t++) seen.add(A.look(y, t, on).full);
  for (const v of seen) assert.ok(v === r.before || v === r.after); assert.equal(A.look(y, null, day(y + 30, 12, 31)).sure, true); assert.equal(A.look(y, day(y, 12, 31), day(y + 30, 12, 31)).full, 30);
}

// 띠: 브라우저 음력(dangi)의 해와 견준다. 설날 앞뒤 하루까지
{ const f = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }), year = n => Number(f.formatToParts(new Date(n * 864e5)).find(p => p.type === 'relatedYear').value); let diff = 0;
  for (let y = 1930; y <= 2030; y++) for (const t of [day(y, 1, 1), D.solar(y, 1, 1) - 1, D.solar(y, 1, 1), day(y, 3, 1), day(y, 12, 31)]) if (A.animal(y, t).name !== D.animal(year(t))) diff++;
  assert.ok(diff <= 1, '띠가 다른 날 ' + diff); }
assert.equal(at(1990, 1, 26).animal.name, '뱀'); assert.equal(at(1990, 1, 27).animal.name, '말'); assert.equal(at(1990, 1, 10).animal.late, true); assert.equal(A.md(D.solar(2027, 1, 1)), '2월 7일'); assert.equal(D.animal(2027), '양');

// 학년: 3월에 바뀐다. 2027년 3월 입학은 2020년생, 고3은 2009년생
const grade = (y, on) => A.school(y, on), mar = day(2027, 3, 1), jan = day(2027, 1, 1);
assert.deepEqual([2020, 2015, 2014, 2011, 2009].map(y => grade(y, mar).name), ['초등학교 1학년', '초등학교 6학년', '중학교 1학년', '고등학교 1학년', '고등학교 3학년']); assert.equal(grade(2021, mar), null); assert.equal(grade(2008, mar), null);
assert.deepEqual(grade(2009, jan), { g: 11, name: '고등학교 2학년', next: '3월부터 고등학교 3학년' }); assert.equal(grade(2020, jan).next, '3월에 초등학교 입학'); assert.equal(grade(2008, jan).next, '곧 졸업'); assert.equal(grade(2007, jan), null);
for (let y = 2003; y < 2030; y++) { const first = day(y + 7, 3, 1); assert.equal(grade(y, first).g, 1); assert.equal(D.parts(D.turn(y + 6, 12, 31)).y, y + 6); assert.ok(A.look(y, day(y, 12, 31), first).full === 6 || y === 0); }

// 법으로 정한 날. 청소년 보호법: 만 19세가 되는 해의 1월 1일
const ev = (y, b, on = jan - 1) => Object.fromEntries(A.events(y, b, on).map(e => [e.id, e.say]));
assert.equal(ev(2008, null).sul, '2027년 1월 1일'); assert.equal(ev(2008, day(2008, 12, 31)).sul, '2027년 1월 1일'); assert.equal(ev(2008, day(2008, 12, 31)).adult, '2027년 12월 31일'); assert.equal(ev(2007, null).sul, undefined);
assert.equal(ev(2009, day(2009, 3, 2)).vote, '2027년 3월 2일'); assert.equal(ev(2009, day(2009, 3, 2)).id, undefined); assert.equal(ev(2020, null).el, '2027년 3월'); assert.equal(ev(2002, null).el, undefined);
assert.equal(ev(1967, null).hwan, '2027년'); assert.equal(ev(1958, null).chil, '2027년'); assert.equal(ev(1948, null).pal, '2027년'); assert.equal(ev(1938, null).gu, '2027년');
for (const [y, n] of [[1952, 60], [1953, 61], [1956, 61], [1957, 62], [1960, 62], [1961, 63], [1964, 63], [1965, 64], [1968, 64], [1969, 65], [2000, 65]]) assert.equal(A.pension(y), n);
assert.equal(ev(2026, day(2026, 11, 1)).b100, '2027년 2월 8일'); // 태어난 날이 1일이면 100일째는 99일 뒤
{ const l = A.events(1990, day(1990, 5, 20), jan); for (let i = 1; i < l.length; i++) assert.ok(l[i].at >= l[i - 1].at); assert.ok(l.every(e => e.at > jan)); }

// 칸 읽기와 붙여넣기
assert.deepEqual(A.paste('19900520'), { y: 1990, m: 5, d: 20 }); assert.deepEqual(A.paste('900520'), { y: 1990, m: 5, d: 20 }); assert.deepEqual(A.paste('1990년 5월 20일'), { y: 1990, m: 5, d: 20 }); assert.deepEqual(A.paste('2008-3-1'), { y: 2008, m: 3, d: 1 }); assert.deepEqual(A.paste('2008년'), { y: 2008, m: null, d: null }); assert.deepEqual(A.paste('08.12.31'), { y: 2008, m: 12, d: 31 }); assert.equal(A.paste('안녕'), null);
assert.equal(A.read({ y: 1990, m: 2, d: 29 }).stop, '1990년 2월은 28일까지예요.'); assert.equal(A.read({ y: 1990, m: 2 }).half, true); assert.ok(A.read({ y: 1990, d: 3 }).stop); assert.ok(A.read({}).stop); assert.ok(A.read({ y: 1800 }).stop); assert.ok(A.read({ y: 1990, m: 13, d: 1 }).stop);
{ const r = A.read({ y: 1990, m: 12, d: 10, moon: true }); assert.equal(D.iso(r.birth), '1991-01-25'); assert.equal(r.y, 1991); assert.ok(/29일까지|30일까지/.test(A.read({ y: 1990, m: 1, d: 31, moon: true }).stop)); assert.ok(A.read({ y: 1990, m: 1, d: 1, moon: true, leap: true }).stop); assert.equal(D.iso(A.read({ y: 2025, m: 6, d: 1, moon: true, leap: true }).birth), '2025-07-25'); }

// 두 사람: 앞사람 날짜에 차이를 더하면 뒷사람 날짜가 된다
for (let i = 0; i < 500; i++) { const a = day(1930 + any(90), 1 + any(12), 1 + any(28)), b = a + any(20000), g = A.gap({ y: D.parts(b).y, birth: b }, { y: D.parts(a).y, birth: a }); assert.equal(g.older, a === b ? -1 : 1); assert.equal(D.addMonths(a, g.span.months) + g.span.d, b); assert.equal(g.days, b - a); }
assert.deepEqual(A.gap({ y: 1990, birth: null }, { y: 1987, birth: 1 }), { exact: false, year: 3, older: 1 });

// 쪽: 나이표에 1930~2027년생이 하나씩, 비고가 맞는지
const h = fs.readFileSync(__dirname + '/../site/age-calculator.html', 'utf8'), line = y => new RegExp(`<tr data-y="${y}".*?</tr>`).exec(h)[0].replace(/<[^>]+>/g, '|').replace(/\|+/g, ' ').trim();
assert.equal((h.match(/<tr data-y=/g) || []).length, 98); assert.equal(line(2008), '2008 18세 19세 20세 쥐띠 술·담배 구입'); assert.equal(line(1967), '1967 59세 60세 61세 양띠 환갑'); assert.equal(line(1958), '1958 68세 69세 70세 개띠 칠순'); assert.equal(line(2027), '2027 - 0세 1세 양띠'); assert.equal(line(1990), '1990 36세 37세 38세 말띠');
for (const t of ['<td>초등학교 입학</td><td>2020년생</td>', '<td>성년</td><td>2008년생</td>', '<td>팔순</td><td>1948년생</td>', '2027년 설날은 2월 7일이라, 1월 1일부터 2월 6일까지']) assert.ok(h.includes(t), t);
console.log('나이 계산기 검사 통과');
