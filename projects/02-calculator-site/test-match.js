// 대진표 공통 계산 검사: 토너먼트, 더블 엘리미네이션, 리그, 순위. node test.js가 함께 돌린다
const assert = require('assert'), M = require('./site/match.js'), D = require('./site/draw.js'), range = M.range;
// 끝까지 아무렇게나 치러 본다. better(a, b)면 a가 이긴다
const run = (list, better) => { let r = Array(list.length).fill(null); for (const m of list) { const v = M.resolve(list, r)[m.id]; if (!v.bye && v.a != null && v.b != null) r[m.id] = [better(v.a, v.b) ? 0 : 1]; } return [M.resolve(list, r), r]; };
assert.deepEqual(M.spread(8), [0, 7, 3, 4, 1, 6, 2, 5]); assert.deepEqual(M.seats(5, true), [0, null, 3, 4, 1, null, 2, null]); assert.deepEqual(M.seats(6, false), [0, null, 1, 2, 3, null, 4, 5]);
for (let n = 2; n <= 64; n++) for (const seed of [true, false]) {
  const at = M.seats(n, seed), list = M.single(n, { seed, third: true }), first = list.filter(m => m.round === 0 && m.side === 'W'); assert.deepEqual(at.filter(x => x !== null).sort((a, b) => a - b), range(n)); assert.ok(first.every(m => m.a || m.b), '빈 경기'); if (!seed) assert.deepEqual(at.filter(x => x !== null), range(n));
  const byes = first.map(m => +(!m.a || !m.b)), half = byes.length / 2; if (half >= 1) assert.ok(Math.abs(byes.slice(0, half).reduce((a, b) => a + b, 0) - byes.slice(half).reduce((a, b) => a + b, 0)) <= 1, `${n}명 부전승이 한쪽에 몰림`);
  const [v] = run(list, (a, b) => a < b), real = v.filter(m => !m.bye); assert.equal(real.filter(m => m.side === 'W').length, n - 1); assert.equal(v.filter(m => m.side === 'T').length, n > 3 ? 1 : 0); const top = v.filter(m => m.side === 'W').at(-1); assert.equal(top.winner, 0); if (seed) { assert.equal(top.loser, 1); if (n > 3) assert.deepEqual([v.at(-1).winner, v.at(-1).loser], [2, 3]); }
}
for (let n = 2; n <= 32; n++) for (let t = 0; t < 12; t++) {
  const list = M.double(n, { seed: t % 2 > 0 }), power = D.shuffle(range(n)), fair = t < 4, [v, r] = run(list, (a, b) => fair ? power[a] < power[b] : D.pick(2) > 0), lose = Array(n).fill(0), last = v.filter(m => !m.off && !m.bye).at(-1); v.forEach(m => { if (m.result) lose[m.loser]++; });
  // 우승한 팀은 한 번까지 지고, 나머지는 모두 두 번 진다
  range(n).forEach(i => i === last.winner ? assert.ok(lose[i] <= 1) : assert.equal(lose[i], 2, `${n}명 ${i}번이 ${lose[i]}번 짐`)); if (fair) { assert.equal(power[last.winner], 0); assert.equal(power[last.loser], 1); assert.ok(v.at(-1).off); }
  assert.equal(v.filter(m => m.result).length, n * 2 - 2 + (lose[last.winner] ? 1 : 0)); assert.ok(v.every(m => m.a === undefined || m.a === null || m.a !== m.b)); assert.ok(r.length === list.length);
}
for (const [n, safe] of [[8, 2], [16, 3]]) for (let t = 0; t < 300; t++) { // 패자조 앞쪽에서는 이미 만난 팀을 다시 만나지 않는다(쪽의 설명과 같은 라운드까지)
  const [v] = run(M.double(n), () => D.pick(2) > 0), met = new Set(); for (const m of v) { if (!m.result) continue; const k = [m.a, m.b].sort((x, y) => x - y).join(); if (m.side === 'L' && m.round < safe) assert.ok(!met.has(k), `${n}팀 패자조 ${m.round + 1}라운드`); met.add(k); } }
{ // 앞 결과를 바꾸면 달라진 경기만 지워진다
  const list = M.single(8), [v, r] = run(list, (a, b) => a < b); assert.equal(v.at(-1).winner, 0); const next = M.change(list, r, 0, [1]); assert.equal(M.lost(r, next), 2); assert.ok(next[1] && next[2] && next[3] && next[5] && !next[4] && !next[6]); assert.equal(M.lost(r, M.change(list, r, 0, [0, 3, 1])), 0); assert.equal(M.lost(r, M.change(list, r, 0, null), 0), 2); }
