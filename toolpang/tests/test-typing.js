// 타자연습의 셈과 노선 자료 검사: node tests/test-typing.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), T = require('../site/typing.js'), M = require('../site/metro.js');
// 누르는 차례와 타수
assert.equal(T.keys('값'), 'ㄱㅏㅂㅅ'); assert.equal(T.keys('꿰'), 'ㄲㅜㅔ'); assert.equal(T.keys('의자 a1.'), 'ㅇㅡㅣㅈㅏ a1.'); assert.equal(T.keys('ㅘ'), 'ㅗㅏ'); assert.equal(T.keys('힣'), 'ㅎㅣㅎ');
// 쓰는 중인 글자: 받침이 다음 글자로 넘어가는 한글
{ const c = (w, g) => { const r = T.check(w, g); return [r.marks.join(''), r.live, r.hits]; };
  assert.deepEqual(c('가나', '간'), ['1', true, 3]); assert.deepEqual(c('가나', '각'), ['0', false, 0]); assert.deepEqual(c('가나', '가나'), ['11', false, 4]); assert.deepEqual(c('가나다', '거나'), ['01', false, 2]);
  assert.deepEqual(c('닭이', '달'), ['1', true, 3]); assert.deepEqual(c('달기', '닭'), ['1', true, 4]); assert.deepEqual(c('과', '고'), ['1', true, 2]); assert.deepEqual(c('a b', 'a '), ['11', false, 2]); assert.deepEqual(c('가', '가나'), ['1', false, 2]); }
// 정확도: 쓰는 중에는 세지 않고, 지우고 다시 치면 다시 센다
{ const t = T.tally(); for (const g of ['ㄱ', '거', '건', '거나', '거', '', 'ㄱ', '가', '간', '가나']) t.see('가나', g); t.see('가나', '가나', true); assert.deepEqual([t.right, t.wrong, t.rate()], [2, 1, 67]); assert.equal(T.tally().rate(), 100); }
assert.equal(T.speed(300, 60), 300); assert.equal(T.speed(10, 0), 0); assert.equal(T.clock(72.46), '1분 12초'); assert.equal(T.clock(9.99), '9.9초'); assert.equal(T.clock(60), '1분 0초'); assert.equal(T.clock(59.99), '59.9초');
// 노선 자료
assert.equal(M.length, 39); assert.equal(new Set(M.map(l => l.id)).size, 39); assert.equal(new Set(M.map(l => l.name)).size, 39);
for (const l of M) { assert.ok(l.stops.length >= 5, l.name); assert.equal(new Set(l.stops.map(s => s[0])).size, l.stops.length, l.name); for (const [n, y, x] of l.stops) { assert.match(n, /^[가-힣0-9.·]+$/, n); assert.ok(y > 34.9 && y < 38.3 && x > 126.3 && x < 129.6, n); } }
const L = id => M.find(l => l.id === id), at = (l, n) => { const i = l.stops.findIndex(s => s[0] === n); assert.ok(i >= 0, n); return i; }, names = (l, r) => r.map(i => l.stops[i][0]);
assert.equal(L('2').stops.length, 43); assert.deepEqual(names(L('2'), [0, 21, 42]), ['시청', '강남', '충정로']);
{ const n = L('bd').stops.map(s => s[0]); assert.equal(n.indexOf('부산원동'), n.indexOf('안락') + 1); assert.equal(n.indexOf('재송'), n.indexOf('안락') + 2); }
// 타는 역과 내리는 역
{ const l = L('2'), g = at(l, '강남'), h = at(l, '홍대입구'); assert.equal(T.ride(l, g, h).length, 18); assert.equal(T.ride(l, g, h, true).length, 27); assert.equal(T.shorter(l, g, h), false); assert.equal(T.shorter(l, h, g), true);
  assert.equal(T.ride(l, 0, 0).length, 43); assert.equal(new Set(T.ride(l, 5, 5, true)).size, 43); assert.deepEqual(names(l, T.ride(l, 42, 1)), ['충정로', '시청', '을지로입구']); assert.deepEqual(names(l, T.ride(l, 1, 42, true)), ['을지로입구', '시청', '충정로']);
  const k = L('3'); assert.deepEqual(names(k, T.ride(k, 2, 0)), ['정발산', '주엽', '대화']); assert.equal(T.ride(k, 4, 4).length, 1); assert.equal(T.shorter(k, 5, 1), false); }
