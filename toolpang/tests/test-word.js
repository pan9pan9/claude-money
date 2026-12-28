// PDF 워드 변환 검사: 줄 잇기, 표, 두 단, 워드 파일 짜임. node test.js가 함께 돌린다
const assert = require('assert'), R = require('../site/pdf-word.js'), D = require('../site/pdf-docx.js'), dec = new TextDecoder();
// 글자 하나씩 자리를 정해 쪽을 만든다. 한글은 글자 크기만큼, 나머지는 절반 너비
const put = (t, x, y, size = 10, more = {}) => [...t].map(c => { const w = /[가-힣]/.test(c) ? size : size / 2, o = { t: c, x, y, w, size, bold: false, italic: false, serif: false, color: '#000000', ...more }; x += w; return o; });
const pageOf = (chars, more = {}) => ({ w: 595, h: 842, chars, segs: [], fills: [], pics: [], dots: [], broken: 0, ...more });
const docx = raws => { const f = Object.fromEntries(D.make(R.read(raws), '시험').map(f => [f.name, typeof f.bytes === 'string' ? f.bytes : dec.decode(f.bytes)])); return f['word/document.xml']; };
const paras = x => x.split('</w:p>').map(p => [...p.matchAll(/<w:t[ >][^<]*|<w:t>[^<]*/g)].map(m => m[0].replace(/^<w:t[^>]*>/, '')).join('')).filter(Boolean);
const even = x => { const s = []; for (const [, end, tag, self] of x.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) { if (self) continue; if (end) assert.equal(s.pop(), tag); else s.push(tag); } assert.deepEqual(s, []); };
{ // 꽉 찬 줄은 한 문단으로 잇고, 낱말 가운데서 끊긴 곳은 붙이고 낱말 사이는 띄운다
  const a = '우리 회사는 물류센터 두 곳의 업무를 하나로 합쳐 운영합니다. 각 부서는 재고 수량을 확인하시기 바', b = '랍니다. 늦게 제출하면 일정에서 빠질 수 있으니 미리 준비해 주세요.', one = put(a, 40, 100), W = one.at(-1).x + 10;
  const x = docx([pageOf([...one, ...put(b, 40, 118), ...put('끝.', 40, 160)])]); even(x); const p = paras(x); assert.equal(p.length, 2, p.join('|')); assert.ok(p[0].includes('확인하시기 바랍니다.'), p[0]); assert.ok(W < 595); }
{ // 쪽 왼쪽에만 있는 짧은 줄은 잇지 않는다
  const x = docx([pageOf(['급여명세서 2026년 12월', '이름 김하늘 과장', '기본급 3,500,000원', '식대 200,000원'].flatMap((t, i) => put(t, 72, 100 + i * 14)))]); assert.equal(paras(x).length, 4, paras(x).join('|')); }
{ // 줄 끝에서 잘린 영어 낱말은 붙임표를 빼고 잇는다
  const x = docx([pageOf([...put('The shell provides a number of ways to refer to a job and it will also perform expan-', 60, 100), ...put('sion of names before it runs the commands that were typed.', 60, 114)])]); assert.ok(paras(x).join('|').includes('perform expansion of names'), paras(x).join('|')); }
{ // 선으로 그린 표는 진짜 표로. 윗줄은 두 칸을 합쳤다
  const k = { w: .7, color: '#000000' }, segs = [...[100, 130, 160].map(y => ({ y, x1: 60, x2: 360, ...k })), ...[60, 360].map(x => ({ x, y1: 100, y2: 160, ...k })), { x: 200, y1: 130, y2: 160, ...k }];
  const x = docx([pageOf([...put('품목과 금액', 70, 119), ...put('책상', 70, 149), ...put('1,000', 210, 149)], { segs })]); even(x);
  assert.equal(x.split('<w:tbl>').length, 2); assert.equal(x.split('<w:tr>').length + x.split('<w:tr ').length - 1, 3); assert.ok(x.includes('<w:gridSpan w:val="2"/>')); assert.deepEqual(paras(x).slice(0, 3), ['품목과 금액', '책상', '1,000']); }
{ // 두 단은 왼쪽 단을 다 읽고 오른쪽 단으로
  const L = '왼쪽 단의 글은 왼쪽 단에서만 이어진다 가나', Q = '오른쪽 단의 글은 오른쪽에서만 이어진다 다', cs = []; for (let i = 0; i < 14; i++) cs.push(...put(L, 60, 100 + i * 16), ...put(Q, 320, 100 + i * 16));
  const x = docx([pageOf(cs)]); even(x); assert.ok(x.includes('w:num="2"')); assert.ok(x.includes('<w:br w:type="column"/>')); const t = paras(x).join(''); assert.ok(t.lastIndexOf('왼쪽 단의') < t.indexOf('오른쪽 단의')); }
{ // 워드가 못 여는 글자는 걸러지고 꺾쇠는 바뀐다
  const x = docx([pageOf(put('a<b & c\u0001', 60, 100))]); even(x); assert.ok(x.includes('a&#60;b &#38; c')); assert.ok(x.includes('w:right="1200"'), '글이 짧아도 여백은 좌우가 같다'); assert.ok(!/[\u0000-\u0008]/.test(x)); }
{ // 파일을 밖으로 보내는 코드가 없고, 스캔과 복사 막힘을 알린다
  const fs = require('fs'), ui = ['pdf-to-word', 'pdf-word', 'pdf-docx'].map(f => fs.readFileSync(__dirname + `/../site/${f}.js`, 'utf8')).join(''); assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(ui)); assert.match(ui, /글자가 없는 PDF예요/); assert.match(ui, /복사가 막힌 PDF/); }
console.log('PDF 워드 변환 검사 통과');
