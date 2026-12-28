// 사진 편집 검사: 자르기·돌리기 좌표, 저장 크기, 모자이크, 색, 인쇄 크기. node test.js가 함께 돌린다
const assert = require('assert'), fs = require('fs'), E = require('../site/photo-edit.js');
const W = 4000, H = 3000, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), rect = (r, l, e = 1e-6) => ['x', 'y', 'w', 'h'].forEach((k, i) => near(r[k], l[i], e)), mk = o => ({ ...E.fresh(), ...o });
// 손대지 않으면 원본과 같은 픽셀 수, 같은 자리
assert.deepEqual(E.out(E.fresh(), W, H), { w: W, h: H, dpi: 0, more: false });
{ const m = E.paper(E.fresh(), W, H); assert.deepEqual(E.at(m, 0, 0), [0, 0]); assert.deepEqual(E.at(m, W, H), [W, H]); }
// 오른쪽으로 한 번 돌리면 왼쪽 위가 오른쪽 위로 간다. 네 번이면 처음, 왼쪽과 오른쪽은 서로 되돌린다
{ const s = E.turn(E.fresh()), m = E.paper(s, W, H), o = E.out(s, W, H); assert.deepEqual([o.w, o.h], [H, W]); const p = E.at(m, 0, 0); near(p[0], H); near(p[1], 0); }
for (const base of [mk({}), mk({ crop: { x: -900, y: -500, w: 700, h: 1100 }, rate: '16:9' }), mk({ flip: true, tilt: 6, crop: { x: 100, y: 0, w: 500, h: 400 } })]) {
  const four = [1, 1, 1, 1].reduce(s => E.turn(s), base); rect(E.frame(four, W, H), Object.values(E.frame(base, W, H)), 1e-6); assert.equal(four.turn, base.turn); assert.equal(four.rate, base.rate);
  const pair = E.turn(E.turn(base, 1), -1); assert.equal(pair.turn, base.turn); rect(E.frame(pair, W, H), Object.values(E.frame(base, W, H)));
  for (const up of [false, true]) { const two = E.flip(E.flip(base, up), up); assert.equal(two.turn, base.turn); assert.equal(two.flip, base.flip); near(two.tilt, base.tilt); rect(E.frame(two, W, H), Object.values(E.frame(base, W, H))); }
  // 자른 자리에 보이는 것이 돌리고 뒤집어도 같은 곳인지: 저장한 그림의 왼쪽 위가 뒤집으면 오른쪽 위로 간다
  const src = E.at(E.inv(E.paper(base, W, H)), 0, 0), f = E.flip(base, false), g = E.at(E.paper(f, W, H), ...src); near(g[0], E.out(f, W, H).w, 1.01); near(g[1], 0, 1.01);
  const t = E.turn(base), q = E.at(E.paper(t, W, H), ...src); near(q[0], E.out(t, W, H).w, 1.01); near(q[1], 0, 1.01);
}
// 기울이면 빈 귀퉁이가 없게 안쪽만 남기고, 비율은 그대로다
for (const tilt of [-45, -12.3, .5, 7, 30, 45]) for (const turn of [0, 1, 2, 3]) { const s = mk({ tilt, turn }), f = E.frame(s, W, H); assert.ok(E.inside(f, s, W, H)); assert.ok(!E.inside({ x: f.x * 1.01, y: f.y * 1.01, w: f.w * 1.01, h: f.h * 1.01 }, s, W, H), '가장 크지 않음 ' + tilt); near(f.w / f.h, turn % 2 ? H / W : W / H); }
// 자르는 네모는 끌어도 늘리고 줄여도 사진 밖으로 나가지 않고, 잠근 비율을 지킨다
{
  let seed = 7; const rnd = n => (seed = (seed * 16807) % 2147483647) / 2147483647 * n, sides = ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'];
  for (const s of [mk({}), mk({ tilt: 11 }), mk({ turn: 1, tilt: -20, flip: true })]) for (const ratio of [0, 1, 16 / 9, 3.5 / 4.5]) {
    let r = ratio ? E.most(s, W, H, ratio) : E.frame(s, W, H);
    for (let i = 0; i < 300; i++) { r = i % 3 ? E.stretch(r, sides[Math.floor(rnd(8))], rnd(1600) - 800, rnd(1600) - 800, ratio, s, W, H) : E.shift(r, rnd(3000) - 1500, rnd(3000) - 1500, s, W, H); assert.ok(E.inside(r, s, W, H)); assert.ok(r.w > 0 && r.h > 0); if (ratio) near(r.w / r.h, ratio, 1e-4); }
  }
  // 벽에 붙은 채로도 옆으로 미끄러진다
  const r = E.shift({ x: -2000, y: -1500, w: 1000, h: 1000 }, -500, 300, E.fresh(), W, H); near(r.x, -2000, .01); near(r.y, -1200, .01);
  // 왼쪽 위 손잡이를 끌면 오른쪽 아래는 그대로다
  const a = { x: -500, y: -500, w: 1000, h: 1000 }, b = E.stretch(a, 'nw', 100, 200, 0, E.fresh(), W, H); near(b.x + b.w, 500); near(b.y + b.h, 500); near(b.w, 900); near(b.h, 800);
}
// 비율과 cm. 세로 사진에서 1:1은 짧은 쪽만큼
rect(E.most(E.fresh(), W, H, 1), [-1500, -1500, 3000, 3000]); near(E.rate(mk({ rate: '16:9' }), W, H), 16 / 9); assert.equal(E.rate(E.fresh(), W, H), 0); near(E.rate(mk({ rate: 'same', turn: 1 }), W, H), 3 / 4);
{ const s = mk({ rate: 'cm', cm: [3.5, 4.5] }); s.crop = E.most(s, W, H, E.rate(s, W, H)); const o = E.out(s, W, H); assert.equal(o.h, 3000); near(o.w / o.dpi * 2.54, 3.5, .01); assert.equal(E.swap(s).cm.join(), '4.5,3.5'); assert.equal(E.swap(mk({ rate: '4:5' })).rate, '5:4'); }
// 크기: 하나만 적으면 비율대로, 둘 다 적으면 그대로, 300DPI의 3.5 × 4.5cm는 413 × 531
assert.deepEqual(E.out(mk({ size: { by: 'px', w: 800, h: null } }), W, H), { w: 800, h: 600, dpi: 0, more: false }); assert.deepEqual(E.out(mk({ size: { by: 'px', w: 500, h: 500 } }), W, H), { w: 500, h: 500, dpi: 0, more: false });
assert.deepEqual(E.out(mk({ size: { by: 'pct', p: 25 } }), W, H), { w: 1000, h: 750, dpi: 0, more: false }); assert.equal(E.out(mk({ size: { by: 'pct', p: 200 } }), W, H).more, true); assert.deepEqual(E.out(mk({ size: { by: 'cm', w: 3.5, h: 4.5, dpi: 300 } }), W, H), { w: 413, h: 531, dpi: 300, more: false });
assert.ok(E.out(mk({ size: { by: 'pct', p: 800 } }), W, H).w <= E.SIDE);
// 여러 장: 크기가 다른 사진도 같은 비율, 같은 자리. 같은 크기면 똑같이
{ const s = mk({ rate: '1:1', crop: { x: -2000, y: -1500, w: 1500, h: 1500 }, tone: { ...E.TONE, light: 10 } }), a = E.share(s, W, H, mk({ hides: [1] }), W, H); rect(a.crop, [-2000, -1500, 1500, 1500]); assert.equal(a.tone.light, 10); assert.deepEqual(a.hides, [1]); const b = E.share(s, W, H, E.fresh(), 1000, 2000); near(b.crop.w, b.crop.h); assert.ok(E.inside(b.crop, b, 1000, 2000)); near(b.crop.w, 500); const c = E.share(mk({ crop: { x: 0, y: 0, w: 2000, h: 1500 } }), W, H, E.fresh(), 800, 800); rect(c.crop, [0, 0, 400, 400]); }

