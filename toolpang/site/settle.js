// 연말정산(2026년 귀속). 소득세법(법률 제21548호)과 조세특례제한법(2026. 9. 18. 시행) 조문의 숫자를 쓴다. 금액은 모두 원
(root => {
  const Pay = typeof module === 'object' ? require('./salary.js') : root.Salary;
  const M = 10000, up = n => Math.max(0, n), cut = n => Math.floor(n / 10 + 1e-7) * 10;
  const pct = (n, p) => n * p / 100;
  const whole = n => Math.floor(n + 1e-6); // 1원 미만 버림. 소수 오차로 1원이 모자라지 않게 아주 조금 더한다

  // 근로소득공제(소득세법 제47조)
  function earned(w) {
    const d = w <= 500 * M ? pct(w, 70) : w <= 1500 * M ? 350 * M + pct(w - 500 * M, 40) : w <= 4500 * M ? 750 * M + pct(w - 1500 * M, 15) : w <= 1e8 ? 1200 * M + pct(w - 4500 * M, 5) : 1475 * M + pct(w - 1e8, 2);
    return whole(Math.min(d, 2000 * M, w));
  }
  // 세율(제55조): [과세표준이 이보다 크면, 그때까지의 세금, 비율]
  const RATE = [[10e8, 38406 * M, 45], [5e8, 17406 * M, 42], [3e8, 9406 * M, 40], [15000 * M, 3706 * M, 38], [8800 * M, 1536 * M, 35], [5000 * M, 624 * M, 24], [1400 * M, 84 * M, 15], [0, 0, 6]];
  function levy(base) { const r = RATE.find(r => base > r[0]); return r ? whole(r[1] + pct(base - r[0], r[2])) : 0; }
  // 근로소득세액공제(제59조)
  function earnedCredit(tax, w) {
    const c = tax <= 130 * M ? pct(tax, 55) : 715000 + pct(tax - 130 * M, 30);
    const cap = w <= 3300 * M ? 74 * M : w <= 7000 * M ? Math.max(66 * M, 74 * M - (w - 3300 * M) * 8 / 1000) : w <= 12000 * M ? Math.max(50 * M, 66 * M - (w - 7000 * M) / 2) : Math.max(20 * M, 50 * M - (w - 12000 * M) / 2);
    return whole(Math.min(c, cap));
  }
  // 신용카드 등(조세특례제한법 제126조의2). c = { credit, debit, culture, market, transit }, kids = 20세 이하 자녀 수
  function card(w, c, kids) {
    const rich = w > 7000 * M, culture = rich ? 0 : c.culture, credit = c.credit + (rich ? c.culture : 0), forty = c.market + c.transit;
    const least = w / 4, all = credit + c.debit + culture + forty, k = Math.min(2, kids);
    const cap = (rich ? [250, 275, 300] : [300, 350, 400])[k] * M, more = Math.min((rich ? 200 : 300) * M, pct(forty, 40) + pct(culture, 30));
    if (all <= least) return { least, all, cap, raw: 0, amount: 0, extra: 0 };
    const mid = c.debit + culture;
    const minus = least <= credit ? pct(least, 15) : least <= credit + mid ? pct(credit, 15) + pct(least - credit, 30) : pct(credit, 15) + pct(mid, 30) + pct(least - credit - mid, 40);
    const raw = pct(forty, 40) + pct(mid, 30) + pct(credit, 15) - minus, extra = Math.min(up(raw - cap), more);
    return { least, all, cap, raw, extra, amount: whole(Math.min(raw, cap) + extra) };
  }
  // 의료비(제59조의4 제2항). own = 나·65세 이상·6세 이하·장애인, family = 그 밖의 가족, baby = 난임 시술
  function medical(w, own, family, baby) {
    const least = pct(w, 3), a = Math.min(up(family - least), 700 * M), s = up(least - family), b = up(own - s), c = up(baby - up(s - own));
    return whole(pct(a + b, 15) + pct(c, 30));
  }
  // 교육비(제3항). kids = [{ kind: 'school' | 'college', amount }]
  const teach = (me, kids) => whole(pct(me + kids.reduce((t, k) => t + Math.min(k.amount, (k.kind === 'college' ? 900 : 300) * M), 0), 15));
  // 기부금(제4항): 한도는 종교단체가 있으면 소득의 10% + (소득의 20%와 종교 외 기부금 중 적은 금액), 없으면 30%. income은 근로소득금액에서 정치자금과 고향사랑 기부금을 뺀 금액
  function gift(income, church, other) {
    const d = Math.min(church + other, church ? pct(income, 10) + Math.min(pct(income, 20), other) : pct(income, 30));
    return whole(pct(d, 15) + pct(up(d - 1000 * M), 15));
  }
  // 고향사랑 기부금(조세특례제한법 제58조)
  const home = g => whole(Math.min(g, 10 * M) * 100 / 110 + pct(Math.min(up(g - 10 * M), 10 * M), 40) + pct(up(Math.min(g, 2000 * M) - 20 * M), 15));
  // 정치자금 기부금(조세특례제한법 제76조). 표준세액공제와 함께 받는다
  const vote = g => whole(Math.min(g, 10 * M) * 100 / 110 + pct(up(g - 10 * M), 15) + pct(up(g - 3010 * M), 10));
  const kidsCredit = n => n < 1 ? 0 : n === 1 ? 25 * M : 55 * M + (n - 2) * 40 * M;
  const pensionCredit = (w, save, irp) => whole(pct(Math.min(Math.min(save, 600 * M) + irp, 900 * M), w <= 5500 * M ? 15 : 12));
  const rentCredit = (w, rent) => w > 8000 * M ? 0 : whole(pct(Math.min(rent, 1000 * M), w <= 5500 * M ? 17 : 15));

  // 2026년에 월급 받은 달 수. 없거나 이상하면 12
  const span = n => n >= 1 ? Math.min(12, Math.floor(n)) : 12;
  // 2026년에 뗀 4대보험. 국민연금 기준소득월액 상한이 7월에 637만 원에서 659만 원으로, 하한이 40만 원에서 41만 원으로 올랐다. 열두 달이 안 되면 12월까지 다닌 것으로 본다
  function insured(w, months) {
    const n = span(months), late = Math.min(6, n), month = whole(w / n); if (!month) return { pension: 0, health: 0 };
    const R = Pay.RATES[2026], half = (k, lo, hi) => k * cut(whole(Math.min(hi, Math.max(lo, month)) / 1000) * 1000 * R.pension / 10000), p = Pay.pay({ month, year: 2026 });
    return { pension: half(n - late, 400000, 6370000) + half(late, 410000, 6590000), health: n * (p.health + p.care + p.job) };
  }
  const ZERO = { wage: 0, spouse: 0, older: 0, younger: 0, sixty: 0, seventy: 0, disabled: 0, lone: '', born: 0, wed: 0, credit: 0, debit: 0, culture: 0, market: 0, transit: 0, rent: 0, saving: 0, lease: 0, mortgage: 0, limit: 2000 * M, annuity: 0, irp: 0, insurance: 0, own: 0, family: 0, baby: 0, me: 0, school: [], church: 0, other: 0, politics: 0, hometown: 0, small: 0, pension: null, health: null, paid: null, months: 12 };
  // older = 2006~2016년생 자녀, younger = 2017년 뒤에 태어난 자녀, small = 중소기업 감면율(90·70)
  // 한부모(제51조 제1항 제6호)와 부녀자(제3호). 부녀자는 남편 소득과 상관없이 받을 수 있어서 가족 칸만 보고 빼지 않고 조건을 알린다
  function alone(o, income) {
    if (o.lone === 'parent') return o.spouse ? { won: 0, why: '배우자가 있으면 한부모 공제를 받을 수 없어서 0원이에요.' } : o.older + o.younger ? { won: 100 * M, why: '배우자 없이 자녀를 키우면 소득에서 100만 원을 빼요.' } : { won: 0, why: '위에서 자녀를 넣어야 공제돼요. 지금은 0원이에요.' };
    if (o.lone === 'woman') return income > 3000 * M ? { won: 0, why: '소득금액이 3,000만 원(월급만 받으면 총급여 약 4,147만 원)을 넘어서 0원이에요.' } : { won: 50 * M, why: '소득에서 50만 원을 빼요. 남편이 있거나, 남편이 없으면 부양가족이 있는 세대주일 때만 고르세요.' };
    return { won: 0, why: '' };
  }
  function settle(input) {
    const o = { ...ZERO, ...input }, w = o.wage, n = span(o.months), auto = insured(w, n), pension = o.pension ?? auto.pension, health = o.health ?? auto.health;
    const minus = earned(w), income = w - minus, kids = o.older + o.younger, heads = 1 + o.spouse + kids + o.sixty + o.seventy;
    const lone = alone(o, income).won;
    const people = heads * 150 * M + o.seventy * 100 * M + o.disabled * 200 * M + lone;
    const used = card(w, o, kids), saving = w <= 7000 * M ? pct(Math.min(o.saving, 300 * M), 40) : 0;
    const jobTax = tax => Math.min(200 * M, whole(pct(tax, o.small)));
    // full: 보험료·집·의료비 등을 신청한 경우. 아니면 표준세액공제 13만 원(제59조의4 제9항)
    const work = full => {
      const lease = full ? up(Math.min(pct(o.lease, 40), 400 * M - saving)) : 0, debt = full ? Math.min(o.mortgage, up(o.limit - lease - saving)) : 0;
      const house = whole(saving + lease + debt), sum = house + used.amount, many = Math.min(sum, 2500 * M); // 종합한도(조세특례제한법 제132조의2)
      const base = whole(up(income - people - pension - (full ? health : 0) - many)), tax = levy(base), cutJob = jobTax(tax);
      const credits = { earned: tax ? Math.floor(earnedCredit(tax, w) * (tax - cutJob) / tax) : 0, kids: kidsCredit(o.older), born: o.born, wed: o.wed ? 50 * M : 0, pension: pensionCredit(w, o.annuity, o.irp), politics: vote(o.politics), hometown: home(o.hometown) };
      if (full) Object.assign(credits, { insurance: whole(pct(Math.min(o.insurance, 100 * M), 12)), medical: medical(w, o.own, o.family, o.baby), teach: teach(o.me, o.school), gift: gift(up(income - o.politics - Math.min(o.hometown, 2000 * M)), o.church, o.other), rent: rentCredit(w, o.rent) });
      else credits.basic = 13 * M;
      const total = Object.values(credits).reduce((a, b) => a + b, 0);
      return { full, house, card: used.amount, over: sum - many, base, tax, cutJob, credits, total, due: up(tax - cutJob - total) };
    };
    const a = work(true), b = work(false), best = b.due < a.due ? b : a;
    // 월급에서 미리 뗀 소득세: 넣지 않으면 총급여를 월급 받은 달 수로 나눠 간이세액표로 어림한다
    let paid = o.paid;
    if (paid == null) { const t = n * Pay.tax(whole(w / n), heads, o.older); paid = t - jobTax(t); }
    // 지방소득세 차액은 홈택스 모의계산처럼 소득세 차액의 10%(10원 미만 버림). back이 0보다 크면 돌려받는다
    const gap = paid - best.due, sign = Math.sign(gap), backTax = sign * cut(Math.abs(gap)), backLocal = sign * cut(Math.abs(backTax) / 10);
    return { ...best, wage: w, minus, income, people, heads, pension, health, used, paid, local: cut(best.due / 10), backTax, backLocal, back: backTax + backLocal };
  }
  // 묶음을 넣어서 줄어든 세금(지방소득세 포함)
  function saved(input, keys) { const all = settle(input), none = settle({ ...input, ...Object.fromEntries(keys.map(k => [k, ZERO[k]])) }); return none.due + none.local - all.due - all.local; }
  // 맞벌이: 가족을 누구에게 넣어야 두 사람 세금의 합이 가장 적은지 모두 견준다. mate = { wage, credit, debit, small }
  // 교육비와 '그 밖의 가족' 의료비는 그 가족을 넣은 사람만 공제받으므로, 가족이 한 명도 없는 쪽에는 넣지 않는다. 카드, 내 의료비, 난임 시술, 월세, 연금, 장애인 공제는 나에게 둔다
  function pair(input, mate) {
    const o = { ...ZERO, ...input, spouse: 0, lone: input.lone === 'woman' ? 'woman' : '' }, WHO = ['older', 'younger', 'sixty', 'seventy'], school = o.school.filter(s => s.amount), n = school.length;
    const people = WHO.reduce((t, k) => t + o[k], 0), kids = o.older + o.younger, masks = n > 4 ? [0, 2 ** n - 1] : Array.from({ length: 2 ** n }, (_, i) => i), tax = x => { const r = settle(x); return r.due + r.local; };
    const cost = g => tax({ ...o, ...Object.fromEntries(WHO.map(k => [k, o[k] - g[k]])), school: school.filter((_, i) => !(g.mask >> i & 1)), family: g.family ? 0 : o.family, born: g.born ? 0 : o.born })
      + tax({ ...mate, ...Object.fromEntries(WHO.map(k => [k, g[k]])), school: school.filter((_, i) => g.mask >> i & 1), family: g.family ? o.family : 0, born: g.born ? o.born : 0 });
    const list = [], full = 2 ** n - 1;
    for (let a = 0; a <= o.older; a++) for (let b = 0; b <= o.younger; b++) for (let c = 0; c <= o.sixty; c++) for (let d = 0; d <= o.seventy; d++) {
      const gave = a + b + c + d;
      for (const mask of masks) { if (kids && ((mask && !(a + b)) || (mask !== full && a + b === kids))) continue;
        for (const family of o.family ? [0, 1] : [0]) { if (people && ((family && !gave) || (!family && o.family && gave === people))) continue;
          for (const born of o.born ? [0, 1] : [0]) { if (born ? !b : o.born && o.younger && b === o.younger) continue;
            const g = { older: a, younger: b, sixty: c, seventy: d, mask, family, born }; list.push({ ...g, moved: gave + school.filter((_, i) => mask >> i & 1).length + family + born, tax: cost(g) }); } } }
    }
    list.sort((x, y) => x.tax - y.tax || x.moved - y.moved);
    const mine = list.find(g => !g.moved), hers = list.reduce((m, g) => g.moved > m.moved ? g : m), best = list.find(g => g.moved <= Math.min(...list.filter(h => h.tax < list[0].tax + 100).map(h => h.moved)) && g.tax < list[0].tax + 100); // 100원도 차이가 안 나면 덜 옮기는 쪽
    return { mine: mine.tax, hers: hers.tax, best: { ...best, school: school.filter((_, i) => best.mask >> i & 1) }, whole: best === mine ? 'mine' : best === hers ? 'hers' : '', some: list.length > 1 };
  }
  const api = { settle, saved, pair, vote, alone, earned, levy, earnedCredit, card, medical, teach, gift, home, kidsCredit, pensionCredit, rentCredit, insured, ZERO };
  if (typeof module === 'object') module.exports = api; else root.Settle = api;
})(globalThis);
