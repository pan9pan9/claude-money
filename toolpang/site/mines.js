// 지뢰찾기의 판, 풀이, 찍지 않아도 되는 판 만들기. 화면은 mines-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 판은 w×h를 한 줄로 편 것. map은 1이 지뢰, see는 연 칸의 숫자이고 닫힌 칸은 -1
(root => {
  const near = {}; function around(w, h) { return near[w + 'x' + h] ||= Array.from({ length: w * h }, (_, p) => { const x = p % w, y = p / w | 0, l = []; for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) if (i !== x || j !== y) l.push(j * w + i); return l; }); }
  const count = (map, w, h) => around(w, h).map(l => l.reduce((a, p) => a + map[p], 0));
  // 연다. 0이면 이어진 빈 곳과 그 가장자리까지 함께 열린다. 새로 연 칸을 가까운 차례로 돌려준다
  function open(see, map, num, w, h, p, flag) { const N = around(w, h), l = []; if (see[p] >= 0 || flag?.[p]) return l; see[p] = num[p]; l.push(p); if (map[p]) return l; for (let i = 0; i < l.length; i++) if (!num[l[i]]) for (const q of N[l[i]]) if (see[q] < 0 && !flag?.[q]) { see[q] = num[q]; l.push(q); } return l; }
  // 첫 칸과 그 둘레에는 지뢰를 놓지 않는다. 자리가 모자라면 첫 칸만 비운다
  function lay(w, h, n, first, any) { const keep = new Set([first, ...around(w, h)[first]]), all = Array.from({ length: w * h }, (_, i) => i); let free = all.filter(p => !keep.has(p)); if (free.length < n) free = all.filter(p => p !== first); const map = new Uint8Array(w * h); for (let i = 0; i < n; i++) { const k = i + Math.floor(any() * (free.length - i)); [free[i], free[k]] = [free[k], free[i]]; map[free[i]] = 1; } return map; }

  // ---- 풀이 ----
  const pascal = [[1]]; function pick(n, k) { if (k < 0 || k > n) return 0; for (let i = pascal.length; i <= n; i++) { const a = pascal[i - 1]; pascal[i] = Array.from({ length: i + 1 }, (_, j) => (a[j - 1] || 0) + (a[j] || 0)); } return pascal[n][k]; }
  // 보이는 숫자만으로 알 수 있는 것. known은 알아낸 칸(1 지뢰). 쉬운 길부터 본다
  // { safe, mine, why: one 숫자 하나 | two 숫자 둘 견주기 | all 모든 경우 | odds 확실한 칸 없음, by: 근거가 된 숫자들, odds: 칸마다 지뢰일 가능성 }
  function solve(see, w, h, mines, known = new Uint8Array(w * h), all = true) {
    const N = around(w, h), rule = [], at = new Map(); for (let p = 0; p < see.length; p++) { if (see[p] < 1) continue; const l = []; let left = see[p]; for (const q of N[p]) if (see[q] < 0) { if (known[q]) left--; else l.push(q); } if (!l.length) continue; if (!left) return { safe: l, mine: [], why: 'one', by: [p] }; if (left === l.length) return { safe: [], mine: l, why: 'one', by: [p] }; at.set(p, rule.length); rule.push({ p, l, left }); }
    // 겹치는 두 숫자: 한쪽에만 닿은 칸이 모두 지뢰여야 하면, 다른 쪽에만 닿은 칸은 모두 안전하다
    for (const a of rule) { const x = a.p % w, y = a.p / w | 0; for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) { const k = at.get(j * w + i); if (k === undefined || rule[k] === a) continue; const b = rule[k]; if (a.left < b.left) continue; const only = a.l.filter(q => !b.l.includes(q)); if (a.left - b.left !== only.length) continue; const rest = b.l.filter(q => !a.l.includes(q)); if (only.length + rest.length && only.length < a.l.length) return { safe: rest, mine: only, why: 'two', by: [a.p, b.p] }; } }
    if (!all) return null;
    // 모든 경우 세기. 같은 숫자들에 닿은 칸은 한 묶음으로 보고, 이어진 묶음끼리 따로 센다
    const touch = new Map(); rule.forEach((r, i) => r.l.forEach(q => touch.set(q, (touch.get(q) || '') + i + ','))); const boxes = new Map(); for (const [q, k] of touch) boxes.has(k) ? boxes.get(k).push(q) : boxes.set(k, [q]);
    const box = [...boxes].map(([k, l]) => ({ l, r: k.slice(0, -1).split(',').map(Number) })), byRule = rule.map(() => []); box.forEach((b, i) => b.r.forEach(r => byRule[r].push(i)));
    let hidden = 0, found = 0; for (let p = 0; p < see.length; p++) if (see[p] < 0) known[p] ? found++ : hidden++; const left = mines - found, out = hidden - touch.size, done = new Uint8Array(box.length), parts = []; let steps = 0;
    for (let s = 0; s < box.length; s++) {
      if (done[s]) continue; const line = [s]; done[s] = 1; for (let i = 0; i < line.length; i++) for (const r of box[line[i]].r) for (const b of byRule[r]) if (!done[b]) { done[b] = 1; line.push(b); }
      const need = rule.map(r => r.left), room = byRule.map(l => l.reduce((a, b) => a + box[b].l.length, 0)), put = new Array(line.length).fill(0), sum = new Map(); // 지뢰 수마다 [가짓수, 묶음마다 지뢰 수의 합]
      const go = (i, n, ways) => { if (++steps > 400000) return; if (i === line.length) { let t = sum.get(n); if (!t) sum.set(n, t = [0, new Array(line.length).fill(0)]); t[0] += ways; for (let k = 0; k < i; k++) t[1][k] += ways * put[k]; return; } const b = box[line[i]], size = b.l.length; for (let v = 0; v <= size && n + v <= left; v++) { let ok = true; for (const r of b.r) { need[r] -= v; room[r] -= size; if (need[r] < 0 || need[r] > room[r]) ok = false; } if (ok) { put[i] = v; go(i + 1, n + v, ways * pick(size, v)); } for (const r of b.r) { need[r] += v; room[r] += size; } } };
      go(0, 0, 1); if (steps > 400000) return { safe: [], mine: [], why: 'odds', by: [], odds: null }; parts.push({ line, sum });
    }
    // 묶음들을 합치고 남은 지뢰는 숫자에 닿지 않은 칸에 고르게 놓는다
    const join = (a, b) => { const m = new Map(); for (const [x, u] of a) for (const [y, v] of b) if (x + y <= left) m.set(x + y, (m.get(x + y) || 0) + u * v); return m; }, ways = parts.map(p => new Map([...p.sum].map(([n, t]) => [n, t[0]]))), one = new Map([[0, 1]]), front = [one]; for (const w of ways) front.push(join(front.at(-1), w)); const back = [one]; for (let i = ways.length - 1; i >= 0; i--) back.unshift(join(back[0], ways[i]));
    let total = 0, outside = 0; for (const [n, c] of front.at(-1)) { const t = c * pick(out, left - n); total += t; outside += t * (left - n); } if (!total) return null; const odds = new Float64Array(see.length).fill(-1), sure = Math.max(1e-12, 0);
    parts.forEach((p, i) => { const rest = join(front[i], back[i + 1]), tally = new Array(p.line.length).fill(0); for (const [n, [, sums]] of p.sum) for (const [m, c] of rest) { const t = c * pick(out, left - n - m); if (t) sums.forEach((v, k) => { tally[k] += v * t; }); } p.line.forEach((b, k) => { const v = tally[k] / total / box[b].l.length; for (const q of box[b].l) odds[q] = v; }); });
    for (let p = 0; p < see.length; p++) if (see[p] < 0 && !known[p] && odds[p] < 0) odds[p] = out ? outside / total / out : 0; const safe = [], mine = []; for (let p = 0; p < see.length; p++) if (odds[p] >= 0) { if (odds[p] < sure) safe.push(p); else if (odds[p] > 1 - 1e-9) mine.push(p); }
    return { safe, mine, why: safe.length || mine.length ? 'all' : 'odds', by: [], odds };
  }
  // 첫 칸을 연 뒤 찍지 않고 끝까지 풀 수 있나. 막히면 거기까지 본 것을 돌려준다
  function walk(map, w, h, mines, first) { const num = count(map, w, h), see = new Int8Array(w * h).fill(-1), known = new Uint8Array(w * h); open(see, map, num, w, h, first); let left = w * h - mines; for (const v of see) if (v >= 0) left--; let deep = 0; while (left) { const r = solve(see, w, h, mines, known); if (!r || !r.safe.length && !r.mine.length) return { ok: false, see, known, left, deep }; if (r.why === 'all') deep++; for (const p of r.mine) known[p] = 1; for (const p of r.safe) left -= open(see, map, num, w, h, p).length; } return { ok: true, see, known, left, deep }; }
  // 판을 만든다. fair면 찍지 않아도 풀리는 판이 나올 때까지, 막힌 가장자리의 지뢰를 옮겨 가며 찾는다
  function make(w, h, mines, first, { fair = true, any = Math.random, time = 4000 } = {}) {
    let map = lay(w, h, mines, first, any); if (!fair) return { map, fair: false }; const end = Date.now() + time, N = around(w, h), keep = new Set([first, ...N[first]]); let tries = 0;
    for (;;) {
      tries++; const r = walk(map, w, h, mines, first); if (r.ok) return { map, fair: true, tries }; if (Date.now() > end) return { map, fair: false, tries }; if (tries % 40 === 0) { map = lay(w, h, mines, first, any); continue; }
      const edge = [], rest = []; for (let p = 0; p < w * h; p++) if (r.see[p] < 0 && !r.known[p] && !keep.has(p)) (N[p].some(q => r.see[q] >= 0) ? edge : rest).push(p); const spot = edge.length ? edge[Math.floor(any() * edge.length)] : rest[Math.floor(any() * rest.length)]; if (spot === undefined) { map = lay(w, h, mines, first, any); continue; }
      // 막힌 곳 둘레를 다시 섞는다. 지뢰 수는 그대로다
      const zone = [spot, ...N[spot]].filter(p => r.see[p] < 0 && !keep.has(p)), far = rest.length > 4 ? rest : edge, some = [...new Set([...zone, ...Array.from({ length: zone.length }, () => far[Math.floor(any() * far.length)])])], n = some.reduce((a, p) => a + map[p], 0); map = Uint8Array.from(map); for (const p of some) map[p] = 0; for (let i = 0; i < n; i++) { const k = i + Math.floor(any() * (some.length - i)); [some[i], some[k]] = [some[k], some[i]]; map[some[i]] = 1; }
    }
  }
  const api = { around, count, open, lay, solve, walk, make }; if (typeof module !== 'undefined') module.exports = api; else root.Mines = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data: d }) => root.postMessage({ id: d.id, ...(d.see ? { r: solve(d.see, d.w, d.h, d.mines) } : make(d.w, d.h, d.mines, d.first, d)) });
})(typeof self !== 'undefined' ? self : globalThis);
