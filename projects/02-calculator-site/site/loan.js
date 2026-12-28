// 대출 상환 셈. 이자는 남은 돈 × 연이율 ÷ 12를 달마다 1원 단위로 반올림한다. 마지막 달에 남은 돈을 모두 갚는다
(root => {
  const node = typeof module === 'object', WAYS = { same: '원리금균등', principal: '원금균등', rising: '체증식', end: '만기일시' }, MODES = { pay: '낼 돈 줄이기', term: '기간 줄이기' };
  // 원리금균등에서 한 달에 낼 돈
  const level = (p, i, n) => i ? p * i / (1 - Math.pow(1 + i, -n)) : p / n;
  // 체증식에서 달마다 늘어나는 돈. 첫 달은 이자만 내고, 같은 금액씩 늘려 n번째 달에 0이 되게 한다
  function rise(p, i, n) { if (n < 2) return 0; let sum = 0; const v = 1 / (1 + i); for (let k = 1; k <= n; k++) sum += (k - 1) * Math.pow(v, k); return p * Math.pow(v, n) / sum; }
  /* o: amount, rate 연 %, months, grace 이자만 내는 달, way, extra 중간에 갚을 돈, at 몇 달째 갚은 뒤, mode. rows는 [원금, 이자, 중간에 갚은 돈, 남은 돈] */
  function count(o) {
    const { amount, months: n, grace = 0, way, extra = 0, at = 0, mode = 'pay' } = o, i = o.rate / 1200, N = n - grace, pay = level(amount, i, N), step = rise(amount, i, N), rows = []; let left = amount, f = 1, interest = 0;
    for (let k = 1; k <= n && left > 0; k++) {
      const due = Math.round(left * i), plan = k <= grace ? 0 : way === 'same' ? Math.round(pay * f) - due : way === 'principal' ? Math.round(amount / N * f) : way === 'rising' ? Math.round((amount * i + step * (k - grace - 1)) * f) - due : 0, back = k === n ? left : Math.min(left, Math.max(0, plan));
      left -= back; interest += due; const more = k === at ? Math.min(left, extra) : 0; if (more && mode === 'pay') f *= (left - more) / left; left -= more; rows.push([back, due, more, left]);
    }
    const sum = r => r[0] + r[1], start = rows[grace] || rows.at(-1); return { rows, interest, total: amount + interest, months: rows.length, grace: grace ? sum(rows[0]) : 0, first: sum(start), last: sum(rows.at(-1)), after: at && rows[at] ? sum(rows[at]) : 0 };
  }

  // 엑셀. 노란 칸을 고치면 달마다 표가 다시 계산된다. PMT와 거듭제곱은 우리 셈이 몰라서 값만 넣고 수식은 엑셀에 적는다
  function sheets(o, M) {
    const { S } = M, i = o.rate / 1200, N = o.months - (o.grace || 0), rows = Math.max(o.months, 360), last = rows + 3, a = M.make('계산', [30, 20, 50], { active: 'B4', tab: 'FF7A2E' }).band('대출 이자 계산', '노란 칸을 고치면 나머지는 저절로 계산돼요.'), b = M.make('달마다', [9, 16, 16, 16, 18, 18, 10], { freeze: 3 }).band('달마다 갚는 표', '낼 돈은 원금과 이자를 더한 돈이에요.');
    const list = [['넣는 값'], ['대출 금액', o.amount, S.won], ['연 이자율', o.rate, S.rate], ['기간 (개월)', o.months, S.count, `${rows}개월까지 바꿀 수 있어요`], ['거치 기간 (개월)', o.grace || 0, S.count, '이자만 내는 달'], ['갚는 방식', WAYS[o.way], S.pick, Object.values(WAYS).join(', ')], ['중간에 갚을 돈', o.extra || 0, S.won], ['몇 달째에 갚나요', o.extra ? o.at : 0, S.count, '그달 돈을 낸 뒤에 더 갚아요'], ['갚은 뒤', MODES[o.mode || 'pay'], S.pick, Object.values(MODES).join(', ')], ['결과'],
      ['원리금균등 한 달 금액', level(o.amount, i, N), S.out, '=PMT(이자율/12, 거치를 뺀 개월, -금액)'], ['체증식에서 달마다 늘어나는 돈', rise(o.amount, i, N), S.num, '첫 달은 이자만 내고 같은 금액씩 늘려요'], ['모두 낼 이자', `=SUM(달마다!D4:D${last})`, S.sum], ['모두 갚는 돈', '=B4+B15', S.out], ['다 갚는 데 걸리는 달', `=COUNTIFS(달마다!B4:B${last},">0")`, S.out]];
    list.forEach(([k, v, look, note], j) => { const r = j + 3; if (!look) { a.row(r, [[k, S.head], [null, S.head], [null, S.head]]); a.merges.push(`A${r}:C${r}`); } else a.row(r, [[k, look === S.sum ? S.bold : S.key], [v, look], [note?.[0] === '=' ? ' ' + note : note || null, S.note]]); a.tall[r] = 22; });
    a.native.B13 = 'IF(B5=0,B4/(B6-B7),PMT(B5/1200,B6-B7,-B4))'; const v = '(1/(1+B5/1200))', m = '(B6-B7)';
    a.native.B14 = `IF(${m}<2,0,IF(B5=0,B4*2/(${m}*(${m}-1)),B4*${v}^${m}*(1-${v})^2/(${v}^2*(1-${m}*${v}^(${m}-1)+(${m}-1)*${v}^${m}))))`;
    a.lists.push({ at: 'B8', from: `"${Object.values(WAYS).join(',')}"` }, { at: 'B11', from: `"${Object.values(MODES).join(',')}"` });
    b.row(3, ['달', '낼 돈', '원금', '이자', '중간에 갚은 돈', '남은 돈', '비율'].map(t => [t, S.head])); b.tall[3] = 24;
    for (let k = 1; k <= rows; k++) { const r = k + 3, prev = k > 1 ? `N(F${r - 1})` : '계산!$B$4', on = x => `=IF(OR(A${r}>계산!$B$6,${prev}=0),"",${x})`;
      const plan = `IF(A${r}<=계산!$B$7,0,IF(계산!$B$8="원리금균등",ROUND(계산!$B$13*G${r},0)-D${r},IF(계산!$B$8="원금균등",ROUND(계산!$B$4/(계산!$B$6-계산!$B$7)*G${r},0),IF(계산!$B$8="체증식",ROUND((계산!$B$4*계산!$B$5/1200+계산!$B$14*(A${r}-계산!$B$7-1))*G${r},0)-D${r},0))))`;
      b.row(r, [[k, S.no], [on(`C${r}+D${r}`), S.out], [on(`IF(A${r}=계산!$B$6,${prev},MIN(${prev},MAX(0,${plan})))`), S.out], [on(`ROUND(${prev}*계산!$B$5/1200,0)`), S.out], [on(`IF(A${r}=계산!$B$10,MIN(${prev}-C${r},계산!$B$9),0)`), S.out], [on(`${prev}-C${r}-E${r}`), S.out], [k > 1 ? `=IF(AND(계산!$B$11="낼 돈 줄이기",N(E${r - 1})>0),G${r - 1}*F${r - 1}/(F${r - 1}+E${r - 1}),G${r - 1})` : 1, { ...S.num, fmt: '0.0000', color: '667080' }]]); }
    return [a, b];
  }
  const api = { WAYS, MODES, level, rise, count, sheets }; if (node) module.exports = api; else root.Loan = api;
})(globalThis);
