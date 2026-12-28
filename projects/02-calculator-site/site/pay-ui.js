// 프리랜서, 기타소득, 크몽 계산기 화면. 셈은 calc.js. $, won, row, rows, main, warn, bad, num, tidy는 build.js의 공통 스크립트에 있다
const PayUI = (() => {
  const show = () => { const md = $('md').value; document.querySelectorAll('[data-md]').forEach(e => { e.hidden = !e.dataset.md.split(' ').includes(md); }); $('peek').textContent = ''; return md; };
  const answer = (label, value, rest) => { $('peek').innerHTML = `${label} <strong>${value}</strong>`; $('r').innerHTML = main(label, value) + rest; }, list = l => rows(l.filter(Boolean).map(([a, b]) => row(a, b)).join(''));
  const round = (n, by) => Math.ceil(n / by) * by;

  // 여러 건 더하기. 첫 칸은 #g, 나머지는 #sums 안에 생긴다. 하나라도 못 읽으면 null
  let last = 0;
  function more() {
    $('add').addEventListener('click', () => {
      if ($('sums').children.length >= 49) return; const li = document.createElement('li'), id = 'g' + ++last;
      li.innerHTML = `<span class="unit"><input class="ds-input ds-input--large" id="${id}" type="text" inputmode="numeric" autocomplete="off" placeholder="0" data-money data-min="1" data-max="10000000000" aria-label="더할 금액"><span>원</span></span><button type="button" class="ds-button ds-button--ghost" aria-label="이 금액 지우기">${PayUI.CLOSE}</button>`;
      li.querySelector('button').addEventListener('click', () => { li.remove(); run(); }); $('sums').append(li); $(id).focus(); run();
    });
  }
  const sums = () => { const l = [num('g'), ...[...$('sums').querySelectorAll('input')].filter(e => e.value).map(e => num(e.id))]; return l.includes(null) ? null : l; }, add = (l, k) => l.reduce((a, x) => a + x[k], 0);

  function freelancer() {
    const md = show(), pct = $('ex').checked ? 3 : Number($('t').value), rate = pct === 3 ? '3.3%' : '2.2%', kept = md !== 'may' && $('ex').checked && $('t').value === '2' ? warn('2027년에도 3.3%를 떼는 일로 계산했어요.') : '';
    if (md === 'may') return may();
    if (md === 'gross') {
      const want = num('want'); if (want === null) return bad('통장에 들어올 돈을 1원 이상으로 넣어 주세요.'); const g = Calc.grossFor(want, pct), t = Calc.withholding(g, pct), up = round(g, 10000), u = Calc.withholding(up, pct);
      return answer('계약할 금액', won(g), list([[`떼는 돈 ${rate}`, won(t.total)], ['입금되는 금액', won(t.net)]]) + (up > g ? `<p class="pay-title">만 원 단위로 올려서 부르면</p>` + list([['계약 금액', won(up)], ['입금되는 금액', won(u.net)]]) : '') + kept);
    }
    const l = sums(); if (!l) return bad('계약 금액을 1원 이상의 정수로 넣어 주세요.'); const all = p => l.map(g => Calc.withholding(g, p)), a = all(pct), other = add(all(2), 'net'), net = add(a, 'net'), many = l.length > 1;
    answer(many ? `${l.length}건 모두 입금되는 금액` : '입금되는 금액', won(net), list([many && ['계약 금액 합계', won(l.reduce((x, y) => x + y, 0))], [`소득세 ${pct}%`, won(add(a, 'income'))], [`지방소득세 0.${pct}%`, won(add(a, 'local'))], ['떼는 금액', won(add(a, 'total'))], pct === 3 && !$('ex').checked && ['2027년에 받으면', won(other)]]) + kept);
  }
  function may() {
    const y = Number($('yr').value), income = num('year'), pension = num('np'), work = Calc.WORK[$('code').value]; $('last-say').textContent = `${y - 1}년에 3,600만 원 이상 벌었어요`;
    if (income === null) return bad('1년 동안 받은 돈을 1원 이상으로 넣어 주세요.'); if (pension === null) return bad('낸 국민연금을 0원 이상으로 넣어 주세요.');
    if ($('last').checked || income >= Calc.SIMPLE.now) return bad(`${$('last').checked ? `${y - 1}년 수입이 3,600만 원 이상이면` : '1년 수입이 7,500만 원 이상이면'} 단순경비율을 쓸 수 없어요. 장부를 쓰거나 기준경비율로 신고해야 해서 여기서는 계산하지 않아요.`);
    const a = Calc.may({ income, code: $('code').value, family: Number($('kin').value), pension, percent: y >= 2027 ? 2 : 3 }), get = a.back >= 0;
    answer(`${y + 1}년 5월에 ${get ? '돌려받을 돈' : '더 낼 돈'} (어림)`, won(Math.abs(a.back)), list([['미리 뗀 세금 ' + (y >= 2027 ? '2.2%' : '3.3%'), won(a.paid)], ['실제 세금', won(a.tax + a.local)]]) + `<p class="pay-title">실제 세금은 이렇게 나왔어요</p>` + list([['1년 수입', won(income)], [`경비 ${work[1]}%${income > 4e7 ? ` (4,000만 원 넘는 돈은 ${work[2]}%)` : ''}`, '−' + won(a.expense)], ['가족과 국민연금 공제', '−' + won(15e5 * Number($('kin').value) + pension)], ['세율을 곱하는 돈', won(a.base)], ['표준세액공제', '−70,000원']]));
  }

  const KIND = { fee: ['원고료·강연료', '8.8%'], prize: ['대회 상금', '4.4%'], gift: ['경품', '22%'] };
  function other() {
    const md = show(), kind = $('kind').value, free = Calc.freeUpTo(kind), low = Calc.OTHER[kind];
    if (md === 'gross') { const want = num('want'); if (want === null) return bad('통장에 들어올 돈을 1원 이상으로 넣어 주세요.'); const g = Calc.otherFor(want, kind), t = Calc.otherIncome(g, kind); const up = round(g, 10000); return answer('계약할 금액', won(g), list([['떼는 금액', won(t.total)], ['실제로 받는 금액', won(t.net)]]) + (t.total && up > g ? `<p class="pay-title">만 원 단위로 올려서 부르면</p>` + list([['계약 금액', won(up)], ['실제로 받는 금액', won(Calc.otherIncome(up, kind).net)]]) : '') + (t.total ? '' : warn(`한 건에 ${won(free)} 이하라 떼는 세금이 없어요.`))); }
    const l = sums(); if (!l) return bad('받는 금액을 1원 이상의 정수로 넣어 주세요.'); const a = l.map(g => Calc.otherIncome(g, kind)), taxed = a.filter(t => t.total), many = l.length > 1, total = add(a, 'total'), sum = add(taxed, 'taxable');
    // 이것만 벌었을 때 5월에 합쳐 신고하면: 본인 기본공제 150만 원, 표준세액공제 7만 원
    const due = Math.floor(Math.max(0, Calc.levy(Math.max(0, sum - 15e5)) - 7e4) / 10) * 10, back = total - due - Math.floor(due / 100) * 10;
    answer(many ? `${l.length}건 모두 받는 금액` : '실제로 받는 금액', won(add(a, 'net')), list([many && ['받기로 한 금액 합계', won(l.reduce((x, y) => x + y, 0))], [`경비로 빼는 금액 (${low}%)`, won(add(a, 'expense'))], ['기타소득금액', won(add(a, 'taxable'))], ['소득세 20%', won(add(a, 'income'))], ['지방소득세', won(add(a, 'local'))], ['떼는 금액', won(total)]])
      + (total && back > 0 ? `<p class="pay-title">올해 번 돈이 이것뿐이라면</p>` + list([['5월에 신고해서 돌려받을 돈', won(back)]]) : '')
      + (taxed.length < a.length ? warn(many ? `${a.length - taxed.length}건은 ${won(free)} 이하라 떼는 세금이 없어요.` : `한 건에 ${won(free)} 이하라 떼는 세금이 없어요.`) : '') + (sum > 3e6 ? warn('기타소득금액이 한 해 300만 원을 넘으면 5월에 종합소득세 신고를 꼭 해야 해요.') : ''));
  }

  const cut = k => (Math.round(k.total / (k.net + k.total) * 1000) / 10) + '%';
  function kmong() {
    const md = show(), hour = num('hr'), cost = num('co') || 0, hourly = net => hour ? won(Math.round((net - cost) / hour)) : '';
    if (md === 'three') {
      const l = [['스탠다드', 'p1'], ['디럭스', 'p2'], ['프리미엄', 'p3']].map(([n, id]) => [n, num(id)]).filter(x => x[1]); if (!l.length) return bad('패키지 금액을 1원 이상으로 넣어 주세요.'); const ks = l.map(x => Calc.kmong(x[1])), top = ks.at(-1);
      return answer(`${l.at(-1)[0]} 수익금`, won(top.net), `<div class="pay-box"><table class="pay-list"><thead><tr><th scope="col">패키지</th><th scope="col">떼는 돈</th><th scope="col">수익금</th></tr></thead><tbody>${l.map(([n], i) => `<tr><th scope="row">${n}</th><td>${won(ks[i].total)}</td><td><strong>${won(ks[i].net)}</strong></td></tr>`).join('')}</tbody></table></div>`);
    }
    const back = md === 'sell', v = num(back ? 'want' : 'p'); if (v === null) return bad(`${back ? '남기고 싶은 돈' : '판매 금액'}을 1원 이상의 정수로 넣어 주세요.`);
    const price = back ? Calc.kmongFor(v + cost) : v, k = Calc.kmong(price), up = round(price, 1000), u = Calc.kmong(up), net = k.net - cost;
    answer(back ? '팔아야 할 금액' : cost ? '비용까지 빼고 남는 돈' : '남는 수익금', won(back ? price : net), list([back && ['남는 수익금', won(k.net)], ['서비스 이용료', won(k.service)], ['결제망 이용료', won(k.payment)], ['부가세', won(k.vat)], ['떼는 금액', `${won(k.total)} (${cut(k)})`], cost && !back && ['크몽 수익금', won(k.net)], cost && ['들어가는 돈', won(cost)], hour && ['한 시간에', hourly(k.net)]])
      + (back && up > price ? `<p class="pay-title">천 원 단위로 올리면</p>` + list([['판매 금액', won(up)], [cost ? '비용까지 빼고 남는 돈' : '남는 수익금', won(u.net - cost)]]) : '') + (net < 0 && !back ? warn('들어가는 돈이 수익금보다 많아요.') : ''));
  }
  return { more, freelancer, other, kmong };
})();
