// 공학용 계산기의 셈. 글을 직접 읽어(파서) 셈한다. 자바스크립트로 실행하는 함수는 쓰지 않는다
// 값은 되도록 정확한 꼴(n/d × √r × π^p, BigInt)로 들고 있다가 안 되면 소수(number)로 바꾼다. 그래서 0.1+0.2는 0.3이고 100!도 끝자리까지 맞다
(root => {
  class Bad extends Error { constructor(msg, at) { super(msg); this.at = at; } }
  const abs = a => a < 0n ? -a : a, gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; }, bits = a => abs(a).toString(16).length * 4;
  function Q(n, d = 1n, r = 1n, p = 0) { if (d < 0n) { n = -n; d = -d; } if (!n) return { n: 0n, d: 1n, r: 1n, p: 0 }; if (d !== 1n) { const g = gcd(n, d); if (g !== 1n) { n /= g; d /= g; } } const v = { n, d, r, p }; return bits(n) > 80000 || bits(d) > 80000 ? num(v) : v; }
  const I = n => Q(BigInt(n)), ZERO = I(0), ONE = I(1), PI = Q(1n, 1n, 1n, 1), isQ = v => typeof v === 'object', plain = v => isQ(v) && v.r === 1n && !v.p, whole = v => plain(v) && v.d === 1n;
  // n/d를 number로. 아주 큰 정수는 위쪽 자리만 남겨 나눈다
  function ratio(n, d) { const s = n < 0n ? -1 : 1; n = abs(n); const a = bits(n), b = bits(d); if (a < 1000 && b < 1000) return s * Number(n) / Number(d); const x = Math.max(0, a - 200), y = Math.max(0, b - 200); return s * (Number(n >> BigInt(x)) / Number(d >> BigInt(y))) * 2 ** (x - y); }
  function num(v) { if (!isQ(v)) return v; let x = ratio(v.n, v.d); if (v.r !== 1n) x *= Math.sqrt(Number(v.r)); if (v.p) x *= Math.PI; return x; }
  const real = (x, msg = '셈할 수 없는 값이에요') => { if (Number.isNaN(x)) throw new Bad(msg); if (!Number.isFinite(x)) throw new Bad('수가 너무 커요'); return x; };
  const neg = a => isQ(a) ? { ...a, n: -a.n } : -a;
  function add(a, b) { if (isQ(a) && isQ(b)) { if (!a.n) return b; if (!b.n) return a; if (a.r === b.r && a.p === b.p) return Q(a.n * b.d + b.n * a.d, a.d * b.d, a.r, a.p); } return real(num(a) + num(b)); }
  function mul(a, b) { if (isQ(a) && isQ(b)) { if (!a.n || !b.n) return ZERO; if (a.p + b.p < 2) { const g = gcd(a.r, b.r); return Q(a.n * b.n * g, a.d * b.d, a.r * b.r / (g * g), a.p + b.p); } } return real(num(a) * num(b)); }
  function div(a, b) { if (num(b) === 0) throw new Bad('0으로 나눌 수 없어요'); if (isQ(a) && isQ(b) && (!b.p || a.p)) return mul({ ...a, p: a.p - b.p }, Q(b.d, b.n * b.r, b.r)); if (isQ(a) && !a.n) return ZERO; return real(num(a) / num(b)); }
  // 정수의 k제곱근(내림)
  function iroot(n, k) { if (n < 2n) return n; const K = BigInt(k); let x = 1n << BigInt(Math.ceil(n.toString(2).length / k)); for (;;) { const y = ((K - 1n) * x + n / x ** (K - 1n)) / K; if (y >= x) return x; x = y; } }
  function sqrt(a) {
    if (num(a) < 0) throw new Bad('음수의 제곱근은 실수가 아니에요');
    if (plain(a)) { const m = a.n * a.d, s = iroot(m, 2); if (s * s === m) return Q(s, a.d); if (m < 10n ** 12n) { let k = Number(m), out = 1; for (let i = 2; i * i <= k; i++) while (k % (i * i) === 0) { k /= i * i; out *= i; } return Q(BigInt(out), a.d, BigInt(k)); } }
    return real(Math.sqrt(num(a)));
  }
  function nth(a, k) { // k제곱근. 홀수 번째는 음수도 된다
    if (k < 0) return div(ONE, nth(a, -k)); if (k === 2) return sqrt(a); const x = num(a); if (x < 0 && k % 2 === 0) throw new Bad('음수의 짝수 제곱근은 실수가 아니에요');
    if (plain(a) && k < 1000) { const s = a.n < 0n ? -1n : 1n, n = iroot(abs(a.n), k), d = iroot(a.d, k); if (n ** BigInt(k) === abs(a.n) && d ** BigInt(k) === a.d) return Q(s * n, d); }
    return real(k === 3 ? Math.cbrt(x) : Math.sign(x) * Math.abs(x) ** (1 / k));
  }
  function pow(a, b) {
    const x = num(a), y = num(b); if (x === 0) { if (y === 0) throw new Bad('0의 0제곱은 정할 수 없어요'); if (y < 0) throw new Bad('0으로 나눌 수 없어요'); return ZERO; }
    if (whole(b) && isQ(a) && abs(b.n) < 100000n) { const k = Number(b.n), m = Math.abs(k); if ((!a.p || m === 1) && Math.max(bits(a.n), bits(a.d), bits(a.r)) * m < 80000 * 4) { const K = BigInt(m), v = Q(a.n ** K * a.r ** (K / 2n), a.d ** K, m % 2 ? a.r : 1n, m === 1 ? a.p : 0); return k < 0 ? div(ONE, v) : v; } }
    if (plain(b) && b.d > 1n && b.d < 1000n && (plain(a) || x < 0)) { const r = nth(a, Number(b.d)); if (isQ(r) || x < 0) return pow(r, Q(b.n)); }
    if (x < 0 && !Number.isInteger(y)) throw new Bad('음수는 소수로 거듭제곱할 수 없어요'); return real(x ** y);
  }
  const int = (v, msg = '정수만 넣을 수 있어요') => { if (whole(v)) return v.n; const x = num(v); if (Number.isInteger(x) && Math.abs(x) < 1e15) return BigInt(x); throw new Bad(msg); };
  const down = (n, k) => { let v = 1n; for (let i = 0n; i < k; i++) v *= n - i; return v; };
  function fact(v) { const n = int(v, '팩토리얼은 0 이상의 정수만 돼요'); if (n < 0n) throw new Bad('팩토리얼은 0 이상의 정수만 돼요'); if (n > 5000n) throw new Bad('팩토리얼은 5000까지 셈할 수 있어요'); return { n: down(n, n), d: 1n, r: 1n, p: 0 }; }
  function pick(a, b, order) { let n = int(a, 'nPr, nCr은 0 이상의 정수만 돼요'), r = int(b, 'nPr, nCr은 0 이상의 정수만 돼요'); if (n < 0n || r < 0n) throw new Bad('nPr, nCr은 0 이상의 정수만 돼요'); if (r > n) return ZERO; if (!order && r * 2n > n) r = n - r; if (r > 5000n) throw new Bad('수가 너무 커요'); return Q(down(n, r) / (order ? 1n : down(r, r))); }
  const floor = v => { if (plain(v)) return Q(v.n >= 0n || v.n % v.d === 0n ? v.n / v.d : v.n / v.d - 1n); return whole(v) ? v : I(Math.floor(num(v))); };
  const mod = (a, b) => { if (num(b) === 0) throw new Bad('0으로 나눌 수 없어요'); return plain(a) && plain(b) ? add(a, neg(mul(b, floor(div(a, b))))) : real(num(a) - num(b) * Math.floor(num(a) / num(b))); };

  // 각도. 정확한 각은 도(분수)로 바꿔 30도와 45도의 배수를 정확한 값으로 준다
  const HALF = Q(1n, 2n), S2 = Q(1n, 2n, 2n), S3 = Q(1n, 2n, 3n), SIN = { 0: ZERO, 30: HALF, 45: S2, 60: S3, 90: ONE };
  const degrees = (v, unit) => unit === 'rad' ? isQ(v) && v.r === 1n && (v.p || !v.n) ? Q(v.n * 180n, v.d) : null : plain(v) ? unit === 'grad' ? Q(v.n * 9n, v.d * 10n) : v : null;
  const radian = (v, unit) => { const d = degrees(v, unit); return d ? num(mod(d, I(360))) * Math.PI / 180 : num(v) * (unit === 'rad' ? 1 : unit === 'grad' ? Math.PI / 200 : Math.PI / 180); };
  const table = d => { if (!whole(d)) return null; let a = Number(((d.n % 360n) + 360n) % 360n), s = 1; if (a >= 180) { a -= 180; s = -1; } if (a > 90) a = 180 - a; return SIN[a] ? s < 0 ? neg(SIN[a]) : SIN[a] : null; };
  const sin = (v, u) => { const d = degrees(v, u); return d && table(d) || Math.sin(radian(v, u)); }, cos = (v, u) => { const d = degrees(v, u), t = d && table(add(d, I(90))); return t || Math.cos(radian(v, u)); };
  const tan = (v, u) => { const c = cos(v, u), s = sin(v, u); if (num(c) === 0) throw new Bad('tan은 90도에서 값이 없어요'); return isQ(c) && isQ(s) ? div(s, c) : real(Math.tan(radian(v, u))); };
  const angle = (deg, u) => u === 'rad' ? Q(deg.n, deg.d * 180n, 1n, 1) : u === 'grad' ? Q(deg.n * 10n, deg.d * 9n) : deg, fromRad = (x, u) => u === 'rad' ? x : x * (u === 'grad' ? 200 : 180) / Math.PI;
  const same = (a, b) => isQ(a) && a.n === b.n && a.d === b.d && a.r === b.r && a.p === b.p;
  const asin = (v, u) => { const x = num(v); if (Math.abs(x) > 1) throw new Bad('sin⁻¹과 cos⁻¹은 -1부터 1까지만 돼요'); const m = x < 0 ? neg(v) : v; for (const d in SIN) if (same(m, SIN[d])) return angle(I(x < 0 ? -d : +d), u); return fromRad(Math.asin(x), u); };
  const acos = (v, u) => { const a = asin(v, 'deg'); return isQ(a) ? angle(add(I(90), neg(a)), u) : fromRad(Math.acos(num(v)), u); };
  const TAN = [[ZERO, 0], [Q(1n, 3n, 3n), 30], [ONE, 45], [Q(1n, 1n, 3n), 60]], atan = (v, u) => { const x = num(v), m = x < 0 ? neg(v) : v, t = TAN.find(([a]) => same(m, a)); return t ? angle(I(x < 0 ? -t[1] : t[1]), u) : fromRad(Math.atan(x), u); };
  function log(v, base) { const x = num(v), b = num(base); if (x <= 0) throw new Bad('로그는 0보다 큰 수만 돼요'); if (b <= 0 || b === 1) throw new Bad('로그의 밑은 0보다 크고 1이 아닌 수예요'); const big = whole(v) && bits(v.n) > 1000 ? bits(v.n) * Math.LN2 : 0, ln = big ? Math.log(Number(v.n >> BigInt(bits(v.n) - 200))) + (bits(v.n) - 200) * Math.LN2 : Math.log(x), r = b === 10 && !big ? Math.log10(x) : b === 2 && !big ? Math.log2(x) : ln / Math.log(b), k = Math.round(r); if (plain(v) && plain(base) && Math.abs(r - k) < 1e-9 && Math.abs(k) < 20000 && same(pow(base, I(k)), v)) return I(k); return real(r); }
  const ints = l => l.map(v => abs(int(v))), F1 = f => v => real(f(num(v)));
  // 이름: [인수 개수(최소, 최대), 셈, 그래프용 빠른 셈]
  const D = { deg: Math.PI / 180, rad: 1, grad: Math.PI / 200 };
  const FN = {
    sin: [1, 1, ([v], u) => sin(v, u), (a, u) => Math.sin(a * D[u])], cos: [1, 1, ([v], u) => cos(v, u), (a, u) => Math.cos(a * D[u])], tan: [1, 1, ([v], u) => tan(v, u), (a, u) => Math.tan(a * D[u])],
    asin: [1, 1, ([v], u) => asin(v, u), (a, u) => Math.asin(a) / D[u]], acos: [1, 1, ([v], u) => acos(v, u), (a, u) => Math.acos(a) / D[u]], atan: [1, 1, ([v], u) => atan(v, u), (a, u) => Math.atan(a) / D[u]],
    sinh: [1, 1, ([v]) => F1(Math.sinh)(v), Math.sinh], cosh: [1, 1, ([v]) => F1(Math.cosh)(v), Math.cosh], tanh: [1, 1, ([v]) => F1(Math.tanh)(v), Math.tanh], asinh: [1, 1, ([v]) => F1(Math.asinh)(v), Math.asinh], acosh: [1, 1, ([v]) => F1(Math.acosh)(v), Math.acosh], atanh: [1, 1, ([v]) => F1(Math.atanh)(v), Math.atanh],
    ln: [1, 1, ([v]) => { if (num(v) <= 0) throw new Bad('로그는 0보다 큰 수만 돼요'); return same(v, ONE) ? ZERO : log(v, Math.E); }, Math.log], log: [1, 2, ([v, b]) => log(v, b || I(10)), (a, u, b) => b === undefined ? Math.log10(a) : Math.log(a) / Math.log(b)], exp: [1, 1, ([v]) => pow(Math.E, v), Math.exp],
    sqrt: [1, 1, ([v]) => sqrt(v), Math.sqrt], cbrt: [1, 1, ([v]) => nth(v, 3), Math.cbrt], root: [2, 2, ([k, v]) => { const n = int(k, 'root(n, x)의 n은 정수예요'); if (!n || abs(n) > 100000n) throw new Bad('root(n, x)의 n을 확인해 주세요'); return nth(v, Number(n)); }, (k, u, v) => k % 2 && v < 0 ? -((-v) ** (1 / k)) : v ** (1 / k)],
    abs: [1, 1, ([v]) => num(v) < 0 ? neg(v) : v, Math.abs], floor: [1, 1, ([v]) => floor(v), Math.floor], ceil: [1, 1, ([v]) => neg(floor(neg(v))), Math.ceil], round: [1, 2, ([v, k]) => { const p = pow(I(10), k ? I(Number(int(k))) : ZERO), a = num(v) < 0 ? neg(v) : v, r = div(floor(add(mul(a, p), HALF)), p); return num(v) < 0 ? neg(r) : r; }, (a, u, k = 0) => Math.sign(a) * Math.round(Math.abs(a) * 10 ** k) / 10 ** k],
    gcd: [2, 9, l => Q(ints(l).reduce(gcd))], lcm: [2, 9, l => Q(ints(l).reduce((a, b) => a && b ? a / gcd(a, b) * b : 0n))], min: [1, 9, l => l.reduce((a, b) => num(b) < num(a) ? b : a), (a, u, ...l) => Math.min(a, ...l)], max: [1, 9, l => l.reduce((a, b) => num(b) > num(a) ? b : a), (a, u, ...l) => Math.max(a, ...l)],
    npr: [2, 2, ([a, b]) => pick(a, b, true)], ncr: [2, 2, ([a, b]) => pick(a, b, false)]
  };
  const ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', 'sin⁻¹': 'asin', 'cos⁻¹': 'acos', 'tan⁻¹': 'atan', 'sinh⁻¹': 'asinh', 'cosh⁻¹': 'acosh', 'tanh⁻¹': 'atanh', '√': 'sqrt', '³√': 'cbrt', '∛': 'cbrt', lg: 'log' };
  const NAMES = [...Object.keys(FN), ...Object.keys(ALIAS)].sort((a, b) => b.length - a.length);

  // 글 → 낱말. 셈 화면에서는 x를 곱하기로, 그래프에서는 변수로 읽는다
  function lex(text, graph) {
    const out = [], s = text.replace(/[＋]/g, '+').replace(/[－−–—]/g, '-').replace(/[＊·∙•]/g, '×').replace(/[／]/g, '÷').replace(/[（［\[{]/g, '(').replace(/[）］\]}]/g, ')'); let i = 0;
    const put = (t, v, len) => { out.push({ t, v, at: i }); i += len; };
    while (i < s.length) {
      const r = s.slice(i), low = r.toLowerCase(), c = r[0]; let m;
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d*)?|\d+\.?\d*|\.\d+)(?:(?:E|e(?=[-+]?\d))([-+]?\d+))?/.exec(r)) && !(m[1].includes(',') && depthArgs(out))) { put('n', [m[1].replace(/,/g, ''), m[2]], m[0].length); continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)(?:(?:E|e(?=[-+]?\d))([-+]?\d+))?/.exec(r))) { put('n', [m[1], m[2]], m[0].length); continue; }
      const name = NAMES.find(n => low.startsWith(n)); if (name) { put('f', ALIAS[name] || name, name.length); continue; }
      if (low.startsWith('ans')) { put('v', 'ans', 3); continue; } if (low.startsWith('mod')) { put('o', 'mod', 3); continue; } if (low.startsWith('pi')) { put('v', 'pi', 2); continue; }
      if (c === 'π') { put('v', 'pi', 1); continue; } if (c === 'e') { put('v', 'e', 1); continue; } if (c === 'M' || c === 'm') { put('v', 'mem', 1); continue; } if (c === 'P' || c === 'C') { put('o', c, 1); continue; }
      if (c === 'x' || c === 'X') { graph ? put('v', 'x', 1) : put('o', '×', 1); continue; }
      if (r.startsWith('**')) { put('o', '^', 2); continue; } if (r.startsWith('⁻¹')) { put('p', 'inv', 2); continue; } if ((m = /^[⁰¹²³⁴⁵⁶⁷⁸⁹]+/.exec(r))) { put('p', [...m[0]].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)).join(''), m[0].length); continue; }
      if (c === '*' || c === '×') { put('o', '×', 1); continue; } if (c === '/' || c === '÷') { put('o', '÷', 1); continue; } if ('+-^'.includes(c)) { put('o', c, 1); continue; } if (c === '!') { put('p', '!', 1); continue; } if (c === '%') { put('p', '%', 1); continue; } if (c === '°') { put('p', '°', 1); continue; }
      if (c === '(' || c === ')' || c === ',' || c === '|') { put(c, c, 1); continue; } if (c === '=' && i === s.trimEnd().length - 1) { i++; continue; }
      throw new Bad(`'${[...r][0]}'은 알아듣지 못했어요`, i);
    }
    return out;
  }
  // 'gcd(12,345)'의 쉼표는 천 단위가 아니라 인수 사이다. 지금 가장 안쪽 괄호가 인수를 여럿 받는 함수의 것인지
  function depthArgs(out) { const st = []; out.forEach((k, i) => { if (k.t === '(') st.push(i > 0 && out[i - 1].t === 'f' && FN[out[i - 1].v][1] > 1); else if (k.t === ')') st.pop(); }); return st.at(-1) || false; }

  // 낱말 → 나무. 순서: 더하기 < 곱하기(생략한 것도 같음) < 부호 < 거듭제곱 < 뒤에 붙는 것
  function parse(text, graph = false) {
    const l = lex(text, graph); let i = 0; const is = (t, v) => l[i] && l[i].t === t && (v === undefined || l[i].v === v), end = () => l[i]?.at ?? text.length;
    const sum = () => { let a = product(); for (;;) { if (is('o', '+') || is('o', '-')) { const o = l[i++].v, b = product(); a = { t: b.t === '%' ? 'pct' : o, a, b, minus: o === '-' }; } else return a; } };
    const starts = () => l[i] && ('nvf('.includes(l[i].t) || l[i].t === '|' && !bar);
    const product = () => { let a = choose(); for (;;) { if (is('o', '×') || is('o', '÷') || is('o', 'mod')) { const o = l[i++].v; a = { t: o, a, b: choose() }; } else if (starts()) a = { t: '×', a, b: choose() }; else return a; } };
    const choose = () => { let a = sign(); while (is('o', 'P') || is('o', 'C')) { const o = l[i++].v; a = { t: 'f', f: o === 'P' ? 'npr' : 'ncr', args: [a, sign()] }; } return a; };
    const sign = () => { if (is('o', '-')) { i++; return { t: 'neg', a: sign() }; } if (is('o', '+')) { i++; return sign(); } return power(); };
    const power = () => { const a = after(atom()); if (is('o', '^')) { i++; return { t: '^', a, b: sign() }; } return a; };
    const after = a => { while (l[i]?.t === 'p') { const v = l[i++].v; a = '!%°'.includes(v) ? { t: v, a } : { t: '^', a, b: { t: 'n', v: I(v === 'inv' ? -1 : v) } }; } return a; };
    let bar = 0;
    const atom = () => {
      const k = l[i]; if (!k) throw new Bad('식이 끝나지 않았어요', text.length); i++;
      if (k.t === 'n') { const [w, f = ''] = k.v[0].split('.'), e = Number(k.v[1] || 0) - f.length; if (Math.abs(e) > 20000) throw new Bad('수가 너무 커요', k.at); const n = BigInt(w + f || 0); return { t: 'n', v: e >= 0 ? Q(n * 10n ** BigInt(e)) : Q(n, 10n ** BigInt(-e)) }; }
      if (k.t === 'v') return { t: 'v', v: k.v };
      if (k.t === '(') { const a = sum(); if (is(')')) i++; else if (l[i]) throw new Bad("')'를 확인해 주세요", end()); return a; }
      if (k.t === '|') { bar++; const a = sum(); bar--; if (is('|')) i++; else if (l[i]) throw new Bad("'|'를 확인해 주세요", end()); return { t: 'f', f: 'abs', args: [a] }; }
      if (k.t === 'f') {
        const args = [], [min, max] = FN[k.v]; if (is('(')) { i++; do args.push(sum()); while (is(',') && ++i); if (is(')')) i++; else if (l[i]) throw new Bad("')'를 확인해 주세요", end()); } else args.push(k.v === 'sqrt' || k.v === 'cbrt' ? is('o', '-') ? sign() : after(atom()) : sign());
        if (args.length < min) throw new Bad(`${k.v}에는 수를 ${min}개 넣어요. 예: ${k.v}(${{ root: '3, 8', gcd: '12, 18', lcm: '4, 6', npr: '5, 2', ncr: '5, 2' }[k.v] || '1'})`, end()); if (args.length > max) throw new Bad(`${k.v}에 넣은 수가 너무 많아요`, k.at); return { t: 'f', f: k.v, args };
      }
      throw new Bad(k.t === ')' ? "'('가 없어요" : '셈 기호 앞에 수가 없어요', k.at);
    };
    if (!l.length) return null; const a = sum(); if (i < l.length) throw new Bad(l[i].t === ')' ? "'('가 하나 모자라요" : '식을 확인해 주세요', l[i].at); return a;
  }
  const HUNDRED = I(100);
  function run(t, env) {
    const go = x => run(x, env);
    switch (t.t) {
      case 'n': return t.v; case 'v': if (t.v === 'pi') return PI; if (t.v === 'e') return Math.E; { const v = env[t.v]; if (v === undefined || v === null) return ZERO; return v; }
      case '+': return add(go(t.a), go(t.b)); case '-': return add(go(t.a), neg(go(t.b))); case '×': return mul(go(t.a), go(t.b)); case '÷': return div(go(t.a), go(t.b)); case 'mod': return mod(go(t.a), go(t.b)); case 'neg': return neg(go(t.a)); case '^': return t.a.t === 'v' && t.a.v === 'e' ? real(Math.exp(num(go(t.b)))) : pow(go(t.a), go(t.b)); case '!': return fact(go(t.a)); case '%': return div(go(t.a), HUNDRED); case '°': { const v = go(t.a), u = env.angle || 'deg'; return plain(v) ? angle(v, u) : fromRad(num(v) * Math.PI / 180, u); }
      case 'pct': { const a = go(t.a), p = mul(a, go(t.b)); return add(a, t.minus ? neg(p) : p); } // 200 + 10% = 220
      case 'f': return FN[t.f][2](t.args.map(go), env.angle || 'deg');
    }
  }
  // 정확한 꼴의 값인데 소수로 셈하다 0에 아주 가까운 값이 나오면 0이다(예: sin(3.14159…)의 끝자리)
  const evaluate = (text, env = {}) => { const t = parse(text); return t ? run(t, env) : null; };
  // 그래프용: 나무를 number 함수로. 점 천 개를 빨리 셈한다
  function fast(t, angle = 'rad') {
    const f = x => fast(x, angle), a = t.a && f(t.a), b = t.b && f(t.b), c = t.args && t.args.map(f), slow = (g, ...l) => { try { return num(g(...l)); } catch (e) { return NaN; } };
    switch (t.t) {
      case 'n': { const v = num(t.v); return () => v; } case 'v': if (t.v === 'x') return x => x; { const v = t.v === 'pi' ? Math.PI : t.v === 'e' ? Math.E : 0; return () => v; }
      case '+': return x => a(x) + b(x); case '-': return x => a(x) - b(x); case '×': return x => a(x) * b(x); case '÷': return x => a(x) / b(x); case 'neg': return x => -a(x); case 'mod': return x => { const q = b(x), p = a(x); return p - q * Math.floor(p / q); }; case '%': return x => a(x) / 100; case '°': return x => a(x) * Math.PI / 180 / D[angle]; case 'pct': return x => a(x) * (1 + (t.minus ? -b(x) : b(x)));
      case '^': { const odd = plainConst(t.b); return odd ? x => { const v = a(x); return v < 0 ? (odd[0] % 2 ? -1 : 1) * (-v) ** (odd[0] / odd[1]) : v ** (odd[0] / odd[1]); } : x => a(x) ** b(x); }
      case '!': return x => { const v = a(x); return Number.isInteger(v) && v >= 0 && v < 171 ? slow(fact, I(v)) : NaN; };
      case 'f': { const g = FN[t.f][3]; return g ? x => g(c[0](x), angle, ...c.slice(1).map(h => h(x))) : x => { const v = c.map(h => h(x)); return v.every(Number.isInteger) ? slow(FN[t.f][2], v.map(I), angle) : NaN; }; }
    }
  }
  // x^(1/3)처럼 지수가 홀수 분모의 분수면 음수에서도 그린다
  function plainConst(t) { try { const v = hasX(t) ? null : run(t, {}); return v && plain(v) && v.d > 1n && v.d % 2n === 1n && v.d < 1000n && abs(v.n) < 100000n ? [Number(v.n), Number(v.d)] : null; } catch (e) { return null; } }
  const hasX = t => t.t === 'v' && t.v === 'x' || !!(t.a && hasX(t.a) || t.b && hasX(t.b) || t.args && t.args.some(hasX));
  const plot = (text, angle = 'rad') => { const t = parse(text.replace(/^\s*(y|f\(x\))\s*=/i, ''), true); return t ? fast(t, angle) : null; };

  // 두 점 사이가 끊겼는지. 반씩 좁혀도 높이 차이가 그대로면 이어진 선이 아니다
  function broken(f, a, b, ya = f(a), yb = f(b)) { const gap = Math.abs(yb - ya); for (let i = 0; i < 40 && b - a > 1e-12 * Math.max(1, Math.abs(a)); i++) { const m = (a + b) / 2, y = f(m); if (!Number.isFinite(y)) return true; if (Math.abs(y - ya) > Math.abs(yb - y)) { b = m; yb = y; } else { a = m; ya = y; } if (Math.abs(yb - ya) < gap * .4) return false; } return true; }
  // 보이는 넓이 안의 x축과 만나는 점과 꼭대기·바닥. 끊긴 곳(1/x의 0, tan의 90도)은 뺀다
  function points(f, x0, x1, n = 1200) {
    const zero = [], top = [], low = [], h = (x1 - x0) / n, X = [], Y = []; for (let i = 0; i <= n; i++) { X.push(x0 + h * i); Y.push(f(X[i])); }
    const ok = Number.isFinite, tidy = x => Math.abs(x) < h * 1e-6 ? 0 : x, put = (l, x) => { x = tidy(x); if (!l.length || Math.abs(l.at(-1).x - x) > h * .5) { const y = f(x); if (ok(y)) l.push({ x, y }); } };
    for (let i = 0; i < n; i++) {
      const a = Y[i], b = Y[i + 1]; if (a === 0 && !(Y[i - 1] === 0) && b !== 0) put(zero, X[i]);
      if (ok(a) && ok(b) && a * b < 0) { let l = X[i], r = X[i + 1], fl = a; for (let k = 0; k < 80; k++) { const m = (l + r) / 2, v = f(m); if (!ok(v)) break; if (v === 0) { l = r = m; break; } if (v * fl > 0) { l = m; fl = v; } else r = m; } const m = (l + r) / 2; if (Math.abs(f(m)) <= Math.max(Math.abs(a), Math.abs(b)) * 1e-3) put(zero, m); }
      if (i && ok(Y[i - 1]) && ok(a) && ok(b) && (a > Y[i - 1] && a >= b || a < Y[i - 1] && a <= b)) {
        const s = a > Y[i - 1] ? 1 : -1; if (Y[i + 1] === a && ok(Y[i + 2]) && Y[i + 2] === a) continue; let l = X[i - 1], r = X[i + 1]; for (let k = 0; k < 100; k++) { const p = l + (r - l) / 3, q = r - (r - l) / 3; if (s * f(p) < s * f(q)) l = p; else r = q; } const m = (l + r) / 2, v = f(m); if (!ok(v)) continue;
        const near = Math.max(Math.abs(a - Y[i - 1]), Math.abs(a - b)); if (Math.abs(v - a) > near * 2) continue; const w = Math.round(m * 1e6) / 1e6, x = Math.abs(f(w) - v) <= Math.abs(v) * 1e-9 + 1e-12 ? w : m; put(s > 0 ? top : low, x); if (Math.abs(f(x)) < 1e-10 * (1 + near)) put(zero, x);
      }
    }
    return { zero, top, low };
  }

  // 보여 주기. 유효 숫자 12자리로 반올림하고 끝의 0은 뺀다
  const comma = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  function digits(v, n) { // → [부호, 유효 숫자 글, 10의 지수]
    if (plain(v)) { const s = v.n < 0n ? '-' : '', a = abs(v.n), N = BigInt(n); if (!a) return ['', '0', 0]; let e = a.toString().length - v.d.toString().length; if (e >= 0 ? a < v.d * 10n ** BigInt(e) : a * 10n ** BigInt(-e) < v.d) e--; const k = BigInt(n - 1 - e), p = k >= 0n ? a * 10n ** k : a, q = k >= 0n ? v.d : v.d * 10n ** -k; let r = (2n * p + q) / (2n * q); if (r === 10n ** N) { r /= 10n; e++; } return [s, r.toString(), e]; }
    const x = num(v); if (!x) return ['', '0', 0]; const [m, e] = Math.abs(x).toExponential(n - 1).split('e'); return [x < 0 ? '-' : '', m.replace('.', ''), Number(e)];
  }
  function dec(v, n = 12) {
    if (whole(v) && abs(v.n) < 10n ** 21n) return (v.n < 0n ? '-' : '') + comma(abs(v.n).toString());
    let [s, d, e] = digits(v, n); d = d.replace(/0+$/, '') || '0'; if (e >= 15 || e < -7) return `${s}${d[0]}${d.length > 1 ? '.' + d.slice(1) : ''}×10^${e}`;
    if (e < 0) return `${s}0.${'0'.repeat(-e - 1)}${d}`; const w = d.padEnd(e + 1, '0'); return s + comma(w.slice(0, e + 1)) + (w.length > e + 1 ? '.' + w.slice(e + 1) : '');
  }
  // 정확한 꼴: 3/4, √3/2, 5π/6. 정수이거나 소수로만 아는 값, 너무 긴 분수는 null
  function exact(v) {
    if (!isQ(v) || whole(v)) return null; const s = v.n < 0n ? '-' : '', n = abs(v.n), r = v.r === 1n ? '' : '√' + v.r, p = v.p ? 'π' : '', tail = r + p; if (n.toString().length > 12 || v.d.toString().length > 12) return null;
    return s + (tail ? (n === 1n ? '' : n) + tail : n) + (v.d === 1n ? '' : '/' + v.d);
  }
  const mixed = v => { if (!plain(v) || v.d === 1n || abs(v.n) < v.d || !exact(v)) return null; const n = abs(v.n); return `${v.n < 0n ? '-' : ''}${n / v.d}과 ${n % v.d}/${v.d}`; };
  // 다시 식에 넣을 글. 정확한 값은 그대로 되돌아온다
  const back = v => { const e = exact(v); return e ? /[/√π]/.test(e) ? `(${e})` : e : isQ(v) && whole(v) ? v.n.toString() : dec(v, 15).replace(/,/g, '').replace('×10^', 'E'); };
  const pack = v => v === null || v === undefined ? null : isQ(v) ? [v.n, v.d, v.r].map(String).concat(v.p) : v, unpack = a => Array.isArray(a) ? Q(BigInt(a[0]), BigInt(a[1]), BigInt(a[2]), a[3] ? 1 : 0) : typeof a === 'number' ? a : null;
  const api = { Bad, evaluate, parse, plot, fast, num, broken, points, dec, exact, mixed, back, add, neg, pack, unpack, whole, ZERO };
  if (typeof module === 'object') module.exports = api; else root.Sci = api;
})(globalThis);
