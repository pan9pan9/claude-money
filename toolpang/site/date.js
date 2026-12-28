// 날짜 계산기의 셈. 날짜는 1970-01-01부터 센 날 수(정수)로 다룬다
(root => {
  const day = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5), parts = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
  const DOW = ['일', '월', '화', '수', '목', '금', '토'], two = v => String(v).padStart(2, '0'), iso = n => { const p = parts(n); return `${p.y}-${two(p.m)}-${two(p.d)}`; }, say = n => { const p = parts(n); return `${p.y}년 ${p.m}월 ${p.d}일 (${DOW[p.w]})`; };
  const read = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return null; const n = day(+m[1], +m[2], +m[3]); return iso(n) === s ? n : null; };

  // 음력 1912~2050년. 한 해 네 글자(36진수): 윤달 번호 × 8192 + 달마다 30일이면 1(첫 달부터). 합삭과 중기를 셈해 만들고 한국천문연구원 자료와 맞췄다.
  // 브라우저의 음력 달력(Intl dangi)은 2017년 2월이 하루 어긋나고 브라우저마다 달라질 수 있어 쓰지 않는다
  const Y0 = 1912, Y1 = 2050, TABLE = '027902170za3023x012i0ew902ax1dn602oi02lh10st01ue00j90tkd01ck02p50ihe02vm14iu010n021j0zau025601ck0lux01ft1cpf0237010r13yz01v102960uok02as02890hw302391cff010t023x0zu202pe02p00oqx02mi1jth023a011y141h025101ci0s6d02w502tm0lg6023f1cgm012i028p107m01g201et0tor02171i9700j1012j146h02p502oi0un902lh1wel021i00ja167h01ck02p511g202vm02li0l06021j1i9i028q01ck0yix01ft01ar0tgn010r021n0guy00oa1dn902as028910ur0239010t0l0d023x1p62015e02p111e202mi02390tgt011y02450gx601ci14th02w502tm0y3a02hn01220l3p0295224y01g2027916bv021700x70wnv012l02950i1e02oi1e0502lh02190zot00ja014l0lnt';
  const MONTHS = []; { let at = day(1912, 2, 18); for (let y = Y0; y <= Y1; y++) { const v = parseInt(TABLE.slice((y - Y0) * 4, (y - Y0) * 4 + 4), 36), leap = v >> 13; let m = 1, second = false; for (let i = 0; i < (leap ? 13 : 12); i++) { const len = 29 + (v >> i & 1); MONTHS.push({ y, m, leap: second, at, len }); at += len; if (leap === m && !second) second = true; else { second = false; m++; } } } }
  const FIRST = MONTHS[0].at, LAST = MONTHS.at(-1).at + MONTHS.at(-1).len - 1;
  function lunar(n) { if (!(n >= FIRST && n <= LAST)) return null; let a = 0, b = MONTHS.length - 1; while (a < b) { const c = a + b + 1 >> 1; if (MONTHS[c].at <= n) a = c; else b = c - 1; } const t = MONTHS[a]; return { y: t.y, m: t.m, d: n - t.at + 1, leap: t.leap, len: t.len }; }
  const month = (y, m, leap = false) => MONTHS.find(t => t.y === y && t.m === m && t.leap === leap) || null, leapOf = y => MONTHS.find(t => t.y === y && t.leap)?.m || 0;
  // 음력 → 양력. 그해에 없는 윤달이나 30일이면 null
  const solar = (y, m, d, leap = false) => { const t = month(y, m, leap); return t && d >= 1 && d <= t.len ? t.at + d - 1 : null; };
  // 해마다 돌아오는 음력 날. 윤달이 없는 해는 보통 달로, 30일이 없는 달은 29일로 본다
  function yearly(y, m, d, leap = false) { const t = leap && month(y, m, true) || month(y, m); if (!t) return null; return { at: t.at + Math.min(d, t.len) - 1, short: d > t.len, plain: leap && !t.leap }; }
  const moon = l => `음력 ${l.leap ? '윤' : ''}${l.m}월 ${l.d}일`;
  const ANIMAL = ['원숭이', '닭', '개', '돼지', '쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양'], GAN = '경신임계갑을병정무기', JI = '신유술해자축인묘진사오미', animal = y => ANIMAL[y % 12], ganji = y => GAN[y % 10] + JI[y % 12];

  // 관공서 공휴일(대체공휴일, 선거일, 임시공휴일 포함). 한국천문연구원 달력자료. 2027년은 달력 만들기(calendar.js)의 표를 넘겨받는다
  const OFF = {
    2024: { '1-1': '신정', '2-9': '설날 연휴', '2-10': '설날', '2-11': '설날 연휴', '2-12': '대체공휴일', '3-1': '삼일절', '4-10': '국회의원 선거일', '5-5': '어린이날', '5-6': '대체공휴일', '5-15': '부처님오신날', '6-6': '현충일', '8-15': '광복절', '9-16': '추석 연휴', '9-17': '추석', '9-18': '추석 연휴', '10-1': '임시공휴일', '10-3': '개천절', '10-9': '한글날', '12-25': '성탄절' },
    2025: { '1-1': '신정', '1-27': '임시공휴일', '1-28': '설날 연휴', '1-29': '설날', '1-30': '설날 연휴', '3-1': '삼일절', '3-3': '대체공휴일', '5-5': '어린이날', '5-6': '대체공휴일', '6-3': '대통령 선거일', '6-6': '현충일', '8-15': '광복절', '10-3': '개천절', '10-5': '추석 연휴', '10-6': '추석', '10-7': '추석 연휴', '10-8': '대체공휴일', '10-9': '한글날', '12-25': '성탄절' },
    2026: { '1-1': '신정', '2-16': '설날 연휴', '2-17': '설날', '2-18': '설날 연휴', '3-1': '삼일절', '3-2': '대체공휴일', '5-1': '노동절', '5-5': '어린이날', '5-24': '부처님오신날', '5-25': '대체공휴일', '6-3': '지방선거일', '6-6': '현충일', '7-17': '제헌절', '8-15': '광복절', '8-17': '대체공휴일', '9-24': '추석 연휴', '9-25': '추석', '9-26': '추석 연휴', '10-3': '개천절', '10-5': '대체공휴일', '10-9': '한글날', '12-25': '성탄절' },
    2028: { '1-1': '신정', '1-26': '설날 연휴', '1-27': '설날', '1-28': '설날 연휴', '3-1': '삼일절', '4-12': '국회의원 선거일', '5-1': '노동절', '5-2': '부처님오신날', '5-5': '어린이날', '6-6': '현충일', '7-17': '제헌절', '8-15': '광복절', '10-2': '추석 연휴', '10-3': '추석', '10-4': '추석 연휴', '10-5': '대체공휴일', '10-9': '한글날', '12-25': '성탄절' }
  };
  const more = (y, off) => { OFF[y] = off; }, known = y => !!OFF[y], years = () => Object.keys(OFF).map(Number).sort();
  const off = n => { const p = parts(n); return OFF[p.y]?.[p.m + '-' + p.d] || ''; }, weekend = n => parts(n).w % 6 === 0;

  // k달 뒤 같은 날. 그달에 같은 날이 없으면 그달 마지막 날
  const addMonths = (n, k) => { const p = parts(n); return Math.min(day(p.y, p.m + k, p.d), day(p.y, p.m + k + 1, 1) - 1); };
  // 몇 달 며칠인지. 꽉 찬 달을 먼저 세고 남은 날을 센다
  function span(a, b) { const p = parts(a), q = parts(b); let k = (q.y - p.y) * 12 + q.m - p.m; if (addMonths(a, k) > b) k--; return { months: k, y: Math.floor(k / 12), m: k % 12, d: b - addMonths(a, k) }; }
  // 두 날짜 사이. 첫날은 빼고 끝 날은 넣는다. first면 첫날도 센다
  function between(a, b, first = false) {
    if (a > b) [a, b] = [b, a]; const from = first ? a : a + 1, days = b - from + 1, list = [], miss = new Set(); let rest = 0, work = 0;
    for (let n = from; n <= b; n++) { const p = parts(n), w = p.w % 6 === 0, o = OFF[p.y]?.[p.m + '-' + p.d]; if (!OFF[p.y]) miss.add(p.y); if (o) list.push({ at: n, name: o, weekend: w }); if (w) rest++; else if (!o) work++; }
    return { a, b, days, rest, work, off: list.filter(x => !x.weekend).length, list, miss: [...miss], span: span(a, first ? b + 1 : b), weeks: Math.floor(days / 7), left: days % 7 };
  }
  // k번째 영업일(토·일·공휴일을 뺀 날). 앞으로도 센다
  function addWork(n, k) { const s = k < 0 ? -1 : 1, miss = new Set(); let left = Math.abs(k); while (left) { n += s; const y = parts(n).y; if (!known(y)) miss.add(y); if (!weekend(n) && !off(n)) left--; } return { at: n, miss: [...miss] }; }

  // 해마다 오는 양력 날. 2월 29일은 평년이면 3월 1일로 본다(2월 28일이 끝나야 한 해가 찬다. 민법 제160조)
  const turn = (y, m, d) => m === 2 && d === 29 && !(y % 4 === 0 && y % 100 || y % 400 === 0) ? day(y, 3, 1) : day(y, m, d);
  function age(birth, on) {
    const p = parts(birth), q = parts(on), here = turn(q.y, p.m, p.d), full = q.y - p.y - (here > on ? 1 : 0), l = lunar(birth), today = here === on;
    return { full, today, next: today ? on : turn(p.y + full + 1, p.m, p.d), year: q.y - p.y, old: q.y - p.y + 1, days: on - birth, months: span(birth, on).months, lunar: l, animal: l && animal(l.y), ganji: l && ganji(l.y) };
  }
  // 오늘부터(오늘 포함) 다음에 올 음력 날
  function nextMoon(m, d, leap, on) { for (let y = Math.max(Y0, parts(on).y - 1); y <= Y1; y++) { const r = yearly(y, m, d, leap); if (r && r.at >= on) return { ...r, y }; } return null; }

  // 디데이 하나 { name, at(양력 날), moon: {m,d,leap}, kind: 'to' 그날까지 | 'from' 그날부터 며칠째 | 'year' 해마다 }
  function dday(e, on) {
    if (e.kind === 'year') { let at; if (e.moon) at = nextMoon(e.moon.m, e.moon.d, e.moon.leap, on)?.at ?? null; else { const p = parts(e.at), y = parts(on).y; at = turn(y, p.m, p.d); if (at < on) at = turn(y + 1, p.m, p.d); } return at === null ? null : { at, n: at - on, text: at === on ? 'D-DAY' : 'D-' + (at - on) }; }
    if (e.kind === 'from' && e.at <= on) { const p = parts(e.at), n = on - e.at + 1, a = Math.ceil((n + 1) / 100) * 100, k = span(e.at, on).y + 1, year = turn(p.y + k, p.m, p.d), big = e.at + a - 1; return { at: e.at, n: -n, text: n.toLocaleString('ko-KR') + '일째', next: year <= big ? { at: year, name: k + '주년' } : { at: big, name: a + '일' } }; }
    const n = e.at - on; return { at: e.at, n, text: n > 0 ? 'D-' + n : n ? 'D+' + -n : 'D-DAY' };
  }
  // 휴대폰·구글 달력에 넣는 파일(iCalendar). 하루 종일 일정 [{ at, name, note }]
  function ics(list, stamp = '20260101T000000Z') {
    const esc = t => String(t).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'), flat = n => iso(n).replace(/-/g, ''), size = s => new TextEncoder().encode(s).length, hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
    const fold = s => { const out = []; let line = '', n = 0; for (const c of s) { const k = size(c); if (n + k > 74) { out.push(line); line = ' '; n = 1; } line += c; n += k; } out.push(line); return out.join('\r\n'); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//dogupang//date//KO', 'CALSCALE:GREGORIAN', ...list.flatMap(e => ['BEGIN:VEVENT', `UID:${flat(e.at)}-${hash(e.name)}@dogupang`, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + flat(e.at), 'DTEND;VALUE=DATE:' + flat(e.at + 1), 'SUMMARY:' + esc(e.name), ...(e.note ? ['DESCRIPTION:' + esc(e.note)] : []), 'TRANSP:TRANSPARENT', 'END:VEVENT']), 'END:VCALENDAR', ''].map(fold).join('\r\n');
  }
  const api = { Y0, Y1, FIRST, LAST, DOW, day, parts, iso, say, read, lunar, solar, month, leapOf, yearly, nextMoon, moon, animal, ganji, more, known, years, off, weekend, addMonths, span, between, addWork, turn, age, dday, ics };
  if (typeof module === 'object') module.exports = api; else root.Dates = api;
})(globalThis);
