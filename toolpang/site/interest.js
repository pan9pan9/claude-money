// 예금, 적금, 복리 투자 셈. 넣는 돈은 달마다 처음에 넣는다고 본다. 세금은 소득세법 제129조, 조세특례제한법 제88조의2·제89조의3
(root => {
  const node = typeof module === 'object';
  // [이름, 소득세율, 지방소득세(소득세의 비율), 농어촌특별세율]. 저율과세는 덜 낸 소득세의 10%를 농어촌특별세로 낸다
  const TAXES = { normal: ['일반 15.4%', .14, .1, 0], low: ['조합 1.4%', 0, 0, .014], low27: ['조합 9.5%', .09, 0, .005], low26: ['조합 5.9%', .05, 0, .009], free: ['세금 없음', 0, 0, 0] };
  const GROWS = { simple: '단리', month: '월복리', year: '연복리' }, near = x => Math.floor(Math.round(x * 1e4) / 1e4), ten = x => Math.floor(Math.round(x * 1e4) / 1e5) * 10;
  // 한 달 이자율. 연복리는 열두 달이 지나면 꼭 연 이자율이 되게 나눈다
  const step = (rate, grow) => grow === 'year' ? Math.pow(1 + rate / 100, 1 / 12) - 1 : rate / 1200;
  function tax(gain, kind) { const [, a, b, c] = TAXES[kind], income = ten(gain * a), local = b ? ten(income * b) : ten(gain * c); return { income, local, all: income + local }; }
  /* o: first 처음 넣는 돈, monthly 달마다 넣는 돈, rate 연 이자율(%), months, grow, tax. points는 달마다 [넣은 돈, 이자] */
  function count(o) {
    const { first = 0, monthly = 0, months, grow, rate } = o, s = step(rate, grow), points = []; let paid = first, gain = 0;
    for (let k = 1; k <= months; k++) { paid += monthly; gain += (grow === 'simple' ? paid : paid + gain) * s; points.push([paid, gain]); }
    const whole = near(gain), t = tax(whole, o.tax); return { paid, gain: whole, tax: t, net: paid + whole - t.all, points };
  }
  // 목표를 채우는 가장 작은 금액. key는 'first' 또는 'monthly'
  function need(goal, o, key) {
    const base = count({ ...o, [key]: 0 }).net; if (base >= goal) return 0;
    const BIG = 1e8, slope = (count({ ...o, [key]: BIG }).net - base) / BIG; let x = Math.max(0, Math.floor((goal - base) / slope) - 60); while (count({ ...o, [key]: x }).net < goal) x++; return x;
  }
  // 그래프와 표의 칸. 두 해까지는 달마다, 넘으면 해마다
  function marks(months) { if (months <= 24) return Array.from({ length: months }, (_, i) => i + 1); const out = []; for (let m = 12; m < months; m += 12) out.push(m); return [...out, months]; }
  const span = m => m % 12 ? (m > 12 ? Math.floor(m / 12) + '년 ' : '') + m % 12 + '개월' : m / 12 + '년';

  // 엑셀. 노란 칸을 고치면 달마다 표와 세금이 다시 계산된다. 연복리의 한 달 이자율은 우리 셈이 거듭제곱을 몰라 엑셀에만 수식으로 적는다
  function sheets(o, M) {
    const { S } = M, rows = Math.max(o.months, 120), last = rows + 3, a = M.make('계산', [28, 20, 48], { active: 'B4', tab: 'FF7A2E' }).band('이자 계산', '노란 칸을 고치면 나머지는 저절로 계산돼요.'), b = M.make('달마다', [10, 18, 18, 20], { freeze: 3 }).band('달마다 불어나는 돈', '이자는 세금을 떼기 전이에요.');
    const T = Object.values(TAXES), pickTax = i => T.slice(0, 4).reduceRight((x, t) => `IF(B9="${t[0]}",${t[i]},${x})`, '0');
    const list = [['넣는 값'], ['처음 넣는 돈', o.first || 0, S.won], ['달마다 넣는 돈', o.monthly || 0, S.won, '달마다 처음에 넣어요'], ['연 이자율', o.rate, S.rate], ['기간 (개월)', o.months, S.count, `${rows}개월까지 바꿀 수 있어요`], ['이자 방식', GROWS[o.grow], S.pick, '단리, 월복리, 연복리'], ['세금', TAXES[o.tax][0], S.pick, T.map(x => x[0]).join(', ')], ['결과'],
      ['한 달 이자율 (%)', step(o.rate, o.grow) * 100, { ...S.num, fmt: '0.000000' }], ['넣은 돈', '=B4+B5*B7', S.out], ['이자 (세금 떼기 전)', `=INT(ROUND(SUM(달마다!C4:C${last}),4))`, S.out], ['이자소득세', `=ROUNDDOWN(ROUND(B13*${pickTax(1)},4),-1)`, S.out], ['지방소득세·농어촌특별세', `=ROUNDDOWN(ROUND(IF(B9="${T[0][0]}",B14*0.1,B13*${pickTax(3)}),4),-1)`, S.out], ['받는 돈', '=B12+B13-B14-B15', S.sum]];
    list.forEach(([k, v, look, note], i) => { const r = i + 3; if (!look) { s3(a, r, k); } else a.row(r, [[k, look === S.sum ? S.bold : S.key], [v, look], [note || null, S.note]]); a.tall[r] = 22; });
    function s3(s, r, k) { s.row(r, [[k, S.head], [null, S.head], [null, S.head]]); s.merges.push(`A${r}:C${r}`); }
    a.native.B11 = 'IF(B8="연복리",(1+B6/100)^(1/12)-1,B6/1200)*100'; a.lists.push({ at: 'B8', from: `"${Object.values(GROWS).join(',')}"` }, { at: 'B9', from: `"${T.map(x => x[0]).join(',')}"` });
    b.row(3, ['달', '넣은 돈 (모두)', '이 달 이자', '모두 더한 돈'].map(t => [t, S.head])); b.tall[3] = 24;
    for (let k = 1; k <= rows; k++) { const r = k + 3, on = x => `=IF(A${r}>계산!$B$7,"",${x})`, prev = k > 1 ? `D${r - 1}` : `계산!$B$4`;
      b.row(r, [[k, S.no], [on(`계산!$B$4+계산!$B$5*A${r}`), S.out], [on(`IF(계산!$B$8="단리",B${r},${prev}+계산!$B$5)*계산!$B$11/100`), S.out], [on(`${prev}+계산!$B$5+C${r}`), S.out]]); }
    return [a, b];
  }
  const api = { TAXES, GROWS, step, tax, count, need, marks, span, sheets }; if (node) module.exports = api; else root.Interest = api;
})(globalThis);
