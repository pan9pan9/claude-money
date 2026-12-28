// 뽑기 도구(사다리타기, 돌림판, 핀볼의 쪽) 검사. 핀볼 셈은 test-pinball.js. node test.js가 함께 돌린다
const assert = require('assert');
{ // 뽑기: 치우치지 않는지, 사다리와 돌림판이 뽑은 결과와 같은 곳에 서는지
  const D = require('../site/draw.js'), L = require('../site/ladder.js'), W = require('../site/wheel.js'), C = require('../site/color.js'), x = require('fs'), at = __dirname + '/../site/', range = n => [...Array(n).keys()];
  // 고르게 나왔을 때 이 값을 넘을 확률이 백만 번에 한 번이 안 되는 기준(limit)을 쓴다
  const even = (hits, want, limit) => { const v = hits.reduce((a, h, i) => a + (h - want[i]) ** 2 / want[i], 0); assert.ok(v < limit, `치우침 ${v}: ${hits}`); };
  { const h = Array(7).fill(0); for (let i = 0; i < 70000; i++) h[D.pick(7)]++; even(h, h.map(() => 10000), 45); }
  assert.deepEqual(D.names('지민\n서준, 하은\t도윤\r\n\n', 30), ['지민', '서준', '하은', '도윤']);
  assert.deepEqual(D.names('1. 지민\n2) 서준\n3.하은', 30), ['지민', '서준', '하은']); assert.deepEqual(D.names('3.3% 계산\n2번', 30), ['3.3% 계산', '2번']); assert.deepEqual(D.names('1\n2\n3', 30), ['1', '2', '3']); assert.equal(D.names(range(50).join(), 30).length, 30);
  { const o = { n: ['김민준', '👩‍👩‍👧 가족', '<b>"\\'], l: [1, 2] }, s = D.pack(o); assert.match(s, /^[\w-]+$/); assert.deepEqual(D.unpack(s), o); assert.equal(D.unpack('%%'), null); assert.equal(D.unpack(''), null); }
  for (const c of D.COLORS) assert.ok(C.contrast(c, '#ffffff') >= 4.5, c); for (let n = 2; n <= 100; n++) for (let i = 0; i < n; i++) assert.notEqual(D.color(i, n), D.color((i + 1) % n, n), `${n}칸 ${i}`);
  // 사다리: 뽑은 결과대로 이어지고, 그려지는 길도 같은 자리에 닿는다. 같은 층에 이웃한 가로줄이 없다
  const perms = a => a.length < 2 ? [a] : a.flatMap((v, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [v, ...p]));
  for (const want of [2, 3, 4, 5].flatMap(n => perms(range(n))).concat(range(200).map(() => D.shuffle(range(30))), range(200).map(() => D.shuffle(range(11))))) {
    const n = want.length, l = L.build(want), to = L.follow(l, n); want.forEach((who, i) => assert.equal(to[who], i)); assert.ok(l.every(v => !(v & v << 1) && v < 2 ** (n - 1)));
    for (const who of range(n)) { const r = L.route(l, who); assert.equal(r.at(-1)[0], to[who]); r.forEach((p, i) => { if (i) assert.ok(p[1] >= r[i - 1][1] && (p[0] === r[i - 1][0] || p[1] === r[i - 1][1])); }); }
    const ends = range(n).map(i => `${i}`), given = D.unpack(D.pack({ n: range(n).map(String), e: ends, l })); assert.deepEqual(L.read(given).levels, l); }
  { const h = {}; for (let i = 0; i < 24000; i++) { const k = L.follow(L.make(4), 4).join(''); h[k] = (h[k] || 0) + 1; } assert.equal(Object.keys(h).length, 24); even(Object.values(h), Object.values(h).map(() => 1000), 80); }
  { const n = 8, N = 16000, h = range(n).map(() => Array(n).fill(0)); for (let i = 0; i < N; i++) L.follow(L.make(n), n).forEach((p, who) => h[who][p]++); h.forEach(r => even(r, r.map(() => N / n), 50)); }
  { // 쪽에 적은 보통 사다리의 확률을 실제로 그어 보고 견준다
    const t = [...x.readFileSync(at + 'ladder.html', 'utf8').matchAll(/<td>([\d.]+)%<\/td><td>12\.5%<\/td>/g)].map(m => Number(m[1])), h = Array(8).fill(0), N = 40000; assert.equal(t.length, 8); assert.ok(Math.abs(t.reduce((a, v) => a + v) - 100) < .3);
    for (let i = 0; i < N; i++) { let c = 0; for (let k = 0; k < 21; k++) { const s = D.pick(7); c = s === c ? c + 1 : s === c - 1 ? c - 1 : c; } h[c]++; } h.forEach((v, i) => assert.ok(Math.abs(v / N * 100 - t[i]) < 1.3, `${i}: ${v / N * 100} ${t[i]}`)); }
  { const ok = { n: ['가', '나'], e: ['당첨', '꽝'], l: L.make(2) }; assert.ok(L.read(ok)); for (const bad of [null, 1, {}, { ...ok, n: ['가'] }, { ...ok, n: '가나' }, { ...ok, e: ['당첨', 3] }, { ...ok, e: ['당첨', '꽝'.repeat(61)] }, { ...ok, l: [1] }, { ...ok, l: ok.l.map(() => 2) }, { ...ok, l: ok.l.map(() => 'x') }]) assert.equal(L.read(bad), null); }
  assert.deepEqual(L.ends('team', 7, 2), ['1팀', '2팀', '1팀', '2팀', '1팀', '2팀', '1팀']); assert.deepEqual(L.ends('win', 4, 2), ['당첨', '당첨', '꽝', '꽝']); assert.deepEqual(L.ends('order', 3), ['1번', '2번', '3번']);
  assert.deepEqual(L.groups(['가', '나', '다'], ['꽝', '당첨', '꽝'], [1, 0, 2]), [['꽝', ['나', '다']], ['당첨', ['가']]]);
  // 돌림판: 멈춘 각도에서 화살표가 가리키는 칸이 뽑은 칸이고, 칸 크기만큼 나온다
  assert.deepEqual(D.item('초밥*2'), { name: '초밥', n: 2 }); assert.deepEqual(D.item('김 밥 × 10'), { name: '김 밥', n: 10 }); assert.deepEqual(D.item('초밥*0'), { name: '초밥*0', n: 1 }); assert.deepEqual(D.item('*2'), { name: '*2', n: 1 });
  let now = 0; for (let i = 0; i < 6000; i++) { const items = range(2 + D.pick(99)).map(k => ({ name: `${k}`, n: 1 + D.pick(5) })), r = W.spin(items, now); assert.equal(W.under(items, r.deg), r.index); assert.ok(r.deg - now >= 2160 && r.deg - now < 2521); now = r.deg % 360; }
  { const items = [1, 2, 3, 4].map(n => ({ name: '', n })), h = [0, 0, 0, 0]; for (let i = 0; i < 50000; i++) h[W.spin(items).index]++; even(h, [5000, 10000, 15000, 20000], 35); }
  assert.equal(W.read({ w: ['가'] }), null); assert.equal(W.read({ w: ['가', 1] }), null); assert.equal(W.read(null), null); assert.deepEqual(W.read({ w: ['가', '나'] }), ['가', '나']);
  // 어떻게 돌려도(빠르기, 시간, 거꾸로) 먼저 뽑은 칸에 서고, 멈출 때까지 한 방향으로만 가고, 시작한 자리에서 이어진다
  for (let i = 0; i < 3000; i++) { const items = range(2 + D.pick(99)).map(k => ({ name: `${k}`, n: 1 + D.pick(5) })), { index, stop } = W.choose(items), dir = D.pick(2) ? 1 : -1, from = D.pick(36000) / 100, m = W.travel(from, stop, { secs: 2.6 + D.pick(70) / 10, up: [.35, .01, .001][D.pick(3)], speed: 700 + D.pick(1000), dir }); assert.equal(W.under(items, m.at(m.secs)), index); assert.ok(Math.abs(m.at(0) - from) < 1e-9 && m.secs > .8 && m.secs < 14, `${m.secs}`); let was = from; for (let t = 0; t <= m.secs; t += .05) { const now = m.at(t); assert.ok((now - was) * dir >= -1e-9); was = now; } }
  { const p = W.pegs(range(5).map(() => ({ name: '', n: 1 }))); assert.equal(p.length, 15); assert.equal(W.pegs(range(100).map(() => ({ name: '', n: 1 }))).length, 100); }
  // 칸 색마다 글자가 읽힌다(큰 굵은 글자 기준 3 이상). 이웃한 칸은 색이 다르다
  for (const k in W.THEMES) { for (const c of W.THEMES[k]) { const a = W.light(c), b = W.light(W.ink(c)); assert.ok((Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 3, `${k} ${c}`); } for (let n = 2; n <= 100; n++) range(n).forEach(i => assert.notEqual(W.color(k, i, n), W.color(k, (i + 1) % n, n), `${k} ${n} ${i}`)); }
  assert.equal(W.theme('없는 색'), 'vivid'); assert.equal(W.theme('constructor'), 'vivid');
  // 받은 이름은 글자로만 넣는다. 쪽에는 스크립트가 찾는 칸이 모두 있고, 주소를 지우는 코드가 광고 코드보다 먼저다
  for (const f of ['ladder', 'wheel', 'pinball']) {
    const js = x.readFileSync(at + 'draw.js', 'utf8') + x.readFileSync(at + f + '.js', 'utf8'), h = x.readFileSync(at + f + '.html', 'utf8'); assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(js), f);
    for (const [, id] of js.matchAll(/\$\('([a-z-]+)'\)/g)) assert.equal(h.split(` id="${id}"`).length, 2, `${f} #${id}`);
    const cut = h.indexOf("location.hash.startsWith('#s=')"); assert.ok(cut > 0 && cut < h.indexOf('adsbygoogle.js') && cut < h.indexOf('beacon.min.js'), f); }
}
console.log('뽑기 검사 통과');
