// 배경 지우기의 계산 검사: node tests/test-cut.js
const assert = require('assert'), M = require('../site/matte.js');
const near = (a, b, d, say) => assert.ok(Math.abs(a - b) <= d, `${say || ''} ${a} ≠ ${b}`);
// 평균: 고른 값은 그대로이고 가장자리도 어두워지지 않는다
for (const v of M.blur(new Float32Array(35).fill(.7), 7, 5, 3)) near(v, .7, 1e-6);
{ const b = M.blur(Float32Array.from([0, 0, 0, 1, 0, 0, 0]), 7, 1, 1); near(b[2], 1 / 3, 1e-6); near(b[0], 0, 1e-6); near(b[3], 1 / 3, 1e-6); }
near(M.level(0), 0, 0); near(M.level(1), 1, 0); near(M.level(.05), 0, 0, '옅은 얼룩'); assert.ok(M.level(.5) > .4 && M.level(.5) < .6);
assert.deepStrictEqual(M.bounds(Float32Array.from([0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0]), 4, 3), { x: .25, y: 1 / 3, w: .5, h: 1 / 3 }); assert.strictEqual(M.bounds(new Float32Array(9), 3, 3), null);
assert.deepStrictEqual(M.grow({ x: .05, y: .5, w: .9, h: .5 }, .1), { x: 0, y: .4, w: 1, h: .6 });
// 빨간 원, 파란 바탕, 귀퉁이에 티끌. 마스크 가장자리는 흐릿하게 준다
{ const n = 128, rgb = new Float32Array(n * n * 3), raw = new Float32Array(n * n), W = 400, H = 300, px = new Uint8ClampedArray(W * H * 4), inside = (x, y, w, h) => Math.hypot((x + .5) / w - .5, (y + .5) / h - .5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = inside(x, y, n, n), i = y * n + x, t = Math.min(1, Math.max(0, (.3 - d) / .03 + .5)); rgb.set([.9 * t + .1 * (1 - t), .1, .1 * t + .9 * (1 - t)], i * 3); raw[i] = t; }
  raw[5 * n + 5] = raw[5 * n + 6] = .9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = Math.min(1, Math.max(0, (.3 - inside(x, y, W, H)) / .03 + .5)); px.set([255 * (.9 * t + .1 * (1 - t)), 26, 255 * (.1 * t + .9 * (1 - t)), 255], (y * W + x) * 4); }
  const s = M.small(rgb, raw, n, n), was = px.slice(), m = M.full(px, W, H, s), at = (x, y) => y * W + x;
  assert.strictEqual(s.alpha[5 * n + 5], 0, '티끌이 남음'); assert.strictEqual(m[at(200, 150)], 255); assert.strictEqual(m[at(5, 5)], 0); assert.strictEqual(m[at(395, 295)], 0);
  assert.deepStrictEqual([...px.slice(at(200, 150) * 4, at(200, 150) * 4 + 4)], [...was.slice(at(200, 150) * 4, at(200, 150) * 4 + 4)], '안쪽 색은 그대로');
  // 반쯤 비치는 가장자리에서 파란 물이 빠진다
  let edge = 0; for (let x = 200; x < W; x++) { const a = m[at(x, 150)]; if (a > 70 && a < 190) { edge++; assert.ok(px[at(x, 150) * 4 + 2] < was[at(x, 150) * 4 + 2] - 20, '파란 물 ' + x); assert.ok(px[at(x, 150) * 4] > 170, '빨강 ' + px[at(x, 150) * 4]); } } assert.ok(edge > 2, '가장자리 ' + edge);
  // 사진의 일부만 본 재료는 그 자리에만 들어간다
  const p2 = was.slice(), m2 = M.full(p2, W, H, s, { x: .5, y: .5, w: .5, h: .5 }); assert.strictEqual(m2[at(300, 225)], 255); assert.strictEqual(m2[at(100, 75)], 0); assert.strictEqual(m2[at(200, 150)], 0);
}
// 테두리 다듬기: 반지름 40인 동그라미를 3픽셀 깎으면 37, 넓히면 43. 부드럽게 하면 자리는 그대로이고 띠만 넓어진다
{ const n = 120, disc = () => { const p = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) p[(y * n + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, 40.5 - Math.hypot(x - 59.5, y - 59.5))); return p; }, reach = p => { let s = 0; for (let x = 60; x < n; x++) s += p[(60 * n + x) * 4 + 3] / 255; return s; }, band = p => { let k = 0; for (let x = 60; x < n; x++) { const v = p[(60 * n + x) * 4 + 3]; if (v > 8 && v < 247) k++; } return k; };
  near(reach(M.trim(disc(), n, n, 3, 0)), 37, 1, '깎기'); near(reach(M.trim(disc(), n, n, -3, 0)), 43, 1.2, '넓히기'); const s = M.trim(disc(), n, n, 0, 4); near(reach(s), 40, 1, '부드럽게'); assert.ok(band(s) >= 5, '띠 ' + band(s)); assert.ok(band(M.trim(disc(), n, n, 3, 0)) <= 3);
  const full = new Uint8ClampedArray(n * n * 4).fill(255); M.trim(full, n, n, 4, 0); assert.ok(full.every(v => v === 255), '사진 끝에서 잘린 곳은 깎지 않는다'); }
// 흐린 배경에 앞의 색이 번지지 않는다
{ const w = 60, h = 40, p = new Uint8ClampedArray(w * h * 4).fill(255), a = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, on = x > 20 && x < 40 && y > 10; a[i] = on ? 1 : 0; p.set(on ? [255, 0, 0] : [20, 90, 200], i * 4); } const o = M.haze(p, a, w, h, 6); for (let i = 0; i < w * h; i++) { near(o[i * 4], 20, 3, '빨강 ' + i); near(o[i * 4 + 2], 200, 3); } }
// 고른 모양에 앉히기
{ const at = (b, W, H, how) => { const r = M.place(b, W, H, how), k = { square: 1, id: 3.5 / 4.5 }[how]; if (k) near(r.w / r.h, k, 1e-6, how); return r; };
  let r = at({ x: .4, y: .4, w: .2, h: .2 }, 1000, 1000, 'square'); near(r.x + r.w / 2, 500, 1e-6); near(r.y + r.h / 2, 500, 1e-6); assert.ok(r.w > 200 && r.w < 250);
  r = at({ x: .2, y: .2, w: .6, h: .8 }, 1000, 1000, 'id'); near(r.y + r.h, 1000, 1e-6, '몸은 바닥에'); assert.ok(r.y < 200 && r.x <= 200 && r.x + r.w >= 800);
  r = at({ x: 0, y: .3, w: 1, h: .7 }, 900, 1600, 'id'); near(r.x, 0, 1e-6); near(r.w, 900, 1e-6, '양옆이 잘린 몸'); near(r.y + r.h, 1600, 1e-6);
  r = at({ x: 0, y: .1, w: 1, h: .9 }, 900, 2000, 'id'); assert.ok(r.y < 200 && r.y + r.h < 2000, '키가 크면 머리를 남긴다'); assert.deepStrictEqual(M.place(null, 10, 20, 'id'), { x: 0, y: 0, w: 10, h: 20 }); }
console.log('배경 지우기 계산 통과');
