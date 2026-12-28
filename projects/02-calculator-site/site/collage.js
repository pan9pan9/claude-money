// 사진 합치기. 자리 셈과 겹친 곳 찾기는 화면 없이 검사한다(test-collage.js)
(root => {
  const AREA = 16.7e6, SIDE = 16000;
  // 사진 크기 목록과 고른 모양으로 큰 그림의 크기와 자리를 정한다. gap은 폭 1000에 대한 값이다
  function layout(list, o) {
    const n = list.length; if (!n) return null; const cells = []; let W, H, edge = o.edge ? 1 : 0;
    if (o.way === 'col' || o.way === 'row') {
      const col = o.way === 'col', side = Math.max(...list.map(p => col ? p.w : p.h)), g = o.gap / 1000 * side; let at = g * edge;
      for (const p of list) { const k = side / (col ? p.w : p.h), long = (col ? p.h : p.w) * k, c = { x: g * edge, y: g * edge, w: side, h: side }; if (col) { c.y = at; c.h = long; } else { c.x = at; c.w = long; } cells.push(c); at += long + g; }
      const all = at - g + g * edge, wide = side + 2 * g * edge; [W, H] = col ? [wide, all] : [all, wide];
    } else {
      W = 1000; const cols = Math.min(n, o.cols || Math.round(Math.sqrt(n)) || 1), g = o.gap, rows = []; let left = n;
      // 남는 자리가 없게 줄마다 장수를 고르게 나눈다
      for (let r = Math.ceil(n / cols); r; r--) { const k = Math.ceil(left / r); rows.push(k); left -= k; }
      let y = g * edge, i = 0;
      for (const k of rows) {
        const inner = W - 2 * g * edge - g * (k - 1), some = list.slice(i, i + k), sum = some.reduce((a, p) => a + p.w / p.h, 0), h = o.way === 'fit' ? inner / sum : (W - 2 * g * edge - g * (cols - 1)) / cols / o.ratio; let x = g * edge;
        for (const p of some) { const w = o.way === 'fit' ? h * p.w / p.h : inner / k; cells.push({ x, y, w, h }); x += w + g; } y += h + g; i += k;
      }
      H = y - g + g * edge;
      // 사진이 가진 화질만큼 키운다
      const best = Math.max(...cells.map((c, j) => Math.min(list[j].w / c.w, list[j].h / c.h))); W *= best; H *= best; cells.forEach(c => { for (const k in c) c[k] *= best; });
    }
    const k = Math.min(1, Math.sqrt(AREA / (W * H)), SIDE / Math.max(W, H), (o.max || Infinity) / Math.max(W, H));
    return { W: Math.max(1, Math.round(W * k)), H: Math.max(1, Math.round(H * k)), k, cells: cells.map(c => ({ x: c.x * k, y: c.y * k, w: c.w * k, h: c.h * k })) };
  }
  // 이어진 화면 캡처 두 장에서 겹친 곳. a, b는 한 줄을 w칸으로 줄인 밝기(0~255). 위 띠(시계)와 아래 띠(입력칸)가 똑같으면 빼고 본다
  // { top: 뒤 사진에서 버릴 위쪽 줄 수, end: 앞 사진에서 버릴 아래쪽 줄 수 } 또는 null
  function overlap(a, b, w) {
    const h = a.length / w, h2 = b.length / w, row = (p, y) => p.subarray(y * w, y * w + w), diff = (y, z) => { let s = 0; const p = row(a, y), q = row(b, z); for (let i = 0; i < w; i++) s += Math.abs(p[i] - q[i]); return s / w; };
    const busy = y => { const p = row(a, y); let lo = 255, hi = 0; for (const v of p) { if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo > 24; };
    const most = Math.min(h, h2); let head = 0, foot = 0; while (head < most * .3 && diff(head, head) < 5) head++; while (foot < most * .3 && diff(h - 1 - foot, h2 - 1 - foot) < 5) foot++;
    if (head + foot >= most * .55 || most < 40) return null;
    // 위 띠가 정말 띠인지는 모른다. 띠로 볼 때와 아닐 때를 함께 본다
    let best = null;
    for (const [t, f] of [[head, foot], [head, 0], [0, foot], [0, 0]]) {
      const end = h - f;
      for (let len = Math.min(end, h2 - t) - 1; len >= Math.max(12, most * .03); len--) {
        let sum = 0, seen = 0, bad = false; const from = end - len;
        for (let i = 0; i < len; i++) { const d = diff(from + i, t + i); sum += d; if (busy(from + i)) seen++; if (sum > 4 * (i + 12)) { bad = true; break; } }
        if (bad || seen < Math.max(6, len * .06)) continue; const mean = sum / len; if (mean < 3 && (!best || len > best.len)) best = { len, top: t + len, end: f };
        if (best) break;
      }
      if (best) break;
    }
    return best && { top: best.top, end: best.end };
  }
  const api = { layout, overlap };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const I = root.Papers.inside, { kind, size, safeName } = root.Papers, $ = id => document.getElementById(id), LIMIT = 40, THIN = 48;
  root.Collage = () => {
    const items = []; let cur = null, busy = false, plan = null, hand, drag = null, moved = null, frame = 0;
    const say = t => { $('status').textContent = t; }, val = id => Number($(id).value);
    const opt = () => ({ way: $('way').value, gap: val('gap'), edge: $('edge').checked, cols: val('cols'), ratio: Number($('ratio').value) });
    // 돌린 뒤의 크기. 캡처에서 뺀 줄도 셈에 넣는다
    const turned = it => { const s = it.rot % 180; return { w: s ? it.bmp.height : it.bmp.width, h: s ? it.bmp.width : it.bmp.height }; };
    const seen = it => { const t = turned(it), c = it.cut && $('way').value === 'col' && $('join').checked && !it.rot ? it.cut : null; return { w: t.w, h: t.h - (c ? c.top + c.end : 0), top: c ? c.top : 0 }; };
    const face = it => { if (!it.rot) return it.bmp; if (it.face) return it.face; const t = turned(it), c = I.canvas(t.w, t.h), x = c.getContext('2d'); x.translate(t.w / 2, t.h / 2); x.rotate(it.rot * Math.PI / 180); x.drawImage(it.bmp, -it.bmp.width / 2, -it.bmp.height / 2); return it.face = c; };
    function draw(c, p, mark) {
      const x = c.getContext('2d'), o = opt(), r = val('round') / 1000 * Math.min(p.W, p.H); c.width = p.W; c.height = p.H; x.imageSmoothingQuality = 'high';
      if ($('ground').value === 'color') { x.fillStyle = hand.value.back; x.fillRect(0, 0, p.W, p.H); }
      p.cells.forEach((q, i) => {
        const it = items[i], s = seen(it), f = face(it), X = Math.round(q.x), Y = Math.round(q.y), w = Math.round(q.x + q.w) - X, h = Math.round(q.y + q.h) - Y; x.save(); if (r) { x.beginPath(); x.roundRect(X, Y, w, h, Math.min(r, w / 2, h / 2)); x.clip(); }
        let sw = s.w, sh = s.h, sx = 0, sy = s.top; if (o.way === 'grid') { const k = Math.max(w / s.w, h / s.h) * it.zoom; sw = w / k; sh = h / k; sx = (s.w - sw) * it.cx; sy = (s.h - sh) * it.cy; }
        x.drawImage(f, sx, sy, sw, sh, X, Y, w, h); x.restore();
        if (mark && it === cur && items.length > 1) { const t = Math.max(3, p.W / 240); x.lineWidth = t; x.strokeStyle = '#ff9f43'; x.strokeRect(X + t / 2, Y + t / 2, w - t, h - t); }
      });
    }
    function paint() {
      frame = 0; if (!items.length) return; const list = items.map(seen), o = opt(); plan = layout(list, { ...o, max: 1400 }); draw($('view'), plan, true);
      const f = layout(list, o); $('info').textContent = `사진 ${items.length}장 · ${f.W} × ${f.H}픽셀로 저장${f.k < .999 ? ' (너무 커서 줄였어요)' : ''}`;
    }
    const soon = () => { frame ||= requestAnimationFrame(paint); };
    const at = it => items.indexOf(it);
    function strip() {
      $('strip').replaceChildren(...items.map((it, i) => {
        const b = I.el('button', 'cut-pic'); b.type = 'button'; b.setAttribute('aria-label', `${i + 1}번 ${it.name}`); b.setAttribute('aria-pressed', it === cur); b.append(it.thumb); b.draggable = true;
        b.addEventListener('click', () => { cur = it; strip(); soon(); });
        b.addEventListener('dragstart', e => { drag = it; e.dataTransfer.setData('text/plain', ''); e.dataTransfer.effectAllowed = 'move'; }); b.addEventListener('dragend', () => { drag = null; });
        b.addEventListener('dragover', e => { if (drag) { e.preventDefault(); e.stopPropagation(); } });
        b.addEventListener('drop', e => { if (!drag) return; e.preventDefault(); e.stopPropagation(); items.splice(i, 0, ...items.splice(at(drag), 1)); drag = null; order(); });
        return b;
      }));
      const on = items.length > 0, i = at(cur); $('work').hidden = !on; $('get').disabled = busy || !on; ['left', 'right', 'turn', 'del'].forEach(k => { $(k).disabled = !cur || k === 'left' && i < 1 || k === 'right' && i === items.length - 1; });
      const grid = $('way').value === 'grid'; $('zoom-box').hidden = !grid || !cur; if (cur) $('zoom').value = cur.zoom; $('view').classList.toggle('is-grid', grid);
      $('grid-box').hidden = $('way').value !== 'grid' && $('way').value !== 'fit'; $('ratio-box').hidden = !grid; $('colors').hidden = $('ground').value !== 'color';
      const caught = items.filter((t, k) => k && t.cut).length; $('join-box').hidden = $('way').value !== 'col' || !caught; $('join-say').textContent = caught ? `이어진 캡처 ${caught}곳에서 겹친 부분을 찾았어요.` : '';
    }
    // 이어진 캡처인지 이웃끼리 견준다. 폭이 같은 사진만 본다
    function thin(it) { if (it.thin) return it.thin; const h = Math.min(3200, it.bmp.height), c = I.canvas(THIN, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(it.bmp, 0, 0, THIN, h); const d = x.getImageData(0, 0, THIN, h).data, g = new Float32Array(THIN * h); for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; I.free(c); return it.thin = g; }
    function order() {
      items.forEach(it => { it.cut = null; });
      for (let i = 1; i < items.length; i++) { const a = items[i - 1], b = items[i]; if (a.bmp.width !== b.bmp.width || a.bmp.height !== b.bmp.height || a.rot || b.rot || a.bmp.height < a.bmp.width) continue; const o = overlap(thin(a), thin(b), THIN), k = a.bmp.height / Math.min(3200, a.bmp.height); if (o) { b.cut = { top: Math.round(o.top * k), end: 0 }; a.cut = { top: a.cut ? a.cut.top : 0, end: Math.round(o.end * k) }; } }
      strip(); soon();
    }
    I.drop(async files => {
      if (busy) return; busy = true; $('errs').replaceChildren(); const bad = t => $('errs').append(I.banner(t));
      for (const [n, f] of files.entries()) {
        if (items.length >= LIMIT) { bad(`한 번에 ${LIMIT}장까지 넣을 수 있어요.`); break; } say(files.length > 3 ? `사진 여는 중 (${n + 1}/${files.length})` : '사진 여는 중');
        try {
          const type = kind(await I.head(f), f.name); if (type !== 'image' && type !== 'heic') throw new I.Say('사진 파일만 넣을 수 있어요.');
          let b = await I.bitmap(f, type); const k = Math.min(1, 4096 / Math.min(b.width, b.height), Math.sqrt(12e6 / (b.width * b.height))); if (k < 1) { const c = I.canvas(b.width * k, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); b = await createImageBitmap(c); I.free(c); }
          const t = 128 / Math.min(b.width, b.height), c = I.canvas(128, 128); c.getContext('2d').drawImage(b, (128 - b.width * t) / 2, (128 - b.height * t) / 2, b.width * t, b.height * t);
          items.push({ bmp: b, name: f.name, rot: 0, zoom: 1, cx: .5, cy: .5, thumb: c });
        } catch (e) { bad(f.name + ': ' + (e instanceof I.Say ? e.message : '사진을 열지 못했어요.')); }
      }
      busy = false; say(''); cur ||= items[0] || null; order();
    });
    $('left').addEventListener('click', () => { const i = at(cur); [items[i - 1], items[i]] = [items[i], items[i - 1]]; order(); });
    $('right').addEventListener('click', () => { const i = at(cur); [items[i + 1], items[i]] = [items[i], items[i + 1]]; order(); });
    $('turn').addEventListener('click', () => { cur.rot = (cur.rot + 90) % 360; if (cur.face) { I.free(cur.face); cur.face = null; } const c = cur.thumb, d = I.canvas(128, 128), x = d.getContext('2d'); x.translate(64, 64); x.rotate(Math.PI / 2); x.drawImage(c, -64, -64); cur.thumb = d; order(); });
    $('del').addEventListener('click', () => { const i = at(cur); items.splice(i, 1)[0].bmp.close(); cur = items[Math.min(i, items.length - 1)] || null; order(); if (!cur) $('info').textContent = ''; });
    $('zoom').addEventListener('input', e => { e.stopPropagation(); cur.zoom = val('zoom'); soon(); });
    // 격자에서는 사진을 끌어 보이는 자리를 옮긴다. 누르면 그 사진을 고른다
    const v = $('view'), find = e => { const r = v.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * plan.W, y = (e.clientY - r.top) / r.height * plan.H; return plan.cells.findIndex(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h); };
    v.addEventListener('pointerdown', e => { if (!plan) return; const i = find(e); if (i < 0) return; if (cur !== items[i]) { cur = items[i]; strip(); soon(); } if ($('way').value === 'grid') { moved = { x: e.clientX, y: e.clientY, cx: cur.cx, cy: cur.cy, cell: plan.cells[i] }; v.setPointerCapture(e.pointerId); } });
    v.addEventListener('pointermove', e => { if (!moved) return; const s = seen(cur), c = moved.cell, r = plan.W / v.getBoundingClientRect().width, k = Math.max(c.w / s.w, c.h / s.h) * cur.zoom, fx = s.w * k - c.w, fy = s.h * k - c.h, lim = n => Math.min(1, Math.max(0, n)); if (fx > 1) cur.cx = lim(moved.cx - (e.clientX - moved.x) * r / fx); if (fy > 1) cur.cy = lim(moved.cy - (e.clientY - moved.y) * r / fy); soon(); });
    ['pointerup', 'pointercancel'].forEach(t => v.addEventListener(t, () => { moved = null; }));
    hand = root.Color.mount($('colors'), { value: { back: '#ffffff' }, sets: { back: { '#ffffff': '흰색', '#f2f4f6': '밝은 회색', '#191f28': '검정', '#f6e7c8': '크림', '#f7d9d9': '연한 분홍', '#dbe7f3': '연한 하늘', '#cfe8d5': '연한 초록' } }, change: soon, source: () => $('view') });
    ['way', 'gap', 'edge', 'cols', 'ratio', 'round', 'ground', 'join'].forEach(k => $(k).addEventListener($(k).type === 'checkbox' ? 'change' : 'input', () => { strip(); soon(); }));
    $('get').addEventListener('click', async () => {
      if (busy || !items.length) return; busy = true; strip(); say('만드는 중');
      try { const c = I.canvas(1, 1), p = layout(items.map(seen), opt()); draw(c, p, false); const png = $('ground').value === 'none', b = await I.encode(c, png ? 'image/png' : 'image/jpeg', .93); I.free(c); I.save(b, safeName(items[0].name.replace(/\.[^.]+$/, ''), '사진') + `_합침${png ? '.png' : '.jpg'}`); say(`저장했어요. ${size(b.size)}`); }
      catch (e) { say('만들지 못했어요. 사진 수를 줄여 다시 해 주세요.'); }
      busy = false; strip();
    });
    strip(); root.CollageUI = { items, opt };
  };
})(globalThis);
