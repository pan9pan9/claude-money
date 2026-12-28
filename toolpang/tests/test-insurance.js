// 4대보험 검사. 직원 몫은 연봉 실수령액(salary.js)과, 회사 몫과 엑셀은 법에 적힌 식을 따로 셈한 것과 견준다
const assert = require('assert/strict'), I = require('../site/insurance.js'), S = require('../site/salary.js'), M = require('../site/money-xlsx.js'), Book = require('../site/xlsx.js');
let seed = 7; const any = n => (seed = (seed * 48271) % 2147483647) % n, ten = n => n - n % 10n, big = (n, a, b) => Number(ten(BigInt(n) * BigInt(a) / BigInt(b)));
// 손으로 셈한 예: 월급 300만 원, 식대 20만 원, 150명 미만, 음식점(0.8% + 출퇴근 0.06%)
{ const r = I.count({ year: 2027, month: 3e6, free: 2e5 }); assert.deepEqual([r.base, r.pension, r.health, r.care, r.job, r.skill, r.risk], [28e5, 140000, 100660, 13990, 25200, 7000, 24080]); assert.deepEqual([r.mine, r.theirs, r.get, r.cost, r.save, r.all], [279850, 310930, 2720150, 3310930, 250000, 590780]); }
{ const r = I.count({ year: 2026, month: 3e6, free: 2e5 }); assert.deepEqual([r.pension, r.health, r.care, r.job], [133000, 100660, 13220, 25200]); }
assert.equal(I.care10k(S.RATES[2026]), 1314); assert.equal(I.care10k(S.RATES[2027]), 1390);
assert.equal(I.RISKS.length, 29); assert.equal(new Set(I.RISKS.map(r => r[0])).size, 29); assert.equal(Math.min(...I.RISKS.map(r => r[1])), 50); assert.equal(Math.max(...I.RISKS.map(r => r[1])), 1850); assert.deepEqual(I.SIZES.map(s => s[1]), [25, 45, 65, 85]);
const ages = Object.keys(I.AGES), hours = Object.keys(I.HOURS);
for (let i = 0; i < 30000; i++) {
  const o = { year: 2026 + any(2), month: any(9) ? 3e5 + any(12e6) : any(3e8), free: any(3) * 1e5, age: ages[any(4)], hours: hours[any(3)], size: any(4), risk: I.RISKS[any(29)][1] + I.RIDE }, r = I.count(o), base = Math.max(0, o.month - o.free), say = JSON.stringify(o), R = S.RATES[o.year];
  // 직원 몫은 연봉 실수령액과 같다. 장기요양은 비율을 반올림하는 새 규정 때문에 건강보험료의 0.005%와 버림 10원까지 다를 수 있다
  if (o.age === 'under' && o.hours === 'full') { const p = S.pay({ ...o, job: undefined }); assert.deepEqual([r.pension, r.health, r.job], [p.pension, p.health, p.job], say); assert.ok(Math.abs(r.care - p.care) <= 10 + p.health * 5e-5, say); }
  const full = o.hours === 'full', wage = Math.min(6590000, Math.max(410000, base)), health = full && base ? Math.min(4591740, Math.max(10080, big(base, R.health, 100000))) : 0;
  const want = [base && o.age === 'under' && (full || base >= 22e5) ? big(Math.floor(wage / 1000) * 1000, R.pension, 10000) : 0, health, big(health, { 2026: 1314, 2027: 1390 }[o.year], 10000), o.hours !== 'short' && o.age !== 'late' ? big(base, 9, 1000) : 0, o.hours !== 'short' ? big(base, I.SIZES[o.size][1], 10000) : 0, big(base, o.risk, 10000)];
  assert.deepEqual([r.pension, r.health, r.care, r.job, r.skill, r.risk], want, say); assert.equal(r.mine, want[0] + want[1] + want[2] + want[3], say); assert.equal(r.theirs, r.mine + want[4] + want[5], say); assert.equal(r.cost - r.get, r.all, say);
}
// 붙여넣기: 머리 줄, 쉼표와 원, 이름 없음, 구분
assert.deepEqual(I.rows('이름\t월급\t비과세\t구분\n김하나\t2,500,000원\t200,000\n\n이두리\t₩3000000\t\t60~64세\n1200000\n박 세찬\t900000\t0\t월 60시간 미만, 3개월 안 됨\n메모만'), [{ name: '김하나', month: 25e5, free: 2e5, kind: 0 }, { name: '이두리', month: 3e6, free: null, kind: 1 }, { name: '', month: 12e5, free: null, kind: 0 }, { name: '박 세찬', month: 9e5, free: 0, kind: 5 }]);
I.KINDS.forEach(([t], i) => assert.equal(I.rows(`가\t1000000\t0\t${t}`)[0].kind, i, t));
// 2027년에 월급으로 고용보험을 정하는 기준(입법예고 80만 원)에 닿으면 알려 준다
assert.equal(I.count({ year: 2026, month: 9e5, hours: 'short' }).soon, null); assert.deepEqual(I.count({ year: 2027, month: 9e5, hours: 'short' }).soon, { mine: 8100, theirs: 8100 + 2250 }); assert.equal(I.count({ year: 2027, month: 799999, hours: 'short' }).soon, null);
// 엑셀 수식이 화면의 셈과 같은지
for (let i = 0; i < 60; i++) {
  const riskName = i % 5 ? I.RISKS[any(29)][0] : null, risk = riskName ? I.RISKS.find(x => x[0] === riskName)[1] + 6 : any(3000), o = { year: 2026 + i % 2, size: any(4), risk, riskName, job: i % 7 ? undefined : 10, items: Array.from({ length: 5 }, (_, k) => ({ name: k ? '직원' + k : '', month: k === 4 ? any(2e8) : 3e5 + any(9e6), free: any(3) * 1e5, age: ages[any(4)], hours: hours[any(3)] })) };
  const list = I.sheets(o, M), read = Book.calc(list), at = c => read('직원별 4대보험', c), all = o.items.map(x => I.count({ ...x, ...{ year: o.year, size: o.size, risk, job: o.job } })), t = I.total(all);
  all.forEach((r, k) => assert.deepEqual('FGHIJKLMNOP'.split('').map(c => at(c + (I.FIRST + k))), [r.base, r.pension, r.health, r.care, r.job, r.mine, r.skill, r.risk, r.theirs, r.cost, r.save], JSON.stringify([o.items[k], o.year, risk])));
  assert.deepEqual('CDEFG'.split('').map(c => at(c + 5)), [t.mine, t.theirs, t.all, t.cost, t.save]); assert.equal(at('N' + (I.FIRST + 5)), '');
  if (!i) { const files = M.files(list, Book).map(f => new TextDecoder().decode(f.bytes)); assert.ok(!files.some(f => /NaN|undefined/.test(f))); assert.ok(files.some(f => f.includes('요율!$G$4:$G$6'))); }
}
console.log('4대보험 검사 통과');
