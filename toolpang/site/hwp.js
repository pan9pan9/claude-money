// 한글 파일(hwp, hwpx)을 PDF로 바꾼다. 쪽 모양은 그림으로, 글자는 보이지 않는 층으로 넣어 선택과 검색이 되게 한다.
// 문서를 읽고 그리는 일은 rhwp(MIT, edwardkim)가 한다. 파일은 이 기기 밖으로 나가지 않는다.
const ENGINE = 'https://cdn.jsdelivr.net/npm/@rhwp/core@0.9.3/', ENGINE_BYTES = 30.3e6;
const FONTS = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&family=Noto+Serif+KR:wght@400;700&family=Nanum+Gothic:wght@400;700&family=Nanum+Myeongjo:wght@400;700&display=swap';
const FAMILIES = ['Noto Sans KR', 'Noto Serif KR', 'Nanum Gothic', 'Nanum Myeongjo'];
const BLANK = 'AAEAAAAKAIAAAwAgT1MvMkEXQ0wAAAEoAAAAYGNtYXAADABzAAABkAAAADRnbHlmAAAAAAAAAcwAAAABaGVhZC22kb4AAACsAAAANmhoZWEDcgNyAAAA5AAAACRobXR4A+gAAAAAAYgAAAAGbG9jYQAAAAAAAAHEAAAABm1heHAAAwACAAABCAAAACBuYW1lK08x0wAAAdAAAABycG9zdAADAAAAAAJEAAAAIAABAAAAAQAAYoaHel8PPPUAAwPoAAAAAOdQKG8AAAAA51AobwAAAAAAAAAAAAAAAwACAAAAAAAAAAEAAANw/4gAAAPoAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAEAAAACAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwPoAZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAPz8/PwAAACAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAD6AAAAAAAAAAAAAIAAAADAAAAFAADAAEAAAAUAAQAIAAAAAQABAABAAAAIP//AAAAIP///+EAAQAAAAAAAAAAAAAAAAAAAAAAAAAGAE4AAQAAAAAAAQAFAAAAAQAAAAAAAgAHAAUAAQAAAAAABgAFAAAAAwABBAkAAQAKAAwAAwABBAkAAgAOABYAAwABBAkABgAKAAxCbGFua1JlZ3VsYXIAQgBsAGEAbgBrAFIAZQBnAHUAbABhAHIAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // 모양이 없는 글꼴
const wait = ms => new Promise(r => setTimeout(r, ms));
// 화면을 그릴 틈을 준다. 다른 탭으로 옮겨도 느려지지 않는다
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

let engine;
export function load(tell) {
  return engine ||= (async () => {
    const [mod, res] = await Promise.all([import(ENGINE + 'rhwp.js'), fetch(ENGINE + 'rhwp_bg.wasm')]);
    if (!res.ok) throw Error('engine');
    const parts = [], reader = res.body.getReader(); let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; tell(Math.min(99, Math.round(got / ENGINE_BYTES * 100))); }
    let ctx, last = '';
    globalThis.measureTextWidth = (font, text) => { ctx ??= document.createElement('canvas').getContext('2d'); if (font !== last) { ctx.font = font; last = font; } return ctx.measureText(text).width; };
    await mod.default({ module_or_path: await new Blob(parts).arrayBuffer() });
    return mod.HwpDocument;
  })().catch(e => { engine = null; throw e; });
}

let sheet;
// 문서에 나온 글자가 든 글꼴 조각을 먼저 받는다. 못 받으면 기기 글꼴로 그린다
export async function fonts(text) {
  sheet ||= new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS; l.onload = ok; l.onerror = () => { sheet = null; ok(); }; document.head.append(l); });
  await Promise.race([sheet, wait(8000)]);
  await Promise.race([Promise.allSettled(FAMILIES.flatMap(f => [400, 700].map(w => document.fonts.load(`${w} 16px "${f}"`, text)))), wait(20000)]);
}

