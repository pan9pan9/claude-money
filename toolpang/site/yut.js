// 윷놀이의 규칙과 컴퓨터 상대. 화면은 yut-ui.js. 쪽과 검사가 함께 쓴다
// 밭은 0 참먹이(출발이자 도착), 1~19 바깥 길, 5 모, 10 뒷모, 15 찌모, 20·21 모에서 방으로, 22 방, 23·24 방에서 찌모로, 25·26 뒷모에서 방으로, 27·28 방에서 참먹이로
// 말은 지나온 밭의 목록. []은 아직 안 나간 말, null은 난 말. 던진 값은 -1 빽도, 1 도, 2 개, 3 걸, 4 윷, 5 모
(root => {
  const NAME = { '-1': '빽도', 1: '도', 2: '개', 3: '걸', 4: '윷', 5: '모' }, FORK = { 5: 20, 10: 25, 22: 27 }, NEXT = { 19: 0, 21: 22, 24: 15, 26: 22, 28: 0 }, last = l => l[l.length - 1];
  // 한 걸음. 모, 뒷모, 방에 서 있다가 떠날 때만 지름길로 꺾는다. 방을 지나칠 때는 오던 길로 곧장 간다. 참먹이를 넘으면 난다
  const after = (p, prev, first) => p === undefined ? 1 : p === 0 ? null : first && FORK[p] !== undefined ? FORK[p] : p === 22 ? prev === 21 ? 23 : 27 : NEXT[p] ?? p + 1;
  // 말을 n만큼 옮긴 뒤의 말. 빽도는 온 길로 한 칸 물러난다. 옮길 수 없으면 undefined
  function go(l, n) {
    if (l === null) return undefined; if (n < 0) { if (!l.length) return undefined; if (l.length > 1) return l.slice(0, -1); return [l[0] === 0 ? 19 : l[0] - 1]; }
    const to = [...l]; for (let i = 0; i < n; i++) { const p = after(last(to), to[to.length - 2], !i); if (p === null) return null; to.push(p); } return to;
  }
  // 윷가락 넷을 던진다. up은 배가 위로 온 가락. 0번 가락에 빽도 표시가 있다
  function toss(back = true, any = Math.random) { const up = Array.from({ length: 4 }, () => any() < .5), n = up.filter(Boolean).length; return { up, v: n === 1 && up[0] && back ? -1 : n || 5 }; }
  // 판. men[편][말], turn 차례, rolls 더 던질 수 있는 번수, got 던져 놓고 아직 안 쓴 값들
  const fresh = (teams, size) => ({ men: Array.from({ length: teams }, () => Array.from({ length: size }, () => [])), turn: 0, rolls: 1, got: [] }), copy = g => ({ men: g.men.map(t => t.map(m => m && [...m])), turn: g.turn, rolls: g.rolls, got: [...g.got] });
  const home = (g, t) => g.men[t].every(m => m === null), winner = g => g.men.findIndex((_, t) => home(g, t));
  function cast(g, v) { g.rolls--; g.got.push(v); if (v > 3) g.rolls++; settle(g); return g; }
  // 쓸 수 있는 수: [값, 말 번호, 닿는 곳]. 한자리에 업힌 말과 안 나간 말은 하나로 센다
  function moves(g, only) { const l = []; for (const v of new Set(g.got)) { if (only !== undefined && v !== only) continue; const seen = new Set(); g.men[g.turn].forEach((m, i) => { if (m === null) return; const id = m.length ? last(m) : 'x'; if (seen.has(id)) return; seen.add(id); const to = go(m, v); if (to !== undefined) l.push([v, i, to]); }); } return l; }
  // 옮긴다. 업힌 말은 함께 가고, 상대 말이 있으면 잡고 한 번 더 던진다. { with: 함께 간 말들, caught: 잡은 [편, 말]들 }
  function step(g, v, i) {
    const t = g.turn, m = g.men[t][i], to = go(m, v), k = g.got.indexOf(v); if (g.rolls || k < 0 || to === undefined) return null; g.got.splice(k, 1); const at = m.length ? last(m) : -1, all = at < 0 ? [i] : g.men[t].flatMap((x, j) => x && x.length && last(x) === at ? [j] : []), caught = [];
    for (const j of all) g.men[t][j] = to && [...to]; if (to) g.men.forEach((team, u) => u !== t && team.forEach((x, j) => { if (x && x.length && last(x) === last(to)) { team[j] = []; caught.push([u, j]); } })); if (caught.length) g.rolls++; settle(g); return { with: all, caught, to };
  }
  // 던질 것도 쓸 것도 없으면 다음 편. 난 편이 있으면 멈춘다
  function settle(g) { if (winner(g) >= 0) { g.rolls = 0; g.got = []; return; } if (!g.rolls && !moves(g).length) { g.got = []; g.turn = (g.turn + 1) % g.men.length; g.rolls = 1; } }

  // ---- 컴퓨터 상대 ----
  // 거기서 나기까지 남은 거리의 어림
  const FAR = [1, 14, 13, 12, 11, 9, 11.5, 10.5, 9.5, 8.5, 7, 9.5, 8.5, 7.5, 6.5, 6, 5, 4, 3, 2, 8, 6.5, 4, 8, 7, 6, 5, 3, 2], WAIT = 15.5, ODDS = [[-1, 1 / 16], [1, 3 / 16], [2, 6 / 16], [3, 4 / 16], [4, 1 / 16], [5, 1 / 16]], gain = m => m === null ? 19 : WAIT - (m.length ? FAR[last(m)] : WAIT);
  // t편이 보는 판의 값. 앞서 갈수록, 상대가 뒤질수록 좋고, 다음에 잡힐 수 있으면 그만큼 깎는다
  function worth(g, t) {
    let s = 0; const n = g.men.length; g.men.forEach((team, u) => { const v = team.reduce((a, m) => a + gain(m), 0); s += u === t ? v : -v / (n - 1); }); const spots = new Map(); for (const m of g.men[t]) if (m && m.length) spots.set(last(m), (spots.get(last(m)) || 0) + gain(m) + 1.5);
    g.men.forEach((team, u) => { if (u === t) return; for (const [v, p] of ODDS) { let worst = 0; for (const m of team) { const to = go(m, v); if (to) worst = Math.max(worst, spots.get(last(to)) || 0); } s -= worst * p * .9; } }); for (const m of g.men[t]) if (m && m.length && FORK[last(m)] !== undefined) s += .4; return s;
  }
  // 다음에 쓸 값과 말. 쉬움은 자주 아무렇게나, 보통은 한 수만, 어려움은 던져 놓은 값을 쓰는 모든 차례를 견준다
  function think(g, { level = 'normal', any = Math.random } = {}) {
    const l = moves(g), t = g.turn; if (!l.length) return null; if (level === 'easy' && any() < .6) { const m = l[Math.floor(any() * l.length)]; return [m[0], m[1]]; }
    const look = (h, deep) => { const w = winner(h); if (w >= 0) return w === t ? 1000 : -1000; const more = h.turn === t && !h.rolls && deep ? moves(h) : []; if (!more.length) return worth(h, t) + (h.turn === t && h.rolls ? 4.5 : 0); return Math.max(...more.map(([v, i]) => { const x = copy(h); step(x, v, i); return look(x, deep - 1); })); };
    let top = -Infinity, best = l[0]; for (const m of l) { const h = copy(g); step(h, m[0], m[1]); const v = look(h, level === 'hard' ? 3 : 0) + (level === 'hard' ? 0 : any() * (level === 'normal' ? 5 : 2)); if (v > top) { top = v; best = m; } } return [best[0], best[1]];
  }
  const api = { NAME, go, toss, fresh, copy, cast, moves, step, winner, home, last, worth, think }; if (typeof module !== 'undefined') module.exports = api; else root.Yut = api;
})(typeof self !== 'undefined' ? self : globalThis);
