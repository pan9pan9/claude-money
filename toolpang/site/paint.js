// 그림판의 셈. 화면 없이 돌아간다: 채우기, 모자이크, 보는 자리, 선 다듬기, 도형, 되돌리기 쌓기. 화면은 paint-ui.js
(root => {
  const TILE = 256;                       // 되돌리기는 그림을 이 크기의 조각으로 나눠 바뀐 조각만 남긴다
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /** 너무 큰 사진은 비율대로 줄인다. area: 최대 픽셀 수, side: 한 변의 최대 */
  function limit(w, h, area, side = 8192) {
    const k = Math.min(1, side / Math.max(w, h), Math.sqrt(area / (w * h)));
    return k === 1 ? { w, h, cut: false } : { w: Math.max(1, Math.floor(w * k)), h: Math.max(1, Math.floor(h * k)), cut: true };
  }

  // 보는 자리 { k: 그림 1픽셀이 화면에서 몇 px인지, x, y: 그림 왼쪽 위가 놓이는 곳 }
  /** 판이 다 보이는 배율. 화면의 진짜 점과 거의 1:1이면 딱 맞춰 선이 흐리지 않게 한다 */
  function fit(w, h, vw, vh, pad = 0, dpr = 1) {
    const k = Math.max(.01, Math.min(1, (vw - pad * 2) / w, (vh - pad * 2) / h)), one = 1 / dpr;
    return Math.abs(k / one - 1) < .012 ? one : k;
  }
  /** 판이 화면보다 작으면 가운데, 크면 가장자리가 안쪽으로 들어오지 않게 */
  function hold(v, w, h, vw, vh, pad = 0) {
    const one = (at, size, room) => size + pad * 2 <= room + .5 ? (room - size) / 2 : clamp(at, room - pad - size, pad);
    return { k: v.k, x: one(v.x, w * v.k, vw), y: one(v.y, h * v.k, vh) };
  }
  /** (px, py) 밑의 그림이 그 자리에 그대로 있게 배율만 바꾼다 */
  const zoomAt = (v, k, px, py) => ({ k, x: px - (px - v.x) * k / v.k, y: py - (py - v.y) * k / v.k });

  /** 손떨림을 줄인다. soft가 클수록(1000분의 1초) 느긋하게 따라간다. add(x, y, t)는 다듬은 자리를 준다 */
  function steady(soft) {
    let x = null, y = 0, t = 0;
    return (nx, ny, nt) => {
      if (x === null || !soft) { x = nx; y = ny; } else { const a = 1 - Math.exp(-Math.max(3, nt - t) / soft); x += (nx - x) * a; y += (ny - y) * a; }
      t = nt; return { x, y };
    };
  }

  /** Shift를 누르면 선은 15도마다, 도형은 가로세로가 같게 */
  function snap(a, b, line) {
    const dx = b.x - a.x, dy = b.y - a.y;
    if (line) { const long = Math.hypot(dx, dy), turn = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12); return { x: a.x + Math.cos(turn) * long, y: a.y + Math.sin(turn) * long }; }
    const s = Math.max(Math.abs(dx), Math.abs(dy)); return { x: a.x + (dx < 0 ? -s : s), y: a.y + (dy < 0 ? -s : s) };
  }
  const box = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  /** 화살표: 몸통 끝(neck)과 머리 세 점. 짧은 화살표는 머리도 줄인다 */
  function arrow(a, b, width) {
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / long, uy = (b.y - a.y) / long, head = Math.min(long, width * 2.6 + 8), half = head * .5;
    const at = (d, s) => ({ x: b.x - ux * d - uy * s, y: b.y - uy * d + ux * s });
    return { neck: at(head * .8, 0), head: [{ x: b.x, y: b.y }, at(head, half), at(head, -half)] };
  }
  /** 여덟 손잡이(n, s, e, w가 든 이름)로 상자를 늘인다. keep이면 모서리는 비율대로 */
  function stretch(o, grip, dx, dy, keep) {
    let l = o.x, t = o.y, r = o.x + o.w, b = o.y + o.h;
    if (grip.includes('w')) l = Math.min(r - 1, l + dx); if (grip.includes('e')) r = Math.max(l + 1, r + dx);
    if (grip.includes('n')) t = Math.min(b - 1, t + dy); if (grip.includes('s')) b = Math.max(t + 1, b + dy);
    if (keep && grip.length === 2 && o.w && o.h) {
      const k = Math.max((r - l) / o.w, (b - t) / o.h), w = Math.max(1, o.w * k), h = Math.max(1, o.h * k);
      if (grip.includes('w')) l = r - w; else r = l + w; if (grip.includes('n')) t = b - h; else b = t + h;
    }
    return { x: l, y: t, w: r - l, h: b - t };
  }
  /** 판 안에 들어오는 정수 상자. 밖이면 null */
  function inside(o, w, h) {
    const x = clamp(Math.round(o.x), 0, w), y = clamp(Math.round(o.y), 0, h), r = clamp(Math.round(o.x + o.w), 0, w), b = clamp(Math.round(o.y + o.h), 0, h);
    return r > x && b > y ? { x, y, w: r - x, h: b - y } : null;
  }

  // 조각 번호는 왼쪽 위부터 차례로
  /** 상자가 걸친 조각들을 set에 넣는다 */
  function tilesOfBox(o, w, h, set = new Set()) {
    const cols = Math.ceil(w / TILE), rows = Math.ceil(h / TILE), x0 = Math.max(0, Math.floor(o.x / TILE)), y0 = Math.max(0, Math.floor(o.y / TILE)), x1 = Math.min(cols - 1, Math.floor((o.x + o.w) / TILE)), y1 = Math.min(rows - 1, Math.floor((o.y + o.h) / TILE));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set.add(y * cols + x);
    return set;
  }
  /** 반지름 r인 붓이 지나간 길이 걸친 조각들. 긴 줄은 잘게 나눠 대각선이 화면 전체를 차지하지 않게 한다 */
  function tilesOfPath(pts, r, w, h, set = new Set()) {
    const pad = r + 2;
    pts.forEach((p, i) => {
      const q = pts[i - 1] || p, n = Math.max(1, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / (TILE / 2)));
      for (let j = 0; j < n; j++) { const b = box({ x: q.x + (p.x - q.x) * j / n, y: q.y + (p.y - q.y) * j / n }, { x: q.x + (p.x - q.x) * (j + 1) / n, y: q.y + (p.y - q.y) * (j + 1) / n }); tilesOfBox({ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }, w, h, set); }
    });
    return set;
  }

  // 색은 흰 종이 위에 놓였다고 보고 견준다. 투명한 곳은 흰색과 같다
  const over = (d, i, c) => { const a = d[i + 3]; return a === 255 ? d[i + c] : 255 + (d[i + c] - 255) * a / 255; };
  /** 누른 점과 이어진 비슷한 색을 찾는다. tol: 색이 얼마나 달라도 같은 곳으로 볼지(0~255). 가로줄씩 훑어 큰 사진도 빠르다 */
  function flood(d, w, h, sx, sy, tol) {
    sx = Math.floor(sx); sy = Math.floor(sy); if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;
    const mask = new Uint8Array(w * h), s = (sy * w + sx) * 4, R = over(d, s, 0), G = over(d, s, 1), B = over(d, s, 2);
    const same = p => { const i = p * 4; return d[i + 3] === 255 ? Math.abs(d[i] - R) <= tol && Math.abs(d[i + 1] - G) <= tol && Math.abs(d[i + 2] - B) <= tol : Math.abs(over(d, i, 0) - R) <= tol && Math.abs(over(d, i, 1) - G) <= tol && Math.abs(over(d, i, 2) - B) <= tol; };
    const todo = [sy * w + sx]; let x0 = sx, x1 = sx, y0 = sy, y1 = sy, count = 0;
    while (todo.length) {
      let p = todo.pop(); if (mask[p]) continue; const y = Math.floor(p / w), row = y * w;
      let l = p; while (l > row && !mask[l - 1] && same(l - 1)) l--;
      let r = p; while (r < row + w - 1 && !mask[r + 1] && same(r + 1)) r++;
      let up = false, down = false;
      for (p = l; p <= r; p++) {
        mask[p] = 1; count++;
        if (y > 0) { const ok = !mask[p - w] && same(p - w); if (ok && !up) todo.push(p - w); up = ok; }
        if (y < h - 1) { const ok = !mask[p + w] && same(p + w); if (ok && !down) todo.push(p + w); down = ok; }
      }
      x0 = Math.min(x0, l - row); x1 = Math.max(x1, r - row); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { mask, base: [R, G, B], count, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  /** 찾은 곳을 색으로 채운다. 부드러운 선 가장자리에 흰 테가 남지 않게 둘레 두 겹은 원래 색이 비치는 만큼만 바꾼다. 바뀐 상자를 준다 */
  function pour(d, w, h, hit, color) {
    const { mask, base } = hit, x0 = Math.max(0, hit.x - 2), y0 = Math.max(0, hit.y - 2), x1 = Math.min(w - 1, hit.x + hit.w + 1), y1 = Math.min(h - 1, hit.y + hit.h + 1), far = p => { const i = p * 4; return Math.max(Math.abs(over(d, i, 0) - base[0]), Math.abs(over(d, i, 1) - base[1]), Math.abs(over(d, i, 2) - base[2])); };
    const edge = [], put = [];
    for (let ring = 1; ring < 3; ring++) {
      const found = [];
      // 둘째 겹은 선 속으로 들어갈 때만. 가는 선을 건너 바깥까지 칠하지 않게
      for (let y = y0; y <= y1; y++) for (let x = x0, p = y * w + x0; x <= x1; x++, p++) {
        if (mask[p]) continue; const l = x > 0 && mask[p - 1] === ring, r = x < w - 1 && mask[p + 1] === ring, u = y > 0 && mask[p - w] === ring, b = y < h - 1 && mask[p + w] === ring; if (!(l || r || u || b)) continue;
        if (ring === 2) { const f = far(p); if (!(l && far(p - 1) <= f || r && far(p + 1) <= f || u && far(p - w) <= f || b && far(p + w) <= f)) continue; } found.push(p);
      }
      for (const p of found) { mask[p] = ring + 1; edge.push(p); }
    }
    for (const p of edge) {
      const x = p % w, y = (p - x) / w, mine = far(p); let most = mine;
      for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) { const q = v * w + u; if (mask[q] !== 1) most = Math.max(most, far(q)); }
      const t = most ? 1 - mine / most : 0; if (t > .02) put.push(p, t);
    }
    for (let i = 0; i < put.length; i += 2) { const j = put[i] * 4, t = put[i + 1], c = [0, 1, 2].map(k => over(d, j, k) + (color[k] - base[k]) * t); for (let k = 0; k < 3; k++) d[j + k] = c[k]; d[j + 3] = 255; }
    for (let y = hit.y; y < hit.y + hit.h; y++) for (let x = hit.x, p = y * w + hit.x; x < hit.x + hit.w; x++, p++) if (mask[p] === 1) { const i = p * 4; d[i] = color[0]; d[i + 1] = color[1]; d[i + 2] = color[2]; d[i + 3] = 255; }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  /** 모자이크 한 칸의 평균 색 [r, g, b, 불투명도 0~1]. m: 칸 크기, cx·cy: 몇 번째 칸 */
  function cell(d, w, h, m, cx, cy) {
    let r = 0, g = 0, b = 0, a = 0, n = 0; const x1 = Math.min(w, (cx + 1) * m), y1 = Math.min(h, (cy + 1) * m);
    for (let y = cy * m; y < y1; y++) for (let x = cx * m, i = (y * w + x) * 4; x < x1; x++, i += 4) { const o = d[i + 3]; r += d[i] * o; g += d[i + 1] * o; b += d[i + 2] * o; a += o; n++; }
    return a ? [Math.round(r / a), Math.round(g / a), Math.round(b / a), a / n / 255] : [0, 0, 0, 0];
  }
  /** 반지름 r인 붓이 a에서 b로 갈 때 닿는 칸들 [cx, cy]. 붓 밑에 조금도 덜 가린 곳이 없게 닿기만 해도 넣는다 */
  function cells(a, b, r, m, w, h) {
    const o = box(a, b), out = [], x0 = Math.max(0, Math.floor((o.x - r) / m)), y0 = Math.max(0, Math.floor((o.y - r) / m)), x1 = Math.min(Math.ceil(w / m) - 1, Math.floor((o.x + o.w + r) / m)), y1 = Math.min(Math.ceil(h / m) - 1, Math.floor((o.y + o.h + r) / m)), dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const mx = (cx + .5) * m, my = (cy + .5) * m, t = len ? clamp(((mx - a.x) * dx + (my - a.y) * dy) / len, 0, 1) : 0, px = a.x + dx * t, py = a.y + dy * t;
      if (Math.hypot(px - clamp(px, cx * m, (cx + 1) * m), py - clamp(py, cy * m, (cy + 1) * m)) <= r) out.push([cx, cy]);
    }
    return out;
  }

  /** 되돌리기. 한 번에 바뀐 것을 step { bytes }로 쌓고, 모두 cap을 넘으면 오래된 것부터 버린다. 마지막 하나는 늘 남긴다 */
  class History {
    constructor(cap, most = 300) { Object.assign(this, { cap, most, past: [], next: [], id: 0, lost: false }); }
    get bytes() { return [...this.past, ...this.next].reduce((n, s) => n + s.bytes, 0); }
    /** 지금 그림의 번호. 저장할 때 적어 두면 저장한 뒤 바뀌었는지 안다 */
    get now() { return this.past.length ? this.past.at(-1).id : this.lost ? -1 : 0; }
    push(step) { step.id = ++this.id; this.next = []; this.past.push(step); while (this.past.length > 1 && (this.bytes > this.cap || this.past.length > this.most)) { this.past.shift(); this.lost = true; } }
    /** swap(step)은 남겨 둔 것과 지금 것을 맞바꾼다. 그래서 되돌리기와 다시가 같은 일을 한다 */
    undo(swap) { const s = this.past.pop(); if (s) { swap(s); this.next.push(s); } return !!s; }
    redo(swap) { const s = this.next.pop(); if (s) { swap(s); this.past.push(s); } return !!s; }
  }

  const size = b => b < 1e6 ? Math.max(1, Math.round(b / 1024)) + 'KB' : (b / 1048576).toFixed(1) + 'MB';
  const api = { TILE, clamp, limit, fit, hold, zoomAt, steady, snap, box, arrow, stretch, inside, tilesOfBox, tilesOfPath, flood, pour, cell, cells, History, size };
  if (typeof module !== 'undefined') module.exports = api; else root.Paint = api;
})(globalThis);
