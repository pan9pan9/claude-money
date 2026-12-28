// 위임장의 일 고르기와 도움말 검사: node tests/test-mandate.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), M = require('../site/mandate.js'), now = new Date(2026, 11, 28), car = M.KINDS[0].does, home = M.KINDS[1].does;
const S = o => M.read({ v: 1, ...o });
// 처음 고르면 채워지고, 다시 고르면 채워 준 말만 바뀐다. 쓴 것이 없어질 때만 true(되돌리기를 띄운다)
let s = M.blank(); assert.equal(M.any(s), false); assert.equal(M.choose(s, 'car'), false); assert.deepEqual(s.does, car); assert.equal(M.any(s), true); assert.equal(M.choose(s, 'home'), false); assert.deepEqual(s.does, home);
s.what = '서울시 마포구'; assert.equal(M.choose(s, 'car'), true); assert.equal(s.what, ''); s.does[0] = '폐차 신청'; assert.equal(M.choose(s, 'bank'), true); assert.notEqual(s.does[0], '폐차 신청');
// 고르기 전에 직접 쓴 말은 지우지 않는다
s = S({ does: ['택배 수령'] }); assert.equal(M.choose(s, 'take'), false); assert.deepEqual(s.does, ['택배 수령']); assert.equal(s.kind, 'take');
// 주민센터 서류는 종이를 바꾸지 않는다. 같은 것을 또 골라도 그대로
s = S({ kind: 'car', what: '12가 3456', does: car }); assert.equal(M.choose(s, 'office'), false); assert.deepEqual([s.what, s.does], ['12가 3456', car]); assert.equal(M.choose(s, 'office'), false); assert.equal(M.choose(s, '없는 일'), false); assert.equal(s.kind, 'office');
// 채워 준 말은 서로 나눠 쓰지 않는다
s = M.blank(); M.choose(s, 'car'); s.does.push('더'); assert.equal(M.KINDS[0].does.length, 3);
for (const k of M.KINDS) { assert.ok(k.name && k.help.length, k.id); if (k.id !== 'office') assert.ok(k.what && k.ph && k.does.length > 1, k.id); for (const h of k.help) if (h.links) for (const [, url] of h.links) assert.match(url, /^https:\/\/www\.law\.go\.kr\/법령\//); }
// 도움말
const text = (o, d = now) => M.help(S(o), d).filter(x => typeof x === 'string').join(' ');
assert.equal(text({}), ''); assert.match(text({ kind: 'reg' }), /인감도장.*3개월/); assert.match(text({ on: ['rrn'] }), /손으로 적으세요/); assert.match(text({ on: ['term'], until: '2026년 12월 27일' }), /이미 지났어요/); assert.equal(text({ on: ['term'], until: '2026년 12월 28일' }), ''); assert.equal(text({ until: '2026년 1월 1일' }), '');
assert.match(text({ b: { name: '김하늘' } }), /이름을 비운 채로/); assert.doesNotMatch(text({ b: { name: '김하늘' }, a: { name: '박서윤' } }), /비운/); assert.match(text({ who: 'firm', b: { co: '오후상점' } }), /비운/); assert.doesNotMatch(text({ who: 'firm', b: { name: '김하늘' } }), /비운/);
// 주민등록번호를 켜면 받는 칸이 없다. 회사로 바꿔도 개인으로 쓴 것은 남는다
for (const f of [M.giver, M.taker]) { assert.equal(f(S({ on: ['rrn'] })).flat().find(x => x[0] === '주민등록번호')[1], null); assert.equal(f(S({})).flat().some(x => x[0] === '주민등록번호'), false); }
s = S({ who: 'firm', b: { name: '김하늘', co: '오후상점' } }); assert.equal(s.b.name, '김하늘'); assert.equal(M.giver(s).flat().some(x => x[2] === 'name'), false); assert.match(M.say(s), /^당사는/); assert.match(M.say(S({})), /^본인은/);
// 저장해 둔 것이 깨졌거나 남이 바꿨어도 모양이 맞는 것만 받는다
const b = M.blank(); assert.deepEqual(M.read(null), b); assert.deepEqual(M.read({ v: 2, what: '가' }), b); s = M.read({ v: 1, kind: 'x', does: [3, '가', null], a: '나', b: { name: 5 }, sign: 'https://a.b/c.png', on: ['to', 'x', 'term'], fit: 9, who: 'x' }); assert.deepEqual(s.does, ['가']); assert.deepEqual([s.kind, s.a.name, s.b.name, s.sign, s.fit, s.who], ['', '', '', '', 0, 'me']); assert.deepEqual(s.on, ['term', 'to']); assert.deepEqual(M.read({ v: 1, does: [] }).does, ['']); assert.equal(M.read({ v: 1, does: Array(50).fill('가') }).does.length, 50); assert.equal(M.read({ v: 1, does: ['가'.repeat(3000)] }).does[0].length, 3000);
assert.deepEqual(M.filled(S({ does: [' 가 ', '', '나'] })), ['가', '나']);
console.log('위임장 검사 통과');
