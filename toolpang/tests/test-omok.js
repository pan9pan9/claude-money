// 오목의 규칙과 컴퓨터 상대 검사: node tests/test-omok.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), O = require('../site/omok.js'), { N, SIZE } = O;
// 그림으로 판을 적는다. x 흑, o 백, * 볼 자리
const draw = rows => { const b = new Uint8Array(SIZE), w = rows[0].length, ox = N - w >> 1, oy = N - rows.length >> 1; let p = -1; rows.forEach((r, y) => [...r].forEach((ch, x) => { const q = O.at(x + ox, y + oy); if (ch === 'x') b[q] = 1; if (ch === 'o') b[q] = 2; if (ch === '*') p = q; })); return [b, p]; };
const ban = (...rows) => O.ban(...draw(rows));
// 3-3
assert.equal(ban('.......', '..*xx..', '..x....', '..x....', '.......'), '3-3'); assert.equal(ban('........', '...*xx..', '..x.....', '.x......', '........', '........'), '3-3');
assert.equal(ban('.......', '..*xxo.', '..x....', '..x....', '.......'), '', '한쪽이 막힌 셋은 세지 않는다'); assert.equal(ban('........', '..*.xx..', '..x.....', '..x.....', '........'), '3-3', '한 칸 띈 셋');
// 4-4: 두 줄, 그리고 한 줄에 둘
assert.equal(ban('........', '..*xxx..', '..x.....', '..x.....', '..x.....', '........'), '4-4'); assert.equal(ban('.x.*xx.x.'.replace('*xx', 'x*x')), '4-4'); assert.equal(ban('.xx..*x.xx.'.replace('..', '.x').replace('*x.', '*.')), '4-4');
assert.equal(ban('.......', '.*xxx..', '.......'), '', '열린 넷은 하나'); assert.equal(ban('........', '..*xxx..', '..x.....', '..x.....', '........'), '', '4-3은 둘 수 있다');
// 6목과 다섯. 다섯이 되면 금수보다 먼저다
assert.equal(ban('xxx*xx'), '6목'); assert.equal(ban('xx*xx'), ''); assert.equal(ban('.......', 'xx*xx..', '..x....', '..x....', '.......'), ''); assert.equal(ban('...x...', '...x...', '...x...', 'xxx*x..', '...x...', '...x...'), '', '한 줄은 다섯, 한 줄은 여섯');
// 셋을 늘릴 자리가 금수면 셋이 아니다: 늘리면 6목이 되는 줄
assert.equal(ban('.........', 'x..*xx..x', '...x.....', '...x.....', '.........'), ''); assert.equal(ban('.......', 'x.*xx.x', '.......'), '4-4');
// 이기는 줄
const win = (row, rule, c) => { const [b] = draw([row]); const p = [...row].findIndex(ch => ch !== '.') + (N - row.length >> 1) + 7 * N; return O.won(b, p, rule)?.length; };
assert.equal(win('.xxxxx.', 'renju'), 5); assert.equal(win('xxxxxx', 'renju'), undefined); assert.equal(win('xxxxxx', 'free'), 6); assert.equal(win('oooooo', 'renju'), 6); assert.equal(win('.xxxx.', 'free'), undefined);
{ const b = new Uint8Array(SIZE); for (let i = 0; i < 5; i++) b[O.at(14 - i, i)] = 2; assert.deepEqual(O.won(b, O.at(12, 2), 'renju').length, 5); for (let i = 0; i < 4; i++) b[O.at(13 + i, 9)] = 1; assert.equal(O.won(b, O.at(13, 9), 'free'), null, '판 끝을 넘어 이어지지 않는다'); }
assert.equal(O.name(O.at(7, 7)), 'H8'); assert.equal(O.name(0), 'A15');

