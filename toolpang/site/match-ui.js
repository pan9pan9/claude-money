// 대진표 쪽들의 화면 공통: 명단 칸과 저장, 결과 넣는 창, 이어지는 대진 그림, 이미지. 계산은 match.js, 링크와 저장은 draw.js
(root => {
  const M = root.Match, D = root.Draw, $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const seg = (id, v) => { $(id).value = v; document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v))); };
  const score = r => r && r.length > 1 ? `${r[1]} : ${r[2]}` : '';
  const ro = n => /[036]$/.test(String(n)) ? '으로' : '로';

  // 화면 아래에 잠깐 뜨는 알림. back이 있으면 되돌리기 단추가 붙는다
  let bar = null, hush = 0; const quiet = () => { clearTimeout(hush); if (bar) bar.hidden = true; };
  function note(text, back) {
    if (!bar) { bar = el('div', 'match-note'); bar.setAttribute('role', 'status'); document.body.append(bar); } bar.replaceChildren(el('span', '', text)); if (back) { const b = el('button', '', '되돌리기'); b.type = 'button'; b.addEventListener('click', () => { quiet(); back(); }); bar.append(b); }
    bar.hidden = false; clearTimeout(hush); hush = setTimeout(quiet, back ? 7000 : 3500);
  }
  // 바꾸기 전 모습을 쌓아 두고 하나씩 되돌린다. get() 지금 모습, put(모습) 그 모습으로. 쪽을 닫으면 사라진다
  function past(get, put) {
    const list = [], paint = () => { $('undo-last').hidden = !list.length; }, back = () => { if (!list.length) return; put(list.pop()); paint(); note('되돌렸어요'); };
    $('undo-last').addEventListener('click', back); return { keep(say) { list.push(get()); if (list.length > 60) list.shift(); paint(); note(say, back); }, say: t => note(t, back), clear() { list.length = 0; paint(); quiet(); } };
  }

  // 결과 넣는 창. o: { title, names: [이름, 이름], draw: 비길 수 있는지, result, save(결과 | null) }
  let now = null, won = null;
  function pad(o) {
    quiet(); now = o; won = o.result ? o.result[0] : null; $('pad-title').textContent = o.title; $('pad-draw').hidden = !o.draw; $('pad-clear').hidden = !o.result;
    [0, 1].forEach(k => { $('pad-n' + k).textContent = o.names[k]; $('pad-s' + k).value = o.result?.length > 1 ? o.result[k + 1] : ''; $('pad-s' + k).setAttribute('aria-label', `${o.names[k]} 점수`); }); keys(); $('pad').showModal(); $('pad-title').focus();
  }
  const points = () => [0, 1].map(k => $('pad-s' + k).value.trim()).map(s => s === '' ? null : Number(s));
  function keys() {
    const [a, b] = points(), half = (a === null) !== (b === null), both = a !== null && b !== null, save = $('pad-save'); [0, 1].forEach(k => $('pad-w' + k).setAttribute('aria-pressed', won === k)); $('pad-draw').setAttribute('aria-pressed', won === 2);
    save.disabled = won === null || half; save.textContent = half ? '두 점수를 모두 넣어 주세요' : won === null ? both ? '점수가 같아요. 이긴 쪽을 눌러 주세요' : '이긴 쪽을 눌러 주세요' : both ? `${a} 대 ${b}${ro(b)} 저장` : won === 2 ? '무승부로 저장' : '저장';
  }
  function pads() {
    const typed = () => { $('pad-s0').value = $('pad-s0').value.replace(/\D/g, '').slice(0, 3); $('pad-s1').value = $('pad-s1').value.replace(/\D/g, '').slice(0, 3); const [a, b] = points(); if (a !== null && b !== null) won = a > b ? 0 : a < b ? 1 : now.draw ? 2 : won; keys(); };
    // 점수와 다른 쪽을 이겼다고 누르면 점수를 비운다
    const win = k => { won = won === k ? null : k; const [a, b] = points(); if (won !== null && a !== null && b !== null && a !== b && won !== (a > b ? 0 : 1) || won === 2 && a !== b) $('pad-s0').value = $('pad-s1').value = ''; keys(); };
    const put = r => { $('pad').close(); now.save(r); };
    [0, 1].forEach(k => { $('pad-s' + k).addEventListener('input', typed); $('pad-s' + k).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (k === 0) $('pad-s1').focus(); else if (!$('pad-save').disabled) $('pad-save').click(); } }); $('pad-w' + k).addEventListener('click', () => win(k)); });
    $('pad-draw').addEventListener('click', () => win(2)); $('pad-save').addEventListener('click', () => { const [a, b] = points(); put(a === null ? [won] : [won, a, b]); }); $('pad-clear').addEventListener('click', () => put(null)); $('pad-close').addEventListener('click', () => $('pad').close());
    $('pad').addEventListener('click', e => { if (e.target === $('pad')) $('pad').close(); });
  }

  // ---- 지면 떨어지는 대진 ----
  // 치르는 차례와 번호. 앞 경기가 끝나야 하는 만큼 뒤로 가고, 부전승은 번호가 없다
  function order(list) {
    const v = M.resolve(list, []), deep = [], side = { T: 0, W: 1, L: 2, F: 3 }, src = s => s ? 'seed' in s ? 0 : deep['win' in s ? s.win : s.lose] : 0; list.forEach(m => { deep[m.id] = 1 + Math.max(src(m.a), src(m.b)); });
    const ids = list.filter(m => !v[m.id].bye).map(m => m.id).sort((a, b) => deep[a] - deep[b] || side[list[a].side] - side[list[b].side] || a - b), no = []; ids.forEach((id, i) => { no[id] = i + 1; }); return { ids, no };
  }
  // 자리에 적을 글자. 아직 모르면 '3경기 승자'
  function seat(m, k, names, no, v) {
    const x = k ? m.b : m.a; if (x === null) return { text: '부전승', soft: true }; if (x !== undefined) return { text: names[x], who: x };
    let s = m.from[k]; for (let i = 0; i < 99 && s && !('seed' in s); i++) { const id = 'win' in s ? s.win : s.lose; if (!v[id].bye) return { text: `${no[id]}경기 ${'win' in s ? '승자' : '패자'}`, soft: true }; s = v[id].a === null ? v[id].from[1] : v[id].from[0]; }
    return { text: s?.label || '', soft: true };
  }
  // 그리지 않는 경기: 없는 경기와 부전승. 부전승 팀은 다음 경기 칸에 바로 나온다
  const gone = m => m.off || m.a === null && m.b === null, hid = m => gone(m) || m.bye;
  // 그 자리의 앞 경기. 부전승은 건너뛴다. 첫 경기면 null
  function before(s, v) { while (s && !('seed' in s) && !s.label) { const m = v['win' in s ? s.win : s.lose]; if (!m.bye) return s; s = m.a === null ? m.from[1] : m.from[0]; } return null; }
  const free = (m, k, v) => { const s = m.from[k]; return !!s && 'win' in s && v[s.win].bye && !before(s, v); };
  // 경기마다 놓을 높이(칸 수). 두 경기의 승자가 만나는 칸은 그 가운데에 온다. 부전승 자리는 비우지 않고 좁힌다
  function place(columns, v) {
    const col = new Map(), y = new Map(); let next = 0; columns.forEach((c, i) => c.ids.forEach(id => hid(v[id]) || col.set(id, i)));
    const kid = (id, k) => { const s = before(v[id].from[k], v); return s && 'win' in s && col.has(s.win) ? s.win : null; };
    const sit = id => { if (y.has(id)) return y.get(id); const at = [0, 1].map(k => kid(id, k)).filter(x => x !== null).map(sit), p = at.length ? at.reduce((a, b) => a + b) / at.length : next++; y.set(id, p); return p; };
    for (let i = columns.length - 1; i >= 0; i--) columns[i].ids.forEach(id => col.has(id) && sit(id)); return { y, kid, rows: Math.max(1, next) };
  }
  const shown = (p, v) => p.columns.filter(c => c.ids.some(id => !hid(v[id])));
  // 묶음 제목 밑에서는 '승자조 1라운드'를 '1라운드'로 줄인다
  const short = (p, c) => !p.title ? c.title : c.title === p.title ? p.columns.length > 1 ? '1차전' : '' : c.title.replace(/^\S+ (?=\d)/, '');
  // 맨 끝 칸: 우승이거나, 승자조와 패자조에서 결승으로 가는 자리
  const last = (columns, v) => { const c = columns.at(-1); return c?.ids.length === 1 ? c.ids[0] : null; };
  const STEP = 104, CARD = 80, FOOT = 24, seen = [];
  // 대진 그림. parts: [{ title, columns: [{ title, ids, note }], goal: 맨 끝 칸의 이름, cup: 우승 자리인지 }]
  function bracket(box, { v, names, no, parts, me = -1, open }) {
    // 결과를 넣고 다시 그려도 보던 자리와 누른 칸을 지킨다
    const was = [...box.querySelectorAll('.cup-roll')].map(e => e.scrollLeft), held = box.querySelector('.is-open')?.dataset.id, fell = new Map(); v.forEach(m => hid(m) || m.from.forEach((_, k) => { const s = before(m.from[k], v); if (s && 'lose' in s && m.again === undefined) fell.set(s.lose, no[m.id]); }));
    box.replaceChildren(...parts.map(p => {
      const wrap = el('section', 'cup'), columns = shown(p, v), { y, rows } = place(columns, v), drop = p.columns.some(c => c.ids.some(id => fell.has(id))) && p.goal !== '우승', step = STEP + (drop ? FOOT : 0), roll = el('div', 'cup-roll'), cols = el('div', 'cup-cols'); if (p.title) wrap.append(el('h3', 'cup-title', p.title)); roll.tabIndex = 0; roll.setAttribute('role', 'group'); roll.setAttribute('aria-label', (p.title || '대진표') + ', 옆으로 밀어서 보기');
      const put = (e, id) => { e.style.top = Math.round(y.get(id) * step) + 'px'; return e; }, tall = rows * step - (step - CARD) + (drop ? FOOT : 0);
      columns.forEach(c => { const col = el('div', 'cup-col'), list = el('div', 'cup-list'), h = el('h4', '', short(p, c)), live = c.ids.filter(id => !hid(v[id])); h.append(el('span', '', c.note || `${live.length}경기`)); list.style.height = tall + 'px'; col.append(h, list); live.forEach(id => list.append(put(card(v[id], drop), id))); cols.append(col); });
      const end = last(columns, v); if (end !== null && p.goal) { const col = el('div', 'cup-col is-goal'), list = el('div', 'cup-list'), who = v[end].winner, e = put(el('div', 'cup-goal' + (who === undefined ? '' : ' is-on') + (who !== undefined && who === me ? ' is-me' : '')), end); if (p.cup) { const i = el('img'); i.src = '/i/trophy.svg'; i.width = i.height = 40; i.alt = ''; e.append(i); } e.append(el('span', '', p.goal), el('b', '', who === undefined ? p.cup ? '' : `${no[end]}경기 승자` : names[who])); list.style.height = tall + 'px'; list.append(e); col.append(el('h4'), list); cols.append(col); }
      roll.append(cols); wrap.append(roll); return wrap;
    }));
    function card(m, drop) {
      const live = m.a !== undefined && m.b !== undefined, mine = me >= 0 && (m.a === me || m.b === me), e = el(live ? 'button' : 'div', 'cup-game' + (m.result ? ' is-done' : live && (me < 0 || mine) ? ' is-now' : live ? ' is-set' : '')); e.dataset.id = m.id; if (live) e.type = 'button'; e.append(el('span', 'cup-no', no[m.id]));
      const rows = el('span', 'cup-rows'); rows.append(...[0, 1].map(k => { const s = seat(m, k, names, no, v), r = el('span', 'cup-row' + (s.soft ? ' is-soft' : '') + (m.result ? m.result[0] === k ? ' is-won' : ' is-lost' : '') + (s.who === me && me >= 0 ? ' is-me' : '')); r.append(el('b', '', s.text)); if (m.result) r.append(el('i', '', m.result.length > 1 ? m.result[k + 1] : m.result[0] === k ? '승' : '')); else if (free(m, k, v)) r.append(el('em', '', '부전승')); return r; })); e.append(rows);
      if (drop && fell.has(m.id)) e.append(el('span', 'cup-fell', `${m.result ? '진 팀은' : '지면'} ${fell.get(m.id)}경기로`));
      if (live) { e.setAttribute('aria-label', `${no[m.id]}경기, ${names[m.a]} 대 ${names[m.b]}, ${m.result ? `${names[m.winner]} 승리 ${score(m.result)}, 결과 고치기` : '결과 넣기'}`); e.addEventListener('click', () => { box.querySelector('.is-open')?.classList.remove('is-open'); e.classList.add('is-open'); open(m.id); }); } return e;
    }
    lines(box, v, me); const rolls = [...box.querySelectorAll('.cup-roll')]; rolls.forEach((e, i) => { e.scrollLeft = was[i] || 0; }); if (held) box.querySelector(`button[data-id="${held}"]`)?.focus({ preventScroll: true });
    // 처음 열었을 때, 좁은 화면이면 지금 할 경기가 있는 라운드부터 보인다
    // 보던 라운드가 모두 끝나면 다음 라운드로 밀어 준다
    rolls.forEach((e, i) => { const c = e.querySelector('.is-now')?.closest('.cup-col'), at = c ? [...e.querySelectorAll('.cup-col')].indexOf(c) : -1, old = seen[i]; seen[i] = at; if (!was.length) { if (at > 0) e.scrollLeft = c.offsetLeft - 24; } else if (me < 0 && old >= 0 && at > old) e.scrollTo({ left: c.offsetLeft - 24, behavior: D.still() ? 'auto' : 'smooth' }); }); return box;
  }
  // 이긴 팀이 올라가는 길을 선으로 잇는다. 이긴 팀의 줄에서 나와 다음 경기의 그 자리로 들어간다
  function lines(box, v, me = Number(box.dataset.me ?? -1)) {
    box.dataset.me = me; const NS = 'http://www.w3.org/2000/svg';
    box.querySelectorAll('.cup-cols').forEach(cols => {
      cols.querySelector('svg')?.remove(); const cards = new Map([...cols.querySelectorAll('.cup-game')].map(e => [Number(e.dataset.id), e])), svg = document.createElementNS(NS, 'svg'), base = cols.getBoundingClientRect(), paths = []; svg.setAttribute('class', 'cup-lines'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', cols.scrollWidth); svg.setAttribute('height', cols.scrollHeight);
      const join = (id, to, left) => { const m = v[id], e = cards.get(id), a = (m.result ? e.querySelectorAll('.cup-row')[m.result[0]] : e.querySelector('.cup-rows')).getBoundingClientRect(), b = to.getBoundingClientRect(), x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top, x2 = left - base.left, y2 = b.top + b.height / 2 - base.top, x = Math.round(x2 - Math.min(24, (x2 - x1) / 2)), gap = y2 - y1, r = Math.min(8, Math.abs(gap) / 2), s = Math.sign(gap);
        paths.push([m.result ? m.winner === me && me >= 0 ? 2 : 1 : 0, Math.abs(gap) < 1 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}H${x - r}Q${x} ${y1} ${x} ${y1 + s * r}V${y2 - s * r}Q${x} ${y2} ${x + r} ${y2}H${x2}`]); };
      for (const [id, e] of cards) v[id].from.forEach((_, k) => { const s = before(v[id].from[k], v); if (s && 'win' in s && cards.has(s.win)) join(s.win, e.querySelectorAll('.cup-row')[k], e.getBoundingClientRect().left); });
      const goal = cols.querySelector('.cup-goal'), end = [...cols.querySelectorAll('.cup-col:not(.is-goal)')].at(-1)?.querySelector('.cup-game'); if (goal && end) join(Number(end.dataset.id), goal, goal.getBoundingClientRect().left);
      paths.sort((a, b) => a[0] - b[0]).forEach(([on, d]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (on) p.setAttribute('class', on > 1 ? 'is-me' : 'is-on'); svg.append(p); }); cols.prepend(svg);
    });
  }

  // 진행 막대. list: [{ title, all, done, go }]. 누르면 그 라운드로 간다. 너무 많으면 막대 하나로
  function steps(box, list) {
    const all = list.reduce((n, s) => n + s.all, 0), done = list.reduce((n, s) => n + s.done, 0), bar = (a, b) => { const e = el('i'), f = el('i'); f.style.width = (b ? a / b * 100 : 0) + '%'; e.append(f); return e; }, now = list.findIndex(s => s.done < s.all);
    const one = list.length > 40 || list.length < 2; box.classList.toggle('is-one', one); if (one) return box.replaceChildren(bar(done, all));
    box.replaceChildren(...list.map((s, i) => { const b = el('button', i === now ? 'is-now' : s.done === s.all ? 'is-done' : ''); b.type = 'button'; b.append(bar(s.done, s.all), el('span', '', s.title)); b.setAttribute('aria-label', `${s.name || s.title}, ${s.all}경기 중 ${s.done}경기 끝`); b.addEventListener('click', s.go); return b; }));
    // 라운드가 많아 옆으로 넘치면 지금 라운드가 보이게 민다
    const on = box.children[now]; if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - box.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2;
  }
  const slide = e => e?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
  // 대진 그림의 라운드마다 막대 하나. 승자조와 패자조처럼 묶음이 있으면 묶음마다 하나
  function rounds(box, parts, v) {
    const count = ids => { const l = ids.filter(id => !hid(v[id]) && (v[id].again === undefined || v[id].a !== undefined)); return { all: l.length, done: l.filter(id => v[id].result).length }; };
    if (parts.length > 1 && parts[0].title) return parts.map((p, i) => ({ title: p.title, ...count(p.columns.flatMap(c => c.ids)), go: () => box.querySelectorAll('.cup')[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }));
    return parts.flatMap((p, i) => shown(p, v).map((c, k) => ({ title: c.title, ...count(c.ids), go: () => slide(box.querySelectorAll('.cup')[i]?.querySelectorAll('.cup-col')[k]) })));
  }

  // ---- 그림 한 장으로 저장 ----
  // 화면과 같은 색과 짜임. 아직 안 한 경기는 연한 남색, 이긴 쪽은 남색으로 채운다
  const INK = { text: '#151a23', mute: '#667080', navy: '#1c2742', soft: '#e7ebf3', fill: '#f1f3f6', pale: '#f7f8fa', line: '#cdd3dc', hair: '#e4e7ec', accent: '#a9430d' };
  function brush(c) {
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'middle';
    // round: 네 귀퉁이 [왼위, 오위, 오아래, 왼아래]
    const box = (px, py, w, h, fill, round = 0, edge) => { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, round); else x.rect(px, py, w, h); if (fill) { x.fillStyle = fill; x.fill(); } if (edge) { x.strokeStyle = edge; x.lineWidth = 2; x.stroke(); } };
    const say = (s, px, py, size, fill = INK.text, align = 'left', weight = 600, wide = 0) => { x.font = D.font(size, weight); x.fillStyle = fill; x.textAlign = align; x.fillText(wide ? D.fit(x, String(s), wide) : s, px, py); }; return { x, box, say };
  }
  const SIGN = '도구팡 tool.pangpang.me';
  async function picture({ v, names, no, parts, title, lead = '' }) {
    const blank = names.every(s => !s), NO = 44, CW = 300, GAP = 48, H = 48, CARD = H * 2 + 2, X = 56, END = 200, list = parts.map(p => { const columns = shown(p, v); return { p, columns, ...place(columns, v), end: p.goal ? last(columns, v) : null }; }), step = CARD + 34, wide = q => q.columns.length * (CW + GAP) + (q.end === null ? -GAP : END);
    await D.ready(names.join('') + title + lead + SIGN + '경기승자패부전우0123456789:' + parts.flatMap(p => [p.title || '', p.goal || '', ...p.columns.map(k => k.title)]).join(''));
    const c = document.createElement('canvas'); let y = 124 + (lead ? 52 : 0); list.forEach(q => { q.top = y + (q.p.title ? 60 : 0); y = q.top + 52 + q.rows * step + 28; }); c.width = Math.max(860, X * 2 + Math.max(...list.map(wide))); c.height = y + 48; const { x, box, say } = brush(c);
    say(title, X, 70, 44, INK.text, 'left', 700, c.width - X * 2); if (lead) say(lead, X, 126, 30, INK.accent, 'left', 600, c.width - X * 2);
    for (const q of list) {
      const col = new Map(); q.columns.forEach((k, i) => k.ids.forEach(id => q.y.has(id) && col.set(id, i))); const px = id => X + col.get(id) * (CW + GAP), py = id => q.top + 52 + q.y.get(id) * step, seatY = (id, k) => py(id) + (H + 2) * k + H / 2;
      if (q.p.title) say(q.p.title, X, q.top - 34, 32, INK.text, 'left', 700); q.columns.forEach((k, i) => { const t = short(q.p, k); if (t) say(t, X + i * (CW + GAP), q.top + 16, 26); });
      const join = (id, x2, y2) => { const m = v[id], x1 = px(id) + CW, y1 = m.result ? seatY(id, m.result[0]) : py(id) + CARD / 2, mid = x2 - GAP / 2, dy = y2 - y1, r = Math.min(10, Math.abs(dy) / 2), g = Math.sign(dy); x.strokeStyle = m.result ? INK.navy : INK.line; x.lineWidth = m.result ? 4 : 3; x.beginPath(); x.moveTo(x1, y1); if (Math.abs(dy) < 1) x.lineTo(x2, y2); else { x.lineTo(mid - r, y1); x.quadraticCurveTo(mid, y1, mid, y1 + g * r); x.lineTo(mid, y2 - g * r); x.quadraticCurveTo(mid, y2, mid + r, y2); x.lineTo(x2, y2); } x.stroke(); };
      const links = [...q.y.keys()].flatMap(id => [0, 1].map(k => [q.kid(id, k), id, k])).filter(l => l[0] !== null).sort((a, b) => !!v[a[0]].result - !!v[b[0]].result); links.forEach(([from, id, k]) => join(from, px(id), seatY(id, k)));
      for (const id of q.y.keys()) {
        const m = v[id], a = px(id), b = py(id), known = m.a !== undefined && m.b !== undefined; if (blank) { box(a + NO + 1, b + 1, CW - NO - 2, CARD - 2, '#fff', [0, 12, 12, 0], INK.line); x.fillStyle = INK.line; x.fillRect(a + NO, b + H, CW - NO, 2); } box(a, b, NO, CARD, INK.fill, [12, 0, 0, 12]); say(no[id], a + NO / 2, b + CARD / 2 + 1, 22, INK.mute, 'center');
        [0, 1].forEach(k => { const s = seat(m, k, names, no, v), won = m.result && m.result[0] === k, lost = m.result && !won, yy = b + (H + 2) * k, round = k ? [0, 0, 12, 0] : [0, 12, 0, 0]; box(a + NO + 2, yy, CW - NO - 2, H, won ? INK.navy : m.result ? INK.fill : blank ? '' : known ? INK.soft : INK.pale, round); const by = !m.result && free(m, k, v); say(s.text, a + NO + 18, yy + H / 2 + 1, s.soft ? 21 : 26, won ? '#fff' : s.soft || lost ? INK.mute : INK.text, 'left', s.soft || lost ? 400 : 600, CW - NO - (by ? 100 : 80));
          if (m.result) say(m.result.length > 1 ? m.result[k + 1] : won ? '승' : '', a + CW - 16, yy + H / 2 + 1, 26, won ? '#fff' : INK.mute, 'right'); else if (by) say('부전승', a + CW - 14, yy + H / 2 + 1, 18, INK.mute, 'right', 400); });
      }
      if (q.end !== null) { const a = px(q.end) + CW + GAP, b = py(q.end) + CARD / 2, who = v[q.end].winner; join(q.end, a - 4, b); say(q.p.goal, a + 8, b - 20, 22, who === undefined ? INK.mute : INK.accent); if (who !== undefined && names[who]) say(names[who], a + 8, b + 16, 30, INK.text, 'left', 700, END - 8); else { x.fillStyle = INK.line; x.fillRect(a + 8, b + 34, END - 40, 2); } }
    }
    say(SIGN, c.width - X, c.height - 34, 22, INK.mute, 'right', 400); return c;
  }

  // ---- 리그: 경기 목록, 순위, 리그표 ----
  // 라운드마다 제목과 경기. rounds: [{ title, rest: 쉬는 [번호], ids }], games[id]: [편, 편], res[id], now: 지금 할 경기 번호들
  // 한 편은 팀 번호 하나, 또는 복식이면 [사람, 사람]. 복식은 위에서 본 코트로, 나머지는 점수판 한 줄로 그린다. no[id]는 앞에 적을 글자, tag[id]는 이름표
  const marks = s => s ? s.length > 1 ? [s[1], s[2]] : s[0] === 2 ? ['무', '무'] : s[0] ? ['패', '승'] : ['승', '패'] : ['', ''];
  function games(box, { rounds, games, names, res, no, tag, me = -1, now = [], open, word = '결과', rested = '쉬는 팀' }) {
    const duo = x => [].concat(x), call = x => duo(x).map(w => names[w]).join('·'), held = box.querySelector('.is-open')?.dataset.id, hot = new Set([].concat(now));
    const state = (s, k) => !s ? '' : s[0] === k ? ' is-won' : ' is-lost', name = (w, tag = 'b') => el(tag, w === me ? 'is-me' : '', names[w]);
    function game(id) {
      const [a, b] = games[id], s = res[id], on = hot.has(id), pair = Array.isArray(a), m = marks(s), label = no ? no[id] : id + 1, e = el('button', (pair ? 'court' : 'duel') + (on ? ' is-now' : s ? ' is-done' : '')); e.type = 'button'; e.dataset.id = id;
      if (pair) {
        const top = el('span', 'court-top'), play = el('span', 'court-play'), side = (t, k) => { const x = el('span', 'court-side' + state(s, k)); x.append(name(t[0]), name(t[1]), el('i', '', m[k])); return x; }; top.append(el('b', '', label)); if (tag?.[id]) top.append(el('em', '', tag[id])); if (on) top.append(el('span', 'court-go', word + ' 넣기')); play.append(side(a, 0), el('span', 'court-net'), ...s ? [] : [el('span', 'court-say', '대')], side(b, 1)); e.append(top, play);
      } else { const mid = el('span', 'duel-score'); if (on && !s) mid.append(el('span', 'court-go', word + ' 넣기')); else mid.append(...[0, 1].map(k => el('i', state(s, k).trim(), m[k]))); const x = [a, b].map((w, k) => { const n = el('span', 'duel-team' + state(s, k)); n.append(name(w)); return n; }); e.append(el('span', 'duel-no', label), x[0], mid, x[1]); }
      e.setAttribute('aria-label', `${no ? no[id] : id + 1 + '경기'}, ${tag?.[id] ? tag[id] + ', ' : ''}${call(a)} 대 ${call(b)}, ${s ? (score(s) || (s[0] === 2 ? '무승부' : call(s[0] ? b : a) + ' 승리')) + `, ${word} 고치기` : word + ' 넣기'}`); e.addEventListener('click', () => { box.querySelector('.is-open')?.classList.remove('is-open'); e.classList.add('is-open'); open(id); }); return e;
    }
    box.replaceChildren(...rounds.map(r => {
      const w = el('section', 'round'), list = el('div', Array.isArray(games[r.ids[0]]?.[0]) ? 'courts' : 'duels'), left = r.ids.filter(id => !res[id]).length; if (r.title) { const h = el('h3', '', r.title); if (!left) h.append(el('span', '', '끝')); w.append(h); } list.append(...r.ids.map(game)); w.append(list);
      if (r.rest?.length) { const p = el('p', 'bench'); p.append(el('span', '', rested), ...r.rest.length > 8 ? [el('b', '', r.rest.length + '명')] : r.rest.map(x => name(x))); w.append(p); } return w;
    }));
    if (held) box.querySelector(`button[data-id="${held}"]`)?.focus({ preventScroll: true });
  }
  // 라운드 목록의 진행 막대
  const turns = (box, rounds, res) => rounds.map((r, i) => ({ title: rounds.length > 6 || !r.title ? String(i + 1) : r.title, name: r.title || `${i + 1}경기`, all: r.ids.length, done: r.ids.filter(id => res[id]).length, go: () => box.querySelector(`[data-id="${r.ids[0]}"]`)?.closest('.round').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }) }));
  // 사람마다 언제 치는지. heads: 라운드 이름, games[i]: [편, 편], at[i]: 몇 번째 라운드, say[i]: 아직 안 한 칸에 적을 글자, now: 지금 할 경기들
  function strip(box, { names, heads, games, at, say, res, me = -1, now = [] }) {
    const hot = new Set([].concat(now)), head = el('tr'), rows = names.map((_, w) => ({ w, on: new Map() })); games.forEach((g, i) => g.forEach((t, k) => t.forEach(w => rows[w].on.set(at[i], [i, k])))); head.append(el('th', '', '이름'), ...heads.map(t => { const h = el('th', '', t); h.scope = 'col'; return h; }));
    const body = rows.filter(r => r.on.size).map(({ w, on }) => { const e = el('tr', w === me ? 'is-me' : ''), h = el('th', '', names[w]); h.scope = 'row'; e.append(h, ...heads.map((_, c) => { const d = el('td'), g = on.get(c); if (!g) return d; const s = res[g[0]]; d.append(el('span', s ? s[0] === g[1] ? 'is-won' : s[0] === 2 ? '' : 'is-lost' : hot.has(g[0]) ? 'is-now' : '', s ? s[0] === 2 ? '무' : s[0] === g[1] ? '승' : '패' : say[g[0]])); return d; })); return e; });
    const t = el('thead'), b = el('tbody'); t.append(head); b.append(...body); box.replaceChildren(t, b);
  }
  // 순위표의 칸. rule: point(승점) | wins(이긴 경기)
  const HEAD = { point: ['순위', '팀', '승', '무', '패', '득실', '승점'], wins: ['순위', '팀', '승', '패', '득실'], people: ['순위', '이름', '경기', '승', '패', '득실'] };
  const line = (r, names, rule) => rule === 'people' ? [r.rank, names[r.who], r.all, r.win, r.lose, M.signed(r.diff)] : rule === 'point' ? [r.rank, names[r.who], r.win, r.draw, r.lose, M.signed(r.diff), r.point] : [r.rank, names[r.who], r.win, r.lose, M.signed(r.diff)];
  function table(box, list, names, rule, me = -1, up = 0) {
    const tr = (cells, tag, cls) => { const e = el('tr', cls); e.append(...cells.map(c => { const x = el(tag, '', c); if (tag === 'th') x.scope = 'col'; return x; })); return e; }, head = el('thead'), body = el('tbody'), done = list.some(r => r.play);
    head.append(tr(HEAD[rule], 'th')); body.append(...list.map((r, i) => tr(line(r, names, rule).map((c, k) => k || done ? c : '-'), 'td', [r.who === me ? 'is-me' : '', i < up ? 'is-up' : ''].filter(Boolean).join(' ')))); box.replaceChildren(head, body);
  }
  // 가로와 세로에 팀을 놓은 리그표. 왼쪽 팀이 본 결과를 적는다. 두 번씩 만나면 두 결과를 함께
  function cross(box, teams, games, res, names, me = -1) {
    const at = new Map(); games.forEach(([a, b], i) => { if (!res[i]) return; const s = res[i], put = (x, y, k) => { const key = x + ',' + y; if (!at.has(key)) at.set(key, []); at.get(key).push([s.length > 1 ? `${s[1 + k]}:${s[2 - k]}` : s[0] === 2 ? '무' : s[0] === k ? '승' : '패', s[0] === k]); }; put(a, b, 0); put(b, a, 1); });
    const head = el('tr'), body = teams.map(a => { const e = el('tr', a === me ? 'is-me' : ''), h = el('th', '', names[a]); h.scope = 'row'; e.append(h, ...teams.map(b => { const c = el('td', a === b ? 'is-self' : ''); (at.get(a + ',' + b) || []).forEach(([t, win]) => c.append(el('span', win ? 'is-won' : '', t))); return c; })); return e; }); head.append(el('th', ''), ...teams.map(b => { const h = el('th', '', names[b]); h.scope = 'col'; return h; })); const t = el('thead'), b = el('tbody'); t.append(head); b.append(...body); box.replaceChildren(t, b);
  }
  // 여러 묶음을 그림 한 장으로. 길면 옆 단으로 넘긴다. 묶음은 셋 중 하나이고 rest는 쉬는 이름들
  // 표 { title, head, rows: [[칸]], cols: [너비], align: 'lrc' } | 코트 { title, courts: [{ label, a: [이름, 이름], b, res }] } | 점수판 { title, duels: [{ label, a, b, res }] }
  async function paper({ title, lead = '', blocks, foot = true }) {
    const W = 640, X = 56, R = 50, CH = 142, DH = 56, rows = b => b.courts ? Math.ceil(b.courts.length / 2) * CH - 16 : b.duels ? b.duels.length * DH : (b.head ? 40 : 0) + b.rows.length * R, tall = b => (b.title ? 54 : 0) + rows(b) + (b.rest?.length ? 40 : 0) + 44, sum = blocks.reduce((n, b) => n + tall(b), 0), many = Math.min(blocks.length, Math.max(1, Math.round(sum / 1500))), goal = Math.max(sum / many, ...blocks.map(tall));
    await D.ready(title + lead + JSON.stringify(blocks) + SIGN + '쉼승패무'); const top = 118 + (lead ? 52 : 0), cols = [[]]; let h = 0; for (const b of blocks) { if (h && h + tall(b) / 2 > goal && cols.length < many) { cols.push([]); h = 0; } cols.at(-1).push(b); h += tall(b); }
    const c = document.createElement('canvas'); c.width = X * 2 + cols.length * W + (cols.length - 1) * X; c.height = top + Math.max(...cols.map(l => l.reduce((n, b) => n + tall(b), 0))) + 50; const { x, box, say } = brush(c), tone = (s, k) => !s ? [INK.soft, INK.text, 600] : s[0] === k ? [INK.navy, '#fff', 600] : [INK.fill, INK.mute, 400];
    say(title, X, 70, 44, INK.text, 'left', 700, c.width - X * 2); if (lead) say(lead, X, 128, 30, INK.accent, 'left', 600, c.width - X * 2);
    // 위에서 본 코트. 바깥 두 칸이 이름, 네트 쪽 칸이 점수
    const court = (g, px, py, w) => { const half = (w - 6) / 2, S = 44, m = marks(g.res), y = py + 36; say(g.label, px + 2, py + 16, 20, INK.text, 'left', 600, w); [g.a, g.b].forEach((t, k) => { const [fill, ink, bold] = tone(g.res, k), l = px + k * (half + 6), at = k ? l + S + 2 : l; t.forEach((s, i) => { box(at, y + i * 43, half - S - 2, 41, fill, k ? i ? [0, 0, 12, 0] : [0, 12, 0, 0] : i ? [0, 0, 0, 12] : [12, 0, 0, 0]); say(s, at + (half - S - 2) / 2, y + i * 43 + 22, 23, ink, 'center', bold, half - S - 10); }); const q = k ? l : l + half - S; box(q, y, S, 84, fill); say(m[k], q + S / 2, y + 43, 28, ink, 'center', 700); }); box(px + half + 1, y - 5, 4, 94, '#8b93a1', 2); };
    const duel = (g, px, py) => { const m = marks(g.res), y = py + 28, mid = px + W / 2; say(g.label, px + 4, y, 20, INK.mute, 'left', 400, 60); [g.a, g.b].forEach((s, k) => { const [fill, ink] = tone(g.res, k), l = mid - 52 + k * 54; box(l, y - 21, 50, 42, g.res ? fill : INK.fill, 8); say(m[k], l + 25, y + 1, 26, ink, 'center', 700); const lost = g.res && g.res[0] !== k; say(s, k ? mid + 68 : mid - 66, y + 1, 26, lost ? INK.mute : INK.text, k ? 'left' : 'right', lost ? 400 : 600, W / 2 - 76 - (k ? 0 : 50)); }); };
    cols.forEach((list, k) => { const px = X + k * (W + X); let y = top; for (const b of list) { if (b.title) { say(b.title, px, y + 26, 28, INK.text, 'left', 700, W); y += 54; }
      if (b.courts) b.courts.forEach((g, i) => court(g, px + i % 2 * 332, y + Math.floor(i / 2) * CH, 308)); else if (b.duels) b.duels.forEach((g, i) => duel(g, px, y + i * DH));
      else { let t = y; const free = W - b.cols.reduce((n, w) => n + (w || 0), 0), wide = b.cols.map(w => w || free / b.cols.filter(v => !v).length), rule = fill => { x.fillStyle = fill; x.fillRect(px, t, W, 2); }, row = (cells, mid, size, fill, bold) => { let l = px; cells.forEach((s, i) => { const a = b.align[i]; say(s, a === 'l' ? l + 6 : a === 'r' ? l + wide[i] - 6 : l + wide[i] / 2, mid, size, fill, { l: 'left', r: 'right', c: 'center' }[a], bold ? 600 : 400, wide[i] - 10); l += wide[i]; }); }; if (b.head) { row(b.head, t + 20, 20, INK.mute, false); t += 40; } rule(INK.line); for (const r of b.rows) { row(r, t + R / 2 + 1, 26, INK.text, true); t += R; rule(INK.hair); } }
      y += rows(b); if (b.rest?.length) { say('쉼', px + 2, y + 24, 20, INK.mute, 'left', 400); say(b.rest.length > 8 ? b.rest.length + '명' : b.rest.join('  '), px + 34, y + 24, 20, INK.text, 'left', 400, W - 40); y += 40; } y += 44; } });
    if (foot) say(SIGN, c.width - X, c.height - 34, 22, INK.mute, 'right', 400); return c;
  }

  // ---- 쪽의 뼈대: 명단 → 만들기 → 보기. 마지막 것은 브라우저에, 받은 것은 주소 기록에 남는다 ----
  // people, part, extra는 Draw.roster에 그대로 준다. check(줄 목록, 고른 값) → 못 하는 까닭, lines(live) → 만든 뒤 이름 칸에 다시 적을 줄, same(live, 줄 목록) → 결과를 남겨도 되는지
  // o: { key, min, max, team, unit, opts: [select id], sum(n, 고른 값), build(이름, 고른 값) → live, free: 바꿔도 결과가 남는 고르기, read(링크 값) → live | null, pack(live), show(live, 앱), settle(n) }
  function app(o) {
    // spot: 자리를 뽑았으면, 대진의 자리마다 이름 칸 몇 번째 이름이 앉았는지
    let live = null, made = null, spot = null, given = false, me = -1; const form = $('setup'), picks = () => Object.fromEntries(o.opts.map(k => [k, $(k).value]));
    const store = () => given ? history.replaceState({ made: D.pack(o.pack(live)), me }, '') : D.keep(o.key, { names: crew.names, n: crew.n, picks: picks(), made, spot, live: live && o.pack(live), me });
    const crew = D.roster({ min: o.min, max: o.max, unit: o.unit, people: o.people || (t => M.people(t, o.team)), part: o.part, extra: o.extra, change: () => { roster(); store(); } });
    // 지금 이름을 대진의 자리 순서로
    const seated = l => live && spot?.length === l.length ? spot.map(i => l[i]) : l, count = l => l ? l.res.filter(Boolean).length : 0;
    // 대진표를 만들 때의 이름 칸과 고른 것
    const origin = () => { if (o.lines) return o.lines(live); const l = [...live.names]; if (spot) spot.forEach((k, i) => { l[k] = live.names[i]; }); return l; }, same = () => !!live && crew.all.join('\n') === origin().join('\n') && o.opts.every(k => !made || made[k] === $(k).value);
    // 지금 이름 칸대로 고치면 결과가 얼마나 남는지. 새로 짜야 하면 null. { make() → 새 live, lost: 지워지는 결과 수, to: 앞 번호 → 새 번호, say }
    function plan() {
      if (!live || given || !made) return null; const p = picks(), l = crew.all, now = seated(l), stay = o.opts.every(k => made[k] === p[k] || o.free?.includes(k));
      if (stay && (o.same ? o.same(live, now) : M.renamed(live.names, now))) { const next = o.build(now, p, live); return { make: () => next, next, lost: count(live) - count(next), spot, say: '' }; }
      const c = o.carry?.(live, l, p, { made, stay, spot }); return c && { make: () => c.live, next: c.live, lost: count(live) - count(c.live), ...c };
    }
    function roster() {
      const l = crew.all, n = l.length, p = picks(); o.settle?.(n, p); const no = o.check?.(l, p) || '', keep = no ? null : plan(), had = count(live), back = same(); $('make').disabled = !!no; $('sum').textContent = no || keep?.sum || o.sum(n, p, l, keep?.next);
      $('make').textContent = !live ? '대진표 만들기' : back ? '보던 대진표로' : keep || no ? '바꾼 대로 고치기' : '새 대진표 만들기'; $('back').hidden = !live || back;
      $('keep-say').textContent = no || !live || back ? '' : [keep ? had ? keep.lost ? `넣은 결과 ${had}개 중 ${keep.lost}개가 지워져요.` : `넣은 결과 ${had}개는 그대로 남아요.` : '' : had ? `처음부터 다시 짜서 넣은 결과 ${had}개가 지워져요.` : '', keep?.say || (keep ? '' : o.why?.(live, l) || '')].filter(Boolean).join(' ');
    }
    const shot = () => ({ live, made, spot, me, names: origin(), picks: made || picks() });
    const log = past(shot, x => { ({ live, made, spot, me } = x); if (!given) { Object.entries(x.picks).forEach(([k, v]) => seg(k, v)); crew.set(x.names); } store(); view(true); });
    const ui = { get n() { return crew.n; }, get live() { return live; }, get me() { return me; }, get given() { return given; }, get made() { return made; }, set(next, say = '바꿨어요') { log.keep(say); live = next; if (!given) write(live); store(); ui.show(); }, wipe, show() { fill(); o.show(live, ui); $('take').hidden = !given; $('to-rank').hidden = !$('rank-box') || $('rank-box').hidden; if ($('wipe')) $('wipe').hidden = given || !live.res.some(Boolean) || !!$('again-draw') && !$('again-draw').hidden; }, start: fresh => start(fresh) };
    function fill() { const e = $('me'); if (!e) return; e.replaceChildren(new Option(me < 0 ? o.pick : '전체 보기', ''), ...live.names.map((s, i) => new Option(s, i))); e.value = me < 0 ? '' : me; }
    function view(play) { $('play').hidden = !play; form.hidden = play; quiet(); if (play) { $('edit').querySelector('[data-t]').textContent = given ? '새 대진표' : '명단 고치기'; ui.show(); } else roster(); }
    const write = l => { if (o.lines) crew.set(o.lines(l)); };
    form.addEventListener('submit', e => e.preventDefault()); form.addEventListener('input', e => { if (o.opts.includes(e.target.id)) { crew.paint(); roster(); store(); } });
    // fresh면 다시 뽑는다. 이름만 고쳤거나 결과를 옮길 수 있으면 남긴다
    const start = fresh => {
      if (!fresh && same()) { view(true); return scrollTo({ top: 0 }); }
      const p = picks(), l = crew.all, keep = fresh ? null : plan(), had = count(live); if (had && (!keep || keep.lost) && !confirm(keep ? `넣은 결과 ${had}개 중 ${keep.lost}개가 지워져요. 고칠까요?` : `넣은 결과 ${had}개가 지워져요. 대진표를 새로 만들까요?`)) return;
      const was = !!live, next = keep ? keep.make() : o.build(l, p, null); if (was) log.keep(keep ? '명단을 고쳤어요' : '새로 짰어요');
      if (!keep) me = -1; else if (keep.to && me >= 0) me = keep.to[me]; live = next; made = p; if (!keep || !('spot' in keep)) { spot = o.lines ? null : live.names.map(s => l.indexOf(s)); if (spot?.includes(-1)) spot = null; }
      const say = was && (keep ? '명단을 고쳤어요' : '새로 짰어요'); write(live); store(); view(true); if (say) log.say(say); scrollTo({ top: 0 });
    };
    // 대진은 두고 결과만 모두 지운다
    function wipe() { if (!confirm(`넣은 결과 ${count(live)}개를 모두 지울까요?`)) return; ui.set({ ...live, res: live.res.map(() => null) }, '결과를 모두 지웠어요'); scrollTo({ top: 0 }); }
    $('wipe')?.addEventListener('click', wipe); $('make').addEventListener('click', () => start(false)); $('back').addEventListener('click', () => { Object.entries(made || {}).forEach(([k, v]) => seg(k, v)); crew.set(origin()); store(); view(true); scrollTo({ top: 0 }); });
    $('to-rank').addEventListener('click', () => $('rank-box').scrollIntoView({ behavior: D.still() ? 'auto' : 'smooth', block: 'start' }));
    $('edit').addEventListener('click', () => { if (given) { given = false; D.forget(); log.clear(); load(); } view(false); scrollTo({ top: 0 }); });
    // 받은 대진표를 내 것으로. 다른 기기에서 이어서 쓸 때
    $('take').addEventListener('click', () => {
      const s = D.kept(o.key), mine = s?.live ? o.read(s.live) : null; if (count(mine) && !confirm('이 기기에서 쓰던 대진표가 지워져요. 받은 대진표로 바꿀까요?')) return;
      given = false; D.forget(); log.clear(); made = { ...picks(), ...o.picks(live) }; spot = null; Object.entries(made).forEach(([k, v]) => seg(k, v)); made = picks(); crew.set(origin()); store(); view(true); note('이 기기에 저장했어요. 다음에 열면 이어져요.');
    });
    $('me')?.addEventListener('change', () => { me = $('me').value === '' ? -1 : Number($('me').value); store(); ui.show(); });
    $('link').addEventListener('click', e => D.link(e.currentTarget, o.title, o.pack(live)));
    const whose = v => Number.isInteger(v) && v >= 0 && live && v < live.names.length ? v : -1;
    function load() {
      const s = D.kept(o.key), names = Array.isArray(s?.names) && s.names.every(v => typeof v === 'string') ? s.names : []; crew.set(names, Number.isInteger(s?.n) ? s.n : names.length || crew.n);
      o.opts.forEach(k => { const v = s?.picks?.[k]; if ([...$(k).options].some(e => e.value === v)) seg(k, v); }); crew.paint(); const more = form.querySelector('.opts'); more.open = o.opts.some(k => more.contains($(k)) && !($(k).selectedOptions[0]?.defaultSelected || !$(k).selectedIndex)); live = s?.live ? o.read(s.live) : null; made = live && s.made || null; spot = live && Array.isArray(s.spot) && s.spot.every(i => Number.isInteger(i) && i >= 0 && i < live.names.length) ? s.spot : null; me = whose(s?.me);
    }
    addEventListener('hashchange', () => { if (location.hash.startsWith('#s=')) location.reload(); });
    if (!(matchMedia('(pointer: coarse)').matches && navigator.share)) $('link').querySelector('[data-t]').textContent = '링크 복사';
    if ($('pad')) pads();
    // 쪽이 ui를 받은 다음에 부른다. 남아 있던 대진표가 있으면 바로 그린다
    ui.begin = () => { const raw = D.given(), got = raw && o.read(raw); if (got) { given = true; live = got; me = whose(history.state?.me); } else load(); view(!!live); };
    return ui;
  }

  root.MatchUI = { $, el, seg, score, note, past, quiet, pad, order, seat, place, shown, bracket, lines, rounds, steps, turns, strip, picture, games, table, cross, paper, HEAD, line, app };
})(globalThis);
