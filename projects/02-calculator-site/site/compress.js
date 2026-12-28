// PDF 용량 줄이기. papers.js 다음에 불러온다. 쪽은 그대로 두고 안에 든 사진만 다시 저장한다.
(root => {
  const P = root.Papers;
  // 사진 방향과 색 정보 조각을 뺀다. PDF는 이 조각을 쓰지 않는데 브라우저는 써서 모양이 달라진다
  function bareJpeg(b) {
    const out = [b.subarray(0, 2)]; let i = 2;
    while (i + 4 <= b.length && b[i] === 0xff && b[i + 1] !== 0xda) { const n = 2 + (b[i + 2] << 8 | b[i + 3]); if (b[i + 1] !== 0xe1 && b[i + 1] !== 0xe2) out.push(b.subarray(i, i + n)); i += n; }
    out.push(b.subarray(i)); const all = new Uint8Array(out.reduce((a, x) => a + x.length, 0)); let p = 0; for (const x of out) { all.set(x, p); p += x.length; } return all;
  }
  // PNG 방식으로 저장된 줄을 원래 값으로 되돌린다. n: 한 점의 바이트 수
  function unfilter(src, w, h, n) {
    const row = w * n, out = new Uint8Array(row * h); if (src.length < (row + 1) * h) return null;
    for (let y = 0; y < h; y++) {
      const f = src[y * (row + 1)], s = y * (row + 1) + 1, d = y * row;
      if (f > 4) return null;
      for (let x = 0; x < row; x++) {
        const a = x >= n ? out[d + x - n] : 0, b = y ? out[d + x - row] : 0, c = x >= n && y ? out[d + x - row - n] : 0; let add = 0;
        if (f === 1) add = a; else if (f === 2) add = b; else if (f === 3) add = a + b >> 1;
        else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
        out[d + x] = src[s + x] + add;
      }
    }
    return out;
  }
  const api = { bareJpeg, unfilter };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const { read, open, shot, pageCanvas, pdfLib, drop, save, stem, banner, why, jpeg, canvas, free, build, el } = P.inside;
  const $ = id => document.getElementById(id);
  const LEVEL = { good: [{ max: 1800, q: .75 }], small: [{ max: 1200, q: .55 }], limit: [{ max: 2400, q: .82 }, { max: 1800, q: .72 }, { max: 1300, q: .6 }, { max: 1000, q: .5 }] };
  const deflate = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

  const inflate = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

  async function shrink(data, step, tell) {
    const L = await pdfLib(), { PDFName, PDFDict, PDFArray, PDFRawStream, PDFRef, PDFNumber } = L, N = s => PDFName.of(s);
    const doc = await L.PDFDocument.load(data, { updateMetadata: false, parseSpeed: Infinity }), cx = doc.context, get = (d, k) => { const v = d.get(N(k)); return v ? cx.lookup(v) : undefined; };
    for (const p of [doc.catalog, ...doc.getPages().map(p => p.node)]) { p.delete(N('PieceInfo')); p.delete(N('Thumb')); }
    // 어디에서도 쓰지 않는 조각을 지운다
    const live = new Set(), todo = [cx.trailerInfo.Root, cx.trailerInfo.Info].filter(Boolean);
    while (todo.length) {
      const o = todo.pop();
      if (o instanceof PDFRef) { if (!live.has(o)) { live.add(o); const v = cx.lookup(o); if (v) todo.push(v); } }
      else if (o instanceof PDFDict) for (const [, v] of o.entries()) todo.push(v);
      else if (o instanceof PDFArray) for (const v of o.asArray()) todo.push(v);
      else if (o && o.dict instanceof PDFDict) todo.push(o.dict);
    }
    for (const [r] of cx.enumerateIndirectObjects()) if (!live.has(r)) cx.delete(r);
    const all = cx.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream), masks = new Set(all.map(([, o]) => o.dict.get(N('SMask'))).filter(r => r instanceof PDFRef));
    const pics = all.filter(([r, o]) => get(o.dict, 'Subtype') === N('Image') && !masks.has(r) && o.contents.length > 8000);
    let done = 0;
    const one = async ([ref, o]) => {
      try {
        const d = o.dict, w = get(d, 'Width').asNumber(), h = get(d, 'Height').asNumber(), mask = get(d, 'SMask');
        if (get(d, 'ImageMask') || get(d, 'Decode') || get(d, 'Mask') instanceof PDFArray || get(d, 'BitsPerComponent')?.asNumber() !== 8 || (mask && mask.dict.get(N('Matte')))) return;
        let f = get(d, 'Filter'), par = get(d, 'DecodeParms'); if (f instanceof PDFArray) { if (f.size() !== 1) return; f = f.lookup(0); if (par instanceof PDFArray) par = par.lookup(0); }
        let cs = get(d, 'ColorSpace'), n = 0;
        if (cs === N('DeviceRGB')) n = 3; else if (cs === N('DeviceGray')) n = 1; else if (cs instanceof PDFArray) { const t = cs.lookup(0); n = t === N('ICCBased') ? cs.lookup(1).dict.get(N('N')).asNumber() : t === N('CalRGB') ? 3 : t === N('CalGray') ? 1 : 0; }
        if (n !== 1 && n !== 3) return;
        const k = Math.min(1, step.max / Math.max(w, h)), c = canvas(w * k, h * k), x = c.getContext('2d'); let src;
        if (f === N('DCTDecode')) { src = await createImageBitmap(new Blob([bareJpeg(o.contents)], { type: 'image/jpeg' }), { colorSpaceConversion: 'none' }); if (src.width !== w || src.height !== h) { src.close(); return; } }
        else if (f === N('FlateDecode')) {
          let b; try { b = await inflate(o.contents); } catch (e) { b = L.decodePDFRawStream(o).decode(); } const pre = par instanceof PDFDict ? get(par, 'Predictor')?.asNumber() || 1 : 1;
          if (pre >= 10) b = unfilter(b, w, h, n); else if (pre !== 1) return;
          if (!b || b.length < w * h * n) return;
          const im = new ImageData(w, h), t = im.data; for (let i = 0, j = 0; i < w * h; i++, j += 4) { t[j] = b[i * n]; t[j + 1] = b[i * n + (n > 1 ? 1 : 0)]; t[j + 2] = b[i * n + (n > 1 ? 2 : 0)]; t[j + 3] = 255; }
          src = canvas(w, h); src.getContext('2d').putImageData(im, 0, 0);
        } else return;
        x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); src.close ? src.close() : free(src);
        const bytes = new Uint8Array(await (await jpeg(c, step.q)).arrayBuffer()), W = c.width, H = c.height; free(c);
        if (bytes.length > o.contents.length * .85) return;
        const nd = d.clone(cx); nd.set(N('Filter'), N('DCTDecode')); nd.delete(N('DecodeParms')); nd.set(N('Width'), PDFNumber.of(W)); nd.set(N('Height'), PDFNumber.of(H)); if (n === 1) nd.set(N('ColorSpace'), N('DeviceRGB'));
        cx.assign(ref, PDFRawStream.of(nd, bytes));
      } catch (e) { /* 읽지 못한 사진은 그대로 둔다 */ }
    };
    // 저장을 기다리는 시간이 길어서 세 장씩 함께 줄인다
    const wait = pics.slice(); tell(0, pics.length);
    await Promise.all([0, 1, 2].map(async () => { while (wait.length) { await one(wait.shift()); tell(++done, pics.length); } }));
    for (const [ref, o] of cx.enumerateIndirectObjects()) if (o instanceof PDFRawStream && !o.dict.get(N('Filter')) && o.contents.length > 500) { const b = await deflate(o.contents); if (b.length < o.contents.length) { const nd = o.dict.clone(cx); nd.set(N('Filter'), N('FlateDecode')); nd.delete(N('DecodeParms')); cx.assign(ref, PDFRawStream.of(nd, b)); } }
    return new Blob([await doc.save({ useObjectStreams: true, updateFieldAppearances: false, objectsPerTick: Infinity })], { type: 'application/pdf' });
  }
  P.inside.shrink = shrink;
  const signed = (it, L) => !!it.lib && it.lib.context.enumerateIndirectObjects().some(([, o]) => o instanceof L.PDFDict && o.get(L.PDFName.of('ByteRange')));

  // 줄이기 전과 뒤를 겹쳐 놓고 밀어서 견준다. 작은 글자와 사진이 괜찮은지 저장하기 전에 본다
  function viewer() {
    const box = $('compare'), stage = $('cmp-stage'), bar = $('cmp-bar'); let docs = [], n = 1, total = 1, big = false, turn = 0;
    const split = () => { stage.style.setProperty('--at', bar.value + '%'); };
    async function draw() {
      const me = ++turn; $('cmp-n').textContent = `${n} / ${total}쪽`; $('cmp-prev').disabled = n < 2; $('cmp-next').disabled = n >= total; $('cmp-big').textContent = big ? '작게 보기' : '크게 보기'; stage.classList.toggle('is-big', big);
      const pics = []; for (const d of docs) { const v = (await d.getPage(n)).getViewport({ scale: 1 }); pics.push(await pageCanvas(d, n, Math.min(1800 / v.width, Math.sqrt(8e6 / (v.width * v.height))), 0)); if (me !== turn) return pics.forEach(free); }
      stage.querySelectorAll('canvas').forEach(c => { c.remove(); free(c); }); pics[1].className = 'is-new'; stage.prepend(...pics);
    }
    const go = d => { n = Math.max(1, Math.min(total, n + d)); draw(); };
    bar.addEventListener('input', split); $('cmp-prev').addEventListener('click', () => go(-1)); $('cmp-next').addEventListener('click', () => go(1)); $('cmp-big').addEventListener('click', () => { big = !big; draw(); }); $('cmp-x').addEventListener('click', () => box.close());
    // 그림 위를 바로 밀어도 된다. 크게 볼 때는 손가락으로 그림을 움직여야 해서 아래 막대만 쓴다
    const slide = e => { if (big || !(e.buttons || e.type === 'pointerdown')) return; const r = stage.getBoundingClientRect(); bar.value = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); split(); }; stage.addEventListener('pointerdown', slide); stage.addEventListener('pointermove', slide);
    box.addEventListener('close', () => { turn++; docs[1]?.destroy(); docs = []; stage.querySelectorAll('canvas').forEach(c => { c.remove(); free(c); }); });
    return async it => { const next = await read(new Uint8Array(await it.out.arrayBuffer())); docs = [it.doc, next]; n = 1; total = it.pages; big = false; bar.value = 50; split(); $('cmp-name').textContent = it.name; $('cmp-old').textContent = '전 ' + P.size(it.bytes); $('cmp-new').textContent = '후 ' + P.size(it.out.size); box.showModal(); await draw(); };
  }

  P.compress = () => {
    let items = [], busy = false, again = false, timer; const errs = [], compare = viewer(), named = it => stem(it.name) + '_줄임.pdf';
    const show = root.Pages.sender(() => items.map(i => new File([i.out], named(i), { type: 'application/pdf' })), () => status('보내지 못했어요. 저장하기를 눌러 주세요.'));
    const status = t => { $('status').textContent = t; }, clear = () => { items.forEach(i => { i.out = null; }); $('done').hidden = true; $('send').hidden = true; };
    const total = f => items.reduce((a, i) => a + f(i), 0);
    function paint() {
      $('list').replaceChildren(...items.map((it, i) => {
        const li = $('row').content.firstElementChild.cloneNode(true), cut = it.out ? Math.round((1 - it.out.size / it.bytes) * 100) : 0;
        li.querySelector('.file-pic').append(it.thumb); li.querySelector('strong').textContent = it.name;
        li.querySelector('.file-info').textContent = it.pages + '쪽 · ' + P.size(it.bytes) + (it.out ? cut > 0 ? ` → ${P.size(it.out.size)} (${cut}% 줄음)` : ' · 이미 작아요' : '') + (it.sig ? ' · 전자서명 있음' : '');
        li.querySelectorAll('button').forEach(b => { const d = b.dataset.do; b.setAttribute('aria-label', it.name + ' ' + b.title); b.disabled = busy; b.hidden = d === 'see' && !(cut > 0) || d === 'save' && !(it.out && items.length > 1); b.addEventListener('click', () => {
          if (busy) return; if (d === 'save') return save(it.out, named(it)); if (d === 'see') return compare(it).catch(() => { $('compare').close(); status('미리보기를 열지 못했어요. 저장한 파일로 확인해 주세요.'); });
          items.splice(i, 1)[0].doc.destroy(); clear(); paint(); work();
        }); });
        return li;
      }));
      $('sum').textContent = items.length ? `파일 ${items.length}개 · ${P.size(total(i => i.bytes))}` : '파일을 넣어 주세요';
      $('errs').replaceChildren(...errs.map(banner)); $('want').hidden = $('level').value !== 'limit';
    }
    drop(async files => {
      if (busy || !files.length) return;
      busy = true; errs.length = 0; clear(); paint();
      for (const f of files) {
        status('파일 여는 중');
        try { const it = await open(f, status, true); it.thumb = await shot(it, 1, 24); it.bytes = it.data.length; it.sig = signed(it, await pdfLib()); items.push(it); } catch (e) { errs.push(f.name + ': ' + why(e)); }
        paint();
      }
      if (items.some(i => i.sig)) errs.push('전자서명이 있는 PDF는 줄이면 서명이 깨져요. 원본을 내야 하는 곳에는 원본을 내세요.');
      busy = false; status(''); paint(); work();
    });
    const later = () => { $('want').hidden = $('level').value !== 'limit'; clearTimeout(timer); timer = setTimeout(work, 500); };
    ['level', 'mb'].forEach(i => $(i).addEventListener('input', later)); document.querySelectorAll('[data-for=mb]').forEach(b => b.addEventListener('click', later));
    async function work() {
      if (busy) { again = true; return; } if (!items.length) return; again = false;
      const level = $('level').value, mb = Number($('mb').value), limit = level === 'limit' ? mb * 1e6 : 0;
      if (level === 'limit' && !(mb > 0)) { clear(); paint(); status('용량을 숫자로 넣어 주세요.'); return; }
      busy = true; clear(); paint();
      let flat = 0, over = 0;
      try {
        for (const [i, it] of items.entries()) {
          if (again) break;
          const tag = items.length > 1 ? `${i + 1}/${items.length}번째 파일, ` : ''; let best = new Blob([it.data], { type: 'application/pdf' });
          const key = level + (limit || ''), kept = it.kept?.[key]; if (kept) { it.out = kept.best; flat += kept.flat; if (limit && kept.best.size > limit) over++; paint(); continue; } const was = flat;
          if (it.lib && !(limit && best.size <= limit)) for (const s of LEVEL[level]) {
            const r = await shrink(it.data, s, (a, b) => status(`${tag}사진 줄이는 중 ${a}/${b}`)); if (r.size < best.size) best = r;
            if (!limit || best.size <= limit) break;
          }
          if (limit ? best.size > limit : !it.lib) { status(tag + '쪽을 그림으로 바꾸는 중'); const r = await build([it], limit || it.data.length * .7, () => {}); if (r.blob.size < best.size) { best = r.blob; if (r.flat) flat++; } }
          if (limit && best.size > limit) over++; (it.kept ||= {})[key] = { best, flat: flat - was };
          it.out = best; paint();
        }
        if (again) { busy = false; return work(); }
        const a = total(x => x.bytes), b = total(x => x.out.size), cut = Math.round((1 - b / a) * 100);
        $('out').textContent = P.size(b); $('detail').textContent = cut > 0 ? `${P.size(a)}에서 ${cut}% 줄었어요` : limit ? '이미 정한 용량보다 작아요' : '이미 작은 파일이라 더 줄지 않았어요';
        const notes = [over && `${over}개 파일은 ${mb}MB 아래로 줄이지 못했어요. PDF 나누기로 쪽을 나눠 보세요.`, flat && `${flat}개 파일은 쪽을 그림으로 바꿔 줄였어요. 글자를 선택하거나 검색할 수 없어요.`].filter(Boolean);
        $('note').hidden = !notes.length; $('note').firstElementChild.textContent = notes.join(' '); $('get').textContent = items.length > 1 ? '모두 저장하기 (ZIP)' : '저장하기'; $('done').hidden = false; status(''); show();
      } catch (e) { console.error(e); clear(); status('줄이지 못했어요. 파일을 하나씩 넣어 다시 해 주세요.'); }
      busy = false; paint(); if (again) work();
    }
    $('get').addEventListener('click', async () => {
      const outs = items.map(i => i.out); if (!outs.length || outs.includes(null)) return;
      if (items.length === 1) return save(outs[0], named(items[0]));
      const name = P.unique(), files = []; for (const [i, n] of items.map(it => stem(it.name)).entries()) files.push({ name: name(n + '_줄임', '.pdf'), bytes: new Uint8Array(await outs[i].arrayBuffer()) });
      save(new Blob(P.zip(files), { type: 'application/zip' }), '줄인 PDF.zip');
    });
    paint();
  };
})(globalThis);
