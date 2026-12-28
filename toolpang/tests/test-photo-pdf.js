// 사진 PDF 변환 검사: 사진 파일 읽기, 쪽에 놓기, 용량 맞추기, PDF 쓰기. 그려진 모습은 크롬 시험(skills/ui-check.mjs)에서 본다
const assert = require('assert/strict'), zlib = require('zlib'), C = require('../site/photo-pdf.js'), bytes = (...l) => new Uint8Array(Buffer.concat(l.map(x => Buffer.from(typeof x === 'string' ? Buffer.from(x, 'latin1') : x)))), n16 = n => [n >> 8 & 255, n & 255], n32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255];
let seed = 11; const any = n => (seed = (seed * 48271) % 2147483647) % n;
const seg = (m, d) => bytes([255, m], n16(d.length + 2), d), tag = (t, k, n, v) => [...n16(t), ...n16(k), ...n32(n), ...v];
const exif = (turn, day) => bytes('Exif\0\0MM\0*', n32(8), n16(2), tag(0x112, 3, 1, [...n16(turn), 0, 0]), tag(0x8769, 4, 1, n32(38)), n32(0), n16(1), tag(0x9003, 2, 20, n32(56)), n32(0), day + '\0', 'GPS 37.5');
const icc = bytes(new Uint8Array(16), 'RGB ', new Uint8Array(16), 'acsp', new Uint8Array(160)), frame = (w, h, n = 3, sof = 0xc0, bits = 8) => seg(sof, bytes([bits], n16(h), n16(w), [n], new Uint8Array(n * 3))), scan = bytes(seg(0xda, new Uint8Array(10)), [1, 2, 255, 0, 3, 255, 0xd3, 4, 255, 0, 9]);
// JPG: 붙은 정보와 뒤에 붙은 동영상은 빼고, 그림은 한 바이트도 바꾸지 않는다
{
  const jfif = seg(0xe0, bytes('JFIF\0', [1, 1, 0, 0, 1, 0, 1, 0, 0])), dqt = seg(0xdb, new Uint8Array(65)), f = frame(4000, 3000), adobe = seg(0xee, bytes('Adobe', new Uint8Array(7)));
  const b = bytes([255, 0xd8], jfif, seg(0xe1, exif(6, '2024:05:06 07:08:09')), seg(0xe1, 'http://ns.adobe.com/xap'), seg(0xe2, bytes('ICC_PROFILE\0', [2, 2], icc.subarray(100))), seg(0xe2, bytes('ICC_PROFILE\0', [1, 2], icc.subarray(0, 100))), seg(0xfe, 'memo'), adobe, dqt, f, scan, scan, [255, 0xd9], 'ftypmp42', new Uint8Array(500)), j = C.jpeg(b);
  assert.deepEqual([j.w, j.h, j.n, j.turn, j.taken, j.end, j.ok], [4000, 3000, 3, 6, '2024:05:06 07:08:09', true, true]); assert.deepEqual(Buffer.from(j.icc), Buffer.from(icc));
  const kept = Buffer.concat(j.keep.map(([a, z]) => Buffer.from(b.subarray(a, z)))); assert.deepEqual(kept, Buffer.from(bytes([255, 0xd8], jfif, adobe, dqt, f, scan, scan, [255, 0xd9]))); assert.equal(j.size, kept.length); assert.ok(!/GPS|memo|ftyp/.test(kept.toString('latin1')));
  assert.equal(C.jpeg(bytes([255, 0xd8], f, scan)).size, 2 + f.length + scan.length + 2);
  assert.equal(C.jpeg(bytes([255, 0xd8], frame(9, 9, 4), scan, [255, 0xd9])).ok, false); assert.equal(C.jpeg(bytes([255, 0xd8], frame(9, 9, 3, 0xc9), scan, [255, 0xd9])).ok, false); assert.equal(C.jpeg(bytes([255, 0xd8], frame(9, 9, 3, 0xc1, 12), scan, [255, 0xd9])).ok, false); assert.equal(C.jpeg(bytes('GIF89a')), null);
  assert.deepEqual(C.exif(bytes('ftypheic', new Uint8Array(30), [42, 0, 0], exif(3, '2025:01:02 03:04:05'))), { turn: 3, taken: '2025:01:02 03:04:05' }); assert.equal(C.exif(new Uint8Array(100)).taken, ''); assert.equal(C.tiff(exif(6, '0000:00:00 00:00:00'), 6).taken, '');
}
// PNG
const chunk = (t, d) => bytes(n32(d.length), t, d, [0, 0, 0, 0]), png = (type, bits, lace, more = []) => { const w = 5, h = 4, ch = type === 2 ? 3 : 1, raw = Buffer.alloc((w * ch + 1) * h, 7), z = zlib.deflateSync(raw); return { raw, b: bytes('\x89PNG\r\n\x1a\n', chunk('IHDR', [...n32(w), ...n32(h), bits, type, 0, 0, lace]), ...more, chunk('IDAT', z.subarray(0, 5)), chunk('IDAT', z.subarray(5)), chunk('IEND', [])) }; };
assert.ok(C.png(png(2, 8, 0).b).ok); assert.ok(C.png(png(3, 8, 0, [chunk('PLTE', [1, 2, 3, 4, 5, 6])]).b).ok); for (const b of [png(6, 8, 0).b, png(2, 16, 0).b, png(2, 8, 1).b, png(2, 8, 0, [chunk('tRNS', [0, 0, 0, 0, 0, 0])]).b, png(3, 8, 0).b, png(2, 8, 0).b.subarray(0, 60)]) assert.equal(C.png(b).ok, false);
// 방향: 사진 정보의 여덟 방향과 90도 돌리기. 네 번 돌리면 제자리
const at = (m, u, v) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]], corner = { 1: [0, 0, 1, 0], 2: [1, 0, 0, 0], 3: [1, 1, 0, 1], 4: [0, 1, 1, 1], 5: [0, 0, 0, 1], 6: [1, 0, 1, 1], 7: [1, 1, 1, 0], 8: [0, 1, 0, 0] };
for (let t = 1; t <= 8; t++) { const m = C.way(t); assert.deepEqual([...at(m, 0, 0), ...at(m, 1, 0)], corner[t], 'turn ' + t); assert.deepEqual(C.way(t, 360).map(x => x + 0), m); assert.deepEqual(C.way(t, -90), C.way(t, 270)); } assert.deepEqual(at(C.way(6), 0, 0), at(C.way(1, 90), 0, 0)); assert.deepEqual(at(C.way(6, 90), 1, 0), at(C.way(3), 1, 0));
// 놓기: 모두 한 번씩, 순서대로, 종이 안에, 겹치지 않고, 모양이 그대로
for (let i = 0; i < 4000; i++) {
  const pics = Array.from({ length: 1 + any(9) }, () => ({ w: 1 + any(9000), h: 1 + any(9000) })), o = { paper: ['a4', 'letter', 'own'][any(3)], per: [1, 2, 4][any(3)], turn: ['auto', 'tall', 'wide'][any(3)], gap: ['none', 'thin', 'wide'][any(3)] }, pages = C.place(pics, o), m = C.GAP[o.gap], say = JSON.stringify([pics, o]);
  assert.deepEqual(pages.flatMap(p => p.items.map(x => x.i)), pics.map((_, k) => k), say); assert.equal(pages.length, o.paper === 'own' ? pics.length : Math.ceil(pics.length / o.per), say);
  for (const p of pages) { p.items.forEach((x, a) => { const s = pics[x.i]; assert.ok(x.x >= m - 1e-6 && x.y >= m - 1e-6 && x.x + x.w <= p.W - m + 1e-6 && x.y + x.h <= p.H - m + 1e-6, say); assert.ok(Math.abs(x.w / x.h / (s.w / s.h) - 1) < 1e-9, say); p.items.slice(a + 1).forEach(y => assert.ok(x.x + x.w <= y.x + 1e-6 || x.y + x.h <= y.y + 1e-6, say)); }); if (o.paper !== 'own' && o.turn !== 'auto') assert.equal(p.W > p.H, o.turn === 'wide'); }
}
assert.ok(C.place([{ w: 4, h: 3 }], {})[0].W > 800); assert.ok(C.place([{ w: 3, h: 4 }], {})[0].W < 600); assert.ok(C.place([{ w: 4, h: 3 }, { w: 4, h: 3 }], { per: 2 })[0].W < 600); assert.ok(C.place([{ w: 3, h: 4 }, { w: 3, h: 4 }], { per: 2 })[0].W > 800);
// 순서
assert.ok(C.byName({ name: '사진 2.jpg' }, { name: '사진 10.jpg' }) < 0); assert.ok(C.byDate({ name: 'b', taken: '2024:01:01 00:00:00' }, { name: 'a', taken: '2024:01:02 00:00:00' }) < 0); assert.ok(C.byDate({ name: 'b', taken: 'x' }, { name: 'a', taken: 'x' }) > 0);
// PDF 쓰기: 자리표(xref)가 가리키는 곳에 그 번호가 있고, 넣은 바이트가 그대로 있다. 같은 색 정보는 한 번만 넣는다
{
  const p = png(2, 8, 0), q = C.png(p.b), data = bytes(scan), file = b => ({ slice: (a, z) => b.subarray(a, z) }), jp = { w: 40, h: 30, turn: 6, size: data.length, parts: [data], how: '/Filter/DCTDecode', cs: '/DeviceRGB', icc }, pp = C.direct.png(file(p.b), q), pages = [{ W: 595.28, H: 841.89, items: [{ pic: jp, x: 20, y: 30, w: 300, h: 400, rot: 0 }, { pic: { ...jp }, x: 0, y: 500, w: 100, h: 50, rot: 90 }] }, { W: 841.89, H: 595.28, items: [{ pic: pp, x: 0, y: 0, w: 841.89, h: 595.28, rot: 0 }] }];
  const r = C.write(pages, '제출 서류'), all = Buffer.concat(r.parts.map(x => Buffer.from(x))), t = all.toString('latin1'); assert.equal(all.length, r.size); const start = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(t)[1]); assert.ok(t.startsWith('%PDF-1.7')); assert.ok(t.slice(start).startsWith('xref\n0 '));
  const rows = t.slice(start).split('\n').slice(2), count = Number(t.slice(start).split('\n')[1].split(' ')[1]); for (let i = 1; i < count; i++) { assert.equal(rows[i].length, 19); assert.ok(t.slice(Number(rows[i].slice(0, 10))).startsWith(`${i} 0 obj\n`), 'obj ' + i); }
  assert.equal(t.split('/N 3').length, 2); assert.equal(t.split('/Type/Page/').length, 3); assert.ok(t.includes('<feffc81ccd9c0020c11cb958>')); for (const m of t.matchAll(/\/Length (\d+)>>\nstream\n/g)) assert.equal(t.slice(m.index + m[0].length + Number(m[1])).slice(0, 10), '\nendstream');
  const z = t.indexOf('/Predictor 15/Colors 3/BitsPerComponent 8/Columns 5'), s = t.indexOf('stream\n', z) + 7; assert.deepEqual(zlib.inflateSync(all.subarray(s, s + q.size)), p.raw); assert.ok(t.includes(data.reduce((a, x) => a + String.fromCharCode(x), '')));
  // 사진 정보로 돌아간 사진은 왼쪽 위 화소가 상자의 오른쪽 위에 온다. PDF에서 그림의 왼쪽 위는 (0, 1)
  const cm = t.match(/q ([\d. -]+) cm \/P0 Do Q/)[1].split(' ').map(Number), dot = (u, v) => [cm[0] * u + cm[2] * v + cm[4], cm[1] * u + cm[3] * v + cm[5]].map(x => Math.round(x * 100) / 100); assert.deepEqual(dot(0, 1), [320, 811.89]); assert.deepEqual(dot(1, 0), [20, 411.89]);
}
// 색표를 쓰는 PNG: 색 공간 이름과 색 개수가 붙으면 다른 이름이 돼서 그림이 까맣게 나온다
{ const p = png(3, 8, 0, [chunk('PLTE', [1, 2, 3, 4, 5, 255])]), r = C.write([{ W: 100, H: 100, items: [{ pic: C.direct.png({ slice: (a, z) => p.b.subarray(a, z) }, C.png(p.b)), x: 0, y: 0, w: 100, h: 100, rot: 0 }] }]); assert.ok(Buffer.concat(r.parts.map(x => Buffer.from(x))).toString('latin1').includes('/ColorSpace[/Indexed/DeviceRGB 1<0102030405ff>]')); }
// 용량 맞추기: 한도를 넘지 않고, 아홉 할 넘게 채우거나 화질을 더 올릴 수 없다
(async () => {
  for (let i = 0; i < 300; i++) { const big = 1e5 + any(4e7), low = big * (.02 + any(20) / 100), curve = 1 + any(20) / 10, f = async t => ({ t, size: Math.round(big * (low / big) ** (t ** (1 / curve))) }), limit = 5e4 + any(2e7), r = await C.squeeze(f, limit); if (r.over) assert.ok((await f(1)).size > limit); else { assert.ok(r.size <= limit); assert.ok(r.t <= .03 || r.size > limit * .55, JSON.stringify([big, low, curve, limit, r])); } }
  assert.deepEqual([C.step(0), C.step(1)], [{ dpi: 300, q: .9 }, { dpi: 60, q: .38 }]); console.log('사진 PDF 변환 검사 통과');
})();
