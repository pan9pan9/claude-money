// 사진 합치기의 자리 셈과 겹친 곳 찾기 검사: node test-collage.js
const assert = require('assert'), { layout, overlap } = require('./site/collage.js');
const P = (w, h) => ({ w, h }), o = { way: 'col', gap: 0, cols: 0, ratio: 1 };
{ const r = layout([P(1000, 500), P(500, 500)], o); assert.deepStrictEqual([r.W, r.H], [1000, 1500]); assert.deepStrictEqual(r.cells[1], { x: 0, y: 500, w: 1000, h: 1000 }); }
{ const r = layout([P(1000, 500), P(500, 500)], { ...o, way: 'row' }); assert.deepStrictEqual([r.W, r.H], [1500, 500]); }
{ const r = layout([P(1000, 500), P(1000, 500)], { ...o, gap: 20, edge: true }); assert.deepStrictEqual([r.W, r.H], [1040, 1060]); assert.strictEqual(r.cells[0].x, 20); }
// 어떤 장수와 모양이든 칸이 그림 밖으로 나가거나 겹치지 않고, 너무 크지 않다
for (const way of ['col', 'row', 'grid', 'fit']) for (let n = 1; n <= 40; n++) for (const cols of [0, 1, 3, 6]) for (const gap of [0, 40]) for (const edge of [false, true]) {
  const list = Array.from({ length: n }, (_, i) => P(800 + i * 137 % 3000, 600 + i * 211 % 3000)), r = layout(list, { way, cols, gap, edge, ratio: 4 / 3 }), say = [way, n, cols, gap, edge].join();
  assert.strictEqual(r.cells.length, n); assert.ok(r.W * r.H <= 16.8e6 && Math.max(r.W, r.H) <= 16001, say + ` ${r.W}×${r.H}`);
  r.cells.forEach((c, i) => { assert.ok(c.w > 0 && c.h > 0 && c.x >= -.6 && c.y >= -.6 && c.x + c.w <= r.W + 1 && c.y + c.h <= r.H + 1, say + ' 밖 ' + i); if (way !== 'grid') assert.ok(Math.abs(c.w / c.h - list[i].w / list[i].h) < .01 * c.w / c.h, say + ' 찌그러짐'); for (let j = 0; j < i; j++) { const d = r.cells[j]; assert.ok(c.x + 1 > d.x + d.w || d.x + 1 > c.x + c.w || c.y + 1 > d.y + d.h || d.y + 1 > c.y + c.h, say + ` 겹침 ${j},${i}`); } });
}
// 이어진 캡처: 위 띠 30줄, 아래 띠 40줄, 가운데는 긴 대화의 일부
{ const w = 48, h = 600, head = 30, foot = 40, body = h - head - foot; let seed = 5; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, line = () => { const a = new Float32Array(w).fill(240); if (any() < .6) { const s = any() * 30 | 0; for (let i = s; i < s + 14; i++) a[i] = any() * 200; } return a; };
  const talk = Array.from({ length: 1500 }, line), top = Array.from({ length: head }, line), low = Array.from({ length: foot }, line), shot = (from, note = 0) => { const a = new Float32Array(w * h); [...top, ...talk.slice(from, from + body), ...low].forEach((r, y) => a.set(r.map(v => Math.min(255, v + note)), y * w)); return a; };
  for (const move of [100, 300, 480]) assert.deepStrictEqual(overlap(shot(0), shot(move), w), { top: head + body - move, end: foot }, '넘긴 줄 ' + move);
  assert.strictEqual(overlap(shot(0), shot(900), w), null, '안 이어진 것'); assert.ok(overlap(shot(0), shot(200, 1), w), '조금 다른 압축');
  const blank = new Float32Array(w * h).fill(250); assert.strictEqual(overlap(blank, blank, w), null, '빈 화면은 이어졌다고 하지 않는다'); }
console.log('사진 합치기 계산 통과');
