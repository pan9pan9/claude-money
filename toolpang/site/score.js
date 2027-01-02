// 악보 PPT 변환기의 셈. 사용자가 만든 '악보 변환기'(2027-01-02)를 옮겼다. 화면은 score-ui.js, 쓰는 부품은 site/score/(README)
// Score: 그림에서 오선 찾고 줄 나누기, Music: 키 바꾸기와 ABC 악보 글, OMR: 음표 읽기, Chord: 코드 읽기, Reader: 가사까지 합쳐 한 곡으로
(root => {
/* 악보 그림 처리: 오선 찾기 → 줄 나누기 → 흰색으로 바꾸기 → 음표 머리 위치 찾기 */
const Score = (() => {
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* 그림 → 잉크 농도(0~1). 투명 배경, 누런 종이, 그림자도 흰 종이처럼 다룬다 */
  function ink(img) {
    let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const k = Math.min(1, 2400 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    const c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    const p = x.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    const t = canvas(w, h), tx = t.getContext('2d', { willReadFrequently: true }); tx.imageSmoothingQuality = 'high'; tx.drawImage(img, 0, 0, w, h);      // 투명 그림이면 글자 뒤 그림자를 걷어 낸다
    const q = tx.getImageData(0, 0, w, h).data; let clear = 0; for (let i = 3; i < q.length; i += 4) if (q[i] < 8) clear++;
    if (clear > w * h * .2) for (let i = 0; i < q.length; i += 4) if (q[i + 3] < 205) p[i] = p[i + 1] = p[i + 2] = 255;
    let sum = 0; for (let i = 0; i < L.length; i++) { L[i] = (p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11) / 255; sum += L[i]; }
    if (sum / L.length < .42) for (let i = 0; i < L.length; i++) L[i] = 1 - L[i];       // 어두운 바탕에 밝은 글씨면 뒤집기
    const B = Math.max(16, Math.round(Math.max(w, h) / 24)), gw = Math.ceil(w / B), gh = Math.ceil(h / B), g = new Float32Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {                   // 칸마다 종이 밝기
      const a = []; for (let y = gy * B; y < Math.min(h, gy * B + B); y += 2) for (let X = gx * B; X < Math.min(w, gx * B + B); X += 2) a.push(L[y * w + X]);
      a.sort((m, n) => m - n); g[gy * gw + gx] = a[Math.floor(a.length * .92)] || 1;
    }
    const at = (gx, gy) => g[clamp(gy, 0, gh - 1) * gw + clamp(gx, 0, gw - 1)], d = new Float32Array(w * h), hist = new Uint32Array(101);
    for (let y = 0; y < h; y++) { const fy = y / B - .5, y0 = Math.floor(fy), ty = fy - y0;
      for (let X = 0; X < w; X++) { const fx = X / B - .5, x0 = Math.floor(fx), tx = fx - x0;
        const bg = Math.max(.35, (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty);
        const v = clamp(1 - L[y * w + X] / bg, 0, 1); d[y * w + X] = v; hist[Math.round(v * 100)]++; } }
    let n = 0, hi = 100; for (; hi > 40 && n < w * h * .006; hi--) n += hist[hi];        // 가장 진한 잉크를 1로
    const s = 1 / clamp(hi / 100, .4, 1); for (let i = 0; i < d.length; i++) d[i] = Math.min(1, d[i] * s);
    return { w, h, d };
  }
  const toCanvas = I => { const c = canvas(I.w, I.h), x = c.getContext('2d', { willReadFrequently: true }), m = x.createImageData(I.w, I.h); for (let i = 0; i < I.d.length; i++) { const v = 255 - I.d[i] * 255; m.data[i * 4] = m.data[i * 4 + 1] = m.data[i * 4 + 2] = v; m.data[i * 4 + 3] = 255; } x.putImageData(m, 0, 0); return c; };
  const fromCanvas = c => { const p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, d = new Float32Array(c.width * c.height); for (let i = 0; i < d.length; i++) d[i] = 1 - p[i * 4] / 255; return { w: c.width, h: c.height, d }; };

  /* 사진이 살짝 기울었으면 바로 세운다 */
  function straighten(I) {
    const k = Math.min(1, 700 / I.w), c = canvas(I.w * k, I.h * k), x = c.getContext('2d'), src = toCanvas(I);
    const sharp = a => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(a * Math.PI / 180); x.drawImage(src, -c.width / 2, -c.height / 2, c.width, c.height);
      const J = fromCanvas(c); let s = 0, q = 0; for (let y = 0; y < J.h; y++) { let r = 0; for (let X = 0; X < J.w; X++) r += J.d[y * J.w + X]; s += (r - q) ** 2; q = r; } return s; };
    let best = 0, top = sharp(0) * 1.06; for (let a = -4; a <= 4; a += .5) { const s = sharp(a); if (s > top) { top = s; best = a; } }
    if (!best) return I;
    for (const a of [best - .3, best - .15, best + .15, best + .3]) { const s = sharp(a); if (s > top) { top = s; best = a; } }
    const o = canvas(I.w, I.h), y = o.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, I.w, I.h); y.translate(I.w / 2, I.h / 2); y.rotate(best * Math.PI / 180); y.imageSmoothingQuality = 'high'; y.drawImage(src, -I.w / 2, -I.h / 2);
    return fromCanvas(o);
  }

  /* 다섯 줄이 같은 간격으로 늘어선 자리를 찾는다 */
  function staves(I) {
    const { w, h, d } = I, P = new Float32Array(h + 2);
    for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) n += Math.min(1, d[y * w + x] * 1.6); P[y] = n / w; }
    const at = y => { const a = Math.floor(y), t = y - a; return (P[a] || 0) * (1 - t) + (P[a + 1] || 0) * t; }, peak = y => Math.max(at(y - .35), at(y), at(y + .35));
    const score = (y, s) => { let m = 9, t = 0, g = 0; for (let i = 0; i < 5; i++) { const v = peak(y + i * s); m = Math.min(m, v); t += v; if (i < 4) g += at(y + (i + .5) * s); } return Math.min(m * 1.25, t / 5) - g / 4 * .9 - Math.max(at(y - s * .62), at(y + 4.62 * s)) * .25; };
    const pick = s => { const r = []; for (let y = 1; y < h - 4 * s - 1; y += .5) { const v = score(y, s); if (v > .16) r.push([v, y]); } r.sort((a, b) => b[0] - a[0]); const o = []; for (const c of r) if (o.every(q => Math.abs(q[1] - c[1]) > s * 5.5)) o.push(c); return o; };
    let best = null; for (let s = 2.5; s < Math.min(60, h / 5); s += s < 12 ? .25 : .5) { const o = pick(s), t = o.reduce((a, b) => a + b[0], 0) * (1 + Math.min(s, 6) * .01); if (!best || t > best.t) best = { t, s, o }; }
    if (!best || !best.o.length) return [];
    let S = []; for (let s = best.s - .3; s <= best.s + .31; s += .05) { const o = pick(s), t = o.reduce((a, b) => a + b[0], 0); if (!S.length || t > S[0]) S = [t, s, o]; }
    const s = S[1], lim = S[2][0][0] * .42, list = S[2].filter(q => q[0] > lim).map(q => q[1]).sort((a, b) => a - b);
    return list.map(y => {                                                            // 오선의 왼쪽·오른쪽 끝
      const on = new Uint8Array(w); for (let x = 0; x < w; x++) { let n = 0; for (let i = 0; i < 5; i++) { const q = Math.round(y + i * s); let v = 0; for (let j = -1; j <= 1; j++) v = Math.max(v, d[clamp(q + j, 0, h - 1) * w + x]); if (v > .22) n++; } on[x] = n >= 3 ? 1 : 0; }
      let run = 0, gap = 0, a = 0, bestR = [0, 0, 0]; for (let x = 0; x < w; x++) { if (on[x]) { if (!run) a = x; run++; gap = 0; } else if (run && ++gap > s * 4) { if (run > bestR[0]) bestR = [run, a, x - gap]; run = 0; } } if (run > bestR[0]) bestR = [run, a, w - 1 - gap];
      return { y, s, x0: bestR[1], x1: bestR[2] };
    }).filter(t => t.x1 - t.x0 > s * 12);
  }

  /* 오선 사이에서 윗줄 가사와 아랫줄 코드가 갈리는 자리 */
  function bands(I, a, b) { const { w, d } = I, r = []; let c = null; for (let y = Math.max(0, Math.round(a)); y < Math.min(I.h, Math.round(b)); y++) { let n = 0; for (let x = 0; x < w; x++) if (d[y * w + x] > .35) n++; if (n > 0) { if (!c) { c = { a: y, b: y, m: 0 }; r.push(c); } c.b = y; c.m += n; } else if (c && y - c.b > 1) c = null; } return r; }
  function cover(I, b) { const { w, d } = I; let n = 0; for (let x = 0; x < w; x++) { let v = 0; for (let y = b.a; y <= b.b && !v; y++) if (d[y * w + x] > .35) v = 1; n += v; } return n / w; }
  function systems(I, st) {
    const cuts = [], s = st[0].s;
    for (let i = 0; i + 1 < st.length; i++) {
      const a = st[i].y + 4 * st[i].s + 1.5, b = st[i + 1].y - 1.5, B = bands(I, a, b), G = [];
      for (let j = 0; j + 1 < B.length; j++) G.push({ y: (B[j].b + B[j + 1].a) / 2, h: B[j + 1].a - B[j].b, j });
      if (B.length) { const e = B[B.length - 1]; G.push({ y: (e.b + b) / 2, h: b - e.b, j: B.length - 1 }); }
      if (!G.length) { cuts.push((a + b) / 2); continue; }
      const txt = B.filter(q => q.b - q.a > s * .8 && q.a - a > s * .5 && b - q.b > s * .5 && cover(I, q) > .03); if (txt.length === 1 && cover(I, txt[0]) < .45 && b - txt[0].b < (txt[0].a - a) * .8) { cuts.push((a + txt[0].a) / 2); continue; }      // 가사 없이 코드만 있는 악보
      const big = B.map(q => q.b - q.a > s * .9 ? cover(I, q) : 0);
      // 위에서 내려오며: 큰 글자 띠(가사)들을 지나 마지막 띠가 성기면 그것은 코드
      let best = null; for (const g of G) { const up = Math.max(0, ...big.slice(0, g.j + 1)), dn = Math.max(0, ...big.slice(g.j + 1)); const pos = (g.y - a) / (b - a); const v = Math.min(g.h / s, 2) * .5 + (up > .12 ? 1 : 0) + (dn > 0 && dn < up * .72 ? .8 : 0) - Math.abs(pos - .6) * 1.1; if (!best || v > best.v) best = { v, y: g.y }; }
      cuts.push(best.y);
    }
    const up = bands(I, 0, st[0].y - 1.5).reverse(), dn = bands(I, st[st.length - 1].y + 4 * s + 1.5, I.h); let top = st[0].y - 1.5 * s, y = st[0].y, seen = 0, bot = st[st.length - 1].y + 4 * s, big = 0;
    for (const q of up) { const low = st[0].y - q.b < s * .9, tall = q.b - q.a > s * .9; if (low) { top = q.a - 1; y = q.a; continue; } if (seen ? y - q.b > s * .5 || tall : st[0].y - q.b > s * 3.4 || q.b - q.a > s * 3.3 || cover(I, q) > .5) break; top = q.a - 1; y = q.a; if (tall) seen = 1; }      // 코드 한 줄까지만. 제목과 작곡자는 뺀다
    for (const q of dn) { if (q.a - bot > s * (big ? 2 : 4)) break; bot = q.b; if (q.b - q.a > s) big = 1; }
    return st.map((t, i) => ({ staff: t, top: i ? cuts[i - 1] : Math.max(0, top - 2), bot: i < st.length - 1 ? cuts[i] : Math.min(I.h, bot + 3), on: true }));
  }

  const blur = (d, w, h, r) => { if (r < .3) return d; const n = Math.ceil(r * 2.6), k = []; let t = 0; for (let i = -n; i <= n; i++) { const v = Math.exp(-i * i / 2 / r / r); k.push(v); t += v; } const a = new Float32Array(d.length), b = new Float32Array(d.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -n; i <= n; i++) v += d[y * w + clamp(x + i, 0, w - 1)] * k[i + n]; a[y * w + x] = v / t; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -n; i <= n; i++) v += a[clamp(y + i, 0, h - 1) * w + x] * k[i + n]; b[y * w + x] = v / t; } return b; };
  function crop(I, sys, pad = 0) { const s = sys.staff.s, y0 = Math.max(0, Math.round(sys.top)), y1 = Math.min(I.h, Math.round(sys.bot)), d = new Float32Array(I.w * (y1 - y0)); d.set(I.d.subarray(y0 * I.w, y1 * I.w));
    let a = I.w, b = 0; for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < I.w; x++) if (d[y * I.w + x] > .35) { if (x < a) a = x; if (x > b) b = x; }
    a = Math.max(0, a - 2 - pad); b = Math.min(I.w, b + 3 + pad); return { I: { w: I.w, h: y1 - y0, d }, a, b, y0, s }; }

  /* 한 줄을 바탕이 투명한 한 가지 색 그림으로. k = 확대 배율, rgb = 악보 색 */
  function white(I, sys, k, rgb = [255, 255, 255]) {
    const c = crop(I, sys), src = toCanvas(c.I), W = Math.round((c.b - c.a) * k), H = Math.round(c.I.h * k), up = canvas(W, H), x = up.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, c.a, 0, c.b - c.a, c.I.h, 0, 0, W, H);
    const J = fromCanvas(up), low = k > 1.15, tiny = sys.staff.s < 7, d = low ? blur(J.d, W, H, Math.min(k * (tiny ? .3 : .42), 2.2)) : J.d, lo = tiny ? .13 : low ? .27 : .08, hi = tiny ? .47 : low ? .52 : .72;
    const t = sys.staff, m = x.createImageData(W, H), th = Math.max(1.6, t.s * k * .085);
    for (let i = 0; i < d.length; i++) { let v = clamp((d[i] - lo) / (hi - lo), 0, 1); v = v * v * (3 - 2 * v); m.data[i * 4] = rgb[0]; m.data[i * 4 + 1] = rgb[1]; m.data[i * 4 + 2] = rgb[2]; m.data[i * 4 + 3] = v * 255; }
    x.clearRect(0, 0, W, H); x.putImageData(m, 0, 0);
    if (low) { x.fillStyle = `rgb(${rgb.join()})`; for (let i = 0; i < 5; i++) x.fillRect((t.x0 - c.a) * k, (t.y - c.y0 + i * t.s + .5) * k - th / 2, (t.x1 - t.x0) * k, th); }   // 흐린 오선을 또렷하게
    return { c: up, mid: ((t.x0 + t.x1) / 2 - c.a) * k };
  }

  /* 까만 음표 머리: 기울어진 타원 모양으로 꽉 찬 곳 */
  const NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const pitch = step => { const n = 38 - step; return NAMES[((n % 7) + 7) % 7] + Math.floor(n / 7); };   // 맨 윗줄 F5 = 38번째 음, step은 아래로 반 칸씩
  function heads(I, y, s, x0, x1, loose) {
    const { w, h, d } = I, R = []; const E = []; for (let dy = -Math.ceil(s * .5); dy <= s * .5; dy++) for (let dx = -Math.ceil(s * .7); dx <= s * .7; dx++) { const u = dx * .94 - dy * .34, v = dx * .34 + dy * .94; if ((u / (s * .58)) ** 2 + (v / (s * .36)) ** 2 <= 1) E.push([dx, dy]); }
    for (let k = -7; k <= 13; k++) { const cy = y + k * s / 2; if (cy < s * .6 || cy > h - s * .6) continue;
      for (let x = Math.round(x0 + s * 2.6); x < x1 - s * .5; x++) for (const o of [-.14, 0, .14]) { const yy = Math.round(cy + o * s); let t = 0, n = 0; for (const [dx, dy] of E) { const X = x + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; n++; t += Math.min(1, d[Y * w + X] * 1.15); } let v = t / n; if (v > .7 && v <= .86) { let a = 0, b = 0; for (const [dx, dy] of E) if (dx + dy * 1.6 > 0) { const X = x + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; b++; a += Math.min(1, d[Y * w + X] * 1.15); } if (a / b > .965) v = .87; } v -= Math.abs(o) * .25; if (v > .84) R.push({ v, x, y: yy, k }); } }
    R.sort((a, b) => b.v - a.v); let o = []; for (const r of R) if (o.every(q => Math.hypot(q.x - r.x, (q.y - r.y) * 1.2) > s * 1.05)) o.push(r);
    o = o.filter(r => !o.some(q => q !== r && Math.abs(q.x - r.x) < s * .8 && q.k < r.k && r.k > 9));   // 같은 자리에 아래로 겹친 것은 가사 획
    return o.filter(r => { // 글자 획이 아니라 음표인지: 양옆이 비어 있어야 한다
      const side = X => { let t = 0, n = 0; for (let dy = -s * .22; dy <= s * .22; dy++) { const Y = Math.round(r.y + dy), q = Math.round(X); if (q < 0 || q >= w || Y < 0 || Y >= h) continue; n++; t += d[Y * w + q]; } return n ? t / n : 0; };
      const a = side(r.x - s * .98), b = side(r.x + s * .98); return loose ? Math.min(a, b) < .5 : a < .6 && b < .6; }).sort((a, b) => a.x - b.x).map(r => ({ x: Math.round(r.x), y: r.y, k: r.k, p: pitch(r.k) }));
  }

  function raster(I, sys, S = 16) {                                  // 오선 간격이 S픽셀이 되도록 확대한 한 줄
    const c = crop(I, sys, 6), K = clamp(S / c.s, .3, 5), W = Math.round((c.b - c.a) * K), H = Math.round(c.I.h * K), cv = canvas(W, H), x = cv.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(toCanvas(c.I), c.a, 0, c.b - c.a, c.I.h, 0, 0, W, H);
    const t = sys.staff, J = fromCanvas(cv), g = []; for (let i = 0; i < 5; i++) for (let X = Math.round((t.x0 - c.a) * K) + 9; X < (t.x1 - c.a) * K - 9; X += 7) { let v = 0; for (let j = -2; j <= 2; j++) v = Math.max(v, J.d[clamp(Math.round((t.y - c.y0 + .5 + i * t.s) * K) + j, 0, H - 1) * W + clamp(X, 0, W - 1)]); g.push(v); }
    g.sort((a, b) => a - b); const ln = g[g.length >> 1] || 0; if (ln > .62 && t.s > 7) { const f = Math.min(.2, ln * .28); for (let i = 0; i < J.d.length; i++) J.d[i] = clamp((J.d[i] - f) / (.8 - f), 0, 1); }      // 오선이 진하면 그보다 옅은 워터마크와 얼룩을 지운다
    return { ...J, cv, K, y: (t.y - c.y0 + .5) * K, s: t.s * K, x0: (t.x0 - c.a) * K, x1: (t.x1 - c.a) * K, tiny: t.s < 7 };
  }
  function open(img) { const I = straighten(ink(img)), st = staves(I); return { I, staves: st, sys: st.length ? systems(I, st) : [] }; }
  return { open, white, canvas, toCanvas, raster, heads, clamp };
})();

