// 모든 쪽이 함께 쓰는 금액 칸: 쉼표, 소수점, 커서 자리. build.js가 쪽에 넣은 코드를 그대로 꺼내 돌린다
const assert = require('assert'), html = require('fs').readFileSync(__dirname + '/../site/salary.html', 'utf8'), from = html.indexOf('const DOT='), code = html.slice(from, html.indexOf("document.querySelectorAll('[data-seg] button')", from));
const e = { value: '', dataset: { money: '', min: '100000', max: '1000000000' }, selectionStart: 0, setSelectionRange(a) { this.selectionStart = a; } }, doc = { activeElement: null, querySelectorAll: q => q === '[data-money]' ? [e] : [] };
const { num, tidy, tooMuch } = new Function('$', 'document', code + ';return{num,tidy,tooMuch}')(() => e, doc);
const put = (v, focus) => { doc.activeElement = focus ? e : null; e.value = v; e.selectionStart = v.length; tidy(); return [e.value, num('m')]; };
for (const v of ['1,234,567.89', '1234567.89', '1234567.', '1,234,567.89원', ' 1234567.00 원 ', '₩1,234,567']) { assert.deepEqual(put(v), ['1,234,567', 1234567], v); assert.equal(put(v, true)[1], 1234567, v); }
assert.deepEqual(put('3333333.33원'), ['3,333,333', 3333333]); assert.deepEqual(put('3,333,333.33원'), ['3,333,333', 3333333]);
assert.deepEqual(put('0.5'), ['0', null]); assert.deepEqual(put(''), ['', null]); assert.deepEqual(put('007'), ['7', null]); assert.deepEqual(put('1.234.567'), ['1,234,567', 1234567]); // 점을 쉼표처럼 쓴 글
// 한 글자씩 쳐도 소수점 아래가 붙지 않고, 커서는 늘 방금 친 글자 뒤에 있다
{ doc.activeElement = e; e.value = ''; e.selectionStart = 0; for (const c of '3333333.33') { const i = e.selectionStart; e.value = e.value.slice(0, i) + c + e.value.slice(i); e.selectionStart = i + 1; tidy(); assert.equal(e.selectionStart, e.value.length); } assert.equal(e.value, '3,333,333.33'); assert.equal(num('m'), 3333333); doc.activeElement = null; tidy(); assert.equal(e.value, '3,333,333'); }
// 가운데를 고쳐도 커서가 그 자리에 남는다: 4,|000,000에서 5를 치면 45,|000,000
{ doc.activeElement = e; e.value = '45,000,000'; e.selectionStart = 2; tidy(); assert.equal(e.selectionStart, 2); e.value = '4,5000,000'; e.selectionStart = 3; tidy(); assert.deepEqual([e.value, e.selectionStart], ['45,000,000', 2]); e.value = '4,5000,000.25'; e.selectionStart = 3; tidy(); assert.deepEqual([e.value, e.selectionStart], ['45,000,000.25', 2]); }
for (const [v, want] of [['99,999,999,999,999', true], ['1000000001', true], ['1,000,000,000', false], ['1,000,000,000.9', false], ['0', false], ['', false]]) { e.value = v; assert.equal(tooMuch('m'), want, v); }
console.log('금액 칸 검사 통과');
