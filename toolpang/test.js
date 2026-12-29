const assert = require('assert'), c = require('./site/calc.js');
assert.equal(c.pay(10700, 40).month, 2236300);
assert.equal(c.pay(10700, 40).monthHours, 209);
assert.equal(c.pay(10700, 20).holiday, 42800);
assert.equal(c.pay(9000, 15).holiday, 27000);
assert.equal(c.pay(10700, 14.5).holiday, 0);
assert.deepEqual(c.withholding(1000000), { income: 30000, local: 3000, total: 33000, net: 967000 });
assert.equal(c.kmong(3500000).net, 3039650);
assert.equal(c.kmong(50000).net, 39165);
assert.equal(c.kmong(700000).service, 114800);
const n = require('./site/nutrition.js'), k = (item, o = {}) => { const r = n.check({ item, maker: 'maker', sales: 'under', ...o }); return r.need + '/' + (r.since || ''); };
assert.equal(k('떡류'), 'yes/2026년 1월 1일');
assert.equal(k('떡류', { maker: 'instant' }), 'no/');
assert.equal(k('버터류'), 'later/2028년 1월 1일');
assert.equal(k('버터류', { sales: 'over' }), 'yes/2026년 1월 1일');
assert.equal(k('버터류', { sales: 'none' }), 'ask/');
assert.equal(k('빵류'), 'yes/이미 의무');
assert.equal(k('배추김치가 아닌 김치'), 'no/');
assert.equal(k('떡류', { small: true }), 'no/');
assert.equal(k('떡류', { material: true }), 'no/');
const names = n.ITEMS.flatMap(g => g[1].map(i => i[0])); assert.equal(new Set(names).size, names.length);
const d = require('./site/disclosure.js');
for (const kind in d.KINDS) for (const place in d.PLACES) for (const brand of ['', '부업셈']) for (const [name, x] of d.make({ kind, place, brand, ai: true }).list)
  if (name !== 'AI 가상인물') assert.deepEqual(d.check(x), [], x); // 만들어 주는 문구는 스스로의 확인도 통과해야 한다
