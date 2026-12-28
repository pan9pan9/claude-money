// 세계 시간 화면. 셈은 world.js. 고른 때(S.at)는 하나뿐이고, 도시 줄과 띠와 답이 모두 그때를 보여 준다. 비어 있으면(null) 지금이다
const WorldUI = (() => {
  const $ = id => document.getElementById(id), W = World, C = W.CITIES, KEY = 'world-clock', MAX = 12, FIRST = ['seoul', 'newyork', 'losangeles', 'london', 'sydney', 'hanoi'], OFTEN = ['paris', 'tokyo', 'beijing', 'singapore', 'bangkok', 'dubai', 'vancouver', 'toronto', 'chicago', 'berlin', 'honolulu', 'manila'];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  function start(ICON) {
    const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) { const ok = [...new Set(v)].filter(i => typeof i === 'string' && C[i]).slice(0, MAX); if (ok.length) return ok; } } catch (e) {} return [...FIRST]; };
    let ids = load(), guest = false, edit = false, S = {}, shown = '', drawn = '', range = null, minute = 0;
    const save = () => { if (!guest) try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {} };
    const home = () => C[ids[0]], now = () => Date.now(), T = () => S.at ?? now();
    const clear = () => { S = { at: null, from: null, to: null, asked: null, notes: [], ask: false }; };
    const wallOf = (p, t) => { const l = W.local(p, t); return { y: l.y, m: l.m, d: l.d, h: l.h, i: l.i }; }, wallTo = (p, a) => W.instant(p, a.y, a.m, a.d, a.h, a.i).t;
    const button = (text, act, cls = 'secondary') => { const b = el('button', `ds-button ds-button--small ds-button--${cls}`, text); b.type = 'button'; b.addEventListener('click', act); return b; };
    const icon = (n, text, act) => { const b = button('', act, 'secondary'); b.innerHTML = ICON[n]; b.setAttribute('aria-label', text); b.title = text; return b; };
    const day = (p, base, live) => { const n = p.day - base.day, w = live ? { '-1': '어제', 0: '오늘', 1: '내일' } : { '-1': '전날', 0: '같은 날', 1: '다음 날' }; return `${w[n] || ''} ${W.date(p)}`.trim(); };
    const year = p => p.y === W.local(home(), now()).y ? '' : `${p.y}년 `;
    const from = () => S.from || home(), goal = () => S.to || (from().id !== home().id ? home() : C[ids[1]] || C[ids[0] === 'seoul' ? 'newyork' : 'seoul']);

    // 답: '뉴욕 12월 30일 오후 3시'를 물었을 때만 맨 위에 크게
    function answer() {
      const box = $('wc-ans'); box.hidden = !S.ask; if (!S.ask) { box.replaceChildren(); $('wc-notes').replaceChildren(); return; }
      const t = T(), live = S.at === null, a = from(), b = goal(), p = live ? a : b, base = live ? (S.to || home()) : a, l = W.local(p, t), o = W.local(base, t);
      const big = el('p', 'result-value wc-big', W.clock(l.h, l.i)), sub = el('p', 'wc-sub'); sub.append(el('strong', '', live ? W.date(l) : `${W.label(p)} ${day(l, o, false)}`), el('span', '', p.id === base.id ? '' : W.at(p, t) === W.at(base, t) ? `${W.josa(W.label(base), '과', '와')} 시차가 없어요` : `${W.label(base)}보다 ${W.gap(p, base, t)}`));
      box.replaceChildren(el('p', 'result-label', live ? `지금 ${W.label(p)}` : `${W.label(a)} ${year(o)}${W.date(o)} ${W.clock(o.h, o.i)}`), big, sub);
    }
    // 어떻게 알아들었는지와 헷갈리기 쉬운 것. 누르면 바로 바뀐다
    function notes() {
      const box = $('wc-notes'); box.replaceChildren(); if (!S.ask) return; const a = from(), t = T(), w = S.asked || wallOf(a, t), put = (text, ...acts) => { const d = el('div', 'ds-banner'); d.append(el('p', 'ds-banner__message', text)); if (acts.length) { const r = el('div', 'wc-fix'); r.append(...acts); d.append(r); } box.append(d); };
      const move = asked => { S.asked = asked; S.at = wallTo(from(), asked); S.notes = S.notes.filter(n => n.kind === 'wide'); show(); }, turn = id => { S.from = W.place(id); if (S.to && S.to.id === id) S.to = null; S.notes = S.notes.filter(n => n.kind !== 'wide'); if (S.asked) S.at = wallTo(S.from, S.asked); show(); };
      const shift = (d, h) => { const x = new Date(Date.UTC(w.y, w.m - 1, w.d + d, w.h + h, w.i)); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), h: x.getUTCHours(), i: x.getUTCMinutes() }; };
      for (const n of S.notes) {
        if (n.kind === 'half') { const o = shift(0, n.other); put(`오전·오후가 없어서 ${W.hour(w.h, w.i, '으로', '로')} 봤어요.`, button(`${W.hour(o.h, o.i, '으로', '로')} 바꾸기`, () => move(o))); }
        if (n.kind === 'wide') put(`${n.land}에는 시간대가 여럿이에요. ${W.label(a)} 시각으로 셈했어요.`, ...n.list.filter(i => i !== a.id).map(i => button(C[i].name, () => { const keep = S.notes.find(x => x.kind === 'wide'); turn(i); S.notes.push(keep); show(); })));
        if (n.kind === 'midnight') { const o = shift(1, 0); put(`자정은 ${w.d}일이 시작하는 0시로 봤어요.`, button(`${o.d}일 0시로 바꾸기`, () => move(o))); }
        if (n.kind === 'night') { const o = shift(-1, 0); put(`밤 12시는 ${o.d}일이 끝나고 ${w.d}일이 되는 때로 봤어요.`, button(`${o.d}일 0시로 바꾸기`, () => move(o))); }
      }
      for (const n of W.warn(a, t, S.asked)) {
        const c = C[n.city]; if (n.kind === 'dst') put(`${w.m}월 ${w.d}일의 ${W.josa(c.name, '은', '는')} 서머타임${n.summer ? '이라' : '이 아니라서'} ${a.label}가 아니라 ${n.twin}예요. ${c.name} 시각으로 약속했다면 바꾸세요.`, button(`${c.name} 시각으로`, () => turn(n.city)));
        if (n.kind === 'also') put(`${a.label}는 ${W.josa(a.name, '으로', '로')} 봤어요. ${n.say}도 ${a.label}라고 써요.`, button(`${n.say}으로`, () => turn(n.city)));
        if (n.kind === 'gap') { const l = W.local(a, t); put(`그날은 서머타임이 시작돼서 ${W.hour(w.h, w.i, '이', '가')} 없어요. ${W.hour(l.h, l.i, '으로', '로')} 셈했어요.`); }
        if (n.kind === 'twice') { const i = n.list.indexOf(t), o = n.list[i ? 0 : 1], g = W.local(goal(), o); put(`그날은 서머타임이 끝나서 ${W.hour(w.h, w.i, '이', '가')} 두 번 있어요. ${i ? '나중' : '먼저'} 오는 때로 셈했어요.`, button(`${i ? '먼저' : '나중'} 오는 때로 (${W.label(goal())} ${W.clock(g.h, g.i)})`, () => { S.at = o; show(); })); }
      }
    }

    // 도시 줄. 도시가 바뀔 때만 새로 만들고, 시각은 글자만 바꾼다
    function rows() {
      const key = ids.join() + edit; if (key === shown) return; shown = key; drawn = '';
      $('wc-list').replaceChildren(...ids.map((id, i) => {
        const c = C[id], li = el('li'), top = el('div', 'wc-top'), name = el('div', 'wc-name'), when = el('div', 'wc-when'), sky = el('span', 'wc-sky'), band = el('div', 'wc-band'), line = el('i', 'wc-line'); li.dataset.id = id; sky.setAttribute('role', 'img');
        name.append(el('strong', '', c.name), el('span')); when.append(el('strong'), el('span')); top.append(sky, name, when); band.append(el('div', 'wc-fill'), line); li.append(top, band);
        if (!i) { band.setAttribute('role', 'slider'); band.tabIndex = 0; band.setAttribute('aria-label', `${c.name} 시각 옮기기`); band.setAttribute('aria-valuemin', 0); const s = el('div', 'wc-scale'); s.setAttribute('aria-hidden', 'true'); s.append(...[0, 6, 12, 18, 24].map(x => el('span', '', x + '시'))); li.append(s); li.className = 'is-home'; }
        if (edit) { const r = el('div', 'wc-acts'); const go = (to, n) => { ids.splice(i, 1); if (to !== null) ids.splice(to, 0, id); changed(); const b = to === null ? null : $('wc-list').children[to]?.querySelectorAll('.wc-acts button')[n]; if (b && !b.disabled) b.focus(); }; const up = icon('up', `${c.name} 위로`, () => go(i - 1, 0)), down = icon('down', `${c.name} 아래로`, () => go(i + 1, 1)), out = icon('close', `${c.name} 빼기`, () => go(null)); up.disabled = !i; down.disabled = i === ids.length - 1; out.disabled = ids.length < 2; r.append(up, down, out); if (i) r.append(button('기준으로', () => go(0, 0))); li.append(r); }
        return li;
      }));
      $('wc-edit').querySelector('[data-t]').textContent = edit ? '다 고쳤어요' : '순서·빼기'; $('wc-edit').setAttribute('aria-pressed', edit); $('wc-hint').hidden = !edit; $('wc-guest').hidden = !guest; $('wc-find').disabled = ids.length >= MAX; $('wc-find').placeholder = ids.length >= MAX ? `${MAX}곳까지 넣을 수 있어요` : '도시나 나라 이름';
    }
    function bands() {
      range = W.frame(home(), T()); const key = shown + range.a; if (key === drawn) return; drawn = key;
      [...$('wc-list').children].forEach((li, i) => { const b = W.band(C[ids[i]], range), box = li.querySelector('.wc-fill'); box.replaceChildren(...b.runs.map(([x, y, v]) => { const e = el('i', 'is-' + v); e.style.width = (y - x) * 100 + '%'; return e; }), ...b.nights.map(x => { const e = el('b'); e.style.left = x * 100 + '%'; return e; })); });
      const w = wallOf(home(), range.a); [...$('wc-list').querySelectorAll('.wc-scale span')].forEach((e, i) => { if (i % 4) e.style.left = (wallTo(home(), { ...w, h: i * 6, i: 0 }) - range.a) / (range.b - range.a) * 100 + '%'; });
      meet(); changes();
    }
    function times() {
      const t = T(), live = S.at === null, base = W.local(home(), t), at = (t - range.a) / (range.b - range.a);
      [...$('wc-list').children].forEach((li, i) => {
        const c = C[ids[i]], l = W.local(c, t), [land, sub] = [li.querySelector('.wc-name span'), li.querySelector('.wc-when span')], sun = l.h >= 6 && l.h < 18, sky = li.querySelector('.wc-sky');
        const big = li.querySelector('.wc-when strong'); big.textContent = W.clock(l.h, l.i); if (!i && live) big.append(el('small', '', ':' + W.two(l.s))); if (sky.dataset.v !== String(sun)) { sky.dataset.v = sun; sky.innerHTML = ICON[sun ? 'sun' : 'moon']; sky.setAttribute('aria-label', sun ? '낮' : '밤'); }
        land.textContent = i ? W.gap(c, home(), t) : c.land; sub.textContent = i ? day(l, base, live) : W.date(l); li.querySelector('.wc-line').style.left = at * 100 + '%';
        li.classList.toggle('is-asked', S.ask && (c.id === from().id || c.id === goal().id) && i > 0);
      });
      const s = $('wc-list').querySelector('[role=slider]'); s.setAttribute('aria-valuemax', Math.round((range.b - range.a) / W.SLOT) - 1); s.setAttribute('aria-valuenow', Math.floor((t - range.a) / W.SLOT)); s.setAttribute('aria-valuetext', `${W.date(base)} ${W.clock(base.h, base.i)}`);
      $('wc-date').textContent = (live ? '지금, ' : '') + year(base) + W.date(base); $('wc-now').hidden = live;
      $('wc-copy').className = $('wc-copy').className.replace(/ds-button--(primary|secondary)/, live ? 'ds-button--secondary' : 'ds-button--primary');
      const off = live ? [] : ids.map(i => [C[i], W.local(C[i], t).w]).filter(([, w]) => w === 0 || w === 6), n = off.length; $('wc-week').textContent = n && n < ids.length ? `이때 주말인 곳: ${off.map(([c, w]) => `${c.name}(${W.DOW[w]})`).join(', ')}` : '';
    }
    // 모두 되는 때. 누르면 그때로 옮긴다
    function meet() {
      const box = $('wc-meet'); box.replaceChildren(); if (ids.length < 2) return; const list = ids.map(i => C[i]), say = t => { if (t === range.b) return '자정'; const l = W.local(home(), t); return W.clock(l.h, l.i); };
      const line = (name, spans) => { const d = el('div'); d.append(el('p', '', name)); const r = el('div', 'chips'); r.append(...spans.slice(0, 3).map(([a, b]) => button(`${say(a)} ~ ${say(b)}`, () => { clear(); S.at = a; $('wc-q').value = ''; show(); }))); d.append(r); box.append(d); };
      const work = W.meet(list, range, 2), awake = W.meet(list, range, 1), who = `${home().name} 기준`;
      if (work.all.length) line(`모두 일하는 시간 (${who})`, work.all); if (awake.all.length) line(`모두 깨어 있는 시간 (${who})`, awake.all); else line(`모두 깨어 있는 때는 없어요. ${list.length}곳 중 ${awake.best}곳이 깨어 있는 때 (${who})`, awake.when);
    }
    function changes() {
      const t = T(), box = $('wc-dst'), fix = []; box.replaceChildren();
      for (const id of ids) { const c = C[id], x = W.change(c, t); if (!x) { fix.push(c.name); continue; } const b = W.local(c, x.t - 6e4), n = new Date(Date.UTC(b.y, b.m - 1, b.d, b.h, b.i + 1)), d = el('div'), up = x.to > x.from, dd = el('dd'); dd.append(el('strong', '', `${n.getUTCFullYear()}년 ${n.getUTCMonth() + 1}월 ${n.getUTCDate()}일 (${W.DOW[n.getUTCDay()]}) ${W.clock(n.getUTCHours(), n.getUTCMinutes())}`), el('span', '', `서머타임이 ${up ? '시작돼요' : '끝나요'}. 시계를 ${W.span(x.to - x.from)} ${up ? '앞으로' : '뒤로'} 돌려요.` + (c.zone === home().zone ? '' : ` ${W.josa(home().name, '과', '와')}의 시차: ${W.gap(c, home(), x.t - 6e4)} → ${W.gap(c, home(), x.t)}`))); d.append(el('dt', '', c.name), dd); box.append(d); }
      if (fix.length) { const d = el('div'), dd = el('dd'); dd.append(el('span', '', `${fix.join(', ')}. 앞으로 1년 동안 시계를 바꾸지 않아요.`)); d.append(el('dt', '', '그대로인 곳'), dd); box.append(d); }
    }

    // 골라서 바꾸는 칸은 늘 지금 보이는 때와 같다
    const names = c => `${c.name} (${c.land})`;
    function options(s) {
      const group = (label, list) => { const g = el('optgroup'); g.label = label; g.append(...list.map(([v, t]) => { const o = el('option', '', t); o.value = v; return o; })); return g; };
      s.replaceChildren(group('내 도시', ids.map(i => [i, names(C[i])])), group('줄임말', ['utc', 'gmt', 'et', 'est', 'edt', 'ct', 'cst', 'cdt', 'pt', 'pst', 'pdt', 'cet', 'cest', 'bst', 'jst', 'kst', 'aest', 'aedt'].map(i => { const p = W.place(i); return [i, `${p.label} ${p.name}`]; })), group('모든 도시', Object.values(C).filter(c => !ids.includes(c.id)).map(c => [c.id, names(c)])));
    }
    const pick = (s, p) => { if (![...s.options].some(o => o.value === p.id)) { const o = el('option', '', W.label(p)); o.value = p.id; s.prepend(o); } s.value = p.id; };
    let listed = '';
    function fields() {
      if (listed !== ids.join()) { listed = ids.join(); [$('wc-from'), $('wc-to')].forEach(options); } const a = from(), l = W.local(a, T()); pick($('wc-from'), a); pick($('wc-to'), goal());
      for (const [id, v] of [['wc-d', `${String(l.y).padStart(4, '0')}-${W.two(l.m)}-${W.two(l.d)}`], ['wc-t', `${W.two(l.h)}:${W.two(l.i)}`]]) if (document.activeElement !== $(id) && $(id).value !== v) $(id).value = v;
    }
    function show() { document.querySelector('.wc').classList.toggle('is-typed', S.ask && !!$('wc-q').value.trim()); rows(); bands(); times(); answer(); notes(); fields(); minute = Math.floor(now() / 6e4); }
    function changed() { save(); if (location.hash) history.replaceState(null, '', location.pathname); show(); }

    function ask() {
      const q = $('wc-q').value.trim(), bad = $('wc-bad'); bad.textContent = ''; if (!q) { clear(); return show(); } const r = W.read(q, now(), home()); if (!r) { clear(); show(); bad.textContent = "알아듣지 못했어요. '뉴욕 오후 3시', '3pm PST'처럼 써 보세요."; return; }
      S = { at: r.t, from: r.from, to: r.to, asked: r.asked || null, notes: r.notes, ask: true }; show();
    }
    const still = () => { $('wc-q').value = ''; $('wc-bad').textContent = ''; };
    const jump = t => { clear(); still(); S.at = t; show(); };
    $('wc-q').addEventListener('input', ask); document.querySelectorAll('[data-try]').forEach(b => b.addEventListener('click', () => { $('wc-q').value = b.dataset.try; ask(); }));
    $('wc-from').addEventListener('change', () => { still(); const p = W.place($('wc-from').value), old = goal(); S.notes = []; S.ask = true; S.from = p; S.to = old.id === p.id ? null : S.to || (p.id === home().id ? null : old.id === home().id ? null : old); if (S.asked) S.at = wallTo(p, S.asked); show(); });
    $('wc-to').addEventListener('change', () => { still(); const p = W.place($('wc-to').value); S.notes = []; if (p.id === from().id) S.from = goal(); S.to = p; S.ask = true; if (S.at === null) { S.at = Math.floor(now() / 6e4) * 6e4; S.asked = wallOf(from(), S.at); } else S.asked = null; show(); });
    ['wc-d', 'wc-t'].forEach(id => $(id).addEventListener('input', () => { const d = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('wc-d').value), t = /^(\d\d):(\d\d)/.exec($('wc-t').value); if (!d || !t || +d[1] < 1970 || +d[1] > 2099) return; still(); S.from = from(); S.notes = []; S.ask = true; S.asked = { y: +d[1], m: +d[2], d: +d[3], h: +t[1], i: +t[2] }; S.at = wallTo(S.from, S.asked); show(); }));
    ['wc-d', 'wc-t'].forEach(id => $(id).addEventListener('blur', fields));

    // 띠를 끌거나 자판으로 옮긴다. 15분씩
    const list = $('wc-list'), slide = e => { const r = e.target.closest('.wc-band')?.getBoundingClientRect() || held; held = r; const n = Math.round((range.b - range.a) / W.SLOT), k = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left) / r.width * n))); jump(range.a + k * W.SLOT); }; let held = null, on = false;
    list.addEventListener('pointerdown', e => { const b = e.target.closest('.wc-band'); if (!b || e.button) return; on = true; held = b.getBoundingClientRect(); try { b.setPointerCapture(e.pointerId); } catch (x) {} slide(e); });
    list.addEventListener('pointermove', e => { if (on) slide(e); }); ['pointerup', 'pointercancel'].forEach(k => list.addEventListener(k, () => { on = false; held = null; }));
    list.addEventListener('keydown', e => { if (!e.target.matches('[role=slider]')) return; const by = { ArrowLeft: -W.SLOT, ArrowDown: -W.SLOT, ArrowRight: W.SLOT, ArrowUp: W.SLOT, PageDown: -W.HOUR, PageUp: W.HOUR }[e.key]; if (by) { e.preventDefault(); jump(Math.floor(T() / W.SLOT) * W.SLOT + by); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); jump(e.key === 'Home' ? range.a : range.b - W.SLOT); } });
    const hop = n => { const w = wallOf(home(), T()), x = new Date(Date.UTC(w.y, w.m - 1, w.d + n)); w.y = x.getUTCFullYear(); w.m = x.getUTCMonth() + 1; w.d = x.getUTCDate(); jump(wallTo(home(), w)); };
    $('wc-prev').addEventListener('click', () => hop(-1)); $('wc-next').addEventListener('click', () => hop(1)); $('wc-now').addEventListener('click', () => { clear(); still(); show(); });

    // 도시 찾아 넣기
    const find = $('wc-find'), found = $('wc-found');
    function hunt() { const q = find.value.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '').trim(), l = q ? W.find(q) : OFTEN.filter(i => !ids.includes(i)).slice(0, 6).map(i => C[i]); found.replaceChildren(...(l.length ? l.map(c => { const li = el('li'), has = ids.includes(c.id), b = el('button'), p = W.local(c, T()); b.type = 'button'; b.disabled = has; b.append(el('strong', '', c.name), el('span', '', c.land), el('em', '', has ? '넣었어요' : W.clock(p.h, p.i))); b.addEventListener('click', () => add(c.id)); li.append(b); return li; }) : [el('li', 'wc-none', '없는 도시예요. 같은 나라의 큰 도시로 찾아보세요.')])); found.hidden = false; }
    function add(id) { if (ids.includes(id) || ids.length >= MAX) return; ids.push(id); find.value = ''; found.hidden = true; changed(); const li = list.lastElementChild; li.classList.add('is-new'); li.scrollIntoView({ block: 'nearest' }); }
    find.addEventListener('input', hunt); find.addEventListener('focus', hunt); find.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const c = W.find(find.value).find(x => !ids.includes(x.id)); if (c) add(c.id); } else if (e.key === 'Escape') { found.hidden = true; } });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('.wc-add')) found.hidden = true; }); find.closest('.wc-add').addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('.wc-add')) found.hidden = true; });
    $('wc-edit').addEventListener('click', () => { edit = !edit; show(); }); $('wc-mine').addEventListener('click', () => { guest = false; ids = load(); changed(); });

    // 메신저에 붙일 글과 링크. 물어본 곳이 목록에 없으면 함께 적는다
    const all = () => { const l = ids.map(i => C[i]); if (S.ask) for (const p of [goal(), from()]) if (!l.some(c => c.id === p.id)) l.unshift(p); return l.map(p => ({ ...p, name: W.label(p) })); }, link = () => `${location.origin}${location.pathname}#${W.pack(ids, S.at)}`;
    $('wc-copy').addEventListener('click', () => Draw.copy($('wc-copy'), W.note(all(), T())));
    $('wc-link').addEventListener('click', async () => { if (matchMedia('(pointer:coarse)').matches && navigator.share) { try { await navigator.share({ title: '세계 시간', text: W.note(all(), T()), url: link() }); return; } catch (e) { if (e.name === 'AbortError') return; } } Draw.copy($('wc-link'), link()); });

    function open() { const h = location.hash, got = W.unpack(h); clear(); if (got) { guest = got.ids.join() !== load().join(); ids = got.ids; S.at = got.t; still(); show(); } else if (h.length > 1) { let q = ''; try { q = decodeURIComponent(h.slice(1)); } catch (e) {} $('wc-q').value = q.slice(0, 60); ask(); } else show(); }
    addEventListener('hashchange', open);
    const tick = () => { if (S.at !== null || document.hidden || on) return; const m = Math.floor(now() / 6e4); if (m !== minute) { rows(); bands(); answer(); fields(); minute = m; } times(); };
    setInterval(tick, 1000); document.addEventListener('visibilitychange', tick); addEventListener('pageshow', e => { if (e.persisted) tick(); });
    if (matchMedia('(min-width:1024px)').matches) document.querySelector('.wc .opts').open = true;
    open(); return { state: () => ({ ...S, ids: [...ids], guest }), range: () => range };
  }
  return { start };
})();
