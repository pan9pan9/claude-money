// PDF 합치기·나누기·JPG·편집의 화면 없는 계산: 쪽 차례, 묶음, 번호 자리, 이어 붙이기, 서명란
const assert = require('node:assert/strict'), { shift, drop } = require('../site/pages.js'), { runs, duplex, choose, byName } = require('../site/merge.js'), { groups } = require('../site/split.js'), { long } = require('../site/to-image.js'), M = require('../site/page-mark.js'), E = require('../site/edit.js'), H = require('../site/hwp-edit.js'), { range, kind, safeName } = require('../site/papers.js');
// 옮기기: 고른 것은 함께 움직이고, 끝에 닿으면 멈추고, 하나도 잃지 않는다
const on = (...l) => x => l.includes(x), abc = [1, 2, 3, 4, 5];
assert.deepEqual(shift(abc, on(2, 3), -1), [2, 3, 1, 4, 5]); assert.deepEqual(shift(abc, on(1, 2), -1), abc); assert.deepEqual(shift(abc, on(4, 5), 1), abc); assert.deepEqual(shift(abc, on(1, 3), 1), [2, 1, 4, 3, 5]);
assert.deepEqual(drop(abc, on(4), 1), [4, 1, 2, 3, 5]); assert.deepEqual(drop(abc, on(1), null), [2, 3, 4, 5, 1]); assert.deepEqual(drop(abc, on(1, 5), 3), [2, 1, 5, 3, 4]); assert.deepEqual(drop(abc, on(2, 3), 2), abc); assert.deepEqual(drop(abc, on(2, 3), 3), abc);
for (let i = 0; i < 300; i++) { const p = abc.filter(() => Math.random() < .5), b = [null, ...abc][Math.floor(Math.random() * 6)], r = drop(abc, on(...p), b); assert.deepEqual([...r].sort(), abc); assert.equal(r.join('').includes(p.join('')), true); }
// 합치기
const A = { a: 1 }, B = { b: 1 }, pg = (it, n) => ({ it, n }), pages = [pg(A, 1), pg(A, 2), pg(A, 3), pg(B, 1), pg(A, 1)];
assert.deepEqual(runs(pages).map(r => r.pages.length), [3, 1, 1]); assert.equal(runs([{ blank: 1 }, { blank: 1 }]).length, 2);
const d = duplex(pages, () => ({ blank: 1 })); assert.deepEqual(d.map(p => p.blank ? 0 : p.n), [1, 2, 3, 0, 1, 0, 1]); assert.deepEqual(duplex([pg(A, 1), pg(A, 2), pg(B, 1)], () => 0).length, 3); // 짝수로 끝나면 넣지 않고, 맨 뒤에도 넣지 않는다
const f3 = [pg(A, 1), pg(B, 1), pg(A, 3)]; assert.deepEqual(choose(f3, A, [1, 2, 3], n => pg(A, n)).map(p => (p.it === A ? 'a' : 'b') + p.n), ['a1', 'a2', 'b1', 'a3']); assert.deepEqual(choose(f3, A, [3], n => pg(A, n)).map(p => p.n), [1, 3]); assert.deepEqual(choose([pg(B, 1), pg(A, 2)], A, [1, 2], n => pg(A, n)).map(p => (p.it === A ? 'a' : 'b') + p.n), ['b1', 'a1', 'a2']);
// 이름순: 숫자는 수로 세고, 빈 쪽은 앞 파일을 따라가고, 맥에서 온 풀린 한글도 같은 이름으로 친다
{ const f = name => ({ name }), F = ['10장.pdf', '2장.pdf', '나.pdf', '1장.pdf', '가.pdf'.normalize('NFD'), '1장-2.pdf'].map(f), l = F.flatMap(it => [pg(it, 1), pg(it, 2)]); l.splice(4, 0, { blank: 1 }); const r = byName(l); assert.deepEqual(r.filter(p => p.blank || p.n === 1).map(p => p.blank ? '빈 쪽' : p.it.name.normalize('NFC')), ['1장.pdf', '1장-2.pdf', '2장.pdf', '빈 쪽', '10장.pdf', '가.pdf', '나.pdf']); assert.equal(r.length, l.length); assert.deepEqual(byName(r), r); }
{ const b = s => Uint8Array.from('\0\0\0\x20ftyp' + s, c => c.charCodeAt(0)); assert.equal(kind(b('avif')), 'image'); assert.equal(kind(b('avis')), 'image'); assert.equal(kind(b('heic')), 'heic'); assert.equal(kind(b('mif1')), 'heic'); assert.equal(kind(b('mp42')), 'unknown'); assert.equal(safeName('한글이름.pdf'.normalize('NFD'), 'x'), '한글이름'); }
// 나누기
assert.deepEqual(groups('1-3, 5', 9, range), [[1, 2, 3], [5]]); assert.equal(groups('1-3, 12', 9, range), null); assert.equal(groups(' ', 9, range), null);
// 이어 붙이기: 휴대폰이 그릴 수 있는 크기를 넘지 않고 쪽을 빠뜨리지 않는다
for (const n of [1, 2, 6, 37, 100]) for (const s of [[595, 842], [842, 595], [300, 3000]]) { const r = long(Array(n).fill(s), 2); assert.equal(r.parts[0][0], 0); assert.equal(r.parts.at(-1)[1], n); r.parts.forEach(([a, b], i) => { if (i) assert.equal(a, r.parts[i - 1][1]); const h = (b - a) * s[1] * r.z, w = s[0] * r.z; assert.ok(h <= 16000.01 && w * h <= 16.001e6, `${n} ${s} ${w}x${h}`); }); }
// 번호: 표지를 빼면 그다음이 1쪽
assert.deepEqual(M.labels(4, { skip: 1 }), [null, '1', '2', '3']); assert.deepEqual(M.labels(3, { form: 'of', skip: 1 }), [null, '1 / 2', '2 / 2']); assert.deepEqual(M.labels(2, { form: 'dash', from: 5 }), ['- 5 -', '- 6 -']); assert.deepEqual(M.labels(1, { skip: 1 }), [null]);
const box = { x: 50, y: 100, width: 495, height: 642 }; // 돌아간 쪽에서도 보이는 왼쪽 위와 오른쪽 아래가 잘린 종이 안의 모서리다
for (const [rot, tl, br] of [[0, [50, 742], [545, 100]], [90, [50, 100], [545, 742]], [180, [545, 100], [50, 742]], [270, [545, 742], [50, 100]], [-90, [545, 742], [50, 100]]]) { const [a, b, c, e, x, y] = M.matrix(box, rot), at = (u, v) => [a * u + c * v + x, b * u + e * v + y], W = rot % 180 ? 642 : 495, T = rot % 180 ? 495 : 642; assert.deepEqual(at(0, 0), tl); assert.deepEqual(at(W, T), br); }
for (const at of ['bc', 'br', 'bo', 'tc', 'tr', 'to']) for (const i of [0, 1]) { const p = M.place(at, 595, 842, 40, 10, i); assert.ok(p.x > 20 && p.x + 40 < 575 && p.y > 20 && p.y < 822, at); } assert.ok(M.place('bo', 595, 842, 40, 10, 0).x > 300 && M.place('bo', 595, 842, 40, 10, 1).x < 100);
// 서명란: 한글파일 편집기와 같은 규칙이고, 본문의 '서명하여'는 서명란이 아니다
for (const t of ['갑 홍길동 (인)', '(서명 또는 인)', '서명: ', '대표 ㊞', '서로 서명 또는 날인하여 보관한다', '(서명 후 제출)', '신청인 (서명) 대리인 (인)', '(인증)', '성명 [날인]', '']) assert.deepEqual(E.signs(t), H.signs(t), t);
const it = (s, x, w, y = 100, size = 10) => ({ s, x, y, w, size }), s1 = E.spots([it('을 김철수', 50, 45), it('(', 100, 4), it('인)', 104, 14)]); assert.equal(s1.length, 1); assert.ok(Math.abs(s1[0].x - 100) < .1 && Math.abs(s1[0].x + s1[0].w - 118) < .1);
const s2 = E.spots([it('서명 :', 50, 30), it('다른 줄', 50, 30, 200)]); assert.equal(s2.length, 1); assert.ok(s2[0].x >= 80 && s2[0].w === 0); assert.deepEqual(E.spots([it('서명하여 보관한다', 50, 90)]), []);
console.log('PDF 도구 계산 통과');
