// 메트로놈 셈 검사. node test.js가 함께 돌린다
const assert = require('assert'), M = require('../site/metronome.js');
const run = (cfg, n) => { let at = { from: 0, bar: 0, beat: 0, sub: 0 }; const out = []; for (let i = 0; i < n; i++) { const r = M.next(at, cfg); out.push(r.hit); at = r.at; } return out; };
// 모든 빠르기에서 30분어치를 이어 붙여도 '몇째 박 × 60 / 빠르기'와 백만분의 1초도 안 벌어진다
for (let bpm = M.MIN; bpm <= M.MAX; bpm++) { const l = run({ bpm, beats: M.SIGNS['4/4'], sub: 1 }, bpm * 30); l.forEach((h, i) => { if (Math.abs(h.time - i * 60 / bpm) > 1e-7) assert.fail(`${bpm} ${i}번째 ${h.time}`); }); assert.equal(l.at(-1).bar, Math.floor((bpm * 30 - 1) / 4)); }
// 나누기: 자리와 세기, 마디와 박이 차례대로
{ const l = run({ bpm: 60, beats: [3, 1, 1], sub: 3 }, 12); assert.deepEqual(l.map(h => +h.time.toFixed(4)), [0, .3333, .6667, 1, 1.3333, 1.6667, 2, 2.3333, 2.6667, 3, 3.3333, 3.6667]); assert.deepEqual(l.map(h => h.level), [3, .5, .5, 1, .5, .5, 1, .5, .5, 3, .5, .5]); assert.deepEqual(l.map(h => h.bar), [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]); }
assert.deepEqual(run({ bpm: 120, beats: [3, 0], sub: 'swing' }, 5).map(h => [+h.time.toFixed(4), h.level]), [[0, 3], [.3333, .5], [.5, 0], [.8333, 0], [1, 3]]);
assert.deepEqual(run({ bpm: 60, beats: [3, 1], sub: 1, gap: { play: 2, mute: 1 } }, 12).map(h => h.level), [3, 1, 3, 1, 0, 0, 3, 1, 3, 1, 0, 0]);
for (const [s, b] of Object.entries(M.SIGNS)) { assert.equal(b.length, +s.split('/')[0]); assert.equal(b[0], 3); }
// 점점 빠르게, 느리게
assert.deepEqual([0, 3, 4, 8, 20, 99].map(b => M.ramp(80, b, { every: 4, by: 5, goal: 100 })), [80, 80, 85, 90, 100, 100]); assert.deepEqual([0, 2, 4, 99].map(b => M.ramp(120, b, { every: 2, by: 10, goal: 95 })), [120, 110, 100, 95]); assert.equal(M.ramp(90, 50, { every: 1, by: 5, goal: 90 }), 90);
// 두드리기: 모든 빠르기를 되찾고, 손이 ±15ms 흔들려도 여덟 번이면 2% 안
for (let b = 24; b <= 300; b++) { assert.equal(M.tap([0, 1, 2, 3, 4].map(i => i * 60000 / b)), b); }
{ let s = 7; const r = () => (s = s * 48271 % 2147483647) / 2147483647; for (let k = 0; k < 2000; k++) { const b = 60 + Math.floor(r() * 120), t = Array.from({ length: 8 }, (_, i) => i * 60000 / b + (r() - .5) * 30); assert.ok(Math.abs(M.tap(t) - b) <= Math.max(2, b * .02), `${b} ${M.tap(t)}`); } }
assert.equal(M.tap([0]), null); assert.equal(M.tap([0, 500, 1000, 9000]), null); assert.equal(M.tap([0, 500, 9000, 9600]), 100); assert.equal(M.tap([0, 1]), 300);
for (const [b, w] of [[20, '라르고'], [59, '라르고'], [60, '라르게토'], [66, '아다지오'], [76, '안단테'], [107, '안단테'], [108, '모데라토'], [120, '알레그로'], [168, '프레스토'], [200, '프레스티시모'], [300, '프레스티시모']]) assert.equal(M.word(b).name, w);
console.log('메트로놈 셈 통과');