const hex = s => { let r = ''; for (let i = 0; i < s.length; i++) r += s.charCodeAt(i).toString(16).padStart(4, '0'); return r; };
const num = n => String(Math.round(n * 1000) / 1000);
function matrix(el, top) {
  let m = new DOMMatrix();
  for (let e = el; e && e !== top; e = e.parentNode) { const t = e.transform?.baseVal?.consolidate(); if (t) { const a = t.matrix; m = new DOMMatrix([a.a, a.b, a.c, a.d, a.e, a.f]).multiply(m); } }
  return m;
}
// 그려진 글자의 자리를 그대로 따라 보이지 않는 글자를 놓는다
const OPEN = /[(\[{'"‘“<「『]$/, CLOSE = /^[)\]}'"’”>」』.,]/;
function textLayer(svg, H) {
  const k = .75, list = [];
  for (const el of svg.querySelectorAll('text, circle')) {
    const m = matrix(el, svg), flat = Math.abs(m.b) < 1e-6 && Math.abs(m.c) < 1e-6, prev = list.at(-1);
    if (el.tagName === 'circle') { // 가운뎃점은 글자가 아니라 작은 원으로 그려진다
      const r = el.getAttribute('r') * m.a, o = m.transformPoint(new DOMPoint(+el.getAttribute('cx'), +el.getAttribute('cy')));
      if (prev?.flat && r < prev.size * .15 && o.y < prev.y && prev.y - o.y < prev.size * .7 && o.x > prev.x + prev.w - r * 2 && o.x - prev.x - prev.w < prev.size) list.push({ s: '·', x: o.x - r, y: prev.y, w: r * 2, size: prev.size, flat: true, m: new DOMMatrix(), dot: true });
      continue;
    }
    const s = el.textContent.replace(/[\u{10000}-\u{10ffff}]/gu, ch => { const n = ch.normalize('NFKC'); return n.length === 1 ? n : ''; }).replace(/[\u0000-\u001f\ue000-\uf8ff]/g, ''), size = +el.getAttribute('font-size');
    if (!s.trim() || !(size > 0) || el.getAttribute('fill-opacity') === '0') continue;
    const x = +el.getAttribute('x') || 0, y = +el.getAttribute('y') || 0, o = m.transformPoint(new DOMPoint(x, y));
    const w = +el.getAttribute('textLength') || globalThis.measureTextWidth(`${el.getAttribute('font-weight') === 'bold' ? 'bold ' : ''}${size}px ${el.getAttribute('font-family') || 'sans-serif'}`, s) || size * s.length;
    if (flat) list.push({ s, x: o.x, y: o.y, w: w * m.a, size: size * m.d, flat, m: new DOMMatrix() });
    else list.push({ s, x: o.x, y: o.y, w, size, flat, m });
  }
  const out = ['BT 3 Tr'], put = (s, x, y, w, size, m) => out.push(`/F0 ${num(size * k)} Tf ${num(Math.max(1, w / (s.length * size) * 100))} Tz ${num(m.a)} ${num(-m.b)} ${num(-m.c)} ${num(m.d)} ${num(x * k)} ${num(H - y * k)} Tm <${hex(s)}> Tj`);
  list.forEach((t, i) => {
    const n = list[i + 1], gap = n && t.flat && n.flat && Math.abs(n.y - t.y) < t.size * .2 ? n.x - t.x - t.w : NaN, em = Math.max(t.size, n?.size || 0);
    // 낱말 사이가 벌어져 있으면 빈칸을 넣고, 글자 폭만 다른 틈이면 앞 글자를 늘려 붙인다
    const space = gap > em * (t.dot || n?.dot || OPEN.test(t.s) || CLOSE.test(n?.s) ? .6 : .22) && gap < em * 3, w = gap > 0 && !space && gap < em ? t.w + gap : t.w;
    put(t.s, t.x, t.y, w, t.size, t.m);
    if (space) put(' ', t.x + t.w, t.y, gap, t.size, t.m);
  });
  return out.join('\n') + '\nET';
}

// 한컴은 빈 입력 칸의 안내 글("여기에 입력")을 인쇄하지 않는다. 칸에 빈칸을 넣어 안 보이게 한다. 원본 파일은 바뀌지 않는다
export function hideHints(doc) {
  for (let n = 0; n < 3; n++) {
    const left = JSON.parse(doc.getFieldList()).filter(f => f.fieldType === 'clickhere' && f.guide && !f.value);
    if (!left.length) return;
    for (const f of left) try { doc.setFieldValue(f.fieldId, ' '); } catch (e) { /* 못 고친 칸은 그대로 둔다 */ }
  }
}

const same = (a, b) => { for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) return false; return true; };
async function deflate(bytes) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); }
// 사진을 뺀 바탕은 많이 쓴 색 256개(글자만 있으면 16개)로 통째로 담는다. 글자가 또렷하고 용량도 작다
function flatten(d, w, h, photos) {
  const id = new Uint16Array(w * h), n = new Uint32Array(4096), sum = new Float64Array(12288), IN = 3;
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) {
    if (photos.some(b => x >= b.x + IN && x < b.x + b.w - IN && y >= b.y + IN && y < b.y + b.h - IN)) { id[p] = 4095; n[4095]++; sum[12285] += 255; sum[12286] += 255; sum[12287] += 255; continue; }
    const i = p * 4, r = d[i], g = d[i + 1], bl = d[i + 2], c = (r + 8) / 17 << 8 | ((g + 8) / 17 << 4) | (bl + 8) / 17;
    id[p] = c; n[c]++; sum[c * 3] += r; sum[c * 3 + 1] += g; sum[c * 3 + 2] += bl;
  }
  const used = [...n.keys()].filter(c => n[c]).sort((a, b) => n[b] - n[a]), keep = used.slice(0, 256), to = new Uint8Array(4096), pal = new Uint8Array(keep.length * 3);
  keep.forEach((c, i) => { to[c] = i; for (let j = 0; j < 3; j++) pal[i * 3 + j] = Math.round(sum[c * 3 + j] / n[c]); });
  for (const c of used.slice(256)) {
    let best = 1e9; const v = [0, 1, 2].map(j => sum[c * 3 + j] / n[c]);
    for (let i = 0; i < keep.length; i++) { const e = (v[0] - pal[i * 3]) ** 2 + (v[1] - pal[i * 3 + 1]) ** 2 + (v[2] - pal[i * 3 + 2]) ** 2; if (e < best) { best = e; to[c] = i; } }
  }
  const small = keep.length <= 16, row = small ? w + 1 >> 1 : w, out = new Uint8Array(row * h);
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) { if (small) out[y * row + (x >> 1)] |= to[id[p]] << (x & 1 ? 0 : 4); else out[p] = to[id[p]]; }
  return { out, pal, bits: small ? 4 : 8 };
}
// 굵은 글자를 글자 크기의 2% 테두리로만 그려 얇아 보인다. 한컴 PDF와 비슷한 굵기로 키운다
export function heavy(pen) {
  const stroke = pen.strokeText;
  pen.strokeText = function (...a) { const w = this.lineWidth, size = parseFloat(this.font.match(/([\d.]+)px/)?.[1]); if (Math.abs(w / size - .02) < .002) this.lineWidth = w * 2.6; stroke.apply(this, a); this.lineWidth = w; };
}
async function drawPage(doc, i, scale, hasImage) {
  const c = document.createElement('canvas'), pen = c.getContext('2d', { willReadFrequently: true });
  heavy(pen);
  const shot = () => pen.getImageData(0, 0, c.width, c.height).data;
  doc.renderPageToCanvas(i, c, scale);
  if (!hasImage) return { c, data: shot() };
  // 쪽 안의 그림은 늦게 준비된다. 두 번 이어서 같게 그려질 때까지 다시 그린다
  let data = shot(), calm = 0;
  for (let n = 0; n < 20 && calm < 2; n++) { await wait(80); doc.renderPageToCanvas(i, c, scale); const next = shot(); calm = same(data, next) ? calm + 1 : 0; data = next; }
  return { c, data };
}

