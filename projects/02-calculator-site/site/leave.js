// 연차 유급휴가 계산. 근거는 근로기준법 제60조. 날짜는 모두 1970-01-01부터 센 날 수(정수)로 다룬다
(root => {
  const DAY = 864e5, day = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY), parts = n => { const t = new Date(n * DAY); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
  const LAST = 11, BASE = 15, TOP = 25;
  const say = n => { const [y, m, d] = parts(n); return `${y}년 ${m}월 ${d}일`; }, iso = n => parts(n).map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join('-');

  // '2024-03-04', '24.3.4', '20240304', '2024년 3월 4일'을 날짜로. 없는 날이면 null
  function date(s) {
    const m = /(?<!\d)(\d{4}|\d{2})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})(?!\d)(?:\s*일)?/.exec(s) || /(?<!\d)((?:19|20)\d{2})(\d{2})(\d{2})(?!\d)/.exec(s); if (!m) return null;
    const y = m[1].length === 2 ? Number(m[1]) + (m[1] >= '70' ? 1900 : 2000) : Number(m[1]), n = day(y, Number(m[2]), Number(m[3])), p = parts(n);
    return y >= 1950 && y <= 2100 && p[1] === Number(m[2]) && p[2] === Number(m[3]) ? { at: n, text: m[0], index: m.index } : null;
  }
  // k개월 뒤 같은 날. 그달에 같은 날이 없으면(1월 31일 → 2월) 그달을 다 채운 다음 날인 다음 달 1일
  function after(n, k) { const [y, m, d] = parts(n); return Math.min(day(y, m + k, d), day(y, m + k + 1, 1)); }
  // 꽉 채운 개월 수
  function months(from, to) { const [a, b, c] = parts(from), [x, y, z] = parts(to); return Math.max(0, (x - a) * 12 + y - b - (z < c ? 1 : 0)); }
  // 근속 n년을 채운 날 생기는 연차. 3년째부터 2년마다 하루씩, 25일까지
  const yearly = n => n < 1 ? 0 : Math.min(TOP, BASE + Math.floor((n - 1) / 2));
  const monthly = (m, miss) => Math.max(0, Math.min(m, LAST) - miss);
  // 회계연도가 시작하는 해. 4월에 시작하면 2027년 2월은 2026 회계연도
  const term = (n, month) => { const [y, m] = parts(n); return y - (m < month ? 1 : 0); }, opens = (y, month) => day(y, month, 1);
  const up = (v, unit) => Math.round(Math.ceil(Math.round(v / unit * 1e6) / 1e6) * unit * 10) / 10;
  // 입사한 뒤 k번째 회계연도 첫날에 생기는 연차. 첫 번째는 그 전에 일한 날만큼 비례해서 준다(윤년이 낀 해는 366일로 나눈다)
  function fiscal(hire, k, { month = 1, unit = .1 } = {}) {
    if (k < 1) return 0; const first = opens(term(hire, month) + 1, month), start = opens(term(hire, month), month); if (start === hire) return yearly(k);
    return k === 1 ? Math.min(BASE, up(BASE * (first - hire) / (first - start), unit)) : yearly(k - 1);
  }

  // 그날 가지고 있는 연차. by는 'hire'(입사일) 또는 'year'(회계연도). miss는 입사 첫해에 개근하지 못한 달
  function now(hire, on, o = {}) {
    const { by = 'hire', month = 1, miss = 0 } = o, m = months(hire, on), k = term(on, month) - term(hire, month), n = Math.floor(m / 12), young = m < 12, small = young ? monthly(m, miss) : 0;
    if (by === 'hire') return { months: m, small, big: yearly(n), total: small + yearly(n), from: young ? hire : after(hire, 12 * n), until: after(hire, 12 * (n + 1)) - 1 };
    const big = fiscal(hire, k, o), from = young ? hire : k === 1 ? after(hire, 12) : opens(term(on, month), month), end = opens(term(on, month) + 1, month) - 1;
    return { months: m, small, big, total: Math.round((small + big) * 10) / 10, from, until: k < 1 ? after(hire, 12) - 1 : end, smallUntil: young ? after(hire, 12) - 1 : null };
  }
  // from 다음 날부터 생길 연차를 차례로 count개
  function coming(hire, from, count, o = {}) {
    const { by = 'hire', month = 1 } = o, out = [];
    for (let k = 1; k <= LAST; k++) out.push({ at: after(hire, k), days: 1, kind: 'month' });
    const start = Math.floor(months(hire, Math.max(hire, from)) / 12); for (let k = Math.max(1, start - 1); k <= start + count + 1; k++) out.push(by === 'hire' ? { at: after(hire, 12 * k), days: yearly(k), kind: 'year' } : { at: opens(term(hire, month) + k, month), days: fiscal(hire, k, o), kind: 'year' });
    return out.filter(g => g.at > from).sort((a, b) => a.at - b.at).slice(0, count);
  }
  // 퇴사일(마지막으로 일한 날)까지 생긴 연차를 모두 더한다. 퇴사하는 날에 생기는 연차까지 센다
  function whole(hire, last, o = {}) {
    const { by = 'hire', month = 1, miss = 0 } = o, m = months(hire, last); let sum = monthly(m, miss);
    if (by === 'hire') for (let n = 1; n <= Math.floor(m / 12); n++) sum += yearly(n); else for (let k = 1; k <= term(last, month) - term(hire, month); k++) sum += fiscal(hire, k, o);
    return Math.round(sum * 10) / 10;
  }
  // 붙여 넣은 명단. 한 줄에 이름과 입사일. 순서는 상관없다
  function people(text) {
    const list = [], bad = [];
    text.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return; const d = date(line); if (!d) { if (!/입사/.test(line) || /\d/.test(line)) bad.push(i + 1); return; }
      const name = (line.slice(0, d.index) + ' ' + line.slice(d.index + d.text.length)).replace(/^\s*\d+\s*[.)\t]\s*/, '').replace(/입사(일|함|자)?|\(\s*\)/g, ' ').replace(/[\t,;:|]+/g, ' ').replace(/\s+/g, ' ').trim();
      list.push({ name: name.slice(0, 20) || `직원 ${list.length + 1}`, hire: d.at });
    });
    return { list, bad };
  }
  const pay = (month, days) => Math.round(month / 209 * 8 * days);

  const api = { DAY, day, parts, say, iso, date, after, months, yearly, monthly, term, opens, fiscal, now, coming, whole, people, pay };
  if (typeof module === 'object') module.exports = api; else root.Leave = api;
})(globalThis);
