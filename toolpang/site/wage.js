// 알바 시급 셈. 시간은 모두 분으로 센다. 근로기준법 제50·54·55·56조, 시행령 제30조와 별표 2(2026-12-28 확인). 화면은 wage-ui.js
(root => {
  const DAY = 480, WEEK = 2400, LEAST = 900; // 하루 8시간, 일주일 40시간, 주휴수당이 생기는 15시간
  const NAMES = ['월', '화', '수', '목', '금', '토', '일'];
  const mins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m && m[1] < 24 && m[2] < 60 ? m[1] * 60 + Number(m[2]) : null; };
  // 하루: 끝이 시작보다 이르거나 같으면 다음 날까지. night는 밤 10시~아침 6시(쉬는 시간은 낮에 쉰 것으로 본다)
  function day(start, end, rest = 0) {
    const s = mins(start), e = mins(end); if (s === null || e === null) return null;
    const to = e > s ? e : e + 1440, work = to - s - rest; if (work <= 0) return null;
    const lap = (a, b) => Math.max(0, Math.min(to, b) - Math.max(s, a));
    return { work, night: Math.min(work, lap(0, 360) + lap(1320, 1800) + lap(2760, 2880)) };
  }
  // 일주일. days는 월~일 7칸(쉬는 날은 null). set: 일하기로 한 시간(하루 8시간, 일주일 40시간까지만 센다), over: 그보다 더 일하는 시간
  function week(days) {
    const list = days.map(d => d?.work || 0), work = list.reduce((a, b) => a + b, 0), short = list.reduce((a, b) => a + Math.min(DAY, b), 0), set = Math.min(WEEK, short);
    return { work, set, over: work - set, night: days.reduce((a, d) => a + (d?.night || 0), 0), holiday: rest(set), days: list.filter(Boolean).length };
  }
  const hours = h => { const m = Math.round(h * 60), set = Math.min(WEEK, m); return { work: m, set, over: m - set, night: 0, holiday: rest(set), days: 0 }; };
  const rest = set => set >= LEAST ? set / 5 : 0; // 주 40시간이면 8시간. 40 ÷ 8 = 5
  const won = (wage, m) => Math.round(wage * m / 60 + 1e-7);
  // 시급에 주휴수당이 들어 있다면 그 안의 진짜 시급
  const bare = (wage, w) => w.work && w.holiday ? wage * w.work / (w.work + w.holiday) : wage;
  // 한 달 평균(365 ÷ 7 ÷ 12 = 4.345주). big: 직원이 늘 5명 이상이라 연장·야간에 절반을 더 준다. 주 40시간이 209시간이 되게 시간을 올림한다
  function pay(wage, w, big) {
    const extra = big ? (w.over + w.night) / 2 : 0, hour = Math.ceil((w.set + w.holiday) / 60 * 365 / 84 - 1e-9), more = m => won(wage, m * 365 / 84);
    const out = { base: won(wage, w.work), holiday: won(wage, w.holiday), extra: won(wage, extra), hour, month: won(wage, hour * 60) + more(w.over) + more(extra), monthHoliday: more(w.holiday) };
    out.week = out.base + out.holiday + out.extra; out.real = w.work ? Math.round(out.week * 60 / w.work) : 0; return out;
  }
  const last = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(), spot = (y, m, d) => (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  const key = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
  // 실제 달력. marks: { '2027-01-04': 'off'(결근) | 'shut'(가게가 쉼) | 'add'(더 나온 날) }. 주휴수당은 그 주(월~일)의 일요일에 붙인다
  function month(y, m, days, marks = {}, wage, big) {
    const w = week(days), usual = days.filter(Boolean).sort((a, b) => b.work - a.work)[0], cells = [], sum = { work: 0, over: 0, night: 0, add: 0, off: 0, shut: 0, weeks: 0, lost: 0 };
    for (let mon = 1 - spot(y, m, 1); mon <= last(y, m); mon += 7) {
      let run = 0, came = 0, missed = 0;
      for (let i = 0; i < 7; i++) {
        const d = mon + i, inside = d >= 1 && d <= last(y, m), mark = marks[key(y, m, d)], plan = days[i];
        const add = !plan && mark === 'add' && usual, now = plan && mark !== 'off' && mark !== 'shut' ? plan : add || null; let over = 0;
        if (plan) { if (mark === 'off') missed++; else if (mark !== 'shut') came++; }
        if (now && !add) { const s = Math.min(DAY, now.work), kept = Math.min(s, Math.max(0, WEEK - run)); over = now.work - kept; run += s; } else if (add) over = now.work;
        const cell = { d, inside, plan: !!plan, state: plan ? mark === 'off' || mark === 'shut' ? mark : 'on' : add ? 'add' : '', work: now?.work || 0 };
        if (inside) { sum.work += cell.work; sum.over += over; sum.night += now?.night || 0; if (cell.state in sum) sum[cell.state]++; }
        if (i === 6 && inside) { cell.holiday = !w.holiday ? '' : missed || !came ? 'lost' : 'paid'; if (cell.holiday) sum[cell.holiday === 'paid' ? 'weeks' : 'lost']++; }
        cells.push(cell);
      }
    }
    const out = { ...sum, cells, base: won(wage, sum.work), holiday: sum.weeks * won(wage, w.holiday), extra: big ? won(wage, (sum.over + sum.night) / 2) : 0 };
    out.total = out.base + out.holiday + out.extra; return out;
  }
  const say = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return (h ? h + '시간' : '') + (r ? (h ? ' ' : '') + r + '분' : '') || '0시간'; };
  const api = { NAMES, LEAST, mins, day, week, hours, bare, pay, month, key, say, spot, last };
  if (typeof module === 'object') module.exports = api; else root.Wage = api;
})(globalThis);
