// 사진 용량 줄이기의 셈 검사: node tests/test-photo.js
const assert = require('assert'), { SHAPE, frame, fit, slim, holes, parts, clean, bare, dpi } = require('../site/photo.js');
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
// 원본을 그대로 줄 때: PNG, WebP, AVIF에서 찍은 곳 같은 정보만 빠지고 그림은 한 바이트도 바뀌지 않는다
{ const L = require('../site/label.js'), be = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255], le = n => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24], chunk = (t, d) => [...be(d.length), ...text(t), ...d, ...be(L.crc32([...text(t), ...d]))], sig = [137, 80, 78, 71, 13, 10, 26, 10], has = (b, s) => Buffer.from(b).includes(s);
  const png = (...more) => Uint8Array.from([...sig, ...chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]), ...more.flat(), ...chunk('IDAT', [1, 2, 3]), ...chunk('IEND', [])]); assert.deepStrictEqual([...bare(png(chunk('eXIf', text('SEOUL')), chunk('tEXt', text('Author'))))], [...png()]); assert.strictEqual(bare(png().slice(0, -6)), null, '잘린 PNG');
  const riff = (t, d) => [...text(t), ...le(d.length), ...d, ...d.length % 2 ? [0] : []], webp = (flag, ...c) => { const d = [...text('WEBP'), ...riff('VP8X', [flag, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ...c.flat()]; return Uint8Array.from([...text('RIFF'), ...le(d.length), ...d]); }, pic = riff('VP8L', [9, 8, 7]);
  assert.deepStrictEqual([...bare(webp(0x10 | 12, pic, riff('EXIF', text('SEOUL')), riff('XMP ', text('phone'))))], [...webp(0x10, pic)], '투명 표시는 남고 정보 표시는 꺼진다');
  const box = (t, ...d) => { const b = d.flat(); return [...be(b.length + 8), ...text(t), ...b]; }, infe = (id, t) => box('infe', [2, 0, 0, 0, 0, id, 0, 0], text(t), [0]), avif = (secret, v = 0) => { const make = at => [...box('ftyp', text('avif'), [0, 0, 0, 0]), ...box('meta', [0, 0, 0, 0], box('iinf', [0, 0, 0, 0, 0, 2], infe(1, 'av01'), infe(2, 'Exif')), box('iloc', [v, 0, 0, 0, 0x44, 0, 0, 2], [[1, at, 4], [2, at + 4, secret.length]].flatMap(([id, a, n]) => [0, id, ...v ? [0, 0] : [], 0, 0, 0, 1, ...be(a), ...be(n)]))), ...box('mdat', [1, 2, 3, 4], secret)]; return Uint8Array.from(make(make(0).length - secret.length - 4)); };
  for (const v of [0, 1]) { const a = avif(text('SEOUL'), v), o = bare(a); assert.ok(has(a, 'SEOUL') && !has(o, 'SEOUL')); assert.deepStrictEqual([...o], [...avif([0, 0, 0, 0, 0], v)], '정보만 0으로'); } assert.strictEqual(bare(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9])), null);
  assert.ok(holes([1, 1, 1, 255, 1, 1, 1, 128]) && !holes([1, 1, 1, 255, 1, 1, 1, 254])); }
// 어떤 사진이든 정한 용량을 넘지 않고, 너무 작게 줄이지도 않는다
(async () => {
  for (const per of [.02, .15, .6, 2]) for (const limit of [20e3, 50e3, 200e3, 1e6]) { let n = 0; const r = await fit(async (w, q) => { n++; return { w, q, size: Math.round(w * w * .75 * per * (.1 + q * q)) }; }, 4000, .75, limit); assert.ok(r.size <= limit, `${per} ${limit}: ${r.size}`); assert.ok(r.size > limit * .8 || r.w > 1500 && r.q >= .95, `${per} ${limit}: ${r.size} ${r.w}`); assert.ok(n < 40, '너무 여러 번 ' + n); }
  const r = await fit(async (w, q) => ({ w, size: w * 1000 * q }), 413, 1, 200e3, true); assert.strictEqual(r.w, 413); assert.ok(r.size <= 200e3);
  // 줄인 사진이 원본보다 커지지 않는다. 작아지지 않으면 null(원본 그대로)
  const maker = per => async (w, q) => ({ w, q, size: Math.round(w * w * .75 * per * (.1 + q * q)) });
  assert.strictEqual(await slim(maker(.15), 800, .75, { size: 13e3, max: 200e3, raw: true }), null, 'AVIF 13KB는 JPG로 바꾸면 커진다');
  { const r = await slim(maker(.1), 1200, .75, { size: 130e3, max: 200e3, raw: true }); assert.ok(r.size <= 130e3 * .95 && r.w === 1200 && r.q >= .85); }
  { const r = await slim(maker(.05), 4000, .75, { size: 4e5, max: 1e6, raw: true, redo: true }); assert.ok(r.size < 4e5 && r.w === 4000, 'HEIC와 눕혀 찍은 JPG도 원본보다 작게'); }
  { const r = await slim(maker(.15), 1600, .75, { size: 12e3, max: 300e3, raw: true, redo: true }); assert.ok(r.w === 1600 && r.q === .85 && r.size <= 300e3, '더 작게 못 만들면 픽셀을 줄이지 않는다'); }
  { const r = await slim(maker(.15), 4000, .75, { size: 3e6, max: 200e3, raw: true }); assert.ok(r.size <= 200e3); }
  { const r = await slim(maker(.15), 800, .75, { size: 13e3, max: 200e3 }); assert.ok(r.w === 800 && r.q === .85 && r.size <= 200e3, '잘랐으면 원본을 줄 수 없으니 화질을 지킨다'); }
  { const r = await slim(maker(.9), 800, .75, { size: 13e3, max: 200e3 }); assert.ok(r.size <= 200e3); }
  console.log('사진 용량 계산 통과');
})();
