// 세계 시간의 셈: 도시, 시차, 서머타임, '뉴욕 12월 30일 오후 3시' 같은 말 알아듣기. 화면은 world-ui.js
(root => {
  const MIN = 6e4, HOUR = 60 * MIN, DAY = 24 * HOUR, two = n => String(n).padStart(2, '0'), DOW = '일월화수목금토';
  // [이름, 알아듣는 말]. 나라마다 시간대별로 묶는다. 이름의 순서가 '도시 찾기'에서 먼저 나오는 순서다
  const C = [
    ['대한민국', 'Asia/Seoul', '서울 seoul 한국 korea 대한민국 kr|부산 busan pusan|제주 jeju 제주도|인천 incheon'],
    ['일본', 'Asia/Tokyo', '도쿄 tokyo 일본 japan 동경|오사카 osaka|후쿠오카 fukuoka|삿포로 sapporo 홋카이도|오키나와 okinawa 나하|교토 kyoto|나고야 nagoya'],
    ['중국', 'Asia/Shanghai', '베이징 beijing 중국 china 북경|상하이 shanghai 상해|광저우 guangzhou 광주시|선전 shenzhen 심천|칭다오 qingdao 청도시|톈진 tianjin 천진|충칭 chongqing 중경|다롄 dalian 대련'],
    ['홍콩', 'Asia/Hong_Kong', '홍콩 hongkong'], ['마카오', 'Asia/Macau', '마카오 macau macao'],
    ['대만', 'Asia/Taipei', '타이베이 taipei 대만 taiwan 타이완 타이페이|가오슝 kaohsiung|타이중 taichung'],
    ['몽골', 'Asia/Ulaanbaatar', '울란바토르 ulaanbaatar 몽골 mongolia 몽고'],
    ['베트남', 'Asia/Ho_Chi_Minh', '하노이 hanoi 베트남 vietnam|호찌민 hochiminh 호치민 사이공 saigon|다낭 danang|나트랑 nhatrang 냐짱|푸꾸옥 phuquoc'],
    ['태국', 'Asia/Bangkok', '방콕 bangkok 태국 thailand 타이|푸껫 phuket 푸켓|치앙마이 chiangmai|파타야 pattaya'],
    ['필리핀', 'Asia/Manila', '마닐라 manila 필리핀 philippines|세부 cebu|보라카이 boracay|클라크 clark 클락'],
    ['싱가포르', 'Asia/Singapore', '싱가포르 singapore 싱가폴'],
    ['말레이시아', 'Asia/Kuala_Lumpur', '쿠알라룸푸르 kualalumpur 말레이시아 malaysia|코타키나발루 kotakinabalu'],
    ['인도네시아', 'Asia/Jakarta', '자카르타 jakarta 인도네시아 indonesia'], ['인도네시아', 'Asia/Makassar', '발리 bali 덴파사르 denpasar'],
    ['캄보디아', 'Asia/Phnom_Penh', '프놈펜 phnompenh 캄보디아 cambodia|시엠레아프 siemreap 씨엠립'], ['라오스', 'Asia/Vientiane', '비엔티안 vientiane 라오스 laos|루앙프라방 luangprabang'],
    ['미얀마', 'Asia/Rangoon', '양곤 yangon 미얀마 myanmar'],
    ['인도', 'Asia/Kolkata', '뉴델리 newdelhi 인도 india 델리 delhi|뭄바이 mumbai|벵갈루루 bengaluru 방갈로르 bangalore|첸나이 chennai'],
    ['네팔', 'Asia/Kathmandu', '카트만두 kathmandu 네팔 nepal'], ['스리랑카', 'Asia/Colombo', '콜롬보 colombo 스리랑카 srilanka'], ['방글라데시', 'Asia/Dhaka', '다카 dhaka 방글라데시 bangladesh'],
    ['파키스탄', 'Asia/Karachi', '이슬라마바드 islamabad 파키스탄 pakistan|카라치 karachi'], ['몰디브', 'Indian/Maldives', '말레 male 몰디브 maldives'],
    ['우즈베키스탄', 'Asia/Tashkent', '타슈켄트 tashkent 우즈베키스탄 uzbekistan|사마르칸트 samarkand'], ['카자흐스탄', 'Asia/Almaty', '알마티 almaty 카자흐스탄 kazakhstan|아스타나 astana'], ['키르기스스탄', 'Asia/Bishkek', '비슈케크 bishkek 키르기스스탄 kyrgyzstan'],
    ['아랍에미리트', 'Asia/Dubai', '두바이 dubai 아랍에미리트 uae|아부다비 abudhabi'], ['사우디아라비아', 'Asia/Riyadh', '리야드 riyadh 사우디아라비아 사우디 saudi|제다 jeddah'],
    ['카타르', 'Asia/Qatar', '도하 doha 카타르 qatar'], ['쿠웨이트', 'Asia/Kuwait', '쿠웨이트시티 kuwait 쿠웨이트'], ['이스라엘', 'Asia/Jerusalem', '예루살렘 jerusalem 이스라엘 israel|텔아비브 telaviv'],
    ['요르단', 'Asia/Amman', '암만 amman 요르단 jordan'], ['이란', 'Asia/Tehran', '테헤란 tehran 이란 iran'], ['조지아', 'Asia/Tbilisi', '트빌리시 tbilisi 조지아'],
    ['튀르키예', 'Europe/Istanbul', '이스탄불 istanbul 튀르키예 터키 turkey turkiye|앙카라 ankara'],
    ['영국', 'Europe/London', '런던 london 영국 england uk britain|맨체스터 manchester|에든버러 edinburgh 에딘버러|리버풀 liverpool'], ['아일랜드', 'Europe/Dublin', '더블린 dublin 아일랜드 ireland'],
    ['프랑스', 'Europe/Paris', '파리 paris 프랑스 france|니스 nice|리옹 lyon|마르세유 marseille'],
    ['독일', 'Europe/Berlin', '베를린 berlin 독일 germany|프랑크푸르트 frankfurt|뮌헨 munich|함부르크 hamburg|뒤셀도르프 dusseldorf'],
    ['네덜란드', 'Europe/Amsterdam', '암스테르담 amsterdam 네덜란드 netherlands'], ['벨기에', 'Europe/Brussels', '브뤼셀 brussels 벨기에 belgium'], ['룩셈부르크', 'Europe/Luxembourg', '룩셈부르크 luxembourg'],
    ['스위스', 'Europe/Zurich', '취리히 zurich 스위스 switzerland|제네바 geneva|인터라켄 interlaken'],
    ['이탈리아', 'Europe/Rome', '로마 rome 이탈리아 italy|밀라노 milan milano|피렌체 florence firenze|베네치아 venice 베니스'],
    ['스페인', 'Europe/Madrid', '마드리드 madrid 스페인 spain|바르셀로나 barcelona|세비야 seville'], ['포르투갈', 'Europe/Lisbon', '리스본 lisbon 포르투갈 portugal|포르투 porto'],
    ['오스트리아', 'Europe/Vienna', '빈 vienna 오스트리아 austria 비엔나|잘츠부르크 salzburg'], ['체코', 'Europe/Prague', '프라하 prague 체코 czech'], ['헝가리', 'Europe/Budapest', '부다페스트 budapest 헝가리 hungary'],
    ['폴란드', 'Europe/Warsaw', '바르샤바 warsaw 폴란드 poland|크라쿠프 krakow'], ['크로아티아', 'Europe/Zagreb', '자그레브 zagreb 크로아티아 croatia|두브로브니크 dubrovnik'],
    ['덴마크', 'Europe/Copenhagen', '코펜하겐 copenhagen 덴마크 denmark'], ['스웨덴', 'Europe/Stockholm', '스톡홀름 stockholm 스웨덴 sweden'], ['노르웨이', 'Europe/Oslo', '오슬로 oslo 노르웨이 norway'], ['핀란드', 'Europe/Helsinki', '헬싱키 helsinki 핀란드 finland'],
    ['아이슬란드', 'Atlantic/Reykjavik', '레이캬비크 reykjavik 아이슬란드 iceland'], ['그리스', 'Europe/Athens', '아테네 athens 그리스 greece|산토리니 santorini'],
    ['루마니아', 'Europe/Bucharest', '부쿠레슈티 bucharest 루마니아 romania'], ['불가리아', 'Europe/Sofia', '소피아 sofia 불가리아 bulgaria'], ['우크라이나', 'Europe/Kiev', '키이우 kyiv kiev 우크라이나 ukraine 키예프'],
    ['러시아', 'Europe/Moscow', '모스크바 moscow 러시아 russia|상트페테르부르크 saintpetersburg'], ['러시아', 'Asia/Vladivostok', '블라디보스토크 vladivostok 블라디보스톡'],
    ['이집트', 'Africa/Cairo', '카이로 cairo 이집트 egypt'], ['남아프리카공화국', 'Africa/Johannesburg', '요하네스버그 johannesburg 남아프리카공화국 남아공 southafrica|케이프타운 capetown'], ['케냐', 'Africa/Nairobi', '나이로비 nairobi 케냐 kenya'],
    ['탄자니아', 'Africa/Dar_es_Salaam', '다르에스살람 daressalaam 탄자니아 tanzania'], ['에티오피아', 'Africa/Addis_Ababa', '아디스아바바 addisababa 에티오피아 ethiopia'], ['나이지리아', 'Africa/Lagos', '라고스 lagos 나이지리아 nigeria'], ['가나', 'Africa/Accra', '아크라 accra 가나 ghana'], ['모로코', 'Africa/Casablanca', '카사블랑카 casablanca 모로코 morocco|마라케시 marrakech'],
    ['미국', 'America/New_York', '뉴욕 newyork nyc 미국 usa 미국동부 미동부|워싱턴DC washingtondc 워싱턴 washington|보스턴 boston|필라델피아 philadelphia|애틀랜타 atlanta 아틀란타|마이애미 miami|올랜도 orlando|디트로이트 detroit'],
    ['미국', 'America/Chicago', '시카고 chicago 미국중부 미중부|댈러스 dallas 달라스|휴스턴 houston|오스틴 austin|뉴올리언스 neworleans|미니애폴리스 minneapolis'],
    ['미국', 'America/Denver', '덴버 denver 미국산악|솔트레이크시티 saltlakecity'], ['미국', 'America/Phoenix', '피닉스 phoenix 애리조나 arizona'],
    ['미국', 'America/Los_Angeles', '로스앤젤레스 losangeles la 엘에이 미국서부 미서부 캘리포니아 california|샌프란시스코 sanfrancisco|시애틀 seattle|라스베이거스 lasvegas 라스베가스|샌디에이고 sandiego|새너제이 sanjose 산호세 실리콘밸리|포틀랜드 portland'],
    ['미국', 'America/Anchorage', '앵커리지 anchorage 알래스카 alaska'], ['미국', 'Pacific/Honolulu', '호놀룰루 honolulu 하와이 hawaii'],
    ['캐나다', 'America/Toronto', '토론토 toronto 캐나다 canada|몬트리올 montreal|오타와 ottawa|퀘벡 quebec'], ['캐나다', 'America/Vancouver', '밴쿠버 vancouver 벤쿠버|빅토리아 victoria'], ['캐나다', 'America/Edmonton', '캘거리 calgary|에드먼턴 edmonton|밴프 banff'],
    ['캐나다', 'America/Winnipeg', '위니펙 winnipeg'], ['캐나다', 'America/Halifax', '핼리팩스 halifax'],
    ['멕시코', 'America/Mexico_City', '멕시코시티 mexicocity 멕시코 mexico'], ['멕시코', 'America/Cancun', '칸쿤 cancun'], ['쿠바', 'America/Havana', '아바나 havana 쿠바 cuba'],
    ['브라질', 'America/Sao_Paulo', '상파울루 saopaulo 브라질 brazil|리우데자네이루 riodejaneiro 리우'], ['아르헨티나', 'America/Argentina/Buenos_Aires', '부에노스아이레스 buenosaires 아르헨티나 argentina'], ['칠레', 'America/Santiago', '산티아고 santiago 칠레 chile'], ['페루', 'America/Lima', '리마 lima 페루 peru'], ['콜롬비아', 'America/Bogota', '보고타 bogota 콜롬비아 colombia'],
    ['호주', 'Australia/Sydney', '시드니 sydney 호주 australia|캔버라 canberra'], ['호주', 'Australia/Melbourne', '멜버른 melbourne'], ['호주', 'Australia/Brisbane', '브리즈번 brisbane|골드코스트 goldcoast|케언스 cairns'], ['호주', 'Australia/Perth', '퍼스 perth'], ['호주', 'Australia/Adelaide', '애들레이드 adelaide'],
    ['뉴질랜드', 'Pacific/Auckland', '오클랜드 auckland 뉴질랜드 newzealand|크라이스트처치 christchurch|퀸스타운 queenstown'],
    ['미국령 괌', 'Pacific/Guam', '괌 guam'], ['북마리아나제도', 'Pacific/Saipan', '사이판 saipan'], ['팔라우', 'Pacific/Palau', '팔라우 palau'], ['피지', 'Pacific/Fiji', '난디 nadi 피지 fiji']
  ];
  const CITIES = {};
  for (const [land, zone, list] of C) for (const one of list.split('|')) { const w = one.split(' '), id = w.find(x => /^[a-z]+$/.test(x)); CITIES[id] = { id, name: w[0] === '워싱턴DC' ? '워싱턴 D.C.' : w[0], land, zone, words: w.map(x => x.toLowerCase()) }; }
  // 나라 이름만 썼을 때 시간대가 여럿인 나라. 어느 도시로 셈했는지 알린다
  const WIDE = { 미국: ['newyork', 'chicago', 'denver', 'losangeles'], 캐나다: ['toronto', 'vancouver'], 호주: ['sydney', 'brisbane', 'perth'], 러시아: ['moscow', 'vladivostok'], 멕시코: ['mexicocity', 'cancun'], 인도네시아: ['jakarta', 'bali'] };
  const LANDS = { usa: '미국', canada: '캐나다', australia: '호주', russia: '러시아', mexico: '멕시코', indonesia: '인도네시아' };

  // 줄임말: [UTC와의 차이(분), 뜻, 그 말을 쓰는 곳]. 차이가 없으면(null) 날짜에 따라 바뀌는 말이다
  const A = {
    utc: [0, '협정 세계시'], gmt: [0, '그리니치 표준시'], kst: [540, '한국 표준시'], jst: [540, '일본 표준시'],
    et: [null, '미국 동부 시간', 'newyork'], ct: [null, '미국 중부 시간', 'chicago'], mt: [null, '미국 산악 시간', 'denver'], pt: [null, '미국 태평양 시간', 'losangeles'],
    est: [-300, '미국 동부 표준시', 'newyork'], edt: [-240, '미국 동부 서머타임', 'newyork'], cst: [-360, '미국 중부 표준시', 'chicago'], cdt: [-300, '미국 중부 서머타임', 'chicago'],
    mst: [-420, '미국 산악 표준시', 'denver'], mdt: [-360, '미국 산악 서머타임', 'denver'], pst: [-480, '미국 태평양 표준시', 'losangeles'], pdt: [-420, '미국 태평양 서머타임', 'losangeles'],
    akst: [-540, '알래스카 표준시', 'anchorage'], akdt: [-480, '알래스카 서머타임', 'anchorage'], hst: [-600, '하와이 표준시', 'honolulu'], ast: [-240, '대서양 표준시', 'halifax'], adt: [-180, '대서양 서머타임', 'halifax'],
    bst: [60, '영국 서머타임', 'london'], wet: [0, '서유럽 표준시', 'lisbon'], west: [60, '서유럽 서머타임', 'lisbon'], cet: [60, '중앙유럽 표준시', 'paris'], cest: [120, '중앙유럽 서머타임', 'paris'], eet: [120, '동유럽 표준시', 'athens'], eest: [180, '동유럽 서머타임', 'athens'],
    msk: [180, '모스크바 시간'], ist: [330, '인도 표준시'], pkt: [300, '파키스탄 표준시'], ict: [420, '베트남·태국 시간'], wib: [420, '인도네시아 서부 시간'], sgt: [480, '싱가포르 시간'], hkt: [480, '홍콩 시간'], pht: [480, '필리핀 시간'], awst: [480, '호주 서부 표준시'],
    acst: [570, '호주 중부 표준시', 'adelaide'], acdt: [630, '호주 중부 서머타임', 'adelaide'], aest: [600, '호주 동부 표준시', 'sydney'], aedt: [660, '호주 동부 서머타임', 'sydney'], nzst: [720, '뉴질랜드 표준시', 'auckland'], nzdt: [780, '뉴질랜드 서머타임', 'auckland']
  };
  // 같은 줄임말을 다르게 쓰는 곳. [다른 뜻, 누르면 바뀔 도시]
  const ALSO = { cst: ['중국 시간', 'beijing'], ist: ['아일랜드 시간', 'dublin'], ast: ['사우디아라비아 시간', 'riyadh'] };

  // 2026년에 시각 제도가 바뀐 곳. 새 크롬(159)은 알지만 업데이트가 늦은 브라우저와 휴대폰은 모르기 때문에 여기서 바로잡는다.
  // [시작, 끝, UTC와의 차이(분)]. IANA tzdata 2026f로 확인했고 tests/test-world.js가 모든 도시를 견준다. 앞의 넷은 오래된 휴대폰용이다
  const FIX = {
    'America/Mexico_City': [Date.UTC(2022, 9, 30, 7), Infinity, -360], 'Asia/Amman': [Date.UTC(2022, 9, 27, 22), Infinity, 180], 'Asia/Tehran': [Date.UTC(2022, 8, 21, 19, 30), Infinity, 210], 'Asia/Almaty': [Date.UTC(2024, 1, 29, 18), Infinity, 300],
    'America/Vancouver': [Date.UTC(2026, 10, 1, 9), Infinity, -420], 'America/Edmonton': [Date.UTC(2026, 10, 1, 8), Infinity, -360], 'America/Winnipeg': [Date.UTC(2026, 10, 1, 7), Infinity, -300],
    'Africa/Casablanca': [Date.UTC(2026, 8, 20, 1), Infinity, 0], 'America/Havana': [Date.UTC(2026, 10, 1, 5), Date.UTC(2027, 10, 7, 5), -240]
  };
  const FORM = {}, MEMO = new Map();
  /** 그때 그곳의 UTC와의 차이(분). 시간대는 15분 단위로만 바뀐다 */
  function offset(zone, t) {
    const fix = FIX[zone]; if (fix && t >= fix[0] && t < fix[1]) return fix[2];
    const q = Math.floor(t / (15 * MIN)) * 15 * MIN, key = zone + q; if (MEMO.has(key)) return MEMO.get(key);
    const f = FORM[zone] ||= new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }), p = {};
    for (const x of f.formatToParts(q)) p[x.type] = +x.value; const v = Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - q) / MIN);
    if (MEMO.size > 40000) MEMO.clear(); MEMO.set(key, v); return v;
  }
  // 곳(place): 도시이거나 {code, off}처럼 차이가 정해진 줄임말
  const at = (place, t) => place.off ?? offset(place.zone, t);
  /** 그때 그곳의 달력과 시계 */
  function local(place, t) { const off = at(place, t), d = new Date(t + off * MIN); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay(), h: d.getUTCHours(), i: d.getUTCMinutes(), s: d.getUTCSeconds(), off, day: Math.floor((t + off * MIN) / DAY) }; }
  /** 그곳의 시계가 가리키는 시각을 실제 때로. 두 번 있으면 list가 둘, 없는 시각이면 gap이고 시계가 건너뛴 만큼 뒤로 민다 */
  function instant(place, y, m, d, h, i) {
    const wall = Date.UTC(y, m - 1, d, h, i), a = at(place, wall - DAY), b = at(place, wall + DAY), list = [...new Set([a, b])].map(o => wall - o * MIN).filter(t => at(place, t) * MIN === wall - t).sort((x, z) => x - z);
    return list.length ? { t: list[0], list } : { t: wall - Math.min(a, b) * MIN, list, gap: true };
  }
  /** 다음에 시계가 바뀌는 때. 1년 남짓 안에 없으면 null */
  function change(place, t, days = 400) {
    if (place.off !== undefined) return null; const from = at(place, t);
    for (let k = 1; k <= days; k++) if (at(place, t + k * DAY) !== from) { let lo = t + (k - 1) * DAY, hi = t + k * DAY; while (hi - lo > MIN) { const mid = Math.floor((lo + hi) / 2 / MIN) * MIN; if (mid <= lo) break; at(place, mid) === from ? lo = mid : hi = mid; } hi = Math.ceil(hi / MIN) * MIN; return { t: hi, from, to: at(place, hi) }; }
    return null;
  }
  const summer = (place, t) => { const c = change(place, t); return !!c && c.to < c.from; };

  const clock = (h, i) => `${h < 12 ? '오전' : '오후'} ${h > 12 ? h - 12 : h}:${two(i)}`, date = p => `${p.m}월 ${p.d}일 (${DOW[p.w]})`;
  const span = min => { const a = Math.abs(min), h = Math.floor(a / 60), i = a % 60; return [h && `${h}시간`, i && `${i}분`].filter(Boolean).join(' '); };
  /** base보다 몇 시간 빠른지. 도쿄와 서울은 '시차 없음' */
  const gap = (place, base, t) => { const v = at(place, t) - at(base, t); return v ? `${span(v)} ${v > 0 ? '빨라요' : '느려요'}` : '시차 없음'; };

  /** 받침에 맞는 토씨. josa('서울', '과', '와') → 서울과. ㄹ 받침은 '으로'가 아니라 '로' */
  const josa = (w, a, b) => { const n = (w.codePointAt(w.length - 1) - 0xac00) % 28; return w + (/[가-힣]$/.test(w) && n && !(a === '으로' && n === 8) ? a : b); };
  /** 시각 뒤의 토씨. 3:00은 '시', 3:30은 '분'으로 읽는다 */
  const hour = (h, i, a, b) => clock(h, i) + (i ? a : b);

  const strip = s => s.toLowerCase().replace(/[\s.·,()-]/g, '');
  /** 도시 찾기. 이름이 앞에서부터 맞는 것 먼저 */
  function find(text, max = 8) {
    const q = strip(text); if (!q) return []; const score = c => { const w = [...c.words, strip(c.land)], n = strip(c.name); return n === q ? 0 : n.startsWith(q) ? 1 : w.some(x => x === q) ? 2 : w.some(x => x.startsWith(q)) ? 3 : q.length > 1 && w.some(x => x.includes(q)) ? 4 : 9; };
    const all = Object.values(CITIES).map((c, i) => [score(c), i, c]), top = all.some(x => x[0] < 4) ? 4 : 9; return all.filter(x => x[0] < top).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map(x => x[2]);
  }
  const byCode = code => { const a = A[code]; if (!a) return null; return a[0] === null ? { ...CITIES[a[2]], id: code, code, name: a[1], label: code.toUpperCase(), city: a[2] } : { id: code, code, name: a[1], label: code.toUpperCase(), off: a[0], city: a[2] }; };
  const fixed = off => ({ id: `utc${off < 0 ? '-' : '+'}${Math.abs(off)}`, off, label: `UTC${off < 0 ? '-' : '+'}${Math.floor(Math.abs(off) / 60)}${off % 60 ? ':' + two(Math.abs(off) % 60) : ''}`, name: '' });
  const place = id => { const m = /^utc([+-])(\d{1,3})$/.exec(id); return CITIES[id] || byCode(id) || (m && +m[2] <= 840 ? fixed(m[1] === '-' ? -m[2] : +m[2]) : null); };
  const label = p => p.label || p.name;

  // 글에서 곳을 찾는다. 긴 이름 먼저. 한글은 붙여 써도 찾고, 영어와 한 글자 이름(빈, 괌)은 따로 떨어져 있을 때만
  const WORDS = []; for (const c of Object.values(CITIES)) for (const w of c.words) WORDS.push([w, c.id]);
  for (const k in A) WORDS.push([k, k]);
  WORDS.push(['동부시간', 'et'], ['동부표준시', 'est'], ['서부시간', 'pt'], ['태평양시간', 'pt'], ['태평양표준시', 'pst'], ['중부시간', 'ct'], ['산악시간', 'mt'], ['그리니치', 'gmt'], ['협정세계시', 'utc'], ['세계표준시', 'utc'], ['한국표준시', 'kst'], ['eastern', 'et'], ['pacific', 'pt'], ['central', 'ct'], ['z', 'utc']);
  const gapped = w => [...w].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[ .]*');
  const FINDERS = WORDS.map(([w, id]) => ({ id, w, n: w.length, re: new RegExp(/^[a-z]/.test(w) ? `(?<![a-z])${w === 'nice' || w.length < 5 ? w : gapped(w)}(?![a-z])` : w.length === 1 ? `(?<![가-힣])${w}(?=$|[^가-힣]|시간|에서|은|는|으로)` : gapped(w), 'g') }));
  function places(s) {
    const hit = []; for (const f of FINDERS) for (const m of s.matchAll(f.re)) hit.push({ id: f.id, w: f.w, a: m.index, b: m.index + m[0].length });
    hit.sort((x, y) => (y.b - y.a) - (x.b - x.a)); const out = []; for (const h of hit) if (!out.some(o => h.a < o.b && o.a < h.b)) out.push(h); return out.sort((x, y) => x.a - y.a);
  }

  const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), WD = 'sun mon tue wed thu fri sat'.split(' ');
  const real = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? Math.round(+t / DAY) : null; };
  /**
   * '뉴욕 12월 30일 오후 3시', '3pm PST', '14 utc 한국시간'을 알아듣는다. now는 지금, home은 기준 도시.
   * { from, to, t(없으면 지금), notes: [{kind, …}] }. 모르겠으면 null
   */
  function read(text, now, home) {
    let s = ' ' + String(text).toLowerCase().normalize('NFC').replace(/[−–—]/g, '-').replace(/：/g, ':').replace(/\ba\.m\.?/g, 'am').replace(/\bp\.m\.?/g, 'pm').replace(/\s+/g, ' ') + ' '; const notes = []; let end = 0; const take = re => { const m = re.exec(s); if (m) end = m.index + m[0].length; if (m) s = s.slice(0, m.index) + ' ' + ' '.repeat(Math.max(0, m[0].length - 1)) + s.slice(m.index + m[0].length); return m; };
    let from = null, to = null, m;
    s = s.replace(/(\d{4}-\d{1,2}-\d{1,2})t(\d)/, '$1 $2').replace(/(\d{1,2}:\d{2}):\d{2}(\.\d+)?/, '$1');
    // UTC+9, GMT-5:30, 2026-12-30 14:00+09:00
    if (m = take(/(?:utc|gmt) ?([+-]) ?(\d{1,2})(?::?([0-5]\d))?(?!\d|:)/) || take(/(?<=\d:\d\d ?)([+-])(\d{2}):?([0-5]\d)(?!\d)/)) { const v = (+m[2] * 60 + +(m[3] || 0)) * (m[1] === '-' ? -1 : 1); if (Math.abs(v) > 840) return null; from = fixed(v); }
    // 날짜
    let ymd = null, rel = null, wd = null, md = null, dd = null;
    if (m = take(/(\d{4}) ?[-./년] ?(\d{1,2}) ?[-./월] ?(\d{1,2})(?!\d) ?일?/)) ymd = [+m[1], +m[2], +m[3]];
    else if (m = take(/(\d{1,2}) ?월 ?(\d{1,2}) ?일?/)) md = [+m[1], +m[2]];
    else if (m = take(/(?<![\d:])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?!\d)/)) { md = +m[1] > 12 ? [+m[2], +m[1]] : [+m[1], +m[2]]; if (m[3]) ymd = [+m[3], ...md]; }
    else if (m = take(new RegExp(`(?<![a-z])(${MON.join('|')})[a-z]*\\.? ?(\\d{1,2})(?:st|nd|rd|th)?(?![\\d:]| ?[ap]m)(?:,? (\\d{4}))?`))) { md = [MON.indexOf(m[1]) + 1, +m[2]]; if (m[3]) ymd = [+m[3], ...md]; }
    else if (m = take(new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)? (${MON.join('|')})[a-z]*(?:,? (\\d{4}))?`))) { md = [MON.indexOf(m[2]) + 1, +m[1]]; if (m[3]) ymd = [+m[3], ...md]; }
    else if (m = take(/(?<!\d)(\d{1,2}) ?일(?!본)/)) dd = +m[1];
    if (m = take(/그저께|그제|어제|yesterday/)) rel = /어제|yes/.test(m[0]) ? -1 : -2; else if (m = take(/내일 ?모레|모레|내일|글피|tomorrow/)) rel = /모레/.test(m[0]) ? 2 : /글피/.test(m[0]) ? 3 : 1; else if (take(/오늘|today|tonight/)) rel = 0;
    if (m = take(/(이번 ?주|다음 ?주|next)? ?\(?([일월화수목금토])요일\)?/)) wd = [DOW.indexOf(m[2]), m[1]]; else if (m = take(new RegExp(`(next )?(?<![a-z])(${WD.join('|')})(?:day|sday|nesday|rsday|urday|s|rs)?(?![a-z])`))) wd = [WD.indexOf(m[2]), m[1]]; else take(/\([일월화수목금토]\)/);
    // 시각. 오전·오후를 안 쓰면 '3시'는 오후 3시, '3:00'은 새벽 3시로 보고 알린다
    let h = null, i = 0, over = 0, half = ''; const NAMES = '오전|오후|새벽|아침|점심|낮|저녁|밤';
    if (m = take(/정오|(?<![a-z])noon(?![a-z])/)) h = 12;
    else if (m = take(/자정|(?<![a-z])midnight(?![a-z])/)) { h = 0; if (ymd || md || dd !== null) notes.push({ kind: 'midnight' }); }
    else if (m = take(/(?<![\d:])(\d{1,2})(?::([0-5]\d))? ?([ap])m(?![a-z])/)) { h = +m[1]; i = +(m[2] || 0); half = m[3] === 'a' ? '오전' : '오후'; if (h > 23 || h > 12 && half === '오전') return null; }
    else if (m = take(new RegExp(`(?:(${NAMES}) ?)?(?<!\\d)(\\d{1,2}) ?시(?!간)(?: ?(\\d{1,2}) ?분| ?(반))?`)) || take(new RegExp(`(?:(${NAMES}) ?)?(?<![\\d:])(\\d{1,2}):([0-5]\\d)(?!\\d)`))) { half = m[1] || ''; h = +m[2]; i = m[4] ? 30 : +(m[3] || 0); if (!half && h >= 1 && h <= 11) { const colon = m[0].includes(':'); if (!colon && h <= 6) { h += 12; notes.push({ kind: 'half', say: '오후', other: -12 }); } else notes.push({ kind: 'half', say: '오전', other: 12 }); } }
    if (half && h !== null) { if (/오후|점심|저녁/.test(half) && h < 12) h += 12; else if (/오전|새벽|아침/.test(half) && h === 12) h = 0; else if (half === '낮' && h < 6) h += 12; else if (half === '밤') { if (h === 12) { h = 0; over = 1; if (ymd || md || dd !== null) notes.push({ kind: 'night' }); } else if (h >= 6 && h < 12) h += 12; } }
    if (h === 24 && !i) { h = 0; over = 1; } if (h !== null && (h > 23 || i > 59)) return null;
    // '한국시간 3pm pst'처럼 시각에 바로 붙은 줄임말은 그 시각의 것이다
    const stuck = h === null ? -1 : end;
    // 곳. 앞에 나온 곳에서 뒤에 나온 곳으로. '한국 시간으로 뉴욕 오후 3시'는 거꾸로다
    let found = places(s); if (h === null && !found.length && !from) return null;
    if (h === null && (m = /(?<![\d:+-])(\d{1,2}|[01]\d[0-5]\d|2[0-3][0-5]\d)(?!\d)/.exec(s)) && (found.length || from)) { const v = m[1]; h = v.length > 2 ? +v.slice(0, 2) : +v; i = v.length > 2 ? +v.slice(2) : 0; if (h > 23) return null; }
    const rest = found.map(f => ({ ...f, goal: /^ ?(시간|시각)?(으로|로)(?![가-힣])/.test(s.slice(f.b)) || /(→|->|=|(?<![a-z])(to|in)) ?$/.test(s.slice(0, f.a)) })), goal = rest.find(f => f.goal && rest.length + (from ? 1 : 0) > 1), others = rest.filter(f => f !== goal).sort((x, y) => (y.a === stuck + 1 && !!A[y.id]) - (x.a === stuck + 1 && !!A[x.id]));
    if (!from && others.length) { from = place(others[0].id); const w = LANDS[others[0].w] || others[0].w; if (WIDE[w]) notes.push({ kind: 'wide', land: w, list: WIDE[w] }); others.shift(); }
    if (goal) to = place(goal.id); else if (others.length) to = place(others[0].id);
    from ||= home; if (to && to.id === from.id) to = null;
    // 시각을 안 썼으면 지금을 묻는 것이다. 날짜만 있으면 지금 시각을 그 날짜로 옮긴다
    const today = local(from, now); if (h === null) { if (!ymd && !md && dd === null && rel === null && !wd) return { from, to, t: null, notes }; h = today.h; i = today.i; }
    let day = today.day;
    if (ymd) day = real(...ymd); else if (md) { day = real(today.y, ...md); if (day === null) day = real(today.y + 1, ...md); if (day !== null && day < today.day - 90) day = real(today.y + 1, ...md); }
    else if (dd !== null) { day = real(today.y, today.m, dd); if (day === null || day < today.day) { const n = real(today.m === 12 ? today.y + 1 : today.y, today.m % 12 + 1, dd); day = n ?? day; } }
    else if (rel !== null) day += rel; else if (wd) { const mon = today.day - (today.w + 6) % 7; day = /다음|next/.test(wd[1] || '') ? mon + 7 + (wd[0] + 6) % 7 : /이번/.test(wd[1] || '') ? mon + (wd[0] + 6) % 7 : today.day + (wd[0] - today.w + 7) % 7; }
    if (day === null || day < -25000 || day > 47000) return null;
    const p = new Date((day + over) * DAY), asked = { y: p.getUTCFullYear(), m: p.getUTCMonth() + 1, d: p.getUTCDate(), h, i }; return { from, to, t: instant(from, asked.y, asked.m, asked.d, h, i).t, asked, notes };
  }

  /** 고른 시각에서 알려야 할 것. 줄임말과 그날의 실제 시각이 다른지, 없는 시각인지, 두 번 있는 시각인지 */
  function warn(from, t, asked) {
    const out = [];
    if (from.off !== undefined && from.city) { const real = offset(CITIES[from.city].zone, t); if (real !== from.off) { const twin = Object.keys(A).find(k => A[k][2] === from.city && A[k][0] === real); out.push({ kind: 'dst', city: from.city, twin: twin?.toUpperCase(), summer: real > from.off }); } }
    if (ALSO[from.code]) out.push({ kind: 'also', say: ALSO[from.code][0], city: ALSO[from.code][1] });
    if (asked) { const r = instant(from, asked.y, asked.m, asked.d, asked.h, asked.i); if (r.gap) out.push({ kind: 'gap' }); else if (r.list.length > 1) out.push({ kind: 'twice', list: r.list }); }
    return out;
  }

  const WORK = [9, 18], AWAKE = [7, 23], SLOT = 15 * MIN;
  const state = h => h >= WORK[0] && h < WORK[1] ? 2 : h >= AWAKE[0] && h < AWAKE[1] ? 1 : 0;
  /** 기준 도시의 하루(서머타임이 바뀌는 날은 23시간이나 25시간) */
  function frame(home, t) { const p = local(home, t), a = instant(home, p.y, p.m, p.d, 0, 0).t, q = new Date((p.day + 1) * DAY), b = instant(home, q.getUTCFullYear(), q.getUTCMonth() + 1, q.getUTCDate(), 0, 0).t; return { a, b }; }
  /** 하루 동안의 띠: [시작 비율, 끝 비율, 0 자는·1 깨어 있는·2 일하는]. 자정에는 자리를 따로 준다 */
  function band(city, { a, b }) { const runs = [], nights = []; for (let t = a; t < b; t += SLOT) { const p = local(city, t), v = state(p.h); if (runs.length && runs.at(-1).v === v) runs.at(-1).to = t + SLOT; else runs.push({ v, from: t, to: t + SLOT }); if (t > a && p.day !== local(city, t - SLOT).day) nights.push((t - a) / (b - a)); } return { runs: runs.map(r => [(r.from - a) / (b - a), (r.to - a) / (b - a), r.v]), nights }; }
  /** 모두 v 이상인 때들. 없으면 가장 많은 곳이 되는 때 */
  function meet(cities, { a, b }, v) {
    const out = []; let best = 0, when = []; for (let t = a; t < b; t += SLOT) { const n = cities.filter(c => state(local(c, t).h) >= v).length; if (n > best) { best = n; when = []; } if (n === best) { const l = when.at(-1); if (l && l[1] === t) l[1] = t + SLOT; else when.push([t, t + SLOT]); } }
    if (best === cities.length) out.push(...when); return { all: out, best, when };
  }
  /** 메신저에 붙일 글 */
  const note = (cities, t) => cities.map(c => { const p = local(c, t); return `${c.name} ${date(p)} ${clock(p.h, p.i)}`; }).join('\n');

  const pack = (ids, t) => `c=${ids.join(',')}` + (t === null ? '' : `&t=${new Date(t).toISOString().slice(0, 16).replace(/[-:]/g, '')}Z`);
  function unpack(hash) {
    const q = new URLSearchParams(hash.replace(/^#/, '')), ids = [...new Set((q.get('c') || '').split(','))].filter(i => CITIES[i]).slice(0, 12), m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)Z$/.exec(q.get('t') || ''), t = m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]) : null;
    return ids.length ? { ids, t: Number.isFinite(t) ? t : null } : null;
  }

  const api = { CITIES, ABBR: A, FIX, WIDE, MIN, HOUR, DAY, SLOT, offset, at, local, instant, change, summer, clock, date, josa, hour, span, gap, find, place, label, read, warn, frame, band, meet, note, pack, unpack, two, DOW };
  if (typeof module !== 'undefined') module.exports = api; else root.World = api;
})(typeof window === 'undefined' ? globalThis : window);
