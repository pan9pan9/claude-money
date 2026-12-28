// 특수문자 모음: 글자 자료, 자음+한자 표, 찾기, 글 꾸미기
const assert = require('assert'), fs = require('fs'), S = require('../site/special.js');
for (const g of S.GROUPS) {
  const all = g.items.map(x => x.c); assert.equal(new Set(all).size, all.length, g.name + ': 같은 글자가 두 번');
  for (const x of g.items) {
    assert.ok(x.c && x.name && !/undefined/.test(x.name + x.words), JSON.stringify(x)); assert.ok(g.wide || S.clusters(x.c).length <= 5, x.c);
    assert.ok(![...x.c].some(c => /\p{Emoji_Presentation}|\p{Cn}|\p{Co}|\p{Cs}/u.test(c)), x.c + ' 이모지로만 보이거나 없는 글자'); assert.equal(S.ALL.get(x.c).c, x.c);
  }
}
assert.ok(S.ALL.size > 1400); assert.equal(new Set(S.BEST.map(x => x.c)).size, S.BEST.length); assert.ok(S.BEST.every(x => x && x.name));
{ // 자음+한자로 나오는 글자는 모두 KS X 1001의 기호 자리(1~12구)에 있고, 그 자리의 글자는 빠짐없이 어느 한 자음에 있다
  const d = new TextDecoder('euc-kr'), ks = new Set(); for (let h = 0xa1; h <= 0xa9; h++) for (let l = 0xa1; l <= 0xfe; l++) { const c = d.decode(Uint8Array.of(h, l)); if (c.length === 1 && c !== '\ufffd') ks.add(c); }
  const mine = Object.values(S.HANJA).flatMap(s => [...s]); assert.equal(new Set(mine).size, mine.length, '두 자음에 든 글자');
  for (const c of mine) assert.ok(ks.has(c) || c === '®', c + ' 은 이 표에 없다'); // ®는 나중에 더해졌다
  // °는 어느 자음인지 확인하지 못해 알리지 않는다
  const lost = [...ks].filter(c => !mine.includes(c) && !/[Ａ-Ｚａ-ｚ]/.test(c)); assert.deepEqual(lost, ['\u3000', '\u00ad', '\u00b0', '\u3164'], '빠진 글자 ' + lost.join(''));
  assert.deepEqual(['★', '①', '℃', '「」', '♥', '½', 'α', '㉮', '✔', '™'].map(S.hanja), ['ㅁ', 'ㅇ', 'ㄹ', 'ㄴ', 'ㅁ', 'ㅊ', 'ㅎ', 'ㅅ', '', 'ㅁ']); }
const top = (q, n = 1) => S.search(q).slice(0, n).map(x => x.c).join('');
for (const [q, want] of [['별', '★'], ['하트', '♥'], ['화살표', '→'], ['체크', '✓'], ['동그라미 숫자', '①'], ['동그라미숫자', '①'], ['단위', '℃'], ['괄호', '「」'], ['전화', '☎'], ['꽃', '✿'], ['당구장', '※'], ['가운뎃점', '·'], ['루베', '㎥'], ['평방미터', '㎡'], ['검은 별', '★'], ['하트 특수문자', '♥'], ['고양이 이모티콘', '(=^･ω･^=)'], ['절하는 이모티콘', 'm(_ _)m'], ['1/2', '½'], ['★', '★'], ['U+2665', '♥'], ['주식회사', '㈜'], ['아래아', 'ㆍ'], ['공백', '\u3164'], ['동그라미 12', '⑫']]) assert.equal(top(q), want, q);
assert.equal(top('♥★', 2), '♥★'); assert.deepEqual(S.search('없는말이에요'), []); assert.deepEqual(S.search('  '), []); assert.ok(!S.search('전화').some(x => /이전/.test(x.words))); assert.deepEqual(S.search('U+110000'), []);
{ const get = (t, n) => (S.dress(t).find(x => x[0] === n) || [])[1];
  assert.equal(get('Hi 12', '굵은 글씨'), '𝐇𝐢 𝟏𝟐'); assert.equal(get('CHNPQRZ', '겹글씨'), 'ℂℍℕℙℚℝℤ'); assert.equal(get('Az09', '동그라미'), 'Ⓐⓩ⓪⑨'); assert.equal(get('Hello', '뒤집기'), 'ollǝH'); assert.equal(get('도구 팡', '하트 사이에'), '도♡구♡팡'); assert.equal(get('팡', '취소선'), '팡\u0336');
  assert.equal(S.dress('도구팡')[0][0], '별'); assert.ok(!get('도구팡', '굵은 글씨')); assert.equal(S.dress('Hello')[0][0], '굵은 글씨'); assert.deepEqual(S.dress('   '), []);
  for (const [n, t] of S.dress('The quick brown FOX jumps 0123456789 over the lazy dog')) assert.ok(!/\p{Cn}|undefined/u.test(t), n); }
assert.equal(S.show('♥'), '♥\ufe0e'); assert.equal(S.show('ʚ♥ɞ'), 'ʚ♥\ufe0eɞ'); assert.equal(S.show('①#1'), '①#1'); assert.equal(S.codes('♥'), 'U+2665');
{ // 쪽에 미리 그려 둔 글자판: 화면에만 붙인 표시를 빼면 자료와 같다
  const h = fs.readFileSync(__dirname + '/../site/special-characters.html', 'utf8'), plain = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); let n = 0;
  for (const m of h.matchAll(/<button type="button" class="sc-key(?: is-pair)?"[^>]*>([^<]*)<\/button>/g)) { assert.ok(S.get(plain(m[1]).replace(/\ufe0e/g, '')), m[1]); n++; } assert.equal(n + (h.match(/sc-key is-blank/g) || []).length, S.BEST.length + S.GROUPS.reduce((a, g) => a + g.items.length, 0)); }
console.log('특수문자 검사 통과');
