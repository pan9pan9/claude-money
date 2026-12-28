// 사진 합치기의 자리 셈과 겹친 곳 찾기 검사: node tests/test-collage.js
const assert = require('assert'), { layout, overlap, plans, groups } = require('../site/collage.js');
const P = (w, h) => ({ w, h }), o = { way: 'col', gap: 0, cols: 0 };
{ const r = layout([P(1000, 500), P(500, 500)], o); assert.deepStrictEqual([r.W, r.H], [1000, 1500]); assert.deepStrictEqual(r.cells[1], { x: 0, y: 500, w: 1000, h: 1000 }); }
{ const r = layout([P(1000, 500), P(500, 500)], { ...o, way: 'row' }); assert.deepStrictEqual([r.W, r.H], [1500, 500]); }
{ const r = layout([P(1000, 500), P(1000, 500)], { ...o, gap: 20, edge: true }); assert.deepStrictEqual([r.W, r.H], [1040, 1060]); assert.strictEqual(r.cells[0].x, 20); }
// 어떤 장수와 모양이든 칸이 그림 밖으로 나가거나 겹치지 않고, 너무 크지 않다
for (const way of ['col', 'row', 'grid', 'fit']) for (let n = 1; n <= 40; n++) for (const cols of [0, 1, 3, 6]) for (const gap of [0, 40]) for (const edge of [false, true]) {
  const list = Array.from({ length: n }, (_, i) => P(800 + i * 137 % 3000, 600 + i * 211 % 3000)), r = layout(list, { way, cols, gap, edge }), say = [way, n, cols, gap, edge].join();
  assert.strictEqual(r.cells.length, n); assert.ok(r.W * r.H <= 16.8e6 && Math.max(r.W, r.H) <= 16001, say + ` ${r.W}×${r.H}`);
  r.cells.forEach((c, i) => { assert.ok(c.w > 0 && c.h > 0 && c.x >= -.6 && c.y >= -.6 && c.x + c.w <= r.W + 1 && c.y + c.h <= r.H + 1, say + ' 밖 ' + i); if (way !== 'grid') assert.ok(Math.abs(c.w / c.h - list[i].w / list[i].h) < .01 * c.w / c.h, say + ' 찌그러짐'); for (let j = 0; j < i; j++) { const d = r.cells[j]; assert.ok(c.x + 1 > d.x + d.w || d.x + 1 > c.x + c.w || c.y + 1 > d.y + d.h || d.y + 1 > c.y + c.h, say + ` 겹침 ${j},${i}`); } });
}
// 칸 배치: 장수가 맞고, 어떤 배치와 전체 모양이든 빈틈없이 들어간다
for (let n = 1; n <= 40; n++) for (const way of ['grid', 'fit']) { const all = plans(n, way === 'fit'), keys = all.map(q => q.dir + q.parts); assert.strictEqual(new Set(keys).size, keys.length, '같은 배치 ' + n);
  for (const q of all) { assert.strictEqual(q.parts.reduce((a, b) => a + b, 0), n, keys.join(' ')); assert.ok(way !== 'fit' || q.dir === 'row');
    for (const shape of [0, 1, .8, 16 / 9, 9 / 16]) for (const [gap, edge] of [[0, 0], [30, 60]]) { const r = layout(Array.from({ length: n }, () => P(1200, 900)), { way, plan: q, shape, gap, edge }), say = [n, way, q.dir + q.parts, shape, gap].join(); if (shape && way === 'grid' && n < 12) assert.ok(Math.abs(r.W / r.H / shape - 1) < .01, say + ' 모양 ' + r.W / r.H);
      if (!gap) assert.ok(Math.abs(r.cells.reduce((a, c) => a + c.w * c.h, 0) / (r.W * r.H) - 1) < .01, say + ' 빈틈'); r.cells.forEach(c => assert.ok(c.w > 0 && c.h > 0 && c.x > -1 && c.y > -1 && c.x + c.w < r.W + 1 && c.y + c.h < r.H + 1, say)); } } }
{ const r = layout([P(100, 100), P(100, 100), P(100, 100)], { way: 'grid', plan: { dir: 'col', parts: [1, 2] }, gap: 0 }); assert.ok(r.cells[0].h > r.cells[1].h * 1.9 && r.cells[1].x === r.cells[2].x && r.cells[2].y > 0, '왼쪽 크게'); }
{ const r = layout([P(1000, 500), P(1000, 500)], { ...o, edge: 30 }); assert.deepStrictEqual([r.W, r.H, r.cells[1].y], [1060, 1060, 530], '간격이 없어도 바깥 여백은 들어간다'); }
// 긴 캡처 스무 장: 나누면 줄어들지 않는다
{ const list = Array.from({ length: 20 }, () => P(1170, 2532)), g = groups(list, o); assert.ok(layout(list, o).k < .7); assert.deepStrictEqual(g.flat(), list.map((_, i) => i)); g.forEach(q => assert.ok(layout(q.map(i => list[i]), o).k > .999)); }
// 이어진 캡처: 위 띠 30줄, 아래 띠 40줄, 가운데는 긴 대화의 일부
{ const w = 48, h = 600, head = 30, foot = 40, body = h - head - foot; let seed = 5; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, line = () => { const a = new Float32Array(w).fill(240); if (any() < .6) { const s = any() * 30 | 0; for (let i = s; i < s + 14; i++) a[i] = any() * 200; } return a; };
  const talk = Array.from({ length: 1500 }, line), top = Array.from({ length: head }, line), low = Array.from({ length: foot }, line), shot = (from, note = 0) => { const a = new Float32Array(w * h); [...top, ...talk.slice(from, from + body), ...low].forEach((r, y) => a.set(r.map(v => Math.min(255, v + note)), y * w)); return a; };
  for (const move of [100, 300, 480]) assert.deepStrictEqual(overlap(shot(0), shot(move), w), { top: head + body - move, end: foot }, '넘긴 줄 ' + move);
  assert.strictEqual(overlap(shot(0), shot(900), w), null, '안 이어진 것'); assert.ok(overlap(shot(0), shot(200, 1), w), '조금 다른 압축');
  const blank = new Float32Array(w * h).fill(250); assert.strictEqual(overlap(blank, blank, w), null, '빈 화면은 이어졌다고 하지 않는다'); }
// 글자와 말풍선이 있는 부드러운 화면: 한 줄도 어긋나지 않는다
{ const w = 48, h = 700, head = 40, foot = 60; let seed = 9; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, talk = [], back = () => new Float32Array(w).fill(190); while (talk.length < 3400) { const x = any() * 24 | 0, wide = 10 + any() * 14 | 0, tall = 24 + any() * 40 | 0, tone = any() < .5 ? 255 : 222; for (let i = 0; i < tall; i++) { const a = back(); a.fill(tone, x, x + wide); if (i > 8 && i < 18) for (let j = x + 1; j < x + wide - 2; j++) a[j] -= 30 + 40 * any(); talk.push(a); } for (let i = 0; i < 10; i++) talk.push(back()); }
  const shot = from => { const a = new Float32Array(w * h).fill(170); for (let y = 0; y < h - head - foot; y++) a.set(talk[from + y], (head + y) * w); a.fill(255, (h - foot) * w); return a; };
  for (let k = 0; k < 40; k++) { const from = k * 53, move = 120 + k * 9, r = overlap(shot(from), shot(from + move), w); assert.ok(r, '못 찾음 ' + k); assert.strictEqual(r.top + r.end, h - move, `${k}번째 이음이 ${r.top + r.end - h + move}줄 어긋남`); } }
console.log('사진 합치기 계산 통과');
