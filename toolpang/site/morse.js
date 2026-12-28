// 모스부호의 셈: 글을 부호로, 부호를 글로, 소리가 나는 때, WAV 파일. 화면은 morse-ui.js
// 한글·영어·숫자·기호 표는 「무선국의 운용 등에 관한 규정」(중앙전파관리소고시 제2025-1호) 별표 1. @와 ×와 %는 ITU-R M.1677-1. 느낌표는 두 표에 없어 흔히 쓰는 부호다
(root => {
  const table = s => Object.fromEntries(s.trim().split(/\s+/).map(x => [x[0], x.slice(1)]));
  const CONS = table('ㄱ.-.. ㄴ..-. ㄷ-... ㄹ...- ㅁ-- ㅂ.-- ㅅ--. ㅇ-.- ㅈ.--. ㅊ-.-. ㅋ-..- ㅌ--.. ㅍ--- ㅎ.---');
  const VOWS = table('ㅏ. ㅑ.. ㅓ- ㅕ... ㅗ.- ㅛ-. ㅜ.... ㅠ.-. ㅡ-.. ㅣ..- ㅐ--.- ㅔ-.--');
  const ALPHA = table('A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--..');
  const DIGIT = table('1.---- 2..--- 3...-- 4....- 5..... 6-.... 7--... 8---.. 9----. 0-----');
  const SIGN = Object.fromEntries([['.', '.-.-.-'], [',', '--..--'], ['?', '..--..'], ['!', '-.-.--'], ["'", '.----.'], ['"', '.-..-.'], ['(', '-.--.'], [')', '-.--.-'], ['-', '-....-'], ['/', '-..-.'], [':', '---...'], ['=', '-...-'], ['+', '.-.-.'], ['@', '.--.-.']]);
  const flip = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])), KO = { ...flip(CONS), ...flip(VOWS) }, EN = { ...flip(ALPHA), '..-..': 'É' }, REST = { ...flip(DIGIT), ...flip(SIGN) };

  // ---- 자모 ----
  const FIRST = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], MID = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], LAST = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
  // 표에 없는 된소리·겹받침·겹모음은 낱자로 나누어 보낸다
  const SPLIT = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ', ㅒ: 'ㅑㅣ', ㅖ: 'ㅕㅣ', ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
  const JOIN = { ...flip(SPLIT), ㅏㅣ: 'ㅐ', ㅓㅣ: 'ㅔ', ㅗㅏㅣ: 'ㅙ', ㅜㅓㅣ: 'ㅞ' };
  const jamo = ch => { const n = ch.charCodeAt(0) - 0xac00; if (n >= 0 && n < 11172) return [FIRST[n / 588 | 0], MID[(n % 588) / 28 | 0], LAST[n % 28]].flatMap(j => [...(SPLIT[j] || j)]); return [...(SPLIT[ch] || ch)]; };
  const syllable = (a, b, c = '') => String.fromCharCode(0xac00 + (FIRST.indexOf(a) * 21 + MID.indexOf(b)) * 28 + LAST.indexOf(c));

  // ---- 글을 부호로 ----
  const SAME = { '“': '"', '”': '"', '‘': "'", '’': "'", '–': '-', '—': '-', '−': '-', '÷': ':', '×': 'X', '。': '.', '、': ',', '…': '.' };
  const plain = s => s.normalize('NFC').replace(/[\uff01-\uff5e]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[“”‘’–—−÷×。、…]/g, c => SAME[c]).replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n').replace(/[\u200b-\u200d\ufe0f\ufeff]/g, '');
  const one = c => CONS[c] || VOWS[c] || ALPHA[c.toUpperCase()] || DIGIT[c] || SIGN[c] || (/^é$/i.test(c) ? '..-..' : '');
  /** 줄 → 낱말 → 글자. 글자는 {ch, parts:[[자모나 글자, 부호], …]}. 부호가 없는 글자는 lost에 모은다 */
  function encode(text) {
    const lost = new Set(), lines = plain(text).split('\n').map(line => line.split(/\s+/).filter(Boolean).map(word => {
      const out = []; for (const [i, ch] of [...word].entries()) {
        // 2%는 2-0/0으로 보낸다(ITU-R M.1677-1 3.3)
        const parts = ch === '%' ? [.../\d/.test([...word][i - 1] || '') ? '-0/0' : '0/0'].map(c => [c, one(c)]) : jamo(ch).map(j => [j, one(j)]);
        if (parts.every(p => p[1])) out.push({ ch, parts }); else lost.add(ch);
      } return out;
    }).filter(w => w.length));
    return { lines, lost: [...lost], code: write(lines) };
  }
  const write = lines => lines.map(l => l.map(w => w.flatMap(c => c.parts.map(p => p[1])).join(' ')).join(' / ')).join('\n');

  // ---- 부호를 글로 ----
  const DOT = '.·•․・∙ㆍᆞ●*．', DASH = '-_–—−‐‑‒―ーㅡ━─－';
  // 아이폰은 이어 친 줄 둘(--)을 긴 줄(—) 하나로 바꾼다. 짧은 줄과 섞여 있으면 둘로 되돌린다
  const clean = s => [...(/-/.test(s) && /—/.test(s) ? s.replace(/—/g, '--') : s)].map(c => DOT.includes(c) ? '.' : DASH.includes(c) ? '-' : c).join('').replace(/…/g, '...').replace(/／/g, '/').replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n');
  /** 부호로 쓴 글인가: 점과 줄, 빈칸, 빗금뿐이고 점이나 줄이 하나는 있다 */
  const isCode = s => { const c = clean(s); return /[.-]/.test(c) && /^[.\-\s/|]+$/.test(c); };
  const words = code => clean(code).split('\n').map(l => l.split(/[/|]|\s{3,}|\t/).map(w => w.trim().split(/\s+/).filter(Boolean)).filter(w => w.length));

  // 같은 자모 둘은 '받침 + 첫소리'(학교)일 수도 '된소리'(하꾜)일 수도 있다. 자주 쓰는 말에 맞추고, 화면에서 눌러 바꿀 수 있게 다른 답도 준다
  const isV = j => j in VOWS, HARD = 'ㄱㄷㅂㅅㅈ';
  // 자음 묶음 하나를 나누는 모든 방법. [받침, 첫소리]. 첫 답이 흔한 것
  function cuts(run, start) {
    const k = run.length, out = [], coda = r => r.length ? r.length === 1 ? (LAST.includes(r[0]) ? r[0] : null) : r.length === 2 && LAST.includes(JOIN[r.join('')]) ? JOIN[r.join('')] : null : '';
    for (const n of [1, 2]) { if (k < n || n === 2 && !(run[k - 1] === run[k - 2] && HARD.includes(run[k - 1]))) continue; const c = coda(run.slice(0, k - n)); if (c !== null && !(start && c)) out.push([c, n === 2 ? JOIN[run[k - 1] + run[k - 2]] : run[k - 1]]); }
    if (out.length < 2) return out;
    // 두 자음이면 ㅂㅂ·ㅅㅅ만 된소리(오빠, 아씨), 나머지는 받침(학교, 받다). 세 자음이면 ㄲ·ㅆ·ㅄ·ㄶ 받침(깎고, 있습, 없습), 나머지는 된소리(할까, 진짜)
    const tight = k === 2 ? 'ㅂㅅ'.includes(run[0]) : !(run[0] === run[1] || run[0] === 'ㅂ' && run[1] === 'ㅅ'); return tight ? out.reverse() : out;
  }
  const spell = word => [...word].map(ch => { const n = ch.charCodeAt(0) - 0xac00; return [FIRST[n / 588 | 0], MID[(n % 588) / 28 | 0], LAST[n % 28]]; });
  /** 자모 배열을 글자로. [{ch, from, to, turn}]. turn은 앞 글자와 함께 달리 읽을 수 있을 때 묶음 번호. picks는 {묶음 번호: 몇째 답} */
  function build(list, picks = {}, learn = true) {
    const runs = []; for (let i = 0; i < list.length;) { const v = isV(list[i]), a = i; while (i < list.length && isV(list[i]) === v) i++; runs.push({ v, a, b: i }); }
    // 모음은 붙일 수 있는 만큼 묶는다. 두 번째 묶음부터는 첫소리가 없는 홀모음이다
    const out = [], sets = {}; let open = null; const lone = (from, to) => { for (let i = from; i < to; i++) out.push({ ch: list[i], from: i, to: i + 1, lone: true }); };
    runs.forEach((r, n) => {
      const seg = list.slice(r.a, r.b), next = runs[n + 1];
      if (r.v) { let k = 0; for (const m of [3, 2, 1]) if (seg.length >= m && (m === 1 || JOIN[seg.slice(0, m).join('')])) { k = m; break; } const mid = k === 1 ? seg[0] : JOIN[seg.slice(0, k).join('')]; if (open) { out.push({ ch: '', from: open.at, to: r.a + k, bits: [open.onset, mid, ''], turn: open.turn }); open = null; } else { out.push({ ch: mid, from: r.a, to: r.a + k, lone: true }); } lone(r.a + k, r.b); return; }
      const host = out.at(-1)?.bits && out.at(-1).to === r.a ? out.at(-1) : null;
      if (!next) { // 낱말 끝: 받침이 되면 붙이고, 아니면(ㅋㅋㅋ) 낱자로 둔다
        const c = !host ? null : seg.length === 1 ? (LAST.includes(seg[0]) ? seg[0] : null) : seg.length === 2 && LAST.includes(JOIN[seg.join('')]) ? JOIN[seg.join('')] : null;
        if (c) { host.bits[2] = c; host.to = r.b; } else { const take = host && seg.length > 1 && !(seg[0] === seg[1]) ? 1 : 0; if (take) { host.bits[2] = seg[0]; host.to = r.a + 1; } lone(r.a + take, r.b); } return;
      }
      let ways = cuts(seg, !host), skip = 0; while (!ways.length) { skip++; ways = cuts(seg.slice(skip), true); } // 붙지 않는 앞쪽 자음은 낱자로 둔다
      const known = ways.length > 1 && learn ? habit(list, r) : -1, base = known < 0 ? 0 : ways.findIndex(w => (w[1].length === 1 && FIRST.includes(w[1]) && SPLIT[w[1]] ? 1 : 0) === known), at = picks[r.a] !== undefined ? picks[r.a] % ways.length : Math.max(0, base), [coda, onset] = ways[at], size = SPLIT[onset] ? 2 : 1;
      if (ways.length > 1) sets[r.a] = { at, n: ways.length }; lone(r.a, r.a + skip); if (coda) { host.bits[2] = coda; host.to = r.b - size; } if (host && ways.length > 1) host.turn ??= r.a;
      open = { at: r.b - size, onset, turn: ways.length > 1 ? r.a : undefined };
    });
    for (const s of out) if (s.bits) s.ch = syllable(...s.bits); return { out, sets };
  }
  // 위의 규칙과 다르게 읽는 흔한 말. 자모가 같은 자리에 나오면 이 말대로 나눈다
  const HABITS = `아까 가까 이끌 이끼 토끼 아끼 바꾸 바꿔 바꿀 바꿈 바뀌 바꼈 어깨 느끼 느낌 느껴 새끼 조끼 도끼 미끄 미끼 부끄 거꾸 꼬끼 코끼 자꾸 까지 께서 께요 새까 비꼬 가꾸 가꿔 도깨 떠꺼 뚜껑 두껍 두꺼 지껄 다까 때까 아껴 아꼈 뀌 배꼽 어꺼 바깥 미꾸 이꼬 메꾸 까지 니까 끼리 뿐 가끔 글꼴 일꾼 딸깍 누끼 나뿐 리끝 작권 입부 각각 날자꾸 보자꾸 하자꾸 꾸러 꾸준 끼니 깔끔 깨끗 예쁘 바쁘 이쁘 끔찍
이따 어떻 어떤 어떠 어때 어떡 아따 이때 그때 저때 보따 사또 되따 허따 오뚝 오뚜 우뚝 뒤따 따따 또따 기똥 뜨뜻 메뚜 귀뚜 귀띔 에따 나뚜 부뚜 머뜩 얼떨 거뜬 가뜩 이뜻 소떡 호떡 가래떡 개떡 비뚤 삐뚤 다또 여때 빠뜨 어뜨 깨뜨 터뜨 무너뜨 따뜻 어떨 너뛰 너뛴 너뛸 너뛰어 이때 그때 뜨리 뜨려
급별 급받 급보 습보 입보 급분 섭씨 입법 합법 답변 협박 급박 압박 십분 집밥 접붙 입버 습법 겁박 십벌 업법 첩보 답방 급부 급변 급방 갑부 합병 업보 집배 잡부 답보 십번 십본 섭벌 십배 집번 밥벌 법법 접변 납부 입방 흡반 톱밥 컵밥 납북 합본 덮밥 십부
못생 옷소 옷속 맛소 맛살 햇살 햇수 못살 못쓰 비슷 엿새 닷새 못서 뒷사 옛사 헛소 헛수 릿수 릿속 탓설 잇속 웃음소 첫사 첫소 첫손 첫새 첫선 첫술 핫소 벗스 젓수 셋산 뜻소 깃속 뒷산 윗사 앗수 샷시 횟수 못소
가짜 어찌 어쩌 어쩐 어쩔 어쨌 버찌 이쯤 그쯤 저쯤 여쭈 여쭤 아찌 이찌 가찌 쩨쩨 이쪽 그쪽 저쪽 어쪽 오른쪼 메쪼 배짱 기쪼 매찌 하찌 거짜 세찌 두찌 어쭈 우쭐 우쭈 부쩍 바짝 이쪼 뒤쫓 내쫓 쪼쪼 모찌 쯔쯔 가쯔 아쭈 자찌 뒤쪽 위쪽 래쪽 대쪽 깥쪽 안쪽 왼쪽 째 쯤
읽고 읽기 읽거 읽게 읽겠 맑고 맑게 맑거 맑기 밝고 밝기 밝게 밝거 밝겠 밝긴 긁기 긁고 긁거 붉게 붉고 굵기 굵고 굵게 늙고 늙기 늙게 늙거 묽게 묽고 묽기 얽기 얽고 갉고 읽긴 읽곤 읽구 닭고 닭갈 흙길 흙과 닭과 닭가 흙그
앉자 앉지 앉조 얹지 얹자 앉죠 앉질 넓박 밟부 몫수 삯산
깎고 볶고 섞고 닦고 묶고 겪고 꺾고 낚고 밖과`.split(/\s+/).map(w => { const parts = spell(w), seq = parts.flatMap(p => p.flatMap(j => [...(SPLIT[j] || j)])), cut = []; let n = 0; parts.forEach((p, i) => { const back = p[0] in SPLIT ? 1 : 0; if (i || back) cut.push([n, back]); n += p.flatMap(j => [...(SPLIT[j] || j)]).length; }); return { seq: seq.join(''), cut }; });
  // 이 자음 묶음이 아는 말 안에 있으면 1(된소리로) 0(받침으로), 모르면 -1. 가장 긴 말을 믿는다
  function habit(list, r) { const all = list.join(''); let best = -1, long = 0; for (const h of HABITS) { if (h.seq.length <= long) continue; for (let at = all.indexOf(h.seq); at >= 0; at = all.indexOf(h.seq, at + 1)) for (const [n, back] of h.cut) if (at + n >= r.a && at + n < r.b) { best = back; long = h.seq.length; } } return best; }

  const known = new Set('SOS HELLO HI LOVE YOU I A THE OK YES NO CQ DE TEST HELP ME AT IT IS IN ON TO GO WE HE AN AS SO DO MAY AND ARE KISS MORSE CODE WORLD THANK THANKS KOREA'.split(' '));
  /** 낱말 하나를 한글로도 영어로도 읽는다. 답: {ko:{text, cells, sets, good}, en:{…}} */
  function readWord(codes, picks = {}) {
    if (codes.length === 1 && codes[0] === '...---...') codes = ['...', '---', '...']; // SOS는 붙여서 보내는 것이 정식이다
    const none = c => ({ ch: '□', parts: [['□', c]], lost: true }), rest = c => REST[c] && { ch: REST[c], parts: [[REST[c], c]] };
    const en = codes.map(c => EN[c] ? { ch: EN[c], parts: [[EN[c], c]] } : rest(c) || none(c));
    const ko = [], sets = {}; for (let i = 0; i < codes.length;) {
      if (!KO[codes[i]]) { ko.push(rest(codes[i]) || none(codes[i])); i++; continue; } const a = i; while (i < codes.length && KO[codes[i]]) i++;
      const mine = {}; for (const [k, v] of Object.entries(picks)) if (k >= a && k < i) mine[k - a] = v; const list = codes.slice(a, i).map(c => KO[c]), b = build(list, mine);
      for (const [k, v] of Object.entries(b.sets)) sets[+k + a] = v; for (const s of b.out) ko.push({ ch: s.ch, lone: s.lone, turn: s.turn === undefined ? undefined : s.turn + a, parts: list.slice(s.from, s.to).map((j, n) => [j, codes[a + s.from + n]]) });
    }
    const text = l => l.map(c => c.ch).join(''), letters = codes.filter(c => KO[c]).length, laugh = (c, i) => 'ㅋㅎㅠㅜ'.includes(c.ch) && (ko[i - 1]?.lone && ko[i - 1].ch === c.ch || ko[i + 1]?.lone && ko[i + 1].ch === c.ch), bad = ko.filter((c, i) => c.lone && !laugh(c, i)).length;
    return { codes, letters, ko: { cells: ko, text: text(ko), sets, good: letters > 0 && !bad }, en: { cells: en, text: text(en), sets: {}, sure: known.has(text(en).replace(/[^A-Z]/g, '')) } };
  }
  /** 부호 글 전체. lang: auto(낱말마다 고름), ko, en. picks: {'줄.낱말': {묶음: 답}} */
  function decode(code, lang = 'auto', picks = {}) {
    const raw = words(code).map((l, y) => l.map((w, x) => readWord(w, picks[y + '.' + x]))), all = raw.flat().filter(w => w.letters);
    // 한글로 모두 모이는 낱말이 반을 넘으면 글 전체를 한글로 보고, 뚜렷한 영어 낱말(SOS)만 영어로 남긴다
    const good = all.filter(w => w.ko.good && !(w.en.sure && w.codes.length > 1)), main = good.reduce((a, w) => a + w.letters, 0) * 2 > all.reduce((a, w) => a + w.letters, 0) ? 'ko' : 'en';
    const pick = w => lang !== 'auto' ? lang : !w.letters ? main : main === 'ko' ? w.ko.good || !w.en.sure && w.ko.cells.filter(c => c.lone).length * 2 < w.letters ? 'ko' : 'en' : w.ko.good && w.letters > 5 ? 'ko' : 'en';
    const lines = raw.map(l => l.map(w => { const k = pick(w); return { ...w[k], lang: k }; })), text = lines.map(l => l.map(w => w.text).join(' ')).join('\n');
    return { lines, text, main, lost: raw.flat().flatMap(w => w.en.cells.filter(c => c.lost).map(c => c.parts[0][1])) };
  }

  // ---- 소리 ----
  // 점 하나의 길이(초). 1분에 PARIS를 몇 번 보내는지(WPM)로 정한다. PARIS는 점 50개 길이
  const unit = wpm => 1.2 / wpm;
  // 화면 번쩍임이 1초에 세 번을 넘지 않는 가장 빠른 빠르기. 점과 빈칸이 이어질 때가 가장 잦다
  const CALM = 7;
  /** 소리가 나는 때. cells는 글자 목록(낱말 사이 null). 답: {on:[{at, long, cell, part, sign}], total} */
  function times(lines, wpm) {
    const u = unit(wpm), on = []; let t = 0, cell = 0; const gap = n => { if (on.length) t += n * u; };
    lines.forEach(l => l.forEach(w => { gap(7); w.forEach((c, i) => { c.parts.forEach((p, k) => { if (i || k) t += 3 * u; [...p[1]].forEach((s, j) => { if (j) t += u; const long = s === '-' ? 3 * u : u; on.push({ at: t, long, cell, part: k, sign: j }); t += long; }); }); cell++; }); }));
    return { on, total: t };
  }
  /** 16비트 한 줄(모노) WAV. 시작과 끝을 5밀리초씩 부드럽게 해서 딱딱 소리가 안 난다 */
  function wav({ on, total }, hz, rate = 22050) {
    const n = Math.ceil((total + .3) * rate), b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), put = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
    put(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, n * 2, true);
    const d = new Int16Array(b.buffer, 44, n), w = 2 * Math.PI * hz / rate, soft = .005 * rate; for (const e of on) { const a = Math.round((e.at + .1) * rate), m = Math.round(e.long * rate); for (let i = 0; i < m; i++) { const g = Math.min(1, i / soft, (m - i) / soft); d[a + i] = Math.sin(w * i) * g * 19000; } }
    return b;
  }

  // ---- 눌러서 치기 ----
  /** 누른 길이(밀리초)들로 점과 줄을 가른다. base는 점 하나의 길이. 손이 느리거나 빨라도 따라가게 지금까지의 점과 줄 가운데를 쓴다 */
  function keyer(base) {
    let dot = base, dash = base * 3; const edge = () => (dot + dash) / 2;
    return { press(ms) { const s = ms < edge() ? '.' : '-'; if (s === '.') dot = Math.min(base * 1.6, Math.max(base * .4, dot * .7 + ms * .3)); else dash = Math.min(base * 5, Math.max(base * 2, dash * .7 + ms * .3)); return s; }, get edge() { return edge(); }, letter: base * 4, word: base * 10 };
  }
  const api = { CONS, VOWS, ALPHA, DIGIT, SIGN, CALM, encode, decode, isCode, clean, words, build, jamo, unit, times, wav, keyer, one };
  if (typeof module !== 'undefined') module.exports = api; else root.Morse = api;
})(globalThis);