for (const ok of ['소정의 수수료를 지급받음', '협찬 받았음', '유료 광고', '무료 상품', '디스카운트 받는 대가로 작성', '소정의 원고료를 지급받았지만, 저의 솔직한 후기입니다', 'Sponsored 협찬', '광고 (AD)']) assert.deepEqual(d.check(ok), [], ok);
for (const bad of ['소정의 수수료를 지급받을 수 있음', '체험단', '일주일 동안 사용해 보았음', '이 글은 정보/홍보성 글임', '선물', '부업셈에서 보내주셨어요', 'AD', '#Sponsored', 'Collabo', '이 글은 광고가 아닙니다']) assert.ok(d.check(bad).length, bad);
assert.equal(d.check(' '), null);
assert.equal(d.make({ kind: 'money', place: 'blog', brand: '부업셈' }).list[0][1], '부업셈에서 원고료를 지급받아 작성한 광고입니다.');
assert.deepEqual(c.withholding(1000000, 2), { income: 20000, local: 2000, total: 22000, net: 978000 });
assert.equal(c.otherIncome(1000000).net, 912000);
assert.equal(c.otherIncome(125000).total, 0);
assert.equal(c.otherIncome(125001).total, 11000);
assert.equal(c.otherIncome(100000).net, 100000);
// 상금은 경비 80%라 25만 원까지, 경품은 경비가 없어 5만 원까지 세금이 없다(소득세법 시행령 제87조, 소득세법 제84조)
assert.equal(c.otherIncome(1000000, 'prize').total, 44000); assert.equal(c.otherIncome(250000, 'prize').total, 0); assert.equal(c.otherIncome(250010, 'prize').total, 11000); assert.equal(c.otherIncome(1000000, 'gift').total, 220000); assert.equal(c.otherIncome(50000, 'gift').total, 0);
// 받을 돈에서 거꾸로: 그만큼 들어오는 가장 작은 금액이다
assert.equal(c.grossFor(1000000, 3), 1034120); assert.equal(c.grossFor(1000000, 2), 1022480); assert.equal(c.otherFor(912000), 999980); assert.equal(c.otherFor(125000), 125000); assert.equal(c.otherFor(200000, 'prize'), 200000);
for (let w = 1; w < 3e6; w += 9973) { for (const p of [2, 3]) { const g = c.grossFor(w, p); assert.ok(c.withholding(g, p).net >= w); for (let k = 1; k < 60 && k < g; k++) assert.ok(c.withholding(g - k, p).net < w, w + ' ' + k); } const k = c.kmongFor(w); assert.ok(c.kmong(k).net >= w && c.kmong(k - 1).net < w, 'kmong ' + w); for (const t in c.OTHER) { const g = c.otherFor(w, t); assert.ok(c.otherIncome(g, t).net >= w); if (w > c.freeUpTo(t)) assert.ok(g > c.freeUpTo(t) && c.otherIncome(g - 60, t).net < w || g - 60 <= c.freeUpTo(t), t + w); } }
// 5월 종합소득세 어림. 3,000만 원, 940909: 경비 64.1% 1,923만 → 소득 1,077만 - 본인 150만 = 927만 × 6% = 556,200 - 7만 = 486,200. 5,000만 원은 넘는 1,000만에 49.7%
assert.deepEqual(c.may({ income: 3e7, code: 940909, family: 1, percent: 3 }), { expense: 19230000, profit: 10770000, base: 9270000, tax: 486200, local: 48620, paid: 990000, back: 455180 });
assert.equal(c.may({ income: 5e7, code: 940909, family: 1, percent: 3 }).expense, 30610000); assert.equal(c.may({ income: 1e7, code: 940909, family: 1, percent: 2 }).back, 209000 + 11000 - c.may({ income: 1e7, code: 940909, family: 1, percent: 2 }).tax * 1.1);
{ const { levy } = require('./site/settle.js'); for (const b of [0, 1, 14e6, 14000001, 5e7, 88e6, 1e8, 15e7, 3e8, 5e8, 11e8]) assert.equal(c.levy(b), levy(b), 'levy ' + b); for (const [k, [name, low, high]] of Object.entries(c.WORK)) assert.ok(/^940\d{3}$/.test(k) && name && low > high && low < 90, k); }
assert.deepEqual(c.priceFor(10000, 3000, 10, 20), { price: 18580, charge: 1858, profit: 3722, margin: 20 });
assert.equal(c.priceFor(7000, 0, 10, 20).price, 10000);
assert.equal(c.priceFor(1000, 0, 60, 40), null);
assert.equal(c.profitAt(12000, 10000, 0, 0).margin, 16.7);
for (let cost = 100; cost < 60000; cost += 137) for (const m of [5, 12.5, 30]) { const r = c.priceFor(cost, 2500, 10.8, m); assert.ok(r.profit / r.price * 100 >= m - 0.05, cost + '/' + m); }
const al = require('./site/allergy.js'), now = x => al.scan(x).now.join();
assert.equal(now('밀가루, 설탕, 버터, 달걀, 아몬드가루, 소금'), '알류,우유,밀');
assert.deepEqual(al.scan('참기름, 들깨가루, 캐슈넛, 아몬드').later, ['참깨', '들깨', '아몬드', '캐슈너트']);
assert.equal(now('메밀가루 30%, 정제수'), '메밀');
assert.equal(now('메밀국수(메밀 30%, 밀 70%)'), '메밀,밀');
assert.equal(now('땅콩, 완두콩, 강낭콩'), '땅콩');
assert.equal(now('굴소스, 전복'), '조개류(굴, 전복)');
assert.equal(now('양조간장(탈지대두, 소맥)'), '대두,밀');
assert.equal(now('설탕, 정제소금, 고춧가루, 마늘'), '');
assert.equal(now('참게장, 간장게장'), '대두,게');
assert.equal(now('멸치, 무게, 버터넛스쿼시, 밀크시슬'), '');
for (const [name] of al.NOW) assert.ok(al.scan(name).now.length, name);
// 세미콜론이나 중괄호가 빠져 규칙 둘이 한 줄에 붙은 곳. 2026-12-28에 편집기 종이(.sheet)가 이렇게 사라져 커서가 글자와 어긋났다
{ const x = require('fs'), root = require('path').join(__dirname, '../design-system'), bad = [];
  for (const f of x.readdirSync(root, { recursive: true }).filter(f => String(f).endsWith('.css'))) for (const [, body] of x.readFileSync(root + '/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\{([^{}]*)\}/g))
    for (const d of body.split(';')) { let t = d.trim().replace(/"[^"]*"/g, 'x'); for (let was = ''; was !== t;) { was = t; t = t.replace(/\([^()]*\)/g, 'x'); } if (t && !/^[-\w]+\s*:[^:]+$/.test(t)) bad.push(`${f}: ${d.trim().slice(0, 120)}`); }
  assert.deepEqual(bad, [], '붙어 버린 규칙'); }
// 디자인 시스템 규칙(design-system/DESIGN_SYSTEM.md). 어기면 어느 파일 몇째 줄인지 알려 준다. 화면이 실제로 깨졌는지는 skills/ui-check.mjs가 본다
const css = require('fs').readFileSync(__dirname + '/site/style.css', 'utf8');
{ const fs = require('fs'), DS = __dirname + '/../design-system/', files = ['components.css', 'layout.css', 'parts.css', ...fs.readdirSync(DS + 'tools').filter(f => f.endsWith('.css')).map(f => 'tools/' + f)], bad = [];
  const WIDE = ['(max-width:767px)', '(max-width:1023px)', '(min-width:768px) and (max-width:1023px)'];
  for (const f of files) fs.readFileSync(DS + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).split('\n').forEach((line, i) => { const say = t => bad.push(`${f}:${i + 1} ${t}`);
    for (const m of line.matchAll(/@media ([^{]*)/g)) if (/width/.test(m[1]) && !WIDE.includes(m[1].trim())) say(`폭 기준은 767·768·1023만 쓴다: ${m[1].trim()}`);
    for (const m of line.matchAll(/font-size:\s*([^;}]+)/g)) if (!/^(var\(|inherit)/.test(m[1]) && !line.includes('.ink{') && !line.includes('#typer')) say(`글씨 크기는 토큰만 쓴다: ${m[1]}`);
    if (/#[0-9a-f]{3,8}\b(?=[^{}]*[;}])/i.test(line.replace(/^[^{]*\{/, '')) && !/#000\b/.test(line)) say('색 번호 대신 토큰을 쓴다');
    for (const m of line.matchAll(/(?:^|[^\w-])((?:margin|padding|(?:row-|column-)?gap)(?:-[a-z-]+)?):\s*([^;}]+)/g)) if (/\d(px|r?em)\b/.test(m[2].replace(/var\([^)]*\)/g, '').replace(/calc\(50vw - \d+px\)/, ''))) say(`여백은 토큰만 쓴다: ${m[1]}:${m[2]}`);
    for (const m of line.matchAll(/(?:^|[^\w-])border(?:-(?:top|right|left))?:\s*([^;}]+)/g)) if (!/^(0|none|inherit)/.test(m[1].trim()) && !/dashed/.test(m[1]) && !line.includes('.grip{') && !line.includes('.t-grid i{')) say(`테두리를 두르지 않는다(줄 사이 border-bottom만 된다). 여백이나 바탕색으로 나눈다: border:${m[1]}`);
    for (const m of line.matchAll(/border-radius:\s*([^;}]+)/g)) if (!/var\(|^(50%|0|2px|16px)$/.test(m[1].trim())) say(`모서리는 토큰만 쓴다: ${m[1]}`); });
  assert.deepEqual(bad, []);
  // 도구 쪽은 '도구 → 설명글과 옆 목록' 틀을 지킨다
  for (const f of fs.readdirSync(__dirname + '/site').filter(f => f.endsWith('.html') && !/^(index|about|privacy|404)\./.test(f))) { const h = fs.readFileSync(__dirname + '/site/' + f, 'utf8'); assert.equal(h.split('class="below"').length, 2, f); assert.equal(h.split('class="side"').length, 2, f); assert.equal(h.split('<div').length, h.split('</div>').length, f + ': div 짝이 안 맞음'); } }
// 정의되지 않은 디자인 값을 쓰면 여백이 사라지므로 막는다
const defined = new Set(css.match(/--ds-[\w-]+(?=\s*:)/g));
assert.deepEqual([...new Set([...css.matchAll(/var\((--ds-[\w-]+)\)/g)].map(m => m[1]))].filter(v => !defined.has(v)), []);
for (const f of require('fs').readdirSync(__dirname + '/site').filter(f => f.endsWith('.html'))) assert.ok(!/>undefined</.test(require('fs').readFileSync(__dirname + '/site/' + f, 'utf8')), f);
const cnt = c.count('가나 ab\r\n1'); assert.deepEqual(cnt, { all: 7, bare: 5, line: 1, words: 3, neis: 11, euc: 9 });
assert.equal(c.count('가'.repeat(500)).neis, 1500); assert.equal(c.count('').words, 0); assert.equal(c.count('👍').all, 1);
const cp = require('./site/compress.js'), qr = require('./site/qr.js');
{ const j = [0xff, 0xd8, 0xff, 0xe0, 0, 3, 7, 0xff, 0xe1, 0, 4, 1, 2, 0xff, 0xe2, 0, 2, 0xff, 0xdb, 0, 3, 9, 0xff, 0xda, 0, 2, 5, 0xff, 0xe1, 0xff, 0xd9];
  assert.deepEqual([...cp.bareJpeg(Uint8Array.from(j))], [0xff, 0xd8, 0xff, 0xe0, 0, 3, 7, 0xff, 0xdb, 0, 3, 9, 0xff, 0xda, 0, 2, 5, 0xff, 0xe1, 0xff, 0xd9]); }
{ // 다섯 가지 방식으로 저장한 줄이 모두 원래 값으로 돌아오는지
  const w = 4, n = 3, row = w * n, raw = Uint8Array.from({ length: row * 5 }, (_, i) => i * 37 % 256), enc = [];
  for (let y = 0; y < 5; y++) { enc.push(y); for (let x = 0; x < row; x++) { const g = (r, c) => r < 0 || c < 0 ? 0 : raw[r * row + c], A = g(y, x - n), B = g(y - 1, x), C = x >= n ? g(y - 1, x - n) : 0, p = A + B - C, near = [A, B, C].reduce((m, v) => Math.abs(p - v) < Math.abs(p - m) ? v : m); enc.push((raw[y * row + x] - [0, A, B, A + B >> 1, near][y] + 256) % 256); } }
  assert.deepEqual([...cp.unfilter(Uint8Array.from(enc), w, 5, n)], [...raw]); assert.equal(cp.unfilter(new Uint8Array(3), w, 5, n), null); }
assert.equal(qr.payload('link', { link: ' tool.pangpang.me/a?b=1 ' }), 'https://tool.pangpang.me/a?b=1'); assert.equal(qr.payload('link', { link: 'http://a.kr' }), 'http://a.kr'); assert.equal(qr.payload('link', {}), '');
assert.equal(qr.payload('wifi', { ssid: '가게;2층', pass: 'a:b"c\\' }), 'WIFI:T:WPA;S:가게\\;2층;P:a\\:b\\"c\\\\;;'); assert.equal(qr.payload('wifi', { ssid: 'x', pass: '' }), 'WIFI:T:nopass;S:x;;');
assert.equal(qr.payload('tel', { tel: '010-1234-5678' }), 'tel:01012345678'); assert.match(qr.payload('card', { name: '홍길동', phone: '010-1', org: 'A, B' }), /FN:홍길동\r\nORG:A\\, B\r\nTEL;TYPE=CELL:0101\r\nEND:VCARD$/);
assert.ok(qr.readable('#000000', '#ffffff')); assert.ok(!qr.readable('#ffffff', '#000000')); assert.ok(!qr.readable('#ffe45c', '#ffffff')); assert.equal(qr.path(3, (r, c) => r === 0 || c === 2), 'M4 4h3v1h-3zM6 5h1v1h-1zM6 6h1v1h-1z');
{ const C = require('./site/color.js');
  for (const [i, o] of [['#1C2742', '#1c2742'], ['1c2742', '#1c2742'], ['#abc', '#aabbcc'], ['28, 39, 66', '#1c2742'], ['rgb(28 39 66)', '#1c2742'], ['300,1,1', null], ['#12', null], ['', null]]) assert.equal(C.parse(i), o, i);
  assert.equal(C.hex(...C.rgb('#0a0b0c')), '#0a0b0c'); assert.equal(Math.round(C.contrast('#ffffff', '#000000')), 21); assert.deepEqual(C.top([10, 20, 30, 255, 10, 20, 30, 255, 250, 0, 0, 255, 0, 255, 0, 0], 4), ['#0a141e', '#fa0000']);
  for (const i of Object.keys(qr.INKS)) for (const b of Object.keys(qr.BACKS)) assert.ok(qr.readable(i, b), i + ' ' + b); }
const ed = require('./site/edit.js');
{ const w = (s, x, w, o) => ({ s, x, y: 100, w, size: 10, font: 'f', ...o }), l = ed.lines([w('계약', 0, 20), w('금액', 24, 20), w('100', 90, 15), w('원', 105, 10), w('B', 0, 8, { y: 120 }), w('C', 8, 8, { y: 120, font: 'g' }), w(' ', 0, 5, { y: 140 })]);
  assert.deepEqual(l.map(i => i.s), ['계약 금액', '100원', 'B', 'C']); assert.equal(l[0].w, 44); }
{ const px = (n, ...c) => Array(n).fill([...c, 255]).flat(); assert.deepEqual(ed.colors([...px(90, 255, 255, 255), ...px(10, 0, 0, 160)]), { back: '#ffffff', ink: '#0000a0' }); assert.equal(ed.colors(px(50, 250, 250, 250)).ink, '#111111'); }
{ const m = [0, 1.5, 1.5, 0, 10, 20], i = ed.inverse(m), [x, y] = [7, 9], X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; assert.ok(Math.abs(i[0] * X + i[2] * Y + i[4] - x) < 1e-9 && Math.abs(i[1] * X + i[3] * Y + i[5] - y) < 1e-9); }
{ // 한글 편집: 입력칸이 바뀐 곳, 표 칸 자리, 낱말 고르기
  const h = require('./site/hwp-edit.js'), body = h.spot({ sectionIndex: 0, paragraphIndex: 3, charOffset: 2 }), c = h.spot({ sectionIndex: 0, paragraphIndex: 0, charOffset: 1, parentParaIndex: 5, cellPath: [{ controlIndex: 0, cellIndex: 2, cellParaIndex: 1 }] });
  assert.deepEqual(h.diff('안녕하', '안녕한'), { at: 2, cut: 1, put: '한' }); assert.deepEqual(h.diff('😀가', '😀가\n'), { at: 2, cut: 0, put: '\n' }); assert.deepEqual(h.diff('가가', '가'), { at: 1, cut: 1, put: '' });
  assert.equal(body.path, undefined); assert.equal(h.spot({ sectionIndex: 0, paragraphIndex: 29, charOffset: 1, cellPath: [[0, 0, 0]] }).para, 29); assert.equal(c.para, 1); assert.equal(h.at(c, 4, 0).path[0].cellParaIndex, 4); assert.equal(c.path[0].cellParaIndex, 1);
  assert.ok(h.same(c, h.at(c, 9, 9))); assert.ok(!h.same(c, body)); assert.ok(!h.same(c, { ...c, path: [{ controlIndex: 0, cellIndex: 3, cellParaIndex: 1 }] })); assert.deepEqual(h.order(h.at(body, 4, 0), body).map(p => p.para), [3, 4]);
  // 서명란 찾기: 이름 옆 괄호와 ㊞만. '서명 생략', '날인합니다', '(인적사항)'은 아님
  const sg = s => h.signs(s).map(i => [...s].slice(i.a, i.b).join(''));
  for (const [s, o] of [['신청인: 홍길동 (서명 또는 인)', ['(서명 또는 인)']], ['😀 김철수 (인)', ['(인)']], ['보호자 (서명/인) 학생 (인)', ['(서명/인)', '(인)']], ['㊞ 홍', ['㊞']], ['( 서  명 )', ['( 서  명 )']], ['서 명 :      ', ['서 명 :']], ['위와 같이 서명 또는 날인합니다.', []], ['(서명 생략)', []], ['(인적사항) (인원)', []], ['(서명하여 제출)', []], ['확인)', []]]) assert.deepEqual(sg(s), o, s);
  assert.deepEqual(h.word('안녕 세계', 4), [3, 5]); assert.deepEqual(h.word('가, 나', 1), [0, 1]); }
{ // 서명: 그림자 진 종이에서 도장만 남기기, 투명한 그림 알아보기, 둘레 자르기
  const S = require('./site/sign.js'), W = 120, H = 90, d = new Uint8ClampedArray(W * H * 4), at = (x, y) => [...d.slice((y * W + x) * 4, (y * W + x) * 4 + 4)];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const dim = 1 - x / W * .35, on = Math.abs(Math.hypot(x - 60, y - 45) - 24) < 3, c = on ? [200, 35, 44] : [233, 228, 216]; for (let k = 0; k < 3; k++) d[i + k] = c[k] * dim; d[i + 3] = 255; }
  assert.ok(!S.clear(d)); S.lift(d, W, H); assert.ok(S.clear(d));
  for (const [x, y] of [[2, 2], [117, 87], [60, 45], [110, 10]]) assert.equal(at(x, y)[3], 0, x + ',' + y);
  for (const [x, y] of [[36, 45], [84, 45], [60, 21]]) { const [r, g, , a] = at(x, y); assert.ok(a > 230 && r > g + 90, x + ',' + y + ' ' + at(x, y)); }
  const b = S.bounds(d, W, H); assert.ok(Math.abs(b.x - 34) < 3 && Math.abs(b.y - 19) < 3 && Math.abs(b.w - 53) < 5 && Math.abs(b.h - 53) < 5, JSON.stringify(b)); assert.equal(S.bounds(new Uint8ClampedArray(400), 10, 10), null); }
{ // 달력: 공휴일·음력 자료가 서로 맞는지, 엑셀 파일이 열리는지
  const C = require('./site/calendar.js'), fs = require('fs'), day = d => C.num(...d.split('-').map(Number));
  for (const [y, Y] of Object.entries(C.YEARS)) {
    Y.lunar.forEach(([s, m, n], i) => { const next = Y.lunar[i + 1]; if (next) { assert.equal(day(s) + n, day(next[0]), y + ' 음력 ' + m + '월'); assert.ok(next[1] === m || next[1] === m % 12 + 1); } });
    assert.ok(day(Y.lunar[0][0]) <= C.num(+y, 1, 1)); { const [s, , n] = Y.lunar.at(-1); assert.ok(day(s) + n > C.num(+y, 12, 31)); }
    const at = name => { const k = Object.keys(Y.off).find(k => Y.off[k] === name) || Object.keys(Y.days).find(k => Y.days[k] === name), l = C.lunar(+y, +y, ...k.split('-').map(Number)); return l.m + '.' + l.d; };
    for (const [name, moon] of [['설날', '1.1'], ['정월대보름', '1.15'], ['부처님오신날', '4.8'], ['단오', '5.5'], ['추석', '8.15']]) assert.equal(at(name), moon, name);
    for (const [k, name] of Object.entries({ '1-1': '신정', '3-1': '삼일절', '5-1': '노동절', '5-5': '어린이날', '6-6': '현충일', '7-17': '제헌절', '8-15': '광복절', '10-3': '개천절', '10-9': '한글날', '12-25': '성탄절' })) assert.equal(Y.off[k], name); }
  let rest = 0; for (let m = 1; m <= 12; m++) for (const c of C.grid(2027, m).flat()) if (!c.out) { const l = C.look({ year: 2027, marks: {} }, c); if (l.red || c.w === 6) rest++; }
  assert.equal(rest, 119); assert.equal(C.breaks(2027).length, 10); // 주 5일제 쉬는 날과 3일 이상 연휴(2027년)
  assert.deepEqual(C.mark(2027, [{ name: 'a', m: 8, d: 15, moon: true }, { name: 'b', m: 12, d: 20, moon: true }, { name: 'c', m: 2, d: 30 }, { name: 'd', m: 5, d: 15 }]), { '9-15': ['a'], '1-27': ['b'], '5-15': ['d'] });
  const o = { year: 2027, span: 'month', way: 'wide', look: 'line', start: 0, paper: 'a4', ink: '#1c2742', moon: true, days: true, marks: { '9-15': ['엄마 <생신> & 약속'] }, photos: [] }, f = require('path').join(require('os').tmpdir(), 'toolpang-cal-' + process.pid + '.xlsx');
  fs.writeFileSync(f, Buffer.concat(require('./site/papers.js').zip(C.sheets(o))));
  try { assert.equal(require('child_process').execFileSync('python3', ['-I', '-c', 'import sys,zipfile,xml.dom.minidom as d;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;[d.parseString(z.read(n)) for n in z.namelist()];print(sum(n.startswith("xl/worksheets/sheet") for n in z.namelist()))', f]).toString().trim(), '12'); } finally { fs.unlinkSync(f); }
  const h = fs.readFileSync(__dirname + '/site/calendar.html', 'utf8'); assert.ok(h.includes('<td>9월 14일(화) ~ 16일(목)</td><td>추석</td>')); assert.equal(fs.readFileSync(__dirname + '/site/img/2027-calendar.png').readUInt32BE(16), 1786); }
{ // 연봉 실수령액: 간이세액표(2026. 2. 27. 개정) 표본과 요율
  const S = require('./site/salary.js'), R = S.rows();
  assert.equal(R.length, 646); assert.equal(R[0][0], 770); assert.equal(R.at(-1)[1], 10000);
  R.forEach((r, i) => { assert.equal(r.length, 13); if (i) assert.equal(r[0], R[i - 1][1]); for (let n = 3; n < 13; n++) assert.ok(r[n] <= r[n - 1]); });
  for (const [m, list] of [[3200000, [91460, 73960, 38540, 33290, 28040]], [3519999, [127220, 102220, 62460, 49340, 37630]], [9990000, [1503990, 1428170, 1198650]], [1e7, [1507400, 1431570, 1200840]]]) list.forEach((t, i) => assert.equal(S.tax(m, i + 1), t, m + ' ' + (i + 1)));
  assert.equal(S.tax(760000), 0); assert.equal(S.tax(3500000, 4, 2), 3510); assert.equal(S.tax(3500000, 5, 3), 0);
  for (const [m, add] of [[14e6, 1397000], [28e6, 1397000 + 5213600], [30e6, 7394600], [45e6, 13394600], [87e6, 31034600]]) { assert.equal(S.tax(m), 1507400 + add, m); assert.ok(S.tax(m + 1000) - S.tax(m) < 460); }
  const p = S.pay({ month: 3000000 }); assert.deepEqual([p.pension, p.health, p.care, p.job], [150000, 107850, 14990, 27000]); assert.equal(p.net, 3000000 - p.total); assert.equal(p.local, Math.floor(p.income / 100) * 10);
  assert.equal(S.pay({ month: 1e7 }).pension, 329500); assert.equal(S.pay({ month: 3e6, year: 2026 }).pension, 142500); assert.equal(S.pay({ month: 3e6, job: 10 }).job, 30000);
  assert.equal(S.monthly(39000000, true), 3000000); assert.equal(S.pay({ month: 100000, free: 200000 }).total, 0);
  let last = 0; for (let y = 12e6; y < 3e8; y += 1e6) { const n = S.pay({ month: S.monthly(y), free: 200000 }).net; assert.ok(n > last, y + ' 연봉이 오르면 실수령액도 올라야 한다'); last = n; }
  const h = require('fs').readFileSync(__dirname + '/site/salary.html', 'utf8'); assert.equal((h.match(/data-pay="/g) || []).length, 67); assert.ok(h.includes('<strong>' + S.pay({ month: S.monthly(5e7), free: 200000 }).net.toLocaleString('ko-KR') + '</strong>')); }
const pa = require('./site/papers.js'), by = s => Uint8Array.from(s, ch => ch.charCodeAt(0));
{ // 연말정산. 아래 줄들은 2026-12-26(앞의 여덟)과 12-29(뒤의 넷)에 홈택스 '2026년 귀속 연말정산 자동계산'에 같은 숫자를 넣어 나온 결정세액, 소득세 차액, 지방소득세 차액
  const T = require('./site/settle.js'), some = { credit: 13e6, debit: 8e6, culture: 8e5, market: 7e5, transit: 9e5, own: 12e5, family: 8e5, baby: 1e6, rent: 6e6, annuity: 2e6, insurance: 15e5, pension: 2374560, health: 2483520 };
  const bare = { wage: 36e6, pension: 0, health: 0, paid: 1e5 }, gifts = { hometown: 3e5, church: 4e6, other: 5e5 }, more = { politics: 3e5, hometown: 2e5, church: 6e6, pension: 0, health: 0 }, home = { lease: 5e6, mortgage: 9e6, saving: 3e6 };
  for (const [o, ...want] of [
    [{ wage: 5e7, pension: 0, health: 0, paid: 2607840 }, 3387500, -779660, -77960],
    [{ ...some, wage: 5e7, paid: 2607840 }, 470538, 2137300, 213730],
    [{ ...some, wage: 78e6, paid: 7e6 }, 5880860, 1119140, 111910],
    [{ ...some, wage: 78e6, paid: 7e6, spouse: 1, older: 2, seventy: 1 }, 3681288, 3318710, 331870],
    [bare, 1471500, -1371500, -137150],
    [{ ...bare, ...gifts }, 1004841, -904840, -90480],
    [{ ...bare, ...gifts, small: 70 }, 0, 100000, 10000],
    [{ ...bare, hometown: 3e5 }, 1325591, -1225590, -122550],
    // 아래 넷은 2026-12-29에 견준 것. 정치자금, 자녀와 한부모, 혼인, 출산, 교육비, 전세대출, 주택담보대출, 청약
    [{ ...bare, paid: 1e6, politics: 3e5 }, 1350591, -350590, -35050],
    [{ ...more, wage: 6e7, paid: 6e6 }, 3989432, 2010560, 201050],
    [{ ...more, ...home, wage: 6e7, paid: 6e6, older: 2, lone: 'parent', wed: 1 }, 509432, 5490560, 549050],
    [{ ...more, ...home, wage: 9e7, paid: 1e7, older: 1, younger: 1, lone: 'parent', wed: 1, born: 5e5, me: 2e6, school: [{ kind: 'school', amount: 4e6 }, { kind: 'college', amount: 5e6 }] }, 4058182, 5941810, 594180]
  ]) { const r = T.settle(o); assert.deepEqual([r.due, r.backTax, r.backLocal], want); assert.equal(r.back, r.backTax + r.backLocal); }
  { const r = T.settle({ ...bare, small: 70 }); assert.equal(r.cutJob, 1622250); assert.equal(r.credits.earned, 214800); assert.equal(T.settle({ ...some, wage: 5e7 }).credits.medical, 375000); }
  // 법에 적힌 금액
  for (const [w, d] of [[5e6, 35e5], [15e6, 75e5], [45e6, 12e6], [1e8, 1475e4], [5e8, 2e7]]) assert.equal(T.earned(w), d);
  for (const [b, x] of [[14e6, 84e4], [5e7, 624e4], [88e6, 1536e4], [15e7, 3706e4], [3e8, 9406e4], [5e8, 17406e4], [1e9, 38406e4]]) assert.equal(T.levy(b), x);
  for (const [w, c] of [[33e6, 74e4], [43e6, 66e4], [7e7, 66e4], [72e6, 5e5], [12e7, 5e5], [13e7, 2e5]]) assert.equal(T.earnedCredit(1e7, w), c);
  assert.deepEqual([0, 1, 2, 3, 4].map(T.kidsCredit), [0, 25e4, 55e4, 95e4, 135e4]); assert.equal(T.home(1e5), 90909); assert.equal(T.home(2e5), 130909);
  assert.equal(T.pensionCredit(55e6, 9e6, 0), 9e5); assert.equal(T.pensionCredit(56e6, 6e6, 9e6), 108e4); assert.equal(T.rentCredit(55e6, 2e7), 17e5); assert.equal(T.rentCredit(8e7, 1e7), 15e5); assert.equal(T.rentCredit(80000001, 1e7), 0);
  assert.equal(T.card(6e7, { credit: 15e6, debit: 0, culture: 0, market: 0, transit: 0 }, 0).amount, 0); assert.deepEqual([0, 1, 2, 3].map(k => T.card(5e7, { credit: 1e8, debit: 0, culture: 0, market: 0, transit: 0 }, k).amount), [3e6, 35e5, 4e6, 4e6]); assert.equal(T.card(9e7, { credit: 1e8, debit: 0, culture: 0, market: 1e7, transit: 0 }, 2).amount, 5e6);
  // 무엇을 더 넣어도 낼 세금이 늘거나 0보다 작아지지 않고, 묶음이 줄인 세금은 0 이상이다
  let seed = 7; const any = n => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 4000; i++) { const o = { wage: 1e6 + any(15e7), older: any(3), younger: any(2), spouse: any(2), small: [0, 70, 90][any(3)] };
    for (const k of ['credit', 'debit', 'culture', 'market', 'transit', 'rent', 'saving', 'lease', 'mortgage', 'annuity', 'irp', 'insurance', 'own', 'family', 'baby', 'me', 'other', 'hometown', 'church']) if (any(2)) o[k] = any(12e6);
    const r = T.settle(o); assert.ok(r.due >= 0 && Number.isInteger(r.due) && Number.isInteger(r.back) && r.base >= 0, JSON.stringify(o));
    for (const k of ['credit', 'debit', 'market', 'transit', 'rent', 'annuity', 'irp', 'insurance', 'own', 'me', 'spouse', 'older']) assert.ok(T.settle({ ...o, [k]: (o[k] || 0) + (k === 'spouse' || k === 'older' ? 1 : 1e6) }).due <= r.due + 1, k + JSON.stringify(o));
    assert.ok(T.saved(o, ['credit', 'debit', 'culture', 'market', 'transit']) >= 0); }
  const h = require('fs').readFileSync(__dirname + '/site/year-end-tax.html', 'utf8'), js = h.slice(h.indexOf('const v=id'));
  for (const [, id] of js.matchAll(/\$\('([a-z0-9-]+)'\)/g)) assert.ok(h.includes(`id="${id}"`), '없는 칸 ' + id);
  for (const id of ['credit', 'debit', 'culture', 'market', 'transit', 'rent', 'saving', 'lease', 'mortgage', 'annuity', 'irp', 'insurance', 'own', 'family', 'baby', 'me', 'church', 'other', 'politics', 'hometown', 'mate', 'matecredit', 'matedebit', 'matecut', 'pair', 'older', 'younger', 'sixty', 'seventy', 'disabled', 'born', 'limit']) assert.ok(h.includes(`id="${id}"`), id);
  assert.ok(h.indexOf('/salary.js') < h.indexOf('/settle.js'));
  assert.equal(T.settle({ wage: 4146226, older: 2, transit: 11343404 }).card, 4122739); // 소수 오차로 1원 모자라던 경우
  // 엑셀 파일: 수식이 셈한 값이 계산기와 같은지 임의의 경우로 견준다. 진짜 엑셀에서도 40가지를 견줬다(2026-12-26)
  const X = require('./site/settle-xlsx.js'), B = require('./site/xlsx.js'), P = require('./site/papers.js'), money = ['credit', 'debit', 'culture', 'market', 'transit', 'rent', 'saving', 'lease', 'mortgage', 'annuity', 'irp', 'insurance', 'own', 'family', 'baby', 'me', 'other', 'politics', 'hometown', 'church'];
  const inBook = (o, more = {}) => { const { all, at } = X.sheets(o); for (const [k, v] of Object.entries(more)) all[0].cells.get(at[k][1]).v = v; const read = B.calc(all); return k => read(...at[k]); };
  for (let i = 0; i < 1500; i++) {
    const o = { wage: 1e6 + any(any(4) ? 12e7 : 14e8), older: any(4), younger: any(3), spouse: any(2), sixty: any(3), seventy: any(3), disabled: any(2), small: [0, 0, 70, 90][any(4)], born: [0, 3e5, 5e5, 7e5][any(4)], wed: any(2), lone: ['', 'parent', 'woman'][any(3)], limit: [2e7, 18e6, 8e6, 6e6][any(4)], school: Array.from({ length: any(6) }, () => ({ kind: any(2) ? 'school' : 'college', amount: any(12e6) })) };
    for (const k of money) if (any(5) < 2) o[k] = any(k === 'credit' ? 4e7 : 15e6); for (const k of ['paid', 'pension', 'health']) if (!any(3)) o[k] = any(5e6);
    const a = T.settle(o), c = a.credits, get = inBook(o), want = { back: a.back, due: a.due, local: a.local, paid: a.paid, base: a.base, tax1: a.tax, cutJob: a.cutJob, income: a.income, people: a.people, pensionUsed: a.pension, house: a.house, card: a.card, over: a.over, earnedCredit: c.earned, kidsCredit: c.kids, pensionCredit: c.pension, politicsCredit: c.politics, hometownCredit: c.hometown, insured: c.insurance || 0, medical: c.medical || 0, teach: c.teach || 0, gift: c.gift || 0, rentCredit: c.rent || 0, basic: c.basic || 0 };
    for (const k in want) assert.ok(get(k) === want[k] || (!get(k) && !want[k]), `${k} 엑셀 ${get(k)} 계산기 ${want[k]} ${JSON.stringify(o)}`);
  }
  // 받은 파일에서 칸을 고쳐도 맞고, 총급여를 지워도 오류가 나지 않는다
  { const get = inBook({ wage: 4e7 }, { wage: 5e7, credit: 2e7, rent: 6e6, spouse: '있음', small: '그 밖 70%' }); assert.equal(get('back'), T.settle({ wage: 5e7, credit: 2e7, rent: 6e6, spouse: 1, small: 70 }).back); assert.equal(inBook({ wage: 4e7 }, { wage: null })('back'), 0); }
  { const fs = require('fs'), f = require('path').join(require('os').tmpdir(), 'toolpang-tax-' + process.pid + '.xlsx'); fs.writeFileSync(f, Buffer.concat(P.zip(X.files({ wage: 5e7, credit: 2e7 }))));
    try { assert.equal(require('child_process').execFileSync('python3', ['-I', '-c', 'import sys,zipfile,xml.dom.minidom as d;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;[d.parseString(z.read(n)) for n in z.namelist()];print(sum(n.startswith("xl/worksheets/sheet") for n in z.namelist()), z.read("xl/worksheets/sheet1.xml").decode().count("NaN"))', f]).toString().trim(), '4 0'); } finally { fs.unlinkSync(f); } } }
assert.equal(pa.kind(by('%PDF-1.7'), 'a.jpg'), 'pdf');
assert.equal(pa.kind(by('\xff\xd8\xff\xe0'), 'a'), 'image');
assert.equal(pa.kind(by('\0\0\0\x18ftypheic'), 'IMG.HEIC'), 'heic');
assert.equal(pa.kind(by('PK\x03\x04'), '이력서.hwpx'), 'hwp');
assert.equal(pa.kind(by('PK\x03\x04mimetypeapplication/hwp+zip'), '이름없음'), 'hwp');
assert.equal(pa.kind(by('PK\x03\x04'), 'a.docx'), 'office');
assert.equal(pa.kind(by('hello'), 'a.txt'), 'unknown');
assert.equal(pa.size(1234567), '1.2MB'); assert.equal(pa.size(199400), '199KB'); assert.equal(pa.size(10), '1KB');
assert.equal(pa.safeName('../이력서:최종.pdf', 'x'), '..이력서최종'); assert.equal(pa.safeName(' ??? ', '제출서류'), '제출서류');
for (const [w, h] of [[3000, 2000], [1000, 4000], [500, 500]]) { const b = pa.a4(w, h); assert.ok(b.x >= 23.9 && b.y >= 23.9 && Math.abs(b.w / b.h - w / h) < 1e-9 && (w > h) === (b.W > b.H)); }
assert.deepEqual(pa.range('1-3, 5 7~8', 9), [1, 2, 3, 5, 7, 8]); assert.deepEqual(pa.range('3,1,3', 5), [1, 3]); assert.deepEqual(pa.range('', 5), []);
for (const bad of ['0', '6', '3-1', 'a', '1-', '2-9']) assert.equal(pa.range(bad, 5), null, bad);
assert.equal(pa.ranges([5, 1, 2, 3, 9, 8]), '1-3, 5, 8-9'); assert.equal(pa.crc32(by('123456789')), 0xcbf43926);
{ const z = Buffer.concat(pa.zip([{ name: '한글_1.txt', bytes: by('hello') }, { name: 'b.txt', bytes: by('') }])), t = require('path').join(require('os').tmpdir(), 'toolpang-' + process.pid + '.zip');
  require('fs').writeFileSync(t, z); try { assert.match(require('child_process').execFileSync('python3', ['-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(ascii(z.namelist()),z.read(z.namelist()[0]))', t]).toString(), /\\ud55c\\uae00_1\.txt.*b\.txt.*hello/); } finally { require('fs').unlinkSync(t); } }
// 오래 걸리는 뽑기 도구 검사는 따로, 차례대로 돌린다. 하나라도 틀리면 이 검사도 실패한다
for (const f of require('fs').readdirSync(__dirname + '/tests').filter(f => /^test-.+\.js$/.test(f))) if (require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, 'tests', f)], { stdio: 'inherit' }).status !== 0) process.exitCode = 1; // tests/에 넣으면 저절로 돌린다. 한 번에 하나씩. 동시에 켜면 맥이 멈칫한다
(async () => {
const enc = async q => ({ size: Math.round(q * 400000), q });
let r = await pa.bestQuality(enc, 200000, .1); assert.ok(r.size <= 200000 && r.size > 190000);
r = await pa.bestQuality(enc, 500000, .1); assert.equal(r.q, .95);
r = await pa.bestQuality(enc, 1000, .1); assert.equal(r.q, .1);
{ // 색 고르기는 공통 부품만 쓴다
  const dir = __dirname + '/site/', fs = require('fs');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) { const h = fs.readFileSync(dir + f, 'utf8'), n = (h.match(/type="color"/g) || []).length; assert.equal((h.match(/data-wheel/g) || []).length, n, f); if (n) assert.ok(h.includes('<script src="/color.js">'), f); } }
{ // 구글 검색에 나오는 이름과 아이콘: 이름 정보는 첫 화면에만 하나
  const read = f => require('fs').readFileSync(__dirname + '/site/' + f), home = read('index.html').toString(), site = [...home.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1])).filter(o => o['@type'] === 'WebSite');
  assert.equal(site.length, 1); assert.equal(site[0].name, '도구팡'); assert.equal(site[0].url, 'https://tool.pangpang.me/'); assert.ok(!read('pdf-merge.html').toString().includes('"WebSite"'));
  assert.ok(home.includes('<link rel="icon" href="/favicon.ico"')); assert.deepEqual([...read('favicon.ico').subarray(0, 8)], [0, 0, 1, 0, 1, 0, 48, 48]); assert.equal(read('icon-192.png').readUInt32BE(16), 192); }
{ // 방문 수: 모든 쪽에 하나씩, '세지 않기'를 먼저 읽고 나서 센다
  const fs = require('fs'), dir = __dirname + '/site/';
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) { const h = fs.readFileSync(dir + f, 'utf8'); assert.equal(h.split('static.cloudflareinsights.com/beacon.min.js').length, 2, f); assert.ok(h.includes("!localStorage.getItem('nocount')"), f); }
  const h = fs.readFileSync(dir + 'privacy.html', 'utf8'); assert.ok(h.indexOf("setItem('nocount'") < h.indexOf('beacon.min.js')); }
