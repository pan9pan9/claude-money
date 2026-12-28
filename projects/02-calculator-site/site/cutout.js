// 사진 배경 지우기의 화면. 지우는 셈은 cutout-worker.js, 다듬는 셈은 matte.js
(root => {
  const I = root.Papers.inside, { kind, size, unique, zip, safeName } = root.Papers, $ = id => document.getElementById(id);
  const MOST = 16.7e6, VIEW = 1600, LIMIT = 30;
  const act = c => { const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return x; };
  // 선을 마스크에 긋는다. 되살리기는 채우고 지우기는 뺀다. 점은 사진 크기에 대한 비율(0~1)
  function stroke(c, s, from = 0) {
    const x = act(c), k = c.width; x.save(); x.lineCap = x.lineJoin = 'round'; x.lineWidth = s.size * k; x.globalCompositeOperation = s.back ? 'source-over' : 'destination-out';
    x.beginPath(); const p = s.at.slice(Math.max(0, from - 1)); x.moveTo(p[0][0] * c.width, p[0][1] * c.height); for (const q of p.length > 1 ? p.slice(1) : p) x.lineTo(q[0] * c.width, q[1] * c.height + .01); x.stroke(); x.restore();
  }
  root.Cutout = () => {
    const items = [], calls = new Map(); let cur = null, worker, no = 0, busy = false, brush = '', live = null, wall = null, hand = null, frame = 0, scale = 1;
    const say = t => { $('status').textContent = t; };
    function ask(type, id, pic) {
      if (!worker) {
        worker = new Worker('/cutout-worker.js', { type: 'module' });
        worker.addEventListener('message', ({ data: d }) => {
          if (d.type === 'load') say(d.p < 100 ? `지우는 기능 받는 중 ${d.p}% (${d.mb}MB, 처음 한 번만)` : '지우는 기능 준비하는 중');
          else if (d.type === 'work') { const n = items.filter(i => i.state === 'wait').length; say('배경 지우는 중' + (n > 1 ? ` (${n}장 남음)` : '') + (d.slow ? '. 한 장에 10초 넘게 걸릴 수 있어요.' : '')); }
          else { const c = calls.get(d.no); calls.delete(d.no); d.type === 'done' ? c?.[0](d) : c?.[1](Error(d.why)); }
        });
        worker.addEventListener('error', () => { for (const c of calls.values()) c[1](Error('worker')); calls.clear(); worker = null; });
      }
      return new Promise((ok, bad) => { calls.set(++no, [ok, bad]); worker.postMessage({ type, id, no, pic }, [pic]); });
    }
    // 너무 큰 사진은 휴대폰이 그릴 수 있는 크기까지 줄인다
    async function read(it) {
      const b = await createImageBitmap(it.file, { imageOrientation: 'from-image' }).catch(() => I.bitmap(it.file, it.type)), k = Math.min(1, Math.sqrt(MOST / (b.width * b.height)));
      if (k === 1) return b; const c = I.canvas(b.width * k, b.height * k); act(c).drawImage(b, 0, 0, c.width, c.height); b.close(); it.less = true; const r = await createImageBitmap(c); I.free(c); return r;
    }
    // 모델이 준 마스크를 그 크기로 옮기고, 테두리를 다듬고, 손으로 그은 것을 얹는다
    const drawn = (it, w) => {
      const c = I.canvas(w, w * it.h / it.w), x = c.getContext('2d', { willReadFrequently: true }), long = Math.max(c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(it.mask, 0, 0, c.width, c.height); const d = Number($('thin').value) * .0005 * long, s = Number($('soft').value) * .0007 * long;
      if (d || s) { const p = x.getImageData(0, 0, c.width, c.height); root.Matte.trim(p.data, c.width, c.height, d, s); x.putImageData(p, 0, 0); } it.lines.forEach(q => stroke(c, q)); return c;
    };
    const look = () => ({ way: $('back').value, color: hand ? hand.value.back : '#ffffff' });
    function ground(x, w, h, o, it) {
      if (o.way === 'none') return;
      x.fillStyle = o.way === 'color' ? o.color : '#fff'; x.fillRect(0, 0, w, h);
      const under = o.way === 'photo' ? wall : o.way === 'blur' ? it.haze ||= haze(it) : null; if (under) { const k = Math.max(w / under.width, h / under.height); x.drawImage(under, (w - under.width * k) / 2, (h - under.height * k) / 2, under.width * k, under.height * k); }
    }
    // 마스크에 색을 채우고 배경 위에 얹는다
    function lay(rgb, mask) { const c = I.canvas(mask.width, mask.height), x = act(c); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; x.drawImage(rgb, 0, 0, c.width, c.height); return c; }
    // 원래 배경을 흐리게. 작은 그림에서 셈해 크게 늘린다
    function haze(it) {
      const k = 200 / Math.max(it.w, it.h), c = I.canvas(it.w * k, it.h * k), m = I.canvas(c.width, c.height), x = c.getContext('2d', { willReadFrequently: true }), y = m.getContext('2d', { willReadFrequently: true }); x.drawImage(it.view.rgb, 0, 0, c.width, c.height); y.drawImage(it.view.mask, 0, 0, c.width, c.height);
      const p = x.getImageData(0, 0, c.width, c.height), q = y.getImageData(0, 0, c.width, c.height).data; p.data.set(root.Matte.haze(p.data, Float32Array.from({ length: c.width * c.height }, (_, i) => q[i * 4 + 3] / 255), c.width, c.height, 7)); x.putImageData(p, 0, 0); return c;
    }
    // 저장할 네모(사진 크기에 대한 비율). 손으로 고친 곳까지 다시 잰다
    function fit(it) {
      if (it.fit) return it.fit; const how = $('form').value, mask = it.view.mask; if (how === 'all') return it.fit = { x: 0, y: 0, w: 1, h: 1 };
      const s = I.canvas(200, 200), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(mask, 0, 0, 200, 200); const d = x.getImageData(0, 0, 200, 200).data, a = new Float32Array(40000); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
      const b = root.Matte.place(root.Matte.bounds(a, 200, 200, .3), it.w, it.h, how); return it.fit = { x: b.x / it.w, y: b.y / it.h, w: b.w / it.w, h: b.h / it.h };
    }
    // 배경, 그림자, 남긴 것을 차례로 얹은 완성된 그림. 폰이 못 그릴 만큼 커지면 줄인다
    function compose(it, rgb, mask) {
      const f = fit(it), W = mask.width, H = mask.height, k = Math.min(1, Math.sqrt(MOST / (f.w * W * f.h * H))), r = I.canvas(f.w * W * k, f.h * H * k), x = act(r), c = lay(rgb, mask); ground(x, r.width, r.height, look(), it);
      if ($('shade').checked) { const n = Math.max(r.width, r.height); x.shadowColor = 'rgba(20,24,32,.4)'; x.shadowBlur = n * .035; x.shadowOffsetY = n * .016; } x.drawImage(c, -f.x * W * k, -f.y * H * k, W * k, H * k); I.free(c); return r;
    }
    const reset = it => { it.fit = it.haze = null; };
    function paint() {
      frame = 0; if (!cur || !cur.view) return;
      const v = $('view'), x = act(v), m = cur.view.mask, was = $('was').getAttribute('aria-pressed') === 'true', size = (w, h) => { if (v.width !== w || v.height !== h) { v.width = w; v.height = h; if (scale > 1) grow(scale); } x.clearRect(0, 0, w, h); };
      if (was) { size(m.width, m.height); x.drawImage(cur.view.rgb, 0, 0, v.width, v.height); return; }
      if (!brush) { const r = compose(cur, cur.view.rgb, m); size(r.width, r.height); x.drawImage(r, 0, 0); I.free(r); return; }
      size(m.width, m.height); ground(x, v.width, v.height, look(), cur); x.globalAlpha = .28; x.drawImage(cur.view.rgb, 0, 0, v.width, v.height); x.globalAlpha = 1; // 되살릴 곳이 보이게 원본을 옅게 깐다
      const c = lay(cur.view.rgb, m); x.drawImage(c, 0, 0); I.free(c);
    }
    function info() { if (!cur?.view) return; const f = fit(cur), k = Math.min(1, Math.sqrt(MOST / (f.w * cur.w * f.h * cur.h))); $('info').textContent = `${Math.round(cur.w * f.w * k)} × ${Math.round(cur.h * f.h * k)}픽셀로 저장${cur.less ? ' (너무 커서 줄였어요)' : ''}`; }
    const soon = () => { frame ||= requestAnimationFrame(paint); };
    function strip() {
      $('strip').hidden = items.length < 2;
      $('strip').replaceChildren(...items.map(it => { const b = I.el('button', 'cut-pic'); b.type = 'button'; b.title = it.name; b.setAttribute('aria-label', it.name + (it.state === 'bad' ? ' (못 지움)' : '')); b.setAttribute('aria-pressed', it === cur); if (it.thumb) b.append(it.thumb); b.classList.toggle('is-wait', it.state === 'wait'); b.addEventListener('click', () => show(it)); return b; }));
      const ok = items.filter(i => i.state === 'ok'); $('all').hidden = ok.length < 2; $('all').lastChild.textContent = `${ok.length}장 모두 저장 (ZIP)`; $('all').disabled = busy;
      $('get').disabled = busy || cur?.state !== 'ok'; $('del').disabled = busy; $('undo').disabled = !cur?.lines.length; $('stage').hidden = !cur; $('tools').hidden = cur?.state !== 'ok';
    }
    function thumb(it) { const w = it.w > it.h ? 112 : 112 * it.w / it.h, c = I.canvas(w, w * it.h / it.w), m = drawn(it, c.width); const p = lay(it.view ? it.view.rgb : it.rgb, m); act(c).drawImage(p, 0, 0); I.free(m); I.free(p); it.thumb = c; }
    // 보고 있는 사진만 큰 그림을 들고 있는다
    async function open(it) {
      const r = await ask('make', it.id, await read(it)); it.w = r.rgb.width; it.h = r.rgb.height; it.rgb = r.rgb; it.mask = r.mask;
      const k = Math.min(1, VIEW / Math.max(it.w, it.h)), c = I.canvas(it.w * k, it.h * k); act(c).drawImage(it.rgb, 0, 0, c.width, c.height); it.view = { rgb: c, mask: drawn(it, c.width) }; reset(it);
    }
    const shut = it => { if (!it) return; it.rgb?.close(); it.mask?.close(); if (it.view) { I.free(it.view.rgb); I.free(it.view.mask); } it.rgb = it.mask = it.view = null; };
    async function show(it) {
      if (busy || !it || it === cur && it.view) return; const old = cur; cur = it; if (old !== it) shut(old); strip(); $('info').textContent = it.name;
      if (it.state !== 'ok') { $('view').width = $('view').width; if (it.state === 'bad') say(it.why); return; }
      say(''); if (!it.view) { busy = true; try { await open(it); } catch (e) { say('사진을 다시 열지 못했어요.'); } busy = false; }
      info(); paint(); strip();
    }
    async function work() {
      if (busy) return; busy = true; strip();
      for (let it; (it = items.find(i => i.state === 'wait'));) {
        try {
          if (cur !== it) { shut(cur); cur = it; } $('info').textContent = it.name;
          const pic = await read(it), v = $('view'), k = Math.min(1, VIEW / Math.max(pic.width, pic.height)); v.width = pic.width * k; v.height = pic.height * k; act(v).drawImage(pic, 0, 0, v.width, v.height); strip(); $('stage').classList.add('is-busy');
          if (!worker) say('지우는 기능 준비하는 중');
          const r = await ask('find', it.id, pic); if (r.empty) throw new I.Say('남길 것을 찾지 못했어요. 사람이나 물건이 또렷한 사진으로 해 주세요.');
          await open(it); it.state = 'ok'; thumb(it); info(); paint();
        } catch (e) { it.state = 'bad'; it.why = e instanceof I.Say ? e.message : /model|fetch|import/i.test(e.message) ? '지우는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.' : '이 사진은 지우지 못했어요. 다른 사진으로 해 주세요.'; if (items.length > 1) $('errs').append(I.banner(it.name + ': ' + it.why)); }
        $('stage').classList.remove('is-busy');
      }
      busy = false; say(cur?.state === 'bad' ? cur.why : ''); strip();
    }
    I.drop(async files => {
      $('errs').replaceChildren(); const bad = t => $('errs').append(I.banner(t)); let first = null;
      for (const f of files) {
        if (items.length >= LIMIT) { bad(`한 번에 ${LIMIT}장까지 넣을 수 있어요.`); break; }
        const type = kind(await I.head(f), f.name); if (type !== 'image' && type !== 'heic') { bad(f.name + ': 사진 파일만 넣을 수 있어요.'); continue; }
        const it = { id: ++no, file: f, type, name: f.name, state: 'wait', lines: [] }; items.push(it); first ||= it;
      }
      if (first) work();
    });
    // ---- 손으로 고치기 ----
    const v = $('view'), spot = e => { const r = v.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const width = () => Number($('fat').value) / 100 * .22 / scale;
    // 손가락 하나는 붓, 둘은 옮기기와 키우기
    const touch = new Map(), box = document.querySelector('.cut-scroll'); let two = null;
    const gap = () => { const [a, b] = [...touch.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    v.addEventListener('pointerdown', e => {
      if (!brush || !cur?.view || e.button) return; touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); v.setPointerCapture(e.pointerId);
      if (touch.size === 2) { end(true); two = gap(); return; } if (touch.size > 2) return;
      live = { back: brush === 'back', size: width(), at: [spot(e)] }; cur.lines.push(live); stroke(cur.view.mask, live); soon();
    });
    v.addEventListener('pointermove', e => {
      const ring = $('ring'), r = v.getBoundingClientRect(), box = $('stage').getBoundingClientRect(); if (brush && e.pointerType === 'mouse') { const d = width() * r.width; ring.hidden = false; ring.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - box.left}px;top:${e.clientY - box.top}px`; }
      if (touch.has(e.pointerId)) touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (two && touch.size === 2) { const g = gap(); grow(scale * g.d / two.d, g.x, g.y); box.scrollLeft -= g.x - two.x; box.scrollTop -= g.y - two.y; two = g; return; }
      if (!live || !e.isPrimary) return; const n = live.at.length; for (const q of e.getCoalescedEvents?.() || [e]) live.at.push(spot(q)); if (live.at.length === n) live.at.push(spot(e)); stroke(cur.view.mask, live, n); soon();
    });
    // 두 손가락으로 화면을 키우기 시작하면 그은 것을 무른다
    const end = drop => { if (!live) return; live = null; if (drop) undo(); else { reset(cur); thumb(cur); info(); paint(); strip(); } };
    const off = drop => e => { touch.delete(e.pointerId); if (two) { if (!touch.size) two = null; return; } end(drop); }; v.addEventListener('pointerup', off()); v.addEventListener('pointercancel', off(true)); v.addEventListener('pointerleave', () => { $('ring').hidden = true; });
    function undo() { if (!cur?.lines.length) return; cur.lines.pop(); redo(); strip(); }
    // 테두리나 선이 바뀌면 보이는 마스크를 다시 만든다
    function redo() { I.free(cur.view.mask); cur.view.mask = drawn(cur, cur.view.rgb.width); reset(cur); thumb(cur); info(); paint(); }
    $('undo').addEventListener('click', undo);
    addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && cur?.lines.length) { e.preventDefault(); undo(); } });
    $('hand').addEventListener('input', () => { brush = $('hand').value; v.classList.toggle('is-brush', !!brush); $('fat-box').hidden = !brush; $('ring').hidden = true; if (brush) $('was').setAttribute('aria-pressed', 'false'); paint(); });
    $('was').addEventListener('click', () => { $('was').setAttribute('aria-pressed', $('was').getAttribute('aria-pressed') !== 'true'); paint(); });
    // 누른 자리(없으면 가운데)가 그대로 있게 키운다
    function grow(k, cx, cy) {
      const r = box.getBoundingClientRect(), a = v.getBoundingClientRect(), px = cx ?? r.left + r.width / 2, py = cy ?? r.top + r.height / 2, fx = (px - a.left) / a.width, fy = (py - a.top) / a.height; scale = Math.min(8, Math.max(1, k)); if (scale < 1.02) scale = 1;
      v.classList.remove('is-big'); v.style.width = ''; if (scale > 1) { const w = v.clientWidth; v.classList.add('is-big'); v.style.width = w * scale + 'px'; const b = v.getBoundingClientRect(); box.scrollLeft += b.left + fx * b.width - px; box.scrollTop += b.top + fy * b.height - py; }
      const z = $('zoom'); if (Number(z.value) !== scale) z.value = scale;
    }
    $('zoom').addEventListener('input', () => grow(Number($('zoom').value)));
    box.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); grow(scale * Math.exp(-e.deltaY / 200), e.clientX, e.clientY); }, { passive: false });
    let slow = 0; ['thin', 'soft'].forEach(id => $(id).addEventListener('input', () => { items.forEach(reset); clearTimeout(slow); slow = setTimeout(() => { if (cur?.view && !busy) redo(); }, 40); }));
    $('del').addEventListener('click', () => { const i = items.indexOf(cur); if (busy || i < 0) return; worker?.postMessage({ type: 'drop', id: cur.id }); shut(cur); items.splice(i, 1); cur = null; say(''); $('info').textContent = ''; const next = items[Math.min(i, items.length - 1)]; next ? show(next) : strip(); });
    // ---- 배경 ----
    hand = root.Color.mount($('colors'), { value: { back: '#4a90d9' }, sets: { back: { '#ffffff': '흰색', '#f2f4f6': '밝은 회색', '#dbe7f3': '연한 하늘', '#4a90d9': '파랑', '#f7d9d9': '연한 분홍', '#f6e7c8': '크림', '#cfe8d5': '연한 초록', '#191f28': '검정' } }, change: soon, source: () => $('view') });
    function ways() { const w = $('back').value; $('colors').hidden = w !== 'color'; $('wall-box').hidden = w !== 'photo'; $('kind').textContent = w === 'none' ? 'PNG로 저장' : 'JPG로 저장'; $('form-say').textContent = $('form').value === 'id' ? '여권에는 쓸 수 없어요. 배경을 고친 사진은 받지 않아요.' : ''; paint(); }
    $('back').addEventListener('input', ways); $('form').addEventListener('input', () => { items.forEach(it => { it.fit = null; }); ways(); info(); }); $('shade').addEventListener('change', () => paint());
    $('wall').addEventListener('change', async () => { const f = $('wall').files[0]; $('wall').value = ''; if (!f) return; try { const b = await I.bitmap(f, kind(await I.head(f), f.name)); wall?.close(); wall = b; $('wall-name').textContent = f.name; paint(); } catch (e) { say('배경 사진을 열지 못했어요.'); } });
    // ---- 저장 ----
    async function out(it) {
      const o = look(), m = drawn(it, it.w), r = compose(it, it.rgb, m), png = o.way === 'none'; I.free(m);
      const b = await I.encode(r, png ? 'image/png' : 'image/jpeg', .94), res = { blob: b, w: r.width, h: r.height, ext: png ? '.png' : '.jpg' }; I.free(r); return res;
    }
    const called = it => safeName(it.name.replace(/\.[^.]+$/, ''), '사진') + '_배경지움';
    $('get').addEventListener('click', async () => {
      if (!cur?.view || busy) return; busy = true; strip();
      try { const r = await out(cur); I.save(r.blob, called(cur) + r.ext); say(`저장했어요. ${r.w} × ${r.h}픽셀 · ${size(r.blob.size)}`); } catch (e) { say('저장하지 못했어요. 다시 해 주세요.'); }
      busy = false; strip();
    });
    $('all').addEventListener('click', async () => {
      if (busy) return; busy = true; strip(); const ok = items.filter(i => i.state === 'ok'), files = [], name = unique(), keep = cur;
      try {
        for (const [n, it] of ok.entries()) { say(`저장하는 중 (${n + 1}/${ok.length})`); if (it !== keep) await open(it); const r = await out(it); if (it !== keep) shut(it); files.push({ name: name(called(it), r.ext), bytes: new Uint8Array(await r.blob.arrayBuffer()) }); }
        const z = new Blob(zip(files), { type: 'application/zip' }); I.save(z, '배경지움.zip'); say(`${ok.length}장을 저장했어요. ${size(z.size)}`);
      } catch (e) { say('저장하지 못했어요. 다시 해 주세요.'); }
      busy = false; strip();
    });
    ways(); strip();
    root.CutoutUI = { items, get cur() { return cur; }, get busy() { return busy; } };
  };
})(globalThis);
