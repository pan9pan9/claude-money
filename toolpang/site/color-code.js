// 색상코드 셈: 코드 읽고 쓰기, 사진의 주된 색, 밝기 단계, 어울리는 색, 읽히는지. 화면은 color-code-ui.js, 이름 자료는 color-names.js
(root => {
  const C = root.Color || require('./color.js');
  const { hex, rgb, contrast } = C, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), turn = h => ((h % 360) + 360) % 360;

  // ---- 색 바꾸기. r g b는 0~255, 나머지는 h 0~360, 비율은 0~1 ----
  function toHsv([r, g, b]) { const x = Math.max(r, g, b), d = x - Math.min(r, g, b), h = !d ? 0 : x === r ? (g - b) / d : x === g ? 2 + (b - r) / d : 4 + (r - g) / d; return [turn(h * 60), x ? d / x : 0, x / 255]; }
  const byte = v => Math.round(clamp(v, 0, 1) * 255);
  function fromHsv([h, s, v]) { const f = n => { const k = (n + turn(h) / 60) % 6; return byte(v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); }; return [f(5), f(3), f(1)]; }
  function toHsl(c) { const [h, s, v] = toHsv(c), l = v * (1 - s / 2); return [h, l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l), l]; }
  function fromHsl([h, s, l]) { const v = l + s * Math.min(l, 1 - l); return fromHsv([h, v ? 2 * (1 - l / v) : 0, v]); }
  function toCmyk(c) { const k = 1 - Math.max(...c) / 255; return [...c.map(v => k === 1 ? 0 : (1 - v / 255 - k) / (1 - k)), k]; }
  const fromCmyk = ([c, m, y, k]) => [c, m, y].map(v => byte((1 - v) * (1 - k)));
  // OKLab(Björn Ottosson). 밝기가 같으면 눈에도 비슷한 밝기로 보인다
  const linear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gamma = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
  function linLab([r, g, b]) {
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  }
  function labLin([L, a, b]) {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  }
  const lab = c => linLab(c.map(linear));
  function toLch(c) { const [L, a, b] = lab(c), k = Math.hypot(a, b); return k < .0005 ? [L, 0, 0] : [L, k, turn(Math.atan2(b, a) * 180 / Math.PI)]; }
  const polar = ([L, k, h]) => [L, k * Math.cos(h * Math.PI / 180), k * Math.sin(h * Math.PI / 180)];
  // 화면에 없는 색이면 밝기와 색깔은 두고 진하기만 줄여서 맞춘다
  function fit([L, a, b]) {
    const at = t => labLin([clamp(L, 0, 1), a * t, b * t]), ok = v => v.every(n => n > -.0005 && n < 1.0005); let t = 1;
    if (!ok(at(1))) { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (ok(at(t))) lo = t; else hi = t; } t = lo; }
    return hex(...at(t).map(v => byte(gamma(clamp(v, 0, 1)))));
  }
  const fromLch = c => fit(polar(c)), gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

  // ---- 코드 쓰기. 되읽었을 때 같은 색이 되는 가장 짧은 숫자로 쓴다 ----
  const cut = (v, d) => String(Number(v.toFixed(d)));
  const WRITE = {
    hex: c => hex(...c).toUpperCase(),
    rgb: c => c.join(', '),
    hsl: (c, d) => { const [h, s, l] = toHsl(c); return `${cut(h, d) % 360}, ${cut(s * 100, d)}%, ${cut(l * 100, d)}%`; },
    hsv: (c, d) => { const [h, s, v] = toHsv(c); return `${cut(h, d) % 360}, ${cut(s * 100, d)}%, ${cut(v * 100, d)}%`; },
    cmyk: c => toCmyk(c).map(v => cut(v * 100, 0)).join(', '),
    oklch: (c, d) => { const [L, k, h] = toLch(c); return `${cut(L * 100, d + 1)}% ${cut(k, d + 3)} ${cut(h, d + 1) % 360}`; }
  };
  const KINDS = Object.keys(WRITE);
  // css면 rgb(…)처럼 이름과 괄호까지. HSV와 CMYK는 CSS에 없어서 그대로 둔다
  function write(kind, h, css = false) { const c = rgb(h), wrap = t => css && ['rgb', 'hsl', 'oklch'].includes(kind) ? `${kind}(${t})` : t; for (let d = 0; d < 3; d++) { const t = WRITE[kind](c, d); if (d === 2 || kind === 'cmyk' || read(t, kind) === h) return wrap(t); } }

  // ---- 코드 읽기. '#1c2742', 'rgb(28 39 66)', '28,39,66', 'hsl(223, 40%, 18%)'. 못 읽으면 null ----
  function read(text, kind = '') {
    const t = String(text).trim().toLowerCase().replace(/;$/, ''), h = /^(?:#|0x)?([0-9a-f]{3,8})$/.exec(t);
    if (h && (t[0] === '#' || kind === 'hex' || !kind) && [3, 4, 6, 8].includes(h[1].length)) return C.parse(h[1].length < 6 ? h[1].slice(0, 3) : h[1].slice(0, 6));
    const m = /^(rgb|hsl|hsv|hsb|cmyk|oklch)a?\b/.exec(t); if (m) kind = m[1] === 'hsb' ? 'hsv' : m[1];
    const body = m ? t.slice(m[0].length) : t; if (/[^\d.,%\s()/°-]/.test(body.replace(/deg/g, ''))) return null;
    const list = [...body.split('/')[0].matchAll(/(-?\d*\.?\d+)(%?)/g)].map(x => ({ n: Number(x[1]), p: x[2] === '%' })), v = list.map(x => x.n);
    kind = kind || 'rgb'; if (kind === 'hex') kind = 'rgb'; if (m && kind !== 'cmyk' && v.length === 4) { list.pop(); v.pop(); } if (v.length !== (kind === 'cmyk' ? 4 : 3)) return null;
    const inside = (a, b, l) => l.every(n => n >= a && n <= b);
    if (kind === 'rgb') { const c = list.map(x => x.p ? x.n * 2.55 : x.n); return inside(0, 255, c) ? hex(...c.map(Math.round)) : null; }
    if (kind === 'cmyk') return inside(0, 100, v) ? hex(...fromCmyk(v.map(n => n / 100))) : null;
    if (kind === 'oklch') { const L = list[0].p || v[0] > 1 ? v[0] / 100 : v[0], k = list[1].p ? v[1] / 250 : v[1]; return inside(0, 1, [L]) && inside(0, .5, [k]) ? fromLch([L, k, v[2]]) : null; }
    return inside(0, 100, v.slice(1)) ? hex(...(kind === 'hsl' ? fromHsl : fromHsv)([v[0], v[1] / 100, v[2] / 100])) : null;
  }

  // ---- 사진의 주된 색. d는 RGBA 줄. 비슷한 색을 묶고, 묶음에서 가장 흔한 진짜 색을 대표로 쓴다 ----
  function main(d, n = 6) {
    const box = new Map(), same = new Map(); let all = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; all++; const id = d[i] << 16 | d[i + 1] << 8 | d[i + 2], k = d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3, b = box.get(k) || [0, 0, 0, 0]; b[0]++; for (let j = 0; j < 3; j++) b[j + 1] += d[i + j]; box.set(k, b); same.set(id, (same.get(id) || 0) + 1); }
    if (!all) return [];
    const pts = [...box.values()].map(b => { const c = b.slice(1).map(v => v / b[0]); return { n: b[0], c, at: lab(c), to: 0 }; }).sort((a, b) => b.n - a.n);
    // 가장 많은 색에서 시작해, 많으면서도 이미 고른 색과 먼 색을 차례로 더한다
    const mid = [pts[0].at]; while (mid.length < Math.min(pts.length, n + 6)) { let best = null, top = 0; for (const p of pts) { const s = Math.sqrt(p.n) * Math.min(...mid.map(m => gap(m, p.at))) ** 1.5; if (s > top) { top = s; best = p; } } if (!best) break; mid.push(best.at); }
    for (let r = 0; r < 8; r++) { const sum = mid.map(() => [0, 0, 0, 0]); for (const p of pts) { let low = 9; mid.forEach((m, i) => { const g = gap(m, p.at); if (g < low) { low = g; p.to = i; } }); const s = sum[p.to]; s[0] += p.n; p.at.forEach((v, j) => { s[j + 1] += v * p.n; }); } sum.forEach((s, i) => { if (s[0]) mid[i] = s.slice(1).map(v => v / s[0]); }); }
    let sets = mid.map((m, i) => { const l = pts.filter(p => p.to === i), k = l.reduce((a, p) => a + p.n, 0); return { at: m, n: k, c: [0, 1, 2].map(j => l.reduce((a, p) => a + p.c[j] * p.n, 0) / (k || 1)), top: null }; }).filter(s => s.n);
    // 눈으로 구별하기 어려운 묶음은 합친다
    for (let again = true; again;) { again = false; for (let i = 0; i < sets.length && !again; i++) for (let j = i + 1; j < sets.length; j++) if (gap(sets[i].at, sets[j].at) < .06) { const a = sets[i], b = sets[j], k = a.n + b.n, mix = key => a[key].map((v, q) => (v * a.n + b[key][q] * b.n) / k); sets[i] = { at: mix('at'), c: mix('c'), n: k, top: null }; sets.splice(j, 1); again = true; break; } }
    for (const [id, k] of [...same].sort((a, b) => b[1] - a[1]).slice(0, 400)) { const c = [id >> 16, id >> 8 & 255, id & 255], at = lab(c), s = sets.reduce((a, b) => gap(a.at, at) <= gap(b.at, at) ? a : b); if (!s.top) s.top = [c, k]; }
    return sets.filter(s => s.n / all >= .003).sort((a, b) => b.n - a.n).slice(0, n).map(s => ({ hex: hex(...(s.top && s.top[1] >= s.n * .15 ? s.top[0] : s.c.map(Math.round))), share: s.n / all }));
  }

  // 밝은 것에서 어두운 것까지 열두 단계. 가장 가까운 칸에는 고른 색을 그대로 놓는다
  const STEPS = [.975, .94, .89, .83, .76, .69, .62, .54, .46, .38, .3, .21];
  function ramp(h) {
    const [L, k, hue] = toLch(rgb(h)), at = STEPS.reduce((a, v, i) => Math.abs(v - L) < Math.abs(STEPS[a] - L) ? i : a, 0);
    return STEPS.map((v, i) => i === at ? h : fromLch([v, k * (v > L ? 1 - .6 * (v - L) / (1 - L) : 1 - .35 * (L - v) / L), hue]));
  }
  // 색상환에서 같은 밝기로 돌린 색. 색감이 없는 회색은 돌릴 수 없어 빈 목록
  const TURNS = [['비슷한 색', [-30, 0, 30]], ['반대색', [0, 180]], ['세 갈래로 나눈 색', [0, 120, 240]]];
  function match(h) { const [L, k, hue] = toLch(rgb(h)); return k < .02 ? [] : TURNS.map(([name, l]) => ({ name, list: l.map(t => t ? fromLch([L, k, turn(hue + t)]) : h) })); }
  // 바탕에서 goal만큼 읽히도록 글자색의 밝기만 가장 조금 바꾼 색. 이미 읽히면 그대로
  function readable(ink, back, goal = 4.5) {
    if (contrast(ink, back) >= goal) return ink; const [L, k, h] = toLch(rgb(ink));
    for (let d = .005; d <= 1; d += .005) for (const v of [L - d, L + d]) if (v >= 0 && v <= 1) { const c = fromLch([v, k, h]); if (contrast(c, back) >= goal) return c; }
    return null;
  }

  // ---- 이름 ----
  const names = () => root.ColorNames || require('./color-names.js'); let book;
  // 모든 이름을 한 모양으로: { name, more(영어나 먼셀), find(찾는 말), hex, from }
  const flat = t => t.toLowerCase().replace(/[\s()]/g, '');
  function all() {
    if (book) return book; const N = names(); book = [];
    for (const [name, m, h] of N.ks) book.push({ name, more: '먼셀 ' + m, find: flat(name), also: [flat(name), flat(name.replace(/\(.*\)/, ''))], hex: h, from: 'ks' });
    for (const [en, ko, h] of [...N.web, ...N.etc]) book.push({ name: ko.split('(')[0], more: en, find: flat(en + ko), also: [en, ...ko.split(/[()]/).filter(Boolean).map(flat)], hex: h, from: 'web' });
    book.forEach(b => { b.at = lab(rgb(b.hex)); b.group = /갈|브라운/.test(b.name) ? 'brown' : family(b.hex); }); return book;
  }
  // 많이 찾는 색: 웹 이름은 영어로, 표준색은 우리말로 적었다
  const OFTEN = 'red orange yellow greenyellow green teal skyblue blue navy purple pink brown burgundy coral 살구색 beige ivory palegreen olive 카키색 lavender 자주 gold silver white gray charcoal black'.split(' ');
  // 가장 가까운 이름. 꼭 맞으면 어느 이름이든, 비슷할 뿐이면 우리에게 익숙한 이름만 쓴다
  function near(h) { const at = lab(rgb(h)); let best = null, low = 9; for (const b of all()) { if (b.hex !== h && b.from === 'web' && !OFTEN.includes(b.more)) continue; const g = b.hex === h ? -1 : gap(b.at, at); if (g < low) { low = g; best = b; } } return { ...best, same: best.hex === h }; }
  // 이름 앞부분이 맞는 것부터. '남색'을 찾으면 '남'으로 시작하는 말이 아니라 '남색'이 든 이름이 나온다
  // 이름 하나를 정확히 적었을 때의 색. '남색', '네이비', 'navy'
  const named = q => { const w = flat(q); return w ? all().find(b => b.also.includes(w))?.hex || null : null; };
  function find(q) { const w = flat(q); if (!w) return []; const s = b => b.name === q.trim() ? 0 : flat(b.name).startsWith(w) || b.find.startsWith(w) ? 1 : 2; return all().filter(b => b.find.includes(w)).sort((a, b) => s(a) - s(b)); }
  const GROUPS = { red: '빨강·분홍', brown: '주황·갈색', yellow: '노랑·베이지', green: '초록·연두', sky: '청록·하늘', blue: '파랑·남색', purple: '보라·자주', gray: '흰색·회색·검정' };
  function family(h) {
    const [L, k, a] = toLch(rgb(h)); if (k < .022 || L > .965 && k < .03 || L < .2 && k < .04 || L < .5 && k < .045 && a > 168 && a < 285) return 'gray';
    if (a < 35 || a >= 345) return 'red'; if (a < 78) return a >= 68 && L > .85 ? 'yellow' : 'brown'; if (a < 112) return L >= .6 ? 'yellow' : a > 100 ? 'green' : 'brown'; if (a < 168) return 'green'; if (a < 238) return 'sky'; if (a < 285) return 'blue'; return 'purple';
  }

  const api = { toHsv, fromHsv, toHsl, fromHsl, toCmyk, fromCmyk, toLch, fromLch, linLab, lab, fit, gap, KINDS, write, read, main, ramp, match, readable, contrast, all, near, find, named, OFTEN, GROUPS, family, hex, rgb };
  root.ColorCode = api; if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
