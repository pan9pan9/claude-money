// 사진 PDF 변환 화면. 셈과 PDF 쓰기는 photo-pdf.js, 파일 열기와 저장은 papers.js, 사진 판은 pages.js.
// 큰 미리보기와 PDF는 같은 자리 값(PhotoPdf.place)으로 그려서 서로 다르지 않다.
(root => {
  const P = root.Papers, C = root.PhotoPdf, G = root.Pages, I = P.inside, { el, canvas, free, encode, banner, kind, head, save, stem, Say } = I, $ = id => document.getElementById(id);
  const LOOK = 1400, touch = matchMedia('(pointer: coarse)').matches, MOST = touch ? 16e6 : 64e6, LEVEL = { mid: { dpi: 200, q: .8 }, small: { dpi: 120, q: .62 } };
  const utif = (f => { let p; return () => p ||= f().catch(e => { p = null; throw e; }); })(() => import('https://cdn.jsdelivr.net/npm/utif2@4.1.0/+esm').then(m => m.default || m));
  const deflate = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const val = id => $(id).value;

  // ---- 사진 열기 ----
  // 그림을 흰 바탕에 그린다. 휴대폰은 큰 캔버스를 못 써서 넓이를 넘으면 줄인다
  function paper(src, w, h, k = 1) { const c = canvas(w * k, h * k), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; }
  const small = async (src, w, h) => { const c = paper(src, w, h, Math.min(1, LOOK / Math.max(w, h))), b = await I.jpeg(c, .88); free(c); return b; };
  async function open(file) {
    if (!file.size) throw new Say('빈 파일이에요.');
    const top = await head(file), s = String.fromCharCode(...top.slice(0, 4)), type = kind(top, file.name), late = new Date(file.lastModified || 0), stamp = [late.getFullYear(), late.getMonth() + 1, late.getDate()].map(n => String(n).padStart(2, '0')).join(':') + ' ' + [late.getHours(), late.getMinutes(), late.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
    if (type === 'pdf' || type === 'hwp') throw new Say(`${type === 'pdf' ? 'PDF는' : '한글 파일은'} 'PDF 합치기'에서 사진과 함께 합칠 수 있어요.`); if (type === 'office') throw new Say('사진만 넣을 수 있어요.');
    const base = { photo: true, name: file.name, bytes: file.size, file, taken: stamp };
    if (s === 'II*\0' || s === 'MM\0*') {
      let U; try { U = await utif(); } catch (e) { throw new Say('TIFF 여는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.'); }
      const buf = await file.arrayBuffer(), info = C.tiff(new Uint8Array(buf), 0), out = [], list = U.decode(buf).filter(d => d.t256 || d.width);
      for (const d of list) {
        U.decodeImage(buf, d); const raw = canvas(d.width, d.height); raw.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(U.toRGBA8(d)), d.width, d.height), 0, 0);
        const turn = d.t274?.[0] || 1, m = C.way(turn), side = turn > 4, c = canvas(side ? d.height : d.width, side ? d.width : d.height), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.setTransform(m[0] * c.width / d.width, m[1] * c.height / d.width, m[2] * c.width / d.height, m[3] * c.height / d.height, m[4] * c.width, m[5] * c.height); x.drawImage(raw, 0, 0); free(raw);
        out.push({ ...base, name: list.length > 1 ? `${file.name} ${out.length + 1}쪽` : file.name, taken: info.taken || stamp, w: c.width, h: c.height, src: await encode(c, 'image/png'), master: await small(c, c.width, c.height) }); free(c);
      }
      if (!out.length) throw new Say('사진을 열지 못했어요. 파일이 깨졌을 수 있어요.'); return out;
    }
    const b = new Uint8Array(await file.arrayBuffer()), jpg = C.jpeg(b), png = C.png(b); let pic, src = file;
    try { pic = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) {
      // 아주 큰 사진은 줄여서라도 연다. JPG면 PDF에는 원본이 그대로 들어간다
      if (jpg?.ok) { const side = jpg.turn > 4; try { pic = await createImageBitmap(file, { imageOrientation: 'from-image', resizeWidth: Math.round(LOOK * Math.min(1, (side ? jpg.h : jpg.w) / (side ? jpg.w : jpg.h))), resizeQuality: 'medium' }); } catch (x) { throw new Say('사진을 열지 못했어요. 파일이 깨졌거나 이 기기에서 열기에 너무 커요.'); } return [{ ...base, taken: jpg.taken || stamp, w: side ? jpg.h : jpg.w, h: side ? jpg.w : jpg.h, jpg, src, huge: true, master: await small(pic, pic.width, pic.height) }]; }
      if (type !== 'heic') throw new Say('사진을 열지 못했어요. 파일이 깨졌거나 이 브라우저가 열 수 없는 사진이에요.');
      try { pic = await I.bitmap(file, 'heic'); } catch (x) { console.warn(x); throw new Say('HEIC 사진을 열지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.'); }
      const k = Math.min(1, Math.sqrt(MOST / (pic.width * pic.height))), c = paper(pic, pic.width, pic.height, k); src = await I.jpeg(c, .95); free(c);
    }
    const it = { ...base, clear: !!png, w: pic.width, h: pic.height, src, taken: jpg?.taken || (jpg ? '' : C.exif(b).taken) || stamp, master: await small(pic, pic.width, pic.height) }; pic.close();
    // 방향을 읽은 것이 브라우저와 같을 때만 원본을 그대로 넣는다
    if (jpg?.ok && (jpg.turn > 4 ? jpg.h === it.w && jpg.w === it.h : jpg.w === it.w && jpg.h === it.h)) it.jpg = jpg; if (png?.ok && png.w === it.w && png.h === it.h) it.png = png; return [it];
  }

  // ---- PDF에 넣을 그림 ----
  const plain = it => it.jpg ? C.direct.jpg(it.file, it.jpg) : it.png ? C.direct.png(it.file, it.png) : null;
  const wrap = async (c, q) => { const b = await I.jpeg(c, q), p = { w: c.width, h: c.height, turn: 1, size: b.size, parts: [b], how: '/Filter/DCTDecode', cs: '/DeviceRGB' }; free(c); return p; };
  // long: 놓인 긴 쪽 길이(인치). set이 없으면 원본 화질
  async function image(it, set, long) {
    const same = plain(it); if (!set && same) return same; if (it.huge) return same;
    const b = await createImageBitmap(it.src, { imageOrientation: 'from-image' });
    try {
      const top = Math.max(b.width, b.height), k = Math.min(1, Math.sqrt(MOST / (b.width * b.height)), set ? set.dpi * long / top : 1);
      // 투명한 PNG는 흰 바탕에 놓고, 화질을 잃지 않는 방식으로 넣는다
      if (!set && it.clear && root.CompressionStream) {
        const c = paper(b, b.width, b.height, k), w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data, out = new Uint8Array((w * 3 + 1) * h); free(c);
        for (let y = 0, o = 0; y < h; y++) { out[o++] = y ? 2 : 0; for (let x = 0; x < w; x++) for (let n = 0, i = (y * w + x) * 4; n < 3; n++) out[o++] = px[i + n] - (y ? px[i + n - w * 4] : 0); }
        const z = await deflate(out); return { w, h, turn: 1, size: z.length, parts: [z], how: `/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/BitsPerComponent 8/Columns ${w}>>`, cs: '/DeviceRGB' };
      }
      const made = await wrap(paper(b, b.width, b.height, k), set ? set.q : .95); return same && same.size <= made.size ? same : made;
    } finally { b.close(); }
  }

  P.photos = () => {
    let list = [], past = [], busy = false, made = [], at = 0, turnNo = 0, id = 0, shown = [];
    const say = t => { $('status').textContent = t; }, size2 = p => p.rot % 180 ? { w: p.it.h, h: p.it.w } : { w: p.it.w, h: p.it.h };
    const spec = () => ({ paper: val('paper'), per: val('paper') === 'own' ? 1 : Number(val('per')), turn: val('turn'), gap: val('gap') }), sheets = () => C.place(list.map(size2), spec());
    const bar = G.follow(), show = G.sender(() => made.map(m => new File([m.blob], m.name, { type: 'application/pdf' })), () => say('보내지 못했어요. 다시 저장하기를 눌러 주세요.'));
    const title = () => P.safeName(val('name'), list.length === 1 ? stem(list[0].it.name) : `사진 ${list.length}장`);
    const clear = () => { made = []; $('done').hidden = true; $('send').hidden = true; $('go').hidden = false; $('get').hidden = false; say(''); };
    const grid = G.board($('grid'), { on: () => !busy, name: (p, i) => String(i + 1), picked() { const i = list.findLastIndex(p => grid.picked.has(p.id)); mark(); if (i >= 0) see(i); }, sort: next => change(next) });

    function mark() {
      const n = grid.picked.size, full = n && n === list.length, pages = sheets().length; $('tools').hidden = !list.length; $('all-t').textContent = full ? '모두 풀기' : '모두 고르기';
      document.querySelectorAll('.page-tools [data-do]').forEach(b => { b.disabled = busy || (b.dataset.do === 'undo' ? !past.length : b.dataset.do !== 'all' && !n); });
      $('grid-say').textContent = list.length < 2 ? '' : n ? `${n}장 고름` : touch ? '잠깐 누르고 끌면 순서가 바뀌어요.' : '끌어서 순서를 바꿔요.'; $('sorts').hidden = list.length < 2; document.querySelectorAll('[data-sort]').forEach(b => { b.disabled = busy; });
      $('sum').textContent = list.length ? `사진 ${list.length}장 · PDF ${pages}쪽` : ''; $('go').disabled = busy || !list.length; $('go').textContent = $('each').checked && pages > 1 ? `PDF ${pages}개로 저장` : 'PDF로 저장';
      $('look').hidden = !list.length; $('make').hidden = !list.length; $('per-box').hidden = $('turn-box').hidden = val('paper') === 'own'; $('want').hidden = val('level') !== 'limit'; $('name').placeholder = list.length ? title() : ''; bar(`사진 ${list.length}장`, $('go'));
    }
    // 바뀌기 전을 기억해 두고 한 번씩 되돌린다
    function change(next, keep = true) { if (keep) { past.push(list); if (past.length > 50) past.shift(); } list = next; clear(); grid.set(list); mark(); paint(); }
    const see = i => { const all = sheets(); at = Math.max(0, all.findIndex(p => p.items.some(x => x.i === i))); paint(); };

    // 큰 미리보기. 저장할 쪽과 같은 자리에 그린다
    async function paint() {
      const no = ++turnNo, all = sheets(); if (!all.length) return; at = Math.max(0, Math.min(at, all.length - 1)); const g = all[at], v = $('view'), k = LOOK / Math.max(g.W, g.H), pics = [];
      $('at').textContent = `${at + 1} / ${all.length}쪽`; $('prev').disabled = !at; $('next').disabled = at === all.length - 1; $('pager').hidden = all.length < 2;
      for (const it of g.items) pics.push(await createImageBitmap(list[it.i]?.it.master || new Blob()).catch(() => null)); if (no !== turnNo) return pics.forEach(b => b?.close());
      v.width = Math.round(g.W * k); v.height = Math.round(g.H * k); const x = v.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, v.width, v.height); x.imageSmoothingQuality = 'high';
      g.items.forEach((it, n) => { const b = pics[n]; if (!b) return; const m = C.way(1, list[it.i].rot), w = it.w * k, h = it.h * k; x.setTransform(w * m[0] / b.width, h * m[1] / b.width, w * m[2] / b.height, h * m[3] / b.height, it.x * k + w * m[4], it.y * k + h * m[5]); x.drawImage(b, 0, 0); b.close(); }); x.setTransform(1, 0, 0, 1, 0, 0); shown = g.items.map(it => it.i); v.setAttribute('aria-label', `PDF ${at + 1}쪽 미리보기`);
    }

    // ---- 저장 ----
    async function build(set, word = 'PDF 만드는 중') {
      const all = sheets(), pages = []; let n = 0;
      for (const g of all) { const items = []; for (const it of g.items) { say(`${word} ${++n}/${list.length}`); const p = list[it.i]; items.push({ ...it, rot: p.rot, pic: await image(p.it, set, Math.max(it.w, it.h) / 72) }); } pages.push({ W: g.W, H: g.H, items }); }
      if ($('each').checked && pages.length > 1) { const called = P.unique(); return pages.map(g => { const name = called(stem(list[g.items[0].i].it.name), ''), r = C.write([g], name); return { ...r, name: name + '.pdf' }; }); }
      const r = C.write(pages, title()); return [{ ...r, name: title() + '.pdf' }];
    }
    async function go() {
      if (busy || !list.length) return; const level = val('level'), mb = Number(val('mb')); if (level === 'limit' && !(mb >= .1 && mb <= 500)) return say('용량은 0.1~500MB로 넣어 주세요.');
      busy = true; clear(); mark();
      try {
        const top = f => f.reduce((m, x) => Math.max(m, x.size), 0); let files, over = false;
        if (level === 'limit') { const first = await build(null); if (top(first) <= mb * 1e6) files = first; else { const r = await C.squeeze(async t => { const f = await build(C.step(t), '용량 맞추는 중'); return { files: f, size: top(f) }; }, mb * 1e6); files = r.files; over = !!r.over; } }
        else files = await build(LEVEL[level] || null);
        made = files.map(f => ({ name: f.name, blob: new Blob(f.parts, { type: 'application/pdf' }) })); const sum = made.reduce((s, m) => s + m.blob.size, 0), was = list.reduce((s, p) => s + p.it.bytes, 0);
        $('out').textContent = P.size(sum); $('detail').textContent = made.length > 1 ? `PDF ${made.length}개 · ZIP으로 묶음` : `${sheets().length}쪽` + (level !== 'keep' && sum < was * .95 ? ` · 사진 합계 ${P.size(was)}에서 줄었어요` : '');
        const note = over ? `가장 작게 줄여도 ${mb}MB를 넘어요. 사진을 나눠서 저장해 주세요.` : level === 'keep' && sum > 1e7 ? '메일로 보내기에는 커요. 아래 용량 줄이기에서 줄일 수 있어요.' : ''; $('note').hidden = !note; $('note').firstElementChild.textContent = note;
        $('done').hidden = false; $('go').hidden = true; say(''); show(); await get();
      } catch (e) { console.error(e); clear(); say('PDF를 만들지 못했어요. 사진을 나눠서 다시 해 주세요.'); }
      busy = false; mark();
    }
    async function get() {
      if (made.length === 1) return save(made[0].blob, made[0].name); const files = []; for (const m of made) files.push({ name: m.name, bytes: new Uint8Array(await m.blob.arrayBuffer()) }); save(new Blob(P.zip(files), { type: 'application/zip' }), title() + '.zip');
    }

    I.drop(async files => {
      if (busy || !files.length) return; busy = true; $('errs').replaceChildren(); clear(); mark(); const next = list.slice();
      for (const [i, f] of files.entries()) { say(files.length > 1 ? `사진 여는 중 ${i + 1}/${files.length}` : '사진 여는 중'); try { for (const it of await open(f)) next.push({ id: ++id, it, n: 1, rot: 0 }); } catch (e) { if (!(e instanceof Say)) console.warn(e); $('errs').append(banner(`${f.name}: ${e instanceof Say ? e.message : '사진을 열지 못했어요. 다른 사진으로 해 주세요.'}`)); } }
      busy = false; if (next.length > list.length) change(next, list.length > 0); else mark(); say('');
    });
    document.querySelectorAll('.page-tools [data-do]').forEach(b => b.addEventListener('click', () => {
      if (busy) return; const d = b.dataset.do, on = p => grid.picked.has(p.id); if (d === 'all') return grid.all();
      if (d === 'undo') { if (past.length) change(past.pop(), false); return; }
      if (d === 'turn') return change(list.map(p => on(p) ? { ...p, rot: (p.rot + 90) % 360 } : p)); if (d === 'drop') return change(list.filter(p => !on(p))); change(G.shift(list, on, d === 'up' ? -1 : 1));
    }));
    document.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => { if (busy) return; const f = C[b.dataset.sort]; at = 0; change(list.slice().sort((x, y) => f(x.it, y.it))); }));
    ['paper', 'per', 'gap', 'turn', 'level', 'mb', 'each', 'name'].forEach(k => $(k).addEventListener('input', () => { if (busy) return; if (k === 'per' || k === 'paper') { const i = shown[0] ?? 0; clear(); mark(); return see(i); } clear(); mark(); if (k !== 'name' && k !== 'mb') paint(); }));
    $('prev').addEventListener('click', () => { at--; paint(); }); $('next').addEventListener('click', () => { at++; paint(); }); $('go').addEventListener('click', go); $('get').addEventListener('click', get); mark();
    P.photosNow = { get list() { return list; }, get made() { return made; }, sheets };
  };
})(window);
