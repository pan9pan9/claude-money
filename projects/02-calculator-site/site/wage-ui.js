// 주휴수당 계산기 화면. 셈은 wage.js, 떼는 돈은 salary.js와 calc.js. $, won, row, rows, main, warn, bad, num, tidy, copyBtn은 build.js의 공통 스크립트에 있다
const WageUI = (() => {
  const W = Wage, KEY = 'toolpang-wage', DAY = '월화수목금토일', now = new Date(), clamp = n => Math.min(2027 * 12 + 11, Math.max(2026 * 12, n));
  const first = () => ({ on: [1, 1, 1, 1, 1, 0, 0], each: Array.from({ length: 7 }, () => null), marks: {} });
  let s = first(), at = clamp(now.getFullYear() * 12 + now.getMonth()); // at: 달력에서 보는 달(연 × 12 + 월 - 1)
  const year = () => $('md').value === 'cal' ? Math.floor(at / 12) : Number($('y').value);
  const time = i => $('vary').checked && s.each[i] || [$('from').value, $('to').value, $('rest').value];
  const plan = () => s.on.map((on, i) => { if (!on) return null; const [a, b, r] = time(i); return W.day(a, b, Number(r)) || 'bad'; });

  // 저장: 이 기기에만. 시급과 근무시간, 고른 것, 달력 표시
  const KEEP = ['md', 'w', 'h', 'from', 'to', 'rest', 'cut'], ON = ['vary', 'big', 'inc', 'train'];
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ ...s, v: Object.fromEntries(KEEP.map(k => [k, $(k).value])), c: ON.filter(k => $(k).checked) })); } catch (e) { /* 저장을 막아 둔 브라우저 */ } }
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !Array.isArray(o.on) || o.on.length !== 7) return;
      s = { on: o.on.map(x => x ? 1 : 0), each: s.each.map((_, i) => Array.isArray(o.each?.[i]) && o.each[i].length === 3 ? o.each[i].map(String) : null), marks: Object.fromEntries(Object.entries(o.marks || {}).filter(([k, v]) => /^\d{4}-\d\d-\d\d$/.test(k) && ['off', 'shut', 'add'].includes(v))) };
      KEEP.forEach(k => { const v = o.v?.[k], e = $(k); if (typeof v !== 'string') return; const was = e.value; e.value = v; if (e.tagName === 'SELECT' && !e.value) e.value = was; });
      ON.forEach(k => { $(k).checked = (o.c || []).includes(k); });
    } catch (e) { /* 깨진 값은 버린다 */ }
  }

  function drawDays() {
    document.querySelectorAll('[data-day]').forEach(b => b.setAttribute('aria-pressed', !!s.on[b.dataset.day]));
    $('same').hidden = $('vary').checked; $('each').hidden = !$('vary').checked;
    document.querySelectorAll('#each li').forEach((li, i) => { li.hidden = !s.on[i]; const t = time(i); li.querySelectorAll('[data-t]').forEach((e, k) => { if (e !== document.activeElement && e.value !== t[k]) e.value = t[k]; }); });
  }
  const NOTE = { on: '일함', off: '결근', shut: '가게 휴무', add: '더 나옴', '': '쉬는 날' };
  function drawMonth(m) {
    const y = Math.floor(at / 12), mon = at % 12 + 1; $('cal-name').textContent = `${y}년 ${mon}월`; $('cal-prev').disabled = at === clamp(0); $('cal-next').disabled = at === clamp(1e6);
    const box = $('cal'), had = document.activeElement?.dataset?.at; box.textContent = '';
    m.cells.forEach((c, i) => {
      const date = W.key(y, mon, c.d), d = Number(date.slice(8)), b = document.createElement('button'), big = document.createElement('b'), small = document.createElement('small'); b.type = 'button'; b.dataset.at = date; b.dataset.state = c.state; b.dataset.plan = c.plan ? 1 : '';
      b.className = 'wage-cell' + (c.inside ? '' : ' is-out'); big.textContent = d; const h = c.work ? Math.round(c.work / 6) / 10 : 0, pay = c.holiday === 'paid' ? '주휴' : c.holiday === 'lost' ? '주휴 없음' : '';
      small.textContent = c.state === 'off' ? '결근' : c.state === 'shut' ? '휴무' : c.state === 'add' ? '+' + h : h || ''; b.append(big, small);
      if (pay) { const p = document.createElement('small'); p.className = 'wage-pay' + (c.holiday === 'lost' ? ' is-lost' : ''); p.textContent = c.holiday === 'lost' ? '없음' : pay; b.append(p); }
      b.setAttribute('aria-label', `${Number(date.slice(5, 7))}월 ${d}일 ${DAY[i % 7]}요일, ${NOTE[c.state]}${c.work ? ' ' + W.say(c.work) : ''}${pay ? ', ' + pay : ''}`); box.append(b);
    });
    if (had) box.querySelector(`[data-at="${had}"]`)?.focus({ preventScroll: true });
  }
  const turn = b => { const k = b.dataset.at, was = b.dataset.state, next = b.dataset.plan ? { on: 'off', off: 'shut', shut: '' }[was] : was ? '' : 'add'; if (next) s.marks[k] = next; else delete s.marks[k]; run(); };

  // 떼는 돈. 4대보험은 salary.js, 3.3%(2027년 2.2%)는 calc.js
  function cuts(gross, y) {
    const how = $('cut').value; if (how === 'none' || !gross) return null;
    if (how === 'free') { const t = Calc.withholding(gross, y >= 2027 ? 2 : 3); return { total: t.total, list: [['소득세', t.income], ['지방소득세', t.local]] }; }
    const p = Salary.pay({ month: gross, free: 0, year: y }); if (how === 'job') return { total: p.job, list: [['고용보험 0.9%', p.job]] };
    return { total: p.total, list: [['국민연금', p.pension], ['건강보험', p.health], ['장기요양보험', p.care], ['고용보험 0.9%', p.job], ['소득세', p.income], ['지방소득세', p.local]] };
  }

  let text = '';
  function run() {
    const md = $('md').value, y = year(), min = Calc.MIN_WAGE[y]; document.querySelectorAll('[data-md]').forEach(e => { e.hidden = !e.dataset.md.split(' ').includes(md); });
    document.querySelectorAll('[data-min]').forEach(b => { const v = Calc.MIN_WAGE[b.dataset.min]; b.dataset.value = v; }); $('free-name').textContent = y >= 2027 ? '프리랜서 2.2%' : '프리랜서 3.3%'; drawDays(); $('peek').textContent = ''; save();
    const typed = num('w'), days = plan(); if (md === 'cal') drawMonth(W.month(y, at % 12 + 1, days.map(d => d === 'bad' ? null : d), s.marks, typed || 0));
    if (typed === null) return bad('시급을 1원 이상으로 넣어 주세요.');
    let w; if (md === 'hour') { const h = num('h'); if (h === null) return bad('일주일에 일하는 시간을 1~60시간 사이로 넣어 주세요.'); w = W.hours(h); }
    else { if (!s.on.some(Boolean)) return bad('일하는 요일을 눌러 주세요.'); const wrong = days.indexOf('bad'); if (wrong >= 0) return bad(($('vary').checked ? DAY[wrong] + '요일의 ' : '') + '시작과 끝 시간, 쉬는 시간을 확인해 주세요.'); w = W.week(days); }
    const inc = $('inc').checked, wage = inc ? W.bare(typed, w) : typed, big = $('big').checked, p = W.pay(wage, w, big), least = $('train').checked ? Math.round(min * .9) : min, tell = [];
    const m = md === 'cal' ? W.month(y, at % 12 + 1, days, s.marks, wage, big) : null, gross = m ? m.total : p.month, cut = cuts(gross, y), name = m ? `${at % 12 + 1}월 ` : '한 달 ';
    if (m) drawMonth(m);
    let list, sub; if (m) {
      sub = `${m.cells.filter(c => c.inside && c.work).length}일, 모두 ${W.say(m.work)} 일해요`;
      list = [['일한 돈', won(m.base)], [`주휴수당 ${m.weeks}번`, won(m.holiday)], ...(m.extra ? [['연장·야간 가산', won(m.extra)]] : [])];
      if (m.lost) tell.push(`결근한 주가 있어서 주휴수당 ${m.lost}번, ${won(m.lost * p.holiday)}이 빠졌어요.`);
    } else {
      sub = w.holiday ? `이 가운데 주휴수당이 약 <strong>${won(Math.round(p.monthHoliday / 100) * 100)}</strong>이에요` : '주휴수당이 없는 근무시간이에요';
      list = [['일주일 근무시간', W.say(w.work)], ['일한 만큼 받는 주급', won(p.base)], ['주휴수당 (일주일)', won(p.holiday)], ...(p.extra ? [['연장·야간 가산 (일주일)', won(p.extra)]] : []), ['주급 합계', won(p.week)], ...(inc && w.holiday ? [['주휴수당을 뺀 시급', won(Math.round(wage))]] : w.holiday || p.extra ? [['주휴수당까지 더한 시급', won(p.real)]] : [])];
    }
    if (cut) list.push([name + '세전 월급', won(gross)], ['떼는 돈', won(cut.total)]);
    if (!w.holiday) { const need = W.LEAST - w.set; tell.push(`일주일 ${W.say(w.set)}이라 주휴수당이 없어요. ${W.say(need)} 더 일하기로 하면 일주일에 ${won(Math.round(wage * 3))}이 더 생겨요.`); }
    if (Math.round(wage) < least) tell.push(`${inc && w.holiday ? '주휴수당을 뺀 시급 ' + won(Math.round(wage)) + '이' : '이 시급은'} ${y}년 ${$('train').checked ? '수습 ' : ''}최저시급 ${won(least)}보다 ${won(least - Math.round(wage))} 적어요.`);
    const more = big ? 0 : m ? W.month(y, at % 12 + 1, days, s.marks, wage, true).extra : W.pay(wage, w, true).extra;
    if (more) tell.push(`직원이 늘 5명 이상인 곳이면 연장·야간 가산으로 ${m ? '이번 달에' : '일주일에'} ${won(more)}을 더 받아요. '더 고르기'에서 켤 수 있어요.`);
    if (big && w.over > 720) tell.push('연장근로는 일주일에 12시간까지만 할 수 있어요.');
    if ($('cut').value === 'four' && w.set < W.LEAST) tell.push('한 달에 60시간보다 적게 일하면 보통 국민연금과 건강보험은 떼지 않아요.');
    const label = name + (cut ? '받는 돈' : '월급 (세전)'), net = gross - (cut?.total || 0), open = $('r').querySelector('details')?.open; $('peek').innerHTML = `${label} <strong>${won(net)}</strong>`;
    $('r').innerHTML = main(label, won(net)) + `<p class="diff">${sub}</p>` + rows(list.map(([a, b]) => row(a, b)).join('')) + (cut && cut.list.length > 1 ? `<details class="faq"${open ? ' open' : ''}><summary>떼는 돈 자세히${WageUI.DOWN}</summary>${rows(cut.list.map(([a, b]) => row(a, won(b))).join(''))}</details>` : '') + tell.map(warn).join('') + '<button type="button" class="ds-button ds-button--medium ds-button--secondary keep" id="copy">계산 내용 복사</button>';
    text = [`[${name.trim()} 알바 급여 계산]`, `시급 ${won(typed)}${inc ? ' (주휴수당 포함)' : ''}, 일주일 ${W.say(w.work)}`, ...list.map(([a, b]) => `${a}: ${b}`), `${label}: ${won(net)}`].join('\n');
    $('copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(text); b.textContent = '복사됨'; } catch (x) { b.textContent = '복사 실패'; } setTimeout(() => { b.textContent = '계산 내용 복사'; }, 1500); });
  }

  function start() {
    load(); const go = () => { tidy(); run(); };
    // 해가 바뀌면 최저시급을 그대로 쓰던 칸만 새 최저시급으로 바꾼다
    const swap = was => { const w = num('w'), y = year(); if (y !== was && w === Calc.MIN_WAGE[was]) $('w').value = Calc.MIN_WAGE[y]; };
    let shown = year(); const follow = () => { swap(shown); shown = year(); }; follow();
    ['y', 'md'].forEach(k => $(k).addEventListener('input', follow));
    document.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { const i = b.dataset.day; s.on[i] = s.on[i] ? 0 : 1; go(); }));
    $('vary').addEventListener('input', () => { if ($('vary').checked) s.each = s.each.map(t => t || [$('from').value, $('to').value, $('rest').value]); });
    document.querySelectorAll('#each li').forEach((li, i) => li.querySelectorAll('[data-t]').forEach(e => e.addEventListener('input', () => { s.each[i] = [...li.querySelectorAll('[data-t]')].map(x => x.value); })));
    $('cal').addEventListener('click', e => { const b = e.target.closest('[data-at]'); if (b) turn(b); });
    [['cal-prev', -1], ['cal-next', 1]].forEach(([k, d]) => $(k).addEventListener('click', () => { at = clamp(at + d); follow(); go(); }));
    $('fresh').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch (e) { /* 저장을 막아 둔 브라우저 */ } const md = $('md').value; document.querySelector('form').reset(); $('md').value = md; s = first(); shown = Number($('y').value); $('w').value = Calc.MIN_WAGE[year()]; shown = year(); go(); });
  }
  return { start, run };
})();
