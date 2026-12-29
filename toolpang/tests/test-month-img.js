// 달별 달력 그림: 쪽에 열두 장이 모두 걸려 있고, 크기가 A4 가로로 인쇄할 만하다. 그림은 scripts/month-shots.js가 만든다
const assert = require('node:assert/strict'), fs = require('fs'), S = __dirname + '/../site', h = fs.readFileSync(S + '/calendar.html', 'utf8'); let sum = 0;
for (let m = 1; m <= 12; m++) { const f = `/img/2027-${String(m).padStart(2, '0')}.png`, b = fs.readFileSync(S + f); sum += b.length; assert.ok(h.includes(`href="${f}" download="2027년 ${m}월 달력.png"`) && h.includes(`alt="2027년 ${m}월 달력. `), f); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [2526, 1786]); }
assert.ok(sum < 4e6, '그림이 너무 크다 ' + sum); assert.ok(h.includes('alt="2027년 9월 달력. 추석 9월 14일(화) ~ 16일(목)"') && h.includes('alt="2027년 4월 달력. 공휴일 없음"')); console.log('달별 달력 그림 검사 통과');