// 모자이크: 칸 안은 모두 같은 색이고 원래 픽셀이 남지 않는다. 가린 자리 밖은 건드리지 않는다(그림의 일부만 넘기므로 넘긴 만큼만)
{
  const w = 96, h = 64, d = new Uint8ClampedArray(w * h * 4), put = (d, f) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set([...f(x, y), 255], (y * w + x) * 4); return d; }; put(d, (x, y) => [x * 2, y * 3, (x ^ y) & 1 ? 255 : 0]);
  const was = d.slice(), m = E.mosaic(d.slice(), w, h, { block: 16, seed: 5 }), px = (a, x, y) => [...a.subarray((y * w + x) * 4, (y * w + x) * 4 + 4)].join(); const cells = new Set(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { assert.equal(px(m, x, y), px(m, x - x % 16, y - y % 16)); cells.add(px(m, x, y)); } assert.ok(cells.size <= 24);
  // 줄무늬(글자 같은 자잘한 무늬)를 한 칸 옮겨도 결과 차이가 흔든 정도(±12)보다 작다: 무늬가 남지 않는다
  const s1 = E.mosaic(put(new Uint8ClampedArray(d.length), x => [0, 0, 0].fill(x % 4 < 2 ? 0 : 255)), w, h, { block: 16, seed: 9 }), s2 = E.mosaic(put(new Uint8ClampedArray(d.length), x => [0, 0, 0].fill(x % 4 < 2 ? 255 : 0)), w, h, { block: 16, seed: 9 }); for (let i = 0; i < s1.length; i++) assert.ok(Math.abs(s1[i] - s2[i]) <= 2);
  // 씨앗이 다르면 칸 색이 달라 그대로 견줄 수 없고, 같으면 미리보기와 저장이 같다
  assert.notDeepEqual(E.mosaic(was.slice(), w, h, { block: 16, seed: 6 }), m); assert.deepEqual(E.mosaic(was.slice(), w, h, { block: 16, seed: 5 }), m);
  const soft = E.mosaic(was.slice(), w, h, { block: 16, seed: 5, soft: true }); let jump = 0; for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) jump = Math.max(jump, Math.abs(soft[(y * w + x) * 4 + 2] - soft[(y * w + x - 1) * 4 + 2])); assert.ok(jump < 12, '흐림에 자잘한 무늬가 남음 ' + jump);
  // 칸을 원본 자리에 맞춘 붓: 자른 자리(ox)가 달라도 같은 칸은 같은 자리에서 끊긴다
  const part = E.mosaic(was.slice(0, w * 32 * 4), w, 32, { block: 16, ox: 8, oy: 0, seed: 5 }); assert.equal(px(part, 0, 0), px(part, 7, 0)); assert.notEqual(px(part, 7, 0), px(part, 8, 0));
  // 투명한 곳의 검은 값이 섞여 들지 않는다
  const half = put(new Uint8ClampedArray(d.length), () => [200, 100, 50]); for (let i = 0; i < half.length; i += 8) half.set([0, 0, 0, 0], i); const q = E.mosaic(half, w, h, { block: 16, seed: 1 }); assert.ok(Math.abs(q[0] - 200) <= 13 && Math.abs(q[3] - 128) <= 1);
}
// 기본 세기: 얼굴만 한 네모는 여섯 칸 안팎, 작은 글자 줄은 한 칸보다 낮다
assert.ok(900 / E.block({ power: 1, w: 900, h: 900 }, W, H) <= 6.01); assert.ok(E.block({ power: 1, w: 800, h: 80 }, W, H) >= 80);

