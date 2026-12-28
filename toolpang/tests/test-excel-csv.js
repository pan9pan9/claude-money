// 엑셀 CSV 변환 검사. node test.js가 함께 돌린다
// 노드의 euc-kr은 '똠' 같은 확장 글자를 못 읽어서(크롬은 읽는다) 여기서는 기본 한글만 쓴다
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), T = require('../site/excel-csv.js');
const bytes = s => new TextEncoder().encode(s), shown = rows => rows.map(r => r.map(T.show)), open = async (s, name) => T.open(typeof s === 'string' ? bytes(s) : new Uint8Array(s), name), first = async (s, name) => shown((await open(s, name)).tables[0].rows);
let seed = 11; const any = n => (seed = seed * 48271 % 2147483647) % n;

// 표시 형식: 아래 값은 2026-12-29에 맥용 엑셀 16.118에서 같은 칸이 보이는 모양을 읽어 온 것
for (const [v, code, want] of [
  [1.005, '0.00', '1.01'], [2.675, '0.00', '2.68'], [1234567.891, '#,##0', '1,234,568'], [-0.001, '0.00', '0.00'], [-0.5, '0', '-1'], [-1234.567, '#,##0;[Red]-#,##0', '-1,235'], [0.1256, '0.0%', '12.6%'], [-1, '#,##0_);(#,##0)', '(1)'],
  [1012345678, '000-0000-0000', '010-1234-5678'], [1234567.891, '#,##0.0,"천"', '1,234.6천'], [1234567.891, '0.0,,"백만"', '1.2백만'], [0, '0;-0;"없음"', '없음'], [1234.5, '[$₩-412]#,##0.00', '₩1,234.50'], [1234.5, '#,##0"원"', '1,235원'], [123456, '[>=100]"큼 "0;"작음 "0', '큼 123456'], [1234.5, '0.00E+00', '1.23E+03'], [0.5, '# ?/?', '1/2'],
  [46384, 'yyyy-mm-dd', '2026-12-28'], [60, 'yyyy-mm-dd', '1900-02-29'], [1, 'yyyy-mm-dd', '1900-01-01'], [46384, 'yyyy"년" mm"월" dd"일" aaaa', '2026년 12월 28일 월요일'], [46384, 'd-mmm-yy', '28-Dec-26'], [46384, '[$-F800]dddd, mmmm dd, yyyy', '2026년 12월 28일 월요일'], [46384, 'yyyymmdd', '20261228'],
  [46384.4375, 'h:mm', '10:30'], [0.4375, '[$-412]AM/PM h:mm', '오전 10:30'], [46384.5, 'h:mm AM/PM', '12:00 PM'], [1.75, '[h]:mm:ss', '42:00:00'], [46384.999994, 'yyyy-mm-dd hh:mm:ss', '2026-12-28 23:59:59'], [46384.4375, 'h"시간" m"분"', '10시간 30분'], [46022.123456, 'mm:ss.0', '57:46.6'],
  [1234567890123, 'General', '1234567890123'], [0.1 + 0.2, '', '0.3'], [0.0000001, '', '0.0000001'], [1e-10, '', '1E-10']
]) assert.equal(T.format(v, code).s, want, code + ' ' + v);
assert.equal(T.format(1234567890123456, '0', '1234567890123456').s, '1234567890123456');

// 글자를 숫자로: 바꾼 뒤에도 모양이 같아야 하고, 앞자리 0과 긴 숫자, 1-2는 글자로 남는다
for (const t of ['0', '-5', '1234', '3.140', '1,234,567', '-1,234.50', '12.5%', '0.7%', '₩12,000', '3,000원', '123456789012', '2026-12-28', '2026-12-28 09:05', '2026-12-28 23:59:59']) { const c = T.guess(t); assert.equal(typeof c, 'object', t); assert.equal(T.format(c.v, c.f || 'General').s, t, t); }
for (const t of ['010-1234-5678', '01012345678', '00123', '1-2', '1/2', '1234567890123456', '1e5', '-0', '+5', ' 5', '1,23', '2026-02-30', '2026-1-2', '1900-01-01', '', '-', '5개', '1.2.3', '12:30', '.5', '=1+1']) assert.equal(T.guess(t), t, t);
for (let i = 0; i < 20000; i++) { const t = (any(2) ? '-' : '') + (1 + any(10 ** (1 + any(9)))) + (any(2) ? '.' + String(any(1e6)).padStart(1 + any(6), '0') : ''), c = T.guess(t); if (typeof c === 'object') assert.equal(T.format(c.v, c.f || 'General').s, t); }
{ const r = T.typed({ loose: true, rows: [['코드', '수'], ['00123', '1'], ['456', '2']] }); assert.equal(r[2][0], '456'); assert.equal(r[2][1].v, 2); } // 앞자리 0이 섞인 칸은 모두 글자

