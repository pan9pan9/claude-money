// 자기소개서. 공고의 문항을 붙여 넣으면 '1,000자 이내' 같은 목표를 읽고 글자 수를 세어 준다. 쓰는 동작과 저장은 sheet.js, 색은 resume.js와 같다
(root => {
  const node = typeof module !== 'undefined', T = node ? require('./sheet.js') : root.Sheet, { count } = node ? require('./calc.js') : root.Calc, { TONES } = node ? require('./resume.js') : root.Resume, { phone, comma } = T;
  // 처음에 놓이는 문항과, 비었을 때 보이는 안내. 예시 문장은 쓰지 않는다(그대로 내는 사람이 생긴다)
  const ASK = [
    ['성장 과정', '지금의 나를 만든 일 하나를 골라, 그때 한 일과 달라진 점을 적어 보세요.'],
    ['성격의 장단점', '일할 때 도움이 된 점과, 고치려고 하고 있는 일을 함께 적어 보세요.'],
    ['지원 동기', '이 일을 하려는 까닭과, 이 회사여야 하는 까닭을 적어 보세요.'],
    ['입사 후 포부', '들어가서 먼저 해 보고 싶은 일을 적어 보세요.'],
    ['직무 경험', '맡은 일, 내가 한 것, 결과를 차례로 적어 보세요.'],
    ['협업 경험', '함께 한 사람들, 내가 맡은 몫, 어려웠던 점과 푼 방법을 적어 보세요.'],
    ['어려움을 이겨 낸 경험', '무엇이 어려웠고, 무엇을 해 봤고, 어떻게 되었는지 적어 보세요.'],
  ], FIRST = 4, usual = q => ASK.some(a => a[0] === q.trim()), hint = q => ASK.find(a => a[0] === q.trim())?.[1] || '여기에 쓰세요.';
  const FITS = [[1, 1], [.8, .96], [.6, .92], [.45, .87]], TOP = ['co', 'part', 'name', 'phone'], item = (q = '') => ({ q, t: '', goal: '' });
  // 문항에 적힌 글자 수. '(500자 이상 1,000자 이내)'면 큰 쪽. 없으면 0
  const asked = q => Math.max(0, ...[...String(q).matchAll(/(\d[\d,]*)\s*(?:글자|자)(?![리격녀])/g)].map(m => +m[1].replace(/,/g, '')).filter(n => n >= 50 && n <= 20000));
  const goal = x => +String(x.goal).replace(/\D/g, '') || 0, tidy = v => { const n = +v.replace(/\D/g, ''); return n ? comma(Math.min(n, 20000)) + '자' : ''; };
  // 글자 수와 남은 수. by가 bare면 공백을 빼고 견준다
  function tally(x, by) { const c = count(x.t.trim()), g = goal(x), n = by === 'bare' ? c.bare : c.all; return { all: c.all, bare: c.bare, goal: g, left: g ? g - n : null }; }
  const blank = () => ({ v: 1, ...Object.fromEntries(TOP.map(k => [k, ''])), qs: ASK.slice(0, FIRST).map(a => item(a[0])), by: 'all', tone: 0, fit: 0 });
  const any = s => TOP.some(k => s[k].trim()) || s.qs.some(x => x.t.trim() || x.q.trim() && !usual(x.q));
  function read(o) {
    const s = blank(), str = (x, n) => typeof x === 'string' ? x.slice(0, n) : ''; if (!o || o.v !== 1) return s; for (const k of TOP) s[k] = str(o[k], 200);
    if (Array.isArray(o.qs) && o.qs.length) s.qs = o.qs.slice(0, 30).map(x => ({ q: str(x?.q, 1000), t: str(x?.t, 30000), goal: tidy(str(x?.goal, 12)) })); if (o.by === 'bare') s.by = 'bare'; if (TONES[o.tone]) s.tone = o.tone; if (FITS[o.fit]) s.fit = o.fit; return s;
  }
  // 저장할 문항. 답을 하나라도 썼으면, 손대지 않은 문항은 뺀다. 직접 붙여 넣은 문항은 답이 없어도 남긴다
  const kept = s => s.qs.some(x => x.t.trim()) ? s.qs.filter(x => x.t.trim() || x.q.trim() && !usual(x.q)) : s.qs.filter(x => x.q.trim());
  const HEAD = [['지원 회사', 'co', '하늘상점'], ['이름', 'name', '김하늘'], ['지원 분야', 'part', '콘텐츠 마케팅'], ['연락처', 'phone', '010-1234-5678']];
  const api = { ASK, FITS, TONES, HEAD, usual, hint, asked, goal, tidy, tally, blank, any, read, kept, item };
  if (node) { module.exports = api; return; }

  // 저장할 때 아무것도 안 썼으면(demo) 문항과 빈자리만 있는 양식이 된다
  function sheet(s, mode, act = {}) {
    const { el, button } = T, edit = mode === 'edit', demo = mode === 'demo', field = T.field(mode), e = el('div', 'cv-sheet is-cover'); e.style.setProperty('--tone', TONES[s.tone][1]); e.style.setProperty('--air', FITS[s.fit][0]); e.style.setProperty('--fit', FITS[s.fit][1]);
    e.append(el('h2', 'cl-title', '자기소개서')); const top = el('div', 'cl-top');
    for (const [name, k, ph] of HEAD) { const v = demo ? el('span', 'cv-v') : field(s, k, ph, name, k === 'phone' ? { fix: phone, mode: 'tel' } : {}); if (v) { const d = el('div', '', el('span', 'cv-k', name), v); d.dataset.row = ''; top.append(d); } } if (top.children.length) e.append(top);
    const list = edit ? s.qs : demo ? blank().qs : kept(s);
    list.forEach((x, i) => {
      const part = el('section', 'cv-part cl-item', el('i', 'cv-rule')), q = field(x, 'q', '문항을 쓰거나 공고에서 붙여 넣으세요', `문항 ${i + 1}`, { tips: ASK.map(a => a[0]), always: usual(x.q) }), head = el('div', 'cv-part-head', el('h2', '', q || '')); part.append(head);
      if (!edit) { if (x.t.trim() && !demo) part.append(el('div', 'cv-text cl-text', field(x, 't', '', ''))); else part.classList.add('is-blank'); if (!x.q.trim()) head.remove(); e.append(part); return; }
      const t = field(x, 't', hint(x.q), `문항 ${i + 1}의 글`, { kind: 'text' }), g = field(x, 'goal', '정하기', `문항 ${i + 1}의 목표 글자 수`, { fix: tidy, mode: 'numeric', always: true, tips: [500, 700, 1000, 1500].map(n => [comma(n) + '자', comma(n) + '자']) }), c = el('div', 'cl-count', el('span', 'cl-n'), el('span', 'cl-goal', '목표 ', g, el('span', 'cl-left')), button('cl-copy', '글 복사', () => act.copy(x), `문항 ${i + 1}의 글 복사`)); c._x = x;
      part.append(el('div', 'cv-text cl-text', t), c, el('div', 'cv-acts', ...[['위로', -1], ['아래로', 1]].map(([n, d]) => { const b = button('', n, () => act.move(i, d)); b.disabled = !s.qs[i + d]; return b; }), button('', '지우기', () => act.drop(i)))); e.append(part);
    });
    if (edit) { e.append(button('cl-more', '+ 문항 더하기', act.more)); tell(e, s); } return e;
  }
  // 문항을 바꾸면 안내 글을 바꾸고, 문항에 적힌 글자 수를 목표로 옮긴다. 사람이 정한 목표는 건드리지 않는다
  function heard(e, x) { const f = [...e.querySelectorAll('.cv-f')], t = f.find(q => q._f.o === x && q._f.k === 't'), g = f.find(q => q._f.o === x && q._f.k === 'goal'), n = asked(x.q), v = n ? comma(n) + '자' : ''; if (t) t.dataset.ph = hint(x.q); if (v !== x.goal && (!x.goal || x.goal === x.auto)) { x.goal = v; if (g) g.textContent = v; } x.auto = v; }
  function tell(e, s) { e.querySelectorAll('.cl-count').forEach(c => { const n = tally(c._x, s.by), l = c.querySelector('.cl-left'); c.querySelector('.cl-n').textContent = n.all ? `공백 포함 ${comma(n.all)}자 · 제외 ${comma(n.bare)}자` : ''; l.textContent = n.left === null ? '' : n.left < 0 ? ` ${comma(-n.left)}자 넘음` : n.left ? ` ${comma(n.left)}자 남음` : ' 딱 맞음'; l.classList.toggle('is-over', n.left < 0); c.querySelector('.cl-copy').hidden = !n.all; }); }
  // 긴 글이 쪽 끝에서 갈라지게, 놓인 줄마다 한 덩이로 나눈다. 저장할 종이에서만 한다
  function lines(v) {
    const p = v.firstChild, out = []; if (!p || v.dataset.cut) return; v.dataset.cut = ''; const r = document.createRange(); let at = 0;
    for (const row of p.data.split('\n')) { let top = null, line = ''; for (const m of row.matchAll(/\s*\S+/g)) { const a = at + m.index + m[0].search(/\S/); r.setStart(p, a); r.setEnd(p, at + m.index + m[0].length); const y = r.getClientRects()[0]?.top ?? 0; if (top !== null && y - top > 4) { out.push(line); line = m[0].trimStart(); } else line += m[0]; top = r.getClientRects().length > 1 ? [...r.getClientRects()].at(-1).top : y; } out.push(line); at += row.length + 1; }
    v.replaceChildren(...out.map(t => T.el('span', 'cl-line', t || '\u00a0')));
  }
  // 문항은 첫 두 줄과 함께 내려간다. 마지막 한 줄만 다음 쪽으로 넘기지 않는다
  function blocks(e) {
    const top = e.querySelector('.cl-top'), out = [[e.querySelector('.cl-title'), top || e.querySelector('.cl-title')]];
    e.querySelectorAll('.cl-item').forEach(p => { const v = p.querySelector('.cl-text .cv-v'); if (!v) return out.push([p]); lines(v); const l = [...v.children], n = l.length; out.push([p, l[Math.min(1, n - 1)]]); for (let i = 2; i < n; i++) if (i === n - 2) { out.push([l[i], l[n - 1]]); break; } else out.push([l[i]]); }); return out;
  }
  Object.assign(api, { sheet, blocks, tell, heard }); root.Cover = api;
})(globalThis);
