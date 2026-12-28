// 쪽을 그림으로 늘어놓고 고르고 옮기는 판. PDF 합치기, 나누기, JPG 변환이 함께 쓴다. papers.js 다음에 불러온다.
(root => {
  // ---- 화면 없이 검사할 수 있는 계산 ----
  // 고른 것들을 한 칸 앞(-1)이나 뒤(1)로. 붙어 있는 것은 함께 움직이고 끝에 닿으면 멈춘다
  function shift(list, on, by) {
    const a = list.slice(), n = a.length;
    if (by < 0) { for (let i = 1; i < n; i++) if (on(a[i]) && !on(a[i - 1])) [a[i - 1], a[i]] = [a[i], a[i - 1]]; }
    else for (let i = n - 2; i >= 0; i--) if (on(a[i]) && !on(a[i + 1])) [a[i], a[i + 1]] = [a[i + 1], a[i]];
    return a;
  }
  // 끌던 것들을 before 앞에 놓는다. before가 없으면 맨 뒤
  function drop(list, on, before) {
    let i = before ? list.indexOf(before) : list.length; if (i < 0) i = list.length;
    while (i < list.length && on(list[i])) i++;
    const next = list[i], rest = list.filter(x => !on(x)), at = next ? rest.indexOf(next) : rest.length;
    return [...rest.slice(0, at), ...list.filter(on), ...rest.slice(at)];
  }
  const api = { shift, drop };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const { el, canvas, free, pageCanvas } = root.Papers.inside, $ = id => document.getElementById(id);

  // 끌어서 순서를 바꾼다. 마우스는 바로, 손가락은 잠깐 누르고 있으면 끌린다(그냥 밀면 화면이 움직인다).
  // o: { on() 지금 옮겨도 되는지, group(li) 함께 옮길 것들, drop(li들, 앞에 놓을 li | null), row 세로 목록인지 }
  function sorter(list, o) {
    let held = null;
    const stop = () => { if (!held) return; const h = held; held = null; clearTimeout(h.timer); cancelAnimationFrame(h.frame); h.ghost?.remove(); h.lift?.forEach(li => li.classList.remove('is-lift')); list.querySelectorAll('.is-before,.is-after').forEach(li => li.classList.remove('is-before', 'is-after')); document.body.classList.remove('is-sorting'); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', stop); return h; };
    function begin() {
      const h = held; if (!h || h.ghost) return; h.lift = o.group(h.li); const r = h.li.getBoundingClientRect(), g = h.li.cloneNode(true), from = h.li.querySelector('canvas');
      if (from && g.querySelector('canvas')) g.querySelector('canvas').getContext('2d').drawImage(from, 0, 0);
      g.className += ' is-ghost'; g.removeAttribute('id'); g.setAttribute('aria-hidden', 'true'); if (h.lift.length > 1) g.dataset.n = h.lift.length; Object.assign(g.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' });
      (list.closest('dialog') || document.body).append(g); h.ghost = g; h.lift.forEach(li => li.classList.add('is-lift')); document.body.classList.add('is-sorting'); if (h.touch) navigator.vibrate?.(10); roll();
    }
    function aim() {
      const h = held; h.ghost.style.transform = `translate(${h.x - h.x0}px,${h.y - h.y0}px)`;
      const li = document.elementsFromPoint(h.x, h.y).map(e => e.closest?.('li')).find(e => e && e.parentNode === list); if (!li) return;
      const r = li.getBoundingClientRect(), after = o.row ? h.y > r.top + r.height / 2 : h.x > r.left + r.width / 2; if (h.over === li && h.after === after) return;
      h.over?.classList.remove('is-before', 'is-after'); h.over = li; h.after = after; li.classList.add(after ? 'is-after' : 'is-before');
    }
    // 화면 끝에 대고 있으면 천천히 밀린다
    function roll() { const h = held; if (!h) return; const box = list.closest('.pick-scroll'), r = box ? box.getBoundingClientRect() : { top: 0, bottom: innerHeight }, d = h.y < r.top + 90 ? h.y - r.top - 90 : h.y > r.bottom - 90 ? h.y - r.bottom + 90 : 0; if (d) { (box || root).scrollBy(0, Math.max(-18, Math.min(18, d / 4))); aim(); } h.frame = requestAnimationFrame(roll); }
    function move(e) {
      const h = held; if (!h || e.pointerId !== h.id) return; h.x = e.clientX; h.y = e.clientY; const far = Math.hypot(h.x - h.x0, h.y - h.y0);
      if (!h.ghost) { if (h.touch) { if (far > 9) stop(); return; } if (far < 6) return; begin(); }
      aim();
    }
    function end(e) {
      if (!held || e.pointerId !== held.id) return; const h = stop(); if (!h.ghost) return;
      // 끈 뒤에 따라오는 누르기는 고르기로 치지 않는다
      const mute = c => { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', mute, true); setTimeout(() => removeEventListener('click', mute, true), 60);
      if (h.over) o.drop(h.lift, h.after ? h.over.nextElementSibling : h.over);
    }
    list.addEventListener('pointerdown', e => {
      const li = e.target.closest('li'); if (!li || li.parentNode !== list || e.button || !e.isPrimary || !o.on() || e.target.closest('[data-do],[data-save],input') || list.children.length < 2) return;
      stop(); held = { li, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch: e.pointerType !== 'mouse' }; if (held.touch) held.timer = setTimeout(begin, 280);
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', stop);
    });
    list.addEventListener('touchmove', e => { if (held?.ghost) e.preventDefault(); }, { passive: false });
    list.addEventListener('contextmenu', e => { if (held?.touch) e.preventDefault(); });
    list.addEventListener('dragstart', e => e.preventDefault());
  }

  // 쪽 그림. it: 연 파일, n: 쪽, rot: 더 돌린 각도, blank: 빈 쪽의 [가로, 세로]
  async function thumb(p, max = 300) {
    if (p.blank) { const k = max / Math.max(...p.blank), side = p.rot % 180, c = canvas(p.blank[side ? 1 : 0] * k, p.blank[side ? 0 : 1] * k), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; }
    if (p.it.photo) { const b = await createImageBitmap(p.it.master), k = max / Math.max(b.width, b.height), w = b.width * k, h = b.height * k, side = p.rot % 180, c = canvas(side ? h : w, side ? w : h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.rotate(p.rot * Math.PI / 180); x.drawImage(b, -w / 2, -h / 2, w, h); b.close(); return c; }
    const v = (await p.it.doc.getPage(p.n)).getViewport({ scale: 1 }); return pageCanvas(p.it.doc, p.n, max / Math.max(v.width, v.height), p.rot);
  }

  // 쪽 판. 쪽마다 id가 있고, 고른 것은 id로 기억한다.
  // o: { name(p, 몇 번째) 쪽 아래 글자, picked() 고른 것이 바뀌었을 때, sort(새 순서) 끌어서 놓았을 때, on() }
  function board(ul, o) {
    const cards = new Map(), picked = new Set(); let list = [], last = null, line = Promise.resolve();
    const eye = new IntersectionObserver(es => es.forEach(e => { const c = cards.get(Number(e.target.dataset.id)); if (!c) return; c.near = e.isIntersecting; if (c.near) paint(c); else if (list.length > 60) wipe(c); }), { rootMargin: '500px 0px' });
    const wipe = c => { const old = c.pic.firstChild; if (old) { old.remove(); free(old); } c.drawn = null; };
    // 보이는 쪽만 한 장씩 그린다. 쪽이 많으면 멀어진 그림은 지운다
    function paint(c) {
      if (c.drawn === c.p.rot) return; c.drawn = c.p.rot;
      line = line.then(async () => { if (cards.get(c.p.id) !== c || !c.near || c.drawn !== c.p.rot) return; const k = await thumb(c.p); if (!c.near) return free(k); wipe(c); c.drawn = c.p.rot; c.pic.append(k); }).catch(() => { c.drawn = null; });
    }
    function card(p) {
      const li = el('li', 'page'), pick = el('button', 'page-pick'), pic = el('span', 'page-pic'), no = el('span', 'page-no'), c = { p, li, pick, pic, no, near: false, drawn: null };
      li.dataset.id = p.id; pick.type = 'button'; pick.append(pic, no); li.append(pick); if (p.blank) li.classList.add('is-blank');
      pick.addEventListener('click', e => {
        if (!o.on()) return; const now = !picked.has(p.id), a = list.findIndex(x => x.id === last), b = list.findIndex(x => x.id === p.id);
        // Shift를 누르고 고르면 사이에 있는 쪽을 모두 고른다
        for (const x of e.shiftKey && a >= 0 ? list.slice(Math.min(a, b), Math.max(a, b) + 1) : [p]) now ? picked.add(x.id) : picked.delete(x.id);
        last = p.id; mark(); o.picked?.();
      });
      eye.observe(li); return c;
    }
    function mark() { list.forEach((p, i) => { const c = cards.get(p.id), on = picked.has(p.id), t = o.name(p, i); c.li.classList.toggle('is-picked', on); c.pick.setAttribute('aria-pressed', on); if (c.no.textContent !== t) { c.no.textContent = t; c.pick.setAttribute('aria-label', t + ' 고르기'); } }); }
    const me = {
      picked, mark, card: id => cards.get(id)?.li,
      set(next) {
        list = next; const live = new Set(next.map(p => p.id));
        for (const [id, c] of cards) if (!live.has(id)) { eye.unobserve(c.li); wipe(c); cards.delete(id); picked.delete(id); }
        for (const p of next) { const c = cards.get(p.id); if (c) { c.p = p; if (c.near) paint(c); } else cards.set(p.id, card(p)); }
        ul.replaceChildren(...next.map(p => cards.get(p.id).li)); mark();
      },
      pick(ids) { picked.clear(); ids.forEach(i => picked.add(i)); mark(); },
      all() { const full = picked.size === list.length; me.pick(full ? [] : list.map(p => p.id)); o.picked?.(); }
    };
    if (o.sort) sorter(ul, { on: o.on, group: li => picked.has(Number(li.dataset.id)) ? [...ul.children].filter(x => picked.has(Number(x.dataset.id))) : [li], drop(lis, before) { const ids = new Set(lis.map(l => Number(l.dataset.id))), b = before && list.find(p => p.id === Number(before.dataset.id)); o.sort(drop(list, p => ids.has(p.id), b)); } });
    return me;
  }

  // 휴대폰: 쪽이 길게 이어질 때 저장 단추를 화면 아래에 둔다. 원래 단추가 보이면 숨는다
  function follow() {
    const bar = $('page-go'), say = bar.querySelector('span'), b = bar.querySelector('button'), box = document.querySelector('.result'); let to = null, seen = true;
    const show = () => { bar.hidden = seen || !to || to.disabled || to.hidden; };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; show(); }, { rootMargin: '0px 0px -72px 0px' }).observe(box); b.addEventListener('click', () => to?.click());
    return (text, button) => { to = button; say.textContent = text; b.textContent = button?.textContent || ''; show(); };
  }

  // 휴대폰에서 만든 파일을 사진첩이나 카톡으로 바로 보낸다. 되는 기기에서만 단추가 나온다
  function sender(files, fail) {
    const b = $('send'), touch = matchMedia('(pointer: coarse)').matches; let ready = [];
    b.addEventListener('click', async () => { try { await navigator.share({ files: ready }); } catch (e) { if (e.name !== 'AbortError') fail(); } });
    return () => { ready = touch && navigator.canShare ? files() : []; b.hidden = !ready.length || !navigator.canShare({ files: ready }); };
  }
  let id = 0;
  // 연 파일의 쪽을 모두 쪽 목록으로
  const pages = it => Array.from({ length: it.pages }, (_, i) => ({ id: ++id, it, n: i + 1, rot: 0 }));
  const blank = size => ({ id: ++id, it: null, n: 0, rot: 0, blank: size });
  root.Pages = { ...api, sorter, board, follow, sender, pages, blank, thumb };
})(typeof window !== 'undefined' ? window : globalThis);
