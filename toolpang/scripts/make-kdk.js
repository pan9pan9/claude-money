// KDK 방식 대진을 계산해 site/kdk.js에 넣을 표를 만든다. node scripts/make-kdk.js [인원]. PER=3을 앞에 붙이면 한 사람 3경기(4, 8, 12, 16, 20, 24명)
// 지키는 것: 경기 수, 같은 짝은 한 번만, 같은 상대는 두 번까지, 한 판에 한 번만. 줄이는 것: 같은 상대, 번호 합 차이(번호는 실력순), 오래 쉬는 사람
const PER = Number(process.env.PER) || 4, only = process.argv.slice(2).map(Number), range = n => Array.from({ length: n }, (_, i) => i);
let seed = Number(process.env.SEED) || 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, int = n => Math.floor(rnd() * n);
// 자리 배열 a: 4칸이 한 경기(앞 둘이 한 편). 한 판은 c경기
function cost(a, n, c) {
  let v = 0; const mate = new Uint8Array(n * n), foe = new Uint8Array(n * n), last = Array(n).fill(-1), streak = Array(n).fill(0), seen = new Int8Array(n).fill(-1);
  for (let m = 0; m < n * PER / 4; m++) {
    const [p, q, r, s] = a.slice(m * 4, m * 4 + 4), R = Math.floor(m / c);
    for (const x of [p, q, r, s]) {
      if (seen[x] === R) v += 5000; seen[x] = R;
      const gap = R - last[x] - 1; if (gap > 0) { v += (gap * 4 * c / n) ** 2 * 2; streak[x] = 0; } if (++streak[x] > 2 && n >= c * 4 + 2) v += 12 * (streak[x] - 2); last[x] = R;
    }
    for (const [x, y] of [[p, q], [r, s]]) if (mate[Math.min(x, y) * n + Math.max(x, y)]++) v += 3000;
    for (const x of [p, q]) for (const y of [r, s]) { const k = Math.min(x, y) * n + Math.max(x, y); if (foe[k] > 1) v += 3000; v += 6 * (2 * foe[k]++ + 1); }
    v += Math.abs(p + q - r - s) * 12 / n + (Math.abs(p + q - r - s) * 8 / n) ** 2 * .6;
  }
  const R = Math.ceil(n * PER / 4 / c); for (const x of last) v += ((R - 1 - x) * 4 * c / n) ** 2;
  return v;
}
function solve(n, c, fixed = 0, start = null, time = 2500) {
  let best = null, bv = Infinity; const until = Date.now() + time;
  while (Date.now() < until) {
    let a = start ? [...start] : []; if (!start) for (let k = 0; k < PER; k++) { const p = range(n); for (let i = n - 1; i > 0; i--) { const j = int(i + 1); [p[i], p[j]] = [p[j], p[i]]; } a.push(...p); }
    let v = cost(a, n, c);
    for (let T = 60, i = 0; i < 90000; i++, T *= .9999) {
      const x = fixed + int(n * PER - fixed), y = fixed + int(n * PER - fixed), b = a; if (b[x] === b[y]) continue;
      [b[x], b[y]] = [b[y], b[x]]; const w = cost(b, n, c); if (w <= v || rnd() < Math.exp((v - w) / T)) { v = w; if (v < bv) { bv = v; best = [...b]; } } else [b[x], b[y]] = [b[y], b[x]];
    }
  }
  return [best, bv];
}
// 8명은 글로 공개된 앞 세 경기(18:27, 36:45, 16:25)에 맞춘다
const HEAD = { '8-1': [1, 8, 2, 7, 3, 6, 4, 5, 1, 6, 2, 5], '8-2': [1, 8, 2, 7, 3, 6, 4, 5] };
for (const n of only.length ? only : PER === 3 ? [4, 8, 12, 16, 20, 24] : range(20).map(i => i + 5)) for (let c = 1; c <= Math.min(4, Math.floor(n / 4)); c++) {
  const head = (HEAD[`${n}-${c}`] || []).map(x => x - 1); let start = null;
  if (head.length) { const left = range(n).flatMap(x => Array(PER - head.filter(y => y === x).length).fill(x)); start = [...head, ...left]; }
  const [a, v] = solve(n, c, head.length, start, (n > 10 ? 9000 : 5000) * (Number(process.env.LONG) || 1));
  // 경기 안에서는 작은 번호를 앞에 적는다
  const out = range(n * PER / 4).map(m => { const s = [a.slice(m * 4, m * 4 + 2), a.slice(m * 4 + 2, m * 4 + 4)].map(p => p.sort((x, y) => x - y)); if (s[0][0] > s[1][0]) s.reverse(); return s.flat().map(x => (x + 1).toString(36)).join(''); });
  console.log(`'${n}-${c}${PER === 3 ? '-3' : ''}': '${out.join(' ')}', // ${v.toFixed(1)}`);
}
