// 윷놀이의 규칙과 컴퓨터 상대 검사: node tests/test-yut.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), Y = require('../site/yut.js'), { read } = require('../site/yut-ui.js'), { go, last } = Y;
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, walk = (...l) => l.reduce((m, n) => go(m, n), []);
// 길: 모에 서면 지름길, 지나치면 바깥 길. 방에 서면 가장 가까운 길, 모에서 와서 지나치면 찌모 쪽
assert.equal(last(walk(5)), 5); assert.equal(last(walk(5, 1)), 20); assert.equal(last(walk(4, 2)), 6); assert.equal(last(walk(5, 3)), 22); assert.equal(last(walk(5, 3, 1)), 27); assert.equal(last(walk(5, 2, 2)), 23); assert.equal(last(walk(5, 5, 1)), 15); assert.equal(last(walk(5, 5, 2)), 16);
assert.equal(last(walk(5, 1, 4, 1)), 15); assert.equal(last(walk(4, 5, 1)), 10); assert.equal(last(walk(4, 5, 1, 1)), 25); assert.equal(last(walk(4, 5, 1, 2, 2)), 27); assert.equal(last(walk(4, 5, 1, 5)), 28); assert.equal(last(walk(4, 5, 2, 4)), 15);
// 참먹이에 딱 서면 아직 난 것이 아니고, 넘으면 난다
assert.equal(last(walk(5, 3, 3)), 0); assert.equal(walk(5, 3, 3, 1), null); assert.equal(walk(5, 3, 4), null); assert.equal(last(walk(4, 5, 4, 5, 2)), 0); assert.equal(walk(4, 5, 4, 5, 3), null);
// 빽도: 온 길로 한 칸. 첫 밭에서 물러나면 참먹이에 서고, 다음에 무엇이 나와도 난다. 안 나간 말은 못 물러난다
assert.equal(last(walk(5, 3, -1)), 21); assert.equal(last(walk(4, 5, 1, 3, -1)), 26); assert.equal(last(walk(1, -1)), 0); assert.equal(walk(1, -1, 1), null); assert.equal(go([], -1), undefined); assert.equal(go(null, 3), undefined);
// 업기, 잡기, 차례
{ const g = Y.fresh(2, 4); Y.cast(g, 2); assert.equal(g.rolls, 0); assert.equal(Y.moves(g).length, 1, '안 나간 말은 하나로 센다'); Y.step(g, 2, 0); assert.equal(g.turn, 1); Y.cast(g, 1); Y.step(g, 1, 0); Y.cast(g, 2); Y.step(g, 2, 1); assert.equal(g.turn, 1); Y.cast(g, 1); const r = Y.step(g, 1, 0); assert.deepEqual(r.caught, [[0, 0], [0, 1]], '업힌 말도 함께 잡힌다'); assert.deepEqual(g.men[0], [[], [], [], []]); assert.deepEqual([g.turn, g.rolls], [1, 1], '잡으면 한 번 더'); }
{ const g = Y.fresh(2, 2); Y.cast(g, 4); assert.equal(g.rolls, 1, '윷이면 한 번 더'); assert.equal(Y.step(g, 4, 0), null, '던질 것이 남으면 못 옮긴다'); Y.cast(g, 3); assert.equal(Y.moves(g).length, 2); Y.step(g, 4, 0); Y.step(g, 3, 1); assert.equal(g.turn, 1); Y.cast(g, -1); assert.equal(g.turn, 0, '나간 말이 없으면 빽도는 못 쓴다'); g.men[0][1] = [...g.men[0][0]]; Y.cast(g, 1); assert.deepEqual(Y.step(g, 1, 0).with, [0, 1]); }
// 던지기: 가락마다 배와 등이 반반
{ const n = {}; for (let i = 0; i < 32000; i++) { const { up, v } = Y.toss(true, any); assert.equal(up.filter(Boolean).length || 5, v < 0 ? 1 : v); n[v] = (n[v] || 0) + 1; } for (const [v, p] of [[-1, 1], [1, 3], [2, 6], [3, 4], [4, 1], [5, 1]]) assert.ok(Math.abs(n[v] / 2000 - p) < .25, `${v} ${n[v]}`); for (let i = 0; i < 300; i++) assert.notEqual(Y.toss(false, any).v, -1); }
// 두세 편이 끝까지 해도 막히지 않고, 실력이 높을수록 자주 이긴다
const play = (levels, size) => { const g = Y.fresh(levels.length, size); for (let n = 0; Y.winner(g) < 0; n++) { assert.ok(n < 4000); if (g.rolls) { Y.cast(g, Y.toss(true, any).v); continue; } const m = Y.think(g, { level: levels[g.turn], any }); assert.ok(m && Y.step(g, ...m)); assert.ok(g.rolls || Y.moves(g).length || Y.winner(g) >= 0); } return Y.winner(g); };
for (let i = 0; i < 40; i++) play([['easy', 'hard', 'normal'], ['normal', 'easy', 'easy', 'hard']][i % 2], 2 + i % 3); const rate = (a, b) => { let w = 0; for (let i = 0; i < 700; i++) if (play(i % 2 ? [b, a] : [a, b], 4) === i % 2) w++; return w / 700; }; assert.ok(rate('normal', 'easy') > .62); assert.ok(rate('hard', 'normal') > .52);
for (const bad of [null, {}, { v: 1, n: 9, game: { men: [[[99]]], turn: 0, rolls: 1, got: [] } }, { v: 1, game: { ...Y.fresh(2, 4), rolls: 0 } }]) assert.deepEqual(read(bad).game, Y.fresh(2, 4)); { const g = Y.fresh(3, 2); Y.cast(g, 5); assert.deepEqual(read({ v: 1, vs: 'many', n: 3, size: 2, game: g }).game, g); }
console.log('윷놀이 검사 통과');
