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
  // 원고료·강연료 등: 필요경비 60%, 건별 기타소득금액 5만 원 이하는 세금 없음, 소득세 20% + 지방소득세
  function otherIncome(gross) {
    const expense = Math.floor(gross * 6 / 10), taxable = gross - expense;
    const income = gross <= 125000 ? 0 : Math.floor(taxable * 2 / 100) * 10;
    const local = Math.floor(income / 100) * 10;
    return { expense, taxable, income, local, total: income + local, net: gross - income - local };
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
  const api = { count, MIN_WAGE, pay, withholding, otherIncome, priceFor, profitAt, kmong };
  if (typeof module !== 'undefined') module.exports = api; else root.Calc = api;
})(globalThis);
