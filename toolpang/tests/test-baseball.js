// 숫자야구의 규칙과 컴퓨터 상대 검사: node tests/test-baseball.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), B = require('../site/baseball.js'), { read } = require('../site/baseball-ui.js');
let seed = 3; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647;
assert.deepEqual([B.every(3).length, B.every(4).length], [720, 5040]); assert.ok(B.every(4).every(x => B.good(x, 4))); assert.ok(!B.good('112', 3) && !B.good('12', 3) && !B.good(123, 3));
for (const [a, b, r, t] of [['123', '123', [3, 0], '3스트라이크'], ['123', '132', [1, 2], '1스트라이크 2볼'], ['123', '456', [0, 0], '아웃'], ['0927', '9072', [0, 4], '4볼'], ['407', '417', [2, 0], '2스트라이크']]) { assert.deepEqual(B.judge(a, b), r); assert.equal(B.say(r), t); }
// 들은 답에 맞는 수 안에는 늘 진짜 답이 있고, 부를수록 줄어든다. 평균 몇 번에 맞히나
const play = (len, level, n) => { let sum = 0; for (let i = 0; i < n; i++) { const secret = B.make(len, any), l = []; let had = Infinity; for (;;) { const g = B.think(l, len, { level, any }); assert.ok(B.good(g, len)); l.push([g, B.judge(secret, g)]); if (g === secret) break; const left = B.left(l, len); assert.ok(left.includes(secret) && left.length <= had); had = left.length; assert.ok(l.length < 60); } sum += l.length; } return sum / n; };
const e = play(3, 'easy', 150), m = play(3, 'normal', 300), h = play(3, 'hard', 300); assert.ok(h < m - .3 && m < e - .4, `${e} ${m} ${h}`); assert.ok(h < 5.6); assert.ok(play(4, 'hard', 40) < 6.2);
for (const bad of [null, {}, { v: 1, secret: '11', me: [], bot: [] }, { v: 1, secret: '123', me: ['99'], bot: [] }]) { const s = read(bad); assert.ok(B.good(s.secret, 3)); assert.deepEqual([s.me, s.end], [[], false]); }
const s = read({ v: 1, vs: 'bot', len: 4, secret: '1234', mine: '5678', me: ['0987'], bot: ['1230'], out: ['0', '0', 'x'] }); assert.deepEqual([s.secret, s.mine, s.me, s.bot, s.out], ['1234', '5678', ['0987'], ['1230'], ['0']]);
console.log('숫자야구 검사 통과', e.toFixed(1), m.toFixed(1), h.toFixed(1));
