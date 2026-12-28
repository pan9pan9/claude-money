// 색상코드: 알려진 값, 왕복, 사진의 주된 색, 이름 자료
const assert = require('assert'), M = require('../site/color-code.js'), N = require('../site/color-names.js');
const near = (a, b, d, say) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= d, `${say}: ${a} ≠ ${b}`));
// 널리 알려진 값. 토마토 rgb(255, 99, 71) = hsl(9.13, 100%, 63.9%), CSS Color 4의 OKLCH 보기, 순색의 CMYK
assert.equal(M.read('#FF6347'), '#ff6347'); assert.equal(M.write('rgb', '#ff6347'), '255, 99, 71'); assert.equal(M.write('rgb', '#ff6347', true), 'rgb(255, 99, 71)'); assert.equal(M.write('oklch', '#ff0000', true), 'oklch(62.8% 0.258 29.2)'); assert.equal(M.write('cmyk', '#ff0000', true), '0, 100, 100, 0');
near(M.toHsl([255, 99, 71]), [9.13, 1, .639], .01, 'HSL'); near(M.toHsv([255, 99, 71]), [9.13, .7216, 1], .01, 'HSV'); near(M.toCmyk([255, 99, 71]), [0, .6118, .7216, 0], .001, 'CMYK');
near(M.toLch([255, 0, 0]), [.62796, .25768, 29.234], .001, 'OKLCH 빨강'); near(M.toLch([0, 128, 0]), [.51975, .17686, 142.495], .001, 'OKLCH 초록'); near(M.toLch([0, 0, 255]), [.45201, .31321, 264.052], .001, 'OKLCH 파랑'); near(M.toLch([255, 255, 255]), [1, 0, 0], .001, 'OKLCH 흰색');
for (const [h, t] of [['#ff0000', '0, 100, 100, 0'], ['#00ff00', '100, 0, 100, 0'], ['#0000ff', '100, 100, 0, 0'], ['#000000', '0, 0, 0, 100'], ['#ffffff', '0, 0, 0, 0']]) assert.equal(M.write('cmyk', h), t);
assert.equal(M.write('hsl', '#ff0000'), '0, 100%, 50%'); assert.equal(M.write('hsl', '#808080'), '0, 0%, 50%'); assert.equal(M.write('hsv', '#000080'), '240, 100%, 50%'); assert.equal(M.write('oklch', '#000000'), '0% 0 0');
// 왕복: 여러 색에서 쓴 코드를 되읽으면 같은 색(CMYK는 정수라 ±2까지)
let n = 0; for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 17) for (let b = 0; b < 256; b += 15) { const h = M.hex(r, g, b); for (const k of ['hex', 'rgb', 'hsl', 'hsv', 'oklch']) { assert.equal(M.read(M.write(k, h, true), k === 'hsv' ? k : ''), h); assert.equal(M.read(M.write(k, h), k), h, `${k} ${h} ${M.write(k, h)}`); } near(M.rgb(M.read(M.write('cmyk', h), 'cmyk')), [r, g, b], 2.6, 'CMYK 왕복 ' + h); n++; } assert.ok(n > 5000);
// 사람이 쓰는 여러 모양
for (const [t, k, h] of [['1c2742', 'hex', '#1c2742'], ['#abc', '', '#aabbcc'], ['#1c2742ff', '', '#1c2742'], ['28,39,66', '', '#1c2742'], ['28 39 66', 'rgb', '#1c2742'], ['rgb(28 39 66 / 50%)', '', '#1c2742'], ['rgba(28, 39, 66, .5)', 'rgb', '#1c2742'], ['100%, 0%, 0%', 'rgb', '#ff0000'], ['9, 100, 64', 'hsl', '#ff6347'], ['240°, 100%, 50%', 'hsv', '#000080'], ['hsb(240, 100%, 50%)', '', '#000080'], ['hsl(-120deg 100% 50%)', '', '#0000ff'], ['0 100 100 0', 'cmyk', '#ff0000'], ['cmyk(0%, 100%, 100%, 0%)', 'hex', '#ff0000'], ['rgb(255, 99, 71);', 'hsl', '#ff6347'], ['.628 .2577 29.23', 'oklch', '#ff0000'], ['000', 'hex', '#000000']]) assert.equal(M.read(t, k), h, t);
for (const [t, k] of [['', ''], ['안녕', ''], ['300, 1, 2', 'rgb'], ['1, 2', 'rgb'], ['10, 120%, 50%', 'hsl'], ['1 2 3', 'cmyk'], ['#12345', ''], ['12345', 'hex'], ['010-1234-5678', ''], ['1,2,3,4', 'rgb']]) assert.equal(M.read(t, k), null, t);
// 화면에 없는 색은 색깔과 밝기를 지키며 옅어진다
{ const h = M.fromLch([.7, .4, 150]), [L, , a] = M.toLch(M.rgb(h)); assert.ok(Math.abs(L - .7) < .01 && Math.abs(a - 150) < 2, h); }
// 사진의 주된 색: 납작한 그림은 코드가 정확히, 투명한 곳은 빼고, 잡음이 있어도 셋
const paint = list => { const d = []; for (const [c, k] of list) for (let i = 0; i < k; i++) d.push(...c); return d; };
{ const m = M.main(paint([[[28, 39, 66, 255], 600], [[255, 122, 46, 255], 300], [[255, 255, 255, 255], 100], [[1, 200, 3, 0], 900]])); assert.deepEqual(m.map(x => x.hex), ['#1c2742', '#ff7a2e', '#ffffff']); near(m.map(x => x.share), [.6, .3, .1], 1e-9, '몫'); }
{ let s = 7; const rnd = () => (s = s * 16807 % 2147483647) % 13 - 6, d = []; for (const [c, k] of [[[200, 40, 50], 5000], [[60, 120, 200], 3000], [[240, 230, 210], 2000]]) for (let i = 0; i < k; i++) d.push(...c.map(v => v + rnd()), 255); const m = M.main(d); assert.equal(m.length, 3, JSON.stringify(m)); near(M.rgb(m[0].hex), [200, 40, 50], 3, '잡음 섞인 빨강'); }
assert.deepEqual(M.main(paint([[[9, 9, 9, 0], 10]])), []); assert.deepEqual(M.main(paint([[[9, 9, 9, 255], 10]])), [{ hex: '#090909', share: 1 }]);
// 밝기 단계는 열두 칸이 점점 어두워지고 고른 색이 그대로 들어 있다
for (const h of ['#ff6347', '#000000', '#ffffff', '#ffff00', '#1c2742', '#808080']) { const l = M.ramp(h); assert.equal(l.length, 12); assert.ok(l.includes(h), h); const y = l.map(c => M.toLch(M.rgb(c))[0]); assert.ok(y.every((v, i) => !i || v < y[i - 1]), h + l); }
assert.deepEqual(M.match('#808080'), []); assert.deepEqual(M.match('#ff6347').map(g => g.list.length), [3, 2, 3]); assert.ok(M.match('#ff6347').every(g => g.list.includes('#ff6347')));
// 읽히는지: 검정과 흰색 21, #767676은 흰 바탕에서 4.54. 고쳐 준 색은 정말 넘는다
assert.equal(M.contrast('#000000', '#ffffff'), 21); assert.equal(M.contrast('#767676', '#ffffff').toFixed(2), '4.54'); assert.equal(M.contrast('#777777', '#ffffff').toFixed(2), '4.48');
for (const a of ['#ff6347', '#ffff00', '#c8c8c8', '#4fbade', '#ffffff']) for (const b of ['#ffffff', '#000000', '#808080', '#1c2742']) { const c = M.readable(a, b); assert.ok(c && M.contrast(c, b) >= 4.5, a + b + c); }
// 이름: 표준색 131개(새로 42 + 바뀐 것 59 + 그대로 30), 웹 색 이름 148개에서 grey로도 쓰는 7개를 뺀 141개
assert.equal(N.ks.length, 131); assert.equal(new Set(N.ks.map(k => k[0])).size, 131); assert.equal(N.web.length, 141); assert.equal(new Set(N.web.map(k => k[0])).size, 141);
const ks = Object.fromEntries(N.ks.map(k => [k[0], k])), web = Object.fromEntries(N.web.map(k => [k[0], k[2]])); assert.deepEqual([web.navy, web.tomato, web.skyblue, web.rebeccapurple], ['#000080', '#ff6347', '#87ceeb', '#663399']);
// 무채색의 밝기는 ASTM D1535: N5의 반사율은 19.77%, 화면 색으로 121
assert.equal(ks['회색'][2], '#797979'); assert.equal(ks['남색'][1], '5PB 2/6'); assert.ok(ks['황토색']); { const [r, g, b] = M.rgb(ks['하늘색'][2]); assert.ok(b > g && g > r); }
assert.ok(M.all().every(b => /^#[0-9a-f]{6}$/.test(b.hex) && M.GROUPS[b.group]));
assert.deepEqual(M.find('남색').slice(0, 2).map(b => b.hex), [ks['남색'][2], '#000080']); for (const w of ['네이비', '핑크', '버건디', '민트', 'navy', '하늘색', '아이보리', '살구', '카키', '베이비 핑크', '오렌지', '실버']) assert.ok(M.find(w).length, w); assert.deepEqual(M.find('없는이름'), []);
assert.deepEqual(['네이비', 'Navy', '남색', '감색', '없음', ''].map(M.named), ['#000080', '#000080', ks['남색'][2], ks['감색(과일)'][2], null, null]);
assert.equal(M.near('#000080').name, '남색'); assert.ok(M.near('#000080').same); assert.ok(!M.near('#010183').same);
assert.equal(M.OFTEN.filter(n => !M.all().some(b => b.more === n || b.from === 'ks' && b.name === n)).length, 0); for (const h of ['#12ab34', '#3a7bd5', '#e8590c']) { const n = M.near(h); assert.ok(n.from === 'ks' || M.OFTEN.includes(n.more), n.name); }
console.log('색상코드 검사 통과');