// 색: 0이면 그대로, 밝게 하면 밝아지고 검정과 흰색은 남는다. 채도 -100은 회색
{
  const one = (c, t) => [...E.tone(new Uint8ClampedArray([...c, 255]), 1, 1, { ...E.TONE, ...t })].slice(0, 3); assert.deepEqual(one([12, 130, 240], {}), [12, 130, 240]); assert.ok(one([100, 100, 100], { light: 40 })[0] > 120); assert.deepEqual(one([0, 0, 0], { light: 100 }), [0, 0, 0]); assert.deepEqual(one([255, 255, 255], { light: -100 }), [255, 255, 255]);
  const g = one([200, 40, 90], { sat: -100 }); assert.ok(g[0] === g[1] && g[1] === g[2]); const w = one([128, 128, 128], { warm: 100 }); assert.ok(w[0] > 128 && w[2] < 128); assert.ok(one([50, 50, 50], { contrast: 50 })[0] < 50 && one([200, 200, 200], { contrast: 50 })[0] > 200);
  // 선명도: 평평한 곳은 그대로, 경계만 세진다. 줄마다 나눠 해도(위아래를 넉넉히 겹쳐) 한꺼번에 한 것과 같다
  const W2 = 40, H2 = 60, pic = () => { const d = new Uint8ClampedArray(W2 * H2 * 4); for (let i = 0; i < W2 * H2; i++) { const x = i % W2, y = Math.floor(i / W2), v = x < 20 ? 90 : 160 + (y % 7) * 3; d.set([v, v, v, 255], i * 4); } return d; }, t = { ...E.TONE, sharp: 80 }, all = E.tone(pic(), W2, H2, t, 2); assert.equal(all[(30 * W2 + 5) * 4], 90); assert.ok(all[(30 * W2 + 19) * 4] < 90);
  const cut = pic().slice(27 * W2 * 4, 60 * W2 * 4), low = E.tone(cut, W2, 33, t, 2); for (let y = 30; y < 60; y++) for (let x = 0; x < W2; x++) assert.equal(low[((y - 27) * W2 + x) * 4], all[(y * W2 + x) * 4]);
  // 자동: 어두운 사진은 밝게, 고른 사진은 거의 그대로
  const flat = (a, b) => { const d = new Uint8ClampedArray(4000); for (let i = 0; i < 1000; i++) { const v = a + (b - a) * i / 999; d.set([v, v, v, 255], i * 4); } return d; }; assert.ok(E.auto(flat(0, 90)).light > 30); assert.ok(E.auto(flat(0, 90)).contrast > 20); assert.equal(E.auto(flat(0, 255)).light, 0); assert.equal(E.auto(flat(0, 255)).contrast, 0); assert.ok(E.auto(flat(170, 255)).light < 0); assert.ok(E.plain(E.auto(new Uint8ClampedArray(8))));
  assert.equal(new Set(E.LOOKS.map(l => l[0])).size, 8); for (const [, , t] of E.LOOKS) if (t) Object.keys(t).forEach(k => assert.ok(k in E.TONE));
}
// 그린 것: 돌린 사진에 넣어도 화면에서는 바로 서고, 귀퉁이를 끌면 맞은편은 그대로다
for (const s of [mk({}), mk({ turn: 1 }), mk({ turn: 3, flip: true, tilt: 9 })]) {
  const up = E.mul(E.line(s), E.stand(s)); [1, 0, 0, 1].forEach((v, i) => near(up[i], v)); const b = E.spanBox([100, 200], [500, 900], E.stand(s)), c = E.corners(b); assert.ok(c.some(p => Math.hypot(p[0] - 100, p[1] - 200) < 1e-6) && c.some(p => Math.hypot(p[0] - 500, p[1] - 900) < 1e-6));
  assert.ok(E.hit(b, [300, 550])); assert.ok(!E.hit(b, [300, -2000])); for (let i = 0; i < 4; i++) { const o = c[(i + 2) % 4], t = [c[i][0] + (c[i][0] - o[0]) * .3, c[i][1] + (c[i][1] - o[1]) * .3], n = E.corner(b, i, t), d = E.corners(n); near(d[(i + 2) % 4][0], o[0]); near(d[(i + 2) % 4][1], o[1]); near(d[i][0], t[0]); near(d[i][1], t[1]); }
}
assert.ok(E.hit({ at: [[0, 0], [100, 0]], width: 10 }, [50, 4])); assert.ok(!E.hit({ at: [[0, 0], [100, 0]], width: 10 }, [50, 9])); { const a = E.around({ at: [[10, 10], [50, 30]], width: 20 }); assert.deepEqual([a.x, a.y, a.X, a.Y], [0, 0, 60, 40]); }
{ const p = E.arrow([0, 0], [100, 0], 6); assert.equal(p.length, 7); assert.deepEqual(p[3], [100, 0]); const s = E.arrow([0, 0], [5, 0], 30); assert.ok(s.every(q => q[0] >= -1 && q[0] <= 5.01)); }
// 인쇄 크기를 적어도 그림 자료는 그대로다
{ const crc = require('../site/papers.js').crc32, png = fs.readFileSync(__dirname + '/../site/icon-192.png'), o = E.pngDpi(new Uint8Array(png), 300, crc), v = new DataView(o.buffer); assert.equal(o.length, png.length + 21); assert.equal(v.getUint32(41), 11811); assert.equal(v.getUint32(50), crc(o.subarray(37, 50))); assert.deepEqual([...o.subarray(54)], [...png.subarray(33)]);
  const j = E.jpgDpi(new Uint8Array([255, 0xd8, 255, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 255, 0xd9]), 300); assert.deepEqual([...j.subarray(13, 18)], [1, 1, 44, 1, 44]); assert.equal(E.jpgDpi(new Uint8Array([255, 0xd8, 255, 0xdb]), 300).length, 22); }
// 글꼴 이름과 글꼴 주소가 어긋나지 않는지
{ const ui = fs.readFileSync(__dirname + '/../site/photo-edit-ui.js', 'utf8'), url = ui.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^']+/)[0], names = [...ui.match(/FONTS = \{.*\}/)[0].matchAll(/\["?'?'?([A-Za-z ]+)/g)].map(m => m[1].trim()).filter(n => !n.startsWith('Pretendard')); assert.equal(names.length, 6); names.forEach(n => assert.ok(url.includes('family=' + n.replace(/ /g, '+')), n)); assert.ok(!/innerHTML/.test(ui)); }
console.log('사진 편집 검사 통과');
