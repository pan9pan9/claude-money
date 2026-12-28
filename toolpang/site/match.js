// 대진표 쪽들이 함께 쓰는 것: 명단 읽기, 토너먼트·더블 엘리미네이션·리그 짜기, 결과 이어 가기, 순위, 결과 넣는 창
(root => {
  const range = n => Array.from({ length: n }, (_, i) => i);

  // ---- 명단 ----
  // 카톡 명단을 나눈다. '토요일 참석자' 같은 줄과 번호는 빼고, 같은 이름은 (2)를 붙인다. team이면 '서울 시청'처럼 띄어 쓴 이름을 한 팀으로 본다
  function people(text, team = false) {
    const lines = text.split(/\r?\n/), head = l => /참석|참가|명단|요일|모임|대회|정모|\d+\s*[월일시]/.test(l) && !/[,，、]/.test(l) || /[:：]\s*$/.test(l), kept = lines.filter(l => !head(l)), seen = new Map();
    const parts = (kept.some(l => l.trim()) ? kept : lines).flatMap(l => l.replace(/(^|[\s,，、])\d{1,2}\s*[.)]\s*(?=\D)/g, '$1,').split(/[\t,;，、]+/)).map(s => s.replace(/^\s*(\d{1,2}\s+|[-•·*]\s*)(?=\D)/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    const apart = !team || parts.length === 1;
    return parts.flatMap(s => { const w = s.split(' '); return apart && w.length > 1 && w.every(x => /^[가-힣]{2,4}$/.test(x)) ? w : [s]; }).map(s => [...s].slice(0, 16).join('').trim()).map(s => { const k = (seen.get(s) || 0) + 1; seen.set(s, k); return k > 1 ? `${s}(${k})` : s; });
  }

  // ---- 지면 떨어지는 대진 ----
  // 경기: { id, side, round, a, b }. a와 b는 어디서 오는지: { seed: 자리 } | { win: 경기 } | { lose: 경기 } | null(부전승 빈자리)
  const full = n => 2 ** Math.ceil(Math.log2(Math.max(2, n)));
  // 1번과 2번이 결승에서야 만나는 자리 순서: 8이면 0,7,3,4,1,6,2,5
  const spread = size => { let a = [0]; while (a.length < size) a = a.flatMap(s => [s, a.length * 2 - 1 - s]); return a; };
  // 첫 판의 자리마다 앉을 사람 번호. 빈자리는 null이고 고르게 흩어진다. seed면 앞 번호가 센 사람, 아니면 적은 순서대로 위에서부터 앉는다
  function seats(n, seed) {
    const size = full(n), at = spread(size); if (seed) return at.map(s => s < n ? s : null);
    let next = 0; return at.map(s => s < n).map(on => on ? next++ : null);
  }
  // at을 주면 그 자리 순서대로 앉는다
  function single(n, { seed = false, third = false, at = seats(n, seed) } = {}) {
    const out = [], put = (side, round, a, b) => { out.push({ id: out.length, side, round, a, b }); return out.length - 1; }, sit = s => s === null ? null : { seed: s };
    let now = range(at.length / 2).map(i => put('W', 0, sit(at[i * 2]), sit(at[i * 2 + 1]))), round = 1, semi = null;
    while (now.length > 1) { if (now.length === 2) semi = now; now = range(now.length / 2).map(i => put('W', round, { win: now[i * 2] }, { win: now[i * 2 + 1] })); round++; }
    if (third && semi && n > 3) put('T', round - 1, { lose: semi[0] }, { lose: semi[1] });
    return out;
  }
  // 승자조에서 지면 패자조로, 패자조에서 지면 탈락. again이면 패자조 승자가 결승을 이겼을 때 한 번 더 한다
  function double(n, { seed = false, again = true } = {}) {
    const at = seats(n, seed), out = [], put = (side, round, a, b, more) => { out.push({ id: out.length, side, round, a, b, ...more }); return out.length - 1; }, sit = s => s === null ? null : { seed: s }, wins = [];
    let now = range(at.length / 2).map(i => put('W', 0, sit(at[i * 2]), sit(at[i * 2 + 1]))); wins.push(now);
    while (now.length > 1) { now = range(now.length / 2).map(i => put('W', wins.length, { win: now[i * 2] }, { win: now[i * 2 + 1] })); wins.push(now); }
    if (wins.length < 2) { const f = put('F', 0, { win: wins[0][0] }, { lose: wins[0][0] }); if (again) put('F', 1, { win: f }, { lose: f }, { again: f }); return out; }
    let low = range(wins[0].length / 2).map(i => put('L', 0, { lose: wins[0][i * 2] }, { lose: wins[0][i * 2 + 1] })), r = 1;
    for (let k = 1; k < wins.length; k++) {
      // 승자조에서 막 떨어진 팀은 이미 만난 팀과 멀리 붙게 순서를 뒤집거나 반씩 바꾼다
      const drop = k % 2 ? [...wins[k]].reverse() : [...wins[k].slice(wins[k].length / 2), ...wins[k].slice(0, wins[k].length / 2)];
      low = low.map((m, i) => put('L', r, { lose: drop[i] }, { win: m })); r++;
      if (low.length > 1) { low = range(low.length / 2).map(i => put('L', r, { win: low[i * 2] }, { win: low[i * 2 + 1] })); r++; }
    }
    const f = put('F', 0, { win: wins.at(-1)[0] }, { win: low[0] }); if (again) put('F', 1, { win: f }, { lose: f }, { again: f }); return out;
  }
  // 결과를 넣어 자리를 채운다. results[경기] = [이긴 쪽(0, 1), 점수a?, 점수b?]. 자리 값은 사람 번호, 아직 모르면 undefined, 올 사람이 없으면 null
  function resolve(list, results) {
    const out = [];
    for (const m of list) {
      const seat = s => { if (!s) return null; if ('seed' in s) return s.seed; const p = out['win' in s ? s.win : s.lose]; return 'win' in s ? p.winner : p.loser; };
      let a = seat(m.a), b = seat(m.b), off = false; const r = results[m.id];
      // 결승을 승자조 팀이 이기면 한 번 더 하는 경기는 없다
      if (m.again !== undefined) { const p = out[m.again], won = results[m.again]?.[0]; if (won !== 1) { off = p.winner !== undefined; a = b = off ? null : undefined; } else { a = p.a; b = p.b; } }
      const v = { ...m, a, b, off, from: [m.a, m.b], winner: undefined, loser: undefined, bye: false, result: null };
      if (a === null || b === null) { v.bye = true; v.winner = a === null ? b : a; v.loser = null; } else if (a !== undefined && b !== undefined && r) { v.result = r; v.winner = r[0] ? b : a; v.loser = r[0] ? a : b; }
      out.push(v);
    }
    return out;
  }
  // 앞 경기의 결과가 바뀌어 사람이 달라진 경기의 결과는 지운다
  function change(list, results, id, r) {
    const was = resolve(list, results), next = [...results]; next[id] = r;
    for (const m of list) { if (m.id <= id) continue; const now = resolve(list, next)[m.id]; if (next[m.id] && (now.a !== was[m.id].a || now.b !== was[m.id].b || now.a === undefined || now.b === undefined || now.off)) next[m.id] = null; }
    return next;
  }
  const lost = (before, after, id) => after.filter((r, i) => i !== id && before[i] && !r).length;
  // 라운드 이름: 남은 경기가 8이면 16강
  const called = left => left === 1 ? '결승' : left === 2 ? '준결승' : `${left * 2}강`;

  // ---- 모두 한 번씩 만나는 리그 ----
  // 라운드마다 { games: [[팀, 팀], ...], rest: 쉬는 팀 | null }. 한 팀을 붙박아 두고 나머지를 돌린다. 앞자리(홈)는 두 번호의 합이 홀수면 작은 번호라서 고르게 돌아간다. twice면 자리를 바꿔 한 번 더
  function league(n, twice = false) {
    const m = n + n % 2, ring = range(m), out = [];
    for (let r = 0; r < m - 1; r++) {
      const pairs = range(m / 2).map(i => [ring[i], ring[m - 1 - i]]).map(([a, b]) => (a < b) === ((a + b) % 2 > 0) ? [a, b] : [b, a]);
      out.push({ games: pairs.filter(p => p.every(x => x < n)), rest: n % 2 ? pairs.find(p => p.includes(n)).find(x => x !== n) : null }); ring.splice(1, 0, ring.pop());
    }
    return twice ? [...out, ...out.map(o => ({ rest: o.rest, games: o.games.map(([a, b]) => [b, a]) }))] : out;
  }
  // 리그 순위. results[경기] = [이긴 쪽(0, 1, 2는 비김), 점수a?, 점수b?]
  // point: 승점(이기면 3, 비기면 1) → 득실차 → 다득점 → 맞대결. wins: 이긴 경기 → 맞대결 → 득실차 → 다득점
  function standings(teams, games, results, rule = 'point') {
    const tally = (list, only) => { const t = new Map(list.map(who => [who, { who, play: 0, win: 0, draw: 0, lose: 0, get: 0, give: 0, point: 0 }]));
      games.forEach(([a, b], i) => { const r = results[i]; if (!r || !t.has(a) || !t.has(b)) return; [[a, 0], [b, 1]].forEach(([who, k]) => { const x = t.get(who); x.play++; x[r[0] === 2 ? 'draw' : r[0] === k ? 'win' : 'lose']++; x.get += r[1 + k] || 0; x.give += r[2 - k] || 0; }); });
      for (const x of t.values()) x.point = rule === 'point' ? x.win * 3 + x.draw : x.win + x.draw / 2; return t; };
    const all = tally(teams), diff = x => x.get - x.give, cut = (group, key) => { const m = new Map(); group.forEach(who => { const k = key(who); if (!m.has(k)) m.set(k, []); m.get(k).push(who); }); return [...m].sort((a, b) => b[0] - a[0]).map(e => e[1]); };
    const whole = key => g => cut(g, who => key(all.get(who))), met = g => { const t = tally(g); return cut(g, who => t.get(who).point * 1e6 + diff(t.get(who))); };
    const steps = rule === 'point' ? [whole(x => x.point), whole(diff), whole(x => x.get), met] : [whole(x => x.point), met, whole(diff), whole(x => x.get)];
    // 맞대결로 일부만 갈리면 남은 팀끼리 다시 맞대결을 본다
    const sort = (g, k) => { if (g.length < 2 || k === steps.length) return [g]; const parts = steps[k](g); return parts.length === 1 ? sort(g, k + 1) : parts.flatMap(p => sort(p, steps[k] === met ? k : k + 1)); };
    let at = 1; return sort(teams, 0).flatMap(g => { const rank = at; at += g.length; return g.map(who => ({ ...all.get(who), diff: diff(all.get(who)), rank })); });
  }

  // 이름을 고치거나 둘까지 바꿔 넣은 명단인지. 자리를 바꾼 것이면 결과가 다른 사람에게 붙으므로 아니다
  // 번호로만 있던 자리에 이름을 적은 것은 몇이든 고친 것으로 본다
  const blank = s => /^\d{1,2}(번|팀)$/.test(s);
  const renamed = (was, now) => was.length === now.length && (l => l.length <= 2 && l.every(s => !was.includes(s)))(now.filter((s, i) => s !== was[i] && !blank(was[i])));

  // 고친 명단에서 전에 있던 사람을 찾는다. 이름이 같으면 그 사람, 이름이 바뀌었으면 같은 칸(slot)에 있는 사람
  // → { to: 앞 번호마다 새 번호(없으면 -1), more: 새로 온 번호 }. 이름이 셋 넘게 바뀌었으면 다른 명단으로 보고 null
  function trace(was, now, slot) {
    const to = was.map(s => now.indexOf(s)), used = new Set(to); let named = 0; was.forEach((s, i) => { const k = slot ? slot[i] : i; if (to[i] >= 0 || !(k >= 0 && k < now.length) || used.has(k)) return; to[i] = k; used.add(k); if (!blank(s)) named++; });
    const gone = to.filter(k => k < 0).length; return named > 2 || gone > was.length / 2 ? null : { to, more: range(now.length).filter(k => !used.has(k)) };
  }
  // 앞뒤가 바뀐 자리로 결과를 옮긴다
  const flip = r => r && (r[0] === 2 ? [2, ...r.slice(1).reverse()] : [1 - r[0], ...r.slice(1).reverse()]);
  // 두 팀이 만난 경기의 결과를 새 경기 순서로 옮긴다. was와 now는 [[팀, 팀], ...], to는 앞 번호 → 새 번호
  function moved(was, res, now, to) {
    const met = new Map(), key = (a, b) => a < b ? a + ',' + b : b + ',' + a; was.forEach(([a, b], i) => { const x = to[a], y = to[b]; if (!res[i] || x < 0 || y < 0) return; const k = key(x, y); if (!met.has(k)) met.set(k, []); met.get(k).push([x, res[i]]); });
    const take = ([a, b], same) => { const l = met.get(key(a, b)), k = l ? l.findIndex(([x]) => !same || x === a) : -1; if (k < 0) return null; const [x, r] = l.splice(k, 1)[0]; return x === a ? r : flip(r); }, out = now.map(g => take(g, true)); return out.map((r, i) => r || take(now[i], false));
  }

  // ---- 링크로 받은 값 ----
  const isNames = (a, min, max) => Array.isArray(a) && a.length >= min && a.length <= max && a.every(s => typeof s === 'string' && s && s.length <= 30);
  const isResult = (v, draw) => v === 0 || Array.isArray(v) && (v.length === 1 || v.length === 3 && v.slice(1).every(x => Number.isInteger(x) && x >= 0 && x <= 999)) && (v[0] === 0 || v[0] === 1 || draw && v[0] === 2) && (v.length === 1 || v[1] === v[2] || v[0] === (v[1] > v[2] ? 0 : 1));
  const isResults = (a, n, draw) => Array.isArray(a) && a.length === n && a.every(v => isResult(v, draw));
  const signed = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
  const api = { range, people, full, spread, seats, single, double, resolve, change, lost, called, league, standings, blank, renamed, trace, flip, moved, isNames, isResult, isResults, signed };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.Match = api;
})(globalThis);
