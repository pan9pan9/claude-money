// KDK 대진표 검사: 짝, 경기 수, 순위, 명단 읽기, 링크. node test.js가 함께 돌린다
const assert = require('assert'), K = require('../site/kdk.js'), D = require('../site/draw.js'), key = (a, b) => [a, b].sort((x, y) => x - y).join();
for (let n = K.MIN; n <= K.MAX; n++) for (let c = 1; c <= 4; c++) for (const per of [3, 4]) {
  const g = K.plan(n, c, per), each = K.perOf(n, per), real = K.courtsOf(n, c), plays = Array(n).fill(0), mate = new Set(), foe = {}, name = `${n}명 ${c}코트 ${per}경기`; assert.equal(g.length, n * each / 4, name);
  g.forEach((m, i) => { assert.equal(m.round, Math.floor(i / real)); assert.equal(m.court, i % real); const all = [...m.a, ...m.b]; assert.equal(new Set(all).size, 4, name); all.forEach(x => { assert.ok(x >= 0 && x < n); plays[x]++; }); for (const t of [m.a, m.b]) { assert.ok(!mate.has(key(...t)), `${name} 같은 짝 ${key(...t)}`); mate.add(key(...t)); } for (const x of m.a) for (const y of m.b) foe[key(x, y)] = (foe[key(x, y)] || 0) + 1; });
  assert.ok(plays.every(v => v === each), name); assert.ok(Math.max(...Object.values(foe)) <= 2, name); for (const m of g) assert.ok(Math.abs(m.a[0] + m.a[1] - m.b[0] - m.b[1]) <= 6, `${name} 번호 합 차이`);
  for (let r = 0; r <= g.at(-1).round; r++) { const now = g.filter(m => m.round === r).flatMap(m => [...m.a, ...m.b]); assert.equal(new Set(now).size, now.length, `${name} ${r}라운드에 두 번`); }
}
assert.ok(K.TABLE['8-1'].startsWith('1827 3645 1625')); // 글로 공개된 앞 세 경기
{ // 순위: 손으로 센 값과 같은지
  const g = [{ a: [0, 1], b: [2, 3], court: 0 }, { a: [0, 2], b: [1, 3], court: 0 }, { a: [0, 3], b: [1, 2], court: 0 }], t = K.rank(g, [[6, 4], [3, 6], null], 4), of = i => t.find(r => r.who === i);
  assert.deepEqual([of(1).win, of(1).lose, of(1).diff, of(1).rank], [2, 0, 5, 1]); assert.deepEqual([of(0).win, of(0).diff], [1, -1]); assert.deepEqual([of(3).win, of(3).diff], [1, 1]); assert.deepEqual([of(2).win, of(2).diff, of(2).rank], [0, -5, 4]);
  const d = K.rank(g, [[5, 5], null, null], 4); assert.ok(d.every(r => r.rank === 1 && r.draw === 1)); assert.deepEqual(K.next(g, [[6, 4], null, null], 0), { i: 1, court: 0, mate: 2, foes: [1, 3], before: 0 }); assert.equal(K.next(g, [null, null, null], 3).i, 0); assert.equal(K.next(g, [[1, 0], [1, 0], [1, 0]], 0), null);
  for (let k = 0; k < 200; k++) { const n = 4 + D.pick(13), p = K.plan(n, 1 + D.pick(4), 3 + D.pick(2)), s = p.map(() => D.pick(5) ? [D.pick(8), D.pick(8)] : null), r = K.rank(p, s, n); assert.equal(r.reduce((v, x) => v + x.diff, 0), 0); assert.equal(r.reduce((v, x) => v + x.win, 0), r.reduce((v, x) => v + x.lose, 0)); assert.equal(r.reduce((v, x) => v + x.win + x.draw + x.lose, 0), s.filter(Boolean).length * 4); }
}
const P = ['김민수', '박지훈', '이수진', '최영호'];
for (const t of ['김민수\n박지훈\n이수진\n최영호', '토요일 저녁 참석자\n김민수, 박지훈, 이수진, 최영호', '1. 김민수\n2. 박지훈\n3. 이수진\n4. 최영호', '1. 김민수 2. 박지훈 3. 이수진 4. 최영호', '12월 27일 정모\n1) 김민수\n2) 박지훈\n3) 이수진\n4) 최영호', '김민수 박지훈 이수진 최영호', '참석:\n1 김민수\n2 박지훈\n3 이수진\n4 최영호', '- 김민수\n- 박지훈\n\n- 이수진\n- 최영호']) assert.deepEqual(K.people(t), P, JSON.stringify(t));
assert.deepEqual(K.people('김민수\n김민수\nTom Lee'), ['김민수', '김민수(2)', 'Tom Lee']); assert.deepEqual(K.people(''), []); assert.deepEqual(K.people('Christopher Lee Anderson'), ['Christopher Lee']); assert.deepEqual(K.people('박 철\n이 준'), ['박 철', '이 준']);
{ const n = [...P, '정미경', '한동석', '오세라', '윤태식'], o = { n, c: 2, g: 6, p: 4, s: [[6, 4], 0, [7, 6], 0, 0, 0, 0, 0] }, got = K.read(D.unpack(D.pack(o))); assert.deepEqual(got, { names: n, courts: 2, game: 6, per: 4, scores: [[6, 4], null, [7, 6], null, null, null, null, null] });
  for (const bad of [null, {}, { ...o, n: n.slice(0, 3) }, { ...o, n: n.slice(0, 4) }, { ...o, p: 3 }, { ...o, p: 5 }, { ...o, c: 9 }, { ...o, g: 5 }, { ...o, s: [] }, { ...o, s: o.s.map(() => [99, 0]) }, { ...o, n: n.map(() => 3) }, { ...o, s: o.s.map(() => '<b>') }]) assert.equal(K.read(bad), null);
  assert.ok(K.read({ ...o, p: 3, s: o.s.slice(0, 6) })); assert.ok(K.read({ ...o, n: P, s: [0, 0, 0] }));
  // 이름을 고치거나 두 명까지 바꾸면 점수를 남기고, 자리를 바꾸거나 인원이 바뀌면 새로 만든다
  assert.ok(K.same(n, n)); assert.ok(K.same(n, ['김민식', ...n.slice(1)])); assert.ok(!K.same(n, [n[1], n[0], ...n.slice(2)])); assert.ok(!K.same(n, n.slice(1))); assert.ok(!K.same(n, n.map(s => s + '2'))); }
{ // 저장·인쇄하는 표: 경기와 점수가 빠짐없이 들어가고 A4 안에 들어간다
  const F = require('../site/forms.js');
  for (let n = K.MIN; n <= K.MAX; n++) for (const c of [1, 2, 4]) for (const blank of [false, true]) {
    const k = K.courtsOf(n, c), g = K.plan(n, c, 4), names = Array.from({ length: n }, (_, i) => `사람${i + 1}`), s = g.map((_, i) => i % 3 ? [6, i % 6] : null), l = K.lined(names, g, s), o = F.duos(l, { title: 'KDK', blank, single: k === 1, table: blank ? null : K.rank(g, s, n) }), name = `${n}명 ${c}코트`;
    assert.equal(l.games.length, g.length); assert.equal(o.place.length, blank ? 0 : 1, name); if (!blank) names.forEach(x => assert.ok(o.place[0].cells.some(q => q.t === x), name));
    for (const p of [...o.order, o.mine, ...o.place]) { const w = p.cols.reduce((a, b) => a + b, 0), h = p.rows.reduce((a, b) => a + b, 0); assert.ok(p.wide ? w <= 277.1 && h <= 190 : w <= 190.1 && h <= 277, `${name} ${p.title} ${w}x${h}`); assert.equal(new Set(p.cells.map(q => q.r + ',' + q.c)).size, p.cells.length, name); }
    assert.ok(F.xlsx([o.mine], F.duoBook(l, 'KDK')).length > 3);
  }
}
console.log('KDK 대진표 검사 통과');
