// 한글을 로마자로 바꾼다(국어의 로마자 표기법, 문화체육관광부 고시 제2014-42호). 도로 이름은 공식 이름을 먼저 쓰고, 이것은 공식 자료에 없는 건물 이름과 옛 이름에만 쓴다
const Roman = (() => {
  const CHO = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'], JUNG = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  // 받침: [뒤가 자음일 때 나는 소리, 뒤가 모음일 때 남는 소리, 뒤로 넘어가는 첫소리]
  const JONG = [['', '', ''], ['k', '', 'g'], ['k', '', 'kk'], ['k', 'k', 's'], ['n', '', 'n'], ['n', 'n', 'j'], ['n', '', 'n'], ['t', '', 'd'], ['l', '', 'r'], ['k', 'l', 'g'], ['m', 'l', 'm'], ['l', 'l', 'b'], ['l', 'l', 's'], ['l', 'l', 't'], ['p', 'l', 'p'], ['l', '', 'r'], ['m', '', 'm'], ['p', '', 'b'], ['p', 'p', 's'], ['t', '', 's'], ['t', '', 'ss'], ['ng', 'ng', ''], ['t', '', 'j'], ['t', '', 'ch'], ['k', '', 'k'], ['t', '', 't'], ['p', '', 'p'], ['', '', '']];
  const split = c => { const n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? [Math.floor(n / 588), Math.floor(n % 588 / 28), n % 28] : null; };
  function low(word) {
    let out = '', carry = null; const S = [...word];
    for (let i = 0; i < S.length; i++) {
      const c = split(S[i]); if (!c) { out += S[i]; carry = null; continue; }
      const next = S[i + 1] ? split(S[i + 1]) : null; let [a, v, j] = c, head = carry ?? CHO[a], tail = JONG[j][0]; carry = null;
      if (next) {
        const b = next[0];
        if (b === 11 && j && j !== 21) { tail = JONG[j][1]; carry = JONG[j][2]; if (next[1] === 20 && j === 7) carry = 'j'; if (next[1] === 20 && (j === 25 || j === 13)) carry = 'ch'; }
        else if (b === 2 || b === 6) tail = { k: 'ng', t: 'n', p: 'm' }[tail] ?? tail; // ㄴ, ㅁ 앞
        else if (b === 5 && j) { if (tail === 'l' || tail === 'n') { tail = 'l'; carry = 'l'; } else { tail = { k: 'ng', t: 'n', p: 'm' }[tail] ?? tail; carry = 'n'; } }
        if (b === 2 && tail === 'l') carry = 'l';
        if (j === 27 && b !== 11) { const h = { 0: 'k', 3: 't', 12: 'ch' }[b]; if (h) carry = h; } // ㅎ 받침 뒤의 ㄱ, ㄷ, ㅈ은 거세진다
      }
      out += head + JUNG[v] + tail;
    }
    return out;
  }
  const cap = s => s.replace(/^[a-z]/, c => c.toUpperCase());
  // 도로 이름: 화양로24번길 → Hwayang-ro 24beon-gil, 번영2로 → Beonyeong 2-ro
  function road(name) {
    const out = []; let rest = name;
    for (let m; (m = rest.match(/^(.*?[^\d])??(\d+)?([가-힣]*?)(대로|로|길)(?=\d|$)(.*)$/)); rest = m[5]) {
      const [, base = '', num = '', mid, kind] = m, end = { 대로: 'daero', 로: 'ro', 길: 'gil' }[kind];
      if (num) { if (base) out.push(cap(low(base))); out.push(num + low(mid) + '-' + end); } else out.push(cap(low(base + mid)) + '-' + end);
      if (!m[5]) return out.join(' ');
    }
    return [...out, cap(low(rest))].join(' ');
  }
  // 신산리 → Sinsan-ri, 역삼1동 → Yeoksam 1-dong
  const place = name => { const m = name.match(/^(.*?)(\d*)(특별자치시|시|군|구|읍|면|동|리)$/), end = m && { 시: 'si', 특별자치시: 'si', 군: 'gun', 구: 'gu', 읍: 'eup', 면: 'myeon', 동: 'dong', 리: 'ri' }[m[3]]; return !m || !m[1] ? cap(low(name)) : cap(low(m[1])) + (m[2] ? ' ' + m[2] : '') + '-' + end; };
  return { low, cap, road, place };
})();
if (typeof module !== 'undefined') module.exports = Roman;
