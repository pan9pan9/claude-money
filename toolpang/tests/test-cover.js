// 자기소개서의 글자 수와 목표 검사: node tests/test-cover.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), C = require('../site/cover.js'), S = o => C.read({ v: 1, ...o }), x = (t, goal = '', q = '') => ({ q, t, goal });
// 문항에 적힌 글자 수. '500자 이상 1,000자 이내'면 큰 쪽이고, 날짜나 몇 자리 수는 목표가 아니다
for (const [q, n] of [['지원 동기 (1,000자 이내)', 1000], ['500자 이상 1000자 이내로 써 주세요', 1000], ['성장 과정 [700 자]', 700], ['띄어쓰기 포함 600글자', 600], ['3가지를 쓰세요', 0], ['2027년 지원 동기', 0], ['1000자리 수', 0], ['30자', 0], ['', 0]]) assert.equal(C.asked(q), n, q);
assert.equal(C.tidy('1000'), '1,000자'); assert.equal(C.tidy('700자'), '700자'); assert.equal(C.tidy('없음'), ''); assert.equal(C.tidy('999999'), '20,000자');
// 앞뒤 빈칸은 세지 않는다. 목표는 고른 방법으로 견준다
assert.deepEqual(C.tally(x(' 가나 다\n라 ', '5자'), 'all'), { all: 6, bare: 4, goal: 5, left: -1 }); assert.equal(C.tally(x(' 가나 다\n라 ', '5자'), 'bare').left, 1); assert.equal(C.tally(x('가'), 'all').left, null);
// 처음 문항 넷은 쓴 것으로 치지 않는다. 답을 쓰면 손대지 않은 문항은 빠지고, 붙여 넣은 문항은 남는다
const b = C.blank(); assert.equal(C.any(b), false); assert.equal(C.kept(b).length, 4); assert.equal(C.any(S({ qs: [x('', '', '우리 회사를 고른 까닭')] })), true);
assert.deepEqual(C.kept(S({ qs: [x('글', '', '지원 동기'), x('', '', '성장 과정'), x('', '', '직접 쓴 문항'), x('')] })).map(q => q.q), ['지원 동기', '직접 쓴 문항']);
for (const [q, hint] of C.ASK) assert.ok(hint.endsWith('적어 보세요.') && C.hint(q) === hint && C.usual(q), q);
// 저장해 둔 것이 깨졌어도 모양이 맞는 것만 받는다
assert.deepEqual(C.read(null), b); assert.deepEqual(C.read({ v: 1, qs: [], tone: 99, fit: 'x', by: '?', co: 3 }), b); const s = S({ qs: [3, { q: 1, t: '가', goal: '500' }], by: 'bare' }); assert.deepEqual(s.qs, [x(''), x('가', '500자')]); assert.equal(s.by, 'bare'); assert.equal(S({ qs: Array(99).fill(x('가')) }).qs.length, 99); assert.equal(S({ qs: [x('가'.repeat(40000))] }).qs[0].t.length, 40000);
console.log('자기소개서 검사 통과');
