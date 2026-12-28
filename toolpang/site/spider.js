// 스파이더 카드놀이의 규칙과 풀이. 화면은 spider-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 카드는 0~103, 두 벌. 숫자 = c%13(0이 A, 12가 K), 무늬는 무늬 수(kinds 1, 2, 4)에 따라 다르다. 자리는 0~9 줄. 수는 0이면 열 장 나누기, 아니면 1 + 떠난 줄 + 닿은 줄*10 + 장수*100
(root => {
  const ROWS = 10, rank = c => c % 13, suit = (c, kinds) => (c / 13 | 0) % kinds, code = (a, b, n = 1) => 1 + a + b * 10 + n * 100, part = m => [(m - 1) % 10, ((m - 1) / 10 | 0) % 10, (m - 1) / 100 | 0];
  function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // down은 줄마다 엎은 장수, deck은 나눌 카드(뒤에서부터), done은 다 모은 벌의 [무늬...]
  function deal(seed, kinds) { const any = dice(seed), l = Array.from({ length: 104 }, (_, i) => i); for (let i = 103; i; i--) { const k = Math.floor(any() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } const rows = Array.from({ length: ROWS }, (_, i) => l.splice(0, i < 4 ? 6 : 5)); return { kinds, rows, down: rows.map(r => r.length - 1), deck: l, done: [], gone: [] }; }
  const copy = g => ({ kinds: g.kinds, rows: g.rows.map(l => [...l]), down: [...g.down], deck: [...g.deck], done: [...g.done], gone: [...g.gone] });
  // 줄 끝에서 같은 무늬로 이어진 장수. 이것만 한꺼번에 옮긴다
  function run(g, a) { const l = g.rows[a], k = g.kinds; let n = l.length ? 1 : 0; while (n && n < l.length - g.down[a] && l[l.length - n - 1] % 13 === l[l.length - n] % 13 + 1 && suit(l[l.length - n - 1], k) === suit(l[l.length - n], k)) n++; return n; }
  const lift = (g, a, n) => n > 0 && n <= run(g, a) ? g.rows[a].slice(-n) : null, fits = (g, c, b) => !g.rows[b].length || rank(g.rows[b].at(-1)) === rank(c) + 1, share = g => g.deck.length > 0 && g.rows.every(l => l.length);
  const can = (g, m) => { if (!m) return share(g); const [a, b, n] = part(m), l = a === b ? null : lift(g, a, n); return !!l && fits(g, l[0], b); };
  // K부터 A까지 한 무늬로 모이면 걷어 내고, 엎은 카드가 끝에 오면 뒤집는다
  function tidy(g, a) { if (run(g, a) === 13) { const l = g.rows[a].splice(-13); g.done.push(suit(l[0], g.kinds)); g.gone.push(...l); } if (g.rows[a].length && g.down[a] >= g.rows[a].length) g.down[a] = g.rows[a].length - 1; }
  function play(g, m) { if (!can(g, m)) return false; if (!m) { for (let i = 0; i < ROWS; i++) g.rows[i].push(g.deck.pop()); for (let i = 0; i < ROWS; i++) tidy(g, i); return true; } const [a, b, n] = part(m); g.rows[b].push(...g.rows[a].splice(-n)); tidy(g, b); tidy(g, a); return true; }
  const won = g => g.done.length === 8;
  function replay(seed, moves, kinds) { const g = deal(seed, kinds); for (const m of moves) if (!play(g, m)) return null; return g; }
  // 옮길 수 있는 곳을 좋은 차례로: 같은 무늬로 잇는 곳(긴 쪽 먼저), 다른 무늬, 빈 줄
  function spots(g, a, n) { const l = lift(g, a, n); if (!l) return []; const to = [], c = l[0]; for (let b = 0; b < ROWS; b++) if (b !== a && fits(g, c, b)) { const e = !g.rows[b].length; if (e && n === g.rows[a].length) continue; to.push([b, e ? 0 : suit(g.rows[b].at(-1), g.kinds) === suit(c, g.kinds) ? 100 + run(g, b) : 50]); } let empty = false; return to.sort((x, y) => y[1] - x[1]).filter(x => x[1] || !empty && (empty = true)).map(x => x[0]); }
  function moves(g) { const l = []; for (let a = 0; a < ROWS; a++) for (let n = run(g, a); n > 0; n--) for (const b of spots(g, a, n)) l.push(code(a, b, n)); return l; }

  // ---- 풀이: 열 장을 나누기 전까지를 한 단계로 묶어, 단계마다 좋아 보이는 판을 골라 다음으로 넘어간다 ----
  function worth(g) {
    let v = g.done.length * 130; const k = g.kinds; for (let a = 0; a < ROWS; a++) { const l = g.rows[a], d = g.down[a]; if (!l.length) { v += 26; continue; } v -= d * 11; let tied = 0; for (let i = d + 1; i < l.length; i++) { const x = l[i - 1], y = l[i]; if (x % 13 === y % 13 + 1) { if (suit(x, k) === suit(y, k)) { tied++; v += 6 + tied * .5; } else { tied = 0; v += 1; } } else { tied = 0; v -= 5 + (y % 13 > x % 13 ? 2 : 0); } } if (!d && l[0] % 13 === 12) v += 7; } return v;
  }
  const key = g => g.rows.map((l, i) => String.fromCharCode(g.down[i] + 40, ...l.map(c => suit(c, g.kinds) * 13 + c % 13 + 60))).sort().join('/');
  // look는 한 단계에서 펼쳐 볼 판의 수, keep은 다음 단계로 넘길 판의 수
  function solve(from, { time = 1500, look = 1000, keep = 30 } = {}) {
    const end = Date.now() + time; let row = [{ g: from, d: 0, up: null }]; while (row.length) {
      const heap = [], seen = new Set(), ends = [], more = row[0].g.deck.length > 0, push = x => { let i = heap.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].v >= x.v) break; heap[i] = heap[p]; i = p; } heap[i] = x; }, pop = () => { const top = heap[0], x = heap.pop(); if (heap.length) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1].v > heap[k].v) k++; if (heap[k].v <= x.v) break; heap[i] = heap[k]; i = k; } heap[i] = x; } return top; };
      const add = x => { const k = key(x.g); if (seen.has(k)) return; seen.add(k); x.v = worth(x.g) - x.d * .05; push(x); }; row.forEach(add);
      for (let n = more ? look : look * 6; n && heap.length; n--) { if ((n & 31) === 0 && Date.now() > end) return null; const x = pop(); if (won(x.g)) return []; if (more && share(x.g)) ends.push(x); for (const m of moves(x.g)) { const g = copy(x.g); play(g, m); const y = { g, d: x.d + 1, m, up: x }; if (won(g)) { const w = []; for (let z = y; z.up; z = z.up) w.push(z.m); return w.reverse(); } add(y); } }
      row = ends.sort((a, b) => b.v - a.v).slice(0, more ? keep : 0).map(x => { const g = copy(x.g); play(g, 0); return { g, d: x.d + 1, m: 0, up: x }; });
    } return null; // 길을 못 찾음. 길이 없다는 뜻은 아니다
  }
  // 풀리는 것이 확인된 판을 찾는다. 시간 안에 못 찾으면 fair가 false
  function find(kinds, { any = Math.random, time = 4000 } = {}) { const end = Date.now() + time, size = kinds > 1 ? { look: 300, keep: 10 } : { look: 200, keep: 6 }; let seed = 0, tries = 0; do { seed = Math.floor(any() * 4294967296); tries++; if (solve(deal(seed, kinds), { time: Math.max(50, end - Date.now()), ...size })) return { seed, fair: true, tries }; } while (Date.now() < end); return { seed, fair: false, tries }; }
  // 길을 못 찾았을 때 당장 좋아 보이는 수
  function best(g) { let top = -Infinity, m = -1; for (const x of moves(g)) { const y = copy(g); play(y, x); const v = worth(y); if (v > top) { top = v; m = x; } } return top > worth(g) - 3 ? m : share(g) ? 0 : m; }
  // 네 무늬에서 끝까지 풀리는 것을 미리 확인한 판들. 풀이는 tests/spider-solved.json
  const SOLVED = [7, 10, 13, 24, 33, 64, 74, 75, 91, 96, 127, 144, 216, 226, 255, 261, 266, 274, 286, 294, 299, 316, 330, 348, 351];
  const api = { SOLVED, ROWS, rank, suit, code, part, deal, copy, run, lift, fits, share, can, play, won, replay, spots, moves, solve, find, best }; if (typeof module !== 'undefined') module.exports = api; else root.Spider = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data: d }) => root.postMessage({ id: d.id, ...(d.g ? { way: solve(d.g, d) } : find(d.kinds, d)) });
})(typeof self !== 'undefined' ? self : globalThis);
