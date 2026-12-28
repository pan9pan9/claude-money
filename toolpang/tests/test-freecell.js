// 프리셀의 규칙과 풀이 검사: node tests/test-freecell.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), F = require('../site/freecell.js'), { read } = require('../site/freecell-ui.js');
let seed = 11; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, name = c => 'A23456789TJQK'[c % 13] + 'SHCD'[c / 13 | 0], show = g => Array.from({ length: 7 }, (_, i) => g.rows.filter(l => l[i] !== undefined).map(l => name(l[i])).join(' ')).join(' / ');
// 옛 윈도우 프리셀의 1번과 617번 판
assert.equal(show(F.deal(1)), 'JD 2D 9H JC 5D 7H 7C 5H / KD KC 9S 5S AD QC KH 3H / 2S KS 9D QD JS AS AH 3C / 4C 5C TS QH 4H AC 4D 7S / 3S TD 4S TH 8H 2C JH 7D / 6D 8S 8D QS 6C 3D 8C TC / 6S 9C 2H 6H');
assert.equal(show(F.deal(617)), '7D AD 5C 3S 5S 8C 2D AH / TD 7S QD AC 6D 8H AS KH / TH QC 3H 9D 6S 8D 3D TC / KD 5H 9S 3C 8S 7H 4D JS / 4C QS 9C 9H 7C 6H 2C 2S / 4S TS 2H 5D JC 6C JH QH / JD KS KC 4H');
const whole = g => [...g.rows.flat(), ...g.cells.filter(c => c >= 0), ...g.found.flatMap((n, k) => Array.from({ length: n }, (_, r) => k * 13 + r))].sort((a, b) => a - b), all = Array.from({ length: 52 }, (_, i) => i);
// 아무렇게나 둬도 카드가 늘거나 줄지 않는다. 한꺼번에 옮긴 것은 한 장씩 옮겨도 되는 장수다
for (let no = 1; no < 80; no++) { const g = F.start(no); assert.deepEqual(whole(g), all); for (let i = 0; i < 80; i++) { const l = F.moves(g); if (!l.length) break; const m = l[Math.floor(any() * l.length)], [a, b, n] = F.part(m); if (a < 8 && b < 8) assert.ok(n <= F.most(g, b)); const c = F.lift(g, a, n)[0]; if (b < 8 && g.rows[b].length) { const t = g.rows[b].at(-1); assert.ok(F.red(t) !== F.red(c) && F.rank(t) === F.rank(c) + 1); } assert.ok(F.play(g, m)); assert.deepEqual(whole(g), all); } }
// 옮길 수 있는 장수: 빈칸 넷이면 다섯 장, 빈 줄이 하나 더 있으면 열 장, 그 빈 줄로 옮길 때는 다섯 장
const e = { rows: [[12], [], [1], [2], [3], [4], [5], [6]], cells: [-1, -1, -1, -1], found: [0, 0, 0, 0] }; assert.deepEqual([F.most(e, 0), F.most(e, 1)], [10, 5]); e.cells[0] = 20; e.cells[1] = 21; assert.equal(F.most(e, 0), 6);
// 저절로 올리기: 검은 3은 빨간 2 둘이 다 올라간 뒤에만
{ const g = { rows: [[2], [12], [25], [38], [51], [50], [24], [11]], cells: [-1, -1, -1, 30], found: [2, 2, 2, 1] }; assert.ok(F.play(g, F.code(6, 8))); assert.equal(g.found[0], 2); const h = { rows: [[2], [12], [25], [38], [51], [50], [24], [11]], cells: [-1, -1, -1, -1], found: [2, 2, 2, 2] }; assert.ok(F.play(h, F.code(6, 8))); assert.equal(h.found[0], 3); }
// 풀이는 규칙대로 끝까지 간다. 11982번은 길을 못 찾는다
for (let no = 1; no <= 30; no++) { const w = F.solve(F.start(no), { time: 5000 }); assert.ok(w, no + '번'); assert.ok(F.won(F.replay(no, w))); } assert.ok(!F.solve(F.start(11982), { time: 1500 }));
{ const w = F.solve(F.start(617), { time: 5000 }), s = read({ v: 1, game: { seed: 617, moves: w.slice(0, 20), t: 5000 }, win: { all: 2 }, best: { all: 9000 } }); assert.equal(s.game.moves.length, 20); assert.equal(s.win.all, 2); } for (const game of [{ seed: 0, moves: [], t: 0 }, { seed: 5, moves: [1], t: 0 }, { seed: 5, moves: 'x', t: 0 }]) assert.equal(read({ v: 1, game }).game, null);
console.log('프리셀 검사 통과');
