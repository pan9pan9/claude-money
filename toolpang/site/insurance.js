// 4대보험: 직원 몫과 회사 몫. 국민연금·건강보험·장기요양·고용보험 요율과 상한·하한은 salary.js의 RATES, LIMITS를 함께 쓴다
// 회사만 내는 것: 고용안정·직업능력개발(고용산재보험료징수법 시행령 제12조), 산재보험(업종별 요율 + 출퇴근재해). 해마다 할 일은 README
(root => {
  const node = typeof module === 'object', { RATES, LIMITS } = node ? require('./salary.js') : root.Salary;
  // 비율은 모두 만분율(1만분의 몇)로 적는다. 산재보험은 고용노동부 '사업종류별 산재보험요율'(2026년도)
  const SIZES = [['150명 미만', 25], ['150명 이상, 우선지원 대상 기업', 45], ['150명 이상 1,000명 미만', 65], ['1,000명 이상, 국가·지자체', 85]];
  const RIDE = 6, RISK_YEAR = 2026;
  const RISKS = [['도소매·음식·숙박업', 80], ['전문·보건·교육·여가 서비스업', 60], ['시설관리·사업지원 서비스업', 80], ['기타의 각종사업', 80], ['부동산·임대업', 70], ['금융·보험업', 50], ['통신업', 90], ['국가·지방자치단체 사업', 90],
    ['건설업', 350], ['육상·수상운수업', 180], ['철도·항공·창고·운수 관련 서비스업', 80], ['전기·가스·증기·수도사업', 70],
    ['식료품 제조업', 160], ['섬유·섬유제품 제조업', 110], ['목재·종이제품 제조업', 200], ['출판·인쇄·제본업', 90], ['화학·고무제품 제조업', 130], ['의약품·화장품·연탄·석유제품 제조업', 70], ['기계기구·금속·비금속·광물제품 제조업', 130], ['금속제련업', 100], ['전기기계기구·정밀기구·전자제품 제조업', 60], ['선박건조·수리업', 240], ['수제품·기타제품 제조업', 120],
    ['농업', 200], ['어업', 270], ['임업', 580], ['석탄광업·채석업', 1850], ['석회석·금속·비금속·기타광업', 570], ['해외파견자', 140]];
  // 한 사람이 어느 보험에 드는지. age: under(60세 미만), sixty(60~64세), late(65세 넘어 입사), stay(65세 전부터 근무). hours: full, long(월 60시간 미만, 3개월 이상), short(월 60시간 미만, 3개월 안 됨)
  const AGES = { under: '60세 미만', sixty: '60~64세', late: '65세 넘어 입사', stay: '65세 전부터 근무' }, HOURS = { full: '60시간 이상', long: '60시간 미만, 3개월 넘게', short: '60시간 미만, 3개월 안 됨' };
  const KINDS = [['보통', 'under', 'full'], ['60~64세', 'sixty', 'full'], ['65세 넘어 입사', 'late', 'full'], ['65세 전부터 근무', 'stay', 'full'], ['월 60시간 미만', 'under', 'long'], ['월 60시간 미만, 3개월 안 됨', 'under', 'short']];
  const RICH = 2200000, SOON = 800000; // 월 60시간 미만이어도 국민연금에 드는 소득(고시), 2027년 고용보험 소득 기준(입법예고, 아직 확정 전)
  const cut = n => Math.floor(n / 10 + 1e-7) * 10; // 10원 미만 버림
  const care10k = R => Math.round(R.care * 1000 / (R.health * 2)); // 건강보험료에 곱할 비율(만분율). 소수 다섯째 자리에서 반올림(노인장기요양보험법 제9조)
  // o = { year, month, free, age, hours, size(SIZES 번호), risk(만분율, 출퇴근재해까지), job(고용보험 천분율) }
  function count(o) {
    const R = RATES[o.year || 2027], free = Math.min(o.month, o.free || 0), base = o.month - free, age = o.age || 'under', hours = o.hours || 'full', on = base > 0, job = (o.job || R.job) * 10, skill = SIZES[o.size || 0][1], risk = o.risk ?? RISKS[0][1] + RIDE;
    const has = { pension: on && age === 'under' && (hours === 'full' || base >= RICH), health: on && hours === 'full', skill: on && hours !== 'short', risk: on }; has.job = has.skill && age !== 'late';
    const [low, high] = LIMITS.pension, [least, most] = LIMITS.health;
    const pension = has.pension ? cut(Math.floor(Math.min(high, Math.max(low, base)) / 1000) * 1000 * R.pension / 10000) : 0, health = has.health ? Math.min(most, Math.max(least, cut(base * R.health / 100000))) : 0;
    const both = { pension, health, care: cut(health * care10k(R) / 10000), job: has.job ? cut(base * job / 10000) : 0 }, own = { skill: has.skill ? cut(base * skill / 10000) : 0, risk: on ? cut(base * risk / 10000) : 0 };
    const mine = both.pension + both.health + both.care + both.job, theirs = mine + own.skill + own.risk, save = hours === 'full' ? Math.floor(o.month / 12) : 0;
    return { ...both, ...own, base, has, mine, theirs, get: o.month - mine, cost: o.month + theirs, save, all: mine + theirs, rate: { pension: R.pension, health: R.health / 10, care: care10k(R), job, skill, risk }, soon: (o.year || 2027) >= 2027 && hours === 'short' && base >= SOON ? { mine: cut(base * job / 10000), theirs: cut(base * job / 10000) + cut(base * skill / 10000) } : null };
  }
  const total = list => list.reduce((s, r) => { for (const k of ['mine', 'theirs', 'all', 'cost', 'save']) s[k] += r[k]; return s; }, { mine: 0, theirs: 0, all: 0, cost: 0, save: 0 });
  // 엑셀에서 복사한 줄(이름, 월급, 비과세, 구분). 이름이 없어도, 머리 줄이 있어도 된다
  function rows(text) {
    const out = [], money = s => /^[₩\\]?\s*[\d,]+(\.\d+)?\s*원?$/.test(s) ? Math.round(Number(s.replace(/[^\d.]/g, ''))) : null;
    for (const line of String(text).split(/\r?\n/)) {
      const c = line.split('\t').map(s => s.trim()); if (!c.some(Boolean)) continue; const at = c.findIndex(s => money(s) !== null); if (at < 0) continue;
      const free = c[at + 1] === undefined ? null : money(c[at + 1]), said = c.slice(at + 1).join(' ').replace(/\s/g, ''), kind = !said ? 0 : /3개월안|3개월미만/.test(said) ? 5 : /60시간미만|15시간미만/.test(said) ? 4 : /65세(넘어|이후)/.test(said) ? 2 : /65세전/.test(said) ? 3 : /60[~∼-]64세/.test(said) ? 1 : 0;
      out.push({ name: c.slice(0, at).filter(Boolean).join(' ').slice(0, 40), month: Math.min(1e9, money(c[at])), free: free === null ? null : Math.min(1e9, free), kind });
    }
    return out;
  }
  // 엑셀. 첫 시트에 직원을 적고 둘째 시트의 요율을 고치면 다시 계산된다. 셈은 count와 같아야 하고 test-insurance.js가 견준다
  const FIRST = 8;
  function sheets(o, M) {
    const S = M.S, R = RATES[o.year], n = o.items.length + 20, last = FIRST + n - 1, pct = { ...S.rate, fmt: '0.0###' }, plain = { ...S.out, fmt: '0.0###' }, F = '요율!$B$', main = M.make('직원별 4대보험', [16, 13, 12, 17, 25, 13, 12, 12, 12, 12, 13, 14, 12, 13, 14, 13], { active: 'B' + FIRST, freeze: FIRST - 1, wide: 1 });
    main.band(`${o.year}년 직원별 4대보험료 (한 달)`, '노란 칸을 고치면 다시 계산돼요. 빈 줄에 직원을 더 적어도 돼요. 요율은 둘째 시트에 있어요.');
    const cols = c => `${c}${FIRST}:${c}${last}`; ['월급 합계', '직원이 낼 돈', '회사가 낼 돈', '공단에 낼 돈', '회사가 쓰는 돈', '퇴직금 적립'].forEach((t, i) => main.put('BCDEFG'[i] + 4, t, S.head));
    [`=SUM(${cols('B')})`, `=SUM(${cols('K')})`, `=SUM(${cols('N')})`, '=C5+D5', `=SUM(${cols('O')})`, `=SUM(${cols('P')})`].forEach((f, i) => main.put('BCDEFG'[i] + 5, f, S.sum)); main.put('A5', '합계', S.bold);
    ['이름', '월급', '비과세', '나이', '한 달 일하는 시간', '보험료를 매기는 돈', '국민연금', '건강보험', '장기요양', '고용보험', '직원이 낼 돈', '고용안정·직업능력', '산재보험', '회사가 낼 돈', '회사가 쓰는 돈', '퇴직금 적립'].forEach((t, i) => main.put(M.AZ[i] + (FIRST - 1), t, S.head)); main.tall[FIRST - 1] = 34;
    for (let i = 0; i < n; i++) {
      const r = FIRST + i, x = o.items[i], on = f => `=IF(F${r}="","",${f})`, down = f => `ROUNDDOWN(ROUND(${f},4),-1)`, less = `E${r}<>"${HOURS.full}"`, none = `E${r}="${HOURS.short}"`;
      main.row(r, [[x?.name || (x ? `직원 ${i + 1}` : null), S.text], [x?.month, S.won], [x ? x.free || 0 : null, S.won], [AGES[x?.age || 'under'], S.pick], [HOURS[x?.hours || 'full'], S.pick], [`=IF(B${r}="","",MAX(0,B${r}-C${r}))`, S.out],
        [on(`IF(OR(F${r}=0,D${r}<>"${AGES.under}",AND(${less},F${r}<${F}15)),0,${down(`ROUNDDOWN(MIN(${F}12,MAX(${F}11,F${r})),-3)*${F}4/100`)})`), S.out], [on(`IF(OR(F${r}=0,${less}),0,MIN(${F}14,MAX(${F}13,${down(`F${r}*${F}5/100`)})))`), S.out], [on(down(`H${r}*${F}6/100`)), S.out], [on(`IF(OR(${none},D${r}="${AGES.late}"),0,${down(`F${r}*${F}7/100`)})`), S.out], [on(`G${r}+H${r}+I${r}+J${r}`), S.sum],
        [on(`IF(${none},0,${down(`F${r}*${F}8/100`)})`), S.out], [on(down(`F${r}*${F}10/100`)), S.out], [on(`K${r}+L${r}+M${r}`), S.sum], [on(`B${r}+N${r}`), S.out], [on(`IF(${less},0,ROUNDDOWN(B${r}/12,0))`), S.out]]);
    }
    main.lists.push({ at: cols('D'), from: `"${Object.values(AGES).join()}"` }, { at: cols('E'), from: `요율!$G$4:$G$6` });
    const set = M.make('요율', [30, 26, 50, 4, 38, 12, 26]), at = RISKS.findIndex(x => x[0] === o.riskName), own = at < 0; set.band('4대보험 요율', `${o.year}년. 퍼센트는 5처럼 숫자로 적어요.`);
    [['국민연금, 직원과 회사 각각 (%)', R.pension / 100, pct, '월급에서 비과세를 뺀 금액에 곱해요. 1,000원 미만은 버려요'], ['건강보험, 직원과 회사 각각 (%)', R.health / 1000, pct, ''], ['장기요양보험 (건강보험료의 %)', care10k(R) / 100, pct, ''], ['고용보험 실업급여, 직원과 회사 각각 (%)', (o.job || R.job) / 10, pct, o.year >= 2027 ? '1.0%로 올리는 안은 2026년 12월 29일까지 확정되지 않았어요' : ''], ['고용안정·직업능력개발, 회사만 (%)', SIZES[o.size][1] / 100, pct, '150명 미만 0.25, 우선지원 대상 0.45, 1,000명 미만 0.65, 그 이상 0.85'],
      ['산재보험 업종', own ? '직접 넣기' : o.riskName, S.pick, own ? '아래 요율을 직접 고쳐요' : '칸을 누르고 목록에서 골라요'], ['산재보험, 회사만 (%)', own ? o.risk / 100 : '=INDEX(F4:F32,MATCH(B9,E4:E32,0))+0.06', own ? pct : plain, `${RISK_YEAR}년 업종별 요율에 출퇴근재해 0.06%를 더했어요`], ['국민연금 기준 금액, 가장 적게', LIMITS.pension[0], S.won, '2027년 6월까지'], ['국민연금 기준 금액, 가장 많이', LIMITS.pension[1], S.won, '2027년 6월까지'], ['건강보험료, 가장 적게', LIMITS.health[0], S.won, '2026년 고시, 직원 몫'], ['건강보험료, 가장 많이', LIMITS.health[1], S.won, '2026년 고시, 직원 몫'], ['60시간 미만도 국민연금에 드는 월급', RICH, S.won, '']]
      .forEach(([k, v, look, say], i) => set.row(4 + i, [[k, S.key], [v, look], [say, S.note]]));
    set.put('E3', `산재보험 업종 (${RISK_YEAR}년)`, S.head); set.put('F3', '요율 (%)', S.head); RISKS.forEach(([name, v], i) => { set.put('E' + (4 + i), name, S.key); set.put('F' + (4 + i), v / 100, pct); }); set.put('G3', '시간 고르기', S.head); Object.values(HOURS).forEach((t, i) => set.put('G' + (4 + i), t, S.note));
    if (!own) set.lists.push({ at: 'B9', from: '$E$4:$E$32' });
    return [main, set];
  }
  const api = { SIZES, RISKS, RIDE, RISK_YEAR, AGES, HOURS, KINDS, RICH, SOON, FIRST, care10k, count, total, rows, sheets };
  if (node) module.exports = api; else root.Insurance = api;
})(globalThis);
