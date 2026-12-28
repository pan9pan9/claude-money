// 솔리테어의 규칙과 풀이 검사: node tests/test-klondike.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), K = require('../site/klondike.js'), { read } = require('../site/klondike-ui.js'), { code } = K;
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, all = g => [...g.deck, ...g.waste, ...g.down.flat(), ...g.up.flat(), ...g.found.flatMap((n, k) => Array.from({ length: n }, (_, r) => k * 13 + r))].sort((a, b) => a - b), FULL = Array.from({ length: 52 }, (_, i) => i);
{ const g = K.deal(3); assert.deepEqual(all(g), FULL); assert.deepEqual(g.down.map(l => l.length), [0, 1, 2, 3, 4, 5, 6]); assert.equal(g.deck.length, 24); assert.deepEqual(K.deal(3), K.deal(3)); assert.notDeepEqual(K.deal(3), K.deal(4)); }
// 손으로 놓은 판. S 스페이드 0~, H 하트 13~, C 클로버 26~, D 다이아 39~
const S = n => n - 1, H = n => 12 + n, D = n => 38 + n, set = o => ({ deck: [], waste: [], found: [0, 0, 0, 0], down: [[], [], [], [], [], [], []], up: [[], [], [], [], [], [], []], ...o });
{ const g = set({ up: [[S(8)], [H(7), S(6)], [D(7)], [H(8)], [S(13)], [], [S(1)]], down: [[], [D(2)], [], [], [], [], []] });
  assert.ok(K.can(g, code(2, 1, 2)), '검은 8에 빨간 7부터 두 장'); assert.ok(!K.can(g, code(3, 4)), '빨강에 빨강은 안 된다'); assert.ok(!K.can(g, code(4, 1)), '같은 수는 안 된다'); assert.ok(K.can(g, code(5, 6)), '빈 줄에는 K'); assert.ok(!K.can(g, code(3, 6))); assert.ok(K.can(g, code(7, 8))); assert.ok(!K.can(g, code(7, 9)), '무늬가 맞아야 한다'); assert.ok(!K.can(g, 0), '넘길 카드가 없다'); assert.ok(!K.can(g, code(1, 1)));
  assert.ok(K.play(g, code(2, 1, 2), 1)); assert.deepEqual(g.up[0], [S(8), H(7), S(6)]); assert.deepEqual([g.up[1], g.down[1]], [[D(2)], []], '엎은 카드가 뒤집힌다'); assert.ok(K.play(g, code(7, 8), 1)); assert.deepEqual(g.found, [1, 0, 0, 0]); assert.ok(K.can(g, code(8, 2)), '모은 카드를 도로 내릴 수 있다'); }
// 세 장씩 넘기고, 다 넘기면 같은 차례로 다시 시작한다
{ const g = set({ deck: [5, 4, 3, 2, 1] }); K.play(g, 0, 3); assert.deepEqual(g.waste, [1, 2, 3]); K.play(g, 0, 3); assert.deepEqual([g.waste, g.deck], [[1, 2, 3, 4, 5], []]); K.play(g, 0, 3); assert.deepEqual([g.waste, g.deck], [[], [5, 4, 3, 2, 1]]); }
// 아무렇게나 둬도 카드 52장이 그대로고, 줄은 언제나 규칙에 맞는다
for (let r = 0; r < 60; r++) { const g = K.deal(r), draw = r % 2 ? 1 : 3; for (let i = 0; i < 150; i++) { const l = [0, ...K.moves(g)], m = l[Math.floor(any() * l.length)]; assert.equal(K.play(g, m, draw), m ? true : K.can(g, 0) || g.deck.length + g.waste.length > 0); } assert.deepEqual(all(g), FULL); g.up.forEach((u, i) => { assert.ok(u.length || !g.down[i].length); u.forEach((c, k) => k && assert.ok(K.red(c) !== K.red(u[k - 1]) && K.rank(c) === K.rank(u[k - 1]) - 1)); }); }
// 찾은 길대로 두면 정말 끝까지 간다. '풀리는 판만'으로 고른 판도 그렇다
for (const draw of [1, 3]) { let n = 0; for (let k = 0; k < 40; k++) { const w = K.solve(K.deal(k * 31), draw, { time: 3000, max: 6000 }); if (!w) continue; n++; assert.ok(K.won(K.replay(k * 31, w, draw))); } assert.ok(n > 12, `${draw}장 ${n}`); for (let k = 0; k < 4; k++) { const f = K.find(draw, { any, time: 9000 }); assert.ok(f.fair); assert.ok(K.solve(K.deal(f.seed), draw, { time: 3000, max: 12000 })); } }
{ const w = K.solve(K.deal(0), 1, { time: 3000 }) || K.solve(K.deal(31), 1, { time: 3000 }); assert.ok(w); }
// 저장한 판은 규칙에 맞을 때만 받는다
for (const bad of [null, {}, { v: 1, level: 'x', game: { seed: 1, moves: [code(8, 1)], t: 0 } }, { v: 1, game: { seed: -1, moves: [], t: 0 } }]) { const s = read(bad); assert.equal(s.level, 'one'); assert.equal(s.game, null); } assert.deepEqual(read({ v: 1, level: 'three', game: { seed: 9, moves: [0, 0], t: 5 } }).game, { seed: 9, moves: [0, 0], t: 5 });
console.log('솔리테어 검사 통과');
