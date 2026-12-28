// 학점 계산기: 셈을 분수로 다시 해서 견주고, 학교가 공개한 예시와 표, 붙여 넣기, 엑셀 수식을 확인한다
const assert = require('assert'), G = require('../site/gpa.js'), B = require('../site/gpa-xlsx.js'), Book = require('../site/xlsx.js');
const row = (n, c, g, m = false, r = false) => ({ n, c: String(c), g, m, r }), T = (...rows) => ({ name: '', sum: false, rows });
const run = (terms, o = {}) => G.compute({ terms, ...o });
// 손으로 센 예: (3×4.5 + 3×4.0 + 2×3.5) ÷ 8 = 4.0625 → 4.06
{ const a = run([T(row('가', 3, 'A+', true), row('나', 3, 'A0'), row('다', 2, 'B+'), row('라', 1, 'P'), row('마', 3, 'NP'))]); assert.equal(a.all.gpa, 406); assert.equal(a.all.credit, 80); assert.equal(a.all.earned, 90); assert.equal(a.major.gpa, 450); }
// F는 평균에 들어가고 이수 학점에는 안 들어간다. 빼는 학교도 고를 수 있다
{ const t = [T(row('가', 3, 'A0'), row('나', 3, 'F'))]; assert.equal(run(t).all.gpa, 200); assert.equal(run(t).all.earned, 30); assert.equal(run(t, { skipF: true }).all.gpa, 400); }
// 재수강: 앞 학기의 같은 과목이 빠진다. 그 학기의 평점은 그대로 둔다
{ const a = run([T(row('미적분학 1', 3, 'D0'), row('영어', 2, 'A0')), T(row('미적분학1', 3, 'A0', false, true))]); assert.equal(a.all.gpa, 400); assert.equal(a.all.earned, 50); assert.equal(a.terms[0].gpa, 220); assert.deepEqual([...a.gone], ['0.0']);
  assert.deepEqual(run([T(row('물리', 3, 'C0', false, true))]).lost, [{ name: '물리', sum: false }]); assert.deepEqual(run([T(row('물리', 3, 'C0')), T(row('물리', 3, 'A0'))]).twice, ['물리']);
  // 두 번 재수강하면 앞의 둘이 모두 빠진다
  assert.equal(run([T(row('물리', 3, 'F')), T(row('물리', 3, 'C0', false, true)), T(row('물리', 3, 'A0', false, true))]).all.gpa, 400); }
// 평점만 넣은 학기
{ const a = run([{ name: '', sum: true, gpa: '3.5', credit: '60', mgpa: '3.8', mcredit: '20', rows: [] }, T(row('가', 3, 'A+', true))]); assert.equal(a.all.gpa, Math.round((3.5 * 60 + 13.5) / 63 * 100)); assert.equal(a.major.gpa, Math.round((3.8 * 20 + 13.5) / 23 * 100)); }
assert.deepEqual(run([T(row('가', 3, 'A-'))]).unknown, ['A-']); assert.equal(run([T(row('가', 3, 'A-'))], { custom: { 'A-': 380 } }).all.gpa, 380); assert.equal(run([T(row('가', 3, 'A-'))], { scale: '4.3' }).all.gpa, 370);
assert.equal(run([T()]).all.gpa, null);
// 무작위: 분수(BigInt)로 다시 셈한 값과 같은지
{ let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let k = 0; k < 4000; k++) { const scale = ['4.5', '4.3', '4.0'][rnd(3)], P = G.SCALES[scale].points, gs = Object.keys(P), rows = Array.from({ length: 1 + rnd(50) }, (_, i) => row('과목' + i, [.5, 1, 1.5, 2, 3, 4, 6][rnd(7)], gs[rnd(gs.length)]));
    let n = 0n, d = 0n; for (const r of rows) { n += BigInt(P[r.g]) * BigInt(Math.round(r.c * 2)); d += BigInt(Math.round(r.c * 2)); }
    const near = Number((2n * n + d) / (2n * d)), cut = Number(n / d); assert.equal(run([T(...rows)], { scale }).all.gpa, near); assert.equal(run([T(...rows)], { scale, how: 'cut' }).all.gpa, cut); } }
