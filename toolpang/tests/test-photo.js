// 사진 용량 줄이기의 셈 검사: node tests/test-photo.js
const assert = require('assert'), { SHAPE, frame, fit, parts, clean, dpi } = require('../site/photo.js');
// 자르는 네모는 비율을 지키고 사진 밖으로 나가지 않는다
for (const [W, H] of [[4000, 3000], [3000, 4000], [500, 500], [6000, 400]]) for (const r of [3.5 / 4.5, 3 / 4, 1, 16 / 9, W / H]) for (const z of [1, 1.7, 6]) for (const [x, y] of [[.5, .5], [0, 0], [1, 1], [-3, 9]]) {
  const b = frame(W, H, r, z, x, y); assert.ok(Math.abs(b.w / b.h - r) < 1e-9 * r + 1e-9); assert.ok(b.x > -1e-6 && b.y > -1e-6 && b.x + b.w < W + 1e-6 && b.y + b.h < H + 1e-6, [W, H, r, z, x, y].join());
}
assert.strictEqual(Math.round(SHAPE.pass.w / SHAPE.pass.r), 531, '여권 413×531'); assert.strictEqual(SHAPE.half.w / SHAPE.half.r, 472); assert.strictEqual(Math.round(SHAPE.id.w / (SHAPE.id.cm / 2.54)), 300, '300DPI');
// 작은 견본 JPG: 머리말, 위치 정보, 색 정보, 메모, 사진, 그리고 뒤에 붙은 다른 사진
const seg = (m, ...d) => [255, m, d.length + 2 >> 8, d.length + 2 & 255, ...d], text = s => [...s].map(c => c.charCodeAt(0)), exif = n => seg(0xe1, ...text('Exif'), 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, n, 0, 0, 0, 0, 0, 0), jfif = seg(0xe0, ...text('JFIF'), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0), icc = seg(0xe2, ...text('ICC_PROFILE'), 0, 1, 1), mpf = seg(0xe2, ...text('MPF'), 0, 9), scan = [...seg(0xda, 1, 2), 7, 255, 0, 8, 255, 0xd3, 9], end = [255, 0xd9], jpg = (...a) => Uint8Array.from([255, 0xd8, ...a.flat()]);
assert.deepStrictEqual([...clean(jpg(jfif, exif(1), icc, mpf, seg(0xfe, 1, 2), seg(0xdb, 5), scan, end, [255, 0xd8, 1, 2, 3]))], [...jpg(jfif, icc, seg(0xdb, 5), scan, end)]);
assert.strictEqual(clean(jpg(exif(6), scan, end)), null, '눕혀 찍은 사진은 다시 그린다'); for (const b of [jpg(jfif, scan), jpg(jfif), Uint8Array.from([1, 2, 3]), jpg([255, 0xe1, 255, 255, 1])]) assert.strictEqual(clean(b), null, '깨진 파일');
{ const a = dpi(jpg(jfif, scan, end), 300), b = dpi(jpg(scan, end), 300); assert.deepStrictEqual([...a.slice(13, 18)], [1, 1, 44, 1, 44]); assert.deepStrictEqual([...b.slice(13, 18)], [1, 1, 44, 1, 44]); assert.strictEqual(parts(b)[0].z, 20); assert.strictEqual(a.length, jpg(jfif, scan, end).length); }
// 어떤 사진이든 정한 용량을 넘지 않고, 너무 작게 줄이지도 않는다
(async () => {
  for (const per of [.02, .15, .6, 2]) for (const limit of [20e3, 50e3, 200e3, 1e6]) { let n = 0; const r = await fit(async (w, q) => { n++; return { w, q, size: Math.round(w * w * .75 * per * (.1 + q * q)) }; }, 4000, .75, limit); assert.ok(r.size <= limit, `${per} ${limit}: ${r.size}`); assert.ok(r.size > limit * .8 || r.w > 1500 && r.q >= .95, `${per} ${limit}: ${r.size} ${r.w}`); assert.ok(n < 40, '너무 여러 번 ' + n); }
  const r = await fit(async (w, q) => ({ w, size: w * 1000 * q }), 413, 1, 200e3, true); assert.strictEqual(r.w, 413); assert.ok(r.size <= 200e3);
  console.log('사진 용량 계산 통과');
})();
