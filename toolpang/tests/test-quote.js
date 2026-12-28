// 견적서 셈과 엑셀 수식 검사: node tests/test-quote.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), T = require('../site/sheet.js'), Q = require('../site/quote.js'), X = require('../site/quote-xlsx.js'), Book = require('../site/xlsx.js'), S = o => Q.read({ v: 1, ...o }), it = (name, qty, price, spec = '') => ({ name, spec, qty, price });
// 쓴 금액 읽기
for (const [v, n] of [['1,100,000', 1100000], ['110만', 1100000], ['1억 2천만', 120000000], ['5만 5천원', 55000], ['₩30000', 30000], ['1.5만', 15000], ['3천5백', 3500], ['-40,000', -40000], ['0', 0], ['협의', null], ['', null], ['10만원정', 100000], ['1만2만', null], ['만', null], ['2억', 200000000]]) assert.equal(T.won(v), n, v);
for (const [n, t] of [[1100000, '일백일십만'], [10000000, '일천만'], [123456789, '일억이천삼백사십오만육천칠백팔십구'], [100000001, '일억일'], [1e12, '일조'], [0, '영'], [10, '일십']]) assert.equal(T.hangul(n), t);
assert.equal(T.bizno('1234567890'), '123-45-67890'); assert.equal(T.bizno('12345'), '12345'); assert.deepEqual(T.after(2026, 12, 31, 2), [2027, 2, 28]); assert.deepEqual(T.after(2028, 1, 31, 1), [2028, 2, 29]);
// 수량과 단위, 줄의 금액
assert.deepEqual(Q.count('1식'), [1, '식']); assert.deepEqual(Q.count('12.5 평'), [12.5, '평']); assert.deepEqual(Q.count('1,200'), [1200, '']); assert.equal(Q.count('약간'), null);
assert.equal(Q.amount(it('', '3', '1,000')), 3000); assert.equal(Q.amount(it('', '', '1,000')), 1000); assert.equal(Q.amount(it('', '약간', '1,000')), null); assert.equal(Q.amount(it('', '3', '')), null); assert.equal(Q.amount(it('', '1.1', '15')), 17); assert.equal(Q.amount(it('할인', '', '-5만')), -50000);
// 부가세: 별도는 더하고 원 아래는 버린다. 포함은 나눠서 더하면 쓴 금액이 된다
const sum = (vat, ...p) => { const { supply, vat: v, total } = Q.sums(S({ vat, items: p.map(x => it('가', '', String(x))) })); return [supply, v, total]; };
assert.deepEqual(sum('out', 1000000), [1000000, 100000, 1100000]); assert.deepEqual(sum('in', 1100000), [1000000, 100000, 1100000]); assert.deepEqual(sum('none', 1000000), [1000000, 0, 1000000]); assert.deepEqual(sum('out', 12345), [12345, 1234, 13579]); for (const n of [1, 99, 12345, 999999]) assert.equal(sum('in', n)[2], n);
assert.equal(Q.spell(1100000), '일금 일백일십만 원정'); assert.equal(Q.spell(0), '');
// 새로 쓰면 공급자와 도장만 남는다. 그것밖에 없으면 다 지운다
const from = { co: '하늘디자인', no: '', ceo: '', addr: '', phone: '', mail: '' }, seal = 'data:image/png;base64,AAAA', full = S({ to: '오후상점', from, sign: seal, vat: 'in', items: [it('로고', '1', '300,000')] }), next = Q.again(full); assert.equal(next.from.co, '하늘디자인'); assert.equal(next.sign, seal); assert.equal(next.vat, 'in'); assert.equal(next.to, ''); assert.equal(next.items.some(Q.full), false); assert.equal(Q.again(next), null); assert.equal(Q.again(S({ to: '오후상점' })), null); assert.notEqual(next.from, full.from);
// 엑셀에서 붙여 넣기
assert.equal(Q.pasted('그냥 글'), null); assert.deepEqual(Q.pasted('품목\t수량\t단가\r\n로고\t2\t300000\r\n\r\n'), [it('로고', '2', '300,000')]); assert.deepEqual(Q.pasted('로고\tA4\t1식\t30만'), [it('로고', '1식', '300,000', 'A4')]); assert.deepEqual(Q.pasted('로고\t30만'), [it('로고', '', '300,000')]);
// 저장해 둔 것이 깨졌어도 모양이 맞는 것만 받는다
assert.deepEqual(Q.read(null), Q.blank()); const bad = S({ items: [3, { name: 4, price: '1' }], sign: 'https://a.b/c.png', vat: 'x', from: '가', fit: 9 }); assert.deepEqual([bad.items.length, bad.items[1].name, bad.items[1].price, bad.sign, bad.vat, bad.from.co, bad.fit], [2, '', '1', '', 'out', '', 0]); assert.equal(Q.any(S({})), false);
// 엑셀 수식이 화면의 셈과 같다. 줄을 고쳐도 따라온다. '='로 시작하는 글은 수식이 되지 않는다
for (const vat of ['out', 'in', 'none']) for (const items of [[], [it('로고', '2', '300,001'), it('촬영', '1.5시간', '33,333'), it('할인', '', '-1만')], [it('=1+1', '약간', '5만'), it('가', '3', '협의'), it('나', '7', '12,345')], Array.from({ length: 40 }, (_, i) => it('품목' + i, String(i + 1), '1,111'))]) {
  const s = S({ vat, items, memo: '가\n나', to: '<오후> & "상점"' }), [x] = X.sheets(s), v = Book.calc([x]), n = Q.sums(s); assert.deepEqual([v('견적서', x.supply), v('견적서', x.vat), v('견적서', x.total), v('견적서', 'E11'), v('견적서', 'B11')], [n.supply, n.vat, n.total, n.total, n.total]); assert.equal(x.cells.get('A14').f, undefined);
  x.cells.set('D14', { v: 1000 }); x.cells.set('C14', { v: 2 }); if (!items.length) { const again = Book.calc([x]); assert.equal(again('견적서', x.supply), vat === 'in' ? 1818 : 2000); }
  const xml = new TextDecoder().decode(X.make(s).find(f => /sheet1/.test(f.name)).bytes); assert.ok(xml.includes('&#60;오후&#62; &#38; &#34;상점&#34; 귀하')); assert.ok(!/undefined|NaN/.test(xml));
}
// 긴 이름, 건명, 비고는 줄 높이가 늘어난다. 한 줄이면 그대로다. 엑셀 한 줄은 409까지라 긴 비고는 나눠 담고 글은 다 남는다
const memo = Array.from({ length: 90 }, (_, i) => `【${i}】 비고`).join('\n') + '\n' + '운반비와 폐기물 처리비가 들어 있습니다. '.repeat(120), [big] = X.sheets(S({ to: '오후상점', title: '2027년 상반기 전국 매장 간판과 홈페이지, 배달 앱 메뉴판 새 단장 작업', memo, items: [it('로고', '1', '300,000'), it('지하 1층부터 옥상까지 전체 매장 바깥 간판 철거와 폐기물 처리, 새 간판 제작과 설치', '1', '1'), it('간판', '1', '1', '스테인리스, 채널 LED, 야간 작업, 두 줄')] }));
assert.deepEqual([big.tall[14], big.tall[15] >= 58, big.tall[16] >= 41, big.tall[5] >= 41, big.tall[6] || 18], [24, true, true, true, 18]); assert.ok(Object.values(big.tall).every(h => h <= 409));
const notes = [...big.cells].filter(([k, c]) => /^A/.test(k) && +k.slice(1) > 24 && c.v && c.v !== '비고' && !/부가세/.test(c.v)); assert.ok(notes.length > 1 && notes.every(([k, c]) => big.tall[k.slice(1)] >= Math.min(409, c.v.split('\n').length * 16))); assert.equal(notes.map(([, c]) => c.v).join('').replace(/\s/g, ''), memo.replace(/\s/g, ''));
// 비운 칸은 이름도 빠지고, 빈 양식에는 다 있다
const label = (s, none) => [...X.sheets(s, none)[0].cells.values()].map(c => c.v).filter(v => /^(건명|유효기간|견적번호|비고|상호|이메일|대표자)/.test(v || '')).map(v => v.trim()); assert.deepEqual(label(S({ to: '오후상점', title: '로고', from })), ['건명   로고', '상호', '대표자']); assert.deepEqual(label(Q.blank(), true), ['건명', '유효기간', '견적번호', '상호', '대표자', '이메일', '비고']);
// 엑셀에서 많이 붙여도 새로 고친 뒤에 남는다
assert.equal(S({ items: Array.from({ length: 400 }, () => it('가', '1', '1')), memo: '가'.repeat(9000) }).items.length, 400); assert.equal(S({ memo: '가'.repeat(9000) }).memo.length, 9000);
console.log('견적서 검사 통과');
