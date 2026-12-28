// 오델로의 규칙과 컴퓨터 상대. 화면은 othello-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 판은 테두리를 두른 10×10을 한 줄로 편 100칸. 칸 번호 = (줄+1)*10 + 열+1. 1 흑, -1 백, 0 빈칸, 3 판 밖. 흑이 먼저 둔다
(root => {
  const DIR = [-11, -10, -9, -1, 1, 9, 10, 11], CELLS = Array.from({ length: 64 }, (_, i) => ((i >> 3) + 1) * 10 + (i & 7) + 1), name = p => 'abcdefgh'[p % 10 - 1] + (p / 10 | 0);
  const board = () => { const b = new Int8Array(100).fill(3); for (const p of CELLS) b[p] = 0; b[44] = b[55] = -1; b[45] = b[54] = 1; return b; };
  // c가 p에 두면 뒤집히는 돌들
  function turns(b, p, c) { const l = []; if (b[p]) return l; for (const d of DIR) { let q = p + d; if (b[q] !== -c) continue; while (b[q] === -c) q += d; if (b[q] === c) for (q -= d; q !== p; q -= d) l.push(q); } return l; }
  function can(b, p, c) { if (b[p]) return false; for (const d of DIR) { let q = p + d; if (b[q] !== -c) continue; while (b[q] === -c) q += d; if (b[q] === c) return true; } return false; }
  const moves = (b, c) => CELLS.filter(p => can(b, p, c));
  const put = (b, p, c) => { const l = turns(b, p, c); b[p] = c; for (const q of l) b[q] = c; return l; };
  const count = b => { let n = [0, 0]; for (const p of CELLS) if (b[p]) n[b[p] > 0 ? 0 : 1]++; return n; };
  // 둔 자리들로 판을 만든다. 둘 곳이 없으면 저절로 차례가 넘어간다. turn이 0이면 끝난 판. 틀린 수가 있으면 null
  function replay(list) { const b = board(); let turn = 1, skip = false; for (const p of list) { if (!turn || !can(b, p, turn)) return null; put(b, p, turn); skip = false; if (moves(b, -turn).length) turn = -turn; else if (moves(b, turn).length) skip = true; else turn = 0; } return { b, turn, skip }; }

  // ---- 컴퓨터 상대 ----
  // 자리 값: 귀가 가장 좋고 귀의 옆은 나쁘다
  const ROW = [[100, -20, 10, 5], [-20, -45, -3, -2], [10, -3, 3, 1], [5, -2, 1, 1]], PLACE = new Int16Array(100); for (const p of CELLS) { const f = k => k > 4 ? 8 - k : k - 1; PLACE[p] = ROW[f(p / 10 | 0)][f(p % 10)]; }
  const ORDER = [...CELLS].sort((a, b) => PLACE[b] - PLACE[a]), STOP = Symbol('시간 끝'), CORNER = [[11, 1, 10], [18, -1, 10], [81, 1, -10], [88, -1, -10]];
  // c가 보는 판의 값. 둘 수 있는 곳이 많고, 빈칸과 닿은 돌이 적고, 귀와 귀에서 이어진 돌이 많으면 좋다
  function worth(b, c) {
    let mine = 0, yours = 0, place = 0, open = 0, left = 0; for (const p of CELLS) { const v = b[p]; if (!v) { left++; if (can(b, p, c)) mine++; if (can(b, p, -c)) yours++; } else { place += v * PLACE[p]; for (const d of DIR) if (!b[p + d]) { open += v; break; } } }
    let safe = 0; for (const [p, h, v] of CORNER) { const k = b[p]; if (!k) continue; place += k * 40; for (const d of [h, v]) { let q = p, n = 0; while (b[q] === k && n < 8) { q += d; n++; } safe += k * n; // 귀를 가졌으면 그 옆은 나쁜 자리가 아니다
      for (const q of [p + d, p + h + v]) if (b[q] === k) place += k * (-PLACE[q]) * .5; } }
    return place * c + safe * c * 14 + (mine - yours) * (left > 12 ? 12 : 8) - open * c * 7;
  }
  class Mind {
    constructor(b, end) { this.b = b; this.end = end; this.seen = 0; this.memo = new Map(); }
    tick() { if ((++this.seen & 511) === 0 && Date.now() > this.end) throw STOP; }
    // 끝까지 가면 돌 수 차이로 판단한다. 이기는 값은 언제나 어림보다 크다
    last(c) { const [x, o] = count(this.b), d = (x - o) * c; return d > 0 ? 20000 + d : d < 0 ? d - 20000 : 0; }
    seek(c, deep, low, high, passed) {
      this.tick(); if (deep <= 0) return worth(this.b, c); const { b } = this, key = deep > 2 ? b.join('') + c : '', was = key && this.memo.get(key); let l = ORDER.filter(p => can(b, p, c)); if (!l.length) return passed ? this.last(c) : -this.seek(-c, deep, -high, -low, true);
      if (was) l = [was, ...l.filter(p => p !== was)]; let best = -Infinity, pick = l[0]; for (const p of l) { const t = put(b, p, c); let v; try { v = -this.seek(-c, deep - 1, -high, -Math.max(low, best), false); } finally { b[p] = 0; for (const q of t) b[q] = -c; } if (v > best) { best = v; pick = p; if (v >= high) break; } } if (key) this.memo.set(key, pick); return best;
    }
    // 끝내기: 남은 칸을 모두 채워 돌 수 차이를 정확히 센다. 상대가 둘 곳이 적은 수부터 본다
    solve(c, left, low, high, passed) {
      this.tick(); const { b } = this; let l = ORDER.filter(p => can(b, p, c)); if (!l.length) { if (passed) { const [x, o] = count(b); return (x - o) * c; } return -this.solve(-c, left, -high, -low, true); }
      const go = (p, f) => { const t = put(b, p, c); try { return f(); } finally { b[p] = 0; for (const q of t) b[q] = -c; } }; if (left > 5) l = l.map(p => [p, go(p, () => { let n = 0; for (const q of CELLS) if (can(b, q, -c)) n++; return n; }) - (PLACE[p] === 100 ? 5 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
      let best = -Infinity; for (const p of l) { const v = go(p, () => -this.solve(-c, left - 1, -high, -Math.max(low, best), false)); if (v > best) { best = v; if (v >= high) break; } } return best;
    }
  }
  // 단계마다 [몇 수 앞까지, 어림을 흔드는 폭, 아무렇게나 둘 가능성, 끝에서 몇 칸을 끝까지 셀지]
  const LEVEL = { easy: [1, 90, .2, 0], normal: [2, 30, .03, 6], hard: [4, 6, 0, 10], best: [30, 0, 0, 14] };
  // 컴퓨터가 둘 자리. 둘 곳이 없으면 -1
  function think(list, { level = 'normal', time = 1200, any = Math.random } = {}) {
    const g = replay(list); if (!g || !g.turn) return -1; const { b, turn: c } = g, l = ORDER.filter(p => can(b, p, c)); if (!l.length) return -1; if (l.length === 1) return l[0]; const [deep, blur, wild, tail] = LEVEL[level], left = 60 - list.length; if (any() < wild) return l[Math.floor(any() * l.length)]; if (!list.length) return l[Math.floor(any() * l.length)];
    const m = new Mind(b, Date.now() + time); let best = l[0], order = l; const back = (p, t) => { b[p] = 0; for (const q of t) b[q] = -c; };
    const round = look => { let top = -Infinity, sure = best; const say = new Map(); for (const p of order) { const t = put(b, p, c); let v; try { v = look(p, blur ? -Infinity : top); } finally { back(p, t); } say.set(p, v); if (v > top) { top = v; sure = p; } } best = sure; order = [...order].sort((x, y) => say.get(y) - say.get(x)); order = [best, ...order.filter(p => p !== best)]; return top; };
    try {
      for (let d = 1; d <= Math.min(deep, left); d++) round((p, top) => -m.seek(-c, d - 1, -Infinity, -top, false) + (any() - .5) * 2 * blur); m.done = left;
    } catch (e) { if (e !== STOP) throw e; }
    // 끝이 가까우면 정확히 센다. 다 세지 못하면 앞에서 고른 수를 둔다
    if (left <= tail) { m.end = Date.now() + time * 1.5; const keep = best; try { round((p, top) => -m.solve(-c, left - 1, -Infinity, -top, false)); } catch (e) { if (e !== STOP) throw e; best = keep; } } think.seen = m.seen; return best;
  }
  const api = { CELLS, board, can, turns, moves, put, count, replay, think, worth, name, LEVELS: Object.keys(LEVEL) }; if (typeof module !== 'undefined') module.exports = api; else root.Othello = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => root.postMessage({ id: data.id, m: think(data.moves, data) });
})(typeof self !== 'undefined' ? self : globalThis);
