// 오목의 규칙과 컴퓨터 상대. 화면은 omok-ui.js. 쪽에서도, 일꾼(Worker)에서도, 검사에서도 이 파일 하나를 쓴다.
// 판은 15×15를 한 줄로 편 225칸. 0 빈칸, 1 흑, 2 백. 규칙 renju: 흑은 3-3, 4-4, 6목 이상을 둘 수 없고 딱 다섯이어야 이긴다. free: 금수 없음
(root => {
  const N = 15, SIZE = N * N, DIR = [[1, 0], [0, 1], [1, 1], [1, -1]], at = (x, y) => y * N + x, name = p => 'ABCDEFGHIJKLMNO'[p % N] + (N - (p / N | 0));
  const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

  // ---- 규칙 ----
  // p를 지나는 같은 색 줄의 길이
  function run(b, p, d, c) { const [dx, dy] = DIR[d], x = p % N, y = p / N | 0; let n = 1; for (const s of [1, -1]) for (let i = 1; ; i++) { const u = x + dx * i * s, v = y + dy * i * s; if (!inside(u, v) || b[at(u, v)] !== c) break; n++; } return n; }
  const five = (n, c, rule) => rule === 'renju' && c === 1 ? n === 5 : n >= 5;
  // 이긴 다섯 칸. 없으면 null
  function won(b, p, rule) {
    const c = b[p]; if (!c) return null; for (let d = 0; d < 4; d++) if (five(run(b, p, d, c), c, rule)) { const [dx, dy] = DIR[d]; let x = p % N, y = p / N | 0; while (inside(x - dx, y - dy) && b[at(x - dx, y - dy)] === c) { x -= dx; y -= dy; } const l = []; while (inside(x, y) && b[at(x, y)] === c) { l.push(at(x, y)); x += dx; y += dy; } return l; } return null;
  }
  // 줄 d에서 p 둘레 다섯 칸 안의 빈칸들
  function* gaps(b, p, d) { const [dx, dy] = DIR[d], x = p % N, y = p / N | 0; for (let i = -5; i <= 5; i++) { const u = x + dx * i, v = y + dy * i; if (i && inside(u, v) && !b[at(u, v)]) yield [at(u, v), i]; } }
  // 흑 p가 놓인 뒤, 줄 d에서 하나만 더 두면 딱 다섯이 되는 자리들(p를 지나는 다섯만)
  function finish(b, p, d) { const l = []; for (const [q, i] of gaps(b, p, d)) { b[q] = 1; if (run(b, q, d, 1) === 5 && joined(b, p, q, d)) l.push(i); b[q] = 0; } return l; }
  function joined(b, p, q, d) { const [dx, dy] = DIR[d], x = p % N, y = p / N | 0, i = dx ? (q % N - x) / dx : (q / N | 0) - y, s = Math.sign(i); for (let k = 1; k < Math.abs(i); k++) if (b[at(x + dx * k * s, y + dy * k * s)] !== 1) return false; return true; }
  // 흑이 p에 둘 수 없는 까닭: '6목', '4-4', '3-3'. 둘 수 있으면 ''. 다섯이 되면 금수보다 먼저다
  function ban(b, p) {
    if (b[p]) return ''; b[p] = 1; let over = false, fours = 0, threes = 0, win = false; const has = [];
    for (let d = 0; d < 4; d++) { const n = run(b, p, d, 1); if (n === 5) win = true; else if (n > 5) over = true; }
    if (!win && !over) {
      // 한 줄에 4가 둘일 수도 있다(●_●●●_●). 양쪽이 열린 4는 끝나는 자리가 둘이지만 하나로 센다(두 자리의 거리가 5)
      for (let d = 0; d < 4; d++) { const l = finish(b, p, d); has[d] = l.length; fours += l.length > 1 && l.at(-1) - l[0] !== 5 ? 2 : l.length ? 1 : 0; }
      // 열린 3: 한 수 더 두면 양쪽이 열린 4가 되고, 그 한 수가 금수가 아니어야 한다
      if (fours < 2) for (let d = 0; d < 4; d++) { if (has[d]) continue; for (const [q] of gaps(b, p, d)) { b[q] = 1; const l = run(b, q, d, 1) === 4 && joined(b, p, q, d) ? finish(b, q, d) : []; b[q] = 0; if (l.length === 2 && l[1] - l[0] === 5 && !ban(b, q)) { threes++; break; } } }
    }
    b[p] = 0; return win ? '' : over ? '6목' : fours > 1 ? '4-4' : threes > 1 ? '3-3' : '';
  }
  const banned = (b, p, c, rule) => c === 1 && rule === 'renju' ? ban(b, p) : '';
  // 놓은 차례대로 판을 만든다
  const board = moves => { const b = new Uint8Array(SIZE); moves.forEach((p, i) => { b[p] = i % 2 + 1; }); return b; };

  // ---- 컴퓨터 상대 ----
  // 한 줄의 모양을 미리 센다. 가운데에 내 돌을 놓았다고 보고 양옆 다섯 칸(빈칸 0, 내 돌 1, 막힘 2)을 3진수로 적는다.
  // 7 다섯, 6 다음에 못 막는 넷, 5 막아야 하는 넷, 4 열린 셋, 3 막힌 셋, 2 열린 둘, 1 막힌 둘
  const POW = Array.from({ length: 10 }, (_, i) => 3 ** i), SHAPES = {};
  function shapes(exact) {
    if (SHAPES[exact]) return SHAPES[exact]; const t = new Int8Array(3 ** 10).fill(-1), v = new Uint8Array(10);
    const look = id => {
      if (t[id] >= 0) return t[id]; let r = id; const w = new Uint8Array(10); for (let i = 0; i < 10; i++) { w[i] = r % 3; r = r / 3 | 0; }
      let n = 1; for (let i = 4; i >= 0 && w[i] === 1; i--) n++; for (let i = 5; i < 10 && w[i] === 1; i++) n++; if (n >= 5) return t[id] = exact && n > 5 ? 0 : 7;
      let done = 0, best = 0; for (let i = 0; i < 10; i++) if (!w[i]) { const k = look(id + POW[i]); if (k === 7) done++; else if (k > best) best = k; } return t[id] = done > 1 ? 6 : done ? 5 : best > 2 ? best - 2 : 0;
    }; for (let i = 0; i < t.length; i++) look(i); return SHAPES[exact] = t;
  }
  const WORTH = [0, 2, 9, 11, 60, 70, 420, 3000], WIN = 1e6;
  // 난수로 만든 판 이름(같은 판을 두 번 셈하지 않으려고)
  let seed = 20261228; const dice = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; }, KEY = Array.from({ length: SIZE * 3 }, dice), KEY2 = Array.from({ length: SIZE * 3 }, dice);

  class Mind {
    constructor(rule) {
      this.rule = rule; this.b = new Uint8Array(SIZE); this.n = 0; this.t = [null, shapes(rule === 'renju'), shapes(false)]; this.h = 0; this.h2 = 0; this.near = new Uint8Array(SIZE); this.sum = [0, 0, 0];
      // id[색][줄][칸], 모양의 번호. 판 밖은 막힌 것으로 둔다
      this.id = [null, 1, 2].map(c => c && DIR.map(([dx, dy]) => Int32Array.from({ length: SIZE }, (_, p) => { let s = 0; for (let i = 0; i < 10; i++) { const k = i < 5 ? i - 5 : i - 4; if (!inside(p % N + dx * k, (p / N | 0) + dy * k)) s += 2 * POW[i]; } return s; })));
      this.rank = [null, 1, 2].map(c => c && DIR.map((_, d) => this.id[c][d].map(i => this.t[c][i]))); this.point = [null, 1, 2].map(c => c && Int32Array.from({ length: SIZE }, (_, p) => this.score(c, p))); for (const c of [1, 2]) for (let p = 0; p < SIZE; p++) this.sum[c] += this.point[c][p];
    }
    // 한 칸의 값. 넷과 셋이 겹치면 크게 본다
    score(c, p) { const r = this.rank[c]; let s = 0, four = 0, three = 0; for (let d = 0; d < 4; d++) { const k = r[d][p]; s += WORTH[k]; if (k === 5) four++; else if (k === 4) three++; } if (four > 1) s += 380; else if (four && three) s += 300; else if (three > 1) s += 160; return s; }
  }
  // k칸 떨어진 q에서 보면 놓은 돌은 -k 자리에 있다. 자리 -5..-1은 0..4, 1..5는 5..9
  const SLOT = k => k < 0 ? k + 5 : k + 4;
  Mind.prototype.turn = function (p, c, sign) {
    const { b, id, rank, point, sum, t, near } = this, x0 = p % N, y0 = p / N | 0; if (sign > 0) { b[p] = c; this.n++; sum[1] -= point[1][p]; sum[2] -= point[2][p]; } this.h ^= KEY[p + SIZE * c]; this.h2 ^= KEY2[p + SIZE * c];
    for (let d = 0; d < 4; d++) { const dx = DIR[d][0], dy = DIR[d][1]; for (let k = -5; k <= 5; k++) { if (!k) continue; const x = x0 + dx * k, y = y0 + dy * k; if (x < 0 || y < 0 || x >= N || y >= N) continue; const q = y * N + x, w = POW[SLOT(-k)] * sign;
      for (let e = 1; e < 3; e++) { const i = id[e][d][q] += e === c ? w : 2 * w, r = t[e][i]; if (r !== rank[e][d][q]) { rank[e][d][q] = r; const s = this.score(e, q); if (!b[q]) sum[e] += s - point[e][q]; point[e][q] = s; } } } }
    for (let y = Math.max(0, y0 - 2); y <= Math.min(N - 1, y0 + 2); y++) for (let x = Math.max(0, x0 - 2); x <= Math.min(N - 1, x0 + 2); x++) near[y * N + x] += sign;
    if (sign < 0) { b[p] = 0; this.n--; sum[1] += point[1][p]; sum[2] += point[2][p]; }
  };
  Object.assign(Mind.prototype, {
    top(c, p) { const r = this.rank[c]; return Math.max(r[0][p], r[1][p], r[2][p], r[3][p]); },
    // 흑의 금수일 수 있는 자리만 정확히 따진다
    bad(c, p) { if (c === 2 || this.rule !== 'renju') return false; let four = 0, three = 0, long = false; for (let d = 0; d < 4; d++) { const k = this.rank[1][d][p]; if (k === 7) return false; if (k > 4) four += k === 6 ? 2 : 1; else if (k === 4) three++; if (!k && run(this.b, p, d, 1) > 5) long = true; } return (long || four > 1 || three > 1) && !!ban(this.b, p); },
    // 다섯이 되는 자리들
    fives(c) { const l = [], r = this.rank[c]; for (let p = 0; p < SIZE; p++) if (!this.b[p] && this.near[p] && (r[0][p] === 7 || r[1][p] === 7 || r[2][p] === 7 || r[3][p] === 7)) l.push(p); return l; },
    // 넷을 계속 만들어 이기는 길. 이기는 첫 수를 준다. 없으면 -1
    chase(c, deep, stop) {
      const o = 3 - c; if (this.fives(c).length) return this.fives(c)[0]; const must = this.fives(o); if (must.length > 1 || deep <= 0 || Date.now() > stop) return -1;
      const list = []; for (let p = 0; p < SIZE; p++) if (!this.b[p] && this.near[p] && (!must.length || p === must[0])) { const k = this.top(c, p); if (k >= 5) list.push([p, this.point[c][p] + this.point[o][p] / 4]); } list.sort((a, b) => b[1] - a[1]);
      for (const [p] of list) { if (this.bad(c, p)) continue; this.turn(p, c, 1); const f = this.fives(c); let ok = f.length > 1 && !this.fives(o).length; if (!ok && f.length === 1) { const q = f[0]; if (this.fives(o).some(x => x !== q)) ok = false; else if (this.bad(o, q)) ok = !this.fives(o).length; else { this.turn(q, o, 1); ok = this.chase(c, deep - 1, stop) >= 0; this.turn(q, o, -1); } } this.turn(p, c, -1); if (ok) return p; }
      return -1;
    },
    // 둘 만한 자리. 상대의 넷은 꼭 막고, 상대의 열린 셋에는 막거나 넷으로 받는다
    moves(c, wide) {
      const o = 3 - c, all = []; let threat = false; for (let p = 0; p < SIZE; p++) { if (this.b[p] || !this.near[p]) continue; const a = this.top(c, p), z = this.top(o, p); if (z === 6 && !this.bad(o, p)) threat = true; all.push([p, this.point[c][p] * 1.1 + this.point[o][p], a, z]); }
      const list = threat ? all.filter(m => m[2] >= 5 || m[3] >= 5) : all; list.sort((a, b) => b[1] - a[1]); const out = []; for (const m of list) { if (out.length >= wide) break; if (!this.bad(c, m[0])) out.push(m[0]); } return out;
    },
    seek(c, deep, low, high, ply) {
      if ((++this.seen & 255) === 0 && Date.now() > this.stop) throw STOP; const o = 3 - c, mine = this.fives(c); if (mine.length) return WIN - ply; const must = this.fives(o); if (must.length > 1) return ply + 1 - WIN;
      if (must.length) { const p = must[0]; if (this.bad(c, p)) return ply + 1 - WIN; if (ply > 40) return 0; this.turn(p, c, 1); try { return -this.seek(o, deep, -high, -low, ply + 1); } finally { this.turn(p, c, -1); } }
      for (let p = 0; p < SIZE; p++) if (!this.b[p] && this.near[p] && this.top(c, p) === 6 && !this.bad(c, p)) return WIN - ply - 2;
      if (deep <= 0) return this.sum[c] * 1.25 - this.sum[o]; const key = (this.h >>> 0) * 2097152 + (this.h2 & 0xfffff) * 2 + c - 1, was = this.memo.get(key); if (was && was[0] >= deep) { if (was[1] === 0) return was[2]; if (was[1] < 0 && was[2] <= low) return was[2]; if (was[1] > 0 && was[2] >= high) return was[2]; }
      const list = this.moves(c, deep > 4 ? 12 : deep > 2 ? 10 : 8); if (!list.length) return 0; if (was && was[3] >= 0) { const i = list.indexOf(was[3]); if (i > 0) { list.splice(i, 1); list.unshift(was[3]); } }
      let best = -Infinity, pick = -1, a = low; for (const [i, p] of list.entries()) { this.turn(p, c, 1); let v; try { v = i ? -this.seek(o, deep - 1, -a - 1, -a, ply + 1) : -this.seek(o, deep - 1, -high, -a, ply + 1); if (i && v > a && v < high) v = -this.seek(o, deep - 1, -high, -a, ply + 1); } finally { this.turn(p, c, -1); } if (v > best) { best = v; pick = p; } if (v > a) a = v; if (a >= high) break; }
      if (this.memo.size > 4e5) this.memo.clear(); this.memo.set(key, [deep, best <= low ? -1 : best >= high ? 1 : 0, best, pick]); return best;
    },
  });
  const STOP = Symbol('시간 끝');
  function mind(moves, rule) { const m = new Mind(rule); moves.forEach((p, i) => m.turn(p, i % 2 + 1, 1)); m.memo = new Map(); m.seen = 0; m.stop = Infinity; return m; }
  // 첫 몇 수는 가운데 둘레에서 고른다
  const MID = at(7, 7);
  function open(moves, any) { if (!moves.length) return MID; if (moves.length > 1) return -1; const x = moves[0] % N, y = moves[0] / N | 0, l = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (inside(x + dx, y + dy) && Math.max(Math.abs(x + dx - 7), Math.abs(y + dy - 7)) <= Math.max(Math.abs(x - 7), Math.abs(y - 7), 1)) l.push(at(x + dx, y + dy)); return l[Math.floor(any() * l.length)]; }
  // 컴퓨터가 둘 자리. 둘 곳이 없으면 -1. 단계마다 [몇 수 앞까지, 넷을 몇 번 이어 보나, 비슷하면 섞는 폭]
  const LEVEL = { easy: null, normal: [2, 1, 60], hard: [4, 5, 8], best: [14, 12, 0] };
  function think(moves, { rule = 'renju', level = 'normal', time = 1500, any = Math.random } = {}) {
    const first = open(moves, any); if (first >= 0) return first; const m = mind(moves, rule), c = moves.length % 2 + 1, o = 3 - c, now = Date.now(), win = m.fives(c); if (win.length) return win[0]; const must = m.fives(o); if (must.length) return must.find(p => !m.bad(c, p)) ?? loose(m, c); const list = m.moves(c, level === 'best' ? 16 : 12); if (!list.length) return loose(m, c); if (list.length === 1) return list[0];
    if (level === 'easy') {
      // 넷은 막지만 열린 셋은 셋 가운데 하나쯤 놓친다. 좋은 자리에 어림을 섞어 고른다
      const wide = any() < .35 ? m.around(c) : list, worth = p => (m.point[c][p] * .9 + m.point[o][p] * .8 + 14) * (.35 + any()); return wide.reduce((a, p) => { const v = worth(p); return v > a[1] ? [p, v] : a; }, [-1, -1])[0];
    }
    const [most, fours, blur] = LEVEL[level], soft = blur > 0, sure = m.chase(c, fours, now + time * .3); if (sure >= 0) return sure;
    let best = list[0]; m.stop = now + time; const notes = new Map();
    try { for (let deep = 2; deep <= most; deep += 2) { let a = -Infinity, pick = best; const order = [best, ...list.filter(p => p !== best)]; for (const p of order) { m.turn(p, c, 1); let v; try { v = -m.seek(o, deep - 1, -Infinity, soft ? Infinity : -a, 1); } finally { m.turn(p, c, -1); } notes.set(p, v); if (v > a) { a = v; pick = p; if (!soft && deep > 2) best = pick; } } best = pick; if (Math.abs(a) > WIN / 2) break; } } catch (e) { if (e !== STOP) throw e; }
    // 보통은 비슷하게 좋은 자리 가운데 하나를 고른다. 그래서 같은 판이 되풀이되지 않는다
    if (soft) { const top = notes.get(best), near = list.filter(p => notes.get(p) > top - blur && Math.abs(top) < WIN / 2); if (near.length) best = near[Math.floor(any() * near.length)]; }
    else if (notes.get(best) < -WIN / 2) best = stall(m, c, list, best); return best;
  }
  // 질 길뿐이면 넷으로 버티거나 상대의 가장 좋은 자리를 막는다
  function stall(m, c, list, best) { const o = 3 - c; return list.filter(p => m.top(c, p) >= 5)[0] ?? list.reduce((a, p) => m.point[o][p] > m.point[o][a] ? p : a, best); }
  function loose(m, c) { for (const ok of [p => !m.bad(c, p), () => false]) for (let p = 0; p < SIZE; p++) if (!m.b[p] && ok(p)) return p; return -1; }
  Mind.prototype.around = function (c) { const l = []; for (let p = 0; p < SIZE; p++) if (!this.b[p] && this.near[p] && !this.bad(c, p)) l.push(p); return l; };

  const api = { N, SIZE, LEVELS: Object.keys(LEVEL), at, name, won, ban, banned, board, think, mind, shapes };
  if (typeof module !== 'undefined') module.exports = api; else root.Omok = api;
  // 일꾼으로 열렸으면 부탁받은 자리를 셈해 돌려준다
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => root.postMessage({ id: data.id, p: think(data.moves, data) });
})(typeof self !== 'undefined' ? self : globalThis);
