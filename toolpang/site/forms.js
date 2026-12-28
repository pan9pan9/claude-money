// 대진표를 표 한 장으로 짜서 엑셀과 한글파일로 저장한다. 짜는 셈은 브라우저 없이도 검사할 수 있다
(root => {
  const M = typeof module !== 'undefined' ? require('./match.js') : root.Match, INK = '1C2742', SOFT = '737373', LINE = 'A9B4CB';
  // 장(A4): { name, title, wide, cols: [mm], rows: [mm], cells: [{ r, c, t, size, bold, soft, h, edge: 'lrtb', fill }] }. r과 c는 0부터

  // 지면 떨어지는 대진: 이름을 밑줄 위에 적고, 두 줄을 세로줄로 묶어 다음 줄로 잇는다. parts와 v, no는 match-ui.js의 것과 같다. seat(m, k, 선으로 이어졌는지)는 자리의 글자
  // 첫 줄이 32팀을 넘으면 위쪽, 아래쪽, 결승으로 나눈다
  const split = parts => parts.flatMap(p => { const n = p.columns[0].ids.length; if (n <= 16) return [p]; const half = k => ({ title: p.title, name: k ? '아래쪽' : '위쪽', win: '결승 진출', columns: p.columns.slice(0, -1).map(c => ({ title: c.title, ids: c.ids.slice(k * c.ids.length / 2, (k + 1) * c.ids.length / 2) })) }); return [half(0), half(1), { title: p.title, name: '결승', win: p.win, columns: p.columns.slice(-1) }]; });
  function cup({ v, no, parts, title, seat, win = '우승' }) {
    return split(parts).map(p => {
      const spot = new Map(), cells = new Map(), put = (r, c, o) => { const k = r + ',' + c, was = cells.get(k) || { r, c, edge: '' }; cells.set(k, { ...was, ...o, edge: was.edge + (o.edge || '') }); }, here = new Set(p.columns.flatMap(c => c.ids)), gone = m => m.off || m.a === null && m.b === null; let leaf = 0;
      // 다른 조에서 내려온 팀의 줄은 앞 경기의 세로줄에 닿지 않게 그 경기보다 바깥에 둔다
      const over = id => { const s = spot.get(id), half = s.mid - s.a; return half + (half % 2 ? 1 : 2); };
      p.columns.forEach((col, i) => col.ids.forEach(id => {
        const m = v[id], from = m.from.map(s => s && 'win' in s && here.has(s.win) ? spot.get(s.win).mid : null); let [a, b] = from;
        if (a === null && b === null) { a = leaf; b = leaf + 2; leaf += 4; } else if (a === null) a = b - over(m.from[1].win); else if (b === null) b = a + over(m.from[0].win); spot.set(id, { i, a, b, mid: (a + b) / 2 });
      }));
      const low = Math.min(...[...spot.values()].map(s => s.a)), end = Math.max(...[...spot.values()].map(s => s.b)) - low + 1, top = 1;
      for (const [id, s] of spot) {
        const m = v[id], c = s.i * 2, A = s.a - low + top, B = s.b - low + top; if (gone(m) || m.bye) continue;
        [A, B].forEach((r, k) => { const x = seat(m, k, !!m.from[k] && 'win' in m.from[k] && here.has(m.from[k].win) && !v[m.from[k].win].bye), won = m.result && m.result[0] === k; put(r, c, { t: x.text, soft: x.soft, bold: !x.soft && (!m.result || won), edge: 'b' }); put(r, c + 1, { t: m.result ? m.result.length > 1 ? m.result[k + 1] : won ? '승' : '' : '', bold: won, h: 'center', edge: 'b' }); });
        for (let r = A + 1; r <= B; r++) put(r, c + 1, { edge: 'r' }); put(s.mid - low + top, c, { t: no[id] + '경기', soft: true, h: 'right', small: true });
      }
      const final = p.columns.at(-1).ids[0], f = spot.get(final), n = p.columns.length; if (p.columns.at(-1).ids.length === 1 && !gone(v[final]) && !v[final].bye) { const r = f.mid - low + top; if (p.win !== false) { put(r - 1, n * 2, { t: p.win || win, soft: true, small: true }); put(r, n * 2, { t: v[final].winner === undefined ? '' : seat({ a: v[final].winner, from: [] }, 0).text, bold: true, edge: 'b' }); } }
      p.columns.forEach((k, i) => put(0, i * 2, { t: k.title, soft: true, small: true }));
      const total = end + top, h = Math.min(11, 252 / total), wide = 190 / (n + (p.win === false ? 0 : 1)), sw = Math.min(9, wide * .26), pt = Math.min(11, h * 2.05);
      const cols = p.columns.flatMap(() => [wide - sw, sw]); if (p.win !== false) cols.push(wide);
      const sub = [p.title, p.name].filter(Boolean).join(' '); return { name: sub || title, title: sub ? `${title} - ${sub}` : title, cols, rows: Array(total).fill(h), cells: [...cells.values()].map(({ small, ...o }) => ({ ...o, size: small ? pt * .82 : pt })) };
    });
  }

  // 결과를 표에 적는 말. 앞 팀 쪽에서 본 것
  const said = s => !s ? ':' : s.length > 1 ? `${s[1]} : ${s[2]}` : s[0] === 2 ? '무승부' : s[0] ? '패 : 승' : '승 : 패';
  // 리그표 한 묶음의 칸들. teams: names의 번호, games: [[팀, 팀]], top: 시작 줄, room: 팀 칸 수(조마다 팀 수가 달라도 줄을 맞춘다)
  function grid({ names, teams, games, res, list, rule, blank, corner = '팀', top = 0, room = teams.length, short }) {
    const box = 'lrtb', last = rule === 'point' ? ['승', '무', '패', '득실', '승점', '순위'] : ['승', '패', '득실', '순위'], at = new Map(list?.map(r => [r.who, r]) || []), on = !!list?.some(r => r.play), got = new Map(), put = (r, c, t, o) => ({ r: top + r, c, t, size: 11, h: 'center', edge: box, ...o }), head = { size: 10, bold: true, fill: 'E8ECF4' };
    games.forEach(([a, b], i) => { const s = res?.[i]; if (s) [[a, b, 0], [b, a, 1]].forEach(([x, y, k]) => { const key = x + ',' + y; got.set(key, [got.get(key), s.length > 1 ? `${s[1 + k]}:${s[2 - k]}` : s[0] === 2 ? '무' : s[0] === k ? '승' : '패'].filter(Boolean).join(' ')); }); });
    const cells = [put(0, 0, corner, head), ...M.range(room).map(i => put(0, i + 1, i < teams.length ? short ? i + 1 : names[teams[i]] : '', head)), ...last.map((s, i) => put(0, room + 1 + i, s, head))];
    teams.forEach((who, i) => { const r = at.get(who), v = !on ? last.map(() => '') : rule === 'point' ? [r.win, r.draw, r.lose, r.diff, r.point, r.rank] : [r.win, r.lose, r.diff, r.rank];
      cells.push(put(i + 1, 0, short ? `${i + 1}. ${names[who]}` : names[who], { bold: !blank, soft: blank, h: blank ? 'left' : 'center' }), ...M.range(room).map(j => put(i + 1, j + 1, i === j ? '' : got.get(who + ',' + teams[j]) || '', { fill: i === j || j >= teams.length ? 'D5DAE4' : undefined })), ...v.map((t, k) => put(i + 1, room + 1 + k, t))); }); return cells;
  }
  const columns = (W, first, room, tail, rule) => { const n = rule === 'point' ? 6 : 4; return [first, ...Array(room).fill((W - first - tail * n) / room), ...Array(n).fill(tail)]; };
  // 경기 순서: 한 장에 두 단, 넘치면 다음 장. all: [제목, 오른쪽 글] | [번호, 앞 팀, 결과, 뒤 팀]. no: 번호 칸 너비
  function turns(all, title, wide, no = 10) {
    const W = wide ? 277 : 190, lines = wide ? 21 : 32, per = lines * 2, pages = [], list = all; all = []; for (const x of list) { if (x.length === 2 && all.length % lines === lines - 1) all.push(null); all.push(x); } // 라운드 이름만 칸 끝에 남지 않게 한 줄 비운다
    for (let p = 0; p * per < all.length; p++) { const part = all.slice(p * per, (p + 1) * per), rows = Math.min(lines, part.length), two = part.length > lines, half = two ? W / 2 - 3 : Math.min(W, 130), cs = []; const col = [no, (half - no - 22) / 2, 22, (half - no - 22) / 2];
      part.forEach((x, i) => { if (!x) return; const r = i % lines, c = i >= lines ? 5 : 0; if (x.length === 2) { cs.push({ r, c, t: '', edge: 'b' }, { r, c: c + 1, t: x[0], size: 10, bold: true, edge: 'b' }, { r, c: c + 2, t: '', edge: 'b' }, { r, c: c + 3, t: x[1], size: 9, soft: true, h: 'right', edge: 'b' }); } else x.forEach((t, k) => cs.push({ r, c: c + k, t, size: k ? 11 : 9, soft: !k, bold: k === 1 || k === 3, h: k === 1 ? 'right' : k === 3 ? 'left' : 'center', edge: 'b' })); });
      pages.push({ name: '경기 순서', title: `${title} - 경기 순서`, wide, middle: true, cols: two ? [...col, 6, ...col] : col, rows: Array(rows).fill(Math.min(9, (wide ? 165 : 248) / lines)), cells: cs }); }
    return pages;
  }
  // 리그전 표: 리그표 한 장과 경기 순서. rounds: [{ games: [[팀, 팀]], rest }], list: standings의 결과(없으면 빈칸)
  function league({ title, names, rounds, res, list, rule, blank, wide = names.length > 6 }) {
    const n = names.length, short = !blank && n > 10, main = { name: '리그표', title: `${title} - 리그표`, wide, middle: true, cols: columns(wide ? 277 : 190, wide ? 40 : 34, n, wide ? 11 : 10, rule), rows: Array(n + 1).fill(Math.min(14, (wide ? 165 : 240) / (n + 1))), cells: grid({ names, teams: M.range(n), games: rounds.flatMap(r => r.games), res, list, rule, blank, short }) };
    const all = []; let g = 0; rounds.forEach((r, i) => { all.push([`${i + 1}라운드`, r.rest === null || r.rest === undefined ? '' : `쉬는 팀: ${names[r.rest]}`]); r.games.forEach(([a, b]) => { all.push([g + 1, names[a], said(res && res[g]), names[b]]); g++; }); }); return [main, ...turns(all, title, wide)];
  }
  // 조별 리그표. groups: [{ name, teams, games, res, list }], all: 경기 순서(turns와 같다). 한 장에 26줄까지 조를 쌓는다
  function pools({ title, names, groups, rule, blank, all }) {
    const room = Math.max(...groups.map(g => g.teams.length)), each = Math.max(1, Math.floor(27 / (room + 2))), pages = [];
    for (let p = 0; p < groups.length; p += each) { const part = groups.slice(p, p + each), cells = []; let top = 0; for (const g of part) { cells.push(...grid({ names, ...g, rule, blank, corner: g.name, top, room })); top += g.teams.length + 2; }
      const rows = Array(top - 1).fill(Math.min(11, 246 / (top - 1))); pages.push({ name: '조별 리그표', title: `${title} - 조별 리그표`, middle: true, cols: columns(190, 34, room, 9.5, rule), rows, cells }); }
    return [...pages, ...turns(all, title)];
  }
  // 엑셀은 점수를 넣으면 승점과 순위가 나오게 수식으로 만든다. list: [[라운드 이름, 앞 팀, 뒤 팀]], groups: [{ name, teams }]. 조가 하나면 name이 없다
  function book({ title, names, list, res, rule, groups }) {
    const F1 = 5, L = F1 + list.length - 1, C = (r, c, x) => [ref(r - 1, c), x], cell = (v, s = {}) => ({ v, s: { size: 11, color: '171717', line: 'C6CDDA', box: 1, h: 'center', ...s } }), f = (x, s = {}) => ({ f: x, s: { size: 11, color: '171717', line: 'C6CDDA', box: 1, h: 'center', ...s } }), head = v => cell(v, { bold: 1, fill: 'E8ECF4' }), note = v => ({ v, s: { size: 10, color: SOFT } }), G = c => `경기!$${c}$${F1}:$${c}$${L}`;
    // 경기: A 번호, B 라운드, C 팀, D 점수, E 점수, F 팀, G 결과(1 앞이 이김, 2 뒤가 이김, 0 비김)
    const game = new Map([C(1, 0, { v: title, s: { size: 16, bold: 1, color: INK } }), C(2, 0, note('노란 칸에 점수를 넣으면 순위 시트가 저절로 바뀝니다.' + (res?.some(r => r?.length === 1) ? ' 점수 없이 이긴 쪽만 넣은 경기는 1 대 0으로 적었습니다.' : ''))), ...['경기', '라운드', '팀', '점수', '점수', '팀', '결과'].map((v, i) => C(F1 - 1, i, head(v)))]);
    list.forEach(([r, a, b], i) => { const y = F1 + i, s = res?.[i], sc = s?.length > 1 ? s.slice(1) : s ? s[0] === 2 ? [0, 0] : s[0] ? [0, 1] : [1, 0] : [null, null]; [cell(i + 1), cell(r), cell(names[a], { bold: 1, h: 'right' }), cell(sc[0], { fill: 'FFF7D6' }), cell(sc[1], { fill: 'FFF7D6' }), cell(names[b], { bold: 1, h: 'left' }), f(`IF(OR(D${y}="",E${y}=""),"",IF(D${y}>E${y},1,IF(D${y}<E${y},2,0)))`, { color: SOFT })].forEach((x, c) => game.set(...C(y, c, x))); });
    const H = ['순위', '팀', '경기', '승', '무', '패', '득점', '실점', '득실', rule === 'point' ? '승점' : '승수', '비교값'], rank = new Map([C(1, 0, { v: title + ' 순위', s: { size: 16, bold: 1, color: INK } }), C(2, 0, note(rule === 'point' ? '이기면 3점, 비기면 1점. 승점, 득실차, 다득점 순서로 정합니다. 모두 같으면 같은 순위입니다.' : '이긴 경기, 득실차, 다득점 순서로 정합니다. 맞대결 결과는 반영하지 않으니 이긴 경기가 같으면 직접 확인하세요.'))]), high = { 1: 30 }; let y = 4;
    for (const g of groups) {
      if (g.name) { rank.set(...C(y, 0, { v: g.name, s: { size: 13, bold: 1, color: INK } })); high[y++] = 24; } H.forEach((v, i) => rank.set(...C(y, i, head(v)))); high[y++] = 24; const T0 = y, T1 = y + g.teams.length - 1;
      for (const who of g.teams) { const two = (x, z) => `COUNTIFS(${G('C')},B${y},${G('G')},${x})+COUNTIFS(${G('F')},B${y},${G('G')},${z})`; [f(`RANK(K${y},K$${T0}:K$${T1})`, { bold: 1, color: INK }), cell(names[who], { bold: 1, h: 'left' }), f(`D${y}+E${y}+F${y}`), f(two(1, 2)), f(two(0, 0)), f(two(2, 1)), f(`SUMIFS(${G('D')},${G('C')},B${y})+SUMIFS(${G('E')},${G('F')},B${y})`), f(`SUMIFS(${G('E')},${G('C')},B${y})+SUMIFS(${G('D')},${G('F')},B${y})`), f(`G${y}-H${y}`), f(rule === 'point' ? `D${y}*3+E${y}` : `D${y}`, { bold: 1 }), f(`J${y}*1000000+I${y}*1000+G${y}`, { color: SOFT })].forEach((x, c) => rank.set(...C(y, c, x))); high[y++] = 24; } y++;
    }
    return [{ name: '경기', cells: game, cols: [7, groups.length > 1 ? 14 : 8, 22, 8, 8, 22, 7], tall: { 1: 30, ...Object.fromEntries(M.range(L - F1 + 2).map(i => [F1 - 1 + i, 24])) }, freeze: F1 - 1, active: 'D' + F1, lists: [{ at: `D${F1}:E${L}`, whole: 999, say: '0부터 999까지 넣어 주세요.' }] }, { name: '순위', cells: rank, cols: [7, 22, 7, 7, 7, 7, 8, 8, 8, 8, 12], tall: high }];
  }
  const leagueBook = o => book({ ...o, list: o.rounds.flatMap((r, i) => r.games.map(g => [i + 1, ...g])), groups: [{ teams: M.range(o.names.length) }] });

  const letter = n => (n > 25 ? letter(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26), ref = (r, c) => letter(c) + (r + 1);
  const safe = s => s.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28).trim() || '대진표';
  // 표 한 장을 엑셀 시트로. 첫 줄은 제목
  function sheet(p, i) {
    const cells = new Map([['A1', { v: p.title, s: { size: 16, bold: 1, color: INK } }]]), tall = { 1: 30 };
    p.rows.forEach((h, r) => { tall[r + 2] = Math.round(Math.max(15, h * 2.835) * 10) / 10; });
    for (const o of p.cells) { const f = fit(String(o.t ?? ''), o.size || 11, p.cols[o.c], p.rows[o.r]); cells.set(ref(o.r + 1, o.c), { v: o.t === undefined || o.t === '' ? null : o.t, s: { size: Math.round(f.size), wrap: f.wrap ? 1 : undefined, bold: o.bold ? 1 : 0, color: o.soft ? SOFT : '171717', line: o.edge ? INK : undefined, edge: o.edge || undefined, h: o.h, fill: o.fill } }); }
    return { name: safe(p.name) + (i ? ` ${i + 1}` : ''), cells, cols: p.cols.map(w => Math.round(w / 1.95 * 10) / 10), tall, wide: p.wide, active: i ? undefined : 'A1' };
  }
  // 앞에 다른 시트가 있으면 이름이 겹칠 때만 번호를 붙인다
  function xlsx(pages, more = []) {
    const seen = new Map(), list = pages.map((p, i) => { const s = sheet(p, more.length ? 0 : i); if (!more.length) return s; const k = (seen.get(s.name) || 0) + 1; seen.set(s.name, k); return { ...s, name: s.name + (k > 1 ? ` ${k}` : ''), active: undefined }; }); return (root.Book || require('./xlsx.js')).book([...more, ...list]);
  }

  // 복식(배드민턴·KDK): 경기 순서, 사람마다 몇 라운드에 어느 코트인지. l: { names, games: [[라운드, 사람 넷]], res }. single이면 코트가 하나라 라운드로 나누지 않는다
  function duos(l, { title, blank, rest: idle = () => [], single = false, table = null }) {
    const n = l.names.length, R = l.games.length ? l.games.at(-1)[0] + 1 : 0, pairs = l.games.map(([, a, b, x, y]) => [[a, b], [x, y]].map(p => p.map(w => l.names[w]).join(' · '))), nth = i => i - l.games.findIndex(g => g[0] === l.games[i][0]) + 1, all = single ? pairs.map(([a, b], i) => [i + 1, a, said(l.res[i]), b]) : M.range(R).flatMap(r => { const ids = M.range(l.games.length).filter(i => l.games[i][0] === r), rest = idle(r).map(i => l.names[i]); return [[`${r + 1}라운드`, rest.length ? rest.length < 4 ? `쉼: ${rest.join(', ')}` : `${rest.length}명 쉼` : ''], ...ids.map(i => [`${nth(i)}코트`, pairs[i][0], said(l.res[i]), pairs[i][1]])]; });
    const box = 'lrtb', head = { size: 10, bold: true, h: 'center', edge: box, fill: 'E8ECF4' }, first = blank ? 60 : 40, w = Math.min(14, (190 - first - 16) / R), rows = n + 1, cells = [{ r: 0, c: 0, t: '이름', ...head }, ...M.range(R).map(r => ({ r: 0, c: r + 1, t: `${r + 1}`, ...head })), { r: 0, c: R + 1, t: '경기', ...head }, ...l.names.flatMap((s, i) => { const at = M.range(R).map(r => { const k = l.games.findIndex(g => g[0] === r && g.indexOf(i, 1) > 0); return k < 0 ? '' : single ? '○' : nth(k); }); return [{ r: i + 1, c: 0, t: s, size: 11, bold: !blank, soft: blank, edge: box }, ...at.map((t, r) => ({ r: i + 1, c: r + 1, t, size: 11, h: 'center', edge: box, fill: t === '' ? 'EEF0F4' : undefined })), { r: i + 1, c: R + 1, t: at.filter(t => t !== '').length, size: 11, h: 'center', edge: box }]; })];
    // 결과가 있으면 순위 한 장. table: 순위대로 [{ rank, who, play, win, lose, diff }]
    const place = table?.some(x => x.win || x.lose || x.draw) ? [{ name: '순위', title: `${title} - 순위`, middle: true, cols: [16, 60, 16, 16, 20], rows: Array(table.length + 1).fill(Math.min(9, 246 / (table.length + 1))), cells: [['순위', '이름', '승', '패', '득실'], ...table.map(x => [x.rank, l.names[x.who], x.win, x.lose, M.signed(x.diff)])].flatMap((row, r) => row.map((t, c) => r ? { r, c, t, size: 11, bold: c === 1, h: c === 1 ? 'left' : 'center', edge: box } : { r, c, t, ...head })) }] : [];
    return { title, place, order: turns(all, title, false, 15), mine: { name: single ? '사람마다 경기' : '사람마다 코트', title: `${title} - ${single ? '몇 번째 경기에 치는지' : '라운드마다 들어갈 코트'}`, middle: true, cols: [first, ...Array(R).fill(w), 16], rows: Array(rows).fill(Math.min(9, 246 / rows)), cells } };
  }
  // 점수를 넣으면 사람마다 승패가 세어지는 엑셀
  function duoBook(l, title) {
    const F1 = 5, L = F1 + l.games.length - 1, line = { size: 11, color: '171717', line: 'C6CDDA', box: 1, h: 'center' }, cell = (v, s) => ({ v, s: { ...line, ...s } }), f = (x, s) => ({ f: x, s: { ...line, ...s } }), head = v => cell(v, { bold: 1, fill: 'E8ECF4' }), note = v => ({ v, s: { size: 10, color: SOFT } }), big = v => ({ v, s: { size: 16, bold: 1, color: INK } }), G = c => `경기!$${c}$${F1}:$${c}$${L}`, put = (m, y, list) => list.forEach((x, c) => m.set(ref(y - 1, c), x)), one = new Map([['A1', big(title)], ['A2', note('노란 칸에 점수를 넣으면 순위 시트의 승패가 저절로 바뀝니다.')]]), two = new Map([['A1', big(title + ' 순위')], ['A2', note('이긴 경기, 득실차 순서입니다. 둘 다 같으면 같은 순위입니다.')]]);
    put(one, F1 - 1, ['라운드', '코트', '이름', '이름', '점수', '점수', '이름', '이름', '이긴 쪽'].map(head)); l.games.forEach(([r, ...p], i) => { const y = F1 + i, s = l.res[i], sc = s ? s.length > 1 ? s.slice(1) : s[0] ? [0, 1] : [1, 0] : [null, null]; put(one, y, [cell(r + 1), cell(i - l.games.findIndex(g => g[0] === r) + 1), cell(l.names[p[0]], { bold: 1 }), cell(l.names[p[1]], { bold: 1 }), cell(sc[0], { fill: 'FFF7D6' }), cell(sc[1], { fill: 'FFF7D6' }), cell(l.names[p[2]], { bold: 1 }), cell(l.names[p[3]], { bold: 1 }), f(`IF(OR(E${y}="",F${y}="",E${y}=F${y}),"",IF(E${y}>F${y},1,2))`, { color: SOFT })]); });
    put(two, F1 - 1, ['순위', '이름', '승', '패', '득점', '실점', '득실', '비교값'].map(head)); l.names.forEach((s, i) => { const y = F1 + i, end = F1 + l.names.length - 1, by = (cols, won) => cols.map(c => `COUNTIFS(${G(c)},B${y},${G('I')},${won})`).join('+'), add = (cols, c) => cols.map(k => `SUMIFS(${G(c)},${G(k)},B${y})`).join('+'); put(two, y, [f(`RANK(H${y},H$${F1}:H$${end})`, { bold: 1, color: INK }), cell(s, { bold: 1, h: 'left' }), f(by(['C', 'D'], 1) + '+' + by(['G', 'H'], 2)), f(by(['C', 'D'], 2) + '+' + by(['G', 'H'], 1)), f(add(['C', 'D'], 'E') + '+' + add(['G', 'H'], 'F')), f(add(['C', 'D'], 'F') + '+' + add(['G', 'H'], 'E')), f(`E${y}-F${y}`), f(`C${y}*10000+G${y}`, { color: SOFT })]); });
    const tall = k => ({ 1: 30, ...Object.fromEntries(M.range(k + 1).map(i => [F1 - 1 + i, 24])) }); return [{ name: '경기', cells: one, cols: [8, 7, 16, 16, 8, 8, 16, 16, 8], tall: tall(l.games.length), freeze: F1 - 1, active: 'E' + F1, lists: [{ at: `E${F1}:F${L}`, whole: 99, say: '0부터 99까지 넣어 주세요.' }] }, { name: '순위', cells: two, cols: [7, 18, 7, 7, 8, 8, 8, 10], tall: tall(l.names.length) }];
  }

  // 칸(mm)에 들어가는 글씨 크기. 한 줄로 작아지면 두 줄로 넣는다. 한글은 글씨 크기만큼, 영어와 숫자는 그 0.6배로 본다
  function fit(s, size, width, height) { const room = (width - 3.6) * 2.835, long = [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : .6), .2), one = room / long, more = long < 3.5 ? 0 : Math.max(...[2, 3].map(k => Math.min(height * 2.835 / (k * 1.13), room / (long / k + 1)))); return { size: Math.max(5, Math.min(size, Math.max(one, more))), wrap: one < size && more > one }; }
  // 맞닿은 두 칸은 선이 같아야 한다. 한쪽에만 그으면 옆 칸의 '선 없음'이 덮는다
  function edges(q) {
    const w = q.cols.length, on = Array.from({ length: q.rows.length * w }, () => new Set()), put = (r, c, s) => { if (r >= 0 && c >= 0 && r < q.rows.length && c < w) on[r * w + c].add(s); };
    for (const o of q.cells) for (const s of o.edge || '') { put(o.r, o.c, s); put(o.r + (s === 'b') - (s === 't'), o.c + (s === 'r') - (s === 'l'), { l: 'r', r: 'l', t: 'b', b: 't' }[s]); }
    return on;
  }
  // 표 한 장씩 한글파일로. e는 rhwp의 빈 문서
  function hwp(e, pages) {
    e.createBlankDocument(); const J = JSON.stringify, page = JSON.parse(e.getPageDef(0)), mm = n => Math.round(n * 283.465), pt = n => Math.round(n * 100), M = mm(10), wide = pages.every(p => p.wide);
    e.setPageDef(0, J({ ...page, width: mm(210), height: mm(297), landscape: wide, marginLeft: M, marginRight: M, marginTop: M, marginBottom: M, marginHeader: 0, marginFooter: 0 }));
    const sans = { fontId: e.findOrCreateFontId('함초롬돋움') }, on = { type: 1, width: 2, color: '#' + INK }, off = { type: 0, width: 0, color: '#ffffff' }; e.beginBatch();
    pages.forEach((q, n) => {
      const p = n * 2; if (n) { e.splitParagraph(0, p - 1, e.getLogicalLength(0, p - 1)); e.applyParaFormat(0, p, J({ pageBreakBefore: true })); }
      e.insertTextLogical(0, p, 0, q.title); e.splitParagraph(0, p, e.getLogicalLength(0, p)); if (n) e.applyParaFormat(0, p + 1, J({ pageBreakBefore: false })); e.applyParaFormat(0, p, J({ alignment: 'left', lineSpacing: 130 })); e.applyCharFormat(0, p, 0, q.title.length, J({ ...sans, fontSize: pt(16), bold: true, textColor: '#' + INK }));
      const t = JSON.parse(e.createTableEx(J({ sectionIdx: 0, paraIdx: p + 1, charOffset: 0, rowCount: q.rows.length, colCount: q.cols.length, treatAsChar: true, colWidths: q.cols.map(mm), rowHeights: q.rows.map(mm) }))), a = [0, t.paraIdx, t.controlIdx], at = new Map(q.cells.map(o => [o.r * q.cols.length + o.c, o])), line = edges(q);
      e.setTableProperties(...a, J({ pageBreak: 0, paddingTop: 0, paddingBottom: 0 }));
      for (let i = 0; i < q.rows.length * q.cols.length; i++) {
        const o = at.get(i) || {}, s = String(o.t ?? '') || ' ', has = k => line[i].has(k) ? on : off, size = pt(Math.round(fit(s, o.size || 6, q.cols[i % q.cols.length], q.rows[Math.floor(i / q.cols.length)]).size * 10) / 10);
        e.setCellProperties(...a, i, J({ borderLeft: has('l'), borderRight: has('r'), borderTop: has('t'), borderBottom: has('b'), verticalAlign: q.middle ? 1 : 2, paddingLeft: mm(1.2), paddingRight: mm(1.2), paddingTop: 0, paddingBottom: 0, ...o.fill ? { fillType: 'solid', fillColor: '#' + o.fill } : {} })); e.applyParaFormatInCell(...a, i, 0, J({ alignment: o.h || 'left', lineSpacing: 100 }));
        e.insertTextInCell(...a, i, 0, 0, s); e.applyCharFormatInCell(...a, i, 0, 0, s.length, J({ ...sans, fontSize: size, bold: !!o.bold, textColor: o.soft ? '#' + SOFT : '#171717' }));
      }
      // 표를 만들 때 글씨 10pt에 맞춰 높아진 칸을 정한 높이로 되돌린다
      for (let i = 0; i < q.rows.length * q.cols.length; i++) e.setCellProperties(...a, i, J({ height: mm(q.rows[Math.floor(i / q.cols.length)]) }));
    });
    e.endBatch(); return e;
  }

  const api = { cup, league, leagueBook, pools, turns, book, duos, duoBook, said, fit, edges, sheet, xlsx, hwp, ref, letter, safe, INK, SOFT, LINE };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  // 저장하는 표를 A4에 그대로 인쇄한다. 화면은 그대로 두고 인쇄할 때만 보이는 장을 붙였다 뗀다(모양은 match.css의 .leaf)
  const SIDE = { l: 'left', r: 'right', t: 'top', b: 'bottom' };
  api.print = pages => {
    const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, box = make('div', 'print-only leaves'), css = make('style'); css.textContent = `@page{size:A4 ${pages.every(p => p.wide) ? 'landscape' : 'portrait'};margin:9mm}`;
    for (const q of pages) {
      const leaf = make('section', 'leaf'), t = make('table'), cols = make('colgroup'), at = new Map(q.cells.map(o => [o.r * q.cols.length + o.c, o])), line = edges(q); t.style.width = q.cols.reduce((a, b) => a + b, 0) + 'mm'; cols.append(...q.cols.map(w => { const c = make('col'); c.style.width = w + 'mm'; return c; })); t.append(cols);
      q.rows.forEach((h, r) => { const tr = make('tr'); tr.style.height = h + 'mm'; q.cols.forEach((w, c) => { const i = r * q.cols.length + c, o = at.get(i) || {}, s = String(o.t ?? ''), f = fit(s, o.size || 6, w, h), d = make('td', (o.bold ? 'is-bold ' : '') + (o.soft ? 'is-soft' : ''), s); d.style.cssText = `font-size:${f.size}pt;text-align:${o.h || 'left'};vertical-align:${q.middle ? 'middle' : 'bottom'};white-space:${f.wrap ? 'normal' : 'nowrap'}${o.fill ? `;background:#${o.fill}` : ''}${[...line[i]].map(k => `;border-${SIDE[k]}:.3mm solid ${INK[0] === '#' ? INK : '#' + INK}`).join('')}`; tr.append(d); }); t.append(tr); });
      leaf.append(make('h1', '', q.title), t, make('p', '', '도구팡 tool.pangpang.me')); box.append(leaf);
    }
    document.querySelector('.leaves')?.remove(); document.head.append(css); document.body.append(box); const end = () => { box.remove(); css.remove(); removeEventListener('afterprint', end); }; addEventListener('afterprint', end); print();
  };
  // 단추를 누르면 만들어 저장한다. 한글은 만드는 부품(30MB쯤)을 처음 한 번 받는다
  const word = (b, s) => { const t = b.querySelector('[data-t]'); t.dataset.was ||= t.textContent; t.textContent = s || t.dataset.was; };
  async function job(b, make) { if (b.disabled) return; b.disabled = true; try { await make(s => word(b, s)); word(b, '저장했어요'); } catch (e) { console.error(e); word(b, '다시 눌러 주세요'); } b.disabled = false; setTimeout(() => word(b), 2200); }
  // 엑셀 부품은 저장할 때만 받는다
  const need = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { e.remove(); no(Error(src)); }; document.head.append(e); });
  api.saveXlsx = (b, name, files) => job(b, async () => { if (!root.Papers) await need('/papers.js'); if (!root.Book) await need('/xlsx.js'); const f = files(); await root.Draw.file({ querySelector: () => ({ dataset: {}, textContent: '' }) }, new Blob(root.Papers.zip(f), { type: root.Book.TYPE }), name + '.xlsx'); });
  api.saveHwp = (b, name, pages) => job(b, async tell => { const mod = await import('/hwp.js'), Doc = await mod.load(p => tell(`받는 중 ${p}%`)); tell('만드는 중'); const e = Doc.createEmpty(); try { await root.Draw.file({ querySelector: () => ({ dataset: {}, textContent: '' }) }, new Blob([hwp(e, pages()).exportHwp()], { type: 'application/x-hwp' }), name + '.hwp'); } finally { e.free(); } });
  root.Forms = api;
})(globalThis);
