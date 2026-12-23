// PDF 편집. papers.js 다음에 불러온다. 좌표는 화면에 보이는 쪽의 왼쪽 위가 0, 단위는 PDF 포인트.
(root => {
  const P = root.Papers, LINE = 1.3;
  // 이어진 글자 조각을 한 줄로 묶는다. items: [{ s, x, y(기준선), w, size, font }]
  function lines(items) {
    const out = [];
    for (const t of items) {
      const l = out[out.length - 1];
      if (l && l.font === t.font && Math.abs(l.y - t.y) < t.size * .2 && Math.abs(l.size - t.size) < t.size * .1 && t.x - l.x - l.w > -t.size * .3 && t.x - l.x - l.w < t.size * .6) {
        if (t.x - l.x - l.w > t.size * .2 && !/\s$/.test(l.s) && !/^\s/.test(t.s)) l.s += ' ';
        l.s += t.s; l.w = Math.max(l.w, t.x + t.w - l.x);
      } else if (t.s.trim()) out.push({ ...t });
    }
    return out.map(l => ({ ...l, s: l.s.replace(/\s+$/, '') }));
  }
  // 네모 안에서 가장 많은 색은 바탕, 바탕과 가장 다른 색은 글자
  function colors(d) {
    const n = new Map();
    for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, v = n.get(k) || [0, 0, 0, 0]; v[0]++; v[1] += d[i]; v[2] += d[i + 1]; v[3] += d[i + 2]; n.set(k, v); }
    const list = [...n.values()].sort((a, b) => b[0] - a[0]).map(v => [v[0], v[1] / v[0], v[2] / v[0], v[3] / v[0]]), bg = list[0], far = v => Math.hypot(v[1] - bg[1], v[2] - bg[2], v[3] - bg[3]);
    const ink = list.filter(v => v[0] >= Math.max(2, d.length / 4 * .002)).sort((a, b) => far(b) - far(a))[0], css = v => '#' + v.slice(1).map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    return { back: css(bg), ink: far(ink) > 60 ? css(ink) : '#111111' };
  }
  const inverse = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
  const api = { lines, colors, inverse };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const { open, shot, pageCanvas, pdfLib, pdfJs, drop, save, stem, banner, why, encode, jpeg, el, bitmap, kind, head, canvas, free, toast } = P.inside;
  const $ = id => document.getElementById(id);
  const FONT = { sans: '"Pretendard Variable",Pretendard,sans-serif', serif: '"Nanum Myeongjo",serif' };
  const pen = canvas(1, 1).getContext('2d');
  const font = (o, k = 1) => `${o.bold ? 700 : 400} ${o.size * k}px ${FONT[o.font]}`;
  let serif;
  async function ready(o) {
    if (o.font === 'serif') { serif ||= new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700&display=swap'; l.onload = ok; l.onerror = () => { serif = null; ok(); }; document.head.append(l); }); await serif; }
    try { await Promise.race([document.fonts.load(font(o), o.text || '가'), new Promise(r => setTimeout(r, 6000))]); } catch (e) { /* 기기 글꼴로 그린다 */ }
  }
  function measure(o) {
    pen.font = font(o); const rows = o.text.split('\n'), m = pen.measureText('가');
    return { rows, w: Math.max(o.size * .6, ...rows.map(r => pen.measureText(r).width)) * (o.sx || 1), h: rows.length * o.size * LINE, base: (o.size * LINE - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent };
  }
  const fit = o => { if (o.type === 'text') { const m = measure(o); o.w = m.w; o.h = m.h; } return o; };
  const trace = (x, o) => { x.beginPath(); o.pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); if (o.pts.length === 1) x.lineTo(o.pts[0][0] + .01, o.pts[0][1]); };
  // 무엇이든 같은 모양으로 그린다. 가린 쪽을 그림으로 만들 때와 글자를 새길 때 쓴다
  function paint(x, o) {
    x.save();
    if (o.cover) { x.fillStyle = o.cover.fill; x.fillRect(o.cover.x, o.cover.y, o.cover.w, o.cover.h); }
    if (o.type === 'box') { if (o.mark) x.globalCompositeOperation = 'multiply'; x.fillStyle = o.color; x.fillRect(o.x, o.y, o.w, o.h); }
    if (o.type === 'image') x.drawImage(picture(o), o.x, o.y, o.w, o.h);
    if (o.type === 'ink') { x.translate(o.x, o.y); x.scale(o.w / o.ow, o.h / o.oh); x.strokeStyle = o.color; x.lineWidth = o.line; x.lineCap = x.lineJoin = 'round'; trace(x, o); x.stroke(); }
    if (o.type === 'text') { const m = measure(o); x.translate(o.x, o.y); x.scale(o.sx || 1, 1); x.font = font(o); x.fillStyle = o.color; m.rows.forEach((r, i) => x.fillText(r, 0, i * o.size * LINE + m.base)); }
    x.restore();
  }
  // 도장 사진의 흰 바탕을 투명하게
  function picture(o) {
    if (!o.clean) return o.src.canvas;
    if (!o.src.clear) {
      const s = o.src.canvas, c = canvas(s.width, s.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(s, 0, 0);
      const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const low = Math.min(d[i], d[i + 1], d[i + 2]); d[i + 3] = Math.min(d[i + 3], Math.max(0, Math.min(255, (225 - low) * 5))); }
      x.putImageData(im, 0, 0); o.src.clear = c;
    }
    return o.src.clear;
  }

  P.edit = () => {
    let it = null, sheets = [], objs = [], sel = 0, tool = 'move', zoom = 1, busy = false, id = 0, clean = true, back = [], next = [], line = Promise.resolve(), sign = null;
    const nodes = new Map(), style = { size: 12, color: '#111111', font: 'sans', bold: false }, shade = { mark: '#ffe45c', hide: '#000000', pen: '#1d4ed8', check: '#111111' };
    const status = t => { $('hint').textContent = t; }, find = i => objs.find(o => o.id === i);
    const stale = () => { clean = false; $('done').hidden = true; };
    const keep = () => { back.push(objs); if (back.length > 100) back.shift(); next = []; stale(); };
    const change = (i, patch) => { objs = objs.map(o => o.id === i ? fit({ ...o, ...patch }) : o); };
    const add = o => { keep(); o = fit({ id: ++id, ...o }); objs = [...objs, o]; sel = o.id; sync(); return o; };
    const remove = i => { keep(); objs = objs.filter(o => o.id !== i); sel = 0; sync(); };
    const step = (from, to) => { if (!from.length) return; do { to.push(objs); objs = from.pop(); } while (from.length && objs.some(o => o.type === 'text' && !o.text && !o.cover)); sel = 0; stale(); sync(); };

    // ---- 화면 ----
    const scale = () => { const room = $('view').clientWidth, wide = Math.max(...sheets.map(s => s.w)); return Math.min(1.45, room / wide) * zoom; };
    function lay() {
      if (!it) return; const z = scale(); $('zoom-n').textContent = Math.round(zoom * 100) + '%';
      for (const s of sheets) { s.z = z; s.box.style.width = s.w * z + 'px'; s.box.style.height = s.h * z + 'px'; for (const l of [s.layer, s.marks]) { l.style.transform = `scale(${z})`; l.style.setProperty('--z', z); } if (s.near) show(s); }
    }
    function show(s) {
      const mine = it, z = s.z; if (s.shown === z) return; s.shown = z;
      line = line.then(async () => {
        if (mine !== it || !s.near || s.shown !== z) return;
        const c = await pageCanvas(mine.doc, s.n, Math.min(z * Math.min(devicePixelRatio || 1, 2), Math.sqrt(12e6 / (s.w * s.h))), 0);
        if (mine !== it) return free(c);
        if (s.pic) { s.pic.replaceWith(c); free(s.pic); } else s.box.prepend(c); s.pic = c;
        if (!s.words) await read(s);
        if (tool === 'fix') words(s);
      }).catch(() => { s.shown = 0; });
    }
    const eye = new IntersectionObserver(list => list.forEach(e => { const s = sheets.find(x => x.box === e.target); if (!s) return; s.near = e.isIntersecting; if (s.near) show(s); else if (s.pic) { s.pic.remove(); free(s.pic); s.pic = null; s.shown = 0; } }), { rootMargin: '900px' });
    // 쪽 안의 글자 자리를 읽는다
    async function read(s) {
      const page = await it.doc.getPage(s.n), { Util } = await pdfJs(), t = await page.getTextContent();
      s.words = lines(t.items.filter(i => i.str).map(i => {
        const m = Util.transform(s.view.transform, i.transform), size = Math.hypot(m[2], m[3]); let f = {};
        try { f = page.commonObjs.get(i.fontName); } catch (e) { /* 글꼴 이름을 모르면 고딕 */ }
        const name = (f.name || '') + ' ' + (t.styles[i.fontName]?.fontFamily || '');
        return { s: i.str, x: m[4], y: m[5], w: i.width, size, font: i.fontName, flat: Math.abs(m[1]) < size * .02 && m[0] > 0, serif: /myeong|myungjo|batang|serif|명조|바탕|times|song/i.test(name) && !/sans/i.test(name), bold: !!f.bold || /bold|black|heavy/i.test(name) };
      }).filter(i => i.flat && i.size > 3));
    }
    function words(s) {
      s.layer.querySelectorAll('.word').forEach(w => w.remove());
      if (tool !== 'fix' || !s.words) return;
      const used = objs.filter(o => o.p === s.n && o.word).map(o => o.word);
      s.words.filter(w => !used.includes(w)).forEach(w => { const b = el('button', 'word'); b.type = 'button'; b.setAttribute('aria-label', w.s + ' 고치기'); Object.assign(b.style, { left: w.x + 'px', top: w.y - w.size + 'px', width: w.w + 'px', height: w.size * LINE + 'px' }); b.addEventListener('click', e => { e.stopPropagation(); fix(s, w); }); s.layer.append(b); });
    }
    async function fix(s, w) {
      const k = s.pic.width / s.w, x = Math.max(0, Math.floor(w.x * k)), y = Math.max(0, Math.floor((w.y - w.size * .95) * k)), cw = Math.max(1, Math.min(s.pic.width - x, Math.ceil(w.w * k))), ch = Math.max(1, Math.min(s.pic.height - y, Math.ceil(w.size * 1.2 * k)));
      const c = colors(s.pic.getContext('2d').getImageData(x, y, cw, ch).data), o = { type: 'text', p: s.n, word: w, text: w.s, size: Math.round(w.size * 10) / 10, color: c.ink, font: w.serif ? 'serif' : 'sans', bold: w.bold, cover: { x: w.x - .5, y: w.y - w.size * .95, w: w.w + 1, h: w.size * 1.22, fill: c.back } };
      await ready(o); const m = measure(o);
      o.sx = Math.min(1.25, Math.max(.75, w.w / m.w)); o.x = w.x; o.y = w.y - m.base;
      const made = add(o); choose('move'); sel = made.id; sync(); type(made.id);
    }
    function sync() {
      const live = new Set(objs.map(o => o.id));
      for (const [i, n] of nodes) if (!live.has(i)) { n.box.remove(); n.cover?.remove(); nodes.delete(i); }
      const last = new Map();
      for (const o of objs) {
        const s = sheets[o.p - 1]; let n = nodes.get(o.id);
        if (!n) { n = build(o); nodes.set(o.id, n); }
        // 순서가 바뀐 것만 옮긴다. 다시 붙이면 입력 중인 칸이 닫힌다
        for (const x of n.cover ? [n.cover, n.box] : [n.box]) { const on = o.mark ? s.marks : s.layer, was = last.get(on); if (x.parentNode !== on || (was ? was.nextSibling !== x : on.firstChild !== x)) on.insertBefore(x, was ? was.nextSibling : on.firstChild); last.set(on, x); }
        Object.assign(n.box.style, { left: o.x + 'px', top: o.y + 'px', width: o.w + 'px', height: o.h + 'px' });
        n.box.classList.toggle('is-on', sel === o.id);
        n.fill(o);
      }
      tools(); if (tool === 'fix') sheets.forEach(s => s.near && words(s));
    }
    function build(o) {
      const box = el('div', 'ob ob-' + o.type), n = { box, fill: () => {} };
      if (o.type === 'text') {
        const t = el('textarea'); t.wrap = 'off'; t.rows = 1; t.spellcheck = false; t.setAttribute('aria-label', '넣은 글자'); box.append(t); n.text = t;
        if (o.cover) { n.cover = el('div', 'cover'); Object.assign(n.cover.style, { left: o.cover.x + 'px', top: o.cover.y + 'px', width: o.cover.w + 'px', height: o.cover.h + 'px', background: o.cover.fill }); }
        n.fill = a => { if (t.value !== a.text) t.value = a.text; Object.assign(t.style, { font: font(a), lineHeight: a.size * LINE + 'px', color: a.color, width: a.w / (a.sx || 1) + a.size + 'px', height: a.h + 'px', transform: `scaleX(${a.sx || 1})` }); };
        t.addEventListener('input', () => { if (!n.typed) { n.typed = true; keep(); } stale(); change(o.id, { text: t.value }); const a = find(o.id); if (a) { ready(a).then(() => { const b = find(o.id); if (b) { change(o.id, {}); sync(); } }); sync(); } });
        t.addEventListener('blur', () => { box.classList.remove('is-typing'); n.typed = false; const a = find(o.id); if (a && !a.text.trim() && !a.cover) { objs = objs.filter(x => x.id !== o.id); if (sel === o.id) sel = 0; sync(); } });
      }
      if (o.type === 'box') n.fill = a => { box.style.background = a.color; };
      if (o.type === 'image') { const c = el('canvas'); box.append(c); n.fill = a => { const s = picture(a); if (n.src === s) return; n.src = s; c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); }; }
      if (o.type === 'ink') { const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), l = document.createElementNS(g.namespaceURI, 'polyline'); g.append(l); g.setAttribute('viewBox', `0 0 ${o.ow} ${o.oh}`); l.setAttribute('points', (o.pts.length > 1 ? o.pts : [o.pts[0], [o.pts[0][0] + .01, o.pts[0][1]]]).map(p => p.join()).join(' ')); l.setAttribute('stroke-width', o.line); box.append(g); n.fill = a => l.setAttribute('stroke', a.color); }
      const grip = el('i', 'grip'); box.append(grip);
      box.addEventListener('pointerdown', e => {
        if (tool !== 'move' || box.classList.contains('is-typing') && e.target !== grip) return;
        e.preventDefault(); e.stopPropagation(); document.activeElement?.blur?.();
        const a = find(o.id); if (!a) return; const s = sheets[a.p - 1], was = sel === a.id, big = e.target === grip; let moved = false;
        sel = a.id; sync(); box.setPointerCapture(e.pointerId);
        const go = m => {
          const dx = (m.clientX - e.clientX) / s.z, dy = (m.clientY - e.clientY) / s.z;
          if (!moved) { if (Math.hypot(dx, dy) * s.z < 4) return; moved = true; keep(); }
          if (big) { const w = Math.max(6, a.w + dx); change(a.id, a.type === 'text' ? { size: Math.max(5, Math.min(200, Math.round(a.size * w / a.w * 2) / 2)) } : a.type === 'box' ? { w, h: Math.max(4, a.h + dy) } : { w, h: a.h * w / a.w }); }
          else change(a.id, { x: Math.min(s.w - 8, Math.max(8 - a.w, a.x + dx)), y: Math.min(s.h - 8, Math.max(8 - a.h, a.y + dy)) });
          sync();
        };
        const end = () => { box.removeEventListener('pointermove', go); box.removeEventListener('pointerup', end); box.removeEventListener('pointercancel', end); if (!moved && was && a.type === 'text' && !big) type(a.id); };
        box.addEventListener('pointermove', go); box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
      });
      return n;
    }
    function type(i) { const n = nodes.get(i); if (!n?.text) return; n.box.classList.add('is-typing'); n.text.focus({ preventScroll: true }); n.text.setSelectionRange(n.text.value.length, n.text.value.length); }
    // 도구 줄
    // 파일이 없을 때 도구를 누르면 파일 여는 곳을 가리킨다
    function nudge() { status('먼저 PDF나 한글 파일을 열어 주세요'); $('invite')?.animate([{ transform: 'translateX(-50%) scale(1)' }, { transform: 'translateX(-50%) scale(1.04)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 300 }); }
    function choose(t) {
      if (t === tool && t !== 'move') t = 'move';
      tool = t; if (t !== 'move') sel = 0; $('view').dataset.tool = t; sheets.forEach(words); sync();
      const none = t === 'fix' && here().words?.length === 0;
      status({ move: sel ? '' : '넣은 것을 누르면 옮기거나 지울 수 있어요.', text: '글자를 넣을 곳을 누르세요.', fix: none ? '이 쪽은 글자를 읽을 수 없어요. 가리기로 덮고 글자를 넣어 주세요.' : '고칠 글자를 누르세요.', check: '체크할 곳을 누르세요.', mark: '형광펜을 칠할 곳을 끌어서 고르세요.', hide: '가릴 곳을 끌어서 고르세요.', pen: '끌어서 그리세요.' }[t] || '');
    }
    function tools() {
      const o = find(sel), kindOf = o ? (o.type === 'box' ? (o.mark ? 'mark' : 'hide') : o.type) : { text: 'text', mark: 'mark', hide: 'hide', pen: 'ink', check: 'check' }[tool] || '', text = kindOf === 'text';
      document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === tool));
      $('undo').disabled = !back.length; $('redo').disabled = !next.length;
      $('hint').hidden = !!o; $('p-text').hidden = !text; $('p-one').hidden = !o; $('p-color').hidden = !kindOf || kindOf === 'image'; $('p-clean').hidden = kindOf !== 'image'; $('p-all').hidden = sheets.length < 2 || !!o?.cover;
      const cur = o || style, color = o ? o.color : text ? style.color : shade[tool];
      if (text) { if (document.activeElement !== $('size')) $('size').value = cur.size; $('font').value = cur.font; $('bold').setAttribute('aria-pressed', !!cur.bold); }
      if (o?.type === 'image') $('clean').checked = !!o.clean;
      if (color) picker.show(SETS[kindOf] || SETS.ink, color);
      $('save').disabled = busy || !it;
    }
    // more: 색판을 끄는 동안에는 되돌리기 단계를 하나만 남긴다
    const recolor = (c, more) => { const o = find(sel); if (o) { if (!more) keep(); change(o.id, { color: c }); if (o.type === 'text') style.color = c; } else if (tool === 'text') style.color = c; else if (shade[tool]) shade[tool] = c; sync(); };
    const mid = s => { const r = s.box.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - innerHeight / 2); };
    const SETS = { mark: { '#ffe45c': '노랑', '#a7f3a0': '초록', '#ffb3c7': '분홍', '#a5d8ff': '하늘' }, hide: { '#000000': '검정', '#ffffff': '흰색' }, ink: { '#111111': '검정', '#1d4ed8': '파랑', '#d92d20': '빨강', '#ffffff': '흰색' } };
    // 스포이드가 없는 브라우저에서는 지금 보고 있는 쪽에서 고른다
    const picker = Color.mount($('p-color'), { value: { color: '#111111' }, sets: { color: SETS.ink }, change: (c, side, more) => recolor(c, more), source: () => sheets.filter(s => s.pic).sort((a, b) => mid(a) - mid(b))[0]?.pic });
    const restyle = patch => { Object.assign(style, patch); const o = find(sel); if (o?.type === 'text') { keep(); change(o.id, patch); sync(); ready(find(o.id)).then(() => { change(o.id, {}); sync(); }); } };
    const at = (s, e) => { const r = s.box.getBoundingClientRect(); return [(e.clientX - r.left) / s.z, (e.clientY - r.top) / s.z]; };
    function sheet(n, view) {
      const s = { n, view, w: view.width, h: view.height, box: el('div', 'sheet'), layer: el('div', 'layer'), marks: el('div', 'layer marks') };
      for (const l of [s.layer, s.marks]) Object.assign(l.style, { width: s.w + 'px', height: s.h + 'px' }); s.box.append(s.layer, s.marks); s.box.setAttribute('aria-label', n + '쪽'); eye.observe(s.box);
      s.box.addEventListener('click', async e => {
        const [x, y] = at(s, e);
        if (tool === 'move' && !e.target.closest('.ob')) { sel = 0; sync(); }
        if (tool === 'text') { const o = { type: 'text', p: n, text: '', ...style }, m = measure(o); choose('move'); const a = add({ ...o, x, y: y - m.h / 2 }); type(a.id); ready(a); }
        if (tool === 'check') { add({ type: 'ink', p: n, x: x - 7, y: y - 7, w: 14, h: 14, ow: 14, oh: 14, pts: [[2, 7.5], [5.5, 11.5], [12, 2.5]], line: 2, color: shade.check }); sel = 0; sync(); }
      });
      s.box.addEventListener('pointerdown', e => {
        if (!['mark', 'hide', 'pen'].includes(tool) || e.button) return;
        e.preventDefault(); s.box.setPointerCapture(e.pointerId); const mode = tool, [x0, y0] = at(s, e), pts = [[x0, y0]], ghost = mode === 'pen' ? document.createElementNS('http://www.w3.org/2000/svg', 'svg') : el('div', 'ghost');
        if (mode === 'pen') { ghost.setAttribute('class', 'ghost-pen'); ghost.setAttribute('viewBox', `0 0 ${s.w} ${s.h}`); const l = document.createElementNS(ghost.namespaceURI, 'polyline'); l.setAttribute('stroke', shade.pen); l.setAttribute('stroke-width', 1.8); ghost.append(l); }
        (mode === 'mark' ? s.marks : s.layer).append(ghost); const lim = ([x, y]) => [Math.max(0, Math.min(s.w, x)), Math.max(0, Math.min(s.h, y))]; let end = [x0, y0];
        const rect = () => ({ x: Math.min(x0, end[0]), y: Math.min(y0, end[1]), w: Math.abs(end[0] - x0), h: Math.abs(end[1] - y0) });
        const go = m => { for (const q of m.getCoalescedEvents?.().length ? m.getCoalescedEvents() : [m]) { end = lim(at(s, q)); if (mode === 'pen' && Math.hypot(end[0] - pts.at(-1)[0], end[1] - pts.at(-1)[1]) > .6) pts.push(end); } if (mode === 'pen') ghost.firstChild.setAttribute('points', pts.map(p => p.join()).join(' ')); else { const r = rect(); Object.assign(ghost.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', background: shade[mode], opacity: mode === 'mark' ? 1 : .8 }); } };
        const stop = u => { s.box.removeEventListener('pointermove', go); s.box.removeEventListener('pointerup', stop); s.box.removeEventListener('pointercancel', stop); ghost.remove(); if (u.type === 'pointercancel') return;
          if (mode === 'pen') { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs) - 1, y = Math.min(...ys) - 1, w = Math.max(...xs) - x + 1, h = Math.max(...ys) - y + 1; add({ type: 'ink', p: n, x, y, w, h, ow: w, oh: h, pts: pts.map(p => [Math.round((p[0] - x) * 100) / 100, Math.round((p[1] - y) * 100) / 100]), line: 1.8, color: shade.pen }); }
          else { const r = rect(); if (r.w < 3 || r.h < 3) return; add({ type: 'box', p: n, ...r, mark: mode === 'mark', color: shade[mode] }); }
          sel = 0; sync(); };
        s.box.addEventListener('pointermove', go); s.box.addEventListener('pointerup', stop); s.box.addEventListener('pointercancel', stop);
      });
      return s;
    }
    // 지금 보고 있는 쪽
    const here = () => { const mid = innerHeight / 2; return sheets.reduce((a, s) => { const r = s.box.getBoundingClientRect(), d = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0; return d < a.d ? { d, s } : a; }, { d: 1e9, s: sheets[0] }).s; };
    function place(c, width) {
      const s = here(), r = s.box.getBoundingClientRect(), w = Math.min(width, s.w * .8), h = w * c.height / c.width, y = (innerHeight / 2 - r.top) / s.z - h / 2;
      choose('move'); add({ type: 'image', p: s.n, src: { canvas: c }, x: (s.w - w) / 2, y: Math.max(10, Math.min(s.h - h - 10, y)), w, h });
    }

    // ---- 파일 ----
    drop(async files => {
      if (busy || !files.length) return;
      if (objs.length && !clean && !confirm('고친 내용이 사라져요. 다른 파일을 열까요?')) return;
      busy = true; $('errs').replaceChildren(); status('파일 여는 중');
      try {
        const got = await open(files[0], status, true), views = []; for (let n = 1; n <= got.pages; n++) views.push((await got.doc.getPage(n)).getViewport({ scale: 1 }));
        if (it) it.doc.destroy();
        it = got; eye.disconnect(); nodes.clear(); objs = []; back = []; next = []; sel = 0; clean = true; zoom = 1; $('done').hidden = true;
        sheets = views.map((v, i) => sheet(i + 1, v)); $('view').replaceChildren(...sheets.map(s => s.box)); status(''); $('doc-name').textContent = it.name; lay(); choose('move'); status('위에서 도구를 고르고 종이를 누르세요');
      } catch (e) { status(''); $('errs').replaceChildren(banner(files[0].name + ': ' + why(e))); }
      busy = false; tools();
    });
    new ResizeObserver(() => lay()).observe($('view'));

    // ---- 저장 ----
    async function make() {
      const lib = await pdfLib(), { PDFDocument, PDFName, PDFNumber, PDFOperator } = lib, byPage = new Map();
      // 형광펜은 화면처럼 맨 위에 겹친다
      for (const o of [...objs.filter(o => !o.mark), ...objs.filter(o => o.mark)]) { if (o.type === 'text') await ready(o); byPage.set(o.p, [...byPage.get(o.p) || [], o]); }
      const hidden = p => (byPage.get(p) || []).some(o => o.type === 'box' && !o.mark), flat = sheets.filter(s => !it.lib || hidden(s.n));
      let doc = it.lib ? await PDFDocument.load(it.data, { updateMetadata: false }) : null, blank;
      const cm = m => PDFOperator.of('cm', m.map(v => PDFNumber.of(Math.round(v * 1e5) / 1e5))), op = (n, ...a) => PDFOperator.of(n, a.map(v => typeof v === 'number' ? PDFNumber.of(Math.round(v * 1e4) / 1e4) : v)), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
      const hex = s => [...s].map(c => c.codePointAt(0)).filter(c => c > 31 && c < 65536).map(c => c.toString(16).padStart(4, '0')).join('');
      if (doc) for (const [p, list] of byPage) {
        if (hidden(p)) continue; const page = doc.getPage(p - 1), ops = [op('q'), cm(inverse(sheets[p - 1].view.transform))];
        const image = async (c, x, y, w, h) => { const im = await doc.embedPng(await (await encode(c, 'image/png')).arrayBuffer()), name = page.node.newXObject('Tp', im.ref); ops.push(op('q'), cm([w, 0, 0, -h, x, y + h]), op('Do', name), op('Q')); };
        const box = (b, c) => ops.push(op('rg', ...rgb(c)), op('re', b.x, b.y, b.w, b.h), op('f'));
        for (const o of list) {
          if (o.cover) box(o.cover, o.cover.fill);
          if (o.type === 'box') { const gs = page.node.newExtGState('TpG', doc.context.obj({ Type: 'ExtGState', BM: 'Multiply' })); ops.push(op('q'), op('gs', gs)); box(o, o.color); ops.push(op('Q')); }
          if (o.type === 'image') await image(picture(o), o.x, o.y, o.w, o.h);
          if (o.type === 'ink') { const kx = o.w / o.ow, ky = o.h / o.oh; ops.push(op('q'), op('RG', ...rgb(o.color)), op('w', o.line * kx), op('J', 1), op('j', 1)); (o.pts.length > 1 ? o.pts : [o.pts[0], [o.pts[0][0] + .01, o.pts[0][1]]]).forEach(([a, b], i) => ops.push(op(i ? 'l' : 'm', o.x + a * kx, o.y + b * ky))); ops.push(op('S'), op('Q')); }
          if (o.type === 'text' && o.text.trim()) {
            // 보이는 글자는 또렷한 그림으로, 그 위에 선택과 검색이 되는 투명 글자를 얹는다
            const m = measure(o), pad = o.size * .25, k = Math.min(6, Math.sqrt(8e6 / ((o.w + pad * 2) * (o.h + pad * 2)))), c = canvas((o.w + pad * 2) * k, (o.h + pad * 2) * k), x = c.getContext('2d');
            x.scale(k, k); paint(x, { ...o, cover: null, x: pad, y: pad }); await image(c, o.x - pad, o.y - pad, c.width / k, c.height / k); free(c);
            blank ||= (await import('/hwp.js')).blankFont(doc, lib); const f = page.node.newFontDictionary('TpF', blank); pen.font = font(o);
            m.rows.forEach((r, i) => { const h = hex(r); if (!h) return; const w = pen.measureText(r).width * (o.sx || 1); ops.push(op('BT'), op('Tr', 3), op('Tf', f, o.size), op('Tz', w / (h.length / 4 * o.size) * 100), op('Tm', 1, 0, 0, -1, o.x, o.y + i * o.size * LINE + m.base), op('Tj', lib.PDFHexString.of(h)), op('ET')); });
          }
        }
        page.pushOperators(...ops, op('Q'));
      }
      if (!flat.length) return { bytes: await doc.save(), flat: 0 };
      // 가린 쪽은 통째로 그림으로 바꾼다. 원래 글자가 새 파일에 남지 않게 원본 쪽을 비우고 새 문서로 옮긴다
      const out = await PDFDocument.create(), whole = sheets.filter(s => !flat.includes(s)), pics = new Map();
      for (const s of flat) {
        status(`가린 쪽 처리하는 중 ${pics.size + 1}/${flat.length}`);
        const c = await shot(it, s.n, 200), x = c.getContext('2d'); x.scale(c.width / s.w, c.height / s.h); for (const o of byPage.get(s.n) || []) paint(x, o);
        pics.set(s.n, await (await jpeg(c, .9)).arrayBuffer()); free(c);
        if (doc) { const node = doc.getPage(s.n - 1).node; ['Contents', 'Resources', 'Annots', 'Thumb', 'PieceInfo', 'Metadata', 'B', 'AA'].forEach(k => node.delete(PDFName.of(k))); }
      }
      const moved = doc && whole.length ? await out.copyPages(doc, whole.map(s => s.n - 1)) : [];
      for (const s of sheets) { if (pics.has(s.n)) out.addPage([s.w, s.h]).drawImage(await out.embedJpg(pics.get(s.n)), { x: 0, y: 0, width: s.w, height: s.h }); else out.addPage(moved[whole.indexOf(s)]); }
      return { bytes: await out.save(), flat: flat.length };
    }
    let made = null;
    toast(); status('PDF나 한글 파일을 열면 여기에서 바로 고칠 수 있어요');
    $('save').addEventListener('click', async () => {
      if (!it) return nudge(); if (busy) return; document.activeElement?.blur?.(); sel = 0; choose('move'); busy = true; tools(); status('PDF 만드는 중');
      try {
        const r = await make(); made = { blob: new Blob([r.bytes], { type: 'application/pdf' }), name: stem(it.name) + '_편집.pdf' }; clean = true; save(made.blob, made.name);
        $('out').textContent = '저장했어요'; $('detail').textContent = `${sheets.length}쪽 · ${P.size(made.blob.size)}`; const over = objs.some(o => o.cover && !sheets.some(s => s.n === o.p && objs.some(b => b.p === o.p && b.type === 'box' && !b.mark))); $('note').hidden = !r.flat && !(it.lib && over); $('note').firstElementChild.textContent = [r.flat && (it.lib ? `가린 ${r.flat}쪽은 그림으로 바꿔서 뒤에 있던 글자까지 지웠어요. 그 쪽의 글자는 선택하거나 검색할 수 없어요.` : '이 PDF는 쪽을 그림으로 바꿔 저장했어요. 글자를 선택하거나 검색할 수 없어요.'), it.lib && over && "'글자 고치기'로 덮은 원래 글자는 보이지 않지만 파일 안에 남아 있어요. 완전히 지우려면 가리기를 쓰세요."].filter(Boolean).join(' '); $('done').hidden = false; status('저장했어요');
      } catch (e) { console.error(e); made = null; status('저장하지 못했어요. 다시 해 주세요.'); }
      busy = false; tools();
    });
    $('get').addEventListener('click', () => { if (made) save(made.blob, made.name); });

    // ---- 단추와 자판 ----
    document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => { const t = b.dataset.tool; if (!it) return nudge(); if (t === 'sign') { choose('move'); $('signer').showModal(); sign.size(); } else if (t === 'image') $('pic').click(); else choose(t); }));
    $('undo').addEventListener('click', () => step(back, next)); $('redo').addEventListener('click', () => step(next, back));
    $('zoom-in').addEventListener('click', () => { zoom = Math.min(3, zoom * 1.25); lay(); }); $('zoom-out').addEventListener('click', () => { zoom = Math.max(.5, zoom / 1.25); lay(); });
    $('size').addEventListener('change', () => { const v = Number($('size').value); if (v >= 4 && v <= 200) restyle({ size: v }); });
    $('font').addEventListener('change', () => restyle({ font: $('font').value })); $('bold').addEventListener('click', () => restyle({ bold: !(find(sel) || style).bold }));
    $('clean').addEventListener('change', () => { const o = find(sel); if (o) { keep(); change(o.id, { clean: $('clean').checked }); sync(); } });
    $('p-del').addEventListener('click', () => sel && remove(sel));
    $('p-all').addEventListener('click', () => { const o = find(sel); if (!o) return; keep(); objs = [...objs, ...sheets.filter(s => s.n !== o.p).map(s => ({ ...o, id: ++id, p: s.n, x: Math.min(o.x, s.w - 8), y: Math.min(o.y, s.h - 8) }))]; sync(); status(`${sheets.length}쪽 모두에 넣었어요.`); });
    $('pic').addEventListener('change', async () => {
      const f = $('pic').files[0]; $('pic').value = ''; if (!f || !it) return;
      try { const b = await bitmap(f, kind(await head(f), f.name)), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = canvas(b.width * k, b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); place(c, Math.min(200, c.width * .75)); status(''); } catch (e) { status('사진을 열지 못했어요. 다른 사진으로 해 주세요.'); }
    });
    document.addEventListener('keydown', e => {
      if (!it || $('signer').open || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) { if (e.key === 'Escape' && document.activeElement?.closest?.('.ob')) document.activeElement.blur(); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? step(next, back) : step(back, next); }
      else if (sel && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); remove(sel); }
      else if (sel && e.key.startsWith('Arrow')) { e.preventDefault(); const d = e.shiftKey ? 10 : 1, o = find(sel); keep(); change(sel, { x: o.x + ({ ArrowLeft: -d, ArrowRight: d }[e.key] || 0), y: o.y + ({ ArrowUp: -d, ArrowDown: d }[e.key] || 0) }); sync(); }
      else if (e.key === 'Escape') { sel = 0; choose('move'); }
    });
    addEventListener('beforeunload', e => { if (!clean) e.preventDefault(); });
    // 아이폰이 글자를 넣을 때 화면을 확대하지 않게 한다
    if (/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) document.querySelector('meta[name=viewport]').content += ',maximum-scale=1';

    // ---- 서명 그리기 ----
    sign = (() => {
      const c = $('ink'), x = c.getContext('2d', { willReadFrequently: true }); let last = null, any = false;
      const size = () => { const r = c.getBoundingClientRect(); c.width = r.width * 3; c.height = r.height * 3; any = false; $('sign-ok').disabled = true; };
      const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 3, (e.clientY - r.top) * 3]; };
      const dot = (a, b) => { x.strokeStyle = '#111'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); };
      c.addEventListener('pointerdown', e => { e.preventDefault(); c.setPointerCapture(e.pointerId); last = pos(e); dot(last, [last[0] + .1, last[1]]); any = true; $('sign-ok').disabled = false; });
      c.addEventListener('pointermove', e => { if (!last) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pos(q); dot(last, p); last = p; } });
      ['pointerup', 'pointercancel'].forEach(t => c.addEventListener(t, () => { last = null; }));
      $('sign-clear').addEventListener('click', size); $('sign-no').addEventListener('click', () => $('signer').close());
      $('sign-ok').addEventListener('click', () => {
        if (!any) return; const d = x.getImageData(0, 0, c.width, c.height).data; let l = c.width, t = c.height, r = 0, b = 0;
        for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i]) { const px = n % c.width, py = n / c.width | 0; if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; if (py > b) b = py; }
        const o = canvas(r - l + 1, b - t + 1); o.getContext('2d').drawImage(c, -l, -t); $('signer').close(); place(o, 120);
      });
      return { size };
    })();
    tools();
  };
})(globalThis);
