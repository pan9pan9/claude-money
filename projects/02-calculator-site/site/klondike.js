// 솔리테어(클론다이크)의 규칙과 풀이. 화면은 klondike-ui.js. 쪽, 일꾼(Worker), 검사가 이 파일 하나를 쓴다
// 카드는 0~51: 무늬 = c/13(0 스페이드, 1 하트, 2 클로버, 3 다이아), 숫자 = c%13(0이 A, 12가 K)
// 자리는 0 넘긴 카드, 1~7 아래 일곱 줄, 8~11 위에 모으는 곳(무늬마다 하나). 수는 0이면 넘기기, 아니면 1 + 떠난 자리 + 닿은 자리*12 + 장수*144
(root => {
  const suit = c => c / 13 | 0, rank = c => c % 13, red = c => (c / 13 | 0) & 1, code = (a, b, n = 1) => 1 + a + b * 12 + n * 144, part = m => [(m - 1) % 12, (m - 1) / 12 % 12 | 0, (m - 1) / 144 | 0];
  function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // 씨앗이 같으면 같은 판. deck은 남은 카드(뒤에서부터 넘긴다), waste는 넘긴 카드, down/up은 줄마다 엎은 것과 펼친 것
  function deal(seed) { const any = dice(seed), l = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i; i--) { const k = Math.floor(any() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } const down = [], up = []; for (let i = 0; i < 7; i++) { down.push(l.splice(0, i)); up.push(l.splice(0, 1)); } return { deck: l, waste: [], found: [0, 0, 0, 0], down, up }; }
  const copy = g => ({ deck: [...g.deck], waste: [...g.waste], found: [...g.found], down: g.down.map(l => [...l]), up: g.up.map(l => [...l]) });
  // 옮길 카드들. 없으면 null
  function lift(g, a, n) { if (a === 0) return n === 1 && g.waste.length ? [g.waste.at(-1)] : null; if (a > 7) { const k = a - 8; return n === 1 && g.found[k] ? [k * 13 + g.found[k] - 1] : null; } const l = g.up[a - 1]; return n > 0 && l.length >= n ? l.slice(-n) : null; }
  function fits(g, c, b, n = 1) { if (b > 7) return n === 1 && suit(c) === b - 8 && g.found[b - 8] === rank(c); if (b < 1) return false; const l = g.up[b - 1]; if (!l.length) return rank(c) === 12 && !g.down[b - 1].length; const t = l.at(-1); return red(t) !== red(c) && rank(t) === rank(c) + 1; }
  const can = (g, m) => { if (!m) return g.deck.length + g.waste.length > 0; const [a, b, n] = part(m), l = a === b || a > 7 && b > 7 ? null : lift(g, a, n); return !!l && fits(g, l[0], b, n); };
  // 둔다. 안 되는 수면 false. 줄의 펼친 카드가 다 나가면 엎은 카드를 뒤집는다
  function play(g, m, draw) {
    if (!can(g, m)) return false; if (!m) { if (!g.deck.length) { g.deck = g.waste.reverse(); g.waste = []; } else for (let i = 0; i < draw && g.deck.length; i++) g.waste.push(g.deck.pop()); return true; }
    const [a, b, n] = part(m), l = lift(g, a, n); if (a === 0) g.waste.pop(); else if (a > 7) g.found[a - 8]--; else { g.up[a - 1].splice(-n); if (!g.up[a - 1].length && g.down[a - 1].length) g.up[a - 1].push(g.down[a - 1].pop()); } if (b > 7) g.found[b - 8]++; else g.up[b - 1].push(...l); return true;
  }
  const won = g => g.found.every(n => n === 13), hidden = g => g.down.reduce((a, l) => a + l.length, 0);
  function replay(seed, moves, draw) { const g = deal(seed); for (const m of moves) if (!play(g, m, draw)) return null; return g; }
  // 옮길 수 있는 곳을 좋은 차례로. 위로 올리기, 카드가 있는 줄, 빈 줄
  function spots(g, a, n) { const l = lift(g, a, n); if (!l) return []; const to = []; if (a < 8) for (let b = 8; b < 12; b++) if (n === 1 && fits(g, l[0], b)) to.push(b); for (const empty of [false, true]) for (let b = 1; b < 8; b++) if (b !== a && !g.up[b - 1].length === empty && fits(g, l[0], b, n)) to.push(b); return to; }
  // 화면에서 할 수 있는 뜻있는 수들. 넘기기는 빼고
  function moves(g) { const l = []; for (let a = 0; a < 8; a++) { const most = a ? g.up[a - 1].length : 1; for (let n = 1; n <= most; n++) for (const b of spots(g, a, n)) { if (a && b < 8 && !g.up[b - 1].length && n === most && !g.down[a - 1].length) continue; l.push(code(a, b, n)); } } return l; }

  // ---- 풀이: 엎은 카드까지 다 보고 끝까지 가는 길을 찾는다 ----
  // 한 걸음은 [넘길 횟수, 수]. 넘기기는 몇 번이고 다시 할 수 있어서, 넘겨서 닿을 수 있는 카드를 한꺼번에 본다
  function reach(g, draw) { const all = [...g.waste, ...[...g.deck].reverse()], l = [], seen = new Set(), size = all.length; let k = g.waste.length, turns = 0; if (k) { l.push([0, all[k - 1]]); seen.add(k); } for (let lap = 0; lap < 2; lap++) { while (k < size) { k = Math.min(size, k + draw); turns++; if (seen.has(k)) continue; seen.add(k); l.push([turns, all[k - 1]]); } if (!size) break; k = 0; turns++; } return l; }
  const key = (g, draw) => { const all = [...g.waste, ...[...g.deck].reverse()], rows = g.up.map((l, i) => String.fromCharCode(...g.down[i].map(c => c + 48), 40, ...l.map(c => c + 48))).sort(); return String.fromCharCode(...all.map(c => c + 48), 41, draw > 1 ? g.waste.length + 48 : 41, ...g.found.map(n => n + 48)) + rows.join('/'); };
  function solve(from, draw, { time = 1200, max = 60000 } = {}) {
    const end = Date.now() + time, seen = new Set(), path = []; let nodes = 0, out = false;
    const steps = g => {
      const l = [], low = [Math.min(g.found[1], g.found[3]), Math.min(g.found[0], g.found[2])], talon = reach(g, draw);
      // 반대 색 두 무늬가 바로 아래까지 올라갔으면 올려도 손해가 없다. 그 수만 본다
      const free = c => rank(c) < 2 || rank(c) <= low[red(c)] + 1; for (let a = 1; a < 8; a++) { const c = g.up[a - 1].at(-1); if (c !== undefined && fits(g, c, 8 + suit(c)) && free(c)) return [[0, code(a, 8 + suit(c)), 0]]; } if (draw === 1) for (const [t, c] of talon) if (fits(g, c, 8 + suit(c)) && free(c)) return [[t, code(0, 8 + suit(c)), 0]];
      for (let a = 1; a < 8; a++) {
        const u = g.up[a - 1], d = g.down[a - 1].length; if (!u.length) continue; const c = u.at(-1); if (fits(g, c, 8 + suit(c))) l.push([0, code(a, 8 + suit(c)), u.length === 1 && d ? 90 + d : 55]);
        for (let n = 1; n <= u.length; n++) { const whole = n === u.length, head = u[u.length - n]; let empty = false; for (let b = 1; b < 8; b++) { if (b === a || !fits(g, head, b, n)) continue; if (!g.up[b - 1].length) { if (empty || whole && !d) continue; empty = true; } if (whole) l.push([0, code(a, b, n), d ? 80 + d : 20]); else { const next = u[u.length - n - 1]; if (fits(g, next, 8 + suit(next))) l.push([0, code(a, b, n), 45]); else if (n === 1 || rank(head) > 5) l.push([0, code(a, b, n), 2]); } } }
      }
      for (const [t, c] of talon) { if (fits(g, c, 8 + suit(c))) l.push([t, code(0, 8 + suit(c)), 60 - t * .1]); let empty = false; for (let b = 1; b < 8; b++) if (fits(g, c, b)) { if (!g.up[b - 1].length) { if (empty) continue; empty = true; } l.push([t, code(0, b), 40 - t * .1 + (rank(c) === 12 ? 5 : 0)]); } }
      for (let k = 0; k < 4; k++) if (g.found[k] > 2) for (let b = 1; b < 8; b++) { const c = k * 13 + g.found[k] - 1; if (g.up[b - 1].length && fits(g, c, b)) l.push([0, code(8 + k, b), 1]); }
      return l.sort((a, b) => b[2] - a[2]);
    };
    const go = (g, deep) => {
      if (won(g)) return true; if (++nodes > max || (nodes & 255) === 0 && Date.now() > end) { out = true; return false; } const k = key(g, draw); if (seen.has(k) || deep > 250) return false; seen.add(k);
      for (const [t, m] of steps(g)) { const x = copy(g); for (let i = 0; i < t; i++) play(x, 0, draw); play(x, m, draw); path.push([t, m]); if (go(x, deep + 1)) return true; path.pop(); if (out) return false; } return false;
    };
    const ok = go(copy(from), 0); solve.nodes = nodes; return ok ? path.flatMap(([t, m]) => [...new Array(t).fill(0), m]) : out ? null : false; // null은 시간 안에 모름, false는 길이 없음
  }
  // 풀 수 있는 판을 찾는다. 시간 안에 못 찾으면 fair가 false
  function find(draw, { any = Math.random, time = 4000 } = {}) { const end = Date.now() + time; let seed = 0, tries = 0; while (Date.now() < end) { seed = Math.floor(any() * 4294967296); tries++; if (solve(deal(seed), draw, { time: 700, max: 12000 })) return { seed, fair: true, tries }; } return { seed, fair: false, tries }; }
  const api = { suit, rank, red, code, part, deal, copy, lift, fits, can, play, won, hidden, replay, spots, moves, reach, solve, find }; if (typeof module !== 'undefined') module.exports = api; else root.Klondike = api;
  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof module === 'undefined') root.onmessage = ({ data: d }) => root.postMessage({ id: d.id, ...(d.g ? { way: solve(d.g, d.draw, d) } : find(d.draw, d)) });
})(typeof self !== 'undefined' ? self : globalThis);
