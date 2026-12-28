// 견적서. 수량과 단가를 쓰면 금액, 부가세, 합계와 한글 금액이 따라온다. 쓰는 동작과 저장은 sheet.js, 도장은 letter.js
(root => {
  const node = typeof module !== 'undefined', T = node ? require('./sheet.js') : root.Sheet, { won, comma, hangul, phone, bizno, soon } = T;
  const text = d => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, FITS = [[1, 1], [.82, .95], [.64, .9]], VAT = [['out', '별도'], ['in', '포함'], ['none', '없음']];
  const FROM = ['co', 'no', 'ceo', 'addr', 'phone', 'mail'], ONE = ['to', 'title', 'no', 'date', 'until', 'memo'], CELL = ['name', 'spec', 'qty', 'price'], make = l => Object.fromEntries(l.map(k => [k, '']));
  const MOST = 500; // 품목 줄의 한도
  const item = () => make(CELL), blank = () => ({ v: 1, ...make(ONE), date: text(new Date()), from: make(FROM), items: [item(), item(), item()], vat: 'out', sign: '', fit: 0 });
  const full = x => CELL.some(k => x[k].trim()), mine = s => FROM.some(k => s.from[k].trim()) || !!s.sign, any = s => mine(s) || s.items.some(full) || ONE.some(k => k !== 'date' && s[k].trim());
  function read(o) {
    const s = blank(), str = (x, n = 1000) => typeof x === 'string' ? x.slice(0, n) : ''; if (!o || o.v !== 1) return s; for (const k of ONE) if (k !== 'date' || typeof o.date === 'string') s[k] = str(o[k], k === 'memo' ? T.LONG : 1000); for (const k of FROM) s.from[k] = str(o.from?.[k]);
    if (Array.isArray(o.items) && o.items.length) s.items = o.items.slice(0, MOST).map(x => Object.fromEntries(CELL.map(k => [k, str(x?.[k])]))); if (VAT.some(v => v[0] === o.vat)) s.vat = o.vat; if (/^data:image\/png;base64,/.test(o.sign)) s.sign = o.sign; if (FITS[o.fit]) s.fit = o.fit; return s;
  }
  // 새 견적서: 공급자와 도장은 남긴다. 남길 것밖에 없으면 null(그때는 다 지운다)
  const again = s => { const b = blank(), only = !ONE.some(k => k !== 'date' && s[k].trim()) && !s.items.some(full); return mine(s) && !only ? { ...b, from: { ...s.from }, sign: s.sign, vat: s.vat } : null; };

  // ---- 셈 ----
  // 수량은 '3', '12.5', '1식', '2개월'처럼 쓴다. 앞의 숫자와 뒤의 단위로 나눈다
  const count = q => { const m = /^\s*(\d[\d,]*(?:\.\d+)?|\.\d+)\s*(.*?)\s*$/.exec(q); return m ? [Number(m[1].replace(/,/g, '')), m[2]] : null; };
  const tidy = v => { const n = won(v); return n === null ? v : comma(n); };
  // 한 줄의 금액. 단가가 없으면 null, 수량이 비면 하나로 본다. 숫자가 아닌 수량이면 셈하지 않는다
  function amount(x) { const p = won(x.price), q = x.qty.trim() ? count(x.qty)?.[0] ?? null : 1; return p === null || q === null ? null : Math.round(p * q + (p < 0 ? -1e-6 : 1e-6)); }
  // 부가세는 원 미만을 버린다. 포함이면 합계를 1.1로 나눠 공급가액을 찾는다
  function sums(s) { const list = s.items.map(amount), sum = list.reduce((a, b) => a + (b || 0), 0), supply = s.vat === 'in' ? Math.round(sum / 1.1) : sum, vat = s.vat === 'out' ? Math.trunc(sum / 10) : s.vat === 'in' ? sum - supply : 0; return { list, supply, vat, total: supply + vat, has: list.some(x => x !== null) }; }
  const spell = n => n > 0 ? `일금 ${hangul(n)} 원정` : '';
  const HAND = `일금${'\u00a0'.repeat(34)}원정`; // 손으로 적을 자리
  // 엑셀에서 복사한 줄. 칸이 넷이면 품목·규격·수량·단가, 셋이면 품목·수량·단가, 둘이면 품목·단가. 머리 줄은 뺀다
  function pasted(t) { if (!t.includes('\t')) return null; const rows = t.replace(/\r/g, '').split('\n').filter(l => l.trim()).map(l => l.split('\t').map(c => c.trim())).filter(r => !/^(품목|품명|항목|내용|내역|no\.?|번호)$/i.test(r[0])); return rows.map(r => { const n = Math.min(4, r.length), k = { 1: ['name'], 2: ['name', 'price'], 3: ['name', 'qty', 'price'], 4: CELL }[n]; return { ...item(), ...Object.fromEntries(k.map((c, i) => [c, c === 'price' ? tidy(r[i]) : r[i].slice(0, 1000)])) }; }); }
  const HEAD = [['상호', 'co', '하늘디자인'], ['등록번호', 'no', '123-45-67890', { fix: bizno, mode: 'numeric' }], ['대표자', 'ceo', '김하늘'], ['주소', 'addr', '서울시 마포구 하늘로 12, 302호'], ['연락처', 'phone', '010-1234-5678', { fix: phone, mode: 'tel' }], ['이메일', 'mail', 'hello@haneul.kr', { mode: 'email' }]];
  const api = { VAT, FITS, HEAD, CELL, item, blank, full, mine, any, read, again, count, tidy, amount, sums, spell, pasted, text, EMPTY: 8, HAND, MOST };
  if (node) { module.exports = api; return; }

  // 저장할 때 아무것도 안 썼으면(demo) 손으로 적을 빈 양식이 된다. 품목이 없으면 빈 줄을 둔다
  function sheet(s, mode, act = {}) {
    const { el, button } = T, { rule, mark } = root.Letter, edit = mode === 'edit', demo = mode === 'demo', field = T.field(mode), e = el('div', 'cv-sheet is-quote'), [air, fit] = FITS[s.fit], known = act.known?.() || {}, block = x => { x.dataset.block = ''; return x; };
    e.style.setProperty('--air', air); e.style.setProperty('--fit', fit); const f = (...a) => demo ? el('span', 'cv-v') : field(...a), line = (name, v, cls = '') => { if (!v) return null; const d = el('div', cls, el('span', 'cv-k', name), v); d.dataset.row = ''; return d; };
    const date = demo ? el('span', 'cv-v', `${new Date().getFullYear()}년      월      일`) : f(s, 'date', text(new Date()), '견적일', { fix: soon, tips: [['오늘', text(new Date())], T.calendar] });
    e.append(block(el('div', 'qt-top', el('h2', 'qt-title', '견적서'), el('div', 'qt-meta', line('견적일', date), line('견적번호', f(s, 'no', '1', '견적번호'))))));
    // 받는 분과 공급자
    const to = f(s, 'to', '오후상점', '받는 분'), left = el('div', 'qt-to', el('p', 'cv-k', '받는 분'), el('p', 'qt-who', to || el('span', 'cv-v'), el('span', '', ' 귀하')), line('건명', f(s, 'title', '홈페이지 제작', '건명'), 'qt-line'), line('유효기간', f(s, 'until', '견적일부터 30일', '유효기간', { tips: ['견적일부터 7일', '견적일부터 14일', '견적일부터 30일'] }), 'qt-line')); left.querySelector('.qt-who').dataset.row = '';
    const right = el('div', 'qt-from', el('p', 'cv-k', '공급자')); for (const [name, k, ph, more = {}] of HEAD) { let v = f(s.from, k, ph, `공급자 ${name}`, { ...more, ...known[k] ? { tips: [known[k]] } : {} }); if (k === 'ceo' && (v || s.sign || !edit)) v = el('span', 'qt-ceo', v || el('span', 'cv-v'), mark(s, edit, act, '도장')); if (v) right.append(line(name, v, 'qt-line')); }
    e.append(block(el('div', 'qt-two', left, right)));
    const total = block(el('div', 'qt-total', rule('t'), el('span', 'qt-k', '합계 금액'), el('span', 'qt-spell'), el('span', 'qt-sum'), el('span', 'qt-tax'), rule('b'))); e.append(total);
    // 품목
    const own = s.items.some(full), list = edit ? s.items : own ? s.items.filter(full) : Array.from({ length: api.EMPTY }, item), spec = edit || !own || list.some(x => x.spec.trim()), rows = el('div', 'qt-items' + (spec ? ' has-spec' : ''));
    rows.append(block(el('div', 'qt-row is-head', el('span', '', '품목'), spec ? el('span', '', '규격') : null, el('span', 'qt-n', '수량'), el('span', 'qt-n', '단가'), el('span', 'qt-n', '금액'), rule('b'))));
    list.forEach((x, i) => {
      const last = i === list.length - 1, c = (k, ph, name, more = {}) => { const b = el('span', k === 'qty' || k === 'price' ? 'qt-n' : 'qt-w', edit || x[k].trim() ? field(x, k, ph, `품목 ${i + 1} ${name}`, more) : ''); b.dataset.k = name; return b; }, first = i === 0 && edit;
      const r = block(el('div', 'qt-row', c('name', first ? '메인 화면 디자인' : '품목', '이름'), spec ? c('spec', first ? 'PC·모바일' : edit ? '규격' : '', '규격') : null, c('qty', first ? '1식' : '', '수량', { mode: 'decimal' }), c('price', first ? '500,000' : '', '단가', { fix: tidy, mode: 'numeric', enter: () => act.next(i) }), el('span', 'qt-n qt-amount'), edit ? T.acts(`품목 ${i + 1}`, i && (() => act.move(i, -1)), !last && (() => act.move(i, 1)), () => act.drop(i)) : null, rule(last ? 'b' : 'm'))); r._x = x; r.dataset.row = ''; r.querySelector('.qt-amount').dataset.k = '금액'; rows.append(r);
    }); e.append(rows); if (edit) e.append(button('cv-more qt-more', [T.icon('plus'), '품목 더하기'], act.more));
    const box = block(el('div', 'qt-sums')); for (const [name, k] of [['공급가액', 'supply'], ['부가세', 'vat'], ['합계', 'total']]) { const v = el('span', 'qt-n'); v.dataset.k = k; box.append(el('div', k === 'total' ? 'is-total' : '', el('span', '', name), v)); } e.append(box);
    const memo = f(s, 'memo', '계약금 50%, 끝난 뒤 50%\n하늘은행 123-456-789012 김하늘', '비고', { kind: 'text' }); if (memo) e.append(block(el('div', 'qt-memo', el('p', 'cv-k', '비고'), el('div', 'cv-text', memo)))); tell(e, s); return e;
  }
  // 다시 셈한 금액을 적는다. 쓰는 동안에는 글자만 바꾼다
  function tell(e, s) {
    const n = sums(s), put = (q, t) => { e.querySelector(q).textContent = t; }; e.querySelectorAll('.qt-row').forEach(r => { if (r._x) { const a = amount(r._x); r.querySelector('.qt-amount').textContent = a === null ? '' : comma(a); } });
    const edit = !!e.querySelector('.qt-more'); put('.qt-spell', n.has ? spell(n.total) : edit ? '' : HAND); put('.qt-sum', n.has ? `₩${comma(n.total)}` : edit ? '₩0' : '₩' + '\u00a0'.repeat(18)); e.querySelector('.qt-sum').classList.toggle('is-ph', edit && !n.has); put('.qt-tax', n.has ? s.vat === 'none' ? '부가세 없음' : `부가세 ${comma(n.vat)}원 포함` : '');
    for (const k of ['supply', 'vat', 'total']) put(`[data-k=${k}]`, n.has ? comma(n[k]) : ''); const v = e.querySelector('[data-k=vat]').parentNode; v.hidden = v.previousSibling.hidden = s.vat === 'none' && n.has;
  }
  // 쪽 끝에 걸리면 다음 쪽으로 내릴 덩이. 품목의 머리줄은 첫 줄과 함께 다니고, 쪽을 넘으면 새 쪽 맨 위에 되풀이한다
  const blocks = e => { const l = [...e.querySelectorAll('[data-block]')], h = l.findIndex(x => x.matches('.is-head')), head = l[h]; return l.flatMap((x, i) => i === h ? [[x, l[h + 1]]] : i === h + 1 ? [] : x.matches('.qt-row') ? [[x, x, false, head]] : [[x]]); };
  Object.assign(api, { sheet, blocks, tell }); root.Quote = api;
})(globalThis);
