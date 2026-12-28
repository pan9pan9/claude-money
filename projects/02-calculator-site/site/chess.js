// 체스의 규칙과 컴퓨터 상대. 화면은 chess-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다.
// 판은 16칸씩 8줄(0x88). 칸 번호 = 줄*16 + 열, 0은 a8, 119는 h1. 말은 1 폰 2 나이트 3 비숍 4 룩 5 퀸 6 킹, 흑은 음수
(root => {
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', MEN = '.pnbrqk', HOP = [[], [], [-33, -31, -18, -14, 14, 18, 31, 33], [-17, -15, 15, 17], [-16, -1, 1, 16], [-17, -16, -15, -1, 1, 15, 16, 17], [-17, -16, -15, -1, 1, 15, 16, 17]];
  const sq = n => 'abcdefgh'[n & 7] + (8 - (n >> 4)), at = s => (8 - Number(s[1])) * 16 + 'abcdefgh'.indexOf(s[0]), SQUARES = Array.from({ length: 64 }, (_, i) => (i >> 3) * 16 + (i & 7));
  // 수 하나: 떠난 칸 | 간 칸<<7 | 승격<<14 | 갈래<<17 (1 앙파상, 2 캐슬링, 4 두 칸)
  const from = m => m & 127, to = m => m >> 7 & 127, up = m => m >> 14 & 7, sort = m => m >> 17, uci = m => sq(from(m)) + sq(to(m)) + (up(m) ? MEN[up(m)] : '');
  let seed = 20261228; const dice = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed; }, KEY = Array.from({ length: 13 * 128 }, dice), KEY2 = Array.from({ length: 13 * 128 }, dice), TURN = [dice(), dice()], RIGHT = Array.from({ length: 16 }, () => [dice(), dice()]), PASS = Array.from({ length: 128 }, () => [dice(), dice()]);
  // 이 칸을 떠나거나 이 칸에 가면 사라지는 캐슬링 권리. 1 백 킹쪽, 2 백 퀸쪽, 4 흑 킹쪽, 8 흑 퀸쪽
  const LOSE = new Uint8Array(128).fill(15); for (const [s, k] of [['e1', 12], ['h1', 14], ['a1', 13], ['e8', 3], ['h8', 11], ['a8', 7]]) LOSE[at(s)] = k;

  class Board {
    constructor(fen = START) {
      const [men, turn, castle, ep, half] = fen.split(' '); this.b = new Int8Array(128); this.side = turn === 'b' ? -1 : 1; this.right = [...'KQkq'].reduce((r, c, i) => r | (castle.includes(c) ? 1 << i : 0), 0); this.ep = ep === '-' ? -1 : at(ep); this.half = Number(half) || 0; this.king = [0, 0, 0]; this.past = []; let p = 0;
      for (const c of men) if (c === '/') p += 8; else if (c > '0' && c < '9') p += Number(c); else { const k = MEN.indexOf(c.toLowerCase()), v = c === c.toLowerCase() ? -k : k; this.b[p] = v; if (k === 6) this.king[v > 0 ? 1 : 2] = p; p++; }
      this.h = 0; this.h2 = 0; for (const s of SQUARES) if (this.b[s]) this.flip(this.b[s], s); if (this.side < 0) this.tick(); this.h ^= RIGHT[this.right][0]; this.h2 ^= RIGHT[this.right][1];
    }
    flip(v, s) { const i = (v + 6) * 128 + s; this.h ^= KEY[i]; this.h2 ^= KEY2[i]; }
    tick() { this.h ^= TURN[0]; this.h2 ^= TURN[1]; }
    get key() { return (this.h >>> 0) * 2097152 + (this.h2 & 0x1fffff); }
    // by편이 s를 공격하나
    hit(s, by) {
      const b = this.b; let t = s + by * 15; if (!(t & 136) && b[t] === by) return true; t = s + by * 17; if (!(t & 136) && b[t] === by) return true; for (const d of HOP[2]) { t = s + d; if (!(t & 136) && b[t] === 2 * by) return true; }
      for (let i = 0; i < 8; i++) { const d = HOP[5][i], slant = d & 1 && d !== 1 && d !== -1; t = s + d; if (t & 136) continue; if (b[t] === 6 * by) return true; while (!(t & 136)) { const v = b[t]; if (v) { if (v === 5 * by || v === (slant ? 3 : 4) * by) return true; break; } t += d; } } return false;
    }
    get check() { return this.hit(this.king[this.side > 0 ? 1 : 2], -this.side); }
    // 규칙대로 움직일 수 있는 수. 킹이 잡히는 수도 들어 있어서 두어 보고 거른다. only면 잡는 수와 승격만
    moves(only) {
      const { b, side } = this, l = []; for (let r = 0; r < 128; r += 16) for (let s = r; s < r + 8; s++) {
        const v = b[s] * side; if (v < 1) continue;
        if (v === 1) { const f = -16 * side, last = side > 0 ? 0 : 112, t = s + f, go = (t, k = 0) => { if ((t & 112) === last) for (const p of [5, 2, 4, 3]) l.push(s | t << 7 | p << 14); else l.push(s | t << 7 | k << 17); }; if (!b[t]) { if (!only || (t & 112) === last) go(t); if (!only && (s & 112) === (side > 0 ? 96 : 16) && !b[t + f]) go(t + f, 4); } for (const d of [f - 1, f + 1]) { const t = s + d; if (t & 136) continue; if (b[t] * side < 0) go(t); else if (t === this.ep) go(t, 1); } continue; }
        for (const d of HOP[v]) for (let t = s + d; !(t & 136); t += d) { if (b[t] * side > 0) break; if (b[t]) { l.push(s | t << 7); break; } if (!only) l.push(s | t << 7); if (v === 2 || v === 6) break; }
        if (v === 6 && !only) { const k = side > 0 ? this.right & 3 : this.right >> 2; if (k && !this.hit(s, -side)) { if (k & 1 && !b[s + 1] && !b[s + 2] && !this.hit(s + 1, -side)) l.push(s | s + 2 << 7 | 2 << 17); if (k & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.hit(s - 1, -side)) l.push(s | s - 2 << 7 | 2 << 17); } }
      } return l;
    }
    // 둔다. 내 킹이 잡히게 되면 물리고 false
    play(m) {
      const { b, side } = this, f = from(m), t = to(m), k = sort(m), v = b[f], took = k === 1 ? t + 16 * side : t, x = b[took]; this.past.push([m, x, this.right, this.ep, this.half, this.h, this.h2]);
      if (this.ep >= 0) { this.h ^= PASS[this.ep][0]; this.h2 ^= PASS[this.ep][1]; } if (x) { this.flip(x, took); b[took] = 0; } this.flip(v, f); b[f] = 0; const w = up(m) ? up(m) * side : v; b[t] = w; this.flip(w, t); if (v * side === 6) this.king[side > 0 ? 1 : 2] = t;
      if (k === 2) { const [a, z] = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; b[z] = b[a]; b[a] = 0; this.flip(b[z], a); this.flip(b[z], z); }
      this.h ^= RIGHT[this.right][0]; this.h2 ^= RIGHT[this.right][1]; this.right &= LOSE[f] & LOSE[t]; this.h ^= RIGHT[this.right][0]; this.h2 ^= RIGHT[this.right][1];
      this.ep = -1; if (k === 4) { const e = f - 16 * side; if ((!(t + 1 & 136) && b[t + 1] === -side) || (!(t - 1 & 136) && b[t - 1] === -side)) { this.ep = e; this.h ^= PASS[e][0]; this.h2 ^= PASS[e][1]; } }
      this.half = x || v * side === 1 ? 0 : this.half + 1; this.side = -side; this.tick(); if (this.hit(this.king[side > 0 ? 1 : 2], -side)) { this.back(); return false; } return true;
    }
    back() {
      const [m, x, right, ep, half, h, h2] = this.past.pop(), b = this.b, side = this.side = -this.side, f = from(m), t = to(m), k = sort(m), v = up(m) ? side : b[t]; b[f] = v; b[t] = 0; b[k === 1 ? t + 16 * side : t] = x; if (v * side === 6) this.king[side > 0 ? 1 : 2] = f; if (k === 2) { const [a, z] = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; b[a] = b[z]; b[z] = 0; } this.right = right; this.ep = ep; this.half = half; this.h = h; this.h2 = h2;
    }
    // 진짜로 둘 수 있는 수
    legal() { return this.moves().filter(m => this.play(m) && (this.back(), true)); }
    // 같은 자리가 몇 번 나왔나(지금 것까지)
    again() { let n = 1; for (let i = this.past.length - 2, k = this.half; i >= 0 && k > 1; i -= 2, k -= 2) if (this.past[i][5] === this.h && this.past[i][6] === this.h2) n++; return n; }
    // 어느 쪽도 이길 수 없는 말만 남았나
    bare() { const l = SQUARES.filter(s => this.b[s] && Math.abs(this.b[s]) !== 6), k = l.map(s => Math.abs(this.b[s])); return !l.length || l.length === 1 && (k[0] === 2 || k[0] === 3) || k.every(x => x === 3) && new Set(l.map(s => (s >> 4) + s & 1)).size === 1; }
    // 끝났으면 까닭: mate 체크메이트, stale 둘 수가 없음, three 같은 자리 세 번, fifty 50수, bare 말이 모자람. 아니면 ''
    over() { if (!this.legal().length) return this.check ? 'mate' : 'stale'; return this.bare() ? 'bare' : this.half >= 100 ? 'fifty' : this.again() > 2 ? 'three' : ''; }
    get fen() { let s = ''; for (let r = 0; r < 128; r += 16) { let n = 0; for (let c = r; c < r + 8; c++) { const v = this.b[c]; if (!v) { n++; continue; } if (n) s += n; n = 0; s += v > 0 ? MEN[v].toUpperCase() : MEN[-v]; } s += (n || '') + (r < 112 ? '/' : ''); } return `${s} ${this.side > 0 ? 'w' : 'b'} ${[...'KQkq'].filter((_, i) => this.right & 1 << i).join('') || '-'} ${this.ep < 0 ? '-' : sq(this.ep)} ${this.half} ${(this.past.length >> 1) + 1}`; }
  }
  // 'e2e4' 꼴의 수들을 차례로 둔 판. 둘 수 없는 수가 있으면 null
  function replay(list, fen) { const g = new Board(fen); for (const u of list) { const m = g.legal().find(m => uci(m) === u); if (m === undefined) return null; g.play(m); } return g; }

  // ---- 컴퓨터 상대 ----
  const WORTH = [0, 100, 320, 330, 500, 920, 0], MATE = 30000, FAR = s => Math.abs((s & 7) - 3.5) + Math.abs((s >> 4) - 3.5);
  // 자리 값. 백 쪽에서 본 표를 셈으로 만든다: 말은 가운데가 좋고, 폰은 나아갈수록, 킹은 처음에는 구석이 끝에는 가운데가 좋다
  const TABLE = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const t = new Int16Array(128); for (const s of SQUARES) { const rank = 7 - (s >> 4), file = s & 7, mid = file === 3 || file === 4; t[s] = Math.round([0, [0, 0, 4, 10, 22, 46, 84, 0][rank] + (mid ? rank > 1 ? 14 : -14 : file === 2 || file === 5 ? rank > 1 ? 5 : 0 : 0), 26 - 9 * FAR(s) + (rank === 0 ? -8 : 0), 16 - 4 * FAR(s) + (rank === 0 ? -10 : 0) + (file === 1 && rank === 1 || file === 6 && rank === 1 ? 10 : 0), (rank === 6 ? 18 : 0) + (mid ? 5 : 0), 6 - 2 * FAR(s), rank === 0 ? [18, 30, 8, -12, -6, -8, 34, 20][file] : rank === 1 ? -22 : -46, 30 - 11 * FAR(s)][k]); } return t; });
  function worth(g) {
    const { b } = g; let mg = 0, eg = 0, heavy = 0; const pawns = [new Uint8Array(10), new Uint8Array(10)], front = [new Uint8Array(10).fill(9), new Uint8Array(10).fill(9)], back = [new Uint8Array(10), new Uint8Array(10)], pairs = [0, 0], rooks = [];
    for (const s of SQUARES) { const v = b[s]; if (!v) continue; const w = v > 0, k = w ? v : -v, i = w ? 0 : 1, p = w ? s : s ^ 112, sign = w ? 1 : -1; if (k === 6) { mg += sign * TABLE[6][p]; eg += sign * TABLE[7][p]; let guard = 0; for (const d of [-15, -16, -17]) { const q = s + d * sign; if (!(q & 136) && b[q] === sign) guard++; } mg += sign * guard * 9; continue; } const x = WORTH[k] + TABLE[k][p]; mg += sign * x; eg += sign * (k === 1 ? x + (7 - (p >> 4)) * 6 : x); if (k > 1) heavy += k === 5 ? 4 : k === 4 ? 2 : 1; if (k === 1) { const f = (s & 7) + 1, r = 7 - (p >> 4); pawns[i][f]++; front[i][f] = Math.min(front[i][f], r); back[i][f] = Math.max(back[i][f], r); } else if (k === 3) pairs[i]++; else if (k === 4) rooks.push([s, i, sign]);
      if (k === 3 || k === 4 || k === 2) { let n = 0; for (const d of HOP[k]) for (let t = s + d; !(t & 136); t += d) { if (b[t] * sign > 0) break; n++; if (b[t] || k === 2) break; } mg += sign * n * (k === 4 ? 2 : 4); eg += sign * n * (k === 4 ? 4 : 4); } }
    for (const i of [0, 1]) { const sign = i ? -1 : 1, o = 1 - i; if (pairs[i] > 1) { mg += sign * 28; eg += sign * 45; } for (let f = 1; f < 9; f++) { const n = pawns[i][f]; if (!n) continue; if (n > 1) { mg -= sign * 12; eg -= sign * 22; } if (!pawns[i][f - 1] && !pawns[i][f + 1]) { mg -= sign * 11; eg -= sign * 14; } const r = back[i][f]; if ([f - 1, f, f + 1].every(c => !pawns[o][c] || 7 - front[o][c] <= r)) { const z = [0, 4, 8, 18, 36, 66, 110, 0][r]; mg += sign * z * .5; eg += sign * z; } } }
    for (const [s, i, sign] of rooks) { const f = (s & 7) + 1; if (!pawns[i][f]) { mg += sign * (pawns[1 - i][f] ? 10 : 20); eg += sign * 8; } } const mix = Math.min(1, heavy / 24); return (mg * mix + eg * (1 - mix)) * g.side + 8;
  }
  const STOP = Symbol('시간 끝');
  class Mind {
    constructor(g, end) { this.g = g; this.end = end; this.memo = new Map(); this.kill = Array.from({ length: 64 }, () => [0, 0]); this.good = new Int32Array(1 << 14); this.seen = 0; }
    // 잡는 수는 큰 말을 작은 말로 잡는 것부터, 그다음 앞에서 잘 통한 수
    order(l, first, ply) { const { b } = this.g, [k1, k2] = this.kill[ply] || [0, 0], v = l.map(m => { const x = Math.abs(b[to(m)]); return m === first ? 1e9 : x || sort(m) === 1 ? 1e6 + (WORTH[x] || 100) * 10 - Math.abs(b[from(m)]) : up(m) === 5 ? 9e5 : m === k1 ? 8e5 : m === k2 ? 7e5 : this.good[m & 16383]; }); return l.map((m, i) => [m, v[i]]).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
    quiet(low, high, ply) { if ((++this.seen & 1023) === 0 && Date.now() > this.end) throw STOP; const g = this.g, now = worth(g); if (now >= high || ply > 40) return now; let best = Math.max(low, now); for (const m of this.order(g.moves(true), 0, 63)) { if (now + (WORTH[Math.abs(g.b[to(m)])] || 100) + (up(m) ? 800 : 0) + 160 < best) continue; if (!g.play(m)) continue; const v = -this.quiet(-high, -best, ply + 1); g.back(); if (v > best) { best = v; if (v >= high) break; } } return best; }
    seek(deep, low, high, ply, still) {
      if ((++this.seen & 1023) === 0 && Date.now() > this.end) throw STOP; const g = this.g; if (ply && (g.half >= 100 || g.again() > 1)) return 0; const check = g.check; if (check) deep++; if (deep <= 0) return this.quiet(low, high, ply); if (ply > 60) return worth(g);
      const key = g.key, was = this.memo.get(key); if (was && was[0] >= deep && ply) { let v = was[2]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply; if (was[1] === 0 || was[1] < 0 && v <= low || was[1] > 0 && v >= high) return v; }
      // 한 번 쉬어도 좋으면 볼 것도 없다. 말이 적을 때는 쉬는 것이 이로울 수 있어 쓰지 않는다
      if (!check && !still && deep > 2 && ply && high < MATE - 200 && SQUARES.some(s => { const k = g.b[s] * g.side; return k > 1 && k < 6; }) && worth(g) >= high) { const ep = g.ep, h = g.h, h2 = g.h2; if (ep >= 0) { g.h ^= PASS[ep][0]; g.h2 ^= PASS[ep][1]; } g.ep = -1; g.side = -g.side; g.tick(); let v; try { v = -this.seek(deep - 3, -high, 1 - high, ply + 1, true); } finally { g.side = -g.side; g.ep = ep; g.h = h; g.h2 = h2; } if (v >= high) return high; }
      let best = -Infinity, pick = 0, a = low, n = 0; for (const m of this.order(g.moves(), was?.[3] || 0, ply)) {
        const calm = !g.b[to(m)] && !up(m); if (!g.play(m)) continue; n++; let v; try { if (n === 1) v = -this.seek(deep - 1, -high, -a, ply + 1); else { const less = deep > 2 && n > 4 && calm && !check ? n > 12 ? 2 : 1 : 0; v = -this.seek(deep - 1 - less, -a - 1, -a, ply + 1); if (v > a && less) v = -this.seek(deep - 1, -a - 1, -a, ply + 1); if (v > a && v < high) v = -this.seek(deep - 1, -high, -a, ply + 1); } } finally { g.back(); }
        if (v > best) { best = v; pick = m; } if (v > a) a = v; if (a >= high) { if (calm) { const k = this.kill[ply]; if (k && k[0] !== m) { k[1] = k[0]; k[0] = m; } this.good[m & 16383] += deep * deep; } break; }
      } if (!n) return check ? ply - MATE : 0; if (this.memo.size > 5e5) this.memo.clear(); this.memo.set(key, [deep, best <= low ? -1 : best >= high ? 1 : 0, best > MATE - 200 ? best + ply : best < 200 - MATE ? best - ply : best, pick]); return best;
    }
  }
  // 첫 수들. 많이 두는 길에서 고른다
  const BOOK = ['e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6', 'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6', 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6', 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5', 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4', 'd2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3 c7c5', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8', 'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6', 'g1f3 d7d5 d2d4 g8f6 c2c4 e7e6', 'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6', 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6', 'c2c4 g8f6 b1c3 e7e6 e2e4 d7d5'].map(l => l.split(' '));
  // 단계마다 [몇 수 앞까지, 어림을 흔드는 폭, 아무렇게나 둘 가능성]
  const LEVEL = { easy: [1, 130, .09], normal: [2, 85, .04], hard: [3, 50, 0], best: [40, 0, 0] };
  // 컴퓨터가 둘 수. moves는 'e2e4' 꼴. 둘 수가 없으면 ''
  function think(moves, { level = 'normal', time = 1500, any = Math.random, fen } = {}) {
    const g = replay(moves, fen); if (!g) return ''; const l = g.legal(); if (!l.length) return ''; if (l.length === 1) return uci(l[0]); const [deep, blur, wild] = LEVEL[level], pick = a => a[Math.floor(any() * a.length)], wins = l.find(m => { g.play(m); const w = !g.legal().length && g.check; g.back(); return w; }); if (wins !== undefined && level !== 'easy') return uci(wins);
    if (!fen && level !== 'easy') { const next = BOOK.filter(b => b.length > moves.length && moves.every((m, i) => b[i] === m)); if (next.length) return pick(next)[moves.length]; } if (any() < wild) return uci(pick(l));
    const m = new Mind(g, Date.now() + time); let best = l[0], order = l; try {
      if (blur) { let top = -Infinity; for (let d = 1; d <= deep; d++) { const say = new Map(); top = -Infinity; let sure = best; for (const x of order) { g.play(x); let v; try { v = -m.seek(d - 1, -Infinity, Infinity, 1); } finally { g.back(); } say.set(x, v + (any() - .5) * 2 * blur); if (say.get(x) > top) { top = say.get(x); sure = x; } } best = sure; order = [...order].sort((a, b) => say.get(b) - say.get(a)); } }
      else for (let d = 1; d <= deep; d++) { const v = m.seek(d, -Infinity, Infinity, 0), x = m.memo.get(g.key)?.[3]; if (x && l.includes(x)) best = x; if (Math.abs(v) > MATE - 200 && d > 3) break; }
    } catch (e) { if (e !== STOP) throw e; const x = m.memo.get(g.key)?.[3]; if (!blur && x && l.includes(x)) best = x; } think.seen = m.seen; return uci(best);
  }
  // 기보로 적는다. 수마다 { text 'Nxf3+', man 움직인 말, side, took 잡았나, check }
  function score(list, fen) {
    const g = new Board(fen), out = []; for (const u of list) {
      const l = g.legal(), m = l.find(m => uci(m) === u); if (m === undefined) break; const f = from(m), t = to(m), v = Math.abs(g.b[f]), side = g.side, took = !!g.b[t] || sort(m) === 1; let s;
      if (sort(m) === 2) s = t > f ? 'O-O' : 'O-O-O'; else if (v === 1) s = (took ? sq(f)[0] + 'x' : '') + sq(t) + (up(m) ? '=' + MEN[up(m)].toUpperCase() : '');
      else { const same = l.filter(x => x !== m && to(x) === t && Math.abs(g.b[from(x)]) === v).map(from), file = same.some(q => (q & 7) === (f & 7)), rank = same.some(q => q >> 4 === f >> 4); s = MEN[v].toUpperCase() + (!same.length ? '' : !file ? sq(f)[0] : !rank ? sq(f)[1] : sq(f)) + (took ? 'x' : '') + sq(t); }
      g.play(m); const check = g.check; out.push({ text: s + (check ? g.legal().length ? '+' : '#' : ''), man: v, side, took, check });
    } return out;
  }
  const api = { score, START, MEN, LEVELS: Object.keys(LEVEL), SQUARES, Board, replay, think, worth, sq, at, from, to, up, sort, uci };
  if (typeof module !== 'undefined') module.exports = api; else root.Chess = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => root.postMessage({ id: data.id, m: think(data.moves, data) });
})(typeof self !== 'undefined' ? self : globalThis);
