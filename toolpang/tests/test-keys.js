// 키보드·마우스 테스트: 자판 자리, 눌린 수, 함께 눌린 수, 두 번 눌림, 휠
const assert = require('assert'), K = require('../site/keys.js');
const boards = { win104: ['win', true], win87: ['win', false], win106: ['win', true, true], mac: ['mac', false], macfull: ['mac', true] }, size = { win104: 104, win87: 87, win106: 106, mac: 76, macfull: 107 };
for (const [n, a] of Object.entries(boards)) {
  const B = K.board(...a); assert.equal(K.total(B), size[n], n);
  for (const b of B) { const cells = new Set(); for (const k of b.keys) { assert.ok(Number.isInteger(k.x * 4) && Number.isInteger(k.w * 4) && Number.isInteger(k.y * 4) && k.x + k.w <= b.wide + 1e-9 && k.y + k.h <= 6.25, n + k.code); assert.ok(K.name(k.code));
    for (let x = k.x * 4; x < (k.x + k.w) * 4; x++) for (let y = k.y * 4; y < (k.y + k.h) * 4; y++) { const c = x + ',' + y; assert.ok(!cells.has(c), `${n} ${k.code} 자리가 겹침`); cells.add(c); } } }
}
{ const code = B => new Set(B.flatMap(b => b.keys.map(k => k.code))); assert.ok(!code(K.board('win', true)).has('Lang1')); assert.ok(code(K.board('win', true, true)).has('Lang1')); assert.ok(code(K.board('win', false)).has('ArrowUp') && !code(K.board('win', false)).has('Numpad1')); }
{ // 누르고 떼기, 되풀이 신호, 두 번 눌림
  const t = K.tester(40); assert.equal(t.down('KeyA', 0).bad, false); assert.equal(t.down('KeyA', 30), null); assert.equal(t.count.get('KeyA'), 1); t.lift('KeyA', 100);
  assert.equal(t.down('KeyA', 112).bad, true); t.lift('KeyA', 200); assert.equal(t.down('KeyA', 240).bad, false); t.lift('KeyA', 300); assert.equal(t.down('KeyB', 305).bad, false);
  assert.deepEqual(t.twice.get('KeyA'), { n: 1, gap: 12 }); t.lift('KeyB', 320); assert.equal(t.lift('KeyB', 321), false);
  t.down('KeyW', 400); t.down('KeyD', 410); t.down('Space', 420); assert.deepEqual(t.most, ['KeyW', 'KeyD', 'Space']); t.lift('KeyW', 430); t.down('KeyS', 440); assert.equal(t.most.length, 3); t.drop(); assert.equal(t.held.size, 0); assert.equal(t.down('KeyS', 445).bad, false, '창을 벗어나 놓친 키는 고장으로 세지 않는다');
  const B = K.board('win', false); assert.equal(K.left(B, t).length, 87 - 6); assert.equal(K.left(B, t, new Set(['F1', 'KeyA'])).length, 87 - 7);
  const r = K.report(B, t, new Set(), 'win'); assert.ok(r.includes('87개 중 6개') && r.includes('A 1번(12ms)') && r.includes('3개 (W, D, 스페이스)'), r); t.clear(); assert.equal(K.left(B, t).length, 87); assert.ok(K.report(B, t, new Set(), 'win').includes('두 번 눌린 키: 없음')); }
{ const w = K.wheel(); for (const [d, at] of [[1, 0], [1, 50], [-1, 80], [1, 110], [1, 160]]) w.roll(d, at); assert.equal(w.bounce, 1); assert.equal(w.down, 4); w.clear(); for (const [d, at] of [[1, 0], [1, 50], [-1, 700], [-1, 760], [1, 1500]]) w.roll(d, at); assert.equal(w.bounce, 0); }
assert.equal(K.name('Numpad7'), '텐키 7'); assert.equal(K.name('AltRight'), '오른쪽 Alt(한/영)'); assert.equal(K.name('AltRight', 'mac'), '오른쪽 option'); assert.equal(K.name('BrowserHome'), 'BrowserHome');
console.log('키보드 검사 통과');
