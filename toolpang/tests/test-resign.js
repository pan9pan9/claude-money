// 사직서의 말과 날짜 검사: node tests/test-resign.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), T = require('../site/sheet.js'), R = require('../site/resign.js'), now = new Date(2026, 11, 28);
// 받침에 맞는 '로'와 '으로'
for (const [w, r] of [...R.WHY.map(([w]) => [w, { 이직: '으로', '가족 돌봄': '으로', 학업: '으로' }[w] || '로']), ['이사할 일', '로'], ['임금 체불', '로'], ['직장 내 괴롭힘', '으로'], ['A', '로'], ['', '로']]) assert.equal(T.ro(w), r, w);
for (const [x, y] of [['20270131', '2027년 1월 31일'], ['2027.1.31', '2027년 1월 31일'], ['2027-01-31', '2027년 1월 31일'], ['2027년 1월 31일', '2027년 1월 31일'], ['2023.03', '2023년 3월'], ['협의 중', '협의 중']]) assert.equal(T.day(x), y, x);
// 연도를 빼면 다가오는 해로
for (const [x, y] of [['1월 15일', '2027년 1월 15일'], ['1.15', '2027년 1월 15일'], ['12/31', '2026년 12월 31일'], ['12월 1일', '2026년 12월 1일'], ['20270115', '2027년 1월 15일'], ['2.30', '2.30']]) assert.equal(T.soon(x, now), y, x);
// 추천 퇴직일: 겹치는 날은 한 번만, 달 끝을 넘지 않는다
const d = (...a) => R.days(new Date(...a)).map(x => x[1]); assert.deepEqual(d(2026, 11, 28), ['2027년 1월 28일', '2027년 1월 31일']); assert.deepEqual(d(2027, 0, 31), ['2027년 2월 28일']); assert.deepEqual(d(2027, 2, 5), ['2027년 4월 5일', '2027년 3월 31일', '2027년 4월 30일']);
for (let i = 0; i < 800; i++) for (const [, t] of R.days(new Date(2026, 0, 1 + i))) assert.ok(T.parts(t) && R.left(t, new Date(2026, 0, 1 + i)) > 0, t);
// 사유에 맞는 도움말
for (const [w, k] of [['일신상의 사유', 'own'], ['회사의 권고', 'asked'], ['권고사직', 'asked'], ['구조조정', 'asked'], ['정년', 'end'], ['어머니 간병', 'care'], ['임금 체불', 'wrong'], ['새로운 도전', 'own']]) assert.equal(R.kind(w), k, w);
assert.equal(R.help({ why: '', leave: '' }, now).length, 0); assert.match(R.help({ why: '이직', leave: '2027년 1월 10일' }, now)[1], /13일 뒤 일요일.*한 달/); assert.doesNotMatch(R.help({ why: '이직', leave: '2027년 1월 31일' }, now)[1], /한 달/); assert.match(R.help({ why: '이직', leave: '2026년 12월 1일' }, now)[1], /지난 날짜/);
// 저장해 둔 것이 깨졌거나 남이 바꿨어도 모양이 맞는 것만 받는다
const b = R.blank(); assert.equal(R.any(b), false); assert.deepEqual(R.read(null), b); assert.equal(R.read({ v: 1, sign: 'https://a.b/c.png' }).sign, ''); assert.deepEqual(R.read({ v: 1, on: ['birth', 'x'] }).on, ['birth']); assert.deepEqual(R.read({ v: 1, boxes: ['과장', 3] }).boxes, ['과장', '팀장', '대표']); assert.equal(R.any(R.read({ v: 1, name: '가' })), true);
assert.equal(R.read({ v: 1, more: '가'.repeat(4000) }).more.length, 4000); assert.deepEqual([R.read({ v: 1, fit: 2 }).fit, R.read({ v: 1, fit: 9 }).fit], [2, 0]);
// 글이 길면 날짜, 제출인, 받는 회사가 한 덩이로 다음 쪽에 간다. 덩이가 없으면 PDF에서 사라진다(2026-12-29)
const page = more => ({ querySelector: q => q === '.rs-more' && !more ? null : q }); assert.deepEqual(R.blocks(page(true)), [['.rs-title'], ['.rs-table'], ['.rs-say'], ['.rs-more', '.rs-more', false, null, true], ['.rs-date', '.rs-to']]); assert.deepEqual(R.blocks(page(false)).at(-1), ['.rs-date', '.rs-to']);
// 엔터로 줄을 바꿀 수 있는 칸은 저장할 종이에서도 줄이 바뀐다
const css = ['resign', 'iou', 'resume'].map(f => require('fs').readFileSync(`${__dirname}/../../design-system/tools/${f}.css`, 'utf8')).join('\n'); for (const q of ['.rs-more .cv-v', '.is-iou .iu-line .cv-v', '.cv-text', '.cv-lead']) assert.ok(css.split('\n').some(l => l.startsWith(q + '{') && l.includes('white-space:pre-wrap')), q);
// PDF 글꼴에 없는 글자는 따로 표시한다. 눈에 보이는 한 글자씩이고, 안 보이는 이음 글자는 뺀다
const has = new Set([...'김하늘()가각'].map(c => c.codePointAt(0))), G = w => T.glyphs(w, has).map(x => [x.t, x.ok, x.index]);
assert.deepEqual(G('김(金)'), [['김', true, 0], ['(', true, 1], ['金', false, 2], [')', true, 3]]); assert.deepEqual(G('가\u2060☎\ufe0f각').filter(x => x[0]), [['가', true, 0], ['☎', false, 2], ['각', true, 4]]); assert.deepEqual(G('👍🏻늘'), [['👍🏻', false, 0], ['늘', true, 4]]); assert.deepEqual(G('\u1100\u1161\u11a8'), [['각', true, 0]]);
console.log('사직서 검사 통과');
