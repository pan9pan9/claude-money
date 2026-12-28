// 타이머의 셈: 시간 글자, 운동 순서, 뽀모도로 차례, 구간 기록, 시험 시각. 화면은 timer-ui.js, 소리는 timer-sound.js
(root => {
  const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR, MAX = 99 * HOUR + 59 * MIN + 59 * SEC, two = n => String(n).padStart(2, '0');
  // 자판으로 친 숫자는 오른쪽부터 초, 분, 시간이다. 1030은 10분 30초, 90은 90초
  function typed(s) { const d = String(s).replace(/\D/g, '').slice(-6).padStart(6, '0'); return Math.min(MAX, (d.slice(0, 2) * 3600 + d.slice(2, 4) * 60 + +d.slice(4)) * SEC); }
  // 남은 시간은 올림으로 센다. 10분을 누르면 10:00에서 시작하고 00:00이 되는 때가 끝나는 때다
  const face = ms => { const s = Math.ceil(Math.max(0, ms) / SEC), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? `${h}:` : '') + `${two(m)}:${two(s % 60)}`; };
  // 스톱워치는 지난 만큼만 센다. 100분의 1초까지
  const lap = ms => { const c = Math.floor(Math.max(0, ms) / 10), s = Math.floor(c / 100), h = Math.floor(s / 3600); return (h ? `${h}:` : '') + `${two(Math.floor(s % 3600 / 60))}:${two(s % 60)}.${two(c % 100)}`; };
  const say = ms => { const s = Math.round(ms / SEC), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return [h && `${h}시간`, m && `${m}분`, s % 60 && `${s % 60}초`].filter(Boolean).join(' ') || '0초'; };
  // '1시간 30분', '10분', '90초'처럼 쓴 시간. 주소 뒤의 #10분도 이것으로 읽는다
  function read(text) { const m = /^\s*(?:(\d{1,2})\s*시간)?\s*(?:(\d{1,4})\s*분)?\s*(?:(\d{1,5})\s*초)?\s*$/.exec(text); if (!m || !(m[1] || m[2] || m[3])) return 0; return Math.min(MAX, ((m[1] || 0) * 3600 + (m[2] || 0) * 60 + +(m[3] || 0)) * SEC); }

  // 원판의 눈금: 숫자가 12개를 넘지 않는 가장 촘촘한 간격. 3분부터는 분으로 적는다. 작은 눈금은 그 사이를 나눈다
  const STEPS = [[1, 1], [2, 1], [5, 1], [10, 5], [15, 5], [60, 15], [120, 60], [300, 60], [600, 300], [900, 300], [1800, 300], [3600, 900], [7200, 3600], [18000, 3600], [36000, 3600]];
  function ticks(total) {
    const s = total / SEC; if (s <= 0) return []; const [big, small] = STEPS.find(([b]) => s / b <= 12 && (s < 180 || b >= 60)) || [36000, 36000], unit = big >= 3600 ? 3600 : big >= 60 ? 60 : 1, out = [];
    for (let v = 0; v < s - 1e-6; v += small) out.push({ at: v / s, big: v % big === 0, text: v % big === 0 ? String(v / unit) : '' });
    return out;
  }

  // 운동: 준비, 운동, 쉬기를 이어 붙인다. 마지막 세트 뒤에는 쉬지 않는다. 초로 받는다
  function plan({ ready, work, rest, sets }) {
    const out = []; let from = 0; const add = (kind, set, s) => { if (s > 0) { out.push({ kind, set, from, ms: s * SEC }); from += s * SEC; } };
    add('ready', 1, ready); for (let i = 1; i <= sets; i++) { add('work', i, work); if (i < sets) add('rest', i, rest); } return out;
  }
  const length = list => list.length ? list.at(-1).from + list.at(-1).ms : 0;
  // 지난 시간이 어느 자리인지. 다 끝났으면 null
  function where(list, passed) { const i = list.findIndex(p => passed < p.from + p.ms); return i < 0 ? null : { ...list[i], i, left: list[i].from + list[i].ms - passed, rest: length(list) - passed }; }

  // 뽀모도로: 집중이 끝나면 쉬고, every번째마다 길게 쉰다. n은 지금까지 끝낸 집중 수
  const next = (kind, n, every) => kind !== 'focus' ? 'focus' : n % every === 0 ? 'long' : 'short';
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  // 오늘까지 7일. 기록이 없는 날은 0
  const week = (log, now) => Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 6 + i); const v = log[dayKey(d)] || [0, 0]; return { day: '일월화수목금토'[d.getDay()], n: v[0], min: v[1], key: dayKey(d) }; });

  // 구간 기록: marks는 구간을 누른 때까지 지난 시간. 가장 빠른 것과 느린 것은 세 구간부터 알린다
  function laps(marks) {
    const list = marks.map((t, i) => ({ n: i + 1, all: t, one: t - (marks[i - 1] || 0) })), cut = ms => Math.floor(ms / 10), ones = list.map(l => cut(l.one)), lo = Math.min(...ones), hi = Math.max(...ones);
    return list.map(l => ({ ...l, mark: list.length < 3 || lo === hi ? '' : cut(l.one) === lo ? 'fast' : cut(l.one) === hi ? 'slow' : '' }));
  }
  // 표에 붙여 넣으면 칸이 나뉘게 탭으로 나눈다
  const lapText = marks => ['구간\t구간 기록\t전체 기록', ...laps(marks).map(l => `${l.n}\t${lap(l.one)}\t${lap(l.all)}`)].join('\n');
  // 엑셀이 한글을 바로 읽게 앞에 BOM을 붙인다. 계산하기 쉽게 초로 적은 칸도 둔다
  const lapCsv = marks => '\ufeff' + ['구간,구간 기록,전체 기록,구간(초),전체(초)', ...laps(marks).map(l => `${l.n},${lap(l.one)},${lap(l.all)},${(Math.floor(l.one / 10) / 100).toFixed(2)},${(Math.floor(l.all / 10) / 100).toFixed(2)}`)].join('\r\n') + '\r\n';

  // 시험: 'HH:MM' 두 개를 오늘(자정을 넘기면 이튿날)의 시각으로 바꾼다
  const clock = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m && m[1] < 24 && m[2] < 60 ? m[1] * HOUR + m[2] * MIN : null; };
  function exam(from, to, now) {
    const a = clock(from), b = clock(to); if (a === null || b === null || a === b) return null; const at = (t, day) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + day); d.setHours(Math.floor(t / HOUR), t % HOUR / MIN); return +d; }, over = b < a ? 1 : 0;
    // 밤 11시에 시작해 새벽 1시에 끝나는 시험을 새벽에 열면 어제 시작한 시험이다
    const day = over && now < at(b, 0) ? -1 : 0, start = at(a, day), end = at(b, day + over); return { start, end, state: now < start ? 'before' : now < end ? 'on' : 'after' };
  }
  // 한국교육과정평가원이 낸 시간표. 2027학년도: 공고 제2026-91호(2026년 7월 1일). 2028학년도: 예시문항 안내(2025년 4월)의 부록 '시간표(안)'이고 확정 공고는 아직 없다
  const EXAMS = {
    2028: [['국어', '08:40', '10:00'], ['수학', '10:30', '12:10'], ['영어', '13:10', '14:20'], ['한국사', '14:50', '15:20'], ['사회·직업탐구', '15:35', '16:15'], ['과학탐구', '16:30', '17:10'], ['제2외국어·한문', '17:35', '18:05']],
    2027: [['국어', '08:40', '10:00'], ['수학', '10:30', '12:10'], ['영어', '13:10', '14:20'], ['한국사', '14:50', '15:20'], ['탐구 첫째', '15:35', '16:05'], ['탐구 둘째', '16:07', '16:37'], ['제2외국어·한문', '17:05', '17:45']]
  };
  const span = ([, a, b]) => clock(b) - clock(a);

  const api = { SEC, MIN, HOUR, DAY, MAX, EXAMS, two, typed, face, lap, say, read, ticks, plan, length, where, next, dayKey, week, laps, lapText, lapCsv, clock, exam, span };
  if (typeof module !== 'undefined') module.exports = api; else root.Timer = api;
})(globalThis);
