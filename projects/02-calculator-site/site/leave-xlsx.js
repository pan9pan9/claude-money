// 연차 관리대장 엑셀 파일. 계산은 모두 칸 수식이라 날짜와 직원을 바꾸면 따라온다. 셈은 leave.js와 같아야 하고 test-leave.js가 견준다
(root => {
  const node = typeof module === 'object', Book = node ? require('./xlsx.js') : root.Book, Leave = node ? require('./leave.js') : root.Leave;
  const NAVY = '1C2742', PAPER = 'F4F6FA', INPUT = 'FFF6D6', LINE = 'D9DEE8', GRAY = '667085', DATE = 'yyyy-mm-dd', HOME = ['관리대장', '사용기록', '일수표'], SERIAL = 25569, FIRST = 9, LOG = 5, LOGS = 500;
  const input = { color: '0000FF', fill: INPUT, line: 'E5D28A', box: 1 }, S = {
    title: { size: 16, bold: 1, color: 'FFFFFF', fill: NAVY, indent: 1 }, lead: { size: 10, color: 'FFFFFF', fill: NAVY, indent: 1 }, head: { size: 10, bold: 1, color: GRAY, fill: PAPER, line: LINE, h: 'center', wrap: 1 },
    name: { line: LINE, indent: 1, bold: 1 }, note: { size: 10, color: GRAY, line: LINE, indent: 1 }, no: { size: 10, color: GRAY, line: LINE, h: 'center' },
    text: { ...input, indent: 1 }, date: { ...input, h: 'center', fmt: DATE }, days: { ...input, h: 'right', fmt: 'General' }, choice: { ...input, h: 'center' },
    out: { line: LINE, h: 'right', fmt: 'General' }, left: { line: LINE, h: 'right', bold: 1, color: NAVY, fmt: 'General' }, when: { line: LINE, h: 'center', fmt: DATE }, dim: { size: 10, color: 'A0A7B4', line: LINE, h: 'center' }
  };
  const AZ = 'ABCDEFGHIJK';

  // o: { people: [{ name, hire, miss }], on: 기준일(비우면 오늘), by, month, unit, used: [{ at, name, days }] }
  function sheets(o) {
    const people = o.people.slice(0, 300), rows = Math.max(30, people.length + 20), end = FIRST + rows - 1, [MAIN, USED, TABLE] = HOME;
    const make = (name, more) => ({ name, cells: new Map(), tall: {}, merges: [], lists: [], ...more }), put = (s, ref, v, look) => s.cells.set(ref, typeof v === 'string' && v[0] === '=' ? { f: v.slice(1), s: look } : { v: v ?? null, s: look });
    const band = (s, title, lead) => { const last = AZ[s.cols.length - 1]; s.cols.forEach((_, i) => { put(s, AZ[i] + 1, i ? '' : title, S.title); put(s, AZ[i] + 2, i ? '' : lead, S.lead); }); s.merges.push(`A1:${last}1`, `A2:${last}2`); s.tall[1] = 34; s.tall[2] = 22; };
    const main = make(MAIN, { cols: [7, 16, 15, 11, 11, 12, 12, 12, 15, 15, 11], freeze: FIRST - 1, active: 'B' + FIRST, tab: 'FF7A2E', wide: 1 }), used = make(USED, { cols: [15, 16, 11, 44], freeze: LOG - 1 }), table = make(TABLE, { cols: [22, 18, 60] });

    band(main, '연차 관리대장', "노란 칸에 이름과 입사일을 쓰면 나머지는 저절로 계산돼요. 쓴 연차는 '사용기록' 시트에 적으세요.");
    [['기준일', o.on == null ? '=TODAY()' : o.on + SERIAL, S.date, '오늘 날짜가 저절로 들어가요. 다른 날로 보려면 날짜를 쓰세요.'], ['회사 기준', o.by === 'year' ? '회계연도' : '입사일', S.choice, '입사일 또는 회계연도. 칸을 누르고 화살표에서 고르세요.'],
      ['회계연도 시작 월', o.month || 1, S.choice, '회계연도를 골랐을 때만 써요. 1월 1일에 연차를 주면 1이에요.'], ['소수점 올림', o.unit || .1, S.choice, '입사 다음 회계연도의 비례 연차를 올리는 단위. 0.1일, 0.5일(반차), 1일.']].forEach(([name, v, look, note], i) => {
      const r = 3 + i; put(main, 'A' + r, name, S.name); put(main, 'B' + r, '', S.name); put(main, 'C' + r, v, look); for (const c of 'DEFGHIJK') put(main, c + r, c === 'D' ? note : '', S.note); main.merges.push(`A${r}:B${r}`, `D${r}:K${r}`); main.tall[r] = 21;
    });
    main.lists.push({ at: 'C4', from: '"입사일,회계연도"' }, { at: 'C5', from: '"1,2,3,4,5,6,7,8,9,10,11,12"' }, { at: 'C6', from: '"0.1,0.5,1"' });
    ['번호', '이름', '입사일', '첫해에 결근한 달', '근속(개월)', '생긴 연차', '쓴 연차', '남은 연차', '이번 연차 시작', '다음 연차', '회계 차수'].forEach((t, i) => put(main, AZ[i] + (FIRST - 1), t, S.head)); main.tall[FIRST - 1] = 32;
    const D = '$C$3', M = '$C$5', U = '$C$6', log = c => `${USED}!$${c}$${LOG}:$${c}$${LOG + LOGS - 1}`;
    // 그달에 같은 날이 없으면 다음 달 1일이 되게 두 날짜 가운데 앞의 것을 쓴다
    const after = (c, k) => `MIN(DATE(YEAR(${c}),MONTH(${c})+${k},DAY(${c})),DATE(YEAR(${c}),MONTH(${c})+${k}+1,1))`, term = c => `(YEAR(${c})-IF(MONTH(${c})<${M},1,0))`;
    for (let i = 0; i < rows; i++) {
      const r = FIRST + i, p = people[i], C = '$C' + r, E = 'E' + r, K = 'K' + r, on = f => `=IF(${C}="","",${f})`, opened = `AND(MONTH(${C})=${M},DAY(${C})=1)`;
      const month = `IF(${E}<12,MAX(0,MIN(${E},11)-N(D${r})),0)`, year = n => `MIN(25,15+INT((${n}-1)/2))`;
      const part = `MIN(15,ROUND(ROUNDUP(ROUND(15*(DATE(${term(C)}+1,${M},1)-${C})/(DATE(${term(C)}+1,${M},1)-DATE(${term(C)},${M},1))/${U},6),0)*${U},1))`;
      put(main, 'A' + r, i + 1, S.no); put(main, 'B' + r, p?.name ?? null, S.text); put(main, 'C' + r, p ? p.hire + SERIAL : null, S.date); put(main, 'D' + r, p?.miss || null, S.days);
      put(main, E, on(`MAX(0,(YEAR(${D})-YEAR(${C}))*12+MONTH(${D})-MONTH(${C})-IF(DAY(${D})<DAY(${C}),1,0))`), S.out);
      put(main, 'F' + r, on(`${month}+IF($C$4="회계연도",IF(${K}<1,0,IF(${opened},${year(K)},IF(${K}=1,${part},${year(`(${K}-1)`)}))),IF(${E}<12,0,${year(`INT(${E}/12)`)}))`), S.out);
      // 회계연도 기준으로 첫해를 막 넘긴 사람은, 첫해에 11일보다 많이 쓴 날이 비례 연차에서 쓴 것이다
      put(main, 'G' + r, on(`SUMIFS(${log('C')},${log('B')},$B${r},${log('A')},">="&I${r},${log('A')},"<="&${D})+IF(AND($C$4="회계연도",${K}=1,${E}>=12),MAX(0,SUMIFS(${log('C')},${log('B')},$B${r},${log('A')},"<"&I${r})-MAX(0,11-N(D${r}))),0)`), S.out);
      put(main, 'H' + r, on(`ROUND(F${r}-G${r},2)`), S.left);
      put(main, 'I' + r, on(`IF(${E}<12,${C},IF($C$4="회계연도",IF(${K}=1,${after(C, 12)},DATE(${term(D)},${M},1)),${after(C, `12*INT(${E}/12)`)}))`), S.when);
      put(main, 'J' + r, on(`MIN(IF(${E}<11,${after(C, `(${E}+1)`)},2958465),IF($C$4="회계연도",DATE(MAX(${term(D)},${term(C)})+1,${M},1),${after(C, `12*(INT(${E}/12)+1)`)}))`), S.when);
      put(main, K, on(`MAX(0,${term(D)}-${term(C)})`), S.dim);
    }

    band(used, '연차 사용기록', '쓴 날마다 한 줄씩 적으세요. 반차는 0.5로 적어요. 이름은 관리대장과 똑같이 써야 더해져요.'); used.tall[3] = 8;
    ['날짜', '이름', '일수', '메모'].forEach((t, i) => put(used, AZ[i] + (LOG - 1), t, S.head)); used.tall[LOG - 1] = 24;
    for (let i = 0; i < LOGS; i++) { const u = o.used?.[i], r = LOG + i; put(used, 'A' + r, u ? u.at + SERIAL : null, S.date); put(used, 'B' + r, u?.name ?? null, S.text); put(used, 'C' + r, u?.days ?? null, S.days); put(used, 'D' + r, u?.memo ?? null, S.text); }
    used.lists.push({ at: `B${LOG}:B${LOG + LOGS - 1}`, from: `${MAIN}!$B$${FIRST}:$B$${end}` });

    band(table, '근속별 연차 일수', '근로기준법 제60조. 지난 1년 동안 80% 이상 출근했을 때예요.'); table.tall[3] = 8;
    ['근속', '생기는 연차', '설명'].forEach((t, i) => put(table, AZ[i] + 4, t, S.head));
    [['1년 미만', '한 달에 1일', '한 달을 개근할 때마다 하루씩, 11일까지. 입사 1년이 되는 날 사라져요.'], ...Array.from({ length: 21 }, (_, i) => [`${i + 1}년`, Leave.yearly(i + 1), i ? i === 20 ? '25일이 가장 많아요. 그 뒤로는 늘지 않아요.' : '' : '1년을 채우고 다음 날에도 근무하면 생겨요.'])].forEach(([a, b, c], i) => { put(table, 'A' + (5 + i), a, S.name); put(table, 'B' + (5 + i), b, S.out); put(table, 'C' + (5 + i), c, S.note); });
    return [main, used, table];
  }
  const files = o => Book.book(sheets(o));
  const api = { HOME, FIRST, SERIAL, sheets, files };
  if (node) module.exports = api; else root.LeaveBook = api;
})(globalThis);
