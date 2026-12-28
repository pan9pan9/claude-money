// 타자연습 화면. 셈은 typing.js, 노선은 metro.js, 그림 저장과 링크는 draw.js, 모양은 design-system/tools/typing.css
(root => {
  const T = root.Typing, M = root.METRO, D = root.Draw, KEY = 'toolpang-typing', $ = id => document.getElementById(id), SVG = 'http://www.w3.org/2000/svg';
  const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
  const draw = (tag, at) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const MODES = ['speed', 'metro', 'rain'], TIMES = [30, 60, 180], START = [1, 4, 7], whole = n => Number.isInteger(n) && n > 0 && n < 1e6;
  const blank = () => ({ v: 1, mode: 'speed', sec: 60, lang: 'ko', line: '2', from: '강남', to: '홍대입구', back: false, start: 1, best: {} });
  // 저장해 둔 것과 링크로 받은 것은 아는 값만 받는다
  function read(o) {
    const s = blank(); if (!o || typeof o !== 'object') return s; if (MODES.includes(o.mode)) s.mode = o.mode; if (TIMES.includes(o.sec)) s.sec = o.sec; if (o.lang === 'en') s.lang = 'en'; if (START.includes(o.start)) s.start = o.start;
    const l = M.find(l => l.id === o.line), has = n => l?.stops.some(p => p[0] === n); if (l && has(o.from) && has(o.to) && (l.loop || o.from !== o.to)) { s.line = l.id; s.from = o.from; s.to = o.to; s.back = l.loop && o.back === true; }
    for (const k in o.best || {}) if (/^[a-z][\w:가-힣.·]{1,60}$/.test(k) && Number.isFinite(o.best[k]) && o.best[k] > 0 && o.best[k] < 1e6) s.best[k] = o.best[k]; return s;
  }

  function start() {
    let s = read(D.kept(KEY)), rival = null; const box = $('type'), stage = $('stage');
    { const g = D.given(); if (g && MODES.includes(g.mode) && whole(Math.round(g.score))) { s = { ...read(g), best: s.best }; rival = { key: name(), score: g.score }; } }
    let run = null, last = null, tick = 0, frame = 0, seen = 0;
    const keep = () => D.keep(KEY, s), line = () => M.find(l => l.id === s.line), spot = n => line().stops.findIndex(p => p[0] === n), path = () => T.ride(line(), spot(s.from), spot(s.to), s.back);
    function name() { return s.mode === 'speed' ? `s:${s.sec}:${s.lang}` : s.mode === 'metro' ? `m:${s.line}:${s.from}:${s.to}:${s.back ? 1 : 0}` : `r:${s.start}`; }
    const say = (t = '') => { if ($('say').textContent !== t) $('say').textContent = t; }, stat = list => { $('stats').replaceChildren(...list.map(([k, v]) => { const d = make('div'); d.append(make('dt', '', k), make('dd', '', v)); return d; })); };
    const score = n => s.mode === 'speed' ? `${n}타` : s.mode === 'metro' ? T.clock(n) : `${n}개`, better = (a, b) => s.mode === 'metro' ? a < b : a > b, now = () => performance.now() / 1000;

    // 글자를 한 칸씩 그린다. state: 1 맞음, 0 틀림, .5 쓰는 중, 없음 아직
    const letters = (el, text, state, caret, live) => el.replaceChildren(...[...text].map((c, i) => { const e = make('span', state[i] === 1 ? 'is-ok' : state[i] === 0 ? 'is-no' : state[i] === .5 ? 'is-half' : '', live?.at === i ? live.c : c); if (i === caret) e.classList.add('is-now'); return e; }));

    // ── 새로 시작할 자리를 차린다 ──
    function ready(focus = true) {
      clearInterval(tick); cancelAnimationFrame(frame); box.value = ''; last = null; $('done').hidden = true; for (const m of MODES) $('v-' + m).hidden = m !== s.mode; $('stats').hidden = false; box.hidden = false; $('after').hidden = true; $('again').hidden = true; stage.classList.remove('is-done');
      run = { t0: 0, on: false, tally: T.tally(), hits: 0, wrong: 0, bad: false };
      if (s.mode === 'speed') { run.list = T.mix(s.lang === 'ko' ? T.KO : T.EN); run.i = 0; speedView(); }
      if (s.mode === 'metro') { run.path = path(); run.names = run.path.map(i => line().stops[i][0]); run.pos = run.goal = 0; mapSet(); metroView(T.along(run.names, '')); }
      if (s.mode === 'rain') { run.level = s.start; run.got = 0; run.life = 5; run.drops = []; run.bag = []; run.wait = .2; run.prev = 0; $('sky').replaceChildren(); rainView(''); }
      say(rival?.key === name() ? `친구 기록은 ${score(rival.score)}예요. 이겨 보세요` : s.mode === 'rain' ? '아무 글자나 치면 시작해요. 낱말을 치고 스페이스나 엔터를 누르세요' : '치기 시작하면 시간을 재요'); paint();
      if (focus) box.focus({ preventScroll: true });
    }
    function begin() { run.on = true; run.t0 = now(); $('again').hidden = false; if (s.mode === 'rain') { say(); run.prev = now(); frame = requestAnimationFrame(fall); } else { tick = setInterval(beat, 100); if (s.mode === 'speed' || rival?.key !== name()) say(); } }
    const spent = () => run.on ? now() - run.t0 : 0;
    function beat() { if (s.mode === 'speed') { if (spent() >= s.sec) return finish(); speedStat(); } else metroStat(); }

    // ── 타수 재기 ──
    const speedStat = () => { const sec = spent(); stat([['남은 시간', `${Math.max(0, Math.ceil(s.sec - sec))}초`], ['분당 타수', `${sec < 1 ? 0 : T.speed(run.hits + (run.now || 0), sec)}타`], ['정확도', run.tally.rate() + '%']]); };
    function speedView(got = '') {
      const want = run.list[run.i], c = T.check(want, got); run.now = c.hits; const n = Math.min([...got].length, [...want].length), marks = [...c.marks]; if (c.live) marks[n - 1] = .5;
      letters($('line'), want, marks, c.live ? n - 1 : n, c.live ? { at: n - 1, c: [...got][n - 1] } : null); $('next').textContent = run.list[(run.i + 1) % run.list.length]; speedStat();
    }
    function speedType(value) {
      const want = run.list[run.i], size = [...want].length, got = value.replace(/^\s+/, '').replace(/\n/g, ' '), n = [...got].length, full = n > size || n === size && [...got][size - 1] === [...want][size - 1];
      run.tally.see(want, got, full); if (!full) return speedView(got);
      run.hits += T.check(want, [...got].slice(0, size).join('')).hits; run.now = 0; run.tally.next(); run.i++; if (run.i === run.list.length) { run.list = T.mix(run.list); run.i = 0; } box.value = ''; speedView();
    }

    // ── 지하철 노선 ──
    let map = null;
    const fit = (pts, W, H, pad) => { // 위도와 경도를 화면에 맞춘다
      const cos = Math.cos(pts[0][1] * Math.PI / 180), P = pts.map(p => [p[2] * cos, -p[1]]), xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1e-6, h = Math.max(...ys) - y0 || 1e-6, k = Math.min((W - pad[0] * 2) / w, (H - pad[1] * 2) / h);
      return P.map(p => [(W - w * k) / 2 + (p[0] - x0) * k, (H - h * k) / 2 + (p[1] - y0) * k]);
    };
    const text = pts => pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
    function mapSet() {
      const el = $('map'), W = el.clientWidth || 600, H = el.clientHeight || 260, l = line(), pts = fit(run.path.map(i => l.stops[i]), W, H, [48, 36]), small = pts.length > 45 || W < 400; el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.style.setProperty('--line', l.color); $('sign').style.setProperty('--line', l.color);
      const road = [...pts]; if (l.loop && s.from === s.to) road.push(pts[0]); const dots = pts.map(p => draw('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: small ? 3 : 4.5, class: 'tp-dot' }));
      const gone = draw('polyline', { class: 'tp-gone' }), train = draw('g', { class: 'tp-train' }); train.append(draw('circle', { r: 13, class: 'tp-car' }), draw('rect', { x: -6, y: -7, width: 12, height: 11, rx: 3, class: 'tp-face' }), draw('rect', { x: -4, y: -5, width: 8, height: 4, rx: 1, class: 'tp-glass' }), draw('path', { d: 'M-4 7l-2 2M4 7l2 2', class: 'tp-leg' }));
      // 역 이름은 길이 뻗은 쪽의 반대편에 적어서 선과 겹치지 않게 한다
      const tag = (p, q, t) => { const dx = p[0] - q[0], dy = p[1] - q[1], half = t.length * 7 + 4, side = Math.abs(dx) > Math.abs(dy) && (dx > 0 ? p[0] + 20 + half * 2 < W : p[0] - 20 - half * 2 > 0), e = draw('text', { x: (side ? p[0] + Math.sign(dx) * 20 : Math.min(W - half, Math.max(half, p[0]))).toFixed(1), y: (p[1] + (side ? 5 : dy > 0 ? 32 : -20)).toFixed(1), class: 'tp-end' + (side ? dx > 0 ? ' is-right' : ' is-left' : '') }); e.textContent = t; return e; };
      el.replaceChildren(draw('polyline', { points: text(road), class: 'tp-road' }), gone, ...dots, ...(run.names.length > 1 && s.from !== s.to ? [tag(pts[0], pts[1], s.from), tag(pts.at(-1), pts.at(-2), s.to)] : [tag(pts[0], [pts[0][0], H / 2], s.from)]), train); map = { pts, dots, gone, train }; mapMove();
    }
    function mapMove() {
      const i = Math.min(map.pts.length - 1, Math.floor(run.pos)), k = run.pos - i, a = map.pts[i], b = map.pts[i + 1] || a, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      map.gone.setAttribute('points', text([...map.pts.slice(0, i + 1), p])); map.train.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`); map.dots.forEach((d, j) => d.classList.toggle('is-past', j <= run.pos + .01));
    }
    function glide() { const d = run.goal - run.pos; run.pos = D.still() || Math.abs(d) < .01 ? run.goal : run.pos + d * .22; mapMove(); if (run.pos !== run.goal) frame = requestAnimationFrame(glide); }
    const rate = () => run.hits + run.wrong ? Math.round(run.hits / (run.hits + run.wrong) * 100) : 100;
    const metroStat = () => stat([['지나온 역', `${run.at || 0}/${run.names.length}`], ['걸린 시간', T.clock(spent())], ['분당 타수', `${spent() < 1 ? 0 : T.speed(run.hits, spent())}타`], ['정확도', rate() + '%']]);
    function metroView(r) {
      const at = Math.min(r.at, run.names.length - 1), n = run.names[at], state = r.done ? [...n].map(() => 1) : T.filled(n, r.part), caret = state.findIndex(v => v !== 1); run.at = r.at; $('mark').textContent = line().mark; letters($('stop'), n, state.map(v => v || undefined), caret);
      if (!r.ok) $('stop').children[Math.max(0, caret)]?.classList.add('is-no'); $('was').textContent = at ? run.names[at - 1] : ''; $('will').textContent = run.names[at + 1] || '';
      // 역 이름을 치는 만큼 앞 역에서 이 역으로 열차가 간다
      run.goal = r.done ? run.names.length - 1 : at ? at - 1 + r.part / T.keys(T.plain(n)).length : 0; cancelAnimationFrame(frame); glide(); metroStat();
    }
    function metroType(value) {
      const r = T.along(run.names, value), k = T.keys(T.plain(value)).length; if (!r.ok && k > seen) run.wrong++; seen = k; run.hits = r.hits; metroView(r);
      if (r.done) { run.end = spent(); finish(); } else say(r.ok ? rival?.key === name() ? `친구 기록은 ${score(rival.score)}예요` : '' : '틀렸어요. 지우고 다시 치세요');
    }

    // ── 떨어지는 낱말 ──
    function rainView(got) { $('drop-now').textContent = got || (run.on ? '낱말 치고 스페이스' : ''); $('drop-now').classList.toggle('is-empty', !got); rainStat(); }
    const rainStat = () => stat([['맞힌 낱말', `${run.got}개`], ['단계', `${run.level}`], ['남은 기회', `${run.life}번`]]);
    function pour() {
      const sky = $('sky'), long = T.rain(run.level).long, busy = new Set(run.drops.map(d => d.word)); if (run.bag.length < 6) run.bag = T.mix(T.WORDS); let i = run.bag.findIndex(w => w.length <= long && !busy.has(w)); if (i < 0) { run.bag = T.mix(T.WORDS); i = run.bag.findIndex(w => w.length <= long && !busy.has(w)); }
      const word = run.bag.splice(i, 1)[0], el = make('span', 'tp-drop', word); sky.append(el); const room = Math.max(0, sky.clientWidth - el.offsetWidth - 16), near = run.drops.filter(d => d.y < .22); let x = 0; for (let k = 0; k < 12; k++) { x = 8 + Math.random() * room; if (near.every(d => x + el.offsetWidth + 8 < d.x || x > d.x + d.w + 8)) break; }
      run.drops.push({ word, el, x, w: el.offsetWidth, y: 0 });
    }
    function fall() {
      const t = now(), dt = Math.min(.1, t - run.prev), r = T.rain(run.level), H = $('sky').clientHeight; run.prev = t; run.wait -= dt; if (run.wait <= 0 || !run.drops.length && run.wait > .4) { pour(); run.wait = r.gap; }
      for (const d of [...run.drops]) { d.y += dt / r.fall; if (d.y >= 1) { d.el.remove(); run.drops.splice(run.drops.indexOf(d), 1); run.life--; stage.classList.remove('is-hit'); void stage.offsetWidth; stage.classList.add('is-hit'); rainStat(); if (!run.life) return finish(); continue; } d.el.style.transform = `translate(${d.x.toFixed(1)}px,${(d.y * (H - 32)).toFixed(1)}px)`; d.el.classList.toggle('is-low', d.y > .72); }
      frame = requestAnimationFrame(fall);
    }
    function rainType(value) {
      const got = value.trim(); if (!/\s/.test(value)) return rainView(value); box.value = ''; if (!got) return rainView('');
      const d = run.drops.filter(d => d.word === got).sort((a, b) => b.y - a.y)[0]; if (d) { d.el.remove(); run.drops.splice(run.drops.indexOf(d), 1); run.got++; run.hits += T.keys(got).length; if (run.got % T.LEVEL_UP === 0) run.level++; } else run.wrong++; rainView('');
    }

    // ── 끝 ──
    function finish() {
      const sec = s.mode === 'speed' ? s.sec : run.end || spent(); clearInterval(tick); if (s.mode !== 'metro') cancelAnimationFrame(frame);
      const hits = run.hits + (s.mode === 'speed' ? run.now || 0 : 0), value = s.mode === 'speed' ? T.speed(hits, sec) : s.mode === 'metro' ? Math.floor(sec * 10) / 10 : run.got, k = name(), old = s.best[k]; run.on = false;
      if (value && (!old || better(value, old))) s.best[k] = value; keep(); const acc = s.mode === 'speed' ? run.tally.rate() : rate(), tpm = T.speed(hits, sec);
      const head = s.mode === 'speed' ? `${s.sec < 60 ? s.sec + '초' : s.sec / 60 + '분'} 동안 분당` : s.mode === 'metro' ? route() : '맞힌 낱말', rows = s.mode === 'speed' ? [['정확도', acc + '%'], ['맞게 친 글자', run.tally.right + '자']] : s.mode === 'metro' ? [['분당 타수', tpm + '타'], ['정확도', acc + '%'], ['지나온 역', run.names.length + '개']] : [['단계', `${run.level}단계`], ['버틴 시간', T.clock(sec)]];
      rows.push(['내 최고 기록', s.best[k] ? score(s.best[k]) : '없음']); const beat = rival?.key === k ? better(value, rival.score) ? `친구 기록 ${score(rival.score)}, 이겼어요` : `친구 기록 ${score(rival.score)}, 다음엔 이길 수 있어요` : old && value && better(value, old) ? `지난 최고 ${score(old)}를 넘었어요` : '';
      last = { mode: s.mode, head, big: score(value), value, rows, name: line().name, mark: line().mark, color: line().color, path: run.path }; $('d-head').textContent = head; $('d-big').textContent = score(value); $('d-say').textContent = beat; $('d-rows').replaceChildren(...rows.map(([a, b]) => { const d = make('div'); d.append(make('dt', '', a), make('dd', '', b)); return d; }));
      say(); box.blur(); box.hidden = true; $('stats').hidden = true; for (const m of MODES) $('v-' + m).hidden = m !== 'metro' || s.mode !== 'metro'; stage.classList.add('is-done'); $('done').hidden = false; $('after').hidden = false; $('again').hidden = true; for (const id of ['save', 'link']) $(id).hidden = !value; paint(); $('retry').focus({ preventScroll: true });
    }
    const route = () => s.from === s.to ? `${s.from}에서 한 바퀴` : `${s.from}에서 ${s.to}까지`;

    // ── 고르는 칸 ──
    function paint() {
      document.querySelectorAll('[data-set]').forEach(b => { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(s[k]) === v); }); for (const m of MODES) $('o-' + m).hidden = m !== s.mode;
      const l = line(); if ($('metro').value !== l.id || !$('from').options.length || $('from').dataset.line !== l.id) { $('metro').value = l.id; for (const id of ['from', 'to']) { $(id).replaceChildren(...l.stops.map(p => new Option(p[0], p[0]))); $(id).dataset.line = l.id; } }
      $('from').value = s.from; $('to').value = s.to; $('way').hidden = !l.loop; $('sum').textContent = `${path().length}개 역`; const b = s.best[name()]; $('best').textContent = b ? `내 최고 기록 ${score(b)}` : '';
    }
    const change = f => { f(); keep(); ready(!matchMedia('(pointer: coarse)').matches); };
    document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.set.split(':'); change(() => { s[k] = typeof blank()[k] === 'number' ? Number(v) : typeof blank()[k] === 'boolean' ? v === 'true' : v; }); }));
    const cities = [...new Set(M.map(l => l.city))]; $('metro').replaceChildren(...cities.map(c => { const g = document.createElement('optgroup'); g.label = c; g.append(...M.filter(l => l.city === c).map(l => new Option(l.name, l.id))); return g; }));
    const all = () => { const l = line(); s.from = l.stops[0][0]; s.to = l.loop ? s.from : l.stops.at(-1)[0]; s.back = false; };
    $('metro').addEventListener('change', () => change(() => { s.line = $('metro').value; all(); }));
    const ends = id => $(id).addEventListener('change', () => change(() => { const other = id === 'from' ? 'to' : 'from', was = s[id]; s[id] = $(id).value; if (s.from === s.to && !line().loop) s[other] = was; s.back = T.shorter(line(), spot(s.from), spot(s.to)) || false; })); ends('from'); ends('to');
    $('flip').addEventListener('click', () => change(() => { [s.from, s.to] = [s.to, s.from]; s.back = line().loop && !s.back; })); $('all').addEventListener('click', () => change(all));

    // ── 치기 ──
    box.addEventListener('input', () => {
      const v = box.value; if (!run || last) return; if (!run.on) { if (!v.trim()) { box.value = ''; return; } seen = 0; begin(); }
      const wrongKey = s.mode !== 'speed' || s.lang === 'ko' ? /[A-Za-z]{2}$/.test(v) : /[ㄱ-ㅎㅏ-ㅣ가-힣]{2}$/.test(v); ({ speed: speedType, metro: metroType, rain: rainType })[s.mode](v); if (last) return;
      if (wrongKey) say(s.mode === 'speed' && s.lang === 'en' ? '한/영 키를 눌러 영어로 바꿔 주세요' : '한/영 키를 눌러 한글로 바꿔 주세요'); else if (s.mode !== 'metro') say();
    });
    box.addEventListener('paste', e => e.preventDefault()); box.addEventListener('drop', e => e.preventDefault());
    // 커서는 늘 맨 끝에 둔다. 가운데를 고치면 순서가 어긋난다
    box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); ready(); } else if (/^(Arrow|Home|End|Page)/.test(e.key)) e.preventDefault(); }); box.addEventListener('focus', () => { box.setSelectionRange(box.value.length, box.value.length); stage.classList.add('is-focus'); if (matchMedia('(pointer: coarse)').matches) setTimeout(() => { if (document.activeElement === box) stage.scrollIntoView({ block: 'start' }); }, 350); }); box.addEventListener('pointerup', () => box.setSelectionRange(box.value.length, box.value.length));
    box.addEventListener('blur', () => { stage.classList.remove('is-focus'); if (run?.on) say('여기를 누르고 이어서 치세요'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && run?.on && s.mode === 'rain') { cancelAnimationFrame(frame); run.held = now(); } else if (run?.held) { run.t0 += now() - run.held; run.prev = now(); run.held = 0; frame = requestAnimationFrame(fall); } });
    $('again').addEventListener('click', () => ready()); $('retry').addEventListener('click', () => ready());
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; if (s.mode === 'metro' && run?.names) mapSet(); });

    // ── 보내기와 그림 ──
    $('link').addEventListener('click', () => D.link($('link'), `${last.head} ${last.big}`, { mode: s.mode, sec: s.sec, lang: s.lang, line: s.line, from: s.from, to: s.to, back: s.back, start: s.start, score: last.value }));
    async function picture() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), W = 1080, css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ds-text').trim() || '#151a23', sub = css.getPropertyValue('--ds-text-mute').trim(), brand = css.getPropertyValue('--ds-text-brand').trim(), metro = last.mode === 'metro'; c.width = c.height = W; await D.ready(last.head + last.big + last.name + last.rows.flat().join('') + '도구팡 타자연습');
      const put = (t, px, py, size, color, weight = 600, align = 'left') => { x.font = D.font(size, weight); x.fillStyle = color; x.textAlign = align; x.fillText(D.fit(x, t, W - 160), px, py); };
      x.fillStyle = css.getPropertyValue('--ds-surface').trim() || '#fff'; x.fillRect(0, 0, W, W); x.textBaseline = 'alphabetic';
      if (metro) {
        put(last.name, 80, 132, 44, last.color); const pts = fit(last.path.map(i => line().stops[i]), W - 160, 420, [30, 30]).map(p => [p[0] + 80, p[1] + 190]); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = last.color; x.lineWidth = 16; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); if (s.from === s.to) x.closePath(); x.stroke();
        pts.forEach((p, i) => { const end = !i || i === pts.length - 1; x.beginPath(); x.arc(p[0], p[1], end ? 15 : 5, 0, 7); x.fillStyle = css.getPropertyValue('--ds-surface').trim() || '#fff'; x.fill(); if (end) { x.lineWidth = 8; x.stroke(); } });
      } else put('도구팡 타자연습', 80, 132, 44, sub);
      const y = metro ? 740 : 440; put(last.head, 80, y - 20, 46, ink); put(last.big, 80, y + 130, 150, metro ? last.color : brand, 700); put(last.rows.slice(0, 2).map(r => r.join(' ')).join(' · '), 80, y + 206, 38, sub, 500); put('tool.pangpang.me/typing', 80, 1012, 34, sub, 500); return c;
    }
    $('save').addEventListener('click', async () => D.image($('save'), await picture(), `타자연습_${last.big.replace(/\s/g, '')}.png`));
    ready(!matchMedia('(pointer: coarse)').matches); root.TypingUI.now = { get s() { return s; }, get run() { return run; }, get last() { return last; }, set: o => { s = read(o); ready(false); }, type: v => { box.value = v; box.dispatchEvent(new Event('input', { bubbles: true })); }, finish, picture };
  }
  root.TypingUI = { read, start };
})(self);
