// 사목의 규칙과 컴퓨터 상대 검사: node tests/test-four.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), F = require('../site/four.js'), { RULE, read } = require('../site/four-ui.js');
let seed = 9; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
assert.equal(F.LINES.length, 69);
// n수 뒤에 나올 수 있는 서로 다른 판의 수. 널리 알려진 값(OEIS A212693): 7, 49, 238, 1120, 4263, 16422, 54859
{ let now = new Map([['', []]]); const n = []; for (let d = 0; d < 7; d++) { const next = new Map(); for (const l of now.values()) { const g = F.replay(l); if (g.line) continue; for (let x = 0; x < 7; x++) if (g.can(x)) { g.put(x); next.set(g.b.join(''), [...l, x]); g.back(x); } } now = next; n.push(now.size); } assert.deepEqual(n, [7, 49, 238, 1120, 4263, 16422, 54859]); }
// 놓고 물리면 처음으로 돌아온다. 이은 줄은 처음부터 세어 본 것과 같다
for (let k = 0; k < 200; k++) { const g = new F.Board(), l = []; while (!g.line && g.count < F.SIZE) { const x = Math.floor(any() * 7); if (!g.can(x)) continue; g.put(x); l.push(x); const real = F.LINES.some(q => q.every(p => g.b[p] && g.b[p] === g.b[q[0]])); assert.equal(!!g.line, real); } while (l.length) g.back(l.pop()); assert.deepEqual([g.sum, g.h, g.h2, g.count, g.turn, g.line], [0, 0, 0, 0, 1, null]); assert.ok(g.b.every(v => !v) && g.n.every(a => a.every(v => !v))); }
assert.equal(F.replay([0, 0, 0, 0, 0, 0, 0]), null); assert.equal(F.replay([7]), null); assert.equal(F.replay([0, 1, 0, 1, 0, 1, 0, 1]), null);
// 이길 수 있으면 이기고, 안 막으면 지는 곳은 막는다
for (const level of ['normal', 'hard', 'best']) assert.equal(F.think([0, 1, 0, 1, 0, 1], { level, any: () => .5 }), 0); for (const level of ['hard', 'best']) assert.equal(F.think([0, 1, 0, 1, 0], { level, any: () => .5, time: 300 }), 0);
// 양쪽이 열린 둘은 셋이 되기 전에 막는다
assert.ok([1, 4, 5].includes(F.think([2, 2, 3], { level: 'best', time: 300 })));
// 끝에서는 하나하나 다 둬 본 것과 같다
const full = g => { if (g.line) return -1; if (g.count === F.SIZE) return 0; let best = -1; for (let x = 0; x < 7 && best < 1; x++) if (g.can(x)) { g.put(x); best = Math.max(best, -full(g)); g.back(x); } return best; };
let tried = 0; for (let k = 0; tried < 15 && k < 4000; k++) { const g = new F.Board(), l = []; while (!g.line && g.count < 31) { const x = Math.floor(any() * 7); if (g.can(x)) { g.put(x); l.push(x); } } if (g.line) continue; tried++; const m = F.think(l, { level: 'best', time: 4000 }), want = full(g); g.put(m); assert.equal(-full(g), want, l.join('')); } assert.equal(tried, 15);
for (const level of F.LEVELS) { const l = []; for (let m; (m = F.think(l, { level, time: 12, any })) >= 0;) l.push(m); const g = F.replay(l); assert.ok(g.line || g.count === F.SIZE); }
const rate = (a, b, n) => { let w = 0; for (let i = 0; i < n; i++) { const l = []; for (;;) { const g = F.replay(l); if (g.line) { if ((3 - g.turn === 1) === !(i % 2)) w++; break; } if (g.count === F.SIZE) break; l.push(F.think(l, { level: (g.turn === 1) === !(i % 2) ? a : b, time: 2000, any })); } } return w / n; }; assert.ok(rate('normal', 'easy', 40) > .7); assert.ok(rate('hard', 'normal', 30) > .55);
assert.deepEqual(read({ v: 1, moves: [3, 3, 9] }).moves, []); assert.equal(RULE.play([0, 1, 0, 1, 0, 1, 0], read(null)).end.win, 1);
console.log('사목 검사 통과');
