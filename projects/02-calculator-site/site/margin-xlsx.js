// 여러 상품 마진표 엑셀. 퍼센트는 20처럼 숫자로 넣고 단위는 이름에 적는다("%"를 글자로 붙인 서식은 맥·아이폰 미리보기가 2000%로 보여 준다). 칸 수식이라 받은 뒤에 원가와 판매가를 고쳐도 따라온다. 셈은 margin.js와 같아야 하고 test-margin.js가 견준다
(root => {
  const node = typeof module === 'object', Book = node ? require('./xlsx.js') : root.Book;
  const INK = '1F2937', SUB = '667080', LINE = 'D8DDE5', FIRST = 9, S = {
    title: { size: 18, bold: 1, color: '1C2742' }, note: { size: 10, color: SUB }, k: { size: 11, color: SUB }, head: { size: 10, bold: 1, color: SUB, line: '1C2742', edge: 'b', wrap: 1 }, headr: { size: 10, bold: 1, color: SUB, line: '1C2742', edge: 'b', h: 'right', wrap: 1 },
    name: { line: LINE, wrap: 1, fill: 'FFF9E3' }, own: { line: LINE, h: 'right', fmt: '#,##0', color: '0000FF', fill: 'FFF9E3' }, rate: { line: LINE, h: 'right', fmt: '#,##0.0##', color: '0000FF', fill: 'FFF9E3' }, out: { line: LINE, h: 'right', fmt: '#,##0;[Red]-#,##0', color: INK }, big: { line: LINE, h: 'right', bold: 1, fmt: '#,##0;[Red]-#,##0', color: '1C2742' }, pct: { line: LINE, h: 'right', fmt: '0.0%;[Red]-0.0%', color: INK },
    set: { bold: 1, h: 'right', fmt: '#,##0.0##', color: '0000FF', fill: 'FFF9E3' }, pick: { bold: 1, h: 'center', color: '0000FF', fill: 'FFF9E3' }
  };
  // o = { items: [{ name, cost, extra, fee, price }], goal(목표 마진 %), off(할인 %), vat }. price가 비면 목표 마진이 남는 판매가를 수식으로 넣는다
  function sheets(o) {
    const c = new Map(), n = o.items.length + 20, lastRow = FIRST + n - 1, put = (at, v, s) => c.set(at, { v: v === '' ? null : v ?? null, s }), sum = (at, f, s) => c.set(at, { f, s });
    put('A1', '상품별 마진표', S.title); put('A2', '노란 칸을 고치면 나머지가 다시 계산돼요. 빈 줄에 상품을 더 넣어도 돼요.', S.note);
    put('A4', '목표 마진율 (%)', S.k); put('B4', o.goal, S.set); put('A5', '할인율 (%)', S.k); put('B5', o.off, S.set); put('A6', '부가세(일반과세자)', S.k); put('B6', o.vat ? '계산' : '안 함', S.pick);
    ['상품', '원가', '배송·포장', '수수료 (%)', '판매가', '수수료', '낼 부가세', '남는 돈', '마진율', '본전 판매가', '목표 마진 판매가', '할인하면 남는 돈'].forEach((t, i) => put('ABCDEFGHIJKL'[i] + (FIRST - 1), t, i ? S.headr : S.head));
    for (let i = 0; i < n; i++) {
      const r = FIRST + i, x = o.items[i], on = f => `IF(OR(B${r}="",E${r}=""),"",${f})`, cost = `(B${r}+C${r})`, K = `IF($B$6="계산",1.1,1)`;
      const left = p => `(${p}-ROUND(${p}*D${r}/100,0)-${cost})`, keep = p => `(${left(p)}-IF($B$6="계산",ROUND(${left(p)}/11,0),0))`, want = m => `IF(B${r}="","",IF(100-D${r}-${m}*${K}<=0,"불가",ROUNDUP(${cost}*100/(100-D${r}-${m}*${K}),-1)))`;
      put('A' + r, x?.name, S.name); put('B' + r, x?.cost, S.own); put('C' + r, x?.extra, S.own); put('D' + r, x?.fee, S.rate);
      if (x && x.price === null) sum('E' + r, `K${r}`, S.out); else put('E' + r, x?.price, S.own);
      sum('F' + r, on(`ROUND(E${r}*D${r}/100,0)`), S.out); sum('G' + r, on(`IF($B$6="계산",ROUND(${left('E' + r)}/11,0),0)`), S.out); sum('H' + r, on(`E${r}-F${r}-G${r}-B${r}-C${r}`), S.big); sum('I' + r, on(`IF(E${r}=0,0,H${r}/E${r})`), S.pct);
      sum('J' + r, want('0'), S.out); sum('K' + r, want('$B$4'), S.out); sum('L' + r, on(keep(`ROUND(E${r}*(100-$B$5)/100,0)`)), S.out);
    }
    return [{ name: '마진표', cells: c, cols: [26, 12, 11, 10, 12, 11, 11, 12, 10, 12, 13, 13], tall: { 1: 32, [FIRST - 1]: 32 }, freeze: FIRST - 1, active: 'A' + FIRST, wide: 1, lists: [{ at: 'B6', from: '"계산,안 함"' }], last: lastRow }];
  }
  const api = { FIRST, sheets, files: o => Book.book(sheets(o)) };
  if (node) module.exports = api; else root.MarginBook = api;
})(globalThis);
