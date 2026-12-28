// 사진 편집의 셈: 자르기·돌리기 좌표, 저장 크기, 모자이크, 색, 인쇄 크기 적기. 화면 없이 검사한다(tests/test-photo-edit.js). 화면은 photo-edit-ui.js
// 좌표는 셋이다. 사진 = 원본 픽셀, 돌린 자리 = 사진 한가운데가 0이고 돌리고 뒤집은 뒤의 자리(크기는 원본 픽셀 그대로), 화면 = 보이는 자리
(root => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), RAD = Math.PI / 180;
  // 행렬 [a, b, c, d, e, f]: x' = ax + cy + e, y' = bx + dy + f. 캔버스의 setTransform과 같은 차례
  const mul = (p, q) => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]];
  const chain = (...m) => m.reduce(mul), move = (x, y) => [1, 0, 0, 1, x, y], grow = (x, y = x) => [x, 0, 0, y, 0, 0];
  const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const inv = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
  const spin = deg => { const q = ((deg % 360) + 360) % 360, c = q % 90 ? Math.cos(q * RAD) : [1, 0, -1, 0][q / 90], s = q % 90 ? Math.sin(q * RAD) : [0, 1, 0, -1][q / 90]; return [c, s, -s, c, 0, 0]; };

  const TONE = { light: 0, contrast: 0, sat: 0, warm: 0, sharp: 0, fade: 0 };
  const fresh = () => ({ turn: 0, flip: false, tilt: 0, crop: null, rate: 'free', cm: null, size: null, tone: { ...TONE }, look: 'none', hides: [], marks: [] });

  // ---- 돌리고 뒤집고 자르기 ----
  const line = s => mul(s.flip ? [-1, 0, 0, 1, 0, 0] : grow(1), spin(s.turn * 90 + (s.flip ? -s.tilt : s.tilt)));
  // 돌린 사진이 차지하는 네모
  const whole = (s, W, H) => { const m = line(s), w = Math.abs(m[0]) * W + Math.abs(m[2]) * H, h = Math.abs(m[1]) * W + Math.abs(m[3]) * H; return { x: -w / 2, y: -h / 2, w, h }; };
  const upright = (s, W, H) => s.turn % 2 ? { w: H, h: W } : { w: W, h: H };
  const EDGE = 1e-4;
  // 네모의 네 귀퉁이가 모두 사진 안에 있는지. 기울인 사진에서 빈 귀퉁이가 생기지 않게 한다
  function inside(r, s, W, H) { const m = inv(line(s)); return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => { const [x, y] = at(m, r.x + r.w * a, r.y + r.h * b); return Math.abs(x) <= W / 2 + EDGE && Math.abs(y) <= H / 2 + EDGE; }); }
  // 가운데가 (cx, cy)이고 비율이 r인 가장 큰 네모
  function most(s, W, H, r, cx = 0, cy = 0) {
    const m = inv(line(s)), [u, v] = at(m, cx, cy); let t = Infinity;
    for (const [a, b] of [[r, 1], [-r, 1]]) { const [p, q] = at(m, a, b); for (const g of [1, -1]) { if (p) t = Math.min(t, ((p * g > 0 ? W / 2 : -W / 2) - u) / (p * g)); if (q) t = Math.min(t, ((q * g > 0 ? H / 2 : -H / 2) - v) / (q * g)); } }
    t = Math.max(0, t); return { x: cx - r * t, y: cy - t, w: 2 * r * t, h: 2 * t };
  }
  // 고른 네모가 사진 밖으로 나가면 안으로 데려온다
  function keep(r, s, W, H) {
    if (inside(r, s, W, H)) return r;
    const m = line(s), [u, v] = at(inv(m), r.x + r.w / 2, r.y + r.h / 2), lim = (k, n) => clamp(k, -n / 2 * .98, n / 2 * .98), [cx, cy] = at(m, lim(u, W), lim(v, H)), b = most(s, W, H, r.w / r.h, cx, cy);
    return b.w >= r.w ? { x: cx - r.w / 2, y: cy - r.h / 2, w: r.w, h: r.h } : b;
  }
  // 잠근 비율. 자유면 0. '4:5'처럼 적은 것은 그대로 나눈다
  const rate = (s, W, H) => s.rate === 'cm' && s.cm ? s.cm[0] / s.cm[1] : s.rate === 'same' ? upright(s, W, H).w / upright(s, W, H).h : s.rate.includes(':') ? s.rate.split(':').reduce((a, b) => a / b) : 0;
  // 실제로 남는 네모(돌린 자리)
  function frame(s, W, H) { if (s.crop) return keep(s.crop, s, W, H); const u = upright(s, W, H); return s.tilt ? most(s, W, H, u.w / u.h) : { x: -u.w / 2, y: -u.h / 2, w: u.w, h: u.h }; }
  const same = (r, s, W, H) => { const u = upright(s, W, H); return !s.tilt && Math.abs(r.w - u.w) < .5 && Math.abs(r.h - u.h) < .5; };
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });
  // a는 사진 안, b는 가고 싶은 네모. 갈 수 있는 데까지만 간다
  function toward(a, b, s, W, H) { if (inside(b, s, W, H)) return b; let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const t = (lo + hi) / 2; if (inside(mix(a, b, t), s, W, H)) lo = t; else hi = t; } return mix(a, b, lo); }
  // 네모를 통째로 옮긴다. 벽에 닿으면 벽을 따라 미끄러진다
  const shift = (r, dx, dy, s, W, H) => { const a = toward(r, { ...r, x: r.x + dx }, s, W, H); return toward(a, { ...a, y: a.y + dy }, s, W, H); };
  // 손잡이(n, s, w, e를 섞은 이름)를 끈다. ratio가 있으면 그 비율을 지킨다
  function stretch(r, side, dx, dy, ratio, s, W, H, min = 16) {
    const has = c => side.includes(c), L = r.x, T = r.y, R = L + r.w, B = T + r.h;
    if (!ratio) {
      const x = has('w') ? { x: Math.min(L + dx, R - min), w: R - Math.min(L + dx, R - min) } : has('e') ? { w: Math.max(min, r.w + dx) } : {}, a = toward(r, { ...r, ...x }, s, W, H);
      const y = has('n') ? { y: Math.min(T + dy, B - min), h: B - Math.min(T + dy, B - min) } : has('s') ? { h: Math.max(min, r.h + dy) } : {}; return toward(a, { ...a, ...y }, s, W, H);
    }
    const gw = has('w') ? -dx : has('e') ? dx : 0, gh = has('n') ? -dy : has('s') ? dy : 0, w = Math.max(min, min * ratio, side.length > 1 ? r.w + (gw + gh * ratio) / 2 : gw ? r.w + gw : r.w + gh * ratio), h = w / ratio;
    const x = has('w') ? R - w : has('e') ? L : L + (r.w - w) / 2, y = has('n') ? B - h : has('s') ? T : T + (r.h - h) / 2; return toward(r, { x, y, w, h }, s, W, H);
  }
  // 90도 돌리기와 뒤집기. 자른 자리와 비율도 함께 돈다. 이미 뒤집은 사진은 반대로 돌려야 눈에는 바로 돈다
  const swap = s => ({ rate: s.rate.split(':').reverse().join(':'), cm: s.cm && [s.cm[1], s.cm[0]] });
  function turn(s, way = 1) {
    const c = s.crop, size = s.size?.by === 'pct' || !s.size ? s.size : { ...s.size, w: s.size.h, h: s.size.w };
    return { ...s, ...swap(s), size, turn: (s.turn + (s.flip ? -way : way) + 4) % 4, crop: c && (way > 0 ? { x: -c.y - c.h, y: c.x, w: c.h, h: c.w } : { x: c.y, y: -c.x - c.w, w: c.h, h: c.w }) };
  }
  const flip = (s, up) => ({ ...s, flip: !s.flip, tilt: -s.tilt, turn: up ? (s.turn + 2) % 4 : s.turn, crop: s.crop && { ...s.crop, ...(up ? { y: -s.crop.y - s.crop.h } : { x: -s.crop.x - s.crop.w }) } });

  // ---- 저장할 크기 ----
  const SIDE = 16000, INCH = 2.54, px = (cm, dpi) => cm / INCH * dpi;
  // size: { by: 'px', w, h } 둘 가운데 하나만 있으면 비율을 지킨다. { by: 'pct', p }, { by: 'cm', w, h, dpi }
  function out(s, W, H) {
    const c = frame(s, W, H), z = s.size, lim = n => clamp(Math.round(n), 1, SIDE); let w = c.w, h = c.h, dpi = 0;
    if (z?.by === 'pct') { w *= z.p / 100; h *= z.p / 100; }
    else if (z) { const k = z.by === 'cm' ? px(1, z.dpi) : 1; w = z.w ? z.w * k : z.h * k * c.w / c.h; h = z.h ? z.h * k : z.w * k * c.h / c.w; if (z.by === 'cm') dpi = z.dpi; }
    const big = Math.max(w, h) / SIDE; if (big > 1) { w /= big; h /= big; }
    if (!dpi && s.cm) dpi = Math.max(1, Math.round(w / (s.cm[0] / INCH)));
    return { w: lim(w), h: lim(h), dpi, more: w > c.w * 1.02 };
  }
  // 사진 자리를 저장할 그림의 자리로
  const paper = (s, W, H, o = out(s, W, H)) => { const c = frame(s, W, H); return chain(grow(o.w / c.w, o.h / c.h), move(-c.x, -c.y), line(s), move(-W / 2, -H / 2)); };
  // 다른 사진에도 같은 자르기·크기·색. 크기가 달라도 같은 비율과 같은 자리로 맞춘다
  function share(s, W, H, t, W2, H2) {
    const n = { ...t, rate: s.rate, cm: s.cm, size: s.size, tone: s.tone, look: s.look, crop: null }; if (!s.crop) return n;
    const c = frame(s, W, H), a = whole(s, W, H), b = whole(t, W2, H2), cx = (c.x + c.w / 2) / a.w * b.w, cy = (c.y + c.h / 2) / a.h * b.h, r = rate(s, W, H); let w, h;
    if (r) { const q = s.rate === 'same' ? rate(n, W2, H2) : r, m = most(s, W, H, r), g = most(t, W2, H2, q); w = g.w * c.w / m.w; h = w / q; } else { w = c.w / a.w * b.w; h = c.h / a.h * b.h; }
    const g = { x: cx - w / 2, y: cy - h / 2, w, h }, u = upright(t, W2, H2); // 넘치면 크기는 두고 자리만 안으로
    if (!t.tilt) { g.x = clamp(g.x, -u.w / 2, u.w / 2 - w); g.y = clamp(g.y, -u.h / 2, u.h / 2 - h); } return { ...n, crop: keep(g, n, W2, H2) };
  }

  // ---- 가리기 ----
  // 알갱이 크기. 사진 긴 쪽의 40분의 1과 가린 네모 짧은 쪽의 6분의 1 가운데 큰 것. 얼굴 하나가 여섯 칸 안팎이 된다
  const block = (h, W, H) => Math.max(4, h.power * Math.max(Math.max(W, H) / 40, (h.at ? h.width : Math.min(h.w, h.h)) / 6));
  // 칸마다 평균을 내고, 되짚어 맞춰 보기 어렵게 칸 색을 조금씩 흔든다. 원래 픽셀은 남지 않는다. soft면 칸 사이를 부드럽게 잇는다
  function mosaic(d, w, h, { block: b, ox = 0, oy = 0, seed = 1, soft = false }) {
    const X = Math.floor(ox / b), Y = Math.floor(oy / b), nx = Math.floor((ox + w - 1) / b) - X + 1, ny = Math.floor((oy + h - 1) / b) - Y + 1, sum = new Float64Array(nx * ny * 5);
    const col = new Int32Array(w); for (let x = 0; x < w; x++) col[x] = Math.floor((ox + x) / b) - X;
    for (let y = 0, i = 0; y < h; y++) { const r = (Math.floor((oy + y) / b) - Y) * nx; for (let x = 0; x < w; x++, i += 4) { const k = (r + col[x]) * 5, a = d[i + 3]; sum[k] += d[i] * a; sum[k + 1] += d[i + 1] * a; sum[k + 2] += d[i + 2] * a; sum[k + 3] += a; sum[k + 4]++; } }
    const shake = (cx, cy, c) => { let n = Math.imul(cx + X + 7, 374761393) ^ Math.imul(cy + Y + 11, 668265263) ^ Math.imul(seed + c * 97, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); n ^= n >>> 16; return ((n >>> 0) / 4294967296 - .5) * 24; };
    const cell = new Float64Array(nx * ny * 4);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const k = y * nx + x, a = sum[k * 5 + 3]; for (let c = 0; c < 3; c++) cell[k * 4 + c] = a ? clamp(sum[k * 5 + c] / a + shake(x, y, c), 0, 255) : 0; cell[k * 4 + 3] = a / sum[k * 5 + 4]; }
    if (!soft) { for (let y = 0, i = 0; y < h; y++) { const r = (Math.floor((oy + y) / b) - Y) * nx; for (let x = 0; x < w; x++, i += 4) { const k = (r + col[x]) * 4; d[i] = cell[k]; d[i + 1] = cell[k + 1]; d[i + 2] = cell[k + 2]; d[i + 3] = cell[k + 3]; } } return d; }
    const xs = Array.from({ length: w }, (_, x) => { const p = (ox + x + .5) / b - .5 - X, i = Math.floor(p), t = p - i; return [clamp(i, 0, nx - 1) * 4, clamp(i + 1, 0, nx - 1) * 4, t * t * (3 - 2 * t)]; });
    for (let y = 0, i = 0; y < h; y++) { const p = (oy + y + .5) / b - .5 - Y, j = Math.floor(p), q = p - j, t = q * q * (3 - 2 * q), r0 = clamp(j, 0, ny - 1) * nx * 4, r1 = clamp(j + 1, 0, ny - 1) * nx * 4; for (let x = 0; x < w; x++, i += 4) { const [a, e, u] = xs[x]; for (let c = 0; c < 4; c++) { const A = cell[r0 + a + c], B = cell[r0 + e + c], C = cell[r1 + a + c], D = cell[r1 + e + c]; d[i + c] = (A + (B - A) * u) * (1 - t) + (C + (D - C) * u) * t; } } }
    return d;
  }

  // ---- 색 ----
  const LOOKS = [['none', '원본', {}], ['auto', '자동', null], ['clear', '선명', { contrast: 18, sat: 22, sharp: 30 }], ['warm', '따뜻', { light: 8, warm: 38, sat: 8 }], ['cool', '시원', { light: 6, warm: -36, contrast: 6 }], ['soft', '포근', { light: 14, contrast: -14, sat: -10, warm: 14, fade: 34 }], ['film', '필름', { contrast: 12, sat: -18, warm: 18, fade: 46 }], ['mono', '흑백', { sat: -100, contrast: 14 }]];
  const plain = t => !Object.values(t).some(Boolean);
  function curves(t) {
    const g = 2 ** (-t.light / 100), k = 1 + t.contrast / 100 * (t.contrast > 0 ? 1 : .7), f = t.fade / 100, tint = [.2, .03, -.24].map(v => v * t.warm / 100);
    return tint.map(m => { const l = new Uint8ClampedArray(256); for (let v = 0; v < 256; v++) { let n = 255 * (v / 255) ** g; n = (n - 128) * k + 128; n = clamp(n, 0, 255); n += m * (n < 128 ? n : 128 + (n - 128) * .4); l[v] = Math.round(n * (1 - f * .28) + f * 42); } return l; });
  }
  // 밝기·대비·채도·따뜻함·바랜 느낌과 선명도. radius는 선명하게 만들 때 견주는 둘레(큰 사진일수록 넓게)
  function tone(d, w, h, t, radius = 1) {
    const [R, G, B] = curves(t), s = 1 + t.sat / 100, luma = i => .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2];
    if (t.sharp) {
      const n = w * h, g = new Float32Array(n), b = new Float32Array(n), r = Math.max(1, Math.round(radius)), k = 2 * r + 1, p = t.sharp / 100 * 1.4; for (let i = 0; i < n; i++) g[i] = luma(i * 4);
      for (let y = 0; y < h; y++) { const o = y * w; let q = g[o] * r; for (let x = 0; x < r; x++) q += g[o + Math.min(w - 1, x)]; for (let x = 0; x < w; x++) { q += g[o + Math.min(w - 1, x + r)]; b[o + x] = q / k; q -= g[o + Math.max(0, x - r)]; } }
      const q = new Float32Array(w); for (let x = 0; x < w; x++) { q[x] = b[x] * r; for (let y = 0; y < r; y++) q[x] += b[Math.min(h - 1, y) * w + x]; }
      for (let y = 0; y < h; y++) { const a = Math.min(h - 1, y + r) * w, z = Math.max(0, y - r) * w; for (let x = 0; x < w; x++) { q[x] += b[a + x]; const i = y * w + x, e = clamp((g[i] - q[x] / k) * p, -48, 48); q[x] -= b[z + x]; const j = i * 4; d[j] += e; d[j + 1] += e; d[j + 2] += e; } }
    }
    for (let i = 0; i < w * h * 4; i += 4) { let r = R[d[i]], g = G[d[i + 1]], b = B[d[i + 2]]; if (s !== 1) { const l = .299 * r + .587 * g + .114 * b; r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s; } d[i] = r; d[i + 1] = g; d[i + 2] = b; }
    return d;
  }
  // 어두우면 밝게, 흐릿하면 또렷하게. 이미 좋은 사진은 거의 건드리지 않는다
  function auto(d) {
    const n = new Uint32Array(256); let all = 0, sum = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const l = Math.round(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]); n[l]++; all++; sum += l; } if (!all) return { ...TONE };
    const cut = p => { let k = 0; for (let v = 0; v < 256; v++) if ((k += n[v]) >= all * p) return v; return 255; }, lo = cut(.01), hi = cut(.99), mean = clamp(sum / all, 8, 247), want = clamp(mean, 108, 146);
    return { ...TONE, light: Math.round(clamp(-Math.log2(Math.log(want / 255) / Math.log(mean / 255)) * 100, -45, 60)), contrast: Math.round(clamp((235 / Math.max(40, hi - lo) - 1) * 45, 0, 40)), sat: 8, sharp: 14 };
  }

  // ---- 그린 것 ----
  // 가운데 (x, y), 크기 w×h, 만든 때의 방향 m을 가진 네모. 사진을 돌리면 함께 돈다
  const stand = s => { const m = line(s); return [m[0], m[2], m[1], m[3], 0, 0]; }; // 돌린 것을 되돌리는 행렬
  const turned = (m, deg) => mul(m, spin(deg)), toBox = b => mul(move(b.x, b.y), b.m);
  const corners = b => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => at(toBox(b), x * b.w / 2, y * b.h / 2));
  // 귀퉁이 i를 p로 끈다. 맞은편 귀퉁이는 그대로 있다
  function corner(b, i, p, min = 4) { const o = corners(b)[(i + 2) % 4], [qx, qy] = at(inv(b.m), p[0] - o[0], p[1] - o[1]), sx = [-1, 1, 1, -1][i], sy = [-1, -1, 1, 1][i], w = Math.max(min, qx * sx), h = Math.max(min, qy * sy), [dx, dy] = at(b.m, sx * w / 2, sy * h / 2); return { ...b, x: o[0] + dx, y: o[1] + dy, w, h }; }
  const spanBox = (a, b, m) => { const [x, y] = at(inv(m), b[0] - a[0], b[1] - a[1]); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, w: Math.abs(x), h: Math.abs(y), m }; };
  const far = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
  // p에 있는 것. 네모와 글자는 안쪽 전체, 선은 굵기만큼
  function hit(o, p, slack = 0) {
    if (o.at) return Math.min(...o.at.map((a, i) => far(p, a, o.at[i + 1] || a))) <= (o.width || 0) / 2 + slack;
    const [x, y] = at(inv(toBox(o)), ...p); return Math.abs(x) <= o.w / 2 + slack && Math.abs(y) <= o.h / 2 + slack;
  }
  const shiftMark = (o, dx, dy) => o.at ? { ...o, at: o.at.map(([x, y]) => [x + dx, y + dy]) } : { ...o, x: o.x + dx, y: o.y + dy };
  // 화살표의 꼭짓점. 짧게 그어도 머리가 몸통보다 길어지지 않는다
  function arrow([x, y], [X, Y], w) {
    const l = Math.hypot(X - x, Y - y) || 1, ux = (X - x) / l, uy = (Y - y) / l, head = Math.min(w * 4, l * .7), side = head * .5, k = Math.min(w / 2, side * .6), p = (t, n) => [x + ux * t - uy * n, y + uy * t + ux * n];
    return [p(0, -k * .5), p(l - head, -k), p(l - head * 1.08, -side), p(l, 0), p(l - head * 1.08, side), p(l - head, k), p(0, k * .5)];
  }
  // 가린 자리를 감싸는 네모(사진 자리). 붓은 굵기까지
  function around(h) { const p = h.at || corners(h), e = h.at ? h.width / 2 : 0, xs = p.map(a => a[0]), ys = p.map(a => a[1]); return { x: Math.min(...xs) - e, y: Math.min(...ys) - e, X: Math.max(...xs) + e, Y: Math.max(...ys) + e }; }

  // ---- 인쇄 크기 적기 ----
  function jpgDpi(b, n) { const d = [1, n >> 8, n & 255, n >> 8, n & 255]; if (b[2] === 255 && b[3] === 0xe0 && b[6] === 0x4a) { const o = b.slice(); o.set(d, 13); return o; } const o = new Uint8Array(b.length + 18); o.set([255, 0xd8, 255, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, ...d, 0, 0]); o.set(b.subarray(2), 20); return o; }
  // PNG는 1미터에 몇 점인지 적는다. 첫 조각(IHDR) 바로 뒤에 넣는다
  function pngDpi(b, n, crc) { const c = new Uint8Array(21), v = new DataView(c.buffer), m = Math.round(n / .0254); v.setUint32(0, 9); c.set([0x70, 0x48, 0x59, 0x73], 4); v.setUint32(8, m); v.setUint32(12, m); c[16] = 1; v.setUint32(17, crc(c.subarray(4, 17))); const o = new Uint8Array(b.length + 21); o.set(b.subarray(0, 33)); o.set(c, 33); o.set(b.subarray(33), 54); return o; }

  const api = { clamp, mul, chain, move, grow, at, inv, spin, TONE, fresh, line, whole, upright, inside, most, keep, rate, swap, frame, same, toward, shift, stretch, turn, flip, SIDE, out, paper, share, block, mosaic, LOOKS, plain, tone, auto, stand, turned, toBox, corners, corner, spanBox, hit, shiftMark, arrow, around, jpgDpi, pngDpi };
  if (typeof module !== 'undefined') module.exports = api; else root.PhotoEdit = api;
})(globalThis);
