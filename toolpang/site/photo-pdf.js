// 사진을 PDF로. 화면 없이 검사할 수 있는 계산: 사진 파일 읽기, 쪽에 놓기, PDF 쓰기.
// JPG와 PNG는 다시 저장하지 않고 든 그대로 PDF에 넣는다. 찍은 곳 같은 정보는 빼고, 색 정보는 살린다.
(root => {
  const word = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));

  // 사진 정보(TIFF 모양)에서 방향과 찍은 날짜. at: II나 MM이 있는 곳
  function tiff(b, at) {
    const le = b[at] === 0x49, u16 = i => le ? b[i] | b[i + 1] << 8 : b[i] << 8 | b[i + 1], u32 = i => le ? u16(i) + u16(i + 2) * 65536 : u16(i) * 65536 + u16(i + 2), r = { turn: 1, taken: '' };
    if (u16(at + 2) !== 42) return r;
    const look = (d, f) => { if (d <= at || d + 2 > b.length) return; const n = u16(d); for (let k = 0; k < n && d + 14 + k * 12 <= b.length; k++) f(u16(d + 2 + k * 12), d + 10 + k * 12); };
    const day = i => { const s = word(b, at + u32(i), 19); return /^\d{4}:\d\d:\d\d \d\d:\d\d:\d\d$/.test(s) && s > '1' ? s : ''; };
    look(at + u32(at + 4), (tag, i) => {
      if (tag === 0x112) { const v = u16(i); if (v >= 1 && v <= 8) r.turn = v; }
      if (tag === 0x132) r.taken ||= day(i);
      if (tag === 0x8769) look(at + u32(i), (t, j) => { if (t === 0x9003) r.taken = day(j) || r.taken; });
    });
    return r;
  }
  // JPG가 아닌 사진(HEIC, WebP, PNG)의 사진 정보. 파일 안에서 찾는다
  function exif(b) {
    for (let i = b.indexOf(0x2a); i > 0; i = b.indexOf(0x2a, i + 1)) {
      const at = b[i + 1] === 0 && b[i - 1] === 0x49 && b[i - 2] === 0x49 ? i - 2 : b[i - 1] === 0 && b[i - 2] === 0x4d && b[i - 3] === 0x4d ? i - 3 : -1;
      if (at >= 8 && /Exif\0\0$|EXIF....$|eXIf$/s.test(word(b, at - 8, 8))) return tiff(b, at);
    }
    return { turn: 1, taken: '' };
  }

  // JPG를 조각으로 나눠 PDF에 넣을 조각만 고른다. 뒤에 붙은 동영상(움직이는 사진)과 작은 그림도 뺀다
  function jpeg(b) {
    if (b[0] !== 255 || b[1] !== 0xd8) return null;
    const r = { w: 0, h: 0, n: 0, bits: 8, sof: 0, turn: 1, taken: '', keep: [[0, 2]], end: false, icc: null }, icc = []; let i = 2, seen = false;
    const add = (a, z) => { const l = r.keep[r.keep.length - 1]; if (l[1] === a) l[1] = z; else r.keep.push([a, z]); };
    while (i + 2 <= b.length) {
      if (b[i] !== 255) { i = b.indexOf(255, i); if (i < 0) break; continue; }
      const m = b[i + 1]; if (m === 255) { i++; continue; } if (m === 0 || m === 1 || m >= 0xd0 && m <= 0xd7) { i += 2; continue; }
      if (m === 0xd9) { add(i, i + 2); r.end = true; break; }
      if (i + 4 > b.length) break; const n = b[i + 2] << 8 | b[i + 3], z = Math.min(b.length, i + 2 + n), d = i + 4; if (n < 2) break;
      if (m === 0xda) { let k = z; for (;;) { k = b.indexOf(255, k); if (k < 0 || k + 1 >= b.length) { k = b.length; break; } const c = b[k + 1]; if (c === 0 || c >= 0xd0 && c <= 0xd7) k += 2; else if (c === 255) k++; else break; } add(i, k); i = k; seen = true; continue; }
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { r.sof = m; r.bits = b[d]; r.h = b[d + 1] << 8 | b[d + 2]; r.w = b[d + 3] << 8 | b[d + 4]; r.n = b[d + 5]; }
      if (m === 0xe1 && word(b, d, 6) === 'Exif\0\0') { const e = tiff(b.subarray(0, z), d + 6); r.turn = e.turn; r.taken ||= e.taken; }
      if (m === 0xe2 && word(b, d, 12) === 'ICC_PROFILE\0') icc.push([b[d + 12], b.subarray(d + 14, z)]);
      if (!(m >= 0xe1 && m <= 0xef && m !== 0xee) && m !== 0xfe) add(i, z); i = z;
    }
    if (icc.length) { icc.sort((a, c) => a[0] - c[0]); const all = new Uint8Array(icc.reduce((s, x) => s + x[1].length, 0)); let p = 0; for (const x of icc) { all.set(x[1], p); p += x[1].length; } if (all.length > 128 && word(all, 36, 4) === 'acsp' && word(all, 16, 4) === (r.n === 3 ? 'RGB ' : r.n === 1 ? 'GRAY' : '?')) r.icc = all; }
    // PDF가 읽는 JPG는 보통 방식과 점점 선명해지는 방식뿐이다. 네 가지 색(CMYK)은 보는 프로그램마다 색이 달라서 풀어서 넣는다
    r.ok = seen && r.w > 0 && r.h > 0 && r.bits === 8 && [0xc0, 0xc1, 0xc2].includes(r.sof) && (r.n === 1 || r.n === 3);
    r.size = r.keep.reduce((s, [a, z]) => s + z - a, 0) + (r.end ? 0 : 2); return r;
  }
  // PNG. 투명한 곳이 없고 줄을 건너 저장하지 않은 것은 안에 든 것을 그대로 옮긴다
  function png(b) {
    if (word(b, 0, 8) !== '\x89PNG\r\n\x1a\n') return null;
    const u32 = i => (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0, r = { w: 0, h: 0, bits: 8, type: 6, idat: [], plte: null, icc: null, ok: false }; let clear = false, lace = 0, turned = false;
    for (let i = 8; i + 12 <= b.length;) {
      const n = u32(i), t = word(b, i + 4, 4), d = i + 8; if (d + n + 4 > b.length) break;
      if (t === 'IHDR') { r.w = u32(d); r.h = u32(d + 4); r.bits = b[d + 8]; r.type = b[d + 9]; lace = b[d + 12]; }
      if (t === 'PLTE') r.plte = b.subarray(d, d + n); if (t === 'tRNS') clear = true; if (t === 'IDAT') r.idat.push([d, d + n]); if (t === 'eXIf') turned = tiff(b, d).turn !== 1;
      if (t === 'iCCP') { const z = b.indexOf(0, d); if (z > 0 && z < d + 80) r.icc = b.subarray(z + 2, d + n); }
      i = d + n + 4; if (t === 'IEND') { r.ok = r.idat.length > 0 && !clear && !lace && !turned && r.bits <= 8 && [0, 2, 3].includes(r.type) && (r.type !== 3 || !!r.plte); break; }
    }
    r.size = r.idat.reduce((s, [a, z]) => s + z - a, 0); return r;
  }

  // 사진 정보의 방향(1~8)과 더 돌린 각도를 한 번에. 0~1 자리의 (u, v)가 (au+cv+e, bu+dv+f)로 간다
  const WAY = { 1: [1, 0, 0, 1, 0, 0], 2: [-1, 0, 0, 1, 1, 0], 3: [-1, 0, 0, -1, 1, 1], 4: [1, 0, 0, -1, 0, 1], 5: [0, 1, 1, 0, 0, 0], 6: [0, 1, -1, 0, 1, 0], 7: [0, -1, -1, 0, 1, 1], 8: [0, -1, 1, 0, 0, 1] };
  function way(turn = 1, rot = 0) { let [a, b, c, d, e, f] = WAY[turn] || WAY[1]; for (let k = ((rot / 90) % 4 + 4) % 4; k > 0; k--) [a, b, c, d, e, f] = [-b, a, -d, c, 1 - f, e]; return [a, b, c, d, e, f]; }

  // ---- 쪽에 놓기. 크기는 모두 포인트(1/72인치), 왼쪽 위가 0 ----
  const PAPER = { a4: [595.28, 841.89], letter: [612, 792] }, GAP = { none: 0, thin: 20, wide: 48 }, LONG = 841.89;
  const inside = (s, w, h) => { const k = Math.min(w / s.w, h / s.h); return { w: s.w * k, h: s.h * k }; };
  // pics: 보이는 방향의 [{ w, h }]
  function place(pics, { paper = 'a4', per = 1, turn = 'auto', gap = 'thin' } = {}) {
    const m = GAP[gap] ?? 0;
    // 사진 모양대로: 긴 쪽을 A4 길이에 맞춘다. 화소 수대로 두면 요즘 사진은 종이가 1미터를 넘는다
    if (paper === 'own') return pics.map((s, i) => { const k = Math.min(.75, LONG / Math.max(s.w, s.h)), w = s.w * k, h = s.h * k; return { W: w + 2 * m, H: h + 2 * m, items: [{ i, x: m, y: m, w, h }] }; });
    const [A, B] = PAPER[paper] || PAPER.a4, out = [];
    const lay = (list, at, wide) => {
      const W = wide ? B : A, H = wide ? A : B, cols = per === 4 || per === 2 && wide ? 2 : 1, rows = per === 4 || per === 2 && !wide ? 2 : 1, w = (W - m * (cols + 1)) / cols, h = (H - m * (rows + 1)) / rows;
      const items = list.map((s, k) => { const b = inside(s, w, h); return { i: at + k, x: m + (k % cols) * (w + m) + (w - b.w) / 2, y: m + Math.floor(k / cols) * (h + m) + (h - b.h) / 2, w: b.w, h: b.h }; });
      return { W, H, items, area: items.reduce((s, x) => s + x.w * x.h, 0) };
    };
    for (let i = 0; i < pics.length; i += per) {
      const list = pics.slice(i, i + per), tall = lay(list, i, false), wide = lay(list, i, true), p = turn === 'tall' ? tall : turn === 'wide' ? wide : wide.area > tall.area * 1.001 ? wide : tall;
      delete p.area; out.push(p);
    }
    return out;
  }

  // ---- 순서 ----
  const byName = (a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true, sensitivity: 'base' });
  const byDate = (a, b) => a.taken < b.taken ? -1 : a.taken > b.taken ? 1 : byName(a, b);

  // ---- 용량 맞추기. t가 0이면 가장 선명하고 1이면 가장 작다 ----
  const step = t => ({ dpi: Math.round(300 * .2 ** t), q: Math.round((.9 - .52 * t) * 100) / 100 });
  // make(t)는 { size }를 돌려준다. 한도 아래에서 가장 선명한 것. 못 맞추면 가장 작은 것
  async function squeeze(make, limit, tries = 5) {
    let a = 0, best = await make(0); if (best.size <= limit) return best; let sa = best.size, b = 1; const low = await make(1); if (low.size > limit) return { ...low, over: true }; best = low; let sb = low.size;
    for (let i = 0; i < tries && best.size < limit * .9 && b - a > .02; i++) {
      // 크기는 t에 따라 비율로 줄어서 로그로 짚으면 몇 번 만에 가까워진다
      const g = Math.log(sa / (limit * .95)) / Math.log(sa / sb), t = a + (b - a) * Math.min(.9, Math.max(.1, g)), r = await make(t);
      if (r.size <= limit) { best = r; b = t; sb = r.size; } else { a = t; sa = r.size; }
    }
    return best;
  }

  // ---- PDF 쓰기 ----
  // 그림 조각(파일의 한 부분)을 그대로 이어 붙이고 어디에 있는지만 적는다. 그래서 사진이 많아도 메모리를 적게 쓴다.
  // pages: [{ W, H, items: [{ pic, x, y, w, h, rot }] }], pic: { w, h, parts, size, how: 필터 글자, cs, icc, n, bits, turn }
  const latin = s => { const o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; };
  const f = n => { const v = Math.round(n * 1000) / 1000; return String(Object.is(v, -0) ? 0 : v); };
  const len = p => p.size ?? p.length;
  function cm(it, H) { const [a, b, c, d, e, g] = way(it.pic.turn, it.rot); return [it.w * a, -it.h * b, -it.w * c, it.h * d, it.x + it.w * (c + e), H - it.y - it.h * (d + g)]; }
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  function write(pages, title = '') {
    const parts = [], at = []; let size = 0, last = 3;
    const put = x => { const p = typeof x === 'string' ? latin(x) : x; parts.push(p); size += len(p); };
    const obj = (id, dict, body) => { at[id] = size; put(`${id} 0 obj\n${dict}`); if (body) { put('\nstream\n'); body.forEach(put); put('\nendstream'); } put('\nendobj\n'); return id; };
    put('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'); const kids = [], made = new Map(), colors = [];
    const color = p => {
      if (!p.icc) return p.cs; const same = colors.find(c => c.b.length === p.icc.length && c.b.every((x, i) => x === p.icc[i])); let id = same?.id;
      if (!id) { id = ++last; colors.push({ b: p.icc, id }); obj(id, `<</N ${p.cs === '/DeviceGray' ? 1 : 3}/Alternate${p.cs}${p.packed ? '/Filter/FlateDecode' : ''}/Length ${p.icc.length}>>`, [p.icc]); } return `[/ICCBased ${id} 0 R]`;
    };
    const image = p => {
      if (made.has(p)) return made.get(p); const c = color(p), cs = p.plte ? `[/Indexed${c} ${Math.floor(p.plte.length / 3) - 1}<${hex(p.plte)}>]` : c, id = ++last;
      obj(id, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace${cs}/BitsPerComponent ${p.bits || 8}${p.how}/Length ${p.size}>>`, p.parts); made.set(p, id); return id;
    };
    for (const g of pages) {
      const ids = g.items.map(it => image(it.pic)), text = latin(g.items.map((it, k) => `q ${cm(it, g.H).map(f).join(' ')} cm /P${k} Do Q\n`).join('')), body = ++last, id = ++last;
      obj(body, `<</Length ${text.length}>>`, [text]); kids.push(id);
      obj(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(g.W)} ${f(g.H)}]/Resources<</XObject<<${ids.map((n, k) => `/P${k} ${n} 0 R`).join('')}>>>>/Contents ${body} 0 R>>`);
    }
    obj(1, '<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</DisplayDocTitle true>>>>'); obj(2, `<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k => k + ' 0 R').join(' ')}]>>`);
    obj(3, `<</Title<feff${Array.from({ length: title.length }, (_, i) => title.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>>>`);
    const from = size; put(`xref\n0 ${last + 1}\n0000000000 65535 f \n${Array.from({ length: last }, (_, i) => String(at[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${last + 1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${from}\n%%EOF\n`);
    return { parts, size };
  }
  // 파일의 조각을 PDF에 넣을 그림으로
  const direct = {
    jpg: (file, j) => ({ w: j.w, h: j.h, turn: j.turn, size: j.size, parts: [...j.keep.map(([a, z]) => file.slice(a, z)), ...(j.end ? [] : [Uint8Array.of(255, 0xd9)])], how: '/Filter/DCTDecode', cs: j.n === 1 ? '/DeviceGray' : '/DeviceRGB', icc: j.icc }),
    png: (file, p) => ({ w: p.w, h: p.h, turn: 1, size: p.size, bits: p.bits, plte: p.type === 3 ? p.plte.slice(0, 768) : null, parts: p.idat.map(([a, z]) => file.slice(a, z)), how: `/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors ${p.type === 2 ? 3 : 1}/BitsPerComponent ${p.bits}/Columns ${p.w}>>`, cs: p.type === 0 ? '/DeviceGray' : '/DeviceRGB', icc: p.type === 0 ? null : p.icc, packed: true })
  };
  const api = { tiff, exif, jpeg, png, way, place, byName, byDate, step, squeeze, write, direct, PAPER, GAP };
  if (typeof module !== 'undefined') module.exports = api; else root.PhotoPdf = api;
})(typeof window !== 'undefined' ? window : globalThis);
