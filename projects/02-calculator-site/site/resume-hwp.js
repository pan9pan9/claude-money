// 이력서를 한글파일로. 항목마다 표 하나이고 줄 사이 선만 둔다. 한글에서 그대로 고칠 수 있다
(root => {
  const R = typeof module !== 'undefined' ? require('./resume.js') : root.Resume, INK = '#151a23', SUB = '#4d5563', MUTE = '#667080', RULE = '#cdd3dc', FAINT = '#8b93a1';
  // 문단 여백은 두 배로 적고, 홀수면 한글이 '글자 수'로 읽어 크게 벌어진다. 그래서 늘 짝수로 만든다
  const mm = n => Math.round(n * 283.465), gap = n => 2 * mm(n), J = JSON.stringify;
  // demo면 빈칸 자리에 예시를 옅은 글씨로 넣는다. 한글에서 지우고 쓰는 양식이 된다
  function hwp(e, s, demo) {
    const tone = R.TONES[s.tone][1], [air, fit] = R.FITS[s.fit], sans = { fontId: e.findOrCreateFontId('함초롬돋움') }, page = (e.createBlankDocument(), JSON.parse(e.getPageDef(0))), W = 170; let para = 0;
    e.setPageDef(0, J({ ...page, width: mm(210), height: mm(297), landscape: false, marginLeft: mm(20), marginRight: mm(20), marginTop: mm(18), marginBottom: mm(16), marginHeader: 0, marginFooter: 0 })); e.beginBatch();
    const pick = (v, ph) => (v || '').trim() ? [v.trim(), false] : demo && ph ? [ph, true] : null;
    const style = (size, color, bold, faint) => ({ ...sans, spacings: Array(7).fill(size > 20 ? -7 : -4), fontSize: Math.round(size * fit * 100), bold: !!bold, textColor: faint ? FAINT : color });
    // 표 하나를 넣고 [칸에 글 쓰기, 칸 모양]을 준다. lines: [{ runs: [[글, 크기, 색, 굵게, 옅게]], align, space, before, indent }]
    function table(cols, rows, tall, each) {
      const t = JSON.parse(e.createTableEx(J({ sectionIdx: 0, paraIdx: para, charOffset: 0, rowCount: rows, colCount: cols.length, treatAsChar: true, colWidths: cols.map(mm), rowHeights: each ? each.map(mm) : Array(rows).fill(mm(tall)) }))), a = [0, t.paraIdx, t.controlIdx], off = { type: 0, width: 0, color: '#ffffff' }; e.setTableProperties(...a, J({ pageBreak: 2, repeatHeader: false, paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0, outerLeft: 0, outerRight: 0, outerTop: 0, outerBottom: 0 }));
      return { a, box: (i, o = {}) => e.setCellProperties(...a, i, J({ borderLeft: off, borderRight: off, borderBottom: off, borderTop: o.rule ? { type: 1, width: 1, color: RULE } : off, verticalAlign: o.low ? 1 : 0, applyInnerMargin: true, paddingLeft: 0, paddingRight: mm(o.right || 0), paddingTop: mm(o.top || 0), paddingBottom: mm(o.bottom || 0) })),
        text: (i, lines) => lines.filter(l => l && l.runs.filter(Boolean).length).forEach((l, n) => { if (n) e.splitParagraphInCell(...a, i, n - 1, e.getCellParagraphLength(...a, i, n - 1)); let at = 0; const runs = l.runs.filter(Boolean); e.applyParaFormatInCell(...a, i, n, J({ alignment: l.align || 'left', koreanBreakUnit: 0, lineSpacing: l.space || 160, spacingBefore: gap(l.before || 0), indent: -gap(l.indent || 0), tabAutoLeft: !!l.indent })); for (const [t, size, color, bold, faint] of runs) { e.insertTextInCell(...a, i, n, at, t); e.applyCharFormatInCell(...a, i, n, at, at + t.length, J(style(size, color, bold, faint))); at += t.length; } }) };
    }
    const next = () => { const last = e.getParagraphCount(0) - 1; if (last <= para) e.splitParagraph(0, para, e.getLogicalLength(0, para)); para++; e.applyParaFormat(0, para, J({ alignment: 'left', lineSpacing: 100 })); };
    // 맨 위: 이름과 연락처, 오른쪽에 사진
    const name = pick(s.name, '김하늘'), role = pick(s.role, '콘텐츠 마케터'), tel = [['생년월일', pick(s.birth, '1998.03.04')], ['연락처', pick(s.phone, '010-1234-5678')], ['이메일', pick(s.mail, 'haneul@email.com')], ['주소', pick(s.addr, '서울시 마포구')]].filter(x => x[1]), lead = pick(s.lead, '작은 브랜드의 이야기를 글로 전해 온 4년 차 마케터입니다. 독자가 끝까지 읽는 글을 쓰고, 숫자로 확인하며 고칩니다.');
    // 이름, 하는 일, 연락처 두 줄. 사진은 오른쪽 칸 하나로 합친다. 합친 칸은 왼쪽 위 칸만 남아서 번호가 당겨진다
    const pic = s.pic || demo, lines = Math.ceil(tel.length / 2), K = 17, cols = pic ? [K, 47, K, W - 36 - K * 2 - 47, 36] : [K, 47, K, W - K * 2 - 47], n = cols.length, tall = pic ? 40 : 34, foot = 6.2 * lines, high = [14, Math.max(8, tall - 14 - foot), ...Array(lines).fill(6.2)], top = table(cols, high.length, 1, high), merge = (...a) => e.mergeTableCells(...top.a, ...a);
    if (pic && high.length > 1) merge(0, 4, high.length - 1, 4); merge(0, 0, 0, 3); merge(1, 0, 1, 3); const extra = pic ? 1 : 0; void n;
    top.box(0); if (name) top.text(0, [{ runs: [[name[0], 27, INK, true, name[1]]], space: 110 }]); top.box(1 + extra); if (role) top.text(1 + extra, [{ runs: [[role[0], 12.5, tone, true, role[1]]], space: 130 }]);
    for (let i = 0; i < lines * 2; i++) { const c = 2 + extra + i * 2, t = tel[i]; top.box(c); top.box(c + 1); if (t) { top.text(c, [{ runs: [[t[0], 10, MUTE]], space: 130 }]); top.text(c + 1, [{ runs: [[t[1][0], 10, INK, false, t[1][1]]], space: 130 }]); } }
    if (pic) { top.box(1); if (s.pic) { const bytes = Uint8Array.from(atob(s.pic.split(',')[1]), c => c.charCodeAt(0)); e.insertPictureInCell(...top.a.slice(0, 2), 0, J([{ controlIndex: top.a[2], cellIndex: 1, cellParaIndex: 0 }]), bytes, mm(30), mm(40), 600, 800, 'jpg', '사진', mm(6), 0); } else top.text(1, [{ runs: [['사진 3×4cm', 9, FAINT, false, true]], align: 'right' }]); }
    if (lead) { next(); const t = table([W], 1, 8); t.box(0, { top: 7 * air, bottom: 9 * air }); t.text(0, lead[0].split('\n').map(x => ({ runs: [[x || ' ', 11, INK, false, lead[1]]], space: 170 }))); }
    for (const p of R.PARTS) {
      if (!s.on.includes(p.id)) continue;
      if (p.kind === 'text') { const v = pick(s[p.id], p.ph); if (!v) continue; next(); const t = table([W], 2, 6); t.box(0, { rule: true, top: 4 * air }); t.text(0, [{ runs: [[p.name, 12, tone, true]] }]); t.box(1, { top: 1.5 * air, bottom: 10 * air }); t.text(1, v[0].split('\n').map(x => ({ runs: [[x || ' ', 10.5, INK, false, v[1]]], space: 170 }))); continue; }
      const list = demo ? s[p.id] : s[p.id].filter(R.full); if (!list.length) continue; next(); const t = table([39, W - 39], list.length + 1, 6), sum = p.id === 'career' && list.filter(x => R.months(x.from, x.to)).length > 1 ? R.long(R.total(list)) : '';
      e.mergeTableCells(...t.a, 0, 0, 0, 1); t.box(0, { rule: true, top: 4 * air }); t.text(0, [{ runs: [[p.name, 12, tone, true], sum && ['   총 ' + sum, 9, MUTE]] }]);
      list.forEach((x, i) => {
        const ph = p.ph[Math.min(i, p.ph.length - 1)], from = pick(x.from, ph[0]), to = p.kind === 'short' ? null : pick(x.to, ph[1]), A = pick(x.a, ph[2]), B = pick(x.b, ph[3]), C = p.c && pick(x.c, ph[5]), last = i === list.length - 1, n = p.id === 'career' ? R.long(R.months(x.from, x.to)) : '', c = 1 + i * 2, does = p.kind === 'long' ? (x.does.some(d => d.trim()) ? x.does.filter(d => d.trim()).map(d => [d.trim(), false]) : demo ? ph[4].map(d => [d, true]) : []) : [], gap = { top: (i ? p.kind === 'short' ? 1.2 : 3.6 : 4.4) * air, bottom: (last ? 10 : p.kind === 'short' ? 1.2 : 3) * air };
        t.box(c, gap); t.box(c + 1, gap); t.text(c, [(from || to) && { runs: [from && [from[0], 10, SUB, false, from[1]], from && to && [' – ', 10, MUTE], to && [to[0], 10, SUB, false, to[1]]] }, n && { runs: [[n, 9, MUTE]], space: 140 }]);
        t.text(c + 1, [(A || B || C) && { runs: [A && [A[0], p.kind === 'long' ? 12 : 10.5, INK, true, A[1]], B && [(A ? '   ' : '') + B[0], 10.5, SUB, false, B[1]], C && [(A || B ? '   ' : '') + C[0], 10.5, SUB, false, C[1]]] }, ...does.map((d, k) => ({ runs: [['·\t', 10.5, MUTE], [d[0], 10.5, INK, false, d[1]]], before: k ? .4 : .9, indent: 3.6 }))]);
      });
    }
    e.endBatch(); return e;
  }
  if (typeof module !== 'undefined') module.exports = hwp; else root.ResumeHwp = hwp;
})(globalThis);