/* 음표 자료 ↔ 키 바꾸기 ↔ ABC 악보 글 */
const Music = (() => {
  const L = 'CDEFGAB', SEMI = [0, 2, 4, 5, 7, 9, 11], SIG = [3, 0, 4, 1, 5, 2, 6];      // 조표가 붙는 차례 F C G D A E B
  const MAJ = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'], MIN = ['Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#'];
  const mod = (a, n) => ((a % n) + n) % n, ACC = { '#': 1, '##': 2, b: -1, bb: -2, n: 0 };
  const sigAlter = (k, li) => k > 0 ? (SIG.indexOf(li) < k ? 1 : 0) : k < 0 ? (6 - SIG.indexOf(li) < -k ? -1 : 0) : 0;
  const pcOf = n => mod(SEMI[L.indexOf(n[0])] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0), 12);
  const keyName = (k, minor) => (minor ? MIN : MAJ)[k + 7] + (minor ? 'm' : '');
  const pretty = s => String(s || '').replace(/([A-G])(#)/g, '$1♯').replace(/([A-G])b/g, '$1♭');
  const fifthsFor = (pc, minor) => { const T = minor ? MIN : MAJ; for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, -6, 6]) if (pcOf(T[k + 7]) === pc) return k; return 0; };
  const fifthsOf = name => { const m = /^([A-G])([#b♯♭]?)(m(?!aj)|min)?/.exec(String(name || 'C').trim()) || ['', 'C', '', '']; const n = m[1] + (m[2] === '♯' ? '#' : m[2] === '♭' ? 'b' : m[2]), minor = !!m[3], i = (minor ? MIN : MAJ).indexOf(n); return { k: i < 0 ? fifthsFor(pcOf(n), minor) : i - 7, minor }; };

  /* s 반음, d 음계 칸, f 조표 변화 */
  function shift(song, targetPc, oct = 0) { const src = pcOf((song.minor ? MIN : MAJ)[song.k + 7]); let s = mod(targetPc - src, 12); if (s > 6) s -= 12; const nk = s === 0 ? song.k : fifthsFor(targetPc, song.minor), f = nk - song.k; return { s: s + 12 * oct, d: Math.round((7 * s - f) / 12) + 7 * oct, f, k: nk }; }
  const wrapK = k => k > 7 ? k - 12 : k < -7 ? k + 12 : k;

  const step = p => { const m = /^([A-G])(-?\d)$/.exec(p || ''); return m ? L.indexOf(m[1]) + 7 * +m[2] : 30; }, unstep = n => L[mod(n, 7)] + Math.floor(n / 7);
  const nat = n => SEMI[mod(n, 7)] + 12 * Math.floor(n / 7);
  // 음 v를 q 자리에 적는다. 임시표가 max개를 넘게 필요하면 이웃 음 이름으로 바꾼다(겹내림표보다 더 내리는 기호는 없다)
  const spell = (q, v, max) => { while (v - nat(q) < -max) q--; while (v - nat(q) > max) q++; return [q, v - nat(q)]; };
  const accTxt = a => a === 1 ? '^' : a === 2 ? '^^' : a === -1 ? '_' : a === -2 ? '__' : '=';
  const abcPitch = n => { const o = Math.floor(n / 7), c = L[mod(n, 7)]; return o >= 5 ? c.toLowerCase() + "'".repeat(o - 5) : c + ','.repeat(4 - o); };

  function chord(c, sh) { return String(c || '').split(/(\s+)/).map(t => t.replace(/(^|[/(])([A-G])(#|b|♯|♭)?/g, (_, a, n, x) => { const acc = x === '#' || x === '♯' ? 1 : x ? -1 : 0, li = L.indexOf(n); let st = li + sh.d, al = SEMI[li] + acc + sh.s - nat(st); if (Math.abs(al) > 1) { const pc = mod(SEMI[li] + acc + sh.s, 12); const q = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][pc]; return a + q; } return a + L[mod(st, 7)] + (al === 1 ? '#' : al === -1 ? 'b' : ''); })).join(''); }

  const real = n => n.x === 3 ? n.d * 2 / 3 : n.d;
  const beats = meter => { const [a, b] = String(meter || '4/4').split('/').map(Number); return a * 4 / b || 4; };
  const total = m => Math.round(m.n.reduce((a, n) => a + real(n), 0) * 1000) / 1000;

  /* 실제 소리 나는 높이를 원래 키 기준으로 풀어 둔다 */
  function sounding(song) { let tie = null; for (const S of song.sys) for (const m of S.m) { const st = {}; for (const n of m.n) { if (n.r) { tie = null; continue; } const q = step(n.p), li = mod(q, 7), k = m.k ?? song.k; if (n.a) st[q] = ACC[n.a]; n._al = n.a ? ACC[n.a] : tie && tie.q === q ? tie.al : st[q] ?? sigAlter(k, li); tie = n.t ? { q, al: n._al } : null; } } return song; }

  const PARTS = [16, 12, 8, 6, 4, 3, 2, 1];
  /* 줄 하나를 ABC 글로. ev = 그린 차례대로의 음표 자리 */
  function line(song, list, o) {
    const sh = o.shift, k0 = wrapK((list[0].m.k ?? song.k) + sh.f), [num, den] = String(song.meter).split('/').map(Number), beat = den === 8 && num % 3 === 0 ? 1.5 : 1;
    let s = 'X:1\n' + (o.meter ? `M:${song.meter}\n` : '') + `L:1/16\nK:${MAJ[k0 + 7]}\n`, k = k0; const ev = [], ly = [], V = o.verses;
    list.forEach(({ m, si, mi }, idx) => {
      const mk = wrapK((m.k ?? song.k) + sh.f); if (mk !== k) { s += `[K:${MAJ[mk + 7]}]`; k = mk; }
      if (m.bl === '|:') s += '|:'; if (m.e) s += `[${m.e} `;
      let pos = 0, tri = 0; const st = {};
      if (!m.n.length) { s += 'x' + Math.round(beats(song.meter) * 4); }
      m.n.forEach((n, ni) => {
        if (pos > 0 && Math.abs(pos / beat - Math.round(pos / beat)) < .01) s += ' ';
        if (n.x === 3) { if (tri % 3 === 0) s += '(3'; tri++; } else tri = 0;
        if (o.chords && n.c) s += `"${pretty(chord(n.c, sh)).replace(/["\\]/g, '').replace(/ /g, '\u00a0')}"`;
        if (n.s) s += '('; let u = Math.max(1, Math.round(n.d * 4)), head, first = true;
        if (n.r) head = 'z'; else { const [q, al] = spell(step(n.p) + sh.d, nat(step(n.p)) + n._al + sh.s, 2); const now = st[q] ?? sigAlter(k, mod(q, 7)); head = (al !== now && !n._tied ? accTxt(al) : '') + abcPitch(q); if (!n._tied) st[q] = al; }
        while (u > 0) { const p = PARTS.find(v => v <= u); u -= p; s += (first ? head : head.replace(/^[\^_=]+/, '')) + (p === 1 ? '' : p) + (!n.r && (u > 0 || n.t) ? '-' : ''); ev.push({ si, mi, ni, first }); if (!n.r) ly.push(first ? n : null); first = false; }
        if (n.z) s += ')'; pos += real(n);
      });
      const nx = list[idx + 1]; s += m.br === ':|' ? ':|' : m.br === '|]' ? '|]' : m.br === '||' ? '||' : nx || o.close !== false ? '|' : '|'; s += ' ';
    });
    s += '\n';
    for (const v of V) { if (!ly.some(n => n && lyric(n, v))) continue; s += 'w: ' + ly.map(n => { let t = n ? lyric(n, v) : ''; if (!t) return '* '; if (/^[-–—]+$/.test(t)) return '– '; const hy = /[A-Za-z]-$/.test(t); t = t.replace(/-$/, hy ? '' : '–').replace(/[|_*\\]/g, '').replace(/-/g, '–').trim().replace(/\s+/g, '~'); return (t || '*') + (hy ? '-' : /[A-Za-z]$/.test(t) ? '~ ' : ' '); }).join('') + '\n'; }
    return { abc: s, ev };
  }
  const lyric = (n, v) => Array.isArray(n.l) ? n.l[v] || '' : v === 0 ? n.l || '' : '';
  const verses = song => { let c = 1; for (const S of song.sys) for (const m of S.m) for (const n of m.n) if (Array.isArray(n.l)) c = Math.max(c, n.l.length); return c; };

  function range(song, sh) { let hi = -99, lo = 999, H, W; for (const S of song.sys) for (const m of S.m) for (const n of m.n) if (!n.r) { const v = nat(step(n.p)) + n._al + sh.s, [q, a] = spell(step(n.p) + sh.d, v, 1), t = L[mod(q, 7)] + (a === 1 ? '♯' : a === -1 ? '♭' : '') + Math.floor(q / 7); if (v > hi) { hi = v; H = t; } if (v < lo) { lo = v; W = t; } } return hi < 0 ? null : { hi: H, lo: W }; }

  return { L, MAJ, MIN, mod, pcOf, keyName, pretty, fifthsFor, fifthsOf, shift, step, unstep, chord, real, beats, total, sounding, line, lyric, verses, range };
})();

/* 처음 열었을 때 보이는 예시 (저작권이 끝난 곡) */
const EXAMPLE = (() => { const N = (p, d, l, c, o) => ({ p, d, ...(l ? { l } : {}), ...(c ? { c } : {}), ...o }), M = (...n) => ({ n, br: '|' });
  return { title: 'Amazing Grace', credit: 'John Newton, 1779 / New Britain, 1829', k: 1, minor: false, meter: '3/4', sys: [
    { m: [M(N('D4', 1, 'A-')), M(N('G4', 2, 'ma-', 'G'), N('B4', .5, 'zing', '', { s: 1 }), N('G4', .5, '', '', { z: 1 })), M(N('B4', 2, 'grace'), N('A4', 1, 'how')), M(N('G4', 2, 'sweet', 'C'), N('E4', 1, 'the')), M(N('D4', 2, 'sound', 'G'), N('D4', 1, 'that'))] },
    { m: [M(N('G4', 2, 'saved'), N('B4', .5, 'a', '', { s: 1 }), N('G4', .5, '', '', { z: 1 })), M(N('B4', 2, 'wretch', 'Em'), N('A4', 1, 'like')), M(N('D5', 3, 'me', 'D', { t: 1 })), M(N('D5', 2, '', 'D7'), N('B4', 1, 'I'))] },
    { m: [M(N('D5', 1.5, 'once', 'G', { s: 1 }), N('B4', .5, '', '', { z: 1 }), N('D5', .5, 'was', '', { s: 1 }), N('B4', .5, '', '', { z: 1 })), M(N('G4', 2, 'lost'), N('D4', 1, 'but')), M(N('E4', 1.5, 'now', 'C', { s: 1 }), N('G4', .5, '', '', { z: 1 }), N('G4', .5, 'am', '', { s: 1 }), N('E4', .5, '', '', { z: 1 })), M(N('D4', 2, 'found', 'G'), N('D4', 1, 'was'))] },
    { m: [M(N('G4', 2, 'blind', 'Em'), N('B4', .5, 'but', '', { s: 1 }), N('G4', .5, '', '', { z: 1 })), M(N('B4', 2, 'now', 'D'), N('A4', 1, 'I')), M(N('G4', 3, 'see', 'G', { t: 1 })), { ...M(N('G4', 2, '')), br: '|]' }] }] }; })();

/* 광학 음악 인식(OMR): 모양만 보고 음표, 쉼표, 박자를 읽는다. AI를 쓰지 않는다 */
const OMR = (() => {
  const NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], pitch = k => { const n = 38 - k; return NAMES[((n % 7) + 7) % 7] + Math.floor(n / 7); };
  const ell = (a, b, r0, r1, tilt = .34) => { const P = [], c = Math.sqrt(1 - tilt * tilt), n = Math.ceil(Math.max(a, b) * r1) + 1; for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) { const u = dx * c - dy * tilt, v = dx * tilt + dy * c, r = Math.hypot(u / a, v / b); if (r >= r0 && r <= r1) P.push([dx, dy]); } return P; };

  const SH = {}; function shape(t, s) { const key = t + Math.round(s * 4); if (SH[key]) return SH[key]; const W = Math.round(s * 1.5), H = Math.round(s * 3.4), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#000'; x.translate(W / 2, H / 2); x.scale(s, s); const L = (a, b, q, d, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(q, d); x.stroke(); };
    if (t === '#') { L(-.2, -1.22, -.2, 1.4, .13); L(.2, -1.4, .2, 1.22, .13); L(-.48, -.3, .48, -.62, .3); L(-.48, .62, .48, .3, .3); }
    if (t === 'b') { L(-.36, -1.75, -.36, .6, .13); x.lineWidth = .2; x.beginPath(); x.moveTo(-.36, -.25); x.bezierCurveTo(0, -.62, .5, -.45, .34, -.05); x.bezierCurveTo(.25, .2, -.1, .42, -.36, .6); x.stroke(); }
    if (t === 'n') { L(-.27, -1.4, -.27, .62, .12); L(.27, -.62, .27, 1.4, .12); L(-.27, -.36, .27, -.56, .3); L(-.27, .56, .27, .36, .3); }
    const p = x.getImageData(0, 0, W, H).data, v = new Float32Array(W * H); let m = 0; for (let i = 0; i < v.length; i++) { v[i] = 1 - p[i * 4] / 255; m += v[i]; } m /= v.length; let q = 0; for (let i = 0; i < v.length; i++) { v[i] -= m; q += v[i] * v[i]; } return SH[key] = { W, H, v, q: Math.sqrt(q) }; }
  function like(A, w, h, T, cx, cy) { const x0 = Math.round(cx - T.W / 2), y0 = Math.round(cy - T.H / 2); let m = 0, n = T.W * T.H; const g = []; for (let y = 0; y < T.H; y++) for (let x = 0; x < T.W; x++) { const X = x0 + x, Y = y0 + y, v = X < 0 || Y < 0 || X >= w || Y >= h ? 0 : A[Y * w + X]; g.push(v); m += v; } m /= n; let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = g[i] - m; a += v * T.v[i]; b += v * v; } return b < 1 ? 0 : a / (Math.sqrt(b) * T.q); }

  function read(R, o = {}) {
    const { w, h, d, y: Y, s, x0, x1 } = R, at = (A, x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : A[y * w + x]; };
    const mean = (A, P, x, y) => { let t = 0; for (const [dx, dy] of P) t += at(A, x + dx, y + dy); return t / P.length; };
    const box = (A, xa, xb, ya, yb) => { let t = 0, n = 0; for (let y = Math.round(ya); y <= yb; y++) for (let x = Math.round(xa); x <= xb; x++) { t += at(A, x, y); n++; } return n ? t / n : 0; };

    /* 1. 오선 지우기: 위아래로 이어진 잉크가 없는 곳만 */
    const e = d.slice(), half = Math.round(s * .2) + (R.tiny ? 1 : 0), LY = [0, 1, 2, 3, 4].map(i => { const q = Y + i * s; return x => { let b = q, v = -1; for (let j = -2; j <= 2; j++) { const t = at(d, x, q + j) + at(d, x - 3, q + j) + at(d, x + 3, q + j) - Math.abs(j) * .02; if (t > v) { v = t; b = q + j; } } return b; }; });
    for (const f of LY) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(w - 1, Math.ceil(x1)); x++) { const q = Math.round(f(x)), near = z => { let v = 0; for (let i = -2; i <= 2; i++) v = Math.max(v, at(d, x + i, z)); return v; }, up = Math.max(near(q - half - 1), near(q - half - 2)), dn = Math.max(near(q + half + 1), near(q + half + 2)); const wide = Math.min(at(d, x, q - s * .17), at(d, x, q + s * .17)) > .54; if (up < .42 && dn < .42 && !wide) for (let j = -half; j <= half; j++) if (q + j >= 0 && q + j < h) e[(q + j) * w + x] = 0; }

    /* 음자리표, 조표, 박자표가 끝나는 곳 */
    const ink = (x, a = -1, b = 5) => { let t = 0; for (let y = Y + a * s; y <= Y + b * s; y++) t += at(e, x, y) > .3 ? 1 : 0; return t; }, blank = (xa, xb) => { for (let x = Math.round(xa); x < xb; x++) { let k = 0; for (let j = 0; j < s * .14; j++) k += ink(x + j) > 1 ? 1 : 0; if (!k) return x; } return Math.round(xb); };
    const clef = blank(x0 + s * 1.9, x0 + s * 3.1), POS = { '#': [0, 3, -1, 2, 5, 1, 4], b: [4, 1, 5, 2, 6, 3, 7] }, sigs = {};
    for (const t of ['#', 'b']) { const T = shape(t, s); let x = clef, n = 0, sum = 0; for (; n < 7; n++) { let b = 0, bx = 0; for (let q = n ? x + s * .62 : clef - s * .1; q <= (n ? x + s * 1.45 : clef + s * 1.9); q++) for (const j of [-.12, 0, .12]) { const yy = Y + (POS[t][n] / 2 + j) * s, v = Math.max(like(e, w, h, T, q, yy), like(d, w, h, T, q, yy) + .04); if (v > b) { b = v; bx = q; } } if (b < (R.tiny ? .5 : .56)) break; x = bx; sum += b; } sigs[t] = { n, x: n ? x + s * .62 : clef, v: n ? sum / n : 0 }; }
    const sig = sigs['#'].n && (sigs['#'].n * sigs['#'].v >= sigs.b.n * sigs.b.v) ? { ks: sigs['#'].n, x: sigs['#'].x } : sigs.b.n ? { ks: -sigs.b.n, x: sigs.b.x } : { ks: 0, x: clef };
    let start = sig.x, time = null; { let a = -1, b = 0; for (let x = Math.round(sig.x); x < sig.x + s * 3.4; x++) { const v = ink(x, 0, 4) > s * .5; if (v) { if (a < 0) { if (x > sig.x + s * 2.3) break; a = x; } b = x; } else if (a >= 0 && x - b > s * .16) break; }
      if (a >= 0 && (b - a) > s * .75 && (b - a) < s * 2.3) { const up = box(e, a, b, Y + .1 * s, Y + 1.9 * s), dn = box(e, a, b, Y + 2.1 * s, Y + 3.9 * s), over = box(e, a, b, Y - 1 * s, Y - .2 * s), under = box(e, a, b, Y + 4.3 * s, Y + 5 * s), thickv = (() => { let m = 0; for (let x = a; x <= b; x++) m = Math.max(m, ink(x, 0, 4)); return m / (4 * s); })(); o.dbg = { a, b, up, dn, over, under, thickv }; if (up > .24 && dn > .24 && over < .08 && under < .08 && thickv > .45) { time = { a, b }; start = b + s * .15; } } }

    /* 2. 까만 음표 머리 */
    let H = Score.heads(R, Y, s, x0, x1, true).filter(q => q.x > start + s * .3).map(q => ({ ...q, full: 1 }));

    /* 3. 세로줄: 음표 기둥과 마디줄 */
    const line = (x, y) => Math.max(at(d, x, y), at(d, x - 1, y) * .95, at(d, x + 1, y) * .95), faint = (x, ya, dir, lim) => { let y = ya, last = ya, miss = 0; while (Math.abs(y - ya) < lim && miss < 4) { const v = line(x, y), n = Math.min(at(d, x - s * .42, y), at(d, x + s * .42, y)); if (v > .3 || v - n > .11) { last = y; miss = 0; } else miss++; y += dir; } return last; };
    const colRun = (x, ya, dir, lim, th = .3) => { let y = ya, last = ya, miss = 0; while (Math.abs(y - ya) < lim && miss < 3) { const v = Math.max(at(d, x, y), at(d, x - 1, y) * .9, at(d, x + 1, y) * .9); if (v > th) { last = y; miss = 0; } else miss++; y += dir; } return last; };
    const rg = ell(s * .62, s * .45, .72, 1), og = ell(s * .62, s * .45, 1.45, 1.85), bulb = x => { for (const [sg, a, b] of [[-1, 5, 12], [1, -3, 4]]) for (let k = a; k <= b; k++) for (let t = .42; t <= .72; t += .06) { const X = x + sg * t * s, y = Y + k * s / 2, A = mean(d, rg, X, y); if (A > (R.tiny ? .5 : .58) && mean(e, og, X, y) < .3) return true; } return false; };
    const bars = []; { const P = []; for (let x = Math.round(start); x <= Math.min(w - 1, x1 + 2); x++) { let m = 0, n = 0; for (let y = Y + s * .15; y <= Y + 3.85 * s; y++) { n++; if (at(d, x, y) > .33) m++; } P.push([x, m / n]); }
      let fr = null; for (const [x, v] of [...P, [1e9, 0]]) { if (v > .9) { fr ||= [x, x]; fr[1] = x; } else { if (fr && fr[1] - fr[0] > s * .28) { const [a, b] = fr; H = H.filter(q => q.x < a - s * .7 || q.x > b + s * .7); } fr = null; } }
      let run = null; const done = r => { if (!r) return; const x = r.best[0], top = colRun(x, Y + s, -1, s * 4), bot = colRun(x, Y + 3 * s, 1, s * 4), hit = H.some(q => Math.abs(q.x - x) < s * 1.05 && (q.y > Y + 4 * s + s * .3 ? bot > Y + 4.4 * s : q.y < Y - .3 * s ? top < Y - .4 * s : true)); if (top > Y - s * .55 && bot < Y + 4.55 * s && !hit && !(r.n < s * .3 && bulb(x))) bars.push({ x, w: r.n }); };
      for (const [x, v] of P) { if (v > .9) { if (!run) run = { best: [x, v], n: 0 }; run.n++; if (v > run.best[1]) run.best = [x, v]; } else { done(run); run = null; } } done(run); }

    /* 4. 기둥 */
    const stem = q => { let best = null; for (const dir of [-1, 1]) for (let dx = s * .3; dx <= s * .85; dx++) { const x = Math.round(q.x - dir * dx), tip = (R.tiny ? faint : colRun)(x, Math.round(q.y + dir * s * .35), dir, s * 7), len = Math.abs(tip - q.y); let solid = 0, n = 0; for (let y = Math.min(tip, q.y); y <= Math.max(tip, q.y); y++) { n++; solid += at(d, x, y); } const v = len * (solid / Math.max(1, n)); if (len > s * 1.9 && (!best || v > best.v)) best = { x, tip, dir, len, v }; } return best; };
    for (const q of H) { q.st = stem(q); q.go = 0; for (const sg of [-1, 1]) for (let dy = -.7; dy <= .7; dy += .1) q.go = Math.max(q.go, box(e, q.x + sg * s * 1.02 - 1, q.x + sg * s * 1.02 + 1, q.y + dy * s - 2, q.y + dy * s + 2)); }
    H = H.filter(q => !H.some(t => t !== q && t.st && q.st && Math.abs(t.st.x - q.st.x) < s * .35 && Math.abs(t.y - q.y) > s * 1.4 && (t.go < q.go || t.go === q.go && t.v > q.v)));   // 이음대 끝을 머리로 잘못 본 것 빼기
    H = H.filter(q => q.st ? true : q.v > .9 && q.y < Y + 6 * s && q.go < .5);
    for (let i = bars.length - 1; i >= 0; i--) if (H.some(q => q.st && Math.abs(q.st.x - bars[i].x) < 3)) bars.splice(i, 1);
    const fat = bars.filter(b => b.w > s * .32); H = H.filter(q => !fat.some(b => Math.abs(b.x - q.x) < b.w / 2 + s * .9));

    /* 5. 기둥 끝의 꼬리와 이음대 */
    const thick = (x, q, lim = 2.2) => { const a = q.st.tip - q.st.dir * s * .4 * -1, L = []; let run = 0; const ya = q.st.tip + q.st.dir * s * .45, yb = q.y + q.st.dir * s * .95, n = Math.min(Math.abs(yb - ya), s * (lim + .45)); for (let i = 0; i <= n; i++) { const y = ya - q.st.dir * i, v = Math.max(at(e, x, y), (at(e, x - 1, y) + at(e, x + 1, y)) / 2); if (v > .5) run++; else { if (run) L.push(run); run = 0; } } if (run) L.push(run); let c = 0; for (const r of L) { const t = r / s; c += t < .26 ? 0 : t < .86 ? 1 : t < 1.6 ? 2 : 3; } return c; };
    const linked = (a, b) => { if (!a?.st || !b?.st || a.st.dir !== b.st.dir || b.st.x - a.st.x > s * 9 || bars.some(q => q.x > a.st.x + 2 && q.x < b.st.x - 2)) return 0; let ok = 0, n = 0; for (let t = .12; t <= .88; t += .04) { const x = a.st.x + (b.st.x - a.st.x) * t, y = a.st.tip + (b.st.tip - a.st.tip) * t; let v = 0; for (let j = -.25; j <= .75; j += .08) v = Math.max(v, at(e, x, y - a.st.dir * j * s)); n++; if (v > .55) ok++; } return ok / n > .9 ? 1 : 0; };
    let full = []; const tails = () => { H.sort((a, b) => a.x - b.x); full = H.filter(q => q.full); full.forEach((q, i) => { q.L = linked(full[i - 1], q); q.R = linked(q, full[i + 1]); });
    for (const q of H) { q.b = 0; if (!q.full || !q.st) continue; const X = q.st.x;
      if (q.L || q.R) { const near = (sg, on) => { const v = [.28, .4, .52].map(t => thick(X + sg * t * s, q)).sort(); return on ? Math.max(1, v[1]) : v[1]; }; q.b = Math.max(q.L ? near(-1, 1) : q.R ? Math.min(3, near(-1, 0)) : 0, q.R ? near(1, 1) : Math.min(3, near(1, 0)), 1); if (!q.L && q.R) q.b = near(1, 1); if (q.L && !q.R) q.b = near(-1, 1); }
      else { const a = q.st.tip, z = q.st.dir, far = a - z * Math.min(s * 2.6, Math.max(s * .8, Math.abs(q.y - a) - s * 1.4)), ya = Math.min(a, far), yb = Math.max(a, far); let cols = 0, lines = 0; for (let t = .16; t <= .6; t += .06) { let v = 0; for (let y = ya; y <= yb; y++) v = Math.max(v, at(e, X + t * s, y)); if (v > (R.tiny ? .3 : .42)) cols++; } let run = 0; for (let y = ya; y <= yb; y++) { const v = at(e, X + .3 * s, y); if (v > .42) run++; else { if (run > s * .15) lines++; run = 0; } } if (run > s * .15) lines++; q.b = cols >= 6 ? (lines >= 2 && box(e, X + .2 * s, X + .7 * s, ya, yb) > .34 ? 2 : 1) : 0; q.flag = q.b; } } };
    tails();

    const speck = (x, y, lim) => comps(e, R.tiny ? .36 : .4, Math.max(lim, x - s * .8), x + s * .8, y - s * .8, y + s * .8).some(t => t.w < .78 && t.h < .78 && t.a <= x + 2 && t.b >= x - 2 && t.t <= y + s * .3 && t.u >= y - s * .3);
    const dot = ell(s * .17, s * .17, 0, 1, 0), moat = ell(s * .17, s * .17, 2.3, 3, 0);
    /* 6. 남은 모양에서 쉼표 찾기 */
    let r, rests = []; const wipe = (xa, xb, ya, yb) => { for (let y = Math.max(0, Math.round(ya)); y <= Math.min(h - 1, yb); y++) for (let x = Math.max(0, Math.round(xa)); x <= Math.min(w - 1, xb); x++) r[y * w + x] = 0; };
    const comps = (A, th, xa, xb, ya, yb) => { const seen = new Uint8Array(w * h), O = []; xa = Math.max(0, Math.round(xa)); ya = Math.max(0, Math.round(ya)); xb = Math.min(w - 1, Math.round(xb)); yb = Math.min(h - 1, Math.round(yb)); for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { if (seen[y * w + x] || A[y * w + x] <= th) continue; const st = [y * w + x], c = { a: x, b: x, t: y, u: y, n: 0, sx: 0, sy: 0 }; seen[y * w + x] = 1; while (st.length) { const p = st.pop(), X = p % w, Z = (p - X) / w; c.n++; c.sx += X; c.sy += Z; if (X < c.a) c.a = X; if (X > c.b) c.b = X; if (Z < c.t) c.t = Z; if (Z > c.u) c.u = Z; for (let j = -2; j <= 2; j++) for (let i = -1; i <= 1; i++) { const nx = X + i, ny = Z + j; if (nx < xa || ny < ya || nx > xb || ny > yb) continue; const q = ny * w + nx; if (!seen[q] && A[q] > th) { seen[q] = 1; st.push(q); } } } c.w = (c.b - c.a + 1) / s; c.h = (c.u - c.t + 1) / s; c.cx = c.sx / c.n; c.cy = c.sy / c.n; c.den = c.n / ((c.b - c.a + 1) * (c.u - c.t + 1)); O.push(c); } return O; };
    const pillar = c => { let m = 0; for (let x = c.a; x <= c.b; x++) { let run = 0; for (let y = c.t; y <= c.u; y++) { if (at(r, x, y) > (R.tiny ? .55 : .3)) { run++; m = Math.max(m, run); } else run = 0; } } return m / s; };
    const signs = () => { for (const q of H) { q.a = null; let b = R.tiny ? .56 : .6; for (const t of ['#', 'b', 'n']) { const T = shape(t, s); for (let x = q.x - s * 2.1; x <= q.x - s * .95; x++) { if (x < start) continue; for (const j of [-.12, 0, .12]) { const v = Math.max(like(e, w, h, T, x, q.y + j * s), like(d, w, h, T, x, q.y + j * s)); if (v > b) { b = v; q.a = t; q.ax = x; } } } } } };
    const look = () => { r = e.slice(); signs();
    for (const q of H) { const a = q.whole ? 1 : .78; wipe(q.x - s * a, q.x + s * a, q.y - s * .62, q.y + s * .62); if (q.st) { wipe(q.st.x - s * .2, q.st.x + s * .2, Math.min(q.y, q.st.tip - 2), Math.max(q.y, q.st.tip + 2)); if (q.flag) wipe(q.st.x, q.st.x + s * 1.15, Math.min(q.st.tip, q.st.tip - q.st.dir * s * 2.9), Math.max(q.st.tip, q.st.tip - q.st.dir * s * 2.9)); } if (q.a) wipe(q.ax - s * .65, q.ax + s * .65, q.y - s * 1.9, q.y + s * 1.6); if (q.dot) wipe(q.dx - s * .3, q.dx + s * .3, q.y - s, q.y + s * .5); }
    full.forEach((q, i) => { const n = full[i + 1]; if (q.R) for (let x = q.st.x; x <= n.st.x; x++) { const y = q.st.tip + (n.st.tip - q.st.tip) * (x - q.st.x) / (n.st.x - q.st.x); wipe(x, x, Math.min(y + q.st.dir * s * .5, y - q.st.dir * s * 1.7), Math.max(y + q.st.dir * s * .5, y - q.st.dir * s * 1.7)); } });
    for (const b of bars) wipe(b.x - s * .3, b.x + s * .3, Y - s, Y + 5 * s);
    rests = []; for (const c of comps(r, R.tiny ? .3 : .4, start, x1, Y - s * .4, Y + s * 4.4)) { const mid = (c.cy - Y) / s, top = (c.t - Y) / s, bot = (c.u - Y) / s; let t = 0;
      const tall = c.h > 2.05 ? pillar(c) : 0; if (c.h > .3 && c.h < .95 && c.w > .8 && c.w < 1.8 && c.w > c.h * 1.4 && c.den > .68) t = bot > 1.7 && bot < 2.3 ? 2 : top > .75 && top < 1.35 && bot < 1.95 ? 4 : 0;
      else if (c.h > 2.35 && c.h < 3.6 && c.w > .5 && c.w < 1.6 && mid > 1.3 && mid < 2.7 && (c.den > .36 && tall < 2.3 || c.den > .395 && tall < 2.85)) t = 1;
      else if (c.h > (R.tiny ? .7 : 1.15) && c.h <= 2.35 && c.w > .5 && c.w < 1.5 && mid > 1 && mid < 2.7 && top > .5 && top < 1.5) t = .5;
      if (t) rests.push({ x: (c.a + c.b) / 2, r: 1, d: t, c }); }
    for (const t of rests) { let best = 0; for (let x = t.c.b + s * .15; x < t.c.b + s * .9; x++) for (const yy of [1.5, 1.4, 1.6]) { const v = mean(d, dot, x, Y + yy * s) - mean(e, moat, x, Y + yy * s) * 1.3; if (v > best && speck(x, Y + yy * s, t.c.b + 2)) best = v; } if (best > (R.tiny ? .34 : .5)) { t.d *= 1.5; t.dot = 1; } } };
    for (const q of H) { q.dot = 0; } look();

    /* 7. 속이 빈 음표 머리 */
    const ring = ell(s * .62, s * .45, .72, 1), core = ell(s * .62, s * .45, 0, .42), out = ell(s * .62, s * .45, 1.45, 1.85), body = ell(s * .58, s * .36, 0, 1), wr = ell(s * .86, s * .5, .74, 1, 0), wo = ell(s * .86, s * .5, 1.35, 1.65, 0), C = [];
    const busy = (x, y) => full.some((q, i) => { const n = full[i + 1]; if (q.R && x > q.st.x - s * .75 && x < n.st.x + s * .75) { const t = Math.min(1, Math.max(0, (x - q.st.x) / (n.st.x - q.st.x))), b = q.st.tip + (n.st.tip - q.st.tip) * t, k = (b - y) * q.st.dir; if (k > -s * .7 && k < s * 2.1) return true; } return q.flag && x > q.st.x - s * .2 && x < q.st.x + s * 1.1 && (q.st.tip - y) * q.st.dir > -s * .5 && (q.st.tip - y) * q.st.dir < s * 3; });
    for (let k = -4; k <= 12; k++) { const y = Y + k * s / 2; for (let x = Math.round(start + s * .4); x < x1 - s * .5; x++) { if (busy(x, y) || rests.some(t => x > t.c.a - s * .1 && x < t.c.b + s * .1) || H.some(q => Math.abs(q.x - x) < s * 1.05 && Math.abs(q.y - y) < s * 1.4) || bars.some(b => Math.abs(b.x - x) < b.w / 2 + s * .6)) continue;
      const A = mean(d, ring, x, y); if (A < (R.tiny ? .36 : .5)) continue; const c = mean(d, core, x, y), O = mean(e, out, x, y), B = mean(d, body, x, y); if (O > .27 || B > .88) continue; const W = mean(d, wr, x, y) - mean(e, wo, x, y); const v = A - O - Math.max(0, c - A) * .6 + (A - c) * .3; C.push({ x, y, k, v, A, O, c, B, W }); } }
    const lone = c => { const L = comps(e, R.tiny ? .3 : .4, c.x - s * 1.6, c.x + s * 1.6, c.y - s * 1.3, c.y + s * 1.3).filter(t => t.n > s * .6 && Math.abs(t.cx - c.x) < s * 1.1); if (!L.length) return false; const a = Math.min(...L.map(t => t.a)), b = Math.max(...L.map(t => t.b)), W = (b - a + 1) / s, H1 = (Math.max(...L.map(t => t.u)) - Math.min(...L.map(t => t.t)) + 1) / s; return W > 1.15 && W < 2.2 && H1 > .7 && H1 < 1.5 && Math.abs((a + b) / 2 - c.x) < s * .5; };
    C.sort((a, b) => b.v - a.v); const hol = []; for (const c of C) if (hol.every(q => Math.hypot(q.x - c.x, q.y - c.y) > s * 1.2)) hol.push(c);
    const late = hol.filter(c => c.B > .64 && c.c > .62 && c.v > .34 && (c.st = stem(c)) && c.st.len > s * 2.3 && !full.some(q => q.st && Math.abs(q.st.x - c.st.x) < s * .35)); if (late.length) { for (const c of late) { H.push({ x: c.x, y: c.y, k: c.k, p: pitch(c.k), full: 1, st: c.st, v: c.v }); hol.splice(hol.indexOf(c), 1); } tails(); look(); }
    for (const c of hol) { if (busy(c.x, c.y)) continue; c.st = stem(c); if (c.st && full.some(q => q.st && Math.abs(q.st.x - c.st.x) < s * .35)) continue; const low = c.k > 9 || c.k < 0, okst = c.st && c.st.len > s * 2.3 && (!low || (c.k > 9 ? c.st.dir < 0 && c.st.tip < Y + 3 * s : c.st.dir > 0 && c.st.tip > Y + s * .8)); const isHalf = okst && c.v > (R.tiny ? .24 : .34), isWhole = !c.st && !low && c.W > .2 && c.v > .2 && lone(c); if (!isHalf && !isWhole) continue; H.push({ x: c.x, y: c.y, k: c.k, p: pitch(c.k), full: 0, st: c.st, v: c.v, whole: !c.st }); }
    H.sort((a, b) => a.x - b.x);

    /* 8. 점 */
    for (const q of H) { const y0 = q.k % 2 === 0 ? q.y - s * .5 : q.y; let best = 0, bx = 0; const nx = H.find(t => t.x > q.x + s * .5)?.x ?? 1e9; for (let x = q.x + s * (q.full ? .85 : q.whole ? 1.1 : .9); x < Math.min(q.x + s * 1.75, nx - s * .75); x++) for (let j = -3; j <= 3; j++) { if (q.flag && Math.abs(x - q.st.x) < s * .2 || bars.some(b => Math.abs(b.x - x) < s * .4)) continue; const v = mean(d, dot, x, y0 + j) - mean(e, moat, x, y0 + j) * 1.3; if (v > best) { best = v; bx = x; } } q.dv = best; q.dot = best > (R.tiny ? .34 : .5) && speck(bx, y0, q.x + s * .74) ? 1 : 0; q.dx = bx; }

    look();

    /* 9. 이음줄: 두 음표를 잇는 얇은 활. 아래 경계에서 잘린 것은 가사 글자의 윗부분(ㅇ, ㅍ)이라 뺀다 */
    const arcs = comps(r, R.tiny ? .28 : .35, x0 + s * 2.4, x1 + s, Y - s * 3, Y + s * 7).filter(c => c.w > .7 && c.h < 1.5 && c.u < Math.round(Y + s * 7) - 1 && c.w > c.h * 1.15 && c.den < .72 && !(c.w < 1.6 && c.h < .45 && c.cy > Y + 5.4 * s && c.den > .6));
    return { comps, heads: H, bars, rests, arcs, sig, time, start, e, left: r, Y, s, w, h };
  }

  function events(o) { const E = [...o.heads.map(q => ({ x: q.x, k: q.k, p: q.p, q, d: (q.whole ? 4 : q.full ? 1 / 2 ** q.b : 2) * (q.dot ? 1.5 : 1) })), ...o.rests].sort((a, b) => a.x - b.x); const B = o.bars.map(b => b.x).sort((a, b) => a - b), M = [[]]; let j = 0; for (const v of E) { while (j < B.length && v.x > B[j]) { if (M[M.length - 1].length) M.push([]); j++; } M[M.length - 1].push(v); } return M.filter(m => m.length); }
  return { read, events, pitch };
})();

/* 코드 글자 읽기: 오선 위 글자를 하나씩 떼어, 그려 둔 글자 본과 견준다 */
const Chord = (() => {
  const FONTS = ['Arial, Helvetica, sans-serif', '"Times New Roman", Times, serif', 'bold Arial, Helvetica, sans-serif', 'bold "Times New Roman", Times, serif', 'PaperMid, "Malgun Gothic", sans-serif'];
  const BIG = ['A', 'B', 'C', 'D', 'E', 'F', 'G'], MARK = ['#', 'b', '/'], DIG = ['2', '4', '5', '6', '7', '9', '1', '3', 'M'], TAIL = ['m', 'm7', '7', 'sus4', '(sus4)', 'sus', 'M7', 'maj7', 'sus2', '2', '4', '6', '9', 'add9', 'add2', '(add9)', 'm9', 'm6', 'dim', 'dim7', 'aug', '+', '7sus4', 'm7(b5)', 'm7b5', 'maj9', 'M9', 'm11', '11', '13', '5', '(9)', 'mM7'], S = 26;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  const norm = v => { let m = 0; for (const t of v) m += t; m /= v.length; let q = 0; const o = new Float32Array(v.length); for (let i = 0; i < v.length; i++) { o[i] = v[i] - m; q += o[i] ** 2; } q = Math.sqrt(q) || 1; for (let i = 0; i < o.length; i++) o[i] /= q; return o; }, dotp = (a, b) => { let t = 0; for (let i = 0; i < a.length; i++) t += a[i] * b[i]; return t; };
  /* 한 덩어리를 W×S 칸으로 맞춰 줄인다 */
  function fit(A, w, b, W = S) { const o = new Float32Array(W * S), kx = (b.x1 - b.x0) / W, ky = (b.y1 - b.y0) / S; for (let j = 0; j < S; j++) for (let i = 0; i < W; i++) { let t = 0, n = 0; for (let y = b.y0 + j * ky; y < b.y0 + (j + 1) * ky + .01; y += Math.max(.5, ky / 3)) for (let x = b.x0 + i * kx; x < b.x0 + (i + 1) * kx + .01; x += Math.max(.5, kx / 3)) { t += A[Math.floor(y) * w + Math.floor(x)] || 0; n++; } o[j * W + i] = t / n; } return o; }
  const soft = (v, W = S) => { const o = new Float32Array(v.length); for (let j = 0; j < S; j++) for (let i = 0; i < W; i++) { let t = 0, n = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const X = i + x, Y = j + y, k = x && y ? .5 : x || y ? 1 : 2; if (X < 0 || Y < 0 || X >= W || Y >= S) { n += k; continue; } t += v[Y * W + X] * k; n += k; } o[j * W + i] = t / n; } return o; };
  const MEM = {}; function print(t, font, W = S) { const key = t + font + W; if (MEM[key] !== undefined) return MEM[key]; const px = 64, x = cv(Math.ceil(px * (t.length * .9 + 1)), 110), bold = font.startsWith('bold '); x.fillStyle = '#000'; x.strokeStyle = '#000'; const f = bold ? font.slice(5) : font;
    if (t === '#' || t === 'b') { const L = (a, b, c, d, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }, k = bold ? 1.4 : 1; if (t === '#') { L(16, 22, 16, 88, 4 * k); L(32, 16, 32, 82, 4 * k); L(6, 46, 42, 34, 9 * k); L(6, 70, 42, 58, 9 * k); } else { L(10, 8, 10, 84, 5 * k); x.lineWidth = 7 * k; x.beginPath(); x.moveTo(10, 54); x.bezierCurveTo(24, 40, 42, 44, 34, 62); x.bezierCurveTo(30, 72, 18, 78, 10, 84); x.stroke(); } }
    else { x.font = `${bold ? 'bold ' : ''}${px}px ${f}`; x.fillText(t, 8, 80); }
    const d = x.getImageData(0, 0, x.canvas.width, 110).data, w = x.canvas.width, a = new Float32Array(w * 110); let x0 = w, x1 = 0, y0 = 110, y1 = 0; for (let i = 0; i < a.length; i++) { a[i] = d[i * 4 + 3] / 255; if (a[i] > .4) { const X = i % w, Y = (i - X) / w; x0 = Math.min(x0, X); x1 = Math.max(x1, X + 1); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y + 1); } }
    return MEM[key] = x1 <= x0 ? null : { v: norm(soft(fit(a, w, { x0, x1, y0, y1 }, W), W)), r: (x1 - x0) / (y1 - y0) }; }
  function best(A, w, b, list, W = S) { const v = norm(soft(fit(A, w, b, W), W)), r = (b.x1 - b.x0) / (b.y1 - b.y0), R = []; for (const t of list) { let m = -1; for (const f of FONTS) { const p = print(t, f, W); if (!p) continue; m = Math.max(m, dotp(v, p.v) - Math.min(.5, Math.abs(Math.log(r / p.r)) * (W === S ? .32 : .5))); } R.push([m, t]); } return R.sort((a, b) => b[0] - a[0]); }

  /* q = OMR.read 결과. 코드 줄에서 [{x, c}] 를 돌려준다 */
  function read(R, q) {
    const s = R.s, lim = q.Y - s * .35, th = R.tiny ? .27 : .42; let C = q.comps(R.d, th, 0, R.w, 0, lim).filter(c => c.h > .25 || c.w > .25).map(c => ({ x0: c.a, x1: c.b + 1, y0: c.t, y1: c.u + 1, n: c.n, h: c.u - c.t + 1 }));
    C = C.filter(c => !q.heads.some(h => c.x0 < h.x + s && c.x1 > h.x - s && c.y1 > h.y - s * .6) && c.y1 < lim - 1 || c.h > s * 1.2 && c.y1 < q.Y - s * .5); if (!C.length) return [];
    /* 큰 글자가 늘어선 줄 찾기 */
    const H = C.filter(c => c.h > s * .9 && c.h < s * 3.6).map(c => c.h).sort((a, b) => a - b); if (!H.length) return []; let cap = 0, base = 0, top = -1;
    const LT = C.filter(c => c.h > s * .9 && c.h < s * 3.2 && best(R.d, R.w, c, BIG)[0][0] > .55); for (const c of LT) { const G = LT.filter(t => Math.abs(t.h - c.h) < c.h * .13 && Math.abs(t.y1 - c.y1) < c.h * .16), near = G.length + c.y1 / 1e4; if (near > top) { top = near; cap = G.map(t => t.h).sort((a, b) => a - b)[G.length >> 1]; base = G.map(t => t.y1).sort((a, b) => a - b)[G.length >> 1]; } }
    if (top < 1) return []; C = C.filter(c => c.y1 > base - cap * 1.45 && c.y0 < base + cap * .2 && c.y1 < base + cap * .6).sort((a, b) => a.x0 - b.x0);
    /* 끊어진 획 잇기: 위아래로 겹친 조각, 빗금을 따라 올라가는 조각 */
    for (let go = true; go;) { go = false; C.sort((a, b) => a.x0 - b.x0); for (let i = 0; i < C.length && !go; i++) for (let j = i + 1; j < C.length && C[j].x0 < C[i].x1 + 5; j++) { const a = C[i], b = C[j], ov = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), w = Math.min(a.x1 - a.x0, b.x1 - b.x0), small = a.h < cap * .5 && b.h < cap * .5; const col = ov > w * .5 && (a.h < cap * .8 || b.h < cap * .8), slash = small && ov > -4 && b.y1 < a.y0 + cap * .18 && b.y1 > a.y0 - cap * .22 && a.x1 - a.x0 < cap * .3 && b.x1 - b.x0 < cap * .3;
      if (col || slash) { a.x0 = Math.min(a.x0, b.x0); a.x1 = Math.max(a.x1, b.x1); a.y0 = Math.min(a.y0, b.y0); a.y1 = Math.max(a.y1, b.y1); a.h = a.y1 - a.y0; C.splice(j, 1); go = true; break; } } }
    /* 서로 붙어 버린 글자 떼기 */
    const ALL = [...BIG, ...MARK, 'm', '7', '9', '6'], tight = (x0, x1, y0, y1) => { const b = { x0: x1, x1: x0, y0: y1, y1: y0 }; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (R.d[y * R.w + x] > th + .08) { if (x < b.x0) b.x0 = x; if (x + 1 > b.x1) b.x1 = x + 1; if (y < b.y0) b.y0 = y; if (y + 1 > b.y1) b.y1 = y + 1; } b.h = b.y1 - b.y0; return b.x1 > b.x0 && b.h > cap * .3 ? b : null; };
    const val = b => { const [v, t] = best(R.d, R.w, b, ALL)[0], big = BIG.includes(t), ok = big || DIG.includes(t) ? b.h > cap * .55 && b.h < cap * 1.2 && (!big || Math.abs(b.h - cap) < cap * .2) : t === '/' ? Math.abs(b.h - cap) < cap * .35 : t === 'm' ? b.h < cap * .85 : b.h > cap * .5; return ok ? v : v - .35; };
    const cut = (c, n = 0) => { const w = c.x1 - c.x0; if (n > 3 || w < cap * .86 || c.h < cap * .7) return [c]; const whole = val(c); let bst = null; const ink = x => { let t = 0; for (let y = c.y0; y < c.y1; y++) t += R.d[y * R.w + x]; return t; }; const P = []; for (let x = c.x0 + Math.round(cap * .18); x < c.x1 - cap * .18; x++) P.push([ink(x), x]); const low = P.filter(([v, x]) => P.every(([u, z]) => Math.abs(z - x) > 2 || u >= v)).sort((a, b) => a[0] - b[0]).slice(0, 8);
      for (const [, x] of low) { const a = tight(c.x0, x, c.y0, c.y1), b = tight(x, c.x1, c.y0, c.y1); if (!a || !b) continue; const a2 = a.y1 > base + cap * .08 ? tight(a.x0, a.x1, a.y0, Math.round(base + cap * .03)) : null, va = Math.max(val(a), a2 ? val(a2) - .02 : -1), wb = b.x1 - b.x0, vb = wb > cap * 1.05 ? Math.max(.5, val(b)) : val(b), v = (va + vb) / 2; if (!bst || v > bst.v) bst = { v, a, b }; } return bst && bst.v > Math.max(R.tiny ? .36 : .45, whole + .02) ? [bst.a, ...cut(bst.b, n + 1)] : [c]; };
    C = C.flatMap(c => cut(c));
    C = C.map(c => { if (c.y1 > base + cap * .1 && Math.abs(c.y0 - (base - cap)) < cap * .2) { const t = tight(c.x0, c.x1, c.y0, Math.round(base + cap * .03)); if (t && best(R.d, R.w, t, BIG)[0][0] > Math.max(.55, best(R.d, R.w, c, ['/'])[0][0] + .05)) return t; } return c; });   // 빗금 발끝이 딸려 온 글자 다듬기
    const T = []; for (const c of C) { const full = Math.abs(c.h - cap) < cap * .16 && Math.abs(c.y1 - base) < cap * .17, b = best(R.d, R.w, c, [...BIG, ...MARK]), o = { ...c }; const r = (c.x1 - c.x0) / c.h;
      const mk = best(R.d, R.w, c, MARK)[0], bg = best(R.d, R.w, c, BIG)[0], dg = best(R.d, R.w, c, DIG)[0], pv = T[T.length - 1], tied = pv && pv.k !== '/' && c.x0 - pv.x1 < cap * .3; if (tied && dg[0] > .45 && dg[0] > bg[0] - .03 && dg[0] > mk[0] - .03) o.k = '?'; else if (full && (tied || pv && pv.k === '/' && c.x0 - pv.x1 < cap * .4 ? bg[0] > .48 && bg[0] >= mk[0] - (r > .45 ? .06 : -.02) : bg[0] > .36)) { o.k = 'L'; o.t = bg[1]; o.v = bg[0]; } else if (o.dbg = [bg, mk, dg, full].join(), 0) ; else if (mk[0] > .4 && c.h > cap * .55 && (mk[1] !== '/' || c.h > cap * .82 && r > .16 && r < .75)) { o.k = mk[1] === '/' ? '/' : 'A'; o.t = mk[1]; } else o.k = '?'; T.push(o); }
    read.T = T; read.cap = [cap, base]; const out = []; let cur = null, want = false; const close = () => { if (cur) { cur.tail = tail(R, cur, cap); out.push(cur); } cur = null; };
    for (const t of T) { if (t.k === 'L') { if (cur && want) { cur.bass = t.t; cur.last = t; want = false; cur.bx = t.x1; } else { close(); cur = { x: t.x0, root: t.t, last: t, rest: [], x1: t.x1 }; } continue; } if (!cur) continue; const gap = t.x0 - cur.last.x1; if (gap > cap * 1.1) { close(); continue; }
      if (t.k === '/' && !cur.bass) { want = true; cur.last = t; } else if (t.k === 'A' && gap < cap * .35 && (cur.last.k === 'L')) { if (cur.bass) cur.ba = t.t; else cur.acc = t.t; cur.last = t; } else if (!cur.bass && !want) { cur.rest.push(t); cur.last = t; } }
    close(); return out.map(c => ({ x: c.x, x1: Math.max(c.last.x1, c.x1), c: c.root + (c.acc || '') + c.tail + (c.bass ? '/' + c.bass + (c.ba || '') : '') }));
  }
  function tail(R, c, cap) { if (!c.rest.length) return ''; const b = { x0: Math.min(...c.rest.map(t => t.x0)), x1: Math.max(...c.rest.map(t => t.x1)), y0: Math.min(...c.rest.map(t => t.y0)), y1: Math.max(...c.rest.map(t => t.y1)) }; const L = best(R.d, R.w, b, TAIL, 52); c.L = L.slice(0, 3); return L[0][0] > .22 ? L[0][1].replace(/^\((sus4|add9|9)\)$/, '$1').replace(/b5/, 'b5') : ''; }
  return { read };
})();

