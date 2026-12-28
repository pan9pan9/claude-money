// 색상코드 화면. 왼쪽(사진, 색판, 색상표)에서 고르면 모두 '지금 고른 색' 하나로 모이고, 아래가 그 색을 따라 바뀐다. 사진은 이 기기 안에서만 읽는다
(root => {
  const M = root.ColorCode, C = root.Color, $ = id => document.getElementById(id);
  const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const up = h => h.toUpperCase(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { }
    const t = el('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = 0; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); return ok;
  }
  function told(where, ok, was, done = '복사했어요') { where.dataset.was ??= was ?? where.textContent; where.textContent = ok ? done : '복사 안 됨'; clearTimeout(where._t); where._t = setTimeout(() => { where.textContent = where.dataset.was; }, 1300); }

  function start() {
    let now = M.near('#4fbade').hex, base = now, hsv = M.toHsv(M.rgb(now)), kept = [], other = '#ffffff', way = 'ink', pic = null, typing = null, drawn = '';

    // ---- 색 조각 하나. 누르면 고르고 HEX가 복사된다 ----
    function tile(h, name, keep, extra = '') {
      const b = el('button', 'clr-tile'), i = el('i'), t = el('span', 'clr-code', up(h)); b.type = 'button'; b.dataset.hex = h; i.style.background = h; b.append(i);
      if (name) b.append(el('strong', '', name)); b.append(t); if (extra) b.append(el('small', '', extra));
      b.setAttribute('aria-label', `${name ? name + ' ' : ''}${up(h)}${extra ? ' ' + extra : ''} 고르고 복사하기`); b.setAttribute('aria-pressed', h === now);
      b.addEventListener('click', async () => { set(h, { keep, done: true }); const ok = await copy(up(h)); told(t, ok, up(h)); say(ok ? `${up(h)}를 복사했어요` : '복사하지 못했어요'); });
      return b;
    }
    const css = () => $('clr-css').checked, say = t => { $('clr-say').textContent = t; };
    const tiles = (box, list) => box.replaceChildren(...list);

    // ---- 지금 고른 색 하나를 바꾸면 모든 곳이 따라온다. keep이면 아래의 밝기·어울리는 색은 그대로 둔다 ----
    function set(h, { keep = false, done = false, from = null } = {}) {
      now = h; if (!keep) base = h; const v = M.toHsv(M.rgb(h)); if (from !== 'pad') hsv = [v[1] && v[2] ? v[0] : hsv[0], v[2] ? v[1] : hsv[1], v[2]];
      const near = M.near(h), dark = C.contrast(h, '#ffffff') >= C.contrast(h, '#000000');
      const sw = $('clr-now'); sw.style.background = h; sw.style.color = dark ? 'white' : 'black';
      $('clr-name').textContent = near.same ? near.name : near.name + '에 가까운 색'; $('clr-hex').textContent = up(h);
      document.querySelectorAll('[data-code]').forEach(i => { if (i !== typing) { i.value = M.write(i.dataset.code, h, css()); i.removeAttribute('aria-invalid'); } });
      $('peek').querySelector('i').style.background = h; $('peek').querySelector('strong').textContent = up(h);
      const has = kept.includes(h); $('clr-keep').lastElementChild.textContent = has ? '모은 색에서 빼기' : '색 모으기'; $('clr-keep').querySelector('path').setAttribute('d', has ? 'M5 12h14' : 'M12 5v14M5 12h14');
      pad(); if (done) { later(); link(); }
      else if (!set.wait) set.wait = requestAnimationFrame(() => { set.wait = 0; later(); });
    }
    function later() {
      if (drawn !== base) {
        drawn = base; tiles($('clr-ramp'), M.ramp(base).map(h => tile(h, '', true)));
        const m = M.match(base); $('clr-match').hidden = !m.length; $('clr-plain').hidden = !!m.length;
        $('clr-match').replaceChildren(...m.map(g => { const d = el('div', 'clr-set'), r = el('div', 'clr-row'); d.append(el('h3', '', g.name)); r.append(...g.list.map(h => tile(h, '', true))); d.append(r); return d; }));
      }
      document.querySelectorAll('.clr-tile').forEach(b => b.setAttribute('aria-pressed', b.dataset.hex === now)); read();
    }

    // ---- 코드 여섯 줄. 어느 칸에 써도 나머지가 바뀐다 ----
    const EX = { hex: '#FF6347', rgb: '255, 99, 71', hsl: '9, 100%, 64%', hsv: '9, 72%, 100%', cmyk: '0, 61, 72, 0', oklch: '70% 0.19 33' };
    document.querySelectorAll('[data-code]').forEach(i => {
      const k = i.dataset.code, hint = $('clr-bad');
      const go = () => M.read(i.value, k) || M.named(i.value);
      i.addEventListener('input', e => { e.stopPropagation(); typing = i; const h = go(); i.removeAttribute('aria-invalid'); hint.textContent = ''; if (h) set(h); });
      i.addEventListener('change', () => { const h = go(); if (h) { typing = null; set(h, { done: true }); } else if (i.value.trim()) { i.setAttribute('aria-invalid', 'true'); hint.textContent = `${k.toUpperCase()} 칸을 읽지 못했어요. ${EX[k]}처럼 써 주세요.`; } });
      i.addEventListener('blur', () => { typing = null; if (!i.getAttribute('aria-invalid')) i.value = M.write(k, now, css()); });
      i.addEventListener('focus', () => i.select()); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
    });
    $('clr-css').addEventListener('change', e => { e.stopPropagation(); set(now, { keep: true }); });
    document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => { const t = M.write(b.dataset.copy, now, css()), ok = await copy(t); told(b.lastElementChild || b, ok, undefined, b.lastElementChild ? '복사했어요' : '복사됨'); say(ok ? `${t} 복사했어요` : '복사하지 못했어요'); }));

    // ---- 왼쪽 세 갈래 ----
    function tab(k) { document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === k)); ['photo', 'pad', 'table'].forEach(t => { $('clr-' + t).hidden = t !== k; }); $('clr-eye').hidden = !root.EyeDropper || k === 'table'; if (k === 'photo') fitPic(); if (k === 'pad') pad(); tone(); }
    // 남색 단추는 하나만: 사진을 아직 안 넣은 화면에서는 '파일 찾기'가 남색이다
    const tone = () => { const quiet = !$('clr-photo').hidden && !pic, b = $('clr-copy'); b.classList.toggle('ds-button--primary', !quiet); b.classList.toggle('ds-button--secondary', quiet); $('peek').hidden = quiet; };
    document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => tab(b.dataset.tab)));
    $('clr-eye').addEventListener('click', async () => { const h = await C.pick(); if (h) set(M.read(h) || now, { done: true }); });

    // ---- 색판 ----
    const area = $('clr-area'), hue = $('clr-hue');
    function pad() { if ($('clr-pad').hidden) return; const [h, s, v] = hsv; area.style.setProperty('--h', `hsl(${h} 100% 50%)`); area.style.setProperty('--x', s * 100 + '%'); area.style.setProperty('--y', (1 - v) * 100 + '%'); area.style.setProperty('--c', now); if (document.activeElement !== hue) hue.value = h; hue.style.setProperty('--h', `hsl(${h} 100% 50%)`); area.setAttribute('aria-valuenow', Math.round(s * 100)); area.setAttribute('aria-valuetext', `진하기 ${Math.round(s * 100)}%, 밝기 ${Math.round(v * 100)}%`); }
    const byPad = done => set(M.hex(...M.fromHsv(hsv)), { from: 'pad', done });
    const at = e => { const r = area.getBoundingClientRect(); hsv = [hsv[0], clamp((e.clientX - r.left) / r.width, 0, 1), 1 - clamp((e.clientY - r.top) / r.height, 0, 1)]; byPad(); };
    area.addEventListener('pointerdown', e => { e.preventDefault(); area.focus({ preventScroll: true }); area.setPointerCapture(e.pointerId); at(e); });
    area.addEventListener('pointermove', e => { if (area.hasPointerCapture(e.pointerId)) at(e); });
    ['pointerup', 'pointercancel'].forEach(t => area.addEventListener(t, () => byPad(true)));
    area.addEventListener('keydown', e => { const d = { ArrowLeft: [-.01, 0], ArrowRight: [.01, 0], ArrowUp: [0, .01], ArrowDown: [0, -.01] }[e.key]; if (!d) return; e.preventDefault(); const k = e.shiftKey ? 10 : 1; hsv = [hsv[0], clamp(hsv[1] + d[0] * k, 0, 1), clamp(hsv[2] + d[1] * k, 0, 1)]; byPad(true); });
    hue.addEventListener('input', e => { e.stopPropagation(); hsv = [Number(hue.value) % 360, hsv[1], hsv[2]]; byPad(); }); hue.addEventListener('change', () => byPad(true));

    // ---- 색상표 ----
    let group = 'often';
    function table() {
      const q = $('clr-find').value.trim(), box = $('clr-list'), hit = q ? M.find(q) : null, typed = q && M.read(q); document.querySelectorAll('[data-group]').forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.group === group));
      const part = (title, list) => { if (!list.length) return []; const g = el('div', 'clr-grid'); g.append(...list.map(b => tile(b.hex, b.name, false))); g.querySelectorAll('.clr-tile').forEach((t, i) => { t.title = list[i].more; }); return title ? [el('h3', '', title), g] : [g]; };
      if (q && !hit.length) { box.replaceChildren(...(typed ? part('', [{ hex: typed, name: M.near(typed).same ? M.near(typed).name : '쓴 색', more: '' }]) : [el('p', 'clr-none', `'${q}'이라는 이름은 없어요. 다른 말로 찾거나 '직접 고르기'에서 골라 보세요.`)])); return; }
      const list = q ? hit : group === 'often' ? M.OFTEN.map(n => M.all().find(b => b.more === n || b.from === 'ks' && b.name === n)) : M.all().filter(b => b.group === group);
      box.replaceChildren(...(group === 'often' && !q ? part('', list) : [...part('한국 표준색 이름', list.filter(b => b.from === 'ks')), ...part('웹에서 쓰는 이름', list.filter(b => b.from === 'web'))]));
    }
    $('clr-find').addEventListener('input', e => { e.stopPropagation(); table(); }); document.querySelectorAll('[data-group]').forEach(b => b.addEventListener('click', () => { $('clr-find').value = ''; group = b.dataset.group; table(); }));

    // ---- 사진 ----
    const I = root.Papers.inside, view = $('clr-pic'), stage = $('clr-stage'), glass = $('clr-glass'), spot = $('clr-spot'); let x2 = null, pt = null, k = 1, turn = 0;
    const err = t => { $('clr-err').textContent = t; };
    async function open(file) {
      const no = ++turn; err(''); say('사진 여는 중'); tab('photo');
      try {
        const type = I.kind(await I.head(file), file.name), b = await I.bitmap(file, type); if (no !== turn) return b.close();
        // 아이폰은 1,670만 점이 넘는 그림판을 못 만든다
        const z = Math.min(1, Math.sqrt(16e6 / (b.width * b.height)), 8000 / Math.max(b.width, b.height)); view.width = Math.max(1, Math.round(b.width * z)); view.height = Math.max(1, Math.round(b.height * z));
        x2 = view.getContext('2d', { willReadFrequently: true }); x2.imageSmoothingQuality = 'high'; x2.drawImage(b, 0, 0, view.width, view.height); b.close();
        // 주된 색은 점을 섞지 않고 띄엄띄엄 읽어서 진짜 있는 색으로 찾는다
        const s = Math.min(1, 240 / Math.max(view.width, view.height)), small = el('canvas'); small.width = Math.max(1, Math.round(view.width * s)); small.height = Math.max(1, Math.round(view.height * s)); const c = small.getContext('2d', { willReadFrequently: true }); c.imageSmoothingEnabled = false; c.drawImage(view, 0, 0, small.width, small.height);
        const list = M.main(c.getImageData(0, 0, small.width, small.height).data); pic = file; pt = null; spot.hidden = true;
        stage.hidden = false; $('clr-tip').hidden = false; $('clr-wide').hidden = false; $('clr-main').hidden = !list.length; $('clr').querySelector('.clr-top').classList.add('is-on');
        tiles($('clr-mains'), list.map(m => tile(m.hex, '', false, (m.share < .01 ? (m.share * 100).toFixed(1) : Math.round(m.share * 100)) + '%'))); fitPic(); tone();
        if (list.length) set(list[0].hex, { done: true }); say(list.length ? `주된 색 ${list.length}가지를 찾았어요` : '모두 투명한 그림이에요');
      } catch (e) { if (no !== turn) return; say(''); err('이 파일은 사진으로 열지 못했어요. JPG, PNG, WEBP, HEIC 사진을 넣어 주세요.'); }
    }
    function fitPic() { if (!x2 || stage.hidden) return; const w = stage.clientWidth, h = Math.min(innerHeight * .6, 520); if (!w) return; k = Math.min(w / view.width, h / view.height, 8); view.style.width = view.width * k + 'px'; view.style.height = view.height * k + 'px'; view.classList.toggle('is-dots', k > 2); mark(); }
    new ResizeObserver(fitPic).observe(stage);
    function mark() { spot.hidden = !pt; if (pt) { spot.style.left = view.offsetLeft + (pt[0] + .5) * k + 'px'; spot.style.top = view.offsetTop + (pt[1] + .5) * k + 'px'; } }
    // 그 점의 색. '둘레까지'를 켜면 5×5점의 평균. 투명한 곳은 null
    function color(px, py) {
      const r = $('clr-avg').checked ? 2 : 0, l = Math.max(0, px - r), t = Math.max(0, py - r), d = x2.getImageData(l, t, Math.min(view.width, px + r + 1) - l, Math.min(view.height, py + r + 1) - t).data; let n = 0; const s = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 24) { n++; for (let j = 0; j < 3; j++) s[j] += d[i + j]; } return n ? M.hex(...s.map(v => Math.round(v / n))) : null;
    }
    // 돋보기: 화면보다 6배 크게. 손가락에 가리지 않게 위에, 위가 모자라면 옆에 띄운다
    const SIZE = 132;
    function lens(px, py, h, touch) {
      const dpr = Math.min(3, devicePixelRatio || 1), n = SIZE * dpr, g = glass.firstElementChild, c = g.getContext('2d'); if (g.width !== n) g.width = g.height = n; const see = Math.max(9, SIZE / 6 / k), one = n / see; c.imageSmoothingEnabled = one < 3; c.fillStyle = '#e4e7ec'; c.fillRect(0, 0, n, n); c.drawImage(view, px + .5 - see / 2, py + .5 - see / 2, see, see, 0, 0, n, n);
      if (one >= 8 * dpr) { c.strokeStyle = 'rgb(255 255 255/.25)'; c.lineWidth = 1; c.beginPath(); for (let i = n / 2 - one / 2 - Math.ceil(see / 2) * one; i < n; i += one) { c.moveTo(i, 0); c.lineTo(i, n); c.moveTo(0, i); c.lineTo(n, i); } c.stroke(); }
      const s = Math.max(one * ($('clr-avg').checked ? 5 : 1), 8 * dpr); c.strokeStyle = '#000'; c.lineWidth = 3.5 * dpr; c.strokeRect(n / 2 - s / 2, n / 2 - s / 2, s, s); c.strokeStyle = '#fff'; c.lineWidth = 1.5 * dpr; c.strokeRect(n / 2 - s / 2, n / 2 - s / 2, s, s);
      glass.hidden = false; glass.lastElementChild.textContent = h ? up(h) : '투명'; glass.style.setProperty('--c', h || 'transparent');
      const x = view.offsetLeft + (px + .5) * k, y = view.offsetTop + (py + .5) * k, half = SIZE / 2 + 6, w = stage.clientWidth, off = touch ? 112 : 96; let gx = x, gy = y - off;
      if (gy < half - 24) { gx = x + (x < w / 2 ? off : -off); gy = Math.max(half - 24, y); } glass.style.left = clamp(gx, half, w - half) + 'px'; glass.style.top = gy + 'px';
    }
    const where = e => { const r = view.getBoundingClientRect(); return [clamp(Math.floor((e.clientX - r.left) / k), 0, view.width - 1), clamp(Math.floor((e.clientY - r.top) / k), 0, view.height - 1)]; };
    function take(p, touch, done) { pt = p; const h = color(...p); mark(); lens(...p, h, touch); if (h) set(h, { done }); }
    let down = false;
    view.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); view.classList.add('is-touched'); view.focus({ preventScroll: true }); down = true; view.setPointerCapture(e.pointerId); take(where(e), e.pointerType !== 'mouse'); });
    view.addEventListener('pointermove', e => { const p = where(e); if (down) take(p, e.pointerType !== 'mouse'); else if (e.pointerType === 'mouse') lens(...p, color(...p)); });
    ['pointerup', 'pointercancel'].forEach(t => view.addEventListener(t, e => { if (!down) return; down = false; if (e.pointerType !== 'mouse') glass.hidden = true; set(now, { done: true }); say(`${up(now)}를 골랐어요`); }));
    view.addEventListener('pointerleave', () => { if (!down) glass.hidden = true; }); view.addEventListener('blur', () => { glass.hidden = true; view.classList.remove('is-touched'); });
    view.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); view.classList.remove('is-touched'); const s = e.shiftKey ? 10 : 1, p = pt || [view.width >> 1, view.height >> 1]; take([clamp(p[0] + d[0] * s, 0, view.width - 1), clamp(p[1] + d[1] * s, 0, view.height - 1)], false, true); });
    $('clr-avg').addEventListener('change', e => { e.stopPropagation(); if (pt) { const h = color(...pt); if (h) set(h, { done: true }); } });
    I.drop(f => { const p = f.find(f => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name)) || f[0]; if (p) open(p); });
    // 캡처한 그림이나 색코드를 붙여 넣는다. 글 쓰는 칸 안이면 그림만 가져온다
    document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f) { e.preventDefault(); return void open(f); } if (e.target.closest?.('input,textarea')) return; const h = M.read(e.clipboardData?.getData('text/plain') || ''); if (h) { e.preventDefault(); set(h, { done: true }); say(`${up(h)}를 넣었어요`); } });

    // ---- 모은 색. 주소에 함께 적어 두어서 새로 고치거나 링크를 보내도 그대로 열린다 ----
    const link = () => { try { history.replaceState(null, '', location.pathname + location.search + '#' + now.slice(1) + (kept.length ? '.' + kept.map(h => h.slice(1)).join('-') : '')); } catch (e) { } };
    function keep() { $('clr-kept').hidden = !kept.length; tiles($('clr-keeps'), kept.map(h => { const n = M.near(h); return tile(h, n.same ? n.name : '', false); })); }
    $('clr-keep').addEventListener('click', () => { const has = kept.includes(now); kept = has ? kept.filter(h => h !== now) : [...kept, now].slice(-24); keep(); set(now, { keep: true, done: true }); say(has ? '모은 색에서 뺐어요' : `색을 모았어요. 모두 ${kept.length}가지`); });
    $('clr-all').addEventListener('click', async e => { const ok = await copy(kept.map(up).join('\n')); told(e.currentTarget?.lastElementChild || $('clr-all').lastElementChild, ok); });
    $('clr-save').addEventListener('click', async () => {
      await document.fonts?.ready; const n = kept.length, cols = Math.min(n, 6), rows = Math.ceil(n / cols), w = 240, h = 260, c = el('canvas'), g = c.getContext('2d'); c.width = cols * w + 48; c.height = rows * h + 48; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      kept.forEach((v, i) => { const x = 24 + i % cols * w + 12, y = 24 + Math.floor(i / cols) * h + 12; g.fillStyle = v; g.beginPath(); g.roundRect(x, y, w - 24, 150, 16); g.fill(); if (C.contrast(v, '#ffffff') < 1.2) { g.strokeStyle = '#e4e7ec'; g.lineWidth = 2; g.stroke(); } g.fillStyle = '#151a23'; g.font = '700 28px Pretendard, sans-serif'; g.fillText(up(v), x, y + 188); g.fillStyle = '#4d5563'; g.font = '500 20px Pretendard, sans-serif'; g.fillText(M.rgb(v).join(', '), x, y + 218); });
      const a = el('a'), url = URL.createObjectURL(await I.encode(c, 'image/png')); a.href = url; a.download = `색상표 ${n}가지.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 9000);
    });

    // ---- 글자가 읽히는지 ----
    const picker = C.mount($('clr-other'), { value: { other }, sets: { other: { '#ffffff': '흰색', '#000000': '검정', '#f1f3f6': '밝은 회색', '#333333': '진한 회색' } }, change: c => { other = c; read(); } });
    document.querySelectorAll('[data-way]').forEach(b => b.addEventListener('click', () => { way = b.dataset.way; read(); }));
    function read() {
      const ink = way === 'ink' ? now : other, back = way === 'ink' ? other : now, r = C.contrast(ink, back), v = Math.floor(r * 100) / 100; document.querySelectorAll('[data-way]').forEach(b => b.setAttribute('aria-pressed', b.dataset.way === way)); $('clr-otherl').textContent = way === 'ink' ? '바탕색' : '글자색';
      const p = $('clr-paper'); p.style.background = back; p.style.color = ink; $('clr-rate').textContent = v.toFixed(2) + ' : 1'; $('clr-word').textContent = r >= 7 ? '아주 잘 읽혀요' : r >= 4.5 ? '잘 읽혀요' : r >= 3 ? '큰 글자만 읽혀요' : '읽기 어려워요';
      for (const [id, goal] of [['clr-t1', 4.5], ['clr-t2', 3], ['clr-t3', 7]]) { $(id).textContent = r >= goal ? '통과' : '모자라요'; $(id).className = r >= goal ? 'is-ok' : 'is-no'; }
      const fix = r >= 4.5 ? null : M.readable(now, other); $('clr-fix').hidden = !fix; if (fix) { $('clr-fixhex').textContent = `${up(fix)}로 바꾸면 읽혀요`; $('clr-fix').querySelector('i').style.background = fix; $('clr-fix').dataset.hex = fix; }
    }
    $('clr-fix').addEventListener('click', () => set($('clr-fix').dataset.hex, { done: true }));

    // ---- 주소에 적힌 색으로 연다 ----
    function fromLink() { const m = /^#([0-9a-f]{6})(?:\.([0-9a-f]{6}(?:-[0-9a-f]{6})*))?$/i.exec(location.hash); if (!m) return false; kept = m[2] ? [...new Set(m[2].toLowerCase().split('-').map(h => '#' + h))].slice(0, 24) : []; keep(); set('#' + m[1].toLowerCase(), { done: true }); return true; }
    addEventListener('hashchange', fromLink);
    if (/Mac|iPhone|iPad/.test(navigator.platform)) $('clr-key').textContent = '⌘V';
    table(); tab(/^#(table|색상표)$/.test(decodeURIComponent(location.hash)) ? 'table' : 'photo'); if (!fromLink()) { set(now); later(); }
    root.ColorCodeUI.open = open; root.ColorCodeUI.set = set; root.ColorCodeUI.state = () => ({ now, base, kept, pt, k });
  }
  root.ColorCodeUI = { start };
})(globalThis);
