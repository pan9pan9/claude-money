// 배경 지우기의 계산 검사: node test-cut.js
const assert = require('assert'), M = require('./site/matte.js');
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
console.log('배경 지우기 계산 통과');
