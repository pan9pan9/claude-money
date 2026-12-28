// 조별리그 쪽: 조 나누기 → 조별 리그 → 결선 토너먼트. 리그와 토너먼트 셈은 match.js, 화면 부품은 match-ui.js, 저장은 forms.js
(root => {
  const M = typeof module !== 'undefined' ? require('./match.js') : root.Match, MIN = 6, MAX = 32, RULES = ['point', 'wins'], letter = k => String.fromCharCode(65 + k), sum = a => a.reduce((x, y) => x + y, 0);
  // live: { names(적은 순서), at(조 순서로 늘어놓은 팀 번호), g(조 수), cut(조마다 팀 수. 짠 뒤에 팀이 들고 나서 고르지 않을 때만), up(조마다 올라가는 팀), wild, rule, third, lot(모두 같을 때 쓰는 추첨 순서), res(조별 경기, 그다음 결선 경기) }

  // ---- 조 나누기 ----
  // 앞 조부터 한 팀씩 더 들어간다: 14팀 4조면 4, 4, 3, 3
  const sizes = (n, g) => M.range(g).map(k => Math.floor(n / g) + (k < n % g)), fits = (n, g) => g >= 2 && g <= 8 && Math.floor(n / g) >= 3 && Math.ceil(n / g) <= 8;
  // 한 조가 4팀쯤이고 결선이 딱 떨어지는(2, 4, 8조) 쪽을 고른다
  const best = n => M.range(9).filter(g => fits(n, g)).sort((a, b) => cost(n, a) - cost(n, b) || a - b)[0], cost = (n, g) => Math.abs(n / g - 4) + ([2, 4, 8].includes(g) ? 0 : 1.1);
  const groups = l => { let i = 0; return (l.cut || sizes(l.names.length, l.g)).map(s => l.at.slice(i, i += s)); };
  // mix: 무작위, seed: 위에서부터 조 수만큼씩 서로 다른 조, order: 적은 순서대로 A조부터
  function draw(n, g, mode, shuffle) {
    const all = M.range(n); if (mode === 'order') return all; if (mode === 'mix') return shuffle(all);
    const out = M.range(g).map(() => []); for (let i = 0; i < n; i += g) shuffle(all.slice(i, i + g)).forEach((who, k) => out[k].push(who)); return out.flat();
  }

  // ---- 결선 자리 ----
  // 올라가는 자리: 0부터 조 1위, 그다음 조 2위, 그다음 '다음 순위 중 성적 좋은 팀'
  const spare = (g, up) => { const w = M.full(g * up) - g * up; return w <= g ? w : 0; }, meet = (a, b) => Math.floor(Math.log2(a ^ b));
  // 같은 조 팀이 되도록 늦게 만나게 놓는다. 1위의 자리는 번갈아 위아래로, 나머지는 만나는 때를 셈해 고른다
  function slots(g, up, wild) {
    const q = g * up + (wild ? spare(g, up) : 0), at = M.spread(M.full(q)), half = at.length / 2, last = meet(0, half), out = at.map(s => s >= g * up && s < q ? s : null), first = M.range(at.length).filter(i => at[i] < g);
    if (up === 1) first.forEach((i, k) => { out[i] = k; });
    else { const top = first.filter(i => i < half), low = first.filter(i => i >= half); M.range(g).forEach(k => { out[(k % 2 ? low.length : !top.length) ? low.shift() : top.shift()] = k; }); assign(M.range(at.length).filter(i => at[i] >= g && at[i] < g * 2), M.range(g), (i, k) => { const s = meet(i, out.indexOf(k)); return s === last ? 0 : 1000 ** (last - s); }).forEach(([i, k]) => { out[i] = g + k; }); }
    return out;
  }
  // 자리마다 하나씩 놓되 벌점의 합이 가장 작은 것 가운데 앞 번호가 먼저 오는 것
  function assign(spots, list, bad) {
    let low = Infinity, got = null; const pick = (i, used, cost, out) => { if (cost >= low) return; if (i === spots.length) { low = cost; got = out; return; } list.forEach((x, k) => { if (low && !used.has(k)) pick(i + 1, new Set([...used, k]), cost + bad(spots[i], x), [...out, [spots[i], x]]); }); };
    pick(0, new Set(), 0, []); return got;
  }
  const label = (l, p) => p < l.g * l.up ? `${letter(p % l.g)}조 ${1 + Math.floor(p / l.g)}위` : `${l.up + 1}위 중 한 팀`;
  const made = new Map(), seatsOf = l => { const k = [l.g, l.up, !!l.wild].join(); if (!made.has(k)) made.set(k, slots(l.g, l.up, l.wild)); return made.get(k); };
  const cup = l => { const at = seatsOf(l), list = M.single(at.filter(s => s !== null).length, { at, third: l.third }); list.forEach(m => [m.a, m.b].forEach(s => { if (s && 'seed' in s) s.label = label(l, s.seed); })); return list; };

  // ---- 조별 경기 ----
  // 모든 조의 1라운드, 2라운드 순으로. { k: 조, r: 라운드, a, b }
  function games(l) { const g = groups(l), rs = g.map(t => M.league(t.length)); return M.range(Math.max(...rs.map(r => r.length))).flatMap(r => rs.flatMap((x, k) => (x[r]?.games || []).map(([a, b]) => ({ k, r, a: g[k][a], b: g[k][b] })))); }
  // 조별 순위와 결선에 오를 팀. 모두 같으면 추첨 순서(lot)로 가르고, 그 가름이 결선에 닿으면 ties에 남긴다
  function board(l) {
    const all = games(l), by = (a, b) => l.lot[a.who] - l.lot[b.who], ties = [], pools = groups(l).map((teams, k) => {
      const ids = M.range(all.length).filter(i => all[i].k === k), list = M.standings(teams, ids.map(i => [all[i].a, all[i].b]), ids.map(i => l.res[i]), l.rule), done = ids.every(i => l.res[i]);
      if (done) { list.sort((a, b) => a.rank - b.rank || by(a, b)); for (const r of new Set(list.map(x => x.rank))) { const same = list.filter(x => x.rank === r); if (same.length > 1 && r <= l.up + (l.wild ? 1 : 0)) ties.push({ k, who: same.map(x => x.who) }); } list.forEach((x, i) => { x.rank = i + 1; }); }
      return { k, teams, ids, list, done };
    });
    // 조마다 경기 수가 다를 수 있어 한 경기 평균으로 견준다
    const fill = [], end = pools.every(p => p.done), more = l.wild ? spare(l.g, l.up) : 0, each = (a, b, key) => b[key] * a.play - a[key] * b.play, key = (a, b) => each(a, b, 'point') || each(a, b, 'diff') || each(a, b, 'get'); let next = [];
    // 더할 팀이 하나뿐이면(3조, 7조에서 1위만) 그 팀이 A조일 때 A조 1위와 B조 1위의 자리를 바꾼다. 그래서 모든 조가 끝나야 자리를 정한다
    const late = more === 1; pools.forEach(p => { if (p.done && (!late || end)) M.range(l.up).forEach(r => { fill[r * l.g + p.k] = p.list[r].who; }); });
    if (end && more) {
      next = pools.map(p => p.list[l.up]).sort((a, b) => key(a, b) || by(a, b)); const edge = next.filter(x => !key(x, next[more - 1])); if (more < l.g && edge.length > 1 && !key(next[more - 1], next[more])) ties.push({ k: -1, who: edge.map(x => x.who) });
      const at = seatsOf(l), group = who => pools.findIndex(p => p.teams.includes(who)), last = meet(0, at.length / 2), base = l.g * l.up;
      assign(at.map((s, i) => s >= base && s !== null ? i : -1).filter(i => i >= 0), next.slice(0, more).map(x => x.who), (i, who) => sum(M.range(l.up).map(r => meet(i, at.indexOf(r * l.g + group(who)))).map(s => s === last ? 0 : 1000 ** (last - s)))).forEach(([i, who]) => { fill[at[i]] = who; }); if (late && group(next[0].who) === 0) [fill[0], fill[1]] = [fill[1], fill[0]];
    }
    return { games: all, pools, fill, ties, next, more, end };
  }
  // 결선: 자리 번호를 올라온 팀으로 바꾼다. 아직 모르면 undefined
  function final(l, b = board(l)) { const list = cup(l), v = M.resolve(list, l.res.slice(b.games.length)), who = p => p == null ? p : b.fill[p]; return { list, v: v.map(m => ({ ...m, a: who(m.a), b: who(m.b), winner: who(m.winner), loser: who(m.loser) })) }; }
  // 조별 결과나 추첨이 바뀌어 만나는 팀이 달라진 결선 경기의 결과는 지운다
  function tidy(was, next) {
    const old = final(was).v, b = board(next), n = b.games.length, res = [...next.res]; for (const m of old) { if (!res[n + m.id]) continue; const v = final({ ...next, res }, b).v[m.id]; if (v.a !== m.a || v.b !== m.b || v.a == null || v.b == null) res[n + m.id] = null; } return { ...next, res };
  }
  // 고친 명단으로 옮긴다. 조와 결과는 그대로 두고, 새 팀은 팀이 가장 적은 조에 넣는다. 만나는 팀이 달라진 결선 결과는 지운다
  function carry(l, list, p) {
    const t = M.trace(l.names, list), stay = t && t.to.filter(w => w >= 0); if (!t || p.mode !== 'mix' && stay.some((w, i) => i && w < stay[i - 1])) return null;
    const g = groups(l).map(x => x.map(w => t.to[w]).filter(w => w >= 0)), into = t.more.map(w => { const k = g.reduce((a, x, i) => x.length < g[a].length ? i : a, 0); g[k].push(w); return letter(k); }), cut = g.map(x => x.length); if (list.length > MAX || cut.some(s => s < 3 || s > 8)) return null;
    const { cut: _, ...rest } = l, lot = Array(list.length); [...M.range(l.names.length).sort((a, b) => l.lot[a] - l.lot[b]).map(w => t.to[w]).filter(w => w >= 0), ...t.more].forEach((w, i) => { lot[w] = i; });
    const next = { ...rest, names: list, at: g.flat(), rule: p.rule, lot, ...cut.join() === sizes(list.length, l.g).join() ? {} : { cut } }, was = games(l), now = games(next), n = now.length, duo = x => [x.a, x.b], res = [...M.moved(was.map(duo), l.res, now.map(duo), t.to), ...l.res.slice(was.length)], b = board({ ...next, res }), old = final(l).v, to = w => w == null ? w : t.to[w];
    for (const m of old) if (res[n + m.id]) { const v = final({ ...next, res }, b).v[m.id]; if (v.a == null || v.b == null || v.a !== to(m.a) || v.b !== to(m.b)) res[n + m.id] = null; }
    return { live: { ...next, res }, to: t.to, say: into.length ? `새 팀은 ${[...new Set(into)].sort().join('조, ')}조에 들어가요.` : t.to.includes(-1) ? '빠진 팀의 경기는 없어져요.' : '' };
  }
  // 모두 같은 팀끼리의 추첨 순서와, 그 가운데 한 팀을 맨 앞으로 옮긴 것
  const lots = (l, who) => [...who].sort((x, y) => l.lot[x] - l.lot[y]);
  function lead(l, who, first) { const lot = [...l.lot], was = lots(l, who); [first, ...was.filter(x => x !== first)].forEach((x, i) => { lot[x] = l.lot[was[i]]; }); return { ...l, lot }; }
  const count = (n, g, up, wild) => { const league = sum(sizes(n, g).map(s => s * (s - 1) / 2)), q = g * up + (wild ? spare(g, up) : 0); return { league, q, cup: q - 1 }; };

  const isOrder = (a, n) => Array.isArray(a) && a.length === n && new Set(a).size === n && a.every(x => Number.isInteger(x) && x >= 0 && x < n);
  function read(o) {
    if (!M.isNames(o?.n, MIN, MAX) || ![o.w, o.p, o.x].every(x => x === 0 || x === 1) || ![1, 2].includes(o.u) || !fits(o.n.length, o.g)) return null; const n = o.n.length; if (!isOrder(o.a, n) || !isOrder(o.l, n) || o.w && !spare(o.g, o.u) || o.z !== undefined && !(Array.isArray(o.z) && o.z.length === o.g && o.z.every(s => Number.isInteger(s) && s > 2 && s < 9) && sum(o.z) === n)) return null;
    const l = { names: o.n, at: o.a, g: o.g, up: o.u, wild: !!o.w, rule: RULES[o.p], third: !!o.x, lot: o.l, ...o.z ? { cut: o.z } : {} }, G = games(l).length, C = cup(l).length; if (!Array.isArray(o.r) || o.r.length !== G + C || !M.isResults(o.r.slice(0, G), G, true) || !M.isResults(o.r.slice(G), C)) return null; l.res = o.r.map(r => r || null);
    return final(l).v.every((m, i) => !l.res[G + i] || m.a != null && m.b != null) ? l : null;
  }
  const pack = l => ({ n: l.names, a: l.at, g: l.g, u: l.up, w: +l.wild, p: RULES.indexOf(l.rule), x: +l.third, l: l.lot, r: l.res.map(r => r || 0), ...l.cut ? { z: l.cut } : {} });
  const api = { MIN, MAX, letter, sizes, fits, best, groups, draw, spare, meet, slots, label, cup, games, board, final, tidy, lots, lead, count, carry, read, pack };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const U = root.MatchUI, F = root.Forms, D = root.Draw, { $, el } = U; let b, f, ord, parts, G, boxes = [];
    const name = () => `${ui.live.names.length}팀 ${ui.live.g}조 조별리그`, round = id => parts.flatMap(p => p.columns).find(c => c.ids.includes(id)).title, title = i => i < G ? `${letter(b.games[i].k)}조 ${b.games[i].r + 1}라운드` : round(i - G), no = i => i < G ? i + 1 : G + ord.no[i - G];
    // 결과나 추첨을 바꾼다. 만나는 팀이 달라져 지워질 결선 결과가 있으면 먼저 물어본다
    function put(next, say) { const l = tidy(ui.live, next), gone = l.res.filter((r, i) => next.res[i] && !r).length; if (gone && !confirm(`결선에서 만나는 팀이 달라져서 결선 ${gone}경기의 결과가 지워져요. 바꿀까요?`)) return; ui.set(l, say); }
    const pair = i => i < G ? [b.games[i].a, b.games[i].b] : [f.v[i - G].a, f.v[i - G].b];
    function open(i) {
      const l = ui.live; U.pad({ title: `${title(i)}, ${no(i)}경기`, names: pair(i).map(w => l.names[w]), draw: i < G && (l.rule === 'point' || l.res[i]?.[0] === 2), result: l.res[i], save: r => { const res = [...l.res]; res[i] = r; const say = r ? `${no(i)}경기 결과를 넣었어요` : `${no(i)}경기 결과를 지웠어요`; if (i < G) return put({ ...l, res }, say);
        // 결선은 앞 경기의 이긴 팀이 바뀌면 뒤가 지워진다
        const after = M.change(f.list, l.res.slice(G), i - G, r), gone = M.lost(l.res.slice(G), after, i - G); if (gone && !confirm(`이긴 쪽이 바뀌면 뒤 경기 ${gone}개의 결과가 지워져요. 바꿀까요?`)) return; ui.set({ ...l, res: [...l.res.slice(0, G), ...after] }, say); } });
    }
    function show(l) {
      b = board(l); f = final(l, b); G = b.games.length; ord = U.order(f.list); ord.all = ord.no.map(x => x + G); parts = root.Cup.layout('single', f.list, f.v); const me = ui.me, order = [...M.range(G), ...ord.ids.map(i => G + i)], done = order.filter(i => l.res[i]).length, rank = root.Cup.places('single', f.list, f.v), now = order.find(i => !l.res[i] && pair(i).every(x => x != null) && (me < 0 || pair(i).includes(me)));
      $('left').textContent = done === order.length ? '모두 끝났어요' : b.end ? `조별 리그 끝, 결선 ${f.v.filter(m => !m.bye && !m.result).length}경기 남음` : done ? `${order.length}경기 중 ${done}경기 끝` : `모두 ${order.length}경기`; $('say').textContent = ui.given ? '받은 대진표예요. 여기서 넣은 결과는 이 화면에만 남아요.' : done ? '결과가 바뀌면 링크를 다시 보내 주세요.' : '주황색이 지금 할 경기예요. 누르면 결과를 넣어요.';
      $('champ').hidden = !rank.length; $('champ').replaceChildren(...rank.map(([r, who]) => { const e = el('span', r === 1 ? 'is-first' : ''); e.append(el('i', '', r === 1 ? '우승' : r === 2 ? '준우승' : r + '위'), el('b', '', l.names[who])); return e; }));
      if (boxes.length !== l.g) { boxes = M.range(l.g).map(k => { const box = el('section', 'panel pool'), h = el('h2', 'panel-title', letter(k) + '조'), rank = el('div', 'kdk-rank'), table = el('table'), tie = el('div', 'pool-tie'), games = el('div', 'match-games'); h.id = 'pool-' + k; box.setAttribute('aria-labelledby', h.id); rank.append(table); box.append(h, rank, tie, games); return { box, table, tie, games }; }); $('pools').replaceChildren(...boxes.map(x => x.box)); }
      const list = b.games.map(g => [g.a, g.b]); b.pools.forEach(p => {
        const x = boxes[p.k]; U.table(x.table, p.list, l.names, l.rule, me, p.list.some(r => r.play) ? l.up : 0); tied(x.tie, b.ties.filter(t => t.k === p.k), l);
        const many = Math.max(...p.ids.map(i => b.games[i].r)) + 1; U.games(x.games, { rounds: M.range(many).map(r => { const ids = p.ids.filter(i => b.games[i].r === r), busy = ids.flatMap(i => list[i]), rest = p.teams.filter(w => !busy.includes(w)); return { title: `${r + 1}라운드`, rest, ids }; }), games: list, names: l.names, res: l.res, me, now: now ?? -1, open }); });
      tied($('wild-tie'), b.ties.filter(t => t.k < 0), l); $('wild-box').hidden = !b.more; if (b.more) { $('wild-title').textContent = `${l.up + 1}위 중 올라가는 ${b.more}팀`; $('wild-say').textContent = b.end ? b.next.map((r, i) => `${l.names[r.who]}${i < b.more ? '(진출)' : ''}`).join(', ') : `조별 경기가 모두 끝나면 ${l.up + 1}위 ${l.g}팀의 한 경기 평균 성적을 견줘요.`; }
      U.bracket($('cup'), { v: f.v, names: l.names, no: ord.all, parts, me, open: id => open(G + id) }); U.steps($('steps'), [{ title: '조별 리그', all: G, done: l.res.slice(0, G).filter(Boolean).length, go: () => $('pools').scrollIntoView({ behavior: 'smooth', block: 'start' }) }, ...U.rounds($('cup'), parts, f.v).map(s => ({ ...s, go: () => { $('final-title').scrollIntoView({ behavior: 'smooth', block: 'start' }); s.go(); } }))]); $('again-draw').hidden = ui.given || ui.made?.mode === 'order'; mine(l, me, now, order, rank); }
    // 모두 같아서 추첨으로 가른 곳
    function tied(box, ties, l) { box.hidden = !ties.length; box.replaceChildren(...ties.map(t => { const w = el('div'), row = el('div', 'chips'), order = lots(l, t.who); w.append(el('p', 'hint', `성적이 모두 같아서 추첨으로 순서를 정했어요.${ui.given ? '' : ' 팀을 누르면 맨 앞으로 와요.'}`), row); order.forEach((x, i) => { const e = el('button', 'ds-button ds-button--small ds-button--secondary', `${i + 1}. ${l.names[x]}`); e.type = 'button'; e.disabled = ui.given || !i; e.addEventListener('click', () => put(lead(l, t.who, x), '추첨 순서를 바꿨어요')); row.append(e); }); return w; })); }
    function mine(l, me, now, order, rank) {
      const p = me < 0 ? null : b.pools.find(x => x.teams.includes(me)), up = me >= 0 && b.fill.includes(me), out = me >= 0 && f.v.filter(m => m.result && m.loser === me).at(-1), place = rank.find(r => r[1] === me), has = now !== undefined, at = p && p.list.findIndex(r => r.who === me) + 1, wait = me >= 0 && !has && !out && !place && (!p.done || up || !b.end && at <= l.up + (b.more ? 1 : 0));
      const soon = wait && p.done && up ? f.v.find(m => !m.result && !m.bye && (m.a === me || m.b === me)) : null, ahead = has ? order.slice(0, order.indexOf(now)).filter(i => !l.res[i]).length : 0; $('mine-go').hidden = !has; $('mine-go').onclick = () => open(now); $('mine-team').hidden = !has && !soon;
      $('mine-when').textContent = has ? me < 0 ? '다음 경기' : ahead ? `앞에 ${ahead}경기 남았어요` : '지금 할 차례예요' : me < 0 ? rank.length ? '우승' : '' : place ? '경기를 모두 마쳤어요' : soon ? `${letter(p.k)}조 ${at}위로 올라갔어요` : out ? `${round(out.id)}에서 졌어요` : wait ? '다른 조가 끝나면 정해져요' : `${letter(p.k)}조 ${at}위예요`;
      $('mine-where').textContent = has ? `${title(now)} ${no(now)}경기` : me < 0 ? rank.length ? l.names[rank[0][1]] : '' : place ? place[0] === 1 ? '우승' : place[0] === 2 ? '준우승' : place[0] + '위' : soon ? `${round(soon.id)} ${G + ord.no[soon.id]}경기` : wait ? `지금 ${letter(p.k)}조 ${at}위` : '탈락';
      const foe = has ? pair(now).map(w => l.names[w]) : soon ? [0, 1].map(k => U.seat(soon, k, l.names, ord.all, f.v).text) : null, who = has ? pair(now) : soon ? [soon.a, soon.b] : null; $('mine-team').classList.toggle('is-foe', me >= 0); if (foe) { $('mine-a').textContent = me < 0 ? foe[0] : foe[who[0] === me ? 1 : 0]; $('mine-b').textContent = me < 0 ? foe[1] : ''; $('mine-v').textContent = me < 0 ? '대' : '상대'; }
    }
    const pick = (n, p) => { const g = Number(p.g) || best(n) || 2, up = Number(p.up); return { g, up, wild: p.wild === '1' && spare(g, up) > 0 }; }, split = (n, g, s = sizes(n, g)) => { const u = [...new Set(s)].sort((a, b) => b - a); return u.length < 2 ? `${u[0]}팀씩` : `${u.slice(0, -1).join('팀, ')}팀과 ${u.at(-1)}팀`; };
    const ui = U.app({
      key: 'pools', title: '조별리그 대진표', min: MIN, max: MAX, team: true, unit: '팀', pick: '우리 팀 고르기', opts: ['mode', 'g', 'up', 'wild', 'rule', 'third'], free: ['rule'],
      sum: (n, p, _, next) => { const { g, up, wild } = next || pick(n, p), c = count(n, g, up, wild), t = next ? groups(next).map(x => x.length) : sizes(n, g); return `${split(n, g, t)} ${g}조. 조별 ${sum(t.map(s => s * (s - 1) / 2))}경기, 결선 ${c.cup + (p.third === '1' && c.q > 3 ? 1 : 0)}경기`; },
      settle: (n, p) => {
        const ok = n >= MIN && n <= MAX; [...$('g').options].forEach(o => { const g = Number(o.value); o.disabled = ok && !!g && !fits(n, g); o.textContent = !g ? ok ? `알아서 (${best(n)}조, ${split(n, best(n))})` : '알아서' : o.disabled ? `${g}조 (${n}팀으로 안 돼요)` : ok ? `${g}조 (${split(n, g)})` : `${g}조`; }); if ($('g').selectedOptions[0]?.disabled) { $('g').value = '0'; p.g = '0'; }
        const { g, up } = pick(ok ? n : 8, p), w = spare(g, up), q = g * up; $('mode-hint').textContent = { mix: '만들 때 조를 뽑아요.', seed: `잘하는 팀부터 적어 주세요. 위에서부터 ${g}팀씩 서로 다른 조에 들어가요.`, order: '이미 조를 정했을 때 골라요. 적은 순서대로 A조부터 채워요.' }[p.mode];
        $('up-hint').textContent = `${g}조에서 ${q}팀이 올라가요.` + (M.full(q) === q ? ` ${M.called(q / 2)}부터 시작해요.` : ''); $('wild-pick').hidden = !w; $('wild-hint').textContent = p.wild === '1' ? `${up + 1}위 중 성적이 좋은 ${w}팀을 더해 ${M.called(M.full(q) / 2)}부터 시작해요.` : `${M.called(M.full(q) / 2)} 대진표에서 ${M.full(q) - q}팀이 첫 경기를 쉬어요.`; },
      build: (names, p, keep) => { const n = names.length; if (keep) return tidy(keep, { ...keep, names, rule: p.rule }); const l = { names, ...pick(n, p), rule: p.rule, third: p.third === '1', lot: D.shuffle(M.range(n)) }; l.at = draw(n, l.g, p.mode, D.shuffle); return { ...l, res: Array(games(l).length + cup(l).length).fill(null) }; },
      carry: (l, list, p, { stay }) => stay ? carry(l, list, p) : null, picks: l => ({ mode: 'order', g: String(l.g), up: String(l.up), wild: l.wild ? '1' : '0', rule: l.rule, third: l.third ? '1' : '0' }), read, pack, show });
    ui.begin();
    const teams = (l, b, blank) => b.pools.map(p => ({ name: letter(p.k) + '조', teams: p.teams, games: p.ids.map(i => [b.games[i].a, b.games[i].b]), res: p.ids.map(i => l.res[i]), list: blank ? null : p.list }));
    const lines = (l, b, names) => { const out = []; let was = -1; b.games.forEach((g, i) => { if (g.r !== was) out.push([`${(was = g.r) + 1}라운드`, '']); out.push([i + 1, names[g.a], F.said(l.res[i]), names[g.b]]); }); return out; };
    // 화면에 있는 대진표, 또는 이름 없는 빈 양식을 표로
    function sheets(l, blank) {
      const b = board(l), f = final(l, b), ord = U.order(f.list), parts = root.Cup.layout('single', f.list, f.v), no = ord.no.map(x => x + b.games.length), title = `${l.names.length}팀 ${l.g}조 조별리그`, names = blank ? b.pools.flatMap(p => p.teams.map((w, i) => [w, `${letter(p.k)}${i + 1}`])).reduce((a, [w, s]) => { a[w] = s; return a; }, []) : l.names, list = teams(l, b, blank);
      const seat = (m, k, linked) => { const s = U.seat(m, k, names, no, f.v); return s.soft && linked ? { text: '' } : s; }; return { title, names, list, book: { title, names, res: l.res.slice(0, b.games.length), rule: l.rule, groups: list, list: b.games.map(g => [`${letter(g.k)}조 ${g.r + 1}라운드`, g.a, g.b]) }, tables: F.pools({ title, names, groups: list, rule: l.rule, blank, all: lines(l, b, names) }), cup: F.cup({ v: f.v, no, parts, title: `${title} 결선`, seat }) };
    }
    const hwp = o => [...o.tables, ...o.cup], xlsx = o => F.xlsx([...o.tables.filter(p => p.name !== '경기 순서'), ...o.cup.map((p, i, all) => all.length > 1 || i ? p : { ...p, name: '결선' })], F.book(o.book));
    $('print').addEventListener('click', () => F.print(hwp(sheets(ui.live)))); $('blank-print').addEventListener('click', () => F.print(hwp(sheets(empty(), true))));
    $('hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, name() + ' 대진표', () => hwp(sheets(ui.live)))); $('excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, name() + ' 대진표', () => xlsx(sheets(ui.live))));
    const empty = () => { const n = ui.n, pick = Number($('g').value), g = pick && fits(n, pick) ? pick : best(n), up = Number($('up').value), l = { names: M.range(n).map(String), at: M.range(n), g, up, wild: spare(g, up) > 0, rule: 'point', third: false, lot: M.range(n) }; return { ...l, res: Array(games(l).length + cup(l).length).fill(null) }; }, label = () => { const l = empty(); return `${l.names.length}팀 ${l.g}조 조별리그 대진표 양식`; };
    $('blank-hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, label(), () => hwp(sheets(empty(), true)))); $('blank-excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, label(), () => xlsx(sheets(empty(), true))));
    $('image').addEventListener('click', async e => {
      const button = e.currentTarget, l = ui.live, rank = root.Cup.places('single', f.list, f.v), some = l.res.slice(0, G).some(Boolean), blocks = b.pools.map(p => some ? { title: `${letter(p.k)}조 순위`, head: U.HEAD[l.rule], cols: [70, 0, ...U.HEAD[l.rule].slice(2).map(() => 76)], align: 'cl' + 'c'.repeat(5), rows: p.list.map(r => U.line(r, l.names, l.rule)) } : { title: `${letter(p.k)}조`, cols: [50, 0], align: 'cl', rows: p.teams.map((w, i) => [i + 1, l.names[w]]) });
      let was = -1; b.games.forEach((g, i) => { if (g.r !== was) { was = g.r; blocks.push({ title: `${g.r + 1}라운드`, duels: [] }); } blocks.at(-1).duels.push({ label: letter(g.k) + '조', a: l.names[g.a], b: l.names[g.b], res: l.res[i] }); });
      const one = await U.paper({ title: name() + ' 대진표', lead: rank.length ? `우승 ${l.names[rank[0][1]]}` : '', blocks, foot: false }), two = await U.picture({ v: f.v, names: l.names, no: ord.all, parts, title: '결선' }), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(one.width, two.width); c.height = one.height + two.height; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(one, 0, 0); x.drawImage(two, 0, one.height); D.image(button, c, name() + ' 대진표.png'); });
    $('copy').addEventListener('click', e => { const l = ui.live, out = [name() + ' 대진표']; b.pools.forEach(p => out.push('', `[${letter(p.k)}조] ` + (p.list.some(r => r.play) ? p.list.map(r => `${r.rank}. ${l.names[r.who]}${l.rule === 'point' ? ` ${r.point}점` : ` ${r.win}승`}`) : p.teams.map(w => l.names[w])).join(', '))); let was = -1; b.games.forEach((g, i) => { if (g.r !== was) out.push('', `${(was = g.r) + 1}라운드`); out.push(`${i + 1}. [${letter(g.k)}조] ${l.names[g.a]} ${l.res[i] ? F.said(l.res[i]).replace(/ /g, '') : '대'} ${l.names[g.b]}`); }); out.push('', '결선', ...ord.ids.map(id => `${G + ord.no[id]}. [${round(id)}] ${U.seat(f.v[id], 0, l.names, ord.all, f.v).text} ${f.v[id].result ? F.said(f.v[id].result).replace(/ /g, '') : '대'} ${U.seat(f.v[id], 1, l.names, ord.all, f.v).text}`)); D.copy(e.currentTarget, out.join('\n')); });
    $('again-draw').addEventListener('click', () => ui.start(true)); const draws = () => { if (f && !$('play').hidden) U.lines($('cup'), f.v); }; new ResizeObserver(draws).observe($('cup')); document.fonts?.ready.then(draws);
  };
  root.Pools = api;
})(globalThis);
