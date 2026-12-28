// 부가세 셈. 세율 10%(부가가치세법 제30조). 부가세의 1원 미만을 정한 방법으로 맞추고, 나머지는 빼거나 더해서 세 금액이 늘 맞아떨어지게 한다
(root => {
  const node = typeof module === 'object', WAYS = { round: '반올림', down: '버림', up: '올림' }, FIT = { round: x => Math.floor(x + .5), down: Math.floor, up: Math.ceil };
  // by: 'total'이면 amount가 부가세 포함 합계, 'supply'면 공급가액
  // 할인처럼 0보다 작은 금액은 부호를 떼고 맞춘 뒤 다시 붙인다(엑셀의 ROUND와 같다)
  function split(amount, by = 'total', way = 'round') {
    if (amount < 0) { const x = split(-amount, by, way); return { supply: -x.supply, vat: -x.vat || 0, total: -x.total }; }
    if (by === 'total') { const vat = FIT[way](amount / 11); return { supply: amount - vat, vat, total: amount }; }
    const vat = FIT[way](amount / 10); return { supply: amount, vat, total: amount + vat };
  }
  const sum = list => list.reduce((a, x) => ({ supply: a.supply + x.supply, vat: a.vat + x.vat, total: a.total + x.total }), { supply: 0, vat: 0, total: 0 });
  const digits = s => { const d = String(s ?? '').replace(/[^\d]/g, ''); return d && d.length < 14 ? Number(d) : null; };
  // 칸에 친 금액: 앞의 -는 살리고 소수점 아래는 셈에서 버린다. text는 칸에 보일 글
  function typed(raw) {
    const s = String(raw).trim(), minus = /^[-−–]/.test(s), m = /^([^.]*\d)(\.\d*)(?=\D*$)/.exec(s), v = digits((m ? m[1] : s).replace(/\D/g, '').slice(0, 13));
    return { value: v === null ? null : minus && v ? -v : v, text: (minus ? '-' : '') + (v === null ? '' : v.toLocaleString('ko-KR') + (m ? m[2] : '')) };
  }
  // 엑셀이나 메모에서 붙여 넣은 글을 줄마다 [품목, 금액]으로. 금액은 줄의 마지막 숫자 칸. -1,000과 △1,000, (1,000)은 빼는 금액이고 소수점 아래는 버린다
  function paste(text) {
    return String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
      const cells = l.split('\t').map(c => c.trim()), MINUS = /^\(.*\)$|^[₩\\]?\s*[-−–△▲]/, money = c => /^\(?[₩\\]?\s*[-−–△▲]?\s*[₩\\]?\s*\d[\d,]*(?:\.\d+)?\s*원?\)?$/.test(c), read = c => { const v = digits(c.replace(/\.\d+(?=\D*$)/, '')); return v && MINUS.test(c) ? -v : v; };
      if (cells.length > 1) { const i = cells.findLastIndex(money); return i < 0 ? [cells.filter(Boolean).join(' '), null] : [cells.filter((c, k) => k !== i && c && !money(c)).join(' '), read(cells[i])]; }
      const m = /^(.*?)(?:(?:^|\s+)([-−–△▲])(\s*)|\s*)[₩\\]?([-−–△▲])?\s*(\d[\d,]*)(?:\.\d+)?\s*원?$/.exec(l); if (!m || !(m[5].length > 2 || !m[1])) return [l, null];
      const v = digits(m[5]), minus = m[4] || m[2] && (!m[3] || /[△▲]/.test(m[2])); return [m[1].trim(), v && minus ? -v : v]; // '디자인 - 50,000'처럼 떨어진 -는 나누는 줄이다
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
  const api = { WAYS, split, sum, digits, typed, paste, sheets }; if (node) module.exports = api; else root.Vat = api;
})(globalThis);