// 이어서 치기: 받침이 다음 역으로 넘어가도 맞게 본다. 빈칸과 엔터는 쳐도 되고 안 쳐도 된다
{ const n = ['신도림', '사당', '전대·에버랜드', '4.19민주묘지'], a = g => { const r = T.along(n, g); return [r.at, r.ok, r.part, r.done]; };
  assert.deepEqual(a('신도'), [0, true, 5, false]); assert.deepEqual(a('신도림ㅅ'), [1, true, 1, false]); assert.deepEqual(a('신도림\n사당 '), [2, true, 0, false]); assert.deepEqual(a('신도링'), [0, false, 7, false]); assert.deepEqual(a('신도림사당전대에버랜드419민주묘지'), [4, true, 0, true]); assert.deepEqual(a('신도림사당전대·에버랜드4.19민주묘지'), [4, true, 0, true]);
  assert.equal(T.along(['이대', '아현'], '이댕').ok, true, '이대 뒤에 ㅇ을 치면 잠깐 이댕이 된다'); assert.equal(T.along(['이대', '아현'], '이댕').at, 1);
  assert.deepEqual(T.filled('전대·에버', 6), [1, 1, 1, .5, 0]); assert.deepEqual(T.filled('시청', 3), [1, .5]); assert.deepEqual(T.filled('시청', 0), [0, 0]); }
