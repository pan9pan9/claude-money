// 핀볼 뽑기 검사. node test.js가 함께 돌린다
const assert = require('assert');
{
  const D = require('../site/draw.js'), P = require('../site/pinball.js'), x = require('fs'), at = __dirname + '/../site/', range = n => [...Array(n).keys()];
  // 고르게 나왔을 때 이 값을 넘을 확률이 백만 번에 한 번이 안 되는 기준(limit)을 쓴다
  const even = (hits, want, limit) => { const v = hits.reduce((a, h, i) => a + (h - want[i]) ** 2 / want[i], 0); assert.ok(v < limit, `치우침 ${v}: ${hits}`); };
  { // 핀볼: 씨앗이 같으면 같은 경기, 자리는 고르게, 구슬은 모두 도착하고 벽을 뚫지 않는다
    const list = (...n) => n.map((n, i) => ({ name: `${i}`, n })), one = n => list(...Array(n).fill(1)), end = g => { let h = 0; g.order.forEach(i => { h = h * 31 + i + 1 | 0; }); return `${g.step}:${h}`; };
    for (let i = -400; i <= 400; i++) { const f = i / 97, [c, s] = P.around(f); assert.ok(Math.abs(c - Math.cos(f * 2 * Math.PI)) < 1e-6 && Math.abs(s - Math.sin(f * 2 * Math.PI)) < 1e-6, `각도 ${f}`); }
    // 이미 보낸 링크는 이 결과가 나와야 한다. 셈이나 코스를 바꿔서 여기가 틀리면 pinball.js의 VERSION을 올리고 새 값을 적는다
    const GOLDEN = [2, '9378:33', '5913:332796826', '7463:596934078', '9549:1122356908'], games = [[2, [1, 2, 3, 4]], [8, [-5, 6, 7, 8], { map: 'neon' }], [40, [9, 10, -11, 12], { map: 'lava', push: false }], [300, [13, 14, 15, -16], { map: 'space' }]]; assert.deepEqual([P.VERSION, ...games.map(([n, s, o]) => end(P.race(one(n), s, o).run()))], GOLDEN);
    // 사파리 엔진이 있는 컴퓨터에서는 크롬 엔진과 결과가 같은지 견준다
    { const jsc = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc', cp = require('child_process'), tmp = require('path').join(require('os').tmpdir(), `pinball-${process.pid}.js`);
      if (x.existsSync(jsc)) { x.writeFileSync(tmp, `globalThis.Draw={};${x.readFileSync(at + 'pinball.js', 'utf8')}\nprint(${JSON.stringify(games)}.map(([n,s,o])=>{const g=Pinball.race(Array.from({length:n},(_,i)=>({name:''+i,n:1})),s,o||{}).run();let h=0;g.order.forEach(i=>{h=h*31+i+1|0});return g.step+':'+h}).join())`); try { assert.equal(cp.execFileSync(jsc, [tmp]).toString().trim(), GOLDEN.slice(1).join()); } finally { x.unlinkSync(tmp); } } }
    // 이름은 구슬의 움직임을 바꾸지 않는다
    { const a = P.race(one(6), [3, 1, 4, 1]).run(), b = P.race(['가나다', '라', 'A', '<b>', '👩', '6'].map(name => ({ name, n: 1 })), [3, 1, 4, 1]).run(); assert.deepEqual(a.order, b.order); assert.deepEqual(a.owner, b.owner); }
    // 어느 이름이 어느 자리에 서는지 고른가. 처음 자리, 가운데, 마지막 자리와 실제로 굴린 1등
    { const h = range(3).map(() => Array(8).fill(0)); for (let i = 0; i < 16000; i++) { const o = P.random(P.seed()).shuffle(range(8)); [0, 4, 7].forEach((k, j) => h[j][o[k]]++); } h.forEach(a => even(a, a.map(() => 2000), 50)); }
    { const h = Array(4).fill(0), w = [0, 0, 0]; for (let i = 0; i < 800; i++) { const g = P.race(one(4), P.seed()); h[P.verdict('win', 1, g.run(() => g.order.length))[0]]++; } even(h, h.map(() => 200), 34); for (let i = 0; i < 500; i++) { const g = P.race(list(3, 1, 1), P.seed()); w[P.verdict('win', 1, g.run(() => g.order.length))[0]]++; } even(w, [300, 100, 100], 30); }
    const flip = (l, px, py, qx, qy) => { const s = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax); return s(l.ax, l.ay, l.bx, l.by, px, py) * s(l.ax, l.ay, l.bx, l.by, qx, qy) < 0 && s(px, py, qx, qy, l.ax, l.ay) * s(px, py, qx, qy, l.bx, l.by) < 0; };
    // 코스 셋과 섞은 코스 모두: 벽과 닫힌 문을 뚫지 않고, 다 도착하고, 너무 오래 걸리지 않는다. 막대는 구슬을 밀어내므로 뺀다
    for (const map of ['any', 'neon', 'lava', 'space']) for (const [n, times] of [[2, 8], [8, 8], [30, 3], [300, 1]]) for (let k = 0; k < times; k++) { const g = P.race(one(n), P.seed(), { map, push: k % 4 !== 3 }), a = Float64Array.from(g.x), b = Float64Array.from(g.y), c = g.course, say = `${map} ${n} ${g.seed}`;
      g.run(() => { g.hits.length = g.waves.length = 0; for (let i = 0; i < n; i++) { if (!g.inn[i]) { if (a[i] === g.x[i] && b[i] === g.y[i]) continue; assert.ok(g.x[i] > 0 && g.x[i] < P.W, `밖으로 나감 ${say}`); for (const l of c.lines) if (Math.min(l.ay, l.by) < g.y[i] + 1 && Math.max(l.ay, l.by) > g.y[i] - 1) assert.ok(!flip(l, a[i], b[i], g.x[i], g.y[i]), `벽을 뚫음 ${say}`); for (const t of c.gates) assert.ok(t.open && g.time >= t.open || !flip(t, a[i], b[i], g.x[i], g.y[i]), `문을 뚫음 ${say}`); } a[i] = g.x[i]; b[i] = g.y[i]; } return false; });
      assert.deepEqual([...g.order].sort((p, q) => p - q), range(n)); assert.ok(g.time < 200, `${g.time}초 ${say}`); assert.ok(g.times.every((t, i) => !i || t >= g.times[i - 1])); }
    // 누가 뽑혔는지. 구슬이 둘인 0번은 처음 구슬로 1등, 마지막 구슬로 꼴찌를 본다
    const game = (order, owner, people) => ({ items: one(people), owner, order, inn: owner.map((_, i) => order.includes(i) ? 1 : 0) }), own = [0, 1, 2, 0];
    assert.equal(P.verdict('win', 2, game([0], own, 3)), null); assert.deepEqual(P.verdict('win', 2, game([0, 3, 2], own, 3)), [0, 2]); assert.deepEqual(P.verdict('nth', 2, game([0, 3, 2], own, 3)), [2]);
    assert.equal(P.verdict('last', 1, game([0, 1], own, 3)), null); assert.deepEqual(P.verdict('last', 1, game([0, 1, 2], own, 3)), [0]); assert.deepEqual(P.verdict('last', 2, game([0, 3], own, 3)), [1, 2]); assert.deepEqual(P.verdict('last', 1, game([0, 1, 2, 3], own, 3)), [0]);
    assert.equal(P.verdict('order', 1, game([1], own, 3)), null); assert.deepEqual(P.verdict('order', 1, game([1, 2], own, 3)), [1, 2, 0]);
    for (const m of ['win', 'last', 'nth', 'order']) for (const n of [2, 5, 12]) for (let c = 1; c <= P.most(m, n); c++) { const g = P.race(one(n), P.seed()), v = P.verdict(m, c, g.run(() => P.verdict(m, c, g))), full = g.run().order.map(i => g.owner[i]); assert.deepEqual([...v].sort(), (m === 'win' ? full.slice(0, c) : m === 'last' ? full.slice(-c) : m === 'nth' ? [full[c - 1]] : [...full]).sort(), `${m} ${c}/${n}`); if (m === 'order') assert.deepEqual(v, full); }
    assert.deepEqual(P.balls(['가*2', '나']), [{ name: '가', n: 2 }, { name: '나', n: 1 }]); assert.equal(P.balls(['가*200', '나*200', '다']).reduce((a, b) => a + b.n, 0), 300);
    const ok = { v: P.VERSION, p: ['가', '나*2', '다'], s: [1, -2, 3, 4], m: 'win', c: 2 }; assert.deepEqual(P.read(D.unpack(D.pack(ok))), { list: ok.p, seed: ok.s, mode: 'win', count: 2, map: 'any', push: true, old: false }); assert.deepEqual([P.read({ ...ok, k: 'lava', w: 0 })].map(o => [o.map, o.push])[0], ['lava', false]); assert.equal(P.read({ ...ok, v: 0 }).old, true);
    for (const bad of [null, 1, {}, { ...ok, p: ['가'] }, { ...ok, p: ['가', 3] }, { ...ok, p: ['가', '나'.repeat(61)] }, { ...ok, p: ['가*300', '나'] }, { ...ok, m: 'toString' }, { ...ok, c: 3 }, { ...ok, c: 0 }, { ...ok, c: '1' }, { ...ok, s: [1, 2, 3] }, { ...ok, k: 'toString' }, { ...ok, k: 1 }, { ...ok, s: [1, 2, 3, .5] }, { ...ok, s: [1, 2, 3, 2 ** 40] }]) assert.equal(P.read(bad), null); }
}
console.log('핀볼 검사 통과');
