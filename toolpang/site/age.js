// 나이 계산기의 셈. 날짜와 음력은 date.js(Dates)를 그대로 쓴다. 날짜는 1970-01-01부터 센 날 수(정수)
(root => {
  const D = typeof module === 'object' ? require('./date.js') : root.Dates;
  const Y0 = 1912, Y1 = 2050, SCHOOL = 2003; // 음력 자료가 있는 해. 2003년생부터는 1월 1일~12월 31일생이 함께 입학한다
  const md = n => { const p = D.parts(n); return `${p.m}월 ${p.d}일`; }, ymd = n => `${D.parts(n).y}년 ${md(n)}`;

  // 붙여 넣은 글: 19900520, 900520, 1990-5-20, 1990년 5월 20일, 1990. 아니면 null
  function paste(t) {
    const s = String(t).trim(), full = y => y < 100 ? y + (y > 50 ? 1900 : 2000) : y, m = /^(\d{4}|\d{2})\D+(\d{1,2})(?:\D+(\d{1,2}))?\D*$/.exec(s) || /^(\d{4})(\d{2})(\d{2})$/.exec(s) || /^(\d{2})(\d{2})(\d{2})$/.exec(s) || /^(\d{4})\D*$/.exec(s);
    return m ? { y: full(Number(m[1])), m: m[2] ? Number(m[2]) : null, d: m[3] ? Number(m[3]) : null } : null;
  }
  // 넣은 칸을 읽는다. { y, m, d, moon, leap } → { y, birth(없으면 해만 아는 것) } 또는 { stop: 할 말 }
  function read({ y, m, d, moon = false, leap = false }) {
    if (!y) return { stop: '태어난 해를 넣어 주세요.' }; if (!(y >= Y0 && y <= Y1)) return { stop: `태어난 해는 ${Y0}년부터 ${Y1}년까지 넣을 수 있어요.` };
    if (!m && !d) return { y, birth: null }; if (!m) return { stop: '태어난 달도 넣어 주세요.' }; if (m > 12) return { stop: '달은 1부터 12까지예요.' }; if (!d) return { y, birth: null, half: true };
    if (moon) { const t = D.month(y, m, leap); if (!t) return { stop: `${y}년에는 윤${m}월이 없어요.` }; if (d > t.len) return { stop: `${y}년 음력 ${leap ? '윤' : ''}${m}월은 ${t.len}일까지예요.` }; const birth = D.solar(y, m, d, leap); return { y: D.parts(birth).y, birth }; }
    const birth = D.day(y, m, d); if (D.parts(birth).d !== d) return { stop: `${y}년 ${m}월은 ${D.parts(D.day(y, m + 1, 1) - 1).d}일까지예요.` };
    return { y, birth };
  }

  // 띠. 설날을 기준으로 본다. 태어난 날을 알면 하나로 정하고, 해만 알면 설날 전에 태어났을 때의 띠도 준다
  function animal(y, birth) {
    const seol = D.solar(y, 1, 1), before = D.animal(y - 1), now = D.animal(y), late = birth !== null && birth < seol;
    return { name: late ? before : now, ganji: D.ganji(late ? y - 1 : y), late, seol, before, now };
  }
  // 학년. 학년은 3월에 바뀐다. 0이면 아직 학교에 안 갔다
  const SHORT = g => g < 7 ? `초등학교 ${g}학년` : g < 10 ? `중학교 ${g - 6}학년` : `고등학교 ${g - 9}학년`;
  function school(y, on) {
    if (y < SCHOOL) return null; const p = D.parts(on), g = (p.m > 2 ? p.y : p.y - 1) - y - 6; if (g > 12 || g < 0 || g === 0 && p.m > 2) return null;
    return { g, name: g ? SHORT(g) : '', next: p.m > 2 ? '' : g === 12 ? '곧 졸업' : g ? `3월부터 ${SHORT(g + 1)}` : '3월에 초등학교 입학' };
  }
  // 노령연금을 받기 시작하는 나이(국민연금법 제61조와 법률 제8541호 부칙 제8조)
  const pension = y => y <= 1952 ? 60 : y <= 1956 ? 61 : y <= 1960 ? 62 : y <= 1964 ? 63 : y <= 1968 ? 64 : 65;

  // 나이로 정해지는 날. day: 태어난 날을 1일로 센 며칠째, turn: 그 나이 생일, jan: 그해 1월 1일, mar: 그해 3월, year: 그해
  const EVENTS = [
    ['b100', '백일', 'day', 100], ['dol', '돌', 'turn', 1], ['el', '초등학교 입학', 'mar', 7], ['mid', '중학교 입학', 'mar', 13], ['high', '고등학교 입학', 'mar', 16],
    ['id', '주민등록증 발급', 'turn', 17], ['car', '운전면허 (보통)', 'turn', 18], ['vote', '투표', 'turn', 18], ['sul', '술·담배 구입', 'jan', 19], ['army', '병역판정검사 (남성)', 'year', 19], ['adult', '성년', 'turn', 19],
    ['hwan', '환갑', 'year', 60], ['np', '국민연금 (노령연금)', 'turn', pension], ['old', '기초연금 신청 나이', 'turn', 65], ['chil', '칠순', 'year', 69], ['hui', '희수 (77세)', 'year', 76], ['pal', '팔순', 'year', 79], ['mi', '미수 (88세)', 'year', 87], ['gu', '구순', 'year', 89], ['baek', '백수 (99세)', 'year', 98]
  ];
  // 기준일 뒤에 올 것만, 가까운 것부터. { id, name, at(정렬할 날), say, age }
  function events(y, birth, on) {
    const p = birth === null ? null : D.parts(birth), now = D.parts(on).y, out = [];
    for (const [id, name, kind, k] of EVENTS) {
      if (kind === 'mar' && y < SCHOOL || kind === 'day' && !p) continue; const n = typeof k === 'function' ? k(y) : k, year = y + n; let at, say, coming;
      if (kind === 'day') { at = birth + n - 1; say = ymd(at); } else if (kind === 'jan') { at = D.day(year, 1, 1); say = ymd(at); } else if (kind === 'mar') { at = D.day(year, 3, 1); say = `${year}년 3월`; }
      else if (kind === 'turn' && p) { at = D.turn(year, p.m, p.d); say = ymd(at); } else if (kind === 'turn') { at = D.day(year, 7, 1); say = `${year}년 생일`; } else { at = D.day(year, 1, 1); say = `${year}년`; coming = year >= now; }
      if (coming ?? at > on) out.push({ id, name, at, say, year, age: kind === 'turn' ? n : null });
    }
    return out.sort((a, b) => a.at - b.at);
  }

  // 한 사람의 나이를 모두. birth가 null이면 생일 전과 후 두 가지
  function look(y, birth, on) {
    const q = D.parts(on), n = q.y - y; if (birth === null ? n < 0 : birth > on) return { early: true };
    const a = { y, birth, on, n, old: n + 1, year: n, animal: animal(y, birth), school: school(y, on), next: events(y, birth, on) };
    if (birth === null) return { ...a, after: n, before: n - 1, sure: q.m === 12 && q.d === 31 };
    const g = D.age(birth, on); return { ...a, full: g.full, today: g.today, turn: g.next, days: g.days, months: g.months, lunar: g.lunar };
  }
  // 두 사람. 둘 다 생일을 알면 며칠까지, 아니면 해로만. older: 먼저 태어난 쪽(0, 1), 같으면 -1
  function gap(a, b) {
    const year = Math.abs(a.y - b.y); if (a.birth === null || b.birth === null) return { exact: false, year, older: a.y === b.y ? -1 : a.y < b.y ? 0 : 1 };
    const [x, z] = [a.birth, b.birth].sort((p, q) => p - q); return { exact: true, year, older: a.birth === b.birth ? -1 : a.birth < b.birth ? 0 : 1, days: z - x, span: D.span(x, z) };
  }

  // 한 해의 나이표. 비고는 그해에 처음 생기는 일만
  const NOTE = { 7: '초등학교 입학', 8: '초등 2학년', 9: '초등 3학년', 10: '초등 4학년', 11: '초등 5학년', 12: '초등 6학년', 13: '중학교 입학', 14: '중 2학년', 15: '중 3학년', 16: '고등학교 입학', 17: '고 2학년', 18: '고 3학년', 19: '술·담배 구입', 60: '환갑', 65: '만 65세', 69: '칠순', 79: '팔순', 89: '구순', 98: '백수' };
  const table = (year, from, to) => Array.from({ length: to - from + 1 }, (_, i) => { const y = from + i, n = year - y; return { y, before: n - 1, after: n, old: n + 1, animal: D.animal(y), note: NOTE[n] || '' }; });

  const api = { Y0, Y1, paste, read, animal, school, pension, events, look, gap, table, md, ymd };
  if (typeof module === 'object') module.exports = api; else root.Age = api;
})(globalThis);