// 보이지 않는 글자를 놓을 때 쓰는 빈 글꼴. PDF 편집에서도 쓴다
export function blankFont(pdf, { PDFString }) {
  const cx = pdf.context;
  const file = cx.register(cx.flateStream(Uint8Array.from(atob(BLANK), ch => ch.charCodeAt(0))));
  const info = cx.register(cx.obj({ Type: 'FontDescriptor', FontName: 'Blank', Flags: 4, FontBBox: [0, -120, 1000, 880], ItalicAngle: 0, Ascent: 880, Descent: -120, CapHeight: 880, StemV: 80, FontFile2: file }));
  const map = new Uint8Array(131072); for (let i = 1; i < map.length; i += 2) map[i] = 1;
  const child = cx.register(cx.obj({ Type: 'Font', Subtype: 'CIDFontType2', BaseFont: 'Blank', CIDSystemInfo: { Registry: PDFString.of('Adobe'), Ordering: PDFString.of('Identity'), Supplement: 0 }, FontDescriptor: info, DW: 1000, CIDToGIDMap: cx.register(cx.flateStream(map)) }));
  const uni = cx.register(cx.flateStream('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfrange\n<0000> <FFFF> <0000>\nendbfrange\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'));
  return cx.register(cx.obj({ Type: 'Font', Subtype: 'Type0', BaseFont: 'Blank', Encoding: 'Identity-H', DescendantFonts: [child], ToUnicode: uni }));
}

