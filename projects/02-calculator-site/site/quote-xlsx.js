// 견적서 엑셀. 금액, 부가세, 합계, 한글 금액이 모두 칸 수식이라 받은 뒤에 고쳐도 따라온다. 셈은 quote.js와 같아야 하고 test-quote.js가 견준다
(root => {
  const node = typeof module === 'object', Book = node ? require('./xlsx.js') : root.Book, Q = node ? require('./quote.js') : root.Quote, T = node ? require('./sheet.js') : root.Sheet;
  const INK = '151A23', SUB = '667080', LINE = 'CDD3DC', HARD = '151A23', S = {
    title: { size: 22, bold: 1, color: INK }, k: { size: 10, color: SUB }, v: { size: 11, color: INK, wrap: 1 }, who: { size: 15, bold: 1, color: INK, wrap: 1 },
    tk: { size: 11, color: SUB, line: HARD, edge: 'tb' }, spell: { size: 12, bold: 1, color: INK, line: HARD, edge: 'tb', fmt: '"일금 "[DBNum4][$-412]General" 원정"', h: 'left' }, total: { size: 16, bold: 1, color: INK, line: HARD, edge: 'tb', fmt: '"₩"#,##0', h: 'right' },
    head: { size: 10, color: SUB, line: HARD, edge: 'b' }, headr: { size: 10, color: SUB, line: HARD, edge: 'b', h: 'right' }, cell: { size: 11, color: INK, line: LINE, wrap: 1 }, num: { size: 11, color: INK, line: LINE, h: 'right', fmt: '#,##0' }, sumk: { size: 11, color: SUB }, sum: { size: 11, color: INK, h: 'right', fmt: '#,##0' }, endk: { size: 12, bold: 1, color: INK }, end: { size: 12, bold: 1, color: INK, h: 'right', fmt: '#,##0' }, pick: { size: 11, bold: 1, color: '0000FF', fill: 'FFF6D6', h: 'center' }, note: { size: 10, color: SUB, h: 'right' }, memo: { size: 11, color: INK, wrap: 1, v: 'top' }
  };
  const FIRST = 14;
  function sheets(s) {
    const c = new Map(), merges = [], tall = { 1: 38, 11: 34, 12: 12, 13: 22 }, v = x => (x || '').trim(), put = (ref, x, look) => c.set(ref, { v: x === '' ? null : x ?? null, s: look }), sum1 = (ref, f, look) => c.set(ref, { f, s: look }), join = (a, b, look) => { merges.push(`${a}:${b}`); if (look) for (let i = a.charCodeAt(0) + 1; i <= b.charCodeAt(0); i++) put(String.fromCharCode(i) + a.slice(1), null, look); };
    put('A1', '견적서', S.title); join('A1', 'E1'); put('A3', '받는 분', S.k); put('C3', '공급자', S.k); put('A4', `${v(s.to)} 귀하`, S.who); join('A4', 'B4'); tall[4] = 26;
    [['건명', s.title], ['견적일', s.date], ['유효기간', s.until], ['견적번호', s.no]].forEach(([k, x], i) => { put('A' + (5 + i), `${k}   ${v(x)}`, S.v); join('A' + (5 + i), 'B' + (5 + i)); });
    Q.HEAD.forEach(([k, key], i) => { put('C' + (4 + i), k, S.k); put('D' + (4 + i), key === 'ceo' ? `${v(s.from.ceo)}   (인)`.trim() : v(s.from[key]), S.v); join('D' + (4 + i), 'E' + (4 + i)); if (v(s.from[key]).length > 18) tall[4 + i] = 34; });
    const items = s.items.filter(Q.full), n = Math.max(10, items.length + 3), last = FIRST + n - 1, at = last + 2, [SUPPLY, VAT, TOTAL] = [at, at + 1, at + 2].map(r => 'E' + r), MODE = 'B' + at;
    put('A11', '합계 금액', S.tk); sum1('B11', TOTAL, S.spell); join('B11', 'D11', S.spell); sum1('E11', TOTAL, S.total);
    ['품목', '규격', '수량', '단가', '금액'].forEach((x, i) => put('ABCDE'[i] + 13, x, i > 1 ? S.headr : S.head));
    for (let i = 0; i < n; i++) {
      const r = FIRST + i, x = items[i], q = x && v(x.qty) ? Q.count(x.qty) : null, p = x ? T.won(x.price) : null, odd = x && (v(x.qty) && !q || v(x.price) && p === null); tall[r] = 24;
      put('A' + r, x ? v(x.name) : null, S.cell); put('B' + r, x ? v(x.spec) : null, S.cell); put('C' + r, q ? q[0] : x ? v(x.qty) : null, q?.[1] ? { ...S.num, fmt: `General"${q[1].replace(/["\\]/g, '')}"` } : { ...S.num, fmt: 'General' }); put('D' + r, p ?? (x ? v(x.price) : null), S.num);
      if (odd) put('E' + r, null, S.num); else sum1('E' + r, `IF(D${r}="","",ROUND(D${r}*IF(C${r}="",1,C${r}),0))`, S.num);
    }
    const sum = `SUM(E${FIRST}:E${last})`; put('A' + at, '부가세 (눌러서 고르기)', S.note); put(MODE, Q.VAT.find(x => x[0] === s.vat)[1], S.pick);
    put('D' + at, '공급가액', S.sumk); sum1(SUPPLY, `IF(${MODE}="포함",ROUND(${sum}/1.1,0),${sum})`, S.sum); put('D' + (at + 1), '부가세', S.sumk); sum1(VAT, `IF(${MODE}="별도",ROUNDDOWN(${SUPPLY}/10,0),IF(${MODE}="포함",${sum}-${SUPPLY},0))`, S.sum); put('D' + (at + 2), '합계', S.endk); sum1(TOTAL, `${SUPPLY}+${VAT}`, S.end);
    const memo = v(s.memo); put('A' + (at + 4), '비고', S.k); put('A' + (at + 5), memo, S.memo); join('A' + (at + 5), 'E' + (at + 5)); tall[at + 5] = Math.max(60, memo.split('\n').length * 18 + 8);
    return [{ name: '견적서', cells: c, tall, merges, lists: [{ at: MODE, from: '"별도,포함,없음"' }], cols: [32, 18, 12, 16, 20], active: 'A' + FIRST, total: TOTAL, supply: SUPPLY, vat: VAT }];
  }
  const make = s => Book.book(sheets(s)); if (node) module.exports = { sheets, make }; else root.quoteXlsx = make;
})(globalThis);
