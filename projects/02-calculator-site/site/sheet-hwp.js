// 종이에 바로 쓰는 서식을 한글파일로 옮길 때 함께 쓰는 부품. 줄과 칸은 모두 표로 놓는다. e는 rhwp의 빈 문서
(root => {
  // 문단 여백은 두 배로 적고, 홀수면 한글이 '글자 수'로 읽어 크게 벌어진다. 그래서 늘 짝수로 만든다
  const mm = n => Math.round(n * 283.465), gap = n => 2 * mm(n), J = JSON.stringify, FAINT = '#8b93a1';
  // o: { font, edge: [위, 오른쪽, 아래, 왼쪽] mm, fit: 글씨 배율, tight: 자간 }
  function open(e, { font, edge, fit = 1, tight = -4 }) {
    e.createBlankDocument(); const page = JSON.parse(e.getPageDef(0)), id = { fontId: e.findOrCreateFontId(font) }; let para = 0;
    e.setPageDef(0, J({ ...page, width: mm(210), height: mm(297), landscape: false, marginTop: mm(edge[0]), marginRight: mm(edge[1]), marginBottom: mm(edge[2]), marginLeft: mm(edge[3]), marginHeader: 0, marginFooter: 0 })); e.beginBatch();
    const style = (size, color, bold, faint, wide) => ({ ...id, spacings: Array(7).fill(wide ?? (size > 20 ? tight - 3 : tight)), fontSize: Math.round(size * fit * 100), bold: !!bold, textColor: faint ? FAINT : color }), off = { type: 0, width: 0, color: '#ffffff' }, on = x => x ? { type: 1, width: x === true ? 1 : x.w ?? 1, color: x.c || '#cdd3dc' } : off;
    // 표 하나. rows: 줄 높이(mm)들. box(칸, { top, bottom, left, right 안 여백, line: { t, b, l, r } 선, low 1 가운데 2 아래 }), text(칸, [{ runs: [[글, 크기, 색, 굵게, 옅게, 자간]], align, space, before, indent 내어쓰기 }])
    // long이면 줄이 많은 표다. 글자처럼 놓지 않아서 쪽을 넘어가면 줄 사이에서 나뉜다
    function table(cols, rows, long = false) {
      const t = JSON.parse(e.createTableEx(J({ sectionIdx: 0, paraIdx: para, charOffset: 0, rowCount: rows.length, colCount: cols.length, treatAsChar: !long, colWidths: cols.map(mm), rowHeights: rows.map(mm) }))), a = [0, t.paraIdx, t.controlIdx]; e.setTableProperties(...a, J({ pageBreak: long ? 1 : 2, repeatHeader: long, paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0, outerLeft: 0, outerRight: 0, outerTop: 0, outerBottom: 0 }));
      return { a, merge: (...x) => e.mergeTableCells(...a, ...x),
        // 칸을 합치면 뒤 칸의 번호가 당겨진다. 칸 여백은 applyInnerMargin을 켜야 먹는다
        box: (i, { line = {}, low = 0, ...p } = {}) => e.setCellProperties(...a, i, J({ borderLeft: on(line.l), borderRight: on(line.r), borderTop: on(line.t), borderBottom: on(line.b), verticalAlign: low, applyInnerMargin: true, paddingLeft: mm(p.left || 0), paddingRight: mm(p.right || 0), paddingTop: mm(p.top || 0), paddingBottom: mm(p.bottom || 0) })),
        text: (i, lines) => lines.filter(l => l && l.runs.filter(Boolean).length).forEach((l, n) => { if (n) e.splitParagraphInCell(...a, i, n - 1, e.getCellParagraphLength(...a, i, n - 1)); let at = 0; e.applyParaFormatInCell(...a, i, n, J({ alignment: l.align || 'left', koreanBreakUnit: 0, lineSpacing: l.space || 160, spacingBefore: gap(l.before || 0), indent: -gap(l.indent || 0), tabAutoLeft: !!l.indent })); for (const [t, ...how] of l.runs.filter(Boolean)) { e.insertTextInCell(...a, i, n, at, t); e.applyCharFormatInCell(...a, i, n, at, at + t.length, J(style(...how))); at += t.length; } }),
        // 그림. url은 data:, 크기는 mm, px는 원래 크기, x와 y는 칸 안에서 밀 거리
        picture: (i, url, [w, h], px, name, x = 0, y = 0) => e.insertPictureInCell(a[0], a[1], 0, J([{ controlIndex: a[2], cellIndex: i, cellParaIndex: 0 }]), Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)), mm(w), mm(h), px[0], px[1], url.startsWith('data:image/png') ? 'png' : 'jpg', name, mm(x), mm(y)) };
    }
    const next = () => { if (e.getParagraphCount(0) - 1 <= para) e.splitParagraph(0, para, e.getLogicalLength(0, para)); para++; e.applyParaFormat(0, para, J({ alignment: 'left', lineSpacing: 100, pageBreakBefore: false, keepWithNext: false })); };
    // 표에 넣지 않는 본문 글. 쪽을 넘어가도 이어진다. 앞에 표가 있으면 next()를 먼저 부른다
    const flow = lines => lines.forEach((l, n) => { if (n) next(); let at = 0; e.applyParaFormat(0, para, J({ alignment: l.align || 'left', koreanBreakUnit: 0, lineSpacing: l.space || 160, spacingBefore: gap(l.before || 0), indent: -gap(l.indent || 0) })); for (const [t, ...how] of l.runs.filter(Boolean)) { e.insertText(0, para, at, t); e.applyCharFormat(0, para, at, at + t.length, J(style(...how))); at += t.length; } });
    // fresh: 새 쪽에서 시작한다(next() 다음에 부른다). keep: 방금 놓은 것을 다음 문단과 떼어 놓지 않는다
    const fresh = () => e.applyParaFormat(0, para, J({ pageBreakBefore: true })), keep = () => e.applyParaFormat(0, para, J({ keepWithNext: true }));
    return { table, next, flow, fresh, keep, done: () => { e.endBatch(); return e; } };
  }
  const api = { open, FAINT }; if (typeof module !== 'undefined') module.exports = api; else root.SheetHwp = api;
})(globalThis);