// 돌을 놓았다 물려도 셈이 처음과 같고, 하나씩 놓은 것과 한꺼번에 센 것이 같다
let seed = 5; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, pick = n => Math.floor(any() * n);
for (const rule of ['renju', 'free']) for (let g = 0; g < 12; g++) {
  const l = []; while (l.length < 40) { const p = O.at(3 + pick(9), 3 + pick(9)); if (!l.includes(p)) l.push(p); } const a = O.mind(l.slice(0, 20), rule), was = JSON.stringify([a.sum, a.point, a.rank, a.h, a.h2, [...a.near], [...a.b]]); l.slice(20).forEach((p, i) => a.turn(p, i % 2 + 1, 1)); const z = O.mind([...l].reverse().map((_, i) => l[i]), rule); assert.deepEqual([a.sum, a.h], [z.sum, z.h]); [...l.slice(20)].reverse().forEach((p, i) => a.turn(p, 2 - i % 2, -1)); assert.equal(JSON.stringify([a.sum, a.point, a.rank, a.h, a.h2, [...a.near], [...a.b]]), was);
  // 다섯이 되는 자리를 빠짐없이 찾는다
  const b = O.board(l), m = O.mind(l, rule); for (const c of [1, 2]) { const f = new Set(m.fives(c)); for (let p = 0; p < SIZE; p++) if (!b[p]) { b[p] = c; assert.equal(!!O.won(b, p, rule), f.has(p), `${rule} ${c} ${p}`); b[p] = 0; } }
  // 금수를 어림으로 거른 것과 정확히 센 것이 같다
  if (rule === 'renju') for (let p = 0; p < SIZE; p++) if (!b[p]) assert.equal(m.bad(1, p), !!O.ban(b, p), '금수 ' + O.name(p));
}
// 컴퓨터: 이길 수 있으면 이기고, 넷은 막고, 열린 셋도 막는다(쉬움은 빼고)
const P = s => O.at('ABCDEFGHIJKLMNO'.indexOf(s[0]), N - Number(s.slice(1))), seq = s => s ? s.split(' ').map(P) : [], go = (s, o) => O.name(O.think(seq(s), { any, time: 300, ...o }));
for (const level of O.LEVELS) {
  assert.ok(['D8', 'I8'].includes(go('E8 E9 F8 F9 G8 G9 H8 A1', { level })), level + ' 다섯을 잇는다'); assert.equal(go('E8 D8 F8 A1 G8 O1 H8', { level }), 'I8', level + ' 넷을 막는다');
  assert.equal(go('', { level }), 'H8'); assert.match(go('H8', { level }), /^[GHI][789]$/);
}
for (const level of O.LEVELS.slice(1)) assert.ok(['E8', 'I8', 'D8', 'J8'].includes(go('F8 F2 G8 K13 H8', { level })), level + ' 열린 셋을 막는다');
// 흑 컴퓨터는 금수에 두지 않고, 언제나 빈칸에 둔다. 끝까지 둬 본다
for (let g = 0; g < 6; g++) { const l = []; for (;;) { const c = l.length % 2 + 1, p = O.think(l, { any, level: 'easy', rule: 'renju' }), b = O.board(l); if (p < 0) break; assert.equal(b[p], 0); assert.equal(O.banned(b, p, c, 'renju'), ''); l.push(p); b[p] = c; if (O.won(b, p, 'renju') || l.length === SIZE) break; } assert.ok(l.length > 8); }
// 저장해 둔 것이 깨졌거나 남이 바꿨어도 모양이 맞는 것만 받는다
const { read } = require('../site/omok-ui.js'), z = read(null); assert.deepEqual([z.vs, z.level, z.me, z.rule, z.moves], ['bot', 'normal', 1, 'renju', []]); assert.deepEqual(read({ v: 1, moves: [1, 1] }).moves, []); assert.deepEqual(read({ v: 1, moves: [1, 999] }).moves, []); assert.deepEqual(read({ v: 1, moves: [3, 1, 2] }).moves, [3, 1, 2]);
assert.deepEqual(read({ v: 1, level: '없음', me: 7, rec: { easy: [1, 2, 0], hard: [1, -1, 0], x: [1, 1, 1] } }).rec, { easy: [1, 2, 0] }); assert.equal(read({ v: 1, level: '없음' }).level, 'normal');
// 연승과 무르기: 이기면 늘고, 지면 0, 무르면 바로 앞으로 돌아간다. 옛 기록(rec만 있는 것)도 읽는다
{ const { record } = require('../site/game.js'), s = read({ v: 1, level: 'easy', rec: { easy: [3, 1, 0] } }); assert.deepEqual(s.row, {}); record.add(s, 0); record.add(s, 0); assert.deepEqual([s.rec.easy, s.row.easy], [[5, 1, 0], [2, 2]]); record.add(s, 1); assert.deepEqual([s.rec.easy, s.row.easy], [[5, 2, 0], [0, 2]]); const z = read(JSON.parse(JSON.stringify(s))); record.undo(z); assert.deepEqual([z.rec.easy, z.row.easy, z.was], [[5, 1, 0], [2, 2], null]); record.undo(z); assert.deepEqual(z.rec.easy, [5, 1, 0]); record.add(z, 2); assert.deepEqual([z.rec.easy, z.row.easy], [[5, 1, 1], [2, 2]]); }
console.log('오목 검사 통과');
