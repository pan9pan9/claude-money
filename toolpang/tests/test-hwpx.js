// PDF 한글 변환 검사: 문단, 표, 그림, 짧은 선, 쪽 나눔이 hwpx로 들어가는지. node test.js가 함께 돌린다
const assert = require('assert'), R = require('../site/pdf-word.js'), X = require('../site/pdf-hwpx.js'), dec = new TextDecoder();
const put = (t, x, y, size = 10, more = {}) => [...t].map(c => { const w = /[가-힣]/.test(c) ? size : size / 2, o = { t: c, x, y, w, size, bold: false, italic: false, serif: false, base: '', color: '#000000', ...more }; x += w; return o; });
const pageOf = (chars, more = {}) => ({ w: 595, h: 842, chars, segs: [], fills: [], pics: [], dots: [], broken: 0, ...more });
const make = (raws, o) => Object.fromEntries(X.make(R.read(raws), '시험', o).map(f => [f.name, /\.(png|jpg)$/.test(f.name) ? f.bytes : dec.decode(f.bytes)]));
const even = x => { const s = []; for (const [, end, tag, self] of x.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) { if (self) continue; if (end) assert.equal(s.pop(), tag); else s.push(tag); } assert.deepEqual(s, []); };
const text = x => [...x.matchAll(/<hp:t>(.*?)<\/hp:t>/g)].map(m => m[1].replace(/<[^>]+>/g, '\t')).join('');
{ // 짜임: 첫 파일은 mimetype, 모든 글은 짝이 맞고, 쓰는 번호가 다 있다
  const list = X.make(R.read([pageOf([...put('공사 계약서', 200, 80, 20, { bold: true }), ...put('첫째 줄이에요.', 60, 130)]), pageOf(put('둘째 쪽 & <끝>', 60, 100))]), '시험'); assert.equal(list[0].name, 'mimetype'); assert.equal(dec.decode(list[0].bytes), 'application/hwp+zip');
  const f = Object.fromEntries(list.map(f => [f.name, dec.decode(f.bytes)])), s = f['Contents/section0.xml'], h = f['Contents/header.xml']; Object.entries(f).forEach(([n, x]) => { if (/xml|hpf/.test(n)) even(x.replace(/<\?xml.*?\?>/, '')); });
  assert.equal(text(s), '공사 계약서첫째 줄이에요.둘째 쪽 &#38; &#60;끝&#62;'); assert.equal(s.split('pageBreak="1"').length, 2);
  for (const [k, tag] of [['charPrIDRef', 'charPr'], ['paraPrIDRef', 'paraPr']]) for (const m of s.matchAll(new RegExp(k + '="(\\d+)"', 'g'))) assert.ok(h.includes(`<hh:${tag} id="${m[1]}"`), k + m[1]);
  assert.ok(h.includes('height="2000"') && h.includes('<hh:bold/>')); assert.ok(!h.includes('id="#"')); assert.ok(f['version.xml'].includes('xmlVersion="1.5"')); }
{ // 표는 진짜 표로, 합친 칸과 바탕색까지
  const k = { w: .7, color: '#000000' }, segs = [...[100, 130, 160].map(y => ({ y, x1: 60, x2: 360, ...k })), ...[60, 360].map(x => ({ x, y1: 100, y2: 160, ...k })), { x: 200, y1: 130, y2: 160, ...k }];
  const f = make([pageOf([...put('품목과 금액', 70, 119), ...put('책상', 70, 149), ...put('1,000', 210, 149)], { segs, fills: [{ x1: 60, y1: 100, x2: 360, y2: 130, color: '#eeeeee' }] })]), s = f['Contents/section0.xml'];
  assert.ok(s.includes('rowCnt="2" colCnt="2"')); assert.ok(s.includes('<hp:cellSpan colSpan="2" rowSpan="1"/>')); assert.equal(s.split('<hp:tc ').length, 4); assert.equal(text(s), '품목과 금액책상1,000'); assert.ok(f['Contents/header.xml'].includes('faceColor="#EEEEEE"')); }
{ // 그림은 파일로 들어가고 원래 크기와 번호가 맞는다
  const png = new Uint8Array(40); png.set([0x89, 0x50, 0x4e, 0x47]); png[19] = 200; png[23] = 100; const f = make([pageOf([...put('그림 앞', 60, 80), ...put('그림 뒤', 60, 300)], { pics: [{ x1: 60, y1: 100, x2: 260, y2: 200, ext: 'png', bytes: png }] })]);
  assert.deepEqual(X.dims(png), [200, 100]); assert.ok(f['BinData/image1.png']); assert.ok(f['Contents/content.hpf'].includes('id="image1" href="BinData/image1.png"')); assert.ok(f['Contents/section0.xml'].includes('binaryItemIDRef="image1"') && f['Contents/section0.xml'].includes('<hp:sz width="20000"')); }
{ // 끝까지 가지 않는 선은 한 칸짜리 표로, 끝까지 가는 선은 문단 테두리로
  const line = x2 => make([pageOf([...put('가나다라마바사아자차카타파하가나다라마바사아자차카타파하가나다라마바사아자차카타파하', 60, 100), ...put('주석이에요', 60, 160)], { segs: [{ y: 130, x1: 60, x2, w: .5, color: '#000000' }] })])['Contents/section0.xml']; assert.ok(line(150).includes('<hp:tbl')); assert.ok(!line(535).includes('<hp:tbl')); }
{ // 좁히기: 글자 사이와 줄 사이가 줄어든다
  const raws = () => [pageOf([...put('우리 회사는 물류센터 두 곳의 업무를 하나로 합쳐 운영합니다. 각 부서는 재고 수량을 확인하시기 바', 40, 100), ...put('랍니다. 늦게 제출하면 일정에서 빠질 수 있으니 미리 준비해 주세요.', 40, 118)])], gap = o => +[...make(raws(), o)['Contents/header.xml'].matchAll(/<hh:spacing hangul="(-?\d+)"/g)].at(-1)[1]; assert.equal(gap({ tight: 4 }), gap() - 4);
  assert.ok(make(raws())['Contents/header.xml'].includes('breakNonLatinWord="KEEP_WORD"')); }
{ // 빈 문서도 열리는 파일이 된다
  assert.ok(make([])['Contents/section0.xml'].includes('<hp:secPr')); }
console.log('PDF 한글 변환 검사 통과');
