// PDF 비밀번호 해제·설정 검사: qpdf 12.2.0이 실제로 알려 준 글을 옳게 읽는지. node test.js가 함께 돌린다
const assert = require('assert'), P = require('../site/password.js');
const say = (who, no = [], R = 6) => `R = ${R}\nP = -4\nUser password = \nSupplied password is ${who} password\n` + ['extract for accessibility', 'extract for any purpose', 'print low resolution', 'print high resolution', 'modify document assembly', 'modify forms', 'modify annotations', 'modify other', 'modify anything'].map(x => `${x}: ${no.includes(x) ? 'not allowed' : 'allowed'}`).join('\n') + '\nstream encryption method: AESv3';
const HARD = ['extract for any purpose', 'print high resolution', 'modify document assembly', 'modify forms', 'modify annotations', 'modify other', 'modify anything'];
{ const r = P.read(say('user')); assert.equal(r.owner, false); assert.equal(r.free, true); }
{ // 제한이 걸린 파일: 여는 비밀번호만 알면 제한을 그대로 옮긴다
  const r = P.read(say('user', HARD)); assert.equal(r.owner, false); assert.equal(r.free, false); assert.deepEqual(P.limits(r.can), ['--print=low', '--extract=n', '--assemble=n', '--form=n', '--annotate=n', '--modify-other=n']);
  assert.equal(P.read(say('owner', HARD)).owner, true); assert.equal(P.limits(P.read(say('user', ['print low resolution', 'print high resolution'])).can)[0], '--print=none'); assert.equal(P.limits(P.read(say('user', ['modify forms'])).can)[0], '--print=full'); }
{ // 여는 비밀번호와 소유자 비밀번호가 같으면 두 줄이 다 나온다
  assert.equal(P.read(say('user') + '\nSupplied password is owner password').owner, true); }
assert.deepEqual(P.encrypt('가', '나'), ['--encrypt', '--user-password=가', '--owner-password=나', '--bits=256', '--']); assert.equal(P.encrypt('', 'x', ['--print=none']).at(-2), '--print=none');
assert.deepEqual(P.forms('abc'), ['abc']); assert.deepEqual(P.forms('한글'.normalize('NFD')).length, 2); assert.ok(P.forms('한글').includes('한글'.normalize('NFD')));
assert.equal(P.bytes('한글1'), 7); assert.equal(P.bytes('한글1'.normalize('NFD')), 7);
{ // 비밀번호를 찾거나 맞혀 보는 코드를 넣지 않는다. 받아 오는 부품은 확인값을 걸고 버전을 고정한다
  const fs = require('fs'), ui = fs.readFileSync(__dirname + '/../site/password.js', 'utf8'), w = fs.readFileSync(__dirname + '/../site/qpdf-worker.js', 'utf8'), h = fs.readFileSync(__dirname + '/../site/pdf-password.html', 'utf8');
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(ui)); assert.match(w, /qpdf-wasm@\d+\.\d+\.\d+/); assert.match(w, /sha384-/); assert.match(h, /제한을 건 비밀번호를 넣으면 풀리고, 모르면 풀지 않아요/); }
console.log('비밀번호 검사 통과');
