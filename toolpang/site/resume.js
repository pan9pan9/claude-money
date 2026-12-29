// 이력서. 종이 위 글자를 눌러 바로 고친다. 화면, 미리보기, PDF가 모두 sheet() 하나로 그린다. 쓴 것은 이 기기에만 둔다
(root => {
  const T = typeof module !== 'undefined' ? require('./sheet.js') : root.Sheet, { date, phone, button } = T;
  // ---- 화면 없이 검사할 수 있는 셈 ----
  // 달 수. 시작 달과 끝 달을 모두 센다(2023.03~2023.05는 3개월)
  const month = s => { const m = /^(\d{4})\.(\d{2})/.exec(s || ''); return m ? m[1] * 12 + +m[2] - 1 : null; }, open = s => /^(현재|재직|재직 ?중|근무 ?중)$/.test((s || '').trim());
  function months(from, to, now = new Date()) { const a = month(from), b = open(to) ? now.getFullYear() * 12 + now.getMonth() : month(to); return a === null || b === null || b < a ? 0 : b - a + 1; }
  const long = n => !n ? '' : [Math.floor(n / 12) && Math.floor(n / 12) + '년', n % 12 && n % 12 + '개월'].filter(Boolean).join(' ');
  // 겹친 기간은 한 번만 센다
  function total(list, now = new Date()) { const on = new Set(); for (const { from, to } of list) { const n = months(from, to, now), a = month(from); for (let i = 0; i < n; i++) on.add(a + i); } return on.size; }

  // ---- 항목. kind: long 하는 일까지, mid 한 줄, short 짧은 한 줄, text 글 ----
  const DOES = ['맡은 일과 결과를 숫자로 적어 보세요', '예: 뉴스레터 구독자 1만 2천 명 → 2만 6천 명'];
  const PARTS = [
    { id: 'career', name: '경력', kind: 'long', to: ['현재'], ph: [['2023.03', '현재', '오후상점', '콘텐츠팀 매니저', ['뉴스레터를 맡아 구독자를 1만 2천 명에서 2만 6천 명으로 늘렸습니다', '글 하나를 내는 데 걸리는 시간을 3주에서 2주로 줄였습니다']], ['2021.01', '2023.02', '한낮출판', '편집팀 사원', ['단행본 6권의 편집과 온라인 소개글을 맡았습니다']]] },
    { id: 'edu', name: '학력', kind: 'mid', to: ['재학', '휴학'], c: ['졸업', '졸업 예정', '재학', '휴학', '수료', '중퇴'], ph: [['2016.03', '2020.08', '한빛대학교', '국어국문학과', null, '졸업']] },
    { id: 'cert', name: '자격증', kind: 'short', ph: [['2022.06', null, '컴퓨터활용능력 1급', '대한상공회의소'], ['2019.08', null, '운전면허 1종 보통', '경찰청']] },
    { id: 'lang', name: '어학', kind: 'short', ph: [['2025.11', null, 'TOEIC', '870점']] },
    { id: 'award', name: '수상', kind: 'short', ph: [['2024.12', null, '올해의 콘텐츠상', '오후상점']] },
    { id: 'activity', name: '활동', kind: 'long', to: ['현재'], ph: [['2018.03', '2019.02', '교내 신문사', '취재 기자', ['한 달에 두 번 기획 기사를 썼습니다']]] },
    { id: 'army', name: '병역', kind: 'mid', b: ['만기전역', '의병전역', '소집해제', '면제', '미필'], ph: [['2017.01', '2018.10', '육군 병장', '만기전역']] },
    { id: 'skill', name: '기술', kind: 'text', ph: '엑셀(피벗 테이블, 함수), 피그마, 구글 애널리틱스' },
    { id: 'pr', name: '자기소개', kind: 'text', ph: '지원한 까닭과 잘하는 일을 짧게 적어 보세요.' },
  ];
  // 아무것도 안 쓰고 저장하면 나오는 빈 양식. 예시 인물은 넣지 않는다(모르고 그대로 낼 수 있다). 항목마다 [칸 이름, 폭 mm]들과 빈 줄 수. 폭을 더하면 170
  const HEAD = ['이름', '지원 분야', '생년월일', '연락처', '이메일', '주소'];
  const FORM = {
    career: [[['기간', 40], ['회사', 40], ['부서와 직책', 36], ['한 일', 54]], 3], edu: [[['기간', 40], ['학교', 40], ['전공', 54], ['졸업 여부', 36]], 3], cert: [[['날짜', 40], ['자격증', 76], ['발급한 곳', 54]], 3], lang: [[['날짜', 40], ['시험', 76], ['점수', 54]], 2],
    award: [[['날짜', 40], ['상 이름', 76], ['준 곳', 54]], 2], activity: [[['기간', 40], ['이름', 40], ['한 일', 90]], 2], army: [[['기간', 40], ['군별과 계급', 76], ['전역 구분', 54]], 1], skill: [[], 1], pr: [[], 2],
  };
  const ROW = 11; // 빈 줄 하나의 높이(mm). 손으로 쓸 수 있게 글씨 크기와 따로 정한다
  const TONES = [['먹색', '#151a23'], ['남색', '#1f3f8f'], ['초록', '#17614a'], ['자주', '#8a2346'], ['갈색', '#7a4a1c']];
  const item = () => ({ from: '', to: '', a: '', b: '', c: '', does: [''] });
  const blank = () => ({ v: 1, name: '', role: '', birth: '', phone: '', mail: '', addr: '', lead: '', pic: '', tone: 0, fit: 0, on: ['career', 'edu', 'cert'], skill: '', pr: '', ...Object.fromEntries(PARTS.filter(p => p.kind !== 'text').map(p => [p.id, p.ph.map(item)])) });
  // 저장해 둔 것은 모양이 맞는 것만 받는다
  function read(o) {
    const s = blank(); if (!o || o.v !== 1) return s; const str = (v, n = 1000) => typeof v === 'string' ? v.slice(0, n) : '';
    for (const k of ['name', 'role', 'birth', 'phone', 'mail', 'addr', 'lead', 'skill', 'pr']) s[k] = str(o[k], T.LONG); if (/^data:image\/jpeg;base64,/.test(o.pic)) s.pic = o.pic; if (TONES[o.tone]) s.tone = o.tone; if (FITS[o.fit]) s.fit = o.fit;
    if (Array.isArray(o.on)) s.on = PARTS.map(p => p.id).filter(id => o.on.includes(id));
    for (const p of PARTS) if (p.kind !== 'text' && Array.isArray(o[p.id]) && o[p.id].length) s[p.id] = o[p.id].slice(0, 500).map(x => ({ from: str(x?.from), to: str(x?.to), a: str(x?.a), b: str(x?.b), c: str(x?.c), does: Array.isArray(x?.does) && x.does.length ? x.does.slice(0, 500).map(t => str(t, T.LONG)) : [''] })); return s;
  }
  // 여백과 글씨를 조금씩 줄이는 단계. 한 장에 맞출 때 앞에서부터 맞는 것을 쓴다
  const FITS = [[1, 1], [.86, 1], [.72, .97], [.6, .94], [.5, .9]];
  const full = x => [x.from, x.to, x.a, x.b, x.c, ...x.does].some(t => t.trim());
  const any = s => ['name', 'role', 'birth', 'phone', 'mail', 'addr', 'lead', 'pic', 'skill', 'pr'].some(k => s[k].trim()) || PARTS.some(p => p.kind !== 'text' && s[p.id].some(full));

  const api = { date, phone, months, long, total, blank, read, full, any, PARTS, TONES, FITS, HEAD, FORM, ROW };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ---- 종이 그리기. mode: edit 쓰는 화면, out 저장할 것(빈칸은 뺀다), demo 아무것도 안 썼을 때의 빈 양식 ----
  const { el } = T;
  function sheet(s, mode, act = {}) {
    const edit = mode === 'edit', f = T.field(mode), root = el('div', 'cv-sheet is-resume'); root.style.setProperty('--tone', TONES[s.tone][1]); root.style.setProperty('--air', FITS[s.fit][0]); root.style.setProperty('--fit', FITS[s.fit][1]);
    if (mode === 'demo') return form(root, s);
    // 맨 위
    const id = el('div', 'cv-id', wrap('p', 'cv-name', f(s, 'name', '김하늘', '이름')), wrap('p', 'cv-role', f(s, 'role', '콘텐츠 마케터', '지원하는 일')));
    const tel = [['birth', '생년월일', '1998.03.04', { fix: date, mode: 'decimal' }], ['phone', '연락처', '010-1234-5678', { fix: phone, mode: 'tel' }], ['mail', '이메일', 'haneul@email.com', { mode: 'email' }], ['addr', '주소', '서울시 마포구']].map(([k, name, ph, more]) => { const v = f(s, k, ph, name, more); return v && el('div', '', el('span', 'cv-k', name), v); }).filter(Boolean);
    const top = el('div', 'cv-top', el('div', 'cv-who', id, tel.length ? el('div', 'cv-tel', ...tel) : null)); if (edit || s.pic) top.append(pic()); root.append(top);
    const lead = wrap('p', 'cv-lead', f(s, 'lead', '작은 브랜드의 이야기를 글로 전해 온 4년 차 마케터입니다. 독자가 끝까지 읽는 글을 쓰고, 숫자로 확인하며 고칩니다.', '한 줄 소개', { kind: 'text' })); if (lead) { lead.dataset.b = ''; root.append(lead); }
    function pic() {
      const b = el('div', 'cv-pic' + (s.pic ? ' has-pic' : '')); if (s.pic) { const i = el('img'); i.className = 'cv-img'; i.src = s.pic; i.alt = '사진'; b.append(i); } if (!edit) return b;
      const i = el('input'); i.type = 'file'; i.accept = 'image/*,.heic'; i.addEventListener('change', () => i.files[0] && act.pic(i.files[0])); b.append(el('label', '', i, s.pic ? null : T.icon('photo'), el('span', '', s.pic ? '바꾸기' : '사진 넣기')));
      if (s.pic) { const x = el('button', 'cv-pic-x', T.icon('trash')); x.type = 'button'; x.title = '사진 빼기'; x.setAttribute('aria-label', '사진 빼기'); x.addEventListener('click', () => act.pic(null)); b.append(x); } return b;
    }
    function wrap(tag, cls, kid) { return kid && el(tag, cls, kid); }
    // 항목들
    for (const p of PARTS) {
      if (!s.on.includes(p.id)) continue; const part = el('section', `cv-part is-${p.kind}`, el('i', 'cv-rule')), head = el('div', 'cv-part-head', el('h2', '', p.name)); part.dataset.id = p.id;
      if (p.kind === 'text') { const t = wrap('p', 'cv-text', f(s, p.id, p.ph, p.name, { kind: 'text' })); if (!t) continue; part.append(head, t); root.append(part); continue; }
      const list = edit ? s[p.id] : s[p.id].filter(full); if (!list.length) continue;
      if (p.id === 'career') { const sum = el('span', 'cv-sum'); sum.dataset.sum = ''; head.append(sum); } if (edit) head.append(button('cv-add', [T.icon('plus'), '더하기'], () => act.add(p), p.name + ' 더하기')); part.append(head);
      list.forEach((x, i) => {
        const ph = p.ph[Math.min(i, p.ph.length - 1)], row = el('div', 'cv-item'), when = el('div', 'cv-when'), from = f(x, 'from', ph[0], `${p.name} ${i + 1} ${p.kind === 'short' ? '날짜' : '시작'}`, { fix: date, mode: 'decimal' }), to = p.kind === 'short' ? null : f(x, 'to', ph[1], `${p.name} ${i + 1} 끝`, { fix: date, tips: p.to });
        when.append(...[from, from && to ? el('span', 'cv-dash', '–') : null, to].filter(Boolean)); if (p.id === 'career') { const l = el('span', 'cv-long'); l._x = x; when.append(l); }
        const what = el('div', 'cv-what'), one = [f(x, 'a', ph[2], `${p.name} ${i + 1} ${{ career: '회사', edu: '학교', activity: '이름' }[p.id] || '이름'}`, { cls: 'cv-a' }), f(x, 'b', ph[3], `${p.name} ${i + 1} ${{ career: '부서와 직책', edu: '전공' }[p.id] || '내용'}`, { cls: 'cv-b', tips: p.b }), p.c ? f(x, 'c', ph[5], `${p.name} ${i + 1} 졸업 여부`, { cls: 'cv-c', tips: p.c }) : null].filter(Boolean); if (one.length) what.append(el('div', 'cv-line1', ...one));
        if (p.kind === 'long') { const does = el('ul', 'cv-does'), many = x.does.map((_, n) => ({ o: x.does, n, ph: ph[4][n] || '맡은 일이나 결과를 적어 보세요' })); if (edit && x.does.length === 1 && !x.does[0] && ph[4].length > 1 && i === 0) { x.does.push(''); many.push({ o: x.does, n: 1, ph: ph[4][1] }); }
          for (const d of many) { const v = f(d.o, d.n, d.ph, `${p.name} ${i + 1} 한 일`, { kind: 'line', x, n: d.n }); if (v) does.append(el('li', '', el('i', 'cv-dot'), v)); } if (does.children.length) what.append(does); }
        row.append(when, what); if (edit) row.append(T.acts(`${p.name} ${i + 1}`, i && (() => act.move(p, i, -1)), s[p.id][i + 1] && (() => act.move(p, i, 1)), () => act.drop(p, i))); part.append(row);
      }); root.append(part);
    }
    sums(root, s); return root;
  }
  // 빈 양식. 고른 항목마다 칸 이름과 빈 줄만 있다
  function form(root, s) {
    const rule = c => el('i', 'cv-rule ' + c); root.classList.add('is-form');
    root.append(el('div', 'cv-top', el('div', 'cv-who', el('p', 'cv-name', '이력서'), el('div', 'cv-tel', ...HEAD.map(k => el('div', '', el('span', 'cv-k', k))))), el('div', 'cv-pic', ...['t', 'b', 'l', 'r'].map(rule), el('span', 'cv-pic-ph', '사진'))));
    for (const p of PARTS) {
      if (!s.on.includes(p.id)) continue; const [cols, n] = FORM[p.id], part = el('section', 'cv-part', rule(''), el('div', 'cv-part-head', el('h2', '', p.name)));
      if (cols.length) { const names = el('div', 'cv-cols', ...cols.map(([k]) => el('span', 'cv-k', k))); names.style.gridTemplateColumns = cols.map(c => c[1] + 'fr').join(' '); part.append(names); }
      for (let i = 0; i < n; i++) { const row = el('div', 'cv-row', cols.length ? rule('t') : null); row.style.height = `calc(var(--u)*${ROW})`; part.append(row); } root.append(part);
    } return root;
  }
  // 근무 기간과 모두 더한 경력
  function sums(e, s) { e.querySelectorAll('.cv-long').forEach(l => { l.textContent = long(months(l._x.from, l._x.to)); }); const t = e.querySelector('[data-sum]'); if (t) { const n = s.career.filter(x => months(x.from, x.to)).length; t.textContent = n > 1 ? '총 ' + long(total(s.career)) : ''; } }

  // 쪽 끝에 걸리면 함께 내릴 덩이들: [내릴 것, 그 덩이의 끝]
  function blocks(e) {
    const out = [[e.querySelector('.cv-top')]], lead = e.querySelector('.cv-lead'); if (lead) out.push([lead]);
    e.querySelectorAll('.cv-part').forEach(p => { if (p.querySelector('.cv-text,.cv-row')) return out.push([p]); p.querySelectorAll('.cv-item').forEach((x, i) => { const li = [...x.querySelectorAll('li')]; out.push([i ? x : p, li[0] || x], ...li.slice(1).map(l => [l])); }); }); return out;
  }
  api.sheet = sheet; api.blocks = blocks; api.sums = sums; root.Resume = api;
})(globalThis);