(async () => {
  // csv 읽기: 구분 글자, 따옴표, 칸 안의 줄바꿈, 끝의 빈 칸
  assert.deepEqual(await first('이름,메모\r\n"김, 하늘","두 줄\r\n""인용"""\r\n끝,', 'a.csv'), [['이름', '메모'], ['김, 하늘', '두 줄\n"인용"'], ['끝']]);
  for (const c of [',', '\t', ';', '|']) { const r = await open(`가${c}나${c}다\n1${c}"2,3;4|5"${c}6\n7${c}8${c}9\n`, 'a.txt'); assert.equal(r.sep, c); assert.deepEqual(shown(r.tables[0].rows)[1], ['1', '2,3;4|5', '6']); }
  assert.deepEqual(await first('sep=;\n1;2,5\n', 'a.csv'), [['1', '2,5']]); assert.deepEqual(await first('가,나\n="00123",5"인치\n', 'a.csv'), [['가', '나'], ['00123', '5"인치']]);
  assert.deepEqual(await first('사과, 배를 샀다.\n집에 왔다.\n밥을 먹었다.\n', 'a.txt'), [['사과, 배를 샀다.'], ['집에 왔다.'], ['밥을 먹었다.']]);
  // 글자 방식: UTF-8, BOM, CP949, UTF-16
  const ko = '이름,주소\n김하늘,서울 종로구\n', cp = [0xc0, 0xcc, 0xb8, 0xa7, 44, 0xc1, 0xd6, 0xbc, 0xd2, 10, 0xb1, 0xe8, 0xc7, 0xcf, 0xb4, 0xc3, 44, 0xbc, 0xad, 0xbf, 0xef, 32, 0xc1, 0xbe, 0xb7, 0xce, 0xb1, 0xb8, 10], u16 = [...Buffer.from(ko, 'utf16le')], swap = u16.map((_, i) => u16[i ^ 1]);
  for (const [b, e] of [[bytes(ko), 'utf-8'], [bytes('\ufeff' + ko), 'utf-8'], [cp, 'euc-kr'], [u16, 'utf-16le'], [[255, 254, ...u16], 'utf-16le'], [swap, 'utf-16be'], [[254, 255, ...swap], 'utf-16be']]) { const r = await open(b, 'a.csv'); assert.equal(r.enc, e); assert.deepEqual(shown(r.tables[0].rows), [['이름', '주소'], ['김하늘', '서울 종로구']]); }
  { const r = T.cp949('이름,주소\n김하늘,서울 종로구\n'); assert.deepEqual([...r.bytes], cp); const l = T.cp949('가😀나😀'); assert.equal(l.lost.get('😀'), 2); assert.equal([...l.bytes].filter(b => b === 63).length, 2); }
  // 무작위 표를 csv로 쓰고 다시 읽기, 파이썬 csv 모듈로도 읽기
  const bag = '가나다 ab,;|\t"\'\n019.-', word = () => Array.from({ length: any(9) }, () => bag[any(bag.length)]).join(''), tables = Array.from({ length: 60 }, () => { const n = 2 + any(5); return [Array.from({ length: n }, (_, i) => '제목' + i), ...Array.from({ length: 1 + any(20) }, () => [...Array.from({ length: n - 1 }, word), '끝'])]; }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toolpang-csv-'));
  try {
    for (const [i, t] of tables.entries()) { const sep = ',\t;'[i % 3], s = T.toCsv(t, { sep }); assert.deepEqual(T.text(s, sep).rows, t); fs.writeFileSync(path.join(dir, i + '.csv'), '\ufeff' + s); }
    const seen = JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,csv,json;print(json.dumps([list(csv.reader(open("%s/%d.csv"%(sys.argv[1],i),encoding="utf-8-sig",newline=""),delimiter=",\\t;"[i%3])) for i in range(60)]))', dir], { maxBuffer: 1e8 }).toString()); assert.deepEqual(seen, tables);

    // xlsx 쓰기와 읽기: 값과 형식이 같고, 파이썬이 열어도 XML이 바르다
    const loose = { name: '표', loose: true, rows: [['번호', '전화', '금액', '날짜', '비율', '메모', '긴 수'], ['1', '01012345678', '1,234,000', '2026-12-28', '12.5%', '<b>&"두\n줄" _x0041_', '1234567890123456'], ['-2.50', '1-2', '-5', '2026-12-28 09:05', '0.5%', ' 앞뒤 빈칸 ', '123456789012']] };
    const made = await T.toXlsx([{ name: '주문/2026', rows: T.typed(loose) }, { name: '주문/2026', rows: [] }]), file = path.join(dir, 'a.xlsx'), raw = Buffer.from(await made.blob.arrayBuffer()); fs.writeFileSync(file, raw);
    const back = await open(raw, 'a.xlsx'); assert.deepEqual(back.tables.map(t => t.name), ['주문 2026', '주문 2026 (2)']); assert.deepEqual(shown(back.tables[0].rows), loose.rows); assert.equal(back.tables[0].rows[1][2].v, 1234000); assert.equal(back.tables[0].rows[1][3].v, 46384); assert.equal(typeof back.tables[0].rows[1][1], 'string'); assert.equal(typeof back.tables[0].rows[1][6], 'string');
    assert.equal(execFileSync('python3', ['-I', '-c', 'import sys,zipfile,xml.dom.minidom as d;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;[d.parseString(z.read(n)) for n in z.namelist()];print(len(z.namelist()))', file]).toString().trim(), '7');
    // 다른 프로그램이 만든 xlsx: 앞에 이름이 붙은 태그, 공유 글자, 1904 기준, 오류, 결과 없는 수식, 숨긴 시트
    const M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const parts = { '_rels/.rels': `<Relationships xmlns="${P}"><Relationship Id="a" Type="${R}/officeDocument" Target="/xl/workbook.xml"/></Relationships>`, 'xl/workbook.xml': `<x:workbook xmlns:x="${M}" xmlns:r="${R}"><x:workbookPr date1904="1"/><x:sheets><x:sheet name="A &amp; B" sheetId="1" r:id="s1"/><x:sheet name="숨김" sheetId="2" state="hidden" r:id="s2"/></x:sheets></x:workbook>`, 'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${P}"><Relationship Id="s1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="s2" Type="${R}/worksheet" Target="/xl/worksheets/sheet2.xml"/><Relationship Id="t" Type="${R}/styles" Target="styles.xml"/><Relationship Id="u" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`,
      'xl/styles.xml': `<styleSheet xmlns="${M}"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;₩&quot;#,##0"/></numFmts><cellStyleXfs count="1"><xf numFmtId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/><xf numFmtId="46"/></cellXfs></styleSheet>`, 'xl/sharedStrings.xml': `<sst xmlns="${M}"><si><t>한 줄</t></si><si><r><t>굵</t></r><r><t xml:space="preserve">게 </t></r><rPh sb="0" eb="1"><t>발음</t></rPh></si></sst>`,
      'xl/worksheets/sheet1.xml': `<x:worksheet xmlns:x="${M}"><x:sheetData><x:row r="2"><x:c r="B2" t="s"><x:v>0</x:v></x:c><x:c r="D2" t="s"><x:v>1</x:v></x:c></x:row><x:row r="3"><x:c r="A3" s="1"><x:v>44922</x:v></x:c><x:c r="B3" s="2"><x:v>1234.4</x:v></x:c><x:c r="C3" t="b"><x:v>1</x:v></x:c><x:c r="D3" t="e"><x:f>1/0</x:f><x:v>#DIV/0!</x:v></x:c><x:c r="E3"><x:f>A1</x:f></x:c><x:c r="F3" s="3"><x:v>1.5</x:v></x:c></x:row></x:sheetData></x:worksheet>`, 'xl/worksheets/sheet2.xml': `<worksheet xmlns="${M}"><sheetData><row><c t="inlineStr"><is><t>비밀</t></is></c><c><v>1E+3</v></c></row></sheetData></worksheet>` };
    const zipped = await (await T.zip(Object.entries(parts).map(([name, s]) => ({ name, parts: [bytes(s)] })))).arrayBuffer(), r = await open(zipped, 'b.xlsx');
    assert.deepEqual(shown(r.tables[0].rows), [[], ['', '한 줄', '', '굵게 '], ['2026-12-28', '₩1,234', 'TRUE', '#DIV/0!', '', '36:00:00']]); assert.equal(r.tables[0].lost, 1); assert.equal(r.tables[1].hidden, true); assert.deepEqual(shown(r.tables[1].rows), [['비밀', '1000']]);
    assert.deepEqual(T.toCsv(r.tables[0].rows, { raw: true }).split('\r\n')[2], '2026-12-28,1234.4,TRUE,#DIV/0!,,36:00:00');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }

  // json: 이름표 차례, 긴 숫자, 안에 든 값
  assert.deepEqual(await first('[{"이름":"가","2025":1,"번호":12345678901234567890,"곳":{"시":"서울","동":["a",1]}},{"새":true,"이름":null}]', 'a.json'), [['이름', '2025', '번호', '곳.시', '곳.동', '새'], ['가', '1', '12345678901234567890', '서울', '["a",1]'], ['', '', '', '', '', 'true']]);
  assert.deepEqual(await first('{"a":1}\n{"a":2,"b":"x"}\n', 'a.jsonl'), [['a', 'b'], ['1'], ['2', 'x']]); assert.deepEqual((await open('{"사람":[{"a":1}],"물건":[{"b":2}],"수":3}', 'a.json')).tables.map(t => t.name), ['사람', '물건']);
  await assert.rejects(open('[{"a":1},\n{"a":1 "b":2}]', 'a.json'), e => e instanceof T.Say && /2번째 줄/.test(e.message));
  assert.equal(T.toJson([['이름', '이름', ''], ['00123', T.guess('1,234'), T.guess('12.5%')], ['', '', ''], [T.guess('2026-12-28'), '5', '"']]), '[\n  { "이름": "00123", "이름 (2)": 1234, "3번째 칸": "12.5%" },\n  { "이름": "2026-12-28", "이름 (2)": "5", "3번째 칸": "\\"" }\n]\n');
  // 확장자만 xls인 HTML 표: 합친 칸, 줄바꿈, 앞자리 0
  assert.deepEqual(await first('<html><meta charset="utf-8"><style>td{}</style><table><tr><th rowspan=2>이름<th colspan="2">연락처</tr><tr><td>전화<td>우편</tr><tr><td>김&amp;박<br>둘<td>010-1<td>00123</table>', 'a.xls'), [['이름', '연락처'], ['', '전화', '우편'], ['김&박\n둘', '010-1', '00123']]);
  // 합치기: 제목이 같은 칸끼리, 위에 붙은 줄은 빼고, 없는 칸은 비운다
  { const j = T.join([{ label: 'a', rows: [['2026년 매출'], ['이름', '금액 '], ['가', '1']] }, { label: 'b', rows: [['금액', '비고', '이름'], ['2', 'x', '나'], ['', '', '']] }], true); assert.deepEqual(shown(j.rows), [['이름', '금액 ', '비고', '파일 이름'], ['가', '1', '', 'a'], ['나', '2', 'x', 'b']]); assert.deepEqual(j.some, ['비고']); assert.equal(j.above, 1); }
  // 못 여는 파일은 까닭을 말한다
  for (const [b, say] of [[[], '내용이 없는'], [bytes('%PDF-1.7'), 'PDF'], [bytes('PK\x03\x04깨짐'), '깨져서'], [[137, 80, 78, 71, 0, 0, 0, 13, 0, 0], '글자로 된']]) await assert.rejects(open(b, 'a.xlsx'), e => e instanceof T.Say && e.message.includes(say), say);
  // 화면이 시키는 일: 시트를 따로 ZIP으로, 하나로 합치기
  { const e = T.engine(), f = s => new Blob([s]), a = await e.open({ id: 1, name: '가.csv', file: f('이름,번호\n김,00123\n') }), b = await e.open({ id: 2, name: '나.csv', file: f('번호,이름\n7,박\n') }), ids = [a.tables[0].id, b.tables[0].id], plan = { ids, to: 'csv', join: 'one', sep: ',', enc: 'bom' };
    assert.equal((await e.look({ plan })).rows, 3); const m = await e.make({ plan }); assert.equal(m.name, '합친 표.csv'); assert.equal(Buffer.from(await m.blob.arrayBuffer()).toString(), '\ufeff이름,번호\r\n김,00123\r\n박,7\r\n');
    const z = await e.make({ plan: { ...plan, join: 'apart' } }); assert.equal(z.name, 'CSV 2개.zip'); assert.deepEqual(T.unzip(new Uint8Array(await z.blob.arrayBuffer())).names, ['가.csv', '나.csv']); const x = await e.make({ plan: { ...plan, to: 'xlsx', join: 'sheets' } }); assert.deepEqual((await open(await x.blob.arrayBuffer(), 'x.xlsx')).tables.map(t => t.name), ['가', '나']); }
  console.log('엑셀 CSV 변환 검사 통과');
})().catch(e => { console.error(e); process.exit(1); });
