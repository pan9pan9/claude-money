// 판매가·마진 검사. 화면의 셈(margin.js)과 엑셀 수식(margin-xlsx.js), 예전부터 쓰던 calc.js를 견준다
const assert = require('assert/strict'), M = require('../site/margin.js'), X = require('../site/margin-xlsx.js'), Book = require('../site/xlsx.js'), C = require('../site/calc.js');
const o = { cost: 10000, extra: 3000, fee: 10, vat: false };
assert.equal(M.priceFor(20, o), 18580); assert.deepEqual(M.at(18580, o), { price: 18580, charge: 1858, vat: 0, profit: 3722, margin: 20, up: 28.6 });
assert.equal(M.even(o), 14450); assert.ok(M.at(14450, o).profit >= 0 && M.at(14440, o).profit < 0);
// 부가세: 22,000원에 팔고 원가 11,000원이면 매출세액 2,000 - 매입세액 1,000 = 1,000원을 낸다
assert.deepEqual(M.at(22000, { cost: 11000, extra: 0, fee: 0, vat: true }), { price: 22000, charge: 0, vat: 1000, profit: 10000, margin: 45.5, up: 90.9 });
assert.equal(M.priceFor(60, { ...o, fee: 40 }), null); assert.equal(M.off(18580, 10), 16722);
assert.equal(M.count(1000000, 3722), 269); assert.equal(M.count(1000000, 0), null); assert.equal(M.at(5000, { cost: 0, extra: 0, fee: 0 }).up, null);
// 네이버 도움말 표: 영세 1.947% + 판매수수료 3%
assert.equal(M.naver('store', 'small'), 4.947); assert.equal(M.naver('store', 'big'), 6.63); assert.equal(M.naver('link', 'mid1'), 3.563);
assert.deepEqual(M.rows('머그컵\t4,000\t12,000\n상품\t원가\t판매가\n\n에코백\t3000원\t2500\t9900\n5000\t15000\n양말\t900'), [{ name: '머그컵', cost: 4000, extra: null, price: 12000 }, { name: '에코백', cost: 3000, extra: 2500, price: 9900 }, { name: '', cost: 5000, extra: null, price: 15000 }, { name: '양말', cost: 900, extra: null, price: null }]);
let seed = 11, seen = 0; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648, Math.floor(seed / 2147483648 * n));
for (let k = 0; k < 120; k++) {
  const vat = k % 2 === 1, goal = [0, 5, 12.5, 30, 45][rnd(5)], off = [0, 5, 10, 33][rnd(4)], items = Array.from({ length: 6 }, (_, i) => ({ name: '상품' + i, cost: rnd(60000), extra: rnd(3) * 1500, fee: [0, 3.3, 4.947, 6.63, 10.8, 60][rnd(6)], price: i % 3 ? 1 + rnd(120000) : null }));
  const read = Book.calc(X.sheets({ items, goal, off, vat }));
  items.forEach((x, i) => {
    const r = X.FIRST + i, at = a => read('마진표', a + r), p = { ...x, vat }, want = M.priceFor(goal, p), price = x.price ?? want, a = price === null ? null : M.at(price, p), say = JSON.stringify([x, goal, off, vat]);
    assert.equal(at('K'), want ?? '불가', say); assert.equal(at('J'), M.even(p) ?? '불가', say); if (!vat) { assert.equal(want, C.priceFor(x.cost, x.extra, x.fee, goal)?.price ?? null, say); if (x.price) assert.equal(a.profit, C.profitAt(price, x.cost, x.extra, x.fee).profit); }
    if (!a) return; assert.deepEqual([at('F'), at('G'), at('H')], [a.charge, a.vat, a.profit], say); assert.equal(Math.round(at('I') * 1000) / 10, a.margin, say); assert.equal(at('L'), M.at(M.off(price, off), p).profit, say); if (x.price === null && price) assert.ok(a.margin >= goal - .1, say); seen++;
  });
  assert.equal(read('마진표', 'H' + (X.FIRST + 6)), '');
}
assert.ok(seen > 600);
{ const all = X.files({ items: [{ name: '<b>&"', cost: 1, extra: 0, fee: 4.947, price: 10 }], goal: 30, off: 10, vat: true }).map(f => new TextDecoder().decode(f.bytes)); assert.ok(!all.some(t => /<b>&"|NaN|undefined/.test(t))); }
console.log('마진 검사 통과');
