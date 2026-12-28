// 장기의 규칙과 컴퓨터 상대 검사: node tests/test-janggi.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), J = require('../site/janggi.js'), { RULE, read } = require('../site/janggi-ui.js'), { at, PASS } = J, mv = (a, b, c, d) => at(a, b) | at(c, d) << 8;
// 정해진 차례로 나오는 난수. 검사가 돌 때마다 같다
let seed = 7; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
// 갈 수 있는 길의 수를 네 수 깊이까지 세어, 공개된 장기 엔진(Fairy-Stockfish)의 검사표와 맞춘다
// 그 검사표는 빅장이면 풀거나 쉬어야 하고, 빅장에서 쉬거나 둘이 잇달아 쉬면 끝난다
const count = (g, n, rested) => { let s = 0; const face = g.face; for (const m of g.legal()) { if (!m) continue; g.play(m); if (!(face && g.face)) s += n === 1 ? 1 : count(g, n - 1, false); g.back(); } if (face) s += n === 1 ? 1 : 0; else if (!g.check) { if (n === 1) s++; else if (!rested) { g.play(PASS); s += count(g, n - 1, true); g.back(); } } return s; };
for (const [fen, n, want] of [[undefined, 3, null], ['1n1kaabn1/cr2N4/5C1c1/p1pNp3p/9/9/P1PbP1P1P/3r1p3/4A4/R1BA1KB1R b', 4, 76763], ['1Pbcka3/3nNn1c1/N2CaC3/1pB6/9/9/5P3/9/4K4/9 w', 4, 151202]]) if (want) assert.equal(count(new J.Board({ fen }), n, false), want);
assert.equal(count(new J.Board(), 4, false), 1065277);
const board = (rows, turn = 'w') => new J.Board({ fen: rows.join('/') + ' ' + turn }), can = (g, p) => g.legal().filter(m => m && J.from(m) === p).map(J.to).sort((a, b) => a - b), to = (...l) => l.map(([r, c]) => at(r, c)).sort((a, b) => a - b);
// 포는 포를 넘지도 잡지도 못한다. 궁성 대각선은 가운데 말을 넘어 간다
{ const g = board(['3k5', '9', '9', '9', '1c7', '9', '1C2P2p1', '9', '9', '5K3']); assert.deepEqual(can(g, at(6, 1)), to([6, 5], [6, 6], [6, 7])); }
{ const g = board(['4k4', '9', '9', '9', '9', '9', '9', '3C5', '4A4', '3K5']); assert.ok(can(g, at(7, 3)).includes(at(9, 5))); }
// 졸은 물러나지 못하고 상대 궁성에서는 비스듬히도 간다
{ const g = board(['5k3', '9', '3P5', '9', '9', '9', '9', '9', '9', '3K5']); assert.deepEqual(can(g, at(2, 3)), to([1, 3], [2, 2], [2, 4], [1, 4])); }
// 외통, 점수, 상차림
{ const g = board(['R3k4', '1R7', '9', '9', '9', '9', '9', '9', '9', '3K5'], 'b'); assert.equal(g.over(), 'mate'); assert.equal(g.check, true); }
assert.deepEqual(new J.Board().points(), [72, 73.5]); for (const cho in J.SETUPS) for (const han in J.SETUPS) { const g = new J.Board({ cho, han }); assert.deepEqual(g.points(), [72, 73.5]); assert.equal(g.legal().length > 25, true); }
{ const g = new J.Board({ cho: 'hehe', han: 'heeh' }), line = r => Array.from({ length: 9 }, (_, c) => g.b[at(r, c)]); assert.deepEqual(line(9), [6, 4, 3, 2, 0, 2, 4, 3, 6]); assert.deepEqual(line(0), [-6, -4, -3, -2, 0, -2, -3, -4, -6]); }
// 두었다 물리면 처음과 같다
for (let k = 0; k < 20; k++) { const g = new J.Board(), was = [g.b.join(), g.key, g.king.join()]; let n = 0; for (; n < 60; n++) { const l = g.legal(); if (!l.length) break; g.play(l[Math.floor(any() * l.length)]); } while (n--) g.back(); assert.deepEqual([g.b.join(), g.key, g.king.join()], was); }
// 끝나는 까닭과 가리는 법: 잇달아 쉬기, 같은 모양 세 번
const S = read(null); { const r = RULE.play([PASS, PASS], S); assert.equal(r.end.win, 2, '점수로는 한이 1.5점 많다'); assert.equal(RULE.play([PASS, PASS], { ...S, rule: 'face' }).end.win, 0); }
{ const a = mv(9, 0, 8, 0), b = mv(0, 0, 1, 0), c = mv(8, 0, 9, 0), d = mv(1, 0, 0, 0), l = [a, b, c, d, a, b, c, d]; assert.equal(RULE.play(l.slice(0, 7), S).end, null); assert.match(RULE.play(l, S).end.say, /세 번/); }
// 빅장: 다음 사람이 풀지 않으면 비긴다. 점수 규칙에서는 그냥 둔다
{ const g = board(['4k4', '9', '9', '9', '9', '9', '4P4', '9', '9', '4K4']); g.play(mv(6, 4, 6, 3)); assert.ok(g.face); assert.equal(g.over('face'), ''); g.play(PASS); assert.equal(g.over('face'), 'face'); assert.equal(g.over('score'), ''); }
// 저장한 판은 규칙에 맞을 때만 받는다
assert.deepEqual(read({ v: 1, moves: [mv(6, 0, 5, 0)], cho: 'ehhe' }).moves, [mv(6, 0, 5, 0)]); for (const moves of [[mv(6, 0, 7, 0)], [1.5], ['a'], [-1], 'x']) assert.deepEqual(read({ v: 1, moves }).moves, [], String(moves)); assert.equal(read({ v: 1, cho: 'zz', rule: 'x', face: 1 }).cho, 'heeh');
// 컴퓨터는 어느 단계든 둘 수 있는 수를 두고, 한 수로 이길 수 있으면 이기고, 공짜 차를 놓치지 않는다
for (const level of J.LEVELS) { const l = []; for (let k = 0; k < 8; k++) { const m = J.think(l, { level, time: 60, any }); assert.ok(J.replay([...l, m]), level); l.push(m); } }
const rank = level => { let win = 0; for (let g = 0; g < 4; g++) { const l = [], me = g % 2; let s; while (!(s = J.replay(l)).over()) l.push(J.think(l, { level: l.length % 2 === me ? level : 'easy', time: 2000, any })); const [c, h] = s.points(), w = s.over() === 'mate' ? (s.side > 0 ? 1 : 0) : c > h ? 0 : 1; if (w === me) win++; } return win; }; assert.ok(rank('normal') >= 3, '보통이 쉬움을 이긴다');
console.log('장기 검사 통과');
