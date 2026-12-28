// 나이 계산기 화면. 셈은 age.js와 date.js
const AgeUI = (() => {
  const $ = id => document.getElementById(id), D = Dates, n0 = v => v.toLocaleString('ko-KR'), dow = n => D.DOW[D.parts(n).w];
  const today = () => { const t = new Date(); return D.day(t.getFullYear(), t.getMonth() + 1, t.getDate()); }, small = t => ` <small>${t}</small>`;

  function app({ row, rows, bad }) {
    const r = $('r'), num = id => { const v = $(id).value.replace(/\D/g, ''); return v ? Number(v) : null; };
    const born = k => { let y = num(k + '-y'); if (y !== null && y < 100 && $(k + '-y').value.length === 2) y += y > 50 ? 1900 : 2000; return { y, m: num(k + '-m'), d: num(k + '-d') }; };
    $('on').value = D.iso(today());

    // 칸 셋을 이어서 쓴다: 다 채우면 다음 칸으로, 빈칸에서 지우면 앞 칸으로
    for (const k of ['a', 'b']) {
      const box = ['y', 'm', 'd'].map(p => $(k + '-' + p));
      box.forEach((e, i) => {
        e.addEventListener('focus', () => e.select());
        e.addEventListener('input', ev => { const v = e.value.replace(/\D/g, '').slice(0, i ? 2 : 4); if (v !== e.value) e.value = v; if (ev.inputType?.startsWith('delete') || e !== document.activeElement) return; if (i < 2 && (i ? v.length === 2 || v > 1 : v.length === 4)) box[i + 1].focus(); });
        e.addEventListener('keydown', ev => { if (ev.key === 'Backspace' && !e.value && i) { ev.preventDefault(); box[i - 1].focus(); } });
        e.addEventListener('paste', ev => { const p = Age.paste(ev.clipboardData.getData('text')); if (!p || i && !p.m) return; ev.preventDefault(); [p.y, p.m, p.d].forEach((v, j) => { box[j].value = v ?? ''; }); e.dispatchEvent(new Event('input', { bubbles: true })); });
      });
      box[0].addEventListener('change', () => { const { y } = born(k); if (y && String(y) !== box[0].value) box[0].value = y; });
    }

    function gap(me) {
      const say = $('gap'), o = born('b'), b = o.y ? Age.read(o) : null; if (!b) { say.textContent = ''; return; } if (b.stop) { say.textContent = b.stop; return; }
      const g = Age.gap(me, b), who = g.older === 0 ? '내가 먼저 태어났어요' : g.older === 1 ? '상대가 먼저 태어났어요' : '', s = g.span;
      say.innerHTML = g.exact && g.days ? `<strong>${[s.y && s.y + '년', s.m && s.m + '개월', s.d && s.d + '일'].filter(Boolean).join(' ')} 차이</strong><span>${who}. ${n0(g.days)}일, 해로 세면 ${g.year}살 차이예요.</span>` : g.exact ? '<strong>같은 날 태어났어요</strong>' : g.year ? `<strong>${g.year}살 차이</strong><span>${who}. 생일까지 넣으면 며칠 차이인지도 나와요.</span>` : '<strong>동갑이에요</strong>';
    }
    // 답 아래의 '다가오는 날'
    const coming = a => {
      const list = a.next.filter(e => e.id !== 'sul' || !a.drink); if (!list.length) return ''; const line = list.map(e => row(e.name + (e.age ? small(`만 ${e.age}세`) : ''), e.say)), more = line.slice(4);
      return `<h2 class="panel-title age-sub">다가오는 날</h2>${rows(line.slice(0, 4).join(''))}${more.length ? `<details class="faq"><summary>그 뒤 ${more.length}개 더 보기</summary>${rows(more.join(''))}</details>` : ''}`;
    };
    function run() {
      const moon = $('moon').checked, me = born('a'), whole = !!(me.y && me.m && me.d), can = moon && me.y >= Age.Y0 && me.y <= Age.Y1 && D.leapOf(me.y) === me.m; $('moon-box').hidden = !whole; $('leap-box').hidden = !whole || !can;
      const b = Age.read({ ...me, moon: moon && whole, leap: can && $('leap').checked }), on = D.read($('on').value), q = on === null ? null : D.parts(on); $('peek').textContent = '';
      document.querySelectorAll('[data-on]').forEach(e => e.setAttribute('aria-pressed', $('on').value === (e.dataset.on || D.iso(today())))); $('half').textContent = b.half ? '태어난 날까지 넣으면 딱 맞는 나이가 나와요.' : '';
      if (b.stop) { $('gap').textContent = ''; mark(null); return bad(b.stop); } gap(b); mark(b.y); if (on === null || q.y < Age.Y0 || q.y > 2150) return bad('기준이 되는 날을 넣어 주세요.');
      const a = Age.look(b.y, b.birth, on); if (a.early) return bad(`${q.y}년 ${q.m}월 ${q.d}일에는 아직 태어나기 전이에요. 기준일을 뒤로 옮겨 보세요.`);
      const full = b.birth !== null, z = a.animal, when = `${q.y}년 ${q.m}월 ${q.d}일 기준`; a.drink = a.n > 14 && a.n < 23;
      // 생일을 모르면 답이 둘이다. 한 해의 마지막 날이거나 올해 태어났으면 하나로 정해진다
      const one = full || a.sure || !a.n, baby = full && a.full < 1, age = baby ? a.months ? `${a.months}개월` : `${n0(a.days)}일` : `만 ${full ? a.full : a.after}세`;
      const under = !full ? '' : a.today ? '오늘이 생일이에요' : `${baby ? '만 0세 · 돌' : '다음 생일'}까지 ${n0(a.turn - on)}일 · ${Age.ymd(a.turn)} (${dow(a.turn)})`;
      const top = one ? `<p class="result-label">${full ? Age.ymd(b.birth) : b.y + '년'}생, ${when}</p><p class="result-value">${age}</p>${under ? `<p class="diff">${under}</p>` : ''}`
        : `<p class="result-label">${b.y}년생, ${when}</p><div class="age-two"><div><p class="result-value">만 ${a.after}세</p><p>생일이 지났으면</p></div><div><p class="result-value">만 ${a.before}세</p><p>아직 안 지났으면</p></div></div>`;
      const text = `${full ? Age.ymd(b.birth) : b.y + '년'}생은 ${when} ${one ? (baby ? '만 0세 ' : '') + age : `만 ${a.after}세(생일 전이면 만 ${a.before}세)`}, 세는나이 ${a.old}세`;
      const sul = D.day(b.y + 19, 1, 1), hint = z.late ? `${b.y}년은 ${z.now}띠 해지만 설날(${Age.md(z.seol)}) 전에 태어나서 ${z.before}띠예요.` : full ? '' : `${Age.md(z.seol)} 설날 전에 태어났으면 ${z.before}띠예요.`;
      r.innerHTML = top + rows(row('세는나이' + small('한국 나이'), `${a.old}세`) + row('연 나이' + small('해만 뺀 나이'), `${a.year}세`) + row('띠', z.name + '띠') + (a.school ? row('학년', a.school.name + (a.school.next ? (a.school.name ? small(a.school.next) : a.school.next) : '')) : '') + (a.drink ? row('술·담배', on >= sul ? `살 수 있어요${small(`${b.y + 19}년부터`)}` : `${b.y + 19}년 1월 1일부터`) : '') + (full ? row('태어난 지', `${n0(a.days)}일`) : ''))
        + (hint ? `<p class="hint">${hint}</p>` : '') + coming(a)
        + (full ? `<details class="faq"><summary>음력 생일, 개월 수, 태어난 요일</summary>${rows((moon ? row('양력 생일', Age.ymd(b.birth)) : a.lunar ? row('음력 생일', D.moon(a.lunar).replace('음력 ', '')) : '') + (a.lunar ? next(a, on) : '') + row('태어난 요일', dow(b.birth) + '요일') + row('개월 수', n0(a.months) + '개월') + row('태어난 해', z.ganji + '년'))}</details>` : '')
        + '<button type="button" class="ds-button ds-button--small ds-button--secondary age-copy">복사</button>';
      copyBtn(r.querySelector('.age-copy'), text); $('peek').innerHTML = one ? `<span>${b.y}년생</span><strong>${age}</strong>` : `<span>생일이 지났으면</span><strong>만 ${a.after}세</strong>`;
    }
    const next = (a, on) => { const x = D.nextMoon(a.lunar.m, a.lunar.d, a.lunar.leap, on); return x ? row('다음 음력 생일', Age.ymd(x.at)) : ''; };

    // 나이표: 연대를 고르면 그 연대만 보이고, 내가 넣은 해는 진하게
    const age = $('age-table'), ten = v => { document.querySelectorAll('[data-ten]').forEach(e => e.setAttribute('aria-pressed', e.dataset.ten === String(v))); age.querySelectorAll('tbody tr').forEach(e => { e.hidden = Math.floor(e.dataset.y / 10) * 10 !== v; }); };
    let shown = null; function mark(y) { age.querySelectorAll('tr.is-on').forEach(e => e.classList.remove('is-on')); const e = y && age.querySelector(`[data-y="${y}"]`); if (!e) return; e.classList.add('is-on'); const v = Math.floor(y / 10) * 10; if (v !== shown) { shown = v; ten(v); } }
    document.querySelectorAll('[data-ten]').forEach(b => b.addEventListener('click', () => ten(Number(b.dataset.ten))));
    document.querySelectorAll('[data-born]').forEach(b => b.addEventListener('click', () => { $('a-y').value = b.dataset.born; $('a-m').value = $('a-d').value = ''; $('on').value = document.querySelector('[data-table]').dataset.table + '-01-01'; run(); document.querySelector('.age-tool').scrollIntoView({ block: 'start' }); }));
    document.querySelectorAll('[data-on]').forEach(b => b.addEventListener('click', () => { $('on').value = b.dataset.on || D.iso(today()); run(); }));
    return run;
  }
  return { app };
})();
