// 벽돌깨기의 규칙 검사: node tests/test-bricks.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), B = require('../site/bricks.js'), { read } = require('../site/bricks-ui.js');
let seed = 21; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
assert.equal(B.STAGES.length, 12); assert.equal(new Set(B.STAGES).size, 12); for (const s of B.STAGES) for (const l of s.split('|')) assert.match(l, /^[.123#]{9}$/);
// 공을 따라다니는 막대로 모든 단계를 끝까지 깬다. 공은 벽과 벽돌 안에 들어가지 않고, 빠르기는 늘 같다
for (let stage = 0; stage < 12; stage++) { const g = new B.Game({ stage, lives: 99, any }); g.shoot(); let t = 0, off = 0; for (; g.left; t += 1 / 60) { assert.ok(t < 420, `${stage + 1}단계가 ${t}초에도 안 끝난다`); const b = g.balls.filter(x => x.vy > 0).sort((p, q) => q.y - p.y)[0] || g.balls[0]; if (b.y < 200) off = (any() - .5) * 50; g.step(1 / 60, b.x + off); if (g.balls[0]?.held) g.shoot(); for (const x of g.balls) { assert.ok(x.x >= B.R - .01 && x.x <= B.W - B.R + .01 && x.y >= B.R - .01); if (!x.held) { assert.ok(Math.abs(Math.hypot(x.vx, x.vy) - 1) < 1e-6); assert.ok(Math.abs(x.vy) > .21); } } } assert.ok(g.score > 0); }
// 놓치면 하나 줄고, 다 놓치면 끝
{ const g = new B.Game({ any }), say = []; for (let i = 0; i < 9000 && !say.includes('over'); i++) { g.shoot(); const b = g.balls[0]; say.push(...g.step(1 / 60, b && b.x < 180 ? 330 : 30).map(x => x[0])); } assert.equal(say.filter(x => x === 'lose').length, 2); assert.equal(g.lives, 0); }
// 떨어지는 것: 넓게, 공 셋, 느리게, 뚫기
{ const g = new B.Game({ any }); g.shoot(); g.take('three'); assert.equal(g.balls.length, 3); const w = g.half; g.take('wide'); assert.ok(g.half > w); for (const k of ['slow', 'drill']) { g.take(k); assert.ok(g.time[k] > 0); } g.next(); assert.deepEqual([g.stage, g.balls.length, g.time.wide], [1, 1, 0]); }
// 여러 번 맞아야 하는 벽돌
{ const g = new B.Game({ any }); g.bricks = [{ x: 160, y: 100, n: 3, max: 3 }, { x: 0, y: 40, n: 1, max: 1 }]; let n = 0; for (let i = 0; i < 3; i++) { g.balls = [{ x: 180, y: 140, vx: 0.01, vy: -.99995 }]; for (let k = 0; k < 20; k++) for (const [w] of g.step(1 / 60, 30)) if (w === 'hit' || w === 'break') { n++; k = 99; break; } } assert.equal(n, 3); assert.equal(g.bricks.length, 1); assert.equal(g.score, 30); }
assert.deepEqual(read(null).best, 0); assert.deepEqual(read({ v: 1, stage: 3, score: 900, lives: 2, best: 5000, top: 4 }), { v: 1, stage: 3, score: 900, lives: 2, best: 5000, top: 4 }); assert.equal(read({ v: 1, stage: -1, lives: 9 }).lives, 3);
console.log('벽돌깨기 검사 통과');
