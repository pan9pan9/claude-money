// MP3 자르기·합치기의 셈: 차례, 겹치기, 빠르기 바꾸기, 섞기
const assert = require('assert'), C = require('../site/cut-sound.js');
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ''} ${a} ≠ ${b}`);
(async () => {
  assert.equal(C.clock(3661.24), '1:01:01.2'); assert.equal(C.clock(59.96), '1:00.0'); assert.equal(C.clock(5), '0:05.0');
  const s = (sec, a = 0, b = sec, out = false) => ({ sec, a, b, out });
  assert.deepEqual(C.kept(s(10, 2, 5, true)), [{ a: 0, b: 2 }, { a: 5, b: 10 }]); assert.deepEqual(C.kept(s(10, 0, 10, true)), []);
  near(C.plan([s(10), s(5)]).total, 15, 1e-9); near(C.plan([s(10), s(5)], 2).total, 17, 1e-9); near(C.plan([s(10), s(5)], -3).total, 12.5, 1e-9, '겹치기는 짧은 곡의 절반까지');
  near(C.plan([s(10, 2, 5, true)]).total, 7 - .008, 1e-9); { const p = C.plan([s(10), s(5)], 2).parts; assert.deepEqual(C.where(p, 13), { song: 1, t: 1 }); assert.deepEqual(C.where(p, 11), { song: 0, t: 10 }); }

  // 빠르기를 바꿔도 소리(440Hz)가 그대로이고, 어떻게 나누어 넣어도 같은 값이 나온다
  const tone = (rate, sec, f = 440) => Float32Array.from({ length: Math.round(rate * sec) }, (_, i) => Math.sin(2 * Math.PI * f * i / rate) * .5);
  for (const [from, to] of [[44100, 48000], [48000, 44100], [8000, 48000], [96000, 44100], [22050, 44100]]) {
    const x = tone(from, 1), run = cuts => { const r = C.rater(from, to, 1), out = []; let at = 0; for (const n of cuts) { out.push(...r.push([x.subarray(at, at + n)])[0]); at += n; } if (at < x.length) out.push(...r.push([x.subarray(at)])[0]); out.push(...r.end()[0]); return out; }, one = run([]), many = run([1, 7, 100, 4096, 33, 5000]);
    near(one.length, to, 2, `${from}→${to} 길이`); assert.equal(one.length, many.length); let worst = 0, split = 0; const y = tone(to, 1); for (let i = 200; i < to - 400; i++) worst = Math.max(worst, Math.abs(one[i] - y[i])); for (let i = 0; i < one.length; i++) split = Math.max(split, Math.abs(one[i] - many[i])); near(worst, 0, .002, `${from}→${to} 값`); near(split, 0, 1e-5, `${from}→${to} 나눠 넣기`);
  }
  { const r = C.rater(48000, 16000, 1), x = tone(48000, 1, 12000), y = [...r.push([x])[0], ...r.end()[0]]; assert.ok(Math.max(...y.slice(500, 15000).map(Math.abs)) < .01, '담을 수 없는 높은 소리는 사라져야 한다'); }

  // 섞기: 길이가 딱 맞고, 곡 사이가 고요하거나 겹치고, 처음과 끝이 서서히 바뀐다
  const flat = v => p => (async function* () { let n = Math.round(p.len * 1000); while (n > 0) { const m = Math.min(n, 37); yield [new Float32Array(m).fill(typeof v === 'function' ? v(p) : v)]; n -= m; } })();
  const all = async (songs, gap, o, read = flat(.5)) => { const p = C.plan(songs, gap), out = []; for await (const b of C.mix(p.parts, p.total, read, { rate: 1000, ch: 1, ...o })) out.push(...b[0]); assert.equal(out.length, Math.round(p.total * 1000), '길이'); return out; };
  { const x = await all([s(2), s(1)], 0, {}); assert.ok(x.every(v => Math.abs(v - .5) < 1e-6)); }
  { const x = await all([s(2), s(1)], 2, {}); assert.equal(x[2500], 0); assert.equal(x[1999], .5); assert.equal(x[4000], .5); }
  { const x = await all([s(4), s(4)], -1, {}, flat(p => p.song ? 0 : .5)); near(x[2900], .5, 1e-6); near(x[3500], .5 * Math.SQRT1_2, .01, '겹치는 가운데'); near(x[4100], 0, 1e-6); assert.equal(x.length, 7000); }
  { const x = await all([s(4)], 0, { in: 1, out: 1 }); assert.equal(x[0], 0); near(x[500], .5 * Math.SQRT1_2, .01); near(x[2000], .5, 1e-6); near(x[3999], 0, .002); }
  { const x = await all([s(4)], 0, { gain: [4] }); assert.ok(x.every(v => v < 1 && v > .9), '크게 키워도 1을 넘지 않는다'); }
  { const x = await all([s(2), s(2)], 0, { gain: [1, .5] }); near(x[1000], .5, 1e-6); near(x[3000], .25, 1e-6); }
  { const x = await all([s(2)], 0, {}, p => (async function* () { yield [new Float32Array(500).fill(.5)]; })()); assert.equal(x[600], 0); } // 파일이 짧아도 길이는 맞춘다
  { const x = await all([s(9, 3, 6, true), s(1), s(.2)], -3, {}); assert.ok(x.every(Number.isFinite)); }
  for (let k = 0; k < 300; k++) { const songs = Array.from({ length: 1 + Math.random() * 5 | 0 }, () => { const sec = .2 + Math.random() * 5, a = Math.random() * sec * .6, b = a + .1 + Math.random() * (sec - a - .1); return s(sec, a, b, Math.random() < .3); }), gap = [0, 2, -3][Math.random() * 3 | 0]; if (C.plan(songs, gap).parts.length) { const x = await all(songs, gap, { in: Math.random() * 3, out: Math.random() * 3 }); assert.ok(x.every(v => Math.abs(v) <= .99), '찢어지지 않는다'); } }

  { const p = new Float32Array(1000); p.fill(.3, 200, 800); const t = C.trim(p, 10); near(t.a, 1.95, 1e-9); near(t.b, 8.1, 1e-9); assert.deepEqual(C.trim(new Float32Array(100), 1), { a: 0, b: 1 }); }
  { const p = new Float32Array(1000).fill(.04), q = new Float32Array(1000); q.fill(.04, 0, 500); near(C.loud(p, 0, 10), .2, 1e-6); near(C.loud(q, 0, 10), .2, 1e-6, '조용한 곳은 빼고 잰다'); const e = C.even([.2, .1, 0]); near(e[1], 2, 1e-9); assert.equal(e[2], 1); }
  console.log('소리 자르기·합치기 검사 통과');
})().catch(e => { console.error(e); process.exit(1); });
