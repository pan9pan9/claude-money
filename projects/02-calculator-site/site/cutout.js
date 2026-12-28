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
    const items = [], calls = new Map(); let cur = null, worker, no = 0, busy = false, brush = '', live = null, wall = null, hand = null, frame = 0;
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
    const drawn = (it, w) => { const c = I.canvas(w, w * it.h / it.w); act(c).drawImage(it.mask, 0, 0, c.width, c.height); it.lines.forEach(s => stroke(c, s)); return c; };
    const look = () => ({ way: $('back').value, color: hand ? hand.value.back : '#ffffff' });
    function ground(x, w, h, o) {
      if (o.way === 'none') return;
      x.fillStyle = o.way === 'color' ? o.color : '#fff'; x.fillRect(0, 0, w, h);
      if (o.way === 'photo' && wall) { const k = Math.max(w / wall.width, h / wall.height); x.drawImage(wall, (w - wall.width * k) / 2, (h - wall.height * k) / 2, wall.width * k, wall.height * k); }
    }
    // 마스크에 색을 채우고 배경 위에 얹는다
    function lay(rgb, mask) { const c = I.canvas(mask.width, mask.height), x = act(c); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; x.drawImage(rgb, 0, 0, c.width, c.height); return c; }
    // 남긴 것에 맞춘 네모. 손으로 고친 곳까지 다시 잰다
    function frameOf(mask) {
      const s = I.canvas(200, 200), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(mask, 0, 0, 200, 200); const d = x.getImageData(0, 0, 200, 200).data, a = new Float32Array(40000); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
      const b = root.Matte.bounds(a, 200, 200, .3); return b ? root.Matte.grow(b, .02) : { x: 0, y: 0, w: 1, h: 1 };
    }
    function paint() {
      frame = 0; if (!cur || !cur.view) return;
      const v = $('view'), x = act(v), m = cur.view.mask; if (v.width !== m.width || v.height !== m.height) { v.width = m.width; v.height = m.height; }
      x.clearRect(0, 0, v.width, v.height); const o = look();
      if ($('was').getAttribute('aria-pressed') === 'true') { x.drawImage(cur.view.rgb, 0, 0, v.width, v.height); return; }
      ground(x, v.width, v.height, o);
      if (brush) { x.globalAlpha = .28; x.drawImage(cur.view.rgb, 0, 0, v.width, v.height); x.globalAlpha = 1; } // 되살릴 곳이 보이게 원본을 옅게 깐다
      const c = lay(cur.view.rgb, m); x.drawImage(c, 0, 0); I.free(c);
      if ($('trim').checked && !brush) { const f = cur.fit ||= frameOf(m), W = v.width, H = v.height; x.fillStyle = 'rgba(25,31,40,.45)'; const l = f.x * W, t = f.y * H, r = l + f.w * W, b = t + f.h * H; x.fillRect(0, 0, W, t); x.fillRect(0, b, W, H - b); x.fillRect(0, t, l, b - t); x.fillRect(r, t, W - r, b - t); }
    }
    function info() { if (!cur?.view) return; const f = $('trim').checked ? cur.fit ||= frameOf(cur.view.mask) : { w: 1, h: 1 }; $('info').textContent = `${Math.round(cur.w * f.w)} × ${Math.round(cur.h * f.h)}픽셀로 저장${cur.less ? ' (너무 커서 줄였어요)' : ''}`; }
    const soon = () => { frame ||= requestAnimationFrame(paint); };
    function strip() {
      $('strip').hidden = items.length < 2;
      $('strip').replaceChildren(...items.map(it => { const b = I.el('button', 'cut-pic'); b.type = 'button'; b.title = it.name; b.setAttribute('aria-label', it.name + (it.state === 'bad' ? ' (못 지움)' : '')); b.setAttribute('aria-pressed', it === cur); if (it.thumb) b.append(it.thumb); b.classList.toggle('is-wait', it.state === 'wait'); b.addEventListener('click', () => show(it)); return b; }));
      const ok = items.filter(i => i.state === 'ok'); $('all').hidden = ok.length < 2; $('all').lastChild.textContent = `${ok.length}장 모두 저장 (ZIP)`; $('all').disabled = busy;
      $('get').disabled = busy || cur?.state !== 'ok'; $('undo').disabled = !cur?.lines.length; $('stage').hidden = !cur; $('tools').hidden = cur?.state !== 'ok';
    }
    function thumb(it) { const w = it.w > it.h ? 112 : 112 * it.w / it.h, c = I.canvas(w, w * it.h / it.w), m = drawn(it, c.width); const p = lay(it.view ? it.view.rgb : it.rgb, m); act(c).drawImage(p, 0, 0); I.free(m); I.free(p); it.thumb = c; }
    // 보고 있는 사진만 큰 그림을 들고 있는다
    async function open(it) {
      const r = await ask('make', it.id, await read(it)); it.w = r.rgb.width; it.h = r.rgb.height; it.rgb = r.rgb; it.mask = r.mask;
      const k = Math.min(1, VIEW / Math.max(it.w, it.h)), c = I.canvas(it.w * k, it.h * k); act(c).drawImage(it.rgb, 0, 0, c.width, c.height); it.view = { rgb: c, mask: drawn(it, c.width) };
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
    const width = () => Number($('fat').value) / 100 * .22 / (Number($('zoom').value) || 1);
    v.addEventListener('pointerdown', e => { if (!brush || !cur?.view || !e.isPrimary) return; live = { back: brush === 'back', size: width(), at: [spot(e)] }; cur.lines.push(live); v.setPointerCapture(e.pointerId); stroke(cur.view.mask, live); soon(); });
    v.addEventListener('pointermove', e => {
      const ring = $('ring'), r = v.getBoundingClientRect(), box = $('stage').getBoundingClientRect(); if (brush && e.pointerType === 'mouse') { const d = width() * r.width; ring.hidden = false; ring.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - box.left}px;top:${e.clientY - box.top}px`; }
      if (!live || !e.isPrimary) return; const n = live.at.length; for (const q of e.getCoalescedEvents?.() || [e]) live.at.push(spot(q)); if (live.at.length === n) live.at.push(spot(e)); stroke(cur.view.mask, live, n); soon();
    });
    // 두 손가락으로 화면을 키우기 시작하면 그은 것을 무른다
    const end = drop => { if (!live) return; live = null; if (drop) undo(); else { cur.fit = null; thumb(cur); info(); paint(); strip(); } };
    v.addEventListener('pointerup', () => end()); v.addEventListener('pointercancel', () => end(true)); v.addEventListener('pointerleave', () => { $('ring').hidden = true; });
    function undo() { if (!cur?.lines.length) return; cur.lines.pop(); I.free(cur.view.mask); cur.view.mask = drawn(cur, cur.view.rgb.width); cur.fit = null; thumb(cur); info(); paint(); strip(); }
    $('undo').addEventListener('click', undo);
    addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && cur?.lines.length) { e.preventDefault(); undo(); } });
    $('hand').addEventListener('input', () => { brush = $('hand').value; v.classList.toggle('is-brush', !!brush); $('fat-box').hidden = !brush; $('ring').hidden = true; if (brush) $('was').setAttribute('aria-pressed', 'false'); paint(); });
    $('was').addEventListener('click', () => { $('was').setAttribute('aria-pressed', $('was').getAttribute('aria-pressed') !== 'true'); paint(); });
    $('zoom').addEventListener('input', () => { v.style.width = $('zoom').value === '1' ? '' : $('zoom').value * 100 + '%'; v.classList.toggle('is-big', $('zoom').value !== '1'); });
    // ---- 배경 ----
    hand = root.Color.mount($('colors'), { value: { back: '#4a90d9' }, sets: { back: { '#ffffff': '흰색', '#f2f4f6': '밝은 회색', '#dbe7f3': '연한 하늘', '#4a90d9': '파랑', '#f7d9d9': '연한 분홍', '#f6e7c8': '크림', '#cfe8d5': '연한 초록', '#191f28': '검정' } }, change: soon, source: () => $('view') });
    function ways() { const w = $('back').value; $('colors').hidden = w !== 'color'; $('wall-box').hidden = w !== 'photo'; $('kind').textContent = w === 'none' ? 'PNG로 저장' : 'JPG로 저장'; paint(); }
    $('back').addEventListener('input', ways); $('trim').addEventListener('change', () => { info(); paint(); });
    $('wall').addEventListener('change', async () => { const f = $('wall').files[0]; $('wall').value = ''; if (!f) return; try { const b = await I.bitmap(f, kind(await I.head(f), f.name)); wall?.close(); wall = b; $('wall-name').textContent = f.name; paint(); } catch (e) { say('배경 사진을 열지 못했어요.'); } });
    // ---- 저장 ----
    async function out(it) {
      const o = look(), m = drawn(it, it.w), c = lay(it.rgb, m), f = $('trim').checked ? frameOf(m) : { x: 0, y: 0, w: 1, h: 1 }; I.free(m);
      const X = Math.round(f.x * it.w), Y = Math.round(f.y * it.h), W = Math.max(1, Math.round(f.w * it.w)), H = Math.max(1, Math.round(f.h * it.h)), r = I.canvas(W, H), x = act(r); ground(x, W, H, o); x.drawImage(c, -X, -Y); I.free(c);
      const b = await I.encode(r, o.way === 'none' ? 'image/png' : 'image/jpeg', .94), res = { blob: b, w: W, h: H, ext: o.way === 'none' ? '.png' : '.jpg' }; I.free(r); return res;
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
