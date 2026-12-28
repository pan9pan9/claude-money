// 부가세 셈. 세율 10%(부가가치세법 제30조). 부가세의 1원 미만을 정한 방법으로 맞추고, 나머지는 빼거나 더해서 세 금액이 늘 맞아떨어지게 한다
(root => {
  const node = typeof module === 'object', WAYS = { round: '반올림', down: '버림', up: '올림' }, FIT = { round: x => Math.floor(x + .5), down: Math.floor, up: Math.ceil };
  // by: 'total'이면 amount가 부가세 포함 합계, 'supply'면 공급가액
  function split(amount, by = 'total', way = 'round') {
    if (by === 'total') { const vat = FIT[way](amount / 11); return { supply: amount - vat, vat, total: amount }; }
    const vat = FIT[way](amount / 10); return { supply: amount, vat, total: amount + vat };
  }
  const sum = list => list.reduce((a, x) => ({ supply: a.supply + x.supply, vat: a.vat + x.vat, total: a.total + x.total }), { supply: 0, vat: 0, total: 0 });
  const digits = s => { const d = String(s ?? '').replace(/[^\d]/g, ''); return d && d.length < 14 ? Number(d) : null; };
  // 엑셀이나 메모에서 붙여 넣은 글을 줄마다 [품목, 금액]으로. 금액은 줄의 마지막 숫자 칸
  function paste(text) {
    return String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
      const cells = l.split('\t').map(c => c.trim()), money = c => /^[₩\\]?\s*\d[\d,]*(?:\.0+)?\s*원?$/.test(c);
      if (cells.length > 1) { const i = cells.findLastIndex(money); return i < 0 ? [cells.filter(Boolean).join(' '), null] : [cells.filter((c, k) => k !== i && c && !money(c)).join(' '), digits(cells[i].replace(/\.0+(?=\D*$)/, ''))]; }
      const m = /^(.*?)\s*[₩\\]?\s*(\d[\d,]*)\s*원?$/.exec(l); return m && (m[2].length > 2 || !m[1]) ? [m[1], digits(m[2])] : [l, null];
    });
  }
  // 엑셀 시트. M은 money-xlsx.js
  function sheets(o, M) {
    const { S } = M, s = M.make('부가세', [30, 18, 18, 16, 18], { freeze: 6, active: 'A7', tab: 'FF7A2E' }).band('부가세 계산', '노란 칸을 고치면 나머지는 저절로 계산돼요.'), n = Math.max(20, o.lines.length + 10), FIRST = 7, last = FIRST + n - 1;
    s.row(3, [['가진 금액', S.key], [o.by === 'total' ? '합계' : '공급가액', S.pick], ['합계(부가세 포함) 또는 공급가액(부가세 별도)', S.note], [null, S.note], [null, S.note]]).row(4, [['부가세 1원 미만', S.key], [WAYS[o.way], S.pick], ['반올림, 버림, 올림', S.note], [null, S.note], [null, S.note]]);
    s.merges.push('C3:E3', 'C4:E4'); s.lists.push({ at: 'B3', from: '"합계,공급가액"' }, { at: 'B4', from: '"반올림,버림,올림"' }); s.tall[3] = s.tall[4] = 22; s.tall[5] = 8; s.tall[6] = 24;
    s.row(6, ['품목', '금액', '공급가액', '부가세', '합계'].map(t => [t, S.head]));
    for (let i = 0; i < n; i++) { const r = FIRST + i, [name, amount] = o.lines[i] || [], x = `B${r}/IF($B$3="합계",11,10)`;
      s.row(r, [[name || null, S.text], [amount ?? null, S.won], [`=IF(B${r}="","",IF($B$3="합계",B${r}-D${r},B${r}))`, S.out], [`=IF(B${r}="","",IF($B$4="버림",ROUNDDOWN(${x},0),IF($B$4="올림",ROUNDUP(${x},0),ROUND(${x},0))))`, S.out], [`=IF(B${r}="","",C${r}+D${r})`, S.out]]); }
    s.row(last + 1, [['모두', S.bold], ...['B', 'C', 'D', 'E'].map(c => [`=SUM(${c}${FIRST}:${c}${last})`, S.sum])]); s.tall[last + 1] = 26; s.total = last + 1;
    return [s];
  }
  const api = { WAYS, split, sum, digits, paste, sheets }; if (node) module.exports = api; else root.Vat = api;
})(globalThis);
