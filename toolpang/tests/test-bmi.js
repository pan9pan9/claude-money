// BMI 계산기: 단계 경계, 단계별 몸무게가 빈틈없이 이어지는지, 기초대사량
const assert = require('assert'), B = require('../site/bmi.js'), name = v => B.LEVELS[B.level(v)].name;
assert.equal(B.value(170, 70), 24.2); // 질병관리청의 예
for (const [v, n] of [[18.4, '저체중'], [18.5, '정상'], [22.9, '정상'], [23, '비만 전단계'], [24.9, '비만 전단계'], [25, '1단계 비만'], [29.9, '1단계 비만'], [30, '2단계 비만'], [34.9, '2단계 비만'], [35, '3단계 비만'], [60, '3단계 비만']]) assert.equal(name(v), n, v);
for (let cm = 120; cm <= 230; cm += .5) { const W = B.weights(cm); W.forEach((w, i) => { if (w.from !== null) { assert.equal(name(B.value(cm, w.from)), w.name, `${cm} ${w.from}`); assert.equal(name(B.value(cm, w.from - .1)), W[i - 1].name, `${cm} ${w.from} 앞`); } if (w.to !== null) assert.equal(name(B.value(cm, w.to)), w.name, `${cm} ${w.to}`); }); }
assert.equal(B.gap(170, 60), 0); { const g = B.gap(170, 80), w = Math.round((80 + g) * 10) / 10; assert.ok(g < 0 && name(B.value(170, w)) === '정상' && name(B.value(170, w + .1)) === '비만 전단계'); } { const g = B.gap(170, 45); assert.ok(g > 0 && name(B.value(170, 45 + g)) === '정상'); }
assert.equal(B.rest(175, 70, 30, 'm'), 1649); assert.equal(B.rest(160, 55, 30, 'f'), 1239);
console.log('BMI 계산기 검사 통과');
