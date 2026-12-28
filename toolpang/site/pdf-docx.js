// pdf-word.js가 묶은 덩어리를 워드 파일로 쓴다. 만드는 것은 압축할 파일 목록이고 묶는 일은 papers.js의 zip. 요소의 차례는 표준에 정해져 있으니 바꾸지 않는다
(root => {
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006/', NS = `xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"`;
  const tw = n => Math.round(n * 20), emu = n => Math.max(1, Math.round(n * 12700)), hex = c => (c || '#000000').replace('#', '').toUpperCase(), esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`), max = Math.max, min = Math.min;
  // 워드에 들어 있는 두 글꼴의 글자 폭(글자 크기를 1로 볼 때, 32~126번 글자). 원본과 폭이 다르면 글자 사이를 조금 좁히거나 넓혀 줄바꿈을 맞춘다
  const FACE = { sans: ['Malgun Gothic', '맑은 고딕', '352 289 395 606 551 836 818 232 305 305 425 701 219 410 219 396 551 551 551 551 551 551 551 551 551 551 219 219 701 701 701 460 979 658 583 635 717 517 499 702 725 270 360 590 480 917 765 773 571 773 610 543 534 703 634 954 601 563 583 305 764 305 701 426 272 520 601 473 602 535 316 602 579 246 246 506 246 880 578 599 601 602 354 433 345 578 487 736 465 493 462 305 239 305 701'], serif: ['Batang', '바탕', '333 312 417 623 561 855 833 250 377 377 500 833 292 625 292 375 596 596 596 596 596 596 596 596 596 596 333 333 625 625 625 500 1000 736 708 708 734 672 645 740 766 326 426 746 639 895 775 736 654 738 672 625 750 775 750 945 688 686 625 500 1000 500 500 500 583 542 576 542 576 576 365 583 574 289 292 572 292 846 570 583 574 574 439 520 359 566 572 809 605 588 500 500 583 500 750'] };
  FACE.mono = ['Courier New', 'Courier New', '600 '.repeat(95).trim()];
  for (const f of Object.values(FACE)) f[2] = f[2].split(' ').map(n => n / 1000);
  const advOf = F => (t, f) => { const c = t.charCodeAt(0); return c > 31 && c < 127 ? F[f][2][c - 32] : c < 0x250 ? .55 : c >= 0xac00 && c < 0xd7a4 ? F[f][3] || 1 : 1; };
  const pick = c => c.mono && c.t < '\u1100' ? 'mono' : c.serif ? 'serif' : 'sans';

  // 모양이 같은 글자끼리 묶고, 그 글꼴로 바꿨을 때 원본과 폭이 같도록 글자 사이(gap, 1/20pt)를 정한다. 워드와 한글파일이 함께 쓴다
  function spans(parts, F = FACE) {
    const adv = advOf(F), faceOf = F.of || pick;
    // 글꼴과 크기가 같은 글자끼리 원본의 폭을 재서 글자 사이를 정한다
    const thin = c => c.t < '\u1100', kind = c => faceOf(c) + (c.bold ? 'b' : '') + c.size.toFixed(1) + thin(c), sum = {}; parts.forEach((c, i) => { const n = parts[i + 1]; if (!c.t.trim() || !c.w || c.t > '~' && c.t < '\u2e80') return; const step = c.step || (n && n.t.trim() && n.w && Math.abs(n.y - c.y) < 1 && n.x > c.x && n.x - c.x - c.w < c.size * .2 ? n.x - c.x : c.w), k = sum[kind(c)] ||= { d: 0, n: 0 }; k.d += step - [...c.t].reduce((a, t) => a + adv(t, faceOf(c)), 0) * c.size; k.n += [...c.t].length; });
    // 한글(HWP)의 빈칸은 글꼴과 상관없이 글자 크기의 절반이다. 원본의 빈칸보다 넓은 만큼도 글자 사이에서 줄인다
    if (F.space) parts.forEach((c, i) => { const a = parts[i - 1], n = parts[i + 1]; if (c.t !== ' ' || !a?.t.trim() || !n?.t.trim() || !a.w || !(Math.abs(n.y - a.y) < 1)) return; const wide = n.x - a.x - a.w, k = sum[kind(a)]; if (k && wide > 0 && wide < a.size) { k.d += wide - F.space * a.size; k.n++; } });
    // 글자가 셋보다 적으면 재지 않는다. 좁히는 것은 한글 .12, 영문·숫자 .04까지, 일부러 벌린 제목은 그대로 벌린다
    const gap = c => { const k = sum[kind(c)]; if (!k || k.n < 3) return 0; const g = k.d / k.n; return Math.abs(g) < c.size * .015 || thin(c) && g > 0 && g < c.size * .1 ? 0 : Math.round(max(-c.size * (thin(c) ? F.space ? .07 : .04 : F.space ? .17 : .12), min(c.size * 1.2, g)) * 20); };
    // 한글과 영문·숫자의 폭 차이가 크면 글자 사이를 따로 준다. 차이가 작으면 한 덩어리로 둔다
    const apart = c => { const a = sum[kind({ ...c, t: '가' })], b = sum[kind({ ...c, t: 'a' })]; return a && b && Math.abs(a.d / a.n - b.d / b.n) > c.size * .05; };
    parts.forEach((c, i) => { c.slim = apart(c) && thin(c) && (/[A-Za-z\d]/.test(c.t) || /[A-Za-z\d]/.test(parts[i - 1]?.t || '') && /[A-Za-z\d]/.test(parts[i + 1]?.t || '')); });
    const key = c => [c.size.toFixed(1), c.bold, c.italic, c.serif, c.color, c.under, c.strike, c.lift, c.back, c.slim].join(), out = []; let last;
    for (const c of parts) { const k = c.t === ' ' && last && !c.under && !last.under ? last.key : key(c); if (last && last.key === k) last.t += c.t; else out.push(last = { key: k, c, t: c.t }); }
    return out.map(r => ({ ...r, gap: gap(r.c.slim ? r.c : thin(r.c) && sum[kind({ ...r.c, t: '가' })] ? { ...r.c, t: '가' } : r.c) }));
  }

  function make(doc, title = '') {
    const media = [], used = new Set(['sans']); let shape = 0;
    const tiny = (h = 1, extra = '') => `<w:p><w:pPr>${extra}<w:spacing w:before="0" w:after="0" w:line="${max(20, tw(h))}" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>`;
    const look = (c, gap) => { const f = pick(c), n = FACE[f][0], size = Math.round((c.lift ? c.full : c.size) * 2); used.add(f); return `<w:rPr><w:rFonts w:ascii="${n}" w:eastAsia="${f === 'mono' ? FACE.sans[0] : n}" w:hAnsi="${n}" w:cs="${n}"/>${c.bold ? '<w:b/>' : ''}${c.italic ? '<w:i/>' : ''}${c.strike ? '<w:strike/>' : ''}<w:color w:val="${hex(c.color)}"/>${gap ? `<w:spacing w:val="${gap}"/>` : ''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${c.under ? '<w:u w:val="single"/>' : ''}${c.back ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(c.back)}"/>` : ''}${c.lift ? `<w:vertAlign w:val="${c.lift}"/>` : ''}</w:rPr>`; };
    function runs(parts) {
      return spans(parts).map(r => `<w:r>${look(r.c, r.gap)}${r.t.split('\t').map((x, i) => `${i ? '<w:tab/>' : ''}${x ? `<w:t xml:space="preserve">${esc(x)}</w:t>` : ''}`).join('')}</w:r>`).join('');
    }
    const drawing = (p, float) => {
      const n = ++shape, name = `image${media.length + 1}.${p.ext}`; media.push({ name: 'word/media/' + name, ext: p.ext, bytes: p.bytes }); const id = `rImg${media.length}`, cx = emu(p.x2 - p.x1), cy = emu(p.y2 - p.y1);
      const g = `<wp:docPr id="${n}" name="그림 ${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
      return `<w:r><w:drawing>${float ? `<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${n}" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${emu(p.x1)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${emu(p.y1)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:wrapNone/>${g}</wp:anchor>` : `<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>${g}</wp:inline>`}</w:drawing></w:r>`;
    };
    const jc = a => a === 'left' ? 'left' : a;
    // 덩어리들을 위에서부터 쓴다. at은 지금까지 쓴 곳의 아래 끝
    function write(blocks, box, at, o = {}) {
      const out = []; let lead = o.lead || '', hold = '';
      const extra = () => { const x = lead; lead = ''; return x; }, start = () => { const x = hold; hold = ''; return x; };
      for (const b of blocks) {
        if (b.type === 'pic') {
          if (b.float) { hold += drawing(b, true); continue; }
          const s = max(0, b.y1 - at), left = max(0, b.x1 - box.x1); out.push(`<w:p><w:pPr>${extra()}<w:spacing w:before="${tw(s)}" w:after="0" w:line="240" w:lineRule="auto"/>${left ? `<w:ind w:left="${tw(left)}"/>` : ''}</w:pPr>${start()}${drawing(b)}</w:p>`); at = b.y2;
        } else if (b.type === 'rule') {
          const gap = max(1, b.y1 - at); out.push(`<w:p><w:pPr>${extra()}<w:pBdr><w:bottom w:val="single" w:sz="${max(2, min(48, Math.round(b.w * 8)))}" w:space="0" w:color="${hex(b.color)}"/></w:pBdr><w:spacing w:before="0" w:after="0" w:line="${max(20, tw(gap))}" w:lineRule="exact"/>${b.x1 - box.x1 > 1 || box.x2 - b.x2 > 1 ? `<w:ind w:left="${tw(b.x1 - box.x1)}" w:right="${tw(box.x2 - b.x2)}"/>` : ''}<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr>${start()}</w:p>`); at = max(at + 1, b.y1);
        } else if (b.type === 'table') {
          const s = start(); out.push(s ? `<w:p><w:pPr>${extra()}<w:spacing w:before="0" w:after="0" w:line="${max(20, tw(b.y1 - at))}" w:lineRule="exact"/></w:pPr>${s}</w:p>` : tiny(b.y1 - at, extra()), table(b, box)); at = b.y2;
        } else if (b.type === 'para') {
          const low = b.size * .25, natural = b.size * 1.35; let high = b.pitch && b.pitch < b.size * 2.4 ? b.pitch : b.size * 1.5; const room = b.y + low - at; if (b.rows.length === 1 && high > room) high = max(b.size * 1.02, room);
          const before = max(0, room - high), L = b.box.x1 - box.x1, Rr = box.x2 - b.box.x2 + (b.right || 0), side = b.align === 'center' ? [L, Rr, 0] : b.align === 'right' ? [0, box.x2 - b.rows[0].x2, 0] : [b.x1 - box.x1, b.rows.length > 1 ? Rr : 0, b.first];
          const ind = side.some(v => Math.abs(v) > .4) ? `<w:ind w:left="${tw(side[0])}" w:right="${tw(max(0, side[1]))}"${side[2] > .4 ? ` w:firstLine="${tw(side[2])}"` : side[2] < -.4 ? ` w:hanging="${tw(-side[2])}"` : ''}/>` : '', tabs = b.tabs.length ? `<w:tabs>${b.tabs.map(t => `<w:tab w:val="${t.right ? 'right' : 'left'}" w:pos="${tw(t.x - box.x1)}"/>`).join('')}</w:tabs>` : '';
          out.push(`<w:p><w:pPr>${extra()}${tabs}<w:wordWrap w:val="1"/><w:autoSpaceDE w:val="0"/><w:autoSpaceDN w:val="0"/><w:spacing w:before="${tw(before)}" w:after="0" w:line="${tw(high)}" w:lineRule="${high < natural ? 'exact' : 'atLeast'}"/>${ind}<w:jc w:val="${jc(b.align)}"/></w:pPr>${start()}${b.page ? b.page(runs) : runs(b.parts)}</w:p>`); at = b.last + low;
        }
      }
      if (hold) out.push(`<w:p><w:pPr>${extra()}<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>${start()}</w:p>`);
      return { xml: out.join(''), at };
    }
    function table(t, box) {
      const C = t.xs.length - 1, line = e => e ? `w:val="single" w:sz="${max(2, min(48, Math.round(e.w * 8)))}" w:space="0" w:color="${hex(e.color)}"` : 'w:val="nil"', EDGE = ['top', 'left', 'bottom', 'right'];
      const cell = (x, r) => {
        const head = r === x.r, wide = x.x2 - x.x1; let body = '';
        const at = x.blocks.length ? min(...x.blocks.map(b => b.type === 'para' ? b.y - b.size * .95 : b.y1)) : x.y1, low = x.blocks.length ? max(...x.blocks.map(b => b.y2)) : x.y1, up = at - x.y1, down = x.y2 - low, place = Math.abs(up - down) < max(4, (x.y2 - x.y1) * .12) ? 'center' : up < down ? 'top' : 'bottom';
        if (head && x.blocks.length) { const f = x.blocks[0], from = place === 'top' ? x.y1 : f.type === 'para' ? f.y + f.size * .25 - min(f.pitch || f.size * 1.3, f.size * 1.7) : f.y1; body = write(x.blocks, x, from).xml; if (x.blocks.at(-1).type === 'table') body += tiny(); }
        return `<w:tc><w:tcPr><w:tcW w:w="${tw(wide)}" w:type="dxa"/>${x.c2 > x.c ? `<w:gridSpan w:val="${x.c2 - x.c + 1}"/>` : ''}${x.r2 > x.r ? `<w:vMerge${head ? ' w:val="restart"' : ''}/>` : ''}<w:tcBorders>${EDGE.map(k => `<w:${k} ${line(x.line[k])}/>`).join('')}</w:tcBorders>${x.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(x.shade)}"/>` : ''}<w:vAlign w:val="${place}"/></w:tcPr>${body || tiny(min(8, max(1, (x.y2 - x.y1) * .5)))}</w:tc>`;
      };
      const rows = t.ys.slice(1).map((y, r) => { let out = ''; for (let c = 0; c < C;) { const x = t.cells.find(x => r >= x.r && r <= x.r2 && c >= x.c && c <= x.c2); out += cell(x, r); c = x.c2 + 1; } return `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(y - t.ys[r])}" w:hRule="atLeast"/></w:trPr>${out}</w:tr>`; });
      const zero = EDGE.map(k => `<w:${k} w:w="0" w:type="dxa"/>`).join('');
      return `<w:tbl><w:tblPr><w:tblW w:w="${tw(t.x2 - t.x1)}" w:type="dxa"/><w:tblInd w:w="${tw(t.x1 - box.x1)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar>${zero}</w:tblCellMar></w:tblPr><w:tblGrid>${t.xs.slice(1).map((x, i) => `<w:gridCol w:w="${tw(x - t.xs[i])}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
    }

    // ---- 구역(쪽 크기, 여백, 단) ----
    const top = b => b.type === 'para' ? b.y - b.size * 1.1 : b.type === 'cols' ? min(...b.cols.flatMap(c => c.blocks.map(top))) : b.y1, pages = doc.pages.filter(p => p.blocks.length), same = p => pages.filter(q => Math.abs(q.w - p.w) < 1 && Math.abs(q.h - p.h) < 1);
    const frame = p => { if (p.frame) return p.frame; const all = same(p), f = { w: p.w, h: p.h, x1: max(0, min(...all.map(q => q.x1))), x2: min(p.w, max(...all.map(q => q.x2)) + 1), y1: max(8, min(...all.map(q => min(...q.blocks.map(top))))) }; if (f.x1 < p.w * .25) f.x2 = max(f.x2, p.w - f.x1); /* 글이 짧아도 오른쪽 여백은 왼쪽만큼만 */ const low = max(...all.map(q => max(...q.blocks.map(b => b.y2)))); f.y2 = min(p.h - 14, max(low + 6, p.h - 40)); if (doc.foot) f.y2 = min(f.y2, min(...doc.foot.map(e => e.line.top)) - 2); all.forEach(q => { q.frame = f; }); return f; };
    const edges = [], ref = {}; for (const [name, tag] of [['head', 'header'], ['foot', 'footer']]) if (doc[name] && pages.length) {
      const f = frame(pages[0]), list = root.Reflow.paras(doc[name].map(e => e.line), f, { keeps: true }); list.forEach(b => { b.box = f; b.y1 = b.y - b.size; const e = doc[name].find(e => e.line === b.rows[0]); if (e.at >= 0) { let k = -1, on = false; b.page = go => { const pre = [], num = [], post = []; let now = pre; for (const c of b.parts) { const d = /\d/.test(c.t); if (d && !on) { k++; on = true; } if (!d) on = false; now = d && k === e.at ? num : num.length ? post : pre; now.push(c); } const field = num.length ? go([num[0]]).replace(/<w:t [^>]*>[^<]*<\/w:t>/, '') : ''; const r = x => field.replace('</w:r>', x + '</w:r>'); return go(pre) + r('<w:fldChar w:fldCharType="begin"/>') + r('<w:instrText xml:space="preserve"> PAGE </w:instrText>') + r('<w:fldChar w:fldCharType="separate"/>') + go(num) + r('<w:fldChar w:fldCharType="end"/>') + go(post); }; doc.start = e.start; } });
      const y = min(...list.map(b => b.y - b.size * 1.1)); edges.push({ name: `word/${tag}1.xml`, tag, xml: `<w:${tag === 'header' ? 'hdr' : 'ftr'} ${NS}>${write(list, f, y).xml}</w:${tag === 'header' ? 'hdr' : 'ftr'}>` }); ref[tag] = tag === 'header' ? y : f.h - max(...list.map(b => b.last + b.size * .3));
    }
    const sect = (s, i) => { const f = s.frame, c = s.cols; return `<w:sectPr>${edges.map(e => `<w:${e.tag}Reference w:type="default" r:id="r${e.tag}"/>`).join('')}<w:type w:val="${s.type}"/><w:pgSz w:w="${tw(f.w)}" w:h="${tw(f.h)}"${f.w > f.h ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${tw(f.y1)}" w:right="${tw(f.w - f.x2)}" w:bottom="${tw(f.h - f.y2)}" w:left="${tw(f.x1)}" w:header="${tw(max(0, ref.header ?? 0))}" w:footer="${tw(max(0, ref.footer ?? 0))}" w:gutter="0"/>${i === 0 && doc.start > 1 ? `<w:pgNumType w:start="${doc.start}"/>` : ''}${c ? `<w:cols w:num="2" w:space="${tw(c.gap)}" w:equalWidth="0"><w:col w:w="${tw(c.cols[0].x2 - c.cols[0].x1)}" w:space="${tw(c.gap)}"/><w:col w:w="${tw(f.x2 - c.cols[1].x1)}"/></w:cols>` : ''}</w:sectPr>`; };
    const parts = []; let sec = null;
    pages.forEach((p, n) => {
      const f = frame(p); let at = f.y1, fresh = true; const chunks = []; for (const b of p.blocks) { if (b.type === 'cols') chunks.push({ cols: b }); else if (chunks.length && !chunks.at(-1).cols) chunks.at(-1).list.push(b); else chunks.push({ list: [b] }); }
      for (const c of chunks) {
        const start = fresh && n > 0; if (!sec || c.cols || sec.cols || sec.frame !== f) { if (sec) parts.push({ end: sec }); sec = { frame: f, cols: c.cols, type: start ? 'nextPage' : 'continuous', n }; }
        const lead = start && sec.type !== 'nextPage' ? '<w:pageBreakBefore/>' : ''; fresh = false;
        if (c.cols) { const [a, b] = c.cols.cols, l = write(a.blocks, a, at, { lead }), r = write(b.blocks, { ...b, x2: f.x2 }, at); parts.push({ xml: l.xml + '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="column"/></w:r></w:p>' + r.xml }); // 단 나눔을 글 문단에 넣으면 문단 위 간격이 앞 단에서 쓰여 두 단의 높이가 어긋난다
          at = max(l.at, r.at); }
        else { const r = write(c.list, f, at, { lead }); parts.push({ xml: r.xml }); at = r.at; }
      }
    });
    let count = 0; const body = parts.map(p => p.xml || (p.end ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>${sect(p.end, count++)}</w:pPr></w:p>` : '')).join('') + (/<\/w:tbl>$/.test(parts.at(-1)?.xml || '') ? tiny() : '') + sect(sec, count);
    const n = FACE.sans[0], files = {
      '[Content_Types].xml': `<Types xmlns="${PKG}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[...new Set(media.map(m => m.ext))].map(x => `<Default Extension="${x}" ContentType="image/${x}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>${['styles', 'settings', 'fontTable'].map(x => `<Override PartName="/word/${x}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${x}+xml"/>`).join('')}${edges.map(e => `<Override PartName="/${e.name}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${e.tag}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
      '_rels/.rels': `<Relationships xmlns="${PKG}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${PKG}relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
      'docProps/core.xml': `<cp:coreProperties xmlns:cp="${PKG}metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title></cp:coreProperties>`,
      'word/document.xml': `<w:document ${NS}><w:body>${body}</w:body></w:document>`,
      'word/_rels/document.xml.rels': `<Relationships xmlns="${PKG}relationships">${['styles', 'settings', 'fontTable'].map((x, i) => `<Relationship Id="rId${i + 1}" Type="${R}/${x}" Target="${x}.xml"/>`).join('')}${edges.map(e => `<Relationship Id="r${e.tag}" Type="${R}/${e.tag}" Target="${e.tag}1.xml"/>`).join('')}${media.map((m, i) => `<Relationship Id="rImg${i + 1}" Type="${R}/image" Target="${m.name.slice(5)}"/>`).join('')}</Relationships>`,
      'word/styles.xml': `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${n}" w:eastAsia="${n}" w:hAnsi="${n}" w:cs="${n}"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-US" w:eastAsia="ko-KR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
      'word/settings.xml': `<w:settings xmlns:w="${W}"><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`,
      'word/fontTable.xml': `<w:fonts xmlns:w="${W}">${[...used].map(f => `<w:font w:name="${FACE[f][0]}"><w:altName w:val="${FACE[f][1]}"/>${f === 'mono' ? '' : '<w:charset w:val="81"/>'}</w:font>`).join('')}</w:fonts>`,
      ...Object.fromEntries(edges.map(e => [e.name, e.xml])),
    }; const enc = new TextEncoder();
    return [...Object.entries(files).map(([name, x]) => ({ name, bytes: enc.encode(HEAD + x) })), ...media.map(({ name, bytes }) => ({ name, bytes }))];
  }
  const api = { make, spans, faceOf: pick }; root.PdfDocx = api; if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
