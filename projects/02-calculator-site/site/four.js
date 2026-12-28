// 사목의 규칙과 컴퓨터 상대. 화면은 four-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 판은 가로 일곱, 세로 여섯. 칸 번호 = 높이*7 + 열이고 높이 0이 맨 아래. 수는 열 번호다. 넷을 먼저 이으면 이긴다
(root => {
  const W = 7, H = 6, SIZE = W * H, LINES = [], BY = Array.from({ length: SIZE }, () => []); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const X = x + dx * 3, Y = y + dy * 3; if (X >= W || Y < 0 || Y >= H) continue; const l = [0, 1, 2, 3].map(k => (y + dy * k) * W + x + dx * k); l.forEach(p => BY[p].push(LINES.length)); LINES.push(l); }
  let seed = 4; const dice = () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return seed ^ seed >>> 13; }, KEY = Array.from({ length: SIZE * 2 }, () => [dice(), dice()]), WORTH = [0, 1, 7, 34], ORDER = [3, 2, 4, 1, 5, 0, 6], STOP = Symbol('시간 끝');
  class Board {
    constructor() { this.b = new Uint8Array(SIZE); this.top = new Uint8Array(W); this.n = [new Uint8Array(LINES.length), new Uint8Array(LINES.length)]; this.turn = 1; this.count = 0; this.line = null; this.sum = 0; this.h = 0; this.h2 = 0; }
    can(x) { return !this.line && x >= 0 && x < W && this.top[x] < H; }
    // 놓는다. sum은 1번 편에서 본 줄 값의 합: 한 편만 놓은 줄은 많을수록 크다
    put(x) { const p = this.top[x]++ * W + x, c = this.turn - 1, me = this.n[c], you = this.n[1 - c], sign = c ? -1 : 1; this.b[p] = c + 1; for (const l of BY[p]) { if (!you[l]) this.sum += sign * ((WORTH[me[l] + 1] || 0) - WORTH[me[l]]); else if (!me[l]) this.sum += sign * WORTH[you[l]]; if (++me[l] === 4) this.line = LINES[l]; } this.h ^= KEY[p * 2 + c][0]; this.h2 ^= KEY[p * 2 + c][1]; this.turn = 3 - this.turn; this.count++; return p; }
    back(x) { this.turn = 3 - this.turn; this.count--; const p = --this.top[x] * W + x, c = this.turn - 1, me = this.n[c], you = this.n[1 - c], sign = c ? -1 : 1; this.b[p] = 0; for (const l of BY[p]) { me[l]--; if (!you[l]) this.sum -= sign * ((WORTH[me[l] + 1] || 0) - WORTH[me[l]]); else if (!me[l]) this.sum -= sign * WORTH[you[l]]; } this.line = null; this.h ^= KEY[p * 2 + c][0]; this.h2 ^= KEY[p * 2 + c][1]; }
    // 지금 두면 바로 이기는 열. 없으면 -1
    now(c = this.turn) { for (const x of ORDER) { if (this.top[x] >= H) continue; const p = this.top[x] * W + x; for (const l of BY[p]) if (this.n[c - 1][l] === 3) return x; } return -1; }
  }
  function replay(list) { const g = new Board(); for (const x of list) { if (!g.can(x)) return null; g.put(x); } return g; }
  class Mind {
    constructor(g, end) { this.g = g; this.end = end; this.memo = new Map(); this.seen = 0; }
    // 이기면 1000에서 걸린 수를 뺀 값. 빨리 이길수록 크다
    seek(deep, low, high) {
      if ((++this.seen & 1023) === 0 && Date.now() > this.end) throw STOP; const { g } = this; if (g.count === SIZE) return 0; if (g.now() >= 0) return 1000 - g.count - 1; if (deep <= 0) return g.turn === 1 ? g.sum : -g.sum; const must = g.now(3 - g.turn), key = (g.h >>> 0) * 1048576 + (g.h2 >>> 12), was = this.memo.get(key); if (was && was[0] >= deep) { const [, kind, v] = was; if (!kind || kind < 0 && v <= low || kind > 0 && v >= high) return v; }
      let best = -Infinity, pick = -1, a = low; const l = must >= 0 ? [must] : was ? [was[3], ...ORDER.filter(x => x !== was[3])] : ORDER; for (const x of l) { if (!g.can(x)) continue; g.put(x); let v; try { v = -this.seek(deep - (must >= 0 ? 0 : 1), -high, -a); } finally { g.back(x); } if (v > best) { best = v; pick = x; } if (v > a) a = v; if (a >= high) break; } if (this.memo.size > 4e5) this.memo.clear(); this.memo.set(key, [deep, best <= low ? -1 : best >= high ? 1 : 0, best, pick]); return best;
    }
  }
  // 단계마다 [몇 수 앞까지, 어림을 흔드는 폭, 아무렇게나 둘 가능성]
  const LEVEL = { easy: [1, 24, .15], normal: [3, 9, .02], hard: [6, 3, 0], best: [42, 0, 0] };
  function think(list, { level = 'normal', time = 1200, any = Math.random } = {}) {
    const g = replay(list); if (!g || g.line || g.count === SIZE) return -1; const l = ORDER.filter(x => g.can(x)), [deep, blur, wild] = LEVEL[level]; if (any() < wild) return l[Math.floor(any() * l.length)]; const win = g.now(); if (win >= 0) return win; const m = new Mind(g, Date.now() + time); let best = l[0], order = l;
    try { for (let d = 1; d <= Math.min(deep, SIZE - g.count); d++) { let top = -Infinity, pick = best; for (const x of order) { g.put(x); let v; try { v = -m.seek(d - 1, -Infinity, blur ? Infinity : -top); } finally { g.back(x); } if (blur && d === deep) v += (any() - .5) * 2 * blur; if (v > top) { top = v; pick = x; } } best = pick; order = [best, ...order.filter(x => x !== best)]; think.depth = d; think.value = top; if (!blur && Math.abs(top) > 900) break; } } catch (e) { if (e !== STOP) throw e; } think.seen = m.seen; return best;
  }
  const api = { W, H, SIZE, LINES, Board, replay, think, LEVELS: Object.keys(LEVEL) }; if (typeof module !== 'undefined') module.exports = api; else root.Four = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => root.postMessage({ id: data.id, m: think(data.moves, data) });
})(typeof self !== 'undefined' ? self : globalThis);
