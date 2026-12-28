// 배드민턴 복식 대진표 쪽: 남복·여복·혼복과 급수를 맞춰 코트마다 경기를 짜고, 사람이 바뀌면 남은 경기를 다시 짠다
(root => {
  const node = typeof module !== 'undefined', M = node ? require('./match.js') : root.Match, D = node ? require('./draw.js') : root.Draw, MIN = 4, MAX = 40, KINDS = ['any', 'set', 'mixed'], LEVELS = ['A', 'B', 'C', 'D', '초심'], STAY = 200, key = (a, b) => a < b ? a * 64 + b : b * 64 + a;
  // live: { names, sex(0 남, 1 여, 2 모름), lv(0 모름, 1 A ~ 5 초심), here(지금 있는지), since(들어온 라운드), until(나간 라운드, 안 나갔으면 STAY), credit(늦게 와서 쳐 주는 경기 수), courts, kind, level(급수를 볼지), games: [[라운드, 사람 넷]](앞 둘이 한 편), res }

  // ---- 명단: '김하늘 남 B', '이바다(여/C)'처럼 이름 뒤에 성별과 급수를 적을 수 있다 ----
  function parse(s) {
    let name = s, sex = 2, lv = 0; const tail = /^(.+?)[\s/(（[·]+(남|여|[A-Da-d]|초심)(?:조|급)?[\s)）\]]*$/;
    for (let m; (m = tail.exec(name));) { const t = m[2].toUpperCase(); if (t === '남' || t === '여') { if (sex !== 2) break; sex = t === '남' ? 0 : 1; } else { if (lv) break; lv = LEVELS.indexOf(t) + 1; } name = m[1].trim(); } return { name, sex, lv };
  }
  const line = p => [p.name, p.sex === 2 ? '' : '남여'[p.sex], p.lv ? LEVELS[p.lv - 1] : ''].filter(Boolean).join(' ');
  // 붙여 넣은 글 → 한 사람에 한 줄. 같은 이름은 (2)를 붙인다
  function people(text) {
    const seen = new Map(), t = text.replace(/(남|여)(자|성)(?=[\s,，/)）\]]|$)/gm, '$1').replace(/(왕초심|왕초보|초보|초급)(?=[\s,，/)）\]]|$)/gm, '초심').replace(/([\s/(（[])(남|여)\s*[/·]\s*(?=[A-Da-d초])/g, '$1$2 ').replace(/[ \t]초심/g, ' E초');
    return M.people(t, false).map(s => parse(s.replace(/E초/g, '초심').replace(/\(\d\)$/, ''))).map(p => { const k = (seen.get(p.name) || 0) + 1; seen.set(p.name, k); return line({ ...p, name: k > 1 ? `${p.name}(${k})` : p.name }); });
  }

  // ---- 짜기 ----
  // 남자 m명, 여자 f명으로 한꺼번에 할 수 있는 경기 수. 남복 4명, 여복 4명, 혼복 2명씩
  const splits = (m, f, k) => M.range(k + 1).flatMap(z => M.range(k - z + 1).map(x => [x, k - z - x, z])).filter(([x, y, z]) => 4 * x + 2 * z <= m && 4 * y + 2 * z <= f);
  const room = (l, courts = l.courts) => { const on = M.range(l.names.length).filter(i => l.here[i]), f = on.filter(i => l.sex[i] === 1).length, m = on.length - f; if (l.kind === 'any') return Math.min(courts, Math.floor(on.length / 4)); if (l.kind === 'mixed') return Math.min(courts, m >> 1, f >> 1); let k = Math.min(courts, on.length >> 2); while (k && !splits(m, f, k).length) k--; return k; };
  // 성별을 맞출 수 없는 까닭. 없으면 ''
  function trouble(l) {
    const on = M.range(l.names.length).filter(i => l.here[i]), f = on.filter(i => l.sex[i] === 1).length, m = on.filter(i => l.sex[i] === 0).length, no = on.length - m - f; if (on.length < 4) return '4명부터 할 수 있어요'; if (l.kind === 'any') return ''; if (no) return `성별을 정해 주세요. ${no}명 남았어요`;
    if (l.kind === 'mixed') return m < 2 || f < 2 ? '혼복은 남자 2명, 여자 2명부터 할 수 있어요' : ''; return m === 1 || f === 1 ? `${m === 1 ? '남자' : '여자'}가 1명이면 그 사람이 들어갈 경기가 없어요. ‘섞어서’를 골라 주세요` : '';
  }
  // 앞 경기(keep)를 두고 이어서 짠다. goal: { games } 이만큼까지, 또는 { rounds } 이 라운드까지
  function once(l, keep, goal, pick, shake = 0) {
    const n = l.names.length, on = M.range(n).filter(i => l.here[i]), count = l.names.map((_, i) => l.credit[i] || 0), last = Array(n).fill(-9), run = Array(n).fill(0), mate = new Map(), foe = new Map(), add = (map, a, b) => map.set(key(a, b), (map.get(key(a, b)) || 0) + 1), games = [...keep], many = room(l); let bad = 0, r = 0;
    const note = (round, p) => { p.forEach(i => { count[i]++; run[i] = last[i] === round - 1 ? run[i] + 1 : 1; last[i] = round; }); add(mate, p[0], p[1]); add(mate, p[2], p[3]); for (const a of [0, 1]) for (const b of [2, 3]) add(foe, p[a], p[b]); };
    keep.forEach(([round, ...p]) => { note(round, p); r = Math.max(r, round + 1); }); if (!many) return { games, bad };
    const lv = i => l.lv[i] || 3, cls = i => l.kind === 'any' ? 0 : l.sex[i], mates = (a, b) => { const k = mate.get(key(a, b)) || 0; return k * k * 90; }, foes = (a, b) => { const k = foe.get(key(a, b)) || 0; return k * k * 14; };
    // 한 경기의 나쁨: 같은 짝, 같은 상대, 두 편의 급수 차, 넷의 급수 차
    const cost = p => mates(p[0], p[1]) + mates(p[2], p[3]) + foes(p[0], p[2]) + foes(p[0], p[3]) + foes(p[1], p[2]) + foes(p[1], p[3]) + (l.level ? Math.abs(lv(p[0]) + lv(p[1]) - lv(p[2]) - lv(p[3])) * 40 + (Math.max(...p.map(lv)) - Math.min(...p.map(lv))) * 12 : 0);
    for (; goal.games ? games.length < goal.games : r < goal.rounds; r++) {
      const k = Math.min(many, goal.games ? goal.games - games.length : many), side = [0, 1].map(c => on.filter(i => cls(i) === c)), low = side.map(s => l.kind === 'mixed' ? Math.min(...s.map(i => count[i])) : Math.min(...on.map(i => count[i])));
      // 들어갈 차례: 적게 친 사람, 오래 쉰 사람 먼저. 두 번 넘게 이어 치면 더 뒤로. shake만큼 흔들어 여러 가지로 짜 본다
      const wait = count.map((c, i) => l.here[i] ? (c - low[cls(i)]) * 600 + (last[i] === r - 1 ? 30 * run[i] * run[i] : 0) - Math.min(4, r - last[i]) * 6 + pick(100) / 100 + (shake ? pick(shake) : 0) : 0), turn = i => wait[i], sorted = side.map(s => s.map(i => [turn(i), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
      const sum = (s, k) => s.slice(0, k).reduce((t, i) => t + turn(i), 0), ways = l.kind === 'any' ? [[k, 0, 0]] : l.kind === 'mixed' ? [[0, 0, k]] : splits(side[0].length, side[1].length, k), rated = ways.map(([x, y, z]) => [sum(sorted[0], 4 * x + 2 * z) + sum(sorted[1], 4 * y + 2 * z) + pick(60), x, y, z]).sort((a, b) => a[0] - b[0])[0], [, x, y, z] = rated;
      // 자리마다 성별을 정해 두고 같은 성별끼리만 바꾼다. 뒤쪽은 쉬는 사람
      const spots = [...Array(x * 4).fill(0), ...Array(y * 4).fill(1), ...M.range(z).flatMap(() => [0, 1, 0, 1])], pool = sorted.map((s, c) => { const need = spots.filter(v => v === c).length; return [D.shuffle(s.slice(0, need)), s.slice(need)]; }), seat = spots.map(c => pool[c][0].pop()), bench = [...pool[0][1].map(i => [0, i]), ...pool[1][1].map(i => [1, i])];
      const at = g => seat.slice(g * 4, g * 4 + 4); for (let more = true, t = 0; more && t < 30; t++) { more = false;
        for (let i = 0; i < seat.length; i++) { const gi = i >> 2; let now = cost(at(gi)), mine = turn(seat[i]);
          for (let j = i + 1; j < seat.length; j++) { if (spots[i] !== spots[j]) continue; const gj = j >> 2; if (gi === gj && (i & 3) < 2 === (j & 3) < 2) continue; const was = gi === gj ? now : now + cost(at(gj)); [seat[i], seat[j]] = [seat[j], seat[i]]; const next = gi === gj ? cost(at(gi)) : cost(at(gi)) + cost(at(gj)); if (next < was) { more = true; now = cost(at(gi)); mine = turn(seat[i]); } else [seat[i], seat[j]] = [seat[j], seat[i]]; }
          for (const b of bench) { if (b[0] !== spots[i]) continue; const was = seat[i], other = turn(b[1]); seat[i] = b[1]; const next = cost(at(gi)); if (next + other < now + mine) { b[1] = was; now = next; mine = other; more = true; } else seat[i] = was; } } }
      for (let g = 0; g < k; g++) { const p = at(g); bad += cost(p); games.push([r, ...p]); } for (let g = 0; g < k; g++) note(r, at(g));
    }
    const end = side => { const c = on.filter(i => side < 0 || l.sex[i] === side).map(i => count[i]); return c.length ? Math.max(...c) - Math.min(...c) : 0; }; return { games, bad: bad + (l.kind === 'mixed' ? Math.max(end(0), end(1)) : end(-1)) * 500 };
  }
  // 여러 번 짜 보고 가장 나은 것
  function weave(l, keep, goal, { pick = D.pick, tries = 300, time = 250 } = {}) { let best = null; const t0 = Date.now(); for (let i = 0; i < tries && (i < 2 || Date.now() - t0 < time); i++) { const x = once(l, keep, goal, pick, i % 4 * 25); if (!best || x.bad < best.bad) best = x; if (!best.bad) break; } return best.games; }

  const total = (n, per) => Math.ceil(n * per / 4), rounds = games => games.length ? games.at(-1)[0] + 1 : 0, type = (l, p) => { const f = p.filter(i => l.sex[i] === 1).length, k = p.filter(i => l.sex[i] === 2).length; return k ? '' : f === 0 ? '남복' : f === 4 ? '여복' : f === 2 && (l.sex[p[0]] !== l.sex[p[1]]) ? '혼복' : '섞어서'; };
  function make(list, p, opt) { const who = list.map(parse), n = who.length, l = { names: who.map(x => x.name), sex: who.map(x => x.sex), lv: who.map(x => x.lv), here: who.map(() => 1), since: who.map(() => 0), until: who.map(() => STAY), credit: who.map(() => 0), courts: Number(p.courts), kind: p.kind, level: p.level === '1' }; l.games = weave(l, [], { games: total(n, Number(p.per)) }, opt); l.res = l.games.map(() => null); return l; }
  // 다시 짤 수 있는 첫 라운드: 결과가 하나라도 있는 마지막 라운드의 다음
  const open = l => l.games.reduce((r, g, i) => l.res[i] ? Math.max(r, g[0] + 1) : r, 0);
  // 있는 사람을 바꾸고 from 라운드부터 끝까지 다시 짠다. 라운드 수는 그대로다. 새로 온 사람은 그때까지 가장 적게 친 사람만큼 친 것으로 본다
  function again(l, { here, more = [], from }, opt) {
    const add = more.map(parse), keep = l.games.filter(g => g[0] < from), was = l.names.length, next = { ...l, names: [...l.names, ...add.map(x => x.name)], sex: [...l.sex, ...add.map(x => x.sex)], lv: [...l.lv, ...add.map(x => x.lv)], here: [...here.map(Number), ...add.map(() => 1)], since: [...l.since, ...add.map(() => from)], until: [...l.until, ...add.map(() => STAY)], credit: [...l.credit, ...add.map(() => 0)] };
    const count = next.names.map((_, i) => keep.filter(g => g.indexOf(i, 1) > 0).length + next.credit[i]), stay = M.range(was).filter(i => l.here[i] && next.here[i]).map(i => count[i]), low = stay.length ? Math.min(...stay) : 0; next.names.forEach((_, i) => { const had = i < was && l.here[i]; if (next.here[i] && !had) { next.credit[i] += Math.max(0, low - count[i]); if (i < was) { next.since[i] = from; next.until[i] = STAY; } } if (!next.here[i] && had) next.until[i] = from; });
    next.games = weave(next, keep, { rounds: Math.max(from + 1, rounds(l.games)) }, opt); next.res = next.games.map((_, i) => i < keep.length ? l.res[i] : null); return next;
  }
  // 그 라운드에 와 있지만 쉬는 사람
  const resting = (l, r) => { const busy = l.games.filter(g => g[0] === r).flatMap(g => g.slice(1)); return M.range(l.names.length).filter(i => l.since[i] <= r && r < l.until[i] && !busy.includes(i)); };
  // 사람마다 경기 수와 성적. 이긴 경기, 그다음 득실차. 둘 다 같으면 같은 순위
  function rank(l) {
    const t = l.names.map((_, who) => ({ who, all: 0, play: 0, win: 0, lose: 0, diff: 0 })); l.games.forEach(([, ...p], i) => { const r = l.res[i]; p.forEach((who, k) => { const x = t[who], s = k >> 1; x.all++; if (!r) return; x.play++; x[r[0] === s ? 'win' : 'lose']++; x.diff += r.length > 1 ? r[1 + s] - r[2 - s] : 0; }); });
    t.sort((a, b) => b.win - a.win || b.diff - a.diff || a.who - b.who); t.forEach((x, i) => { const p = t[i - 1]; x.rank = p && p.win === x.win && p.diff === x.diff ? p.rank : i + 1; }); return t;
  }

  // ---- 저장하는 표. forms.js를 쓴다 ----
  const F = node ? require('./forms.js') : root.Forms;
  const sheets = (l, blank) => F.duos(l, { title: `${l.here.filter(Boolean).length}명 배드민턴`, blank, rest: r => resting(l, r), table: rank(l) }), book = (l, title) => F.duoBook(l, title);

  const C36 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWX', code = p => p.map(i => C36[i]).join(''), isBits = (a, n, top) => Array.isArray(a) && a.length === n && a.every(x => Number.isInteger(x) && x >= 0 && x <= top);
  const pack = l => ({ n: l.names, s: l.sex, v: l.lv, i: l.since, o: l.until, e: l.credit, c: l.courts, k: KINDS.indexOf(l.kind), q: +l.level, g: M.range(rounds(l.games)).map(r => l.games.filter(g => g[0] === r).map(g => code(g.slice(1))).join('')), r: l.res.map(r => r || 0) });
  function read(o) {
    if (!M.isNames(o?.n, MIN, 60) || !(o.c >= 1 && o.c <= 10 && Number.isInteger(o.c)) || !KINDS[o.k] || ![0, 1].includes(o.q)) return null; const n = o.n.length; if (n > C36.length || !isBits(o.s, n, 2) || !isBits(o.v, n, 5) || !isBits(o.i, n, STAY) || !isBits(o.o, n, STAY) || !isBits(o.e, n, 99) || !Array.isArray(o.g) || !o.g.length || o.g.length > 200) return null; const games = [];
    for (const [r, s] of o.g.entries()) { if (typeof s !== 'string' || !s || s.length % 4 || s.length > 40 || new Set(s).size !== s.length) return null; for (let i = 0; i < s.length; i += 4) { const p = [...s.slice(i, i + 4)].map(c => C36.indexOf(c)); if (p.some(x => x < 0 || x >= n)) return null; games.push([r, ...p]); } }
    return M.isResults(o.r, games.length) ? { names: o.n, sex: o.s, lv: o.v, here: o.o.map(x => +(x === STAY)), since: o.i, until: o.o, credit: o.e, courts: o.c, kind: KINDS[o.k], level: !!o.q, games, res: o.r.map(r => r || null) } : null;
  }
  const api = { MIN, MAX, KINDS, LEVELS, parse, line, people, room, trouble, weave, total, rounds, type, make, open, again, resting, rank, book, sheets, read, pack };
  if (node) { module.exports = api; return; }

  api.start = () => {
    const U = root.MatchUI, { $, el } = U; let table, rs, tags;
    const name = () => `${ui.live.here.filter(Boolean).length}명 배드민턴`, pair = i => { const [, a, b, x, y] = ui.live.games[i]; return [[a, b], [x, y]]; }, call = p => p.map(w => ui.live.names[w]).join('·'), court = i => i - ui.live.games.findIndex(g => g[0] === ui.live.games[i][0]) + 1, where = i => `${ui.live.games[i][0] + 1}라운드 ${court(i)}코트`;
    const pad = i => U.pad({ title: `${where(i)}${tags[i] ? ', ' + tags[i] : ''}`, names: pair(i).map(call), draw: false, result: ui.live.res[i], save: r => { const res = [...ui.live.res]; res[i] = r; ui.set({ ...ui.live, res }, `${where(i)} 결과를 ${r ? '넣었어요' : '지웠어요'}`); } });
    function show(l) {
      table = rank(l); tags = l.games.map(([, ...p]) => l.kind === 'any' ? '' : type(l, p)); const me = ui.me, done = l.res.filter(Boolean).length, now = l.games.findIndex(([, ...p], i) => !l.res[i] && (me < 0 || p.includes(me))), first = l.games.findIndex((_, i) => !l.res[i]); rs = M.range(rounds(l.games)).map(r => { const ids = M.range(l.games.length).filter(i => l.games[i][0] === r); return { ids, rest: resting(l, r) }; });
      $('left').textContent = done === l.games.length ? '모두 끝났어요' : done ? `${l.games.length}경기 중 ${done}경기 끝` : `모두 ${l.games.length}경기`; $('say').textContent = ui.given ? '받은 대진표예요. 여기서 넣은 결과는 이 화면에만 남아요.' : done ? '결과가 바뀌면 링크를 다시 보내 주세요.' : '주황색이 지금 칠 경기예요. 누르면 결과를 넣어요.';
      const list = rs.map((r, i) => ({ title: `${i + 1}라운드`, rest: r.rest, ids: r.ids })), hot = now < 0 ? [] : me >= 0 ? [now] : rs[l.games[now][0]].ids.filter(i => !l.res[i]); U.games($('games'), { rounds: list, games: l.games.map((_, i) => pair(i)), names: l.names, res: l.res, no: l.games.map((_, i) => `${court(i)}코트`), tag: tags, me, now: hot, open: pad, rested: '쉬는 사람' }); U.strip($('strip'), { names: l.names, heads: rs.map((_, i) => String(i + 1)), games: l.games.map((_, i) => pair(i)), at: l.games.map(g => g[0]), say: l.games.map((_, i) => court(i)), res: l.res, me, now: hot }); U.steps($('steps'), U.turns($('games'), list, l.res));
      U.table($('rank'), table, l.names, 'people', me); $('rank-box').hidden = !done; $('rank-title').textContent = done === l.games.length ? '최종 순위' : '지금 순위'; const mine = table.find(x => x.who === me), wait = now < 0 ? 0 : l.games[now][0] - l.games[first][0], top = table.filter(x => x.rank === 1);
      $('mine-go').hidden = $('mine-team').hidden = now < 0; $('mine-go').onclick = () => pad(now); $('mine-when').textContent = now < 0 ? me < 0 ? top.length > 1 ? '공동 1위' : '1위' : '경기를 모두 마쳤어요' : me < 0 ? '다음 경기' : wait ? `${wait}라운드 뒤에 쳐요` : '이번 라운드에 쳐요'; $('mine-where').textContent = now < 0 ? me < 0 ? top.map(x => l.names[x.who]).join(', ') : `${mine.win}승 ${mine.lose}패, ${mine.rank}위` : where(now); if (now >= 0) { const p = pair(now); $('mine-a').textContent = call(p[0]); $('mine-v').textContent = '대'; $('mine-b').textContent = call(p[1]); }
      $('crew-open').hidden = ui.given; $('again-draw').hidden = ui.given; }
    // 이름 칸 한 줄: 이름 뒤에 적거나 옆에서 눌러 고른 성별과 급수
    const part = (s, tail) => { const p = parse(s), q = tail ? parse('이름' + tail) : { sex: 2, lv: 0 }, name = p.name; return [name, line({ name, sex: p.sex === 2 ? q.sex : p.sex, lv: p.lv || q.lv }).slice(name.length)]; };
    function extra(get, put) {
      const sex = $('kind').value !== 'any', lv = $('level').value === '1', tools = el('div', 'crew-set'), marks = []; if (!sex && !lv) return null;
      if (sex) ['남', '여'].forEach((t, k) => { const b = el('button', 'ds-button ds-button--small ds-button--secondary', t); b.type = 'button'; b.addEventListener('click', () => put(line({ ...parse(get()), sex: k }))); marks.push(p => { b.setAttribute('aria-pressed', p.sex === k); b.setAttribute('aria-label', `${p.name} ${k ? '여자' : '남자'}`); }); tools.append(b); });
      if (lv) { const c = el('select', 'ds-input ds-input--large ds-select ds-select--large'), w = el('span', 'ds-select-wrap'); c.append(new Option('급수', 0), ...LEVELS.map((t, k) => new Option(t, k + 1))); c.addEventListener('change', () => put(line({ ...parse(get()), lv: Number(c.value) }))); marks.push(p => { c.value = p.lv; c.setAttribute('aria-label', `${p.name} 급수`); }); w.append(c, $('courts').parentElement.querySelector('.ds-select-icon').cloneNode(true)); tools.append(w); }
      tools.paint = () => { const p = parse(get()); marks.forEach(f => f(p)); }; return tools;
    }
    const plain = (names, p) => { const w = names.map(parse); return { names: w.map(x => x.name), sex: w.map(x => x.sex), lv: w.map(x => x.lv), here: w.map(() => 1), kind: p.kind, courts: Number(p.courts) }; }, on = l => M.range(l.names.length).filter(i => l.here[i]), lines = l => on(l).map(i => line({ name: l.names[i], sex: l.sex[i], lv: l.lv[i] }));
    const ui = U.app({
      key: 'badminton', title: '배드민턴 대진표', min: MIN, max: MAX, unit: '명', pick: '내 이름 고르기', opts: ['courts', 'per', 'kind', 'level'], people, part, extra, lines, check: (names, p) => trouble(plain(names, p)),
      same: (l, names) => { const w = names.map(parse), at = on(l); return M.renamed(at.map(i => l.names[i]), w.map(x => x.name)) && w.every((x, k) => x.sex === l.sex[at[k]] && x.lv === l.lv[at[k]]); },
      sum: (n, p, names) => { const c = room(plain(names, p)), t = total(n, Number(p.per)), r = Math.ceil(t / c), min = r * 15; return `모두 ${t}경기. 코트 ${c}개에서 ${r}라운드를 해요. 한 경기에 15분이면 ${min >= 60 ? Math.floor(min / 60) + '시간' : ''}${min % 60 ? ` ${min % 60}분` : ''}쯤 걸려요`.replace('면  ', '면 '); },
      settle: (n, p) => { $('kind-hint').textContent = { any: '성별을 보지 않고 짜요.', set: '남자끼리, 여자끼리, 남녀 한 명씩 짝인 경기만 나와요.', mixed: '모든 경기가 남녀 한 명씩 짝이에요. 적은 쪽이 더 많이 쳐요.' }[p.kind]; $('level-hint').textContent = p.level === '1' ? '두 편의 급수 합이 비슷하게 짜요. 급수를 모르는 사람은 C로 봐요.' : '';},
      build: (names, p, keep) => keep ? { ...keep, names: keep.names.map((s, i) => { const k = on(keep).indexOf(i); return k < 0 ? s : parse(names[k]).name; }) } : make(names, p),
      // 명단 칸에서 사람을 더하거나 뺐을 때: 결과가 있는 라운드까지 두고 그 뒤만 다시 짠다
      carry: (l, names, p, { stay }) => { const from = open(l), at = on(l), w = names.map(parse), t = stay && from ? M.trace(at.map(i => l.names[i]), w.map(x => x.name)) : null; if (!t) return null; const now = { ...l, names: [...l.names], sex: [...l.sex], lv: [...l.lv] }, here = [...l.here]; at.forEach((i, k) => { const x = w[t.to[k]]; if (!x) here[i] = 0; else { now.names[i] = x.name; now.sex[i] = x.sex; now.lv[i] = x.lv; } });
        const add = t.more.map(k => w[k]); if (l.names.length + add.length > C36.length || add.some(x => now.names.includes(x.name)) || new Set(now.names).size < now.names.length) return null; return { live: l, next: null, make: () => again(now, { here, more: add.map(line), from }), lost: 0, to: M.range(l.names.length), sum: `${w.length}명으로 ${from + 1}라운드부터 다시 짜요.`, say: '' }; },
      picks: l => ({ courts: String(l.courts), per: String(Math.min(8, Math.max(2, Math.round(l.games.length * 4 / on(l).length)))), kind: l.kind, level: l.level ? '1' : '0' }), read, pack, show });
    ui.begin();
    // 사람이 바뀌었을 때: 간 사람, 온 사람, 몇 라운드부터 다시 짤지
    let here = []; const news = () => { const seen = new Set(ui.live.names); return people($('crew-new').value).map(parse).map(p => { let n = p.name; for (let k = 2; seen.has(n); k++) n = `${p.name}(${k})`; seen.add(n); return { ...p, name: n }; }); };
    function crew() {
      const l = ui.live, more = news(), next = { ...l, names: [...l.names, ...more.map(x => x.name)], sex: [...l.sex, ...more.map(x => x.sex)], here: [...here, ...more.map(() => 1)] }, on = next.here.filter(Boolean).length, no = next.names.length > C36.length ? `너무 많아요. 간 사람까지 ${C36.length}명을 적을 수 있어요` : trouble(next); $('crew-list').replaceChildren(...l.names.map((s, i) => { const b = el('button', 'ds-button ds-button--small ds-button--secondary', s); b.type = 'button'; b.setAttribute('aria-pressed', !!here[i]); b.addEventListener('click', () => { here[i] = here[i] ? 0 : 1; crew(); $('crew-list').children[i].focus(); }); return b; }));
      $('crew-sum').textContent = no || `${on}명으로 ${Number($('crew-from').value) + 1}라운드부터 다시 짜요. 그 앞 경기와 결과는 그대로예요.`; $('crew-go').disabled = !!no; }
    $('crew-open').addEventListener('click', () => { const l = ui.live, first = open(l), last = rounds(l.games); here = [...l.here]; $('crew-new').value = ''; $('crew-from').replaceChildren(...M.range(Math.max(1, last - first)).map(i => new Option(first + i < last ? `${first + i + 1}라운드부터` : `${last + 1}라운드를 더해요`, first + i))); crew(); $('crew').showModal(); $('crew-title').focus(); });
    $('crew-new').addEventListener('input', crew); $('crew-from').addEventListener('change', crew); $('crew-close').addEventListener('click', () => $('crew').close()); $('crew').addEventListener('click', e => { if (e.target === $('crew')) $('crew').close(); });
    $('crew-go').addEventListener('click', () => { const next = again(ui.live, { here, more: news().map(line), from: Number($('crew-from').value) }); $('crew').close(); ui.set(next, '남은 경기를 다시 짰어요'); });
    $('again-draw').addEventListener('click', () => ui.start(true));

    const text = i => { const l = ui.live, [a, b] = pair(i).map(call); return [a, F.said(l.res[i]), b]; };
    const hwp = o => [...o.order, o.mine, ...o.place], xlsx = (l, o) => F.xlsx([o.mine], book(l, o.title));
    $('print').addEventListener('click', () => F.print(hwp(sheets(ui.live)))); $('blank-print').addEventListener('click', () => F.print(hwp(sheets(empty(), true))));
    $('hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, name() + ' 대진표', () => hwp(sheets(ui.live)))); $('excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, name() + ' 대진표', () => xlsx(ui.live, sheets(ui.live))));
    const empty = () => make(M.range(ui.n).map(i => `${i + 1}번`), { courts: Number($('courts').value), per: Number($('per').value), kind: 'any', level: '0' }), label = () => `${ui.n}명 ${$('courts').value}코트 배드민턴 대진표 양식`;
    $('blank-hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, label(), () => hwp(sheets(empty(), true)))); $('blank-excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, label(), () => { const l = empty(); return xlsx(l, sheets(l, true)); }));
    $('image').addEventListener('click', async e => { const b = e.currentTarget, l = ui.live, blocks = rs.map((r, i) => ({ title: `${i + 1}라운드`, rest: r.rest.map(w => l.names[w]), courts: r.ids.map(k => ({ label: `${court(k)}코트${tags[k] ? '  ' + tags[k] : ''}`, a: pair(k)[0].map(w => l.names[w]), b: pair(k)[1].map(w => l.names[w]), res: l.res[k] })) })); if (l.res.some(Boolean)) blocks.unshift({ title: '순위', head: U.HEAD.people, cols: [70, 0, 80, 80, 80, 90], align: 'clcccc', rows: table.map(x => U.line(x, l.names, 'people')) }); root.Draw.image(b, await U.paper({ title: name() + ' 대진표', blocks }), name() + ' 대진표.png'); });
    $('copy').addEventListener('click', e => { const l = ui.live, out = [name() + ' 대진표']; rs.forEach((r, i) => { out.push('', `${i + 1}라운드`, ...r.ids.map(k => { const [a, s, b] = text(k); return `${court(k)}코트${tags[k] ? `(${tags[k]})` : ''} ${a} ${l.res[k] ? s.replace(/ /g, '') : '대'} ${b}`; })); if (r.rest.length) out.push(`쉬는 사람 ${r.rest.map(w => l.names[w]).join(', ')}`); }); if (l.res.some(Boolean)) out.push('', '순위', ...table.map(x => `${x.rank}. ${l.names[x.who]} ${x.win}승 ${x.lose}패`)); root.Draw.copy(e.currentTarget, out.join('\n')); });
  };
  root.Badminton = api;
})(globalThis);
