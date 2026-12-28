// 워드 파일의 뼈대 검사: node test-docx.js (node test.js가 함께 돌린다). 2026-12-28에는 공식 규격(wml.xsd)으로도 검사해 통과했다
const assert = require('assert/strict'), fs = require('fs'), D = require('./site/sheet-docx.js'), R = require('./site/resume.js'), resume = require('./site/resume-hwp.js');
globalThis.Sheet = require('./site/sheet.js'); globalThis.SheetHwp = require('./site/sheet-hwp.js'); globalThis.Mandate = require('./site/mandate.js'); for (const f of ['resign', 'mandate']) (0, eval)(fs.readFileSync(`${__dirname}/site/${f}-hwp.js`, 'utf8'));
const read = (files, name) => new TextDecoder().decode(files.find(f => f.name === name).bytes), TAG = /<(\/?)([\w:]+)((?:\s+[\w:]+="[^"<]*")*)\s*(\/?)>/g;

// 여닫는 짝이 맞고, 쓴 글의 꺾쇠가 그대로 들어가지 않는다
function xml(s, name) {
  const body = s.replace(/<\?xml[^>]*\?>/, ''), stack = [];
  for (const [, close, tag, , self] of body.matchAll(TAG)) { if (close) assert.equal(stack.pop(), tag, name); else if (!self) stack.push(tag); }
  assert.equal(stack.length, 0, name); assert.ok(!/[<>]/.test(body.replace(TAG, '')), name + ' 꺾쇠가 남음');
}
function check(files, name) {
  for (const f of files) if (/\.(xml|rels)$/.test(f.name)) xml(read(files, f.name), `${name} ${f.name}`);
  const doc = read(files, 'word/document.xml'), rels = read(files, 'word/_rels/document.xml.rels');
  for (const [t] of doc.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)) {
    // 줄마다 칸 수를 더하면 표의 칸 수와 같다. 틀리면 워드가 표를 고쳐 그리거나 못 연다
    const grid = [...t.matchAll(/<w:gridCol /g)].length;
    for (const [r] of t.matchAll(/<w:tr>[\s\S]*?<\/w:tr>/g)) assert.equal([...r.matchAll(/<w:tcPr>[\s\S]*?<\/w:tcPr>/g)].reduce((n, [c]) => n + Number(/<w:gridSpan w:val="(\d+)"/.exec(c)?.[1] || 1), 0), grid, name);
    for (const [c] of t.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)) assert.match(c, /<\/w:p><\/w:tc>$/, name + ' 칸은 문단으로 끝나야 한다');
  }
  assert.ok(!/<\/w:tbl><w:tbl>/.test(doc), name + ' 표가 붙음');
  for (const [, id] of doc.matchAll(/r:embed="(\w+)"/g)) { const to = new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`).exec(rels)[1]; assert.ok(files.some(f => f.name === 'word/' + to), id); }
  return doc;
}

const it = (a, b, does = ['']) => ({ from: '2020.03', to: '2023.02', a, b, c: '졸업', does }), png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
check(resume({ title: '이력서 양식' }, R.blank(), true, D), '빈 이력서');
const s = R.read({ v: 1, name: '<b>박&"서윤"', on: R.PARTS.map(p => p.id), lead: '첫 줄\n둘째 줄\u0007', skill: '엑셀', pr: '글', career: [it('오후상점', '매니저', ['하나', '둘']), it('한낮커피', '')], edu: [it('한빛대', '국문')], cert: [it('자격', '')], lang: [it('TOEIC', '900')], award: [it('상', '')], activity: [it('신문사', '', ['가'])], army: [it('육군', '전역')] });
s.pic = png.replace('png', 'jpeg');
for (let fit = 0; fit < R.FITS.length; fit++) {
  const doc = check(resume({ title: '<제목>' }, { ...s, fit }, false, D), '이력서 ' + fit);
  assert.ok(doc.includes('&#60;b&#62;박&#38;&#34;서윤&#34;')); assert.ok(!doc.includes('\u0007')); assert.ok(doc.includes('총 3년')); assert.ok(doc.includes('rImg1'));
}
const b = { v: 1, dept: '', pos: '', name: '', join: '', birth: '', why: '', leave: '', more: '', date: '2026년 12월 28일', co: '', to: '', sign: '', face: 'serif', on: [], boxes: ['담당', '팀장', '대표'] };
assert.ok(check(ResignHwp({ title: '' }, b, true, D), '빈 사직서').includes('Batang'));
const r = check(ResignHwp({ title: '' }, { ...b, name: '박서윤', why: '이직', leave: '2027년 1월 31일', more: '가\n나', sign: png, face: 'sans', on: ['box', 'birth'] }, false, D), '사직서');
assert.ok(r.includes('본인은 이직으로 2027년 1월 31일자로')); assert.ok(r.includes('Malgun Gothic')); assert.ok(r.includes('팀장'));
// 위임장: 개인과 회사, 빈 양식, 한 장에 맞추기
const m = o => Mandate.read({ v: 1, ...o }), all = { kind: 'car', what: '12가 <3456>', does: ['이전등록 신청', '서류 수령'], from: '2026년 12월 28일', until: '2027년 1월 31일', a: { name: '박서윤', rel: '배우자' }, b: { name: '김하늘', co: '오후상점', ceo: '이대표' }, to: '구청 귀중', sign: png };
assert.ok(check(MandateHwp({ title: '' }, m({}), true, D), '빈 위임장').includes('위임받는 사람'));
for (const fit of [0, 1, 2]) for (const who of ['me', 'firm']) for (const on of [[], ['term', 'to', 'rrn']]) {
  const d = check(MandateHwp({ title: '' }, m({ ...all, fit, who, on }), false, D), `위임장 ${fit} ${who} ${on}`);
  assert.ok(d.includes('12가 &#60;3456&#62;') && d.includes('1. 이전등록 신청')); assert.equal(d.includes('이대표'), who === 'firm'); assert.equal(d.includes('구청 귀중'), on.length > 0); assert.equal(d.includes('주민등록번호'), on.length > 0); assert.equal(d.includes('2027년 1월 31일까지'), on.length > 0);
}
console.log('워드 파일 검사 통과');
