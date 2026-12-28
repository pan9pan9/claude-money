// 퇴직금 셈. 근거: 근로자퇴직급여 보장법 제4조·제8조, 근로기준법 제2조, 소득세법 제48조·제55조. 날짜는 1970-01-01부터 센 날 수(정수)
(root => {
  const node = typeof module === 'object', DAY = 864e5, day = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY), parts = n => { const t = new Date(n * DAY); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
  const iso = n => parts(n).map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join('-'), say = n => { const [y, m, d] = parts(n); return `${y}년 ${m}월 ${d}일`; };
  const date = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null; const n = day(+m[1], +m[2], +m[3]); return iso(n) === s ? n : null; };
  // k년 뒤 같은 날. 2월 29일에 들어왔으면 평년에는 3월 1일
  const years = (n, k) => { const [y, m, d] = parts(n); return day(y + k, m, d); };
  // 퇴직일(마지막으로 일한 다음 날) 앞의 석 달. 석 달 전 달에 같은 날이 없으면 그달 마지막 날, 2월이면 3월 1일부터(고용노동부 계산기와 같음)
  function from(quit) { const [y, m, d] = parts(quit), end = day(y, m - 2, 0), same = day(y, m - 3, d); return same <= end ? same : parts(end)[1] === 2 ? end + 1 : end; }
  // 석 달을 달마다 나눈다. 셋 또는 네 토막
  function spans(quit) { const out = []; let a = from(quit); while (a < quit) { const [y, m] = parts(a), next = Math.min(day(y, m + 1, 1), quit), whole = day(y, m + 1, 1) - day(y, m, 1); out.push({ from: a, to: next - 1, days: next - a, whole }); a = next; } return out; }
  const HOURS = 209, cent = x => Math.ceil(Math.round(x * 1e6) / 1e4) / 100;

  // 근속연수공제, 환산급여공제, 기본세율. [여기까지, 이 구간 비율, 앞 구간까지의 금액, 구간 시작]
  const served = n => n <= 5 ? 1e6 * n : n <= 10 ? 5e6 + 2e6 * (n - 5) : n <= 20 ? 15e6 + 25e5 * (n - 10) : 40e6 + 3e6 * (n - 20);
  const eased = x => x <= 8e6 ? x : x <= 7e7 ? 8e6 + (x - 8e6) * .6 : x <= 1e8 ? 452e5 + (x - 7e7) * .55 : x <= 3e8 ? 617e5 + (x - 1e8) * .45 : 1517e5 + (x - 3e8) * .35;
  const RATES = [[0, .06, 0], [14e6, .15, 84e4], [5e7, .24, 624e4], [88e6, .35, 1536e4], [15e7, .38, 3706e4], [3e8, .4, 9406e4], [5e8, .42, 17406e4], [1e9, .45, 38406e4]];
  const basic = x => { const [a, r, b] = RATES.findLast(k => x >= k[0]) || RATES[0]; return b + (x - a) * r; };
  // 근속연수. 1년이 안 되는 끝은 1년으로 친다
  function worked(hire, quit) { let n = 0; while (years(hire, n + 1) <= quit) n++; return years(hire, n) < quit ? n + 1 : n; }
  const near = x => Math.floor(Math.round(x * 1e4) / 1e4), ten = x => Math.floor(x / 10) * 10;
  function tax(pay, n) {
    const less = Math.min(pay, served(n)), turned = near((pay - less) / n * 12), ease = near(eased(turned)), base = turned - ease, year = near(basic(base)), raw = near(year / 12 * n), income = raw < 1000 ? 0 : ten(raw), local = ten(income / 10);
    return { years: n, less, turned, ease, base, year, raw, income, local, all: income + local, net: pay - income - local };
  }
  /* o: hire 입사일, last 마지막으로 일한 날, wage 월급, extra 그중 일한 만큼 더 받은 돈, bonus 한 해 상여금, leave 최근 1년 연차수당, got 석 달 동안 받은 돈(달마다 넣었을 때) */
  function count(o) {
    const quit = o.last + 1, days = quit - o.hire, start = from(quit), span = quit - start, three = o.got ?? o.wage * 3, added = (o.bonus || 0) / 4 + (o.leave || 0) / 4;
    const mean = cent((three + added) / span), plain = cent(Math.max(0, o.wage - (o.extra || 0)) / HOURS * 8), use = Math.max(mean, plain), full = years(o.hire, 1), pay = Math.round(use * 30 * days / 365);
    return { quit, days, start, span, three, added, mean, plain, use, by: plain > mean ? 'plain' : 'mean', full, enough: quit >= full, pay, tax: tax(pay, worked(o.hire, quit)) };
  }

  // 엑셀. 노란 칸(날짜, 월급)을 고치면 세금까지 다시 계산된다
  function sheets(o, M) {
    const { S } = M, r = count(o), s = M.make('퇴직금', [30, 20, 46], { active: 'B4', tab: 'FF7A2E' }).band('퇴직금 계산', '노란 칸을 고치면 나머지는 저절로 계산돼요.');
    const list = [['넣는 값'], ['입사일', o.hire + 25569, S.date], ['마지막으로 일한 날', o.last + 25569, S.date], ['퇴사 전 석 달 동안 받은 돈', r.three, S.won, '세금을 떼기 전 금액. 월급이 같았으면 월급 × 3'], ['한 달 통상임금', Math.max(0, o.wage - (o.extra || 0)), S.won, '다달이 정해진 월급. 연장·야간·휴일수당은 빼요'], ['한 해 상여금', o.bonus || 0, S.won], ['최근 1년에 받은 연차수당', o.leave || 0, S.won],
      ['하루 평균임금'], ['퇴직일', '=B5+1', S.day, '마지막으로 일한 다음 날'], ['일한 날', '=B11-B4', S.out, '1년 이상 일해야 받아요'], ['석 달의 날 수', '=B11-B14', S.out], ['석 달이 시작하는 날', `=IF(DAY(DATE(YEAR(B11),MONTH(B11)-3,DAY(B11)))=DAY(B11),DATE(YEAR(B11),MONTH(B11)-3,DAY(B11)),IF(MONTH(B11)=5,DATE(YEAR(B11),3,1),DATE(YEAR(B11),MONTH(B11)-2,0)))`, S.day],
      ['하루 평균임금', '=-INT(-ROUND((B6+B8*3/12+B9*3/12)/B13*100,4))/100', S.num, '(석 달 임금 + 상여금과 연차수당의 3/12) ÷ 날 수'], ['하루 통상임금', '=-INT(-ROUND(B7/209*8*100,4))/100', S.num, '한 달 통상임금 ÷ 209시간 × 8시간'], ['퇴직금 (세금 떼기 전)', `=IF(B11<DATE(YEAR(B4)+1,MONTH(B4),DAY(B4)),0,ROUND(MAX(B15,B16)*30*B12/365,0))`, S.sum, '둘 중 큰 것 × 30일 × 일한 날 ÷ 365'],
      ['퇴직소득세'], ['근속연수', `=YEAR(B11)-YEAR(B4)+IF(DATE(YEAR(B11),MONTH(B4),DAY(B4))<B11,1,0)`, S.out, '1년이 안 되는 끝은 1년으로 쳐요'], ['근속연수공제', '=MIN(B17,MAX(1000000*B19,2000000*B19-5000000,2500000*B19-10000000,3000000*B19-20000000))', S.out], ['환산급여', '=INT(ROUND((B17-B20)/B19*12,4))', S.out, '(퇴직금 − 공제) ÷ 근속연수 × 12'],
      ['환산급여공제', '=INT(ROUND(MIN(B21,8000000+(B21-8000000)*0.6,45200000+(B21-70000000)*0.55,61700000+(B21-100000000)*0.45,151700000+(B21-300000000)*0.35),4))', S.out], ['과세표준', '=B21-B22', S.out], ['한 해로 본 세금', `=INT(ROUND(MAX(${RATES.map(([a, x, b]) => `${b}+(B23-${a})*${x}`).join(',')}),4))`, S.out, '소득세 기본세율 6~45%'],
      ['퇴직소득세', '=IF(INT(ROUND(B24/12*B19,4))<1000,0,ROUNDDOWN(INT(ROUND(B24/12*B19,4)),-1))', S.out, '한 해로 본 세금 ÷ 12 × 근속연수'], ['지방소득세', '=ROUNDDOWN(B25/10,-1)', S.out, '퇴직소득세의 10%'], ['세금을 뺀 퇴직금', '=B17-B25-B26', S.sum]];
    list.forEach(([k, v, look, note], i) => { const at = i + 3; if (look === undefined) { s.row(at, [[k, S.head], [null, S.head], [null, S.head]]); s.merges.push(`A${at}:C${at}`); } else s.row(at, [[k, look === S.sum ? S.bold : S.key], [v, look], [note || null, S.note]]); s.tall[at] = 22; });
    return [s];
  }
  const api = { day, parts, iso, say, date, years, from, spans, worked, served, eased, basic, tax, count, sheets }; if (node) module.exports = api; else root.Severance = api;
})(globalThis);
