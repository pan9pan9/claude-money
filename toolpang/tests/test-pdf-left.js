// 뺀 쪽과 가린 쪽의 글자가 저장한 PDF 안에 남지 않는지. 저장본의 모든 객체와 압축 스트림을 풀어 찾는다
// 사이트가 쓰는 것과 같은 pdf-lib을 인터넷에서 불러와 메모리에서만 쓴다(파일로 남기지 않는다). 내용이 바뀌었으면 돌리지 않는다
const assert = require('node:assert/strict'), zlib = require('node:zlib'), { createHash } = require('node:crypto'), { mover } = require('../site/papers.js');
const URL_ = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js', SHA = '72c052d97b4d5d9fa6cdbdcb7ad709f03d4ddb1122390cb3afeba4d88651d969';
const PNG = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));

// 저장한 파일을 pdf-lib 없이 푼다. 묶음 객체와 내용 스트림까지 모두
function open(bytes) {
  const b = Buffer.from(bytes), out = [b]; let at = 0;
  while ((at = b.indexOf('stream', at)) >= 0) { if (b.subarray(at - 3, at).toString() === 'end') { at += 6; continue; } let a = at + 6; if (b[a] === 13) a++; if (b[a] === 10) a++; const z = b.indexOf('endstream', a); if (z < 0) break; try { out.push(zlib.inflateSync(b.subarray(a, z), { finishFlush: zlib.constants.Z_SYNC_FLUSH })); } catch (e) { /* 압축하지 않은 것은 b에서 그대로 찾는다 */ } at = z + 9; }
  return out;
}
function has(bytes, word) {
  const wide = Buffer.from(word, 'utf16le').swap16(), l = Buffer.from(word, 'latin1'), forms = [l, wide, ...[l, wide].flatMap(x => [x.toString('hex'), x.toString('hex').toUpperCase()]).map(s => Buffer.from(s))];
  return open(bytes).some(p => forms.some(f => p.includes(f)));
}

