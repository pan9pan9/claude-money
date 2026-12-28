// 바코드 검사. 만든 막대를 한 줄 그림으로 바꿔 따로 쓴 해독기(site/barcode-read.js)로 읽고, 검사 숫자와 크기는 GS1 코리아가 적어 둔 예시와 맞춘다
const assert = require('assert'), B = require('../site/barcode.js'), R = require('../site/barcode-read.js');
const row = (l, k) => { const a = Array(Math.round(l.w * k)).fill(255); for (const [x, y, w, h] of l.bars) if (l.scan >= y && l.scan <= y + h) for (let i = Math.round(x * k); i < Math.round((x + w) * k); i++) a[i] = 0; return a; };
const reads = (c, o = {}, k = 6 / B.KINDS[c.kind].x) => R.same(c, R.read(row(B.layout(c, o), k)));
let seed = 11; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); }, some = (s, n) => Array.from({ length: n }, () => s[rnd(s.length)]).join('');

// 1. GS1 코리아 GTIN 안내의 예시: 13자리, 8자리, 12자리, 14자리
for (const [t, kind, want] of [['880123456001', 'ean13', '8801234560016'], ['8801231', 'ean8', '88012315'], ['01234567890', 'upca', '012345678905'], ['1880123456001', 'itf14', '18801234560013']]) { const c = B.make(t, kind); assert.strictEqual(c.text, want); assert.ok(reads(c), want); assert.strictEqual(B.make(want).kind, kind, want + ' 종류'); }
// 2. 검사 숫자를 다른 식(홀수 자리 합 + 짝수 자리 합 × 3)으로 다시 셈한다. 한 자리만 바꾸면 모두 걸린다
for (let i = 0; i < 300; i++) { const d = some('0123456789', 12); let a = 0, b = 0; for (let j = 0; j < 12; j++) j % 2 ? b += +d[j] : a += +d[j]; assert.strictEqual(B.digit(d), (1000 - a - b * 3) % 10); const full = d + B.digit(d), at = rnd(13), no = full.slice(0, at) + (+full[at] + 1 + rnd(9)) % 10 + full.slice(at + 1); const e = B.make(no, 'ean13'); assert.ok(e.error && B.good(e.fix), no); }
// 3. 아무 번호나 만들어 다시 읽기
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
for (let i = 0; i < 150; i++) for (const [k, t] of [['ean13', some('0123456789', 12)], ['ean8', some('0123456789', 7)], ['upca', some('0123456789', 11)], ['itf14', '1' + some('0123456789', 12)], ['code128', 'a' + some(ascii, rnd(20)).trim()], ['code128', some('0123456789', 1 + rnd(24)) + some('ab-', rnd(3)) + some('0123456789', rnd(8))], ['code39', some('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-.$/+%', 1 + rnd(14))], ['codabar', some('0123456789-$:/.+', 3 + rnd(12))]]) { const c = B.make(t, k); assert.ok(!c.error, k + ' ' + t + ' ' + c.error); if (k !== 'itf14') assert.ok(c.text.includes(t), t); assert.ok(reads(c), k + ' ' + t); }
for (const v of [B.C128.slice(0, 106)]) { assert.strictEqual(new Set(v).size, 106); assert.ok(v.every(s => [...s].reduce((n, x) => n + +x, 0) === 11 && (+s[0] + +s[2] + +s[4]) % 2 === 0)); }
assert.deepStrictEqual(B.values('123456'), [105, 12, 34, 56, (105 + 12 + 34 * 2 + 56 * 3) % 103, 106]); // 숫자는 두 개씩 묶는다
// 4. 종류 고르기
for (const [t, k] of [['978-89-01-23456-4', 'ean13'], ['880-1234-5600-16', 'ean13'], ['010-1234-5678', 'code128'], ['A-0001', 'code128'], ['20261229', 'code128'], ['8801234', 'ean8'], ['１２３４', 'code128'], ['036000291452', 'upca']]) assert.strictEqual(B.make(t).kind, k, t);
assert.strictEqual(B.make('8801234560016', 'itf14').text, '18801234560013'); assert.ok(/11자리/.test(B.make('88012345600').say[0]));
for (const t of ['', '초코우유', '8.80123E+12', 'x'.repeat(61)]) assert.ok(B.make(t).error, t); assert.ok(B.make('12a4', 'ean13').error); assert.ok(B.make('12345', 'ean13').error); assert.ok(B.make('가', 'code39').error); assert.ok(B.make('a_b', 'code39').error); assert.ok(B.make('A123', 'codabar').error);
// 5. 크기: GS1 코리아가 적은 가로와 막대 높이(80%, 100%, 200%)
const size = (t, k, pct) => { const l = B.layout(B.make(t, k), { pct }); return [l.w, l.high].map(n => n.toFixed(2)).join('×'); };
assert.strictEqual(size('880123456001', '', 100), '37.29×22.85'); assert.strictEqual(size('880123456001', '', 80), '29.83×18.28'); assert.strictEqual(size('880123456001', '', 200), '74.58×45.70'); assert.strictEqual(size('01234567890', 'upca', 100), '37.29×22.85'); assert.strictEqual(size('8801231', 'ean8', 100), '26.73×18.23'); assert.strictEqual(size('8801231', 'ean8', 200), '53.46×36.46');
{ const l = B.layout(B.make('18801234560013'), { digits: false }); assert.ok(Math.abs(l.w - 152.4) < .05 && Math.abs(l.h - 41.4) < .05, `${l.w}×${l.h}`); } // 테두리까지
// 6. 라벨지: 칸이 A4 안에 있고 겹치지 않으며, 칸에 맞춘 바코드가 칸을 안 넘고 읽힌다
for (const [n, cols, rows, w, h] of B.SHEETS) {
  const p = B.sheet(n); assert.strictEqual(cols * rows, n); assert.ok(p.left >= 0 && p.top >= 0 && p.gapX >= 0 && p.left * 2 + cols * w + (cols - 1) * p.gapX <= 210.02 && p.top * 2 + rows * h <= 297.02, n + '칸');
  for (const t of ['8801234560016', 'A-0001', '88012315']) { const c = B.make(t), l = B.fit(c, { name: '딸기우유 200ml', price: '1,500원' }, w, h); assert.ok(l.w <= w && l.h <= h && !l.small && !l.low, `${n}칸 ${t} ${l.w}×${l.h}`); assert.ok(R.same(c, R.read(row(l, 23.62))), n + '칸 600dpi ' + t); }
}
assert.ok(B.fit(B.make('18801234560013'), {}, 47, 26.9).small && !B.fit(B.make('18801234560013'), {}, 99.1, 67.7).small);
{ const p = B.sheet(40), a = B.pages(1, p), b = B.pages(3, p, 39, 2), c = B.pages(1, p, 5); assert.deepStrictEqual([a.length, a[0].length, b.length, b[0].length, b[1].length, c[0].length], [1, 40, 2, 2, 4, 36]); assert.deepStrictEqual(b.flat().map(x => x.k), [0, 0, 1, 1, 2, 2]); assert.ok(Math.abs(a[0][39].x + p.w + p.left - 210) < .02); }
{ const l = B.layout(B.make('8801234560016')), g = B.loose(l.w, l.h); assert.strictEqual(g.k, 1); assert.deepStrictEqual([g.cols, g.rows], [4, 9]); assert.ok(g.left + g.cols * g.w + (g.cols - 1) * g.gapX <= 210); assert.ok(B.loose(300, 40).k < 1); }
// 7. 줄 읽기
const L = t => B.lines(t).list.map(({ value, name, price }) => [value, name, price]);
assert.deepStrictEqual(L('8801234560016, 초코우유, 1,500원\n\n8801234560023,딸기우유\n88012315, 1500\nA-1'), [['8801234560016', '초코우유', '1,500원'], ['8801234560023', '딸기우유', ''], ['88012315', '', '1,500원'], ['A-1', '', '']]);
assert.deepStrictEqual(L('상품명\t바코드\t가격\n딸기, 우유\t8801234560016\t1500\n"큰 ""컵"""\tA-1\t'), [['8801234560016', '딸기, 우유', '1,500원'], ['A-1', '큰 "컵"', '']]);
assert.strictEqual(B.lines(Array(520).fill('A1').join('\n')).over, 20); assert.deepStrictEqual(B.series('A0009', 3), ['A0009', 'A0010', 'A0011']); assert.deepStrictEqual(B.series('9999999999999999999', 2), ['9999999999999999999', '10000000000000000000']); assert.deepStrictEqual(B.series('AB', 3), []);
// 8. 색과 글 줄바꿈
assert.ok(B.clear('#000000', '#ffffff') && B.clear('#1c2742', '#fff8e7') && !B.clear('#ff0000', '#ffffff') && !B.clear('#000000', '#1c2742')); assert.ok(B.wrap('아주아주아주 긴 상품 이름을 넣으면 두 줄로 줄이고 나머지는 점으로', 3, 37, B.about).length === 2);
console.log('바코드 검사 통과');
