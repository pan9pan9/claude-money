// 종이에 바로 쓰는 서식을 워드 파일(docx)로. sheet-hwp.js와 같은 배치 명령(table, box, text, merge, picture)을 받아서, 서식마다 배치를 한 번만 적으면 된다.
// 만드는 것은 압축할 파일 목록이고, 묶는 일은 papers.js의 zip
(root => {
  const TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', FAINT = '8B93A1';
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006/';
  const tw = n => Math.round(n * 56.6929), emu = n => Math.round(n * 36000), hex = c => c.replace('#', '').toUpperCase(), esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`);
  // 한글파일의 글꼴 이름을 워드에 들어 있는 글꼴로
  const FONTS = { 함초롬돋움: ['Malgun Gothic', '맑은 고딕'], 함초롬바탕: ['Batang', '바탕'] };
  function open(e, { font, edge, fit = 1, tight = -4 }) {
    const [name, alt] = FONTS[font], body = [], media = [], EDGES = [['t', 'top'], ['l', 'left'], ['b', 'bottom'], ['r', 'right']];
    // 요소의 차례는 표준에 정해져 있다. 바꾸면 워드가 '읽을 수 없는 내용'이라고 한다
    const run = ([t, size, color, bold, faint, wide]) => {
      const pt = size * fit, gap = Math.round(pt * (wide ?? (size > 20 ? tight - 3 : tight)) / 100 * 20), look = `<w:rPr><w:rFonts w:ascii="${name}" w:eastAsia="${name}" w:hAnsi="${name}" w:cs="${name}"/>${bold ? '<w:b/>' : ''}<w:color w:val="${faint ? FAINT : hex(color)}"/>${gap ? `<w:spacing w:val="${gap}"/>` : ''}<w:sz w:val="${Math.round(pt * 2)}"/><w:szCs w:val="${Math.round(pt * 2)}"/></w:rPr>`;
      return t.split('\t').map((x, i) => `<w:r>${look}${i ? '<w:tab/>' : ''}${x ? `<w:t xml:space="preserve">${esc(x)}</w:t>` : ''}</w:r>`).join('');
    };
    const tiny = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>';
    const para = l => { const runs = l.runs.filter(Boolean), high = Math.max(...runs.map(r => r[1])) * fit * (l.space || 160) / 100, side = l.indent ? `<w:ind w:left="${tw(l.indent)}" w:hanging="${tw(l.indent)}"/>` : ''; return `<w:p><w:pPr><w:wordWrap w:val="1"/><w:autoSpaceDE w:val="0"/><w:autoSpaceDN w:val="0"/><w:spacing w:before="${tw(l.before || 0)}" w:after="0" w:line="${Math.round(high * 20)}" w:lineRule="atLeast"/>${side}<w:jc w:val="${l.align || 'left'}"/></w:pPr>${runs.map(run).join('')}</w:p>`; };
    function table(cols, rows, long = false) {
      // 칸은 왼쪽 위부터 차례로 센다. 합치면 뒤 칸의 번호가 당겨진다(한글파일과 같다)
      const cells = rows.flatMap((_, r) => cols.map((_, c) => ({ r, c, rs: 1, cs: 1, pad: {}, line: {}, low: 0, body: '', over: 0 }))); body.push(end => {
        const at = (r, c) => cells.find(x => r >= x.r && r < x.r + x.rs && c >= x.c && c < x.c + x.cs), wide = x => cols.slice(x.c, x.c + x.cs).reduce((a, b) => a + b, 0);
        const line = x => x ? `w:val="single" w:sz="${Math.max(4, Math.round(((x === true ? 1 : x.w ?? 1) * .055 + .045) * 22.7))}" w:space="0" w:color="${hex(x.c || '#cdd3dc')}"` : 'w:val="nil"';
        const cell = (x, r) => { const top = r === x.r, m = EDGES.map(([k, tag]) => `<w:${tag} w:w="${tw(tag === 'bottom' ? end ? 0 : Math.max(0, (x.pad.bottom || 0) - x.over) : x.pad[tag] || 0)}" w:type="dxa"/>`).join(''); return `<w:tc><w:tcPr><w:tcW w:w="${tw(wide(x))}" w:type="dxa"/>${x.cs > 1 ? `<w:gridSpan w:val="${x.cs}"/>` : ''}${x.rs > 1 ? `<w:vMerge${top ? ' w:val="restart"' : ''}/>` : ''}<w:tcBorders>${EDGES.map(([k, tag]) => `<w:${tag} ${line(x.line[k])}/>`).join('')}</w:tcBorders><w:tcMar>${m}</w:tcMar><w:vAlign w:val="${['top', 'center', 'bottom'][x.low]}"/></w:tcPr>${top && x.body || tiny}</w:tc>`; };
        return `<w:tbl><w:tblPr><w:tblW w:w="${tw(cols.reduce((a, b) => a + b, 0))}" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(c => `<w:gridCol w:w="${tw(c)}"/>`).join('')}</w:tblGrid>${rows.map((h, r) => { let out = ''; for (let c = 0; c < cols.length;) { const x = at(r, c); out += cell(x, r); c = x.c + x.cs; } return `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(h)}" w:hRule="atLeast"/>${long && !r ? '<w:tblHeader/>' : ''}</w:trPr>${out}</w:tr>`; }).join('')}</w:tbl>`;
      });
      return {
        merge: (r1, c1, r2, c2) => { const x = cells.find(q => q.r === r1 && q.c === c1); x.rs = r2 - r1 + 1; x.cs = c2 - c1 + 1; for (let i = cells.length - 1; i >= 0; i--) { const q = cells[i]; if (q !== x && q.r >= r1 && q.r <= r2 && q.c >= c1 && q.c <= c2) cells.splice(i, 1); } },
        box: (i, { line = {}, low = 0, ...pad } = {}) => Object.assign(cells[i], { line, low, pad }),
        // 한글은 칸의 마지막 줄 아래 간격을 빼고 워드는 넣는다. 그 차이(over)만큼 아래 여백에서 뺀다. 맨 끝 표는 아래 여백이 없다
        text: (i, lines) => { const list = lines.filter(l => l && l.runs.filter(Boolean).length), z = list.at(-1); cells[i].body = list.map(para).join(''); cells[i].over = z ? Math.max(...z.runs.filter(Boolean).map(r => r[1])) * fit * ((z.space || 160) / 100 - 1) * .3528 : 0; },
        picture: (i, url, [w, h], px, title, x = 0) => { const n = media.length + 1, ext = url.startsWith('data:image/png') ? 'png' : 'jpeg'; media.push({ name: `word/media/image${n}.${ext}`, ext, bytes: Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)) });
          cells[i].body = `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:ind w:left="${tw(x)}"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:docPr id="${n}" name="${esc(title)}" descr="${esc(title)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rImg${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`; },
      };
    }
    // 표가 이어지면 워드가 하나로 붙인다. 사이에 1pt짜리 빈 줄을 둔다. 맨 끝에도 있어야 한다
    let held = false; const tie = x => x.replaceAll('<w:pPr>', '<w:pPr><w:keepNext/>'), keep = () => { const f = body.pop(); body.push(end => tie(f(end))); held = true; };
    const fresh = () => body.push(() => '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>'), next = () => { const x = held ? tie(tiny) : tiny; held = false; body.push(() => x); }, flow = lines => body.push(() => lines.map(para).join(''));
    const done = () => {
      const doc = `${HEAD}<w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body.map((f, i) => f(i === body.length - 1)).join('')}${tiny}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${tw(edge[0])}" w:right="${tw(edge[1])}" w:bottom="${tw(edge[2])}" w:left="${tw(edge[3])}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
      const files = {
        '[Content_Types].xml': `<Types xmlns="${PKG}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[...new Set(media.map(m => m.ext))].map(x => `<Default Extension="${x}" ContentType="image/${x}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="${TYPE}.main+xml"/>${['styles', 'settings', 'fontTable'].map(x => `<Override PartName="/word/${x}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${x}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
        '_rels/.rels': `<Relationships xmlns="${PKG}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${PKG}relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
        'docProps/core.xml': `<cp:coreProperties xmlns:cp="${PKG}metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(e.title || '')}</dc:title><dc:creator>도구팡</dc:creator></cp:coreProperties>`,
        'word/_rels/document.xml.rels': `<Relationships xmlns="${PKG}relationships">${['styles', 'settings', 'fontTable'].map((x, i) => `<Relationship Id="rId${i + 1}" Type="${R}/${x}" Target="${x}.xml"/>`).join('')}${media.map((m, i) => `<Relationship Id="rImg${i + 1}" Type="${R}/image" Target="${m.name.slice(5)}"/>`).join('')}</Relationships>`,
        'word/styles.xml': `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${name}" w:eastAsia="${name}" w:hAnsi="${name}" w:cs="${name}"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-US" w:eastAsia="ko-KR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
        'word/settings.xml': `<w:settings xmlns:w="${W}"><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`,
        'word/fontTable.xml': `<w:fonts xmlns:w="${W}"><w:font w:name="${name}"><w:altName w:val="${alt}"/><w:charset w:val="81"/></w:font></w:fonts>`,
      }; const enc = new TextEncoder(), list = Object.entries(files).map(([name, x]) => ({ name, bytes: enc.encode(x.startsWith('<?xml') ? x : HEAD + x) }));
      return [...list.slice(0, 3), { name: 'word/document.xml', bytes: enc.encode(doc) }, ...list.slice(3), ...media.map(({ name, bytes }) => ({ name, bytes }))];
    };
    return { table, next, flow, fresh, keep, done };
  }
  const api = { open, TYPE, FAINT: '#' + FAINT }; if (typeof module !== 'undefined') module.exports = api; else root.SheetDocx = api;
})(globalThis);
