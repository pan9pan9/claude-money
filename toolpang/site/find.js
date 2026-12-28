// 첫 화면 도구 찾기. 붙여 쓴 말, 조사, 다른 말, 영문 자판으로 친 한글, 한 글자 오타까지 찾고 가까운 것부터 놓는다
const Find = (() => {
  // 도구 목록에 없는 말 → 목록에 있는 말. 도구가 늘면 여기에 더한다
  const SAME = { 캘린더: '달력', calendar: '달력', 카렌다: '달력', 협찬문구: '공정위', 광고문구: '공정위', 알바비: '주휴수당', 아르바이트: '알바', 휴가: '연차', 알바월급: '주휴수당', 종소세: '3.3', 종합소득세: '3.3', sudoku: '스도쿠', chess: '체스', omok: '오목', timer: '타이머', stopwatch: '스톱워치', ladder: '사다리', roulette: '돌림판', 룰렛: '돌림판', typing: '타자', 누끼: '배경', 사이즈: '크기', 이미지: '사진', 비디오: '동영상', 비번: '비밀번호', 암호: '비밀번호', 회사그만: '사직서', 인보이스: '견적서', 공탁: '차용증', gif: '움짤', 짤: '움짤', 월급계산: '연봉', 봉급: '연봉', 급여: '연봉', 음악: '음원', 노래: '음원', 소리: '음원', 문서: 'pdf' };
  // 어느 도구에나 붙는 말. 못 찾으면 없는 셈 친다
  const LOOSE = new Set('무료 사이트 프로그램 어플 앱 온라인 하기 하는법 방법 만들기 만드는법 계산 계산기 변환 변환기 도구 툴 추천 다운로드 양식 바꾸기 해주세요 해줘 좀 자동 쉬운 간단 2026 2027'.split(' '));
  const JOSA = /(에서|으로|하고|이랑|을|를|이|가|은|는|로|에|의|도|와|과|랑)$/;
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  const PART = Object.fromEntries('ㄳㄱㅅ ㄵㄴㅈ ㄶㄴㅎ ㄺㄹㄱ ㄻㄹㅁ ㄼㄹㅂ ㄽㄹㅅ ㄾㄹㅌ ㄿㄹㅍ ㅀㄹㅎ ㅄㅂㅅ ㅘㅗㅏ ㅙㅗㅐ ㅚㅗㅣ ㅝㅜㅓ ㅞㅜㅔ ㅟㅜㅣ ㅢㅡㅣ'.split(' ').map(p => [p[0], p.slice(1)]));
  // 두벌식 자판에서 누르는 순서대로 푼 글
  const keys = s => [...s].map(c => { const n = c.charCodeAt(0) - 0xAC00; return (n < 0 || n > 11171 ? [c] : [CHO[Math.floor(n / 588)], JUNG[Math.floor(n % 588 / 28)], JONG[n % 28]]).map(j => PART[j] || j).join(''); }).join('');
  const QWERTY = Object.fromEntries([...'qwertyuiopasdfghjklzxcvbnmQWERTOP'].map((k, i) => [k, [...'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔㅁㄴㅇㄹㅎㅗㅓㅏㅣㅋㅌㅊㅍㅠㅜㅡㅃㅉㄸㄲㅆㅒㅖ'][i]]));
  const typed = s => [...s].map(c => QWERTY[c] || QWERTY[c.toLowerCase()] || c).join('');
  // 한 자모만 다르거나, 빠지거나, 더 있는지
  function near(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y; }
  const flat = s => s.replace(/\s/g, '');
  // tools: [{ name, group, words }] (words는 설명·묶음·찾는 말). 한 번만 준비한다
  function ready(tools) {
    const T = tools.map((t, i) => { const name = t.name.toLowerCase(), words = `${name} ${t.words.toLowerCase()}`, list = [...new Set(words.split(/[\s·,()]+/).filter(w => w.length > 1))]; return { i, name: flat(name), group: (t.group || '').split('·'), all: flat(words), list, keyName: keys(flat(name)), keyAll: keys(words), keyList: list.map(keys) }; });
    const known = w => T.some(t => t.all.includes(w));
    const bare = w => { const b = w.replace(JOSA, ''); return b.length > 1 ? b : w; };
    // 붙여 쓴 말을 아는 말로 나눈다. 두 글자부터, 조각은 적을수록 좋다. 통째로는 여기서 보지 않는다
    function split(w) { const best = [[]]; for (let e = 1; e <= w.length; e++) { best[e] = null; for (let s = 0; s <= e - 2; s++) if (best[s] && e - s < w.length) { const p = w.slice(s, e), k = SAME[p] ? [SAME[p]] : known(p) || LOOSE.has(p) ? [p] : null; if (k && (!best[e] || best[s].length + 1 < best[e].length)) best[e] = [...best[s], ...k]; } } return best[w.length]; }
    // 말 하나를 여러 가지로 본다. 그대로, 조사를 뗀 것, 다른 말, 나눈 것. 어디에도 없으면 null
    function ways(w) { const b = bare(w), L = [w, b].filter(known).map(x => [x]); for (const x of [w, b]) { if (SAME[x]) L.push([SAME[x]]); const k = split(x); if (k && k.length > 1) L.push(k); } return L.length ? L : null; }
    const fits = (t, W) => W.some(p => p.every(w => t.all.includes(w)));
    const one = (t, w) => t.name.startsWith(w) ? 26 : t.name.includes(w) ? 20 : t.group.includes(w) ? 15 : t.list.includes(w) ? 6 : 1;
    const worth = (t, W) => Math.max(...W.map(p => p.every(w => t.all.includes(w)) ? p.reduce((n, w) => n + one(t, w), 0) / p.length : 0));
    const score = (t, L, q) => (t.name === q ? 200 : t.name.startsWith(q) ? 100 : t.name.includes(q) ? 60 : 0) + L.reduce((n, W) => n + worth(t, W), 0);
    const sort = (hits, n) => hits.map(t => [t, n(t)]).sort((a, b) => b[1] - a[1] || a[0].i - b[0].i).map(([t]) => t.i);
    // 도구 순서를 돌려준다. 빈 말이면 null
    return function find(text) {
      const q = text.trim().toLowerCase().replace(/[!?~"'‘’“”]/g, ''); if (!q) return null; const whole = q.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, ''), W = whole.split(/\s+/).filter(Boolean);
      if (W.length) {
        const try1 = L => { if (!L.length || L.includes(null)) return null; const hits = T.filter(t => L.every(w => fits(t, w))); return hits.length ? sort(hits, t => score(t, L, flat(whole))) : null; };
        // 다 맞는 도구가 없으면 '무료', '사이트' 같은 말을 빼고 다시 본다
        const hit = try1(W.map(ways)) || try1(W.filter(w => !LOOSE.has(w) && !LOOSE.has(bare(w))).map(ways)); if (hit) return hit;
      }
      // 아직 치는 중이거나(이려 → 이력서) 영문 자판으로 친 한글(dlfurtj)
      const K = /^[a-z\s]+$/.test(q) ? typed(flat(text.trim())) : keys(flat(q)); if (K.length < 2) return [];
      const mid = T.filter(t => t.keyList.some(k => k.startsWith(K)) || t.keyName.includes(K)); if (mid.length) return sort(mid, t => t.keyName.startsWith(K) ? 3 : t.keyName.includes(K) ? 2 : 1);
      // 자모 하나가 틀린 말. 짧은 말은 다른 말과 겹치므로 자모 다섯부터
      if (K.length < 5) return []; return sort(T.filter(t => near(K, t.keyName) || t.keyList.some(k => near(K, k))), t => near(K, t.keyName) || t.keyName.includes(K.slice(0, 4)) ? 2 : 1);
    };
  }
  return { ready, keys, typed, near };
})();
if (typeof module !== 'undefined') module.exports = Find;
