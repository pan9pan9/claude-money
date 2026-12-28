// 서명 넣기 창. 직접 그리거나, 종이·도장 사진에서 바탕을 지워 쓴다. 한글 편집기와 PDF 편집이 함께 쓴다.
// 그림은 이 기기 안에서만 만들고, 창을 닫아도 쪽을 나갈 때까지만 기억한다.
(root => {
  // ---- 화면 없이 검사할 수 있는 계산. d는 RGBA ----
  // 종이 색을 칸마다 재서(그림자가 져도 되게) 종이보다 진한 곳만 남긴다. cut이 크면 더 많이 지운다
  function lift(d, w, h, cut = .16) {
    const n = 20, size = Math.max(4, Math.ceil(Math.max(w, h) / n)), W = Math.ceil(w / size), H = Math.ceil(h / size), top = (list, k) => { list.sort((a, b) => a - b); return list[Math.floor((list.length - 1) * k)]; };
    const tiles = [], all = [[], [], []], step = Math.max(1, Math.floor(size / 12));
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const v = [[], [], []];
      for (let y = ty * size; y < Math.min(h, (ty + 1) * size); y += step) for (let x = tx * size; x < Math.min(w, (tx + 1) * size); x += step) { const i = (y * w + x) * 4; for (let c = 0; c < 3; c++) v[c].push(d[i + c]); }
      const t = v.map(l => top(l, .85)); tiles.push(t); t.forEach((x, c) => all[c].push(x));
    }
    const paper = all.map(l => Math.max(1, top(l, .75)));
    // 도장처럼 진하게 찬 칸은 종이로 보지 않는다. 밝기가 너무 낮거나 색이 종이와 다르면 뺀다
    const ok = t => { const r = t.map((x, c) => x / paper[c]), hi = Math.max(...r), lo = Math.min(...r); return lo > .45 && hi - lo < .14; };
    let grid = tiles.map(t => ok(t) ? t : null); if (!grid.some(Boolean)) grid = tiles.map(() => paper);
    for (let turn = 0; turn < W + H && grid.includes(null); turn++) grid = grid.map((t, i) => {
      if (t) return t; const x = i % W, y = i / W | 0, near = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => x + a >= 0 && x + a < W && y + b >= 0 && y + b < H ? grid[(y + b) * W + x + a] : null).filter(Boolean);
      return near.length ? [0, 1, 2].map(c => near.reduce((s, q) => s + q[c], 0) / near.length) : null;
    });
    for (let y = 0, i = 0; y < h; y++) {
      const gy = Math.min(H - 1, Math.max(0, (y + .5) / size - .5)), y0 = Math.floor(gy), y1 = Math.min(H - 1, y0 + 1), fy = gy - y0;
      for (let x = 0; x < w; x++, i += 4) {
        const gx = Math.min(W - 1, Math.max(0, (x + .5) / size - .5)), x0 = Math.floor(gx), x1 = Math.min(W - 1, x0 + 1), fx = gx - x0, a = grid[y0 * W + x0], b = grid[y0 * W + x1], e = grid[y1 * W + x0], f = grid[y1 * W + x1];
        const r = [0, 1, 2].map(c => d[i + c] / Math.max(1, (a[c] * (1 - fx) + b[c] * fx) * (1 - fy) + (e[c] * (1 - fx) + f[c] * fx) * fy)), t = Math.min(1, Math.max(0, (1 - Math.min(...r) - cut) / .22)), k = t * t * (3 - 2 * t);
        for (let c = 0; c < 3; c++) d[i + c] = k ? Math.min(255, Math.max(0, (r[c] - 1 + k) / k * 255)) : 255;
        d[i + 3] = Math.round(k * 255);
      }
    }
    return d;
  }
  // 이미 바탕이 투명한 그림인지
  function clear(d) { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 200) n++; return n > d.length / 4 * .05; }
  // 그림이 있는 네모. 먼지 한두 점은 세지 않는다. 비었으면 null
  function bounds(d, w, h) {
    const cols = new Uint32Array(w), rows = new Uint32Array(h);
    for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i] > 50) { cols[x]++; rows[y]++; }
    const ends = (l, min) => { let a = 0, b = l.length - 1; while (a <= b && l[a] < min) a++; while (b >= a && l[b] < min) b--; return [a, b]; };
    const [l, r] = ends(cols, Math.max(1, h * .004)), [t, b] = ends(rows, Math.max(1, w * .004)); return r < l || b < t ? null : { x: l, y: t, w: r - l + 1, h: b - t + 1 };
  }
  const api = { lift, clear, bounds };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const { bitmap, kind, head, canvas, free } = root.Papers.inside, $ = id => document.getElementById(id), K = 3;
  function trim(c) {
    const x = c.getContext('2d', { willReadFrequently: true }), b = bounds(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); if (!b) return null;
    const m = 4, o = canvas(b.w + m * 2, b.h + m * 2); o.getContext('2d').drawImage(c, m - b.x, m - b.y); return o;
  }
  // 그리는 판. 빨리 그으면 가늘고 천천히 그으면 굵다. 돌려주는 것: { any, wipe, undo, write(가장 가는 굵기의 기준), paint(색) }
  api.pad = (pad, changed) => {
    const pen = pad.getContext('2d', { willReadFrequently: true }); let last = null, ink = [], color = '#111';
    // 획은 따로 적어 둔다. 문서에 작게 넣어도 펜으로 쓴 굵기가 되게 다시 그린다
    const line = (x, [ax, ay, bx, by, cx, cy, size], k = 1) => { x.strokeStyle = color; x.lineWidth = size * k; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(bx, by, cx, cy); x.stroke(); };
    const stroke = s => { ink.push(s); line(pen, s); }, again = () => { pen.clearRect(0, 0, pad.width, pad.height); ink.forEach(s => line(pen, s)); };
    const o = {
      any: false,
      wipe() { const r = pad.getBoundingClientRect(); pad.width = r.width * K; pad.height = r.height * K; o.any = false; ink = []; changed(); },
      // 손을 뗀 곳까지 한 획을 되돌린다
      undo() { ink.pop(); while (ink.length && !ink.at(-1)[7]) ink.pop(); o.any = !!ink.length; again(); changed(); },
      paint(c) { color = c; again(); },
      write() {
        const b = bounds(pen.getImageData(0, 0, pad.width, pad.height).data, pad.width, pad.height); if (!b) return null;
        const want = Math.max(b.w / 90, b.h / 30) * 1.35, mean = ink.reduce((s, i) => s + i[6], 0) / ink.length, k = Math.max(1, want / mean), m = Math.ceil(14 * k), c = canvas(b.w + m * 2, b.h + m * 2), x = c.getContext('2d', { willReadFrequently: true });
        x.translate(m - b.x, m - b.y); ink.forEach(s => line(x, s, k)); const out = trim(c); free(c); return out;
      },
    };
    const spot = e => { const r = pad.getBoundingClientRect(); return { x: (e.clientX - r.left) * K, y: (e.clientY - r.top) * K, t: e.timeStamp, p: e.pointerType === 'pen' ? e.pressure : 0 }; };
    pad.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); last = { ...spot(e), size: 8 }; last.mx = last.x; last.my = last.y; stroke([last.x, last.y, last.x, last.y, last.x + .1, last.y, 8]); o.any = true; changed();
    });
    pad.addEventListener('pointermove', e => {
      if (!last) return;
      for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
        const p = spot(q), far = Math.hypot(p.x - last.x, p.y - last.y); if (far < 1.5) continue;
        const goal = p.p ? 3 + p.p * 11 : Math.min(11, Math.max(4.5, 11.5 - far / Math.max(1, p.t - last.t) * 1.3)), size = last.size + (goal - last.size) * .22, mx = (last.x + p.x) / 2, my = (last.y + p.y) / 2;
        stroke([last.mx, last.my, last.x, last.y, mx, my, size]); last = { ...p, size, mx, my };
      }
    });
    ['pointerup', 'pointercancel'].forEach(t => pad.addEventListener(t, () => { if (last) { stroke([last.mx, last.my, last.x, last.y, last.x, last.y, last.size, true]); last = null; changed(true); } }));
    return o;
  };
  api.trim = trim;

  // done(그림, 'sign' | 'stamp'). 옆으로 긴 그림은 서명, 아니면 도장으로 본다. 그림은 바탕이 투명하고 둘레를 잘라 낸 canvas
  api.mount = done => {
    const box = $('signer'), proof = $('proof'); let mode = 'draw', src = null, art = null;
    const ready = () => { $('sign-ok').disabled = mode === 'draw' ? !pad.any : !art; $('sign-redo').hidden = mode === 'draw' ? !pad.any : !src; $('sign-redo').textContent = mode === 'draw' ? '다시 그리기' : '다른 사진'; $('sign-draw').classList.toggle('is-used', pad.any); }, pad = api.pad($('pad'), ready);
    function turn(m) { mode = m; box.querySelectorAll('[data-sign]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sign === m)); $('sign-draw').hidden = m !== 'draw'; $('sign-photo').hidden = m !== 'photo'; if (m === 'draw' && !pad.any) pad.wipe(); ready(); }

    // ---- 사진 ----
    function show() {
      if (art) free(art); art = null; const c = canvas(src.width, src.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
      const i = x.getImageData(0, 0, c.width, c.height), bare = clear(i.data); $('sign-lift').closest('.sign-set').hidden = bare;
      if (!bare && $('sign-lift').checked) { lift(i.data, c.width, c.height, Number($('sign-cut').value) / 100); x.putImageData(i, 0, 0); }
      $('sign-cut').disabled = !$('sign-lift').checked; art = trim(c); free(c); $('sign-bad').hidden = !!art; $('sign-bad').textContent = '남은 그림이 없어요. 지우는 정도를 줄여 보세요.'; proof.hidden = !art;
      if (art) { proof.width = art.width; proof.height = art.height; proof.getContext('2d').drawImage(art, 0, 0); } ready();
    }
    $('sign-file').addEventListener('change', async () => {
      const f = $('sign-file').files[0]; $('sign-file').value = ''; if (!f) return;
      try { const b = await bitmap(f, kind(await head(f), f.name)), k = Math.min(1, 1100 / Math.max(b.width, b.height)); if (src) free(src); src = canvas(b.width * k, b.height * k); const x = src.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, src.width, src.height); b.close(); $('sign-pick').hidden = true; $('sign-seen').hidden = false; show(); }
      catch (e) { console.error(e); $('sign-bad').hidden = false; $('sign-bad').textContent = '사진을 열지 못했어요. 다른 사진으로 해 주세요.'; }
    });
    $('sign-lift').addEventListener('change', show); $('sign-cut').addEventListener('input', () => { cancelAnimationFrame(api.wait); api.wait = requestAnimationFrame(show); });

    box.querySelectorAll('[data-sign]').forEach(b => b.addEventListener('click', () => turn(b.dataset.sign)));
    $('sign-redo').addEventListener('click', () => mode === 'draw' ? pad.wipe() : $('sign-file').click()); $('sign-no').addEventListener('click', () => box.close());
    $('sign-ok').addEventListener('click', () => { const o = mode === 'draw' ? pad.write() : art && trim(art); if (!o) return; box.close(); done(o, mode === 'draw' || o.width > o.height * 1.6 ? 'sign' : 'stamp'); });
    // 그린 서명은 남겨 둔다. 여러 곳에 서명할 때 다시 그리지 않아도 된다
    return { open() { box.showModal(); turn(mode); } };
  };
  root.Sign = api;
})(typeof window !== 'undefined' ? window : globalThis);
