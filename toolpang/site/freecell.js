// 프리셀의 규칙과 풀이. 화면은 freecell-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 카드는 0~51: 무늬 = c/13(0 스페이드, 1 하트, 2 클로버, 3 다이아), 숫자 = c%13. 자리는 0~7 줄, 8~11 빈칸, 12~15 모으는 곳(무늬마다 하나). 수는 떠난 자리 + 닿은 자리*16 + 장수*256
(root => {
  const suit = c => c / 13 | 0, rank = c => c % 13, red = c => (c / 13 | 0) & 1, code = (a, b, n = 1) => a + b * 16 + n * 256, part = m => [m & 15, m >> 4 & 15, m >> 8], LAST = 1000000;
  // 옛 윈도우 프리셀과 같은 번호면 같은 판이 나온다. 그쪽 카드 차례는 클로버, 다이아, 하트, 스페이드
  function deal(no) { let s = no; const any = () => { s = (Math.imul(s, 214013) + 2531011) & 0x7fffffff; return s >> 16; }, l = Array.from({ length: 52 }, (_, i) => [2, 3, 1, 0][i & 3] * 13 + (i >> 2)), rows = Array.from({ length: 8 }, () => []); for (let i = 0; i < 52; i++) { const k = any() % l.length; rows[i % 8].push(l[k]); l[k] = l.at(-1); l.pop(); } return { rows, cells: [-1, -1, -1, -1], found: [0, 0, 0, 0] }; }
  const copy = g => ({ rows: g.rows.map(l => [...l]), cells: [...g.cells], found: [...g.found] });
  const next = (c, t) => red(t) !== red(c) && rank(t) === rank(c) + 1; // c를 t 위에 놓을 수 있나
  // 줄 끝에서 이어진 장수
  function run(l) { let n = l.length ? 1 : 0; while (n && n < l.length && next(l[l.length - n], l[l.length - n - 1])) n++; return n; }
  // 한꺼번에 옮길 수 있는 장수. 빈칸을 거쳐 한 장씩 옮기는 것과 같다
  const most = (g, b) => (g.cells.filter(c => c < 0).length + 1) * 2 ** g.rows.filter((l, i) => !l.length && i !== b).length;
  function lift(g, a, n) { if (a > 11) return null; if (a > 7) return n === 1 && g.cells[a - 8] >= 0 ? [g.cells[a - 8]] : null; const l = g.rows[a]; return n > 0 && n <= run(l) ? l.slice(-n) : null; }
  function fits(g, c, b, n = 1) { if (b > 11) return n === 1 && suit(c) === b - 12 && g.found[b - 12] === rank(c); if (b > 7) return n === 1 && g.cells[b - 8] < 0; const l = g.rows[b]; return n <= most(g, b) && (!l.length || next(c, l.at(-1))); }
  const can = (g, m) => { const [a, b, n] = part(m), l = a === b || a > 7 && a < 12 && b > 7 && b < 12 ? null : lift(g, a, n); return !!l && fits(g, l[0], b, n); };
  const off = (g, a, n) => { if (a > 7) g.cells[a - 8] = -1; else g.rows[a].length -= n; };
  // 더 받을 카드가 없는 것은 저절로 올린다. 반대 색에서 바로 아래 수가 이미 다 올라가 있으면 올려도 손해가 없다
  function rise(g) { for (let again = true; again;) { again = false; for (let a = 0; a < 12; a++) { const c = a > 7 ? g.cells[a - 8] : g.rows[a].length ? g.rows[a].at(-1) : -1; if (c < 0) continue; const k = suit(c), r = rank(c); if (g.found[k] === r && r <= Math.min(g.found[red(c) ? 0 : 1], g.found[red(c) ? 2 : 3]) + (r < 2 ? 9 : 0)) { off(g, a, 1); g.found[k]++; again = true; } } } }
  function play(g, m) { if (!can(g, m)) return false; const [a, b, n] = part(m), l = lift(g, a, n); off(g, a, n); if (b > 11) g.found[b - 12]++; else if (b > 7) g.cells[b - 8] = l[0]; else g.rows[b].push(...l); rise(g); return true; }
  const start = no => { const g = deal(no); rise(g); return g; }, won = g => g.found.every(n => n === 13);
  function replay(no, moves) { const g = start(no); for (const m of moves) if (!play(g, m)) return null; return g; }
  // 옮길 수 있는 곳을 좋은 차례로: 모으는 곳, 카드가 있는 줄, 빈 줄, 빈칸
  function spots(g, a, n) { const l = lift(g, a, n); if (!l) return []; const to = []; const add = b => { if (b !== a && fits(g, l[0], b, n)) to.push(b); }; add(12 + suit(l[0])); for (let b = 0; b < 8; b++) if (g.rows[b].length) add(b); const e = g.rows.findIndex((x, i) => !x.length && i !== a); if (e >= 0 && !(a < 8 && n === g.rows[a].length)) add(e); if (a < 8) { const k = g.cells.indexOf(-1); if (k >= 0) add(8 + k); } return to; }
  function moves(g) { const l = []; for (let a = 0; a < 12; a++) for (let n = a > 7 ? 1 : run(g.rows[a]); n > 0; n--) for (const b of spots(g, a, n)) l.push(code(a, b, n)); return l; }
  const ready = g => g.rows.every(l => l.every((c, i) => !i || rank(c) < rank(l[i - 1]))); // 막힌 카드가 없나

  // ---- 풀이: 가망이 커 보이는 판부터 펼쳐 끝까지 가는 길을 찾는다 ----
  function guess(g) {
    let v = 0; const low = g.found, at = low.map((n, k) => n < 13 ? k * 13 + n : -1); v += (52 - low[0] - low[1] - low[2] - low[3]) * 2; let free = 0; for (const c of g.cells) if (c < 0) free++; for (const l of g.rows) { if (!l.length) { free += 1.5; continue; } let least = 99; for (let i = 0; i < l.length; i++) { const c = l[i], r = c % 13; if (at.includes(c)) v += (l.length - 1 - i) * 2.5; if (i && !next(c, l[i - 1])) v += 1; if (r > least) v += 1.2; else least = r; } } return v - free * 1.8 + (Math.max(...low) - Math.min(...low)) * .6;
  }
  const key = g => String.fromCharCode(...[...g.cells].sort((a, b) => a - b).map(c => c + 50), ...g.found.map(n => n + 50)) + g.rows.map(l => String.fromCharCode(...l.map(c => c + 50))).sort().join('/');
  function solve(from, { time = 1500, max = 150000 } = {}) {
    const end = Date.now() + time, seen = new Set([key(from)]), heap = []; let nodes = 0; const push = x => { let i = heap.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].v <= x.v) break; heap[i] = heap[p]; i = p; } heap[i] = x; }, pop = () => { const top = heap[0], x = heap.pop(); if (heap.length) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1].v < heap[k].v) k++; if (heap[k].v >= x.v) break; heap[i] = heap[k]; i = k; } heap[i] = x; } return top; }; push({ g: from, v: 0, d: 0, m: -1, up: null });
    while (heap.length) { const x = pop(); if (won(x.g)) { const l = []; for (let y = x; y.up; y = y.up) l.push(y.m); solve.nodes = nodes; return l.reverse(); } if (++nodes > max || (nodes & 63) === 0 && Date.now() > end) { solve.nodes = nodes; return null; } for (const m of moves(x.g)) { const g = copy(x.g); play(g, m); const k = key(g); if (seen.has(k)) continue; seen.add(k); push({ g, v: guess(g) + (x.d + 1) * .15, d: x.d + 1, m, up: x }); } } solve.nodes = nodes; return false; // null은 시간 안에 모름, false는 길이 없음
  }
  const api = { suit, rank, red, code, part, deal, start, copy, run, most, lift, fits, can, play, won, replay, spots, moves, ready, solve, LAST }; if (typeof module !== 'undefined') module.exports = api; else root.Freecell = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data: d }) => root.postMessage({ id: d.id, way: solve(d.g, d) });
})(typeof self !== 'undefined' ? self : globalThis);
