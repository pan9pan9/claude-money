// 파일 변환기의 셈 검사: node tests/test-convert.js
const assert = require('assert'), { ext, label, ro, probe, recipe, bmp, ico, first, SOUND, FILM, MIME } = require('../site/convert.js');
assert.deepStrictEqual(['a.WAV', '노래.m4a', 'x.JPEG', 'x.jfif', 'a.b.tif', 'IMG.HEIF', 'x.m2ts', '이름없음', 'x.아'].map(ext), ['wav', 'm4a', 'jpg', 'jpg', 'tiff', 'heic', 'ts', '', '']);
assert.deepStrictEqual(['mp3', 'webm', 'flac', '3gp'].map(ro), ['MP3로', 'WebM으로', 'FLAC으로', '3GP로']); assert.strictEqual(label('webp'), 'WebP');
assert.deepStrictEqual([first('sound', 'wav'), first('sound', 'mp3'), first('film', 'mov'), first('film', 'mp4'), first('photo', 'heic'), first('photo', 'jpg'), first('sound', 'mix')], ['mp3', 'wav', 'mp4', 'mp3', 'jpg', 'png', 'mp3']);
// ffmpeg가 적은 글 읽기
const LOG = `  Duration: 00:01:02.50, start: 0.000000, bitrate: 3163 kb/s
  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 1280x720 [SAR 1:1 DAR 16:9], 3085 kb/s, 30 fps
  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 44100 Hz, mono, fltp, 69 kb/s`;
const info = probe(LOG); assert.deepStrictEqual(info, { sec: 62.5, video: 'h264', plain: true, audio: 'aac', w: 1280, h: 720 });
// 노래 표지는 영상이 아니다
assert.strictEqual(probe('Duration: 00:00:06.00\n  Stream #0:0: Audio: mp3\n  Stream #0:1: Video: mjpeg, yuvj420p, 500x500 (attached pic)').video, ''); assert.deepStrictEqual(probe('Invalid data found'), { sec: 0, video: '', plain: false, audio: '', w: 0, h: 0 });
// 모든 형식에 바꾸는 말과 파일 종류가 있다
for (const to of [...SOUND, ...FILM]) { const r = recipe(to, '/in/in.x', '/out.' + to, { info }); assert.ok(r && r.every(v => typeof v === 'string' && !/undefined|NaN/.test(v)), to + ' ' + r); assert.strictEqual(r.at(-1), '/out.' + to); assert.ok(MIME[to], to); }
// H.264는 그대로 옮기고, 자르거나 10비트면 다시 만든다
const has = (r, a, b) => r[r.indexOf(a) + 1] === b; assert.ok(has(recipe('mp4', 'i', 'o', { info }), '-c:v', 'copy')); assert.ok(has(recipe('mp4', 'i', 'o', { info, cut: { a: 1, b: 3 } }), '-c:v', 'libx264')); assert.ok(has(recipe('mp4', 'i', 'o', { info: { ...info, plain: false } }), '-c:v', 'libx264')); assert.ok(has(recipe('mp4', 'i', 'o', { info, again: true }), '-c:v', 'libx264'));
assert.deepStrictEqual(recipe('mp3', 'i', 'o', { info, cut: { a: 10, b: 25 } }).slice(0, 4), ['-ss', '10', '-t', '15']); assert.ok(has(recipe('mp4', 'i', 'o', { info, picture: 'p' }), '-t', '62.5'));
// BMP와 아이콘의 머리글
const px = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 9, 9, 9, 0]), b = bmp(px, 2, 2); assert.strictEqual(b.length, 54 + 16); assert.deepStrictEqual([...b.slice(54, 60)], [255, 0, 0, 9, 9, 9]); assert.deepStrictEqual([...b.slice(62, 68)], [0, 0, 255, 0, 255, 0]);
const i = ico([{ size: 2, px }, { size: 256, png: new Uint8Array([1, 2, 3]) }]), v = new DataView(i.buffer); assert.deepStrictEqual([v.getUint16(2, true), v.getUint16(4, true), i[6], i[22]], [1, 2, 2, 0]); assert.strictEqual(v.getUint32(22 + 12, true) + 3, i.length); assert.deepStrictEqual([...i.slice(-3)], [1, 2, 3]);
console.log('파일 변환 셈 통과');
