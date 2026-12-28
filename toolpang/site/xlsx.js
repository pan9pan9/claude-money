// 엑셀 파일을 만드는 공통 부품. 달력은 pack만 쓰고, 연말정산은 수식까지 쓴다. 묶는 일은 papers.js의 zip
(root => {
  const NS = 'http://schemas.openxmlformats.org/', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = `xmlns="${NS}spreadsheetml/2006/main"`;
  const TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const esc = s => String(s).replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  // 시트 이름과 XML, 칸 모양 XML을 엑셀 파일 안의 파일들로
  function pack(names, xmls, styles) {
    const n = names.length, part = i => `worksheets/sheet${i + 1}.xml`, files = {
      '[Content_Types].xml': `<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.main+xml"/>${names.map((_, i) => `<Override PartName="/xl/${part(i)}" ContentType="${TYPE.replace('.sheet', '.worksheet')}+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="${TYPE.replace('.sheet', '.styles')}+xml"/></Types>`,
      '_rels/.rels': `<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      'xl/workbook.xml': `<workbook ${MAIN} xmlns:r="${NS}officeDocument/2006/relationships"><sheets>${names.map((name, i) => `<sheet name="${esc(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
      'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${NS}package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}officeDocument/2006/relationships/worksheet" Target="${part(i)}"/>`).join('')}<Relationship Id="rId${n + 1}" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': styles
    };
    xmls.forEach((x, i) => { files['xl/' + part(i)] = x; });
    return Object.entries(files).map(([name, s]) => ({ name, bytes: new TextEncoder().encode(HEAD + s) }));
  }

  // 칸 모양을 모아 번호를 준다. { size, bold, color, fill, line(선 색: 아래만), box(네 쪽), edge('lrtb' 중 그을 쪽), fmt, h, v, wrap, indent }
  function looks() {
    const base = '<font><sz val="11"/><color rgb="FF1F2937"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>', none = '<border><left/><right/><top/><bottom/><diagonal/></border>';
    const fonts = [base], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], borders = [none], fmts = [], xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
    const at = (list, x) => { const i = list.indexOf(x); return i < 0 ? list.push(x) - 1 : i; };
    const id = s => {
      const font = at(fonts, `<font>${s.bold ? '<b/>' : ''}<sz val="${s.size || 11}"/><color rgb="FF${s.color || '1F2937'}"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>`);
      const fill = s.fill ? at(fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${s.fill}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
      const side = (t, on) => on ? `<${t} style="thin"><color rgb="FF${s.line}"/></${t}>` : `<${t}/>`, border = s.line ? at(borders, `<border>${side('left', s.box || s.edge?.includes('l'))}${side('right', s.box || s.edge?.includes('r'))}${side('top', s.box || s.edge?.includes('t'))}${side('bottom', !s.edge || s.edge.includes('b'))}<diagonal/></border>`) : 0;
      return at(xfs, `<xf numFmtId="${s.fmt ? 164 + at(fmts, s.fmt) : 0}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment${s.h ? ` horizontal="${s.h}"` : ''} vertical="${s.v || 'center'}"${s.wrap ? ' wrapText="1"' : ''}${s.indent ? ` indent="${s.indent}"` : ''}/></xf>`);
    };
    const xml = () => `<styleSheet ${MAIN}>${fmts.length ? `<numFmts count="${fmts.length}">${fmts.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${esc(f)}"/>`).join('')}</numFmts>` : ''}<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${borders.length}">${borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="표준" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    return { id, xml };
  }

  // 수식을 셈한다. 엑셀이 열기 전(미리 보기, 휴대폰)에도 결과가 보이게 값을 함께 넣으려고 쓴다. 아래 FN에 있는 함수만 안다
  const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|"((?:[^"]|"")*)"|(?:([가-힣A-Za-z]+)!)?\$?([A-Z]{1,2})\$?(\d+)(?::\$?([A-Z]{1,2})\$?(\d+))?|([A-Z]+)\(|(<=|>=|<>|[-+*/&=<>(),]))/y;
  const num = v => { if (v === null) return 0; if (typeof v !== 'number') throw Error('숫자가 아님: ' + JSON.stringify(v)); return v; }, nums = l => l.flat().filter(v => typeof v === 'number');
  const same = (a, b) => a === null ? b === '' || b === 0 || b === null : b === null ? same(b, a) : a === b, letter = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0), name = n => (n > 26 ? name(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + (n - 1) % 26);
  const near = (v, list) => { let i = -1; list.forEach((x, k) => { if (x !== null && x <= v) i = k; }); if (i < 0) throw Error('찾는 값 없음 ' + v); return i; };
  const when = v => new Date((num(v) - 25569) * 864e5);
  // SUMIFS의 조건. '>=45000'처럼 앞에 부호가 있으면 숫자로 견주고, 없으면 같은 글자인지 본다
  const fits = (x, c) => { const m = /^(>=|<=|<>|>|<)(.*)$/.exec(c); if (!m) return String(x ?? '') === c; const n = Number(m[2]); return typeof x === 'number' && { '>=': x >= n, '<=': x <= n, '<>': x !== n, '>': x > n, '<': x < n }[m[1]]; };
  const FN = {
    IF: (c, a, b) => c() ? a() : b(), AND: (...l) => l.every(f => f()), OR: (...l) => l.some(f => f()),
    MIN: (...l) => Math.min(...nums(l.map(f => f()))), MAX: (...l) => Math.max(...nums(l.map(f => f()))), SUM: (...l) => nums(l.map(f => f())).reduce((a, b) => a + b, 0),
    N: f => { const v = f(); return typeof v === 'number' ? v : 0; }, INT: f => Math.floor(num(f())), ABS: f => Math.abs(num(f())), ROUND: (f, d) => { const k = 10 ** d(), n = num(f()); return Math.sign(n) * Math.round(Math.abs(n) * k) / k; }, ROUNDDOWN: (f, d) => { const k = 10 ** -d(); return Math.trunc(num(f()) / k) * k; },
    INDEX: (r, i, j) => { const l = r(), n = l.wide * (i() - 1) + (j ? j() : 1) - 1; if (!(n in l)) throw Error('표 밖'); return l[n]; },
    MATCH: (v, r, how) => { const l = r(), x = v(); if (how()) return near(num(x), l) + 1; const i = l.findIndex(y => same(x, y)); if (i < 0) throw Error('찾는 값 없음 ' + x); return i + 1; },
    ROUNDUP: (f, d) => { const k = 10 ** d(), n = num(f()) * k; return Math.sign(n) * Math.ceil(Math.abs(n) - 1e-9) / k; },
    // 날짜는 엑셀처럼 1899-12-30부터 센 날 수
    DATE: (y, m, d) => Date.UTC(num(y()), num(m()) - 1, num(d())) / 864e5 + 25569, YEAR: f => when(f()).getUTCFullYear(), MONTH: f => when(f()).getUTCMonth() + 1, DAY: f => when(f()).getUTCDate(), TODAY: () => { const t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5 + 25569; },
    SUMIFS: (sum, ...l) => { const v = sum(), tests = []; for (let i = 0; i < l.length; i += 2) tests.push([l[i](), String(l[i + 1]() ?? '')]); return v.reduce((t, x, i) => t + (typeof x === 'number' && tests.every(([r, c]) => fits(r[i], c)) ? x : 0), 0); },
    COUNTIFS: (...l) => { const r = l.map(f => f()); return r[0].filter((_, i) => r.every((x, j) => j % 2 || fits(x[i], String(r[j + 1] ?? '')))).length; }, RANK: (v, r) => { const x = num(v()); return 1 + nums([r()]).filter(y => y > x).length; },
    LOOKUP: (v, a, b) => (b || a)()[near(num(v()), a())], TEXT: (v, f) => { if (f() !== '#,##0') throw Error('모르는 모양'); return Math.round(num(v())).toLocaleString('en-US'); }, HYPERLINK: (u, t) => t()
  };
  function parse(text, sheet, read) {
    const list = []; TOKEN.lastIndex = 0;
    while (TOKEN.lastIndex < text.length) { const at = TOKEN.lastIndex, m = TOKEN.exec(text); if (!m) throw Error('모르는 수식: ' + text.slice(at)); list.push(m); }
    let i = 0; const op = (...s) => list[i] && s.includes(list[i][9]) ? list[i++][9] : null, need = s => { if (!op(s)) throw Error(`'${s}' 없음: ${text}`); };
    const chain = (next, table) => () => { let a = next(); for (let o; (o = op(...Object.keys(table)));) { const x = a, y = next(), f = table[o]; a = () => f(x(), y()); } return a; };
    const atom = () => {
      if (op('-')) { const f = atom(); return () => -num(f()); }
      if (op('(')) { const f = all(); need(')'); return f; }
      const m = list[i++]; if (!m || m[9]) throw Error('잘못된 수식: ' + text);
      if (m[1]) return () => Number(m[1]); if (m[2] !== undefined) return () => m[2].replace(/""/g, '"');
      if (m[8]) { if (!FN[m[8]]) throw Error('모르는 함수 ' + m[8]); const args = []; if (!op(')')) { do args.push(all()); while (op(',')); need(')'); } return () => FN[m[8]](...args); }
      const s = m[3] || sheet; if (!m[6]) return () => read(s, m[4] + m[5]);
      return () => { const a = letter(m[4]), b = letter(m[6]), out = []; for (let r = +m[5]; r <= +m[7]; r++) for (let c = a; c <= b; c++) out.push(read(s, name(c) + r)); out.wide = b - a + 1; return out; };
    };
    const times = chain(atom, { '*': (a, b) => num(a) * num(b), '/': (a, b) => { if (!num(b)) throw Error('0으로 나눔: ' + text); return num(a) / b; } }), plus = chain(times, { '+': (a, b) => num(a) + num(b), '-': (a, b) => num(a) - num(b) }), join = chain(plus, { '&': (a, b) => String(a ?? '') + String(b ?? '') });
    const all = chain(join, { '=': same, '<>': (a, b) => !same(a, b), '<=': (a, b) => num(a) <= num(b), '>=': (a, b) => num(a) >= num(b), '<': (a, b) => num(a) < num(b), '>': (a, b) => num(a) > num(b) });
    const f = all(); if (i < list.length) throw Error('남은 글자: ' + text); return f;
  }
  // sheets: [{ name, cells: Map(주소 → { v } 또는 { f }) }]. 주소를 주면 값을 돌려준다
  function calc(sheets) {
    const cells = Object.fromEntries(sheets.map(s => [s.name, s.cells])), memo = new Map();
    const read = (sheet, ref) => { const k = sheet + '!' + ref; if (!memo.has(k)) { const c = cells[sheet].get(ref); memo.set(k, !c ? null : c.f ? parse(c.f, sheet, read)() : c.v ?? null); } return memo.get(k); };
    return read;
  }

  // 시트 하나를 XML로. { name, cells: Map(주소 → { v, f, s }), cols: [너비], tall: { 줄: 높이 }, freeze, merges, lists: [{ at, from | list | whole }], tab, active, wide }
  function sheet(s, read, id) {
    const rows = new Map();
    for (const [ref, c] of s.cells) { const [, col, r] = ref.match(/^([A-Z]+)(\d+)$/); if (!rows.has(+r)) rows.set(+r, []); rows.get(+r).push([letter(col), ref, c]); }
    const cell = ([, ref, c]) => {
      const v = read(s.name, ref), k = `<c r="${ref}" s="${c.s ? id(c.s) : 0}"`;
      if (c.f) return typeof v === 'string' ? `${k} t="str"><f>${esc(c.f)}</f><v>${esc(v)}</v></c>` : `${k}><f>${esc(c.f)}</f><v>${v ?? 0}</v></c>`;
      return v === null || v === '' ? k + '/>' : typeof v === 'number' ? `${k}><v>${v}</v></c>` : `${k} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    };
    const body = [...rows].sort((a, b) => a[0] - b[0]).map(([r, l]) => `<row r="${r}"${s.tall?.[r] ? ` ht="${s.tall[r]}" customHeight="1"` : ''}>${l.sort((a, b) => a[0] - b[0]).map(cell).join('')}</row>`).join(''), last = Math.max(...rows.keys()), end = name(s.cols.length) + last;
    const rule = l => l.whole !== undefined ? `<dataValidation type="whole" operator="between" allowBlank="1" showErrorMessage="1" errorTitle="숫자만 넣어 주세요" error="${esc(l.say)}" sqref="${l.at}"><formula1>0</formula1><formula2>${l.whole}</formula2></dataValidation>` : `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="목록에서 골라 주세요" error="칸을 누르면 오른쪽에 나오는 화살표에서 골라 주세요." sqref="${l.at}"><formula1>${esc(l.from)}</formula1></dataValidation>`;
    return `<worksheet ${MAIN}><sheetPr><tabColor rgb="FF${s.tab || '1C2742'}"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${end}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"${s.active ? ' tabSelected="1"' : ''}>${s.freeze ? `<pane ySplit="${s.freeze}" topLeftCell="A${s.freeze + 1}" activePane="bottomLeft" state="frozen"/>${s.active ? `<selection pane="bottomLeft" activeCell="${s.active}" sqref="${s.active}"/>` : ''}` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/><cols>${s.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData>${s.merges?.length ? `<mergeCells count="${s.merges.length}">${s.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${s.lists?.length ? `<dataValidations count="${s.lists.length}">${s.lists.map(rule).join('')}</dataValidations>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${s.wide ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/><ignoredErrors><ignoredError sqref="A1:${end}" numberStoredAsText="1" formula="1" formulaRange="1" unlockedFormula="1"/></ignoredErrors></worksheet>`;
  }
  // 시트 목록을 엑셀 파일 안의 파일들로
  function book(sheets) { const l = looks(), read = calc(sheets), xmls = sheets.map(s => sheet(s, read, l.id)); return pack(sheets.map(s => s.name), xmls, l.xml()); }

  const api = { TYPE, esc, pack, looks, calc, book };
  if (typeof module === 'object') module.exports = api; else root.Book = api;
})(globalThis);
