// 그림판: 채우기, 모자이크, 보는 자리, 도형, 되돌리기 쌓기
const assert = require('assert'), P = require('../site/paint.js'), near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const blank = (w, h, c = [0, 0, 0, 0]) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < d.length; i += 4) d.set(c, i); return d; }, at = (d, w, x, y) => [...d.slice((y * w + x) * 4, (y * w + x) * 4 + 4)];
const count = m => m.reduce((n, v) => n + (v === 1), 0);

// 사진 줄이기: 4,800만 픽셀은 줄이고 비율은 그대로
assert.deepEqual(P.limit(4000, 3000, 16e6), { w: 4000, h: 3000, cut: false });
{ const o = P.limit(8064, 6048, 16e6); assert.ok(o.cut && o.w * o.h <= 16e6 && o.w * o.h > 15.9e6); near(o.w / o.h, 4 / 3, .001); assert.equal(P.limit(20000, 100, 16e6).w, 8192); }

// 보는 자리: 고해상도 화면에서 판을 꼭 맞게 만들면 그림 한 점이 화면 한 점
near(P.fit(2060, 1120, 1070, 600, 20, 2), .5); near(P.fit(4000, 3000, 1040, 640, 20, 1), .2); near(P.fit(100, 100, 1040, 640, 20, 1), 1);
{ const v = P.zoomAt({ k: .5, x: 30, y: 40 }, 2, 200, 100), was = [(200 - 30) / .5, (100 - 40) / .5]; near((200 - v.x) / v.k, was[0]); near((100 - v.y) / v.k, was[1]); }
assert.deepEqual(P.hold({ k: 1, x: 999, y: -999 }, 100, 100, 300, 200), { k: 1, x: 100, y: 50 }); // 작으면 가운데
assert.deepEqual(P.hold({ k: 1, x: 50, y: -999 }, 1000, 1000, 300, 200, 20), { k: 1, x: 20, y: -820 }); // 크면 가장자리까지만

// 떨림 잡기: 끝없이 머물면 그 자리에 닿고, 0이면 그대로
{ const f = P.steady(50); f(0, 0, 0); let p; for (let t = 1; t < 60; t++) p = f(100, 40, t * 10); near(p.x, 100, .01); const g = P.steady(0); g(0, 0, 0); assert.deepEqual(g(7, 9, 1), { x: 7, y: 9 });
  const wide = soft => { const h = P.steady(soft); let up = 0; for (let i = 0; i < 80; i++) { const q = h(i * 3, i % 2 ? 4 : -4, i * 8); if (i > 20) up = Math.max(up, Math.abs(q.y)); } return up; }; assert.ok(wide(70) < 1 && wide(70) < wide(11)); }

// 도형
{ const p = P.snap({ x: 0, y: 0 }, { x: 100, y: 4 }, true); near(p.y, 0); near(p.x, Math.hypot(100, 4)); assert.deepEqual(P.snap({ x: 10, y: 10 }, { x: -20, y: 25 }), { x: -20, y: 40 }); }
assert.deepEqual(P.box({ x: 9, y: 2 }, { x: 3, y: 8 }), { x: 3, y: 2, w: 6, h: 6 });
{ const g = P.arrow({ x: 0, y: 0 }, { x: 100, y: 0 }, 5); near(g.head[0].x, 100); near(g.head[1].x, 79); near(g.head[1].y, -g.head[2].y); assert.ok(g.neck.x > 79 && g.neck.x < 100); assert.ok(P.arrow({ x: 0, y: 0 }, { x: 5, y: 0 }, 40).head[1].x >= 0); }
{ const o = { x: 10, y: 10, w: 100, h: 50 }; assert.deepEqual(P.stretch(o, 'e', 30, 99), { x: 10, y: 10, w: 130, h: 50 }); assert.deepEqual(P.stretch(o, 'nw', -100, 0, true), { x: -90, y: -40, w: 200, h: 100 }); assert.deepEqual(P.stretch(o, 'w', 999, 0), { x: 109, y: 10, w: 1, h: 50 }); }
assert.deepEqual(P.inside({ x: -5, y: 3, w: 20, h: 200 }, 10, 50), { x: 0, y: 3, w: 10, h: 47 }); assert.equal(P.inside({ x: 60, y: 0, w: 5, h: 5 }, 50, 50), null);

// 되돌리기 조각: 대각선 하나가 큰 사진 전체를 차지하지 않고, 지나간 점은 모두 조각 안에 있다
{ const w = 4000, h = 3000, a = { x: 20, y: 20 }, b = { x: 3980, y: 2980 }, set = P.tilesOfPath([a, b], 10, w, h), n = Math.ceil(w / 256); assert.ok(set.size < 60, set.size); for (let i = 0; i <= 999; i++) { const x = a.x + (b.x - a.x) * i / 999, y = a.y + (b.y - a.y) * i / 999; assert.ok(set.has(Math.floor(y / 256) * n + Math.floor(x / 256))); }
  assert.equal(P.tilesOfBox({ x: 0, y: 0, w, h }, w, h).size, 192); assert.equal(P.tilesOfBox({ x: -900, y: 0, w: 10, h: 10 }, w, h).size, 0); assert.deepEqual([...P.tilesOfPath([{ x: 300, y: 5 }], 3, w, h)], [1]); }

