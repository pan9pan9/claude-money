// 날짜 계산기 화면. 셈은 date.js
const DateUI = (() => {
  const $ = id => document.getElementById(id), D = Dates, KEY = 'dday', n0 = v => v.toLocaleString('ko-KR');
  const today = () => { const t = new Date(); return D.day(t.getFullYear(), t.getMonth() + 1, t.getDate()); }, at = id => { const n = D.read($(id).value); return n !== null && $(id).checkValidity() ? n : null; }, short = n => { const p = D.parts(n); return `${p.m}월 ${p.d}일 (${D.DOW[p.w]})`; };
  const save = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };

  function app(ICON, { row, rows, main, warn, bad, safe }) {
    const now = today(), iso = D.iso, r = $('r'), peek = (a, b) => { $('peek').innerHTML = `<span>${a}</span><strong>${b}</strong>`; };
    let list = null; try { const o = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(o)) list = o.filter(e => e && typeof e.name === 'string' && ['to', 'from', 'year'].includes(e.kind) && (Number.isInteger(e.at) || e.moon && Number.isInteger(e.moon.m) && Number.isInteger(e.moon.d))).slice(0, 100); } catch (e) { }
    if (!list) { const feast = (name, m, d) => { const x = D.nextMoon(m, d, false, now); return x && { name, kind: 'year', moon: { m, d, leap: false } }; }; list = [feast('설날', 1, 1), feast('추석', 8, 15)].filter(Boolean); }
    const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { } };
    // 오늘에 맞춘 예시
    for (const [id, v] of [['from', now], ['to', now + 100], ['base', now], ['on', now], ['l-at', now], ['d-at', now + 30]]) $(id).value = iso(v);
    { const y = D.parts(now).y; $('lm-y').value = Math.min(D.Y1, D.solar(y, 8, 15) >= now ? y : y + 1); }
    const hash = location.hash.slice(1); if ([...$('mode').options].some(o => o.value === hash)) $('mode').value = hash;

    const gone = miss => miss.length ? warn(`${miss.length > 2 ? `${miss[0]}~${miss.at(-1)}` : miss.join(', ')}년은 공휴일 자료가 없어서 토·일요일만 뺐어요. 자료가 있는 해는 ${D.years()[0]}~${D.years().at(-1)}년이에요.`) : '';
    const spell = s => [s.y && s.y + '년', s.m && s.m + '개월', s.d && s.d + '일'].filter(Boolean).join(' ') || '0일';
    // 음력 고르는 칸 { y, m, d, leap }. 윤달 칸은 그해 그달에 윤달이 있을 때만 보인다
    function lunarOf(id) { const y = $(id + '-y') ? Number($(id + '-y').value) : 0, m = Number($(id + '-m').value), d = Number($(id + '-d').value), can = !y || D.leapOf(y) === m; $(id + '-leap-box').hidden = !can; return { y, m, d, leap: can && $(id + '-leap').checked }; }
    const wrong = l => !(l.y >= D.Y0 && l.y <= D.Y1) ? `해는 ${D.Y0}년부터 ${D.Y1}년까지 넣을 수 있어요.` : `${l.y}년 음력 ${l.leap ? '윤' : ''}${l.m}월은 ${D.month(l.y, l.m, l.leap)?.len}일까지예요. 날짜를 확인해 주세요.`;

    const MODE = {
      gap() {
        const a = at('from'), b = at('to'); if (a === null || b === null) return bad('두 날짜를 모두 넣어 주세요.'); const g = D.between(a, b, $('first').checked), days = n0(g.days) + '일';
        r.innerHTML = main(`${D.say(g.a)}부터 ${D.say(g.b)}까지`, days) + rows(row('영업일', `${n0(g.work)}일`) + row('토·일요일', `${n0(g.rest)}일`) + row('평일 공휴일', `${n0(g.off)}일`) + (g.weeks ? row('주로 세면', `${n0(g.weeks)}주${g.left ? ` ${g.left}일` : ''}`) : '') + (g.span.months ? row('달로 세면', spell(g.span) + (g.span.y && g.span.m ? ` (${g.span.months}개월)` : '')) : '')) + gone(g.miss)
          + (g.list.length ? `<details class="faq date-off"><summary>공휴일 ${g.list.length}개 보기</summary><dl class="rows">${g.list.map(h => row((D.parts(g.a).y !== D.parts(g.b).y ? `${D.parts(h.at).y}년 ` : '') + short(h.at), h.name)).join('')}</dl></details>` : '');
        peek('영업일 ' + n0(g.work) + '일', days);
      },
      add() {
        const a = at('base'), n = Number($('n').value), u = $('unit').value, s = Number($('dir').value); if (a === null) return bad('기준이 되는 날을 넣어 주세요.'); if ($('n').value === '' || !$('n').checkValidity()) return bad('0부터 20,000까지 넣어 주세요.'); if (u === 'year' && n > 1000 || u === 'month' && n > 12000) return bad('수가 너무 커요. 줄여서 넣어 주세요.');
        const w = u === 'work' ? D.addWork(a, n * s) : null, z = w ? w.at : u === 'day' ? a + n * s : u === 'week' ? a + n * 7 * s : D.addMonths(a, n * s * (u === 'year' ? 12 : 1)), l = D.lunar(z), name = { day: '일', week: '주', month: '개월', year: '년', work: '영업일' }[u], dir = s > 0 ? '뒤' : '앞', p = D.parts(z);
        const marks = [100, 200, 300, 500, 1000].map(k => row(k + '일째', D.say(a + k - 1))).join('');
        r.innerHTML = main(`${D.say(a)}에서 ${n0(n)}${name} ${dir}`, `${p.m}월 ${p.d}일<small>${D.DOW[p.w]}요일</small>`) + `<p class="diff">${p.y}년${D.off(z) ? ' · ' + D.off(z) : ''}${l ? ' · ' + D.moon(l) : ''}</p>` + rows(row('두 날짜 사이', n0(Math.abs(z - a)) + '일')) + (w ? gone(w.miss) : '') + `<h2 class="panel-title date-sub">기준일을 1일로 세면</h2><dl class="rows date-near">${marks}</dl>`;
        peek(`${n0(n)}${name} ${dir}`, `${p.m}월 ${p.d}일`);
      },
      dday() {
        const year = $('d-kind').value === 'year', moon = year && $('d-moon').checked; $('d-moon-box').hidden = !year; $('d-moon-set').hidden = !moon; $('d-sun').hidden = moon; lunarOf('dm');
        const on = today(), all = list.map((e, i) => ({ e, i, d: D.dday(e, on) })).filter(x => x.d).sort((a, b) => (a.d.n < 0) - (b.d.n < 0) || Math.abs(a.d.n) - Math.abs(b.d.n));
        r.innerHTML = `<h2 class="panel-title">내 디데이</h2>${all.length ? `<ul class="date-list">${all.map(({ e, i, d }) => `<li><div><strong>${safe(e.name)}</strong><span>${D.say(d.at)}</span>${e.moon ? `<span>${D.moon(e.moon)}</span>` : ''}${d.next ? `<span>${d.next.name}까지 ${n0(d.next.at - on)}일</span>` : ''}</div><b>${d.text}</b><button type="button" class="ds-button ds-button--ghost" data-del="${i}" aria-label="${safe(e.name)} 지우기" title="지우기">${ICON.close}</button></li>`).join('')}</ul><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="d-save">내 달력에 넣기 (.ics)</button><p class="hint">달력 앱에서 읽는 파일이에요. 구글 캘린더는 컴퓨터에서 설정의 가져오기로 넣어요. 해마다 오는 날은 10년 치가 들어가요.</p>` : '<p>아직 없어요. 이름과 날짜를 넣고 디데이 넣기를 눌러 주세요.</p>'}`;
        const top = all[0]; if (top) peek(safe(top.e.name), top.d.text);
      },
      age() {
        const moon = $('b-cal').value === 'moon'; $('b-sun').hidden = moon; $('b-moon').hidden = !moon; const l = lunarOf('bm'), b = moon ? D.solar(l.y, l.m, l.d, l.leap) : at('birth'), on = at('on'); if (b === null) return bad(moon ? wrong(l) : '태어난 날을 1912년 2월 18일부터 넣을 수 있어요.'); if (on === null) return bad('기준이 되는 날을 넣어 주세요.'); if (b > on) return bad('태어난 날이 기준일보다 뒤예요. 날짜를 확인해 주세요.');
        const a = D.age(b, on), n = a.next - on, m = a.lunar && D.nextMoon(a.lunar.m, a.lunar.d, a.lunar.leap, on);
        r.innerHTML = main(`${D.say(on)} 기준`, `만 ${a.full}세`) + `<p class="diff">${a.today ? '오늘이 생일이에요' : `다음 생일까지 ${n}일`}</p>` + rows((moon ? row('양력 생일', D.say(b)) : row('음력 생일', a.lunar ? D.moon(a.lunar) : '')) + (a.today ? '' : row('다음 양력 생일', D.say(a.next))) + (m ? row('다음 음력 생일', D.say(m.at)) : '') + row('띠', `${a.animal}띠 (${a.ganji}년)`) + row('태어난 지', `${n0(a.days)}일`) + row('개월 수', `${n0(a.months)}개월`) + row('연 나이', `${a.year}세`) + row('세는나이', `${a.old}세`)) + '<p class="hint">연 나이는 올해에서 태어난 해를 뺀 나이예요.</p>';
        peek(a.today ? '오늘이 생일' : `생일까지 ${n}일`, `만 ${a.full}세`);
      },
      lunar() {
        const sun = $('way').value === 'sun'; $('l-moon').hidden = sun; $('l-sun').hidden = !sun; let l = lunarOf('lm'), n;
        if (sun) { n = at('l-at'); if (n === null) return bad('양력 날짜를 1912년 2월 18일부터 2050년까지 넣어 주세요.'); l = D.lunar(n); if (!l) return bad('이 날짜는 음력 자료가 없어요.'); } else { n = D.solar(l.y, l.m, l.d, l.leap); if (n === null) return bad(wrong(l)); }
        const p = D.parts(n), y0 = Math.max(D.Y0, D.parts(now).y), next = []; for (let y = y0 - 1; y <= D.Y1 && next.length < 10; y++) { const x = D.yearly(y, l.m, l.d, l.leap); if (x && x.at >= now) next.push({ ...x, y }); } const some = next.some(x => x.short || x.plain);
        r.innerHTML = (sun ? main(D.say(n), `${l.leap ? '윤' : ''}${l.m}월 ${l.d}일`) + `<p class="diff">음력 ${l.y}년 (${D.ganji(l.y)}년, ${D.animal(l.y)}띠 해)</p>` : main(`${l.y}년 ${D.moon(l)}`, `${p.m}월 ${p.d}일<small>${D.DOW[p.w]}요일</small>`) + `<p class="diff">양력 ${p.y}년${D.off(n) ? ' · ' + D.off(n) : ''}</p>`)
          + (next.length ? `<h2 class="panel-title date-sub">해마다 ${D.moon(l)}은</h2><dl class="rows date-near">${next.map(x => row(`${D.parts(x.at).y}년`, `${short(x.at)}${x.short || x.plain ? ' *' : ''}`)).join('')}</dl>${some ? `<p class="hint">* ${next.some(x => x.plain) ? '윤달이 없는 해라 보통 달로 봤어요.' : '그달이 29일까지라 29일로 봤어요.'}</p>` : ''}<button type="button" class="ds-button ds-button--medium ds-button--secondary date-save" id="l-save">${next.length}년 치를 내 달력에 넣기 (.ics)</button><p class="hint">달력 앱에서 읽는 파일이에요. 구글 캘린더는 컴퓨터에서 설정의 가져오기로 넣어요.</p>` : '');
        MODE.next = next.map(x => ({ at: x.at, name: D.moon(l), note: '도구팡 날짜 계산기에서 만들었어요' })); peek(sun ? '음력' : '양력 ' + p.y + '년', sun ? `${l.leap ? '윤' : ''}${l.m}월 ${l.d}일` : `${p.m}월 ${p.d}일`);
      }
    };
    function run() { const m = $('mode').value; $('peek').textContent = ''; document.querySelectorAll('[data-mode]').forEach(e => { e.hidden = e.dataset.mode !== m; }); MODE[m](); }

    document.querySelectorAll('[data-today]').forEach(b => b.addEventListener('click', () => { $(b.dataset.today).value = iso(today()); run(); }));
    $('mode').addEventListener('change', () => { try { history.replaceState(null, '', '#' + $('mode').value); } catch (e) { } });
    $('d-add').addEventListener('click', () => {
      const kind = $('d-kind').value, moon = kind === 'year' && $('d-moon').checked, name = $('d-name').value.trim(), n = at('d-at'); if (!name) { $('d-name').focus(); return; } if (!moon && n === null) { $('d-at').focus(); return; }
      const l = lunarOf('dm'); list.push(moon ? { name, kind, moon: { m: l.m, d: l.d, leap: l.leap } } : { name, kind, at: n }); keep(); $('d-name').value = ''; run(); if (matchMedia('(max-width:767px)').matches) r.scrollIntoView({ block: 'nearest' });
    });
    $('d-name').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('d-add').click(); } });
    r.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
      if (b.dataset.del) { list.splice(Number(b.dataset.del), 1); keep(); run(); }
      else if (b.id === 'l-save') save('음력 생일.ics', D.ics(MODE.next, stamp));
      else if (b.id === 'd-save') { const on = today(), out = []; for (const x of list) { if (x.kind === 'year') { let from = on; for (let i = 0; i < 10; i++) { const d = D.dday(x, from); if (!d) break; out.push({ at: d.at, name: x.name, note: x.moon ? D.moon(x.moon) : '' }); from = d.at + 1; } } else { out.push({ at: x.at, name: x.name }); if (x.kind === 'from') { const d = D.dday(x, on); if (d.next) out.push({ at: d.next.at, name: `${x.name} ${d.next.name}` }); } } } save('디데이.ics', D.ics(out, stamp)); }
    });
    // 자정이 지나면 남은 날을 다시 센다
    addEventListener('visibilitychange', () => { if (!document.hidden && $('mode').value === 'dday') run(); });
    return run;
  }
  return { app };
})();
