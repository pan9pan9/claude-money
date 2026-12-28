// 장기의 규칙과 컴퓨터 상대. 화면은 janggi-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 판은 테두리를 두른 11×12를 한 줄로 편 132칸. 칸 번호 = (줄+1)*11 + 열+1, 줄 0은 한의 맨 뒷줄, 줄 9는 초의 맨 뒷줄
// 말은 1 졸·병 2 사 3 상 4 마 5 포 6 차 7 궁. 초는 양수, 한은 음수, 9는 판 밖. 초가 먼저 둔다
(root => {
  const at = (r, c) => (r + 1) * 11 + c + 1, row = p => (p / 11 | 0) - 1, col = p => p % 11 - 1, CELLS = Array.from({ length: 90 }, (_, i) => at(i / 9 | 0, i % 9)), POINT = [0, 2, 3, 3, 5, 7, 13, 0], EXTRA = 1.5;
  const SIDE = [-11, -1, 1, 11], HOME = new Uint8Array(132), SLANT = Array.from({ length: 132 }, () => []);
  // 궁성과 그 안의 대각선. SLANT는 그 자리에서 대각선으로 갈 수 있는 쪽
  for (const r of [0, 7]) { for (let i = 0; i < 9; i++) HOME[at(r + (i / 3 | 0), 3 + i % 3)] = 1; const m = at(r + 1, 4); SLANT[m] = [-12, -10, 10, 12]; for (const d of SLANT[m]) SLANT[m + d] = [-d]; }
  // 마는 곧게 한 칸 뒤 비스듬히 한 칸, 상은 비스듬히 두 칸. [막히는 자리들, 닿는 자리]
  const HOP = SIDE.flatMap(d => (Math.abs(d) === 1 ? [d - 11, d + 11] : [d - 1, d + 1]).map(s => [d, d + s])), LEAP = SIDE.flatMap(d => (Math.abs(d) === 1 ? [d - 11, d + 11] : [d - 1, d + 1]).map(s => [d, d + s, d + s * 2]));
  const from = m => m & 255, to = m => m >> 8, PASS = 0;
  // 상차림. 그 편에서 볼 때 왼쪽부터
  const SETUPS = { hehe: '마상마상', eheh: '상마상마', heeh: '마상상마', ehhe: '상마마상' };
  let seed = 20261228; const dice = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed; }, KEY = Array.from({ length: 15 * 132 }, dice), KEY2 = Array.from({ length: 15 * 132 }, dice), TURN = [dice(), dice()];

  class Board {
    // cho, han은 상차림 이름. fen은 검사에서 쓴다(대문자가 초)
    constructor({ cho = 'heeh', han = 'heeh', fen } = {}) {
      this.b = new Int8Array(132).fill(9); for (const p of CELLS) this.b[p] = 0; this.side = 1; this.past = []; this.king = [0, 0, 0]; this.h = 0; this.h2 = 0; const set = (r, c, v) => { this.b[at(r, c)] = v; if (Math.abs(v) === 7) this.king[v > 0 ? 1 : 2] = at(r, c); };
      if (fen) { const [men, turn] = fen.split(' '); men.split('/').forEach((l, r) => { let c = 0; for (const ch of l) if (ch > '0' && ch <= '9') c += Number(ch); else { const k = '.pabncrk'.indexOf(ch.toLowerCase()); set(r, c++, ch === ch.toLowerCase() ? -k : k); } }); if (turn === 'b') this.side = -1; }
      else for (const [s, way] of [[1, cho], [-1, han]]) { const r = k => s > 0 ? 9 - k : k, c = k => s > 0 ? k : 8 - k, w = [...way].map(x => x === 'h' ? 4 : 3); [6, w[0], w[1], 2, 0, 2, w[2], w[3], 6].forEach((v, i) => v && set(r(0), c(i), v * s)); set(r(1), 4, 7 * s); set(r(2), 1, 5 * s); set(r(2), 7, 5 * s); for (let i = 0; i < 9; i += 2) set(r(3), i, s); }
      for (const p of CELLS) if (this.b[p]) this.flip(this.b[p], p); if (this.side < 0) this.tick();
    }
    flip(v, p) { const i = (v + 7) * 132 + p; this.h ^= KEY[i]; this.h2 ^= KEY2[i]; }
    tick() { this.h ^= TURN[0]; this.h2 ^= TURN[1]; }
    get key() { return (this.h >>> 0) * 2097152 + (this.h2 & 0x1fffff); }
    // by편이 s자리의 궁을 노리나
    hit(s, by) {
      const { b } = this, R = 6 * by, C = 5 * by; if (b[s + 11 * by] === by || b[s - 1] === by || b[s + 1] === by) return true;
      for (const d of SLANT[s]) { let q = s + d, v = b[q]; if (d * by > 0 && v === by) return true; if (v === R) return true; if (SLANT[q].includes(d)) { const w = b[q + d]; if (!v && w === R || v && v !== 5 && v !== -5 && w === C) return true; } }
      for (const d of SIDE) { let q = s + d; while (!b[q]) q += d; let v = b[q]; if (v === R) return true; if (v === 9 || v === 5 || v === -5) continue; q += d; while (!b[q]) q += d; if (b[q] === C) return true; }
      for (const [a, t] of HOP) if (b[s - t] === 4 * by && !b[s - t + a]) return true; for (const [a, c, t] of LEAP) if (b[s - t] === 3 * by && !b[s - t + a] && !b[s - t + c]) return true; return false;
    }
    get check() { return this.hit(this.king[this.side > 0 ? 1 : 2], -this.side); }
    // 두 궁이 사이에 아무것도 없이 마주 보나(빅장)
    get face() { const [, a, z] = this.king; if (a % 11 !== z % 11) return false; for (let p = Math.min(a, z) + 11; p < Math.max(a, z); p += 11) if (this.b[p]) return false; return true; }
    // 움직일 수 있는 수. 궁이 잡히는 수도 들어 있어서 두어 보고 거른다. only면 잡는 수만
    moves(only) {
      const { b, side } = this, l = [], add = (p, t) => { const v = b[t]; if (v === 9 || v * side > 0 || only && !v) return; l.push(p | t << 8); };
      for (const p of CELLS) {
        const k = b[p] * side; if (k < 1) continue;
        if (k === 1) { add(p, p - 11 * side); add(p, p - 1); add(p, p + 1); for (const d of SLANT[p]) if (d * side < 0) add(p, p + d); }
        else if (k === 2 || k === 7) { for (const d of SIDE) if (HOME[p + d]) add(p, p + d); for (const d of SLANT[p]) add(p, p + d); }
        else if (k === 3) { for (const [a, c, t] of LEAP) if (!b[p + a] && !b[p + c]) add(p, p + t); }
        else if (k === 4) { for (const [a, t] of HOP) if (!b[p + a]) add(p, p + t); }
        else if (k === 6) { for (const d of SIDE) for (let t = p + d; ; t += d) { add(p, t); if (b[t]) break; } for (const d of SLANT[p]) { add(p, p + d); if (!b[p + d] && SLANT[p + d].includes(d)) add(p, p + d * 2); } }
        else { const over = v => v && v !== 9 && v !== 5 && v !== -5, land = t => { if (b[t] !== 5 && b[t] !== -5) add(p, t); }; for (const d of SIDE) { let t = p + d; while (!b[t]) t += d; if (!over(b[t])) continue; for (t += d; ; t += d) { land(t); if (b[t]) break; } } for (const d of SLANT[p]) if (SLANT[p + d].includes(d) && over(b[p + d])) land(p + d * 2); }
      } return l;
    }
    // 둔다. 0은 한 수 쉬기. 내 궁이 잡히게 되면 물리고 false
    play(m) {
      const { b, side } = this, p = from(m), t = to(m), v = m ? b[p] : 0, x = m ? b[t] : 0; this.past.push([m, x, this.h, this.h2]); if (m) { if (x) this.flip(x, t); this.flip(v, p); this.flip(v, t); b[p] = 0; b[t] = v; if (v === 7 * side) this.king[side > 0 ? 1 : 2] = t; }
      this.side = -side; this.tick(); if (this.hit(this.king[side > 0 ? 1 : 2], -side)) { this.back(); return false; } return true;
    }
    back() { const [m, x, h, h2] = this.past.pop(), { b } = this, side = this.side = -this.side; if (m) { const p = from(m), t = to(m), v = b[t]; b[p] = v; b[t] = x; if (v === 7 * side) this.king[side > 0 ? 1 : 2] = p; } this.h = h; this.h2 = h2; }
    // 둘 수 있는 수. 장군이 아니면 쉴 수도 있다
    legal(pass = true) { const l = this.moves().filter(m => this.play(m) && (this.back(), true)); if (pass && !this.check) l.push(PASS); return l; }
    again() { let n = 1; for (let i = this.past.length - 2; i >= 0; i -= 2) { if (this.past[i][2] === this.h && this.past[i][3] === this.h2) n++; if (this.past[i][1] || this.past[i + 1][1]) break; } return n; }
    // 남은 말의 점수 [초, 한]. 한은 나중에 두어서 1.5점을 더 받는다
    points() { const n = [0, EXTRA]; for (const p of CELLS) { const v = this.b[p]; if (v) n[v > 0 ? 0 : 1] += POINT[Math.abs(v)]; } return n; }
    // 끝났으면 까닭: mate 외통, face 빅장으로 비김, three 같은 모양 세 번, rest 둘 다 쉼, long 300수. 아니면 ''
    over(rule = 'score') {
      if (!this.legal().length) return 'mate'; const l = this.past, n = l.length; if (rule === 'face' && this.face && n > 1) { const m = l.at(-1)[0], x = l.at(-1)[1]; this.back(); const was = this.face; this.play(m); void x; if (was) return 'face'; }
      return n > 1 && !l[n - 1][0] && !l[n - 2][0] ? 'rest' : this.again() > 2 ? 'three' : n >= 300 ? 'long' : '';
    }
  }
  // 수를 차례로 둔 판. 둘 수 없는 수가 있으면 null
  function replay(list, set) { const g = new Board(set); for (const m of list) { if (!(m === PASS ? !g.check : g.moves().includes(m)) || !g.play(m)) return null; } return g; }

  // ---- 컴퓨터 상대 ----
  const WORTH = [0, 210, 300, 330, 520, 720, 1320, 0], MATE = 30000, STOP = Symbol('시간 끝');
  // 자리 값(초 쪽에서 본 것). 졸은 가운데와 앞으로, 마와 상은 뒷줄에서 나와야, 궁은 뒷줄이 좋다
  const TABLE = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const t = new Int16Array(132); for (const p of CELLS) { const r = 9 - row(p), c = Math.abs(col(p) - 4); t[p] = [0, [0, 0, 0, 0, 12, 24, 34, 44, 40, -30][r] + (4 - c) * 5, r === 0 ? 8 : r === 1 ? 6 : 0, (r === 0 ? -22 : r > 6 ? 4 : 14) - c * 3, (r === 0 ? -30 : r > 2 && r < 8 ? 22 : 6) - c * 5, (r === 0 ? 8 : r === 2 ? 6 : 0) + (c === 0 ? 14 : 0), (r > 5 ? 16 : 0) + (r === 0 ? -8 : 0), r === 0 ? 24 : r === 1 ? 6 : -26][k]; } return t; }), TWIN = Uint8Array.from({ length: 132 }, (_, p) => 131 - p);
  function worth(g) {
    const { b } = g; let s = 0; const guards = [0, 0], power = [0, 0], home = [0, 0];
    for (const p of CELLS) { const v = b[p]; if (!v) continue; const sign = v > 0 ? 1 : -1, k = v * sign, i = v > 0 ? 0 : 1; s += sign * (WORTH[k] + TABLE[k][v > 0 ? p : TWIN[p]]);
      if (k === 1) { if (b[p + 1] === v) s += sign * 16; } else if (k === 2) guards[i]++; else if (k !== 7) power[i] += POINT[k]; let n = 0;
      if (k === 6) { for (const d of SIDE) for (let t = p + d; !b[t]; t += d) n++; s += sign * n * 4; } else if (k === 4) { for (const [a, t] of HOP) if (!b[p + a] && b[p + t] !== 9 && b[p + t] * sign <= 0) n++; s += sign * n * 7; } else if (k === 3) { for (const [a, c, t] of LEAP) if (!b[p + a] && !b[p + c] && b[p + t] !== 9 && b[p + t] * sign <= 0) n++; s += sign * n * 6; } else if (k === 5) { for (const d of SIDE) { let t = p + d; while (!b[t]) t += d; if (b[t] !== 9 && Math.abs(b[t]) !== 5) n++; } s += sign * n * 7; } }
    // 사가 없으면 상대 말이 많을수록 위험하다
    for (const i of [0, 1]) home[i] = (2 - guards[i]) * power[1 - i] * 3; return (s - home[0] + home[1]) * g.side - 75;
  }
  class Mind {
    constructor(g, end, rule) { this.g = g; this.end = end; this.rule = rule; this.memo = new Map(); this.kill = Array.from({ length: 64 }, () => [0, 0]); this.good = new Int32Array(1 << 16); this.seen = 0; }
    tick() { if ((++this.seen & 511) === 0 && Date.now() > this.end) throw STOP; }
    // 비긴 것으로 끝날 판의 값. 점수로 가리면 점수 차이만큼
    even() { if (this.rule === 'face') return 0; const [c, h] = this.g.points(), d = (c - h) * this.g.side; return Math.sign(d) * 400 + d * 20; }
    order(l, first, ply) { const { b } = this.g, [k1, k2] = this.kill[ply] || [0, 0], v = l.map(m => { const x = Math.abs(b[to(m)]); return m === first ? 1e9 : m && x ? 1e6 + WORTH[x] * 10 - WORTH[Math.abs(b[from(m)])] + (x === 7 ? 1e6 : 0) : !m ? -1e9 : m === k1 ? 8e5 : m === k2 ? 7e5 : this.good[m & 65535]; }); return l.map((m, i) => [m, v[i]]).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
    quiet(low, high, ply) { this.tick(); const g = this.g, now = worth(g); if (now >= high || ply > 40) return now; let best = Math.max(low, now); for (const m of this.order(g.moves(true), 0, 63)) { if (now + WORTH[Math.abs(g.b[to(m)])] + 160 < best) continue; if (!g.play(m)) continue; const v = -this.quiet(-high, -best, ply + 1); g.back(); if (v > best) { best = v; if (v >= high) break; } } return best; }
    seek(deep, low, high, ply, still) {
      this.tick(); const g = this.g; if (ply && g.again() > 1) return this.even(); if (ply && this.rule === 'face' && g.face && g.past.length > 1 && !g.past.at(-1)[0]) return 0; const check = g.check; if (check) deep++; if (deep <= 0) return this.quiet(low, high, ply); if (ply > 50) return worth(g);
      const key = g.key, was = this.memo.get(key); if (was && was[0] >= deep && ply) { let v = was[2]; if (v > MATE - 200) v -= ply; else if (v < 200 - MATE) v += ply; if (was[1] === 0 || was[1] < 0 && v <= low || was[1] > 0 && v >= high) return v; }
      // 쉬어도 좋으면 볼 것도 없다
      if (!check && !still && deep > 2 && ply && high < MATE - 200 && worth(g) >= high) { g.play(PASS); let v; try { v = -this.seek(deep - 3, -high, 1 - high, ply + 1, true); } finally { g.back(); } if (v >= high) return high; }
      const l = this.order(g.moves(), was?.[3] || 0, ply); if (!check) l.push(PASS);
      let best = -Infinity, pick = -1, a = low, n = 0; for (const m of l) {
        const calm = !m || !g.b[to(m)]; if (!g.play(m)) continue; n++; let v; try { if (n === 1) v = -this.seek(deep - 1, -high, -a, ply + 1); else { const less = deep > 2 && n > 5 && calm && !check ? n > 14 ? 2 : 1 : 0; v = -this.seek(deep - 1 - less, -a - 1, -a, ply + 1); if (v > a && less) v = -this.seek(deep - 1, -a - 1, -a, ply + 1); if (v > a && v < high) v = -this.seek(deep - 1, -high, -a, ply + 1); } } finally { g.back(); }
        if (v > best) { best = v; pick = m; } if (v > a) a = v; if (a >= high) { if (calm && m) { const k = this.kill[ply]; if (k && k[0] !== m) { k[1] = k[0]; k[0] = m; } this.good[m & 65535] += deep * deep; } break; }
      } if (!n) return ply - MATE; if (this.memo.size > 5e5) this.memo.clear(); this.memo.set(key, [deep, best <= low ? -1 : best >= high ? 1 : 0, best > MATE - 200 ? best + ply : best < 200 - MATE ? best - ply : best, pick]); return best;
    }
  }
  // 단계마다 [몇 수 앞까지, 어림을 흔드는 폭, 아무렇게나 둘 가능성]
  const LEVEL = { easy: [1, 130, .1], normal: [2, 60, .02], hard: [3, 25, 0], best: [40, 0, 0] };
  // 컴퓨터가 둘 수. 0은 한 수 쉬기, 둘 수가 없으면 -1
  function think(list, { level = 'normal', time = 1500, any = Math.random, rule = 'score', set } = {}) {
    const g = replay(list, set); if (!g) return -1; const l = g.legal(); if (!l.length) return -1; if (l.length === 1) return l[0]; const men = l.filter(m => m), [deep, blur, wild] = LEVEL[level], pick = a => a[Math.floor(any() * a.length)]; if (level !== 'easy') { const win = men.find(m => { g.play(m); const w = !g.legal().length; g.back(); return w; }); if (win) return win; } if (men.length && any() < wild) return pick(men);
    const m = new Mind(g, Date.now() + time, rule); let best = l[0], order = l; try {
      // 처음 두 수는 여러 길 가운데 비슷하게 좋은 것을 고른다
      const loose = blur || (list.length < 4 ? 14 : 0), far = blur ? deep : loose ? 3 : deep;
      if (loose) for (let d = 1; d <= far; d++) { const say = new Map(); let top = -Infinity, sure = best; for (const x of order) { g.play(x); let v; try { v = -m.seek(d - 1, -Infinity, Infinity, 1); } finally { g.back(); } say.set(x, v + (any() - .5) * 2 * loose); if (say.get(x) > top) { top = say.get(x); sure = x; } } best = sure; order = [...order].sort((a, b) => say.get(b) - say.get(a)); }
      else for (let d = 1; d <= far; d++) { const v = m.seek(d, -Infinity, Infinity, 0), x = m.memo.get(g.key)?.[3]; if (x !== undefined && l.includes(x)) best = x; m.depth = d; if (Math.abs(v) > MATE - 200 && d > 3) break; }
    } catch (e) { if (e !== STOP) throw e; } think.seen = m.seen; think.depth = m.depth; return best;
  }
  const api = { CELLS, POINT, EXTRA, SETUPS, PASS, LEVELS: Object.keys(LEVEL), HOME, Board, replay, think, worth, at, row, col, from, to };
  if (typeof module !== 'undefined') module.exports = api; else root.Janggi = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => root.postMessage({ id: data.id, m: think(data.moves, data) });
})(typeof self !== 'undefined' ? self : globalThis);