// 채우기
{ const w = 40, h = 30, d = blank(w, h); for (let x = 5; x < 25; x++) for (const y of [5, 20]) d.set([0, 0, 0, 255], (y * w + x) * 4); for (let y = 5; y <= 20; y++) for (const x of [5, 24]) d.set([0, 0, 0, 255], (y * w + x) * 4);
  const hit = P.flood(d, w, h, 10, 10, 30); assert.equal(hit.count, 18 * 14); assert.deepEqual([hit.x, hit.y, hit.w, hit.h], [6, 6, 18, 14]); P.pour(d, w, h, hit, [255, 0, 0]); assert.deepEqual(at(d, w, 10, 10), [255, 0, 0, 255]); assert.deepEqual(at(d, w, 5, 10), [0, 0, 0, 255]); assert.deepEqual(at(d, w, 2, 2), [0, 0, 0, 0]);
  const out = P.flood(d, w, h, 0, 0, 30); assert.equal(out.count, w * h - 20 * 16); assert.equal(P.flood(d, w, h, 40, 3, 30), null); assert.equal(P.flood(d, w, h, -1, 3, 30), null); }
{ // 꼬불꼬불한 길도 끝까지. 한 점씩 퍼지는 방법과 똑같은 곳을 찾는다
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let round = 0; round < 25; round++) { const w = 31, h = 23, d = blank(w, h, [255, 255, 255, 255]); for (let i = 0; i < w * h; i++) if (rnd() < .38) d.set([0, 0, 0, 255], i * 4); const sx = Math.floor(rnd() * w), sy = Math.floor(rnd() * h), hit = P.flood(d, w, h, sx, sy, 10), seen = new Set([sy * w + sx]), todo = [[sx, sy]], c = at(d, w, sx, sy)[0];
    while (todo.length) { const [x, y] = todo.pop(); for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (u >= 0 && v >= 0 && u < w && v < h && !seen.has(v * w + u) && d[(v * w + u) * 4] === c) { seen.add(v * w + u); todo.push([u, v]); } } assert.equal(hit.count, seen.size); assert.equal(count(hit.mask), seen.size); for (const p of seen) assert.equal(hit.mask[p], 1); } }
{ // 부드러운 검은 선 옆: 회색 점은 채운 색과 검정의 중간이 되어 흰 테가 남지 않는다. 반투명 점도 같다
  for (const half of [[128, 128, 128, 255], [0, 0, 0, 127]]) { const w = 20, h = 5, d = blank(w, h, [255, 255, 255, 255]); for (let y = 0; y < h; y++) { d.set(half, (y * w + 10) * 4); d.set([0, 0, 0, 255], (y * w + 11) * 4); d.set([0, 0, 0, 255], (y * w + 12) * 4); } P.pour(d, w, h, P.flood(d, w, h, 2, 2, 30), [255, 0, 0]); const c = at(d, w, 10, 2); assert.ok(Math.abs(c[0] - 128) < 3 && c[1] < 4 && c[2] < 4 && c[3] === 255, c.join()); assert.deepEqual(at(d, w, 11, 2), [0, 0, 0, 255]); assert.deepEqual(at(d, w, 15, 2), [255, 255, 255, 255]); } }
{ const w = 4000, h = 3000, d = blank(w, h), t = Date.now(), hit = P.flood(d, w, h, 9, 9, 30); P.pour(d, w, h, hit, [1, 2, 3]); assert.equal(hit.count, w * h); assert.ok(Date.now() - t < 4000, '1,200만 픽셀 채우기가 느리다'); }

// 모자이크
{ const w = 10, h = 10, d = blank(w, h, [200, 100, 0, 255]); d.set([0, 0, 0, 255], 0); assert.deepEqual(P.cell(d, w, h, 2, 0, 0), [150, 75, 0, 1]); assert.deepEqual(P.cell(d, w, h, 4, 2, 2), [200, 100, 0, 1]); assert.deepEqual(P.cell(blank(4, 4), 4, 4, 4, 0, 0), [0, 0, 0, 0]);
  const half = blank(2, 2); half.set([90, 90, 90, 255], 0); assert.deepEqual(P.cell(half, 2, 2, 2, 0, 0), [90, 90, 90, .25]);
  // 붓이 지나간 점은 하나도 빠지지 않고 칸에 들어간다
  const got = new Set(P.cells({ x: 20, y: 20 }, { x: 160, y: 90 }, 15, 12, 200, 120).map(String)); for (let i = 0; i <= 200; i++) for (let k = 0; k < 24; k++) { const x = 20 + 140 * i / 200 + 14.9 * Math.cos(k / 24 * 6.2832), y = 20 + 70 * i / 200 + 14.9 * Math.sin(k / 24 * 6.2832); assert.ok(got.has([Math.floor(x / 12), Math.floor(y / 12)].join())); } }

// 되돌리기 쌓기
{ let v = 0; const h = new P.History(100), set = (n, bytes = 10) => { h.push({ was: v, bytes }); v = n; }, swap = s => { [s.was, v] = [v, s.was]; };
  assert.equal(h.now, 0); set(1); set(2); set(3); const kept = h.now; assert.ok(h.undo(swap)); assert.equal(v, 2); h.undo(swap); assert.equal(v, 1); assert.notEqual(h.now, kept); h.redo(swap); h.redo(swap); assert.equal(v, 3); assert.equal(h.now, kept); assert.equal(h.redo(swap), false);
  h.undo(swap); set(9); assert.equal(h.next.length, 0); assert.equal(v, 9); while (h.undo(swap)); assert.equal(v, 0); assert.equal(h.now, 0);
  for (let i = 0; i < 40; i++) set(i); assert.ok(h.bytes <= 100 && h.past.length === 10 && h.lost); set(99, 5000); assert.equal(h.past.length, 1); assert.ok(h.undo(swap)); assert.notEqual(h.now, 0); } // 하나가 아무리 커도 한 번은 되돌린다
assert.equal(P.size(2.5 * 1048576), '2.5MB'); assert.equal(P.size(300 * 1024), '300KB');
