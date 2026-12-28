// 사진 합치기. 자리 셈과 겹친 곳 찾기는 화면 없이 검사한다(test-collage.js)
(root => {
  const AREA = 16.7e6, SIDE = 16000;
  // n장을 한 줄에 cols장까지 고르게 나눈다
  const even = (n, cols) => { const out = []; let left = n; for (let r = Math.ceil(n / Math.min(n, cols)); r; r--) { const k = Math.ceil(left / r); out.push(k); left -= k; } return out; };
  const auto = n => n === 2 ? 2 : Math.round(Math.sqrt(n)) || 1;
  // 고를 수 있는 칸 배치. 첫째가 추천이다. fit(안 자르고)은 가로줄만 된다
  function plans(n, fit) {
    const out = [], seen = new Set(), put = (dir, parts) => { if (parts.every(k => k === 1)) dir = dir === 'row' ? 'col' : 'row', parts = [n]; if (fit && dir === 'col') dir = 'row', parts = Array(n).fill(1); const k = dir + parts; if (!seen.has(k)) { seen.add(k); out.push({ dir, parts }); } };
    if (n < 1) return out; put('row', even(n, auto(n)));
    if (n > 2 && n < 10) { put('row', [1, n - 1]); put('row', [n - 1, 1]); if (!fit) { put('col', [1, n - 1]); put('col', [n - 1, 1]); } }
    for (let c = 1; c <= Math.min(n, 10); c++) put('row', even(n, c)); if (!fit && n < 10) for (let c = 2; c < n; c++) put('col', even(n, c));
    return out;
  }
  // 한 장으로 만들면 작아지는 긴 그림을 나눌 자리. 묶음마다 줄이지 않고 들어간다
  function groups(list, o) { const out = [[]]; list.forEach((p, i) => { const g = out[out.length - 1]; if (g.length && layout([...g.map(j => list[j]), p], o).k < .999) out.push([i]); else g.push(i); }); return out; }
  // 사진 크기 목록과 고른 모양으로 큰 그림의 크기와 자리를 정한다. gap은 폭 1000에 대한 값이다
  function layout(list, o) {
    const n = list.length; if (!n) return null; const cells = []; let W, H; const edge = o.edge === true ? o.gap : Number(o.edge) || 0; // edge는 바깥 여백, 폭 1000에 대한 값. true면 사이 간격만큼
    if (o.way === 'col' || o.way === 'row') {
      const col = o.way === 'col', side = Math.max(...list.map(p => col ? p.w : p.h)), g = o.gap / 1000 * side, e = edge / 1000 * side; let at = e;
      for (const p of list) { const k = side / (col ? p.w : p.h), long = (col ? p.h : p.w) * k, c = { x: e, y: e, w: side, h: side }; if (col) { c.y = at; c.h = long; } else { c.x = at; c.w = long; } cells.push(c); at += long + g; }
      const all = at - g + e, wide = side + 2 * e; [W, H] = col ? [wide, all] : [all, wide];
    } else {
      const fit = o.way === 'fit', plan = o.plan && o.plan.parts.reduce((a, b) => a + b, 0) === n && !(fit && o.plan.dir === 'col') ? o.plan : { dir: 'row', parts: even(n, o.cols || auto(n)) }, col = plan.dir === 'col', e = edge, most = Math.max(...plan.parts), g = Math.min(o.gap, (1000 - 2 * e) / Math.max(most, plan.parts.length) * .4);
      // 줄마다 높이를 정한다. 한 장만 있는 줄은 옆 줄과 어울리게 크게 놓는다. 세로 배치는 눕혀서 셈하고 다시 세운다
      const one = (1000 - 2 * e - g * (most - 1)) / most, big = plan.parts.length === 2 && most > 1 && plan.parts.includes(1), shape = o.shape ? (col ? 1 / o.shape : o.shape) : 0;
      let i = 0, sizes = plan.parts.map(k => { const w = big && k === 1 ? most - 1 : 1; return one * w + g * (w - 1); });
      if (fit) sizes = plan.parts.map(k => { const some = list.slice(i, i += k); return (1000 - 2 * e - g * (k - 1)) / some.reduce((a, p) => a + p.w / p.h, 0); });
      else if (shape) { const room = Math.max(1000 / shape * .1, 1000 / shape - 2 * e - g * (sizes.length - 1)), sum = sizes.reduce((a, b) => a + b, 0); sizes = sizes.map(h => h * room / sum); }
      let y = e; i = 0;
      plan.parts.forEach((k, r) => { let x = e; const h = sizes[r]; for (const p of list.slice(i, i + k)) { const w = fit ? h * p.w / p.h : (1000 - 2 * e - g * (k - 1)) / k; cells.push(col ? { x: y, y: x, w: h, h: w } : { x, y, w, h }); x += w + g; } y += h + g; i += k; });
      [W, H] = col ? [y - g + e, 1000] : [1000, y - g + e];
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
        // 처음 맞은 길이는 몇 줄 어긋난 것일 수 있다. 조금 더 줄여 보며 가장 똑같은 자리를 고른다
        if (!bad && seen >= Math.max(6, len * .06)) { const mean = sum / len; if (mean < 3 && (!best || mean < best.mean)) best = { len, mean, top: t + len, end: f, first: best ? best.first : len }; }
        if (best && best.first - len > Math.max(24, most * .02)) break;
      }
      if (best) break;
    }
    return best && { top: best.top, end: best.end };
  }
  const api = { layout, overlap, plans, groups, even };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const I = root.Papers.inside, { kind, size, safeName } = root.Papers, $ = id => document.getElementById(id), LIMIT = 40, THIN = 48;
  root.Collage = () => {
    const items = []; let cur = null, busy = false, plan = null, hand, pick = null, frame = 0;
    const say = t => { $('status').textContent = t; }, val = id => Number($(id).value);
    const opt = () => ({ way: $('way').value, gap: val('gap'), edge: val('edge'), plan: pick, shape: Number($('shape').value) });
    // 돌린 뒤의 크기. 캡처에서 뺀 줄도 셈에 넣는다
    const turned = it => { const s = it.rot % 180; return { w: s ? it.bmp.height : it.bmp.width, h: s ? it.bmp.width : it.bmp.height }; };
    const seen = it => { const t = turned(it), c = it.cut && $('way').value === 'col' && $('join').checked && !it.rot ? it.cut : null; return { w: t.w, h: t.h - (c ? c.top + c.end : 0), top: c ? c.top : 0 }; };
    const face = it => { if (!it.rot) return it.bmp; if (it.face) return it.face; const t = turned(it), c = I.canvas(t.w, t.h), x = c.getContext('2d'); x.translate(t.w / 2, t.h / 2); x.rotate(it.rot * Math.PI / 180); x.drawImage(it.bmp, -it.bmp.width / 2, -it.bmp.height / 2); return it.face = c; };
    // 사진에 붙이는 이름표. 칸 왼쪽 위에 놓고, 길면 칸에 맞게 줄인다
    function tag(x, t, X, Y, w, h) {
      let z = Math.max(10, Math.min(w, h) * .075); const font = () => { x.font = `700 ${z}px "Pretendard Variable", Pretendard, -apple-system, sans-serif`; }; font(); const room = w - z * 2.2, wide = x.measureText(t).width; if (wide > room) { z *= Math.max(.3, room / wide); font(); }
      const g = z * .55, bw = x.measureText(t).width + z * 1.1, bh = z * 1.7; x.fillStyle = 'rgba(20,24,32,.72)'; x.beginPath(); x.roundRect(X + g, Y + g, bw, bh, z * .4); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(t, X + g + z * .55, Y + g + bh / 2 + z * .04, room);
    }
    function draw(c, p, mark, list = items) {
      const x = c.getContext('2d'), o = opt(), r = val('round') / 1000 * Math.min(p.W, p.H); c.width = p.W; c.height = p.H; x.imageSmoothingQuality = 'high';
      if ($('ground').value === 'color') { x.fillStyle = hand.value.back; x.fillRect(0, 0, p.W, p.H); }
      p.cells.forEach((q, i) => {
        const it = list[i], s = seen(it), f = face(it), X = Math.round(q.x), Y = Math.round(q.y), w = Math.round(q.x + q.w) - X, h = Math.round(q.y + q.h) - Y; x.save(); if (r) { x.beginPath(); x.roundRect(X, Y, w, h, Math.min(r, w / 2, h / 2)); x.clip(); }
        let sw = s.w, sh = s.h, sx = 0, sy = s.top; if (o.way === 'grid') { const k = Math.max(w / s.w, h / s.h) * it.zoom; sw = w / k; sh = h / k; sx = (s.w - sw) * it.cx; sy = (s.h - sh) * it.cy; }
        x.drawImage(f, sx, sy, sw, sh, X, Y, w, h); if (it.text) tag(x, it.text, X, Y, w, h); x.restore();
        if (mark && it === cur && items.length > 1) { const t = Math.max(3, p.W / 240); x.lineWidth = t; x.strokeStyle = '#ff9f43'; x.strokeRect(X + t / 2, Y + t / 2, w - t, h - t); }
      });
    }
    function paint() {
      frame = 0; if (!items.length) return; const list = items.map(seen), o = opt(); const full = layout(list, o), t = full.H / full.W, long = t > 2.6, wide = t < 1 / 2.6; plan = layout(list, { ...o, max: long || wide ? Math.min(9000, Math.sqrt(5e6 * Math.max(t, 1 / t))) : 1400 }); draw($('view'), plan, true); $('view').classList.toggle('is-long', long); $('view').classList.toggle('is-wide', wide);
      const f = full; const small = f.k < .999, n = small && (o.way === 'col' || o.way === 'row') ? groups(list, o).length : 1; $('info').textContent = `사진 ${items.length}장 · ${f.W} × ${f.H}픽셀로 저장${small ? ' (너무 커서 줄였어요)' : ''}`; $('parts').hidden = n < 2; $('parts').lastChild.textContent = `줄이지 않고 ${n}장으로 나눠 저장`;
    }
    const soon = () => { frame ||= requestAnimationFrame(paint); };
    const at = it => items.indexOf(it);
    function strip() {
      $('strip').replaceChildren(...items.map((it, i) => {
        const b = I.el('button', 'cut-pic'); b.type = 'button'; b.setAttribute('aria-label', `${i + 1}번 ${it.name}`); b.setAttribute('aria-pressed', it === cur); b.append(it.thumb, I.el('i', 'join-no', String(i + 1)));
        b.addEventListener('click', () => { cur = it; strip(); soon(); });
        return b;
      }));
      const on = items.length > 0, i = at(cur); $('work').hidden = !on; $('get').disabled = busy || !on; ['left', 'right', 'back', 'turn', 'del', 'clear'].forEach(k => { $(k).disabled = busy || !cur || k === 'left' && i < 1 || k === 'right' && i === items.length - 1 || k === 'back' && items.length < 2; }); $('parts').disabled = busy;
      const grid = $('way').value === 'grid'; $('zoom-box').hidden = !grid || !cur; if (cur) $('zoom').value = cur.zoom; $('view').classList.toggle('is-grid', grid);
      $('grid-box').hidden = $('way').value !== 'grid' && $('way').value !== 'fit'; $('shape-box').hidden = !grid; if (!$('grid-box').hidden) shelf(); if (cur && $('text') !== document.activeElement) $('text').value = cur.text; $('text-box').hidden = !cur; $('colors').hidden = $('ground').value !== 'color';
      const caught = items.filter((t, k) => k && t.cut).length; $('join-box').hidden = $('way').value !== 'col' || !caught; $('join-say').textContent = caught ? `이어진 캡처 ${caught}곳에서 겹친 부분을 찾았어요.` : '';
    }
    // 칸 배치를 작은 그림으로 늘어놓는다. 고른 배치가 장수와 안 맞으면 추천으로 돌아간다
    let shelfKey = '';
    function shelf() {
      const n = items.length, way = $('way').value, list = plans(n, way === 'fit'), same = q => pick && q.dir === pick.dir && q.parts.join() === pick.parts.join(); if (!list.some(same)) pick = list[0] || null;
      const key = [n, way, $('shape').value, pick && pick.dir + pick.parts].join('|'); if (key === shelfKey) return; shelfKey = key; const at = $('plans').scrollLeft;
      $('plans').replaceChildren(...list.map(q => {
        const b = I.el('button', 'join-plan'), p = layout(Array.from({ length: n }, () => ({ w: 100, h: 100 })), { way: 'grid', gap: 40, plan: q, shape: way === 'fit' ? 0 : Number($('shape').value), max: 80 }), c = I.canvas(p.W, p.H), x = c.getContext('2d'); x.fillStyle = same(q) ? '#fff' : '#5b6472'; p.cells.forEach(z => x.fillRect(z.x, z.y, Math.max(1, z.w), Math.max(1, z.h)));
        b.type = 'button'; b.append(c); b.title = `${q.dir === 'col' ? '세로줄' : '가로줄'} ${q.parts.join(' + ')}장`; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', !!same(q)); b.addEventListener('click', () => { pick = q; shelf(); soon(); }); return b;
      })); $('plans').scrollLeft = at;
    }
    // 이어진 캡처인지 이웃끼리 견준다. 폭이 같은 사진만 본다
    function thin(it) { if (it.thin) return it.thin; const h = Math.min(3200, it.bmp.height), c = I.canvas(THIN, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(it.bmp, 0, 0, THIN, h); const d = x.getImageData(0, 0, THIN, h).data, g = new Float32Array(THIN * h); for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; I.free(c); return it.thin = g; }
    // 한 번 견준 짝은 기억해 둔다
    const pairs = new WeakMap(), meet = (a, b) => { if (a.bmp.width !== b.bmp.width || a.bmp.height !== b.bmp.height || a.rot || b.rot || a.bmp.height < a.bmp.width) return null; const m = pairs.get(a) || new WeakMap(); pairs.set(a, m); if (!m.has(b)) m.set(b, overlap(thin(a), thin(b), THIN)); return m.get(b); };
    function order() {
      items.forEach(it => { it.cut = null; });
      for (let i = 1; i < items.length; i++) { const a = items[i - 1], b = items[i], o = meet(a, b), k = a.bmp.height / Math.min(3200, a.bmp.height); if (o) { b.cut = { top: Math.round(o.top * k), end: 0 }; a.cut = { top: a.cut ? a.cut.top : 0, end: Math.round(o.end * k) }; } }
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
          items.push({ bmp: b, name: f.name, rot: 0, zoom: 1, cx: .5, cy: .5, text: '', thumb: c });
        } catch (e) { bad(f.name + ': ' + (e instanceof I.Say ? e.message : '사진을 열지 못했어요.')); }
      }
      busy = false; say(''); cur ||= items[0] || null;
      // 앨범에서 최근 것부터 넣은 캡처는 거꾸로 이어진다. 그러면 순서를 뒤집어 준다
      const joins = l => l.slice(1).filter((b, i) => meet(l[i], b)).length, back = items.length > 1 && items.length <= 20 ? [...items].reverse() : null; if (back && !joins(items) && joins(back) * 2 >= items.length - 1) { items.reverse(); say('이어지는 순서로 뒤집었어요.'); } order();
    });
    $('left').addEventListener('click', () => { const i = at(cur); [items[i - 1], items[i]] = [items[i], items[i - 1]]; order(); });
    $('right').addEventListener('click', () => { const i = at(cur); [items[i + 1], items[i]] = [items[i], items[i + 1]]; order(); });
    $('turn').addEventListener('click', () => { cur.rot = (cur.rot + 90) % 360; if (cur.face) { I.free(cur.face); cur.face = null; } const c = cur.thumb, d = I.canvas(128, 128), x = d.getContext('2d'); x.translate(64, 64); x.rotate(Math.PI / 2); x.drawImage(c, -64, -64); cur.thumb = d; order(); });
    $('del').addEventListener('click', () => { const i = at(cur); items.splice(i, 1)[0].bmp.close(); cur = items[Math.min(i, items.length - 1)] || null; order(); if (!cur) $('info').textContent = ''; });
    $('back').addEventListener('click', () => { items.reverse(); order(); });
    $('clear').addEventListener('click', () => { items.splice(0).forEach(it => it.bmp.close()); cur = null; $('info').textContent = ''; $('parts').hidden = true; say(''); order(); });
    $('text').addEventListener('input', e => { e.stopPropagation(); if (cur) { cur.text = $('text').value.trim(); soon(); } });
    root.Touch.sort($('strip'), (from, to) => { items.splice(to, 0, ...items.splice(from, 1)); order(); });
    $('zoom').addEventListener('input', e => { e.stopPropagation(); cur.zoom = val('zoom'); soon(); });
    // 격자에서는 사진을 끌어 보이는 자리를 옮기고, 두 손가락으로 키운다. 누르면 그 사진을 고른다
    const v = $('view'), find = e => { const r = v.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * plan.W, y = (e.clientY - r.top) / r.height * plan.H; return plan.cells.findIndex(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h); }, lim = n => Math.min(1, Math.max(0, n));
    root.Touch.pan(v, {
      down: e => { const i = plan ? find(e) : -1; if (i < 0) return false; if (cur !== items[i]) { cur = items[i]; strip(); soon(); } return $('way').value === 'grid'; },
      move: (dx, dy) => { const s = seen(cur), c = plan.cells[at(cur)]; if (!c) return; const r = plan.W / v.getBoundingClientRect().width, k = Math.max(c.w / s.w, c.h / s.h) * cur.zoom, fx = s.w * k - c.w, fy = s.h * k - c.h; if (fx > 1) cur.cx = lim(cur.cx - dx * r / fx); if (fy > 1) cur.cy = lim(cur.cy - dy * r / fy); soon(); },
      pinch: k => { $('zoom').value = cur.zoom * k; cur.zoom = val('zoom'); soon(); }
    });
    v.addEventListener('wheel', e => { if ($('way').value !== 'grid' || !(e.ctrlKey || e.metaKey) || !cur) return; e.preventDefault(); $('zoom').value = cur.zoom * Math.exp(-e.deltaY / 200); cur.zoom = val('zoom'); soon(); }, { passive: false });
    hand = root.Color.mount($('colors'), { value: { back: '#ffffff' }, sets: { back: { '#ffffff': '흰색', '#f2f4f6': '밝은 회색', '#191f28': '검정', '#f6e7c8': '크림', '#f7d9d9': '연한 분홍', '#dbe7f3': '연한 하늘', '#cfe8d5': '연한 초록' } }, change: soon, source: () => $('view') });
    ['way', 'gap', 'edge', 'shape', 'round', 'ground', 'join'].forEach(k => $(k).addEventListener($(k).type === 'checkbox' ? 'change' : 'input', () => { strip(); soon(); }));
    const base = () => safeName(items[0].name.replace(/\.[^.]+$/, ''), '사진') + '_합침', sort = () => $('ground').value === 'none' ? ['.png', 'image/png'] : ['.jpg', 'image/jpeg'];
    $('parts').addEventListener('click', async () => {
      if (busy || !items.length) return; busy = true; strip(); const o = opt(), list = items.map(seen), sets = groups(list, o), [ext, type] = sort(), files = [];
      try { for (const [n, g] of sets.entries()) { say(`만드는 중 (${n + 1}/${sets.length})`); const c = I.canvas(1, 1); draw(c, layout(g.map(i => list[i]), o), false, g.map(i => items[i])); files.push({ name: `${base()}_${String(n + 1).padStart(2, '0')}${ext}`, bytes: new Uint8Array(await (await I.encode(c, type, .93)).arrayBuffer()) }); I.free(c); } const z = new Blob(root.Papers.zip(files), { type: 'application/zip' }); I.save(z, base() + '.zip'); say(`${sets.length}장으로 나눠 저장했어요. ${size(z.size)}`); }
      catch (e) { say('만들지 못했어요. 사진 수를 줄여 다시 해 주세요.'); }
      busy = false; strip();
    });
    $('get').addEventListener('click', async () => {
      if (busy || !items.length) return; busy = true; strip(); say('만드는 중');
      try { const c = I.canvas(1, 1), p = layout(items.map(seen), opt()); draw(c, p, false); const [ext, type] = sort(), b = await I.encode(c, type, .93); I.free(c); I.save(b, base() + ext); say(`저장했어요. ${size(b.size)}`); }
      catch (e) { say('만들지 못했어요. 사진 수를 줄여 다시 해 주세요.'); }
      busy = false; strip();
    });
    strip(); root.CollageUI = { items, opt, get plan() { return plan; } };
  };
})(globalThis);
