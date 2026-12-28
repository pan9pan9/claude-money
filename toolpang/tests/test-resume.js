// 이력서의 셈 검사: node tests/test-resume.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), R = require('../site/resume.js');
for (const [x, y] of [['202303', '2023.03'], ['2023-3', '2023.03'], ['23.3', '2023.03'], ['2023년 3월', '2023.03'], ['19980304', '1998.03.04'], ['980304', '1998.03.04'], ['1998.3.4', '1998.03.04'], ['현재', '현재'], ['재학', '재학'], ['2023', '2023'], ['202313', '202313'], ['20230231', '20230231'], ['20240229', '2024.02.29'], ['', '']]) assert.equal(R.date(x), y, x);
for (const [x, y] of [['01012345678', '010-1234-5678'], ['0212345678', '02-1234-5678'], ['0311234567', '031-123-4567'], ['010 1234 5678', '010-1234-5678'], ['+82 10', '+82 10'], ['회사 내선 12', '회사 내선 12']]) assert.equal(R.phone(x), y, x);
const now = new Date(2026, 11, 28), m = (a, b) => R.long(R.months(a, b, now));
assert.equal(m('2023.03', '현재'), '3년 10개월'); assert.equal(m('2021.01', '2023.02'), '2년 2개월'); assert.equal(m('2023.03', '2023.03'), '1개월'); assert.equal(m('2024.01', '2024.12'), '1년'); assert.equal(m('2023.03', '2022.01'), ''); assert.equal(m('2023.03', ''), '');
// 겹친 기간은 한 번만 센다
assert.equal(R.total([{ from: '2020.01', to: '2020.12' }, { from: '2020.06', to: '2021.05' }]), 17); assert.equal(R.total([{ from: '2020.01', to: '2020.12' }, { from: '2020.03', to: '2020.05' }]), 12);
// 저장해 둔 것이 깨졌거나 남이 바꿨어도 모양이 맞는 것만 받는다
const b = R.blank(); assert.equal(R.any(b), false); assert.deepEqual(R.read(null), b); assert.deepEqual(R.read({ v: 2, name: 'x' }), b); assert.equal(R.read({ v: 1, pic: 'https://a.b/c.jpg' }).pic, ''); assert.equal(R.read({ v: 1, tone: 99, fit: -1 }).tone, 0); assert.deepEqual(R.read({ v: 1, on: ['edu', 'x', 'career'] }).on, ['career', 'edu']); assert.equal(R.read({ v: 1, career: [{ a: 3, does: [1, '가'] }] }).career[0].does[1], '가');
const s = R.read({ v: 1, name: '가', career: [{ from: '2020.01', to: '현재', a: '나', b: '', c: '', does: ['다'] }] }); assert.equal(R.any(s), true); assert.deepEqual(R.read(JSON.parse(JSON.stringify(s))), s);
// 긴 글과 많은 줄도 새로 고친 뒤에 그대로 남는다. 2,000자에서 잘려 사라지던 고장(2026-12-29)
const long = { ...b, pr: '가'.repeat(12000), skill: '나'.repeat(5000), lead: '다'.repeat(3000), career: Array.from({ length: 60 }, () => ({ from: '2020.01', to: '현재', a: '라'.repeat(300), b: '', c: '', does: Array(60).fill('마'.repeat(900)) })) }; assert.deepEqual(R.read(JSON.parse(JSON.stringify(long))), long);
console.log('이력서 검사 통과');