(async () => {
  const code = await fetch(URL_).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error(r.status))).catch(e => { console.error('test-pdf-left: pdf-lib을 불러오지 못해 검사하지 못했어요. 인터넷을 확인하고 다시 돌려 주세요.', e.message); process.exit(1); });
  assert.equal(createHash('sha256').update(Buffer.from(code)).digest('hex'), SHA, 'pdf-lib이 바뀌었다');
  const L = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64')), { PDFDocument, PDFName, PDFString, PDFHexString, PDFDict, PDFStream } = L, N = s => PDFName.of(s), M = mover(L);
  const base = async (n = 3) => { const d = await PDFDocument.create(), f = await d.embedFont('Helvetica'), p = Array.from({ length: n }, (_, i) => { const p = d.addPage([595, 842]); p.drawText(`BODY-${i + 1}-SECRET`, { x: 50, y: 760, size: 16, font: f }); return p; }); return { d, f, p }; };
  const again = async d => ({ lib: await PDFDocument.load(await d.save({ updateFieldAppearances: false }), { updateMetadata: false }) });
  const take = async (it, list, o = {}) => { const out = await PDFDocument.create(); (await M.carry(out, it, list, o)).forEach(p => out.addPage(p)); return M.finish(out); };
  const walk = (doc, f) => doc.context.enumerateIndirectObjects().forEach(([, x]) => f(x));
  // 고른 쪽의 글자는 있고 뺀 쪽의 글자는 하나도 없어야 한다. own은 쪽마다 있는 다른 글자
  async function check(name, it, own, o) {
    const all = it.lib.getPages().map((_, i) => i + 1);
    for (const keep of [[1], [2], [3], [3, 1], all]) {
      const r = await take(it, keep, o), doc = await PDFDocument.load(r); assert.equal(doc.getPageCount(), keep.length, name);
      // 이 검사가 풀 수 있는 압축만 있는지(모르는 압축이 섞이면 찾지 못하고 지나친다)
      walk(doc, x => { if (x instanceof PDFStream) assert.ok(['undefined', '/FlateDecode', '/DCTDecode'].includes(String(x.dict.get(N('Filter')))), name + ': 풀지 못하는 압축 ' + x.dict.get(N('Filter'))); });
      let pages = 0; walk(doc, x => { if (x instanceof PDFDict && x.get(N('Type')) === N('Page')) pages++; }); assert.equal(pages, keep.length, name + ': 쓰지 않는 쪽이 파일에 남음');
      for (const n of all) for (const w of [`BODY-${n}-SECRET`, ...own[n] || []]) assert.equal(has(r, w), keep.includes(n), `${name}: ${keep}쪽만 옮겼을 때 ${n}쪽의 ${w}`);
    }
  }

  // 1, 2. 묶음 서식과 묶음 아닌 서식. 값, 칸 이름, 모양
  for (const group of [true, false]) {
    const { d, f, p } = await base(), form = d.getForm(), own = {};
    p.forEach((q, i) => { const n = i + 1, t = form.createTextField((group ? 'person.' : '') + `field${n}x`); t.setText(`90010${n}-1234567`); t.addToPage(q, { x: 150, y: 600, width: 200, height: 24, font: f }); own[n] = [`90010${n}-1234567`]; });
    if (group) { const s = form.createTextField('same'); s.setText('ON-ALL-PAGES'); p.forEach(q => s.addToPage(q, { x: 150, y: 500, width: 200, height: 24, font: f })); }
    const it = await again(d); await check(group ? '묶음 서식' : '묶음 아닌 서식', it, own);
    const doc = await PDFDocument.load(await take(it, [1])); walk(doc, x => { if (x instanceof PDFDict) assert.ok(x.get(N('Subtype')) !== N('Widget') && !x.has(N('V')), '칸이 남음'); });
    // 예전 방식은 남는다. 찾는 눈이 살아 있는지 본다
    if (group) { const out = await PDFDocument.create(); (await out.copyPages(it.lib, [0])).forEach(q => out.addPage(q)); assert.ok(has(await out.save(), '900102-1234567')); }
  }
  // 3. 서식 없는 PDF
  await check('서식 없는 PDF', await again((await base(4)).d), {});
  // 4. 다른 쪽으로 가는 링크: 쪽을 바로, 동작으로, 이름으로(새 방식, 옛 방식), 책갈피로
  {
    const { d, p } = await base(), c = d.context, link = o => c.register(c.obj({ Type: 'Annot', Subtype: 'Link', Rect: [50, 400, 200, 420], ...o })), to = i => [p[i].ref, 'XYZ', 0, 700, null];
    p.forEach((q, i) => q.node.set(N('Annots'), c.obj([link({ Dest: to((i + 1) % 3) }), link({ A: { S: 'GoTo', D: to((i + 2) % 3), Next: { S: 'JavaScript', JS: PDFString.of('SCRIPT-SECRET') } } }), link({ Dest: PDFString.of('spot2') }), link({ A: { S: 'GoTo', D: N('old3') } }), link({ A: { S: 'URI', URI: PDFString.of(`https://example.com/${i + 1}`) } })])));
    d.catalog.set(N('Names'), c.obj({ Dests: { Kids: [c.register(c.obj({ Names: [PDFString.of('spot2'), c.obj({ D: to(1) })] }))] } })); d.catalog.set(N('Dests'), c.obj({ old3: to(2) }));
    const top = c.nextRef(), r = [0, 1, 2, 3].map(() => c.nextRef()), mark = (i, t, o) => c.assign(r[i], c.obj({ Title: PDFHexString.fromText(t), ...o })); c.assign(top, c.obj({ Type: 'Outlines', First: r[0], Last: r[2], Count: 3 }));
    mark(0, '첫째 장', { Parent: top, Next: r[1], Dest: to(0) }); mark(1, '둘째 장', { Parent: top, Prev: r[0], Next: r[2], Dest: PDFString.of('spot2'), First: r[3], Last: r[3], Count: 1 }); mark(2, '셋째 장', { Parent: top, Prev: r[1], A: { S: 'GoTo', D: N('old3') } }); mark(3, '딸린 절', { Parent: r[1], Dest: to(2) }); d.catalog.set(N('Outlines'), top);
    const it = await again(d); await check('링크', it, { 1: ['첫째 장', 'example.com/1'], 2: ['둘째 장', 'example.com/2'], 3: ['셋째 장', '딸린 절', 'example.com/3'] });
    // 남은 링크와 책갈피는 새 파일의 진짜 쪽을 가리킨다
    const see = async keep => { const bytes = await take(it, keep), doc = await PDFDocument.load(bytes), refs = doc.getPages().map(p => p.ref), links = doc.getPages().map(p => p.node.Annots().asArray().map(r => doc.context.lookup(r)).filter(a => a.has(N('Dest'))).map(a => refs.indexOf(a.lookup(N('Dest')).get(0)) + 1)), list = d => { const l = []; for (let x = d.lookup(N('First')); x; x = x.lookup(N('Next'))) l.push([x.lookup(N('Title')).decodeText(), refs.indexOf(x.lookup(N('Dest')).get(0)) + 1, ...x.has(N('First')) ? [list(x)] : []]); return l; }, o = doc.catalog.lookup(N('Outlines')); assert.ok(!has(bytes, 'SCRIPT-SECRET')); return [links, o ? list(o) : null]; };
    assert.deepEqual(await see([1, 2, 3]), [[[2, 3, 2, 3], [3, 1, 2, 3], [1, 2, 2, 3]], [['첫째 장', 1], ['둘째 장', 2, [['딸린 절', 3]]], ['셋째 장', 3]]]);
    assert.deepEqual(await see([3, 1]), [[[2, 1], [1, 1]], [['첫째 장', 2], ['딸린 절', 1], ['셋째 장', 1]]]); // 1쪽에서 2쪽으로 가던 것은 빠지고, 빠진 '둘째 장' 아래 것은 한 칸 올라온다
  }
  // 5. 주석: 메모와 말풍선, 형광펜, 답글. 고른 쪽의 주석은 남는다
  {
    const { d, f, p } = await base(), c = d.context, own = {};
    p.forEach((q, i) => { const n = i + 1, memo = c.nextRef(), pop = c.nextRef(), look = c.register(c.stream(`BT /F 12 Tf 0 0 Td (LOOK-${n}) Tj ET`, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 100, 20], Resources: { Font: { F: f.ref } } })); c.assign(memo, c.obj({ Type: 'Annot', Subtype: 'Text', Rect: [400, 700, 420, 720], Contents: PDFHexString.fromText(`메모 ${n}번`), Popup: pop, P: q.ref })); c.assign(pop, c.obj({ Type: 'Annot', Subtype: 'Popup', Rect: [420, 600, 560, 700], Parent: memo }));
      q.node.set(N('Annots'), c.obj([memo, pop, c.register(c.obj({ Type: 'Annot', Subtype: 'Highlight', Rect: [48, 755, 200, 778], QuadPoints: [48, 778, 200, 778, 48, 755, 200, 755], Contents: PDFString.of(`HIGH-${n}`), AP: { N: look }, IRT: memo, P: q.ref, AA: { E: { S: 'JavaScript', JS: PDFString.of('X') } } }))])); own[n] = [`메모 ${n}번`, `HIGH-${n}`, `LOOK-${n}`]; });
    const it = await again(d); await check('주석', it, own);
    const doc = await PDFDocument.load(await take(it, [2])), a = doc.getPage(0).node.Annots().asArray().map(r => doc.context.lookup(r)); assert.deepEqual(a.map(x => x.get(N('Subtype')).decodeText()), ['Text', 'Popup', 'Highlight']); assert.equal(doc.context.lookup(a[1].get(N('Parent'))), a[0]); assert.equal(doc.context.lookup(a[0].get(N('Popup'))), a[1]); assert.ok(a[2].has(N('IRT')) && !a[2].has(N('AA')));
  }
  // 자원 목록 하나를 모든 쪽이 함께 쓰는 PDF. 뺀 쪽의 그림과 조각은 빠지고, 고른 쪽이 쓰는 것은 자원 목록 없는 조각이 빌려 쓰는 것까지 남는다
  {
    const { d, f, p } = await base(), c = d.context, bag = {}, own = {};
    p.forEach((q, i) => { const n = i + 1; bag['Im' + n] = c.register(c.stream(`PIXEL-${n}`, { Type: 'XObject', Subtype: 'Image', Width: 3, Height: 3, BitsPerComponent: 8, ColorSpace: 'DeviceGray' })); bag['Deep' + n] = c.register(c.stream(`DEEP-${n}`, { Type: 'XObject', Subtype: 'Image', Width: 3, Height: 3, BitsPerComponent: 8, ColorSpace: 'DeviceGray' })); bag['조각' + n] = c.register(c.stream(`q /Deep${n} Do Q % FORM-${n}`, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 9, 9] })); own[n] = [`PIXEL-${n}`, `DEEP-${n}`, `FORM-${n}`]; });
    const x = c.obj({}); for (const k in bag) x.set(N(Buffer.from(k).toString('latin1')), bag[k]); const res = c.register(c.obj({ Font: { Helv: f.ref }, XObject: x }));
    p.forEach((q, i) => { const n = i + 1; q.node.set(N('Contents'), c.register(c.flateStream(`BT /Helv 12 Tf 50 700 Td (BODY-${n}-SECRET) Tj ET q /Im${n} Do Q /${Buffer.from('조각').toString('latin1').replace(/[^!-~]/g, s => '#' + s.charCodeAt(0).toString(16))}${n} Do`))); q.node.set(N('Resources'), res); q.node.set(N('PieceInfo'), c.obj({ App: { Private: PDFString.of(`PRIVATE-${n}`) } })); });
    const it = await again(d); await check('함께 쓰는 자원', it, own); assert.ok(!has(await take(it, [1]), 'PRIVATE-1'));
  }
  // 문서에 딸린 것: 첨부 파일, 문서 정보와 XMP, 쪽 미리 그림, 태그의 읽어 주는 글, XFA 서식, 레이어 이름, 다른 쪽 칸을 부르는 단추. 첨부 주석은 고른 쪽 것만 남는다
  {
    const { d, p } = await base(), c = d.context, own = {}, file = (n, t) => c.register(c.obj({ Type: 'Filespec', F: PDFString.of(n), EF: { F: c.register(c.flateStream(t, { Type: 'EmbeddedFile' })) } })), xml = t => c.register(c.stream(t, { Type: 'Metadata', Subtype: 'XML' }));
    d.setTitle('TITLE-SECRET'); d.setSubject('SUBJECT-SECRET'); d.catalog.set(N('Metadata'), xml('<x>XMP-SECRET</x>')); d.catalog.set(N('Names'), c.obj({ EmbeddedFiles: { Names: [PDFString.of('a'), file('NAME-SECRET.txt', 'ATTACH-SECRET')] } })); d.catalog.set(N('OCProperties'), c.obj({ OCGs: [c.register(c.obj({ Type: 'OCG', Name: PDFString.of('LAYER-SECRET') }))] }));
    const form = d.getForm(), secret = form.createTextField('hiddengroup.secret'); secret.setText('VALUE-SECRET'); secret.addToPage(p[1], { x: 50, y: 300, width: 200, height: 24 }); form.acroForm.dict.set(N('XFA'), c.register(c.flateStream('<xfa>XFA-SECRET</xfa>')));
    d.catalog.set(N('StructTreeRoot'), c.register(c.obj({ Type: 'StructTreeRoot', K: p.map((q, i) => c.register(c.obj({ Type: 'StructElem', S: 'P', Pg: q.ref, ActualText: PDFHexString.fromText(`읽는 글 ${i + 1}`), K: 0 }))) })));
    p.forEach((q, i) => { const n = i + 1; q.node.set(N('StructParents'), c.obj(i)); q.node.set(N('Metadata'), xml(`<x>PAGE-XMP-${n}</x>`)); q.node.set(N('Thumb'), c.register(c.flateStream(`THUMB-${n}`, { Width: 3, Height: 3, BitsPerComponent: 8, ColorSpace: 'DeviceGray' }))); q.node.set(N('Annots'), c.obj([...q.node.Annots()?.asArray() || [], c.register(c.obj({ Type: 'Annot', Subtype: 'FileAttachment', Rect: [500, 100, 520, 120], FS: file(`file-${n}.txt`, `PINNED-${n}`) })), c.register(c.obj({ Type: 'Annot', Subtype: 'Link', Rect: [500, 50, 520, 70], A: { S: 'SubmitForm', F: PDFString.of('https://example.com/SEND-SECRET'), Fields: [secret.ref] } }))])); own[n] = [`PINNED-${n}`, `file-${n}.txt`]; });
    const it = await again(d); assert.ok(it.lib.catalog.lookup(N('AcroForm')).has(N('XFA'))); await check('문서에 딸린 것', it, own);
    for (const keep of [[1], [1, 3]]) { const r = await take(it, keep); for (const w of ['TITLE-SECRET', 'SUBJECT-SECRET', 'XMP-SECRET', 'NAME-SECRET', 'ATTACH-SECRET', 'LAYER-SECRET', 'VALUE-SECRET', 'hiddengroup', 'XFA-SECRET', 'SEND-SECRET', 'PAGE-XMP-1', 'THUMB-1', 'THUMB-2', '읽는 글 1', '읽는 글 2']) assert.ok(!has(r, w), `문서에 딸린 것: ${w}가 남음`); }
  }
  // 긴 그림 하나를 쪽마다 자리만 옮겨 보여 주는 PDF는 걸러 내고, 모든 쪽에 똑같이 깔린 배경은 그대로 둔다
  {
    const { d, p } = await base(), long = await d.embedPng(PNG); p.forEach((q, i) => q.drawImage(long, { x: 0, y: -842 * (2 - i), width: 595, height: 842 * 3 }));
    assert.deepEqual([...await M.risky(await again(d), [2])], [2]); assert.deepEqual([...await M.risky(await again(d), [1, 2, 3])], []);
    const e = await base(); const b = await e.d.embedPng(PNG); e.p.forEach(q => q.drawImage(b, { x: -100, y: 0, width: 800, height: 842 })); assert.deepEqual([...await M.risky(await again(e.d), [1])], []);
    // 쪽 밖에 둔 다른 쪽 글자(pdf.js가 읽어 준 것)
    const it = await again((await base()).d), item = (str, y) => ({ str, transform: [12, 0, 0, 12, 50, y], width: 80, height: 12 }), lines = { 1: [item('첫 쪽 글', 700), item('둘째 쪽 글', -140)], 2: [item('둘째 쪽 글', 700), item('재단선 파일 이름', 900)], 3: [item('셋째 쪽 글', 700), item('재단선 파일 이름', 900)] };
    it.doc = { getPage: async n => ({ view: [0, 0, 595, 842], getTextContent: async () => ({ items: lines[n] }) }) }; assert.deepEqual([...await M.risky(it, [1, 3])], [1]);
  }
  // 값은 있는데 모양이 파일에 없는 칸은 그려서 새긴다. 빈 칸은 그리지 않는다
  {
    const { d, f, p } = await base(), form = d.getForm(); for (const [n, v, y] of [['a', 'VALUE', 600], ['b', '', 500]]) { const t = form.createTextField(n); t.setText(v); t.addToPage(p[0], { x: 150, y, width: 200, height: 24, font: f, borderWidth: 0 }); t.acroField.getWidgets().forEach(w => { w.dict.delete(N('AP')); w.dict.delete(N('MK')); }); }
    form.acroForm.dict.set(N('NeedAppearances'), d.context.obj(true)); const it = { lib: await PDFDocument.load(await d.save({ updateFieldAppearances: false }), { updateMetadata: false }) }, asked = []; assert.equal(M.need(it.lib).on, true);
    const doc = await PDFDocument.load(await take(it, [1], { crop: async (n, r, say) => { assert.equal(say, null); asked.push([n, ...r.map(Math.round)]); return PNG; } })); assert.deepEqual(asked, [[1, 150, 600, 350, 624]]); let im = 0; walk(doc, x => { if (x instanceof PDFStream && x.dict.get(N('Subtype')) === N('Image')) im++; }); assert.ok(im >= 1);
  }
  // 한글 값은 pdf.js가 못 그려서 글과 크기, 색, 맞춤을 넘겨 우리가 쓴다. 모양이 이미 있으면 그것을 그대로 쓴다
  {
    const { d, f, p } = await base(), form = d.getForm(), said = []; for (const [n, y] of [['k', 600], ['pick', 500], ['kept', 400]]) { const t = form.createTextField(n), D = t.acroField.dict; t.setText('look'); t.addToPage(p[0], { x: 150, y, width: 200, height: 24, font: f, borderColor: L.rgb(1, 0, 0) }); D.set(N('V'), PDFHexString.fromText(n === 'pick' ? 'A' : '홍길동')); D.set(N('Q'), d.context.obj(1)); D.set(N('DA'), PDFString.of('/Helv 11 Tf 0 0 1 rg')); if (n !== 'kept') t.acroField.getWidgets().forEach(w => { w.dict.delete(N('AP')); w.dict.delete(N('DA')); }); if (n === 'pick') { D.set(N('FT'), N('Ch')); D.set(N('V'), PDFHexString.fromText('가')); D.set(N('Opt'), d.context.obj([[PDFHexString.fromText('나'), PDFHexString.fromText('둘')], [PDFHexString.fromText('가'), PDFHexString.fromText('하나')]])); } }
    form.acroForm.dict.set(N('NeedAppearances'), d.context.obj(true)); await take(await again(d), [1], { crop: async (n, r, say) => { said.push(say); return PNG; } });
    assert.deepEqual(said, ['홍길동', '하나'].map(text => ({ text, size: 11, color: [0, 0, 1], align: 1, multi: false, comb: 0, line: [1, 0, 0], back: [1, 1, 1] })));
  }
  // 편집: 겹치는 칸만 쪽에 새기고 서식에서 뺀다. 남은 칸은 계속 채울 수 있다
  {
    const { d, f, p } = await base(1), form = d.getForm(); for (const [n, y] of [['me.a', 600], ['me.b', 500]]) { const t = form.createTextField(n); t.setText(n); t.addToPage(p[0], { x: 150, y, width: 200, height: 24, font: f }); }
    const doc = (await again(d)).lib, acro = doc.catalog.lookup(N('AcroForm')); assert.equal(await M.still(doc, doc.getPage(0), { form: acro, pick: (a, r) => r[1] > 550 }), 1);
    const next = await PDFDocument.load(await doc.save()); assert.deepEqual(next.getForm().getFields().map(x => x.getName()), ['me.b']); assert.equal(next.getPage(0).node.Annots().size(), 1); assert.ok(/\/TpW\S* Do/.test(open(await next.save({ useObjectStreams: false })).map(String).join('\n')));
  }
  console.log('PDF에 남는 것 없음: 묶음 서식, 묶음 아닌 서식, 서식 없는 PDF, 링크, 주석, 함께 쓰는 자원, 문서에 딸린 것(첨부·문서 정보·XFA·태그), 긴 그림');
})().catch(e => { console.error(e); process.exit(1); });
