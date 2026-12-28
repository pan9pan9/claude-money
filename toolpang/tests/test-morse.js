// 모스부호 셈 검사. node test.js가 함께 돌린다
const assert = require('assert'), M = require('../site/morse.js'), back = (s, l) => M.decode(M.encode(s).code, l).text;
// 별표 1의 표가 그대로인지. 한글끼리, 영어·숫자·기호끼리 겹치는 부호가 없다
for (const set of [{ ...M.CONS, ...M.VOWS }, { ...M.ALPHA, ...M.DIGIT, ...M.SIGN }, { ...M.CONS, ...M.VOWS, ...M.DIGIT, ...M.SIGN }]) assert.equal(new Set(Object.values(set)).size, Object.keys(set).length);
assert.deepEqual([Object.keys(M.CONS).length, Object.keys(M.VOWS).length, Object.keys(M.ALPHA).length, Object.keys(M.DIGIT).length], [14, 12, 26, 10]);
assert.equal(Object.values(M.CONS).join(' '), '.-.. ..-. -... ...- -- .-- --. -.- .--. -.-. -..- --.. --- .---'); assert.equal(Object.values(M.VOWS).join(' '), '. .. - ... .- -. .... .-. -.. ..- --.- -.--');
// 글 → 부호
assert.equal(M.encode('SOS').code, '... --- ...'); assert.equal(M.encode('사랑').code, '--. . ...- . -.-'); assert.equal(M.encode('꽃').code, '.-.. .-.. .- -.-.'); assert.equal(M.encode('왜 값').code, '-.- .- --.- / .-.. . .-- --.'); assert.equal(M.encode('얘예').code, '-.- .. ..- -.- ... ..-');
assert.equal(M.encode('hi\nyou').code, '.... ..\n-.-- --- ..-'); assert.equal(M.encode('2%').code, '..--- -....- ----- -..-. -----'); assert.equal(M.encode('A’ｂ').code, '.- .----. -...'); assert.deepEqual(M.encode('가漢나😀').lost, ['漢', '😀']); assert.equal(M.encode('가'.normalize('NFD')).code, M.encode('가').code); assert.equal(M.encode('   ').code, '');
// 부호로 쓴 글인지, 여러 모양의 점과 줄
assert.equal(M.clean('… —- …'), '... --- ...'); assert.equal(M.clean('... ——— ...'), '... --- ...');
for (const s of ['... --- ...', '・・・ －－－ ・・・', '···/---', 'ㆍ ㅡ', '– . –', '…']) assert.ok(M.isCode(s), s); for (const s of ['', 'SOS', '안녕.', '- 가', '/', '010-1234', '   ']) assert.ok(!M.isCode(s), s);
assert.equal(M.decode('・・・ ーーー ・・・').text, 'SOS'); assert.equal(M.decode('...---...').text, 'SOS'); assert.equal(M.decode('.... ..   -.-- --- ..-').text, 'HI YOU'); assert.equal(M.decode('.... .. | -.--\n---').text, 'HI Y\nO'); assert.deepEqual(M.decode('.- .-.-.-.- -').lost, ['.-.-.-.-']);
// 한글 낱자를 다시 글자로: 낱자가 하나로만 모이는 말, 된소리, 겹받침, 겹모음, 웃음
for (const s of ['안녕하세요', '사랑해', '학교', '꽃', '없습니다', '있어요', '읽다', '할까 말까', '진짜 오빠', '닭꼬치 먹고 싶다', '많이 앉아 읽어 삶 값 넓다 핥다 읊다 몫', '왜 웬 뒤 얘기 예의 의사', '깎고 볶고 섞고', '빨리 와', '어떻게 바꿔요 어디까지', '집에 가는 길에 떡볶이 사 와', '생일 축하해 선물은 책상 위에 있어', '보고 싶다 내일 또 만나', '우리 같이 저녁 먹을래', '2027년 3월 1일 (토) 10:30', '아ㅋㅋㅋ', '너무 슬퍼 ㅠㅠ', '도와주세요']) assert.equal(back(s), s, s);
// 현대 한글 11,172자는 혼자 쓰면 모두 되돌아온다
for (let i = 0; i < 11172; i++) { const c = String.fromCharCode(0xac00 + i); assert.equal(back(c, 'ko'), c); }
// 두 글자를 붙여 쓴 것은 여러 답 가운데 하나로 꼭 나온다
{ let s = 11; const r = n => (s = s * 48271 % 2147483647) % n; for (let k = 0; k < 20000; k++) { const w = String.fromCharCode(0xac00 + r(11172), 0xac00 + r(11172)), d = M.decode(M.encode(w).code, 'ko').lines[0][0], keys = Object.keys(d.sets); if (d.text === w) continue; assert.equal(keys.length, 1, w + ' ' + d.text); assert.ok(Array.from({ length: d.sets[keys[0]].n }, (_, i) => M.decode(M.encode(w).code, 'ko', { '0.0': { [keys[0]]: i } }).text).includes(w), w); } }
{ const c = M.encode('학교').code, d = M.decode(c).lines[0][0]; assert.deepEqual(d.sets, { 2: { at: 0, n: 2 } }); assert.equal(M.decode(c, 'auto', { '0.0': { 2: 1 } }).text, '하꾜'); }
// 말 고르기: 한글과 영어가 섞여도 낱말마다 알아차리고, 직접 고를 수도 있다
for (const s of ['HELLO WORLD', 'I LOVE YOU', 'A', '안녕 SOS 도와줘', 'SOS 2027']) assert.equal(back(s), s); assert.equal(M.decode('.-.. .').text, '가'); assert.equal(M.decode('.-.. .', 'en').text, 'LE'); assert.equal(M.decode('... --- ...', 'ko').text, 'ㅕ펴');
// 때: PARIS와 낱말 사이까지 점 50개 길이. 점 1, 줄 3, 글자 사이 3, 낱말 사이 7
{ const u = M.unit(20), cells = s => M.encode(s).lines; assert.ok(Math.abs(u - .06) < 1e-12); assert.ok(Math.abs(M.times(cells('PARIS'), 20).total / u - 43) < 1e-9); assert.ok(Math.abs(M.times(cells('PARIS P'), 20).on.find(e => e.cell === 5).at / u - 50) < 1e-9); assert.deepEqual(M.times(cells('ET\nE'), 20).on.map(e => [Math.round(e.at / u), Math.round(e.long / u)]), [[0, 1], [4, 3], [14, 1]]); assert.deepEqual(M.times(cells('가'), 20).on.map(e => [e.cell, e.part, e.sign]), [[0, 0, 0], [0, 0, 1], [0, 0, 2], [0, 0, 3], [0, 1, 0]]); }
// 번쩍임: 가장 빠르게 해도 어느 1초에도 세 번을 넘게 켜지지 않는다
for (const s of ['555555', 'HHHHH', 'EEEEEEE', 'SOS SOS', '우우우 야야야', '기계']) { const on = M.times(M.encode(s).lines, M.CALM).on; for (let i = 0; i + 3 < on.length; i++) assert.ok(on[i + 3].at - on[i].at > 1, s); }
// WAV: 머리글, 길이, 소리가 나는 곳과 조용한 곳
{ const t = M.times(M.encode('SOS').lines, 15), b = M.wav(t, 600), v = new DataView(b.buffer), n = v.getUint32(40, true) / 2, d = new Int16Array(b.buffer, 44), loud = (a, e) => Math.max(...d.slice(a * 22050 | 0, e * 22050 | 0).map(Math.abs)); assert.equal(String.fromCharCode(...b.slice(0, 4), ...b.slice(8, 15)), 'RIFFWAVEfmt'); assert.equal(v.getUint32(4, true), b.length - 8); assert.ok(Math.abs(n / 22050 - t.total - .3) < .001); assert.equal(loud(0, .099), 0); assert.ok(loud(.12, .16) > 18000); assert.equal(loud(.1 + .08 + .005, .1 + .16 - .005), 0); let z = 0; for (let i = 2250; i < 3800; i++) if (d[i] < 0 !== d[i + 1] < 0) z++; assert.ok(Math.abs(z / 2 / (1550 / 22050) - 600) < 20, z); }
// 눌러서 치기: 손 빠르기가 조금씩 달라져도 따라간다
{ const k = M.keyer(120); assert.equal([90, 130, 300, 420, 100, 380].map(m => k.press(m)).join(''), '..--.-'); const slow = M.keyer(120); for (let i = 0; i < 6; i++) { slow.press(200); slow.press(560); } assert.equal(slow.press(250), '.'); const fast = M.keyer(120); for (let i = 0; i < 8; i++) { fast.press(60); fast.press(250); } assert.equal(fast.press(160), '-'); }
console.log('모스부호 셈 통과');