// 모든 노선을 한 글자씩 쳐서 끝까지 간다. 치는 동안 한 번도 틀렸다고 하지 않는다
for (const l of M) { const n = l.stops.map(s => s[0]); let g = ''; for (const c of n.map(T.plain).join('')) { g += c; assert.ok(T.along(n, g).ok, l.name + g); } assert.ok(T.along(n, g).done, l.name); }
// 떨어지는 낱말: 갈수록 빠르고, 짧은 낱말이 모자라지 않다
for (let i = 1; i < 30; i++) { const a = T.rain(i), b = T.rain(i + 1); assert.ok(b.fall <= a.fall && b.gap <= a.gap && b.long >= a.long && b.fall > 0); }
assert.equal(new Set(T.WORDS).size, T.WORDS.length); assert.ok(T.WORDS.filter(w => w.length <= 2).length >= 40); assert.ok(T.WORDS.every(w => /^[가-힣]{1,6}$/.test(w)));
assert.equal(new Set(T.KO).size, T.KO.length); assert.ok(T.KO.every(s => /^[가-힣 ]+\.$/.test(s) && s.length <= 32)); assert.ok(T.EN.every(s => /^[A-Za-z ,]+\.$/.test(s)));
assert.deepEqual([...T.mix([1, 2, 3, 4])].sort(), [1, 2, 3, 4]);
// 틀린 글쇠: 처음 어긋난 글쇠까지만 세고, 조금 쳐 본 것과 드물게 틀린 것은 약한 글자로 보지 않는다
assert.deepEqual(T.slip({}, '값', '갓'), { ㄱ: [1, 0], ㅏ: [1, 0], ㅂ: [1, 1] }); assert.deepEqual(T.slip({}, ' ', 'a'), {}); assert.deepEqual(T.pile({ ㄱ: [198, 40] }, { ㄱ: [4, 2], ㄴ: [1, 1] }), { ㄱ: [101, 21], ㄴ: [1, 1] });
assert.deepEqual(T.weak({ ㄱ: [10, 5], ㄴ: [4, 4], ㅏ: [100, 2], ㅂ: [10, 1], '.': [10, 9], a: [10, 9] }, 'ko'), ['ㄱ', 'ㅂ']); assert.deepEqual(T.weak({ ㄱ: [10, 5], a: [10, 9] }, 'en'), ['a']);
// 다음에 누를 글쇠
assert.deepEqual([T.press('가나', ''), T.press('가나', 'ㄱ'), T.press('가나', '가'), T.press('가나', '간'), T.press('가나', '가나'), T.press('가나', '거'), T.press('Hi', 'H')], ['ㄱ', 'ㅏ', 'ㄴ', 'ㅏ', '', null, 'i']);
assert.equal(T.BOARD.length, 30); assert.equal(new Set(T.BOARD.map(k => k.code)).size, 30); assert.deepEqual([T.find('ㄲ', 'ko').key.code, T.find('ㄲ', 'ko').shift, T.find('ㅏ', 'ko').shift, T.find('A', 'en').shift, T.find('1', 'ko')], ['KeyR', true, false, true, null]);
// 자리 연습: 같은 글쇠가 잇달아 나오지 않고, 그 단계의 글쇠만 나온다. 약한 글자가 하나뿐이어도 끝난다
for (const lang of ['ko', 'en']) { for (const stage of ['base', 'up', 'down', 'shift', 'all']) { const l = T.drill(stage, lang), set = stage === 'all' ? T.STAGES[lang].base + T.STAGES[lang].up + T.STAGES[lang].down : T.STAGES[lang][stage]; assert.equal(l.length, 40); assert.ok(l.every((c, i) => set.includes(c) && c !== l[i - 1] && T.find(c, lang)), stage); } assert.ok(T.drill('weak', lang, { only: [T.STAGES[lang].up[0]] }).filter(c => c === T.STAGES[lang].up[0]).length >= 10); }
// 내 글: 따옴표를 바꾸고 문장으로 나누고 긴 문장은 빈칸에서 자른다
assert.deepEqual(T.cut('첫 줄이에요. “둘째”예요…\n\n새 문단'), [['첫 줄이에요.', '"둘째"예요...'], ['새 문단']]); { const long = '가나다 '.repeat(60).trim(), l = T.cut(long)[0]; assert.ok(l.length > 1 && l.every(s => s.length <= 90)); assert.equal(l.join(' '), long); assert.equal(T.cut('가'.repeat(200))[0].join(''), '가'.repeat(200)); } assert.deepEqual(T.cut('  \n '), []); assert.deepEqual([T.open('가'), T.open('가.'), T.open('a')], [true, false, false]);
// 이어서 한 날과 다음 목표
{ let d = T.day(null, '2026-12-30'); assert.deepEqual(d, { d: '2026-12-30', n: 1, run: 1 }); d = T.day(d, '2026-12-30'); assert.equal(d.n, 2); d = T.day(T.day(d, '2026-12-31'), '2027-01-01'); assert.deepEqual(d, { d: '2027-01-01', n: 1, run: 3 }); assert.equal(T.day(d, '2027-01-03').run, 1); assert.deepEqual([T.aim(312), T.aim(350)], [350, 400]); }
// 긴 글: 자판으로 칠 수 있는 글자만 있고, 한글 문장은 한글로 끝나지 않는다(쓰는 중인 글자가 깨지지 않게)
{ const B = require('../site/typing-text.js'); assert.equal(new Set(B.map(b => b.id)).size, B.length); for (const b of B) { assert.ok(b.name && b.by && b.body.length, b.id); for (const l of b.body.flat()) { assert.ok(l === l.trim() && l.length <= 200 && !T.open(l), b.id + ': ' + l); assert.match(l, b.lang === 'ko' ? /^[가-힣0-9 .,!?"'()~-]+$/ : /^[ -~]+$/, b.id); } } }
console.log('타자연습 검사 통과');
