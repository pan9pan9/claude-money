// 오델로의 규칙과 컴퓨터 상대 검사: node tests/test-othello.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), O = require('../site/othello.js'), { RULE, read } = require('../site/othello-ui.js');
// 정해진 차례로 나오는 난수. 검사가 돌 때마다 같다
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
// 갈 수 있는 길의 수. 널리 알려진 값과 맞춘다
const count = (b, c, n, passed) => { if (!n) return 1; const l = O.moves(b, c); if (!l.length) return passed ? 1 : count(b, -c, n - 1, true); let s = 0; for (const p of l) { const k = Int8Array.from(b); O.put(k, p, c); s += count(k, -c, n - 1, false); } return s; };
assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(n => count(O.board(), 1, n, false)), [4, 12, 56, 244, 1396, 8200, 55092]);
// 아무렇게나 끝까지 둬도 차례와 뒤집기가 맞는다
let skips = 0; for (let g = 0; g < 200; g++) { const l = []; for (;;) { const s = O.replay(l); assert.ok(s); const [x, o] = O.count(s.b); assert.equal(x + o, 4 + l.length); if (s.skip) skips++; if (!s.turn) { assert.equal(O.moves(s.b, 1).length + O.moves(s.b, -1).length, 0); break; } const m = O.moves(s.b, s.turn); assert.ok(m.length); const p = m[Math.floor(any() * m.length)]; assert.ok(O.turns(s.b, p, s.turn).length); l.push(p); } const r = RULE.play(l, read(null)); assert.ok(r.end); const [x, o] = r.n; assert.equal(r.end.win, x > o ? 1 : o > x ? 2 : 0); }
assert.ok(skips > 5); assert.equal(O.replay([11]), null); assert.equal(O.name(11), 'a1'); assert.equal(O.name(88), 'h8');
// 어느 단계든 둘 수 있는 곳에 둔다. 끝내기는 하나하나 다 둬 본 것과 같다
for (const level of O.LEVELS) { const l = []; for (let m; (m = O.think(l, { level, time: 15, any })) >= 0;) { l.push(m); assert.ok(O.replay(l), level); } assert.ok(!O.replay(l).turn); }
const full = (b, c, passed) => { const l = O.moves(b, c); if (!l.length) { if (passed) { const [x, o] = O.count(b); return (x - o) * c; } return -full(b, -c, true); } return Math.max(...l.map(p => { const k = Int8Array.from(b); O.put(k, p, c); return -full(k, -c, false); })); };
for (let g = 0; g < 12; g++) { const l = []; while (l.length < 53) { const s = O.replay(l); if (!s.turn) break; const m = O.moves(s.b, s.turn); l.push(m[Math.floor(any() * m.length)]); } const s = O.replay(l); if (!s.turn) continue; const p = O.think(l, { level: 'best', time: 3000 }), k = Int8Array.from(s.b); O.put(k, p, s.turn); assert.equal(-full(k, -s.turn, false), full(s.b, s.turn, false), '끝내기 ' + g); }
{ let win = 0; for (let g = 0; g < 6; g++) { const l = [], me = g % 2 ? 1 : -1; for (;;) { const s = O.replay(l); if (!s.turn) { const [x, o] = O.count(s.b); if ((x - o) * me > 0) win++; break; } l.push(O.think(l, { level: s.turn === me ? 'normal' : 'easy', time: 2000, any })); } } assert.ok(win >= 5, '보통이 쉬움을 이긴다: ' + win); }
assert.deepEqual(read({ v: 1, moves: [O.moves(O.board(), 1)[0]] }).moves.length, 1); for (const moves of [[11], ['a'], [1.5], 'x']) assert.deepEqual(read({ v: 1, moves }).moves, []);
console.log('오델로 검사 통과');
