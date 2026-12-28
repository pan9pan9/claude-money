// 배경 지우기의 계산. 모델이 준 작은 마스크를 다듬고 원본 크기로 되돌린다. 화면도 부품도 쓰지 않아 test-cut.js에서 그대로 검사한다
(root => {
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // 옅은 얼룩은 없애고 거의 찬 곳은 채운다
  const level = (a, lo = .1, hi = .94) => { const t = clamp((a - lo) / (hi - lo)); return t * t * (3 - 2 * t) * .35 + t * .65; };
  // 가로세로 평균. 가장자리는 있는 만큼만 센다
  function blur(src, w, h, r) {
    const mid = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let y = 0; y < h; y++) { let s = 0, n = 0; const o = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += src[o + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += src[o + x + r]; n++; } if (x - r - 1 >= 0) { s -= src[o + x - r - 1]; n--; } mid[o + x] = s / n; } }
    for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < Math.min(r, h); y++) { s += mid[y * w + x]; n++; } for (let y = 0; y < h; y++) { if (y + r < h) { s += mid[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= mid[(y - r - 1) * w + x]; n--; } out[y * w + x] = s / n; } }
    return out;
  }
  // 마스크의 가장자리를 사진의 밝기 변화에 붙인다(guided filter). 되돌려 주는 a, b로 원본 크기에서 a*밝기+b를 셈한다
  function edge(alpha, gray, w, h, r = 4, eps = 4e-4) {
    const n = alpha.length, p = new Float32Array(n), q = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i] = alpha[i] * gray[i]; q[i] = gray[i] * gray[i]; }
    const mi = blur(gray, w, h, r), ma = blur(alpha, w, h, r), mp = blur(p, w, h, r), mq = blur(q, w, h, r), a = p, b = q;
    for (let i = 0; i < n; i++) { a[i] = (mp[i] - mi[i] * ma[i]) / (mq[i] - mi[i] * mi[i] + eps); b[i] = ma[i] - a[i] * mi[i]; }
    return { a: blur(a, w, h, r), b: blur(b, w, h, r) };
  }
  // 가장자리에 밴 배경색을 빼려고 앞쪽 색과 뒤쪽 색을 짐작해 둔다
  function tones(rgb, alpha, w, h, r = 14) {
    const n = alpha.length, back = new Float32Array(n), F = new Uint8ClampedArray(n * 3), B = new Uint8ClampedArray(n * 3), t = new Float32Array(n), u = new Float32Array(n);
    // 앞쪽은 확실한 곳, 뒤쪽은 확실히 빈 곳의 색만 번지게 한다
    const sure = alpha.map(a => a > .9 ? a : a * a * .05); for (let i = 0; i < n; i++) back[i] = alpha[i] < .1 ? 1 - alpha[i] : (1 - alpha[i]) ** 2 * .05;
    const sf = blur(sure, w, h, r), sb = blur(back, w, h, r);
    for (let c = 0; c < 3; c++) {
      for (let i = 0; i < n; i++) { const v = rgb[i * 3 + c]; t[i] = v * sure[i]; u[i] = v * back[i]; }
      const f = blur(t, w, h, r), b = blur(u, w, h, r);
      for (let i = 0; i < n; i++) { const v = rgb[i * 3 + c]; F[i * 3 + c] = 255 * (sf[i] > 1e-4 ? f[i] / sf[i] : v); B[i * 3 + c] = 255 * (sb[i] > 1e-4 ? b[i] / sb[i] : v); }
    }
    return { F, B };
  }
  // 본체와 떨어진 작은 티끌을 지운다. 가장 큰 덩어리의 part보다 작은 덩어리가 티끌이다
  function dust(alpha, w, h, part = .006) {
    const n = alpha.length, mark = new Int32Array(n), stack = new Int32Array(n), mass = [0]; let k = 0;
    for (let i = 0; i < n; i++) {
      if (mark[i] || alpha[i] < .08) continue; let top = 0, sum = 0; mark[i] = ++k; stack[top++] = i;
      while (top) { const p = stack[--top], x = p % w; sum += alpha[p]; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !mark[q] && alpha[q] >= .08) { mark[q] = k; stack[top++] = q; } }
      mass.push(sum);
    }
    const least = Math.max(...mass) * part; for (let i = 0; i < n; i++) if (mass[mark[i]] < least) alpha[i] = 0;
    return alpha;
  }
  // 모델이 본 작은 그림(rgb 0~1)과 마스크로 되돌릴 재료를 만든다
  function small(rgb, raw, w, h) {
    let lo = 1, hi = 0; for (const v of raw) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const wide = hi - lo > .3 ? hi - lo : 1, base = hi - lo > .3 ? lo : 0, alpha = dust(Float32Array.from(raw, v => level((v - base) / wide)), w, h), gray = new Float32Array(w * h);
    for (let i = 0; i < gray.length; i++) gray[i] = .299 * rgb[i * 3] + .587 * rgb[i * 3 + 1] + .114 * rgb[i * 3 + 2];
    return { w, h, alpha, ...edge(alpha, gray, w, h), ...tones(rgb, alpha, w, h) };
  }
  // 남긴 것이 있는 네모(0~1). 아무것도 없으면 null
  function bounds(alpha, w, h, min = .5) {
    let l = w, r = -1, t = h, b = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha[y * w + x] >= min) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    return r < 0 ? null : { x: l / w, y: t / h, w: (r - l + 1) / w, h: (b - t + 1) / h };
  }
  // 네모를 pad만큼 넓히고 0~1 안에 둔다
  const grow = (b, pad) => { const x = Math.max(0, b.x - pad), y = Math.max(0, b.y - pad); return { x, y, w: Math.min(1, b.x + b.w + pad) - x, h: Math.min(1, b.y + b.h + pad) - y }; };
  // 원본 크기의 RGBA를 받아 가장자리 색을 고치고, 마스크를 0~255로 돌려준다. at은 재료가 원본의 어디인지(0~1)
  function full(px, W, H, s, at = { x: 0, y: 0, w: 1, h: 1 }) {
    const { w, h, alpha, a, b, F, B } = s, out = new Uint8ClampedArray(W * H), X0 = at.x * W, Y0 = at.y * H, kx = w / (at.w * W), ky = h / (at.h * H);
    const y0 = Math.max(0, Math.floor(Y0)), y1 = Math.min(H, Math.ceil(Y0 + at.h * H)), x0 = Math.max(0, Math.floor(X0)), x1 = Math.min(W, Math.ceil(X0 + at.w * W));
    for (let y = y0; y < y1; y++) {
      const v = Math.min(h - 1, Math.max(0, (y + .5 - Y0) * ky - .5)), j = Math.min(h - 2, v | 0), fy = v - j;
      for (let x = x0; x < x1; x++) {
        const u = Math.min(w - 1, Math.max(0, (x + .5 - X0) * kx - .5)), i = Math.min(w - 2, u | 0), fx = u - i, p = j * w + i, q = p + w;
        const k0 = (1 - fx) * (1 - fy), k1 = fx * (1 - fy), k2 = (1 - fx) * fy, k3 = fx * fy, mix = (m, d = 1, c = 0) => m[p * d + c] * k0 + m[(p + 1) * d + c] * k1 + m[q * d + c] * k2 + m[(q + 1) * d + c] * k3;
        let m = mix(alpha); const o = (y * W + x) * 4;
        // 가장자리 띠에서만 사진의 선에 맞춘다. 안쪽 무늬가 비치지 않게 한다
        const band = Math.min(1, 6 * Math.min(m, 1 - m));
        if (band > .02) m += band * (clamp(mix(a) * (.299 * px[o] + .587 * px[o + 1] + .114 * px[o + 2]) / 255 + mix(b)) - m);
        m = m < .02 ? 0 : m > .985 ? 1 : m; out[y * W + x] = m * 255;
        if (m > 0 && m < 1) for (let c = 0; c < 3; c++) { const f = mix(F, 3, c), g = mix(B, 3, c); px[o + c] = f + m * (px[o + c] - m * f - (1 - m) * g); }
      }
    }
    return out;
  }
  const api = { level, blur, dust, edge, tones, small, bounds, grow, full };
  if (typeof module !== 'undefined') module.exports = api; else root.Matte = api;
})(globalThis);
