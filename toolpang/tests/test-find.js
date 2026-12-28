// 첫 화면 도구 찾기: 사람들이 실제로 칠 만한 말로 맞는 도구가 맨 앞에 오는지
const assert = require('assert'), fs = require('fs'), path = require('path'), Find = require('../site/find.js');
const html = fs.readFileSync(path.join(__dirname, '../site/index.html'), 'utf8');
const T = [...html.matchAll(/<li data-n="([^"]*)" data-g="([^"]*)" data-s="([^"]*)"><a class="tool" href="([^"]*)"/g)].map(m => ({ name: m[1], group: m[2], words: m[3], url: m[4] })); assert.ok(T.length > 80);
const find = Find.ready(T), top = q => (find(q) || []).map(i => T[i].url);
const FIRST = { 연봉계산기: 'salary', 연봉: 'salary', 월급: 'salary', '월급 실수령액': 'salary', 캘린더: 'calendar', calendar: 'calendar', 협찬문구: 'ad-disclosure', 알바비: 'weekly-holiday-pay', 종소세: 'freelancer-tax', sudoku: 'sudoku', 사진크기줄이기: 'photo-resize', '사진을 pdf로': 'pdf-merge|jpg-to-pdf', 이려서: 'resume', 견젹서: 'quotation', 메트로늄: 'metronome', dlfurtj: 'resume', dusqhd: 'salary', '한글 pdf': 'hwp-to-pdf', 합치기: 'pdf-merge', '3.3': 'freelancer-tax', 알레르기: 'allergy-label', 이려: 'resume', '이력ㅅ': 'resume', '무료 이력서 양식': 'resume', 'PDF 합치기 사이트': 'pdf-merge', '누끼 따기': 'remove-background', 퇴직금계산기: 'severance-pay', 영문주소변환기: 'english-address', 연말정산계산기: 'year-end-tax', '글자수 세기': 'character-count', 타자연습: 'typing', qr: 'qr-code', '비번 풀기': 'pdf-password' };
for (const [q, u] of Object.entries(FIRST)) assert.ok(u.split('|').some(x => top(q)[0] === '/' + x), `${q} → ${top(q).slice(0, 3)}`);
assert.equal(find('  '), null); for (const q of ['없는도구', 'asdf', '가나다라마', 'ㅋㅋ']) assert.deepEqual(find(q), [], q);
// 도구 이름을 그대로 치거나 붙여 치면 그 도구가 맨 앞
for (const t of T) for (const q of [t.name, t.name.replace(/\s/g, ''), ...t.name.length > 4 ? [t.name.slice(0, -1)] : []]) assert.equal(top(q)[0], t.url, `${q} → ${top(q).slice(0, 3)}`);
assert.equal(Find.keys('닭'), 'ㄷㅏㄹㄱ'); assert.equal(Find.typed('dlfurtj'), Find.keys('이력서')); assert.ok(Find.near('abc', 'abd') && Find.near('abc', 'ab') && Find.near('abc', 'xabc') && !Find.near('abc', 'xyc'));
{ const t0 = performance.now(); for (let i = 0; i < 50; i++) find('사진크기줄이기'); assert.ok((performance.now() - t0) / 50 < 30, '한 번 찾는 데 오래 걸림'); }
console.log('도구 찾기 검사 통과');
