// 학점 계산기 엑셀 파일. 성적을 바꾸거나 과목을 더 적으면 평점이 저절로 바뀐다. 셈은 gpa.js와 같아야 하고 test-gpa.js가 견준다
(root => {
  const node = typeof module === 'object', Book = node ? require('./xlsx.js') : root.Book, Gpa = node ? require('./gpa.js') : root.Gpa;
  const NAVY = '1C2742', PAPER = 'F4F6FA', LINE = 'D9DEE8', GRAY = '667085', HOME = ['성적표', '학기별', '등급표'], FIRST = 8, AZ = 'ABCDEFGHI';
  const input = { color: '0000FF', fill: 'FFF6D6', line: 'E5D28A', box: 1 }, S = {
    title: { size: 16, bold: 1, color: 'FFFFFF', fill: NAVY, indent: 1 }, lead: { size: 10, color: 'FFFFFF', fill: NAVY, indent: 1 }, head: { size: 10, bold: 1, color: GRAY, fill: PAPER, line: LINE, h: 'center', wrap: 1 },
    name: { line: LINE, indent: 1, bold: 1 }, big: { size: 14, bold: 1, color: NAVY, line: LINE, h: 'right', fmt: '0.00' }, credit: { size: 14, bold: 1, color: NAVY, line: LINE, h: 'right', fmt: 'General' }, note: { size: 10, color: GRAY, line: LINE, indent: 1 },
    text: { ...input, indent: 1 }, pick: { ...input, h: 'center' }, num: { ...input, h: 'right', fmt: 'General' }, point: { ...input, h: 'right', fmt: '0.00' }, out: { line: LINE, h: 'right', fmt: 'General' }, two: { line: LINE, h: 'right', fmt: '0.00' }
  };
  function sheets(o) {
    const a = Gpa.compute(o), [MAIN, TERMS, TABLE] = HOME, names = o.terms.map((t, i) => t.name.trim() || `${i + 1}번째 학기`), max = Math.max(...Object.values(a.table));
    const make = (name, more) => ({ name, cells: new Map(), tall: {}, merges: [], lists: [], ...more }), put = (s, ref, v, look) => s.cells.set(ref, typeof v === 'string' && v[0] === '=' ? { f: v.slice(1), s: look } : { v: v ?? null, s: look });
    const band = (s, title, lead) => { const last = AZ[s.cols.length - 1]; s.cols.forEach((_, i) => { put(s, AZ[i] + 1, i ? '' : title, S.title); put(s, AZ[i] + 2, i ? '' : lead, S.lead); }); s.merges.push(`A1:${last}1`, `A2:${last}2`); s.tall[1] = 34; s.tall[2] = 22; };
    // 줄: 학기, 과목, 학점, 성적, 전공, 재수강으로 빠짐, 평점, 평균에 넣는 학점, 점수×학점
    const rows = []; o.terms.forEach((t, i) => {
      if (t.sum) { const c = Gpa.c10(t.credit), mc = Math.min(c, Gpa.c10(t.mcredit)), g = Gpa.p100(t.gpa), mg = Gpa.p100(t.mgpa); if (mc) rows.push({ t: names[i], n: '전공 합계', c: mc / 10, m: 1, p: mg / 100 }); if (c - mc) rows.push({ t: names[i], n: mc ? '전공이 아닌 과목 합계' : '합계', c: (c - mc) / 10, p: (g * c - mg * mc) / (c - mc) / 100 }); }
      else t.rows.forEach((r, j) => { if (r.g || (r.n || '').trim()) rows.push({ t: names[i], n: r.n, c: Number(r.c), g: r.g, m: r.m, x: a.gone.has(i + '.' + j) }); });
    });
    const total = Math.max(60, rows.length + 40), end = FIRST + total - 1, cut = (f, c) => `IF(${c}=0,0,${o.how === 'cut' ? 'ROUNDDOWN' : 'ROUND'}(ROUND((${f})/${c},6),2))`, col = c => `$${c}$${FIRST}:$${c}$${end}`;
    const main = make(MAIN, { cols: [16, 30, 9, 9, 9, 12, 9, 11, 11], freeze: FIRST - 1, active: 'B' + FIRST, tab: 'FF7A2E' }), term = make(TERMS, { cols: [18, 12, 12, 12, 40], freeze: 4 }), table = make(TABLE, { cols: [12, 12, 52] });
    band(main, `학점 계산 (${o.scale} 만점)`, '노란 칸을 고치거나 아래에 과목을 더 적으면 평점이 저절로 바뀌어요. 전공과 재수강 칸에는 ○를 넣으세요.');
    [['전체 평점', `=${cut(`SUM(${col('I')})-SUMIFS(${col('I')},${col('F')},"○")`, `(SUM(${col('H')})-SUMIFS(${col('H')},${col('F')},"○"))`)}`, S.big, '재수강으로 빠진 과목은 넣지 않았어요.'], ['전공 평점', `=${cut(`(SUMIFS(${col('I')},${col('E')},"○")-SUMIFS(${col('I')},${col('E')},"○",${col('F')},"○"))`, `(SUMIFS(${col('H')},${col('E')},"○")-SUMIFS(${col('H')},${col('E')},"○",${col('F')},"○"))`)}`, S.big, '전공 칸에 ○가 있는 과목만 셌어요.'],
      ['이수 학점', `=SUM(${col('C')})-SUMIFS(${col('C')},${col('F')},"○")-SUMIFS(${col('C')},${col('D')},"F")-SUMIFS(${col('C')},${col('D')},"NP")+SUMIFS(${col('C')},${col('D')},"F",${col('F')},"○")+SUMIFS(${col('C')},${col('D')},"NP",${col('F')},"○")`, S.credit, 'P는 들어가고 F와 NP는 빠져요.']].forEach(([n, f, look, note], i) => { const r = 3 + i; put(main, 'A' + r, n, S.name); put(main, 'B' + r, '', S.name); put(main, 'C' + r, f, look); 'DEFGHI'.split('').forEach(c => put(main, c + r, c === 'D' ? note : '', S.note)); main.merges.push(`A${r}:B${r}`, `D${r}:I${r}`); main.tall[r] = 26; });
    main.tall[6] = 10; ['학기', '과목', '학점', '성적', '전공', '재수강으로 빠짐', '평점', '평균에 넣는 학점', '평점 × 학점'].forEach((t, i) => put(main, AZ[i] + (FIRST - 1), t, S.head)); main.tall[FIRST - 1] = 32;
    const list = Object.keys(a.table), last = 4 + list.length + 1;
    for (let i = 0; i < total; i++) { const r = FIRST + i, x = rows[i], D = 'D' + r, fixed = x && x.p !== undefined;
      put(main, 'A' + r, x?.t ?? null, S.text); put(main, 'B' + r, x?.n ?? null, S.text); put(main, 'C' + r, x?.c ?? null, S.num); put(main, D, x?.g || null, S.pick); put(main, 'E' + r, x?.m ? '○' : null, S.pick); put(main, 'F' + r, x?.x ? '○' : null, S.pick);
      put(main, 'G' + r, fixed ? x.p : `=IF(OR(${D}="",${D}="P",${D}="NP"),"",INDEX(${TABLE}!$B$5:$B$${last},MATCH(${D},${TABLE}!$A$5:$A$${last},0)))`, fixed ? S.point : S.two);
      put(main, 'H' + r, fixed ? `=N(C${r})` : `=IF(OR(${D}="",${D}="P",${D}="NP"${o.skipF ? `,${D}="F"` : ''}),0,N(C${r}))`, S.out); put(main, 'I' + r, `=N(G${r})*H${r}`, S.out); }
    main.lists.push({ at: `D${FIRST}:D${end}`, from: `${TABLE}!$A$5:$A$${4 + list.length + 2}` }, { at: `E${FIRST}:F${end}`, from: '"○"' });
    band(term, '학기별 평점', "'성적표' 시트의 학기 이름과 똑같이 쓰면 그 학기의 평점이 나와요."); term.tall[3] = 8;
    ['학기', '이수 학점', '평점', '전공 평점', ''].forEach((t, i) => put(term, AZ[i] + 4, t, S.head)); const at = c => `${MAIN}!${col(c)}`;
    for (let i = 0; i < Math.max(12, names.length + 4); i++) { const r = 5 + i, A = '$A' + r, sum = (c, more = '') => `SUMIFS(${at(c)},${at('A')},${A}${more})`, major = `,${at('E')},"○"`;
      put(term, 'A' + r, names[i] ?? null, S.text); put(term, 'B' + r, `=IF(${A}="","",${sum('C')}-${sum('C', `,${at('D')},"F"`)}-${sum('C', `,${at('D')},"NP"`)})`, S.out);
      put(term, 'C' + r, `=IF(${A}="","",${cut(sum('I'), sum('H'))})`, S.two); put(term, 'D' + r, `=IF(${A}="","",${cut(sum('I', major), sum('H', major))})`, S.two); put(term, 'E' + r, '', S.note); }
    band(table, '등급별 점수', `우리 학교 점수와 다르면 노란 칸을 고치세요. 가장 높은 점수는 ${(max / 100).toFixed(1)}이에요.`); table.tall[3] = 8; ['등급', '점수', '설명'].forEach((t, i) => put(table, AZ[i] + 4, t, S.head));
    [...list.map(g => [g, a.table[g] / 100, g === 'F' ? o.skipF ? '평균에서 뺐어요.' : '0점으로 평균에 들어가요.' : '']), ['P', null, '이수 학점에는 들어가고 평균에는 안 들어가요.'], ['NP', null, '둘 다 안 들어가요.']].forEach(([g, v, n], i) => { put(table, 'A' + (5 + i), g, S.name); put(table, 'B' + (5 + i), v, v === null ? S.two : S.point); put(table, 'C' + (5 + i), n, S.note); });
    return [main, term, table];
  }
  const files = o => Book.book(sheets(o)), api = { HOME, FIRST, sheets, files };
  if (node) module.exports = api; else root.GpaBook = api;
})(globalThis);
