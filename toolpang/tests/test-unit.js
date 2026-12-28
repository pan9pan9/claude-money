// 단위 변환기: 정의 값을 분수로 다시 적어 견주고, 글 알아듣기를 확인한다
const assert = require('assert'), U = require('../site/unit.js');
const near = (a, b, say) => assert.ok(Math.abs(a - b) <= Math.abs(b) * 1e-9 + 1e-12, `${say}: ${a} ≠ ${b}`);
const is = (t, v, unit, target = null) => { const r = U.read(t); assert.ok(r, t); near(r.value, v, t); assert.equal(r.unit, unit, t); assert.equal(r.target, target, t); };
// 되돌리면 제자리
for (const g in U.GROUPS) { const l = Object.keys(U.GROUPS[g].units); assert.ok(l.length > 1); for (const a of l) { assert.ok(l.includes(U.pair(a)), a); for (const b of l) for (const v of [1, 37.5, .002]) near(U.convert(U.convert(v, a, b), b, a), v, a + b); } }
// 공식 자료의 값(국가기술표준원 1평 3.3058㎡·1자 30.303cm·1근 600g·1돈 3.75g, 파주시 1되 1.8039L·정보 9917.4㎡·단보 991.74㎡, NIST SP 811)
for (const [v, a, b, o, d = 1e-6] of [[1, 'py', 'm2', 3.3058, 2e-5], [1, 'ja', 'cm', 30.303, 1e-5], [1, 'geun', 'g', 600], [1, 'don', 'g', 3.75], [1, 'gwan', 'kg', 3.75], [1, 'doe', 'l', 1.8039, 1e-5], [1, 'hop', 'ml', 180.39, 1e-5], [1, 'jeongbo', 'm2', 9917.4, 1e-5], [1, 'danbo', 'm2', 991.74, 1e-5],
  [1, 'inch', 'cm', 2.54], [1, 'mi', 'm', 1609.344], [1, 'nmi', 'm', 1852], [1, 'yd', 'm', .9144], [1, 'gal', 'l', 3.785412], [1, 'qt', 'l', .9463529], [1, 'pt', 'l', .4731765], [1, 'uscup', 'l', .2365882], [1, 'floz', 'ml', 29.57353], [1, 'ukgal', 'l', 4.54609], [1, 'lb', 'kg', .4535924], [1, 'oz', 'g', 28.34952], [1, 'ozt', 'g', 31.10348], [1, 'ct', 'g', .2],
  [1, 'atm', 'kpa', 101.325], [1, 'psi', 'kpa', 6.894757], [1, 'mmhg', 'kpa', .1333224], [1, 'kgf', 'kpa', 98.0665], [1, 'kcal', 'kj', 4.184], [1, 'kwh', 'kj', 3600], [1, 'btu', 'kj', 1.055056], [1, 'ps', 'w', 735.4988], [1, 'kn', 'ms', .5144444], [1, 'mph', 'kmh', 1.609344], [1, 'ac', 'm2', 4046.8564224], [100, 'c', 'f', 212], [-40, 'f', 'c', -40], [0, 'c', 'k', 273.15], [30, 'mpg', 'kml', 12.7543, 1e-5], [10, 'kml', 'l100', 10], [1, 'gib', 'mib', 1024], [1, 'tb', 'gib', 931.3226]])
  assert.ok(Math.abs(U.convert(v, a, b) - o) <= Math.abs(o) * d, `${v} ${a} → ${U.convert(v, a, b)} ${b}, ${o}`);
near(U.convert(121, 'py', 'm2'), 400, '121평은 400㎡');
is('25평', 25, 'py'); is('1만 2천평', 12000, 'py'); is('2억 3천만 평', 2.3e8, 'py'); is('82.6㎡는 몇 평?', 82.6, 'm2', 'py'); is('1,200 sq ft', 1200, 'ft2'); is('84제곱미터', 84, 'm2');
is('5ft 7in', 67 / 12, 'ft'); is(`5'7"`, 67 / 12, 'ft'); is("5'7", 67 / 12, 'ft'); is('5피트 7인치 cm', 67 / 12, 'ft', 'cm'); is('5 ft in cm', 5, 'ft', 'cm'); is('3자 5치', 3.5, 'ja'); is('55인치', 55, 'inch'); is('1/2 inch', .5, 'inch'); is('180cm 피트', 180, 'cm', 'ft');
is('3.5 lb to kg', 3.5, 'lb', 'kg'); is('kg to lb', 1, 'kg', 'lb'); is('2근 반', 2.5, 'geun'); is('2 lb 3 oz', 2.1875, 'lb'); is('금 10돈', 10, 'don'); is('고기 한 근 600g', 600, 'g', 'geun');
is('12 oz to ml', 12, 'floz', 'ml'); is('2 fl oz', 2, 'floz'); is('1 1/2 cup', 1.5, 'uscup'); is('쌀 2되', 2, 'doe'); is('1T', 1, 'tbsp'); is('1½컵', 1.5, 'cup');
is('화씨 100도', 100, 'f'); is('영하 5도', -5, 'c'); is('-40F', -40, 'f'); is('100℃', 100, 'c'); is('시속 100km', 100, 'kmh'); is('100 km/h to mph', 100, 'kmh', 'mph'); is('7.5L/100km', 7.5, 'l100'); is('30mpg', 30, 'mpg');
is('512GB', 512, 'gb'); is('100 Mb', 100, 'mbit'); is('100 MB', 100, 'mb'); is('100mb', 100, 'mb'); is('1 GiB to MB', 1, 'gib', 'mb'); is('1시간 30분', 1.5, 'h'); is('35 psi', 35, 'psi'); is('9.5마력', 9.5, 'ps'); is('2,000 kcal', 2000, 'kcal'); is('1 gallon', 1, 'gal'); is('1 uk gal', 1, 'ukgal');
is('3.2m x 4.5m', 14.4, 'm2', 'py'); is('320×450cm', 14.4, 'm2', 'py'); is('3 * 4', 12, 'm2', 'py'); is('10ft x 12ft', 120 * .09290304, 'm2', 'py');
assert.equal(U.read('10').unit, null); assert.equal(U.read('안녕하세요'), null); assert.equal(U.read(''), null); assert.equal(U.read('3kg x 4m'), null);
for (const [v, o] of [[82.64462809917356, '82.64463'], [1000, '1,000'], [33057.851239, '33,057.85'], [.30000000000000004, '0.3'], [0, '0'], [-40, '-40'], [8e12, '8,000,000,000,000'], [1.5e-9, '1.5e-9'], [.0254, '0.0254'], [1e18, '1e18']]) assert.equal(U.show(v), o);
for (const [t, v] of [['1,234.5', 1234.5], ['-3', -3], ['.5', .5], ['1e3', 1000], ['a', null], ['', null], ['1.2.3', null]]) assert.equal(U.number(t), v);
console.log('단위 변환 검사 통과');
