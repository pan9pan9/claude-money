// PDF 나누기와 쪽 정리. papers.js, pages.js 다음에 불러온다.
(root => {
  // '1-3, 4-7'을 묶음마다 쪽 번호 목록으로. 잘못 쓴 곳이 있으면 null
  function groups(text, total, range) { const list = text.split(',').map(t => t.trim()).filter(Boolean).map(t => range(t, total)); return list.length && list.every(Boolean) ? list : null; }
  const api = { groups };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const P = root.Papers, { open, shot, pdfLib, mover, crop, drop, save, stem, banner, why, jpeg, free } = P.inside, { board, follow, sender, shift } = root.Pages, $ = id => document.getElementById(id);
  // 고른 쪽을 새 PDF로. pages: [{ n, rot }]. 뺀 쪽의 내용이 섞여 있는 쪽은 보이는 만큼만 그림으로 담는다. pics는 그림이 된 쪽 수
  async function bind(it, pages) {
    const L = await pdfLib(), { PDFDocument, degrees } = L, out = await PDFDocument.create(), move = mover(L), bad = it.lib && await move.risky(it, pages.map(p => p.n)), as = bad ? pages.filter(p => !bad.has(p.n)) : [], made = as.length ? await move.carry(out, it, as.map(p => p.n), { crop: crop(it.doc) }) : []; let pics = 0;
    for (const p of pages) {
      const ready = made[as.indexOf(p)]; if (ready) { ready.setRotation(degrees((ready.getRotation().angle + p.rot + 360) % 360)); out.addPage(ready); continue; }
      pics++;
      const c = await shot(it, p.n, 200, p.rot), v = (await it.doc.getPage(p.n)).getViewport({ scale: 1 }), side = p.rot % 180, W = side ? v.height : v.width, H = side ? v.width : v.height;
      const im = await out.embedJpg(await (await jpeg(c, .85)).arrayBuffer()); free(c); out.addPage([W, H]).drawImage(im, { x: 0, y: 0, width: W, height: H });
    }
    return { bytes: await move.finish(out), pics };
  }

  P.split = () => {
    let it = null, pages = [], back = [], busy = false, made = null;
    const status = t => { $('status').textContent = t; }, stale = () => { made = null; $('done').hidden = true; $('send').hidden = true; }, wrong = () => `쪽 번호를 1-3, 5처럼 넣어 주세요. ${it.pages}쪽까지 있어요.`;
    const bar = follow(), show = sender(() => [new File([made.blob], made.name, { type: made.blob.type })], () => status('보내지 못했어요. 다시 저장하기를 눌러 주세요.'));
    const grid = board($('grid'), { on: () => !busy, name: p => String(p.n), picked: () => { $('pages').value = P.ranges(pages.filter(p => grid.picked.has(p.id)).map(p => p.n)); status(''); stale(); mark(); }, sort: next => put(next) });
    const put = next => { back.push(pages); if (back.length > 60) back.shift(); pages = next; stale(); grid.set(pages); mark(); };
    const undo = () => { if (busy || !back.length) return; pages = back.pop(); stale(); grid.set(pages); mark(); };
    const hows = [...document.querySelectorAll('[data-how]')], moved = () => pages.some((p, i) => p.n !== i + 1 || p.rot);
    function mark() {
      const n = grid.picked.size, on = p => grid.picked.has(p.id);
      $('sum').textContent = !it ? '파일을 넣어 주세요' : n ? `${pages.length}쪽 중 ${n}쪽 고름` : '쪽을 눌러 고르세요'; $('all-t').textContent = n && n === pages.length ? '모두 풀기' : '모두 고르기'; $('tools').hidden = !it;
      document.querySelectorAll('.page-tools [data-do]').forEach(b => { const d = b.dataset.do; b.disabled = busy || !(d === 'all' ? it : d === 'undo' ? back.length : d === 'up' ? n && !on(pages[0]) : d === 'down' ? n && !on(pages.at(-1)) : n); });
      // 지금 할 수 있는 일만 켜고, 그 가운데 하나만 남색으로 둔다
      const turned = moved(), main = n ? 'keep' : turned ? 'all' : 'each', sets = it && groups($('pages').value, it.pages, P.range);
      hows.forEach(b => { const h = b.dataset.how, need = h === 'keep' || h === 'drop'; b.disabled = busy || !it || need && !n || h === 'drop' && n === pages.length; b.hidden = h === 'all' && !turned || h === 'sets' && !(sets?.length > 1); if (h !== 'every' && h !== 'sets') { b.classList.toggle('ds-button--primary', h === main); b.classList.toggle('ds-button--secondary', h !== main); } if (h === 'sets' && sets) b.textContent = `묶음마다 따로 저장 (파일 ${sets.length}개)`; });
      bar(n ? `${n}쪽 고름` : it ? `모두 ${pages.length}쪽` : '', it && hows.find(b => b.dataset.how === main));
    }
    drop(async files => {
      if (busy || !files.length) return;
      busy = true; stale(); $('errs').replaceChildren(); mark(); status('파일 여는 중');
      try {
        const next = await open(files[0], status, true); if (it) it.doc.destroy();
        it = next; back = []; pages = root.Pages.pages(it); $('pages').value = ''; grid.set([]); grid.set(pages); $('name').textContent = `${it.name} · ${P.size(it.bytes)}`;
        if (files.length > 1) $('errs').replaceChildren(banner('첫 번째 파일만 열었어요.'));
      } catch (e) { $('errs').replaceChildren(banner(files[0].name + ': ' + why(e))); }
      busy = false; status(''); mark();
    });
    $('pages').addEventListener('input', () => { if (!it) return; const r = P.range($('pages').value, it.pages); stale(); status(r ? '' : wrong()); grid.pick(r ? pages.filter(p => r.includes(p.n)).map(p => p.id) : []); mark(); });
    $('n').addEventListener('input', () => { stale(); mark(); });
    document.querySelectorAll('.page-tools [data-do]').forEach(b => b.addEventListener('click', () => { const d = b.dataset.do, on = p => grid.picked.has(p.id); if (busy) return; if (d === 'all') grid.all(); if (d === 'undo') undo(); if (d === 'up' || d === 'down') put(shift(pages, on, d === 'up' ? -1 : 1)); if (d === 'turn') put(pages.map(p => on(p) ? { ...p, rot: (p.rot + 90) % 360 } : p)); }));
    document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && back.length) { e.preventDefault(); undo(); } });
    hows.forEach(b => b.addEventListener('click', async () => {
      const how = b.dataset.how, step = how === 'each' ? 1 : Number($('n').value), base = stem(it.name), on = p => grid.picked.has(p.id);
      if (how === 'every' && !(Number.isInteger(step) && step > 0)) { status('몇 쪽마다 나눌지 1보다 크게 넣어 주세요.'); return; }
      const chosen = how === 'keep' ? pages.filter(on) : how === 'drop' ? pages.filter(p => !on(p)) : pages;
      if (!chosen.length) { status('남는 쪽이 없어요. 지울 쪽을 줄여 주세요.'); return; }
      busy = true; stale(); mark();
      try {
        const parts = how === 'sets' ? groups($('pages').value, it.pages, P.range).map(g => pages.filter(p => g.includes(p.n))) : how === 'each' || how === 'every' ? Array.from({ length: Math.ceil(chosen.length / step) }, (_, i) => chosen.slice(i * step, i * step + step)) : [chosen], files = [], name = P.unique(); let pics = 0;
        const called = s => how === 'sets' ? `${base}_${s[0].n}${s.length > 1 ? '-' + s.at(-1).n : ''}쪽` : null;
        for (const [i, s] of parts.entries()) { status(parts.length > 1 ? `나누는 중 ${i + 1}/${parts.length}` : 'PDF 만드는 중'); const r = await bind(it, s); pics += r.pics; files.push({ name: name(called(s) || (parts.length > 1 ? `${base}_${String(i + 1).padStart(String(parts.length).length, '0')}` : base + '_정리'), '.pdf'), bytes: r.bytes }); await new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); }); }
        made = files.length > 1 ? { blob: new Blob(P.zip(files), { type: 'application/zip' }), name: base + '_나눔.zip' } : { blob: new Blob([files[0].bytes], { type: 'application/pdf' }), name: files[0].name };
        $('out').textContent = files.length > 1 ? `파일 ${files.length}개` : `${chosen.length}쪽`; $('detail').textContent = P.size(made.blob.size) + (files.length > 1 ? ' · ZIP으로 묶음' : '');
        $('note').hidden = !pics; $('note').firstElementChild.textContent = it.lib ? `${pics}쪽은 그림으로 바꿨어요. 안 보이는 곳에 다른 쪽 내용이 함께 들어 있던 쪽이에요. 그 쪽의 글자는 선택하거나 검색할 수 없어요.` : '이 PDF는 쪽을 그림으로 바꿨어요. 글자를 선택하거나 검색할 수 없어요.';
        $('done').hidden = false; status(''); show(); $('get').click();
      } catch (e) { console.error(e); made = null; status('PDF를 만들지 못했어요. 다른 파일로 다시 해 주세요.'); }
      busy = false; mark();
    }));
    $('get').addEventListener('click', () => { if (made) save(made.blob, made.name); });
    mark();
  };
})(typeof window !== 'undefined' ? window : globalThis);