assert.deepEqual([1, 2, 4, 8].map(M.called), ['결승', '준결승', '8강', '16강']);
for (let n = 3; n <= 20; n++) for (const twice of [false, true]) {
  const rounds = M.league(n, twice), games = rounds.flatMap(r => r.games), seen = {}, first = Array(n).fill(0); assert.equal(rounds.length, (n - 1 + n % 2) * (twice ? 2 : 1)); assert.equal(games.length, n * (n - 1) / 2 * (twice ? 2 : 1));
  for (const r of rounds) { const on = r.games.flat(); assert.equal(new Set(on).size, on.length); assert.equal(on.length, n - n % 2); if (n % 2) assert.ok(!on.includes(r.rest)); else assert.equal(r.rest, null); }
  games.forEach(([a, b]) => { const k = [a, b].sort((x, y) => x - y).join(); seen[k] = (seen[k] || 0) + 1; first[a]++; }); assert.ok(Object.values(seen).every(v => v === (twice ? 2 : 1))); assert.equal(Object.keys(seen).length, n * (n - 1) / 2); if (twice) assert.ok(first.every(v => v === n - 1)); else assert.ok(Math.max(...first) - Math.min(...first) <= 1, `${n}팀 앞자리 ${first}`);
}
{ // 순위를 손으로 센 값과 비교
  const g = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]], r = [[0, 2, 1], [2, 1, 1], [1, 0, 3], [0, 4, 0], [0, 1, 0], [2, 2, 2]], t = M.standings(range(4), g, r);
  // 0: 2승 1패 6점 +(3-4) / 1: 1승 1무 1패 4점 +(7-4) / 2: 1승 2무 5점 +3 / 3: 1무 2패 1점
  assert.deepEqual(t.map(x => [x.who, x.point, x.diff, x.rank]), [[0, 6, -1, 1], [2, 5, 3, 2], [1, 4, 3, 3], [3, 1, -5, 4]]);
  // 이긴 수가 같으면 맞대결: 0과 1이 2승씩, 1이 0을 이김
  const w = M.standings(range(4), g, [[1, 1, 3], [0, 3, 0], [0, 3, 0], [1, 0, 3], [0, 3, 0], [0, 3, 1]], 'wins'); assert.deepEqual(w.map(x => x.who), [1, 0, 3, 2].sort((a, b) => w.findIndex(x => x.who === a) - w.findIndex(x => x.who === b))); assert.equal(w[0].who, 1); assert.equal(w[1].who, 0);
  assert.ok(M.standings(range(4), g, Array(6).fill(null)).every(x => x.rank === 1));
  for (let k = 0; k < 300; k++) { const n = 3 + D.pick(6), games = M.league(n).flatMap(x => x.games), res = games.map(() => { const a = D.pick(4), b = D.pick(4); return D.pick(6) ? [a === b ? 2 : a > b ? 0 : 1, a, b] : null; }), rule = k % 2 ? 'point' : 'wins', s = M.standings(range(n), games, res, rule); assert.deepEqual(s.map(x => x.who).sort((a, b) => a - b), range(n)); s.forEach((x, i) => i && assert.ok(s[i - 1].point >= x.point && s[i - 1].rank <= x.rank)); assert.equal(s.reduce((a, x) => a + x.diff, 0), 0); assert.equal(s.reduce((a, x) => a + x.win - x.lose, 0), 0); } }
