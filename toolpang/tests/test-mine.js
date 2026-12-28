// 즐겨찾기와 최근 쓴 도구 검사: node tests/test-mine.js
const assert = require('assert'), M = require('../site/mine.js'), none = M.clean(null);
assert.deepStrictEqual(none, { stars: [], recent: [] }); assert.deepStrictEqual(M.clean({ stars: ['/a', '/a', 3, 'javascript:x', '//evil.com'], recent: 'x' }), { stars: ['/a'], recent: [] });
let s = none; for (const u of ['/a', '/b', '/a', '/c']) s = M.opened(s, u); assert.deepStrictEqual(s.recent, ['/c', '/a', '/b']);
s = M.starred(s, '/a'); assert.deepStrictEqual(M.pick(s, ['/a', '/b', '/c']), ['/a', '/c', '/b']); assert.deepStrictEqual(M.pick(s, ['/b']), ['/b']); assert.deepStrictEqual(M.starred(s, '/a').stars, []);
for (let i = 0; i < 40; i++) s = M.opened(s, '/t' + i); assert.strictEqual(s.recent.length, 20); assert.strictEqual(M.pick(s, ['/a', ...s.recent]).length, 7);
// 첫 화면과 도구 쪽에 자리가 있다
const fs = require('fs'), h = f => fs.readFileSync(__dirname + '/../site/' + f, 'utf8'), home = h('index.html'); assert.ok(home.includes('id="mine"') && home.includes('/mine.js')); 
for (const [, u] of home.matchAll(/<a class="tool" href="\/([a-z0-9-]+)"/g)) { const t = h(u + '.html'); assert.ok(t.includes(`data-url="/${u}"`) && t.includes('src="/mine.js"'), u); }
console.log('내 도구 통과');
