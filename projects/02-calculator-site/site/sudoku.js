// 스도쿠: 문제 만들기, 답 찾기, 사람처럼 한 단계씩 풀며 까닭 말하기. 화면은 sudoku-ui.js, 인쇄는 sudoku-print.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다.
// 판은 81칸을 한 줄로 편 것. 0은 빈칸. 후보는 비트로 적는다(1 → 1, 9 → 256)
(root => {
  const ALL = 511, bit = n => 1 << n - 1, size = m => { let n = 0; for (; m; m &= m - 1) n++; return n; }, list = m => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => m & bit(n)), first = m => 32 - Math.clz32(m & -m);
  const row = i => i / 9 | 0, col = i => i % 9, box = i => (row(i) / 3 | 0) * 3 + (col(i) / 3 | 0), CELLS = [...Array(81).keys()];
  // 줄 27개: 가로 0~8, 세로 9~17, 상자 18~26
  const UNITS = [...[row, col, box].flatMap(f => Array.from({ length: 9 }, (_, k) => CELLS.filter(i => f(i) === k)))], OF = CELLS.map(i => [row(i), 9 + col(i), 18 + box(i)]), PEERS = CELLS.map(i => [...new Set(OF[i].flatMap(u => UNITS[u]))].filter(j => j !== i));
  const KIND = u => u < 9 ? '가로줄' : u < 18 ? '세로줄' : '상자';

  // 답을 most개까지 찾는다. any를 주면 무작위 순서로
  function solve(g, most = 2, any) {
    const R = new Uint16Array(9), C = new Uint16Array(9), B = new Uint16Array(9), b = [...g], out = []; for (const i of CELLS) if (b[i]) { const m = bit(b[i]); if ((R[row(i)] | C[col(i)] | B[box(i)]) & m) return []; R[row(i)] |= m; C[col(i)] |= m; B[box(i)] |= m; }
    const free = CELLS.filter(i => !b[i]); (function go(n) {
      if (n === free.length) { out.push([...b]); return out.length >= most; } let at = n, few = 10; for (let k = n; k < free.length; k++) { const i = free[k], c = size(ALL & ~(R[row(i)] | C[col(i)] | B[box(i)])); if (c < few) { few = c; at = k; if (c < 2) break; } } if (!few) return false;
      const i = free[at]; free[at] = free[n]; free[n] = i; const r = row(i), c = col(i), x = box(i), ns = list(ALL & ~(R[r] | C[c] | B[x])); if (any) mix(ns, any); for (const d of ns) { const m = bit(d); R[r] |= m; C[c] |= m; B[x] |= m; b[i] = d; const done = go(n + 1); R[r] ^= m; C[c] ^= m; B[x] ^= m; b[i] = 0; if (done) { free[n] = free[at]; free[at] = i; return true; } } free[n] = free[at]; free[at] = i; return false;
    })(0); return out;
  }
  const mix = (a, any) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(any() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 같은 줄에 같은 숫자가 있는 칸들
  const clash = g => CELLS.filter(i => g[i] && PEERS[i].some(j => g[j] === g[i]));

  // ---- 사람처럼 풀기 ----
  // 후보를 센다. cut은 앞 단계에서 지운 후보 [칸, 비트]
  function open(g, cut = []) { const c = g.map((d, i) => d ? 0 : PEERS[i].reduce((m, j) => g[j] ? m & ~bit(g[j]) : m, ALL)); for (const [i, m] of cut) c[i] &= ~m; return c; }
  // 풀이 한 단계. put이면 숫자가 정해진 것, cut이면 후보를 지운 것. level은 어려운 정도(1~8), cells는 근거가 되는 칸
  function step(g, c) {
    for (const [from, level] of [[18, 1], [0, 2]]) for (let u = from; u < from + (from ? 9 : 18); u++) for (let d = 1; d < 10; d++) { const at = UNITS[u].filter(i => c[i] & bit(d)); if (at.length === 1) return { level, put: [at[0], d], unit: u, cells: UNITS[u], text: `이 ${KIND(u)}에서 ${d}이 들어갈 곳은 여기뿐이에요.` }; }
    for (const i of CELLS) if (c[i] && !(c[i] & c[i] - 1)) return { level: 3, put: [i, first(c[i])], cells: PEERS[i].filter(j => g[j]), text: `이 칸에 들어갈 수 있는 숫자는 ${first(c[i])}뿐이에요. 나머지는 같은 줄이나 상자에 이미 있어요.` };
    const cutting = (level, cells, hits, text) => { const cut = hits.filter(([i, m]) => c[i] & m).map(([i, m]) => [i, c[i] & m]); return cut.length ? { level, cut, cells, text } : null; }; let r;
    // 상자 안의 숫자가 한 줄에만 있거나, 줄의 숫자가 한 상자에만 있다
    for (let u = 0; u < 27; u++) for (let d = 1; d < 10; d++) { const at = UNITS[u].filter(i => c[i] & bit(d)); if (at.length < 2 || at.length > 3) continue; for (const v of OF[at[0]]) if (v !== u && at.every(i => OF[i].includes(v)) && (r = cutting(4, at, UNITS[v].filter(i => !at.includes(i)).map(i => [i, bit(d)]), `이 ${KIND(u)}의 ${d}은 표시한 칸에만 들어갈 수 있어요. 그래서 그 칸들이 함께 있는 ${KIND(v)}의 다른 칸에는 ${d}이 올 수 없어요.`))) return r; }
    for (const [n, level] of [[2, 5], [-2, 6], [3, 7]]) for (let u = 0; u < 27; u++) {
      const free = UNITS[u].filter(i => c[i]); if (free.length <= Math.abs(n)) continue;
      if (n > 0) for (const s of groups(free.filter(i => size(c[i]) <= n), n)) { const m = s.reduce((a, i) => a | c[i], 0); if (size(m) === n && (r = cutting(level, s, free.filter(i => !s.includes(i)).map(i => [i, m]), `표시한 ${n === 2 ? '두' : '세'} 칸에는 ${list(m).join(', ')}만 들어갈 수 있어요. 그래서 같은 ${KIND(u)}의 다른 칸에는 이 숫자들이 올 수 없어요.`))) return r; }
      else for (let a = 1; a < 9; a++) for (let b = a + 1; b < 10; b++) { const m = bit(a) | bit(b), at = free.filter(i => c[i] & m); if (at.length === 2 && at.every(i => (c[i] & m) === m) && (r = cutting(level, at, at.map(i => [i, ALL & ~m]), `이 ${KIND(u)}에서 ${a}와 ${b}는 표시한 두 칸에만 들어갈 수 있어요. 그래서 두 칸에 다른 숫자는 올 수 없어요.`))) return r; }
    }
    // 두 줄에서 한 숫자가 들어갈 곳이 같은 두 자리뿐이다
    for (const [from, side] of [[0, col], [9, row]]) for (let d = 1; d < 10; d++) for (let a = from; a < from + 8; a++) { const x = UNITS[a].filter(i => c[i] & bit(d)); if (x.length === 2) for (let b = a + 1; b < from + 9; b++) { const y = UNITS[b].filter(i => c[i] & bit(d)); if (y.length === 2 && side(x[0]) === side(y[0]) && side(x[1]) === side(y[1])) { const at = [...x, ...y], v = from ? 0 : 9; if ((r = cutting(8, at, [side(x[0]), side(x[1])].flatMap(k => UNITS[v + k]).filter(i => !at.includes(i)).map(i => [i, bit(d)]), `두 ${KIND(from)}에서 ${d}이 들어갈 곳이 같은 두 ${KIND(v)}뿐이에요. 그래서 그 두 ${KIND(v)}의 다른 칸에는 ${d}이 올 수 없어요.`))) return r; } } }
    return null;
  }
  function* groups(a, n, from = 0, had = []) { if (had.length === n) { yield had; return; } for (let i = from; i < a.length; i++) yield* groups(a, n, i + 1, [...had, a[i]]); }
  // '7이'처럼 숫자 뒤의 말을 소리에 맞춘다: 2이 → 2가, 4은 → 4는, 3와 → 3과
  const VOWEL = '2459', say = t => t.replace(/([1-9])(이|은|와)(?= )/g, (_, d, j) => d + (VOWEL.includes(d) ? { 이: '가', 은: '는', 와: '와' } : { 이: '이', 은: '은', 와: '과' })[j]).replace(/([1-9])는(?= 표)/g, (_, d) => d + (VOWEL.includes(d) ? '는' : '은'));
  const next = (g, c) => { const s = step(g, c); if (s) s.text = say(s.text); return s; };
  // 끝까지 풀어 본다. { done 다 풀렸나, level 가장 어려운 단계, steps }
  function walk(g, keep) { const b = [...g], c = open(b), steps = []; let level = 0; for (let s; (s = step(b, c));) { level = Math.max(level, s.level); if (keep) { s.text = say(s.text); steps.push(s); } if (s.put) { const [i, d] = s.put; b[i] = d; c[i] = 0; for (const j of PEERS[i]) c[j] &= ~bit(d); } else for (const [i, m] of s.cut) c[i] &= ~m; } return { done: b.every(Boolean), level, steps, grid: b }; }

  // ---- 문제 만들기 ----
  // 단계마다 [주어진 숫자 적어도, 많아도, 풀이 단계 적어도, 많아도]. 찍지 않고 풀리는 것만 쓴다
  const LEVEL = { easy: [37, 42, 1, 2], normal: [29, 34, 2, 3], hard: [23, 30, 4, 6], best: [22, 29, 7, 8] };
  // 마주 보는 두 칸씩 지워서 모양이 고르다. 답이 하나로 남을 때만 지운다
  function dig(any, least) { const full = solve(Array(81).fill(0), 1, any)[0], g = [...full]; let n = 81; for (const i of mix(CELLS.slice(0, 41), any)) { const j = 80 - i, a = g[i], b = g[j]; if (n - (i === j ? 1 : 2) < least) continue; g[i] = g[j] = 0; if (solve(g, 2).length > 1) { g[i] = a; g[j] = b; } else n -= i === j ? 1 : 2; } return { g, n, full }; }
  function make(level, any = Math.random, time = 4000) {
    const [least, most, low, high] = LEVEL[level], end = Date.now() + time; let best = null; do { const { g, n, full } = dig(any, least + Math.floor(any() * 3)), w = walk(g); if (!w.done || n > most) continue; if (w.level >= low && w.level <= high) return { puzzle: g, answer: full, level: w.level, given: n }; if (w.level <= high && (!best || w.level > best.level)) best = { puzzle: g, answer: full, level: w.level, given: n }; } while (Date.now() < end); return best || make(level, any, time);
  }
  // 오늘의 문제. 날짜와 난이도가 같으면 누구에게나 같은 문제가 나온다. 시간을 재지 않고 맞는 문제가 나올 때까지 찾는다(기기가 느려도 같아야 해서)
  const dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const daily = (date, level) => make(level, dice(`${date} ${level}`), Infinity);
  const text = g => g.join(''), read = s => typeof s === 'string' && /^[0-9]{81}$/.test(s) ? [...s].map(Number) : null;

  const api = { LEVELS: Object.keys(LEVEL), CELLS, UNITS, PEERS, row, col, box, bit, list, solve, clash, open, next, walk, make, daily, text, read, say };
  if (typeof module !== 'undefined') module.exports = api; else root.Sudoku = api;
  // 일꾼으로 열렸으면 부탁받은 수만큼 만들어 하나씩 돌려준다
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => { for (let i = 0; i < data.n; i++) root.postMessage({ id: data.id, i, ...data.day ? daily(data.day, data.level) : make(data.level) }); };
})(typeof self !== 'undefined' ? self : globalThis);
