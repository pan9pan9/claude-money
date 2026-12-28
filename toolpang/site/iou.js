// 차용증. 금액, 이자, 갚는 방법을 정하면 날짜마다 갚을 돈을 셈해 종이에 넣는다. 법과 셈의 근거는 README의 '차용증'. 쓰는 동작과 저장은 sheet.js, 서명은 letter.js
(root => {
  const node = typeof module !== 'undefined', T = node ? require('./sheet.js') : root.Sheet, { won, comma, hangul, day, soon, parts, phone, after } = T, text = p => `${p[0]}년 ${p[1]}월${p[2] ? ` ${p[2]}일` : ''}`, today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()]; };
  // 이자제한법 제2조와 최고이자율 규정: 연 20%, 원금 10만 원 미만은 빼고. 증여: 상속세및증여세법 제41조의4, 적정이자율 4.6%, 한 해 이익 1천만 원부터
  const CAP = 20, SMALL = 1e5, FAIR = 4.6, GIFT = 1e7, FITS = [[1, 1], [.84, .96], [.68, .9]], WHO = ['name', 'birth', 'addr', 'phone'], ONE = ['amount', 'lend', 'rate', 'due', 'first', 'times', 'late', 'bank', 'more', 'date'], ON = ['plan', 'late', 'bank', 'more', 'rrn'], make = l => Object.fromEntries(l.map(k => [k, '']));
  const PICK = { free: [['no', '있음'], ['yes', '없음']], way: [['once', '한 번에'], ['split', '나눠서']], pay: [['month', '달마다'], ['end', '갚는 날 함께']], even: [['main', '원금을 똑같이'], ['all', '낼 돈을 똑같이']] };
  const blank = () => ({ v: 1, ...make(ONE), date: text(today()), lend: text(today()), free: 'no', way: 'once', pay: 'month', even: 'main', on: ['plan', 'late', 'bank'], a: make(WHO), b: make(WHO), sign: '', face: 'serif', fit: 0 });
  const any = s => ONE.some(k => k !== 'date' && k !== 'lend' && s[k].trim()) || [...Object.values(s.a), ...Object.values(s.b)].some(x => x.trim()) || !!s.sign;
  function read(o) {
    const s = blank(), str = (x, n = 1000) => typeof x === 'string' ? x.slice(0, n) : ''; if (!o || o.v !== 1) return s; for (const k of ONE) if (typeof o[k] === 'string') s[k] = str(o[k], k === 'more' ? T.LONG : 1000); for (const k of WHO) { s.a[k] = str(o.a?.[k]); s.b[k] = str(o.b?.[k]); }
    for (const [k, l] of Object.entries(PICK)) if (l.some(x => x[0] === o[k])) s[k] = o[k]; if (Array.isArray(o.on)) s.on = ON.filter(k => o.on.includes(k)); if (/^data:image\/png;base64,/.test(o.sign)) s.sign = o.sign; if (o.face === 'sans') s.face = 'sans'; if (FITS[o.fit]) s.fit = o.fit; return s;
  }

  // ---- 셈 ----
  const pct = v => { const m = /^\s*(?:연\s*)?(\d+(?:\.\d+)?)\s*%?\s*$/.exec(v); return m ? Number(m[1]) : null; }, tidy = v => { const n = won(v); return n === null ? v : comma(n); }, bare = v => { const n = pct(v); return n === null ? v : String(n); };
  const many = v => { const m = /^\s*(\d{1,3})\s*(?:번|회|개월|달)?\s*$/.exec(v); return m && +m[1] > 0 && +m[1] <= 360 ? +m[1] : null; }, full = v => { const p = parts(v); return p?.length === 3 ? p : null; }, at = p => Date.UTC(p[0], p[1] - 1, p[2]) / 864e5;
  // 두 날짜 사이의 [온 달 수, 남은 날 수]
  function between(a, b) { let m = (b[0] - a[0]) * 12 + b[1] - a[1]; if (at(after(...a, m)) > at(b)) m--; return [m, at(b) - at(after(...a, m))]; }
  // 이자: 한 달은 열두 달의 하나, 한 달이 안 되는 날은 365일로 나눈다. 원 아래는 버린다
  const interest = (left, rate, m, d = 0) => Math.floor(left * rate / 100 * (m / 12 + d / 365) + 1e-6), rateOf = s => s.free === 'yes' ? 0 : pct(s.rate), firstOf = s => full(s.first) || (!s.first.trim() && full(s.lend) ? after(...full(s.lend), 1) : null);
  // 갚는 표. 아직 셈할 수 없으면 null. 줄: { d 날짜, p 원금, i 이자, left 남은 원금 }
  function plan(s) {
    const P = won(s.amount), r = rateOf(s), a = full(s.lend); if (!(P > 0) || r === null || !a || !Number.isInteger(P)) return null; const rows = []; let left = P;
    const add = (d, p, i) => { left -= p; rows.push({ d, p, i, left }); };
    if (s.way === 'once') {
      const b = full(s.due); if (!b || at(b) <= at(a)) return null; const [m, d] = between(a, b); if (m > 600) return null; if (!r || s.pay === 'end') add(b, P, interest(P, r, m, d)); else { const whole = d ? m : m - 1; for (let k = 1; k <= whole; k++) add(after(...a, k), 0, interest(P, r, 1)); add(b, P, interest(P, r, d ? 0 : 1, d)); }
    } else {
      const n = many(s.times), f = firstOf(s); if (!n || !f || at(f) <= at(a)) return null; const x = r / 1200, level = s.even === 'all' && r ? Math.floor(P * x / (1 - (1 + x) ** -n)) : 0;
      for (let k = 0; k < n; k++) { const std = interest(left, r, 1), i = k ? std : interest(left, r, ...between(a, f)), p = k === n - 1 ? left : level ? Math.min(left, level - std) : Math.floor(P / n); add(after(...f, k), p, i); }
    }
    const sum = rows.reduce((t, x) => t + x.i, 0); return { rows, principal: P, interest: sum, total: P + sum };
  }
  // 종이에 적는 갚는 약속. 문장 속의 칸은 [열쇠]로 적는다. 한글파일과 워드도 이것을 쓴다
  function terms(s) {
    const out = [], on = k => s.on.includes(k), free = s.free === 'yes'; out.push(['이자', free ? ['이자 없이 빌린다.'] : ['연 ', ['rate'], '%']]);
    if (s.way === 'once') out.push(['갚는 방법', [['due'], '에 원금을 한 번에 갚는다.', free ? '' : s.pay === 'end' ? ' 이자도 그날 함께 낸다.' : ' 이자는 빌린 날부터 한 달마다 낸다.']]);
    else out.push(['갚는 방법', [['first'], '부터 달마다 한 번씩 모두 ', ['times'], '번에 나눠 갚는다.', free ? '' : s.even === 'all' ? ' 원금과 이자를 더한 돈을 달마다 똑같이 낸다.' : ' 원금을 똑같이 나누고 이자를 더해 낸다.']]);
    if (on('late')) out.push(['늦게 갚으면', ['밀린 돈에 연 ', ['late'], '%의 지연손해금을 더해 갚는다.', s.way === 'split' ? ' 두 번 이어서 밀리면 남은 돈을 한꺼번에 갚는다.' : ''], 'late']);
    if (on('bank')) out.push(['받는 계좌', [['bank']], 'bank']); if (on('more')) out.push(['그 밖의 약속', [['more']], 'more']); return out;
  }
  const money = p => p.interest ? `${comma(p.total)}원 (이자 ${comma(p.interest)}원 포함)` : `${comma(p.total)}원`, listed = (s, p) => !!p && p.rows.length > 1 && s.on.includes('plan');
  const NOTE = '이자는 한 달을 1년의 12분의 1로, 한 달이 안 되는 날은 1년을 365일로 보고 셈했다. 원 아래는 버렸다.';
  function help(s) {
    const out = [], P = won(s.amount), r = rateOf(s), late = pct(s.late), a = full(s.lend), b = s.way === 'once' ? full(s.due) : firstOf(s);
    if (r > CAP && !(P < SMALL)) out.push(['bad', `이자는 연 ${CAP}%까지만 받을 수 있어요. 넘는 만큼은 효력이 없고, 넘게 받으면 처벌받을 수도 있어요.`]);
    if (s.on.includes('late') && late > CAP) out.push(['bad', `지연손해금도 연 ${CAP}%를 넘기지 마세요. 너무 많으면 법원이 줄일 수 있어요.`]);
    if (a && b && at(b) <= at(a)) out.push(['bad', '갚는 날이 빌린 날보다 빨라요. 날짜를 확인하세요.']); if (s.way === 'split' && s.times.trim() && !many(s.times)) out.push(['bad', '나눠 갚는 횟수는 1번부터 360번까지 돼요.']);
    if (s.amount.trim() && !(P > 0)) out.push(['bad', '금액을 읽지 못했어요. 10,000,000이나 1000만처럼 쓰세요.']);
    if (P > 0 && r !== null && r < FAIR && P * (FAIR - r) / 100 >= GIFT) out.push(['', `가족처럼 가까운 사이라면 증여세를 볼 수 있어요. 세법이 보는 이자(연 ${FAIR}%)보다 한 해에 ${comma(Math.floor(P * (FAIR - r) / 100))}원을 덜 내는 셈이에요.`]);
    if (s.on.includes('rrn')) out.push(['', '주민등록번호는 이 기기에 남지 않게 빈칸으로 두었어요. 저장한 뒤 손으로 적으세요.']); if (s.sign && !s.b.name.trim()) out.push(['bad', '빌리는 사람의 이름이 비어 있어요.']); return out;
  }
  const people = (s, o, ph) => [[['성명', o, 'name', ph[0]], s.on.includes('rrn') ? ['주민등록번호', null] : ['생년월일', o, 'birth', ph[1], { fix: day }]], [['주소', o, 'addr', ph[2]]], [['연락처', o, 'phone', ph[3], { fix: phone, mode: 'tel' }]]], PH = { a: ['박서윤', '1996년 8월 21일', '서울시 성동구 구름로 7', '010-2345-6789'], b: ['김하늘', '1998년 3월 4일', '서울시 마포구 하늘로 12, 302호', '010-1234-5678'] };
  const api = { CAP, FITS, PICK, PH, NOTE, blank, any, read, pct, many, between, interest, plan, terms, money, listed, help, people, firstOf, full, text, spell: n => `일금 ${hangul(n)} 원정` };
  if (node) { module.exports = api; return; }

  // 저장할 때 아무것도 안 썼으면(demo) 손으로 적을 빈 양식이 된다. 빈칸은 어느 때나 손으로 적을 자리로 남는다
  function sheet(s, mode, act = {}) {
    const { el, button } = T, { rule, line, mark } = root.Letter, edit = mode === 'edit', demo = mode === 'demo', field = T.field(mode), known = act.known?.() || {}, none = () => el('span', 'cv-v'), block = e => { e.dataset.block = ''; return e; };
    const f = (o, key, ph, name, more = {}) => (demo ? null : field(o, key, ph, name, more)) || (more.gap ? line(more.gap) : none()), p = demo ? null : plan(s), now = today();
    const e = el('div', `cv-sheet is-resign is-mandate is-iou is-${s.face}`), [air, fit] = FITS[s.fit]; e.style.setProperty('--air', air); e.style.setProperty('--fit', fit); e.append(block(el('h2', 'rs-title', '차용증')));
    const amount = won(s.amount) > 0 || edit; const sum = block(el('div', 'iu-sum', rule('t'), el('span', 'rs-k', '빌린 금액'), el('span', 'iu-spell'), el('span', 'iu-won', '₩', demo || !amount ? line(38) : f(s, 'amount', '10,000,000', '빌린 금액', { fix: tidy, mode: 'text', tips: [['100만 원', '1,000,000'], ['500만 원', '5,000,000'], ['1,000만 원', '10,000,000'], ['5,000만 원', '50,000,000']] })), rule('b'))); sum.dataset.row = ''; e.append(sum);
    const ahead = n => () => { const a = full(s.lend) || now; return text(after(...a, n)); }, later = [['6개월 뒤', 6], ['1년 뒤', 12], ['2년 뒤', 24], ['3년 뒤', 36]], F = {
      rate: () => f(s, 'rate', '5', '이자율', { gap: 14, fix: bare, mode: 'decimal', tips: [['연 3%', '3'], [`연 ${FAIR}%`, String(FAIR)], ['연 5%', '5'], ['연 10%', '10']] }), due: () => f(s, 'due', text(after(...now, 12)), '갚는 날', { gap: 46, fix: soon, tips: () => [...later.map(([t, n]) => [t, ahead(n)()]), T.calendar] }),
      first: () => f(s, 'first', edit && full(s.lend) ? ahead(1)() : text(after(...now, 1)), '처음 갚는 날', { gap: 46, fix: soon, tips: () => [['한 달 뒤', ahead(1)()], T.calendar] }), times: () => f(s, 'times', '12', '나눠 갚는 횟수', { gap: 12, fix: v => many(v) ? String(many(v)) : v, mode: 'numeric', tips: [['6번', '6'], ['12번', '12'], ['24번', '24'], ['36번', '36']] }),
      late: () => f(s, 'late', '12', '지연손해금 이율', { gap: 14, fix: bare, mode: 'decimal', tips: [['연 10%', '10'], ['연 12%', '12'], ['연 15%', '15']] }), bank: () => f(s, 'bank', '하늘은행 123-456-789012 박서윤', '받는 계좌'), more: () => f(s, 'more', '함께 정한 것을 적으세요', '그 밖의 약속', { kind: 'text' }) };
    // 처음 갚는 날을 비우면 빌린 날의 한 달 뒤로 셈한다. 저장할 종이에도 그 날을 적는다
    if (!edit && !demo && !s.first.trim() && firstOf(s)) F.first = () => el('span', 'cv-v', text(firstOf(s)));
    e.append(block(el('p', 'rs-say', '본인은 아래의 빌려주는 사람에게서 위 금액을 ', el('span', 'rs-keep', demo ? line(46) : f(s, 'lend', text(now), '빌린 날', { gap: 46, fix: soon, tips: [['오늘', text(now)], T.calendar] }), '에'), ' 빌렸고, 다음과 같이 갚겠습니다.')));
    const table = (name, sub, rows) => { const t = el('div', 'rs-table', rule('t')); rows.forEach((r, i) => t.append(block(el('div', 'rs-row' + (r.length < 2 ? ' is-full' : ''), ...r, rule(i === rows.length - 1 ? 'b' : 'm'))))); e.append(block(el('p', 'md-head', name, sub ? el('span', 'md-sub', sub) : null)), t); }, cell = (name, ...v) => el('div', '', el('span', 'rs-k', name), ...v);
    const rows = terms(s).filter(([, , k]) => edit || demo || !k || s[k].trim()).map(([name, line]) => [cell(name, el('span', 'iu-line' + (line.length === 1 ? ' is-one' : '') + (demo && name === '그 밖의 약속' ? ' is-tall' : ''), ...line.map(x => typeof x === 'string' ? x : F[x[0]]())))]); const pay = el('span', 'iu-line'); pay.dataset.pay = ''; const own = [cell('갚을 돈', pay)]; if (edit || p) rows.splice(2, 0, own); table('갚는 약속', '', rows); own[0].parentNode && (own[0].parentNode.dataset.payrow = '');
    // 이력서에 쓴 것이 있으면 한 번에 채운다
    const me = o => known.name ? { tips: [() => { const b = button('', `${known.name} (내 정보로 채우기)`, () => act.me(o)); b.tabIndex = -1; b.addEventListener('pointerdown', q => q.preventDefault()); return b; }] } : {};
    const who = (o, name) => people(s, s[o], PH[o]).map(r => r.map(([t, x, key, ph, more = {}]) => cell(t, x ? f(x, key, ph, `${name} ${t}`, { ...more, ...key === 'name' ? me(o) : {} }) : edit ? el('span', 'md-hand', '손으로 적는 칸') : none())));
    table('빌려주는 사람', '채권자', who('a', '빌려주는 사람')); table('빌리는 사람', '채무자', who('b', '빌리는 사람'));
    e.append(block(el('p', 'rs-date', demo ? el('span', 'cv-v', `${now[0]}년      월      일`) : f(s, 'date', text(now), '작성일', { fix: soon, gap: 50 }))));
    const by = block(el('div', 'rs-by', el('span', 'rs-k', '빌리는 사람'), f(s.b, 'name', '김하늘', '빌리는 사람 이름', { cls: 'rs-name', gap: 32 }), mark(s, edit, act))); by.dataset.row = ''; e.append(by); const box = el('div', 'iu-plan'); e.append(box); tell(e, s, mode); return e;
  }
  // 금액이 바뀌면 한글 금액, 갚을 돈, 갚는 표를 다시 적는다. 쓰고 있는 칸은 그대로 둔다
  function tell(e, s, mode) {
    const { el } = T, { rule } = root.Letter, P = won(s.amount), p = mode === 'demo' ? null : plan(s), box = e.querySelector('.iu-plan'), row = e.querySelector('[data-payrow]'); e.querySelector('.iu-spell').textContent = P > 0 ? api.spell(P) : mode === 'edit' ? '' : `일금${'\u00a0'.repeat(28)}원정`;
    if (row) { row.hidden = !p; row.querySelector('[data-pay]').textContent = p ? money(p) + (listed(s, p) ? ', 날짜는 뒤의 표와 같다.' : '') : ''; } box.replaceChildren(); if (!listed(s, p)) return;
    const tr = (cls, ...c) => { const r = el('div', 'iu-tr' + cls, ...c.map(t => el('span', '', t)), rule('m')); r.dataset.plan = ''; return r; };
    box.append(el('p', 'iu-head', '갚는 표'), el('p', 'iu-sub', `빌린 금액 ${comma(p.principal)}원${s.free === 'yes' ? ', 이자 없음' : `, 연 ${rateOf(s)}%`}`), tr(' is-head', '번째', '갚는 날', '원금', '이자', '낼 돈', '남은 원금'), ...p.rows.map((x, i) => tr('', String(i + 1), x.d.join('. '), comma(x.p), comma(x.i), comma(x.p + x.i), comma(x.left))), tr(' is-end', '', '합계', comma(p.principal), comma(p.interest), comma(p.total), ''), el('p', 'iu-note', s.free === 'yes' ? '원 아래는 버리고, 남은 돈은 마지막에 더했다.' : NOTE));
  }
  // 날짜와 서명은 함께 내려간다. 갚는 표는 늘 새 쪽에서 시작하고, 쪽을 넘으면 머리줄을 되풀이한다
  const blocks = e => { const l = [...e.querySelectorAll('[data-block]')], i = l.findIndex(x => x.matches('.rs-date')), rows = [...e.querySelectorAll('[data-plan]')], out = [...l.slice(0, i).map(x => [x]), [l[i], l.at(-1)]]; if (rows.length) out.push([e.querySelector('.iu-head'), rows[1], true], ...rows.slice(2, -1).map(r => [r, r, false, rows[0]]), [rows.at(-1), e.querySelector('.iu-note'), false, rows[0]]); return out; };
  Object.assign(api, { sheet, blocks, tell }); root.Iou = api;
})(globalThis);
