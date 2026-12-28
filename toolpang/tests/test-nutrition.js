// 영양성분표: 식약처 가이드라인(2024.12)의 표시방법과 예시
const assert = require('assert'), N = require('../site/nutrition.js'), base = { na: 0, carb: 0, sugar: 0, fat: 0, trans: 0, sat: 0, chol: 0, prot: 0 };
const one = (id, n) => { const r = N.facts({ v: { ...base, [id]: n }, total: 100 }).rows.find(r => r.id === id); return r.text + '/' + r.pct; };
for (const [id, n, want] of [['na', 4.9, '0mg/0%'], ['na', 118, '120mg/6%'], ['na', 124, '120mg/6%'], ['na', 1236, '1,240mg/62%'], ['carb', .4, '0g/0%'], ['carb', .6, '1g 미만/0%'], ['carb', 62.5, '63g/19%'], ['sugar', 24, '24g/24%'], ['fat', .4, '0g/0%'], ['fat', 4.96, '5g/9%'], ['fat', 4.44, '4.4g/8%'], ['fat', 15.4, '15g/28%'], ['trans', .19, '0g/'], ['trans', .3, '0.5g 미만/'], ['trans', .5, '0.5g/'], ['sat', 7, '7g/47%'], ['chol', 1.9, '0mg/0%'], ['chol', 3, '5mg 미만/1%'], ['chol', 13.5, '15mg/5%'], ['prot', .7, '1g 미만/1%'], ['prot', 8.1, '8g/15%']]) assert.equal(one(id, n), want, id + n);
const f = N.facts({ v: { ...base, carb: 62.4, prot: 8.1, fat: 15.2, sugar: 70 }, total: 30 }); // 100g당 값을 30g으로: 탄 18.7→19, 단 2.4→2, 지 4.56→4.6
assert.deepEqual([f.rows[1].text, f.rows[7].text, f.rows[3].text, f.kcal], ['19g', '2g', '4.6g', 125]); assert.ok(f.warn.some(t => t.startsWith('당류가')));
assert.equal(N.facts({ v: base, total: 9.96 }).total, 10); assert.equal(N.facts({ v: base, total: 80, to: '100' }).warn.length, 1);
assert.deepEqual([N.facts({ v: { ...base, chol: null }, total: 100 }).rows[6].text], ['-']); assert.equal(N.facts({ v: base, total: 200, kcal: 101 }).kcal, 200);
for (const [q, want] of [['쿠키', '과자'], ['딸기 잼', '잼류'], ['잼', '잼류'], ['꿀', '벌꿀·로열젤리·화분가공식품'], ['참기름', '콩기름·참기름 등 식물성 식용유'], ['초코 케이크', '빵류'], ['밀키트', '신선편의식품·간편조리세트(밀키트)'], ['소주', '주류']]) assert.equal(N.find(q)[0], want, q);
for (const q of ['껌', '젤리', '사탕', '라면', '요거트', '도시락', '육포', '원두', '계란', '청', '김', '식초', '소금', '드레싱', '참치']) assert.ok(N.find(q).length, q);
for (const [q, want] of [['딸기잼', '잼류'], ['딸기 잼', '잼류'], ['약과', '과자'], ['한과', '과자'], ['양갱', '캔디류'], ['수제 캐러멜', '캔디류'], ['피자', '빵류'], ['애플파이', '빵류'], ['핫도그', '빵류'], ['소금빵', '빵류'], ['떡', '떡류'], ['찹쌀떡', '떡류'], ['송편', '떡류']]) assert.equal(N.find(q)[0], want, q);
// 만드는 방법에 따라 유형이 갈리는 것은 짐작하지 않는다
for (const q of ['만두', '레몬청', '식혜', '마카롱', '떡볶이', '호떡', '빈대떡', '초코파이', '건빵', '피자치즈토핑', '닭강정', '순대']) assert.deepEqual(N.find(q), [], q);
assert.equal(N.stage('버터류'), 3);
