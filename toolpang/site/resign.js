// 사직서. 문장 속 사유와 날짜를 눌러 바꾼다. 쓰는 동작과 저장은 sheet.js, 서명과 줄은 letter.js
(root => {
  const T = typeof module !== 'undefined' ? require('./sheet.js') : root.Sheet, { day, soon, parts, ro } = T, DAY = 864e5;
  const flat = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()), text = d => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  // 사유. [종이에 쓰는 말, 갈래] own 스스로, asked 회사가 권함, end 기간 끝
  const WHY = [['일신상의 사유', 'own'], ['이직', 'own'], ['건강 문제', 'care'], ['가족 돌봄', 'care'], ['학업', 'own'], ['계약 기간 만료', 'end'], ['회사의 권고', 'asked']];
  const kind = s => WHY.find(w => w[0] === (s || '').trim())?.[1] || (/권고|권유|감원|구조 ?조정/.test(s) ? 'asked' : /만료|정년/.test(s) ? 'end' : /건강|질병|병|치료|간호|간병|돌봄|육아|출산|임신/.test(s) ? 'care' : /체불|괴롭힘|성희롱|차별|최저임금/.test(s) ? 'wrong' : 'own');
  // 자주 고르는 퇴직일. 한 달 뒤, 이번 달 말일(열흘 넘게 남았을 때), 다음 달 말일
  function days(now = new Date()) { const t = flat(now), m = new Date(t.getFullYear(), t.getMonth() + 1, 0), n = new Date(t.getFullYear(), t.getMonth() + 2, 0), a = new Date(t.getFullYear(), t.getMonth() + 1, t.getDate()), one = a.getMonth() === (t.getMonth() + 1) % 12 ? a : n; return [['한 달 뒤', one], m - t > 10 * DAY && ['이번 달 말일', m], ['다음 달 말일', n]].filter((x, i, l) => x && l.findIndex(y => y && +y[1] === +x[1]) === i).map(([k, d]) => [`${k} (${d.getMonth() + 1}.${d.getDate()})`, text(d)]); }
  const left = (s, now = new Date()) => { const p = parts(s); return p && p[2] ? Math.round((new Date(p[0], p[1] - 1, p[2]) - flat(now)) / DAY) : null; };
  // 오른쪽 도움말. 근거: 고용보험법 제58조, 같은 법 시행규칙 별표 2(2026-12-28 확인), 민법 제660조
  function help(s, now = new Date()) {
    const out = [], k = kind(s.why), n = left(s.leave, now), p = parts(s.leave);
    if (s.why.trim()) out.push({ own: '스스로 그만두면 실업급여를 받기 어려워요. 임금 체불이나 괴롭힘처럼 정해진 사유가 있었다면 사실대로 쓰세요.', care: '질병이나 가족 간호는 회사가 휴직이나 업무 변경을 허락하지 않았을 때 실업급여를 받을 수 있어요. 진단서 같은 자료를 챙겨 두세요.', end: '계약 기간이 끝나 그만두는 것은 실업급여를 받을 수 있는 사유예요. 회사가 이미 끝을 알렸다면 사직서가 꼭 필요한지 물어보세요.', asked: '회사가 권해서 그만둔다면 이렇게 사실대로 쓰세요. ‘일신상의 사유’로 쓰면 실업급여를 받을 때 다툴 수 있어요.', wrong: '실업급여를 받을 수 있는 사유일 수 있어요. 급여명세서나 대화 기록 같은 자료를 챙겨 두세요.' }[k]);
    if (n !== null) { const w = '일월화수목금토'[new Date(p[0], p[1] - 1, p[2]).getDay()]; out.push(n < 0 ? `퇴직일이 ${-n}일 지난 날짜예요. 맞는지 확인하세요.` : `퇴직일은 ${n ? `${n}일 뒤 ` : '오늘, '}${w}요일이에요.${n < 30 ? ' 회사가 받아들이지 않으면 한 달쯤 지나야 효력이 생길 수 있어요. 날짜를 먼저 상의하세요.' : ''}`); } return out;
  }
  // 여백은 한 쪽에 들 만큼 스스로 줄인다(AIRS). 그래도 넘치면 글씨까지 줄이는 '한 장에 맞추기'를 권한다: [여백, 글씨]의 배율
  const AIRS = '1 .85 .7 .58', FITS = [[1, 1], [.58, .95], [.5, .9]];
  const blank = () => ({ v: 1, fit: 0, dept: '', pos: '', name: '', join: '', birth: '', why: '', leave: '', more: '', date: text(new Date()), co: '', to: '', sign: '', face: 'serif', on: [], boxes: ['담당', '팀장', '대표'] });
  const KEYS = ['dept', 'pos', 'name', 'join', 'birth', 'why', 'leave', 'more', 'co', 'to'], any = s => KEYS.some(k => s[k].trim()) || !!s.sign;
  function read(o) { const s = blank(); if (!o || o.v !== 1) return s; for (const k of [...KEYS, 'date']) if (typeof o[k] === 'string') s[k] = o[k].slice(0, k === 'more' ? T.LONG : 1000); if (/^data:image\/png;base64,/.test(o.sign)) s.sign = o.sign; if (o.face === 'sans') s.face = 'sans'; if (FITS[o.fit]) s.fit = o.fit; if (Array.isArray(o.on)) s.on = ['box', 'birth'].filter(k => o.on.includes(k)); if (Array.isArray(o.boxes)) s.boxes = s.boxes.map((b, i) => typeof o.boxes[i] === 'string' ? o.boxes[i].slice(0, 100) : b); return s; }
  const MORE = ['남은 기간 동안 맡은 일을 빠짐없이 인계하겠습니다.', '그동안 함께해 주셔서 감사합니다.'];
  // 쪽 끝에 걸리면 다음 쪽으로 내릴 덩이. 날짜부터 제출인, 받는 회사까지는 함께 내려간다. 덩이가 비면 한 쪽 밖의 글이 PDF에서 사라진다
  const blocks = e => [...['.rs-title', '.rs-table', '.rs-say', '.rs-more'].map(q => e.querySelector(q)).filter(Boolean).map((x, i) => i === 3 ? [x, x, false, null, true] : [x]), [e.querySelector('.rs-date'), e.querySelector('.rs-to')]];
  const api = { WHY, FITS, kind, days, left, help, blank, any, read, blocks, MORE, text };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // 저장할 때 아무것도 안 썼으면(demo) 손으로 적을 빈 양식이 된다
  function sheet(s, mode, act = {}) {
    const { el } = T, { rule, line, mark } = root.Letter, edit = mode === 'edit', demo = mode === 'demo', make = T.field(mode);
    const f = (o, k, ph, name, more = {}) => demo ? more.gap ? line(more.gap) : el('span', 'cv-v') : make(o, k, ph, name, more) || (more.gap ? line(more.gap) : el('span', 'cv-v'));
    const e = el('div', `cv-sheet is-resign is-${s.face}`); e.style.setProperty('--air', FITS[s.fit][0]); e.style.setProperty('--fit', FITS[s.fit][1]); if (!s.fit) e.dataset.airs = AIRS; const known = k => () => { const v = act.known?.()[k]; return v ? [k === 'birth' ? day(v) : v] : []; };
    if (s.on.includes('box')) { const b = el('div', 'rs-box', rule('t'), rule('m'), rule('b')); s.boxes.forEach((_, i) => { b.append(el('div', '', rule('l'), edit ? make(s.boxes, i, '담당', `결재 칸 ${i + 1}`) : el('span', 'cv-v', s.boxes[i]))); }); b.append(rule('r')); e.append(b); }
    e.append(el('h2', 'rs-title', '사직서'));
    const row = (name, v) => el('div', '', el('span', 'rs-k', name), v), cell = [row('소속', f(s, 'dept', '콘텐츠팀', '소속')), row('직위', f(s, 'pos', '매니저', '직위')), row('성명', f(s, 'name', '김하늘', '성명', { tips: known('name') })), row('입사일', f(s, 'join', '2023년 3월 2일', '입사일', { fix: day }))]; if (s.on.includes('birth')) cell.push(row('생년월일', f(s, 'birth', '1998년 3월 4일', '생년월일', { fix: day, tips: known('birth') })), row('', el('span', 'cv-v')));
    const table = el('div', 'rs-table', rule('t')); for (let i = 0; i < cell.length; i += 2) { const r = el('div', 'rs-row', cell[i], cell[i + 1], rule(i + 2 >= cell.length ? 'b' : 'm')); table.append(r); } e.append(table);
    const josa = el('span', 'rs-ro', ro(s.why || '사유')), body = el('p', 'rs-say', '본인은 ', f(s, 'why', '일신상의 사유', '사직 사유', { gap: 44, always: true, tips: WHY.map(w => w[0]) }), josa, ' ', el('span', 'rs-keep', f(s, 'leave', '2027년 1월 31일', '퇴직일', { gap: 52, always: true, fix: soon, tips: [...days(), T.calendar] }), '자로'), ' 사직하고자 이 사직서를 제출합니다.'); body.dataset.row = ''; e.append(body);
    if (!demo) { const m = make(s, 'more', MORE[0], '덧붙이는 말', { kind: 'text', tips: MORE }); if (m) e.append(el('p', 'rs-more', m)); }
    e.append(el('p', 'rs-date', demo ? el('span', 'cv-v', `${new Date().getFullYear()}년      월      일`) : f(s, 'date', text(new Date()), '작성일', { fix: soon, gap: 50 })));
    const by = el('div', 'rs-by', el('span', 'rs-k', '제출인'), f(s, 'name', '김하늘', '제출인', { cls: 'rs-name', gap: 32 }), mark(s, edit, act)); by.dataset.row = ''; e.append(by);
    const to = el('p', 'rs-to', f(s, 'co', '주식회사 오후상점', '회사 이름', { gap: 60, tips: known('co') }), ' ', demo ? el('span', 'cv-v', '대표이사 귀하') : make(s, 'to', '대표이사 귀하', '받는 사람', { tips: ['대표이사 귀하', '대표님 귀하', '인사팀 귀중'] }) || el('span', 'cv-v', '대표이사 귀하')); to.dataset.row = ''; e.append(to); return e;
  }
  api.sheet = sheet; root.Resign = api;
})(globalThis);
