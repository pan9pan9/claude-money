// 서명·도장 만들기 검사: 도장 글자 차례와 칸. node test.js가 함께 돌린다
const assert = require('assert'), S = require('../site/signature.js');
assert.equal(S.sealText('김 하늘', true), '김하늘인'); assert.equal(S.sealText('김하늘', false), '김하늘'); assert.equal(S.sealText('김하늘인', true), '김하늘인'); assert.equal(S.sealText('김인', true), '김인인'); assert.equal(S.sealText('  ', true), '');
// 도장은 오른쪽 위부터 읽는다
const four = S.cells('김하늘인', 'round'); assert.deepEqual(four.map(c => c.slice(0, 3)), [['김', .5, 0], ['하', .5, .5], ['늘', 0, 0], ['인', 0, .5]]);
const three = S.cells('김솔인', 'square'); assert.deepEqual(three.map(c => [c[0], c[1], c[4]]), [['김', .5, .5], ['솔', .5, .5], ['인', 0, 1]]);
assert.ok(S.cells('김하늘인', 'oval').every(c => c[3] === 1)); assert.deepEqual(S.cells('', 'round'), []);
for (let n = 1; n < 10; n++) for (const shape of ['round', 'square', 'oval']) { const c = S.cells('가나다라마바사아자'.slice(0, n), shape); assert.equal(c.length, n); assert.ok(Math.abs(c.reduce((a, [, , , w, h]) => a + w * h, 0) - 1) < 1e-9, n + shape); }
console.log('서명·도장 만들기 검사 통과');
