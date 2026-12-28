// 대진표 쪽들의 화면 공통: 명단 칸과 저장, 결과 넣는 창, 이어지는 대진 그림, 이미지. 계산은 match.js, 링크와 저장은 draw.js
(root => {
  const M = root.Match, D = root.Draw, $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const seg = (id, v) => { $(id).value = v; document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v))); };
  const score = r => r && r.length > 1 ? `${r[1]} : ${r[2]}` : '';
  const ro = n => /[036]$/.test(String(n)) ? '으로' : '로';

  // 결과 넣는 창. o: { title, names: [이름, 이름], draw: 비길 수 있는지, result, save(결과 | null) }
  let now = null, won = null;
  function pad(o) {
    now = o; won = o.result ? o.result[0] : null; $('pad-title').textContent = o.title; $('pad-draw').hidden = !o.draw; $('pad-clear').hidden = !o.result;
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
  // 대진 그림. parts: [{ title, columns: [{ title, ids }] }]
  function bracket(box, { v, names, no, parts, me = -1, open }) {
    // 결과를 넣고 다시 그려도 보던 자리와 누른 칸을 지킨다
    const was = [...box.querySelectorAll('.cup-roll')].map(e => e.scrollLeft), held = box.querySelector('.is-open')?.dataset.id;
    box.replaceChildren(...parts.map(p => {
      const wrap = el('section', 'cup'); if (p.title) wrap.append(el('h3', 'cup-title', p.title)); const roll = el('div', 'cup-roll'), cols = el('div', 'cup-cols'); roll.tabIndex = 0; roll.setAttribute('role', 'group'); roll.setAttribute('aria-label', (p.title || '대진표') + ', 옆으로 밀어서 보기');
      p.columns.forEach(c => { const col = el('div', 'cup-col'), list = el('div', 'cup-list'); col.append(el('h4', '', c.title), list); c.ids.forEach(id => list.append(card(v[id]))); cols.append(col); }); roll.append(cols); wrap.append(roll); return wrap;
    }));
    function card(m) {
      const gone = m.off || m.a === null && m.b === null, live = !m.bye && m.a !== undefined && m.b !== undefined && !m.off, e = el(live ? 'button' : 'div', 'cup-game' + (gone ? ' is-gone' : m.bye ? ' is-bye' : live && !m.result ? ' is-now' : '')); e.dataset.id = m.id; if (live) e.type = 'button';
      if (gone) return e; if (!m.bye) e.append(el('span', 'cup-no', `${no[m.id]}경기`));
      const rows = [0, 1].map(k => { const s = seat(m, k, names, no, v), r = el('span', 'cup-row' + (s.soft ? ' is-soft' : '') + (m.result ? m.result[0] === k ? ' is-won' : ' is-lost' : '') + (s.who === me && me >= 0 ? ' is-me' : '')); r.append(el('b', '', s.text)); if (m.result) r.append(el('i', '', m.result.length > 1 ? m.result[k + 1] : m.result[0] === k ? '승' : '')); return r; });
      e.append(...rows); if (live) { e.setAttribute('aria-label', `${no[m.id]}경기, ${names[m.a]} 대 ${names[m.b]}, ${m.result ? `${names[m.winner]} 승리 ${score(m.result)}, 결과 고치기` : '결과 넣기'}`); e.addEventListener('click', () => { box.querySelector('.is-open')?.classList.remove('is-open'); e.classList.add('is-open'); open(m.id); }); } return e;
    }
    lines(box, v); box.querySelectorAll('.cup-roll').forEach((e, i) => { e.scrollLeft = was[i] || 0; }); if (held) box.querySelector(`button[data-id="${held}"]`)?.focus({ preventScroll: true }); return box;
  }
  // 이긴 쪽이 올라가는 길을 선으로 잇는다
  function lines(box, v) {
    box.querySelectorAll('.cup-cols').forEach(cols => {
      cols.querySelector('svg')?.remove(); const cards = new Map([...cols.querySelectorAll('.cup-game')].map(e => [Number(e.dataset.id), e])), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), base = cols.getBoundingClientRect(); svg.setAttribute('class', 'cup-lines'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', cols.scrollWidth); svg.setAttribute('height', cols.scrollHeight);
      for (const [id, e] of cards) v[id].from.forEach((s, k) => {
        if (!s || !('win' in s) || !cards.has(s.win) || e.classList.contains('is-gone') || cards.get(s.win).classList.contains('is-gone')) return; const a = cards.get(s.win).getBoundingClientRect(), b = (e.querySelectorAll('.cup-row')[k] || e).getBoundingClientRect(), x1 = a.right - base.left, y1 = a.top + a.height / 2 - base.top, x2 = b.left - base.left, y2 = b.top + b.height / 2 - base.top, x = Math.round((x1 + e.getBoundingClientRect().left - base.left) / 2) + .5;
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x1} ${y1}H${x}V${y2}H${x2}`); if (v[s.win].winner !== undefined) p.setAttribute('class', 'is-on'); svg.append(p);
      });
      cols.prepend(svg);
    });
  }

  // 대진을 그림 한 장으로. 화면과 같은 짜임으로 다시 그린다
  async function picture({ v, names, no, parts, title, lead = '' }) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), CW = 260, GAP = 52, H = 46, CARD = H * 2, STEP = CARD + 40, X = 60; await D.ready(names.join('') + title + lead + '경기승자패부전도구팡tool.pangpang.me0123456789:' + parts.flatMap(p => [p.title || '', ...p.columns.map(k => k.title)]).join(''));
    let y = 130 + (lead ? 56 : 0); const at = new Map(), heads = [], group = new Map();
    for (const p of parts) {
      const rows = Math.max(...p.columns.map(k => k.ids.length)); if (p.title) { heads.push([p.title, X, y + 18, 34]); y += 60; } p.columns.forEach((k, i) => heads.push([k.title, X + i * (CW + GAP), y + 14, 24, '#525252'])); y += 48;
      p.columns.forEach((k, i) => k.ids.forEach((id, j) => group.set(id, p) && at.set(id, [X + i * (CW + GAP), y + (rows * STEP) * (j + .5) / k.ids.length - CARD / 2]))); y += rows * STEP + 20;
    }
    c.width = Math.max(900, X * 2 - GAP + Math.max(...parts.map(p => p.columns.length)) * (CW + GAP)); c.height = y + 70; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'middle';
    const say = (s, px, py, size, fill = '#171717', align = 'left', weight = 600, wide = 0) => { x.font = D.font(size, weight); x.fillStyle = fill; x.textAlign = align; x.fillText(wide ? D.fit(x, s, wide) : s, px, py); }, gone = m => m.off || m.a === null && m.b === null;
    say(title, X, 74, 46, '#1c2742', 'left', 600, c.width - X * 2); if (lead) say(lead, X, 134, 32, '#a9430d'); heads.forEach(([s, a, b, size, fill]) => say(s, a, b, size, fill || '#1c2742'));
    for (const [id, [px, py]] of at) v[id].from.forEach((s, k) => { if (!s || !('win' in s) || group.get(s.win) !== group.get(id) || gone(v[id]) || gone(v[s.win])) return; const [ax, ay] = at.get(s.win), mid = px - GAP / 2; x.strokeStyle = v[s.win].winner !== undefined ? '#1c2742' : '#cfd6e4'; x.lineWidth = 3; x.beginPath(); x.moveTo(ax + CW, ay + CARD / 2); x.lineTo(mid, ay + CARD / 2); x.lineTo(mid, py + H * (k + .5)); x.lineTo(px, py + H * (k + .5)); x.stroke(); });
    for (const [id, [px, py]] of at) { const m = v[id]; if (gone(m)) continue; x.fillStyle = '#fff'; x.strokeStyle = '#a9b4cb'; x.lineWidth = 2; x.beginPath(); x[x.roundRect ? 'roundRect' : 'rect'](px, py, CW, CARD, 8); x.fill(); x.stroke(); x.beginPath(); x.moveTo(px, py + H); x.lineTo(px + CW, py + H); x.strokeStyle = '#e5e5e5'; x.stroke(); if (!m.bye) say(`${no[id]}경기`, px, py - 13, 18, '#737373', 'left', 400);
      [0, 1].forEach(k => { const s = seat(m, k, names, no, v), w = m.result && m.result[0] === k, yy = py + H * (k + .5) + 1; say(s.text, px + 16, yy, s.soft ? 20 : 26, s.soft || m.result && !w ? '#737373' : w ? '#1c2742' : '#171717', 'left', s.soft || m.result && !w ? 400 : 600, CW - 90); if (m.result) say(m.result.length > 1 ? String(m.result[k + 1]) : w ? '승' : '', px + CW - 16, yy, 26, w ? '#1c2742' : '#737373', 'right'); }); }
    say('도구팡 tool.pangpang.me', c.width - X, c.height - 38, 22, '#737373', 'right', 400); return c;
  }

  // ---- 리그: 경기 목록, 순위, 리그표 ----
  // 라운드마다 제목과 경기 단추. rounds: [{ title, note, ids }], games[id]: [팀, 팀], res[id], now: 지금 할 경기
  // 한 편은 팀 번호 하나, 또는 복식이면 [사람, 사람]. no[id]는 앞에 적을 글자, tag[id]는 그 아래 이름표
  function games(box, { rounds, games, names, res, no, tag, me = -1, now = -1, open }) {
    const duo = x => [].concat(x), call = x => duo(x).map(w => names[w]).join('·'), held = box.querySelector('.is-open')?.dataset.id;
    box.replaceChildren(...rounds.flatMap(r => {
      const h = el('h3', '', r.title); if (r.note) h.append(el('span', '', r.note));
      return [h, ...r.ids.map(id => { const [a, b] = games[id], s = res[id], e = el('button', 'kdk-game' + (id === now ? ' is-now' : '')), side = (who, k) => { const t = el('span', 'kdk-team' + (s && s[0] === 1 - k ? ' is-lost' : '')); t.append(...duo(who).map(w => el('b', w === me ? 'is-me' : '', names[w]))); return t; }, mid = el('span', 'kdk-score'); e.type = 'button'; e.dataset.id = id;
        if (s && s.length > 1) mid.append(el('b', '', score(s))); else mid.append(el('i', '', !s ? '결과' : s[0] === 2 ? '무승부' : s[0] ? '패 : 승' : '승 : 패')); const at = el('span', 'kdk-no', String(no ? no[id] : id + 1)); if (tag?.[id]) at.append(el('em', '', tag[id])); e.append(at, side(a, 0), mid, side(b, 1));
        e.setAttribute('aria-label', `${no ? no[id] : id + 1 + '경기'}, ${tag?.[id] ? tag[id] + ', ' : ''}${call(a)} 대 ${call(b)}, ${s ? (score(s) || (s[0] === 2 ? '무승부' : call(s[0] ? b : a) + ' 승리')) + ', 결과 고치기' : '결과 넣기'}`); e.addEventListener('click', () => { box.querySelector('.is-open')?.classList.remove('is-open'); e.classList.add('is-open'); open(id); }); return e; })];
    }));
    if (held) box.querySelector(`button[data-id="${held}"]`)?.focus({ preventScroll: true });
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
  // 표 여럿을 그림 한 장으로. blocks: [{ title, head, rows: [[칸]], cols: [너비], align: 'lrc' }]. 길면 옆 단으로 넘긴다
  async function paper({ title, lead = '', blocks, foot = true }) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), W = 640, X = 56, R = 50, tall = b => 62 + (b.head ? 40 : 0) + b.rows.length * R + 34, sum = blocks.reduce((n, b) => n + tall(b), 0), many = Math.min(blocks.length, Math.max(1, Math.round(sum / 1500))), goal = Math.max(sum / many, ...blocks.map(tall));
    await D.ready(title + lead + JSON.stringify(blocks) + '도구팡tool.pangpang.me'); const top = 118 + (lead ? 52 : 0), cols = [[]]; let h = 0; for (const b of blocks) { if (h && h + tall(b) / 2 > goal && cols.length < many) { cols.push([]); h = 0; } cols.at(-1).push(b); h += tall(b); }
    c.width = X * 2 + cols.length * W + (cols.length - 1) * X; c.height = top + Math.max(...cols.map(l => l.reduce((n, b) => n + tall(b), 0))) + 60; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'middle';
    const say = (s, px, py, size, fill, align, weight, wide) => { x.font = D.font(size, weight); x.fillStyle = fill; x.textAlign = align; x.fillText(wide ? D.fit(x, String(s), wide) : s, px, py); }, rule = (px, py, fill) => { x.fillStyle = fill; x.fillRect(px, py, W, 2); };
    say(title, X, 70, 44, '#1c2742', 'left', 600, c.width - X * 2); if (lead) say(lead, X, 128, 30, '#a9430d', 'left', 600, c.width - X * 2);
    cols.forEach((list, k) => { const px = X + k * (W + X); let y = top; for (const b of list) { say(b.title, px, y + 26, 28, '#1c2742', 'left', 600, W); y += 54; const free = W - b.cols.reduce((n, w) => n + (w || 0), 0), wide = b.cols.map(w => w || free / b.cols.filter(v => !v).length), row = (cells, mid, size, fill, bold) => { let l = px; cells.forEach((s, i) => { const a = b.align[i]; say(s, a === 'l' ? l + 6 : a === 'r' ? l + wide[i] - 6 : l + wide[i] / 2, mid, size, fill, { l: 'left', r: 'right', c: 'center' }[a], bold ? 600 : 400, wide[i] - 10); l += wide[i]; }); };
      if (b.head) { row(b.head, y + 20, 20, '#5b6478', false); y += 40; } rule(px, y, '#a9b4cb'); for (const r of b.rows) { row(r, y + R / 2 + 1, 26, '#171717', true); y += R; rule(px, y, '#e3e7ef'); } y += 42; } });
    if (foot) say('도구팡 tool.pangpang.me', c.width - X, c.height - 34, 22, '#5b6478', 'right', 400); return c;
  }

  // ---- 쪽의 뼈대: 명단 → 만들기 → 보기. 마지막 것은 브라우저에, 받은 것은 주소 기록에 남는다 ----
  // people(글) → 줄 목록(없으면 match.js의 것), row(줄, 번호, 고친 줄 넣기) → li, check(줄 목록, 고른 값) → 못 하는 까닭, lines(live) → 명단 칸에 적을 줄, same(live, 줄 목록) → 결과를 남겨도 되는지
  // o: { key, min, max, team, unit, opts: [select id], sum(n, 고른 값), build(이름, 고른 값) → live, free: 바꿔도 결과가 남는 고르기, read(링크 값) → live | null, pack(live), show(live, 앱), settle(n) }
  // names는 적은 이름, all()은 고른 인원만큼 번호를 채운 줄이다
  function app(o) {
    let names = [], live = null, made = null, given = false, me = -1; const form = $('setup'), picks = () => Object.fromEntries(o.opts.map(k => [k, $(k).value]));
    const store = () => given ? history.replaceState({ made: D.pack(o.pack(live)), me }, '') : D.keep(o.key, { text: $('names').value, names, n: crowd.n, picks: picks(), made, live: live && o.pack(live), me });
    const crowd = D.crowd({ min: o.min, max: o.max, change: () => { roster(); store(); } }), all = () => D.numbered(names, crowd.n, o.unit);
    // 적은 이름이 있으면 그 수가 인원이 된다. 모자란 만큼은 직접 늘릴 수 있다
    const settle = () => { crowd.least(names.length); if (names.length) crowd.set(names.length, true); };
    const list = text => (o.people || (t => M.people(t, o.team)))(text), lines = l => o.lines ? o.lines(l) : [...l.names];
    function roster() {
      const l = all(), n = l.length, much = names.length > o.max, p = picks(); $('found').textContent = much ? `${names.length}${o.unit}이에요. ${o.max}${o.unit}까지 할 수 있어요` : !names.length ? '' : n > names.length ? `이름 ${names.length}${o.unit}, 나머지 ${n - names.length}${o.unit}은 번호로 나와요` : `${n}${o.unit} 모두 이름이 있어요`;
      const need = o.need?.(p); if (need) $('names-box').open = true; $('found-box').hidden = !names.length && !need; o.settle?.(n, p); const no = !much && o.check?.(l, p) || ''; $('make').disabled = much || !!no; $('sum').textContent = much ? '' : no || o.sum(n, p, l);
      $('who').replaceChildren(...(need ? l : names).map((s, i) => { if (o.row) return o.row(s, i, now => { names = all(); names[i] = now; $('names').value = names.join('\n'); settle(); roster(); store(); }); const e = el('li'); e.append(el('span', '', i + 1), el('b', '', s)); return e; }));
    }
    const ui = { get n() { return crowd.n; }, get live() { return live; }, get me() { return me; }, get given() { return given; }, get made() { return made; }, set(next) { live = next; if (!given && o.lines) write(lines(live)); store(); ui.show(); }, show() { fill(); o.show(live, ui); }, start: fresh => start(fresh) };
    function fill() { const e = $('me'); if (!e) return; e.replaceChildren(new Option(o.all, ''), ...live.names.map((s, i) => new Option(s, i))); e.value = me < 0 ? '' : me; }
    function view(play) { $('play').hidden = !play; form.hidden = play; if (play) { $('edit').querySelector('[data-t]').textContent = given ? '새 대진표' : '명단 고치기'; ui.show(); } else roster(); }
    // 모두 번호뿐이면 이름 칸을 비워 둔다
    const write = l => { names = l.every(s => M.blank(s.split(' ')[0]) && s.split(' ').length === 1) ? [] : l; $('names').value = names.join('\n'); crowd.least(names.length); crowd.set(l.length, true); };
    const type = () => { names = list($('names').value); settle(); roster(); store(); };
    form.addEventListener('submit', e => e.preventDefault()); $('names').addEventListener('input', type); form.addEventListener('input', e => { if (e.target.id !== 'names') { roster(); store(); } });
    // fresh면 다시 뽑는다. 이름만 고친 것이면 결과를 남긴다
    const start = fresh => { const p = picks(), keep = !fresh && live && made && o.opts.every(k => made[k] === p[k] || o.free?.includes(k)) && (o.same ? o.same(live, all()) : M.renamed(live.names, all())); if (!keep && live?.res.some(Boolean) && !confirm('넣은 결과가 지워져요. 대진표를 새로 만들까요?')) return; if (!keep) me = -1; live = o.build(all(), p, keep ? live : null); made = p; write(lines(live)); store(); view(true); scrollTo({ top: 0 }); };
    $('make').addEventListener('click', () => start(false));
    $('edit').addEventListener('click', () => { if (given) { given = false; D.forget(); load(); } view(false); scrollTo({ top: 0 }); });
    $('me')?.addEventListener('change', () => { me = $('me').value === '' ? -1 : Number($('me').value); store(); ui.show(); });
    $('link').addEventListener('click', e => D.link(e.currentTarget, o.title, o.pack(live)));
    const whose = v => Number.isInteger(v) && v >= 0 && live && v < live.names.length ? v : -1;
    function load() {
      const s = D.kept(o.key); $('names').value = typeof s?.text === 'string' ? s.text : ''; names = Array.isArray(s?.names) && s.names.every(v => typeof v === 'string') ? s.names : list($('names').value); crowd.least(names.length); crowd.set(Number.isInteger(s?.n) ? s.n : names.length || crowd.n, true); if (names.length) $('names-box').open = true;
      o.opts.forEach(k => { const v = s?.picks?.[k]; if ([...$(k).options].some(e => e.value === v)) seg(k, v); }); live = s?.live ? o.read(s.live) : null; made = live && s.made || null; me = whose(s?.me);
    }
    addEventListener('hashchange', () => { if (location.hash.startsWith('#s=')) location.reload(); });
    if (!(matchMedia('(pointer: coarse)').matches && navigator.share)) $('link').querySelector('[data-t]').textContent = '링크 복사';
    if ($('pad')) pads();
    // 쪽이 ui를 받은 다음에 부른다. 남아 있던 대진표가 있으면 바로 그린다
    ui.begin = () => { const raw = D.given(), got = raw && o.read(raw); if (got) { given = true; live = got; me = whose(history.state?.me); } else load(); view(!!live); };
    return ui;
  }

  root.MatchUI = { $, el, seg, score, pad, order, seat, bracket, lines, picture, games, table, cross, paper, HEAD, line, app };
})(globalThis);
