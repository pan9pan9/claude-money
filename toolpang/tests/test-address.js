// 영문주소 변환: 주소 알아듣기, 공식 표기, 우편번호, 상세주소
const assert = require('assert'), fs = require('fs'), path = require('path'), zlib = require('zlib'), SITE = path.join(__dirname, '../site/'), Roman = require(SITE + 'roman.js'), Pack = require(SITE + 'address-data.js'), A = require(SITE + 'address.js');
const asked = []; const db = A.store(async k => { asked.push(k); return zlib.gunzipSync(fs.readFileSync(SITE + 'juso/' + k + '.gz')).toString(); });
(async () => {
  const area = await db.area(), run = async (t, more = '', how) => { const r = await A.find(t, db); return r.kind === 'road' || r.kind === 'lot' ? A.write(r, A.detail([r.rest, more].filter(Boolean).join(' '), r.notes, area), how) : r.kind; };
  // 공식 자료와 같은 표기. 앞의 셋은 주소정보누리집 화면에서 직접 본 것(2026-12-28)
  for (const [ko, en] of [
    ['경기도 수원시 팔달구 화양로24번길 46-2 (화서동)', '46-2 Hwayang-ro 24beon-gil, Paldal-gu, Suwon-si, Gyeonggi-do 16439'], ['서울특별시 종로구 세종대로 지하175 (세종로)', 'B175 Sejong-daero, Jongno-gu, Seoul 03172'], ['경기 양주시 남면 개나리길 9', '9 Gaenari-gil, Nam-myeon, Yangju-si, Gyeonggi-do 11404'],
    ['(30112) 세종특별자치시 도움6로 42 (어진동)', '42 Doum 6-ro, Sejong-si 30112'], ['수원 화양로 24번길 46-2', '46-2 Hwayang-ro 24beon-gil, Paldal-gu, Suwon-si, Gyeonggi-do 16439'], ['서울강남구테헤란로152', '152 Teheran-ro, Gangnam-gu, Seoul 06236'], ['광주광역시 북구 용봉로 77', '77 Yongbong-ro, Buk-gu, Jeonnam-Gwangju 61186'],
    ['서울 강남구 역삼1동 737', '737 Yeoksam-dong, Gangnam-gu, Seoul 06236'], ['경기 양주시 남면 신산리 327-5번지', '327-5 Sinsan-ri, Nam-myeon, Yangju-si, Gyeonggi-do 11404'], ['을지로 6가 18-21', '18-21 Euljiro 6(yuk)-ga, Jung-gu, Seoul 04564'], ['서울 종로구 세종로 1-68', '1-68 Sejongno, Jongno-gu, Seoul 03172'], ['서울 서대문구 연세로 50', '50 Yonsei-ro, Seodaemun-gu, Seoul 03722']
  ]) { const w = await run(ko); assert.equal(typeof w === 'string' ? w : w.official + ' ' + w.zip, en, ko); }
  // 상세주소
  let w = await run('서울 강남구 테헤란로 152, 101동 1205호(역삼동, 래미안아파트)'); assert.equal(w.full, '101-dong 1205-ho, Raemian Apt., 152 Teheran-ro, Gangnam-gu, Seoul 06236, Republic of Korea'); assert.deepEqual([w.line1, w.line2, w.city, w.state], ['152 Teheran-ro', '101-dong 1205-ho, Raemian Apt.', 'Gangnam-gu', 'Seoul']);
  w = await run('경기도 수원시 팔달구 화양로24번길 46-2', '가동 지하1층 B02호', 'unit'); assert.deepEqual([w.line1, w.line2, w.city], ['46-2 Hwayang-ro 24beon-gil, Paldal-gu', 'Bldg. Ga, B1, Unit B02', 'Suwon-si']); assert.equal((await run('서울 서대문구 연세로 50', '101-1205', 'num')).line2, '101-1205'); assert.equal((await run('서울 서대문구 연세로 50', '3층')).line2, '3F');
  // 덜 적었거나 여러 곳이거나 없는 것
  let r = await A.find('중앙로 10', db); assert.equal(r.kind, 'pick'); assert.ok(r.list.length > 50); r = await A.find('강남구 테헤란로', db); assert.deepEqual([r.kind, r.list.length], ['number', 1]); r = await A.find('테헤란', db); assert.deepEqual([r.kind, r.list[0].name], ['typing', '테헤란로']);
  r = await A.find('서울 강남구 테헤란로 99999', db); assert.deepEqual([r.kind, r.known, r.zip], ['road', false, '']); r = await A.find('경북 군위군 군위읍 군청로 200', db); assert.ok(r.weak && r.miss.includes('경북')); assert.equal((await A.find('안녕하세요', db)).kind, 'none'); assert.ok((await A.find('서울 강남구', db)).region); assert.equal((await A.find('  ', db)).kind, 'empty');
  // 한 주소에 받는 묶음은 지역 이름, 길 이름, 시군구 하나뿐
  asked.length = 0; const two = A.store(async k => { asked.push(k); return zlib.gunzipSync(fs.readFileSync(SITE + 'juso/' + k + '.gz')).toString(); }); await A.find('서울 강남구 테헤란로 152', two); assert.equal(asked.length, 3);
  // 로마자 규칙(고시의 보기)과, 접었다 편 자료
  for (const [k, v] of [['백마', 'baengma'], ['신라', 'silla'], ['왕십리', 'wangsimni'], ['별내', 'byeollae'], ['종로', 'jongno'], ['해돋이', 'haedoji'], ['같이', 'gachi'], ['좋고', 'joko'], ['묵호', 'mukho'], ['집현전', 'jiphyeonjeon'], ['압구정', 'apgujeong']]) assert.equal(Roman.low(k), v, k);
  assert.equal(Roman.road('화양로24번길'), 'Hwayang-ro 24beon-gil'); assert.equal(Roman.place('신산리'), 'Sinsan-ri');
  const H = new Map([['0000001|0|10|0', ['01234', '11110101', false]], ['0000001|0|10|2', ['01234', '11110101', true]], ['0000001|0|7|3', ['01235', '11110102', false]], ['0000001|1|7|0', ['01234', '11110101', false]], ['0000040|0|1|0', ['01235', '11110102', false]]]), read = Pack.homes(Pack.packHomes(H));
  for (const [k, [zip, emd, apt]] of H) { const [road, u, m, s] = k.split('|'), g = read((+road).toString(36), +u, +m, +s); assert.deepEqual([g?.zip, g?.emd, g?.apt], [zip, emd, apt], k); } assert.equal(read('1', 0, 8, 0), null);
  // 시군구마다 파일이 있고 자료가 온전한지
  const files = new Set(fs.readdirSync(SITE + 'juso')); for (const s of Object.keys(area.gu)) assert.ok(files.has(`r${s}.gz`) && files.has(`j${s}.gz`), s); assert.ok(Object.keys(area.gu).length > 240 && area.sido.length === 16);
  console.log('영문주소 변환 검사 통과');
})().catch(e => { console.error(e); process.exit(1); });
