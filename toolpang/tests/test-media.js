// 동영상 용량 줄이기의 셈 검사: node tests/test-media.js
const assert = require('assert'), { plan, clock, seconds, span, target } = require('../site/media.js');
// 처음 목표는 늘 넣은 파일보다 작다(2MB부터)
assert.deepStrictEqual([6.8e6, 20e6, 40e6, 200e6, 2e9].map(target), [3, 10, 25, 100, 100]); for (let b = 2e6; b < 3e8; b += 7e5) assert.ok(target(b) * 1e6 < b, String(b));
const FHD = { sec: 60, w: 1920, h: 1080, fps: 30, sound: 128000 };
for (const sec of [5, 60, 600, 3600]) for (const mb of [5, 10, 25, 100, 500]) for (const [w, h] of [[1920, 1080], [1080, 1920], [3840, 2160], [640, 360], [854, 480]]) for (const fps of [24, 30, 60]) {
  const o = { sec, w, h, fps, sound: 96000, bytes: mb * 1e6 }, p = plan(o), say = [sec, mb, w, h, fps].join();
  if (p.least) { assert.ok(p.least > o.bytes, say); assert.ok(!plan({ ...o, bytes: p.least }).least, say + ' 알려 준 최소 용량으로는 돼야 한다'); continue; }
  assert.ok((p.video + o.sound) * sec / 8 <= o.bytes, say + ' 넘침'); assert.ok(p.w % 2 === 0 && p.h % 2 === 0 && p.w <= w + 1 && p.h <= h + 1, say); assert.ok(Math.abs(p.w / p.h - w / h) < .02, say + ' 비율');
}
assert.deepStrictEqual([plan({ ...FHD, bytes: 100e6 }).h, plan({ ...FHD, bytes: 25e6 }).h, plan({ ...FHD, bytes: 10e6 }).h, plan({ ...FHD, bytes: 5e6 }).h], [1080, 1080, 720, 480]);
assert.deepStrictEqual([1080, 720, 500].map(top => plan({ ...FHD, bytes: 25e6, top }).h), [1080, 720, 480]); assert.ok(plan({ ...FHD, bytes: 1e6 }).least > 1e6); assert.strictEqual(plan({ ...FHD, bytes: 500e6, now: 3e6 }).video, 3e6);
assert.deepStrictEqual([clock(5), clock(65), clock(3725)], ['0:05', '1:05', '1:02:05']); assert.deepStrictEqual(['90', '1:30', '1:02:03', '0:05.5', 'a', '1:2:3:4', ''].map(seconds), [90, 90, 3723, 5.5, null, null, null]);
assert.deepStrictEqual(span('', '', 60), { a: 0, b: 60, cut: false }); assert.deepStrictEqual(span('0:10', '0:20', 60), { a: 10, b: 20, cut: true }); assert.deepStrictEqual(span('', '2:00', 60), { a: 0, b: 60, cut: false }); for (const [a, b] of [['1:10', ''], ['0:20', '0:10'], ['ㅁ', '']]) assert.ok(span(a, b, 60).bad);
console.log('동영상 셈 통과');
