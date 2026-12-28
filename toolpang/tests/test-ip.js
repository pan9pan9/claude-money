// 내 아이피 확인: 접속 정보 읽기, 주소 종류, IP 대역
const assert = require('assert'), net = require('net'), M = require('../site/ip.js');
assert.deepEqual(M.trace('fl=1\nip=203.0.113.7\nuag=a=b c\nloc=KR\n').uag, 'a=b c');
// 주소 종류는 node가 아는 것과 같아야 한다
for (const s of ['1.2.3.4', '256.1.1.1', '1.2.3', '::1', '2001:db8::8a2e:370:7334', '2001:db8:85a3:0:1319:8a2e:370:7344', '1::2::3', ':::', '12345::', 'fe80:0:0:0:0:0:0:0:1', '', '::', 'a:b']) assert.equal(M.kind(s), ({ 4: 'IPv4', 6: 'IPv6', 0: '' })[net.isIP(s)], s);
for (const [t, a] of [['192.168.0.10/24', ['192.168.0.0', '192.168.0.255', '255.255.255.0', '192.168.0.1', '192.168.0.254', 254]], ['10.0.0.77/20', ['10.0.0.0', '10.0.15.255', '255.255.240.0', '10.0.0.1', '10.0.15.254', 4094]], ['203.0.113.9 255.255.255.248', ['203.0.113.8', '203.0.113.15', '255.255.255.248', '203.0.113.9', '203.0.113.14', 6]], ['1.2.3.4/32', ['1.2.3.4', '1.2.3.4', '255.255.255.255', '1.2.3.4', '1.2.3.4', 1]], ['1.2.3.4/31', ['1.2.3.4', '1.2.3.5', '255.255.255.254', '1.2.3.4', '1.2.3.5', 2]], ['8.8.8.8/0', ['0.0.0.0', '255.255.255.255', '0.0.0.0', '0.0.0.1', '255.255.255.254', 2 ** 32 - 2]]]) { const x = M.range(t); assert.deepEqual([x.net, x.last, x.mask, x.from, x.to, x.hosts], a, t); }
for (const t of ['300.1.1.1', '1.1.1.1/33', '1.1.1.1 255.0.255.0', '', 'abc']) assert.equal(M.range(t), null, t);
// BlockList로 특별한 주소를 맞춰 본다
const home = new net.BlockList(); for (const [b, l] of [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16]]) home.addSubnet(b, l);
for (let i = 0; i < 3000; i++) { const s = [[10, 172, 192, 100, 8][i % 5], i % 3 ? 16 + i % 20 : 168, i % 256, 1].join('.'); assert.equal(M.use(s).startsWith('집·회사'), home.check(s), s); }
assert.deepEqual(M.device('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36'), { browser: '삼성 인터넷 27', os: '안드로이드' });
assert.deepEqual(M.device('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'), { browser: '사파리 18', os: '아이폰' });
assert.deepEqual(M.device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 5).os, '아이패드');
assert.equal(M.country('KR'), '대한민국'); assert.equal(M.country('T1'), '');
console.log('내 아이피 확인 검사 통과');
