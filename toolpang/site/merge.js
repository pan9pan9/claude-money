// PDF 합치기. papers.js, compress.js, pages.js, page-mark.js 다음에 불러온다.
// 모든 것은 쪽 목록 하나(pages)로 다룬다. 파일 줄은 이어진 같은 파일의 쪽을 묶어 보여 주는 것이다.
(root => {
  // ---- 화면 없이 검사할 수 있는 계산 ----
  // 이어진 같은 파일의 쪽을 한 줄로 묶는다. 빈 쪽은 하나씩 따로
  function runs(pages) { const out = []; for (const p of pages) { const l = out.at(-1); if (l && p.it && l.it === p.it) l.pages.push(p); else out.push({ it: p.it, pages: [p] }); } return out; }
  // 양면으로 뽑을 때 파일마다 새 종이에서 시작하게, 홀수 쪽으로 끝난 파일 뒤에 빈 쪽을 넣는다
  function duplex(pages, blank) { const out = []; runs(pages).forEach((r, i) => { if (i && r.it && out.length % 2) out.push(blank(out.at(-1))); out.push(...r.pages); }); return out; }
  // 한 파일에서 쓸 쪽을 다시 고른다. 남은 쪽은 자리와 방향을 그대로 두고, 되살린 쪽은 같은 파일의 바로 앞쪽 뒤에 넣는다
  function choose(pages, it, want, make) {
    const first = pages.findIndex(p => p.it === it), set = new Set(want), had = new Set(pages.filter(p => p.it === it).map(p => p.n)), out = pages.filter(p => p.it !== it || set.has(p.n));
    for (const n of [...set].filter(n => !had.has(n)).sort((a, b) => a - b)) {
      let at = -1, best = 0; out.forEach((p, i) => { if (p.it === it && p.n < n && p.n > best) { best = p.n; at = i + 1; } });
      if (at < 0) at = out.findIndex(p => p.it === it); if (at < 0) at = Math.min(Math.max(0, first), out.length); out.splice(at, 0, make(n));
    }
    return out;
  }
  // 파일 이름순. 1, 2, 10처럼 숫자는 수로 센다. 빈 쪽은 바로 앞 파일을 따라간다
  const order = new Intl.Collator('ko', { numeric: true }).compare;
  function byName(pages) { const sets = []; for (const r of runs(pages)) if (r.it || !sets.length) sets.push({ name: r.it ? r.it.name.normalize('NFC').replace(/\.[^.]+$/, '') : '', pages: [...r.pages] }); else sets.at(-1).pages.push(...r.pages); return sets.sort((a, b) => order(a.name, b.name)).flatMap(s => s.pages); }
  const api = { runs, duplex, choose, byName };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const P = root.Papers, { open, shot, pdfLib, mover, crop, drop, save, stem, banner, why, encode, jpeg, el, free, shrink } = P.inside, { sorter, board, follow, sender, blank, thumb } = root.Pages, $ = id => document.getElementById(id);
  const PHOTO = { max: 2400, q: .86 }, TIGHT = [{ max: 2400, q: .82 }, { max: 1800, q: .72 }, { max: 1300, q: .6 }, { max: 1000, q: .5 }, { max: 800, q: .42 }];

  // 쪽 목록대로 새 PDF를 만든다. flat이 있으면 PDF 쪽을 그 해상도의 그림으로 바꾼다
  async function build(pages, set, flat, tell) {
    const L = await pdfLib(), { PDFDocument, degrees } = L, out = await PDFDocument.create(), move = mover(L), ready = new Map(); let pics = 0, done = 0;
    // 같은 파일의 쪽은 한꺼번에 옮겨야 글꼴과 그림이 겹쳐 들어가지 않는다
    if (!flat) for (const it of new Set(pages.map(p => p.it).filter(it => it && it.lib))) { const all = pages.filter(p => p.it === it), bad = await move.risky(it, all.map(p => p.n)), mine = all.filter(p => !bad.has(p.n)); if (mine.length) (await move.carry(out, it, mine.map(p => p.n), { crop: crop(it.doc) })).forEach((c, i) => ready.set(mine[i].id, c)); }
    let last = [595.28, 841.89];
    for (const p of pages) {
      const c = ready.get(p.id);
      if (c) { c.setRotation(degrees((((c.getRotation().angle + p.rot) % 360) + 360) % 360)); out.addPage(c); }
      else if (p.blank) out.addPage(p.rot % 180 ? [p.blank[1], p.blank[0]] : p.blank);
      else if (p.it.photo) {
        const b = await createImageBitmap(p.it.master), k = Math.min(1, PHOTO.max / Math.max(b.width, b.height)), side = p.rot % 180, w = b.width * k, h = b.height * k, v = document.createElement('canvas'), x = v.getContext('2d'); v.width = Math.round(side ? h : w); v.height = Math.round(side ? w : h);
        x.fillStyle = '#fff'; x.fillRect(0, 0, v.width, v.height); x.imageSmoothingQuality = 'high'; x.translate(v.width / 2, v.height / 2); x.rotate(p.rot * Math.PI / 180); x.drawImage(b, -w / 2, -h / 2, w, h); b.close();
        const im = await out.embedJpg(await (await jpeg(v, PHOTO.q)).arrayBuffer()), at = sheet(v.width, v.height, set.fit); free(v); out.addPage([at.W, at.H]).drawImage(im, { x: at.x, y: at.y, width: at.w, height: at.h });
      } else {
        const dpi = flat ? flat.pdf : 200, v = await shot(p.it, p.n, dpi, p.rot), g = (await p.it.doc.getPage(p.n)).getViewport({ scale: 1 }), side = p.rot % 180, W = side ? g.height : g.width, H = side ? g.width : g.height;
        const im = await out.embedJpg(await (await jpeg(v, flat ? flat.pq : .85)).arrayBuffer()); free(v); out.addPage([W, H]).drawImage(im, { x: 0, y: 0, width: W, height: H }); pics++;
      }
      tell(++done, pages.length);
    }
    if (set.num) await root.PageMark.numbers(L, out, set.num);
    return { blob: new Blob([await move.finish(out)], { type: 'application/pdf' }), pics };
  }
  // 사진을 놓을 종이. 여백을 두거나, A4에 꽉 차게, 또는 사진 모양 그대로
  function sheet(w, h, fit) {
    if (fit === 'own') { const k = 841.89 / Math.max(w, h); return { W: w * k, H: h * k, w: w * k, h: h * k, x: 0, y: 0 }; }
    if (fit !== 'full') return P.a4(w, h);
    const [W, H] = w > h ? [841.89, 595.28] : [595.28, 841.89], k = Math.min(W / w, H / h); return { W, H, w: w * k, h: h * k, x: (W - w * k) / 2, y: (H - h * k) / 2 };
  }
  // 정한 용량에 맞춘다. 안에 든 사진부터 줄이고, 그래도 크면 PDF 쪽을 그림으로 바꾼다
  async function make(pages, set, limit, tell) {
    let r = await build(pages, set, null, (a, b) => tell(`PDF 만드는 중 ${a}/${b}`)), best = r; if (!limit || r.blob.size <= limit) return best;
    const data = new Uint8Array(await r.blob.arrayBuffer());
    for (const s of TIGHT) { const b = await shrink(data, s, (a, n) => tell(`사진 줄이는 중 ${a}/${n}`)); if (b.size < best.blob.size) best = { ...r, blob: b, less: true }; if (best.blob.size <= limit) return best; }
    if (pages.some(p => p.it && !p.it.photo)) for (const s of P.STEPS.filter(s => s.pdf)) {
      let f = await build(pages, set, s, (a, b) => tell(`쪽을 그림으로 바꾸는 중 ${a}/${b}`)); if (f.blob.size > limit) f = { ...f, blob: await shrink(new Uint8Array(await f.blob.arrayBuffer()), { max: s.max, q: s.q }, () => {}) };
      if (f.blob.size < best.blob.size) best = f; if (best.blob.size <= limit) break;
    }
    return best;
  }

  P.join = () => {
    let pages = [], back = [], busy = false, made = null, view = 'file', now = null; const errs = [];
    const status = t => { $('status').textContent = t; }, stale = () => { made = null; $('done').hidden = true; $('go').hidden = false; $('send').hidden = true; };
    const put = next => { back.push(pages); if (back.length > 60) back.shift(); pages = next; stale(); paint(); };
    const bar = follow(), show = sender(() => [new File([made.blob], name(), { type: 'application/pdf' })], () => status('보내지 못했어요. 다시 저장하기를 눌러 주세요.'));
    const grid = board($('grid'), { on: () => !busy, name: (p, i) => String(i + 1), picked: tools, sort: put });
    const chooser = board($('pick-grid'), { on: () => true, name: p => String(p.n), picked: () => { $('pick-n').value = P.ranges(chooser.now().map(p => p.n)); ready(); } });
    const num = () => $('num').checked ? { at: $('num-at').value, form: $('num-form').value, skip: $('num-skip').checked ? 1 : 0 } : null;

    async function face(it) { it.thumb ||= await thumb({ it, n: 1, rot: 0 }, 160); }
    function rows() {
      const list = runs(pages);
      $('list').replaceChildren(...list.map((r, i) => {
        const li = $('row').content.firstElementChild.cloneNode(true), q = s => li.querySelector(s), name = r.it ? r.it.name : '빈 쪽', used = r.pages.length;
        if (r.it) { const c = document.createElement('canvas'), t = r.it.thumb, rot = used === r.it.pages || r.it.photo ? r.pages[0].rot : 0, side = rot % 180, x = c.getContext('2d'); c.width = side ? t.height : t.width; c.height = side ? t.width : t.height; x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(t, -t.width / 2, -t.height / 2); q('.file-pic').append(c); }
        q('strong').textContent = name; q('.file-info').textContent = !r.it ? '양면 인쇄나 구분용' : r.it.photo ? '사진 · ' + P.size(r.it.bytes) : used === r.it.pages ? `${used}쪽 · ${P.size(r.it.bytes)}` : `${r.it.pages}쪽 중 ${P.ranges(r.pages.map(p => p.n))}쪽만`;
        li.querySelectorAll('[data-do]').forEach(b => { const d = b.dataset.do; b.setAttribute('aria-label', name + ' ' + b.title); if (d === 'pick') b.classList.toggle('is-gone', !r.it || r.it.pages < 2); if (d === 'turn') b.classList.toggle('is-gone', !r.it); b.disabled = busy || d === 'up' && !i || d === 'down' && i === list.length - 1; b.addEventListener('click', () => act(d, i)); });
        return li;
      }));
    }
    function tools() {
      const n = grid.picked.size, on = id => grid.picked.has(id.id); document.querySelectorAll('.page-tools [data-do]').forEach(b => { const d = b.dataset.do; b.disabled = busy || !(d === 'all' || d === 'blank' ? pages.length : d === 'undo' ? back.length : d === 'drop' ? n && n < pages.length : d === 'up' ? n && !on(pages[0]) : d === 'down' ? n && !on(pages.at(-1)) : n); });
      $('all-t').textContent = pages.length && n === pages.length ? '모두 풀기' : '모두 고르기'; $('grid-say').textContent = n ? `${n}쪽 고름` : matchMedia('(pointer: coarse)').matches ? '누르면 고르고, 길게 눌러 끌면 옮겨져요.' : '누르면 고르고, 끌면 옮겨져요.';
    }
    function paint() {
      const files = new Set(pages.map(p => p.it).filter(Boolean)).size, total = $('duplex').checked ? duplex(pages, () => ({})).length : pages.length;
      $('views').hidden = !pages.length; $('list').hidden = view !== 'file'; $('board').hidden = view !== 'page' || !pages.length; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
      if (view === 'file') rows(); else grid.set(pages); tools();
      $('go').textContent = files > 1 ? '합쳐서 저장' : 'PDF로 저장'; $('go').disabled = busy || !pages.length; $('sum').textContent = pages.length ? `파일 ${files}개 · ${total}쪽` : '파일을 넣어 주세요'; $('undo-file').hidden = view !== 'file' || !back.length || busy; const by = $('by-name'); if (by) { by.hidden = view !== 'file' || files < 2 || busy; by.disabled = !by.hidden && byName(pages).every((p, i) => p === pages[i]); }
      const v = $('limit').value; $('opt-say').textContent = [v === '0' ? '용량 제한' : v === 'own' ? '용량 직접 정함' : v + 'MB 아래로 맞춤', $('num').checked ? '쪽 번호 넣음' : '쪽 번호', '파일 이름'].join('·');
      $('errs').replaceChildren(...errs.map(banner)); bar(`모두 ${total}쪽`, $('go'));
    }
    const undo = () => { if (!back.length || busy) return; pages = back.pop(); stale(); paint(); };
    function act(d, i) {
      if (busy) return; const list = runs(pages), r = list[i];
      if (d === 'up' || d === 'down') { const j = i + (d === 'up' ? -1 : 1); [list[i], list[j]] = [list[j], list[i]]; put(list.flatMap(x => x.pages)); }
      if (d === 'del') put(pages.filter(p => !r.pages.includes(p)));
      if (d === 'turn') put(pages.map(p => r.pages.includes(p) ? { ...p, rot: (p.rot + 90) % 360 } : p));
      if (d === 'pick') pickPages(r.it);
    }
    // 큰 화면이든 휴대폰이든 파일 하나에서 쓸 쪽을 눌러 고른다
    function pickPages(it) {
      now = it; const had = pages.filter(p => p.it === it), all = Array.from({ length: it.pages }, (_, i) => ({ id: i + 1, it, n: i + 1, rot: had.find(p => p.n === i + 1)?.rot || 0 }));
      chooser.now = () => all.filter(p => chooser.picked.has(p.id)); $('pick-name').textContent = it.name; $('picker').showModal(); chooser.set([]); chooser.set(all); chooser.pick(had.map(p => p.n)); $('pick-n').value = P.ranges(had.map(p => p.n)); $('picker').querySelector('.pick-scroll').scrollTop = 0; ready();
    }
    function ready() { const n = chooser.picked.size; $('pick-ok').disabled = !n; $('pick-ok').textContent = n ? `${n}쪽 쓰기` : '쪽을 골라 주세요'; $('pick-all').textContent = n === now.pages ? '모두 풀기' : '모두 고르기'; }
    $('pick-n').addEventListener('input', e => { e.stopPropagation(); const r = P.range($('pick-n').value, now.pages); chooser.pick(r || []); ready(); });
    $('pick-n').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('pick-ok').click(); } });
    $('pick-all').addEventListener('click', () => chooser.all()); $('pick-no').addEventListener('click', () => $('picker').close());
    $('pick-ok').addEventListener('click', () => { const want = chooser.now().map(p => p.n); $('picker').close(); const had = pages.filter(p => p.it === now).map(p => p.n); if (P.ranges(want) !== P.ranges(had)) put(choose(pages, now, want, n => root.Pages.pages({ pages: 1 }).map(p => ({ ...p, it: now, n }))[0])); });
    $('picker').addEventListener('close', () => chooser.set([]));

    sorter($('list'), { row: true, on: () => !busy, group: li => [li], drop([li], before) { const list = runs(pages), at = [...$('list').children], a = list[at.indexOf(li)], b = before ? list[at.indexOf(before)] : null; put(root.Pages.drop(list, r => r === a, b).flatMap(r => r.pages)); } });
    document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; paint(); }));
    document.querySelectorAll('.page-tools [data-do]').forEach(b => b.addEventListener('click', () => {
      const d = b.dataset.do, on = p => grid.picked.has(p.id); if (busy) return;
      if (d === 'all') grid.all(); if (d === 'undo') undo(); if (d === 'up' || d === 'down') put(root.Pages.shift(pages, on, d === 'up' ? -1 : 1)); if (d === 'turn') put(pages.map(p => on(p) ? { ...p, rot: (p.rot + 90) % 360 } : p)); if (d === 'drop') put(pages.filter(p => !on(p)));
      if (d === 'blank') { const at = pages.findLastIndex(on), i = at < 0 ? pages.length : at + 1; sizeOf(pages[i - 1]).then(s => { const p = blank(s); put([...pages.slice(0, i), p, ...pages.slice(i)]); grid.card(p.id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); }
    }));
    $('undo-file').addEventListener('click', undo); $('by-name')?.addEventListener('click', () => { if (!busy) put(byName(pages)); });
    document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !$('picker').open && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && back.length) { e.preventDefault(); undo(); } });
    // 빈 쪽은 바로 앞쪽과 같은 크기로
    async function sizeOf(p) { if (!p) return [595.28, 841.89]; if (p.blank) return p.rot % 180 ? [p.blank[1], p.blank[0]] : p.blank; if (p.it.photo) { const side = p.rot % 180, t = p.it.thumb, a = sheet(side ? t.height : t.width, side ? t.width : t.height, $('fit').value); return [a.W, a.H]; } const v = (await p.it.doc.getPage(p.n)).getViewport({ scale: 1 }); return p.rot % 180 ? [v.height, v.width] : [v.width, v.height]; }

    drop(async files => {
      if (busy || !files.length) return; busy = true; errs.length = 0; stale(); paint(); const came = [];
      for (const [n, f] of files.entries()) {
        const at = files.length > 1 ? ` (파일 ${n + 1}/${files.length})` : ''; status('파일 여는 중' + at);
        try { const it = await open(f, t => status(t + at)); await face(it); came.push(...root.Pages.pages(it)); if (it.cut && it.cut.length) errs.push(`${f.name}: ${it.cut.join(', ')}쪽의 그림이 쪽 아래로 잘렸을 수 있어요. 완성된 파일을 확인해 주세요.`); } catch (e) { errs.push(f.name + ': ' + why(e)); }
        if (n % 5 === 4) { const keep = pages; pages = [...pages, ...came]; paint(); pages = keep; }
      }
      busy = false; status(''); if (came.length) { if (pages.length) back.push(pages); pages = [...pages, ...came]; } paint();
    });
    const name = () => P.safeName($('name').value, '합친 파일') + '.pdf';
    ['limit', 'mb', 'num', 'num-at', 'num-form', 'num-skip', 'duplex', 'fit'].forEach(i => $(i).addEventListener('input', () => { $('own').hidden = $('limit').value !== 'own'; $('num-set').hidden = !$('num').checked; stale(); paint(); }));
    $('go').addEventListener('click', async () => {
      const v = $('limit').value, mb = v === 'own' ? Number($('mb').value) : Number(v); if (busy || !pages.length) return;
      if (v === 'own' && !(mb > 0 && mb <= 500)) { status('용량 제한을 0보다 크게 넣어 주세요.'); return; }
      busy = true; stale(); paint(); status('PDF 만드는 중');
      try {
        let list = pages; if ($('duplex').checked) { list = duplex(pages, p => ({ ...blank(null), like: p })); for (const p of list) if (p.like) { p.blank = await sizeOf(p.like); delete p.like; } }
        made = await make(list, { num: num(), fit: $('fit').value }, mb * 1e6, status); const before = [...new Set(pages.map(p => p.it).filter(Boolean))].reduce((a, i) => a + i.bytes, 0), over = mb && made.blob.size > mb * 1e6;
        $('out').textContent = P.size(made.blob.size); $('detail').textContent = `${list.length}쪽 · 원래 ${P.size(before)}`; $('note').hidden = !(over || made.pics || made.less);
        $('note').firstElementChild.textContent = over ? `${mb}MB보다 작게 줄이지 못했어요. 파일을 나눠서 만들어 주세요.` : [made.less && `${mb}MB 아래로 맞추려고 사진 화질을 낮췄어요. 원래 화질이 필요하면 '용량 제한'을 '제한 없음'으로 바꾸고 다시 저장하세요.`, made.pics && `${made.pics}쪽은 그림으로 바꿨어요. 그 쪽은 글자를 선택하거나 검색할 수 없으니 작은 글자가 잘 보이는지 확인하세요.`].filter(Boolean).join(' ');
        $('done').hidden = false; $('go').hidden = true; status(''); show(); $('get').click();
      } catch (e) { console.error(e); stale(); status('PDF를 만들지 못했어요. 파일 수를 줄여 다시 해 주세요.'); }
      busy = false; paint();
    });
    $('get').addEventListener('click', () => { if (made) save(made.blob, name()); });
    paint();
  };
})(typeof window !== 'undefined' ? window : globalThis);
