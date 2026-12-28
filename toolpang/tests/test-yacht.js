// 요트다이스의 점수와 컴퓨터 상대 검사: node tests/test-yacht.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), Y = require('../site/yacht.js'), { read } = require('../site/yacht-ui.js');
// 정해진 차례로 나오는 난수. 검사가 돌 때마다 같다
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const is = (k, d, v) => assert.equal(Y.score(k, d), v, `${k} ${d}`);
is('4', [4, 4, 1, 4, 2], 12); is('1', [2, 3, 4, 5, 6], 0); is('choice', [1, 2, 3, 4, 6], 16); is('four', [5, 5, 5, 5, 2], 22); is('four', [5, 5, 5, 2, 2], 0); is('full', [2, 2, 3, 3, 3], 13); is('full', [2, 2, 3, 3, 4], 0); is('full', [6, 6, 6, 6, 6], 30); is('full', [6, 6, 6, 6, 1], 0);
is('small', [3, 1, 2, 4, 4], 15); is('small', [3, 4, 5, 6, 1], 15); is('small', [1, 2, 3, 5, 6], 0); is('small', [1, 2, 3, 4, 5], 15); is('large', [2, 6, 4, 3, 5], 30); is('large', [1, 2, 3, 4, 6], 0); is('yacht', [1, 1, 1, 1, 1], 50); is('yacht', [1, 1, 1, 1, 2], 0);
assert.deepEqual(Y.total({ 6: 24, 5: 20, 4: 16, 3: 3, yacht: 0 }), { up: 63, low: 0, bonus: 35, all: 98 }); assert.equal(Y.total({ 6: 24, 5: 20, 4: 16, 3: 0, 2: 2 }).bonus, 0); assert.deepEqual(Y.total({}), { up: 0, low: 0, bonus: 0, all: 0 });
// 컴퓨터는 규칙대로 하고, 실력이 높을수록 평균이 높다
const game = level => { const c = {}; for (let r = 0; r < 12; r++) { const d = Array.from({ length: 5 }, () => 1 + Math.floor(any() * 6)); for (let left = 2; ; left--) { const t = Y.think(c, d, left, { level, any }); if (t.put) { assert.ok(Y.KEYS.includes(t.put) && c[t.put] === undefined); c[t.put] = Y.score(t.put, d); break; } assert.ok(left > 0 && t.hold.length < 5); d.forEach((_, i) => { if (!t.hold.includes(i)) d[i] = 1 + Math.floor(any() * 6); }); } } assert.equal(Object.keys(c).length, 12); return Y.total(c).all; };
const mean = (level, n) => { let s = 0; for (let i = 0; i < n; i++) s += game(level); return s / n; }, low = mean('easy', 120), mid = mean('normal', 120), high = mean('hard', 25); assert.ok(low + 12 < mid && mid + 3 < high, `쉬움 ${low} 보통 ${mid} 어려움 ${high}`);
// 저장한 것은 맞는 것만 받는다
for (const bad of [null, {}, { v: 1, vs: 'x', n: 9, best: -1, game: { cards: [{ yacht: 60 }, {}], turn: 0, dice: [], left: 3 } }, { v: 1, game: { cards: [{}, {}], turn: 0, dice: [1, 2], left: 1 } }]) { const s = read(bad); assert.equal(s.vs, 'bot'); assert.deepEqual(s.game.cards, [{}, {}]); assert.deepEqual(s.game.dice, []); }
{ const g = { cards: [{ 1: 3 }, {}, {}], turn: 1, dice: [1, 2, 3, 4, 5], hold: [true, false, false, false, false], left: 1 }; assert.deepEqual(read({ v: 1, vs: 'many', n: 3, game: g }).game, g); }
console.log('요트다이스 검사 통과');
