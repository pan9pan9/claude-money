// 타자연습의 셈. 화면은 typing-ui.js, 노선 자료는 metro.js, 검사는 test-typing.js
(root => {
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  // 자판을 두 번 눌러야 하는 것. 쌍자음(ㄲ)과 ㅒ, ㅖ는 시프트를 함께 눌러도 한 번으로 센다
  const TWO = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
  /** 글을 두벌식으로 누르는 차례로 푼다. '값' → 'ㄱㅏㅂㅅ' */
  const keys = s => [...s].map(c => { const n = c.charCodeAt(0) - 0xac00; const j = n >= 0 && n < 11172 ? [CHO[n / 588 | 0], JUNG[(n % 588) / 28 | 0], n % 28 ? JONG[n % 28] : ''] : [c]; return j.map(x => TWO[x] || x).join(''); }).join('');
  /** 친 글을 보여 준 글과 견준다. 마지막 글자는 아직 쓰는 중일 수 있어 누른 차례로 본다('간'은 '가나'를 치는 길이다).
   *  { marks 글자마다 1 맞음 0 틀림, live 쓰는 중인 글자가 맞게 가고 있나, hits 맞은 타수 } */
  function check(want, got) {
    const a = [...want], b = [...got], marks = []; let hits = 0, live = false;
    b.forEach((c, i) => {
      if (i >= a.length) return; if (c === a[i]) { marks.push(1); hits += keys(c).length; return; }
      if (i === b.length - 1 && keys(a.slice(i).join('')).startsWith(keys(c))) { live = true; hits += keys(c).length; marks.push(1); return; }
      marks.push(0);
    });
    return { marks, live, hits };
  }
  /** 맞고 틀린 글자를 센다. 다음 글자로 넘어간 뒤에만 세고, 지우고 다시 치면 다시 센다 */
  function tally() {
    const t = { right: 0, wrong: 0, at: 0, slips: {} };
    t.see = (want, got, end) => {
      const a = [...want], b = [...got], n = Math.min(end ? b.length : b.length - 1, a.length); if (n < t.at) { t.at = Math.max(0, n); return t; }
      for (; t.at < n; t.at++) { b[t.at] === a[t.at] ? t.right++ : t.wrong++; slip(t.slips, a[t.at], b[t.at]); } return t;
    };
    t.next = () => { t.at = 0; }; t.rate = () => t.right + t.wrong ? Math.round(t.right / (t.right + t.wrong) * 100) : 100; return t;
  }
  // ── 자주 틀리는 글쇠 ──
  const bump = (map, key, bad) => { if (key && key !== ' ') { const v = map[key] ||= [0, 0]; v[0]++; if (bad) v[1]++; } return map; };
  /** 글자 하나를 맞게 쳤는지에 따라 글쇠마다 [친 횟수, 틀린 횟수]를 센다. 틀렸으면 처음 어긋난 글쇠까지만 */
  function slip(map, want, got) { const a = keys(want), b = keys(got); for (let i = 0; i < a.length; i++) { const bad = a[i] !== b[i]; bump(map, a[i], bad); if (bad) break; } return map; }
  /** 새로 센 것을 쌓는다. 옛 버릇이 오래 남지 않게 200번이 넘으면 반으로 줄인다 */
  const pile = (map, more) => { for (const k in more) { const v = map[k] ||= [0, 0]; v[0] += more[k][0]; v[1] += more[k][1]; if (v[0] > 200) { v[0] = Math.round(v[0] / 2); v[1] = Math.round(v[1] / 2); } } return map; };
  const ENGLISH = /^[ -~]$/, STOP = /^[,.;]$/;
  /** 자주 틀리는 글쇠. 다섯 번은 쳐 봐야 하고, 스무 번에 한 번보다 자주 틀린 것만 */
  const weak = (map, lang, most = 6) => Object.entries(map).filter(([k, [n, bad]]) => !STOP.test(k) && ENGLISH.test(k) === (lang === 'en') && n >= 5 && bad / n > .05).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0]).slice(0, most).map(([k]) => k);
  /** 다음에 누를 글쇠. 방금 친 글자가 틀렸으면 null */
  function press(want, got) { const a = [...want], b = [...got], n = b.length; if (!n) return keys(a[0] || '')[0] || ''; if (n > a.length) return null; if (b[n - 1] === a[n - 1]) return keys(a[n] || '')[0] || ''; const k = keys(a.slice(n - 1).join('')), g = keys(b[n - 1]); return k.startsWith(g) ? k[g.length] || '' : null; }

  // ── 자판과 자리 연습 ── 글쇠마다 [글쇠 이름, 한글, 시프트 한글, 영어, 줄, 왼쪽에서 몇 칸, 손가락]. 손가락 0~3 왼손 새끼에서 검지, 4~7 오른손 검지에서 새끼
  const FINGER = ['왼손 새끼', '왼손 약지', '왼손 중지', '왼손 검지', '오른손 검지', '오른손 중지', '오른손 약지', '오른손 새끼'], HAND = [0, 1, 2, 3, 3, 4, 4, 5, 6, 7];
  const BOARD = [['qwertyuiop', 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ', .5], ['asdfghjkl;', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ;', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ;', .75], ['zxcvbnm,./', 'ㅋㅌㅊㅍㅠㅜㅡ,./', 'ㅋㅌㅊㅍㅠㅜㅡ,./', 1.25]].flatMap(([en, ko, up, x], row) => [...en].map((c, i) => ({ code: { ';': 'Semicolon', ',': 'Comma', '.': 'Period', '/': 'Slash' }[c] || 'Key' + c.toUpperCase(), ko: ko[i], up: up[i], en: c, row, x: x + i, finger: HAND[i] })));
  /** 글자를 칠 글쇠. { key, shift } 없으면 null */
  function find(c, lang) { if (c === ' ') return { key: { code: 'Space', row: 3, finger: -1 }, shift: false }; if (lang === 'en') { const key = BOARD.find(k => k.en === c.toLowerCase()); return key ? { key, shift: c !== key.en } : null; } const plain = BOARD.find(k => k.ko === c), key = plain || BOARD.find(k => k.up === c); return key ? { key, shift: !plain } : null; }
  const STAGES = { ko: { base: 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', up: 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', down: 'ㅋㅌㅊㅍㅠㅜㅡ', shift: 'ㅃㅉㄸㄲㅆㅒㅖ' }, en: { base: 'asdfghjkl', up: 'qwertyuiop', down: 'zxcvbnm', shift: 'ASDFGHJKLQWERTYUIOPZXCVBNM' } };
  /** 자리 연습에서 칠 글쇠들. 같은 글쇠가 이어 나오지 않는다. only는 '약한 글자'에서 고를 글쇠 */
  function drill(stage, lang, { only = [], n = 40, rnd = Math.random } = {}) {
    const S = STAGES[lang], base = [...S.base], set = stage === 'weak' && only.length ? only : stage === 'all' ? Object.values(S).slice(0, 3).flatMap(s => [...s]) : [...(S[stage] || S.base)], pick = a => a[Math.floor(rnd() * a.length)], out = [];
    while (out.length < n) { const c = pick(set.length > 2 || out.length % 2 ? set : base); if (c !== out.at(-1)) out.push(c); } return out;
  }

  // ── 긴 글과 기록 ──
  const TIDY = [[/[“”„]/g, '"'], [/[‘’]/g, "'"], [/…/g, '...'], [/[—–]/g, '-'], [/[^\S\n]+/g, ' ']];
  /** 사람이 넣은 글을 칠 만큼씩 나눈다. 자판으로 칠 수 없는 따옴표와 줄표는 바꾼다. [[문단의 문장들]] */
  function cut(text) { let t = String(text).normalize('NFC').slice(0, 5000); for (const [a, b] of TIDY) t = t.replace(a, b); return t.split(/\n+/).map(p => p.trim()).filter(Boolean).map(p => p.split(/(?<=[.!?]["')]?) +/).flatMap(s => { const out = []; while ([...s].length > 90) { const a = [...s], k = a.slice(0, 80).lastIndexOf(' '), n = k > 20 ? k : 80; out.push(a.slice(0, n).join('')); s = a.slice(k > 20 ? n + 1 : n).join(''); } if (s) out.push(s); return out; })); }
  /** 한글로 끝나는 줄은 스페이스나 엔터를 눌러야 넘어간다. 조합하는 중에 칸을 비우면 글자가 깨진다 */
  const open = s => /[가-힣ㄱ-ㅎㅏ-ㅣ]$/.test(s);
  /** 날마다 이어서 한 날. now는 '2026-12-28' 꼴. { d 마지막 날, n 그날 몇 번, run 며칠째 } */
  function day(old, now) { if (old?.d === now) return { d: now, n: old.n + 1, run: old.run }; const next = old && new Date(Date.parse(old.d) + 864e5).toISOString().slice(0, 10) === now; return { d: now, n: 1, run: next ? old.run + 1 : 1 }; }
  /** 다음에 노릴 타수. 50씩 올린다 */
  const aim = best => Math.floor(best / 50) * 50 + 50;

  const speed = (hits, sec) => sec > 0 ? Math.round(hits / Math.max(sec, 1) * 60) : 0; // 1초가 안 되면 1초로 본다

  // ── 지하철 ──
  const plain = s => s.normalize('NFC').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ0-9A-Za-z]/g, ''); // 가운뎃점과 점, 빈칸은 치지 않아도 된다
  /** 타는 역에서 내리는 역까지. 2호선처럼 도는 노선은 같은 역을 고르면 한 바퀴, back이면 거꾸로 돈다 */
  function ride(line, from, to, back = false) {
    const n = line.stops.length, out = [from]; if (!line.loop) { if (from === to) return out; const d = to > from ? 1 : -1; for (let i = from; i !== to;) out.push(i += d); return out; }
    const d = back ? -1 : 1; for (let i = (from + d + n) % n; i !== to && out.length < n; i = (i + d + n) % n) out.push(i); if (from !== to) out.push(to); return out;
  }
  /** 도는 노선에서 짧은 쪽이 거꾸로인가 */
  const shorter = (line, from, to) => line.loop && from !== to && ride(line, from, to, true).length < ride(line, from, to).length;
  /** 이어서 친 글이 몇 번째 역까지 왔나. 글을 지우지 않고 끝까지 이어 받아서, 쓰는 중인 한글이 다음 역으로 넘어가도 깨지지 않는다.
   *  { at 지금 칠 역, typed 이 역에서 친 글, ok 맞게 가고 있나, hits 맞은 타수, done } */
  function along(names, got) {
    const want = names.map(n => keys(plain(n))), all = want.join(''), k = keys(plain(got)); let i = 0; while (i < k.length && i < all.length && k[i] === all[i]) i++;
    let at = 0, sum = 0; while (at < want.length && sum + want[at].length <= i) sum += want[at++].length;
    return { at, typed: k.slice(sum), part: i - sum, ok: i === k.length || at === want.length, hits: i, next: all[i] || '', all: all.length, done: at === want.length };
  }
  /** 누른 개수로 역 이름 가운데 몇 글자가 채워졌는지. 가운뎃점은 앞 글자와 함께 채워진다 */
  function filled(name, part) { let n = 0; const out = []; for (const c of name) { const k = plain(c) ? keys(c).length : 0; out.push(part >= n + k ? 1 : part > n ? .5 : 0); n += k; } return out; }
  const clock = sec => { const t = Math.floor(sec * 10 + 1e-6) / 10, m = Math.floor(t / 60), s = t - m * 60; return m ? `${m}분 ${Math.floor(s)}초` : `${s.toFixed(1)}초`; };

  // ── 떨어지는 낱말 ──
  const rain = level => ({ fall: Math.max(4.2, 11.5 - level * .75), gap: Math.max(.75, 2.6 - level * .17), long: level < 3 ? 2 : level < 6 ? 3 : 6 }); // 바닥까지 몇 초, 다음 낱말까지 몇 초, 가장 긴 글자 수
  const LEVEL_UP = 8;

  const KO = `가는 말이 고와야 오는 말이 곱다.|낮말은 새가 듣고 밤말은 쥐가 듣는다.|천 리 길도 한 걸음부터 시작한다.|돌다리도 두들겨 보고 건너라.|바늘 도둑이 소도둑 된다.|서당 개 삼 년이면 풍월을 읊는다.|원숭이도 나무에서 떨어질 때가 있다.|고래 싸움에 새우 등 터진다.|열 번 찍어 안 넘어가는 나무 없다.|하늘이 무너져도 솟아날 구멍이 있다.|구슬이 서 말이라도 꿰어야 보배다.|소 잃고 외양간 고친다.|비 온 뒤에 땅이 굳어진다.|콩 심은 데 콩 나고 팥 심은 데 팥 난다.|백지장도 맞들면 낫다.|호랑이도 제 말 하면 온다.|아니 땐 굴뚝에 연기 날까.|티끌 모아 태산이 된다.|사공이 많으면 배가 산으로 간다.|벼는 익을수록 고개를 숙인다.|아침에 마신 물 한 잔이 하루를 깨운다.|버스를 놓친 김에 한 정거장을 걸었다.|창밖에 눈이 오면 괜히 마음이 급해진다.|냉장고에 남은 반찬으로 볶음밥을 만들었다.|오늘 할 일을 종이에 적으니 생각보다 적었다.|우산을 두고 온 날에는 꼭 비가 내린다.|주말에는 알람을 끄고 늦게까지 잤다.|따뜻한 국물 한 숟가락에 추위가 가셨다.|골목 끝 빵집에서 고소한 냄새가 났다.|엘리베이터를 기다리다 계단으로 올라갔다.|책상을 치우고 나니 일이 손에 잡혔다.|잃어버린 줄 알았던 장갑이 가방 속에 있었다.|저녁 산책길에 고양이 두 마리를 만났다.|커피가 식기 전에 메일을 다 썼다.|지하철에서 읽던 책이 재미있어 내릴 역을 지나쳤다.|시장에서 귤 한 봉지를 사서 나눠 먹었다.`.split('|');
  const EN = `Practice makes perfect.|Better late than never.|Actions speak louder than words.|The early bird catches the worm.|Every cloud has a silver lining.|Two heads are better than one.|Slow and steady wins the race.|A friend in need is a friend indeed.|Do not judge a book by its cover.|When in Rome, do as the Romans do.|Rome was not built in a day.|The pen is mightier than the sword.|No pain, no gain.|Look before you leap.|Time flies when you are having fun.|I missed the bus, so I walked home.|She left her umbrella on the train.|We cooked dinner and washed the dishes.|The coffee was still warm this morning.|He found a coin in his old jacket.`.split('|');
  const WORDS = `우유 기차 나무 바다 구름 의자 창문 사과 포도 연필 가방 모자 시계 노래 겨울 여름 가을 하늘 새벽 아침 점심 저녁 버스 신발 양말 장갑 우산 거울 접시 수건 비누 라면 김밥 만두 떡국 국수 귤 배추 호박 감자 고추 마늘 토끼 여우 사슴 고래 참새 나비 개미 거미 강물 바람 안개 번개 소나기 무지개 눈사람 운동화 자전거 지우개 색연필 필통 도서관 우체국 편의점 미용실 세탁소 놀이터 운동장 냉장고 세탁기 청소기 선풍기 휴대폰 컴퓨터 키보드 이어폰 텔레비전 떡볶이 순대 튀김 비빔밥 볶음밥 된장국 김치찌개 삼겹살 붕어빵 호떡 군고구마 고양이 강아지 다람쥐 거북이 고슴도치 코끼리 호랑이 해바라기 민들레 진달래 개나리 은행나무 소나무 단풍잎 도토리 할머니 할아버지 이웃사촌 선생님 친구 월요일 금요일 토요일 일요일 생일 방학 소풍 여행 비행기 여권 지하철 정류장 횡단보도 신호등 주차장 엘리베이터 계단 옥상 베란다 화분 베개 이불 담요 숟가락 젓가락 주전자 프라이팬 도시락 보온병 돗자리 손전등 나침반 망원경 현미경 돋보기 일기장 편지봉투 우표 달력 색종이 종이비행기 눈싸움 줄넘기 술래잡기 숨바꼭질 보물찾기 윷놀이 제기차기 연날리기 팽이치기 아이스크림 초콜릿 솜사탕 요구르트 샌드위치 스파게티 오므라이스`.split(' ');
  /** 겹치지 않게 섞는다 */
  const mix = (list, rnd = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const api = { keys, check, tally, bump, slip, pile, weak, press, BOARD, FINGER, STAGES, find, drill, cut, open, day, aim, speed, plain, ride, shorter, along, filled, clock, rain, LEVEL_UP, KO, EN, WORDS, mix };
  if (typeof module !== 'undefined') module.exports = api; else root.Typing = api;
})(typeof self !== 'undefined' ? self : this);