console.log('모든 검사 통과');
})().catch(e => { console.error(e); process.exit(1); });

{ // 펼친 단추는 숨긴 select와 값이 같아야 한다
  const at = __dirname + '/site/', x = require('fs');
  for (const f of x.readdirSync(at).filter(f => f.endsWith('.html'))) {
    const h = x.readFileSync(at + f, 'utf8');
    for (const [, id, b] of h.matchAll(/data-seg="([a-z]+)"[^>]*>([\s\S]*?)<\/div>/g)) { const s = new RegExp(`<select id="${id}" hidden>([\\s\\S]*?)</select>`).exec(h); assert.deepEqual([...b.matchAll(/data-v="([^"]*)"/g)].map(m => m[1]), [...s[1].matchAll(/value="([^"]*)"/g)].map(m => m[1]), f + ' ' + id); }
  } }
{ // 링크를 붙였을 때 보이는 그림이 쪽마다 있어야 한다. 없으면 `node og.js`
  const x = require('fs'), at = __dirname + '/site/';
  for (const f of x.readdirSync(at).filter(f => f.endsWith('.html') && f !== '404.html')) { const m = /og:image" content="https:\/\/tool\.pangpang\.me(\/og\/[a-z0-9-]+\.png)"/.exec(x.readFileSync(at + f, 'utf8')); assert.ok(m, f + ' 미리보기 그림 없음'); assert.ok(x.existsSync(at + m[1]), m[1]); } }
{ // 앱 설치 정보: 아이콘과 파일을 여는 쪽이 실제로 있어야 한다
  const at = __dirname + '/site', x = require('fs'), m = JSON.parse(x.readFileSync(at + '/app.webmanifest', 'utf8'));
  for (const i of m.icons) assert.equal(x.readFileSync(at + i.src).readUInt32BE(16) + 'x' + x.readFileSync(at + i.src).readUInt32BE(20), i.sizes);
  for (const u of [...m.file_handlers.map(h => h.action), ...m.shortcuts.map(s => s.url)]) assert.ok(x.existsSync(at + u + '.html'), u); }
const fs = require('fs');
for (const f of fs.readdirSync(__dirname + '/site').filter(f => /\.(html|xml|txt)$/.test(f))) {
  const s = fs.readFileSync(__dirname + '/site/' + f, 'utf8');
  assert.equal(s.split('bueopsem.pages.dev').length - 1, f.endsWith('.html') ? 1 : 0, f + ': 옛 주소는 넘겨 주는 코드에만 있어야 한다');
}
console.log('주소 검사 통과');
