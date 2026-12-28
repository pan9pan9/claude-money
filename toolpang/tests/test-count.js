// 글자수 세기: 넘는 자리, 원고지, 글 정리
const assert = require('assert'), { over, paper, TIDY } = require('../site/count.js'), c = require('../site/calc.js');
assert.equal(over('가나다라', 'all', 3), 3); assert.equal(over('가나다', 'all', 3), -1); assert.equal(over('가 나 다', 'bare', 2), 4);
for (const unit of ['all', 'bare', 'neis', 'euc']) for (const t of ['가나 ab\n1👍다', '한글 english\n\n끝', '👍👍👍']) for (let m = 1; m < 30; m++) { // 넘기 전까지는 제한 안, 한 글자 더하면 넘는다
  const i = over(t, unit, m), n = s => c.count(s)[unit]; if (i < 0) assert.ok(n(t) <= m, [unit, t, m].join()); else { assert.ok(n(t.slice(0, i)) <= m, [unit, t, m].join()); assert.ok(n(t) > m); } }
assert.equal(paper('').sheets, 0); assert.equal(paper('가'.repeat(180)).sheets, 1);
assert.ok(TIDY.length >= 4);
