(function (root) {
  const MIN_WAGE = { 2026: 10320, 2027: 10700 };
  // 주휴시간 = 주 소정근로시간 / 40 * 8 (15시간 이상일 때). 월 시간은 209시간 관례와 맞게 올림.
  function pay(wage, hours) {
    const holidayHours = hours >= 15 ? hours / 40 * 8 : 0;
    const monthHours = Math.ceil((hours + holidayHours) * 365 / 7 / 12);
    return {
      holidayHours,
      base: Math.round(wage * hours),
      holiday: Math.round(wage * holidayHours),
      week: Math.round(wage * (hours + holidayHours)),
      monthHours,
      month: Math.round(wage * monthHours)
    };
  }
  // 소득세 3%(2027년 1월 1일 이후 지급분은 2%), 지방소득세는 소득세의 10%. 각각 10원 미만 버림.
  function withholding(gross, percent = 3) {
    const income = Math.floor(gross * percent / 1000) * 10;
    const local = Math.floor(income / 100) * 10;
    return { income, local, total: income + local, net: gross - income - local };
  }
  // 받을 돈에서 거꾸로: net(금액)이 want 이상이 되는 가장 작은 금액. 10원 미만을 버려서 식 하나로 못 구한다
  function least(net, want, from = want) {
    let lo = from, hi = Math.max(from, want) * 2 + 1000;
    while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (net(mid) >= want) hi = mid; else lo = mid + 1; }
    for (let g = Math.max(from, lo - 60); g <= lo; g++) if (net(g) >= want) return g;
    return lo;
  }
  const grossFor = (want, percent = 3) => least(g => withholding(g, percent).net, want);
  // 기타소득. 경비로 빼 주는 비율(소득세법 시행령 제87조): 원고료·강연료·인세 60%, 순위를 겨루는 대회 상금 80%, 경품은 없음
  // 건마다 기타소득금액 5만 원 이하는 세금 없음(소득세법 제84조). 소득세 20% + 지방소득세
  const OTHER = { fee: 60, prize: 80, gift: 0 };
  function otherIncome(gross, kind = 'fee') {
    const expense = Math.floor(gross * OTHER[kind] / 100), taxable = gross - expense;
    const income = taxable <= 50000 ? 0 : Math.floor(taxable * 2 / 100) * 10;
    const local = Math.floor(income / 100) * 10;
    return { expense, taxable, income, local, total: income + local, net: gross - income - local };
  }
  const freeUpTo = kind => 50000 * 100 / (100 - OTHER[kind]);
  const otherFor = (want, kind = 'fee') => want <= freeUpTo(kind) ? want : least(g => otherIncome(g, kind).net, want, freeUpTo(kind) + 1);
  // 종합소득세 세율(소득세법 제55조): [과세표준이 이보다 크면, 그때까지의 세금, 비율]. settle.js와 같은지 test.js가 본다
  const RATE = [[10e8, 38406e4, 45], [5e8, 17406e4, 42], [3e8, 9406e4, 40], [15e7, 3706e4, 38], [88e6, 1536e4, 35], [5e7, 624e4, 24], [14e6, 84e4, 15], [0, 0, 6]];
  const levy = base => { const r = RATE.find(r => base > r[0]); return r ? Math.floor(r[1] + (base - r[0]) * r[2] / 100 + 1e-6) : 0; };
  // 단순경비율 %: [4천만 원까지, 넘는 돈]. 국세청고시 제2026-14호(2025년 귀속 경비율). 해마다 3월 말쯤 새로 나온다
  // 보험설계사·음료품배달원·방문판매원은 회사가 연말정산을 해 주는 때가 있어 뺐다
  const WORK = {
    940909: ['그 밖의 프리랜서', 64.1, 49.7], 940926: ['소프트웨어 개발', 64.4, 50.2], 940306: ['유튜버·1인 미디어', 64.1, 49.7], 940100: ['작가', 58.7, 42.2], 940200: ['화가·미술', 68, 55.2], 940301: ['작곡가', 49.7, 29.6],
    940302: ['배우', 29, 10.6], 940303: ['모델', 40.9, 17.3], 940304: ['가수', 13.5, 4.2], 940305: ['성악가', 61.6, 46.2], 940500: ['연예 보조', 70.9, 59.3], 940600: ['자문·지도·고문', 58.4, 41.8],
    940903: ['학원 강사', 61.7, 46.4], 940925: ['방과후 강사', 69.3, 57], 940920: ['학습지 방문 강사', 75, 65], 940921: ['교구 방문 강사', 75.6, 65.8], 940902: ['꽃꽂이·요리 강사', 81.8, 74.5], 940904: ['운동선수', 54.5, 36.3],
    940918: ['퀵서비스·배달', 79.4, 71.2], 940913: ['대리운전', 73.7, 63.2], 940919: ['이삿짐 운반', 74.2, 63.9], 940917: ['심부름', 71.5, 60.1], 940928: ['통학버스 기사', 72.4, 61.4], 940912: ['간병인', 80.2, 72.3],
    940916: ['행사 도우미', 69.8, 57.7], 940914: ['골프장 캐디', 74.3, 64], 940922: ['방문 점검', 75, 65], 940927: ['관광통역 안내', 64.1, 49.7], 940929: ['중고차 판매', 75, 65], 940923: ['대출 모집', 67.5, 54.5], 940924: ['카드 회원 모집', 71.3, 59.8]
  };
  const SIMPLE = { last: 36e6, now: 75e6 }; // 단순경비율을 쓸 수 있는 수입: 작년 3,600만 원 미만이고 그해 7,500만 원 미만(소득세법 시행령 제143조, 제208조)
  // 5월 종합소득세 어림. o = { income(떼기 전 1년 수입), code, family(나 포함), pension(낸 국민연금), percent(미리 뗀 소득세 %) }. 다른 소득이 없고 단순경비율로 신고할 때
  function may(o) {
    const [, low, high] = WORK[o.code], over = Math.max(0, o.income - 4e7), expense = Math.floor(((o.income - over) * low * 10 + over * high * 10) / 1000 + 1e-6);
    const profit = o.income - expense, base = Math.max(0, profit - 15e5 * o.family - (o.pension || 0));
    const tax = Math.floor(Math.max(0, levy(base) - 7e4) / 10) * 10, local = Math.floor(tax / 100) * 10, paid = withholding(o.income, o.percent).total;
    return { expense, profit, base, tax, local, paid, back: paid - tax - local };
  }
  // 판매가 = (원가 + 기타 비용) / (1 - 수수료율 - 마진율). 10원 단위로 올림. 못 구하면 null.
  function priceFor(cost, extra, fee, margin) {
    const left = 100 - fee - margin;
    return left <= 0 ? null : profitAt(Math.ceil((cost + extra) * 10 / left - 1e-9) * 10, cost, extra, fee);
  }
  function profitAt(price, cost, extra, fee) {
    const charge = Math.round(price * fee / 100), profit = price - charge - cost - extra;
    return { price, charge, profit, margin: Math.round(profit / price * 1000) / 10 };
  }
  // 크몽 공식 구간표
  function kmong(price) {
    const a = Math.min(price, 700000);
    const b = Math.min(Math.max(price - 700000, 0), 1300000);
    const c = Math.max(price - 2000000, 0);
    const service = Math.round((a * 164 + b * 94 + c * 44) / 1000);
    const payment = Math.round(price * 33 / 1000);
    const vat = Math.round((service + payment) / 10);
    const total = service + payment + vat;
    return { service, payment, vat, total, net: price - total };
  }
  const kmongFor = want => least(p => kmong(p).net, want);
  // 글자수. 줄바꿈은 1글자, 1바이트로 센다. 나이스: 한글 3바이트(2026 학교생활기록부 기재요령), 옛 방식(EUC-KR): 한글 2바이트
  function count(text) {
    const all = [...text.replace(/\r\n?/g, '\n')], line = all.filter(c => c === '\n').length;
    const wide = c => { const n = c.codePointAt(0); return n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4; };
    return {
      all: all.length, bare: all.filter(c => !/\s/.test(c)).length, line,
      words: text.split(/\s+/).filter(Boolean).length,
      neis: all.reduce((a, c) => a + wide(c), 0),
      euc: all.reduce((a, c) => a + (c.codePointAt(0) < 0x80 ? 1 : 2), 0)
    };
  }
  const api = { count, MIN_WAGE, pay, withholding, grossFor, OTHER, otherIncome, otherFor, freeUpTo, levy, WORK, SIMPLE, may, priceFor, profitAt, kmong, kmongFor };
  if (typeof module !== 'undefined') module.exports = api; else root.Calc = api;
})(globalThis);
