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
// 키 바꾸기를 따로 확인한다: 그려질 ABC 글을 처음부터 다시 읽어, 어느 키로 가도 모든 음이 똑같은 만큼 움직였는지 본다
const SHARP = 'FCGDAEB', SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hear = abc => {
  let sig = {}, bar = {}, tied = null; const out = [], key = n => { const k = Music.MAJ.indexOf(n) - 7; sig = {}; for (let i = 0; i < Math.abs(k); i++) sig[k > 0 ? SHARP[i] : SHARP[6 - i]] = Math.sign(k); };
  key(/^K:(\S+)$/m.exec(abc)[1]); const body = abc.split('\n').filter(l => l && !/^[A-Za-z]:/.test(l)).join(' ').replace(/"[^"]*"/g, '');
  for (const m of body.matchAll(/\[K:(\S+?)\]|(\|)|([_^=]*)([A-Ga-g])([,']*)(\d*)(-?)/g)) {
    if (m[1]) key(m[1]); else if (m[2]) bar = {}; else { const L = m[4].toUpperCase(), at = L + (m[4] === L ? 4 : 5) + m[5], a = m[3] ? { '^': 1, '^^': 2, _: -1, __: -2, '=': 0 }[m[3]] : tied && tied.at === at ? tied.a : bar[at] ?? sig[L] ?? 0; if (m[3]) bar[at] = a; const o = (m[4] === L ? 4 : 5) + [...m[5]].reduce((t, c) => t + (c === "'" ? 1 : -1), 0); if (!tied) out.push(SEMI[L] + a + 12 * (o + 1)); tied = m[7] ? { at, a } : null; }
  } return out;
};
const N = (p, a, t) => ({ p, d: 1, ...(a && { a }), ...(t && { t }) }), odd = k => ({ k, minor: false, meter: '4/4', sys: [{ m: [{ n: [N('C5', '#'), N('C5'), N('B4', 'b'), N('B4', 'n')] }, { n: [N('F4', '#'), N('E4'), N('D5', 'b'), N('G4', '', 1)] }, { n: [N('G4'), N('A4', 'n'), N('F4'), N('C5')] }, { n: [N('E5', 'b'), N('E5'), N('F5', 'n'), N('B3')] }] }] });
const play = (g, sh) => g.sys.flatMap((Y, si) => hear(Music.line(g, Y.m.map((m, mi) => ({ m, si, mi })), { shift: sh, chords: true, verses: [0], meter: true }).abc));
assert.deepEqual(hear('K:G\nF2 G2 =F2 F2 | F2 ^c2 c,2 |'), [66, 67, 65, 65, 66, 73, 60]);
for (const g of [song, ...Array.from({ length: 13 }, (_, i) => Music.sounding(odd(i - 6)))]) { const was = play(g, Music.shift(g, Music.pcOf(Music.MAJ[g.k + 7]))); assert.ok(was.length > 10); for (let pc = 0; pc < 12; pc++) for (const oct of [-1, 0, 1]) { const sh = Music.shift(g, pc, oct); assert.deepEqual(play(g, sh), was.map(v => v + sh.s), `${g.k}에서 ${pc}, ${oct}`); } }
assert.deepEqual(play(Music.sounding(odd(0)), Music.shift({ k: 0, minor: false }, 0)).slice(0, 4), [73, 73, 70, 71]);
// 이조 악기: C키 악보는 B♭ 악기에서 D키(반음 2개 위), E♭ 악기에서 A키(반음 9개 위)
assert.deepEqual([Music.shift({ k: 0, minor: false }, 2, 0), Music.shift({ k: 0, minor: false }, 9, 1)].map(s => [s.s, Music.keyName(s.k)]), [[2, 'D'], [9, 'A']]);
