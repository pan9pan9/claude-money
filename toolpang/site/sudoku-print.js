// 스도쿠 인쇄: A4에 놓을 선과 글자를 한 번 정하고(pages), 미리보기(SVG)와 PDF가 같은 것을 그린다. 길이는 mm, 글자 크기는 pt
(root => {
  const W = 210, H = 297, INK = '#151a23', SUB = '#667080', LINE = '#8b93a1';
  // 한 장에 몇 문제: [가로, 세로, 판 한 변, 숫자 크기]
  const FIT = { 1: [1, 1, 160, 30], 2: [1, 2, 112, 21], 4: [2, 2, 82, 16], 6: [2, 3, 70, 14] };
  function grid(out, x, y, side, g, size, bold) {
    const c = side / 9; for (let i = 0; i < 10; i++) { const w = i % 3 ? .18 : .55, color = i % 3 ? LINE : INK, k = i * c; out.push({ line: [x, y + k, x + side, y + k], w, color }, { line: [x + k, y, x + k, y + side], w, color }); }
    g.forEach((d, i) => { if (d) out.push({ text: String(d), x: x + (i % 9 + .5) * c, y: y + ((i / 9 | 0) + .5) * c, size, align: 'center', mid: true, bold }); });
  }
  // puzzles: [{ puzzle, answer }], o: { name 초급, per 한 장에 몇 개, answers 답 넣기 }
  function pages(puzzles, { name, per, answers }) {
    const [cols, rows, side, size] = FIT[per], all = [], n = Math.ceil(puzzles.length / per), foot = (p, i, total) => p.push({ text: 'tool.pangpang.me/sudoku', x: 20, y: H - 11, size: 8, color: SUB }, { text: `${i} / ${total}`, x: W - 20, y: H - 11, size: 8, color: SUB, align: 'right' });
    const last = answers ? Math.ceil(puzzles.length / 12) : 0, total = n + last, gx = (W - 40 - cols * side) / Math.max(1, cols - 1), top = 38, room = H - 20 - top;
    for (let k = 0; k < n; k++) {
      const p = []; p.push({ text: `스도쿠 ${name}`, x: 20, y: 22, size: 17, bold: true }, { text: '이름', x: 118, y: 22, size: 9, color: SUB }, { line: [126, 23, 156, 23], w: .2, color: LINE }, { text: '시간', x: 161, y: 22, size: 9, color: SUB }, { line: [169, 23, 190, 23], w: .2, color: LINE });
      puzzles.slice(k * per, k * per + per).forEach((q, i) => { const step = room / rows, x = cols === 1 ? (W - side) / 2 : 20 + i % cols * (side + gx), y = top + (i / cols | 0) * step + (step - side - 5) / 2 + 5; if (per > 1) p.push({ text: `${k * per + i + 1}번`, x, y: y - 2, size: 10, color: SUB, bold: true }); grid(p, x, y, side, q.puzzle, size); }); foot(p, k + 1, total); all.push(p);
    }
    for (let k = 0; k < last; k++) { const p = []; p.push({ text: `스도쿠 ${name} 답`, x: 20, y: 22, size: 17, bold: true }); puzzles.slice(k * 12, k * 12 + 12).forEach((q, i) => { const x = 20 + i % 3 * 60, y = 40 + (i / 3 | 0) * 59; p.push({ text: `${k * 12 + i + 1}번`, x, y: y - 2, size: 9, color: SUB, bold: true }); grid(p, x, y, 50, q.answer, 9.5); }); foot(p, n + k + 1, total); all.push(p); }
    return all;
  }
  const api = { pages, FIT }; if (typeof module !== 'undefined') { module.exports = api; return; }

  // 미리보기. 1pt = .3528mm
  api.svg = p => { const { el } = root.Game; return el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '인쇄할 첫 장 미리보기' }, ...p.map(o => o.line ? el('line', { x1: o.line[0], y1: o.line[1], x2: o.line[2], y2: o.line[3], stroke: o.color, 'stroke-width': o.w }) : Object.assign(el('text', { x: o.x, y: o.mid ? o.y + o.size * .3528 * .355 : o.y, 'font-size': o.size * .3528, 'font-weight': o.bold ? 600 : 400, fill: o.color || INK, 'text-anchor': { center: 'middle', right: 'end' }[o.align] || 'start' }), { textContent: o.text }))); };
  // PDF. 글꼴과 프로그램은 저장을 누를 때만 받는다(sheet.js와 같은 것)
  let kit; const load = () => kit ||= new Promise((ok, no) => { if (root.Sheet) return ok(); const e = document.createElement('script'); e.src = '/sheet.js'; e.onload = ok; e.onerror = no; document.head.append(e); }).then(() => Promise.all([root.Sheet.kit.tools(), root.Sheet.kit.bytes(400), root.Sheet.kit.bytes(600)])).catch(e => { kit = null; throw e; });
  api.pdf = async (list, title) => {
    const [[lib, fk], thin, thick] = await load(), doc = await lib.PDFDocument.create(), K = 72 / 25.4, PH = 841.89, hue = c => lib.rgb(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)); doc.registerFontkit(root.Sheet.kit.padded(fk)); doc.setTitle(title); doc.setCreator('도구팡'); doc.setLanguage('ko'); const font = [await doc.embedFont(thin, { subset: true }), await doc.embedFont(thick, { subset: true })];
    for (const p of list) { const g = doc.addPage([595.28, PH]); for (const o of p) { if (o.line) { const [x1, y1, x2, y2] = o.line.map(v => v * K); g.drawLine({ start: { x: x1, y: PH - y1 }, end: { x: x2, y: PH - y2 }, thickness: o.w * K, color: hue(o.color), lineCap: lib.LineCapStyle.Projecting }); continue; } const f = font[o.bold ? 1 : 0], w = f.widthOfTextAtSize(o.text, o.size), x = o.x * K - (o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0); g.drawText(o.text, { x, y: PH - o.y * K - (o.mid ? o.size * .355 : 0), size: o.size, font: f, color: hue(o.color || INK) }); } }
    return new Blob([await doc.save()], { type: 'application/pdf' });
  };
  root.SudokuPrint = api;
})(typeof self !== 'undefined' ? self : globalThis);
