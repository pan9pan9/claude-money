// 연말정산에서 달 수와 조건. 홈택스 표본과 법에 적힌 금액은 test.js가 본다
const assert = require('assert'), T = require('../site/settle.js'), X = require('../site/settle-xlsx.js'), Book = require('../site/xlsx.js'), Pay = require('../site/salary.js');
let seed = 23; const any = n => (seed = (seed * 48271) % 2147483647) % n;
const inBook = (o, more = {}) => { const { all, at } = X.sheets(o); for (const [k, v] of Object.entries(more)) all[0].cells.get(at[k][1]).v = v; const read = Book.calc(all); return k => read(...at[k]); };
// 2026년 중간에 입사한 사람: 총급여를 12가 아니라 다닌 달 수로 나눠 어림한다
assert.equal(T.settle({ wage: 24e6 }).back, 29110); assert.equal(T.settle({ wage: 24e6, months: 6 }).back, 1064780); assert.equal(T.settle({ wage: 315e5, months: 9 }).back, 623590);
{ const p = Pay.pay({ month: 4e6, year: 2026 }), r = T.settle({ wage: 24e6, months: 6 }); assert.equal(r.paid, 6 * p.income); assert.equal(r.pension, 6 * p.pension); assert.equal(r.health, 6 * (p.health + p.care + p.job)); }
for (const months of [undefined, null, 0, NaN, 12, 13]) assert.deepEqual(T.settle({ wage: 41234567, months }).back, T.settle({ wage: 41234567 }).back, String(months)); // 달 수가 없으면 12달
assert.equal(T.settle({ wage: 24e6, months: 6, paid: 5e5 }).paid, 5e5); // 뗀 세금을 넣으면 달 수와 상관없다
// 엑셀 수식도 같은 셈인지. 상한과 하한이 7월에 바뀌므로 월급이 아주 크거나 작은 경우도 넣는다
for (let i = 0; i < 600; i++) {
  const o = { wage: 1e6 + any([3e6, 4e7, 15e7][any(3)]), months: 1 + any(12), older: any(3), spouse: any(2), sixty: any(2), small: [0, 70, 90][any(3)], credit: any(2) ? any(3e7) : 0, lone: ['', 'parent', 'woman'][any(3)] }, a = T.settle(o), get = inBook(o);
  for (const [k, v] of Object.entries({ paid: a.paid, pensionUsed: a.pension, healthUsed: a.full ? a.health : 0, people: a.people, due: a.due, back: a.back })) assert.ok(get(k) === v || (!get(k) && !v), `${k} 엑셀 ${get(k)} 계산기 ${v} ${JSON.stringify(o)}`);
}
assert.equal(inBook({ wage: 24e6 }, { months: 6 })('back'), 1064780); assert.equal(inBook({ wage: 24e6, months: 6 }, { months: null })('back'), 29110);
{ const h = require('fs').readFileSync(__dirname + '/../site/year-end-tax.html', 'utf8'); assert.equal((h.match(/<select[^>]* id="months"[^>]*>([\s\S]*?)<\/select>/)[1].match(/<option/g) || []).length, 12); assert.ok(h.indexOf('id="g-paid"') < h.indexOf('id="months"')); }
console.log('연말정산 조건 검사 통과');