// 목표: 60학점에 3.40이고 60학점이 남았으면 4.0은 평균 4.60이 필요해서 안 된다. 3.9는 4.40
{ const now = { sum: 340 * 600, credit: 600 }, P = G.points('4.5'); const a = G.need(now, 400, 600, P); assert.equal(a.ok, false); assert.equal(a.avg, 460); assert.equal(a.best, 395); const b = G.need(now, 390, 600, P); assert.ok(b.ok); assert.equal(b.avg, 440); assert.deepEqual(b.mix, [['A+', 16], ['A0', 4]]);
  assert.ok(G.need(now, 100, 600, P).done); assert.equal(G.need(now, 390, 0, P), null);
  // 알려 준 묶음으로 실제로 목표가 되고, 한 과목만 낮춰도 안 되는지
  for (let t = 200; t <= 440; t += 7) for (const [s, c, r] of [[300, 300, 300], [377, 840, 480], [250, 180, 1020]]) { const w = { sum: s * c, credit: c }, x = G.need(w, t, r, P); if (!x.mix) continue; const n = x.mix.reduce((a, m) => a + m[1], 0); assert.equal(n, r / 30); const sum = x.mix.reduce((a, m) => a + P[m[0]] * m[1] * 30, w.sum); assert.ok(sum >= t * (c + r), `${t} ${s}`); if (x.mix.length === 2) assert.ok(sum - (P[x.mix[0][0]] - P[x.mix[1][0]]) * 30 < t * (c + r), `넉넉함 ${t} ${s}`); } }
