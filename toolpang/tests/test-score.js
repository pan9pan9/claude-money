// 악보 PPT 변환기: 키 바꾸기, 배경 밝기 판단, 부품 파일
const assert = require('assert'), fs = require('fs'), path = require('path'), site = path.join(__dirname, '../site');
const { Music, EXAMPLE } = require('../site/score.js'), B = require('../site/score-back.js');
const song = Music.sounding(JSON.parse(JSON.stringify(EXAMPLE)));
// G에서 A로: 반음 2개, 올림표 1개에서 3개. 코드도 함께
const up = Music.shift({ k: 1, minor: false }, 9); assert.deepEqual(up, { s: 2, d: 1, f: 2, k: 3 });
assert.equal(Music.chord('G', up), 'A'); assert.equal(Music.chord('Em', up), 'F#m'); assert.equal(Music.chord('D7/F#', up), 'E7/G#');
// 열두 키 어디로 가도 조표는 여섯 개를 넘지 않고, 원래 키로 돌아오면 그대로다
for (let k = -6; k <= 6; k++) for (const minor of [false, true]) for (let pc = 0; pc < 12; pc++) { const s = Music.shift({ k, minor }, pc); assert.ok(Math.abs(s.k) <= 6, `${k} ${pc}`); assert.ok(Math.abs(s.s) <= 6, `${k} ${pc} ${s.s}`); }
assert.equal(Music.shift({ k: 1, minor: false }, 7).s, 0);
for (const Y of song.sys) for (const m of Y.m) assert.ok(Music.total(m) <= Music.beats(song.meter) + .01);
// 배경이 어두우면 흰 악보, 밝으면 검정 악보
const lum = hex => B.light([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).concat(255)), want = { '#000000': 1, '#1c2742': 1, '#12402f': 1, '#5a1f33': 1, '#4d5563': 1, '#ffffff': 0, '#00b140': 1 };
assert.deepEqual(Object.keys(B.COLORS).sort(), Object.keys(want).sort()); for (const h in want) assert.equal(B.isDark(lum(h)), !!want[h], h);
assert.equal(B.isDark(lum('#fbf7ee')), false); assert.equal(new Set(B.LIST.map(l => l[0])).size, 8);
// 쪽이 쓰는 부품이 다 있고 CDN에서 받지 않는다
for (const f of ['abcjs.js', 'pptxgen.js', 'jszip.js', 'cfb.js', 'tess.js', 'tess-worker.js', 'tess-core.js', 'kor.traineddata.gz', 'PaperLight.woff2', 'PaperMid.woff2', 'PaperAcc.woff2', 'sky.jpg', 'LICENSE.txt']) assert.ok(fs.existsSync(path.join(site, 'score', f)), f);
for (const f of ['score.js', 'score-back.js', 'score-ui.js']) assert.doesNotMatch(fs.readFileSync(path.join(site, f), 'utf8'), /cdn|unpkg|jsdelivr|anthropic|window\.claude/i, f);
