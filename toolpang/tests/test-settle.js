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
// 한부모와 부녀자: 받을 수 없으면 0원이고 까닭이 나온다
{ const tax = o => { const r = T.settle(o); return r.due + r.local; }, why = o => T.alone({ ...T.ZERO, ...o }, T.settle(o).income).why;
  assert.equal(tax({ wage: 4e7 }), 1716584); assert.equal(tax({ wage: 4e7, lone: 'woman' }), 1634084); assert.match(why({ wage: 4e7, lone: 'woman' }), /남편이 있거나.*세대주/);
  assert.equal(tax({ wage: 5e7, lone: 'woman' }), tax({ wage: 5e7 })); assert.match(why({ wage: 5e7, lone: 'woman' }), /3,000만 원.*0원/);
  assert.equal(tax({ wage: 4e7, lone: 'parent' }), tax({ wage: 4e7 })); assert.match(why({ wage: 4e7, lone: 'parent' }), /자녀를 넣어야.*0원/);
  assert.ok(tax({ wage: 4e7, older: 1, lone: 'parent' }) < tax({ wage: 4e7, older: 1 })); assert.equal(tax({ wage: 4e7, older: 1, spouse: 1, lone: 'parent' }), tax({ wage: 4e7, older: 1, spouse: 1 })); assert.match(why({ wage: 4e7, older: 1, spouse: 1, lone: 'parent' }), /배우자가 있으면.*0원/);
  assert.equal(T.settle({ wage: 41470588, lone: 'woman' }).people, 2e6); assert.equal(T.settle({ wage: 41470600, lone: 'woman' }).people, 15e5); assert.equal(why({ wage: 4e7 }), ''); }
{ const read = f => require('fs').readFileSync(__dirname + '/../site/' + f, 'utf8'), pay = read('salary.html'), tax = read('year-end-tax.html'); // 가족의 소득 기준: 연봉은 2027년, 연말정산은 2026년 귀속
  assert.ok(pay.includes('연 소득 300만 원 이하') && pay.includes('총급여 750만 원까지')); assert.ok(tax.includes('한 해 소득이 100만 원 이하인 가족만') && tax.includes('2027년 소득부터는 300만 원')); assert.ok(tax.includes('id="say-lone"')); }
// 정치후원금: 조세특례제한법 제76조
assert.deepEqual([0, 5e4, 1e5, 3e5, 301e5, 401e5].map(T.vote), [0, 45454, 90909, 120909, 4590909, 7090909]);
// 맞벌이: 가족을 나누는 모든 방법을 여기서 따로 세어, 도구가 고른 것보다 세금이 적은 방법이 없는지 본다
{ const tax = o => { const r = T.settle(o); return r.due + r.local; }, WHO = ['older', 'younger', 'sixty', 'seventy'];
  for (let i = 0; i < 400; i++) {
    const o = { wage: 2e7 + any(1e8), older: any(3), younger: any(3), sixty: any(2), seventy: any(3), credit: any(2) ? any(3e7) : 0, family: any(2) ? any(8e6) : 0, own: any(3) ? 0 : any(5e6), rent: any(2) ? 6e6 : 0, disabled: any(5) ? 0 : 1, school: Array.from({ length: any(4) }, () => ({ kind: any(2) ? 'school' : 'college', amount: any(9e6) })) };
    o.born = o.younger ? [0, 3e5][any(2)] : 0; const mate = { wage: 1e7 + any(1e8), credit: any(2e7), debit: any(1e7), small: [0, 0, 90][any(3)] }, p = T.pair(o, mate), n = o.school.length, all = WHO.reduce((t, k) => t + o[k], 0), kids = o.older + o.younger;
    let low = Infinity; const split = (take, mask, family, born) => tax({ ...o, ...Object.fromEntries(WHO.map((k, j) => [k, o[k] - take[j]])), school: o.school.filter((_, j) => !(mask & 1 << j)), family: family ? 0 : o.family, born: born ? 0 : o.born }) + tax({ ...mate, ...Object.fromEntries(WHO.map((k, j) => [k, take[j]])), school: o.school.filter((_, j) => mask & 1 << j), family: family ? o.family : 0, born: born ? o.born : 0 });
    for (let c = 0; c < 3 ** 4; c++) { const take = [c % 3, (c / 3 | 0) % 3, (c / 9 | 0) % 3, (c / 27 | 0) % 3]; if (WHO.some((k, j) => take[j] > o[k])) continue; const sent = take[0] + take[1], gave = sent + take[2] + take[3];
      for (let mask = 0; mask < 2 ** n; mask++) for (const family of [0, 1]) for (const born of [0, 1]) {
        if (kids && ((mask && !sent) || (mask !== 2 ** n - 1 && sent === kids)) || all && o.family && ((family && !gave) || (!family && gave === all)) || o.born && (born ? !take[1] : take[1] === o.younger)) continue;
        low = Math.min(low, split(take, mask, family, born)); } }
    assert.ok(p.best.tax >= low && p.best.tax < low + 100, `${p.best.tax} ${low} ${JSON.stringify([o, mate])}`); assert.equal(p.mine, tax(o) + tax(mate)); assert.equal(p.hers, split(WHO.map(k => o[k]), 2 ** n - 1, o.family && all || !all ? 1 : 0, 1)); assert.ok(p.best.tax <= p.mine + 100 && p.best.tax <= p.hers + 100);
    const b = p.best; assert.equal(split(WHO.map(k => b[k]), b.mask === undefined ? 0 : o.school.reduce((m, s, j) => m | (b.school.includes(s) ? 1 << j : 0), 0), b.family, b.born), b.tax); }
  const t = Date.now(); T.pair({ wage: 6e7, older: 4, younger: 3, sixty: 4, seventy: 4, born: 5e5, family: 2e6, school: Array.from({ length: 4 }, () => ({ kind: 'school', amount: 3e6 })) }, { wage: 9e7 }); assert.ok(Date.now() - t < 3000, '맞벌이 비교가 느리다');
  assert.equal(T.pair({ wage: 5e7 }, { wage: 4e7 }).some, false); assert.equal(T.pair({ wage: 5e7, older: 1 }, { wage: 5e7 }).whole, 'mine'); // 똑같으면 옮기지 않는다
  assert.equal(T.pair({ wage: 4e7, older: 2 }, { wage: 9e7 }).whole, 'hers'); }
console.log('연말정산 조건 검사 통과');
