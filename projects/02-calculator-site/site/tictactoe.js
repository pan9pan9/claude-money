// 틱택토의 규칙과 컴퓨터 상대. 화면은 tictactoe-ui.js. 쪽과 검사가 함께 쓴다
// 판은 0~8 아홉 칸. 두 가지 규칙: basic 다 차면 비김, fade 말이 세 개까지만 남고 네 번째를 놓으면 가장 먼저 놓은 말이 사라진다
(root => {
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], KEEP = 3, LONG = 60;
  const won = (b, c) => LINES.find(l => l.every(p => b[p] === c)) || null;
  // 둔 차례대로 판을 만든다. men은 편마다 지금 있는 말을 놓은 차례로. 틀린 수가 있으면 null
  function replay(list, rule = 'basic') {
    const b = new Array(9).fill(0), men = [[], []]; let turn = 1, line = null, gone = -1; for (const p of list) { if (line || !Number.isInteger(p) || p < 0 || p > 8 || b[p]) return null; const m = men[turn - 1]; gone = -1; if (rule === 'fade' && m.length === KEEP) { gone = m.shift(); b[gone] = 0; } b[p] = turn; m.push(p); line = won(b, turn); turn = 3 - turn; }
    const full = !line && (rule === 'fade' ? list.length >= LONG : b.every(Boolean)); return { b, men, turn: line || full ? 0 : turn, line, win: line ? 3 - turn : 0, full, gone };
  }
  // c가 두는 차례에 얻는 값. 이기면 크고, 빨리 이길수록 좋다. 사라지는 규칙은 끝이 없어서 여덟 수까지만 본다
  function seek(b, men, c, rule, deep, low, high) {
    if (won(b, 3 - c)) return -100 - deep; if (rule === 'basic' && b.every(Boolean) || !deep) return 0; let best = -Infinity;
    for (let p = 0; p < 9; p++) { if (b[p]) continue; const v = -after(b, men, c, p, rule, () => seek(b, men, 3 - c, rule, deep - 1, -high, -Math.max(low, best))); if (v > best) { best = v; if (v >= high) break; } } return best;
  }
  function after(b, men, c, p, rule, f) { const m = men[c - 1], old = rule === 'fade' && m.length === KEEP ? m.shift() : -1; if (old >= 0) b[old] = 0; b[p] = c; m.push(p); try { return f(); } finally { m.pop(); b[p] = 0; if (old >= 0) { b[old] = c; m.unshift(old); } } }
  // 단계마다 [몇 수 앞까지, 아무렇게나 둘 가능성]
  const LEVEL = { easy: [1, .45], normal: [2, .15], hard: [4, .04], best: [9, 0] };
  function think(list, { level = 'normal', rule = 'basic', any = Math.random } = {}) {
    const g = replay(list, rule); if (!g || !g.turn) return -1; const free = g.b.flatMap((v, p) => v ? [] : [p]), pick = l => l[Math.floor(any() * l.length)], [deep, wild] = LEVEL[level]; if (any() < wild) return pick(free);
    const say = free.map(p => -after(g.b, g.men, g.turn, p, rule, () => seek(g.b, g.men, 3 - g.turn, rule, rule === 'fade' ? Math.min(deep, 8) : deep, -Infinity, Infinity))), top = Math.max(...say); return pick(free.filter((_, i) => say[i] === top));
  }
  const api = { LINES, KEEP, replay, think, LEVELS: Object.keys(LEVEL) }; if (typeof module !== 'undefined') module.exports = api; else root.TicTacToe = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => root.postMessage({ id: data.id, m: think(data.moves, data) });
})(typeof self !== 'undefined' ? self : globalThis);
