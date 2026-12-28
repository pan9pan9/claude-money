// 틱택토의 규칙과 컴퓨터 상대 검사: node tests/test-tictactoe.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), T = require('../site/tictactoe.js'), { RULE, read } = require('../site/tictactoe-ui.js');
let seed = 5; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
// 끝까지 두는 모든 길: 널리 알려진 값 255168판, 먼저 두는 쪽 131184, 나중 77904, 비김 46080
const n = [0, 0, 0], walk = l => { const g = T.replay(l); if (!g.turn) { n[g.win]++; return; } for (let p = 0; p < 9; p++) if (!g.b[p]) { l.push(p); walk(l); l.pop(); } }; walk([]); assert.deepEqual(n, [46080, 131184, 77904]);
assert.equal(T.replay([0, 0]), null); assert.equal(T.replay([9]), null); assert.equal(T.replay([0, 3, 1, 4, 2, 5]), null, '끝난 뒤에는 못 둔다'); assert.deepEqual(T.replay([0, 3, 1, 4, 2]).line, [0, 1, 2]);
// 사라지는 규칙: 네 번째를 놓으면 첫 말이 없어지고, 사라질 말로는 줄을 못 만든다. 사라질 칸에는 바로 못 둔다
{ const g = T.replay([0, 3, 1, 4, 5, 2, 6], 'fade'); assert.deepEqual([g.gone, g.b[0], g.men[0]], [0, 0, [1, 5, 6]]); assert.equal(T.replay([0, 3, 1, 4, 5, 2, 0], 'fade'), null); const h = T.replay([0, 3, 1, 6, 5, 7, 2], 'fade'); assert.equal(h.line, null); }
// 최강은 아무 수에도 지지 않는다: 상대가 두는 모든 길을 다 따라간다
for (const me of [1, 2]) { const seen = new Set(), go = l => { const g = T.replay(l); if (!g.turn) { assert.ok(g.win === 0 || g.win === me, l.join()); return; } const k = g.b.join('') + g.turn; if (seen.has(k)) return; seen.add(k); if (g.turn === me) { l.push(T.think(l, { level: 'best', any })); go(l); l.pop(); } else for (let p = 0; p < 9; p++) if (!g.b[p]) { l.push(p); go(l); l.pop(); } }; go([]); }
for (const rule of ['basic', 'fade']) for (const level of T.LEVELS) for (let i = 0; i < 20; i++) { const l = []; for (let m; (m = T.think(l, { level, rule, any })) >= 0;) l.push(m); assert.ok(!T.replay(l, rule).turn); assert.ok(l.length <= 60); }
const s = read({ v: 1, rule: 'fade', moves: [0, 3, 1, 4, 5, 2, 6] }); assert.equal(s.moves.length, 7); assert.equal(RULE.play(s.moves, s).end, null); assert.deepEqual(read({ v: 1, moves: [0, 0] }).moves, []); assert.equal(RULE.play([0, 3, 1, 4, 2], read(null)).end.win, 1);
console.log('틱택토 검사 통과');
