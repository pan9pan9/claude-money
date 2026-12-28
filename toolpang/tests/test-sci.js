// 공학용 계산기: 손으로 아는 값, 되돌리는 식, 무작위 식을 파이썬(분수와 math)으로 다시 셈해 견준다
const assert = require('assert'), { spawnSync } = require('child_process'), S = require('../site/sci.js');
const is = (t, d, e, angle) => { const v = S.evaluate(t, { angle }); assert.equal(S.dec(v), d, t); if (e !== undefined) assert.equal(S.exact(v), e, t); }, no = (t, m) => assert.throws(() => S.evaluate(t), e => e instanceof S.Bad && m.test(e.message), t);
is('0.1+0.2', '0.3', '3/10'); is('0.1×3', '0.3'); is('1.005×1000', '1,005'); is('1/3×3', '1'); is('2/3+1/6', '0.833333333333', '5/6'); is('10÷4', '2.5', '5/2'); is('-2^2', '-4'); is('2^3^2', '512'); is('6÷2(1+2)', '9'); is('200+10%', '220'); is('200-10%', '180'); is('50%', '0.5'); is('30×10%', '3'); is('5!', '120'); is('10C3', '120'); is('5P2', '20'); is('4!C2', '276'); is('-3!', '-6');
is('sin(30)', '0.5', '1/2'); is('sin 60', '0.866025403784', '√3/2'); is('cos(135)', '-0.707106781187', '-√2/2'); is('tan(60)', '1.73205080757', '√3'); is('sin(π)', '0', null, 'rad'); is('cos(π/3)', '0.5', '1/2', 'rad'); is('sin(100)', '1', null, 'grad'); is('sin(30°)', '0.5', '1/2', 'rad'); is('sin⁻¹(1)', '1.57079632679', 'π/2', 'rad'); is('cos⁻¹(√3/2)', '30'); is('tan⁻¹(1)', '45'); is('sin(-30)', '-0.5', '-1/2'); is('cos(720)', '1');
is('√8', '2.82842712475', '2√2'); is('√2×√2', '2'); is('1/√2', '0.707106781187', '√2/2'); is('√(2', '1.41421356237', '√2'); is('³√27', '3'); is('root(4,16)', '2'); is('(-8)^(1/3)', '-2'); is('8^(2/3)', '4'); is('2π', '6.28318530718', '2π'); is('2⁻¹', '0.5', '1/2'); is('3²+4²', '25'); is('|−3|×2', '6'); is('ln(e)', '1'); is('log(1000)', '3'); is('log(8,2)', '3'); is('log(0.001)', '-3'); is('1,234+1', '1,235'); is('gcd(12,345)', '3'); is('gcd(12,18)', '6'); is('lcm(4,6)', '12'); is('round(2.345,2)', '2.35'); is('round(-2.5)', '-3'); is('floor(-2.5)', '-3'); is('ceil(2.1)', '3'); is('-7 mod 3', '2'); is('1.5E3', '1,500'); is('2e3', '2,000'); is('100!', '9.33262154439×10^157'); is('12345678901234567890×10', '123,456,789,012,345,678,900'); is('1E-20', '1×10^-20'); is('170!/169!', '170'); is('3x4', '12'); is('99999999999.5×2', '199,999,999,999');
assert.equal(S.evaluate('100!').n.toString().length, 158); assert.ok(S.evaluate('30!').n === 265252859812191058636308480000000n); assert.equal(S.mixed(S.evaluate('22/7')), '3과 1/7'); assert.equal(S.dec(S.evaluate('Ans×2', { ans: S.evaluate('1/3') })), '0.666666666667'); assert.equal(S.evaluate(''), null);
no('1÷0', /0으로/); no('0^0', /0의 0제곱/); no('√(-1)', /음수/); no('tan(90)', /tan/); no('3+', /끝나지/); no('2+3)', /모자라/); no('#', /알아듣지/); no('(-1)!', /팩토리얼/); no('2.5!', /팩토리얼/); no('ln(0)', /로그/); no('sin⁻¹(2)', /-1부터/); no('gcd(4)', /2개/); no('×3', /앞에/);
// 되돌려 넣어도 같은 값
for (const t of ['1/3', '√2/3', '5π/6', '-7/2', '2^70', 'sin(20)', '1E-9', '-√5']) { const v = S.evaluate(t); assert.ok(Math.abs(S.num(S.evaluate(S.back(v))) - S.num(v)) <= Math.abs(S.num(v)) * 1e-14, t); assert.equal(S.num(S.unpack(JSON.parse(JSON.stringify(S.pack(v))))), S.num(v)); }
// 무작위 식. 같은 나무를 우리 글과 파이썬 글로 함께 쓴다
let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n, pick = l => l[rnd(l.length)];
function make(d, fn) { // → [우리 글, 파이썬 글, 묶음이 필요한지]
  if (!d || !rnd(5)) { if (rnd(3)) { const n = rnd(20) + 1; return [`${n}`, `F(${n})`]; } const n = `${rnd(9)}.${rnd(99) + 1}`; return [n, `F('${n}')`]; }
  const a = make(d - 1, fn), b = make(d - 1, fn), k = rnd(fn ? 12 : 6);
  if (k < 2) return [`(${a[0]}+${b[0]})`, `(${a[1]}+${b[1]})`]; if (k === 2) return [`(${a[0]}-${b[0]})`, `(${a[1]}-${b[1]})`]; if (k === 3) return [`${a[0]}×${b[0]}`, `${a[1]}*${b[1]}`].map(x => `(${x})`); if (k === 4) return [`(${a[0]})÷(${b[0]})`, `(${a[1]}/(${b[1]}))`].map((x, i) => i ? x : `(${x})`); if (k === 5) { const n = rnd(3) + 1; return [`(${a[0]})^${n}`, `(${a[1]})**${n}`].map(x => `(${x})`); }
  if (k === 6) return [`sin(${a[0]})`, `math.sin(math.radians(${a[1]}))`]; if (k === 7) return [`cos(${a[0]})`, `math.cos(math.radians(${a[1]}))`]; if (k === 8) return [`√(|${a[0]}|)`, `math.sqrt(abs(${a[1]}))`]; if (k === 9) return [`ln(|${a[0]}|+1)`, `math.log(abs(${a[1]})+1)`]; if (k === 10) return [`atan(${a[0]})`, `math.degrees(math.atan(${a[1]}))`]; return [`sinh((${a[0]})÷1000)`, `math.sinh((${a[1]})/1000)`];
}
// 부호와 괄호를 줄여 쓴 것: 곱하기가 먼저, 뺄셈은 왼쪽부터, 거듭제곱은 오른쪽부터
const flat = () => { let a = `${rnd(9) + 1}`, p = a; for (let i = 0; i < 6; i++) { const o = rnd(5), n = rnd(9) + 1; if (o < 4) { a += '+-×÷'[o] + n; p += ['+', '-', '*', '/'][o] + `F(${n})`; } else { a += '^2'; p += '**2'; a += '-' + n; p += `-F(${n})`; } } return [a, p.replace(/^\d+/, m => `F(${m})`)]; };
const list = [...Array(3000)].map((_, i) => i < 1000 ? make(4, false) : i < 2000 ? make(3, true) : flat());
const py = spawnSync('python3', ['-c', `import sys,json,math
from fractions import Fraction as F
o=[]
for e in json.load(sys.stdin):
    try:
        v=eval(e); o.append([str(v.numerator)+'/'+str(v.denominator),float(v)] if isinstance(v,F) else [None,float(v)])
    except Exception as x: o.append(None)
print(json.dumps(o))`], { input: JSON.stringify(list.map(l => l[1])), encoding: 'utf8', maxBuffer: 1e9 });
if (py.status === 0) {
  let exact = 0, close = 0, none = 0; JSON.parse(py.stdout).forEach((o, i) => { let v = null; try { v = S.evaluate(list[i][0]); } catch (e) { assert.ok(e instanceof S.Bad, list[i][0] + e.stack); } if (!o || !Number.isFinite(o[1])) { assert.equal(v, null, list[i][0]); none++; return; } assert.notEqual(v, null, list[i][0]);
    if (o[0]) { assert.equal(`${v.n}/${v.d}`, o[0], list[i][0]); exact++; } else { const x = S.num(v); assert.ok(Math.abs(x - o[1]) <= 1e-9 * Math.max(1, Math.abs(o[1])), `${list[i][0]}: ${x} ≠ ${o[1]}`); close++; } });
  assert.ok(exact > 1500 && close > 500, `${exact} ${close} ${none}`); if (process.argv[2]) console.log({ exact, close, none });
} else console.log('파이썬이 없어 무작위 식은 건너뜀');
// 그래프용 빠른 셈이 정확한 셈과 같은지
for (const t of ['x^2-2x-3', 'sin(x)/x', '√(x+3)', 'x^(1/3)', '|x|-1', 'e^x', 'ln(x)', '2sin(3x)+cos x', 'x³', 'log(x,2)', 'tan x', '1/x', 'floor(x)', 'x mod 2', '30%x', 'max(x,1)']) { const f = S.plot('y=' + t); for (const x of [-2.5, -1, .5, 1, 3]) { let v; try { v = S.num(S.evaluate(t.replace(/max|e\^x|x/g, m => m === 'max' ? m : m === 'e^x' ? `e^(${x})` : `(${x})`), { angle: 'rad' })); } catch (e) { v = NaN; } const g = f(x); assert.ok(Number.isNaN(v) ? !Number.isFinite(g) : Math.abs(g - v) < 1e-9, `${t} x=${x}: ${g} ${v}`); } }
const P = (t, a, b) => { const p = S.points(S.plot(t), a, b), r = l => l.map(q => [+q.x.toFixed(4), +q.y.toFixed(4)]); return [r(p.zero), r(p.top), r(p.low)]; };
assert.deepEqual(P('x^2-2x-3', -10, 10), [[[-1, 0], [3, 0]], [], [[1, -4]]]); assert.deepEqual(P('x^2', -9.7, 10), [[[0, 0]], [], [[0, 0]]]); assert.deepEqual(P('1/x', -10, 10.3), [[], [], []]); assert.deepEqual(P('tan(x)', -2, 2), [[[0, 0]], [], []]); assert.deepEqual(P('x^3-3x', -5, 5.1), [[[-1.7321, 0], [0, 0], [1.7321, 0]], [[-1, 2]], [[1, -2]]]); assert.deepEqual(P('5', -5, 5), [[], [], []]); assert.equal(P('sin(x)', -10, 10)[0].length, 7);
assert.equal(S.plot('5')(1), 5); for (const [t, a, b, o] of [['tan(x)', 1.56, 1.58, true], ['1/x', -.01, .02, true], ['floor(x)', .99, 1.01, true], ['e^x', 5, 5.1, false], ['x^3', 9, 9.1, false], ['100000x', -.1, .1, false]]) assert.equal(S.broken(S.plot(t), a, b), o, t); assert.throws(() => S.plot('y=x+'), S.Bad);
console.log('공학용 계산기 검사 통과');
