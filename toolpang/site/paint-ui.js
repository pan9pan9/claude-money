// 그림판 화면. 셈은 paint.js, 색 고르기는 color.js, 아이폰 사진(HEIC) 읽기는 papers.js
// doc: 진짜 그림(투명 바탕). paper: 그 밑에 깔린 흰 종이. base: 화면에 보이는 그림, ink: 지금 긋는 선. 저장할 때 흰 종이와 합친다
(root => {
  const P = root.Paint, $ = id => document.getElementById(id), TAU = Math.PI * 2;
  const board = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const touchy = matchMedia('(pointer:coarse)').matches;
  // 아이폰은 한 장이 1,677만 픽셀을 넘으면 못 그린다
  const AREA = touchy ? 16e6 : 32e6, KEEP = (touchy ? 160 : 420) * 1048576;
  const INK = { '#151a23': '검정', '#8b93a1': '회색', '#ffffff': '흰색', '#e5322d': '빨강', '#ff7a2e': '주황', '#ffc814': '노랑', '#2f9e44': '초록', '#22b8e6': '하늘', '#1f5fe0': '파랑', '#7a3fe0': '보라', '#ff6fa8': '분홍', '#8a5a34': '갈색' };
  const MARK = { '#ffe03a': '노랑', '#8ce86a': '연두', '#5fd4ff': '하늘', '#ff9ad0': '분홍', '#ffb45c': '주황', '#c8a4ff': '보라' };
  // 도구마다 [굵기 최소, 최대, 처음]. 판이 화면에 꼭 맞을 때의 화면 px이라서 큰 사진에서도 같은 굵기로 보인다
  const SIZE = { pen: [1, 60, 5], mark: [6, 80, 24], eraser: [4, 140, 32], shape: [1, 40, 5], mosaic: [12, 160, 40] };
  const FONT = { sans: "'Pretendard Variable',Pretendard,sans-serif", serif: "'Nanum Myeongjo',AppleMyungjo,Batang,serif", hand: "'Nanum Pen Script',cursive" }, LINE = 1.35;
  const KEYS = { KeyV: 'select', KeyS: 'select', KeyP: 'pen', KeyB: 'pen', KeyH: 'mark', KeyE: 'eraser', KeyG: 'fill', KeyF: 'fill', KeyU: 'shape', KeyL: 'line', KeyA: 'arrow', KeyR: 'rect', KeyO: 'oval', KeyT: 'text', KeyM: 'mosaic', KeyI: 'pick' };

  root.PaintUI = () => {
    const view = $('view'), paper = $('paper'), base = $('base'), ink = $('ink'), ring = $('ring'), loupe = $('loupe'), type = $('letters'), typeBox = $('type-box'), frame = $('frame'), bx = base.getContext('2d'), ix = ink.getContext('2d'), history = new P.History(KEEP);
    let doc = board(1, 1), dx = doc.getContext('2d'), white = true, name = '', u = 1, v = { k: 1, x: 0, y: 0 }, fitted = true, VW = 0, VH = 0, dpr = 1, clean = 0, saved = 0;
    let tool = 'pen', before = 'pen', shape = 'line', act = null, sel = null, tx = null, writing = null, stroke = null, look = null, held = null, seenPen = 0, space = false, dirty = 0;
    const size = Object.fromEntries(Object.entries(SIZE).map(([k, s]) => [k, s[2]])), color = { ink: '#151a23', mark: '#ffe03a' }, note = { font: 'sans', size: 28, bold: false };
    /** 아직 아무것도 그리지 않은 판인가 */
    const blank = () => !sel && !writing && (history.now === 0 || history.now === clean);
    const mine = () => tool === 'mark' ? 'mark' : 'ink', pad = () => VW < 600 ? 8 : 20;

    /* ---------- 보기 ---------- */
    const BASE = 1, LIVE = 2, wake = n => { if (!dirty) requestAnimationFrame(() => { const d = dirty; dirty = 0; if (d & BASE) drawBase(); if (d & LIVE) drawInk(); }); dirty |= n; };
    const place = x => x.setTransform(v.k * dpr, 0, 0, v.k * dpr, Math.round(v.x * dpr), Math.round(v.y * dpr));
    function drawBase() {
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, base.width, base.height); place(bx);
      const s = v.k * dpr, x = P.clamp(Math.floor(-v.x / v.k), 0, doc.width), y = P.clamp(Math.floor(-v.y / v.k), 0, doc.height), w = Math.min(doc.width - x, Math.ceil(VW / v.k) + 2), h = Math.min(doc.height - y, Math.ceil(VH / v.k) + 2);
      bx.imageSmoothingEnabled = s < 2 && s !== 1; bx.imageSmoothingQuality = s < 1 ? 'high' : 'low'; if (w > 0 && h > 0) bx.drawImage(doc, x, y, w, h, x, y, w, h);
      if (stroke) { if (stroke.cells) stroke.now = [...stroke.cells.values()]; live(); }
      const p = paper.style; p.left = Math.round(v.x * dpr) / dpr + 'px'; p.top = Math.round(v.y * dpr) / dpr + 'px'; p.width = Math.round(doc.width * s) / dpr + 'px'; p.height = Math.round(doc.height * s) / dpr + 'px';
      paper.classList.toggle('is-clear', !white); grips(); if (writing) sit();
      $('zoom-n').textContent = Math.round(s * 100) + '%'; $('fit').hidden = fitted; $('dims').textContent = `${doc.width} × ${doc.height}`;
    }
    /** 지금 긋거나 고른 것만 다시 그린다 */
    function drawInk() {
      ix.setTransform(1, 0, 0, 1, 0, 0); ix.clearRect(0, 0, ink.width, ink.height); ink.className = stroke?.kind === 'mark' ? 'is-mark' : '';
      place(ix); ix.save(); ix.beginPath(); ix.rect(0, 0, doc.width, doc.height); ix.clip();
      if (stroke) live(); if (sel?.pic) { ix.imageSmoothingQuality = 'high'; ix.drawImage(sel.pic, sel.x, sel.y, sel.w, sel.h); } if (sel?.shape) figure(ix, sel);
      ix.restore();
    }
    const live = () => { const x = stroke.kind === 'eraser' || stroke.kind === 'mosaic' ? bx : ix; x.save(); if (x === bx) { place(bx); bx.beginPath(); bx.rect(0, 0, doc.width, doc.height); bx.clip(); } line(x, stroke); x.restore(); };
    function look2(k, x, y) { v = P.hold({ k, x, y }, doc.width, doc.height, VW, VH, pad()); wake(BASE | LIVE); }
    const whole = () => P.fit(doc.width, doc.height, VW, VH, pad(), dpr);
    function fitView() { fitted = true; look2(whole(), 0, 0); }
    function zoom(k, px = VW / 2, py = VH / 2) { k = P.clamp(k, Math.min(whole(), .05), 24 / dpr); const z = P.zoomAt(v, k, px, py); fitted = Math.abs(k / whole() - 1) < .01; if (fitted) return fitView(); look2(z.k, z.x, z.y); }
    const fresh = () => { const p = pad() * 2; return [Math.max(200, Math.round((VW - p) * dpr)), Math.max(200, Math.round((VH - p) * dpr))]; };
    function resized() {
      const w = view.clientWidth, h = view.clientHeight, d = Math.min(4, root.devicePixelRatio || 1); if (!w || !h || w === VW && h === VH && d === dpr) return;
      [VW, VH, dpr] = [w, h, d]; for (const c of [base, ink]) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      if (blank() && !history.past.length && !history.next.length) use(board(...fresh())); else fitted ? fitView() : look2(v.k, v.x, v.y); drawBase(); drawInk();
    }
    function use(c) { doc = c; dx = c.getContext('2d'); look = null; if (VW) { u = 1 / whole(); fitView(); } }

    /* ---------- 바꾸고 되돌리기 ---------- */
    const { TILE } = P, cols = () => Math.ceil(doc.width / TILE);
    /** 바꾸기 전에 조각을 떠 둔다. 이미 뜬 조각은 다시 뜨지 않는다 */
    function keep(tiles) {
      tx ||= { seen: new Set(), parts: [], bytes: 0 }; const add = [...tiles].filter(t => !tx.seen.has(t)); if (!add.length) return;
      const wide = Math.min(16, add.length), c = board(wide * TILE, Math.ceil(add.length / wide) * TILE); copyTiles(c.getContext('2d'), add, wide);
      add.forEach(t => tx.seen.add(t)); tx.parts.push({ list: add, wide, c }); tx.bytes += c.width * c.height * 4;
    }
    const copyTiles = (x, list, wide) => list.forEach((t, i) => { const n = cols(), sx = t % n * TILE, sy = Math.floor(t / n) * TILE, w = Math.min(TILE, doc.width - sx), h = Math.min(TILE, doc.height - sy); x.drawImage(doc, sx, sy, w, h, i % wide * TILE, Math.floor(i / wide) * TILE, w, h); });
    function done(same) { if (tx) history.push(tx); tx = null; if (!same) look = null; after(); }
    function after() { wake(BASE | LIVE); $('undo').disabled = !history.past.length && !sel?.pic && !sel?.shape && !writing; $('redo').disabled = !history.next.length; }
    /** 판을 통째로 바꾼다(열기, 크기, 자르기, 돌리기) */
    function swapDoc(c, clear = white, title = name) { history.push({ whole: { c: doc, white, name }, bytes: doc.width * doc.height * 4 }); white = clear; name = title; use(c); after(); }
    function swap(s) {
      look = null;
      if (s.whole) { const o = s.whole; s.whole = { c: doc, white, name }; s.bytes = doc.width * doc.height * 4; white = o.white; name = o.name; use(o.c); return; }
      for (const p of s.parts) {
        const now = board(p.c.width, p.c.height), n = cols(); copyTiles(now.getContext('2d'), p.list, p.wide);
        p.list.forEach((t, i) => { const x = t % n * TILE, y = Math.floor(t / n) * TILE, w = Math.min(TILE, doc.width - x), h = Math.min(TILE, doc.height - y); dx.clearRect(x, y, w, h); dx.drawImage(p.c, i % p.wide * TILE, Math.floor(i / p.wide) * TILE, w, h, x, y, w, h); }); p.c = now;
      }
    }
    const back = () => { settle(); history.undo(swap); after(); }, again = () => { settle(); history.redo(swap); after(); };
    const unsaved = () => history.now !== saved || !!sel?.pic || !!sel?.shape || !!(writing && type.value.trim());

    /* ---------- 그리기 ---------- */
    function line(x, s) {
      if (s.kind === 'mosaic') { for (const [cx, cy, c] of s.now ? s.now.splice(0) : s.cells.values()) { const X = cx * s.m, Y = cy * s.m, w = Math.min(s.m, doc.width - X), h = Math.min(s.m, doc.height - Y); if (c[3] < 1) x.clearRect(X, Y, w, h); x.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${c[3]})`; x.fillRect(X, Y, w, h); } return; }
      const p = s.pts, n = p.length; x.fillStyle = x.strokeStyle = s.kind === 'eraser' ? '#000' : s.color; if (s.kind === 'eraser') x.globalCompositeOperation = 'destination-out';
      x.beginPath();
      if (n === 1) { x.arc(p[0].x, p[0].y, p[0].r, 0, TAU); x.fill(); return; }
      if (s.vary) { // 펜 압력으로 굵기가 바뀌는 선: 동그라미와 그 사이를 잇는 네모를 한 번에 칠한다
        for (let i = 0; i < n; i++) { const a = p[i]; x.moveTo(a.x + a.r, a.y); x.arc(a.x, a.y, a.r, 0, TAU); if (!i) continue; const b = p[i - 1], d = Math.hypot(a.x - b.x, a.y - b.y); if (!d) continue; const nx = (b.y - a.y) / d, ny = (a.x - b.x) / d; x.moveTo(b.x - nx * b.r, b.y - ny * b.r); x.lineTo(a.x - nx * a.r, a.y - ny * a.r); x.lineTo(a.x + nx * a.r, a.y + ny * a.r); x.lineTo(b.x + nx * b.r, b.y + ny * b.r); x.closePath(); }
        x.fill(); return;
      }
      x.lineWidth = p[0].r * 2; x.lineCap = x.lineJoin = 'round'; x.moveTo(p[0].x, p[0].y);
      for (let i = 1; i < n - 1; i++) x.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
      x.lineTo(p[n - 1].x, p[n - 1].y); x.stroke();
    }
    function figure(x, s) {
      const { kind, color: c, width: w, full } = s.shape; x.save(); x.strokeStyle = x.fillStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = kind === 'rect' ? 'miter' : 'round'; x.beginPath();
      if (s.a) {
        if (kind === 'arrow') { const g = P.arrow(s.a, s.b, w); x.moveTo(s.a.x, s.a.y); x.lineTo(g.neck.x, g.neck.y); x.stroke(); x.beginPath(); g.head.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); x.lineWidth = Math.min(w, 4 * u); x.stroke(); x.fill(); }
        else { x.moveTo(s.a.x, s.a.y); x.lineTo(s.b.x, s.b.y); x.stroke(); }
      } else {
        if (kind === 'rect') x.rect(s.x, s.y, s.w, s.h); else if (kind === 'oval') x.ellipse(s.x + s.w / 2, s.y + s.h / 2, s.w / 2, s.h / 2, 0, 0, TAU); else { x.moveTo(s.x + s.w / 2, s.y); x.lineTo(s.x + s.w, s.y + s.h); x.lineTo(s.x, s.y + s.h); x.closePath(); }
        if (full) x.fill(); x.stroke();
      }
      x.restore();
    }
    const spread = s => s.a ? P.box(s.a, s.b) : s, grow = (o, n) => ({ x: o.x - n, y: o.y - n, w: o.w + n * 2, h: o.h + n * 2 });
    const pixels = () => look ||= dx.getImageData(0, 0, doc.width, doc.height);
    function fillAt(p) {
      if (p.x < 0 || p.y < 0 || p.x >= doc.width || p.y >= doc.height) return; const d = pixels(), hit = P.flood(d.data, d.width, d.height, p.x, p.y, Number($('near').value) * 2.55), c = Color.rgb(color.ink);
      const o = P.pour(d.data, d.width, d.height, hit, c); keep(P.tilesOfBox(o, d.width, d.height)); dx.putImageData(d, 0, 0, o.x, o.y, o.w, o.h); done(true);
    }
    /** 모자이크 칸은 글자가 읽히지 않을 만큼 크게 */
    const grain = () => Math.max(4, Math.round(Math.max(9 * u, size.mosaic * u / 3.2)));
    function hide(o) { // 고른 네모를 통째로 모자이크
      const m = Math.max(4, Math.round(Math.max(10 * u, Math.min(o.w, o.h) / 9))), c = board(o.w, o.h), x = c.getContext('2d', { willReadFrequently: true }); if (sel.pic) x.drawImage(sel.pic, 0, 0, c.width, c.height); else x.drawImage(doc, -o.x, -o.y);
      const d = x.getImageData(0, 0, c.width, c.height).data, all = new Map(); for (let cy = 0; cy * m < c.height; cy++) for (let cx = 0; cx * m < c.width; cx++) all.set(cy * 1e5 + cx, [cx, cy, P.cell(d, c.width, c.height, m, cx, cy)]);
      for (const [cx, cy, k] of all.values()) { x.clearRect(cx * m, cy * m, m, m); x.fillStyle = `rgba(${k[0]},${k[1]},${k[2]},${k[3]})`; x.fillRect(cx * m, cy * m, m, m); } return c;
    }

    /* ---------- 고른 것 ---------- */
    /** 손에 든 것(옮기던 조각, 도형, 쓰던 글자)을 판에 내려놓는다 */
    function settle() {
      if (writing) { const w = writing, t = type.value.replace(/\s+$/, ''); writing = null; typeBox.hidden = true; type.value = ''; type.blur(); if (t) {
        const s = note.size * u, rows = t.split('\n'); dx.save(); dx.font = `${note.bold ? 700 : 400} ${s}px ${FONT[note.font]}`; const m = dx.measureText('가'), wide = Math.max(...rows.map(r => dx.measureText(r).width)), rise = (s * LINE - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
        keep(P.tilesOfBox(grow({ x: w.x, y: w.y, w: wide, h: rows.length * s * LINE }, s * .3), doc.width, doc.height)); dx.fillStyle = color.ink; rows.forEach((r, i) => dx.fillText(r, w.x, w.y + rise + i * s * LINE)); dx.restore(); done(); } }
      const s = sel; sel = null; grips();
      if (s?.shape) { const o = grow(spread(s), s.shape.width * 3 + 12); keep(s.a ? P.tilesOfPath([s.a, s.b], s.shape.width * 2 + 8, doc.width, doc.height) : P.tilesOfBox(o, doc.width, doc.height)); figure(dx, s); done(); }
      else if (s?.pic) { keep(P.tilesOfBox(s, doc.width, doc.height)); dx.imageSmoothingEnabled = s.pic.width !== s.w || s.pic.height !== s.h; dx.imageSmoothingQuality = 'high'; dx.drawImage(s.pic, s.x, s.y, s.w, s.h); dx.imageSmoothingEnabled = true; done(); }
      options(); wake(LIVE); return !!s;
    }
    /** 고른 곳을 판에서 떼어 손에 든다 */
    function lift() { if (!sel || sel.pic || sel.shape) return; const c = board(sel.w, sel.h); c.getContext('2d').drawImage(doc, -sel.x, -sel.y); keep(P.tilesOfBox(sel, doc.width, doc.height)); dx.clearRect(sel.x, sel.y, sel.w, sel.h); look = null; sel.pic = c; after(); }
    function drop() { // 지우기
      if (sel?.shape || sel?.pic) { sel = null; if (tx) done(); } else if (sel) { keep(P.tilesOfBox(sel, doc.width, doc.height)); dx.clearRect(sel.x, sel.y, sel.w, sel.h); sel = null; done(); } options(); after();
    }
    const HANDS = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    function grips() {
      const on = !!sel && !act?.quiet, line = on && sel.a, o = on && spread(sel); frame.hidden = !on; if (on) { const s = frame.style; s.left = v.x + o.x * v.k + 'px'; s.top = v.y + o.y * v.k + 'px'; s.width = o.w * v.k + 'px'; s.height = o.h * v.k + 'px'; frame.classList.toggle('is-line', !!line); }
      if (line) for (const [h, p] of [['nw', sel.a], ['se', sel.b]]) { const g = frame.querySelector(`[data-h=${h}]`).style; g.left = (p.x - o.x) * v.k + 'px'; g.top = (p.y - o.y) * v.k + 'px'; } else frame.querySelectorAll('i').forEach(i => i.removeAttribute('style'));
      const edge = !touchy && !sel && !writing && !act; for (const e of view.querySelectorAll('.pt-edge')) { e.hidden = !edge; const h = e.dataset.e; e.style.left = v.x + doc.width * v.k * (h === 's' ? .5 : 1) + 'px'; e.style.top = v.y + doc.height * v.k * (h === 'e' ? .5 : 1) + 'px'; }
    }
    const turned = (c, how) => { const o = how === 'turn' ? board(c.height, c.width) : board(c.width, c.height), x = o.getContext('2d'); if (how === 'turn') { x.translate(o.width, 0); x.rotate(Math.PI / 2); } else { x.translate(o.width, 0); x.scale(-1, 1); } x.drawImage(c, 0, 0); return o; };
    function turn(how) {
      if (sel && !sel.shape) { lift(); sel.pic = turned(sel.pic, how); if (how === 'turn') { const { x, y, w, h } = sel; Object.assign(sel, { x: Math.round(x + (w - h) / 2), y: Math.round(y + (h - w) / 2), w: h, h: w }); } after(); }
      else { settle(); swapDoc(turned(doc, how)); }
    }
    function crop() { if (!sel) return; const o = P.inside(sel, doc.width, doc.height); settle(); if (!o) return; const c = board(o.w, o.h); c.getContext('2d').drawImage(doc, -o.x, -o.y); swapDoc(c); }
    function select(o) { settle(); setTool('select'); sel = o; options(); after(); }
    /** 사진을 판 위에 얹는다. 크면 판 안에 들어오게 줄인다 */
    function put(c) { const k = Math.min(1, doc.width / c.width, doc.height / c.height), w = Math.round(c.width * k), h = Math.round(c.height * k), mid = { x: (VW / 2 - v.x) / v.k, y: (VH / 2 - v.y) / v.k }; select({ x: Math.round(P.clamp(mid.x - w / 2, 0, doc.width - w)), y: Math.round(P.clamp(mid.y - h / 2, 0, doc.height - h)), w, h, pic: c }); }

    /* ---------- 글자 ---------- */
    function write(p) { writing = { x: p.x, y: p.y - note.size * u * LINE / 2 }; type.value = ''; typeBox.hidden = false; sit(); type.focus({ preventScroll: true }); after(); }
    function sit() {
      const s = note.size * u * v.k, F = Math.max(16, s), z = s / F, t = type.style; ix.save(); ix.font = `${note.bold ? 700 : 400} ${F}px ${FONT[note.font]}`; const rows = type.value.split('\n'), wide = Math.max(F * 2, ...rows.map(r => ix.measureText(r).width)) + F * .5, high = rows.length * F * LINE; ix.restore();
      const w = wide * z / v.k; if (writing.x + w > doc.width) writing.x = Math.max(0, doc.width - w); writing.y = P.clamp(writing.y, 0, Math.max(0, doc.height - high * z / v.k)); writing.x = Math.max(0, writing.x);
      t.font = `${note.bold ? 700 : 400} ${F}px/${LINE} ${FONT[note.font]}`; t.width = wide + 'px'; t.height = high + 'px'; t.transform = `scale(${z})`; t.color = color.ink;
      const b = typeBox.style; b.left = v.x + writing.x * v.k + 'px'; b.top = v.y + writing.y * v.k + 'px'; b.width = wide * z + 'px'; b.height = high * z + 'px';
    }

    /* ---------- 손 ---------- */
    const at = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.left - v.x) / v.k, y: (e.clientY - r.top - v.y) / v.k }; };
    const force = e => e.pointerType === 'pen' && e.pressure ? .35 + Math.pow(e.pressure, .8) * 1.15 : 1;
    function begin(e, p) {
      const kind = tool, r = size[kind] * u / 2;
      if (kind === 'mosaic') {
        const d = pixels(), m = grain(), s = stroke = { kind, m, cells: new Map(), now: [], pts: [p] }; let last = p;
        const add = q => { for (const [cx, cy] of P.cells(last, q, r, m, d.width, d.height)) { const k = cy * 1e5 + cx; if (!s.cells.has(k)) { const c = [cx, cy, P.cell(d.data, d.width, d.height, m, cx, cy)]; s.cells.set(k, c); s.now.push(c); } } last = q; if (s.now.length) requestAnimationFrame(() => stroke === s && live()); };
        add(p); return { move: (q, e2) => { for (const o of flow(e2)) add(at(o)); }, up() { stroke = null; s.now = null; if (!s.cells.size) return after(); const t = new Set(); for (const [cx, cy] of s.cells.values()) P.tilesOfBox({ x: cx * m, y: cy * m, w: m, h: m }, doc.width, doc.height, t); keep(t); line(dx, s); const d2 = d.data; for (const [cx, cy, c] of s.cells.values()) for (let y = cy * m; y < Math.min(d.height, (cy + 1) * m); y++) for (let x = cx * m; x < Math.min(d.width, (cx + 1) * m); x++) { const i = (y * d.width + x) * 4; d2[i] = c[0]; d2[i + 1] = c[1]; d2[i + 2] = c[2]; d2[i + 3] = Math.round(c[3] * 255); } done(true); }, stop() { stroke = null; wake(BASE); } };
      }
      const soft = P.steady($('calm').getAttribute('aria-pressed') === 'true' && kind === 'pen' ? 70 : 11), s = stroke = { kind, color: color[mine()], pts: [], vary: false }; let tail = null, raf = 0;
      const add = o => { const q = at(o), f = kind === 'pen' ? force(o) : 1; if (f !== 1) s.vary = true; const g = soft(q.x, q.y, o.timeStamp), l = s.pts.at(-1); tail = { ...q, r: r * f }; if (!l || Math.hypot(g.x - l.x, g.y - l.y) * v.k > .6) s.pts.push({ ...g, r: l ? l.r + (r * f - l.r) * .4 : r * f }); };
      const paint = () => { raf ||= requestAnimationFrame(() => { raf = 0; if (stroke !== s) return; const n = s.pts.length; if (tail) s.pts.push({ ...tail, r: s.pts.at(-1).r }); if (kind === 'eraser') live(); else drawInk(); s.pts.length = n; }); };
      add(e); paint(); const first = s.pts[0];
      return {
        move(q, e2) { if (e2.shiftKey) { s.pts = [first, { ...P.snap(first, q, true), r: first.r }]; tail = null; s.straight = true; } else { if (s.straight) { s.pts = [first]; s.straight = false; } for (const o of flow(e2)) add(o); } paint(); },
        up() { if (tail && s.pts.length > 1 && Math.hypot(tail.x - s.pts.at(-1).x, tail.y - s.pts.at(-1).y) * v.k > .3) s.pts.push({ ...tail, r: s.pts.at(-1).r }); stroke = null; const most = Math.max(...s.pts.map(p => p.r)); keep(P.tilesOfPath(s.pts, most, doc.width, doc.height)); if (!tx) return after(); dx.save(); if (kind === 'mark') { dx.globalAlpha = .6; dx.globalCompositeOperation = 'multiply'; } line(dx, s); dx.restore(); done(); },
        stop() { stroke = null; wake(BASE | LIVE); },
      };
    }
    const flow = e => { const l = e.getCoalescedEvents?.(); return l?.length ? l : [e]; };
    const reach = (o, p, more) => p.x >= o.x - more && p.y >= o.y - more && p.x <= o.x + o.w + more && p.y <= o.y + o.h + more;
    function grab(e, p) { // 고른 것을 옮기거나 늘이는 중
      const h = e.target.dataset.h, o = { ...sel, a: sel.a && { ...sel.a }, b: sel.b && { ...sel.b } };
      return {
        move(q, e2) {
          const mx = q.x - p.x, my = q.y - p.y; if (!mx && !my) return; lift();
          if (sel.a) { const move = c => ({ x: c.x + mx, y: c.y + my }); if (h !== 'se') sel.a = move(o.a); if (h !== 'nw') sel.b = move(o.b); if (h && e2.shiftKey) h === 'se' ? sel.b = P.snap(sel.a, sel.b, true) : sel.a = P.snap(sel.b, sel.a, true); }
          else if (h) Object.assign(sel, P.stretch(o, h, mx, my, sel.pic ? !e2.shiftKey : e2.shiftKey)); else Object.assign(sel, { x: Math.round(o.x + mx), y: Math.round(o.y + my) });
          grips(); wake(LIVE);
        },
        up() { if (sel.pic && !sel.a) Object.assign(sel, { x: Math.round(sel.x), y: Math.round(sel.y), w: Math.max(1, Math.round(sel.w)), h: Math.max(1, Math.round(sel.h)) }); after(); }, stop() { Object.assign(sel, o); after(); },
      };
    }
    function start(e) {
      const p = at(e), t = e.target, more = (touchy ? 14 : 6) / v.k;
      if (e.button === 1 || space) { const o = { ...v }; view.classList.add('is-pan'); return { move: (q, e2) => { fitted = false; look2(o.k, o.x + e2.clientX - e.clientX, o.y + e2.clientY - e.clientY); }, up() { view.classList.remove('is-pan'); after(); }, stop() { view.classList.remove('is-pan'); } }; }
      if (t.dataset.e) { const h = t.dataset.e, w0 = doc.width, h0 = doc.height; let w = w0, H = h0; return { move(q) { if (h !== 's') w = P.clamp(Math.round(w0 + q.x - p.x), 1, 8192); if (h !== 'e') H = P.clamp(Math.round(h0 + q.y - p.y), 1, 8192); frame.hidden = false; frame.classList.add('is-size'); Object.assign(frame.style, { left: v.x + 'px', top: v.y + 'px', width: w * v.k + 'px', height: H * v.k + 'px' }); $('dims').textContent = `${w} × ${H}`; }, up() { frame.classList.remove('is-size'); grips(); if (w !== w0 || H !== h0) resize(w, H, false); else after(); }, stop() { frame.classList.remove('is-size'); grips(); after(); } }; }
      if (t.closest('#type-hold')) { const o = { ...writing }; return { move(q) { writing.x = o.x + q.x - p.x; writing.y = o.y + q.y - p.y; sit(); }, up() { type.focus({ preventScroll: true }); }, stop() {} }; }
      if (sel && t.dataset.h) return grab(e, p);
      if (tool === 'select') {
        if (sel && reach(spread(sel), p, sel.a ? more : 0)) return grab(e, p); settle();
        return { quiet: false, move(q) { const o = P.inside(P.box(p, q), doc.width, doc.height); sel = o && (o.w * v.k > 3 || o.h * v.k > 3) ? o : null; grips(); }, up() { options(); after(); }, stop() { sel = null; grips(); } };
      }
      if (tool === 'shape') {
        // 방금 그린 도형은 테두리를 잡아야 움직인다. 안쪽에서 끌면 새 도형을 그린다(얼굴 안에 눈 그리기)
        if (sel?.shape && !sel.a && reach(sel, p, more) && !reach(grow(sel, -more), p, 0)) return grab(e, p); settle();
        const flat = shape === 'line' || shape === 'arrow', look = { kind: shape, color: color.ink, width: size.shape * u, full: $('full').getAttribute('aria-pressed') === 'true' };
        return { quiet: true, move(q, e2) { if (e2.shiftKey) q = P.snap(p, q, flat); if (Math.hypot(q.x - p.x, q.y - p.y) * v.k < 3) { sel = null; return wake(LIVE); } sel = flat ? { a: p, b: q, shape: look } : { ...P.box(p, q), shape: look }; wake(LIVE); }, up() { options(); after(); }, stop() { sel = null; after(); } };
      }
      if (tool === 'text') { if (writing) { settle(); return { move() {}, up() {}, stop() {} }; } return { move() {}, up(q) { write(q || p); }, stop() {} }; }
      settle();
      if (tool === 'fill') return { move() {}, up() { view.classList.add('is-busy'); setTimeout(() => { fillAt(p); view.classList.remove('is-busy'); }); }, stop() {} };
      if (tool === 'pick') { peek(e); return { move: (q, e2) => peek(e2), up(q) { const c = peek({ point: q || p }); loupe.hidden = true; if (c) { colors.set(c); color[before === 'mark' ? 'mark' : 'ink'] = c; } setTool(before); }, stop() { loupe.hidden = true; } }; }
      return begin(e, p);
    }
    const eye = board(11, 11), ex = eye.getContext('2d', { willReadFrequently: true });
    function peek(e) { // 돋보기. 가운데 점의 색을 준다
      const p = e.point || at(e), x = Math.floor(p.x), y = Math.floor(p.y); if (x < 0 || y < 0 || x >= doc.width || y >= doc.height) { loupe.hidden = true; return null; }
      ex.fillStyle = '#fff'; ex.fillRect(0, 0, 11, 11); ex.drawImage(doc, 5 - x, 5 - y); const d = ex.getImageData(5, 5, 1, 1).data, c = Color.hex(d[0], d[1], d[2]); if (e.point) return c;
      const l = loupe.getContext('2d'); l.imageSmoothingEnabled = false; l.drawImage(eye, 0, 0, 110, 110); l.lineWidth = 2; l.strokeStyle = '#fff'; l.strokeRect(49, 49, 12, 12); l.strokeStyle = '#000'; l.strokeRect(47, 47, 16, 16);
      const X = v.x + p.x * v.k, Y = v.y + p.y * v.k; loupe.style.color = c; loupe.style.left = P.clamp(X - 55, 4, VW - 114) + 'px'; loupe.style.top = (Y > 150 ? Y - 140 : Y + 40) + 'px'; loupe.hidden = false; return c;
    }
    const fingers = new Map(); let pinch = null, began = 0, from = null;
    view.addEventListener('pointerdown', e => {
      if (e.target === type || e.target.closest('button')) return; if (e.pointerType === 'mouse' && e.button > 1) return;
      if (document.activeElement !== type || !e.target.closest('#type-hold')) document.activeElement?.blur?.(); e.preventDefault();
      if (e.pointerType === 'pen') seenPen = e.timeStamp;
      if (e.pointerType === 'touch') {
        if (seenPen && e.timeStamp - seenPen < 700) return; // 펜으로 그릴 때 닿은 손바닥
        fingers.set(e.pointerId, e);
        if (fingers.size === 2) { // 두 손가락이면 긋던 것을 거두고 확대한다. 이미 길게 그은 뒤라면 그대로 둔다
          if (act && (e.timeStamp - began > 350 && Math.hypot(act.e.clientX - from.clientX, act.e.clientY - from.clientY) > 24)) return;
          if (act) { act.stop(); act = null; } const [a, b] = [...fingers.values()], r = view.getBoundingClientRect(); pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top, v: { ...v } }; view.setPointerCapture(e.pointerId); return;
        }
        if (fingers.size > 2) return;
      }
      if (act || pinch) return; $('say').hidden = true; view.setPointerCapture(e.pointerId); began = e.timeStamp; from = e; act = start(e); if (act) { act.id = e.pointerId; act.e = e; } halo(e); grips();
    });
    view.addEventListener('pointermove', e => {
      if (e.pointerType === 'pen') seenPen = e.timeStamp; if (fingers.has(e.pointerId)) fingers.set(e.pointerId, e);
      if (pinch) { if (fingers.size < 2) return; const [a, b] = [...fingers.values()], r = view.getBoundingClientRect(), k = P.clamp(pinch.v.k * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d, Math.min(whole(), .05), 24 / dpr), z = P.zoomAt(pinch.v, k, pinch.x, pinch.y); fitted = false; return look2(k, z.x + (a.clientX + b.clientX) / 2 - r.left - pinch.x, z.y + (a.clientY + b.clientY) / 2 - r.top - pinch.y); }
      if (act?.id === e.pointerId) { act.e = e; act.move(at(e), e); } else if (!act && tool === 'pick' && e.pointerType !== 'touch') peek(e); halo(e);
      if (!act && sel && tool === 'select') view.style.cursor = reach(spread(sel), at(e), 0) ? 'move' : ''; else if (!sel) view.style.cursor = '';
    });
    const end = (e, off) => { fingers.delete(e.pointerId); if (pinch) { if (!fingers.size) { pinch = null; if (v.k < whole() * 1.03) fitView(); after(); } return; } if (act?.id !== e.pointerId) return; const a = act; act = null; off ? a.stop() : a.up(at(e)); halo(e); grips(); };
    view.addEventListener('pointerup', e => end(e)); view.addEventListener('pointercancel', e => end(e, true)); view.addEventListener('pointerleave', () => { ring.hidden = true; if (!act) loupe.hidden = true; });
    view.addEventListener('contextmenu', e => { if (e.target !== type) e.preventDefault(); });
    view.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); const r = view.getBoundingClientRect(); return zoom(v.k * Math.exp(-P.clamp(e.deltaY, -60, 60) * .008), e.clientX - r.left, e.clientY - r.top); }
      const o = { ...v }; look2(v.k, v.x - (e.shiftKey ? e.deltaY : e.deltaX), v.y - (e.shiftKey ? 0 : e.deltaY)); if (o.x !== v.x || o.y !== v.y) e.preventDefault(); // 더 밀 곳이 없으면 쪽이 밀린다
    }, { passive: false });
    /** 붓 크기를 보여 주는 동그라미 */
    function halo(e) {
      const d = (size[tool] || 0) * u * v.k, on = !!SIZE[tool] && tool !== 'shape' && d >= 6 && !e.target.closest?.('[data-h],[data-e]') && (e.pointerType !== 'touch' || act && tool !== 'pen'); ring.hidden = !on; if (!on) return;
      const r = view.getBoundingClientRect(); ring.style.width = ring.style.height = d + 'px'; ring.style.transform = `translate(${e.clientX - r.left - d / 2}px,${e.clientY - r.top - d / 2}px)`;
    }

    /* ---------- 도구 줄 ---------- */
    const colors = Color.mount($('hue'), { value: { ink: color.ink }, sets: { ink: INK }, change: c => { color[mine()] = c; if (sel?.shape) { sel.shape.color = c; wake(LIVE); } if (writing) sit(); if (['eraser', 'select', 'mosaic'].includes(tool)) setTool('pen'); } });
    $('hue').querySelector('[data-drop]').addEventListener('click', e => { e.stopImmediatePropagation(); setTool('pick'); }, true);
    const swatch = () => tool === 'mark' ? colors.show(MARK, color.mark) : colors.show(INK, color.ink);
    function setTool(t) {
      if (['line', 'arrow', 'rect', 'oval', 'tri'].includes(t)) { shape = t; t = 'shape'; }
      if (t === 'pick') { if (tool !== 'pick') { settle(); before = ['select', 'eraser', 'mosaic'].includes(tool) ? 'pen' : tool; } } else if (t !== tool || t !== 'shape') settle();
      if (t !== 'fill' && t !== 'mosaic') look = null; tool = t; loupe.hidden = true; ring.hidden = true; view.style.cursor = ''; $('pt').dataset.tool = t;
      document.querySelectorAll('[data-tool]').forEach(b => b.matches('button') && b.setAttribute('aria-pressed', b.dataset.tool === t)); document.querySelectorAll('[data-shape]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shape === shape));
      swatch(); options(); after();
    }
    function options() {
      const s = SIZE[tool], r = $('wide'); $('o-size').hidden = !s; if (s) { r.min = s[0]; r.max = s[1]; r.value = size[tool]; $('wide-n').textContent = size[tool]; }
      $('calm').hidden = tool !== 'pen'; $('o-shape').hidden = $('full').hidden = tool !== 'shape'; $('full').disabled = shape === 'line' || shape === 'arrow'; $('o-near').hidden = tool !== 'fill'; $('o-text').hidden = tool !== 'text'; $('wipe').hidden = tool !== 'eraser';
      $('o-sel').hidden = tool !== 'select'; const on = !!sel; $('all').hidden = on; for (const i of ['crop', 'hide', 'del']) $(i).hidden = !on;
      $('tell').textContent = { select: on ? '' : '끌어서 고르세요', eraser: '', mosaic: '가릴 곳을 문지르세요', pick: '쓰고 싶은 색을 누르세요' }[tool] || '';
    }
    $('wide').addEventListener('input', () => { size[tool] = Number($('wide').value); $('wide-n').textContent = size[tool]; if (sel?.shape) { sel.shape.width = size.shape * u; wake(LIVE); } });
    document.querySelectorAll('button[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
    document.querySelectorAll('[data-shape]').forEach(b => b.addEventListener('click', () => { if (sel?.shape) settle(); setTool(b.dataset.shape); }));
    const flick = b => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); return on; };
    $('calm').addEventListener('click', () => flick($('calm'))); $('full').addEventListener('click', () => { const on = flick($('full')); if (sel?.shape && !sel.a) { sel.shape.full = on; wake(LIVE); } });
    Papers.inside.sizer(); $('size').value = note.size; $('size').addEventListener('change', () => { note.size = P.clamp(Number($('size').value) || 28, 8, 300); $('size').value = note.size; if (writing) { sit(); type.focus({ preventScroll: true }); } });
    let far = false; $('font').addEventListener('change', async () => {
      note.font = $('font').value; if (note.font !== 'sans' && !far) { far = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700&family=Nanum+Pen+Script&display=swap'; await new Promise(r => { l.onload = r; l.onerror = r; document.head.append(l); }); }
      if (writing) { sit(); type.focus({ preventScroll: true }); try { await document.fonts.load(`${note.bold ? 700 : 400} 20px ${FONT[note.font]}`, type.value || '가'); } catch (e) { /* 기기 글꼴로 보인다 */ } if (writing) sit(); }
    });
    $('bold').addEventListener('click', () => { note.bold = flick($('bold')); if (writing) { sit(); type.focus({ preventScroll: true }); } });
    type.addEventListener('input', () => { sit(); after(); }); type.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && !e.isComposing) settle(); if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); settle(); save(name && /jpe?g$/i.test(name) ? 'jpg' : 'png'); } });
    type.addEventListener('blur', () => setTimeout(() => { if (writing && !type.value.trim() && document.activeElement !== type && !document.activeElement.closest('.pt-opts,.pt-hue')) settle(); }, 200));

    $('undo').addEventListener('click', back); $('redo').addEventListener('click', again);
    $('new').addEventListener('click', () => { settle(); if (blank()) return say('이미 빈 판이에요'); swapDoc(board(...fresh()), true, ''); clean = history.now; say('새 판을 폈어요. 되돌리기를 누르면 앞 그림이 돌아와요'); });
    $('wipe').addEventListener('click', () => { keep(P.tilesOfBox({ x: 0, y: 0, w: doc.width, h: doc.height }, doc.width, doc.height)); dx.clearRect(0, 0, doc.width, doc.height); done(); });
    $('all').addEventListener('click', () => { select({ x: 0, y: 0, w: doc.width, h: doc.height }); });
    $('crop').addEventListener('click', crop); $('del').addEventListener('click', drop); $('turn').addEventListener('click', () => turn('turn')); $('flip').addEventListener('click', () => turn('flip'));
    $('hide').addEventListener('click', () => { const o = P.inside(sel, doc.width, doc.height); if (!o) return; if (sel.pic) { sel.pic = hide(sel); return after(); } const c = hide(o); keep(P.tilesOfBox(o, doc.width, doc.height)); dx.clearRect(o.x, o.y, o.w, o.h); dx.drawImage(c, o.x, o.y); done(); });
    $('zoom-in').addEventListener('click', () => zoom(v.k * 1.25)); $('zoom-out').addEventListener('click', () => zoom(v.k / 1.25)); $('fit').addEventListener('click', fitView);
    const big = on => { $('pt').classList.toggle('is-big', on); document.documentElement.classList.toggle('pt-lock', on); $('big').querySelector('[data-t]').textContent = on ? '작게' : '크게'; $('big').setAttribute('aria-pressed', on); };
    $('big').addEventListener('click', () => big(!$('pt').classList.contains('is-big')));

    /* ---------- 판 크기 ---------- */
    function resize(w, h, all) {
      settle(); const o = P.limit(w, h, AREA), c = board(o.w, o.h), x = c.getContext('2d'); if (all) { let s = doc; x.imageSmoothingQuality = 'high'; while (s.width > c.width * 2 && s.height > c.height * 2) { const n = board(s.width / 2, s.height / 2), y = n.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, n.width, n.height); s = n; } x.drawImage(s, 0, 0, c.width, c.height); } else x.drawImage(doc, 0, 0);
      swapDoc(c); if (o.cut) say(`너무 커서 ${o.w} × ${o.h}로 맞췄어요`);
    }
    const sizer = $('sizer'), W = $('sz-w'), H = $('sz-h'), all = () => $('sz-how').value === 'all';
    $('scale').addEventListener('click', () => { settle(); W.value = doc.width; H.value = doc.height; $('sz-clear').checked = !white; sizer.showModal(); W.select(); });
    const ratio = (a, b, k) => a.addEventListener('input', () => { if (all() && $('sz-keep').checked && a.value) b.value = Math.max(1, Math.round(a.value * k())); }); ratio(W, H, () => doc.height / doc.width); ratio(H, W, () => doc.width / doc.height);
    $('sz-how').addEventListener('change', () => { $('sz-keep').closest('.ds-checkbox').hidden = !all(); if (all() && $('sz-keep').checked) H.value = Math.max(1, Math.round(W.value * doc.height / doc.width)); });
    document.querySelectorAll('[data-by]').forEach(b => b.addEventListener('click', () => { W.value = Math.max(1, Math.round(doc.width * b.dataset.by)); H.value = Math.max(1, Math.round(doc.height * b.dataset.by)); }));
    $('sz-form').addEventListener('submit', e => { e.preventDefault(); const w = Math.round(W.value), h = Math.round(H.value); if (!(w > 0 && h > 0)) return; sizer.close(); const clear = !$('sz-clear').checked; if (w !== doc.width || h !== doc.height) { resize(w, h, all()); white = clear; after(); } else if (clear !== white) { white = clear; after(); } });

    /* ---------- 열기 ---------- */
    async function open(f) {
      const I = Papers.inside; let b; try { b = await I.bitmap(f, I.kind(await I.head(f), f.name)); } catch (e) { say('사진 파일만 열 수 있어요: ' + f.name); return null; }
      const o = P.limit(b.width, b.height, AREA), c = board(o.w, o.h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, o.w, o.h); b.close?.(); if (o.cut) say(`사진이 아주 커서 ${o.w} × ${o.h}로 줄여 열었어요`); return c;
    }
    const seeThrough = c => { const s = board(Math.min(512, c.width), Math.min(512, c.height)), x = s.getContext('2d'); x.drawImage(c, 0, 0, s.width, s.height); const d = x.getImageData(0, 0, s.width, s.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true; return false; };
    function start2(c, title) { swapDoc(c, !seeThrough(c), title); }
    /** 빈 판이면 사진이 곧 판이 되고, 그리던 것이 있으면 그 위에 얹는다. 새로 열기만 물어본다 */
    async function take(files, ask) {
      for (const f of files) { const c = await open(f); if (!c) continue; settle(); if (blank()) { start2(c, f.name || ''); continue; } if (ask) { held = { c, name: f.name }; $('asker').showModal(); return; } put(c); say('끌어서 옮기고 모서리로 크기를 바꾸세요'); }
    }
    $('file').addEventListener('change', e => { const l = [...e.target.files]; e.target.value = ''; take(l, true); });
    $('ask-over').addEventListener('click', () => { $('asker').close(); put(held.c); held = null; }); $('ask-new').addEventListener('click', () => { $('asker').close(); start2(held.c, held.name); held = null; });
    const has = e => [...e.dataTransfer?.types || []].includes('Files'); let over = 0;
    addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); view.classList.add('is-dropping'); clearTimeout(over); over = setTimeout(() => view.classList.remove('is-dropping'), 200); } });
    addEventListener('drop', e => { if (has(e)) { e.preventDefault(); view.classList.remove('is-dropping'); take([...e.dataTransfer.files]); } });
    addEventListener('paste', e => { if (e.target.closest?.('input,textarea') && !(e.clipboardData.files.length && !e.clipboardData.getData('text'))) return; const l = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (l.length) { e.preventDefault(); take(l.slice(0, 1)); } });

    /* ---------- 저장 ---------- */
    let quiet = 0; function say(t) { const e = $('say'); e.textContent = t; e.hidden = false; clearTimeout(quiet); quiet = setTimeout(() => { e.hidden = true; }, 3600); }
    const flat = (c = doc, keepClear = !white) => { if (keepClear) return c; const o = board(c.width, c.height), x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o; };
    const blob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('그림을 만들지 못했어요')), type, q));
    async function save(how) {
      settle(); shut(); const now = history.now, jpg = how === 'jpg';
      try {
        const b = await blob(flat(doc, how === 'clear' || !jpg && !white), jpg ? 'image/jpeg' : 'image/png', .92), a = document.createElement('a'), stem = name.replace(/\.[^.]+$/, ''); a.download = (stem ? stem + ' 수정' : '그림') + (jpg ? '.jpg' : '.png'); a.href = URL.createObjectURL(b); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); saved = now; say(`저장했어요. ${a.download}, ${P.size(b.size)}`);
      } catch (e) { say('저장하지 못했어요. 판 크기를 줄여서 다시 해 보세요'); }
    }
    async function copy() {
      if (writing) settle(); let c = doc; if (sel && !sel.shape) { c = board(sel.w, sel.h); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; sel.pic ? x.drawImage(sel.pic, 0, 0, c.width, c.height) : x.drawImage(doc, -sel.x, -sel.y); } else settle();
      const part = c !== doc; if (!navigator.clipboard?.write || !root.ClipboardItem) return say('이 브라우저에서는 복사가 안 돼요. 저장해서 쓰세요');
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob(flat(c), 'image/png') })]); say(part ? '고른 곳을 복사했어요. 붙여넣으면 여기에도 얹혀요' : '그림을 복사했어요. 카톡이나 문서에 붙여넣으세요'); return true; } catch (e) { say('복사하지 못했어요. 저장해서 쓰세요'); }
    }
    const menu = $('ways'), shut = () => { menu.hidden = true; $('save').setAttribute('aria-expanded', 'false'); };
    $('save').addEventListener('click', () => { const on = menu.hidden; settle(); menu.hidden = !on; $('save').setAttribute('aria-expanded', on); if (on) menu.querySelector('button').focus({ preventScroll: true }); });
    document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#ways,#save')) shut(); });
    document.querySelectorAll('[data-out]').forEach(b => b.addEventListener('click', () => save(b.dataset.out))); $('copy').addEventListener('click', copy);
    addEventListener('beforeunload', e => { if (unsaved()) { e.preventDefault(); e.returnValue = ''; } });

    /* ---------- 자판. 한글 입력 상태에서도 되게 글자가 아니라 자리(code)로 본다 ---------- */
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && !menu.hidden) { shut(); return $('save').focus(); } if (document.querySelector('dialog[open]') || e.target.closest?.('input:not([type=range]),textarea,select')) return;
      const c = e.ctrlKey || e.metaKey, go = f => { e.preventDefault(); f(); };
      if (c) {
        if (e.code === 'KeyZ') go(e.shiftKey ? again : back); else if (e.code === 'KeyY') go(again); else if (e.code === 'KeyS') go(() => save(/\.jpe?g$/i.test(name) ? 'jpg' : 'png')); else if (e.code === 'KeyO') go(() => $('file').click()); else if (e.code === 'KeyA') go(() => $('all').click());
        else if (e.code === 'KeyC' && !String(getSelection())) go(copy); else if (e.code === 'KeyX' && sel && !sel.shape) go(async () => { const s = sel; if (await copy() && sel === s) drop(); }); return;
      }
      if (e.altKey) return;
      if (e.code === 'Space' && !e.target.closest?.('button,a,summary')) { e.preventDefault(); space = true; view.classList.add('is-hand'); return; }
      if (sel && e.key.startsWith('Arrow')) return go(() => { const n = e.shiftKey ? 10 : 1, mx = (e.key === 'ArrowRight') * n - (e.key === 'ArrowLeft') * n, my = (e.key === 'ArrowDown') * n - (e.key === 'ArrowUp') * n; lift(); for (const o of sel.a ? [sel.a, sel.b] : [sel]) { o.x += mx; o.y += my; } grips(); after(); });
      if (sel && (e.key === 'Delete' || e.key === 'Backspace')) return go(drop); if (e.key === 'Escape') { if (sel) return go(settle); if ($('pt').classList.contains('is-big')) return big(false); } if (e.key === 'Enter' && sel) return go(settle);
      if (e.code === 'BracketLeft' || e.code === 'BracketRight') { const s = SIZE[tool]; if (s) { const d = Math.max(1, Math.round(size[tool] * .12)); size[tool] = P.clamp(size[tool] + (e.code === 'BracketLeft' ? -d : d), s[0], s[1]); $('wide').value = size[tool]; $('wide').dispatchEvent(new Event('input')); } return; }
      if (e.key === '+' || e.key === '=') return zoom(v.k * 1.25); if (e.key === '-') return zoom(v.k / 1.25); if (e.key === '0') return fitView(); if (KEYS[e.code]) go(() => setTool(KEYS[e.code]));
    });
    addEventListener('keyup', e => { if (e.code === 'Space') { space = false; view.classList.remove('is-hand'); } }); addEventListener('blur', () => { space = false; view.classList.remove('is-hand'); });

    new ResizeObserver(resized).observe(view); resized(); setTool('pen');
    return { history, get doc() { return doc; }, get view() { return v; }, get sel() { return sel; }, get tool() { return tool; }, get unit() { return u; }, setTool, take, save, zoom, unsaved, flat };
  };
})(globalThis);
