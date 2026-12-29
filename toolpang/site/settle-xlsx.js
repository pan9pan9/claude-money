// 연말정산 엑셀 파일. 계산은 모두 셀 수식이라 숫자를 바꾸면 결과가 따라온다. 셈은 settle.js와 같아야 하고 test.js가 견준다
// 엑셀의 MIN·MAX는 빈 칸을 0이 아니라 없는 것으로 보기 때문에, 넣는 칸을 바로 넣을 때는 N()으로 감싼다
// 수식 속 {이름}은 그 이름을 붙인 칸의 주소로 바뀐다
(root => {
  const node = typeof module === 'object', Book = node ? require('./xlsx.js') : root.Book, Pay = node ? require('./salary.js') : root.Salary, Settle = node ? require('./settle.js') : root.Settle;
  const M = 10000, NAVY = '1C2742', PAPER = 'F4F6FA', INPUT = 'FFF6D6', LINE = 'D9DEE8', GRAY = '667085', WON = '#,##0;-#,##0;"-"', BIG = '#,##0"원"', RATE = '0.####%', COUNT = '0"명"';
  const HOME = ['연말정산', '계산과정', '공제기준', '간이세액표'], LOANS = [['15년 고정·분할', 2000], ['15년 고정 또는 분할', 1800], ['15년 그 밖', 800], ['10년 고정 또는 분할', 600]], BORN = [['없음', 0], ['첫째', 30], ['둘째', 50], ['셋째 이상', 70]];
  const S = {
    title: { size: 16, bold: 1, color: 'FFFFFF', fill: NAVY, indent: 1 }, lead: { size: 10, color: 'FFFFFF', fill: NAVY, indent: 1 }, head: { size: 10, bold: 1, color: GRAY, fill: PAPER, line: LINE }, headR: { size: 10, bold: 1, color: GRAY, fill: PAPER, line: LINE, h: 'right' },
    part: { bold: 1, fill: PAPER, line: LINE }, partSum: { bold: 1, fill: PAPER, line: LINE, fmt: WON }, partMid: { size: 10, color: GRAY, fill: PAPER, line: LINE, h: 'center' }, partNote: { size: 10, color: GRAY, fill: PAPER, line: LINE, indent: 1 },
    name: { line: LINE, indent: 1 }, sum: { line: LINE, fmt: WON }, mid: { size: 10, color: GRAY, line: LINE, h: 'center' }, note: { size: 10, color: GRAY, line: LINE, indent: 1 }, total: { bold: 1, line: NAVY, fmt: WON }, totalName: { bold: 1, line: NAVY, indent: 1 }, totalNote: { size: 10, color: GRAY, line: NAVY, indent: 1 },
    won: { color: '0000FF', fill: INPUT, line: 'E5D28A', box: 1, fmt: '#,##0' }, heads: { color: '0000FF', fill: INPUT, line: 'E5D28A', box: 1, fmt: COUNT, h: 'right' }, choice: { color: '0000FF', fill: INPUT, line: 'E5D28A', box: 1, h: 'right' },
    label: { size: 14, bold: 1, indent: 1 }, back: { size: 20, bold: 1, color: NAVY, fmt: BIG }, why: { size: 10, color: GRAY, indent: 1 }, rate: { line: LINE, fmt: RATE }, cell: { size: 10, line: LINE, fmt: '#,##0' }, foot: { size: 10, color: GRAY, indent: 1 }
  };

  // o는 settle()에 넣는 것과 같다
  function sheets(input) {
    const o = { ...Settle.ZERO, ...input }, at = {}, [MAIN, FLOW, RULE, BOOK] = HOME;
    const make = (name, more) => ({ name, cells: new Map(), tall: {}, merges: [], lists: [], ...more });
    const main = make(MAIN, { cols: [36, 18, 18, 9, 88], freeze: 4, active: 'B6', tab: 'FF7A2E', wide: 1 }), flow = make(FLOW, { cols: [32, 18, 18, 18, 84], freeze: 3, wide: 1 }), rule = make(RULE, { cols: [46, 18, 18, 18] }), book = make(BOOK, { cols: Array(13).fill(12), freeze: 3, wide: 1 });
    // 값이 '='로 시작하면 수식. key를 주면 다른 수식에서 {key}로 부른다
    const put = (s, ref, v, look, key) => { s.cells.set(ref, typeof v === 'string' && v[0] === '=' ? { f: v.slice(1), s: look } : { v: v ?? null, s: look }); if (key) at[key] = [s.name, ref]; };
    const line = (s, r, list) => list.forEach(([v, look, key], i) => put(s, 'ABCDEFGHIJKLM'[i] + r, v, look, key));
    const band = (s, title, lead) => { const end = 'ABCDEFGHIJKLM'[s.cols.length - 1]; s.cols.forEach((_, i) => { put(s, 'ABCDEFGHIJKLM'[i] + 1, i ? '' : title, S.title); put(s, 'ABCDEFGHIJKLM'[i] + 2, i ? '' : lead, S.lead); }); s.merges.push(`A1:${end}1`, `A2:${end}2`); s.tall[1] = 34; s.tall[2] = 22; };

    // ---- 1. 넣는 곳 ----
    band(main, '2026년 귀속 연말정산 계산기', '노란 칸에만 넣으세요. 나머지는 저절로 계산돼요. 없는 항목은 비워 두세요.');
    main.tall[3] = 44; main.merges.push('B3:C3', 'D3:E3');
    line(main, 3, [['=IF({wage}<=0,"총급여를 넣어 주세요",IF({back}>=0,"돌려받을 돈","더 낼 돈"))', S.label], ['=ABS({back})', S.back], ['', S.back], ['="이미 낸 세금 "&TEXT({paid}+{paidLocal},"#,##0")&"원, 내가 낼 세금 "&TEXT({due}+{local},"#,##0")&"원 (지방소득세 포함)"', S.why]]);
    line(main, 4, [['항목', S.head], ['넣을 금액 (원)', S.headR], ['빼 주는 금액', S.headR], ['어디에서', { ...S.head, h: 'center' }], ['기준', { ...S.head, indent: 1 }]]);
    let r = 5;
    const part = (name, sum, where, note) => { line(main, r, [[name, S.part], ['', S.part], [sum ? '=' + sum : '', S.partSum], [where || '', S.partMid], [note || '', S.partNote]]); main.tall[r++] = 24; };
    const row = (key, name, value, look, note, sum, where) => { line(main, r, [[name, S.name], [value, look, key], [sum ? '=' + sum : '', S.sum], [where || '', S.mid], [note || '', S.note]]); main.tall[r] = 21; return main.lists[main.lists.push({ at: 'B' + r++ }) - 1]; };
    const won = (key, name, note, sum, where, value = o[key] || null) => Object.assign(row(key, name, value, S.won, note, sum, where), { whole: 1e11, say: '쉼표나 글자 없이 0 이상의 숫자로 넣어 주세요.' });
    const heads = (key, name, note, sum, where) => Object.assign(row(key, name, o[key] || null, S.heads, note, sum, where), { whole: 20, say: '몇 명인지 숫자로 넣어 주세요.' });
    const pick = (key, name, value, from, note, sum, where) => Object.assign(row(key, name, value, S.choice, note, sum, where), { from });
    part('소득');
    won('wage', '2026년 총급여', '연봉과 상여금에서 식대 같은 비과세를 뺀 금액이에요. 근로소득공제는 저절로 빼요.', '{minus}', '소득');
    part('카드·현금영수증', '{card}', '소득', '="총급여의 25%인 "&TEXT({cardLeast},"#,##0")&"원을 넘게 쓴 만큼 빼요. 보험료, 세금, 관리비, 통신비, 새 차는 빼고 넣으세요."');
    won('credit', '신용카드', '기준을 넘은 금액의 15%'); won('debit', '체크카드·현금영수증', '기준을 넘은 금액의 30%'); won('market', '전통시장', '기준을 넘은 금액의 40%'); won('transit', '대중교통', '기준을 넘은 금액의 40%'); won('culture', '책·공연·헬스장·수영장', '기준을 넘은 금액의 30%. 총급여가 7,000만 원을 넘으면 신용카드로 계산해요.');
    part('가족', '{people}', '소득', '나를 포함해 1명마다 150만 원. 한 해 소득 100만 원(월급만 받으면 총급여 500만 원)까지인 가족만 넣으세요.');
    pick('spouse', '배우자', o.spouse ? '있음' : '없음', '"없음,있음"');
    heads('older', '자녀 (2006~2016년생)', '세금에서 1명이면 25만 원, 2명이면 55만 원, 3명부터는 1명마다 40만 원을 더 빼요.', '{kidsCredit}', '세금'); heads('younger', '자녀 (2017년 이후생)');
    heads('sixty', '부모님 (1957~1966년생)'); heads('seventy', '부모님 (1956년 이전생)', '1명마다 100만 원을 더 빼요.'); heads('disabled', '장애인 (나 포함)', '1명마다 200만 원을 더 빼요.');
    pick('lone', '한부모·부녀자 공제', { parent: '한부모', woman: '부녀자' }[o.lone] || '해당 없음', '"해당 없음,한부모,부녀자"', '한부모는 배우자 없이 자녀가 있으면 100만 원. 부녀자는 소득금액 3,000만 원까지 50만 원이고, 남편이 있거나 부양가족이 있는 세대주여야 해요.');
    pick('born', '2026년에 태어났거나 입양한 자녀', (BORN.find(b => b[1] * M === Number(o.born)) || BORN[0])[0], '{bornNames}', '첫째 30만 원, 둘째 50만 원, 셋째부터 70만 원. 위의 자녀 수에도 넣으세요.', '{bornCredit}', '세금');
    pick('wed', '2026년에 혼인신고를 했나요?', o.wed ? '예' : '아니요', '"아니요,예"', '혼인신고한 해에 50만 원', '{wedCredit}', '세금');
    part('연금저축·IRP', '{pensionCredit}', '세금', '넣은 돈의 15%, 총급여가 5,500만 원을 넘으면 12%.');
    won('annuity', '연금저축', '1년 600만 원까지'); won('irp', 'IRP (퇴직연금에 내가 더 넣은 돈)', '연금저축과 합쳐 900만 원까지');
    part('월세·청약·주택대출', '{house}', '소득', '월세, 청약, 전세대출 공제는 집이 없는 세대만 받아요.');
    won('rent', '1년 동안 낸 월세', '1,000만 원까지 17%, 총급여 5,500만 원을 넘으면 15%. 총급여 8,000만 원까지만 받아요.', '{rentCredit}', '세금'); won('saving', '주택청약 넣은 돈', '300만 원까지 40%. 총급여 7,000만 원까지만 받아요.'); won('lease', '전세대출 원금과 이자', '40%. 청약과 합쳐 400만 원까지'); won('mortgage', '주택담보대출 이자', '아래에서 고른 종류의 한도까지');
    pick('loan', '주택담보대출 종류', (LOANS.find(l => l[1] * M === Number(o.limit)) || LOANS[0])[0], '{loanNames}', '갚는 기간이 이만큼 이상이에요. 고정은 고정금리, 분할은 나눠 갚기. 한도는 차례로 2,000만, 1,800만, 800만, 600만 원');
    main.cells.get('B' + (r - 1)).s = { ...S.choice, size: 10 };
    part('의료비', '{medical}', '세금', '="총급여의 3%인 "&TEXT({careLeast},"#,##0")&"원을 넘은 금액의 15%. 실손보험으로 받은 돈은 빼고 넣으세요."');
    won('own', '나·6세 이하·65세 이상·장애인', '한도 없음'); won('family', '그 밖의 가족', '700만 원까지'); won('baby', '난임 시술', '3%를 넘은 금액의 30%');
    part('교육비', '{teach}', '세금', '넣은 돈의 15%');
    won('me', '내 교육비', '한도 없음');
    for (const [kind, name, note] of [['school', '유치원·초중고 자녀', '300만 원까지'], ['college', '대학생 자녀', '900만 원까지']]) { const list = o.school.filter(k => k.kind === kind && k.amount), n = Math.max(3, list.length); for (let i = 0; i < n; i++) won(kind + i, `${name} ${i + 1}`, note, '', '', list[i]?.amount ?? null); }
    const many = kind => { const n = Math.max(3, o.school.filter(k => k.kind === kind && k.amount).length); return Array.from({ length: n }, (_, i) => `MIN(N({${kind}${i}}),{p.${kind}})`).join('+'); };
    part('보험료·정치후원금·고향사랑 기부금');
    won('insurance', '보장성 보험료 (실손·암·자동차)', '100만 원까지 12%', '{insured}', '세금'); won('politics', '정치후원금 (정치자금 기부금)', '10만 원까지는 거의 그대로, 그 위는 15%. 내 이름으로 낸 것만 넣으세요.', '{politicsCredit}', '세금'); won('hometown', '고향사랑 기부금', '10만 원까지는 거의 그대로, 20만 원까지 40%, 그 위는 15%', '{hometownCredit}', '세금');
    part('기부금', '{gift}', '세금', '넣은 돈의 15%. 1,000만 원을 넘는 금액은 30%예요.');
    won('church', '종교단체 기부금', '소득금액의 10%까지'); won('other', '그 밖의 기부금', '소득금액의 30%까지');
    part('표준세액공제', '{basic}', '세금', '보험료, 의료비, 교육비, 기부금, 월세 공제보다 이 13만 원이 유리하면 저절로 바뀌어요.');
    part('중소기업 취업자 감면', '{cutJob}', '세금', '1년 200만 원까지');
    pick('small', '감면받고 있나요?', { 90: '청년 90%', 70: '그 밖 70%' }[o.small] || '아니요', '"아니요,청년 90%,그 밖 70%"');
    part('이미 낸 세금과 4대보험', '', '', '비워 두면 총급여와 달 수로 어림해요. 급여명세서의 1년 합계를 넣으면 더 정확해요.');
    Object.assign(row('months', '2026년에 월급 받은 달 수', o.months || 12, { ...S.heads, fmt: '0"달"' }, '중간에 입사했으면 고치세요. 비워 두면 12달이에요.'), { whole: 12, say: '1에서 12 사이 숫자로 넣어 주세요.' });
    won('tax', '1년 동안 뗀 소득세', '지방소득세는 빼고 넣으세요.', '{paid}', '이미 냄', o.paid); won('pension', '국민연금', '', '{pensionUsed}', '소득', o.pension); won('health', '건강·장기요양·고용보험', '', '{healthUsed}', '소득', o.health);
    put(main, 'A' + ++r, '=HYPERLINK("https://tool.pangpang.me/year-end-tax","도구팡 연말정산 계산기에서 만들었어요. tool.pangpang.me/year-end-tax")', S.foot);
    put(main, 'A' + ++r, '2026년 12월 26일에 확인한 소득세법과 조세특례제한법 기준이에요. 벤처투자, 노란우산, 외국인 특례는 계산하지 않아요. 실제 결과는 회사 연말정산과 다를 수 있어요.', S.foot);

    // ---- 2. 계산 과정. B는 항목별로 공제받을 때, C는 표준세액공제를 받을 때, D는 둘 중 세금이 적은 쪽 ----
    band(flow, '계산 과정', '항목별 공제와 표준세액공제를 둘 다 계산해서 세금이 적은 쪽을 써요.');
    line(flow, 3, [['단계', S.head], ['항목별 공제', S.headR], ['표준세액공제', S.headR], ['적용', S.headR], ['계산 방법', { ...S.head, indent: 1 }]]);
    r = 4;
    const step = (key, name, full, std, note, big) => { const a = big ? S.total : S.sum, on = `=IF({choice}="항목별 공제",B${r},C${r})`; line(flow, r, [[name, big ? S.totalName : S.name], ['=' + full, a, key + '.full'], [std === undefined ? '=B' + r : typeof std === 'string' ? '=' + std : std, a, key + '.std'], [on, a, key], [note || '', big ? S.totalNote : S.note]]); flow.tall[r++] = 21; };
    const both = f => [f.replace(/~/g, '.full'), f.replace(/~/g, '.std')];
    const table = (v, t) => `LOOKUP(${v},{${t}.from},{${t}.base})+(${v}-LOOKUP(${v},{${t}.from}))*LOOKUP(${v},{${t}.from},{${t}.rate})`;
    step('wageUsed', '총급여', '{wage}');
    step('minus', '근로소득공제', `INT(ROUND(MIN(${table('{wage}', 'earn')},{p.earnMax},N({wage})),4))`, undefined, "'공제기준'의 근로소득공제 표. 2,000만 원까지");
    step('income', '근로소득금액', '{wageUsed.full}-{minus.full}', undefined, '총급여 − 근로소득공제', 1);
    step('people', '가족 공제', '{heads}*{p.head}+{seventy}*{p.old}+{disabled}*{p.disabled}+{lone1}', undefined, '="공제받는 사람 "&{heads}&"명 × 150만 원, 70세 이상·장애인·한부모·부녀자는 더해요"');
    step('pensionUsed', '국민연금', 'IF({pension}="",{pensionGuess},{pension})', undefined, "넣지 않으면 아래 '월급에서 뗀 돈 어림'의 금액");
    step('healthUsed', '건강·장기요양·고용보험', 'IF({health}="",{healthGuess},{health})', 0, '표준세액공제를 받으면 뺄 수 없어요');
    step('house', '주택 공제', 'INT(ROUND({savingUsed}+{leaseUsed}+{debtUsed},4))', 'INT(ROUND({savingUsed},4))', '청약 + 전세대출 + 주택담보대출 이자. 표준세액공제를 받으면 청약만');
    step('card', '카드 공제', '{cardUsed}');
    step('over', '한도를 넘은 금액', ...both('MAX({house~}+{card~}-{p.many},0)'), '주택 공제와 카드 공제는 합쳐서 2,500만 원까지');
    step('base', '세금을 매기는 금액 (과세표준)', ...both('INT(MAX({income~}-{people~}-{pensionUsed~}-{healthUsed~}-{house~}-{card~}+{over~},0))'), '근로소득금액 − 위의 공제', 1);
    step('tax1', '산출세액', ...both(`INT(ROUND(${table('{base~}', 'levy')},4))`), "'공제기준'의 세율 표");
    step('cutJob', '중소기업 취업자 감면', ...both('MIN({p.smallMax},INT(ROUND({tax1~}*{smallRate},4)))'));
    step('earnedCredit', '근로소득 세액공제', ...both('IF({tax1~}=0,0,INT(INT(ROUND(MIN(IF({tax1~}<={p.ecLine},{tax1~}*{p.ecLow},{p.ecLine}*{p.ecLow}+({tax1~}-{p.ecLine})*{p.ecHigh}),{ecMax}),4))*({tax1~}-{cutJob~})/{tax1~}))'), '산출세액 130만 원까지 55%, 넘으면 30%. 총급여에 따른 한도가 있고 감면받은 비율만큼 줄어요');
    step('kidsCredit', '자녀 세액공제', 'IF({older}=0,0,IF({older}=1,{p.kid1},{p.kid2}+({older}-2)*{p.kid3}))');
    step('bornCredit', '출산·입양', 'INDEX({bornWon},MATCH({born},{bornNames},0))');
    step('wedCredit', '혼인', 'IF({wed}="예",{p.wed},0)');
    step('pensionCredit', '연금저축·IRP', 'INT(ROUND(MIN(MIN(N({annuity}),{p.annuity})+{irp},{p.annuityAll})*IF({wage}<={p.low},{p.penLow},{p.penHigh}),4))');
    step('politicsCredit', '정치후원금', 'INT(ROUND(MIN(N({politics}),{p.homeA})*100/110+MAX({politics}-{p.homeA},0)*{p.giveRate}+MAX({politics}-{p.homeA}-{p.voteBig},0)*{p.voteMore},4))', undefined, '10만 원까지는 110분의 100. 나머지는 지방소득세에서 줄어요');
    step('hometownCredit', '고향사랑 기부금', 'INT(ROUND(MIN(N({hometown}),{p.homeA})*100/110+MIN(MAX({hometown}-{p.homeA},0),{p.homeB}-{p.homeA})*{p.homeRate}+MAX(MIN(N({hometown}),{p.homeMax})-{p.homeB},0)*{p.giveRate},4))', undefined, '10만 원까지는 110분의 100. 나머지는 지방소득세에서 줄어요');
    step('insured', '보장성 보험료', 'INT(ROUND(MIN(N({insurance}),{p.insMax})*{p.insRate},4))', 0);
    step('medical', '의료비', 'INT(ROUND(({careFamily}+{careOwn})*{p.careRate}+{careBaby}*{p.babyRate},4))', 0);
    step('teach', '교육비', `INT(ROUND(({me}+${many('school')}+${many('college')})*{p.teachRate},4))`, 0);
    step('gift', '기부금', 'INT(ROUND({giftUsed}*{p.giveRate}+MAX({giftUsed}-{p.giveBig},0)*{p.giveMore},4))', 0);
    step('rentCredit', '월세', 'IF({wage}>{p.rentWage},0,INT(ROUND(MIN(N({rent}),{p.rentMax})*IF({wage}<={p.low},{p.rentLow},{p.rentHigh}),4)))', 0);
    step('basic', '표준세액공제', '0', '{p.basic}');
    const sum = k => `SUM(${k}${at['earnedCredit'][1].slice(1)}:${k}${r - 1})`;
    step('credits', '세액공제 합계', sum('B'), sum('C'), '', 1);
    step('due', '결정세액 (소득세)', ...both('MAX({tax1~}-{cutJob~}-{credits~},0)'), '산출세액 − 감면 − 세액공제', 1);
    const one = (key, name, f, note, look = S.sum) => { line(flow, r, [[name, look === S.total ? S.totalName : S.name], ['=' + f, look, key], ['', look], ['', look], [note || '', look === S.total ? S.totalNote : S.note]]); flow.tall[r++] = 21; }, block = (name, note) => { r++; line(flow, r, [[name, S.part], ['', S.part], ['', S.part], ['', S.part], [note || '', S.partNote]]); flow.tall[r++] = 24; };
    block('결과');
    one('choice', '고른 방법', 'IF({due.std}<{due.full},"표준세액공제","항목별 공제")', '결정세액이 적은 쪽', { ...S.sum, h: 'right' });
    one('local', '지방소득세', 'INT({due}/100)*10', '결정세액의 10%, 10원 미만은 버려요');
    one('paid', '이미 낸 소득세', 'IF({tax}="",{taxGuess},{tax})', "넣지 않으면 아래 '월급에서 뗀 돈 어림'의 금액");
    one('paidLocal', '이미 낸 지방소득세', 'INT({paid}/100)*10');
    one('backTax', '소득세 차액', 'ROUNDDOWN({paid}-{due},-1)', '이미 낸 소득세 − 결정세액, 10원 미만은 버려요. 0보다 작으면 더 내요');
    one('backLocal', '지방소득세 차액', 'ROUNDDOWN({backTax}/10,-1)', '소득세 차액의 10%');
    one('back', '돌려받을 돈', '{backTax}+{backLocal}', '0보다 작으면 더 낼 돈이에요', S.total);
    block('사람 수와 감면율');
    one('kids', '자녀 수', '{older}+{younger}'); one('heads', '공제받는 사람 수', '1+IF({spouse}="있음",1,0)+{kids}+{sixty}+{seventy}', '나, 배우자, 자녀, 부모님');
    one('lone1', '한부모·부녀자 공제', 'IF(AND({lone}="한부모",{kids}>0,{spouse}<>"있음"),{p.single},IF(AND({lone}="부녀자",{income.full}<={p.womanMax}),{p.woman},0))', '한부모는 배우자 없이 자녀가 있어야 받아요');
    one('smallRate', '중소기업 감면율', 'IF({small}="청년 90%",{p.small90},IF({small}="그 밖 70%",{p.small70},0))', '', { ...S.sum, fmt: '0%' });
    one('ecMax', '근로소득 세액공제 한도', 'MAX(LOOKUP({wage},{ec.from},{ec.least}),LOOKUP({wage},{ec.from},{ec.base})-({wage}-LOOKUP({wage},{ec.from}))*LOOKUP({wage},{ec.from},{ec.rate}))', "'공제기준'의 한도 표");
    block('카드 공제', '덜 돌려주는 신용카드부터 25% 기준을 채운 것으로 봐요');
    one('cardLeast', '총급여의 25%', '{wage}*{p.cardLine}'); one('card15', '15%로 계산하는 금액', '{credit}+IF({wage}>{p.rich},{culture},0)', '신용카드'); one('card30', '30%로 계산하는 금액', '{debit}+IF({wage}>{p.rich},0,{culture})', '체크카드·현금영수증, 책·공연·헬스장·수영장'); one('card40', '40%로 계산하는 금액', '{market}+{transit}', '전통시장, 대중교통');
    one('cardMinus', '25%까지 쓴 금액의 공제', 'MIN({cardLeast},{card15})*{p.card15}+MIN(MAX({cardLeast}-{card15},0),{card30})*{p.card30}+MAX({cardLeast}-{card15}-{card30},0)*{p.card40}');
    one('cardRaw', '한도를 보기 전 공제', 'IF({card15}+{card30}+{card40}<={cardLeast},0,ROUND({card15}*{p.card15}+{card30}*{p.card30}+{card40}*{p.card40}-{cardMinus},4))');
    one('cardCap', '기본 한도', 'INDEX({p.cardCaps},MIN({kids},2)+1,IF({wage}>{p.rich},2,1))', '총급여와 자녀 수에 따라 달라요'); one('cardMore', '추가 한도', 'MIN(IF({wage}>{p.rich},{p.moreHigh},{p.moreLow}),{card40}*{p.card40}+IF({wage}>{p.rich},0,{culture})*{p.card30})', '전통시장, 대중교통, 책·공연·헬스장·수영장');
    one('cardUsed', '카드 공제', 'INT(ROUND(MIN({cardRaw},{cardCap})+MIN(MAX({cardRaw}-{cardCap},0),{cardMore}),4))', '', S.total);
    block('주택 공제');
    one('savingUsed', '주택청약', 'IF({wage}<={p.rich},MIN(N({saving}),{p.savingMax})*{p.houseRate},0)'); one('leaseUsed', '전세대출', 'MAX(MIN({lease}*{p.houseRate},{p.leaseMax}-{savingUsed}),0)'); one('debtUsed', '주택담보대출 이자', 'MIN(N({mortgage}),MAX(INDEX({loanWon},MATCH({loan},{loanNames},0))-{leaseUsed}-{savingUsed},0))');
    block('의료비와 기부금');
    one('careLeast', '총급여의 3%', '{wage}*{p.careLine}'); one('careFamily', '그 밖의 가족 의료비', 'MIN(MAX({family}-{careLeast},0),{p.careMax})', '3%를 넘은 금액, 700만 원까지'); one('careOwn', '나·6세 이하·65세 이상·장애인 의료비', 'MAX({own}-MAX({careLeast}-{family},0),0)', '3%를 아직 못 채웠으면 여기에서 빼요'); one('careBaby', '난임 시술 의료비', 'MAX({baby}-MAX(MAX({careLeast}-{family},0)-{own},0),0)');
    one('giftBase', '기부금 한도를 재는 소득', 'MAX({income.full}-N({politics})-MIN(N({hometown}),{p.homeMax}),0)', '근로소득금액 − 정치후원금 − 고향사랑 기부금'); one('giftUsed', '한도 안의 기부금', 'MIN({church}+{other},IF({church}>0,{giftBase}*{p.giftA}+MIN({giftBase}*{p.giftB},N({other})),{giftBase}*{p.giftC}))', '종교단체 기부금이 있으면 10% + 20%, 없으면 30%');
    block('월급에서 뗀 돈 어림', '총급여를 달 수로 나눈 월급으로 어림해요. 상여금이 있으면 실제와 달라요');
    one('span', '월급 받은 달 수', 'IF(N({months})<1,12,MIN(12,INT(N({months}))))', '12보다 적으면 12월까지 다닌 것으로 봐요', { ...S.sum, fmt: '0"달"' }); one('month', '한 달 월급', 'INT(ROUND({wage}/{span},4))'); one('monthTax', '한 달 소득세', 'MAX(0,IF({month}<{bookFirst}*1000,0,INDEX({book},MATCH({month}/1000,{bookFrom},1),MIN({heads},11)))+IF({month}>{bookLast}*1000,LOOKUP({month},{top.from},{top.base})+ROUNDDOWN(ROUND(({month}-LOOKUP({month},{top.from}))*LOOKUP({month},{top.from},{top.rate}),4),-1),0)-IF({older}=0,0,IF({older}=1,{p.bookKid1},{p.bookKid2}+({older}-2)*{p.bookKid3})))', "'간이세액표'에서 찾아요");
    one('taxGuess', '1년 소득세', '{span}*{monthTax}-MIN({p.smallMax},INT(ROUND({span}*{monthTax}*{smallRate},4)))', '중소기업 감면을 받으면 그만큼 덜 뗀 것으로 봐요');
    const half = (n, a, b) => `${n}*ROUNDDOWN(ROUND(INT(MIN({p.${b}},MAX({p.${a}},{month}))/1000)*1000*{p.penRate},4),-1)`;
    one('pensionGuess', '1년 국민연금', `IF({month}=0,0,${half('MAX({span}-6,0)', 'penMin1', 'penMax1')}+${half('MIN({span},6)', 'penMin2', 'penMax2')})`, '상한과 하한이 7월에 바뀌어서 반년씩 계산해요');
    one('monthHealth', '한 달 건강보험', 'IF({month}=0,0,MIN({p.healthMax},MAX({p.healthMin},ROUNDDOWN(ROUND({month}*{p.healthRate},4),-1))))'); one('healthGuess', '1년 건강·장기요양·고용보험', '{span}*({monthHealth}+ROUNDDOWN(ROUND({monthHealth}*ROUND({p.careIn}/{p.healthAll},4),4),-1)+ROUNDDOWN(ROUND({month}*{p.jobRate},4),-1))');

    // ---- 3. 공제 기준 ----
    band(rule, '2026년 귀속 공제 기준', '소득세법(2026년 4월 21일 시행)과 조세특례제한법(2026년 9월 18일 시행). 여기 숫자를 고치면 계산도 바뀌어요.');
    r = 3;
    const title = (...names) => { r++; line(rule, r++, names.map((n, i) => [n, i ? S.headR : S.head])); };
    const grid = (key, cols, list) => { const from = r; for (const row of list) line(rule, r++, row.map((v, i) => [v, i && cols[i] === 'rate' ? S.rate : i || typeof v === 'number' ? i ? S.sum : { ...S.sum, fmt: '#,##0', h: 'left', indent: 1 } : S.name])); cols.forEach((c, i) => { at[`${key}.${c}`] = [RULE, `${'ABCDE'[i]}${from}:${'ABCDE'[i]}${r - 1}`]; }); return from; };
    const rows = list => { for (const [key, name, v, rate] of list) line(rule, r++, [[name, S.name], [v, rate ? S.rate : S.sum, key && 'p.' + key]]); };
    title('근로소득공제: 총급여가 이보다 크면', '그때까지의 공제', '넘은 금액의'); grid('earn', ['from', 'base', 'rate'], [[0, 0, .7], [500 * M, 350 * M, .4], [1500 * M, 750 * M, .15], [4500 * M, 1200 * M, .05], [1e8, 1475 * M, .02]]); rows([['earnMax', '가장 많이 빼는 금액', 2000 * M]]);
    title('소득세율: 과세표준이 이보다 크면', '그때까지의 세금', '넘은 금액의'); grid('levy', ['from', 'base', 'rate'], [[0, 0, .06], [1400 * M, 84 * M, .15], [5000 * M, 624 * M, .24], [8800 * M, 1536 * M, .35], [15000 * M, 3706 * M, .38], [3e8, 9406 * M, .4], [5e8, 17406 * M, .42], [1e9, 38406 * M, .45]]);
    title('근로소득 세액공제 한도: 총급여가 이보다 크면', '한도', '넘은 만큼 줄임', '가장 낮은 한도'); grid('ec', ['from', 'base', 'rate', 'least'], [[0, 74 * M, 0, 74 * M], [3300 * M, 74 * M, .008, 66 * M], [7000 * M, 66 * M, .5, 50 * M], [12000 * M, 50 * M, .5, 20 * M]]); rows([['ecLine', '산출세액이 이 금액까지는', 130 * M], ['ecLow', '이만큼 공제', .55, 1], ['ecHigh', '넘은 금액은', .3, 1]]);
    title('가족', '금액'); rows([['head', '1명마다', 150 * M], ['old', '70세 이상이면 더', 100 * M], ['disabled', '장애인이면 더', 200 * M], ['single', '한부모', 100 * M], ['woman', '부녀자', 50 * M], ['womanMax', '부녀자 공제를 받는 근로소득금액', 3000 * M], ['kid1', '자녀 세액공제 1명', 25 * M], ['kid2', '자녀 세액공제 2명', 55 * M], ['kid3', '3명부터 1명마다', 40 * M], ['wed', '혼인', 50 * M]]);
    title('출산·입양', '금액'); { const from = grid('born', ['a', 'b'], BORN.map(([n, v]) => [n, v * M])); at.bornNames = [RULE, `A${from}:A${r - 1}`]; at.bornWon = [RULE, `B${from}:B${r - 1}`]; }
    title('카드 기본 한도', '총급여 7,000만 원까지', '7,000만 원 넘으면'); { const from = grid('cardcap', ['a', 'b', 'c'], [['자녀 없음', 300 * M, 250 * M], ['자녀 1명', 350 * M, 275 * M], ['자녀 2명 이상', 400 * M, 300 * M]]); at['p.cardCaps'] = [RULE, `B${from}:C${r - 1}`]; }
    title('카드', '기준'); rows([['cardLine', '총급여의 이만큼을 넘게 써야 공제', .25, 1], ['card15', '신용카드', .15, 1], ['card30', '체크카드·현금영수증, 책·공연·헬스장·수영장', .3, 1], ['card40', '전통시장, 대중교통', .4, 1], ['moreLow', '추가 한도 (총급여 7,000만 원까지)', 300 * M], ['moreHigh', '추가 한도 (7,000만 원 넘으면)', 200 * M], ['rich', '카드와 청약의 총급여 기준', 7000 * M], ['many', '주택 공제와 카드 공제를 합친 한도', 2500 * M]]);
    title('연금저축·월세', '기준'); rows([['low', '높은 비율을 받는 총급여', 5500 * M], ['annuity', '연금저축 한도', 600 * M], ['annuityAll', '연금저축과 IRP를 합친 한도', 900 * M], ['penLow', '연금 (총급여 5,500만 원까지)', .15, 1], ['penHigh', '연금 (5,500만 원 넘으면)', .12, 1], ['rentMax', '월세 한도', 1000 * M], ['rentWage', '월세 공제를 받는 총급여', 8000 * M], ['rentLow', '월세 (총급여 5,500만 원까지)', .17, 1], ['rentHigh', '월세 (5,500만 원 넘으면)', .15, 1]]);
    title('주택담보대출 이자 한도', '금액'); { const from = grid('loans', ['a', 'b'], LOANS.map(([n, v]) => [n, v * M])); at.loanNames = [RULE, `A${from}:A${r - 1}`]; at.loanWon = [RULE, `B${from}:B${r - 1}`]; }
    title('청약·전세대출', '기준'); rows([['houseRate', '공제하는 비율', .4, 1], ['savingMax', '청약 넣은 돈 한도', 300 * M], ['leaseMax', '청약과 전세대출을 합친 공제 한도', 400 * M]]);
    title('보험료·의료비·교육비', '기준'); rows([['insMax', '보장성 보험료 한도', 100 * M], ['insRate', '보장성 보험료', .12, 1], ['careLine', '총급여의 이만큼을 넘은 의료비', .03, 1], ['careRate', '의료비', .15, 1], ['babyRate', '난임 시술', .3, 1], ['careMax', '그 밖의 가족 의료비 한도', 700 * M], ['teachRate', '교육비', .15, 1], ['school', '유치원·초중고 1명 한도', 300 * M], ['college', '대학생 1명 한도', 900 * M]]);
    title('기부금', '기준'); rows([['giveRate', '기부금', .15, 1], ['giveBig', '이 금액을 넘으면', 1000 * M], ['giveMore', '넘은 금액은 더', .15, 1], ['giftA', '종교단체 기부금 한도 (소득금액의)', .1, 1], ['giftB', '종교단체 기부금이 있을 때 그 밖의 한도', .2, 1], ['giftC', '종교단체 기부금이 없을 때 한도', .3, 1], ['homeA', '고향사랑 기부금: 110분의 100을 빼는 금액', 10 * M], ['homeB', '고향사랑 기부금: 40%를 빼는 금액', 20 * M], ['homeRate', '10만 원을 넘어 20만 원까지', .4, 1], ['homeMax', '고향사랑 기부금 한도', 2000 * M], ['voteBig', '정치후원금: 10만 원을 뺀 금액이 이보다 크면', 3000 * M], ['voteMore', '넘은 금액은 더', .1, 1]]);
    title('표준세액공제·감면', '기준'); rows([['basic', '표준세액공제', 13 * M], ['small90', '중소기업 청년', .9, 1], ['small70', '중소기업 그 밖', .7, 1], ['smallMax', '중소기업 감면 한도', 200 * M]]);
    const R = Pay.RATES[2026];
    title('2026년 4대보험 (내가 내는 몫)', '기준'); rows([['penRate', '국민연금', R.pension / 1e4, 1], ['penMin1', '국민연금 기준 월급 하한 (1~6월)', 40 * M], ['penMax1', '상한 (1~6월)', 637 * M], ['penMin2', '하한 (7~12월)', Pay.LIMITS.pension[0]], ['penMax2', '상한 (7~12월)', Pay.LIMITS.pension[1]], ['healthRate', '건강보험', R.health / 1e5, 1], ['healthMin', '건강보험료 하한 (한 달)', Pay.LIMITS.health[0]], ['healthMax', '건강보험료 상한 (한 달)', Pay.LIMITS.health[1]], ['careIn', '장기요양보험', R.care / 1e6, 1], ['healthAll', '건강보험 전체 (회사 몫 포함)', .0719, 1], ['jobRate', '고용보험', R.job / 1e3, 1]]);

    // ---- 4. 근로소득 간이세액표 ----
    band(book, '근로소득 간이세액표', '소득세법 시행령 별표 2 (2026년 2월 27일 개정). 한 달 월급(천 원)과 공제받는 사람 수로 찾아요.');
    line(book, 3, [['이상 (천 원)', S.headR], ['미만 (천 원)', S.headR], ...Array.from({ length: 11 }, (_, i) => [i + 1 + '명', S.headR])]);
    const list = [...Pay.rows(), [10000, '10,000', ...Pay.TOP]]; list.forEach((x, i) => line(book, i + 4, x.map((v, k) => [v, k === 1 && typeof v === 'string' ? { ...S.cell, h: 'right' } : S.cell])));
    const end = list.length + 3; at.book = [BOOK, `C4:M${end}`]; at.bookFrom = [BOOK, `A4:A${end}`]; at.bookFirst = [BOOK, 'A4']; at.bookLast = [BOOK, 'A' + end];
    r = end + 2; line(book, r++, [['월급이 이보다 크면', S.headR], ['더할 금액', S.headR], ['넘은 금액의', S.headR]]);
    { const from = r; for (const [a, b, c] of [...Pay.OVER].reverse()) line(book, r++, [[a, S.cell], [b, S.cell], [c / 100, { ...S.rate, size: 10 }]]); ['from', 'base', 'rate'].forEach((c, i) => { at['top.' + c] = [BOOK, `${'ABC'[i]}${from}:${'ABC'[i]}${r - 1}`]; }); }
    r++; line(book, r++, [['8~20세 자녀', S.headR], ['뺄 금액', S.headR]]);
    [['1명', Pay.KIDS[1], 'p.bookKid1'], ['2명', Pay.KIDS[2], 'p.bookKid2'], ['3명부터 1명마다', Pay.KID, 'p.bookKid3']].forEach(([n, v, k]) => line(book, r++, [[n, { ...S.cell, h: 'right' }], [v, S.cell, k]]));

    const all = [main, flow, rule, book], fill = (text, here) => text.replace(/\{([^}]+)\}/g, (_, k) => { if (!at[k]) throw Error('없는 칸 ' + k); return (at[k][0] === here ? '' : at[k][0] + '!') + at[k][1]; });
    const fixed = s => s.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2'); // 고르기 목록의 범위는 $를 붙인다
    for (const s of all) { for (const c of s.cells.values()) if (c.f) c.f = fill(c.f, s.name); for (const l of s.lists) if (l.from?.[0] === '{') l.from = fixed(fill(l.from, s.name)); }
    return { all, at };
  }
  const files = o => Book.book(sheets(o).all);
  const api = { sheets, files };
  if (node) module.exports = api; else root.SettleBook = api;
})(globalThis);
