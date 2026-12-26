// 한글 파일(hwp, hwpx)을 브라우저에서 열고 고쳐서 한글 파일로 저장한다. 문서를 읽고 쓰는 일은 rhwp(MIT, edwardkim)가 한다.
// 파일은 이 기기 밖으로 나가지 않는다.
(root => {
  // ---- 화면 없이 검사할 수 있는 계산 ----
  // 입력칸의 글이 바뀐 곳. 앞뒤로 같은 곳을 뺀 나머지를 글자 단위로 돌려준다
  function diff(a, b) {
    const x = [...a], y = [...b]; let s = 0, e = 0;
    while (s < x.length && s < y.length && x[s] === y[s]) s++;
    while (e < x.length - s && e < y.length - s && x[x.length - 1 - e] === y[y.length - 1 - e]) e++;
    return { at: s, cut: x.length - s - e, put: y.slice(s, y.length - e).join('') };
  }
  // 문서 안의 자리. par와 path가 있으면 표 칸이나 글상자 안이다
  // 사진을 누르면 parentParaIndex 없이 cellPath만 다른 모양으로 온다. 그때는 본문 자리로 본다
  const spot = h => {
    const path = h.parentParaIndex == null ? null : h.cellPath?.length ? h.cellPath : [{ controlIndex: h.controlIndex, cellIndex: h.cellIndex, cellParaIndex: h.cellParaIndex }];
    return path ? { sec: h.sectionIndex, par: h.parentParaIndex, path, para: path.at(-1).cellParaIndex, off: h.charOffset, box: !!h.isTextBox } : { sec: h.sectionIndex, para: h.paragraphIndex, off: h.charOffset };
  };
  const at = (p, para, off) => p.path ? { ...p, para, off, path: [...p.path.slice(0, -1), { ...p.path.at(-1), cellParaIndex: para }] } : { ...p, para, off };
  // 같은 본문, 같은 칸 안의 두 자리인지
  const same = (a, b) => a.sec === b.sec && a.par === b.par && JSON.stringify(at(a, 0, 0).path) === JSON.stringify(at(b, 0, 0).path);
  const order = (a, b) => a.para < b.para || (a.para === b.para && a.off <= b.off) ? [a, b] : [b, a];
  // 누른 자리의 낱말. 한글·영문·숫자가 이어진 만큼 고른다
  function word(text, i) {
    const c = [...text], ok = ch => ch && /[\p{L}\p{N}_]/u.test(ch); let a = i, b = i;
    while (ok(c[a - 1])) a--; while (ok(c[b])) b++;
    return a === b ? [i, Math.min(c.length, i + 1)] : [a, b];
  }
  // 서명할 자리로 보이는 글을 찾는다. '(서명 또는 인)', '(인)', '㊞', 없으면 '서명:' 뒤. 자리는 글자 단위
  function signs(t) {
    const out = [], n = i => [...t.slice(0, i)].length, add = (m, after) => out.push({ a: n(m.index), b: n(m.index + m[0].length), after });
    for (const m of t.matchAll(/[(（〔[]\s*(?:[^()（）〔〕[\]]{0,8}?(?:서\s*명|날\s*인|싸인)[^()（）〔〕[\]]{0,12}|인|印)\s*[)）〕\]]|㊞/g)) if (!/생략|하여|하고|하세|하시|후|제출|첨부|스캔|여부|방법|없|않|인증|일/.test(m[0])) add(m, false);
    if (!out.length) for (const m of t.matchAll(/(?:^|[\s,/])(?:서\s*명|날\s*인)\s*[:：]/g)) add(m, true);
    return out;
  }
  const api = { diff, spot, at, same, order, word, signs };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const P = root.Papers, $ = id => document.getElementById(id), J = JSON.parse, Z = '\u200b', PX = 75;
  const { Say, hangul, pdfLib, drop, save, stem, banner, why, encode, el, bitmap, kind, head, canvas, free, toast } = P.inside;
  const FONTS = ['함초롬바탕', '함초롬돋움', '맑은 고딕', '바탕', '돋움', '굴림', '궁서', '나눔고딕', '나눔명조'];
  const SETS = { color: { '#000000': '검정', '#c81e1e': '빨강', '#1d4ed8': '파랑', '#15803d': '초록', '#6b7280': '회색' } };

  P.hwp = () => {
    let mod, Doc, doc = null, it = null, sheets = [], pos = null, anchor = null, want = null, brush = null, zoom = 1, busy = false, clean = true, back = [], next = [], burst = 0, made = null, locked = false, later = 0, frame = 0, picker, began = false, eager = false, opening = false, queue = null, found = { q: '', i: -1 }, chosen = null, held = null, left = 0, stamp = null, sealing = false, where = 'spot';
    const ta = $('typer'), caret = $('caret'), grab = $('grab'), view = $('view'), over = $('over');
    const WRITE = '고칠 곳을 누르고 쓰세요', status = t => { $('hint').textContent = t; };

    // ---- 문서에 시키는 일. 본문과 칸 안을 같은 방법으로 다룬다 ----
    const K = p => JSON.stringify(p.path);
    const rect = p => J(p.path ? doc.getCursorRectByPath(p.sec, p.par, K(p), p.off) : doc.getCursorRect(p.sec, p.para, p.off));
    // off는 글자뿐 아니라 글 사이의 사진·수식도 한 자리로 센다. 글자만 세는 명령에는 plain으로 바꿔 준다
    const len = p => p.path ? doc.getCellLogicalLengthByPath(p.sec, p.par, K(p)) : doc.getLogicalLength(p.sec, p.para);
    const plain = (p, o = p.off) => p.path ? [...doc.getTextAtCellCaretByPath(p.sec, p.par, K(p), 0, o)].length : doc.logicalToTextOffset(p.sec, p.para, o);
    const full = (p, o) => { if (!p.path) return doc.textToLogicalOffset(p.sec, p.para, o); let i = o; const n = len(p); while (i < n && plain(p, i) < o) i++; return i; };
    const paras = p => p.path ? doc.getCellParagraphCountByPath(p.sec, p.par, K(p)) : doc.getParagraphCount(p.sec);
    const text = (p, a, n) => n < 1 ? '' : p.path ? doc.getTextAtCellCaretByPath(p.sec, p.par, K(p), a, n) : doc.getTextRange(p.sec, p.para, plain(p, a), plain(p, a + n) - plain(p, a));
    const chars = p => { const o = Math.max(0, plain(p) - 1); return J(p.path ? doc.getCellCharPropertiesAtByPath(p.sec, p.par, K(p), o) : doc.getCharPropertiesAt(p.sec, p.para, o)); };
    const parts = p => J(p.path ? doc.getCellParaPropertiesAtByPath(p.sec, p.par, K(p)) : doc.getParaPropertiesAt(p.sec, p.para));
    const ink = (p, a, b, o) => { const x = plain(p, a), y = plain(p, b), v = JSON.stringify(o); if (y > x) p.path ? doc.applyCharFormatInCellByPath(p.sec, p.par, K(p), x, y, v) : doc.applyCharFormat(p.sec, p.para, x, y, v); };
    const table = () => { if (!pos?.path || pos.box) return null; try { return { ...J(doc.getTableDimensionsByPath(pos.sec, pos.par, K(pos))), ...J(doc.getCellInfoByPath(pos.sec, pos.par, K(pos))) }; } catch (e) { return null; } };
    const picked = () => anchor && pos && same(anchor, pos) && (anchor.para !== pos.para || anchor.off !== pos.off);
    const wipe = (p, a, q, b) => p.path ? doc.deleteRangeInCellByPathLogical(p.sec, p.par, K(p), p.para, a, q, b) : doc.deleteRangeLogical(p.sec, p.para, a, q, b);
    const cut = (p, a, n) => wipe(p, a, p.para, a + n);
    function write(p, t) { // 한 줄을 넣고, 미리 고른 모양이 있으면 입힌다
      if (!t) return p; const n = [...t].length;
      p.path ? doc.replaceTextAtCellCaretByPath(p.sec, p.par, K(p), p.off, 0, t) : doc.insertTextLogical(p.sec, p.para, p.off, t);
      if (brush) ink(p, p.off, p.off + n, brush); return at(p, p.para, p.off + n);
    }
    const split = p => { p.path ? doc.splitParagraphInCellByPath(p.sec, p.par, K(p), p.off) : doc.splitParagraph(p.sec, p.para, p.off); return at(p, p.para + 1, 0); };
    const join = p => p.path ? doc.mergeParagraphInCellByPath(p.sec, p.par, K(p)) : doc.mergeParagraph(p.sec, p.para);
    const insert = t => t.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u200b]/g, '').split('\n').forEach((l, i) => { if (i) pos = split(pos); pos = write(pos, l); });
    function erase() {
      const [a, b] = order(anchor, pos);
      wipe(a, a.off, b.para, b.off); pos = a; anchor = null;
    }

    // ---- 되돌리기 ----
    const shot = () => ({ id: doc.saveSnapshot(), pos });
    const drain = list => { for (const s of list) try { doc.discardSnapshot(s.id); } catch (e) { /* 이미 지워진 것 */ } list.length = 0; };
    function keep() { back.push(shot()); if (back.length > 60) drain(back.splice(0, 1)); drain(next); clean = false; $('done').hidden = true; $('invite')?.remove(); status(''); }
    function step(from, to) { if (!from.length || busy) return; const s = from.pop(), had = chosen; to.push(shot()); doc.restoreSnapshot(s.id); doc.discardSnapshot(s.id); pos = s.pos; anchor = chosen = null; clean = false; $('done').hidden = true; rest(); refresh(); if (had) loose(); }
    // 문서를 바꾸는 일은 모두 여기를 지난다. 하다가 안 되면 바꾸기 전으로 돌린다
    function edit(run, quiet) {
      if (!doc || !pos || busy || locked) return false;
      if (!quiet) { keep(); burst = 0; }
      try { run(); if (!quiet) rest(); refresh(); return true; }
      catch (e) { console.error(e); if (!quiet) { const s = back.pop(); doc.restoreSnapshot(s.id); doc.discardSnapshot(s.id); pos = s.pos; anchor = null; } rest(); refresh(); status('이 자리에서는 할 수 없어요.'); return false; }
    }

    // ---- 화면 ----
    const scale = s => Math.min(1.1, view.clientWidth / s.w) * zoom; // 가로 쪽이 섞여도 쪽마다 화면 폭에 맞춘다
    const eye = new IntersectionObserver(list => list.forEach(e => { const s = sheets.find(x => x.box === e.target); if (!s) return; s.near = e.isIntersecting; if (s.near) draw(s); else if (s.pic) { s.pic.remove(); free(s.pic); s.pic = null; s.old = true; } }), { rootMargin: '900px' });
    function lay() { // 쪽 수와 크기를 문서에 맞춘다
      if (!doc) return; const n = doc.pageCount();
      while (sheets.length > n) { const s = sheets.pop(); eye.unobserve(s.box); s.box.remove(); if (s.pic) free(s.pic); }
      while (sheets.length < n) { const s = { n: sheets.length, box: el('div', 'sheet'), old: true }; s.box.dataset.page = s.n; view.insertBefore(s.box, over); sheets.push(s); eye.observe(s.box); }
      for (const s of sheets) { const i = J(doc.getPageInfo(s.n)); s.w = i.width; s.h = i.height; s.info = i; }
      for (const s of sheets) { const z = scale(s); if (s.z !== z) s.old = true; s.z = z; s.box.style.width = s.w * z + 'px'; s.box.style.height = s.h * z + 'px'; }
    }
    function draw(s, again = 0) {
      if (!s.near || !doc || sheets[s.n] !== s || (!s.old && !again)) return;
      const c = s.pic || canvas(1, 1), k = Math.min(s.z * Math.min(devicePixelRatio || 1, 2), Math.sqrt(12e6 / (s.w * s.h)));
      if (!s.pic) { mod.heavy(c.getContext('2d')); s.box.prepend(c); s.pic = c; }
      try { doc.renderPageToCanvas(s.n, c, k); } catch (e) { console.error(e); } s.old = false;
      // 그림은 늦게 준비된다. 처음 보이는 쪽은 몇 번 더 그린다
      if (!again && !s.seen) { s.seen = true; [120, 500, 1500].forEach(ms => setTimeout(() => draw(s, 1), ms)); }
    }
    const inside = s => { const r = s.box.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    function refresh(all = true) {
      if (all) for (const s of sheets) s.old = true;
      lay(); if (chosen && !held) chosen = [0, 1, -1].map(d => sheets[chosen.page + d] && same2(chosen, chosen.page + d)).find(Boolean) || null; // 글이 밀리면 서명도 따라간다
      mark(); if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; sheets.filter(s => s.near && inside(s)).forEach(s => draw(s)); clearTimeout(later); later = setTimeout(() => sheets.forEach(s => draw(s)), 160); });
    }
    const box = (r, cls) => { const s = sheets[r.pageIndex], b = el('i', cls); if (!s) return null; Object.assign(b.style, { left: s.box.offsetLeft + r.x * s.z + 'px', top: s.box.offsetTop + r.y * s.z + 'px', width: (r.width || 0) * s.z + 'px', height: r.height * s.z + 'px' }); return b; };
    function mark() { // 깜빡이는 자리, 고른 글자, 도구 모음을 맞춘다
      over.replaceChildren(); caret.hidden = true; grasp(); if (!pos || chosen) return bar();
      if (picked()) {
        const [a, b] = order(anchor, pos);
        try { over.append(...J(a.path ? doc.getSelectionRectsInCellByPath(a.sec, a.par, K(a), a.para, a.off, b.para, b.off) : doc.getSelectionRects(a.sec, a.para, a.off, b.para, b.off)).map(r => box(r, 'pick')).filter(Boolean)); } catch (e) { /* 자리를 못 재면 표시만 빠진다 */ }
      }
      try { const b = box(rect(pos), 'caret'); if (b) { caret.style.cssText = b.style.cssText; ta.style.left = b.style.left; ta.style.top = b.style.top; caret.hidden = !!picked(); caret.getAnimations().forEach(a => { a.currentTime = 0; }); } } catch (e) { /* 화면에 없는 자리 */ }
      bar();
    }
    function follow() { // 쓰는 자리가 가려지면 화면을 옮긴다
      if (!pos || caret.style.top === '') return; const r = view.getBoundingClientRect(), y = r.top + parseFloat(caret.style.top), h = parseFloat(caret.style.height), top = $('bar').getBoundingClientRect().bottom + 12, end = (root.visualViewport ? visualViewport.height + visualViewport.offsetTop : innerHeight) - 24;
      if (y < top) scrollBy(0, y - top); else if (y + h > end) scrollBy(0, y + h - end);
      const x = parseFloat(caret.style.left); if (view.scrollWidth > view.clientWidth) { if (x < view.scrollLeft + 16) view.scrollLeft = x - 40; else if (x > view.scrollLeft + view.clientWidth - 16) view.scrollLeft = x - view.clientWidth + 60; }
    }
    function bar() {
      const on = !!pos && !busy && !locked; document.querySelectorAll('[data-do],#save,#size,#font').forEach(b => { b.disabled = !doc ? false : b.id === 'save' ? busy : !on; }); $('zoom-n').textContent = Math.round(zoom * 100) + '%';
      $('undo').disabled = busy || !back.length; $('redo').disabled = busy || !next.length; $('p-table').hidden = !on || !!chosen || !table();
      $('p-sign').hidden = !on || !chosen; $('sign-next').hidden = !stamp || !left; $('sign-next').textContent = `다음 서명란에도 넣기 (${left}곳 남음)`; if (!on) return;
      try {
        const c = { ...chars(picked() ? at(...((o) => [o, o.para, o.off + 1])(order(anchor, pos)[0])) : pos), ...brush }, p = parts(pos), press = (k, v) => document.querySelector(`[data-do=${k}]`).setAttribute('aria-pressed', !!v);
        press('bold', c.bold); press('italic', c.italic); press('underline', c.underline); press('left', /left|justify/.test(p.alignment)); press('center', p.alignment === 'center'); press('right', p.alignment === 'right');
        if (document.activeElement !== $('size')) $('size').value = c.fontSize / 100;
        const f = $('font'); if (c.fontFamily && ![...f.options].some(o => o.value === c.fontFamily)) f.add(new Option(c.fontFamily, c.fontFamily)); f.value = c.fontFamily; if (/^#[0-9a-f]{6}$/i.test(c.textColor)) { picker.set(c.textColor.toLowerCase()); $('ink').style.setProperty('--now', c.textColor); }
      } catch (e) { /* 모양을 못 읽는 자리 */ }
    }

    // ---- 글자 쓰기 ----
    // 입력칸에 쓴 글을 문서에 그대로 옮긴다. 조합 중인 한글도, 휴대폰 자판의 고침도 이 한 길로 받는다
    let had = '', base = 0, composing = false, pre = false, late = false;
    function rest() { had = ''; base = pos ? pos.off : 0; burst = 0; if (composing) return; ta.value = Z; picked() ? ta.select() : ta.setSelectionRange(1, 1); }
    // 편집기를 준비하는 몇 초 동안에도 빈 종이에 바로 쓰게 한다. 입력칸을 종이 위에 보이고, 준비가 끝나면 쓴 글을 문서로 옮긴다
    const typed = () => pre && !!ta.value.replaceAll(Z, '');
    function early() {
      const s = $('first'); if (doc || !s) return; if (!pre) { pre = true; ta.value = Z; $('invite')?.remove(); ta.classList.add('is-early'); }
      const w = s.offsetWidth; ta.style.cssText = `left:${s.offsetLeft + w / 7}px;top:${s.offsetTop + w / 6}px;width:${w * 5 / 7}px;height:${w}px;font-size:${matchMedia('(pointer:fine)').matches ? w * .0168 : 16}px`; ta.focus({ preventScroll: true });
    }
    const leave = () => { pre = false; ta.classList.remove('is-early'); ta.style.cssText = ''; };
    function hand(p) {
      const t = ta.value.replaceAll(Z, ''); leave(); if (!t && !composing) return put(p);
      pos = p; anchor = want = brush = null; had = ''; base = burst = 0; mark(); if (t) ta.dispatchEvent(new Event('input'));
      if (composing && t.includes('\n')) { base = pos.off - [...t].length; late = true; } // 조합이 끝날 때까지는 마지막 문단을 기준으로 고친다
    }
    const focus = () => { if (!locked) ta.focus({ preventScroll: true }); };
    const loose = () => { status(WRITE); if (matchMedia('(pointer:fine)').matches) focus(); }; // 서명을 놓고 글로 돌아간다
    const put = (p, a, keepBrush) => { if (chosen) { chosen = null; status(WRITE); } pos = p; anchor = a || null; want = null; if (!keepBrush) brush = null; rest(); mark(); };
    function remove(dir) { // 뒤로 지우기 -1, 앞으로 지우기 1
      if (picked()) return edit(erase);
      const n = len(pos); if (dir < 0 ? pos.off === 0 && pos.para === 0 : pos.off === n && pos.para + 1 >= paras(pos)) return rest();
      edit(() => {
        if (dir < 0) { if (pos.off) { cut(pos, pos.off - 1, 1); pos = at(pos, pos.para, pos.off - 1); } else { const p = at(pos, pos.para - 1, 0), o = len(p); join(pos); pos = at(p, p.para, o); } }
        else if (pos.off < n) cut(pos, pos.off, 1); else join(at(pos, pos.para + 1, 0));
      });
    }
    ta.addEventListener('input', () => {
      if (pre) return; const v = ta.value, t = v.replaceAll(Z, ''), gone = !v.includes(Z); if (!pos || busy || locked) return rest();
      if (t === had) { if (gone && !had) remove(-1); return; }
      const now = Date.now(), d = diff(had, t);
      if (now - burst > 1500 || picked()) keep(); burst = now;
      const ok = edit(() => {
        if (picked()) { erase(); base = pos.off; }
        if (d.cut) cut(pos, base + d.at, d.cut);
        pos = at(pos, pos.para, base + d.at); insert(d.put); had = t;
        if (!d.put.includes('\n')) pos = at(pos, pos.para, base + [...v.slice(0, ta.selectionStart).replaceAll(Z, '')].length);
      }, true);
      if (ok && !composing && (d.put.includes('\n') || !t || t.length > 300)) { const b = burst; rest(); burst = b; }
      follow();
    });
    ta.addEventListener('compositionstart', () => { composing = true; });
    ta.addEventListener('compositionend', () => { composing = false; if (late || !ta.value.replaceAll(Z, '')) { late = false; rest(); } });
    ta.addEventListener('focus', () => caret.classList.add('is-live')); ta.addEventListener('blur', () => caret.classList.remove('is-live'));

    // ---- 자리 옮기기 ----
    function side(p, dir) {
      const n = len(p); if (dir < 0 ? p.off > 0 : p.off < n) return at(p, p.para, p.off + dir);
      if (dir < 0 ? p.para > 0 : p.para + 1 < paras(p)) { const q = at(p, p.para + dir, 0); return dir < 0 ? at(q, q.para, len(q)) : q; }
      if (p.path) return cell(p, dir) || p;
      const s = p.sec + dir; if (s < 0 || s >= doc.getSectionCount()) return p;
      const q = { sec: s, para: dir < 0 ? doc.getParagraphCount(s) - 1 : 0, off: 0 }; return dir < 0 ? { ...q, off: len(q) } : q;
    }
    function cell(p, dir) { const l = p.path.at(-1), i = l.cellIndex + dir; if (p.box || i < 0) return null; const q = { ...p, para: 0, off: 0, path: [...p.path.slice(0, -1), { ...l, cellIndex: i, cellParaIndex: 0 }] }; try { paras(q); return q; } catch (e) { return null; } }
    function vertical(p, dir) {
      const r = rect(p), x = want ?? r.x;
      if (p.box) { const h = spot(J(doc.hitTest(r.pageIndex, x, dir < 0 ? r.y - r.height * .5 : r.y + r.height * 1.6))); want = x; return h; }
      const h = J(p.path ? doc.moveVerticalByPath(p.sec, p.par, K(p), p.off, dir, x) : doc.moveVertical(p.sec, p.para, p.off, dir, x, 4294967295, 4294967295, 4294967295, 4294967295)); want = h.preferredX ?? x; return spot(h);
    }
    function edge(p, dir) { const l = J(p.path ? doc.getLineInfoInCellByPath(p.sec, p.par, K(p), p.off) : doc.getLineInfo(p.sec, p.para, p.off)); return at(p, p.para, dir < 0 ? l.charStart : Math.max(l.charStart, l.lineIndex + 1 < l.lineCount ? l.charEnd - 1 : l.charEnd)); }
    function go(find, extend) {
      const x = want; let q; try { q = find(pos); } catch (e) { return; } const w = want;
      const a = extend ? anchor || pos : null; if (extend && !same(a, q)) { want = x; return; }
      put(q, a); want = w === x ? null : w; follow();
    }
    ta.addEventListener('keydown', e => {
      if (!pos || busy) return; const cmd = e.metaKey || e.ctrlKey, k = e.key;
      const move = { ArrowLeft: p => cmd ? edge(p, -1) : side(p, -1), ArrowRight: p => cmd ? edge(p, 1) : side(p, 1), ArrowUp: p => vertical(p, -1), ArrowDown: p => vertical(p, 1), Home: p => edge(p, -1), End: p => edge(p, 1) }[k];
      if (move) {
        const run = () => { if (picked() && !e.shiftKey && /Left|Right/.test(k)) return put(order(anchor, pos)[k === 'ArrowLeft' ? 0 : 1]); go(move, e.shiftKey); };
        if (e.isComposing) return void setTimeout(run); // 조합을 끝낸 다음 옮긴다
        e.preventDefault(); return run();
      }
      if (e.isComposing) return;
      if (k === 'Delete') { e.preventDefault(); remove(1); follow(); }
      else if (k === 'Tab') { e.preventDefault(); const q = pos.path && cell(pos, e.shiftKey ? -1 : 1); if (q) { put(q); follow(); } else if (!pos.path && !e.shiftKey) edit(() => { if (picked()) erase(); insert('\t'); }); }
      else if (cmd) {
        const c = k.toLowerCase(), code = e.code.slice(-1).toLowerCase(), h = /^[a-z]$/.test(c) ? c : code; // 한글 자판이어도 같은 단축키가 된다
        const f = { z: () => e.shiftKey ? step(next, back) : step(back, next), y: () => step(next, back), b: () => tool('bold'), i: () => tool('italic'), u: () => tool('underline'), a: () => { const n = paras(pos) - 1, l = at(pos, n, 0); put(at(l, n, len(l)), at(pos, 0, 0)); }, f: () => tool('find'), s: () => out(locked ? 'pdf' : it.type) }[h];
        if (f) { e.preventDefault(); f(); }
      }
    });
    // 줄바꿈까지 살려 복사한다. 이 문서에서 복사한 글을 다시 붙이면 글자 모양도 따라온다
    let mine = '';
    const copied = () => { const [a, b] = order(anchor, pos), out = []; for (let i = a.para; i <= b.para; i++) { const p = at(a, i, 0), s = i === a.para ? a.off : 0; out.push(text(p, s, (i === b.para ? b.off : len(p)) - s)); } a.path ? doc.copySelectionInCellByPathLogical(a.sec, a.par, K(a), a.para, a.off, b.para, b.off) : doc.copySelectionLogical(a.sec, a.para, a.off, b.para, b.off); return out.join('\n'); };
    ['copy', 'cut'].forEach(t => ta.addEventListener(t, e => { if (pre) return; e.preventDefault(); if (!picked()) return; mine = copied(); e.clipboardData.setData('text/plain', mine); if (t === 'cut') edit(erase); }));
    ta.addEventListener('paste', e => {
      if (pre) return; e.preventDefault(); const f = [...e.clipboardData.files].find(f => f.type.startsWith('image/')), t = e.clipboardData.getData('text/plain'); if (!t && f) return void photo(f); if (!t) return;
      edit(() => {
        if (picked()) erase(); const s = t.replace(/\r\n?/g, '\n');
        if (s !== mine) return insert(s);
        const r = J(pos.path ? doc.pasteInternalInCellByPathLogical(pos.sec, pos.par, K(pos), pos.off) : doc.pasteInternalLogical(pos.sec, pos.para, pos.off)); pos = at(pos, r.cellParaIdx ?? r.paraIdx ?? pos.para, r.charOffset);
      }); follow();
    });

    // ---- 누르기 ----
    const hit = (s, e) => { const r = s.box.getBoundingClientRect(); return spot(J(doc.hitTest(s.n, (e.clientX - r.left) / s.z, (e.clientY - r.top) / s.z))); };
    const sheetAt = e => sheets.find(s => s.box === e.target.closest?.('.sheet'));
    let drag = false, last = { t: 0, n: 0, x: 0, y: 0 };
    function tap(e, s = sheetAt(e), under) {
      if (!doc) return void wake(); if (!s || locked) return; $('invite')?.remove(); const o = !under && floatAt(s, e); if (o) return choose(o); let p; try { p = hit(s, e); } catch (x) { return; }
      last = { n: e.timeStamp - last.t < 400 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 12 ? last.n + 1 : 1, t: e.timeStamp, x: e.clientX, y: e.clientY };
      if (last.n === 2) { const [a, b] = word(text(p, 0, len(p)), plain(p)).map(o => full(p, o)); put(at(p, p.para, b), at(p, p.para, a)); }
      else if (last.n > 2) put(at(p, p.para, len(p)), at(p, p.para, 0));
      else if (e.shiftKey && pos && same(pos, p)) put(p, anchor || pos); else put(p);
      status('바로 쓰세요. 두 번 누르면 낱말이 골라져요'); focus();
    }
    view.addEventListener('pointerdown', e => { if (!doc || e.pointerType !== 'mouse' || e.button || !sheetAt(e)) return; e.preventDefault(); if (composing) ta.blur(); tap(e); if (chosen) return hold(e, false, true); drag = last.n === 1; if (drag) view.setPointerCapture(e.pointerId); });
    view.addEventListener('pointermove', e => { if (!drag || !pos) return; const u = document.elementFromPoint(e.clientX, e.clientY), s = u && sheetAt({ target: u }); if (!s) return; try { const p = hit(s, e), a = anchor || pos; if (same(a, p) && (p.para !== pos.para || p.off !== pos.off)) put(p, a); } catch (x) { /* 글이 없는 곳 */ } });
    ['pointerup', 'pointercancel'].forEach(t => view.addEventListener(t, () => { drag = false; }));
    view.addEventListener('click', e => { if (e.target.closest('.invite')) return; if (!doc || e.pointerType !== 'mouse') tap(e); });

    // ---- 모양 ----
    function style(o) {
      if (!pos) return; if (!picked()) { brush = { ...brush, ...o }; focus(); return bar(); }
      const [a, b] = order(anchor, pos), hold = [anchor, pos];
      edit(() => { for (let i = a.para; i <= b.para; i++) { const p = at(a, i, 0), s = i === a.para ? a.off : 0, e = i === b.para ? b.off : len(p); if (e > s) ink(p, s, e, o); } }); [anchor, pos] = hold; rest(); mark();
    }
    function align(v) {
      const [a, b] = picked() ? order(anchor, pos) : [pos, pos], hold = [anchor, pos];
      edit(() => { for (let i = a.para; i <= b.para; i++) { const p = at(a, i, 0), o = JSON.stringify({ alignment: v }); p.path ? doc.applyParaFormatInCellByPath(p.sec, p.par, K(p), o) : doc.applyParaFormat(p.sec, p.para, o); } }); [anchor, pos] = hold; rest(); mark();
    }
    async function photo(f) {
      if (!pos || busy || locked) return; const p = picked() ? order(anchor, pos)[1] : pos;
      try {
        const b = await bitmap(f, kind(await head(f), f.name)), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = canvas(b.width * k, b.height * k), png = /png|gif|svg/.test(f.type); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close();
        const bytes = new Uint8Array(await (await encode(c, png ? 'image/png' : 'image/jpeg', .9)).arrayBuffer()), i = sheets[rect(p).pageIndex].info; let room = (i.columns?.[0]?.width || i.width - i.marginLeft - i.marginRight), high = i.height * .5;
        let cellHigh = 1e9; if (p.path) { const r = rect(p).cellBounds; if (r) { room = Math.max(24, r.w - 8); cellHigh = r.h; if (r.h > 60) high = r.h - 8; } }
        const w = Math.min(room, c.width * .5, high * c.width / c.height), h = w * c.height / c.width; pos = p; anchor = null;
        edit(() => {
          if (p.path && !p.box && cellHigh < h + 8) { const t = table(), l = []; if (t) for (let i = 0; i < t.cellCount; i++) { const q = into(i), x = J(doc.getCellInfoByPath(q.sec, q.par, K(q))); if (x.row === t.row && x.rowSpan === 1) l.push({ cellIdx: i, heightDelta: Math.round((h + 8 - cellHigh) * PX) }); } if (l.length) doc.resizeTableCellsByPath(p.sec, p.par, K(p), JSON.stringify(l)); }
          const r = J(doc.insertPicture(p.sec, p.path ? p.par : p.para, plain(p), p.path ? K(p) : '', bytes, Math.round(w * PX), Math.round(h * PX), c.width, c.height, png ? 'png' : 'jpg', '')); if (!r.ok) throw Error('picture');
          if (!p.path) { doc.setPictureProperties(p.sec, r.paraIdx, r.controlIdx, '{"treatAsChar":true}'); pos = at(p, r.paraIdx, r.logicalOffset ?? p.off + 1); } // 글자처럼 글 사이에 놓는다
        }); free(c);
        sheets.forEach(s => { s.seen = false; }); refresh(); follow(); focus();
      } catch (e) { console.error(e); status('사진을 열지 못했어요. 다른 사진으로 해 주세요.'); }
    }
    // ---- 서명. 글 앞에 띄워서 글과 표 칸을 밀지 않는다 ----
    const HU = v => Math.round(v * PX), FRONT = { textWrap: 'InFrontOfText', restrictInPage: false, allowOverlap: true, vertAlign: 'Top', horzAlign: 'Left' }, L = o => JSON.stringify((o.path || []).map(c => ({ controlIndex: c.controlIndex, cellIndex: c.cellIndex, cellParaIndex: c.cellParaIndex }))); // 순서를 맞춰야 견줄 수 있다
    const floats = n => J(doc.getPageControlLayout(n)).controls.filter(c => c.type === 'image' && c.wrap === 'inFrontOfText' && c.w * c.h < sheets[n].w * sheets[n].h * .2).map(c => ({ page: n, sec: c.secIdx, para: c.paraIdx, ctrl: c.controlIdx, path: c.cellPath?.length ? c.cellPath : null, x: c.x, y: c.y, w: c.w, h: c.h }));
    const same2 = (o, page = o.page) => floats(page).find(f => f.sec === o.sec && f.para === o.para && f.ctrl === o.ctrl && L(f) === L(o));
    const getPic = o => J(o.path ? doc.getCellPicturePropertiesByPath(o.sec, o.para, L(o), o.ctrl) : doc.getPictureProperties(o.sec, o.para, o.ctrl));
    const setPic = (o, v) => o.path ? doc.setCellPicturePropertiesByPath(o.sec, o.para, L(o), o.ctrl, JSON.stringify(v)) : doc.setPictureProperties(o.sec, o.para, o.ctrl, JSON.stringify(v));
    const floatAt = (s, e) => { const r = s.box.getBoundingClientRect(), x = (e.clientX - r.left) / s.z, y = (e.clientY - r.top) / s.z; return floats(s.n).reverse().find(o => x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h); };
    // 같은 문단에 그림이 들고 나면 뒤에 있는 표의 번호가 바뀐다. 쓰던 칸의 자리도 맞춘다
    const shift = (p, sec, para, ctrl, d) => p.path && p.sec === sec && p.par === para && p.path[0].controlIndex >= ctrl ? { ...p, path: [{ ...p.path[0], controlIndex: p.path[0].controlIndex + d }, ...p.path.slice(1)] } : p;
    // 서명 o를 p가 있는 문단에 매고 page쪽의 (x, y)에 놓는다. 표 안이면 표를 품은 문단에 맨다. 칸에 매면 칸이 늘어난다
    // 표가 여러 쪽에 걸쳐 그 문단이 다른 쪽에 있으면 칸에 매되, 자리를 종이에서 재면 칸이 늘어나지 않는다. 칸 글의 맨 뒤에 매야 글자 자리를 바로 잰다
    function moor(o, p, page, x, y) {
      for (const t of p.path ? [{ para: p.par }, { para: p.par, path: p.path }] : [{ para: p.para }]) {
        if (o.sec !== p.sec || o.para !== t.para || L(o) !== L(t)) {
          const r = J(doc.relocateFloatingPicture(o.sec, o.para, L(o), o.ctrl, p.sec, t.para, t.path ? len(p) : doc.getLogicalLength(p.sec, t.para), L(t), 0, 0)); if (!r.ok) throw Error('relocate');
          if (!o.path) pos = shift(pos, o.sec, o.para, o.ctrl, -1); o = { sec: r.sec, para: r.paraIdx, ctrl: r.controlIdx, path: r.cellPath?.length ? r.cellPath : null }; if (!o.path) pos = shift(pos, o.sec, o.para, o.ctrl, 1);
        }
        setPic(o, t.path ? { ...FRONT, vertRelTo: 'Paper', horzRelTo: 'Paper', vertOffset: HU(y), horzOffset: HU(x) } : { ...FRONT, vertRelTo: 'Para', horzRelTo: 'Column', vertOffset: 0, horzOffset: 0 });
        const f = same2(o, page); if (!f) continue; if (!t.path) setPic(o, { vertOffset: HU(y - f.y), horzOffset: HU(x - f.x) });
        return same2(o, page) || null;
      }
      return null;
    }
    // 문서에서 서명할 자리를 모두 찾는다. 이미 서명이 놓인 자리는 full
    function places() {
      const out = [], seen = new Set();
      for (const q of ['서명', '서 명', '날인', '날 인', '인)', '인 )', '印', '㊞', '싸인']) for (const { a } of hits(q)) {
        const p = at(a, a.para, 0), k = JSON.stringify(p); if (seen.has(k)) continue; seen.add(k);
        try {
          const t = text(p, 0, len(p)), l = signs(t).map(s => { const r = rect(at(p, p.para, full(p, s.a))), e = rect(at(p, p.para, full(p, s.b))), one = e.pageIndex === r.pageIndex && Math.abs(e.y - r.y) < r.height; return s.after ? { p, page: e.pageIndex, x: e.x + 6, y: e.y, w: 0, h: e.height, box: e.cellBounds } : { p, page: r.pageIndex, x: r.x, y: r.y, w: one ? e.x - r.x : r.height * 4, h: r.height, box: r.cellBounds }; });
          if (!l.length && p.path && !p.box && /^\s*(서\s*명|날\s*인)\s*란?\s*$/.test(t)) { // '서명' 칸의 옆 칸이 비어 있으면 거기
            const q = cell(p, 1), row = c => J(doc.getCellInfoByPath(c.sec, c.par, K(c))).row; if (q && paras(q) === 1 && !text(q, 0, len(q)).trim() && row(p) === row(q)) { const r = rect(q), b = r.cellBounds; if (b) l.push({ p: q, page: r.pageIndex, x: b.x, y: b.y, w: b.w, h: b.h, box: b, cell: true }); }
          }
          out.push(...l);
        } catch (e) { /* 자리를 못 재는 곳은 건너뛴다 */ }
      }
      // 띄운 그림 하나는 가장 가까운 서명란 하나를 채운다
      for (const n of new Set(out.map(s => s.page))) for (const f of floats(n)) {
        const far = s => { const x = s.x + (s.w / 2 || 30), y = s.y + s.h / 2, d = Math.hypot(Math.max(f.x - x, 0, x - f.x - f.w), Math.max(f.y - y, 0, y - f.y - f.h)); return d > 14 ? 1e9 : d + Math.abs(f.y + f.h / 2 - y) / 100; };
        const s = out.filter(s => s.page === n).sort((a, b) => far(a) - far(b))[0]; if (s && far(s) < 1e9) s.full = true;
      }
      return out.sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
    }
    const open = () => places().filter(s => !s.full);
    function choose(o) { chosen = o; anchor = null; left = open().length; mark(); grab.focus({ preventScroll: true }); status('끌어서 옮기고, 모서리를 당겨 크기를 바꾸세요'); }
    function grasp() { const s = chosen && sheets[chosen.page]; grab.hidden = !s; if (s) Object.assign(grab.style, { left: s.box.offsetLeft + chosen.x * s.z + 'px', top: s.box.offsetTop + chosen.y * s.z + 'px', width: chosen.w * s.z + 'px', height: chosen.h * s.z + 'px' }); }
    async function seal(c, how, aim) { // 서명란이 있으면 그 자리에, 없으면 커서 자리에 넣는다
      if (!pos || busy || locked || sealing) return; const free1 = aim === 'spot' ? open() : [], goal = free1.find(s => same(s.p, pos) && s.p.para === pos.para) || free1[0], p = goal?.p || (picked() ? order(anchor, pos)[1] : pos), r = goal || (q => ({ page: q.pageIndex, x: q.x + 2, y: q.y, w: 0, h: q.height, box: q.cellBounds }))(rect(p));
      const s = sheets[r.page], b = r.box, lim = (v, a, z) => Math.max(a, Math.min(z, v));
      // 서명은 이름을 덮지 않게 '(서명)'이 시작하는 곳부터 오른쪽으로 쓰고, 도장은 '인)' 위에 겹쳐 찍는다
      const sign = how === 'sign', high = sign ? lim(b ? b.h * 1.2 : r.h * 2.2, 22, 40) : lim(b ? b.h * 1.6 : 48, 32, 48), start = r.cell ? r.x + 4 : r.x - 4, end = b ? b.x + b.w - 3 : s.w - 24;
      const z = Math.min(high / c.height, Math.max(48, Math.min(sign ? 110 : 60, end - start)) / c.width), w = c.width * z, h = c.height * z;
      const x = lim(!sign && r.w && !r.cell ? r.x + r.w - Math.min(r.w / 2, r.h) - w / 2 : r.cell || w < r.w ? r.x + r.w / 2 - w / 2 : r.w ? start : r.x, 4, Math.max(4, end - w)), y = lim(r.y + r.h / 2 - h / 2, 4, s.h - h - 4); let o = null; stamp = { c, how };
      // 보이는 크기의 6배까지만 담는다. 종이로 뽑아도 또렷하고 파일은 작다
      const k = Math.min(1, z * 6), img = canvas(c.width * k, c.height * k), pen = img.getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(c, 0, 0, img.width, img.height); let bytes; sealing = true; try { bytes = new Uint8Array(await (await encode(img, 'image/png')).arrayBuffer()); } finally { sealing = false; }
      const ok = edit(() => {
        const para = p.path ? p.par : p.para, i = J(doc.insertPicture(p.sec, para, p.path ? doc.logicalToTextOffset(p.sec, para, doc.getLogicalLength(p.sec, para)) : 0, '', bytes, HU(w), HU(h), img.width, img.height, 'png', '서명')); if (!i.ok) throw Error('picture');
        pos = shift(pos, p.sec, i.paraIdx, i.controlIdx, 1); o = moor({ sec: p.sec, para: i.paraIdx, ctrl: i.controlIdx, path: null }, shift(p, p.sec, i.paraIdx, i.controlIdx, 1), r.page, x, y); if (!o) throw Error('place');
      });
      free(img); if (!ok) return; sheets.forEach(q => { q.seen = false; }); refresh(); choose(o); show(o);
      status(goal ? '서명란에 넣었어요. 끌어서 옮기고, 모서리를 당겨 크기를 바꾸세요' : '커서 자리에 넣었어요. 끌어서 옮기고, 모서리를 당겨 크기를 바꾸세요');
    }
    function show(o) { // 넣은 자리를 화면 가운데로 보여 준다
      const s = sheets[o.page], y = s.box.getBoundingClientRect().top + (o.y + o.h / 2) * s.z, x = s.box.offsetLeft + (o.x + o.w / 2) * s.z; if (y < $('bar').getBoundingClientRect().bottom + 40 || y > innerHeight - 60) scrollBy({ top: y - innerHeight / 2 });
      if (x < view.scrollLeft + 40 || x > view.scrollLeft + view.clientWidth - 40) view.scrollLeft = x - view.clientWidth / 2;
    }
    function peel() { const o = chosen; if (!o) return; chosen = null; edit(() => { o.path ? doc.deleteCellPictureControlByPath(o.sec, o.para, L(o), o.ctrl) : doc.deletePictureControl(o.sec, o.para, o.ctrl); if (!o.path) pos = shift(pos, o.sec, o.para, o.ctrl, -1); }); loose(); }
    // 끄는 동안에는 테두리가 먼저 움직이고, 문서가 가벼우면 서명도 바로 따라온다
    function hold(e, size, fresh) { if (!chosen || busy) return; e.preventDefault(); grab.setPointerCapture(e.pointerId); held = { x: e.clientX, y: e.clientY, o: { ...chosen }, size, fresh }; }
    function live() {
      if (held.slow || held.frame) return; held.frame = requestAnimationFrame(() => {
        if (!held) return; held.frame = 0; const t = performance.now(), { o, base } = held;
        setPic(o, held.size ? { width: HU(chosen.w), height: HU(chosen.h) } : { horzOffset: base.horzOffset + HU(chosen.x - o.x), vertOffset: base.vertOffset + HU(chosen.y - o.y) }); draw(sheets[o.page], 1); held.slow = performance.now() - t > 40;
      });
    }
    grab.addEventListener('pointerdown', e => { if (e.button) return; e.stopPropagation(); hold(e, !!e.target.closest('.grip')); });
    grab.addEventListener('pointermove', e => {
      if (!held) return; const { o } = held, s = sheets[o.page], dx = (e.clientX - held.x) / s.z, dy = (e.clientY - held.y) / s.z;
      if (!held.moved) { if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 4) return; held.moved = true; keep(); held.base = getPic(o); held.slow = held.base.horzAlign !== 'Left' || held.base.vertAlign !== 'Top'; }
      if (held.size) { const k = Math.min((s.w - o.x) / o.w, Math.max(12 / Math.min(o.w, o.h), 1 + Math.max(dx / o.w, dy / o.h))); chosen = { ...o, w: o.w * k, h: o.h * k }; } else chosen = { ...o, x: o.x + dx, y: o.y + dy };
      grasp(); live();
    });
    ['pointerup', 'pointercancel'].forEach(t => grab.addEventListener(t, e => {
      if (!held) return; const h = held, now = chosen; held = null; cancelAnimationFrame(h.frame);
      if (!h.moved) { if (!h.fresh && !h.size && t === 'pointerup') { const s = sheets[h.o.page]; chosen = null; tap(e, s, true); } return; } // 고른 서명을 한 번 더 누르면 밑의 글을 고친다
      let o = null;
      try {
        if (h.size) { setPic(h.o, { width: HU(now.w), height: HU(now.h) }); o = same2(h.o); }
        else { // 놓은 자리의 쪽과 문단에 다시 맨다. 그래야 글이 밀릴 때 함께 움직인다
          const a = sheets[h.o.page], r = a.box.getBoundingClientRect(), cx = r.left + (now.x + now.w / 2) * a.z, cy = r.top + (now.y + now.h / 2) * a.z, s = sheets.find(q => { const b = q.box.getBoundingClientRect(); return cy >= b.top && cy <= b.bottom; }) || a, b = s.box.getBoundingClientRect();
          const mx = (cx - b.left) / s.z, my = (cy - b.top) / s.z, x = Math.max(0, Math.min(s.w - now.w, mx - now.w / 2)), y = Math.max(0, Math.min(s.h - now.h, my - now.h / 2));
          o = moor(h.o, spot(J(doc.hitTest(s.n, mx, my))), s.n, x, y); if (!o) throw Error('place');
        }
      } catch (x) { console.error(x); step(back, next); next.pop(); return status('여기에는 놓을 수 없어요.'); }
      chosen = null; refresh(); if (o) choose(o);
    }));
    grab.addEventListener('keydown', e => {
      const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], n = e.shiftKey ? 10 : 1;
      if (go && chosen) { e.preventDefault(); const o = chosen, b = getPic(o); edit(() => setPic(o, { horzOffset: b.horzOffset + HU(go[0] * n), vertOffset: b.vertOffset + HU(go[1] * n) })); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); peel(); }
      else if (e.key === 'Escape') { put(pos); focus(); }
      else if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? step(next, back) : step(back, next); }
    });
    function grid(rows, cols) {
      if (pos.path) return status('표 안에는 표를 넣을 수 없어요. 표 밖을 누른 뒤 넣어 주세요.');
      edit(() => { if (picked()) erase(); const r = J(doc.createTable(pos.sec, pos.para, plain(pos), rows, cols)); if (!r.ok) throw Error('table'); const p = { sec: pos.sec, par: r.paraIdx, para: 0, off: 0, path: [{ controlIndex: r.controlIdx, cellIndex: 0, cellParaIndex: 0 }] }; paras(p); pos = p; }); follow(); focus();
    }
    const into = (i, p = pos) => ({ ...p, para: 0, off: 0, path: [...p.path.slice(0, -1), { ...p.path.at(-1), cellIndex: i, cellParaIndex: 0 }] });
    function line(kind) {
      const t = table(); if (!t) return; const a = [pos.sec, pos.par, K(pos)], wide = () => J(doc.getTablePropertiesByPath(...a)).tableWidth;
      if (kind === 'row-' && t.rowCount < 2 || kind === 'col-' && t.colCount < 2) return status('마지막 줄은 지울 수 없어요.');
      edit(() => {
        const old = wide(), here = pos; ({ 'row+': () => doc.insertTableRowByPath(...a, t.row + t.rowSpan - 1, true), 'row-': () => doc.deleteTableRowByPath(...a, t.row), 'col+': () => doc.insertTableColumnByPath(...a, t.col + t.colSpan - 1, true), 'col-': () => doc.deleteTableColumnByPath(...a, t.col) })[kind]();
        const n = J(doc.getTableDimensionsByPath(a[0], a[1], K(into(0)))), k = old / J(doc.getTablePropertiesByPath(a[0], a[1], K(into(0)))).tableWidth;
        // 칸을 늘리거나 줄여도 표 전체 폭은 그대로 둔다. 종이 밖으로 나가지 않게
        if (kind[0] === 'c' && k !== 1) doc.resizeTableCellsByPath(a[0], a[1], K(into(0)), JSON.stringify(Array.from({ length: n.cellCount }, (_, i) => { const w = J(doc.getCellPropertiesByPath(a[0], a[1], K(into(0)), i)).width; return { cellIdx: i, widthDelta: Math.round(w * k) - w }; })));
        // 쓰던 칸에 그대로 있는다
        const row = Math.min(t.row, n.rowCount - 1), col = Math.min(t.col, n.colCount - 1); pos = into(0);
        for (let i = 0; i < n.cellCount; i++) { const q = into(i, here), c = J(doc.getCellInfoByPath(q.sec, q.par, K(q))); if (row >= c.row && row < c.row + c.rowSpan && col >= c.col && col < c.col + c.colSpan) { pos = q; break; } }
      }); focus();
    }
    function tool(k) {
      if (!pos) return wake(); const now = () => ({ ...chars(picked() ? at(order(anchor, pos)[0], order(anchor, pos)[0].para, order(anchor, pos)[0].off + 1) : pos), ...brush });
      if (/^(bold|italic|underline)$/.test(k)) style({ [k]: !now()[k] });
      else if (/^(left|center|right)$/.test(k)) { align(k === 'left' ? 'justify' : k); focus(); }
      else if (k === 'ink') pop('ink'); else if (k === 'photo') $('pic').click(); else if (k === 'table') $('tabler').showModal(); else if (k === 'sign') { $('sign-where').hidden = !open().length; signer.open(); }
      else if (k === 'find') { $('p-find').hidden = !$('p-find').hidden; if (!$('p-find').hidden) { $('p-find').scrollIntoView({ block: 'nearest', inline: 'nearest' }); $('q').focus(); $('q').select(); } else focus(); }
      else line(k);
    }

    // ---- 찾아 바꾸기 ----
    const hits = q => J(doc.searchAllText(q, false, true)).map(m => { const c = m.cellContext, path = c && (c.cellPath || [{ controlIndex: c.ctrlIdx, cellIndex: c.cellIdx, cellParaIndex: c.cellPara }]); return { a: path ? { sec: m.sec, par: c.parentPara, path, para: c.cellPara, off: m.charOffset } : { sec: m.sec, para: m.para, off: m.charOffset }, n: m.length }; }), list = () => $('q').value ? hits($('q').value) : [];
    function seek() { const l = list(), q = $('q').value; if (!l.length) { $('q-n').textContent = q ? '없어요' : ''; return; } found = { q, i: found.q === q ? (found.i + 1) % l.length : 0 }; const m = l[found.i]; put(at(m.a, m.a.para, full(m.a, m.a.off + m.n)), at(m.a, m.a.para, full(m.a, m.a.off))); $('q-n').textContent = `${found.i + 1}/${l.length}`; follow(); }
    $('p-find').addEventListener('submit', e => { e.preventDefault(); seek(); });
    $('q-all').addEventListener('click', () => { const q = $('q').value; if (!q) return; const n = list().length; if (!n) return void ($('q-n').textContent = '없어요'); let done = 0; edit(() => { done = J(doc.replaceAll(q, $('w').value, false)).count; pos = pos.path ? at(pos, 0, 0) : { sec: 0, para: 0, off: 0 }; anchor = null; }); $('q-n').textContent = `${done}곳 바꿨어요`; found.i = -1; });

    // ---- 파일 ----
    const ask = () => new Promise(r => { const d = $('locker'); $('pw').value = ''; d.returnValue = ''; d.onclose = () => r(d.returnValue === 'ok' ? $('pw').value : null); d.showModal(); $('pw').focus(); });
    async function load() { try { mod = await hangul(); Doc = await mod.load(p => status(pre ? `바로 쓰세요. 나머지 기능을 준비하고 있어요 ${p}%` : `편집기 준비하는 중 ${p}%`)); } catch (e) { throw new Say('한글 여는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); } }
    async function start(name, make, auto) { // auto: 들어오면 미리 깔아 두는 빈 종이
      began = true;
      if (busy || ((typed() && !auto || doc && !clean) && !confirm('고친 내용이 사라져요. 다른 문서를 열까요?'))) return;
      busy = opening = true; bar(); $('errs').replaceChildren(); if (!auto) status('문서 여는 중');
      try {
        await load(); if (!auto) status('문서 여는 중'); const got = await make(), d = got.doc; if (!d.pageCount()) throw new Say('내용이 없는 파일이에요.');
        const letters = mod.fonts([...new Set(d.getTextFileText() + '가나다라마바사아자차카타파하0123456789')].join('')); if (!auto) await letters; // 빈 종이는 글꼴을 기다리지 않는다
        if (doc) { eye.disconnect(); sheets.forEach(s => { s.box.remove(); if (s.pic) free(s.pic); }); sheets = []; doc.free(); }
        doc = d; it = { name, type: got.type, pw: got.pw }; locked = !!got.locked; back = []; next = []; pos = anchor = brush = null; clean = true; zoom = 1; made = null; mine = ''; chosen = null; $('done').hidden = true; $('p-find').hidden = true;
        $('first')?.remove(); if (!auto) $('invite')?.remove(); $('doc-name').textContent = name === '새 문서.hwp' ? '제목 없는 문서' : name; document.querySelectorAll('[data-out=hwp],[data-out=hwpx]').forEach(b => { b.hidden = locked; });
        // 휴대폰에서는 종이 여백을 빼고 글 폭에 맞춰 크게 보인다
        const i = J(doc.getPageInfo(0)), body = i.width - i.marginLeft - i.marginRight; if (view.clientWidth < 600 && body > 100) zoom = Math.min(1.6, Math.max(1, i.width / (body + 32)));
        lay(); if (zoom > 1) view.scrollLeft = (i.marginLeft - 16) * sheets[0].z; busy = false; if (locked && pre) leave(); if (locked) status('고칠 수 없게 만든 배포용 문서예요. 보고 PDF로 저장할 수만 있어요.'); else { const p = { sec: 0, para: 0, off: 0 }; if (pre && auto) hand(p); else { if (pre) leave(); put(p); } status(it.name === '새 문서.hwp' ? auto && !eager ? '종이를 눌러 바로 쓰거나, 한글 파일을 열어 보세요' : '바로 쓰세요' : WRITE); if (auto ? eager : matchMedia('(pointer:fine)').matches) focus(); if (auto && eager) $('invite')?.remove(); }
        sheets.forEach(s => draw(s));
      } catch (e) { console.error(e); status(''); $('errs').replaceChildren(banner(auto ? why(e) : `${name}: ${why(e)}`)); if (!doc) began = false; }
      busy = opening = false; bar(); const q = queue; queue = null; q?.();
    }
    const empty = auto => start('새 문서.hwp', async () => { const d = Doc.createEmpty(); d.createBlankDocument(); return { doc: d, type: 'hwp', pw: null }; }, auto);
    // 들어오면 빈 종이를 미리 준비한다. 그동안 연 파일이 있으면 그 파일이 먼저다
    async function warm() { if (doc || began) return; try { await load(); } catch (e) { status(''); $('errs').replaceChildren(banner(why(e))); return; } if (!doc && !began) await empty(true); }
    function wake() { eager = true; early(); if (!opening) { status('편집기 준비하는 중'); warm(); } }
    const coming = drop(function take(files) { const f = files[0]; if (!f) return void warm(); if (opening) { queue = () => take(files); return; } start(f.name, async () => {
      const type = kind(await head(f), f.name); if (type === 'pdf') throw new Say('PDF는 PDF 편집 도구에서 열어 주세요.'); if (type !== 'hwp') throw new Say('한글 파일(hwp, hwpx)만 열 수 있어요.');
      const bytes = new Uint8Array(await f.arrayBuffer()); let d, pw = null;
      const bad = m => new Say(m.includes('EMPTY_FILE') ? '내용이 없는 파일이에요.' : '이 한글 파일은 열지 못했어요. 파일이 깨졌거나 오래된 형식일 수 있어요.');
      try { d = new Doc(bytes); } catch (e) {
        if (!String(e?.message || e).includes('비밀번호')) throw bad(String(e?.message || e));
        for (let n = 0; !d; n++) { $('pw-bad').hidden = !n; pw = await ask(); if (pw === null) throw new Say('비밀번호가 있어야 열 수 있어요.'); try { d = Doc.openWithPassword(bytes, pw); } catch (x) { if (!/비밀번호|암호/.test(String(x?.message || x))) throw bad(String(x?.message || x)); } }
      }
      // 만든 사람이 고치지 못하게 잠근 배포용 문서는 풀지 않고 보기만 한다
      const type2 = d.getSourceFormat() === 'hwpx' ? 'hwpx' : 'hwp'; if (J(d.convertToEditable()).converted) { d.free(); return { doc: pw === null ? new Doc(bytes) : Doc.openWithPassword(bytes, pw), type: type2, pw, locked: true }; }
      return { doc: d, type: type2, pw };
    }); });
    $('blank').addEventListener('click', () => { if (!opening) empty(); });

    // ---- 저장 ----
    const TYPES = { hwp: 'application/x-hwp', hwpx: 'application/hwp+zip', pdf: 'application/pdf' };
    async function out(type) {
      if (busy || !doc) return; busy = true; bar(); status('저장하는 중'); await new Promise(r => setTimeout(r, 30));
      try {
        let bytes, warn = '';
        if (type === 'pdf') { const r = await mod.toPdf(doc.exportHwp(), await pdfLib(), status); bytes = r.pdf; if (r.cut.length) warn = `${r.cut.join(', ')}쪽의 그림이 종이 밖으로 나가 잘렸어요.`; }
        else {
          const lock = it.pw !== null; bytes = type === 'hwpx' ? lock ? doc.exportHwpxWithPassword(it.pw) : doc.exportHwpx() : lock ? doc.exportHwpWithPassword(it.pw) : doc.exportHwp();
          // 저장한 파일을 다시 열어 글과 쪽수가 그대로인지 본다
          let again; try { again = lock ? Doc.openWithPassword(bytes, it.pw) : new Doc(bytes); if (again.getTextFileText() !== doc.getTextFileText()) warn = '저장한 파일을 다시 열어 보니 글이 조금 달라요. 원본도 함께 보관하세요.'; else if (again.pageCount() !== doc.pageCount()) warn = `저장한 파일을 다시 열면 ${again.pageCount()}쪽이에요. 쪽이 나뉘는 곳을 확인하세요.`; } finally { again?.free(); }
        }
        made = { blob: new Blob([bytes], { type: TYPES[type] }), name: `${stem(it.name)}${it.name === '새 문서.hwp' ? '' : '_수정'}.${type}` }; if (type !== 'pdf') clean = true; save(made.blob, made.name); if (type === 'pdf' && it.name === '새 문서.hwp') clean = true;
        $('out').textContent = '저장했어요'; $('detail').textContent = `${made.name} · ${doc.pageCount()}쪽 · ${P.size(made.blob.size)}`; $('note').hidden = !warn; $('note').firstElementChild.textContent = warn; $('done').hidden = false; status('저장했어요');
      } catch (e) { console.error(e); status('저장하지 못했어요. 다시 해 주세요.'); }
      busy = false; bar();
    }
    $('save').addEventListener('click', () => doc ? pop('save') : wake()); $('get').addEventListener('click', () => made && save(made.blob, made.name));
    document.querySelectorAll('[data-out]').forEach(b => b.addEventListener('click', () => { pop(); out(b.dataset.out); }));

    // ---- 단추 아래로 펼치는 창 ----
    const POPS = { save: $('save'), ink: document.querySelector('[data-do=ink]') };
    function pop(name) { // 이름이 없으면 모두 닫는다
      for (const [k, b] of Object.entries(POPS)) {
        const p = $('p-' + k), show = k === name && p.hidden; p.hidden = !show; b.setAttribute('aria-expanded', show); if (!show) continue;
        const a = $('bar').getBoundingClientRect(), r = b.getBoundingClientRect(); p.style.top = r.bottom - a.top + 4 + 'px'; p.style.left = Math.max(8, Math.min(r.left - a.left, a.width - p.offsetWidth - 8)) + 'px';
      }
    }
    document.addEventListener('pointerdown', e => { if (!e.target.closest?.('.pop,#save,[data-do=ink]')) pop(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') pop(); });

    // ---- 앱으로 설치. 컴퓨터의 크롬·엣지에서만, 한 번 저장해 본 뒤에 보여 준다 ----
    let offer = null; addEventListener('beforeinstallprompt', e => { if (!root.launchQueue || !matchMedia('(pointer:fine)').matches) return; e.preventDefault(); offer = e; $('install').hidden = false; });
    $('install').addEventListener('click', async () => { if (!offer) return; offer.prompt(); await offer.userChoice; offer = null; $('install').hidden = true; });
    addEventListener('appinstalled', () => { $('install').hidden = true; });

    // ---- 단추 ----
    // 파일을 고르는 동안 여는 기능을 미리 받는다
    $('drop').addEventListener('click', () => { hangul().then(m => m.load(() => {})).catch(() => {}); });
    picker = root.Color.mount($('p-color'), { value: { color: '#000000' }, sets: SETS, change: (c, _, more) => { if (!more) style({ textColor: c }); } });
    $('p-color').addEventListener('change', e => { if (e.target.type === 'color') style({ textColor: e.target.value }); });
    FONTS.forEach(f => $('font').add(new Option(f, f)));
    $('bar').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.target.closest('button')) e.preventDefault(); });
    document.querySelectorAll('[data-do]').forEach(b => b.addEventListener('click', () => tool(b.dataset.do)));
    $('undo').addEventListener('click', () => { step(back, next); follow(); }); $('redo').addEventListener('click', () => { step(next, back); follow(); });
    $('zoom-in').addEventListener('click', () => { zoom = Math.min(4, zoom * 1.25); refresh(); follow(); }); $('zoom-out').addEventListener('click', () => { zoom = Math.max(.5, zoom / 1.25); refresh(); follow(); }); toast();
    $('size').addEventListener('change', () => { const v = Number($('size').value); if (v >= 1 && v <= 400) { style({ fontSize: Math.round(v * 100) }); focus(); } });
    $('font').addEventListener('change', () => { if (doc) { style({ fontId: doc.findOrCreateFontId($('font').value), fontFamily: $('font').value }); focus(); } });
    const signer = root.Sign.mount((c, how) => seal(c, how, $('sign-where').hidden ? 'spot' : where));
    document.querySelectorAll('[data-where]').forEach(b => b.addEventListener('click', () => { where = b.dataset.where; document.querySelectorAll('[data-where]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
    $('sign-next').addEventListener('click', () => stamp && seal(stamp.c, stamp.how, 'spot')); $('sign-del').addEventListener('click', peel);
    $('pic').addEventListener('change', () => { const f = $('pic').files[0]; $('pic').value = ''; if (f) photo(f); });
    $('tabler').addEventListener('close', () => { const d = $('tabler'); if (d.returnValue === 'ok') { const n = id => Math.min(50, Math.max(1, Math.round(Number($(id).value)) || 1)); grid(n('t-rows'), Math.min(20, n('t-cols'))); } d.returnValue = ''; });
    // 표 크기를 칸 그림에서 고른다. 누르면 바로 들어간다
    const cells = [...$('t-grid').children], size2 = e => { const i = cells.indexOf(document.elementFromPoint(e.clientX, e.clientY)); if (i < 0) return false; $('t-rows').value = Math.floor(i / 10) + 1; $('t-cols').value = i % 10 + 1; tint(); return true; };
    const tint = () => { const r = Number($('t-rows').value), c = Number($('t-cols').value); cells.forEach((x, i) => x.classList.toggle('is-on', i / 10 < r && i % 10 < c)); }; tint();
    $('t-grid').addEventListener('pointermove', size2); $('t-grid').addEventListener('click', e => { if (size2(e)) $('tabler').close('ok'); }); ['t-rows', 't-cols'].forEach(i => $(i).addEventListener('input', tint));
    // 컴퓨터에서는 들어오자마자, 휴대폰에서는 종이를 누를 때 준비한다(약 9MB)
    if (!coming && matchMedia('(pointer:fine)').matches && !navigator.connection?.saveData) warm();
    let wide = 0; new ResizeObserver(() => { if (doc && view.clientWidth !== wide) { wide = view.clientWidth; refresh(); } }).observe(view);
    document.fonts.addEventListener('loadingdone', () => { if (doc) refresh(); }); // 새로 쓴 글자의 글꼴이 늦게 오면 다시 그린다
    addEventListener('beforeunload', e => { if (!clean) e.preventDefault(); });
    if (/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) document.querySelector('meta[name=viewport]').content += ',maximum-scale=1';
  };
})(typeof window !== 'undefined' ? window : globalThis);
