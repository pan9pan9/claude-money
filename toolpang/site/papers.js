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
    if (s.slice(4, 8) === 'ftyp' && /^avi[fs]/.test(s.slice(8, 12))) return 'image';
    if (s.slice(4, 8) === 'ftyp' && /^(heic|heix|hevc|heim|heis|mif1|msf1)/.test(s.slice(8, 12))) return 'heic';
    if (ext === 'hwp' || ext === 'hwpx' || s.includes('application/hwp+zip')) return 'hwp';
    if (/^(docx?|xlsx?|pptx?)$/.test(ext)) return 'office';
    return 'unknown';
  }
  const size = n => n >= 1e6 ? (Math.round(n / 1e5) / 10) + 'MB' : Math.max(1, Math.round(n / 1000)) + 'KB';
  // 이름에 쓸 수 없는 글자를 뺀다. 맥에서 온 이름은 한글이 자음과 모음으로 풀려 있어 다시 붙인다
  const safeName = (s, fallback) => (s.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\.(pdf|jpe?g)$/i, '').trim().slice(0, 80) || fallback);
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
  // ---- PDF 쪽을 새 파일로 옮기기. 합치기, 나누기, 편집, 한글 PDF 변환이 함께 쓴다. L은 pdf-lib, it은 { lib: pdf-lib 문서, doc: pdf.js 문서 } ----
  // pdf-lib의 copyPages는 서식 묶음과 링크를 따라가서, 고르지 않은 쪽과 가린 쪽까지 파일에 담는다. 그래서 직접 옮기고, 저장할 때 아무도 쓰지 않는 것을 지운다.
  // 서식 칸은 보이는 모양 그대로 쪽에 새긴다(더는 채울 수 없다). 고치면 tests/test-pdf-left.js를 꼭 돌린다
  const PAGE = new Set('Type MediaBox CropBox BleedBox TrimBox ArtBox Rotate Resources Contents Group UserUnit Annots'.split(' '));
  const NOTE = new Set('Type Subtype Rect Contents NM M F AP AS Border C CA ca BS BE QuadPoints InkList Vertices L LE LL LLE LLO IC Cap IT CO CP RD Q DA DS RC T Subj CreationDate Name Sy Path FS Open State StateModel RT A Dest H RO BM OverlayText Repeat Sound Movie MK RichMediaContent RichMediaSettings 3DD 3DV 3DA 3DI'.split(' '));
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const around = (m, [a, b, c, d]) => { const p = [[a, b], [c, b], [a, d], [c, d]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  function mover(L) {
    const { PDFDict, PDFArray, PDFRef, PDFStream, PDFNumber, PDFString, PDFHexString, PDFNull } = L, N = s => L.PDFName.of(s), is = (x, ...l) => l.some(t => x instanceof t);
    const get = (d, k) => { const v = d.get(N(k)); return is(v, PDFRef) ? d.context.lookup(v) : v; }, sub = (d, k = 'Subtype') => { const v = get(d, k); return is(v, L.PDFName) ? v.decodeText() : ''; };
    const nums = a => is(a, PDFArray) ? a.asArray().map(x => is(x, PDFRef) ? a.context.lookup(x) : x).map(x => is(x, PDFNumber) ? x.asNumber() : 0) : null, num = (d, k) => { const v = get(d, k); return is(v, PDFNumber) ? v.asNumber() : 0; };
    const sorted = r => [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])], need = doc => { const f = get(doc.catalog, 'AcroForm'), d = is(f, PDFDict) && get(f, 'DA'); return { on: is(f, PDFDict) && String(get(f, 'NeedAppearances')) === 'true', da: is(d, PDFString, PDFHexString) ? d.decodeText() : '' }; };
    const latin = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
    const read = s => latin(s.getUnencodedContents ? s.getUnencodedContents() : L.decodePDFRawStream(s).decode());
    const body = node => { const c = get(node, 'Contents'); return (is(c, PDFArray) ? c.asArray().map(r => node.context.lookup(r)) : [c]).filter(s => is(s, PDFStream)).map(read).join('\n'); };
    const plain = s => s.replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    const names = t => { const out = new Set(), re = /\/([^\0\t\n\f\r ()<>[\]{}\/%]+)/g; let m; while ((m = re.exec(t))) out.add(plain(m[1])); return out; };

    // ---- 쪽이 부르는 그림과 글꼴만 남긴다. 여러 쪽이 자원 목록 하나를 함께 쓰는 PDF가 많다 ----
    const strokes = f => { const c = get(f, 'CharProcs'); return is(c, PDFDict) ? c.keys().map(k => c.lookup(k)).filter(s => is(s, PDFStream)) : []; };
    function prune(res, t, done) {
      const used = names(t), out = res.context.obj({}), queue = [...used], had = new Set();
      // 자원 목록이 없는 조각은 부른 쪽 것을 빌려 쓴다. 그 조각이 부르는 이름도 센다
      while (queue.length) { const n = queue.pop(); for (const k of ['XObject', 'Pattern', 'Font']) { const d = get(res, k), x = is(d, PDFDict) && get(d, n), own = is(x, PDFStream) ? x.dict : x; if (!is(own, PDFDict) || own.has(N('Resources')) || had.has(x)) continue; had.add(x); const list = is(x, PDFStream) ? (k === 'Pattern' || sub(own) === 'Form' ? [x] : []) : sub(own) === 'Type3' ? strokes(own) : []; for (const s of list) for (const m of names(read(s))) if (!used.has(m)) { used.add(m); queue.push(m); } } }
      if (res.has(N('ProcSet'))) out.set(N('ProcSet'), res.get(N('ProcSet')));
      for (const k of ['XObject', 'Font', 'Pattern', 'Shading', 'ExtGState', 'ColorSpace', 'Properties']) { const d = get(res, k); if (!is(d, PDFDict)) continue; const keep = res.context.obj({}); for (const [key, v] of d.entries()) { const n = key.decodeText(); if (used.has(n) || /^Default/.test(n)) { keep.set(key, v); inner(is(v, PDFRef) ? res.context.lookup(v) : v, done); } } out.set(N(k), keep); }
      return out;
    }
    function inner(v, done) {
      const d = is(v, PDFStream) ? v.dict : v; if (!is(d, PDFDict) || done.has(v)) return; done.add(v);
      ['PieceInfo', 'Metadata', 'OPI', 'Alternates', 'Ref', 'StructParent', 'StructParents', 'LastModified'].forEach(k => d.delete(N(k)));
      const r = get(d, 'Resources'), m = get(d, 'SMask'); if (is(m, PDFDict)) inner(get(m, 'G'), done);
      if (is(r, PDFDict)) try { d.set(N('Resources'), prune(r, is(v, PDFStream) ? read(v) : strokes(d).map(read).join('\n'), done)); } catch (e) { /* 풀 수 없는 조각은 그대로 둔다. 뺀 쪽이 있으면 risky가 먼저 걸러 그림으로 바꾼다 */ }
    }

    // ---- 서식 칸과 도장 주석을 보이는 모양 그대로 쪽에 새긴다. o: { pick(주석) 새길지, need(문서), crop(자리, 글) 모양이 없는 값을 그린 PNG, form 원래 서식에서도 뺄 때 } ----
    const inherit = (d, k) => { for (let i = 0; is(d, PDFDict) && i < 32; i++) { const v = get(d, k); if (v) return v; d = get(d, 'Parent'); } };
    const unhook = (form, ref, a) => { const up = get(a, 'Parent'), l = is(up, PDFDict) ? get(up, 'Kids') : get(form, 'Fields'); if (!is(l, PDFArray)) return; const i = l.asArray().indexOf(ref); if (i >= 0) l.remove(i); if (is(up, PDFDict) && !l.size()) unhook(form, a.get(N('Parent')), up); };
    // pdf.js는 서식 글꼴에 없는 글자(한글)를 그리지 못한다. 그런 값은 칸의 크기, 색, 맞춤을 읽어 우리가 쓴다
    const wrote = (a, t, da, mk) => {
      const d = inherit(a, 'DA'), s = is(d, PDFString, PDFHexString) ? d.decodeText() : da, F = inherit(a, 'Ff'), f = is(F, PDFNumber) ? F.asNumber() : 0, q = inherit(a, 'Q'), max = inherit(a, 'MaxLen'), opt = inherit(a, 'Opt'), tone = v => v.length === 1 ? [v[0], v[0], v[0]] : v.length === 4 ? v.slice(0, 3).map(c => (1 - c) * (1 - v[3])) : v, m = /((?:[\d.]+\s+){1,4})(?:g|rg|k)\b/.exec(s.replace(/[\d.]+\s+Tf/, '')), shade = k => { const v = is(mk, PDFDict) && nums(get(mk, k)); return v && v.length ? tone(v) : null; };
      // 고르는 칸은 저장된 값과 보이는 글이 다를 수 있다
      if (is(opt, PDFArray)) for (let i = 0; i < opt.size(); i++) { const x = opt.lookup(i); if (is(x, PDFArray) && x.size() > 1 && x.lookup(0).decodeText?.() === t) { t = x.lookup(1).decodeText(); break; } }
      return { text: f & 8192 ? '*'.repeat(t.length) : t, size: Number(/([\d.]+)\s+Tf/.exec(s)?.[1]) || 0, color: m ? tone(m[1].trim().split(/\s+/).map(Number)) : [0, 0, 0], align: is(q, PDFNumber) ? q.asNumber() : 0, multi: !!(f & 4096), comb: f & 16777216 && is(max, PDFNumber) ? max.asNumber() : 0, line: shade('BC'), back: shade('BG') };
    };
    async function still(doc, page, o) {
      const cx = doc.context, node = page.node, list = get(node, 'Annots'), keep = [], ops = [], op = (n, ...a) => L.PDFOperator.of(n, a), real = v => PDFNumber.of(Math.round(v * 1e5) / 1e5); if (!is(list, PDFArray)) return 0; let n = 0;
      for (const ref of list.asArray()) {
        const a = is(ref, PDFRef) ? cx.lookup(ref) : ref, box = is(a, PDFDict) && nums(get(a, 'Rect')); if (!box || !o.pick(a, sorted(box))) { keep.push(ref); continue; }
        n++; if (o.form && sub(a) === 'Widget') { unhook(o.form, ref, a); o.form.delete(N('XFA')); }
        const F = num(a, 'F'), R = sorted(box), W = R[2] - R[0], H = R[3] - R[1]; if (F & 2 || (F & 36) === 32 || W <= 0 || H <= 0) continue;
        const ap = get(a, 'AP'), put = (x, m) => ops.push(op('q'), op('cm', ...m.map(real)), op('Do', node.newXObject('TpW', x)), op('Q'));
        let look = is(ap, PDFDict) ? ap.get(N('N')) : null, s = is(look, PDFRef) ? cx.lookup(look) : look; if (is(s, PDFDict)) { look = s.get(N(sub(a, 'AS') || 'Off')); s = is(look, PDFRef) ? cx.lookup(look) : look; } if (!is(s, PDFStream) || !is(look, PDFRef)) s = null;
        // 값은 있는데 모양이 파일에 없는 칸. 이런 칸은 보는 프로그램이 그때그때 그린다
        if (sub(a) === 'Widget' && o.crop) { const type = inherit(a, 'FT'), kind = type ? type.decodeText() : '', v = inherit(a, 'V'), t = is(v, PDFString, PDFHexString) ? v.decodeText() : is(v, L.PDFName) ? v.decodeText().replace(/^Off$/, '') : is(v, PDFArray, PDFStream) ? '1' : '', mk = get(a, 'MK'), trim = is(mk, PDFDict) && (mk.has(N('BC')) || mk.has(N('BG'))), text = kind === 'Tx' || kind === 'Ch', odd = text && /[^\0-\xff]/.test(t);
          if (text && t.trim() && (!s || o.need?.on && !odd || !s.dict.has(N('Resources'))) || !s && (t.trim() && kind !== 'Btn' && kind !== 'Sig' || trim || kind === 'Btn' && sub(a, 'AS').replace(/^Off$/, ''))) { const png = await o.crop(R, odd ? wrote(a, t, o.need?.da || '', mk) : null); if (png) { put((await doc.embedPng(png)).ref, [W, 0, 0, H, R[0], R[1]]); continue; } } }
        if (!s) continue;
        const b = around(nums(get(s.dict, 'Matrix')) || [1, 0, 0, 1, 0, 0], sorted(nums(get(s.dict, 'BBox')) || [0, 0, W, H])), w = b[2] - b[0], h = b[3] - b[1]; if (!(w > 0 && h > 0)) continue;
        s.dict.set(N('Type'), N('XObject')); s.dict.set(N('Subtype'), N('Form')); put(look, [W / w, 0, 0, H / h, R[0] - b[0] * W / w, R[1] - b[1] * H / h]);
      }
      if (n) node.set(N('Annots'), cx.obj(keep)); if (ops.length) page.pushOperators(...ops); return n;
    }

    // ---- 남길 쪽 안에 뺀 쪽의 내용이 보이지 않게 들어 있는지 ----
    // 긴 그림 하나를 쪽마다 자리만 옮겨 보여 주는 PDF, 쪽 밖에 다른 쪽 글자를 둔 PDF가 있다. 이런 쪽은 보이는 만큼만 그림으로 바꿔야 남지 않는다. 바꿀 쪽 번호를 돌려준다
    const DRAW = /\((?:[^()\\]|\\[^]|\((?:[^()\\]|\\[^])*\))*\)|((?:[-+.\d]+\s+){6})cm(?![A-Za-z*])|\/([^\0\t\n\f\r ()<>[\]{}\/%]+)\s*Do(?![A-Za-z*])|(?<![^\s\])>])([qQ])(?![^\s[(<\/])/g;
    const frame = leaf => { const m = sorted(nums(leaf.getInheritableAttribute(N('MediaBox')) && leaf.MediaBox()) || [0, 0, 612, 792]), c = nums(leaf.CropBox()), r = c ? sorted(c) : m; return [Math.max(m[0], r[0]), Math.max(m[1], r[1]), Math.min(m[2], r[2]), Math.min(m[3], r[3])]; };
    function drawn(leaf) {
      const v = frame(leaf), W = v[2] - v[0], H = v[3] - v[1], out = [];
      const walk = (t, res, m, deep) => {
        const xs = is(res, PDFDict) && get(res, 'XObject'), stack = []; let h; const re = new RegExp(DRAW.source, 'g');
        while ((h = re.exec(t))) {
          if (h[1]) m = mul(m, h[1].trim().split(/\s+/).map(Number)); else if (h[3]) { if (h[3] === 'q') stack.push(m); else m = stack.pop() || m; }
          else if (h[2]) { const x = is(xs, PDFDict) && get(xs, plain(h[2])); if (!is(x, PDFStream)) continue; const form = sub(x.dict) === 'Form', k = form ? mul(m, nums(get(x.dict, 'Matrix')) || [1, 0, 0, 1, 0, 0]) : m, b = around(k, form ? nums(get(x.dict, 'BBox')) || [0, 0, 1, 1] : [0, 0, 1, 1]);
            out.push({ key: [form, num(x.dict, 'Width'), num(x.dict, 'Height'), x.getContentsSize()].join(), x: (b[0] - v[0]) / W, y: (b[1] - v[1]) / H, over: v[0] - b[0] > W * .1 || b[2] - v[2] > W * .1 || v[1] - b[1] > H * .1 || b[3] - v[3] > H * .1 }); if (form && deep < 6) walk(read(x), get(x.dict, 'Resources') || res, k, deep + 1); }
        }
      };
      walk(body(leaf), leaf.Resources(), [1, 0, 0, 1, 0, 0], 0); return out;
    }
    async function risky(it, keep) {
      const all = it.lib.getPages(), on = new Set(keep), left = all.map((_, i) => i + 1).filter(n => !on.has(n)), bad = new Set(); if (!left.length) return bad;
      const memo = it.memo ||= { draw: new Map(), text: new Map() }, draws = n => { if (!memo.draw.has(n)) { let r = null; try { r = drawn(all[n - 1].node); } catch (e) { /* 풀 수 없는 쪽 */ } memo.draw.set(n, r); } return memo.draw.get(n); };
      const words = async n => { if (!memo.text.has(n)) { const p = await it.doc.getPage(n), [a, b, c, d] = p.view, r = { on: new Set(), off: new Set() }; for (const i of (await p.getTextContent()).items) { const s = (i.str || '').trim(); if (s.length < 2) continue; const [, , , , x, y] = i.transform, q = Math.max(i.width, i.height); r[x > c || x + q < a || y > d || y + q < b ? 'off' : 'on'].add(s); } memo.text.set(n, r); } return memo.text.get(n); };
      for (const n of on) {
        const mine = draws(n), over = mine && mine.filter(d => d.over); if (!mine || over.length && left.some(m => (draws(m) || []).some(d => over.some(o => o.key === d.key && (Math.abs(o.x - d.x) > .02 || Math.abs(o.y - d.y) > .02))))) { bad.add(n); continue; }
        if (it.doc) { const { off } = await words(n); if (off.size) for (const m of left) if ([...(await words(m)).on].some(s => off.has(s))) { bad.add(n); break; } }
      }
      return bad;
    }

    // ---- 옮기기 ----
    // 이름으로 적힌 갈 곳. 새 파일에는 이름표를 옮기지 않으니 진짜 쪽으로 바꾼다
    const bytes = s => is(s, L.PDFName) ? s.decodeText() : latin(s.asBytes());
    const named = it => it.named ||= (() => { const m = new Map(), old = get(it.lib.catalog, 'Dests'), top = get(it.lib.catalog, 'Names'), walk = (d, deep) => { if (!is(d, PDFDict) || deep > 30) return; const l = get(d, 'Names'), k = get(d, 'Kids'); if (is(l, PDFArray)) for (let i = 0; i + 1 < l.size(); i += 2) { const s = l.lookup(i); if (is(s, PDFString, PDFHexString)) m.set(bytes(s), l.lookup(i + 1)); } if (is(k, PDFArray)) for (let i = 0; i < k.size(); i++) walk(k.lookup(i), deep + 1); }; if (is(old, PDFDict)) for (const k of old.keys()) m.set(k.decodeText(), old.lookup(k)); if (is(top, PDFDict)) walk(get(top, 'Dests'), 0); return m; })();
    // nums쪽을 out으로 옮겨 PDFPage 목록을 돌려준다. 쪽을 넣는 것은 부른 쪽이 한다. o: { crop(쪽, 자리), also: Map(쪽 번호 → 이미 넣은 쪽), marks: false면 책갈피를 옮기지 않는다 }
    async function carry(out, it, list, o = {}) {
      const src = it.lib, cx = out.context, leaves = src.getPages(), copier = L.PDFObjectCopier.for(src.context, cx), refs = list.map(() => cx.nextRef()), seat = new Map(o.also || []), done = new Set(), made = [], fill = need(src); await src.flush();
      list.forEach((n, i) => { if (!seat.has(n)) seat.set(n, refs[i]); }); const spots = new Set(seat.values()), page = new Map(leaves.map((p, i) => [p.ref, i + 1])); leaves.forEach((p, i) => copier.traversedObjects.set(p.ref, seat.get(i + 1) || PDFNull));
      // 갈 곳을 새 쪽으로. 뺀 쪽이면 null
      const go = (d, at) => { if (is(d, PDFRef)) d = at.lookup(d); if (is(d, L.PDFName, PDFString, PDFHexString)) { d = named(it).get(bytes(d)); at = src.context; } if (is(d, PDFDict)) d = get(d, 'D'); if (!is(d, PDFArray) || !d.size()) return null; const f = d.get(0), to = is(f, PDFNumber) ? seat.get(f.asNumber() + 1) : at === cx ? spots.has(f) && f : seat.get(page.get(f)); return to ? cx.obj([to, ...d.asArray().slice(1).filter(x => !is(x, PDFRef))]) : null; };
      for (const [i, n] of list.entries()) {
        const node = copier.copy(leaves[n - 1].node), p = L.PDFPage.of(node, refs[i], out); cx.assign(refs[i], node); for (const k of node.keys()) if (!PAGE.has(k.decodeText())) node.delete(k);
        await still(out, p, { pick: a => sub(a) === 'Widget', need: fill, crop: o.crop && ((r, t) => o.crop(n, r, t)) });
        const notes = get(node, 'Annots'), all = is(notes, PDFArray) ? notes.asArray().filter(r => is(is(r, PDFRef) ? cx.lookup(r) : r, PDFDict)) : [], own = new Set(all);
        node.set(N('Annots'), cx.obj(all.filter(r => {
          const a = is(r, PDFRef) ? cx.lookup(r) : r, kind = sub(a), act = get(a, 'A'), what = is(act, PDFDict) ? sub(act, 'S') : '', inside = a.has(N('Dest')) || what === 'GoTo', to = inside && go(a.has(N('Dest')) ? a.get(N('Dest')) : act.get(N('D')), cx), url = what === 'URI' && get(act, 'URI');
          a.delete(N('A')); a.delete(N('Dest')); if (to) a.set(N('Dest'), to); if (url) a.set(N('A'), cx.obj({ S: 'URI', URI: url }));
          for (const [k, v] of a.entries()) { const s = k.decodeText(); if (/^(Popup|IRT|Parent)$/.test(s) ? !own.has(v) || s === 'Parent' && kind !== 'Popup' : !NOTE.has(s)) a.delete(k); }
          const ap = get(a, 'AP'); if (is(ap, PDFDict)) for (const k of ap.keys()) { const x = ap.lookup(k); if (is(x, PDFStream)) inner(x, done); else if (is(x, PDFDict)) x.keys().forEach(q => inner(x.lookup(q), done)); }
          a.set(N('P'), refs[i]); return !(inside && !to && kind === 'Link') && !(kind === 'Popup' && !a.has(N('Parent')));
        })));
        const res = get(node, 'Resources'); if (is(res, PDFDict)) try { node.set(N('Resources'), prune(res, body(node), done)); } catch (e) { /* 풀 수 없는 쪽은 그대로. 뺀 쪽이 있으면 risky가 먼저 그림으로 바꾼다 */ }
        made.push(p);
      }
      // 책갈피. 뺀 쪽을 가리키던 것은 빼고 그 아래 것을 한 칸 올린다
      if (o.marks !== false) { const top = get(src.catalog, 'Outlines'), seen = new Set(), whole = seat.size >= leaves.length, walk = d => { const l = []; for (let x = get(d, 'First'); is(x, PDFDict) && !seen.has(x) && seen.size < 5000; x = get(x, 'Next')) { seen.add(x); const act = get(x, 'A'), d2 = x.get(N('Dest')) || is(act, PDFDict) && sub(act, 'S') === 'GoTo' && act.get(N('D')), to = d2 && go(d2, src.context), t = get(x, 'Title'), kids = walk(x); if (is(t, PDFString, PDFHexString) && (to || whole)) l.push({ t: t.decodeText(), to, kids, open: num(x, 'Count') > 0 }); else l.push(...kids); } return l; }; if (is(top, PDFDict)) shelf.set(out, [...shelf.get(out) || [], ...walk(top)]); }
      return made;
    }
    // 저장. 책갈피를 적고, 아무도 쓰지 않는 것(뺀 쪽의 값과 글자)을 지운다
    async function finish(out) {
      const cx = out.context, list = shelf.get(out), row = (l, up) => { const r = l.map(() => cx.nextRef()); l.forEach((m, i) => { const k = m.kids.length ? row(m.kids, r[i]) : null, d = cx.obj({ Title: PDFHexString.fromText(m.t), Parent: up }); if (m.to) d.set(N('Dest'), m.to); if (i) d.set(N('Prev'), r[i - 1]); if (r[i + 1]) d.set(N('Next'), r[i + 1]); if (k) { d.set(N('First'), k[0]); d.set(N('Last'), k.at(-1)); d.set(N('Count'), PDFNumber.of(m.open ? shown(m.kids) : -shown(m.kids))); } cx.assign(r[i], d); }); return r; }, shown = l => l.reduce((n, m) => n + 1 + (m.open ? shown(m.kids) : 0), 0);
      if (list?.length) { const top = cx.nextRef(), r = row(list, top); cx.assign(top, cx.obj({ Type: 'Outlines', First: r[0], Last: r.at(-1), Count: shown(list) })); out.catalog.set(N('Outlines'), top); }
      await out.flush(); const seen = new Set(), todo = Object.values(cx.trailerInfo).filter(Boolean);
      while (todo.length) { const v = todo.pop(); if (is(v, PDFRef)) { if (!seen.has(v)) { seen.add(v); const x = cx.lookup(v); if (x) todo.push(x); } } else if (is(v, PDFStream)) todo.push(v.dict); else for (const x of is(v, PDFDict) ? v.values() : is(v, PDFArray) ? v.asArray() : []) todo.push(x); }
      for (const [r] of cx.enumerateIndirectObjects()) if (!seen.has(r)) cx.delete(r);
      return out.save();
    }
    return { still, risky, carry, finish, need };
  }
  const shelf = new WeakMap();
  const api = { range, ranges, crc32, zip, unique, kind, size, safeName, STEPS, a4, bestQuality, mover };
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
  // 서식 칸 하나에 값을 쓴다. 크기가 0이면 칸에 맞춘다. say는 mover의 wrote
  function written(say, W, H) {
    const k = Math.min(4, Math.sqrt(8e6 / (W * H))), c = canvas(W * k, H * k), x = c.getContext('2d'), rgb = v => `rgb(${v.map(n => Math.round(n * 255)).join()})`; x.scale(k, k);
    if (say.back) { x.fillStyle = rgb(say.back); x.fillRect(0, 0, W, H); } if (say.line) { x.strokeStyle = rgb(say.line); x.strokeRect(.5, .5, W - 1, H - 1); }
    const font = s => { x.font = `${s}px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif`; }, room = W - 4, wrap = () => say.text.split(/\r\n?|\n/).flatMap(l => { if (!say.multi) return [l]; const out = ['']; for (const ch of l) { if (out.at(-1) && x.measureText(out.at(-1) + ch).width > room) out.push(''); out[out.length - 1] += ch; } return out; });
    let s = say.size || (say.multi ? 12 : Math.max(4, H * .68)), lines; for (;;) { font(s); lines = wrap(); if (say.size || s <= 4 || say.comb || (say.multi ? lines.length * s * 1.25 <= H - 2 : x.measureText(lines[0]).width <= room)) break; s -= .5; }
    x.fillStyle = rgb(say.color); x.textBaseline = 'middle'; if (say.comb) { x.textAlign = 'center'; [...say.text].forEach((ch, i) => x.fillText(ch, W / say.comb * (i + .5), H / 2)); return c; }
    x.textAlign = ['left', 'center', 'right'][say.align] || 'left'; const at = [2, W / 2, W - 2][say.align] ?? 2; lines.forEach((l, i) => x.fillText(l, at, say.multi ? 2 + s * 1.25 * (i + .5) : H / 2)); return c;
  }
  // 쪽의 한 자리를 보이는 그대로 그린 PNG. 모양이 파일에 없는 서식 값을 옮길 때 쓴다(mover의 crop)
  const crop = doc => async (n, [x0, y0, x1, y1], say) => {
    if (say) { const c = written(say, x1 - x0, y1 - y0), png = new Uint8Array(await (await encode(c, 'image/png')).arrayBuffer()); free(c); return png; }
    const page = await doc.getPage(n), k = Math.min(4, Math.sqrt(8e6 / ((x1 - x0) * (y1 - y0)))), at = page.getViewport({ scale: k, rotation: 0 }), [a, b] = at.convertToViewportPoint(x0, y1), [c, d] = at.convertToViewportPoint(x1, y0), cv = canvas(c - a, d - b);
    await page.render({ canvasContext: cv.getContext('2d'), viewport: page.getViewport({ scale: k, rotation: 0, offsetX: -a, offsetY: -b }), background: '#fff' }).promise; page.cleanup(); const png = new Uint8Array(await (await encode(cv, 'image/png')).arrayBuffer()); free(cv); return png;
  };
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
  const read = async data => (await pdfJs()).getDocument({ data: data.slice(), isEvalSupported: false, cMapUrl: PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + 'standard_fonts/' }).promise;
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
    try { doc = await read(data); }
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
    const L = await pdfLib(), { PDFDocument, degrees } = L, move = mover(L);
    const make = async step => {
      const out = await PDFDocument.create(); let flat = false;
      const put = async (c, q, box) => { const im = await out.embedJpg(await (await jpeg(c, q)).arrayBuffer()); free(c); out.addPage([box.W, box.H]).drawImage(im, { x: box.x, y: box.y, width: box.w, height: box.h }); };
      for (const it of items) {
        if (it.photo) { const b = await createImageBitmap(it.master), c = draw(b, step.max, it.rot); b.close(); await put(c, step.q, a4(c.width, c.height)); }
        else if (it.lib && !step.pdf) for (const p of await move.carry(out, it, Array.from({ length: it.pages }, (_, i) => i + 1), { crop: crop(it.doc) })) { p.setRotation(degrees((((p.getRotation().angle + it.rot) % 360) + 360) % 360)); out.addPage(p); }
        else {
          flat = true;
          for (let n = 1; n <= it.pages; n++) {
            const k = (step.pdf || 150) / 72, c = await pageCanvas(it.doc, n, k, it.rot), W = c.width / k, H = c.height / k;
            await put(c, step.pq || .8, { W, H, x: 0, y: 0, w: W, h: H }); tick();
          }
        }
        tick();
      }
      const blob = new Blob([await move.finish(out)], { type: 'application/pdf' });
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
  // 붙여넣기를 따로 다루는 편집기는 paste를 false로
  function drop(onFiles, paste = true) {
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
    // 화면 캡처나 복사한 파일을 Ctrl+V로. 글을 쓰는 중이거나 창이 떠 있으면 건드리지 않는다
    if (paste) document.addEventListener('paste', e => {
      const f = [...e.clipboardData?.files || []], at = document.activeElement; if (!f.length || e.defaultPrevented || document.querySelector('dialog[open]') || at?.isContentEditable || at?.matches('textarea, input:not([type=file], [type=checkbox], [type=radio], [type=range], [type=color], [type=button])')) return;
      e.preventDefault(); onFiles(f.map(x => x.name === 'image.png' ? new File([x], '붙여넣은 그림.png', { type: x.type }) : x));
    });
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
      $('errs').replaceChildren(...errors.map(banner));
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
  // 안내 글에 나온 비밀번호 도구는 링크로 만든다. 넣어 둔 파일이 사라지지 않게 새 창으로 연다
  const LOCK = 'PDF 비밀번호 해제·설정', banner = t => { const d = el('div', 'ds-banner'), p = el('p', 'ds-banner__message'), at = t.lastIndexOf(LOCK); d.append(p); if (at < 0) p.textContent = t; else { const a = el('a', '', LOCK); a.href = '/pdf-password'; a.target = '_blank'; a.rel = 'noopener'; p.append(t.slice(0, at), a, t.slice(at + LOCK.length)); } return d; };
  const why = e => e instanceof Say ? e.message : '파일을 열지 못했어요. 다른 파일로 다시 해 주세요.';
  const stem = name => safeName(name.replace(/\.[^.]+$/, ''), '문서');
  // 휴대폰이 그릴 수 있는 크기를 넘지 않게 한다
  async function shot(it, n, dpi, rot = 0) {
    const p = await it.doc.getPage(n), v = p.getViewport({ scale: 1 }), k = Math.min(dpi / 72, Math.sqrt(16e6 / (v.width * v.height)));
    return pageCanvas(it.doc, n, k, rot);
  }

  api.inside = { give, read, toast, sizer, Say, hangul, build, open, shot, pageCanvas, mover, crop, pdfLib, pdfJs, drop, save, stem, banner, why, encode, jpeg, el, bitmap, kind, head, canvas, free };
  root.Papers = api;
})(globalThis);