// 백분율: 학교가 공개한 예시와 표의 값
const pc = (how, p) => G.percent(how, p, 450);
assert.equal(pc('ajou', 324), 87.4); assert.equal(pc('ajou', 450), 100); assert.equal(pc('ajou', 99), null); assert.equal(pc('snu', 430), 100); assert.equal(pc('snu', 300), 87);
for (const [p, v] of [[430, 100], [400, 97.7], [399, 97.3], [370, 94.8], [369, 94.2], [330, 90.6], [300, 87.4], [299, 86.9], [250, 81.5], [231, 79.5], [195, 75.8], [160, 72.3], [100, 66.1], [51, 61], [15, 57.3], [0, 55.8]]) assert.equal(pc('ewha', p), v, 'ewha ' + p);
for (const [p, v] of [[450, 100], [449, 99], [420, 97], [401, 95], [400, 94], [390, 94], [351, 90], [350, 89], [301, 85], [300, 84], [201, 75], [151, 70], [101, 65], [100, null]]) assert.equal(pc('pusan45', p), v, 'pusan45 ' + p);
for (const [p, v] of [[430, 100], [401, 97], [400, 96], [371, 94], [370, 93], [331, 90], [330, 89], [301, 87], [300, 86], [271, 84], [231, 80], [230, 79], [171, 74], [131, 70], [130, 69], [101, 67]]) assert.equal(pc('pusan43', p), v, 'pusan43 ' + p);
assert.equal(G.percent('ratio', 360, 450), 80);
// 붙여 넣기
const flat = t => G.parse(t).terms.map(x => [x.name, ...x.rows.map(r => [r.n, r.c, r.g, (r.m ? '전' : '') + (r.r ? '재' : '')].join('/'))]);
// 머리줄에 번호나 코드 칸이 앞에 있어도 이름은 과목명에서, 이수년도·이수학기가 있어도 학기와 전공을 읽는다
for (const code of ['교과목번호', '과목코드', '교과목코드', '과목번호', '학수번호']) assert.deepEqual(flat(`${code}\t과목명\t이수구분\t학점\t등급\nCSE1001\t자료구조\t전공필수\t3\tA+`), [['', '자료구조/3/A+/전']], code);
assert.deepEqual(flat('이수년도\t이수학기\t이수구분\t과목코드\t교과목명\t학점\t등급\n2025\t1\t전공필수\tCSE1001\t자료구조\t3\tA+\n2025\t2\t교양선택\tGE1\t글쓰기\t2\tB0'), [['2025년 1학기', '자료구조/3/A+/전'], ['2025년 2학기', '글쓰기/2/B0/']]);
assert.deepEqual(flat('과목구분\t과목명\t이수학점\t성적\n전공\t회계원리\t3\tA0'), [['', '회계원리/3/A0/전']]);
assert.deepEqual(flat('2025학년도 1학기\n전공필수\t자료구조\t3\tA+\t4.5\n교양선택\t글쓰기와 토론\t2\tB0\n2025학년도 2학기\nCSE2010 운영체제 3 A0\n미적분학 2 3 C+\n캡스톤 디자인 1 P\n일반물리학 실험 1 A- 재수강'), [['2025년 1학기', '자료구조/3/A+/전', '글쓰기와 토론/2/B0/'], ['2025년 2학기', '운영체제/3/A0/', '미적분학 2/3/C+/', '캡스톤 디자인/1/P/', '일반물리학 실험/1/A-/재']]);
assert.deepEqual(flat('년도\t학기\t이수구분\t과목명\t학점\t등급\t평점\n2024\t1\t전공필수\t선형대수\t3\tA-\t3.7\n2024\t여름학기\t교양\t영어회화 I\t1.5\tP\t'), [['2024년 1학기', '선형대수/3/A-/전'], ['2024년 여름학기', '영어회화 I/1.5/P/']]);
assert.deepEqual(flat('기초프로그래밍 3 A+\n경제학원론 3학점 F'), [['', '기초프로그래밍/3/A+/', '경제학원론/3/F/']]); assert.deepEqual(flat('안녕하세요'), []);
for (const [a, b] of [['A', 'A0'], ['a+', 'A+'], ['B−', 'B-'], ['AO', 'A0'], ['S', 'P'], ['U', 'NP'], ['N/P', 'NP'], ['f', 'F'], ['95', null], ['E', null]]) assert.equal(G.grade(a), b, a);
assert.equal(G.nextName('1학년 1학기', 1), '1학년 2학기'); assert.equal(G.nextName('1학년 2학기', 2), '2학년 1학기'); assert.equal(G.nextName('2025년 2학기', 1), '2026년 1학기'); assert.equal(G.nextName('', 0), '1학년 1학기'); assert.equal(G.short('2025년 여름학기'), '25-여름'); assert.equal(G.short('3학년 2학기'), '3-2');
// 엑셀: 수식으로 센 값이 화면과 같은지
{ const terms = [{ name: '지난 학기까지', sum: true, gpa: '3.52', credit: '54', mgpa: '3.7', mcredit: '21', rows: [] }, { name: '2학년 2학기', sum: false, rows: [row('자료구조', 3, 'A+', true), row('물리', 3, 'D0'), row('채플', .5, 'P'), row('영어', 2, 'F')] }, { name: '3학년 1학기', sum: false, rows: [row('물리', 3, 'B+', false, true), row('운영체제', 3, 'A0', true)] }];
  for (const o of [{ scale: '4.5' }, { scale: '4.5', how: 'cut', skipF: true }, { scale: '4.3' }]) { const s = B.sheets({ ...o, terms }), read = Book.calc(s), a = G.compute({ ...o, terms });
    assert.equal(Math.round(read(B.HOME[0], 'C3') * 100), a.all.gpa); assert.equal(Math.round(read(B.HOME[0], 'C4') * 100), a.major.gpa); assert.equal(read(B.HOME[0], 'C5'), a.all.earned / 10);
    a.terms.forEach((t, i) => assert.equal(Math.round(read(B.HOME[1], 'C' + (5 + i)) * 100), t.gpa, t.name)); }
  assert.ok(B.files({ scale: '4.5', terms }).length > 5); }
console.log('학점 계산기 검사 통과');
