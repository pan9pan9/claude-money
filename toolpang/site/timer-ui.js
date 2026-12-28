// 타이머 화면. 셈은 timer.js, 소리는 timer-sound.js. 시간은 늘 Date.now()로 재고, 끝나는 시각을 적어 두어 새로 고쳐도 이어진다
(root => {
  const T = root.Timer, SEC = T.SEC, MIN = T.MIN, KEY = 'timer', LOG = 'timer-pomo', MAX = 12, now = () => Date.now();
  const $ = id => document.getElementById(id), all = (q, at = document) => [...at.querySelectorAll(q)], el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const svg = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; };
  const get = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }, put = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };
  // '오후 2:35'
  const hour = t => { const d = new Date(t), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${T.two(d.getMinutes())}`; };

  // 재고 있는 것 하나는 {total, end}(가는 중), {total, left}(멈춤), {total, done}(끝남), {total}(시작 전) 가운데 하나다
  const FIRST = { mode: 'timer', timers: [{ id: 1, name: '', total: 5 * MIN }], focus: 1, id: 1, watch: { passed: 0, start: 0, marks: [] }, pomo: { kind: 'focus', n: 0 }, gym: { passed: 0, start: 0, done: 0 }, exam: { part: 0, passed: 0, start: 0, done: 0 },
    form: { 'p-focus': 25, 'p-short': 5, 'p-long': 15, 'p-every': 4, 'p-auto': false, 'g-ready': 10, 'g-work': 20, 'g-rest': 10, 'g-count': 8, 'e-kind': 'own', 'e-from': '', 'e-to': '', 'c-12': false, 's-ring': 'bell', 's-vol': 70, 's-long': '30', 's-soon': '0', 's-view': 'both', 's-dark': false, 's-awake': true, 's-note': false } };
  const NAMES = { timer: '타이머', watch: '스톱워치', pomo: '뽀모도로', gym: '운동', exam: '시험', clock: '시계' }, KINDS = { focus: '집중', short: '쉬기', long: '길게 쉬기', ready: '준비', work: '운동', rest: '쉬기' };

  function start() {
    const sound = root.TimerSound.make(), stage = $('stage'), form = $('tm'), base = document.title, old = get(KEY), S = { ...FIRST, ...old, form: { ...FIRST.form, ...old?.form } };
    if (!Array.isArray(S.timers) || !S.timers.length) S.timers = FIRST.timers; if (!NAMES[S.mode]) S.mode = 'timer';
    const F = S.form, save = () => put(KEY, S), one = () => S.timers.find(t => t.id === S.focus) || S.timers[0];
    let ring = null, ended = '', typing = false, full = false;

    // ---- 재기 ----
    const left = t => t.done ? 0 : t.end ? Math.max(0, t.end - now()) : t.left ?? t.total, stateOf = t => t.done ? 'done' : t.end ? 'run' : t.left !== undefined ? 'pause' : 'idle';
    const clear = t => { delete t.end; delete t.left; delete t.done; }, go = t => { const ms = t.done ? t.total : left(t); clear(t); t.end = now() + ms; }, hold = t => { const ms = left(t); clear(t); t.left = ms; };
    const passed = w => w.start ? now() - w.start : w.passed;
    const pomoLen = kind => F['p-' + kind] * MIN, plan = () => T.plan({ ready: F['g-ready'], work: F['g-work'], rest: F['g-rest'], sets: F['g-count'] });
    const part = () => { const l = T.EXAMS[F['e-kind']]; return l && (l[S.exam.part] || l[0]); };

    // ---- 소리와 알림 ----
    // 알림마다 울릴 시각이 있다. 조금 앞서 불러 소리를 정확한 때에 예약하고, 같은 알림은 한 번만 부른다. 너무 늦었으면 부르지 않는다
    const fired = new Set(), cue = (key, due, late, f) => { const n = now(); if (n < due - 300 || fired.has(key)) return; fired.add(key); if (n - due < late) f(Math.max(0, due - n) / SEC); };
    const beep = (key, due, kind) => cue(key, due, 1500, wait => sound.cue(kind, wait));
    function alarm(due, once) { const gap = root.TimerSound.RINGS[F['s-ring']][1] * SEC; ring = { next: due, gap, until: due + (once ? 0 : F['s-long'] * SEC) }; bellTick(); }
    function bellTick() { if (!ring) return; const n = now(); if (n < ring.next - 300) return; if (ring.next > ring.until && ring.rang) { if (n >= ring.next) ring = null; return; } sound.ring(F['s-ring'], (ring.next - n) / SEC); ring.rang = true; ring.next = Math.max(ring.next, n) + ring.gap; }
    function hush() { ring = null; ended = ''; sound.stop(); }
    function tellEnd(title, body, mode) {
      ended = title; if (S.mode !== mode) { S.mode = mode; layout(); }
      if (F['s-note'] && 'Notification' in root && Notification.permission === 'granted' && (document.hidden || !document.hasFocus())) try { const n = new Notification(title, { body, tag: 'timer' }); n.onclick = () => { root.focus(); n.close(); }; } catch (e) {}
    }
    const soon = (key, end, total) => { const ms = F['s-soon'] * MIN; if (ms && total > ms) beep(`soon${key}${end}`, end - ms, 'soon'); };
    const LATE = 10 * MIN; // 노트북을 덮었다 열었을 때처럼 이보다 늦게 알았으면 울리지 않고 화면에만 알린다

    // 1초에 다섯 번 부른다. 화면이 가려져도 돈다
    function check() {
      const n = now(); let changed = false;
      for (const t of S.timers) if (t.end) { soon(t.id, t.end, t.total); cue(`end${t.id}${t.end}`, t.end, LATE, () => alarm(t.end)); if (n >= t.end) { const at = t.end; clear(t); t.done = at; S.focus = t.id; tellEnd(`${t.name || T.say(t.total)} 끝`, `${T.say(t.total)} 타이머가 끝났어요`, 'timer'); changed = true; } }
      const p = S.pomo; if (p.end) { soon('p', p.end, p.total); cue(`pomo${p.end}`, p.end, LATE, () => alarm(p.end, F['p-auto'])); if (n >= p.end) { pomoEnd(p.end); changed = true; } }
      const g = S.gym; if (g.start) {
        const l = plan(), size = T.length(l); l.forEach((s, i) => { const to = g.start + s.from + s.ms, next = l[i + 1]; if (s.ms >= 5 * SEC) for (const k of [3, 2, 1]) beep(`g${to}-${k}`, to - k * SEC, 'tick'); if (next) beep(`g${to}`, to, next.kind === 'work' ? 'go' : 'rest'); });
        cue(`gym${g.start}`, g.start + size, LATE, () => alarm(g.start + size)); if (n >= g.start + size) { const at = g.start + size; S.gym = { passed: 0, start: 0, done: at }; tellEnd('운동 끝', `${F['g-count']}세트를 다 했어요`, 'gym'); changed = true; }
      }
      const e = S.exam, x = part(); if (x && e.start) { const end = e.start + T.span(x); soon('e', end, T.span(x)); cue(`exam${end}`, end, LATE, () => alarm(end)); if (n >= end) { S.exam = { ...e, start: 0, passed: 0, done: end }; tellEnd(`${x[0]} 끝`, '시험 시간이 끝났어요', 'exam'); changed = true; } }
      const o = !x && S.mode === 'exam' && T.exam(F['e-from'], F['e-to'], n); if (o && o.state !== 'before') { if (o.state === 'on') { soon('o', o.end, o.end - o.start); seenOn = o.end; } if (seenOn === o.end) cue(`own${o.end}`, o.end, LATE, () => { alarm(o.end); ended = '시험 끝'; }); }
      bellTick(); if (changed) { save(); layout(); } title();
    }
    let seenOn = 0;
    function pomoEnd(at) {
      const p = S.pomo, was = p.kind; if (was === 'focus') { p.n++; const log = get(LOG) || {}, k = T.dayKey(at), v = log[k] || [0, 0]; log[k] = [v[0] + 1, v[1] + Math.round(p.total / MIN)]; for (const old of Object.keys(log).sort().slice(0, -60)) delete log[old]; put(LOG, log); }
      clear(p); p.kind = T.next(was, p.n, F['p-every']); p.total = pomoLen(p.kind); if (F['p-auto']) p.end = (now() - at < MIN ? at : now()) + p.total; else p.done = at;
      tellEnd(`${KINDS[was]} 끝`, was === 'focus' ? `${T.say(p.total)} 쉬세요` : '다시 집중할 시간이에요', 'pomo'); if (F['p-auto']) ended = '';
    }

    // ---- 보이는 것: 지금 화면에 그릴 말과 숫자 ----
    function view() {
      const n = now(), m = S.mode;
      if (m === 'timer') { const t = one(), st = stateOf(t), ms = left(t), ago = n - t.done; return { st, digits: T.face(ms), name: t.name, dial: { total: t.total, ms }, last: st === 'run' && ms <= 10 * SEC, sub: st === 'run' ? `${hour(t.end)}에 끝나요` : st === 'pause' ? '멈췄어요' : st === 'done' ? ago < SEC ? '끝났어요' : `끝난 지 ${T.say(Math.floor((ago < 10 * MIN ? ago : ago - ago % MIN) / SEC) * SEC)}` : typing ? '1000은 10분, 130은 1분 30초' : '숫자를 누르면 바로 고칠 수 있어요' }; }
      if (m === 'watch') { const w = S.watch, ms = passed(w), t = T.lap(ms); return { st: w.start ? 'run' : ms ? 'pause' : 'idle', digits: t.slice(0, -3), tiny: t.slice(-3), sub: w.marks.length ? `${w.marks.length + 1}구간 ${T.lap(ms - w.marks.at(-1))}` : '' }; }
      if (m === 'pomo') { const p = S.pomo, st = stateOf(p), total = p.end || p.left !== undefined ? p.total : pomoLen(p.kind), ms = p.end ? left(p) : p.left ?? total, every = F['p-every'], k = p.kind === 'focus' ? p.n % every + 1 : (p.n - 1) % every + 1; return { st, digits: T.face(ms), kind: p.kind === 'focus' ? 'focus' : 'calm', say: KINDS[p.kind], dots: [p.kind === 'focus' ? k - 1 : k, every], dial: { total, ms }, sub: st === 'run' ? `${hour(p.end)}에 끝나요` : st === 'pause' ? '멈췄어요' : st === 'done' ? p.kind === 'focus' ? '다 쉬었어요. 다시 시작해요' : `${k}번째 집중을 마쳤어요` : `${every}번 집중하고 길게 쉬어요` }; }
      if (m === 'gym') {
        const g = S.gym, l = plan(), size = T.length(l), ms = passed(g), w = T.where(l, Math.min(ms, size - 1)); if (g.done) return { st: 'done', digits: '00', say: '다 했어요', dial: { total: SEC, ms: 0 }, sub: `${F['g-count']}세트, ${T.say(size)}` };
        const next = l[w.i + 1]; return { st: g.start ? 'run' : ms ? 'pause' : 'idle', kind: w.kind === 'work' ? 'hot' : 'calm', digits: w.left > 59000 ? T.face(w.left) : T.two(Math.ceil(w.left / SEC)), say: w.kind === 'ready' ? KINDS.ready : `${KINDS[w.kind]} ${w.set}/${F['g-count']}`, dial: { total: w.ms, ms: w.left }, sub: g.start || ms ? `${next ? `다음은 ${KINDS[next.kind]} ${T.say(next.ms)}, ` : ''}모두 ${T.say(Math.ceil(w.rest / SEC) * SEC)} 남았어요` : `모두 ${T.say(size)} 걸려요` };
      }
      if (m === 'exam') {
        const e = S.exam, x = part(); if (x) { const ms = passed(e), size = T.span(x), st = e.done ? 'done' : e.start ? 'run' : ms ? 'pause' : 'idle', at = T.clock(x[1]) + (e.done ? size : ms), s = Math.floor(at / SEC); return { st, name: `${F['e-kind']}학년도 수능`, say: x[0], digits: T.face(e.done ? 0 : size - ms), clock: at, sub: st === 'idle' ? `${x[1]}부터 ${x[2]}까지 ${size / MIN}분` : st === 'done' ? '시험 시간이 끝났어요' : `시험 시계 ${T.two(Math.floor(s / 3600))}:${T.two(Math.floor(s % 3600 / 60))}:${T.two(s % 60)}, ${x[2]}에 끝나요` }; }
        const d = new Date(n), at = n - new Date(n).setHours(0, 0, 0, 0), o = T.exam(F['e-from'], F['e-to'], n), here = `지금 ${T.two(d.getHours())}:${T.two(d.getMinutes())}:${T.two(d.getSeconds())}`; if (!o) return { st: 'none', digits: '--:--', clock: at, sub: '시작 시각과 끝나는 시각을 넣어 주세요' };
        return { st: o.state === 'after' ? ring || n - o.end < MIN ? 'done' : 'none' : 'run', say: o.state === 'before' ? '시작까지' : o.state === 'on' ? '남은 시간' : '끝났어요', digits: T.face(o.state === 'before' ? o.start - n : o.end - n), clock: at, last: o.state === 'on' && o.end - n <= 5 * MIN, sub: `${here}, ${F['e-to']}에 끝나요` };
      }
      const d = new Date(n), h = d.getHours(), two = F['c-12']; return { st: 'none', say: two ? h < 12 ? '오전' : '오후' : '', digits: `${two ? h % 12 || 12 : T.two(h)}:${T.two(d.getMinutes())}:${T.two(d.getSeconds())}`, clock: n - new Date(n).setHours(0, 0, 0, 0), sub: d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }) };
    }

    // ---- 원판과 바늘 시계 ----
    const dial = $('dial'), spot = (deg, r) => { const a = deg * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)]; }, line = (deg, a, b, cls) => { const [x1, y1] = spot(deg, a), [x2, y2] = spot(deg, b); return svg('line', { x1, y1, x2, y2, class: cls }); }, text = (deg, r, s, size) => { const [x, y] = spot(deg, r); return svg('text', { x, y, 'font-size': size, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, s); };
    let face = '', pie = null, hands = null;
    function drawDial(v) {
      if (v.clock !== undefined) {
        if (face !== 'clock') { face = 'clock'; hands = [svg('line', { x1: 0, y1: 12, x2: 0, y2: -52, class: 'hand is-hour' }), svg('line', { x1: 0, y1: 16, x2: 0, y2: -80, class: 'hand' }), svg('line', { x1: 0, y1: 20, x2: 0, y2: -88, class: 'hand is-sec' })]; dial.replaceChildren(svg('circle', { r: 114, class: 'plate' }), ...Array.from({ length: 60 }, (_, i) => line(i * 6, i % 5 ? 105 : 101, 109, i % 5 ? 'tick' : 'tick is-big')), ...Array.from({ length: 12 }, (_, i) => text((i + 1) * 30, 87, i + 1, 17)), ...hands, svg('circle', { r: 5, class: 'pin' })); }
        const s = v.clock / SEC; hands[0].setAttribute('transform', `rotate(${s / 120 % 360})`); hands[1].setAttribute('transform', `rotate(${s / 10 % 360})`); hands[2].setAttribute('transform', `rotate(${Math.floor(s % 60) * 6})`); return;
      }
      const { total, ms } = v.dial, key = `t${total}`; if (face !== key) { face = key; pie = svg('path', { class: 'pie' }); dial.replaceChildren(svg('circle', { r: 95, class: 'plate' }), pie, ...T.ticks(total).flatMap(t => [line(360 - t.at * 360, 98, t.big ? 104 : 102, t.big ? 'tick is-big' : 'tick'), ...t.big ? [text(360 - t.at * 360, 113, t.text, 14)] : []])); }
      // 남은 만큼을 12시까지 채운다. 가장자리가 시계 방향으로 움직이고 12시에 닿으면 끝이다
      const f = total ? Math.min(1, ms / total) : 0, [x, y] = spot(360 * (1 - f), 95); pie.setAttribute('d', f <= 0 ? '' : f > .9999 ? 'M0-95A95 95 0 1 1 0 95A95 95 0 1 1 0-95Z' : `M0 0L${x.toFixed(2)} ${y.toFixed(2)}A95 95 0 ${f > .5 ? 1 : 0} 1 0-95Z`);
    }

    // ---- 그리기 ----
    const setText = (e, s) => { if (e.textContent !== s) e.textContent = s; }, attr = (k, v) => { if (stage.dataset[k] !== v) stage.dataset[k] = v; };
    const wide = s => [...s].reduce((a, c) => a + (/\d/.test(c) ? .64 : /[:.]/.test(c) ? .3 : .45), 0); // 글자 크기를 정할 때 쓰는 숫자 줄의 너비(em)
    let shown = '';
    function paint() {
      const v = view(), raw = typing ? $('type').value.replace(/\D/g, '').slice(-6) : '', digits = raw ? raw.padStart(6, '0').replace(/^00/, '').replace(/(\d\d)(?=\d)/g, '$1:') : v.digits, key = digits + (v.tiny || '');
      if (shown !== key) { shown = key; const box = $('digits'); box.replaceChildren(...[...digits].map(c => c === ':' ? el('i', '', ':') : c), ...v.tiny ? [el('small', '', v.tiny)] : []); box.style.setProperty('--len', (wide(digits) + wide(v.tiny || '') * .5).toFixed(2)); }
      attr('state', v.st); attr('kind', v.kind || ''); attr('last', v.last ? '1' : ''); setText($('tm-name'), v.name || ''); setText($('sub'), v.sub || ''); $('sub').hidden = !v.sub;
      const say = $('say'), dots = v.dots ? `${v.dots}` : ''; if (say.dataset.k !== `${v.say}|${dots}`) { say.dataset.k = `${v.say}|${dots}`; say.replaceChildren(v.say || '', ...v.dots ? [el('span', 'tm-dots')] : []); if (v.dots) { const box = say.lastChild; box.setAttribute('role', 'img'); box.setAttribute('aria-label', `${v.dots[1]}번 가운데 ${v.dots[0]}번 마침`); box.append(...Array.from({ length: v.dots[1] }, (_, i) => el('i', i < v.dots[0] ? 'is-on' : ''))); } say.hidden = !v.say; }
      if (v.dial || v.clock !== undefined) drawDial(v); buttons(v); rows(); title(v); return v;
    }
    const label = (id, t, kind) => { const b = $(id); setText(b.querySelector('[data-t]'), t); if (kind) for (const k of ['primary', 'secondary']) b.classList.toggle('ds-button--' + k, k === kind); }, show = (id, on) => { $(id).hidden = !on; };
    const PLAY = $('go').querySelector('svg').innerHTML, PAUSE = '<path d="M8 5v14M16 5v14"/>', BELL = '<path d="M6 6l12 12M18 6 6 18"/>'; let mark = '';
    function buttons(v) {
      const m = S.mode, st = v.st, bell = !!ring, own = m === 'exam' && F['e-kind'] === 'own'; const word = own ? '소리 끄기' : st === 'run' ? '멈춤' : st === 'pause' ? '이어서' : st === 'done' ? m === 'pomo' ? `${KINDS[S.pomo.kind]} 시작` : bell ? '끄기' : '다시 시작' : '시작';
      const k = [m, st, bell, word, one().total > 0, v.kind].join(); if (k === mark) return; mark = k;
      show('go', m !== 'clock' && (!own || bell)); label('go', word, st === 'run' && !own ? 'secondary' : 'primary'); $('go').querySelector('svg').innerHTML = own || bell && m !== 'pomo' ? BELL : st === 'run' ? PAUSE : PLAY; $('go').disabled = m === 'timer' && !one().total;
      show('lap', m === 'watch' && st === 'run'); show('more', m === 'timer' && st !== 'idle'); show('skip', (m === 'pomo' || m === 'gym') && (st === 'run' || st === 'pause')); show('zero', st === 'pause' || st === 'run' && m !== 'watch' && !own || st === 'done' && !bell && m !== 'pomo' && !own || m === 'pomo' && st === 'idle' && S.pomo.n > 0 && S.pomo.kind === 'focus');
      $('quick').hidden = m !== 'timer'; $('quick').classList.toggle('is-off', st === 'run' || st === 'pause' || bell); all('button', $('quick')).forEach(b => { b.disabled = st === 'run' || st === 'pause' || bell; b.setAttribute('aria-pressed', st === 'idle' && b.dataset.min * MIN === one().total); });
      $('type').disabled = m !== 'timer' || !(st === 'idle' || st === 'done' && !bell); const busy = m === 'gym' && (st === 'run' || st === 'pause'); all('[data-show=gym] :is(input,button)').forEach(e => { e.disabled = busy; });
      all('[data-mode]', form).forEach(b => { if (b.tagName === 'BUTTON') b.classList.toggle('is-live', b.dataset.mode !== m && live(b.dataset.mode)); });
    }
    const live = m => m === 'timer' ? S.timers.some(t => t.end) : m === 'pomo' ? !!S.pomo.end : !!S[m]?.start, busy = () => ['timer', 'watch', 'pomo', 'gym', 'exam'].some(live) || S.mode === 'exam' && F['e-kind'] === 'own';

    // 타이머 목록. 줄은 한 번 만들고 글자만 바꾼다(이름을 적는 중에 칸이 사라지지 않게)
    const made = new Map();
    function rows() {
      const many = S.timers.length > 1; $('list').hidden = !many; $('mini').hidden = !many || !full || S.mode !== 'timer'; if (S.mode !== 'timer') return; show('add', S.timers.length < MAX);
      for (const [id, r] of made) if (!many || !S.timers.some(t => t.id === id)) { r.li.remove(); r.mini.remove(); made.delete(id); } if (!many) return;
      S.timers.forEach((t, i) => {
        let r = made.get(t.id); if (!r) {
          const li = el('li', 'tm-item'), pick = el('button', 'tm-pick'), name = el('input', 'ds-input'), act = el('button', 'ds-button ds-button--medium ds-button--secondary'), del = el('button', 'ds-button ds-button--medium ds-button--ghost', '지우기'), mini = el('li'), id = t.id, me = () => S.timers.find(x => x.id === id);
          for (const b of [pick, act, del]) b.type = 'button'; Object.assign(name, { type: 'text', maxLength: 20, value: t.name, placeholder: `타이머 ${i + 1}`, autocomplete: 'off', enterKeyHint: 'done' }); name.setAttribute('aria-label', '타이머 이름');
          pick.addEventListener('click', () => { S.focus = id; save(); paint(); }); name.addEventListener('input', () => { me().name = name.value.trim(); save(); paint(); }); act.addEventListener('click', () => { S.focus = id; main(me()); }); del.addEventListener('click', () => { const t = me(); if (t.done) hush(); S.timers = S.timers.filter(x => x !== t); if (S.focus === id) S.focus = S.timers[0].id; act2(); });
          li.append(name, pick, act, del); mini.append(el('span'), el('strong')); r = { li, pick, name, act, mini }; made.set(id, r); $('list').append(li); $('mini').append(mini);
        }
        const st = stateOf(t); setText(r.pick, T.face(left(t))); r.pick.setAttribute('aria-label', `${t.name || `타이머 ${i + 1}`} 크게 보기`); r.pick.setAttribute('aria-pressed', t.id === S.focus); r.li.dataset.state = st; setText(r.act, st === 'run' ? '멈춤' : st === 'pause' ? '이어서' : st === 'done' ? ring && t.id === S.focus ? '끄기' : '다시' : '시작'); r.act.disabled = !t.total;
        if (r.name.placeholder !== `타이머 ${i + 1}`) r.name.placeholder = `타이머 ${i + 1}`; setText(r.mini.firstChild, t.name || `타이머 ${i + 1}`); setText(r.mini.lastChild, st === 'done' ? '끝' : T.face(left(t))); r.mini.hidden = t.id === S.focus; r.mini.dataset.state = st;
      });
    }
    function laps() {
      const w = S.watch; $('lap-box').hidden = !w.marks.length; $('laps').replaceChildren(...T.laps(w.marks).reverse().map(l => { const tr = el('tr', l.mark ? 'is-' + l.mark : ''), one = el('td', '', T.lap(l.one)); if (l.mark) one.prepend(el('span', '', l.mark === 'fast' ? '가장 빠름' : '가장 느림')); tr.append(el('td', '', l.n), one, el('td', '', T.lap(l.all))); return tr; }));
    }
    function week() { const w = T.week(get(LOG) || {}, now()), t = w.at(-1), top = Math.max(4, ...w.map(d => d.n)); $('p-say').textContent = t.n ? `오늘 ${t.n}번, ${T.say(t.min * MIN)} 집중했어요` : '오늘 끝낸 집중이 여기에 쌓여요'; $('p-week').replaceChildren(...w.map((d, i) => { const li = el('li', i === 6 ? 'is-today' : ''), bar = el('i'); bar.style.height = `${d.n / top * 100}%`; const box = el('span'); box.append(bar); li.append(el('b', '', d.n || ''), box, el('em', '', i === 6 ? '오늘' : d.day)); return li; })); }

    // 뒤에 있는 탭은 제목으로 알린다. 끝나면 제목이 깜박인다
    function title(v) {
      let s = base; if (ended) s = Math.floor(now() / 700) % 2 ? `🔔 ${ended}` : base; else { v ||= view(); let head = v.st === 'run' && S.mode !== 'clock' ? v.digits : '', name = v.say || v.name || NAMES[S.mode]; if (!head) { const t = S.timers.filter(t => t.end).sort((a, b) => a.end - b.end)[0]; if (t) { head = T.face(left(t)); name = t.name || '타이머'; } else if (S.pomo.end) { head = T.face(left(S.pomo)); name = KINDS[S.pomo.kind]; } } if (head) s = `${head} ${name}`; }
      if (document.title !== s) document.title = s;
    }

    // ---- 돌리기: 끝났는지는 워커가 깨워서 본다. 가려진 탭의 setTimeout은 1분에 한 번까지 느려지지만 워커는 느려지지 않는다 ----
    let worker = null, spare = 0; const beat = on => { if (on === !!(worker || spare)) return; if (!on) { worker?.terminate(); worker = null; clearInterval(spare); spare = 0; return; } try { const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'])); worker = new Worker(url); worker.onmessage = check; URL.revokeObjectURL(url); } catch (e) { spare = setInterval(check, 200); } };
    let loop = 0; const turn = () => { clearTimeout(loop); if (document.hidden) return; loop = setTimeout(() => requestAnimationFrame(() => { paint(); if (moving()) turn(); }), S.mode === 'watch' ? 16 : 60); }, moving = () => busy() || S.mode === 'clock' || ring || view().st === 'done';
    // 화면 꺼짐 막기. 탭을 떠나면 브라우저가 풀어서 돌아올 때 다시 잡는다
    let lock = null, asking = false; async function awake() { const want = F['s-awake'] && !document.hidden && (busy() || S.mode === 'clock' && full); if (!navigator.wakeLock || asking) return; if (want && !lock) { asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {} asking = false; } else if (!want && lock) { lock.release().catch(() => {}); lock = null; } }
    const act2 = () => { save(); beat(busy() || !!ring); awake(); mark = ''; if ($('mute').hidden) mute(); paint(); turn(); };
    const mute = () => { $('mute').hidden = !busy() || S.mode === 'exam' && F['e-kind'] === 'own' && !T.exam(F['e-from'], F['e-to'], now()) || sound.ready() || ['watch'].includes(S.mode) && !S.timers.some(t => t.end); };
    // 안내가 바로 사라지면 누르는 도중에 화면이 밀려 엉뚱한 곳이 눌린다. 손을 뗀 뒤에 감춘다
    const unlock = () => { if (!sound.ready()) sound.wake().then(() => setTimeout(mute, 600)); };

    // ---- 누르기 ----
    function main(t) { const st = stateOf(t), was = !!ring; if (st === 'done') { hush(); if (was) { clear(t); return act2(); } } sound.stop(); if (st === 'run') hold(t); else go(t); act2(); }
    const flip = w => { if (w.start) { w.passed = now() - w.start; w.start = 0; sound.stop(); } else { if (w.done) { w.passed = 0; w.done = 0; } w.start = now() - w.passed; } };
    function press() {
      const m = S.mode; if (m === 'clock') return; if (m === 'timer') { if (typing) $('type').blur(); return one().total ? main(one()) : null; } const was = !!ring; hush();
      if (m === 'watch') flip(S.watch); else if (m === 'pomo') { const p = S.pomo; if (p.end) hold(p); else { if (p.left === undefined) { clear(p); p.total = pomoLen(p.kind); } go(p); } }
      else if (m === 'gym') { if (S.gym.done && was) S.gym = { passed: 0, start: 0, done: 0 }; else flip(S.gym); } else if (part()) { if (S.exam.done && was) S.exam.done = 0; else flip(S.exam); } act2();
    }
    function zero() {
      hush(); const m = S.mode; if (m === 'timer') clear(one()); else if (m === 'watch') { S.watch = { passed: 0, start: 0, marks: [] }; laps(); } else if (m === 'pomo') S.pomo = { kind: 'focus', n: 0 }; else if (m === 'gym') S.gym = { passed: 0, start: 0, done: 0 }; else if (m === 'exam') Object.assign(S.exam, { passed: 0, start: 0, done: 0 }); act2();
    }
    function mark2() { const w = S.watch; if (S.mode !== 'watch' || !w.start || w.marks.length >= 999) return; w.marks.push(Math.floor((now() - w.start) / 10) * 10); laps(); act2(); }
    function skip() { hush(); if (S.mode === 'pomo') { const p = S.pomo, on = !!p.end; clear(p); p.kind = p.kind === 'focus' ? T.next('focus', p.n || 1, F['p-every']) : 'focus'; p.total = pomoLen(p.kind); if (on) go(p); } else { const g = S.gym, w = T.where(plan(), passed(g)), to = w.from + w.ms; if (to >= T.length(plan())) return zero(); if (g.start) g.start = now() - to; else g.passed = to; } act2(); }
    function more() { hush(); const t = one(); if (t.done) { clear(t); t.end = now() + MIN; } else if (t.end) t.end += MIN; else t.left += MIN; if (left(t) > t.total) t.total = Math.min(T.MAX, left(t)); act2(); }
    $('go').addEventListener('click', press); $('zero').addEventListener('click', zero); $('lap').addEventListener('click', mark2); $('skip').addEventListener('click', skip); $('more').addEventListener('click', more);
    $('quick').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; hush(); const t = one(); clear(t); t.total = b.dataset.min * MIN; go(t); act2(); });
    $('add').addEventListener('click', () => { if (S.timers.length >= MAX) return; const t = { id: ++S.id, name: '', total: 5 * MIN }; S.timers.push(t); S.focus = t.id; act2(); });
    // 숫자 넣기: 안 보이는 칸이 큰 숫자 위에 있다. 비워 두고 나가면 원래 시간이 남는다
    const type = $('type'), enter = () => { const t = one(); if (type.value.replace(/\D/g, '')) { clear(t); t.total = T.typed(type.value); mark = ''; } };
    type.addEventListener('focus', () => { typing = true; type.value = ''; stage.classList.add('is-typing'); paint(); }); type.addEventListener('blur', () => { enter(); typing = false; type.value = ''; stage.classList.remove('is-typing'); act2(); }); type.addEventListener('input', () => { enter(); paint(); }); type.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); type.blur(); if (one().total) press(); } else if (e.key === 'Escape') { type.value = ''; type.blur(); } });

    // 묶음 바꾸기와 설정
    function layout() {
      const m = S.mode; all('[data-mode]', form).forEach(b => { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.mode === m); }); all('[data-show]').forEach(b => { b.hidden = b.dataset.show !== m; });
      attr('mode', m); attr('view', m === 'watch' ? 'digits' : F['s-view']); stage.classList.toggle('is-dark', F['s-dark']); face = shown = mark = ''; if (m === 'watch') laps(); if (m === 'pomo') week(); if (m === 'exam') parts();
      all('#g-sets button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === ['g-ready', 'g-work', 'g-rest', 'g-count'].map(k => F[k]).join())); act2();
    }
    function parts() {
      const kind = F['e-kind'], l = T.EXAMS[kind]; $('e-own').hidden = !!l; $('e-csat').hidden = !l; if (!l) return; if (!l[S.exam.part]) S.exam.part = 0; $('e-part').replaceChildren(...l.map((x, i) => { const b = el('button', '', x[0]); b.type = 'button'; b.setAttribute('aria-pressed', i === S.exam.part); b.addEventListener('click', () => { hush(); S.exam = { part: i, passed: 0, start: 0, done: 0 }; layout(); }); return b; }));
      $('e-note').textContent = kind === '2028' ? '2027년 11월에 보는 시험이에요. 2025년 4월에 나온 시간표 안이라 바뀔 수 있어요.' : '2026년 11월 19일에 본 시험의 시간표예요.';
    }
    const setMode = m => { S.mode = m; layout(); }; form.addEventListener('click', e => { const b = e.target.closest('button[data-mode]'); if (b) { hush(); setMode(b.dataset.mode); } });
    $('g-sets').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ['g-ready', 'g-work', 'g-rest', 'g-count'].forEach((k, i) => { F[k] = +b.dataset.v.split(',')[i]; $(k).value = F[k]; }); S.gym = { passed: 0, start: 0, done: 0 }; layout(); });
    const fill = () => { for (const [k, v] of Object.entries(F)) { const e = $(k); if (e.type === 'checkbox') e.checked = v; else e.value = v; } };
    form.addEventListener('input', async e => {
      const id = e.target.id; if (!(id in F)) return; const box = e.target, num = typeof F[id] === 'number';
      if (id === 's-note' && box.checked) { const say = await allow(); $('s-say').textContent = say; if (say) box.checked = false; else $('s-say').textContent = '다른 창을 보고 있을 때 알림이 떠요.'; }
      if (num && (box.value === '' || !box.checkValidity())) return; F[id] = box.type === 'checkbox' ? box.checked : num ? Number(box.value) : box.value;
      if (id === 'e-kind') { hush(); S.exam = { part: 0, passed: 0, start: 0, done: 0 }; } if (/^g-/.test(id)) S.gym = { passed: 0, start: 0, done: 0 }; if (/^p-/.test(id) && !S.pomo.end && S.pomo.left === undefined) S.pomo.total = pomoLen(S.pomo.kind);
      if (id === 's-vol') sound.volume = F[id] / 100; layout(); if (id === 's-ring' || id === 's-vol' && e.type === 'input') { await sound.wake(); clearTimeout(form.hear); form.hear = setTimeout(() => { if (!ring) { sound.stop(); sound.ring(F['s-ring']); } }, id === 's-vol' ? 250 : 0); }
    });
    // 잘못 적고 나가면 지난 값으로 되돌린다
    form.addEventListener('focusout', e => { const id = e.target.id; if (typeof F[id] === 'number' && id !== 's-vol') e.target.value = F[id]; });
    // 알림은 여기서 누른 때에만 허락을 구한다. 안드로이드 크롬은 허락해도 이 방법으로 알림을 못 띄우므로 바로 하나 띄워 본다
    async function allow() { if (!('Notification' in root)) return '이 브라우저는 알림을 띄우지 못해요.'; let ok = Notification.permission; if (ok === 'default') ok = await Notification.requestPermission(); if (ok !== 'granted') return '브라우저가 알림을 막고 있어요. 주소창 옆의 사이트 설정에서 알림을 허용해 주세요.'; try { new Notification('이렇게 알려 드려요', { body: '타이머가 끝나면 이 자리에 떠요', tag: 'timer' }); return ''; } catch (e) { return '이 브라우저는 알림을 띄우지 못해요.'; } }

    // 기록 복사와 저장
    const tell = (b, t) => { const s = b.querySelector('[data-t]'); s.dataset.was ||= s.textContent; s.textContent = t; clearTimeout(b.wait); b.wait = setTimeout(() => { s.textContent = s.dataset.was; }, 1800); };
    $('lap-copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(T.lapText(S.watch.marks)); tell(b, '복사했어요'); } catch (x) { tell(b, '복사하지 못했어요'); } });
    $('lap-csv').addEventListener('click', e => { const a = el('a'), url = URL.createObjectURL(new Blob([T.lapCsv(S.watch.marks)], { type: 'text/csv;charset=utf-8' })); a.href = url; a.download = `구간 기록 ${T.dayKey(now())}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); tell(e.currentTarget, '저장했어요'); });

    // 크게 보기. 아이폰처럼 전체 화면을 못 쓰는 곳은 이 화면을 쪽 위에 덮는다. 3초 동안 가만두면 단추와 화살표를 감춘다
    let still = 0; const calm = () => { stage.classList.remove('is-calm'); clearTimeout(still); if (full) still = setTimeout(() => stage.classList.add('is-calm'), 3000); };
    const big = on => { full = on; stage.classList.toggle('is-full', on); document.documentElement.classList.toggle('tm-lock', on); label('full', on ? '작게 보기' : '크게 보기'); calm(); act2(); };
    const toggle = async () => { if (full) { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); return big(false); } if (document.fullscreenEnabled) await stage.requestFullscreen().catch(() => {}); big(true); };
    $('full').addEventListener('click', toggle); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && full) big(false); }); for (const k of ['pointermove', 'pointerdown', 'keydown']) stage.addEventListener(k, calm);

    // 자판. 넣는 칸에 있을 때는 건드리지 않는다. 마우스로 누른 단추에 초점이 남으면 스페이스가 그 단추를 또 누르므로 초점을 뗀다
    addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button')?.blur(); }); for (const k of ['pointerdown', 'keydown', 'touchend']) addEventListener(k, unlock, { passive: true });
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.target.closest?.('input,textarea,select,summary,a')) return; const k = e.key;
      if (k === ' ' || k === 'Enter') { if (e.target.closest?.('button')) return; if (k === ' ') e.preventDefault(); if (!e.repeat) press(); } else if (k === 'Escape' && full) toggle(); else if (e.code === 'KeyF') { if (!e.repeat) toggle(); } else if (e.code === 'KeyR') { if (!$('zero').hidden) zero(); } else if (e.code === 'KeyL') { if (!e.repeat) mark2(); } else if (/^\d$/.test(k) && !type.disabled) { e.preventDefault(); type.focus(); type.value = k; type.dispatchEvent(new Event('input')); }
    });
    document.addEventListener('visibilitychange', () => { check(); awake(); if (!document.hidden) { mark = ''; paint(); turn(); } });

    // 주소 뒤의 #10분, #스톱워치
    function byHash() { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)).replace(/\+/g, ' ').trim(); } catch (e) {} if (!h) return; const m = Object.keys(NAMES).find(k => NAMES[k] === h.replace(/\s/g, '') || k === h), ms = T.read(h); if (m) S.mode = m; else if (ms) { S.mode = 'timer'; let t = one(); if (stateOf(t) !== 'idle') { t = S.timers.find(x => stateOf(x) === 'idle'); if (!t && S.timers.length < MAX) { t = { id: ++S.id, name: '' }; S.timers.push(t); } } if (t) { t.total = ms; S.focus = t.id; } } }
    addEventListener('hashchange', () => { byHash(); layout(); });
    if (!F['e-from'] || !F['e-to']) { const d = new Date(now()), h = d.getHours(); F['e-from'] = `${T.two(h)}:00`; F['e-to'] = `${T.two((h + 1) % 24)}:00`; }
    byHash(); sound.volume = F['s-vol'] / 100; fill(); layout(); check();
  }
  root.TimerUI = { start };
})(globalThis);
