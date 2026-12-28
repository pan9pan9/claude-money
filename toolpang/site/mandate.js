// 위임장. 맡길 일을 고르면 하는 일이 채워진다. 쓰는 동작과 저장은 sheet.js, 서명과 줄은 letter.js
(root => {
  const T = typeof module !== 'undefined' ? require('./sheet.js') : root.Sheet, { day, soon, parts, phone } = T, LAW = 'https://www.law.go.kr/법령/';
  // 맡길 일. what 대상의 이름, ph 예시, does 채워 넣을 말, help 오른쪽 도움말. 근거는 README의 '위임장'(2026-12-28 확인)
  const KINDS = [
    { id: 'car', name: '자동차 등록', what: '차량번호', ph: '12가 3456', does: ['자동차 이전등록 신청', '신청 서류의 작성과 제출', '자동차등록증 수령'], help: ['위임하는 사람의 신분증 사본을 함께 내야 해요. 회사 차라면 법인인감증명서를 내요.'] },
    { id: 'home', name: '부동산 계약', what: '부동산 주소', ph: '서울시 마포구 하늘로 12, 302호', does: ['임대차 계약 체결', '계약서 작성과 서명·날인'], help: ['상대방이 인감도장과 인감증명서를 찾을 수 있어요. 무엇이 필요한지 먼저 물어보세요.', '계약금이나 보증금을 대신 받아도 되는지도 적어 두세요.'] },
    { id: 'reg', name: '등기 신청', what: '부동산 주소', ph: '서울시 마포구 하늘로 12, 302호', does: ['소유권이전등기 신청', '신청 서류의 작성과 제출', '등기필정보 수령'], help: ['집을 넘겨주는 사람은 위임장에 인감도장을 찍고, 발행한 지 3개월이 안 된 인감증명서를 함께 내야 해요.'] },
    { id: 'bank', name: '은행 업무', what: '은행과 계좌', ph: '하늘은행 123-456-789012', does: ['통장 재발급 신청과 수령', '거래내역서 발급'], help: ['은행마다 받는 서류가 달라요. 이 위임장을 받는지 지점에 먼저 물어보세요.'] },
    { id: 'take', name: '서류·물건 받기', what: '받을 것', ph: '졸업증명서 2통', does: ['신청서 작성과 제출', '서류나 물건의 수령'], help: ['받으러 가는 사람의 신분증을 챙기세요. 내주는 곳에 정해진 위임장이 있는지도 먼저 물어보세요.'] },
    { id: 'meet', name: '회의 참석', what: '회의 이름', ph: '2027년 정기총회', does: ['회의 참석', '안건에 대한 의결권 행사'], help: ['대리인이 될 수 있는 사람을 정해 둔 모임도 있어요. 소집 안내문을 먼저 보세요.'] },
    { id: 'office', name: '주민센터 서류', help: ['이 종이 대신 정해진 서식을 쓰세요. 주민센터에도 있고, 아래에서 받을 수도 있어요.', { links: [['인감증명서 위임장', LAW + '인감증명법시행령'], ['등본·초본 위임용 신청서', LAW + '주민등록법시행규칙'], ['그 밖의 민원 위임장', LAW + '민원처리에관한법률시행규칙']] }, '가족관계증명서도 정해진 위임장이 있고, 위임하는 사람의 신분증 사본이 필요해요.'] },
  ];
  const kindOf = s => KINDS.find(k => k.id === s.kind), text = d => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, filled = s => s.does.map(d => d.trim()).filter(Boolean);
  // 일을 고른다. 채워 준 말은 새 말로 바꾸고, 처음 고를 때 이미 쓴 말은 둔다. 쓴 것이 없어지면 true
  function choose(s, id) {
    const k = KINDS.find(x => x.id === id), old = kindOf(s), was = filled(s), own = was.length && was.join('\n') !== (old?.does || []).join('\n'); if (!k || k === old) return false; s.kind = id; if (!k.does) return false;
    if (own && !old?.does) return false; const lost = !!(own || s.what.trim()); s.what = ''; s.does = [...k.does]; return lost;
  }
  const P = ['name', 'birth', 'addr', 'phone'], A = [...P, 'rel'], B = [...P, 'co', 'no', 'ceo'], ON = ['term', 'to', 'rrn'], make = l => Object.fromEntries(l.map(k => [k, '']));
  // 한 장에 맞추기: [여백, 글씨]의 배율
  const FITS = [[1, 1], [.84, .96], [.7, .9]];
  const blank = () => ({ v: 1, kind: '', what: '', does: [''], from: '', until: '', date: text(new Date()), a: make(A), b: make(B), to: '', sign: '', face: 'serif', fit: 0, who: 'me', on: [] });
  const any = s => [s.what, ...s.does, s.from, s.until, s.to, ...Object.values(s.a), ...Object.values(s.b)].some(x => x.trim()) || !!s.sign;
  function read(o) {
    const s = blank(), str = (x, n = 1000) => typeof x === 'string' ? x.slice(0, n) : ''; if (!o || o.v !== 1) return s; for (const k of ['what', 'from', 'until', 'to']) s[k] = str(o[k]); if (typeof o.date === 'string') s.date = str(o.date); for (const k of A) s.a[k] = str(o.a?.[k]); for (const k of B) s.b[k] = str(o.b?.[k]);
    if (KINDS.some(k => k.id === o.kind)) s.kind = o.kind; if (Array.isArray(o.does)) s.does = o.does.filter(x => typeof x === 'string').slice(0, 500).map(x => x.slice(0, T.LONG)); if (!s.does.length) s.does = ['']; if (/^data:image\/png;base64,/.test(o.sign)) s.sign = o.sign; if (o.face === 'sans') s.face = 'sans'; if (FITS[o.fit]) s.fit = o.fit; if (o.who === 'firm') s.who = 'firm'; if (Array.isArray(o.on)) s.on = ON.filter(k => o.on.includes(k)); return s;
  }
  function help(s, now = new Date()) {
    const out = [...kindOf(s)?.help || []], p = s.on.includes('term') && parts(s.until), who = s.who === 'firm' ? s.b.co : s.b.name;
    if (s.on.includes('rrn')) out.push('주민등록번호는 이 기기에 남지 않게 빈칸으로 두었어요. 저장한 뒤 손으로 적으세요.');
    if (p && p[2] && new Date(p[0], p[1] - 1, p[2]) < new Date(now.getFullYear(), now.getMonth(), now.getDate())) out.push('위임 기간이 이미 지났어요. 날짜를 확인하세요.');
    if (!s.a.name.trim() && (s.sign || who.trim())) out.push('위임받는 사람의 이름을 비운 채로 건네지 마세요. 다른 사람이 쓸 수 있어요.'); return out;
  }
  // 두 사람의 칸. [이름, 값이 든 곳, 열쇠, 예시, 더]. 줄마다 하나나 둘. 한글파일과 워드도 이것을 쓴다
  const id = (s, o, ph) => s.on.includes('rrn') ? ['주민등록번호', null] : ['생년월일', o, 'birth', ph, { fix: day }];
  const giver = s => s.who === 'firm' ? [[['회사 이름', s.b, 'co', '주식회사 오후상점'], ['사업자번호', s.b, 'no', '123-45-67890']], [['주소', s.b, 'addr', '서울시 성동구 구름로 7']], [['대표자', s.b, 'ceo', '김하늘'], ['연락처', s.b, 'phone', '02-123-4567', { fix: phone, mode: 'tel' }]]] : [[['성명', s.b, 'name', '김하늘'], id(s, s.b, '1998년 3월 4일')], [['주소', s.b, 'addr', '서울시 마포구 하늘로 12, 302호']], [['연락처', s.b, 'phone', '010-1234-5678', { fix: phone, mode: 'tel' }]]];
  const taker = s => [[['성명', s.a, 'name', '박서윤'], id(s, s.a, '1996년 8월 21일')], [['주소', s.a, 'addr', '서울시 마포구 하늘로 12, 302호']], [['연락처', s.a, 'phone', '010-2345-6789', { fix: phone, mode: 'tel' }], ['관계', s.a, 'rel', '배우자', { tips: ['배우자', '자녀', '부모', '형제자매', '직원'] }]]];
  const say = s => `${s.who === 'firm' ? '당사는' : '본인은'} 위 사람을 대리인으로 정하고 아래의 일을 위임합니다.`;
  const api = { KINDS, FITS, kindOf, choose, blank, any, read, help, giver, taker, say, filled, text };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // 저장할 때 아무것도 안 썼으면(demo) 손으로 적을 빈 양식이 된다. 빈칸은 어느 때나 손으로 적을 자리로 남는다
  function sheet(s, mode, act = {}) {
    const { el, button } = T, { rule, line, mark } = root.Letter, edit = mode === 'edit', demo = mode === 'demo', field = T.field(mode), k = kindOf(s), known = act.known?.() || {}, none = () => el('span', 'cv-v');
    const f = (o, key, ph, name, more = {}) => (demo ? null : field(o, key, ph, name, more)) || (more.gap ? line(more.gap) : none()), block = e => { e.dataset.block = ''; return e; };
    const e = el('div', `cv-sheet is-resign is-mandate is-${s.face}`), [air, fit] = FITS[s.fit]; e.style.setProperty('--air', air); e.style.setProperty('--fit', fit); e.append(block(el('h2', 'rs-title', '위임장')));
    const table = (name, sub, rows) => { const t = el('div', 'rs-table', rule('t')); rows.forEach((r, i) => t.append(block(el('div', 'rs-row' + (r.length < 2 ? ' is-full' : ''), ...r, rule(i === rows.length - 1 ? 'b' : 'm'))))); e.append(block(el('p', 'md-head', name, sub ? el('span', 'md-sub', sub) : edit ? button('cv-add', [T.icon('plus'), '더하기'], act.more, '하는 일 더하기') : null)), t); }, cell = (name, ...v) => el('div', '', el('span', 'rs-k', name), ...v);
    const people = (rows, who, own) => rows.map(r => r.map(([name, o, key, ph, more = {}]) => cell(name, o ? f(o, key, ph, `${who} ${name}`, { ...more, ...own && known[key] ? { tips: [key === 'birth' ? day(known[key]) : known[key]] } : {} }) : edit ? el('span', 'md-hand', '손으로 적는 칸') : none())));
    table('위임하는 사람', '위임인', people(giver(s), '위임하는 사람', true)); table('위임받는 사람', '대리인', people(taker(s), '위임받는 사람'));
    e.append(block(el('p', 'rs-say', say(s))));
    // 하는 일. 둘이 넘으면 번호를 붙인다
    const list = el('div', 'md-does'), many = edit ? s.does : demo ? [] : filled(s), choices = () => KINDS.map(x => () => { const b = button('', x.name, () => act.kind(x.id)); b.tabIndex = -1; b.addEventListener('pointerdown', q => q.preventDefault()); return b; });
    many.forEach((d, n) => { const v = edit ? field(s.does, n, k?.does?.[n] || (n ? '' : '맡길 일을 적으세요'), `위임하는 일 ${n + 1}`, { kind: 'line', x: s, n, tips: n || k?.does ? null : choices }) : el('span', 'cv-v', d); list.append(el('div', 'md-do', many.length > 1 ? el('span', 'md-no', `${n + 1}.`) : null, v)); }); if (!many.length) list.classList.add('is-blank');
    const rows = []; if (k?.what || s.what.trim()) rows.push([cell(k?.what || '대상', f(s, 'what', k?.ph || '', k?.what || '대상'))]); rows.push([cell('하는 일', list)]);
    if (s.on.includes('term')) rows.push([cell('위임 기간', el('span', 'md-term', el('span', 'rs-keep', f(s, 'from', text(new Date()), '시작하는 날', { gap: 40, fix: soon, tips: [['오늘', text(new Date())], T.calendar] }), '부터'), ' ', el('span', 'rs-keep', f(s, 'until', '2027년 1월 31일', '끝나는 날', { gap: 40, fix: soon, tips: [T.calendar] }), '까지')))]);
    table('위임하는 일', '', rows);
    e.append(block(el('p', 'rs-date', demo ? el('span', 'cv-v', `${new Date().getFullYear()}년      월      일`) : f(s, 'date', text(new Date()), '작성일', { fix: soon, gap: 50 }))));
    const firm = s.who === 'firm', by = block(el('div', 'rs-by', el('span', 'rs-k', firm ? '대표자' : '위임하는 사람'), f(s.b, firm ? 'ceo' : 'name', '김하늘', firm ? '대표자 이름' : '위임하는 사람 이름', { cls: 'rs-name', gap: 32 }), mark(s, edit, act))); by.dataset.row = ''; e.append(by);
    if (s.on.includes('to')) { const to = block(el('p', 'rs-to', f(s, 'to', '하늘은행 마포지점 귀중', '내는 곳', { gap: 70 }), demo || !edit && !s.to.trim() ? ' 귀중' : '')); to.dataset.row = ''; e.append(to); } return e;
  }
  // 쪽 끝에 걸리면 다음 쪽으로 내릴 덩이. 하는 일은 하나씩 나뉘고, 날짜부터 서명, 내는 곳까지는 함께 내려간다
  const blocks = e => { const l = [...e.querySelectorAll('[data-block]')], i = l.findIndex(x => x.matches('.rs-date')); return [...l.slice(0, i).flatMap(x => { const d = [...x.querySelectorAll('.md-do')]; return d.length > 1 ? [[x, d[0]], ...d.slice(1).map(y => [y])] : [[x]]; }), [l[i], l.at(-1)]]; };
  Object.assign(api, { sheet, blocks }); root.Mandate = api;
})(globalThis);
