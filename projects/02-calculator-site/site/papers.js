// 제출 서류 도구. 파일은 이 기기 안에서만 처리하고 어디로도 보내지 않는다.
(root => {
  const CDN = 'https://cdn.jsdelivr.net/npm/';
  const PDFJS = CDN + 'pdfjs-dist@4.10.38/';
  const once = f => { let p; return () => p || (p = f().catch(e => { p = null; throw e; })); };
  const pdfLib = once(() => import(CDN + 'pdf-lib@1.17.1/dist/pdf-lib.esm.min.js'));
  const heic = once(() => import(CDN + 'heic-to@1.6.7/dist/csp/heic-to.min.js'));
  const hangul = once(() => import('/hwp.js'));
  const pdfJs = once(async () => { const m = await import(PDFJS + 'legacy/build/pdf.min.mjs'); m.GlobalWorkerOptions.workerSrc = PDFJS + 'legacy/build/pdf.worker.min.mjs'; return m; });

  // ---- 화면 없이 검사할 수 있는 계산 ----
  function kind(bytes, name = '') {
    const s = String.fromCharCode(...bytes.slice(0, 1024)), ext = name.toLowerCase().split('.').pop();
    if (s.includes('%PDF-')) return 'pdf';
    if (s.startsWith('\xff\xd8\xff')) return 'image';
    if (s.startsWith('\x89PNG')) return 'image';
    if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image';
    if (s.startsWith('GIF8') || s.startsWith('BM')) return 'image';
    if (s.slice(4, 8) === 'ftyp' && /^(heic|heix|hevc|heim|heis|mif1|msf1)/.test(s.slice(8, 12))) return 'heic';
    if (ext === 'hwp' || ext === 'hwpx' || s.includes('application/hwp+zip')) return 'hwp';
    if (/^(docx?|xlsx?|pptx?)$/.test(ext)) return 'office';
    return 'unknown';
  }
  const size = n => n >= 1e6 ? (Math.round(n / 1e5) / 10) + 'MB' : Math.max(1, Math.round(n / 1000)) + 'KB';
  // 이름에 쓸 수 없는 글자를 뺀다
  const safeName = (s, fallback) => (s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\.(pdf|jpe?g)$/i, '').trim().slice(0, 80) || fallback);
  // 앞 단계일수록 선명하다. pdf: 0이면 원본 그대로, 숫자면 그 해상도의 그림으로 바꾼다
  const STEPS = [
    { max: 2400, q: .86, pdf: 0 }, { max: 1900, q: .78, pdf: 0 }, { max: 1500, q: .7, pdf: 0 }, { max: 1200, q: .62, pdf: 0 },
    { max: 1700, q: .72, pdf: 150, pq: .72 }, { max: 1400, q: .62, pdf: 120, pq: .62 }, { max: 1100, q: .52, pdf: 100, pq: .52 }, { max: 850, q: .42, pdf: 80, pq: .42 }
  ];
  // 사진을 A4 한 장에 여백을 두고 맞춘다
  function a4(w, h) {
    const [W, H] = w > h ? [841.89, 595.28] : [595.28, 841.89], m = 24, k = Math.min((W - m * 2) / w, (H - m * 2) / h);
    return { W, H, w: w * k, h: h * k, x: (W - w * k) / 2, y: (H - h * k) / 2 };
  }
  // 용량 아래로 들어가는 가장 높은 화질. encode(화질)은 크기가 있는 결과를 돌려준다
  async function bestQuality(encode, limit, low) {
    let best = await encode(.95);
    if (!limit || best.size <= limit) return best;
    let a = low, b = .95; best = await encode(a);
    if (best.size > limit) return best;
    for (let i = 0; i < 6; i++) { const m = (a + b) / 2, r = await encode(m); if (r.size <= limit) { best = r; a = m; } else b = m; }
    return best;
  }
  // '1-3, 5'를 쪽 번호 목록으로. 잘못 쓴 곳이 있으면 null
  function range(text, total) {
    const out = new Set();
    for (const part of text.split(/[,\s]+/).filter(Boolean)) {
      const m = part.match(/^(\d+)(?:[-~](\d+))?$/); if (!m) return null;
      const a = Number(m[1]), b = Number(m[2] || m[1]);
      if (a < 1 || b < a || b > total) return null;
      for (let i = a; i <= b; i++) out.add(i);
    }
    return [...out].sort((a, b) => a - b);
  }
  // 쪽 번호 목록을 '1-3, 5'로
  function ranges(list) {
    const out = [];
    for (const n of [...list].sort((a, b) => a - b)) { const last = out[out.length - 1]; if (last && last[1] === n - 1) last[1] = n; else out.push([n, n]); }
    return out.map(([a, b]) => a === b ? a : a + '-' + b).join(', ');
  }
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  // 압축하지 않고 묶기만 하는 ZIP. files: [{ name, bytes }]
  function zip(files) {
    const parts = [], list = []; let at = 0, dir = 0;
    for (const f of files) {
      const name = new TextEncoder().encode(f.name), crc = crc32(f.bytes), n = f.bytes.length;
      const meta = [20, 0, 0, 8, 0, 0, 0, 0, 33, 0, crc, crc >>> 8, crc >>> 16, crc >>> 24, n, n >>> 8, n >>> 16, n >>> 24, n, n >>> 8, n >>> 16, n >>> 24, name.length, name.length >>> 8, 0, 0];
      parts.push(Uint8Array.from([80, 75, 3, 4, ...meta]), name, f.bytes);
      list.push(Uint8Array.from([80, 75, 1, 2, 20, 0, ...meta, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, at, at >>> 8, at >>> 16, at >>> 24]), name);
      at += 30 + name.length + n; dir += 46 + name.length;
    }
    const k = files.length;
    return [...parts, ...list, Uint8Array.from([80, 75, 5, 6, 0, 0, 0, 0, k, k >>> 8, k, k >>> 8, dir, dir >>> 8, dir >>> 16, dir >>> 24, at, at >>> 8, at >>> 16, at >>> 24, 0, 0])];
  }
  // 같은 이름이 겹치지 않게 번호를 붙인다
  const unique = () => { const seen = new Map(); return (base, ext) => { const n = (seen.get(base) || 0) + 1; seen.set(base, n); return base + (n > 1 ? ` (${n})` : '') + ext; }; };
  const api = { range, ranges, crc32, zip, unique, kind, size, safeName, STEPS, a4, bestQuality };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ---- 그림 ----
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const free = c => { c.width = c.height = 1; };
  // toBlob은 창이 가려지면 몇 초씩 밀려서, 되는 브라우저에서는 OffscreenCanvas로 저장한다
  const encode = (c, type, quality) => {
    if (typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.convertToBlob) { const o = new OffscreenCanvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o.convertToBlob({ type, quality }); }
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('encode')), type, quality));
  };
  const jpeg = (c, q) => encode(c, 'image/jpeg', q);
  async function bitmap(file, type) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { if (type !== 'heic') throw e; }
    return createImageBitmap(await (await heic()).heicTo({ blob: file, type: 'image/jpeg', quality: .92 }));
  }
  // 긴 쪽을 max로 줄이고 90도 단위로 돌린다. 투명한 곳은 흰색
  function draw(bmp, max, rot = 0) {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = bmp.width * k, h = bmp.height * k, side = rot % 180;
    const c = canvas(side ? h : w, side ? w : h), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(bmp, -w / 2, -h / 2, w, h);
    return c;
  }
  async function pageCanvas(doc, n, scale, rot) {
    const page = await doc.getPage(n), v = page.getViewport({ scale, rotation: (page.rotate + rot) % 360 }), c = canvas(v.width, v.height);
    await page.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff', intent: 'print' }).promise;
    page.cleanup();
    return c;
  }
  class Say extends Error {}
  const head = async f => new Uint8Array(await f.slice(0, 1024).arrayBuffer());

  // 한글 파일을 PDF로 바꾼 뒤 PDF와 똑같이 다룬다
  async function fromHwp(file, tell) {
    let mod, lib;
    try { [mod, lib] = await Promise.all([hangul(), pdfLib()]); await mod.load(p => tell(`한글 여는 기능 받는 중 ${p}%`)); }
    catch (e) { throw new Say('한글 여는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.'); }
    try { return await mod.toPdf(new Uint8Array(await file.arrayBuffer()), lib, tell); }
    catch (e) {
      const why = String(e && e.message || e);
      throw new Say(why.includes('비밀번호') ? '비밀번호가 걸린 한글 파일이에요. 비밀번호를 푼 뒤 넣어 주세요.' : why.includes('EMPTY_FILE') ? '내용이 없는 파일이에요.' : '이 한글 파일은 열지 못했어요. 파일이 깨졌거나 오래된 형식일 수 있어요.');
    }
  }
  async function open(file, tell, docOnly) {
    const type = kind(await head(file), file.name);
    if (docOnly && !['pdf', 'hwp', 'office'].includes(type)) throw new Say('PDF나 한글 파일을 넣어 주세요.');
    if (type === 'office') throw new Say('워드·엑셀·파워포인트에서 PDF로 저장한 뒤 넣어 주세요.');
    if (type === 'unknown') throw new Say('한글 파일, PDF, 사진만 넣을 수 있어요.');
    if (type !== 'pdf' && type !== 'hwp') {
      const bmp = await bitmap(file, type), c = draw(bmp, 3000); bmp.close();
      const master = await jpeg(c, .93); free(c);
      return { photo: true, name: file.name, bytes: file.size, master, pages: 1, rot: 0 };
    }
    const made = type === 'hwp' ? await fromHwp(file, tell) : null, data = made ? made.pdf : new Uint8Array(await file.arrayBuffer()), js = await pdfJs();
    let doc;
    try { doc = await js.getDocument({ data: data.slice(), isEvalSupported: false, cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/' }).promise; }
    catch (e) { throw new Say(e.name === 'PasswordException' ? '비밀번호가 걸린 PDF예요. PDF 비밀번호 해제·설정에서 푼 뒤 넣어 주세요.' : e.name === 'InvalidPDFException' ? '파일이 깨져서 열 수 없어요.' : '파일을 열지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.'); }
    const item = { data, cut: made && made.cut, photo: false, name: file.name, bytes: file.size, doc, pages: doc.numPages, rot: 0 };
    try { item.lib = await (await pdfLib()).PDFDocument.load(data, { updateMetadata: false }); }
    catch (e) {
      const may = await doc.getPermissions();
      if (may && !may.includes(js.PermissionFlag.PRINT)) { doc.destroy(); throw new Say('인쇄가 막힌 PDF라 쓸 수 없어요.'); }
    }
    return item;
  }

  async function build(items, limit, tick) {
    const { PDFDocument, degrees } = await pdfLib();
    const make = async step => {
      const out = await PDFDocument.create(); let flat = false;
      const put = async (c, q, box) => { const im = await out.embedJpg(await (await jpeg(c, q)).arrayBuffer()); free(c); out.addPage([box.W, box.H]).drawImage(im, { x: box.x, y: box.y, width: box.w, height: box.h }); };
      for (const it of items) {
        if (it.photo) { const b = await createImageBitmap(it.master), c = draw(b, step.max, it.rot); b.close(); await put(c, step.q, a4(c.width, c.height)); }
        else if (it.lib && !step.pdf) for (const p of await out.copyPages(it.lib, it.lib.getPageIndices())) { p.setRotation(degrees((((p.getRotation().angle + it.rot) % 360) + 360) % 360)); out.addPage(p); }
        else {
          flat = true;
          for (let n = 1; n <= it.pages; n++) {
            const k = (step.pdf || 150) / 72, c = await pageCanvas(it.doc, n, k, it.rot), W = c.width / k, H = c.height / k;
            await put(c, step.pq || .8, { W, H, x: 0, y: 0, w: W, h: H }); tick();
          }
        }
        tick();
      }
      const blob = new Blob([await out.save()], { type: 'application/pdf' });
      return { blob, flat, pages: out.getPageCount() };
    };
    let best;
    const photos = items.some(i => i.photo), pdfs = items.some(i => !i.photo);
    for (const s of STEPS) {
      if (best && !s.pdf && !photos) continue;
      if (best && s.pdf && !pdfs && s.max > 850) continue;
      const r = await make(s);
      if (!best || r.blob.size < best.blob.size) best = r;
      if (!limit || r.blob.size <= limit) return best;
    }
    return best;
  }

  const $ = id => document.getElementById(id);
  let url;
  function save(blob, name) { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); }
  // 문서 변환기에서 고른 파일을 다음 도구로 넘긴다. 이 기기의 보관함에 잠깐 두고, 받는 쪽이 꺼내면서 바로 지운다
  const box = (mode, f) => new Promise((ok, no) => { const r = indexedDB.open('toolpang-give', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => no(r.error); r.onsuccess = () => { const db = r.result, t = db.transaction('f', mode), q = f(t.objectStore('f')); t.oncomplete = () => { db.close(); ok(q?.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; });
  // 탭 여러 개가 한꺼번에 넘겨도 섞이지 않게 열쇠를 따로 쓴다. 열쇠 앞은 넣은 시각이고, 찾아가지 않은 것은 10분이 지나면 다음에 쓸 때 지운다
  const old = s => s.delete(IDBKeyRange.upperBound(String(Date.now() - 6e5))), give = async files => { const key = Date.now() + '-' + Math.random().toString(36).slice(2, 8); await box('readwrite', s => { old(s); s.put(files, key); }); return '#given=' + key; }, taken = key => box('readwrite', s => { const q = s.get(key); s.delete(key); old(s); return q; });
  function drop(onFiles) {
    const zone = $('drop'), input = $('file');
    // 도구 화면: 파일을 넣으면 올리는 곳은 한 줄로 줄고 설정이 나온다. 다 되면 결과가 보이게 옮긴다
    const calc = zone.closest('.calc'), got = onFiles; if (calc) { onFiles = f => { if (f.length) calc.classList.add('is-on'); return got(f); }; if ($('done')) new MutationObserver(() => { if (!$('done').hidden) $('done').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }).observe($('done'), { attributeFilter: ['hidden'] }); }
    const over = on => { zone.classList.toggle('is-over', on); document.body.classList.toggle('is-dropping', on); };
    input.addEventListener('change', () => { onFiles([...input.files]); input.value = ''; });
    $('pick')?.addEventListener('click', () => input.click());
    ['dragover', 'drop'].forEach(t => document.addEventListener(t, e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); }));
    document.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) over(true); });
    document.addEventListener('dragleave', e => { if (!e.relatedTarget) over(false); });
    // 앱으로 설치한 뒤 파일을 두 번 누르면 이리로 온다
    root.launchQueue?.setConsumer(async p => { const files = await Promise.all((p.files || []).map(h => h.getFile())); if (files.length) onFiles(files); });
    if (location.hash.startsWith('#given=')) { const key = location.hash.slice(7); history.replaceState(null, '', location.pathname); taken(key).then(f => f?.length && onFiles(f)).catch(() => {}); }
    document.addEventListener('drop', e => { over(false); if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]); });
  }
  // 편집기의 글자 크기 단추. 10.5에서 늘리면 11, 줄이면 10이 된다. 직접 친 것과 같게 알린다
  function sizer() { document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => { const e = $('size'), v = Number(e.value) || 10; e.value = Math.max(+e.min, Math.min(+e.max, b.dataset.size > 0 ? Math.floor(v) + 1 : Math.ceil(v) - 1)); e.dispatchEvent(new Event('change', { bubbles: true })); })); }
  // 편집기의 저장 알림
  function toast() { $('done-x').addEventListener('click', () => { $('done').hidden = true; }); }

  api.merge = () => {
    let items = [], busy = false, made = null, dragged = null;
    const errors = [];
    const stale = () => { made = null; $('done').hidden = true; $('go').hidden = false; }, apart = () => $('one') && !$('one').checked && items.length > 1;
    const status = t => { $('status').textContent = t; };
    const label = () => { const v = $('limit').value; $('go').textContent = !$('one') && items.length > 1 ? '합쳐서 저장' : apart() ? `PDF ${items.length}개로 저장` : 'PDF로 저장'; $('opt-say').textContent = (v === '0' ? '용량 제한' : v === 'own' ? '용량 직접 정함' : v + 'MB 아래로 맞춤') + '·파일 이름'; if ($('one')) $('opt-say').textContent = '한 파일로 합치기·' + $('opt-say').textContent; };
    async function thumb(it) {
      const c = it.photo ? await (async () => { const b = await createImageBitmap(it.master), r = draw(b, 240, it.rot); b.close(); return r; })()
        : await (async () => { const p = await it.doc.getPage(1), v = p.getViewport({ scale: 1 }); return pageCanvas(it.doc, 1, 240 / Math.max(v.width, v.height), it.rot); })();
      it.thumb = c;
    }
    function paint() {
      $('list').replaceChildren(...items.map((it, i) => {
        const li = $('row').content.firstElementChild.cloneNode(true), q = s => li.querySelector(s);
        q('.file-pic').append(it.thumb); q('strong').textContent = it.name;
        q('.file-info').textContent = (it.photo ? '사진' : it.pages + '쪽') + ' · ' + size(it.bytes);
        li.querySelectorAll('button').forEach(b => { b.setAttribute('aria-label', it.name + ' ' + b.title); b.disabled = busy || (b.dataset.do === 'up' && !i) || (b.dataset.do === 'down' && i === items.length - 1); b.addEventListener('click', () => act(b.dataset.do, i)); });
        li.draggable = !busy;
        li.addEventListener('dragstart', e => { dragged = it; e.dataTransfer.setData('text/plain', ''); e.dataTransfer.effectAllowed = 'move'; });
        li.addEventListener('dragover', e => { if (dragged) { e.preventDefault(); li.classList.add('is-over'); } });
        li.addEventListener('dragleave', () => li.classList.remove('is-over'));
        li.addEventListener('drop', e => { if (!dragged) return; e.preventDefault(); const from = items.indexOf(dragged); dragged = null; items.splice(i, 0, ...items.splice(from, 1)); stale(); paint(); });
        li.addEventListener('dragend', () => { dragged = null; });
        return li;
      }));
      $('go').disabled = busy || !items.length; label();
      const pages = items.reduce((a, b) => a + b.pages, 0);
      $('sum').textContent = items.length ? `파일 ${items.length}개 · ${pages}쪽` : '파일을 넣어 주세요';
      $('errs').replaceChildren(...errors.map(t => { const d = document.createElement('div'), p = document.createElement('p'); d.className = 'ds-banner'; p.className = 'ds-banner__message'; p.textContent = t; d.append(p); return d; }));
    }
    async function act(what, i) {
      if (busy) return;
      if (what === 'save') {
        busy = true; paint(); status('저장하는 중');
        try { save((await build([items[i]], 0, () => {})).blob, safeName(items[i].name.replace(/\.[^.]+$/, ''), '문서') + '.pdf'); status(''); } catch (e) { status('저장하지 못했어요. 다시 해 주세요.'); }
        busy = false; paint(); return;
      }
      if (what === 'up' || what === 'down') { const j = i + (what === 'up' ? -1 : 1); [items[i], items[j]] = [items[j], items[i]]; }
      if (what === 'del') { const [x] = items.splice(i, 1); if (x.doc) x.doc.destroy(); }
      stale();
      if (what === 'turn') { items[i].rot = (items[i].rot + 90) % 360; await thumb(items[i]); }
      paint();
    }
    drop(async files => {
      if (busy || !files.length) return;
      busy = true; errors.length = 0; stale(); paint();
      for (const [n, f] of files.entries()) {
        const at = files.length > 1 ? ` (파일 ${n + 1}/${files.length})` : '';
        status('파일 여는 중' + at);
        try { const it = await open(f, t => status(t + at)); await thumb(it); items.push(it); if (it.cut && it.cut.length) errors.push(`${f.name}: ${it.cut.join(', ')}쪽의 그림이 쪽 아래로 잘렸을 수 있어요. 완성된 파일을 확인해 주세요.`); }
        catch (e) { errors.push(f.name + ': ' + (e instanceof Say ? e.message : '파일을 열지 못했어요. 다른 파일로 다시 해 주세요.')); }
        paint();
      }
      busy = false; status(''); paint();
    });
    $('limit').addEventListener('input', () => { $('own').hidden = $('limit').value !== 'own'; stale(); label(); }); $('one')?.addEventListener('input', () => { stale(); label(); });
    $('mb').addEventListener('input', stale);
    $('go').addEventListener('click', async () => {
      const v = $('limit').value, mb = v === 'own' ? Number($('mb').value) : Number(v);
      if (v === 'own' && !(mb > 0 && mb <= 500)) { status('용량 제한을 0보다 크게 넣어 주세요.'); return; }
      busy = true; stale(); paint(); let t = 0; status('PDF 만드는 중');
      try {
        const tell = () => { status('PDF 만드는 중' + '.'.repeat(++t % 4)); }, before = items.reduce((a, b) => a + b.bytes, 0); let over = false;
        if (apart()) {
          const name = unique(), files = []; let pages = 0, flat = false;
          for (const it of items) { const r = await build([it], mb * 1e6, tell); pages += r.pages; flat ||= r.flat; over ||= !!mb && r.blob.size > mb * 1e6; files.push({ name: name(stem(it.name), '.pdf'), bytes: new Uint8Array(await r.blob.arrayBuffer()) }); }
          made = { blob: new Blob(zip(files), { type: 'application/zip' }), pages, flat, zip: true };
        } else { made = await build(items, mb * 1e6, tell); over = mb && made.blob.size > mb * 1e6; }
        $('out').textContent = size(made.blob.size);
        $('detail').textContent = `${made.zip ? `PDF ${items.length}개를 ZIP으로 묶음 · ` : ''}${made.pages}쪽 · 원래 ${size(before)}`;
        $('note').hidden = !(over || made.flat);
        $('note').firstElementChild.textContent = over ? `${mb}MB보다 작게 줄이지 못했어요. 파일을 나눠서 만들어 주세요.` : '일부 PDF 쪽을 그림으로 바꿨어요. 그 쪽은 글자를 선택하거나 검색할 수 없으니 작은 글자가 잘 보이는지 확인하세요.';
        $('done').hidden = false; $('go').hidden = true; status(''); $('get').click();
      } catch (e) { stale(); status('PDF를 만들지 못했어요. 파일 수를 줄여 다시 해 주세요.'); }
      busy = false; paint();
    });
    $('get').addEventListener('click', () => { if (made?.zip) return save(made.blob, safeName($('name').value, 'PDF 변환') + '.zip'); if (made) save(made.blob, safeName($('name').value, items.length === 1 ? safeName(items[0].name.replace(/\.[^.]+$/, ''), '제출서류') : '제출서류') + '.pdf'); });
    paint();
  };

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const banner = t => { const d = el('div', 'ds-banner'); d.append(el('p', 'ds-banner__message', t)); return d; };
  const why = e => e instanceof Say ? e.message : '파일을 열지 못했어요. 다른 파일로 다시 해 주세요.';
  const stem = name => safeName(name.replace(/\.[^.]+$/, ''), '문서');
  // 휴대폰이 그릴 수 있는 크기를 넘지 않게 한다
  async function shot(it, n, dpi, rot = 0) {
    const p = await it.doc.getPage(n), v = p.getViewport({ scale: 1 }), k = Math.min(dpi / 72, Math.sqrt(16e6 / (v.width * v.height)));
    return pageCanvas(it.doc, n, k, rot);
  }

  api.images = () => {
    let items = [], busy = false, made = [];
    const status = t => { $('status').textContent = t; }, errs = [];
    const clear = () => { made.forEach(m => URL.revokeObjectURL(m.url)); made = []; $('shots').replaceChildren(); $('done').hidden = true; $('go').hidden = false; $('go').textContent = $('type').value === 'png' ? 'PNG로 저장' : 'JPG로 저장'; };
    function paint() {
      $('list').replaceChildren(...items.map((it, i) => {
        const li = $('row').content.firstElementChild.cloneNode(true), b = li.querySelector('button');
        li.querySelector('.file-pic').append(it.thumb); li.querySelector('strong').textContent = it.name; li.querySelector('.file-info').textContent = it.pages + '쪽 · ' + size(it.bytes);
        b.setAttribute('aria-label', it.name + ' 빼기'); b.disabled = busy; b.addEventListener('click', () => { if (busy) return; items.splice(i, 1)[0].doc.destroy(); clear(); paint(); });
        return li;
      }));
      $('sum').textContent = items.length ? `파일 ${items.length}개 · ${items.reduce((a, b) => a + b.pages, 0)}쪽` : '파일을 넣어 주세요';
      $('go').disabled = busy || !items.length; $('errs').replaceChildren(...errs.map(banner));
    }
    drop(async files => {
      if (busy || !files.length) return;
      busy = true; errs.length = 0; clear(); paint();
      for (const f of files) {
        status('파일 여는 중');
        try { const it = await open(f, status, true); it.thumb = await shot(it, 1, 24); items.push(it); } catch (e) { errs.push(f.name + ': ' + why(e)); }
        paint();
      }
      busy = false; status(''); paint();
    });
    ['type', 'dpi', 'pages'].forEach(id => $(id).addEventListener('input', () => { if (!busy) clear(); }));
    $('go').addEventListener('click', async () => {
      const text = $('pages').value, want = text.trim() ? range(text, Math.max(...items.map(i => i.pages))) : null;
      if (text.trim() && !want) { status('쪽 번호를 1-3, 5처럼 넣어 주세요.'); return; }
      busy = true; clear(); paint();
      const png = $('type').value === 'png', dpi = Number($('dpi').value), ext = png ? '.png' : '.jpg', name = unique();
      const todo = items.flatMap(it => Array.from({ length: it.pages }, (_, i) => i + 1).filter(n => !want || want.includes(n)).map(n => ({ it, n })));
      try {
        for (const [i, { it, n }] of todo.entries()) {
          status(`그림으로 바꾸는 중 ${i + 1}/${todo.length}`);
          const c = await shot(it, n, dpi), w = c.width, h = c.height;
          const blob = await (png ? encode(c, 'image/png') : jpeg(c, .92));
          free(c);
          const m = { blob, name: name(stem(it.name) + (it.pages > 1 ? '_' + String(n).padStart(String(it.pages).length, '0') : ''), ext), url: URL.createObjectURL(blob) };
          made.push(m);
          const li = el('li', 'page'), img = el('img'), b = el('button', 'ds-button ds-button--small ds-button--secondary', '저장');
          img.src = m.url; img.loading = 'lazy'; img.alt = n + '쪽'; b.type = 'button'; b.setAttribute('aria-label', m.name + ' 저장'); b.addEventListener('click', () => save(m.blob, m.name));
          const pic = el('span', 'page-pic'); pic.append(img); li.append(pic, el('span', 'page-no', `${n}쪽 · ${w}×${h}`), b); $('shots').append(li);
        }
        $('out').textContent = made.length + '장'; $('detail').textContent = '모두 ' + size(made.reduce((a, m) => a + m.blob.size, 0));
        $('done').hidden = !made.length; $('go').hidden = !!made.length; status(made.length ? '' : '그 번호의 쪽이 없어요.'); if (made.length) $('get').click();
      } catch (e) { clear(); status('그림으로 바꾸지 못했어요. 쪽 번호를 나눠서 다시 해 주세요.'); }
      busy = false; paint();
    });
    $('get').addEventListener('click', async () => {
      if (made.length === 1) return save(made[0].blob, made[0].name);
      const files = []; for (const m of made) files.push({ name: m.name, bytes: new Uint8Array(await m.blob.arrayBuffer()) });
      save(new Blob(zip(files), { type: 'application/zip' }), stem(items[0].name) + '_그림.zip');
    });
    paint();
  };

  // 고른 쪽을 새 PDF로. pages: [{ n, rot }]
  async function bind(it, pages) {
    const { PDFDocument, degrees } = await pdfLib(), out = await PDFDocument.create();
    if (it.lib) (await out.copyPages(it.lib, pages.map(p => p.n - 1))).forEach((p, i) => { p.setRotation(degrees((p.getRotation().angle + pages[i].rot + 360) % 360)); out.addPage(p); });
    else for (const p of pages) {
      const c = await shot(it, p.n, 200, p.rot), v = (await it.doc.getPage(p.n)).getViewport({ scale: 1 }), side = p.rot % 180, W = side ? v.height : v.width, H = side ? v.width : v.height;
      const im = await out.embedJpg(await (await jpeg(c, .85)).arrayBuffer()); free(c); out.addPage([W, H]).drawImage(im, { x: 0, y: 0, width: W, height: H });
    }
    return out.save();
  }
  api.split = () => {
    let it = null, pages = [], picked = new Set(), busy = false, made = null, dragged = null, line = Promise.resolve();
    const status = t => { $('status').textContent = t; };
    const stale = () => { made = null; $('done').hidden = true; };
    const eye = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); const p = pages.find(x => x.li === e.target); if (p) draw1(p); } }), { rootMargin: '400px' });
    function draw1(p) {
      const mine = it; p.seen = true;
      line = line.then(async () => {
        if (mine !== it) return;
        const v = (await mine.doc.getPage(p.n)).getViewport({ scale: 1 }), c = await pageCanvas(mine.doc, p.n, 300 / Math.max(v.width, v.height), p.rot);
        if (mine === it) p.li.querySelector('.page-pic').replaceChildren(c);
      }).catch(() => {});
    }
    function card(p) {
      const li = $('cell').content.firstElementChild.cloneNode(true), pick = li.querySelector('.page-pick'); p.li = li;
      li.querySelector('.page-no').textContent = p.n; pick.setAttribute('aria-label', p.n + '쪽 고르기');
      pick.addEventListener('click', () => { if (busy) return; picked.has(p) ? picked.delete(p) : picked.add(p); $('pages').value = ranges([...picked].map(x => x.n)); status(''); stale(); mark(); });
      li.querySelectorAll('[data-do]').forEach(b => { b.setAttribute('aria-label', p.n + '쪽 ' + b.title); b.addEventListener('click', () => {
        if (busy) return; const i = pages.indexOf(p), j = i + ({ up: -1, down: 1 }[b.dataset.do] || 0);
        if (b.dataset.do === 'turn') { p.rot = (p.rot + 90) % 360; if (p.seen) draw1(p); } else if (pages[j]) { [pages[i], pages[j]] = [pages[j], pages[i]]; layout(); b.focus(); }
        stale(); mark();
      }); });
      li.addEventListener('dragstart', e => { dragged = p; e.dataTransfer.setData('text/plain', ''); e.dataTransfer.effectAllowed = 'move'; });
      li.addEventListener('dragover', e => { if (dragged) { e.preventDefault(); li.classList.add('is-over'); } });
      li.addEventListener('dragleave', () => li.classList.remove('is-over'));
      li.addEventListener('drop', e => { li.classList.remove('is-over'); if (!dragged || busy) return; e.preventDefault(); const from = pages.indexOf(dragged), to = pages.indexOf(p); dragged = null; pages.splice(to, 0, ...pages.splice(from, 1)); layout(); stale(); mark(); });
      li.addEventListener('dragend', () => { dragged = null; });
      eye.observe(li);
      return li;
    }
    const layout = () => $('grid').replaceChildren(...pages.map(p => p.li));
    const hows = [...document.querySelectorAll('[data-how]')], moved = () => pages.some((p, i) => p.n !== i + 1 || p.rot);
    function mark() {
      pages.forEach((p, i) => { p.li.classList.toggle('is-picked', picked.has(p)); p.li.querySelector('.page-pick').setAttribute('aria-pressed', picked.has(p)); p.li.querySelector('[data-do=up]').disabled = !i; p.li.querySelector('[data-do=down]').disabled = i === pages.length - 1; });
      $('sum').textContent = !it ? '파일을 넣어 주세요' : picked.size ? `${pages.length}쪽 중 ${picked.size}쪽 고름` : '쪽을 눌러 고르세요';
      // 지금 할 수 있는 일만 켜고, 그 가운데 하나만 남색으로 둔다
      const turned = moved(), main = picked.size ? 'keep' : turned ? 'all' : 'each';
      hows.forEach(b => { const h = b.dataset.how, need = h === 'keep' || h === 'drop'; b.disabled = busy || !it || need && !picked.size || h === 'drop' && picked.size === pages.length; b.hidden = h === 'all' && !turned; if (h !== 'every') { b.classList.toggle('ds-button--primary', h === main); b.classList.toggle('ds-button--secondary', h !== main); } });
    }
    drop(async files => {
      if (busy || !files.length) return;
      busy = true; stale(); $('errs').replaceChildren(); mark(); status('파일 여는 중');
      try {
        const next = await open(files[0], status, true); if (it) it.doc.destroy();
        it = next; pages = Array.from({ length: it.pages }, (_, i) => ({ n: i + 1, rot: 0 })); picked = new Set(); $('pages').value = ''; pages.forEach(card); layout(); $('name').textContent = `${it.name} · ${size(it.bytes)}`;
        if (files.length > 1) $('errs').replaceChildren(banner('첫 번째 파일만 열었어요.'));
      } catch (e) { $('errs').replaceChildren(banner(files[0].name + ': ' + why(e))); }
      busy = false; status(''); mark();
    });
    $('pages').addEventListener('input', () => { const r = range($('pages').value, pages.length); stale(); status(r || !it ? '' : `쪽 번호를 1-3, 5처럼 넣어 주세요. ${pages.length}쪽까지 있어요.`); picked = new Set(r ? pages.filter(p => r.includes(p.n)) : []); mark(); });
    $('n').addEventListener('input', () => { stale(); mark(); });
    hows.forEach(b => b.addEventListener('click', async () => {
      const how = b.dataset.how, step = how === 'each' ? 1 : Number($('n').value), base = stem(it.name);
      if (how === 'every' && !(Number.isInteger(step) && step > 0)) { status('몇 쪽마다 나눌지 1보다 크게 넣어 주세요.'); return; }
      const chosen = how === 'keep' ? pages.filter(p => picked.has(p)) : how === 'drop' ? pages.filter(p => !picked.has(p)) : pages;
      if (!chosen.length) { status('남는 쪽이 없어요. 지울 쪽을 줄여 주세요.'); return; }
      busy = true; stale(); mark();
      try {
        const sets = how === 'each' || how === 'every' ? Array.from({ length: Math.ceil(chosen.length / step) }, (_, i) => chosen.slice(i * step, i * step + step)) : [chosen], files = [], name = unique();
        for (const [i, s] of sets.entries()) { status(sets.length > 1 ? `나누는 중 ${i + 1}/${sets.length}` : 'PDF 만드는 중'); files.push({ name: name(sets.length > 1 ? `${base}_${String(i + 1).padStart(String(sets.length).length, '0')}` : base + '_정리', '.pdf'), bytes: await bind(it, s) }); await new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); }); }
        made = files.length > 1 ? { blob: new Blob(zip(files), { type: 'application/zip' }), name: base + '_나눔.zip' } : { blob: new Blob([files[0].bytes], { type: 'application/pdf' }), name: files[0].name };
        $('out').textContent = files.length > 1 ? `파일 ${files.length}개` : `${chosen.length}쪽`; $('detail').textContent = size(made.blob.size) + (files.length > 1 ? ' · ZIP으로 묶음' : '');
        $('note').hidden = !!it.lib; $('note').firstElementChild.textContent = '이 PDF는 쪽을 그림으로 바꿨어요. 글자를 선택하거나 검색할 수 없어요.';
        $('done').hidden = false; status(''); $('get').click();
      } catch (e) { made = null; status('PDF를 만들지 못했어요. 다른 파일로 다시 해 주세요.'); }
      busy = false; mark();
    }));
    $('get').addEventListener('click', () => { if (made) save(made.blob, made.name); });
    mark();
  };

  api.photo = () => {
    let bmp = null, name = '', cx = .5, cy = .5, result = null, turn = 0, timer;
    const status = t => { $('status').textContent = t; };
    const RATIO = { free: 0, id: 3.5 / 4.5, half: 3 / 4, square: 1 };
    // 원본에서 잘라 쓸 영역
    function box() {
      const r = RATIO[$('ratio').value] || bmp.width / bmp.height, z = Number($('zoom').value);
      let w = bmp.width, h = w / r; if (h > bmp.height) { h = bmp.height; w = h * r; }
      w /= z; h /= z;
      cx = Math.min(1 - w / 2 / bmp.width, Math.max(w / 2 / bmp.width, cx)); cy = Math.min(1 - h / 2 / bmp.height, Math.max(h / 2 / bmp.height, cy));
      return { x: cx * bmp.width - w / 2, y: cy * bmp.height - h / 2, w, h };
    }
    function cut(b, w, h) { const c = canvas(w, h), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height); return c; }
    function view() { const b = box(), k = Math.min(1, 720 / Math.max(b.w, b.h)), c = cut(b, b.w * k, b.h * k), v = $('view'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); free(c); v.style.touchAction = v.style.cursor = ''; if ($('ratio').value === 'free' && Number($('zoom').value) === 1) { v.style.touchAction = 'auto'; v.style.cursor = 'default'; } }
    async function make() {
      const me = ++turn, b = box(), kb = $('kb').value === '' ? 0 : Number($('kb').value), px = $('px').value === '' ? 0 : Number($('px').value);
      if (!(kb >= 5) || !(px === 0 || (px >= 50 && px <= 6000))) { result = null; $('done').hidden = true; status('용량은 5KB 이상, 가로는 50~6000픽셀로 넣어 주세요.'); return; }
      status('');
      let w = px || Math.min(b.w, 3000), r, c;
      const ratio = b.h / b.w;
      for (;;) {
        c = cut(b, w, w * ratio);
        r = await bestQuality(q => jpeg(c, q), kb * 1000, px ? .1 : .6);
        if (me !== turn) return;
        if (r.size <= kb * 1000 || px || w < 80) break;
        free(c); w *= .82;
      }
      result = r; $('out').textContent = size(r.size); $('detail').textContent = `${c.width} × ${c.height}픽셀 · JPG`;
      const over = r.size > kb * 1000, big = px && px > b.w;
      $('note').hidden = !(over || big);
      $('note').firstElementChild.textContent = over ? '이 크기로는 용량을 맞출 수 없어요. 가로 픽셀을 줄이거나 비워 주세요.' : '원본보다 크게 늘려서 흐릴 수 있어요.';
      $('done').hidden = false;
    }
    const change = () => { if (!bmp) return; view(); clearTimeout(timer); timer = setTimeout(() => make().catch(() => status('사진을 만들지 못했어요. 다른 사진으로 해 주세요.')), 150); };
    drop(async files => {
      const f = files[0]; if (!f) return;
      status('사진 여는 중');
      try {
        const type = kind(await head(f), f.name);
        if (type !== 'image' && type !== 'heic') throw new Say(type === 'pdf' ? 'PDF는 PDF 합치기에서 줄일 수 있어요.' : '사진 파일만 넣을 수 있어요.');
        const next = await bitmap(f, type); if (bmp) bmp.close(); bmp = next; name = f.name.replace(/\.[^.]+$/, '');
        cx = cy = .5; $('zoom').value = 1; $('before').textContent = `${size(f.size)} · ${bmp.width} × ${bmp.height}픽셀`;
        $('stage').hidden = false; status(''); change();
      } catch (e) { status(e instanceof Say ? e.message : '사진을 열지 못했어요. 다른 사진으로 해 주세요.'); }
    });
    ['ratio', 'zoom', 'kb', 'px'].forEach(id => $(id).addEventListener('input', change));
    document.querySelectorAll('[data-for]').forEach(b => b.addEventListener('click', change));
    let from = null; const v = $('view');
    v.addEventListener('pointerdown', e => { if (!bmp) return; from = { x: e.clientX, y: e.clientY, cx, cy }; v.setPointerCapture(e.pointerId); });
    v.addEventListener('pointermove', e => { if (!from) return; const b = box(), s = v.getBoundingClientRect(); cx = from.cx - (e.clientX - from.x) / s.width * b.w / bmp.width; cy = from.cy - (e.clientY - from.y) / s.height * b.h / bmp.height; change(); });
    ['pointerup', 'pointercancel'].forEach(t => v.addEventListener(t, () => { from = null; }));
    $('get').addEventListener('click', () => { if (result) save(result, safeName(name, '사진') + '_' + Math.round(result.size / 1000) + 'KB.jpg'); });
  };
  api.inside = { give, toast, sizer, Say, hangul, build, open, shot, pageCanvas, pdfLib, pdfJs, drop, save, stem, banner, why, encode, jpeg, el, bitmap, kind, head, canvas, free };
  root.Papers = api;
})(globalThis);