/* 악보 한 벌 읽기: 음표(OMR) + 코드(Chord) + 가사(글자 인식)를 합쳐 곡 자료로 만든다 */
const Reader = (() => {
  const DIR = '/score/';
  let wk = null;
  /* 글자 인식(Tesseract). 악보를 올렸을 때만 site/score/에서 3MB쯤 받는다. 그림은 어디로도 보내지 않는다 */
  async function letters() {
    if (wk) return wk; return wk = (async () => {
      if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + 'tess.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('tess')); }; document.head.append(s); });
      const at = location.origin + DIR, w = await Tesseract.createWorker('kor', 1, { workerPath: at + 'tess-worker.js', workerBlobURL: false, corePath: at + 'tess-core.js', langPath: at.slice(0, -1), cacheMethod: 'none', gzip: true });
      await w.setParameters({ tessedit_pageseg_mode: '6' }); return w; })().catch(e => { wk = null; throw e; });
  }
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  async function symbols(c) { const w = await letters(), { data } = await w.recognize(c, {}, { blocks: true, text: true }); return (data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).map(l => ({ t: l.text.trim(), y: (l.bbox.y0 + l.bbox.y1) / 2, h: l.bbox.y1 - l.bbox.y0, c: l.confidence, s: l.words.flatMap(w => w.symbols.map(s => ({ t: s.text, x: (s.bbox.x0 + s.bbox.x1) / 2, w: s.bbox.x1 - s.bbox.x0, h: s.bbox.y1 - s.bbox.y0, y: (s.bbox.y0 + s.bbox.y1) / 2, c: s.confidence }))) })); }

  /* 가사: 음표를 지운 그림에서 읽어 가까운 음표에 하나씩 붙인다 */
  async function lyrics(R, q, E) {
    const y0 = Math.round(Math.max(R.y + 4 * R.s + R.s * .55, 0)), H = R.h - y0; if (H < R.s * 1.1) return; const A = q.left.slice();
    for (const a of q.arcs) if (a.use) for (let y = a.t - 1; y <= a.u + 1; y++) for (let X = a.a - 1; X <= a.b + 1; X++) if (y >= 0 && y < R.h && X >= 0 && X < R.w) A[y * R.w + X] = 0;
    const N = E.filter(e => !e.r); if (!N.length) return; const from = Math.max(0, Math.round(Math.min(q.start, N[0].x - R.s * 3)));      // 음자리표 꼬리는 글자가 아니다
    // 글자 사이가 아주 넓으면 줄을 놓친다. 빈 사이를 한 칸으로 좁혀 읽히고 글자 자리(X)는 되돌린다
    const X = []; for (let u = from, gap = 0; u < R.w; u++) { let t = 0; for (let y = 0; y < H && !t; y++) if (A[(y + y0) * R.w + u] > .3) t = 1; gap = t ? 0 : gap + 1; if (gap <= R.s * .9) X.push(u); } if (!X.length) return;
    const W = X.length + 40, c = Score.canvas(W, H + 20), x = c.getContext('2d'), m = x.createImageData(W, H + 20); m.data.fill(255); for (let y = 0; y < H; y++) for (let i = 0; i < X.length; i++) { const v = 255 - 255 * Math.min(1, A[(y + y0) * R.w + X[i]]), j = ((y + 10) * W + i + 20) * 4; m.data[j] = m.data[j + 1] = m.data[j + 2] = v; } x.putImageData(m, 0, 0); const real = v => X[Math.max(0, Math.min(X.length - 1, Math.round(v - 20)))];
    const lines = (await symbols(c)).map(l => ({ ...l, s: l.s.map(s => ({ ...s, x: real(s.x) })).filter(s => /[가-힣A-Za-z’'\-–—~]/.test(s.t) && s.x > N[0].x - R.s * 2.2) })).filter(l => l.s.some(s => /[가-힣]/.test(s.t)) || l.s.filter(s => /[A-Za-z]/.test(s.t)).length > 3).sort((a, b) => a.y - b.y); if (!lines.length) return;
    const big = med(lines.flatMap(l => l.s.filter(s => /[가-힣]/.test(s.t)).map(s => s.h)).concat(R.s)), keep = []; for (const l of lines) { const p = keep[keep.length - 1]; if (p && Math.abs(p.y - l.y) < big * .55) { if (l.s[0].x < p.s[0].x) p.s.unshift(...l.s); else p.s.push(...l.s); } else keep.push(l); }
    keep.forEach((l, v) => { let S = l.s.filter(s => /[\-–—~]/.test(s.t) || s.h > big * .45).map(s => ({ ...s, t: /[\-–—~]/.test(s.t) ? '-' : s.t })); const U = []; for (const s of S) { const p = U[U.length - 1]; if (p && /[A-Za-z]/.test(s.t) && /[A-Za-z’']$/.test(p.t) && s.x - s.w / 2 - p.r < R.s * .35) { p.t += s.t; p.r = s.x + s.w / 2; p.x = (p.l + p.r) / 2; } else U.push({ t: s.t, x: s.x, l: s.x - s.w / 2, r: s.x + s.w / 2 }); }
      if (!U.length) return; const at = blocks(A, R, y0 - 10 + l.s.reduce((a, s) => Math.min(a, s.y - s.h / 2), 1e9), y0 - 10 + l.s.reduce((a, s) => Math.max(a, s.y + s.h / 2), 0), Math.min(...U.map(u => u.l)) - big * .4, big, U.length); if (at) U.forEach((u, i) => { u.x = at[i]; }); else for (let i = 1; i < U.length; i++) if (U[i].x < U[i - 1].x + big * .5) U[i].x = U[i - 1].x + big * .5; mend(U); const n = U.length, M = N.length, D = [...Array(n + 1)].map(() => new Float64Array(M + 1).fill(1e9)), B = [...Array(n + 1)].map(() => new Uint8Array(M + 1)); for (let j = 0; j <= M; j++) D[0][j] = 0; for (let i = 1; i <= n; i++) for (let j = 1; j <= M; j++) { const d = Math.abs(U[i - 1].x - N[j - 1].x) / R.s, hold = N[j - 1].cont && U[i - 1].t !== '-' ? 1.1 : 0, a = D[i - 1][j - 1] + d * d * .2 + d * .3 + hold, b = D[i][j - 1]; if (a <= b) { D[i][j] = a; B[i][j] = 1; } else D[i][j] = b; }
      if (n <= M) { let i = n, j = M; while (i > 0 && j > 0) { if (B[i][j]) { put(N[j - 1], v, U[i - 1].t); i--; } j--; } } else for (const u of U) { const e = N.reduce((a, b) => Math.abs(b.x - u.x) < Math.abs(a.x - u.x) ? b : a); put(e, v, u.t); } });
  }
  /* 글자 덩어리가 실제로 놓인 자리. 글자 수가 맞아떨어질 때만 쓴다 */
  function blocks(A, R, ya, yb, xa, big, n) { const G = []; let c = null; for (let x = Math.max(0, Math.round(xa)); x < R.w; x++) { let t = 0; for (let y = Math.max(0, Math.round(ya)); y < Math.min(R.h, yb); y++) if (A[y * R.w + x] > .45) t++; if (t > 0) { if (!c) G.push(c = [x, x]); c[1] = x; } else if (c && x - c[1] > 1) c = null; }
    let L = G.filter(g => g[1] - g[0] > 2).flatMap(([a, b]) => { const k = Math.max(1, Math.round((b - a) / (big * 1.08))), w = (b - a) / k; return [...Array(k)].map((_, i) => [a + i * w, a + (i + 1) * w]); }); while (L.length > n) { let m = 1e9, at = -1; for (let i = 0; i + 1 < L.length; i++) { const w = L[i + 1][1] - L[i][0]; if (w < m) { m = w; at = i; } } if (m > big * 1.35) return null; L.splice(at, 2, [L[at][0], L[at + 1][1]]); } return L.length === n ? L.map(g => (g[0] + g[1]) / 2) : null; }

  /* 찬양 가사에 자주 나오는 말로 잘못 읽은 글자 바로잡기 */
  const FIX = [['아나님', '하나님'], ['하나닙', '하나님'], ['아나닙', '하나님'], ['주닙', '주님'], ['예수닙', '예수님'], ['할렐루아', '할렐루야'], ['할펠루야', '할렐루야'], ['예배아', '예배하'], ['찬앙', '찬양'], ['찬암', '찬양'], ['사랑아', '사랑하'], ['은혜틀', '은혜를'], ['하나님음', '하나님을'], ['주님음', '주님을'], ['영팡', '영광'], ['십자기', '십자가']];
  function mend(U) { for (const [a, b] of FIX) { const plain = U.filter(u => u.t !== '-'), q = plain.map(u => u.t.length === 1 ? u.t : '\u0000').join(''); for (let i = q.indexOf(a); i >= 0; i = q.indexOf(a, i + 1)) for (let k = 0; k < a.length; k++) plain[i + k].t = b[k]; } }
  const put = (e, v, t) => { e.l ||= []; e.l[v] = (e.l[v] || '') + t; };

  /* 박자 맞추기: 마디 합이 안 맞으면 가장 그럴듯한 한두 곳을 고친다 */
  function settle(E, B, edge) {
    const sum = E.reduce((a, e) => a + e.d, 0); if (Math.abs(sum - B) < .01) return E; const G = Math.round(B * 16); if (!E.length) return E;
    const opt = e => { const O = [[e.d, 0]], add = (d, c) => O.push([d, c]); if (e.r) { if (e.q0 === .5) { add(1, .5); add(.25, .7); } if (e.q0 === 1) { add(.5, .5); add(.25, .8); } if (e.q0 === 2) add(4, .6); if (e.q0 === 4) add(2, .6); add(e.dot ? e.d / 1.5 : e.d * 1.5, .7); add(0, .9); return O; }
      const q = e.q, dv = q.dv || 0, dc = q.dot ? .3 + dv * .6 : Math.max(.2, .85 - dv); if (q.full) for (let b = Math.max(0, q.b - 1); b <= Math.min(3, q.b + 1); b++) for (const t of [0, 1]) { const c = (b !== q.b ? .8 : 0) + (t !== q.dot ? dc : 0); if (c) add(1 / 2 ** b * (t ? 1.5 : 1), c); } else { const o = q.whole ? 4 : 2; add(q.dot ? o : o * 1.5, dc); add(q.whole ? 2 : 1, 1); } add(0, q.full ? 1.5 : 1); return O; };
    let L = new Map([[0, { c: 0, p: [] }]]); for (const e of E) { const M = new Map(); for (const [t, s] of L) for (const [d, c] of opt(e)) { const u = t + Math.round(d * 16), k = s.c + c; if (u > G || k > 2.4) continue; const o = M.get(u); if (!o || o.c > k) M.set(u, { c: k, p: [...s.p, d] }); } L = M; }
    const hit = L.get(G); let ins = null; if (sum < B) { const miss = B - sum; if ([.25, .5, 1, 1.5, 2, 3].includes(miss)) ins = { c: 1.05, miss }; }
    if (hit && hit.c < (edge ? .75 : 1.7) && (!ins || hit.c <= ins.c)) return E.map((e, i) => ({ ...e, d: hit.p[i], fix: hit.p[i] !== e.d })).filter(e => e.d > 0);
    if (ins && !edge) { let g = -1, at = E.length; const X = [E.x0, ...E.map(e => e.x), E.x1]; for (let i = 0; i <= E.length; i++) { const w = (X[i + 1] - X[i]) - (i ? Math.min(6, E[i - 1].d * 2.2) * 10 : 0); if (w > g) { g = w; at = i; } } const o = [...E]; o.splice(at, 0, { r: 1, d: ins.miss, x: 0, fix: true }); return o; }
    return E;
  }

  const notate = (d, r) => { const P = [6, 4, 3, 2, 1.5, 1, .75, .5, .375, .25, .125], O = []; while (d > .06) { const p = P.find(v => v <= d + .01); if (!p) break; O.push(p); d -= p; } return O; };

  /* 한 줄씩 읽는다 */
  async function system(I, sys, tell) {
    const R = Score.raster(I, sys), q = OMR.read(R, {}), C = Chord.read(R, q); const bars = q.bars.map(b => b.x).sort((a, b) => a - b), E = [...q.heads.map(h => ({ x: h.x, q: h, p: h.p, a: h.a, d: (h.whole ? 4 : h.full ? 1 / 2 ** h.b : 2) * (h.dot ? 1.5 : 1) })), ...q.rests.map(t => ({ x: t.x, r: 1, d: t.d, dot: t.dot, q0: t.dot ? t.d / 1.5 : t.d }))].sort((a, b) => a.x - b.x);
    for (let i = E.length - 1; i > 0; i--) { const a = E[i - 1], b = E[i]; if (!a.r && !b.r && b.x - a.x < R.s * .75) E.splice(a.q.y <= b.q.y ? i : i - 1, 1); }      // 겹쳐 있는 음은 맨 윗음(멜로디)만
    const N = E.filter(e => !e.r); /* 붙임줄과 이음줄 */
    for (const a of q.arcs) { const s = R.s, near = (x, lo, hi) => N.filter(n => x - n.x > lo * s && x - n.x < hi * s && Math.abs(n.q.y - a.cy) < s * 4.2).sort((m, n) => Math.abs(m.x - x) - Math.abs(n.x - x))[0], i = near(a.a, -.6, 1.1), j = near(a.b, -1.1, .6); if (i && !j && i === N[N.length - 1] && a.b > R.x1 - s * 2) { i.t = 1; a.use = 1; } else if (j && !i && j === N[0]) { j.cont = 1; a.use = 1; } else if (i && j && i !== j) { a.use = 1; const g = N.indexOf(j) - N.indexOf(i); if (g === 1 && i.p === j.p) { i.t = 1; j.cont = 1; } else if (g > 0 && g < 9) { i.s = 1; j.z = 1; for (let k = N.indexOf(i) + 1; k <= N.indexOf(j); k++) N[k].cont = 1; } } }
    /* 코드가 음표 위에 왼쪽 맞춤인지 가운데 맞춤인지 보고 붙일 음표를 고른다 */
    if (E.length && C.length) { const gap = f => med(C.map(c => Math.min(...E.map(e => Math.abs(e.x - f(c)))))), F = [c => c.x + R.s * .45, c => (c.x + c.x1) / 2], f = gap(F[0]) <= gap(F[1]) ? F[0] : F[1]; for (const c of C) { const X = f(c), e = E.reduce((a, b) => Math.abs(b.x - X) < Math.abs(a.x - X) ? b : a), pv = [...E].reverse().find(t => t.x < X), t = Math.abs(e.x - X) < R.s * 2.2 ? e : pv || e; t.c = t.c ? t.c + '  ' + c.c : c.c; } }
    try { await lyrics(R, q, E); } catch (e) { q.nolyric = e; }
    const M = []; let j = 0, cur = null; for (const e of E) { while (j < bars.length && e.x > bars[j]) { cur = null; j++; } if (!cur) { cur = []; cur.x0 = j ? bars[j - 1] : q.start; cur.x1 = bars[j] ?? R.x1; M.push(cur); } cur.push(e); }
    const lastBar = bars.length && bars[bars.length - 1] > R.x1 - R.s * 2; return { M, ks: q.sig.ks, time: !!q.time, tailOpen: !lastBar, fin: q.bars.some(b => b.w > R.s * .32), nolyric: q.nolyric };
  }

  async function read(list, { tell = () => {}, signal } = {}) {
    const P = []; for (let i = 0; i < list.length; i++) { tell(i, list.length); await new Promise(r => setTimeout(r)); if (signal?.aborted) break; P.push(await system(list[i].p.I, list[i].s)); }
    if (!P.length) return null; const vote = a => { const m = {}; a.forEach(v => { m[v] = (m[v] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1])[0]; };
    let k = +vote(P.map(p => p.ks))[0]; /* 조표를 놓쳤는지 코드로 확인 */ { const Rt = P.flatMap(p => p.M.flatMap(M => M.flatMap(e => [...(e.c || '').matchAll(/(?:^|[\s/])([A-G](?:#|b)?)/g)].map(m => Music.pcOf(m[1]))))), miss = q => { const T = Music.pcOf(Music.MAJ[q + 7]), ok = [0, 2, 4, 5, 7, 9, 11].map(v => (v + T) % 12); return Rt.filter(v => !ok.includes(v)).length; }; const now = miss(k); if (Rt.length >= 5 && now >= 2) { const L = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map(q => [miss(q), Math.abs(q - k), q]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; const tonic = Music.pcOf(Music.MAJ[L[2] + 7]); if (L[0] <= now * .25 || k === 0 && L[0] < now && Rt[0] === tonic && Rt[0] !== 0) { for (const p of P) if (p.ks === k) p.ks = L[2]; k = L[2]; } } } const tot = M => Math.round(M.reduce((a, e) => a + e.d, 0) * 1e3) / 1e3, sums = P.flatMap(p => p.M.map(tot)).filter(v => [1.5, 2, 3, 4, 4.5, 5, 6].includes(v)); let B = sums.length ? +vote(sums)[0] : 4;
    let meter = { 1.5: '3/8', 2: '2/4', 3: '3/4', 4: '4/4', 4.5: '9/8', 5: '5/4', 6: '6/4' }[B]; if (B === 3) { let c = 0, t = 0; for (const p of P) for (const M of p.M) { const H = M.filter(e => e.q); for (let i = 0; i + 2 < H.length; i++) if (H[i].q.R && H[i + 1].q.L && H[i + 1].q.R && H[i + 2].q.L && !H[i + 2].q.R && !H[i].q.L && H[i].d === .5 && H[i + 1].d === .5 && H[i + 2].d === .5) c += 2; let s = 0; for (const e of M) { s += e.d; if (Math.abs(s - 1.5) < .01) c++; else if (Math.abs(s - 1) < .01 || Math.abs(s - 2) < .01) t++; } } if (c > t) meter = '6/8'; }
    /* 줄 끝에서 잘린 마디는 다음 줄 첫 마디와 합쳐 본다 */
    P.forEach((p, i) => p.M.forEach((M, j) => { const s = tot(M); let edge = false; if (s < B) { if (i === 0 && j === 0) edge = true; if (j === p.M.length - 1) { const n = P[i + 1]?.M[0]; if (i === P.length - 1 || n && Math.abs(tot(n) + s - B) < .01) edge = true; } if (j === 0 && i > 0) { const pv = P[i - 1].M, n = pv[pv.length - 1]; if (Math.abs(tot(n) + s - B) < .01) edge = true; } const nb = [p.M[j - 1], p.M[j + 1]].some(n => n && Math.abs(tot(n) + s - B) < .01); if (edge || nb) return; if (j === 0 && P[i - 1]?.tailOpen || j === p.M.length - 1 && p.tailOpen) edge = true; } const o = settle(M, B, edge); o.x0 = M.x0; o.x1 = M.x1; p.M[j] = o; }));
    const song = { title: '', credit: '', k, minor: false, meter, sys: P.map((p, i) => ({ m: p.M.map((M, j) => ({ n: M.flatMap(e => { const D = notate(e.d); return D.map((d, z) => { const o = { d }; if (e.r) o.r = 1; else { o.p = e.p; if (e.a && !z) o.a = e.a; if (e.t || z < D.length - 1) o.t = 1; if (e.s && !z) o.s = 1; if (e.z && z === D.length - 1) o.z = 1; if (!z && e.l) { const L = [...e.l].map(t => t || ''); o.l = L.length === 1 ? L[0] : L; } } if (!z && e.c) o.c = e.c; if (e.fix) o.fx = 1; return o; }); }), br: i === P.length - 1 && j === p.M.length - 1 ? '|]' : '|', ...(p.ks !== k ? { k: p.ks } : {}) })) })).filter(Y => Y.m.length) };
    for (const Y of song.sys) for (const m of Y.m) { let o = 0; for (const n of m.n) { if (n.s) { if (o) delete n.s; o = 1; } if (n.z) { if (!o) delete n.z; o = 0; } } if (o) for (const n of m.n) delete n.s; }
    const all = song.sys.flatMap(Y => Y.m.flatMap(m => m.n)), lc = all.filter(n => n.c).pop()?.c, ln = all.filter(n => n.p).pop(); const rel = Music.pcOf(Music.MIN[k + 7]), rt = /^([A-G])(#|b)?(m(?!aj))?/.exec(lc || ''); if (rt && rt[3] && Music.pcOf(rt[1] + (rt[2] || '')) === rel) song.minor = true;
    song.nolyric = P.some(p => p.nolyric); return song;
  }

  /* 제목과 작곡자 */
  async function heading(p) { const y1 = Math.round(p.sys[0]?.top ?? 0); if (y1 < 24) return {}; const K = Math.min(4, Math.max(1, 1500 / p.I.w)), c = Score.canvas(p.I.w * K, y1 * K), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(p.cv, 0, 0, p.I.w, y1, 0, 0, c.width, c.height); const L = (await symbols(c)).filter(l => /[가-힣A-Za-z]{2}/.test(l.t) && l.c > 50); if (!L.length) return {}; const T = L.filter(l => l.c > 62 && !/\d{3}/.test(l.t)); const top = T.length ? T.reduce((a, b) => b.h > a.h ? b : a) : { t: '' }, by = L.filter(l => l !== top && /작곡|작사|작\s*[·,]|편곡|[Ww]ords|[Mm]usic|[Ll]yrics/.test(l.t)).map(l => l.t.replace(/\s+/g, ' ')); return { title: top.t.replace(/[|_~`•=]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 50), credit: by.join(', ').slice(0, 70) }; }
  return { read, heading, system, letters, settle };
})();
const api = { Score, Music, OMR, Chord, Reader, EXAMPLE };
if (typeof module !== 'undefined') module.exports = api; else root.ScoreKit = api;
})(globalThis);