// bytes: 한글 파일, lib: pdf-lib, tell(문구): 진행 상황. 돌려주는 값은 PDF 바이트와 그림이 잘린 쪽 번호
export async function toPdf(bytes, lib, tell) {
  const Doc = await load(p => tell(`한글 여는 기능 받는 중 ${p}%`));
  const { PDFDocument, PDFName, PDFHexString } = lib, doc = new Doc(bytes);
  try {
    try { hideHints(doc); } catch (e) { /* 입력 칸을 못 읽어도 변환은 계속한다 */ }
    const count = doc.pageCount(), read = i => new DOMParser().parseFromString(doc.renderPageSvg(i), 'image/svg+xml').documentElement;
    if (!count) throw Error('empty');
    tell('글꼴 준비하는 중');
    const chars = new Set(); for (let i = 0; i < count; i++) { for (const t of read(i).querySelectorAll('text')) for (const ch of t.textContent) chars.add(ch); if (i % 10 === 9) await breathe(); }
    await fonts([...chars].join(''));
    const pdf = await PDFDocument.create(), cx = pdf.context, cut = [];
    const font = blankFont(pdf, lib);
    for (let i = 0; i < count; i++) {
      tell(`한글 쪽 바꾸는 중 ${i + 1}/${count}`); await breathe();
      const svg = read(i), w = +svg.getAttribute('width').replace('px', ''), h = +svg.getAttribute('height').replace('px', ''), W = w * .75, H = h * .75;
      // 약 250dpi. 큰 용지는 휴대폰이 그릴 수 있는 크기로 줄인다
      const { c, data } = await drawPage(doc, i, Math.min(2.6, Math.sqrt(12e6 / (w * h))), !!svg.querySelector('image'));
      const k = c.width / w, photos = [...svg.querySelectorAll('image')].map(e => {
        const m = matrix(e, svg), x = +e.getAttribute('x') || 0, y = +e.getAttribute('y') || 0, ew = +e.getAttribute('width') || 0, eh = +e.getAttribute('height') || 0;
        const ps = [[x, y], [x + ew, y], [x, y + eh], [x + ew, y + eh]].map(q => m.transformPoint(new DOMPoint(...q))), xs = ps.map(p => p.x * k), ys = ps.map(p => p.y * k);
        const low = Math.max(...ys), high = Math.min(...ys); if (high < c.height && low - c.height > (low - high) * .05 && cut.at(-1) !== i + 1) cut.push(i + 1);
        const l = Math.max(0, Math.floor(Math.min(...xs))), t = Math.max(0, Math.floor(Math.min(...ys)));
        return { x: l, y: t, w: Math.min(c.width, Math.ceil(Math.max(...xs))) - l, h: Math.min(c.height, Math.ceil(Math.max(...ys))) - t };
      }).filter(b => b.w > 8 && b.h > 8);
      const { out, pal, bits } = flatten(data, c.width, c.height, photos), draw = [], page = pdf.addPage([W, H]);
      const place = (ref, x, y, bw, bh) => { const n = PDFName.of('Im' + draw.length); page.node.setXObject(n, ref); draw.push(`q ${num(bw / k * .75)} 0 0 ${num(bh / k * .75)} ${num(x / k * .75)} ${num(H - (y + bh) / k * .75)} cm ${n} Do Q`); };
      place(cx.register(cx.stream(await deflate(out), { Type: 'XObject', Subtype: 'Image', Width: c.width, Height: c.height, ColorSpace: ['Indexed', 'DeviceRGB', pal.length / 3 - 1, PDFHexString.of([...pal].map(v => v.toString(16).padStart(2, '0')).join(''))], BitsPerComponent: bits, Filter: 'FlateDecode' })), 0, 0, c.width, c.height);
      for (const b of photos) {
        const p = document.createElement('canvas'); p.width = b.w; p.height = b.h; const px = p.getContext('2d', { willReadFrequently: true }); px.drawImage(c, -b.x, -b.y);
        const d = px.getImageData(0, 0, b.w, b.h).data, rgb = new Uint8Array(b.w * b.h * 3); for (let f = 0, t = 0; f < d.length; f += 4) { rgb[t++] = d[f]; rgb[t++] = d[f + 1]; rgb[t++] = d[f + 2]; }
        const flat = await deflate(rgb), shot = await new Promise((ok, no) => p.toBlob(x => x ? ok(x) : no(Error('encode')), 'image/jpeg', .85)), jpg = shot.size < flat.length, bytes = jpg ? new Uint8Array(await shot.arrayBuffer()) : flat;
        place(cx.register(cx.stream(bytes, { Type: 'XObject', Subtype: 'Image', Width: b.w, Height: b.h, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: jpg ? 'DCTDecode' : 'FlateDecode' })), b.x, b.y, b.w, b.h);
        p.width = p.height = 1;
      }
      c.width = c.height = 1;
      page.node.setFontDictionary(PDFName.of('F0'), font);
      page.node.set(PDFName.of('Contents'), cx.register(cx.flateStream(draw.join('\n') + '\n' + textLayer(svg, H))));
    }
    return { pdf: await pdf.save(), cut };
  } finally { doc.free(); }
}
