// BMI(체질량지수), 정상 몸무게, 기초대사량. 화면은 pages/bmi-calculator.js
const BMI = (() => {
  // 대한비만학회 진료지침의 성인 분류. from은 그 단계가 시작하는 값
  const LEVELS = [{ from: 0, name: '저체중' }, { from: 18.5, name: '정상' }, { from: 23, name: '비만 전단계' }, { from: 25, name: '1단계 비만' }, { from: 30, name: '2단계 비만' }, { from: 35, name: '3단계 비만' }];
  const WAIST = { m: 90, f: 85 }, one = v => Math.round(v * 10 + 1e-9) / 10;
  // 소수 첫째 자리로 반올림한 값으로 나눈다. 화면에 보이는 숫자와 단계가 어긋나지 않는다
  const value = (cm, kg) => one(kg * 10000 / (cm * cm));
  const level = v => LEVELS.findLastIndex(l => v >= l.from);
  // 이 키에서 단계마다 몸무게가 얼마인지(0.1kg씩). 끝이 없으면 null
  function weights(cm) { const start = LEVELS.map(l => { if (!l.from) return null; let w = Math.floor((l.from - .06) * cm * cm / 1000) / 10; while (value(cm, w) < l.from) w = one(w + .1); return w; }); return LEVELS.map((l, i) => ({ name: l.name, from: start[i], to: i < 5 ? one(start[i + 1] - .1) : null })); }
  // 정상 몸무게까지 남은 만큼. 빼면 음수, 늘리면 양수
  const gap = (cm, kg) => { const n = weights(cm)[1], w = one(kg); return w < n.from ? one(n.from - w) : w > n.to ? one(n.to - w) : 0; };
  // 기초대사량: 미플린-세인트 지어 식(1990). 하루에 쓰는 열량은 여기에 활동량을 곱한다
  const rest = (cm, kg, age, sex) => Math.round(10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161));
  return { LEVELS, WAIST, value, level, weights, gap, rest };
})();
if (typeof module !== 'undefined') module.exports = BMI;
