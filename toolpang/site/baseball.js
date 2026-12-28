// 숫자야구의 규칙과 컴퓨터 상대. 화면은 baseball-ui.js. 쪽과 검사가 함께 쓴다
// 수는 서로 다른 숫자로 된 글자('407'). 자리까지 맞으면 스트라이크, 숫자만 맞으면 볼
(root => {
  const all = {}, good = (s, len) => typeof s === 'string' && s.length === len && /^\d+$/.test(s) && new Set(s).size === len;
  // 나올 수 있는 모든 수. 세 자리 720개, 네 자리 5040개. 맨 앞에 0도 온다
  function every(len) { if (all[len]) return all[len]; let l = ['']; for (let i = 0; i < len; i++) l = l.flatMap(s => [...'0123456789'].filter(c => !s.includes(c)).map(c => s + c)); return all[len] = l; }
  function judge(secret, guess) { let s = 0, b = 0; for (let i = 0; i < guess.length; i++) if (guess[i] === secret[i]) s++; else if (secret.includes(guess[i])) b++; return [s, b]; }
  const say = ([s, b]) => !s && !b ? '아웃' : `${s ? `${s}스트라이크` : ''}${s && b ? ' ' : ''}${b ? `${b}볼` : ''}`;
  // 지금까지 들은 답에 모두 맞는 수. list는 [부른 수, [스트라이크, 볼]]
  const left = (list, len) => every(len).filter(x => list.every(([g, [s, b]]) => { const r = judge(x, g); return r[0] === s && r[1] === b; }));
  const pick = (l, any) => l[Math.floor(any() * l.length)], make = (len, any = Math.random) => pick(every(len), any);
  // 다음에 부를 수. 쉬움은 들은 답을 자주 잊고, 보통은 가끔 잊고, 어려움은 다 기억하면서 답을 들었을 때 가장 많이 줄어드는 수
  function think(list, len, { level = 'normal', any = Math.random } = {}) {
    const l = left(level === 'hard' ? list : list.filter(() => any() < (level === 'easy' ? .7 : .88)), len), told = new Set(list.map(x => x[0])), rest = l.filter(x => !told.has(x)); if (!rest.length) return make(len, any); if (level !== 'hard' || !list.length || rest.length < 3) return pick(rest, any);
    const some = (a, n) => a.length <= n ? a : Array.from({ length: n }, () => pick(a, any)), base = some(rest, 400), from = [...some(rest, 90), ...some(every(len), 90)]; let best = rest[0], low = Infinity; from.forEach(g => { const n = {}; for (const x of base) { const [s, b] = judge(x, g), k = s * 5 + b; n[k] = (n[k] || 0) + 1; } let v = 0; for (const k in n) v += n[k] * n[k]; if (rest.includes(g)) v -= .5; if (v < low) { low = v; best = g; } }); return best;
  }
  const api = { every, good, judge, say, left, make, think }; if (typeof module !== 'undefined') module.exports = api; else root.Baseball = api;
})(typeof self !== 'undefined' ? self : globalThis);
