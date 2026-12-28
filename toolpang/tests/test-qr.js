// QR코드: 모양을 바꿔도 읽는 데 쓰는 자리는 그대로인지, 여러 개 나누기, 라벨 부품
const assert = require('assert'), q = require('../site/qr.js'), L = require('../site/label.js');
assert.deepEqual(q.marks(21), []); assert.deepEqual(q.marks(25), [[18, 18]]);
assert.deepEqual([...new Set(q.marks(45).flat())].sort((a, b) => a - b), [6, 22, 38]); // 버전 7의 표준 자리
assert.deepEqual([...new Set(q.marks(145).flat())].sort((a, b) => a - b), [6, 34, 60, 86, 112, 138]); // 버전 32만 간격이 다르다
assert.deepEqual([...new Set(q.marks(177).flat())].sort((a, b) => a - b), [6, 30, 58, 86, 114, 142, 170]);
for (const dot of ['square', 'round', 'dot']) for (const eye of ['square', 'round', 'circle']) for (const hole of [false, true]) { const s = q.shape(25, (y, x) => (x + y) % 2 === 0, { dot, eye, hole }); assert.equal(s.all, 33); assert.ok(s.dots && s.eyes && !/NaN|undefined/.test(s.dots + s.eyes)); }
assert.ok(q.shape(25, () => true, { hole: true }).dots.length > 10);
assert.deepEqual(q.lines('1번 테이블, a.kr/1\n\n2번\thttps://a.kr/?q=1,2\na.kr/x,y\nhttps://a.kr/?q=1,2\n그냥 글').map(x => [x.name, x.value]), [['1번 테이블', 'https://a.kr/1'], ['2번', 'https://a.kr/?q=1,2'], ['QR 3', 'https://a.kr/x,y'], ['QR 4', 'https://a.kr/?q=1,2'], ['QR 5', '그냥 글']]);
assert.equal(q.lines('a\n'.repeat(500)).length, 200);
// 만들지 못한 줄은 몇 줄인지 알린다. 엑셀에서 주소 칸이 빈 줄은 이름을 QR로 만들지 않는다
assert.match(q.missed('a\n'.repeat(230)), /200개까지.*뒤의 30줄은 빠졌/); assert.equal(q.missed('a\n\n'.repeat(200)), ''); assert.match(q.missed('1번,\n2번, a.kr/2\n3번\t\n'), /주소가 없는 2줄/); assert.equal(q.missed('1번, a.kr/1\n2번, '), '', '쓰고 있는 줄은 세지 않는다'); assert.equal(q.missed(''), '');
assert.deepEqual(q.lines('1번\t\n2번\t a.kr/2 \n\ta.kr/3\n  4번, a.kr/4').map(x => [x.name, x.value]), [['2번', 'https://a.kr/2'], ['QR 3', 'https://a.kr/3'], ['4번', 'https://a.kr/4']]);
assert.match(q.payload('wifi', { ssid: 'x', pass: 'y', hide: true }), /H:true;;$/); assert.match(q.payload('card', { name: '김', home: 'a.kr' }), /URL:https:\/\/a\.kr\r\nEND/);
// 라벨: 실제 크기 적기, A4에 놓기
{ const png = new Uint8Array(33 + 12); png.set([0, 0, 0, 0, 73, 68, 65, 84], 33); const o = L.stamp(png, 11811); assert.equal(o.length, png.length + 21); assert.equal(String.fromCharCode(...o.slice(37, 41)), 'pHYs'); assert.equal(o[41] * 2 ** 24 + o[42] * 65536 + o[43] * 256 + o[44], 11811); assert.equal(L.stamp(o, 100).length, o.length); assert.equal(L.crc32([73, 69, 78, 68]), 0xae426082); }
assert.deepEqual([L.grid(50, 50).cols, L.grid(50, 50).rows, L.grid(50, 50).shrunk], [3, 5, false]); assert.deepEqual([L.grid(300, 100).cols, L.grid(300, 100).shrunk], [1, true]);
for (let w = 5; w < 250; w += 7) for (let h = 5; h < 320; h += 11) { const g = L.grid(w, h); assert.ok(g.cols * g.w + (g.cols - 1) * g.gap <= 190.001 && g.rows * g.h + (g.rows - 1) * g.gap <= 277.001); }
