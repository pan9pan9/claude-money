// 통신판매업 신고 면제, 사업자등록번호 끝자리, 쇼핑몰 아래 글
const assert = require('assert'), R = require('../site/report.js');
for (const [tx, n, free] of [['simple', 'over', true], ['simple', 'under', true], ['general', 'under', true], ['general', 'over', false], ['general', 'new', true], ['corp', 'over', false], ['corp', 'under', true]]) { const a = R.check(tx, n); assert.equal(a.free, free, tx + n); assert.equal(!!a.ask, free); }
assert.equal(R.check('simple', 'under').warn, ''); assert.ok(R.check('general', 'under').warn);
// 끝자리는 열에 하나만 맞는다
for (const head of ['123456789', '000000001', '987654321']) assert.equal([...'0123456789'].filter(d => R.bizOk(head + d)).length, 1);
assert.equal(R.bizOk('123-45-67891'), true); assert.equal(R.bizOk('123-45'), null); assert.equal(R.biz('1234567891'), '123-45-67891');
const f = R.footer({ shop: ' 도구 가게 ', boss: '김도구', no: '1234567891' }); assert.equal(f.text, '상호: 도구 가게\n대표자: 김도구\n사업자등록번호: 123-45-67891'); assert.deepEqual(f.need, ['주소', '전화', '이메일', '호스팅 서비스']);
