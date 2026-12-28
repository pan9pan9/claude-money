// 손가락으로 옮기고 벌리기, 끌어서 순서 바꾸기. 사진 용량, 사진 합치기에서 함께 쓴다
(root => {
  const gapOf = m => { const [a, b] = [...m.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  // down(e)가 false면 그 끌기는 받지 않는다. move(dx, dy, e)는 앞 자리에서 옮긴 만큼, pinch(배율, dx, dy)는 두 손가락이 벌어진 만큼
  function pan(el, { down = () => {}, move, pinch = () => {}, up = () => {} }) {
    const on = new Map(); let two = null;
    el.addEventListener('pointerdown', e => { if (e.button || !on.size && down(e) === false) return; on.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch (x) {} two = on.size === 2 ? gapOf(on) : null; });
    el.addEventListener('pointermove', e => {
      const p = on.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (on.size === 1) move(dx, dy, e); else if (on.size === 2) { const g = gapOf(on); if (two) pinch(g.d / two.d, g.x - two.x, g.y - two.y); two = g; }
    });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, e => { if (!on.delete(e.pointerId)) return; two = on.size === 2 ? gapOf(on) : null; if (!on.size) up(e); }));
  }
  // 한 줄에 놓인 것을 끌어서 옮긴다. 마우스는 바로, 손가락은 잠깐 누르고 있으면 잡힌다(줄을 넘기는 것과 헷갈리지 않게)
  function sort(row, moved) {
    let d = null, timer = 0, quiet = 0;
    const grab = () => { d.on = true; d.el.classList.add('is-drag'); d.kids = [...row.children]; d.from = d.to = d.kids.indexOf(d.el); d.box = d.kids.map(k => { const r = k.getBoundingClientRect(), s = row.scrollLeft; return { l: r.left + s, w: r.width }; }); d.step = d.box.length > 1 ? d.box[1].l - d.box[0].l : 0; };
    const drop = ok => { clearTimeout(timer); if (!d) return; const was = d; d = null; if (!was.on) return; was.kids.forEach(k => { k.style.transform = ''; }); was.el.classList.remove('is-drag'); quiet = Date.now(); if (ok && was.to !== was.from) moved(was.from, was.to); };
    row.addEventListener('pointerdown', e => { const el = [...row.children].find(k => k.contains(e.target)); if (!el || e.button || row.children.length < 2 || d) return; d = { el, id: e.pointerId, x: e.clientX, y: e.clientY, scroll: row.scrollLeft, on: false, mouse: e.pointerType === 'mouse' }; if (!d.mouse) timer = setTimeout(() => { if (d) { grab(); navigator.vibrate?.(10); } }, 260); });
    addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return; const far = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (!d.on) { if (far < 7) return; if (d.mouse) grab(); else { clearTimeout(timer); d = null; return; } }
      const r = row.getBoundingClientRect(); if (e.clientX > r.right - 32) row.scrollLeft += 10; else if (e.clientX < r.left + 32) row.scrollLeft -= 10;
      const dx = e.clientX - d.x + row.scrollLeft - d.scroll, mid = d.box[d.from].l + d.box[d.from].w / 2 + dx; d.to = d.box.reduce((n, b, i) => Math.abs(b.l + b.w / 2 - mid) < Math.abs(d.box[n].l + d.box[n].w / 2 - mid) ? i : n, 0);
      d.kids.forEach((k, i) => { k.style.transform = i === d.from ? `translateX(${dx}px)` : i > d.from && i <= d.to ? `translateX(${-d.step}px)` : i < d.from && i >= d.to ? `translateX(${d.step}px)` : ''; });
    });
    addEventListener('pointerup', e => { if (d && e.pointerId === d.id) drop(true); }); addEventListener('pointercancel', e => { if (d && e.pointerId === d.id) drop(false); });
    row.addEventListener('touchmove', e => { if (d?.on) e.preventDefault(); }, { passive: false }); row.addEventListener('contextmenu', e => { if (d) e.preventDefault(); });
    row.addEventListener('dragstart', e => e.preventDefault());
    row.addEventListener('click', e => { if (Date.now() - quiet < 250) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  root.Touch = { pan, sort };
})(globalThis);
