const assert = require('assert'), V = require('../site/vat.js'), M = require('../site/money-xlsx.js'), Book = require('../site/xlsx.js');
assert.deepEqual(V.split(1100000), { supply: 1000000, vat: 100000, total: 1100000 }); assert.deepEqual(V.split(1000000, 'supply'), { supply: 1000000, vat: 100000, total: 1100000 });
assert.deepEqual(V.split(5000), { supply: 4545, vat: 455, total: 5000 }); assert.deepEqual(V.split(5000, 'total', 'down'), { supply: 4546, vat: 454, total: 5000 }); assert.deepEqual(V.split(10000, 'total', 'up'), { supply: 9090, vat: 910, total: 10000 });
assert.equal(V.split(99995, 'supply').vat, 10000); assert.equal(V.split(99995, 'supply', 'down').vat, 9999); assert.equal(V.split(0).vat, 0);
// 정수 나눗셈(BigInt)으로 따로 셈해 견준다
let seed = 5; const any = n => (seed = (seed * 48271) % 2147483647) % n;
for (let i = 0; i < 20000; i++) { const a = any(2) ? any(1e5) : any(2e9) * 1000 + any(1000), by = any(2) ? 'total' : 'supply', d = by === 'total' ? 11n : 10n, A = BigInt(a), q = A / d, r = A % d;
  for (const [w, v] of [['down', q], ['up', r ? q + 1n : q], ['round', 2n * r >= d ? q + 1n : q]]) { const x = V.split(a, by, w); assert.equal(BigInt(x.vat), v, a + by + w); assert.equal(x.supply + x.vat, x.total); assert.equal(by === 'total' ? x.total : x.supply, a); } }
assert.deepEqual(V.paste('디자인\t550,000\n인쇄 2종\t3\t132000원\n\n배송비 3,300\n합계만\n12000'), [['디자인', 550000], ['인쇄 2종', 132000], ['배송비', 3300], ['합계만', null], ['', 12000]]);
// 할인처럼 빼는 금액. '디자인 - 50,000'의 떨어진 -는 나누는 줄이라 빼지 않는다
assert.deepEqual(V.paste('할인 -1,000\n노트 -500\n-1000\n쿠폰 ₩-300\n쿠폰 -₩300\n할인 △2,000원\n디자인\t-3,000\n반품\t(1,000)\n반품\t△2,000원'), [['할인', -1000], ['노트', -500], ['', -1000], ['쿠폰', -300], ['쿠폰', -300], ['할인', -2000], ['디자인', -3000], ['반품', -1000], ['반품', -2000]]);
assert.deepEqual(V.paste('디자인 - 50,000\nA-4 용지 5,000\n합계 12,345.67\n디자인\t1234.5'), [['디자인', 50000], ['A-4 용지', 5000], ['합계', 12345], ['디자인', 1234]]);
assert.deepEqual(V.split(-1000), { supply: -909, vat: -91, total: -1000 }); assert.deepEqual(V.split(-5000, 'total', 'down'), { supply: -4546, vat: -454, total: -5000 }); assert.equal(V.sum(V.paste('디자인 10,000\n할인 -1,000').map(l => V.split(l[1]))).total, 9000);
for (const [t, v, s] of [['-1,000', -1000, '-1,000'], ['-', null, '-'], ['3333.3', 3333, '3,333.3'], ['3333333.33원', 3333333, '3,333,333.33'], ['', null, ''], ['1,234,567', 1234567, '1,234,567']]) assert.deepEqual(V.typed(t), { value: v, text: s }, t);
// 엑셀 수식이 화면의 셈과 같은지. 받은 뒤 기준과 방법을 바꾼 것도 본다
for (let i = 0; i < 300; i++) { const o = { by: 'total', way: 'round', lines: Array.from({ length: any(8) }, () => ['x', any(5e7) * (any(4) ? 1 : -1)]) }, [s] = V.sheets(o, M), by = any(2) ? 'total' : 'supply', way = ['round', 'down', 'up'][any(3)];
  s.cells.get('B3').v = by === 'total' ? '합계' : '공급가액'; s.cells.get('B4').v = V.WAYS[way]; const read = Book.calc([s]), want = V.sum(o.lines.map(l => V.split(l[1], by, way)));
  assert.deepEqual(['C', 'D', 'E'].map(c => read('부가세', c + s.total)), [want.supply, want.vat, want.total]); }
assert.ok(M.files(V.sheets({ by: 'total', way: 'round', lines: [['a<b', 1100]] }, M), Book).length > 4);
console.log('부가세 검사 통과');