assert.deepEqual(M.people('서울 시청\n부산 은행\nFC 한강', true), ['서울 시청', '부산 은행', 'FC 한강']); assert.deepEqual(M.people('1. 1반\n2. 2반\n3. 3반', true), ['1반', '2반', '3반']); assert.deepEqual(M.people('한강 남산 북악', true), ['한강', '남산', '북악']);
assert.ok(M.isResult([0, 3, 1])); assert.ok(M.isResult([1, 2, 2])); assert.ok(M.isResult([1])); assert.ok(M.isResult([2, 1, 1], true)); for (const bad of [[2], [0, 1, 3], [0, 1], ['0'], 1, null, [0, -1, 0], [0, 1000, 0]]) assert.ok(!M.isResult(bad), JSON.stringify(bad));
// 토너먼트·더블 쪽: 화면에 나눠 보이는 묶음, 링크, 엑셀·한글 표
const C = require('./site/cup.js'), F = require('./site/forms.js'), names = n => range(n).map(i => `팀${i + 1}`);
for (const kind of ['single', 'double']) for (let n = kind === 'single' ? 2 : 3; n <= C.KIND[kind].max; n++) for (const x of [true, false]) {
  const l = { names: names(n), seed: n % 2 > 0, [kind === 'single' ? 'third' : 'again']: x }, list = C.make(kind, l), [v, r] = run(list, (a, b) => (a * 7 + b * 3) % 5 > 1), full = { ...l, res: r };
  const shown = C.layout(kind, list, v).flatMap(p => p.columns.flatMap(c => c.ids)); assert.equal(new Set(shown).size, shown.length); v.forEach(m => m.off || m.a === null && m.b === null || assert.ok(shown.includes(m.id), `${kind} ${n} ${m.id}번 경기가 안 보임`));
  const rank = C.places(kind, list, v); assert.equal(rank.length, kind === 'single' ? x && n > 3 ? 4 : 2 : 3); assert.equal(new Set(rank.map(p => p[1])).size, rank.length); assert.deepEqual(C.places(kind, list, M.resolve(list, [])), []);
  assert.deepEqual(C.read(kind, D.unpack(D.pack(C.pack(kind, full)))), full);
  const no = []; let k = 0; list.forEach(m => { no[m.id] = ++k; }); const pages = F.cup({ v, no, parts: C.layout(kind, list, v), title: '시험', seat: (m, i) => ({ text: l.names[i ? m.b : m.a] || '' }) });
  // 표에는 치른 경기가 한 번씩 있고, 칸이 겹치지 않고, A4 한 장에 들어간다
  assert.equal(pages.flatMap(p => p.cells).filter(c => /경기$/.test(c.t || '')).length, v.filter(m => m.result).length, `${kind} ${n}`); for (const p of pages) { assert.equal(new Set(p.cells.map(c => c.r + ',' + c.c)).size, p.cells.length); assert.ok(p.cells.every(c => c.r >= 0 && c.r < p.rows.length && c.c >= 0 && c.c < p.cols.length)); assert.ok(p.rows.reduce((a, b) => a + b) <= 253 && p.cols.reduce((a, b) => a + b) <= 191); }
  // 이름 줄은 앞 경기의 세로줄 옆에 이어진 자리(가운데)에서만 닿는다
  for (const p of pages) for (const c of p.cells) if (c.c % 2 === 0 && c.c && c.edge.includes('b')) { const bar = r => p.cells.some(x => x.c === c.c - 1 && x.r === r && x.edge.includes('r')); if (bar(c.r)) { let up = 0, down = 0; while (bar(c.r - up - 1)) up++; while (bar(c.r + down + 1)) down++; assert.equal(up + 1, down, `${kind} ${n} ${p.name} ${c.r}줄 ${c.t}`); } }
  for (const p of pages) { const e = F.edges(p), w = p.cols.length; e.forEach((s, i) => { if (s.has('r') && i % w < w - 1) assert.ok(e[i + 1].has('l')); if (s.has('b') && e[i + w]) assert.ok(e[i + w].has('t')); }); }
}
{ const o = C.pack('single', { names: names(4), seed: true, third: false, res: [[0], [1, 2, 3], null] }); assert.ok(C.read('single', o)); for (const bad of [null, {}, { ...o, n: ['가'] }, { ...o, r: [0, 0] }, { ...o, r: [0, 0, [0]] }, { ...o, r: [[2], 0, 0] }, { ...o, m: 3 }, { ...o, n: [1, 2, 3, 4] }, { ...o, r: [['<b>'], 0, 0] }]) assert.equal(C.read('single', bad), null, JSON.stringify(bad)); }
assert.ok(M.renamed(['가', '나', '다'], ['가', '나2', '다'])); assert.ok(!M.renamed(['가', '나', '다'], ['나', '가', '다'])); assert.ok(!M.renamed(['가', '나'], ['가'])); assert.ok(M.renamed(['가'], ['가']));
assert.ok(F.fit('한강', 11, 30, 8).size === 11 && F.fit('서초 유나이티드 축구 동호회', 11, 28, 8).wrap);
// 리그전 쪽: 링크, 엑셀 수식이 화면의 순위와 같은지, 한글 표가 A4에 들어가는지
{ const L = require('./site/league.js'), B = require('./site/xlsx.js');
  for (let n = L.MIN; n <= L.MAX; n++) for (const twice of [false, true]) {
    const rule = (n + twice) % 2 ? 'point' : 'wins', l = { names: names(n), twice, rule }, rs = L.rounds(l), g = L.list(l), res = g.map(() => { const a = D.pick(5), b = rule === 'wins' ? (a + 1 + D.pick(4)) % 5 : D.pick(5); return D.pick(7) ? [a === b ? 2 : a > b ? 0 : 1, a, b] : null; }), full = { ...l, res };
    assert.deepEqual(L.read(D.unpack(D.pack(L.pack(full)))), full); const list = M.standings(range(n), g, res, rule), form = { title: '시험', names: l.names, rounds: rs, res, list, rule }, book = F.leagueBook(form), read = B.calc(book);
    for (const r of list) { const y = 5 + r.who, at = c => read('순위', c + y); assert.deepEqual(['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map(at), [l.names[r.who], r.play, r.win, r.draw, r.lose, r.get, r.give, r.diff], `${n}팀`); if (rule === 'point') { assert.equal(at('J'), r.point); assert.equal(at('A'), 1 + list.filter(x => x.point > r.point || x.point === r.point && (x.diff > r.diff || x.diff === r.diff && x.get > r.get)).length); } }
    for (const f of [form, { ...form, res: undefined, list: undefined, blank: true }]) { const pages = F.league(f); assert.ok(B.book([...F.leagueBook(f), F.sheet(pages[0], 0)]).length > 5); const shown = pages.slice(1).flatMap(p => p.cells).filter(c => typeof c.t === 'number').map(c => c.t); assert.deepEqual(shown, range(g.length).map(i => i + 1)); for (const p of pages) { const [w, h] = p.wide ? [278, 178] : [191, 256]; assert.equal(new Set(p.cells.map(c => c.r + ',' + c.c)).size, p.cells.length); assert.ok(p.cells.every(c => c.r < p.rows.length && c.c < p.cols.length)); assert.ok(p.cols.reduce((a, b) => a + b) <= w && p.rows.reduce((a, b) => a + b) <= h, `${n}팀 ${p.name}`); } }
  }
  const o = L.pack({ names: names(3), twice: false, rule: 'point', res: [[0, 2, 1], null, [2]] }); assert.ok(L.read(o)); for (const bad of [null, { ...o, n: names(2) }, { ...o, r: [0] }, { ...o, p: 2 }, { ...o, r: [[2, 1, 0], 0, 0] }, { ...o, w: '1' }]) assert.equal(L.read(bad), null);
  assert.equal(L.next([[0, 1], [2, 3], [0, 2]], [[0], null, null], 0), 2); assert.equal(L.next([[0, 1]], [[0]], -1), -1); }
// 조별리그: 조 나누기, 결선 자리, 끝까지 돌려 보기, 결과를 바꿨을 때, 링크, 저장 표
{ const P = require('./site/pools.js'), B = require('./site/xlsx.js'), league = rule => { const a = D.pick(4), b = rule === 'wins' ? (a + 1 + D.pick(3)) % 4 : D.pick(4); return D.pick(8) ? [a === b ? 2 : a > b ? 0 : 1, a, b] : [D.pick(2)]; };
  assert.deepEqual([8, 9, 12, 16, 20, 24, 32].map(P.best), [2, 2, 4, 4, 4, 8, 8]); assert.deepEqual(P.sizes(14, 4), [4, 4, 3, 3]); assert.ok(!P.fits(8, 3) && !P.fits(32, 3) && P.fits(32, 4));
  // 시드: 위에서부터 조 수만큼씩 서로 다른 조. 적은 순서: A조부터
  { const at = P.draw(14, 4, 'seed', D.shuffle), l = { names: names(14), at, g: 4 }, g = P.groups(l); for (let i = 0; i < 14; i += 4) assert.equal(new Set(range(14).slice(i, i + 4).map(w => g.findIndex(t => t.includes(w)))).size, Math.min(4, 14 - i)); assert.deepEqual(P.groups({ names: names(14), at: P.draw(14, 4, 'order'), g: 4 })[1], [4, 5, 6, 7]); }
  // 조 1위와 2위는 언제나 반대쪽. 4조의 8강은 쪽에 적은 그대로
  for (let g = 2; g <= 8; g++) for (const w of [false, true]) { if (w && !P.spare(g, 2)) continue; const s = P.slots(g, 2, w); for (let k = 0; k < g; k++) assert.ok(s.indexOf(k) < s.length / 2 !== s.indexOf(g + k) < s.length / 2, `${g}조`); assert.equal(new Set(s.filter(x => x !== null)).size, s.filter(x => x !== null).length); s.forEach((x, i) => { if (x === null) assert.ok(s[i ^ 1] !== null); }); }
  assert.deepEqual(P.slots(4, 2, false).map(p => P.label({ g: 4, up: 2 }, p)), ['A조 1위', 'B조 2위', 'C조 1위', 'D조 2위', 'B조 1위', 'A조 2위', 'D조 1위', 'C조 2위']); assert.equal(P.spare(3, 2), 2); assert.equal(P.spare(6, 2), 4); assert.equal(P.spare(5, 2), 0);
  let tied = 0, cleared = 0;
  for (let n = P.MIN; n <= P.MAX; n++) for (let g = 2; g <= 8; g++) for (const up of [1, 2]) { if (!P.fits(n, g)) continue;
    const l = { names: names(n), g, up, wild: P.spare(g, up) > 0 && D.pick(3) > 0, rule: D.pick(2) ? 'point' : 'wins', third: !!D.pick(2), at: P.draw(n, g, 'mix', D.shuffle), lot: D.shuffle(range(n)) }, all = P.games(l), G = all.length, C = P.cup(l).length; assert.equal(G, P.count(n, g, up, l.wild).league); assert.equal(C - (l.third && P.count(n, g, up, l.wild).q > 3), M.full(P.count(n, g, up, l.wild).q) - 1);
    l.res = [...all.map(() => league(l.rule)), ...Array(C).fill(null)]; const part = { ...l, res: l.res.map((r, i) => i === G - 1 ? null : r) }, last = all[G - 1].k, half = P.board(part); assert.ok(!half.end && half.fill[last] === undefined && P.final(part).v.every(m => m.a !== null || m.b !== null || m.bye)); assert.ok(P.label(l, last).startsWith(P.letter(last)));
    const b = P.board(l), group = w => b.pools.findIndex(p => p.teams.includes(w)); assert.ok(b.end); assert.equal(new Set(b.fill).size, b.fill.length); assert.equal(b.fill.length, P.count(n, g, up, l.wild).q); b.fill.forEach((w, p) => { if (p < g * up) { const late = l.wild && P.spare(g, up) === 1 && group(b.next[0].who) === 0, k = late && p < 2 ? 1 - p : p % g; assert.equal(group(w), k); assert.equal(b.pools[k].list[Math.floor(p / g)].who, w); } }); tied += b.ties.length;
    // 다음 순위 팀은 평균 성적이 떨어진 팀보다 나쁘지 않다. 첫 경기에서 같은 조를 만나지 않는다
    if (l.wild) { const up2 = b.fill.slice(g * up), avg = r => (r.point * 1e6 + r.diff * 1e3 + r.get) / r.play; assert.ok(Math.min(...b.next.filter(r => up2.includes(r.who)).map(avg)) >= Math.max(-1e9, ...b.next.filter(r => !up2.includes(r.who)).map(avg)) - 1e-6); }
    P.final(l).v.filter(m => m.round === 0 && m.a != null && m.b != null).forEach(m => assert.notEqual(group(m.a), group(m.b), `${n}팀 ${g}조`));
    // 결선을 끝까지
    for (let id = 0; id < C; id++) { const m = P.final(l, b).v[id]; if (m.a != null && m.b != null) l.res[G + id] = [D.pick(2)]; } const end = P.final(l, b).v; assert.ok(end.every(m => m.bye || m.result)); assert.ok(b.fill.includes(end.filter(m => m.side === 'W').at(-1).winner)); assert.deepEqual(P.read(D.unpack(D.pack(P.pack(l)))), l);
    // 조별 결과 하나를 바꾸면 그대로인 결선 경기만 남는다
    { const i = D.pick(G), res = [...l.res]; res[i] = D.pick(4) ? league(l.rule) : null; const next = P.tidy(l, { ...l, res }), v = P.final(next).v; assert.ok(P.read(P.pack(next))); v.forEach((m, k) => { if (next.res[G + k]) assert.ok(m.a === end[k].a && m.b === end[k].b); else if (l.res[G + k]) cleared++; }); }
    for (const t of b.ties) { const now = P.lots(l, t.who), next = P.lead(l, t.who, now[1]); assert.deepEqual([...next.lot].sort((x, y) => x - y), range(n)); assert.deepEqual(P.lots(next, t.who), [now[1], now[0], ...now.slice(2)]); assert.ok(P.read(P.pack(P.tidy(l, next)))); }
    // 저장하는 표와 엑셀 수식
    const list = b.pools.map(p => ({ name: P.letter(p.k) + '조', teams: p.teams, games: p.ids.map(i => [all[i].a, all[i].b]), res: p.ids.map(i => l.res[i]), list: p.list })), pages = F.pools({ title: '시험', names: l.names, groups: list, rule: l.rule, all: all.map((x, i) => [i + 1, l.names[x.a], F.said(l.res[i]), l.names[x.b]]) });
    for (const p of pages) { assert.equal(new Set(p.cells.map(c => c.r + ',' + c.c)).size, p.cells.length); assert.ok(p.cells.every(c => c.r < p.rows.length && c.c < p.cols.length)); assert.ok(p.cols.reduce((a, c) => a + c) <= 191 && p.rows.reduce((a, c) => a + c) <= 256); }
    const book = F.book({ title: '시험', names: l.names, res: l.res.slice(0, G), rule: l.rule, groups: list, list: all.map(x => ['가', x.a, x.b]) }), read = B.calc(book), at = new Map([...book[1].cells].filter(([k]) => /^B\d+$/.test(k)).map(([k, c]) => [c.v, k.slice(1)])); for (const p of b.pools) for (const r of p.list) { const y = at.get(l.names[r.who]); assert.equal(read('순위', 'D' + y), r.win); assert.equal(read('순위', 'E' + y), r.draw); if (l.res.slice(0, G).every(x => x.length > 1)) assert.equal(read('순위', 'I' + y), r.diff); }
    if (n % 5 === 0) assert.ok(F.xlsx(pages, book).length > 5); }
  assert.ok(tied > 0 && cleared > 100);
  // 모두 1 대 1이면 추첨 순서대로. 돌리면 다음 팀이 1위가 된다. 3조 9팀에서 1위만 올릴 때 A조 2위가 더해지면 B조 1위와 만난다
  { const l = { names: names(8), g: 2, up: 2, wild: false, rule: 'point', third: false, at: range(8), lot: [3, 1, 2, 0, 7, 6, 5, 4], res: [...Array(12).fill([2, 1, 1]), null, null, null] }, b = P.board(l); assert.deepEqual(b.ties.map(t => t.who), [[3, 1, 2, 0], [7, 6, 5, 4]]); assert.deepEqual(b.fill, [3, 7, 1, 6]); assert.deepEqual(P.board(P.lead(l, [0, 1, 2, 3], 2)).fill, [2, 7, 3, 6]);
    const w = { names: names(9), g: 3, up: 1, wild: true, rule: 'point', third: false, at: range(9), lot: range(9) }, res = P.games(w).map(x => x.a < x.b ? [0, 5, x.k ? 0 : 4] : [1, x.k ? 0 : 4, 5]); const v = P.final({ ...w, res: [...res, null, null, null] }).v; assert.deepEqual([v[0].a, v[0].b, v[1].a, v[1].b], [3, 1, 0, 6]); }
  const l = { names: names(8), g: 2, up: 2, wild: false, rule: 'point', third: true, at: range(8), lot: range(8), res: Array(16).fill(null) }, o = P.pack(l); assert.ok(P.read(o)); for (const bad of [null, { ...o, g: 3 }, { ...o, u: 3 }, { ...o, w: 1 }, { ...o, a: [0, 0, 1, 2, 3, 4, 5, 6] }, { ...o, l: [1] }, { ...o, r: o.r.slice(1) }, { ...o, r: [...Array(12).fill(0), [0], 0, 0, 0] }, { ...o, n: names(5) }]) assert.equal(P.read(bad), null); }
console.log('대진표 계산 검사 통과');
