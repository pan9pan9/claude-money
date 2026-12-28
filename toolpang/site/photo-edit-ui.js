// 사진 편집의 화면. 셈은 photo-edit.js. 원본은 건드리지 않고 고친 것(now)만 쌓아 두었다가, 저장할 때 원본 크기로 처음부터 다시 만든다
(root => {
  const E = root.PhotoEdit, P = root.Papers, I = P.inside, { kind, size, safeName, unique, zip } = P, $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
  const LIMIT = 30, MOST = 16.7e6, TOP = 1e8, TYPE = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }, INK = '#1c2742', { clamp, at, inv } = E;
  const FONTS = { gothic: ["'Pretendard Variable'", 700], serif: ["'Nanum Myeongjo'", 800], black: ["'Black Han Sans'", 400], dohyeon: ["'Do Hyeon'", 400], jua: ['Jua', 400], pen: ["'Nanum Pen Script'", 400], gaegu: ['Gaegu', 700] };
  const FONT_URL = 'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Do+Hyeon&family=Gaegu:wght@700&family=Jua&family=Nanum+Myeongjo:wght@800&family=Nanum+Pen+Script&display=swap';
  const board = (w, h) => I.canvas(w, h), pen = (c, o) => { const x = c.getContext('2d', o); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return x; };
  const face = (o, s = o.size) => `${FONTS[o.font][1]} ${s}px ${FONTS[o.font][0]}, 'Pretendard Variable', Pretendard, sans-serif`;
  const ruler = pen(board(1, 1));
  // 글자는 쓴 만큼 넓어지니 그때그때 잰다. 네모는 그대로
  function full(o) { if (o.kind !== 'text') return o; ruler.font = face(o); const l = o.text.split('\n'), w = Math.max(o.size * .5, ...l.map(t => ruler.measureText(t).width)); return { ...o, w: w + o.size * .6, h: (l.length * 1.25 + .3) * o.size }; }

  // ---- 그리기. x는 사진 자리에 맞춰 둔 붓이다 ----
  function trace(x, l) { x.beginPath(); x.moveTo(...l[0]); if (l.length < 3) { const e = l[1] || [l[0][0] + .01, l[0][1]]; x.lineTo(...e); return; } for (let i = 1; i < l.length - 1; i++) x.quadraticCurveTo(...l[i], (l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2); x.lineTo(...l.at(-1)); }
  function shape(x, o) { const m = E.toBox(o); x.save(); x.transform(...m); x.beginPath(); if (o.shape === 'round') x.ellipse(0, 0, o.w / 2, o.h / 2, 0, 0, 7); else x.rect(-o.w / 2, -o.h / 2, o.w, o.h); x.restore(); }
  function ink(x, o) {
    x.save(); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = o.color;
    if (o.kind === 'text') {
      const f = full(o), l = o.text.split('\n'), s = o.size, Y = i => (i - (l.length - 1) / 2) * s * 1.25; x.transform(...E.toBox(o)); x.font = face(o); x.textAlign = 'center'; x.textBaseline = 'middle';
      if (o.deco === 'back') { x.fillStyle = o.color2; x.beginPath(); x.roundRect ? x.roundRect(-f.w / 2, -f.h / 2, f.w, f.h, s * .2) : x.rect(-f.w / 2, -f.h / 2, f.w, f.h); x.fill(); x.fillStyle = o.color; }
      if (o.deco === 'edge') { x.strokeStyle = o.color2; x.lineWidth = s * .16; l.forEach((t, i) => x.strokeText(t, 0, Y(i))); }
      l.forEach((t, i) => x.fillText(t, 0, Y(i)));
    } else if (o.kind === 'arrow') { const p = E.arrow(o.at[0], o.at[1], o.width); x.lineWidth = o.width * .3; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fill(); x.stroke(); }
    else if (o.at) { x.lineWidth = o.width; if (o.kind === 'light') { x.globalAlpha = .42; x.globalCompositeOperation = 'multiply'; } trace(x, o.at); x.stroke(); }
    else { shape(x, o); if (o.fill) x.fill(); x.lineWidth = o.width; x.stroke(); }
    x.restore();
  }
  // 가린 자리의 픽셀을 정말로 바꾼다. k는 이 그림이 원본의 몇 배인지
  function cover(c, h, k, W, H) {
    const x = pen(c, { willReadFrequently: true }), b = E.around(h), X = Math.max(0, Math.floor(b.x * k)), Y = Math.max(0, Math.floor(b.y * k)), w = Math.min(c.width, Math.ceil(b.X * k)) - X, t = Math.min(c.height, Math.ceil(b.Y * k)) - Y; if (w < 1 || t < 1) return;
    const mask = (g, dx, dy) => { g.save(); g.translate(dx, dy); g.scale(k, k); g.fillStyle = g.strokeStyle = '#000'; if (h.at) { g.lineCap = g.lineJoin = 'round'; g.lineWidth = h.width; trace(g, h.at); g.stroke(); } else { shape(g, h); g.fill(); } g.restore(); };
    if (h.how === 'black') return mask(x, 0, 0);
    const d = x.getImageData(X, Y, w, t), o = h.at ? { ox: X, oy: Y } : {}; E.mosaic(d.data, w, t, { ...o, block: Math.max(1, E.block(h, W, H) * k), seed: h.seed, soft: h.how === 'blur' });
    const m = board(w, t), g = pen(m), n = board(w, t); mask(g, -X, -Y); g.globalCompositeOperation = 'source-in'; n.getContext('2d').putImageData(d, 0, 0); g.drawImage(n, 0, 0); x.drawImage(m, X, Y); I.free(m); I.free(n);
  }
  // 색 보정. 큰 사진도 메모리가 넘치지 않게 천 줄씩 한다
  function toned(src, w, h, t, W, H) {
    const c = board(w, h), x = pen(c, { willReadFrequently: true }), r = Math.max(1, Math.round(Math.max(w, h) / 1600)), e = t.sharp ? r + 1 : 0, N = 1024;
    if (E.plain(t)) { x.drawImage(src, 0, 0, w, h); return c; }
    for (let y = 0; y < h; y += N) { const a = Math.max(0, y - e), z = Math.min(h, y + N + e), s = board(w, z - a), g = pen(s, { willReadFrequently: true }); g.drawImage(src, 0, -a, w, h); const d = g.getImageData(0, 0, w, z - a); E.tone(d.data, w, z - a, t, r); x.putImageData(d, 0, a, 0, y - a, w, Math.min(N, h - y)); I.free(s); }
    return c;
  }
  // 고친 것을 모두 입힌 그림. w×h로 만든다
  function render(src, k, st, W, H, o, white) {
    const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), raw = E.plain(st.tone) && !st.hides.length, s = raw ? src : toned(src, w, h, st.tone); st.hides.forEach(q => cover(s, q, k, W, H));
    const c = board(o.w, o.h), x = pen(c); if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.setTransform(...E.paper(st, W, H, o)); x.drawImage(s, 0, 0, W, H); if (!raw) I.free(s); st.marks.forEach(m => ink(x, m)); return c;
  }

  const items = []; let cur = null, live = null, tool = '', sel = null, busy = false, saving = false, comparing = false, zoom = 1, pan = [0, 0], frameId = 0, D = null, Q = null, seen = null, act = null, spot = null, dirty = false, tint = null, stroke = null, fontCss = null, lead = 'w';
  const say = t => { $('status').textContent = t; }, val = id => $(id).value, seg = id => $(id).value;
  const now = () => cur?.now, frame = () => E.frame(cur.now, cur.w, cur.h), unit = () => { const f = frame(); return Math.max(f.w, f.h) / 1000; };
  const picked = () => sel && now()?.[sel.list][sel.i];

  // ---- 사진 열기 ----
  const rooms = new Map(); // 이 기기가 그만한 그림판을 만들 수 있는지 끝 점을 찍어 본다
  function room(w, h) { if (w * h <= MOST) return true; if (w * h > TOP) return false; const k = w + 'x' + h; if (!rooms.has(k)) { let ok = false; try { const c = board(w, h), x = c.getContext('2d'); x.fillRect(w - 1, h - 1, 1, 1); ok = x.getImageData(w - 1, h - 1, 1, 1).data[3] === 255; I.free(c); } catch (e) {} rooms.set(k, ok); } return rooms.get(k); }
  async function read(it) {
    let b; try { b = await createImageBitmap(it.src || it.file, { imageOrientation: 'from-image' }); }
    catch (e) { if (it.kind !== 'heic') throw e; b = await I.bitmap(it.file, 'heic'); const c = board(b.width, b.height); c.getContext('2d').drawImage(b, 0, 0); it.src = await I.encode(c, 'image/jpeg', .95); I.free(c); }
    if (!room(b.width, b.height)) { const k = Math.sqrt((b.width * b.height > TOP && room(9999, 9999) ? TOP : MOST) / (b.width * b.height)), w = Math.floor(b.width * k), h = Math.floor(b.height * k), s = await createImageBitmap(b, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }); b.close(); b = s; it.less = true; }
    return b;
  }
  function meet(it, b) { it.w = b.width; it.h = b.height; const k = Math.min(1, 240 / Math.max(b.width, b.height)), c = it.mini = board(b.width * k, b.height * k), x = pen(c, { willReadFrequently: true }); x.drawImage(b, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; it.clear = false; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { it.clear = true; break; } }
  function thumb(it) { const f = E.frame(it.now, it.w, it.h), k = 128 / Math.max(f.w, f.h), o = { w: Math.max(1, Math.round(f.w * k)), h: Math.max(1, Math.round(f.h * k)) }; if (it.thumb) I.free(it.thumb); it.thumb = render(it.mini, it.mini.width / it.w, it.now, it.w, it.h, o); }

  async function pick(it) {
    if (cur && act) finish(); cur = it; sel = null; spot = null; zoom = 1; pan = [0, 0]; $('work').hidden = !it; strip(); if (!it) return; busy = true;
    try { if (live?.it !== it) { const b = await read(it); if (cur !== it) { b.close(); return; } live?.bmp.close(); [live?.base, live?.T, live?.S].forEach(c => c && I.free(c)); live = { it, bmp: b }; } }
    catch (e) { say('사진을 다시 열지 못했어요.'); } finally { if (cur === it) busy = false; }
    looks(); sync(); soon();
  }
  function strip() {
    $('strip-box').hidden = items.length < 2; $('strip').replaceChildren(...items.map((it, i) => { const b = I.el('button', 'cut-pic'); b.type = 'button'; b.title = it.name; b.setAttribute('aria-label', `${i + 1}번째 ${it.name}`); b.setAttribute('aria-pressed', it === cur); b.append(it.thumb); b.addEventListener('click', () => pick(it)); return b; }));
    const n = cur?.now; $('spread').hidden = items.length < 2 || !n || !n.crop && !n.size && E.plain(n.tone); $('spread').textContent = `${items.length}장 모두 이렇게 맞추기`;
  }

  // ---- 고치기와 되돌리기 ----
  function set(patch, more) { if (!cur) return; cur.was ||= cur.now; cur.now = { ...cur.now, ...patch }; if (more) soon(); else done(); }
  function done() {
    if (!cur) return; const a = cur.was; cur.was = null; if (a && a !== cur.now && JSON.stringify(a) !== JSON.stringify(cur.now)) { cur.past.push(a); if (cur.past.length > 100) cur.past.shift(); cur.next = []; dirty = true; say(''); }
    thumb(cur); strip(); sync(); soon();
  }
  function back(from, to) { if (!cur || act || !cur[from].length) return; if (cur.was) { cur.now = cur.was; cur.was = null; } cur[to].push(cur.now); cur.now = cur[from].pop(); $('words').blur();
    const texts = cur.now.marks.map((m, i) => m.kind === 'text' ? i : -1).filter(i => i >= 0); sel = tool === 'text' && texts.length ? { list: 'marks', i: sel?.list === 'marks' && texts.includes(sel.i) ? sel.i : texts.at(-1) } : null; done(); } // 글자는 되돌린 뒤에도 고른 채로 둔다. 안 그러면 이어 쓴 글이 새 글자로 겹친다
  const undo = () => back('past', 'next'), redo = () => back('next', 'past');
  const change = (patch, more) => { const s = sel, l = [...now()[s.list]]; l[s.i] = { ...l[s.i], ...patch }; set({ [s.list]: l }, more); };
  const append = (list, o, more) => { sel = { list, i: now()[list].length }; set({ [list]: [...now()[list], o] }, more); };
  function remove() { const s = sel; if (!s) return; sel = null; set({ [s.list]: now()[s.list].filter((_, i) => i !== s.i) }); }
  const HOME = { hides: () => 'hide', marks: o => o.kind === 'text' ? 'text' : 'draw' };

  // ---- 화면 ----
  const soon = () => { frameId ||= requestAnimationFrame(() => { frameId = 0; paint(); }); };
  const v = $('view'), still = o => ({ ...o, tone: E.TONE, hides: [], marks: [] });
  // 누르고 있으면 원본. 색이나 가림이 있으면 같은 자리에서 견주고, 자르기만 했으면 처음 사진을 보인다
  const shown = () => { const n = cur.now; return !comparing ? n : E.plain(n.tone) && !n.hides.length && !n.marks.length ? E.fresh() : still(n); };
  function place(st) {
    const W = cur.w, H = cur.h, crop = tool === 'crop' && !comparing, c = crop ? E.whole(st, W, H) : E.frame(st, W, H), o = crop ? c : E.out(st, W, H), w = v.parentNode.clientWidth, most = innerWidth < 1024 ? innerHeight * .46 : clamp(innerHeight - 272, 320, 760), pad = crop ? 16 : 0;
    const h = Math.round(clamp((w - 2 * pad) * o.h / o.w + 2 * pad, Math.min(240, most), most)), fit = Math.min((w - 2 * pad) / o.w, (h - 2 * pad) / o.h, 4 * Math.max(o.w / c.w, 1)), z = crop ? 1 : zoom, sx = fit * z * o.w / c.w, sy = fit * z * o.h / c.h;
    const lim = (n, a) => Math.max(0, (n * z - a) / 2); pan = crop ? [0, 0] : [clamp(pan[0], -lim(fit * o.w, w), lim(fit * o.w, w)), clamp(pan[1], -lim(fit * o.h, h), lim(fit * o.h, h))];
    Q = E.chain(E.move(w / 2 + pan[0], h / 2 + pan[1]), E.grow(sx, sy), E.move(-c.x - c.w / 2, -c.y - c.h / 2)); D = E.chain(Q, E.line(st), E.move(-W / 2, -H / 2)); seen = { w, h, c, scale: Math.max(sx, sy) };
  }
  // 보이는 크기에 맞는 밑그림. 크게 볼 때는 원본에서 다시 떠서 또렷하게 한다
  function bottom(st) {
    const L = live, long = Math.max(cur.w, cur.h), dpr = Math.min(3, devicePixelRatio || 1), need = Math.min(1, seen.scale * dpr) * long, side = [1600, 2400, 3600].find(n => n >= need * .9) || 3600, k = Math.min(1, (cur.was && !E.plain(st.tone) ? 1600 : side) / long);
    if (L.k !== k) { const w = Math.max(1, Math.round(cur.w * k)), h = Math.max(1, Math.round(cur.h * k)); L.base && I.free(L.base); L.base = board(w, h); pen(L.base, { willReadFrequently: true }).drawImage(L.bmp, 0, 0, w, h); L.k = k; L.tone = null; }
    if (L.tone !== st.tone) { L.T && I.free(L.T); L.T = E.plain(st.tone) ? null : toned(L.base, L.base.width, L.base.height, st.tone); L.tone = st.tone; L.hides = null; }
    const T = L.T || L.base; if (!st.hides.length) return T;
    if (L.hides !== st.hides) { L.S && (L.S.width !== T.width || L.S.height !== T.height) && I.free(L.S); if (!L.S || L.S.width !== T.width || L.S.height !== T.height) L.S = board(T.width, T.height); const x = pen(L.S, { willReadFrequently: true }); x.globalCompositeOperation = 'copy'; x.drawImage(T, 0, 0); x.globalCompositeOperation = 'source-over'; st.hides.forEach(h => cover(L.S, h, k, cur.w, cur.h)); L.hides = st.hides; }
    return L.S;
  }
  function paint() {
    if (!cur || live?.it !== cur || !v.parentNode.clientWidth) return; const st = shown(); place(st); const s = bottom(st), dpr = Math.min(3, devicePixelRatio || 1), x = v.getContext('2d'), w = Math.round(seen.w * dpr), h = Math.round(seen.h * dpr);
    if (v.width !== w || v.height !== h) { v.width = w; v.height = h; v.style.height = seen.h + 'px'; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
    x.save(); x.setTransform(...E.chain(E.grow(dpr), Q)); x.beginPath(); x.rect(seen.c.x, seen.c.y, seen.c.w, seen.c.h); x.clip(); x.setTransform(...E.chain(E.grow(dpr), D)); x.drawImage(s, 0, 0, cur.w, cur.h); st.marks.forEach(m => { if (m.kind !== 'text' || m.text.trim()) ink(x, m); }); x.restore();
    x.setTransform(dpr, 0, 0, dpr, 0, 0); if (comparing) return;
    if (tool === 'crop') cropper(x); else { if (tool === 'turn' && act?.type === 'tilt') lines(x, box(E.frame(st, cur.w, cur.h)), 6); chosen(x); }
    v.parentNode.classList.toggle('is-clear', cur.clear); v.classList.toggle('is-hand', zoom > 1 || ['crop', 'hide', 'text', 'draw'].includes(tool)); $('zoom-n').textContent = Math.round(zoom * 100) + '%';
  }
  const box = r => { const [x, y] = at(Q, r.x, r.y), [X, Y] = at(Q, r.x + r.w, r.y + r.h); return { x, y, w: X - x, h: Y - y }; };
  function lines(x, b, n) { x.beginPath(); for (let i = 1; i < n; i++) { x.moveTo(b.x + b.w * i / n, b.y); x.lineTo(b.x + b.w * i / n, b.y + b.h); x.moveTo(b.x, b.y + b.h * i / n); x.lineTo(b.x + b.w, b.y + b.h * i / n); } x.lineWidth = 2.5; x.strokeStyle = 'rgba(10,16,29,.25)'; x.stroke(); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); }
  function cropper(x) {
    const b = box(frame()); x.fillStyle = 'rgba(247,248,250,.72)'; x.beginPath(); x.rect(0, 0, seen.w, seen.h); x.rect(b.x, b.y, b.w, b.h); x.fill('evenodd'); if (act) lines(x, b, 3);
    x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.9)'; x.strokeRect(b.x, b.y, b.w, b.h); x.lineWidth = 2; x.strokeStyle = INK; x.strokeRect(b.x, b.y, b.w, b.h);
    const n = Math.min(20, b.w / 3, b.h / 3), mark = (l, w) => { x.beginPath(); for (const p of l) p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.lineWidth = w; x.stroke(); }, L = b.x, T = b.y, R = L + b.w, B = T + b.h, mx = L + b.w / 2, my = T + b.h / 2, h = Math.min(12, n / 2);
    const list = [[[L, T + n], [L, T], [L + n, T]], [[R - n, T], [R, T], [R, T + n]], [[R, B - n], [R, B], [R - n, B]], [[L + n, B], [L, B], [L, B - n]], [[mx - h, T], [mx + h, T]], [[mx - h, B], [mx + h, B]], [[L, my - h], [L, my + h]], [[R, my - h], [R, my + h]]]; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; mark(list, 9); x.strokeStyle = INK; mark(list, 5);
  }
  // 고른 것의 손잡이 [이름, x, y]. 네모는 귀퉁이 셋과 지우기, 글자는 크기·돌리기·지우기, 선은 양 끝과 지우기
  function grips() {
    const o = picked(); if (!o) return [];
    if (o.at) { if (o.kind === 'arrow' || o.kind === 'line') { const [a, b] = o.at.map(p => at(D, ...p)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [['0', ...a], ['1', ...b], ['del', (a[0] + b[0]) / 2 + (b[1] - a[1]) / l * 28, (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * 28]]; } const p = at(D, ...o.at.at(-1)); return [['del', p[0], p[1] - 24]]; }
    const f = full(o), c = E.corners(f).map(p => at(D, ...p)), text = o.kind === 'text'; return [[text ? 'spin' : '0', ...c[0]], ['del', ...c[1]], [text ? 'size' : '2', ...c[2]], ...(text ? [] : [['3', ...c[3]]])];
  }
  const near = g => [g[0], clamp(g[1], 14, seen.w - 14), clamp(g[2], 14, seen.h - 14)]; // 화면 밖으로 나간 손잡이도 잡을 수 있게
  function chosen(x) {
    const o = picked(); if (!o) return;
    if (!o.at) { const c = E.corners(full(o)).map(p => at(D, ...p)); x.beginPath(); c.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); x.lineWidth = 1.5; x.strokeStyle = INK; x.setLineDash([6, 4]); x.stroke(); x.setLineDash([]); }
    if (act?.moved) return;
    for (const g of grips()) {
      const [k, X, Y] = near(g), big = k === 'del' || k === 'spin'; x.beginPath(); x.arc(X, Y, big ? 11 : 8, 0, 7); x.fillStyle = k === 'del' ? '#fff' : INK; x.fill(); x.lineWidth = 2; x.strokeStyle = k === 'del' ? INK : '#fff'; x.stroke(); x.lineCap = 'round';
      if (k === 'del') { x.beginPath(); x.moveTo(X - 4, Y - 4); x.lineTo(X + 4, Y + 4); x.moveTo(X + 4, Y - 4); x.lineTo(X - 4, Y + 4); x.stroke(); }
      if (k === 'spin') { x.beginPath(); x.arc(X, Y, 5, -.4, 4.4); x.stroke(); x.beginPath(); x.moveTo(X + 1.5, Y - 5.500); x.lineTo(X + 5, Y - 2); x.lineTo(X + 6, Y - 6.500); x.closePath(); x.fillStyle = '#fff'; x.fill(); }
    }
  }

  // ---- 손으로 ----
  const pts = new Map(), spotOf = e => { const r = v.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, src = p => at(inv(D), ...p), view = p => at(inv(Q), ...p);
  const top = (p, lists) => { for (const list of lists) { const l = now()[list]; for (let i = l.length - 1; i >= 0; i--) if (E.hit(full(l[i]), src(p), 8 / seen.scale) && !(list === 'marks' && !lists.any && HOME.marks(l[i]) !== tool)) return { list, i }; } return null; };
  const any = Object.assign(['marks', 'hides'], { any: true });
  function side(p, touch) { // 자르는 네모의 어느 손잡이인지
    const b = box(frame()), d = touch ? 28 : 16, L = Math.abs(p[0] - b.x) < d, R = Math.abs(p[0] - b.x - b.w) < d, T = Math.abs(p[1] - b.y) < d, B = Math.abs(p[1] - b.y - b.h) < d, x = p[0] > b.x - d && p[0] < b.x + b.w + d, y = p[1] > b.y - d && p[1] < b.y + b.h + d; if (!x || !y) return null;
    const right = R && (!L || p[0] > b.x + b.w / 2), low = B && (!T || p[1] > b.y + b.h / 2), s = (low ? 's' : T ? 'n' : '') + (right ? 'e' : L ? 'w' : ''); return s || (p[0] > b.x && p[0] < b.x + b.w && p[1] > b.y && p[1] < b.y + b.h ? 'move' : null);
  }
  const color = p => p.value.ink, seed = () => crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
  const stand = () => E.stand(now());
  function begin(p, e) {
    const touch = e.pointerType !== 'mouse', s = src(p);
    if (tool === 'crop') { const k = side(p, touch); return k && { type: 'crop', k, from: view(p), r: frame() }; }
    const g = picked() && grips().map(near).map(g => [g[0], Math.hypot(g[1] - p[0], g[2] - p[1])]).filter(g => g[1] < (touch ? 24 : 14)).sort((a, b) => a[1] - b[1])[0]; if (g) return { type: g[0] === 'del' ? 'del' : 'grip', k: g[0], from: s, o: full(picked()) };
    const on = picked() && !picked().at?.[2] && E.hit(full(picked()), s, 6 / seen.scale); if (on) return { type: 'move', from: s, o: picked() };
    if (tool === 'text' || !tool || tool === 'turn' || tool === 'size' || tool === 'tone') { const h = top(p, tool === 'text' ? ['marks'] : any); if (h) { sel = h; if (tool !== 'text') open(HOME[h.list](picked()), true); sync(); soon(); return { type: 'move', from: s, o: picked() }; } if (tool === 'text') { return { type: 'spot', from: s, p, start: [...pan] }; } return zoom > 1 ? { type: 'pan', p, start: [...pan] } : null; }
    sel = null; if (tool === 'hide' && seg('shape') === 'brush' || tool === 'draw' && ['pen', 'light'].includes(seg('pen'))) { const hide = tool === 'hide', o = hide ? { how: seg('how'), power: val('power') / 100, seed: seed(), at: [s], width: val('brush') * unit() } : { kind: seg('pen'), color: color(stroke), width: val('dwidth') * unit() * (seg('pen') === 'light' ? 3 : 1), at: [s] }; append(hide ? 'hides' : 'marks', o, true); return { type: 'stroke', p }; }
    return { type: 'span', from: s, p };
  }
  function drag(p, e) {
    const a = act, s = src(p);
    if (a.type === 'crop') { const q = view(p), dx = q[0] - a.from[0], dy = q[1] - a.from[1], st = now(); set({ crop: a.k === 'move' ? E.shift(a.r, dx, dy, st, cur.w, cur.h) : E.stretch(a.r, a.k, dx, dy, E.rate(st, cur.w, cur.h), st, cur.w, cur.h) }, true); info(); }
    else if (a.type === 'move') change(E.shiftMark(a.o, s[0] - a.from[0], s[1] - a.from[1]), true);
    else if (a.type === 'grip') {
      const o = a.o; if (o.at) change({ at: o.at.map((q, i) => i === +a.k ? s : q) }, true);
      else if (a.k === 'size') change({ size: clamp(o.size * Math.hypot(s[0] - o.x, s[1] - o.y) / (Math.hypot(a.from[0] - o.x, a.from[1] - o.y) || 1), unit() * 8, unit() * 600), auto: false }, true);
      else if (a.k === 'spin') { const f = inv(o.m), dir = q => { const [x, y] = at(f, q[0] - o.x, q[1] - o.y); return Math.atan2(y, x); }; let deg = (dir(s) - dir(a.from)) * 180 / Math.PI; const all = ((o.deg || 0) + deg + 540) % 360 - 180, snap = Math.round(all / 45) * 45; if (Math.abs(all - snap) < 4) deg += snap - all; change({ m: E.turned(o.m, deg), deg: (o.deg || 0) + deg }, true); }
      else { const n = E.corner(o, +a.k, s, unit() * 4); change({ x: n.x, y: n.y, w: n.w, h: n.h }, true); }
    } else if (a.type === 'pan' || a.type === 'spot' && zoom > 1) { pan = [a.start[0] + p[0] - a.p[0], a.start[1] + p[1] - a.p[1]]; soon(); }
    else if (a.type === 'stroke') { const o = picked(), l = o.at.at(-1); if (Math.hypot(s[0] - l[0], s[1] - l[1]) * seen.scale > 2) change({ at: [...o.at, s] }, true); }
    else if (a.type === 'span') {
      const fresh = !a.made, hide = tool === 'hide', k = seg('pen'); if (fresh && Math.hypot(p[0] - a.p[0], p[1] - a.p[1]) < 5) return; let b = E.spanBox(a.from, s, stand()); if (e.shiftKey && !['arrow', 'line'].includes(k)) { const n = Math.max(b.w, b.h), [qx, qy] = at(inv(b.m), s[0] - a.from[0], s[1] - a.from[1]); b = E.spanBox(a.from, at(E.mul(E.move(...a.from), b.m), Math.sign(qx) * n, Math.sign(qy) * n), b.m); }
      const o = hide ? { ...b, how: seg('how'), shape: seg('shape'), power: val('power') / 100, seed: a.seed ||= seed() } : k === 'arrow' || k === 'line' ? { kind: k, color: color(stroke), width: val('dwidth') * unit(), at: [a.from, s] } : { ...b, kind: 'shape', shape: k, color: color(stroke), width: val('dwidth') * unit(), fill: $('fill').checked };
      if (fresh) { a.made = true; append(hide ? 'hides' : 'marks', o, true); } else change(o, true);
    }
  }
  // 끌던 것을 마친다. keep이 아니면 없던 일로 한다(두 손가락이 닿았을 때)
  function finish(keep = true) {
    const a = act; act = null; if (!a) return; if (!keep) { if (cur.was) cur.now = cur.was; cur.was = null; if (['stroke', 'span'].includes(a.type)) sel = null; soon(); return; }
    if (a.type === 'del') return remove();
    if (a.type === 'spot' && !a.moved) { sel = null; spot = a.from; $('words').value = ''; if (matchMedia('(pointer:fine)').matches) $('words').focus(); }
    if (a.type === 'span' && !a.made) sel = top(a.p, [tool === 'hide' ? 'hides' : 'marks']); // 끌지 않고 누르기만 하면 그 자리의 것을 고른다
    if (a.type === 'stroke') sel = null; done();
  }
  v.addEventListener('pointerdown', e => {
    if (e.button || !cur || live?.it !== cur) return; const p = spotOf(e); pts.set(e.pointerId, p); try { v.setPointerCapture(e.pointerId); } catch (x) {}
    if (pts.size === 2) { finish(false); const [a, b] = [...pts.values()]; act = null; v.two = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zoom }; return; }
    if (pts.size > 1) return; act = begin(p, e) || null; if (act) act.p0 = p; if (act && act.type !== 'pan') e.preventDefault(); if (document.activeElement !== v && document.activeElement?.matches('textarea,input') && act?.type !== 'spot') document.activeElement.blur(); soon();
  });
  v.addEventListener('pointermove', e => {
    const p = spotOf(e); if (!pts.has(e.pointerId)) { if (cur && D && e.pointerType === 'mouse') hover(p); return; } pts.set(e.pointerId, p);
    if (v.two && pts.size === 2) { const [a, b] = [...pts.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; pan = [pan[0] + m[0] - v.two.m[0], pan[1] + m[1] - v.two.m[1]]; zoomAt(v.two.zoom * d / v.two.d, m); v.two.m = m; return; }
    if (!act || !D) return; if (!act.moved && Math.hypot(p[0] - act.p0[0], p[1] - act.p0[1]) < 3) return; act.moved = true; const list = act.type === 'stroke' && e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (list.length > 1) list.forEach(q => drag(spotOf(q), e)); else drag(p, e);
  });
  const up = keep => e => { if (!pts.delete(e.pointerId)) return; if (v.two) { if (!pts.size) v.two = null; return; } finish(keep); };
  v.addEventListener('pointerup', up(true)); v.addEventListener('pointercancel', up(false));
  function hover(p) {
    const C = { move: 'move', n: 'ns-resize', s: 'ns-resize', w: 'ew-resize', e: 'ew-resize', nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize' }; if (tool === 'crop') { v.style.cursor = C[side(p)] || 'default'; return; }
    const g = grips().map(near).find(g => Math.hypot(g[1] - p[0], g[2] - p[1]) < 14), o = picked(); v.style.cursor = g ? g[0] === 'del' ? 'pointer' : g[0] === 'spin' ? 'grab' : 'nwse-resize' : o && !o.at?.[2] && E.hit(full(o), src(p), 4 / seen.scale) ? 'move' : tool === 'hide' || tool === 'draw' ? 'crosshair' : top(p, tool === 'text' ? ['marks'] : any) ? 'pointer' : tool === 'text' ? 'text' : zoom > 1 ? 'grab' : 'default';
  }
  function zoomAt(z, p = [seen.w / 2, seen.h / 2]) { if (!seen || tool === 'crop') return; z = clamp(z, 1, 12); const k = z / zoom, c = [seen.w / 2, seen.h / 2]; pan = pan.map((n, i) => p[i] - c[i] - (p[i] - c[i] - n) * k); zoom = z; soon(); }
  v.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey) || !cur) return; e.preventDefault(); zoomAt(zoom * Math.exp(-e.deltaY / 200), spotOf(e)); }, { passive: false });
  v.addEventListener('contextmenu', e => { if (tool) e.preventDefault(); });

  // ---- 도구와 값 ----
  function open(k, stay) {
    tool = k; if (!stay) sel = null; all('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === k)); all('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== k; }); document.querySelector('.pe-side').classList.toggle('is-open', !!k);
    if (k && !stay && innerWidth < 1024) { const r = document.querySelector('.pe-bar').getBoundingClientRect().top; if (r > 8) scrollBy({ top: r - 4, behavior: 'smooth' }); } // 좁은 화면에서는 사진을 위로 붙여 설정 자리를 넓힌다
    if (k === 'text') letters(); if (k === 'tone') looks(); if (k === 'crop') { zoom = 1; pan = [0, 0]; } sync(); soon();
  }
  function letters() { if (fontCss) return; fontCss = new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_URL; l.onload = ok; l.onerror = () => { fontCss = null; ok(); }; document.head.append(l); }).then(() => { all('[data-font]').forEach(b => { b.style.fontFamily = `${FONTS[b.dataset.font][0]}, 'Pretendard Variable', sans-serif`; }); }); }
  // 글꼴은 쓴 글자가 든 조각만 받는다. 다 받으면 다시 그린다
  async function type(o) { await fontCss; try { await document.fonts.load(face(o, 40), o.text); } catch (e) {} }
  const cm = n => String(Math.round(n * 100) / 100);
  function info() {
    if (!cur) return; const n = cur.now, o = E.out(n, cur.w, cur.h), f = val('type'), side = [o.w, o.h].map(v => v / o.dpi * 2.54), neat = n.cm && side.every((v, i) => Math.abs(v - n.cm[i]) < n.cm[i] * .02) ? n.cm : side, print = o.dpi && f !== 'webp' ? ` · 인쇄 ${neat.map(cm).join(' × ')}cm` : '';
    $('info').textContent = `${o.w.toLocaleString('ko-KR')} × ${o.h.toLocaleString('ko-KR')}픽셀${print}` + (cur.less ? '. 이 기기가 한 번에 다룰 수 있는 크기로 줄여서 열었어요.' : '');
  }
  const put = (id, x) => { if ($(id) !== document.activeElement || $(id).type === 'range') $(id).value = x; };
  function sync() {
    if (!cur) return; const n = cur.now, W = cur.w, H = cur.h, o = picked();
    $('undo').disabled = !cur.past.length; $('redo').disabled = !cur.next.length; $('fresh').disabled = $('was').disabled = JSON.stringify(n) === cur.zero;
    // 자르기
    all('[data-rate]').forEach(b => { const k = b.dataset.rate, r = k.split(':').reverse().join(':'), on = !n.cm && (n.rate === k || n.rate === r); b.setAttribute('aria-pressed', on); if (k.includes(':')) b.textContent = on ? n.rate : k; });
    const pair = n.cm && n.cm.join(), known = all('[data-cm]').find(b => b.dataset.cm === pair || b.dataset.cm.split(',').reverse().join() === pair); all('[data-cm]').forEach(b => b.setAttribute('aria-pressed', n.cm ? b.dataset.cm === 'own' ? !known || !!n.own : b === known && !n.own : false)); $('own-cm').hidden = !(n.cm && (!known || n.own)); if (n.cm) { put('cw', n.cm[0]); put('ch', n.cm[1]); }
    $('swap').disabled = !(n.cm || n.rate.includes(':')); $('uncrop').disabled = !n.crop && !n.cm && n.rate === 'free';
    put('tilt', n.tilt); $('tilt-n').textContent = `${Number(n.tilt).toFixed(1)}°`;
    // 크기
    const z = n.size, u = z?.by || seg('unit'), out = E.out(n, W, H), f = E.frame(n, W, H); $('unit').value = u; $('by-side').hidden = $('by-lock').hidden = u === 'pct'; $('by-pct').hidden = u !== 'pct'; $('by-dpi').hidden = u !== 'cm'; $('unsize').disabled = !z;
    all('#by-side .ds-field-label').forEach((l, i) => { l.textContent = `${i ? '세로' : '가로'} ${u === 'cm' ? 'cm' : '픽셀'}`; }); const dpi = z?.dpi || Number(val('dpi')) || 300; put('sw', u === 'cm' ? z?.w || cm(out.w / dpi * 2.54) : out.w); put('sh', u === 'cm' ? z?.h || cm(out.h / dpi * 2.54) : out.h); if (z?.by === 'pct') put('pct', z.p); else if (!z) put('pct', 100); if (z?.dpi) put('dpi', z.dpi);
    if (z && z.by !== 'pct') $('lock').checked = !(z.w && z.h); $('size-say').textContent = out.more ? '원래보다 크게 늘리면 흐려져요.' : z ? `${Math.round(f.w)} × ${Math.round(f.h)}픽셀에서 ${out.w} × ${out.h}픽셀로 바뀌어요.` : '';
    // 가리기
    const h = sel?.list === 'hides' ? o : null; if (h) { $('how').value = h.how; $('shape').value = h.at ? 'brush' : h.shape || 'box'; put('power', Math.round(h.power * 100)); if (h.at) put('brush', Math.round(h.width / unit())); } $('power-n').textContent = val('power') + '%'; $('brush-n').textContent = val('brush');
    $('for-power').hidden = seg('how') === 'black'; $('for-brush').hidden = seg('shape') !== 'brush'; $('hide-del').hidden = !h; $('hide-say').textContent = seg('how') === 'black' ? '' : '번호나 이름은 검정으로 덮어야 안전해요.';
    // 글자
    const t = o?.kind === 'text' ? o : null; if (t) { put('words', t.text); put('tsize', Math.round(t.size / unit())); $('deco').value = t.deco; tint.set(t.color, 'ink'); tint.set(t.color2, 'deco'); all('[data-font]').forEach(b => b.setAttribute('aria-pressed', b.dataset.font === t.font)); } else if (tool === 'text' && document.activeElement !== $('words')) $('words').value = ''; $('tsize-n').textContent = val('tsize'); $('text-new').hidden = $('text-del').hidden = !t; $('tcolor').classList.toggle('is-one', seg('deco') === 'none');
    // 그리기
    const d = sel?.list === 'marks' && !t ? o : null; if (d) { $('pen').value = d.kind === 'shape' ? d.shape : d.kind; put('dwidth', Math.round(d.width / unit() / (d.kind === 'light' ? 3 : 1))); stroke.set(d.color, 'ink'); $('fill').checked = !!d.fill; } $('dwidth-n').textContent = val('dwidth'); $('for-fill').hidden = !['box', 'round'].includes(seg('pen')); $('draw-del').hidden = !d;
    // 보정
    ['light', 'contrast', 'sat', 'warm', 'sharp'].forEach(k => { put(k, n.tone[k]); $(k + '-n').textContent = n.tone[k]; }); all('.pe-look').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === n.look));
    // 저장
    const many = items.length > 1; $('all').hidden = !many; $('all').lastElementChild.textContent = `${items.length}장 모두 저장 (ZIP)`; $('get').className = `ds-button ds-button--large ds-button--${many ? 'secondary' : 'primary'} wide`; $('get').lastElementChild.textContent = many ? '이 사진만 저장' : '저장하기'; ['all', 'get', 'copy', 'send'].forEach(k => { $(k).disabled = saving; }); $('type-say').textContent = { jpg: 'JPG', png: 'PNG', webp: 'WebP' }[val('type')]; info(); tidy();
  }
  // 필터 견본은 지금 사진으로 만든다
  function looks() {
    if (!cur || tool !== 'tone') return; const it = cur, st = still(it.now), f = E.frame(st, it.w, it.h), n = 96, g = render(it.mini, it.mini.width / it.w, { ...st, size: null }, it.w, it.h, { w: Math.round(Math.max(n, n * f.w / f.h)), h: Math.round(Math.max(n, n * f.h / f.w)) }), x0 = (g.width - n) / 2, y0 = (g.height - n) / 2;
    const had = document.activeElement?.dataset?.look; $('looks').replaceChildren(...E.LOOKS.map(([k, name, t]) => { const b = I.el('button', 'pe-look'), c = board(n, n), x = pen(c, { willReadFrequently: true }); x.drawImage(g, -x0, -y0); const set1 = t ? { ...E.TONE, ...t } : autoOf(it), d = x.getImageData(0, 0, n, n); if (!E.plain(set1)) { E.tone(d.data, n, n, set1); x.putImageData(d, 0, 0); } b.type = 'button'; b.dataset.look = k; b.append(c, I.el('span', '', name)); b.setAttribute('aria-pressed', it.now.look === k); b.addEventListener('click', () => set({ tone: set1, look: k })); return b; })); I.free(g); if (had) $('looks').querySelector(`[data-look=${had}]`)?.focus();
  }
  const autoOf = it => it.auto ||= E.auto(it.mini.getContext('2d').getImageData(0, 0, it.mini.width, it.mini.height).data);

  // ---- 저장 ----
  async function make(it, fmt = val('type')) {
    const mine = live?.it === it ? live.bmp : null, b = mine || await read(it), o = E.out(it.now, it.w, it.h); if (!room(o.w, o.h)) { const k = Math.sqrt(MOST / (o.w * o.h)); o.w = Math.floor(o.w * k); o.h = Math.floor(o.h * k); }
    try {
      await Promise.all(it.now.marks.filter(m => m.kind === 'text').map(type)); const c = render(b, 1, it.now, it.w, it.h, o, fmt === 'jpg'); let blob = await I.encode(c, TYPE[fmt], fmt === 'webp' ? .92 : .94); I.free(c);
      const ext = blob.type === TYPE.webp ? '.webp' : blob.type === TYPE.png ? '.png' : '.jpg'; if (o.dpi && ext !== '.webp') { const u = new Uint8Array(await blob.arrayBuffer()); blob = new Blob([ext === '.png' ? E.pngDpi(u, o.dpi, P.crc32) : E.jpgDpi(u, o.dpi)], { type: blob.type }); }
      return { blob, ext, w: o.w, h: o.h };
    } finally { if (!mine) b.close(); }
  }
  const called = it => safeName(it.name.replace(/\.[^.]+$/, ''), '사진') + '_편집', tell = m => `${m.w.toLocaleString('ko-KR')} × ${m.h.toLocaleString('ko-KR')}픽셀, ${size(m.blob.size)}` + (val('type') === 'webp' && m.ext !== '.webp' ? '. 이 브라우저는 WebP로 저장하지 못해서 PNG로 만들었어요.' : '');
  async function work(what, f) { if (saving || busy || !cur) return; if (act) finish(); done(); saving = true; sync(); say(what); await new Promise(r => setTimeout(r, 30)); try { await f(); } catch (e) { console.warn(e); say('저장하지 못했어요. 크기를 줄이거나 다른 창을 닫고 다시 해 주세요.'); } saving = false; sync(); }
  $('get').addEventListener('click', () => work('사진 만드는 중', async () => { const it = cur, m = await make(it); I.save(m.blob, called(it) + m.ext); dirty = false; say(`저장했어요. ${tell(m)}`); }));
  $('all').addEventListener('click', () => work('사진 만드는 중', async () => { const list = [], name = unique(); for (const [i, it] of items.entries()) { say(`사진 만드는 중 (${i + 1}/${items.length})`); const m = await make(it); list.push({ name: name(called(it), m.ext), bytes: new Uint8Array(await m.blob.arrayBuffer()) }); } const z = new Blob(zip(list), { type: 'application/zip' }); I.save(z, `편집한 사진 ${list.length}장.zip`); dirty = false; say(`${list.length}장을 저장했어요. ${size(z.size)}`); }));
  $('copy').addEventListener('click', () => work('복사하는 중', async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': make(cur, 'png').then(m => m.blob) })]); say('복사했어요. 문서나 채팅에 붙여 넣으세요.'); } catch (e) { say('복사하지 못했어요. 저장하기를 눌러 주세요.'); } }));
  $('send').addEventListener('click', () => work('사진 만드는 중', async () => { const it = cur, m = await make(it); try { await navigator.share({ files: [new File([m.blob], called(it) + m.ext, { type: m.blob.type })] }); dirty = false; say(''); } catch (e) { say(e.name === 'AbortError' ? '' : '보내지 못했어요. 저장하기를 눌러 주세요.'); } }));
  // 고친 사진을 다른 사진 도구로 넘긴다. 받는 쪽이 꺼내면서 보관함을 비운다
  all('[data-go]').forEach(b => b.addEventListener('click', () => work('넘기는 중', async () => { const files = [], name = unique(); for (const it of items) { const m = await make(it); files.push(new File([m.blob], name(safeName(it.name.replace(/\.[^.]+$/, ''), '사진'), m.ext), { type: m.blob.type })); } const key = await I.give(files); dirty = false; location.href = b.dataset.go + key; })));

  // ---- 고르기 ----
  root.PhotoEditUI = {
    items, get cur() { return cur; }, get busy() { return busy || saving; }, get live() { return live; }, get at() { return D; }, make,
    // 검사에서 쓴다. 네모 하나를 넣는다
    add(list, o) { append(list, { m: stand(), ...(list === 'hides' ? { how: seg('how'), shape: 'box', power: 1, seed: seed() } : {}), ...o }); },
    start() {
      tint = root.Color.mount($('tcolor'), { value: { ink: '#ffffff', deco: '#191f28' }, sets: Object.fromEntries(['ink', 'deco'].map(k => [k, { '#ffffff': '흰색', '#191f28': '검정', '#e03131': '빨강', '#ffd43b': '노랑', '#2f9e44': '초록', '#1971c2': '파랑' }])), change: (c, k, more) => { if (picked()?.kind === 'text') change({ [k === 'ink' ? 'color' : 'color2']: c }, more); }, source: () => v });
      stroke = root.Color.mount($('dcolor'), { value: { ink: '#e03131' }, sets: { ink: { '#e03131': '빨강', '#ffd43b': '노랑', '#2f9e44': '초록', '#1971c2': '파랑', '#191f28': '검정', '#ffffff': '흰색' } }, change: (c, k, more) => { if (sel?.list === 'marks' && picked() && picked().kind !== 'text') change({ color: c }, more); }, source: () => v });
      ['tcolor', 'dcolor'].forEach(id => $(id).addEventListener('change', () => { if (cur?.was) done(); }));
      all('[data-tool]').forEach(b => b.addEventListener('click', () => { if (cur) open(tool === b.dataset.tool ? '' : b.dataset.tool); })); all('[data-close]').forEach(b => b.addEventListener('click', () => open('')));
      $('undo').addEventListener('click', undo); $('redo').addEventListener('click', redo); $('fresh').addEventListener('click', () => { sel = null; $('unit').value = 'px'; set(JSON.parse(cur.zero)); looks(); }); $('in').addEventListener('click', () => zoomAt(zoom * 1.5)); $('out').addEventListener('click', () => zoomAt(zoom / 1.5));
      const hold = on => { if (comparing === on || on && $('was').disabled) return; comparing = on; $('was').setAttribute('aria-pressed', on); soon(); }; $('was').addEventListener('pointerdown', e => { try { $('was').setPointerCapture(e.pointerId); } catch (x) {} hold(true); }); ['pointerup', 'pointercancel', 'blur', 'keyup', 'lostpointercapture'].forEach(t => $('was').addEventListener(t, () => hold(false))); $('was').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } }); $('was').addEventListener('contextmenu', e => e.preventDefault());

      // 자르기. 비율을 고르면 가운데에 가장 크게 놓는다
      const snap = patch => { const n = { ...now(), ...patch }, r = E.rate(n, cur.w, cur.h); set({ ...patch, crop: r ? E.most(n, cur.w, cur.h, r) : n.crop && E.frame(now(), cur.w, cur.h) }); };
      all('[data-rate]').forEach(b => b.addEventListener('click', () => snap({ rate: b.dataset.rate, cm: null, own: false })));
      const typed = () => { const w = Number(val('cw')), h = Number(val('ch')); return w >= .5 && h >= .5 && w <= 200 && h <= 200 ? [w, h] : null; };
      all('[data-cm]').forEach(b => b.addEventListener('click', () => { const own = b.dataset.cm === 'own', c = own ? typed() || [5, 7] : b.dataset.cm.split(',').map(Number); snap({ rate: 'cm', cm: c, own }); })); ['cw', 'ch'].forEach(id => $(id).addEventListener('change', () => { const c = typed(); if (c && now().cm) snap({ rate: 'cm', cm: c, own: true }); }));
      $('swap').addEventListener('click', () => snap(E.swap(now()))); $('uncrop').addEventListener('click', () => set({ crop: null, rate: 'free', cm: null, own: false }));
      // 돌리기. 돌리고 뒤집어도 글자는 바로 읽히게 다시 세운다
      const steady = (b, more) => { const a = cur.was || now(), fix = E.mul(E.stand(b), E.line(a)); set({ ...b, marks: a.marks.map(m => m.kind === 'text' ? { ...m, m: E.mul(fix, m.m) } : m) }, more); };
      $('left').addEventListener('click', () => steady(E.turn(now(), -1))); $('right').addEventListener('click', () => steady(E.turn(now(), 1))); $('wide').addEventListener('click', () => steady(E.flip(now(), false))); $('tall').addEventListener('click', () => steady(E.flip(now(), true)));
      $('tilt').addEventListener('input', () => { if (!cur) return; act ||= { type: 'tilt' }; const t = Number(val('tilt')); steady({ ...now(), tilt: Math.abs(t) < .25 ? 0 : t }, true); $('tilt-n').textContent = `${now().tilt.toFixed(1)}°`; }); $('tilt').addEventListener('change', () => { act = null; done(); });
      // 크기
      const wide = side => { const u = seg('unit'), k = u === 'cm' ? .1 : 1, w = Number(val('sw')), h = Number(val('sh')), ok = n => n >= k && n <= E.SIDE, d = u === 'cm' ? { dpi: clamp(Math.round(Number(val('dpi')) || 300), 36, 1200) } : {}; lead = side || lead; if (u === 'cm' && Math.max(w, h) / 2.54 * d.dpi > E.SIDE * 4) return null; const lock = $('lock').checked; if (lock ? !ok(lead === 'w' ? w : h) : !ok(w) || !ok(h)) return null; return { by: u, w: !lock || lead === 'w' ? w : null, h: !lock || lead === 'h' ? h : null, ...d }; };
      const resize = (side, more) => { if (!cur) return; const u = seg('unit'), z = u === 'pct' ? (Number(val('pct')) >= 1 && Number(val('pct')) <= 800 ? { by: 'pct', p: Number(val('pct')) } : null) : wide(side); if (!z) { $('size-say').textContent = '이 크기로는 만들 수 없어요. 숫자를 확인해 주세요.'; return; } set({ size: z }, more); if (more) { sync(); } };
      $('unit').addEventListener('change', () => { if (!cur) return; const o = E.out(now(), cur.w, cur.h), u = seg('unit'); lead = 'w'; if (u === 'cm') { const d = Number(val('dpi')) || 300; $('sw').value = now().cm ? now().cm[0] : cm(o.w / d * 2.54); $('sh').value = now().cm ? now().cm[1] : cm(o.h / d * 2.54); set({ size: now().size || now().cm ? wide('w') : null }); } else if (u === 'pct') { $('pct').value = Math.round(o.w / frame().w * 1000) / 10; resize(); } else { $('sw').value = o.w; $('sh').value = o.h; now().size ? resize('w') : sync(); } });
      ['sw', 'sh'].forEach(id => { $(id).addEventListener('input', () => resize(id[1], true)); $(id).addEventListener('change', () => { if (cur?.was) done(); }); }); ['pct', 'dpi'].forEach(id => { $(id).addEventListener('input', () => resize('', true)); $(id).addEventListener('change', () => { if (cur?.was) done(); }); });
      all('[data-for]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.for; if (id !== 'pct' && id !== 'dpi') return; $(id).value = b.dataset.value; resize(); })); $('lock').addEventListener('change', () => { if ($('lock').checked) lead = 'w'; if (now()?.size || !$('lock').checked) resize(); }); $('unsize').addEventListener('click', () => { $('lock').checked = true; set({ size: null }); });
      // 가리기. 고른 것이 있으면 그것을 바꾸고, 없으면 다음에 그릴 것의 값이 된다
      const hides = more => { if (sel?.list === 'hides' && picked()) change({ how: seg('how'), power: val('power') / 100, ...(picked().at ? { width: val('brush') * unit() } : { shape: seg('shape') === 'brush' ? picked().shape : seg('shape') }) }, more); else sync(); };
      $('how').addEventListener('change', () => hides()); $('shape').addEventListener('change', () => { const b = seg('shape') === 'brush'; if (picked() && b !== !!picked().at) sel = null; hides(); soon(); }); ['power', 'brush'].forEach(id => { $(id).addEventListener('input', () => { hides(true); $(id + '-n').textContent = val(id) + (id === 'power' ? '%' : ''); }); $(id).addEventListener('change', () => { if (cur?.was) done(); }); });
      ['hide-del', 'text-del', 'draw-del'].forEach(id => $(id).addEventListener('click', remove));
      // 글자. 쓰면 바로 사진에 나오고, 다 지우면 없어진다
      let rest = 0; const words = $('words'), font = () => document.querySelector('[data-font][aria-pressed=true]')?.dataset.font || 'gothic', isText = () => picked()?.kind === 'text';
      const snug = o => { if (!o.auto) return o; const f = frame(), big = o.want, w = full({ ...o, size: big }).w; return { ...o, size: Math.min(big, big * f.w * .94 / w) }; };
      const refit = async o => { await type(o); if (isText() && picked().auto) change(snug(picked()), true); soon(); };
      words.addEventListener('input', () => {
        if (!cur) return; const t = words.value; if (isText()) { if (!t.trim()) { remove(); return; } change(snug({ ...picked(), text: t }), true); }
        else if (t.trim()) { const f = frame(), c = spot || at(E.mul(E.move(cur.w / 2, cur.h / 2), E.stand(now())), f.x + f.w / 2, f.y + f.h / 2); spot = null; append('marks', snug({ kind: 'text', text: t, x: c[0], y: c[1], m: stand(), size: 1, want: val('tsize') * unit(), auto: true, font: font(), color: tint.value.ink, color2: tint.value.deco, deco: seg('deco') }), true); $('text-new').hidden = $('text-del').hidden = false; }
        if (isText()) refit(picked()); clearTimeout(rest); rest = setTimeout(() => { if (cur?.was && isText() && !act) done(); }, 900); // 잠깐 멈추면 한 번 고친 것으로 친다
      });
      words.addEventListener('change', () => { if (cur?.was) done(); }); $('text-new').addEventListener('click', () => { sel = null; spot = null; words.value = ''; sync(); soon(); words.focus(); });
      all('[data-font]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.font === 'gothic'); b.addEventListener('click', () => { all('[data-font]').forEach(q => q.setAttribute('aria-pressed', q === b)); if (isText()) { change({ font: b.dataset.font }); refit(picked()).then(() => { if (cur?.was) done(); }); } }); });
      $('tsize').addEventListener('input', () => { $('tsize-n').textContent = val('tsize'); if (isText()) change({ size: val('tsize') * unit(), auto: false }, true); }); $('deco').addEventListener('change', () => { if (isText()) change({ deco: seg('deco') }); else sync(); });
      // 그리기
      const draws = more => { const o = sel?.list === 'marks' && !isText() ? picked() : null; if (o) change({ width: val('dwidth') * unit() * (o.kind === 'light' ? 3 : 1), ...(o.kind === 'shape' ? { fill: $('fill').checked } : {}) }, more); $('dwidth-n').textContent = val('dwidth'); };
      $('dwidth').addEventListener('input', () => draws(true)); $('fill').addEventListener('change', () => draws()); let was = 'pen'; $('pen').addEventListener('change', () => { const o = picked(), k = seg('pen'), box = ['box', 'round'].includes(k), line = ['arrow', 'line'].includes(k); if (o?.kind === 'shape' && box) change({ shape: k }); else if (o && ['arrow', 'line'].includes(o.kind) && line) change({ kind: k }); else { const a = stroke.value.ink; if (k === 'light' && a === '#e03131') stroke.set('#ffd43b', 'ink'); else if (was === 'light' && a === '#ffd43b') stroke.set('#e03131', 'ink'); sel = null; sync(); soon(); } was = k; }); ['dwidth', 'tsize'].forEach(id => $(id).addEventListener('change', () => { if (cur?.was) done(); }));
      // 보정
      ['light', 'contrast', 'sat', 'warm', 'sharp'].forEach(k => { $(k).addEventListener('input', () => { set({ tone: { ...now().tone, [k]: Number(val(k)) }, look: '' }, true); $(k + '-n').textContent = val(k); }); $(k).addEventListener('change', () => { if (cur?.was) done(); }); $(k).addEventListener('dblclick', () => set({ tone: { ...now().tone, [k]: 0 }, look: '' })); });
      $('type').addEventListener('change', () => { $('type').mine = true; sync(); });
      $('spread').addEventListener('click', () => { const a = cur; items.forEach(it => { if (it === a) return; const n = E.share(a.now, a.w, a.h, it.now, it.w, it.h); it.past.push(it.now); it.next = []; it.now = { ...n, own: a.now.own }; thumb(it); }); dirty = true; strip(); say(`${items.length}장을 모두 맞췄어요. 자리가 어긋난 사진은 골라서 옮기세요.`); });

      document.addEventListener('keydown', e => {
        if (!cur) return; const t = e.target, typing = t.matches?.('textarea,input:not([type=range],[type=checkbox],[type=file])'), k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && !typing && (k === 'z' || k === 'y')) { e.preventDefault(); k === 'y' || e.shiftKey ? redo() : undo(); return; } if (e.key === 'Escape' && !typing) { if (sel) { sel = null; sync(); soon(); } else if (tool) open(''); return; }
        if (t !== v && t !== document.body) return; if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); remove(); return; }
        const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (!d || !D || !(tool === 'crop' || sel)) return; e.preventDefault(); const n = (e.shiftKey ? 10 : 1) * Math.max(1, unit()); if (tool === 'crop') { set({ crop: E.shift(frame(), d[0] * n, d[1] * n, now(), cur.w, cur.h) }, true); info(); } else { const [x, y] = at(stand(), d[0] * n, d[1] * n); change(E.shiftMark(picked(), x, y), true); }
      });
      document.addEventListener('keyup', e => { if (e.key.startsWith('Arrow') && cur?.was && (e.target === v || e.target === document.body)) done(); });
      addEventListener('resize', soon); new ResizeObserver(soon).observe($('stage')); addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
      document.addEventListener('paste', e => { const f = [...e.clipboardData?.files || []].filter(f => f.type.startsWith('image/')); if (f.length) { e.preventDefault(); document.querySelector('.pe').classList.add('is-on'); take(f); } });

      async function take(files) {
        if (busy || saving || !files.length) return; busy = true; $('errs').replaceChildren(); const bad = t => $('errs').append(I.banner(t)); let first = null;
        for (const [n, f] of files.entries()) {
          if (items.length >= LIMIT) { bad(`한 번에 ${LIMIT}장까지 넣을 수 있어요.`); break; } say(files.length > 1 ? `사진 여는 중 (${n + 1}/${files.length})` : '사진 여는 중');
          try {
            const head = await I.head(f); let t = kind(head, f.name); if (t === 'unknown' && f.type.startsWith('image/')) t = 'image'; if (t !== 'image' && t !== 'heic') throw new I.Say(t === 'pdf' ? 'PDF는 PDF 편집에서 고쳐 주세요.' : '사진 파일만 넣을 수 있어요.');
            const st = E.fresh(), it = { file: f, kind: t, name: f.name || '사진.png', now: st, zero: JSON.stringify(st), past: [], next: [] }, b = await read(it); meet(it, b); thumb(it); items.push(it); if (first) b.close(); else { first = it; live?.bmp.close(); [live?.base, live?.T, live?.S].forEach(c => c && I.free(c)); live = { it, bmp: b }; }
            if (!$('type').mine && items.length === 1) { const png = head[0] === 0x89, webp = head[8] === 0x57 && head[9] === 0x45; $('type').value = it.clear || png ? 'png' : webp ? 'webp' : 'jpg'; }
          } catch (e) { bad(f.name + ': ' + (e instanceof I.Say ? e.message : '사진을 열지 못했어요. 다른 사진으로 해 주세요.')); }
        }
        busy = false; say(''); if (first) await pick(first); else { strip(); if (!items.length) document.querySelector('.pe').classList.remove('is-on'); }
      }
      I.drop(take); $('copy').hidden = !(navigator.clipboard?.write && root.ClipboardItem); try { $('send').hidden = !(matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] })); } catch (e) {}
    }
  };
})(globalThis);
