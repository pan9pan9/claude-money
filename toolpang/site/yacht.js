// 요트다이스의 점수와 컴퓨터 상대. 화면은 yacht-ui.js. 쪽과 검사가 함께 쓴다
// 주사위 다섯 개를 한 차례에 세 번까지 굴리고, 열두 칸 가운데 하나에 적는다
(root => {
  const KEYS = ['1', '2', '3', '4', '5', '6', 'choice', 'four', 'full', 'small', 'large', 'yacht'], NAME = { 1: '에이스', 2: '듀스', 3: '트레이', 4: '포', 5: '파이브', 6: '식스', choice: '초이스', four: '포커', full: '풀하우스', small: '스몰 스트레이트', large: '라지 스트레이트', yacht: '요트' };
  const BONUS = 35, NEED = 63, sum = d => d.reduce((a, v) => a + v, 0);
  function score(k, d) {
    const n = [0, 0, 0, 0, 0, 0, 0]; for (const v of d) n[v]++; const top = Math.max(...n), run = s => s.some(l => l.every(v => n[v]));
    if (k >= '1' && k <= '6') return n[k] * k; if (k === 'choice') return sum(d); if (k === 'four') return top > 3 ? sum(d) : 0; if (k === 'full') return top === 5 || top === 3 && n.includes(2) ? sum(d) : 0;
    if (k === 'small') return run([[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]]) ? 15 : 0; if (k === 'large') return run([[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]]) ? 30 : 0; return top === 5 ? 50 : 0;
  }
  // 적은 칸들의 합. card는 { 칸: 점수 }
  function total(card) { const up = KEYS.slice(0, 6).reduce((a, k) => a + (card[k] ?? 0), 0), low = KEYS.slice(6).reduce((a, k) => a + (card[k] ?? 0), 0), bonus = up >= NEED ? BONUS : 0; return { up, low, bonus, all: up + low + bonus }; }

  // ---- 컴퓨터 상대 ----
  // 다섯 개를 크기 순으로 늘어놓은 252가지와, 몇 개를 굴렸을 때 나올 가짓수
  const id = d => d.reduce((a, v) => a * 7 + v, 0), sorted = d => [...d].sort((a, b) => a - b);
  const ROLLS = []; for (let n = 0; n <= 5; n++) { const m = new Map(), go = (l, k) => { if (l.length === n) { const s = sorted(l), i = id(s); m.set(i, [s, (m.get(i)?.[1] || 0) + 1]); return; } for (let v = 1; v < 7; v++) go([...l, v], k); }; go([], 0); ROLLS[n] = [...m.values()].map(([s, c]) => [s, c / 6 ** n]); }
  let NEXT; // 남긴 주사위마다, 나머지를 굴렸을 때 나오는 다섯 개와 가능성
  function table() { if (NEXT) return NEXT; NEXT = new Map(); for (let n = 0; n <= 5; n++) for (const [kept] of ROLLS[n]) { const m = new Map(); for (const [r, p] of ROLLS[5 - n]) { const i = id(sorted([...kept, ...r])); m.set(i, (m.get(i) || 0) + p); } NEXT.set(id(kept) + '/' + n, [...m]); } return NEXT; }
  // 남길 수 있는 묶음들(겹치는 것은 하나로)
  function holds(d) { const m = new Map(); for (let k = 0; k < 32; k++) { const l = d.filter((_, i) => k >> i & 1); m.set(id(l) + '/' + l.length, l); } return m; }
  // 칸을 아껴 두는 값. 그 칸에서 보통 얻는 점수다. 이보다 많이 얻을수록 지금 적는 것이 좋다
  const USUAL = { 1: 2.1, 2: 4.6, 3: 9.6, 4: 8.9, 5: 13.6, 6: 19.2, choice: 22.7, four: 12.3, full: 16.8, small: 7.4, large: 13.4, yacht: 7.2 };
  // 이 다섯 개를 k칸에 적을 때의 값. 위쪽 여섯 칸은 보너스에 가까워지는 만큼 더한다
  function worth(card, k, d, smart) { const s = score(k, d); let v = s - (smart ? USUAL[k] : 0); if (smart && k <= '6' && total(card).up < NEED) v += (s - 3 * k) * .45; return v; }
  function best(card, d, smart = true) { let top = -Infinity, pick = ''; for (const k of KEYS) if (card[k] === undefined) { const v = worth(card, k, d, smart); if (v > top) { top = v; pick = k; } } return [pick, top]; }
  // 컴퓨터의 한 걸음. left는 더 굴릴 수 있는 횟수. { hold: 남길 자리들 } 또는 { put: 칸 }
  function think(card, dice, left, { level = 'hard', any = Math.random } = {}) {
    const smart = level === 'hard' || level === 'normal' && any() > .4, [put, now] = best(card, dice, smart); if (!left || level === 'easy' && any() < .25) return { put };
    const T = table(), last = new Map(), mid = new Map(), value = i => { let v = last.get(i); if (v === undefined) { const d = []; for (let x = i; x; x = x / 7 | 0) d.unshift(x % 7); last.set(i, v = best(card, d, smart)[1]); } return v; };
    const mean = (key, f) => T.get(key).reduce((a, [i, p]) => a + p * f(i), 0), deep = level === 'hard' && left > 1;
    const second = i => { let v = mid.get(i); if (v === undefined) { const d = []; for (let x = i; x; x = x / 7 | 0) d.unshift(x % 7); v = -Infinity; for (const k of holds(d).keys()) { let w = cache.get(k); if (w === undefined) cache.set(k, w = mean(k, value)); if (w > v) v = w; } mid.set(i, v); } return v; }, cache = new Map();
    let top = now, keep = null; for (const [k, l] of holds(sorted(dice))) { if (l.length === 5) continue; const v = mean(k, deep ? second : value); if (v > top + 1e-9) { top = v; keep = l; } } if (!keep) return { put };
    const rest = [...keep], hold = []; dice.forEach((v, i) => { const k = rest.indexOf(v); if (k >= 0) { rest.splice(k, 1); hold.push(i); } }); return { hold };
  }
  const api = { KEYS, NAME, BONUS, NEED, score, total, think, best }; if (typeof module !== 'undefined') module.exports = api; else root.Yacht = api;
})(typeof self !== 'undefined' ? self : globalThis);
