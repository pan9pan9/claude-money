// 연봉 실수령액: 실수령액에서 세전으로 거꾸로. 요율과 간이세액표 표본은 test.js가 본다
const assert = require('assert'), S = require('../site/salary.js'), page = require('fs').readFileSync(__dirname + '/../site/salary.html', 'utf8'), n = v => v.toLocaleString('ko-KR');
{ const m = S.grossFor(3e6, { free: 2e5 }); assert.equal(m, 3424730); assert.equal(m * 12, 41096760); assert.equal(S.pay({ month: m, free: 2e5 }).net, 3e6); assert.ok(page.includes(`세전 월급 ${n(m)}원, 연봉으로는 ${n(m * 12)}원`)); }
// 거꾸로 셈한 월급을 다시 앞으로 셈하면 꼭 같은 실수령액
let seed = 31; const any = k => (seed = (seed * 48271) % 2147483647) % k;
for (let i = 0; i < 6000; i++) { const net = 1e5 + any([9e5, 6e6, 5e7, 4e8][any(4)]), family = 1 + any(11), o = { free: [0, 2e5, any(5e6)][any(3)], family, kids: any(family), share: [80, 100, 120][any(3)], job: 9 + any(2) }, m = S.grossFor(net, o); assert.equal(S.pay({ ...o, month: m }).net, net, JSON.stringify([net, o, m])); assert.ok(m >= net); }
assert.equal(S.grossFor(15e4, { free: 2e5 }), 15e4); // 모두 비과세면 떼는 돈이 없다
{ const m = 2236300, a = S.pay({ month: m }).net; assert.equal(a, 1983220); assert.ok(Math.abs(S.grossFor(a) - m) < 300); }
assert.ok(page.includes('data-by="net"') && page.includes('id="net"'));
// 설명에 나오는 칸 이름이 화면에 있고, 최저임금은 단추를 눌렀을 때(식대 20만 원)의 값도 적는다
assert.equal(S.pay({ month: 2236300, free: 2e5 }).net, 2010280); assert.ok(page.includes('1,983,220원') && page.includes('2,010,280원')); assert.ok(!page.includes("'더 고르기'") && page.includes("'비과세·부양가족 바꾸기'") && page.includes('<summary>비과세·부양가족 바꾸기'));
{ const h = require('fs').readFileSync(__dirname + '/../site/annual-leave.html', 'utf8'); assert.ok(!h.includes("'더 고르기'") && h.includes("'쓴 날·기준일·퇴사일 넣기'") && h.includes('<summary>쓴 날·기준일·퇴사일 넣기')); }
assert.ok(page.includes('월급은 10억 원까지') && page.includes('연봉은 100억 원까지')); assert.ok(require('fs').readFileSync(__dirname + '/../site/year-end-tax.html', 'utf8').includes('총급여는 100억 원까지'));
console.log('연봉 거꾸로 셈 검사 통과');
