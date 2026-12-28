// 2048의 규칙과 추천. 화면은 merge-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 판은 n×n을 한 줄로 편 것. 0 빈칸, 1은 2, 2는 4, 11은 2048
(root => {
  const DIR = ['left', 'up', 'right', 'down'];
  // 방향 d로 밀 때 한 줄씩 훑을 칸들. 앞이 먼저 닿는 쪽이다
  const LINES = {}; function lines(n, d) { return LINES[n + '/' + d] ||= Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, k) => [i * n + k, k * n + i, i * n + n - 1 - k, (n - 1 - k) * n + i][d])); }
  // 민다. go는 [떠난 칸, 닿은 칸, 합쳐졌나], gain은 얻은 점수. 아무것도 안 움직이면 null
  function move(b, n, d) {
    const to = new Array(n * n).fill(0), go = []; let gain = 0, moved = false;
    for (const l of lines(n, d)) { let k = 0, free = false; for (const p of l) { const v = b[p]; if (!v) continue; if (free && to[l[k - 1]] === v) { to[l[k - 1]] = v + 1; gain += 2 ** (v + 1); go.push([p, l[k - 1], true]); free = false; moved = true; continue; } to[l[k]] = v; go.push([p, l[k], false]); if (l[k] !== p) moved = true; k++; free = true; } }
    return moved ? { b: to, go, gain } : null;
  }
  // 빈칸 하나에 2(열에 아홉)나 4를 놓는다
  function drop(b, any = Math.random) { const free = b.flatMap((v, i) => v ? [] : [i]); if (!free.length) return -1; const p = free[Math.floor(any() * free.length)]; b[p] = any() < .9 ? 1 : 2; return p; }
  const start = (n, any = Math.random) => { const b = new Array(n * n).fill(0); drop(b, any); drop(b, any); return b; };
  const over = (b, n) => [0, 1, 2, 3].every(d => !move(b, n, d));

  // ---- 추천: 몇 수 앞을 보고 좋은 방향을 고른다 ----
  const STOP = Symbol('시간 끝');
  // 판의 값. 빈칸이 많고, 큰 수가 한쪽 끝에서 줄지어 내려가고, 이웃한 수가 비슷할수록 좋다
  function worth(b, n) {
    let s = 0; for (const d of [0, 1]) for (const l of lines(n, d)) {
      let free = 0, pairs = 0, up = 0, down = 0, sum = 0, last = 0, run = 0; for (let k = 0; k < n; k++) { const v = b[l[k]]; sum += v ** 3.5; if (!v) free++; else { if (v === last) run++; else { if (run) pairs += 1 + run; run = 0; } last = v; } if (k) { const u = b[l[k - 1]]; if (u > v) down += u ** 4 - v ** 4; else up += v ** 4 - u ** 4; } }
      if (run) pairs += 1 + run; s += 200000 + 270 * free + 700 * pairs - 47 * Math.min(up, down) - 11 * sum;
    } return s;
  }
  function think(b, n, { time = 120, deep = 6 } = {}) {
    const end = Date.now() + time; let memo, seen = 0, best = -1;
    const mine = (b, k) => { let top = 0; for (let d = 0; d < 4; d++) { const m = move(b, n, d); if (m) top = Math.max(top, luck(m.b, k - 1)); } return top; };
    // 새 수가 어디에 나올지는 고르게 본다. 빈칸이 많으면 몇 칸만, 2만 본다
    const luck = (b, k) => {
      if ((++seen & 255) === 0 && Date.now() > end) throw STOP; if (k <= 0) return worth(b, n); const key = b.join() + '/' + k, was = memo.get(key); if (was !== undefined) return was;
      const free = b.flatMap((v, i) => v ? [] : [i]), some = free.length > 8 ? free.filter((_, i) => i % Math.ceil(free.length / 8) === 0) : free; let s = 0;
      const four = free.length < 6; for (const p of some) { b[p] = 1; const two = mine(b, k); if (four) { b[p] = 2; s += .9 * two + .1 * mine(b, k); } else s += two; b[p] = 0; }
      const v = s / some.length; memo.set(key, v); return v;
    };
    try { for (let k = 1; k <= deep; k++) { memo = new Map(); let top = -Infinity, pick = -1; for (let d = 0; d < 4; d++) { const m = move(b, n, d); if (!m) continue; const v = luck(m.b, k - 1); if (v > top) { top = v; pick = d; } } best = pick; if (best < 0) break; } } catch (e) { if (e !== STOP) throw e; }
    return best;
  }
  const api = { DIR, move, drop, start, over, think, worth }; if (typeof module !== 'undefined') module.exports = api; else root.Merge = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data }) => root.postMessage({ id: data.id, d: think(data.b, data.n, data) });
})(typeof self !== 'undefined' ? self : globalThis);
