const assert = require('assert'), V = require('../site/vat.js'), M = require('../site/money-xlsx.js'), Book = require('../site/xlsx.js');
assert.deepEqual(V.split(1100000), { supply: 1000000, vat: 100000, total: 1100000 }); assert.deepEqual(V.split(1000000, 'supply'), { supply: 1000000, vat: 100000, total: 1100000 });
assert.deepEqual(V.split(5000), { supply: 4545, vat: 455, total: 5000 }); assert.deepEqual(V.split(5000, 'total', 'down'), { supply: 4546, vat: 454, total: 5000 }); assert.deepEqual(V.split(10000, 'total', 'up'), { supply: 9090, vat: 910, total: 10000 });
assert.equal(V.split(99995, 'supply').vat, 10000); assert.equal(V.split(99995, 'supply', 'down').vat, 9999); assert.equal(V.split(0).vat, 0);
// 정수 나눗셈(BigInt)으로 따로 셈해 견준다
let seed = 5; const any = n => (seed = (seed * 48271) % 2147483647) % n;
for (let i = 0; i < 20000; i++) { const a = any(2) ? any(1e5) : any(2e9) * 1000 + any(1000), by = any(2) ? 'total' : 'supply', d = by === 'total' ? 11n : 10n, A = BigInt(a), q = A / d, r = A % d;
  for (const [w, v] of [['down', q], ['up', r ? q + 1n : q], ['round', 2n * r >= d ? q + 1n : q]]) { const x = V.split(a, by, w); assert.equal(BigInt(x.vat), v, a + by + w); assert.equal(x.supply + x.vat, x.total); assert.equal(by === 'total' ? x.total : x.supply, a); } }
assert.deepEqual(V.paste('디자인\t550,000\n인쇄 2종\t3\t132000원\n\n배송비 3,300\n합계만\n12000'), [['디자인', 550000], ['인쇄 2종', 132000], ['배송비', 3300], ['합계만', null], ['', 12000]]);
// 엑셀 수식이 화면의 셈과 같은지. 받은 뒤 기준과 방법을 바꾼 것도 본다
for (let i = 0; i < 300; i++) { const o = { by: 'total', way: 'round', lines: Array.from({ length: any(8) }, () => ['x', any(5e7)]) }, [s] = V.sheets(o, M), by = any(2) ? 'total' : 'supply', way = ['round', 'down', 'up'][any(3)];
  s.cells.get('B3').v = by === 'total' ? '합계' : '공급가액'; s.cells.get('B4').v = V.WAYS[way]; const read = Book.calc([s]), want = V.sum(o.lines.map(l => V.split(l[1], by, way)));
  assert.deepEqual(['C', 'D', 'E'].map(c => read('부가세', c + s.total)), [want.supply, want.vat, want.total]); }
assert.ok(M.files(V.sheets({ by: 'total', way: 'round', lines: [['a<b', 1100]] }, M), Book).length > 4);
console.log('부가세 검사 통과');
