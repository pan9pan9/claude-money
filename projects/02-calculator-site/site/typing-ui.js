// 타자연습 화면. 셈은 typing.js, 노선은 metro.js, 그림 저장과 링크는 draw.js, 모양은 design-system/tools/typing.css
(root => {
  const T = root.Typing, M = root.METRO, D = root.Draw, P = root.Party.sound, BOOK = root.TYPING_TEXT, KEY = 'toolpang-typing', $ = id => document.getElementById(id), SVG = 'http://www.w3.org/2000/svg';
  const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
  const draw = (tag, at) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const MODES = ['speed', 'keys', 'long', 'metro', 'rain'], STAGE = { base: '기본 자리', up: '윗줄', down: '아랫줄', shift: '시프트', all: '섞어서', weak: '약한 글자' }, STEPS = ['base', 'up', 'down', 'all', 'shift'], TIMES = [30, 60, 180], START = [1, 4, 7], whole = n => Number.isInteger(n) && n > 0 && n < 1e6;
  const blank = () => ({ v: 1, mode: 'speed', sec: 60, lang: 'ko', line: '2', from: '강남', to: '홍대입구', back: false, start: 1, stage: 'base', book: { ko: 'hare', en: 'alice' }, mine: '', board: false, best: {}, log: {}, slips: { ko: {}, en: {} }, day: null });
  const date = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'), LOG = 20;
  // 저장해 둔 것과 링크로 받은 것은 아는 값만 받는다
  function read(o) {
    const s = blank(); if (!o || typeof o !== 'object') return s; if (MODES.includes(o.mode)) s.mode = o.mode; if (TIMES.includes(o.sec)) s.sec = o.sec; if (o.lang === 'en') s.lang = 'en'; if (START.includes(o.start)) s.start = o.start;
    const l = M.find(l => l.id === o.line), has = n => l?.stops.some(p => p[0] === n); if (l && has(o.from) && has(o.to) && (l.loop || o.from !== o.to)) { s.line = l.id; s.from = o.from; s.to = o.to; s.back = l.loop && o.back === true; }
    if (Object.hasOwn(STAGE, o.stage)) s.stage = o.stage; if (o.board === true) s.board = true; if (typeof o.mine === 'string') s.mine = o.mine.slice(0, 5000);
    for (const g of ['ko', 'en']) { if (o.book?.[g] === 'mine' || BOOK.some(b => b.id === o.book?.[g] && b.lang === g)) s.book[g] = o.book[g]; for (const [k, v] of Object.entries(o.slips?.[g] || {})) if ([...k].length === 1 && Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n >= 0) && v[1] <= v[0]) s.slips[g][k] = [...v]; }
    const good = n => Number.isFinite(n) && n > 0 && n < 1e6, name = k => /^[a-z][\w:가-힣.·]{1,60}$/.test(k); for (const k in o.best || {}) if (name(k) && good(o.best[k])) s.best[k] = o.best[k]; for (const k in o.log || {}) if (name(k) && Array.isArray(o.log[k])) s.log[k] = o.log[k].filter(good).slice(-LOG);
    if (/^\d{4}-\d\d-\d\d$/.test(o.day?.d) && whole(o.day.n) && whole(o.day.run)) s.day = { d: o.day.d, n: o.day.n, run: o.day.run }; return s;
  }

  function start() {
    let s = read(D.kept(KEY)), rival = null; const box = $('type'), stage = $('stage');
    { const g = D.given(); if (g && MODES.includes(g.mode) && whole(Math.round(g.score))) { const own = s; s = read(g); for (const k of ['best', 'log', 'slips', 'day', 'mine', 'board']) s[k] = own[k]; rival = { key: name(), score: g.score }; } }
    let run = null, last = null, tick = 0, frame = 0, seen = 0, heard = 0;
    const keep = () => D.keep(KEY, s), line = () => M.find(l => l.id === s.line), spot = n => line().stops.findIndex(p => p[0] === n), path = () => T.ride(line(), spot(s.from), spot(s.to), s.back);
    function name() { return s.mode === 'speed' ? `s:${s.sec}:${s.lang}` : s.mode === 'metro' ? `m:${s.line}:${s.from}:${s.to}:${s.back ? 1 : 0}` : s.mode === 'keys' ? `k:${s.stage}:${s.lang}` : s.mode === 'long' ? `t:${s.book[s.lang]}:${s.lang}` : `r:${s.start}`; }
    const say = (t = '') => { if ($('say').textContent !== t) $('say').textContent = t; }, stat = list => { $('stats').replaceChildren(...list.map(([k, v]) => { const d = make('div'); d.append(make('dt', '', k), make('dd', '', v)); return d; })); };
    const score = n => s.mode === 'rain' ? `${n}개` : s.mode === 'metro' ? T.clock(n) : `${n}타`, better = (a, b) => s.mode === 'metro' ? a < b : a > b, now = () => performance.now() / 1000;

    // 글자를 한 칸씩 그린다. state: 1 맞음, 0 틀림, .5 쓰는 중, 없음 아직
    const letters = (el, text, state, caret, live) => el.replaceChildren(...[...text].map((c, i) => { const e = make('span', state[i] === 1 ? 'is-ok' : state[i] === 0 ? 'is-no' : state[i] === .5 ? 'is-half' : '', live?.at === i ? live.c : c); if (i === caret) e.classList.add('is-now'); return e; }));

    // ── 새로 시작할 자리를 차린다 ──
    function ready(focus = true) {
      clearInterval(tick); cancelAnimationFrame(frame); box.value = ''; last = null; $('done').hidden = true; for (const m of MODES) $('v-' + m).hidden = m !== s.mode; $('stats').hidden = false; $('bar').hidden = s.mode === 'metro' || s.mode === 'rain'; bar(0); box.hidden = false; $('after').hidden = true; $('again').hidden = true; stage.classList.remove('is-done');
      run = { t0: 0, on: false, tally: T.tally(), hits: 0, wrong: 0, bad: 0, row: 0, slips: {} }; seen = heard = 0;
      if (s.mode === 'speed') { run.list = T.mix(s.lang === 'ko' ? T.KO : T.EN); run.i = 0; speedView(); }
      if (s.mode === 'long') { run.body = passage(); run.list = run.body.flat(); run.i = 0; pageSet(); speedView(); }
      if (s.mode === 'keys') { run.list = T.drill(s.stage, s.lang, { only: T.weak(s.slips[s.lang], s.lang) }); run.i = 0; run.missed = false; keysView(); }
      if (s.mode === 'metro') { run.path = path(); run.names = run.path.map(i => line().stops[i][0]); run.pos = run.goal = 0; mapSet(); metroView(T.along(run.names, '')); }
      if (s.mode === 'rain') { run.level = s.start; run.got = 0; run.life = 5; run.drops = []; run.bag = []; run.wait = .2; run.prev = 0; $('sky').replaceChildren(); rainView(''); } boardShow();
      say(rival?.key === name() ? `친구 기록은 ${score(rival.score)}예요. 이겨 보세요` : s.mode === 'rain' ? '아무 글자나 치면 시작해요. 낱말을 치고 스페이스나 엔터를 누르세요' : s.mode === 'keys' ? guide() : '치기 시작하면 시간을 재요'); paint();
      if (focus) box.focus({ preventScroll: true });
    }
    function begin() { run.on = true; run.t0 = now(); $('again').hidden = false; if (s.mode === 'rain') { say(); run.prev = now(); frame = requestAnimationFrame(fall); } else { tick = setInterval(beat, 100); if (s.mode !== 'keys' && (s.mode !== 'metro' || rival?.key !== name())) say(); } }
    const spent = () => run.on ? now() - run.t0 : 0;
    function beat() { if (s.mode === 'speed') { if (spent() >= s.sec) return finish(); speedStat(); } else if (s.mode === 'keys') keysStat(); else if (s.mode === 'long') speedStat(); else metroStat(); }
    const bar = k => { $('bar').firstChild.style.transform = `scaleX(${Math.min(1, Math.max(0, k)).toFixed(3)})`; };

    // ── 타수 재기 ──
    const speedStat = () => { const sec = spent(), long = s.mode === 'long'; bar(long ? run.i / run.list.length : sec / s.sec); stat([long ? ['걸린 시간', T.clock(sec)] : ['남은 시간', `${Math.max(0, Math.ceil(s.sec - sec))}초`], ['분당 타수', `${sec < 1 ? 0 : T.speed(run.hits + (run.now || 0), sec)}타`], ['정확도', run.tally.rate() + '%']]); };
    function speedView(got = '') {
      const long = s.mode === 'long', want = run.list[run.i], c = T.check(want, got); run.now = c.hits; const n = Math.min([...got].length, [...want].length), marks = [...c.marks]; if (c.live) marks[n - 1] = .5;
      const wrong = marks.filter(m => m === 0).length; if (wrong > run.bad) { run.row = 0; if (run.on) P.bad(); } run.bad = wrong; letters(long ? run.lines[run.i] : $('line'), want, marks, c.live ? n - 1 : n, c.live ? { at: n - 1, c: [...got][n - 1] } : null); if (long) pageMove(); else $('next').textContent = run.list[(run.i + 1) % run.list.length]; aimKey(T.press(want, got)); speedStat();
    }
    function speedType(value) {
      const want = run.list[run.i], size = [...want].length, got = value.replace(/^\s+/, '').replace(/\n/g, ' '), n = [...got].length, full = n > size || n === size && [...got][size - 1] === [...want][size - 1] && !T.open(want);
      run.tally.see(want, got, full); if (!full) return speedView(got);
      const c = T.check(want, [...got].slice(0, size).join('')); run.hits += c.hits; run.now = 0; run.tally.next(); run.i++; box.value = ''; heard = 0; if (c.marks.every(Boolean)) P.step(run.row++ * 2); else run.row = 0; run.bad = 0; if (s.mode === 'long') letters(run.lines[run.i - 1], want, c.marks, -1);
      if (run.i === run.list.length) { if (s.mode === 'long') { run.end = spent(); return finish(); } run.list = T.mix(run.list); run.i = 0; } speedView();
    }

    // ── 긴 글 ── 글 전체를 보여 주고 문장 하나씩 받는다. 셈은 타수 재기와 같다
    const book = () => BOOK.find(b => b.id === s.book[s.lang]), passage = () => { const b = book(); if (b) return b.body; const own = T.cut(s.mine); return own.length ? own : [['여기에 치고 싶은 글을 넣으세요.']]; };
    function pageSet() { let i = 0; run.lines = []; $('page').replaceChildren(...run.body.map(p => { const e = make('p'); p.forEach(t => { const x = make('span', '', t); run.lines[i++] = x; e.append(x, ' '); }); return e; })); $('page').scrollTop = 0; }
    function pageMove() { run.lines.forEach((x, i) => { x.className = i === run.i ? 'is-line' : i < run.i ? 'is-past' : ''; }); const e = run.lines[run.i], v = $('page'), top = e.offsetTop - v.clientHeight / 2 + Math.min(e.offsetHeight, v.clientHeight * .7) / 2; if (Math.abs(v.scrollTop - top) > 2) v.scrollTo({ top, behavior: D.still() ? 'auto' : 'smooth' }); }

    // ── 자리 연습 ── 글쇠를 하나씩 누른다. 컴퓨터는 누른 글쇠의 자리(code)로 알아보니 한/영이 어느 쪽이어도 된다
    const ROW = 10, guide = () => { const k = T.find(run.list[run.i], s.lang); if (!k) return ''; const f = T.FINGER[k.key.finger]; return k.shift ? `${f} 손가락, ${k.key.finger < 4 ? '오른쪽' : '왼쪽'} 시프트와 함께` : `${f} 손가락`; };
    const keysStat = () => { bar(run.i / run.list.length); stat([['남은 글쇠', `${run.list.length - run.i}개`], ['분당 타수', `${spent() < 1 ? 0 : T.speed(run.i, spent())}타`], ['이어서 맞힘', `${run.row}개`]]); };
    function keysView() { const from = Math.floor(run.i / ROW) * ROW, part = run.list.slice(from, from + ROW); letters($('drill'), part.join(''), part.map((_, i) => from + i < run.i ? 1 : undefined), run.i - from); aimKey(run.list[run.i]); keysStat(); if (run.on) say(guide()); }
    function keysHit(c) {
      if (!run || last || s.mode !== 'keys') return; if (!run.on) begin(); const want = run.list[run.i], ok = c === want; if (!ok) { if (!run.missed) { run.wrong++; T.bump(run.slips, want, true); } run.missed = true; run.row = 0; P.bad(); flash(c, 'is-bad'); return keysView(); }
      if (!run.missed) { run.hits++; T.bump(run.slips, want, false); run.row++; } run.missed = false; run.i++; flash(c, 'is-hit'); if (run.i === run.list.length) { run.end = spent(); return finish(); } if (run.i % ROW) P.tick(); else P.step(run.i / ROW * 3); keysView();
    }

    // ── 자판 그림 ──
    const caps = new Map(), wanted = () => s.mode === 'keys' || s.board && (s.mode === 'speed' || s.mode === 'long');
    { const cap = (x, row, w, name) => { const e = make('span', 'tp-cap', name); e.style.setProperty('--x', x); e.style.setProperty('--r', row); e.style.setProperty('--w', w); $('keys').append(e); return e; }; for (const k of T.BOARD) { caps.set(k.code, cap(k.x, k.row, 1, '')); if (/^Key[FJ]$/.test(k.code)) caps.get(k.code).classList.add('is-home'); } caps.set('ShiftLeft', cap(0, 2, 1.25, 'Shift')); caps.set('ShiftRight', cap(11.25, 2, 1.25, 'Shift')); caps.set('Space', cap(3.25, 3, 5, '')); for (const [x, row, w] of [[10.5, 0, 1], [11.5, 0, 1], [10.75, 1, 1.75]]) cap(x, row, w, '').classList.add('is-dim'); }
    function boardShow() { const on = wanted(); $('keys').hidden = !on; stage.classList.toggle('has-keys', on); }
    // 다음에 누를 글쇠를 켠다. null이면 지울 때
    function aimKey(c) { if (!wanted()) return; const k = c && T.find(c, s.lang), up = !!k?.shift; for (const b of T.BOARD) caps.get(b.code).textContent = s.lang === 'en' ? up ? b.en.toUpperCase() : b.en : up ? b.up : b.ko; for (const e of caps.values()) e.classList.remove('is-aim'); if (!k) return; caps.get(k.key.code)?.classList.add('is-aim'); if (up) caps.get(k.key.finger < 4 ? 'ShiftRight' : 'ShiftLeft').classList.add('is-aim'); }
    function flash(c, cls) { const e = caps.get((T.find(c, s.lang) || T.find(c, 'en'))?.key.code); if (!e || D.still()) return; e.classList.remove('is-bad', 'is-hit'); void e.offsetWidth; e.classList.add(cls); }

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
      const r = T.along(run.names, value), k = T.keys(T.plain(value)).length, was = run.at; if (!r.ok && k > seen) { run.wrong++; T.bump(run.slips, r.next, true); P.bad(); } else if (r.ok && k > seen) T.bump(run.slips, T.keys(T.plain(value)).at(-1), false); seen = k; run.hits = r.hits; metroView(r); if (r.at > was && !r.done) P.step(r.at);
      if (r.done) { run.end = spent(); finish(); } else say(r.ok ? rival?.key === name() ? `친구 기록은 ${score(rival.score)}예요` : '' : '틀렸어요. 지우고 다시 치세요');
    }

    // ── 떨어지는 낱말 ──
    function rainView(got) { $('drop-now').textContent = got || (run.on ? '낱말 치고 스페이스' : ''); $('drop-now').classList.toggle('is-empty', !got); const k = T.keys(got.trim()); for (const d of run.drops) d.el.classList.toggle('is-near', !!k && T.keys(d.word).startsWith(k)); rainStat(); }
    const rainStat = () => stat([['맞힌 낱말', `${run.got}개`], ['단계', `${run.level}`], ['남은 기회', `${run.life}번`]]);
    function pour() {
      const sky = $('sky'), long = T.rain(run.level).long, busy = new Set(run.drops.map(d => d.word)); if (run.bag.length < 6) run.bag = T.mix(T.WORDS); let i = run.bag.findIndex(w => w.length <= long && !busy.has(w)); if (i < 0) { run.bag = T.mix(T.WORDS); i = run.bag.findIndex(w => w.length <= long && !busy.has(w)); }
      const word = run.bag.splice(i, 1)[0], el = make('span', 'tp-drop', word); sky.append(el); const room = Math.max(0, sky.clientWidth - el.offsetWidth - 16), near = run.drops.filter(d => d.y < .22); let x = 0; for (let k = 0; k < 12; k++) { x = 8 + Math.random() * room; if (near.every(d => x + el.offsetWidth + 8 < d.x || x > d.x + d.w + 8)) break; }
      run.drops.push({ word, el, x, w: el.offsetWidth, y: 0 });
    }
    function fall() {
      const t = now(), dt = Math.min(.1, t - run.prev), r = T.rain(run.level), H = $('sky').clientHeight; run.prev = t; run.wait -= dt; if (run.wait <= 0 || !run.drops.length && run.wait > .4) { pour(); run.wait = r.gap; }
      for (const d of [...run.drops]) { d.y += dt / r.fall; if (d.y >= 1) { d.el.remove(); run.drops.splice(run.drops.indexOf(d), 1); run.life--; run.row = 0; P.bad(); stage.classList.remove('is-hit'); void stage.offsetWidth; stage.classList.add('is-hit'); rainStat(); if (!run.life) return finish(); continue; } d.el.style.transform = `translate(${d.x.toFixed(1)}px,${(d.y * (H - 32)).toFixed(1)}px)`; d.el.classList.toggle('is-low', d.y > .72); }
      frame = requestAnimationFrame(fall);
    }
    function rainType(value) {
      const got = value.trim(); if (!/\s/.test(value)) return rainView(value); box.value = ''; if (!got) return rainView('');
      const d = run.drops.filter(d => d.word === got).sort((a, b) => b.y - a.y)[0]; if (d) { run.drops.splice(run.drops.indexOf(d), 1); d.el.classList.add('is-gone'); setTimeout(() => d.el.remove(), D.still() ? 0 : 260); run.got++; run.hits += T.keys(got).length; if (run.got % T.LEVEL_UP === 0) { run.level++; P.good(); say(`${run.level}단계, 조금 더 빨라져요`); clearTimeout(run.hush); run.hush = setTimeout(() => { if (run.on) say(); }, 1800); } else P.step(run.row++); } else { run.wrong++; run.row = 0; P.bad(); } heard = 0; rainView('');
    }

    // ── 끝 ──
    function finish() {
      const sec = s.mode === 'speed' ? s.sec : run.end || spent(), text = s.mode === 'speed' || s.mode === 'long'; clearInterval(tick); if (s.mode !== 'metro') cancelAnimationFrame(frame);
      const hits = run.hits + (text ? run.now || 0 : 0), value = text ? T.speed(hits, sec) : s.mode === 'keys' ? T.speed(run.i, sec) : s.mode === 'metro' ? Math.floor(sec * 10) / 10 : run.got, k = name(), old = s.best[k]; run.on = false;
      // 기록을 쌓는다: 최고 기록, 지난 스무 번, 자주 틀린 글쇠, 날마다 이어서
      const top = !!value && (!old || better(value, old)), fresh = text ? run.tally.slips : run.slips; if (top) s.best[k] = value; if (value) { (s.log[k] ||= []).push(value); s.log[k] = s.log[k].slice(-LOG); s.day = T.day(s.day, date()); } T.pile(s.slips[s.mode === 'metro' ? 'ko' : s.lang], fresh); keep();
      const acc = text ? run.tally.rate() : rate(), tpm = T.speed(hits, sec), won = rival?.key === k && better(value, rival.score);
      const head = s.mode === 'speed' ? `${s.sec < 60 ? s.sec + '초' : s.sec / 60 + '분'} 동안 분당` : s.mode === 'metro' ? route() : s.mode === 'long' ? `${book()?.name || '내 글'} 분당` : s.mode === 'keys' ? `${STAGE[s.stage]} 분당` : '맞힌 낱말', rows = s.mode === 'speed' ? [['정확도', acc + '%'], ['맞게 친 글자', run.tally.right + '자']] : s.mode === 'metro' ? [['분당 타수', tpm + '타'], ['정확도', acc + '%'], ['지나온 역', run.names.length + '개']] : s.mode === 'long' || s.mode === 'keys' ? [['정확도', acc + '%'], ['걸린 시간', T.clock(sec)]] : [['단계', `${run.level}단계`], ['버틴 시간', T.clock(sec)]];
      rows.push(['내 최고 기록', s.best[k] ? score(s.best[k]) : '없음']); const beat = rival?.key === k ? won ? `친구 기록 ${score(rival.score)}, 이겼어요` : `친구 기록 ${score(rival.score)}, 다음엔 이길 수 있어요` : top && old ? `지난 최고 ${score(old)}를 넘었어요` : text && s.best[k] ? `다음 목표는 ${T.aim(s.best[k])}타` : '';
      last = { mode: s.mode, head, big: score(value), value, rows, name: line().name, mark: line().mark, color: line().color, path: run.path }; $('d-head').textContent = head; $('d-big').textContent = score(value); $('d-say').textContent = beat; $('d-say').classList.toggle('is-calm', !won && !(top && old)); $('d-rows').replaceChildren(...rows.map(([a, b]) => { const d = make('div'); d.append(make('dt', '', a), make('dd', '', b)); return d; }));
      trail(s.log[k] || []); more(fresh, acc); say(); box.blur(); box.hidden = $('stats').hidden = $('bar').hidden = $('keys').hidden = true; for (const m of MODES) $('v-' + m).hidden = m !== 'metro' || s.mode !== 'metro'; stage.classList.add('is-done'); $('done').hidden = false; $('after').hidden = false; $('again').hidden = true; $('save').hidden = !value; $('link').hidden = !value || s.mode === 'long' && !book() || s.mode === 'keys' && s.stage === 'weak'; paint(); $('retry').focus({ preventScroll: true });
      if (won || top && old || s.mode === 'keys' && acc >= 97) { P.win(); root.Party.confetti(stage); } else if (s.mode === 'rain' && value < (old || 0)) P.lose(); else P.good();
    }
    // 같은 연습의 지난 기록. 위로 갈수록 좋은 기록이다
    function trail(l) {
      const e = $('trail'); e.hidden = l.length < 3; if (e.hidden) return; const W = 320, H = 64, up = s.mode === 'metro' ? -1 : 1, v = l.map(n => n * up), lo = Math.min(...v), hi = Math.max(...v), pts = v.map((n, i) => [8 + i / (v.length - 1) * (W - 16), hi === lo ? H / 2 : H - 8 - (n - lo) / (hi - lo) * (H - 16)]);
      e.querySelector('svg').replaceChildren(draw('polyline', { points: text(pts), class: 'tp-trace' }), ...pts.map((p, i) => draw('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: i === pts.length - 1 ? 5 : 2.5, class: i === pts.length - 1 ? 'tp-here' : 'tp-was' }))); $('trail-say').textContent = `지난 ${l.length}번의 기록. 위로 갈수록 좋아요`;
    }
    // 끝나고 이어서 할 것: 자리 연습은 다음 단계, 나머지는 자주 틀린 글쇠
    let then = null; function more(fresh, acc) {
      const lang = s.mode === 'metro' ? 'ko' : s.lang, miss = Object.entries(fresh).filter(([k, v]) => v[1] && /[^,.;]/.test(k)).sort((a, b) => b[1][1] - a[1][1]).slice(0, 4).map(([k]) => k), ready = T.weak(s.slips[lang], lang).length > 0, at = STEPS.indexOf(s.stage), next = s.mode === 'keys' && acc >= 90 && at >= 0 ? STEPS[at + 1] : '';
      $('missed').textContent = miss.length && s.mode !== 'rain' ? `틀린 글쇠 ${miss.join(' ')}` : ''; then = next ? { stage: next, lang } : ready && !matchMedia('(pointer: coarse)').matches && s.stage + s.mode !== 'weakkeys' && s.mode !== 'rain' ? { stage: 'weak', lang } : null; $('then').hidden = !then; if (then) $('then').textContent = next ? `다음은 ${STAGE[next]}` : '약한 글자만 연습하기';
    }
    const route = () => s.from === s.to ? `${s.from}에서 한 바퀴` : `${s.from}에서 ${s.to}까지`;

    // ── 고르는 칸 ──
    function paint() {
      document.querySelectorAll('[data-set]').forEach(b => { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(s[k]) === v); }); for (const m of MODES) $('o-' + m).hidden = m !== s.mode; $('o-lang').hidden = !['speed', 'keys', 'long'].includes(s.mode); $('o-board').hidden = !['speed', 'long'].includes(s.mode); { const v = s.book[s.lang], list = [...BOOK.filter(b => b.lang === s.lang).map(b => [b.id, b.name]), ['mine', '내 글 넣기']]; $('book').replaceChildren(...list.map(([id, t]) => new Option(t, id))); $('book').value = v; $('by').textContent = book()?.by || ''; $('o-mine').hidden = v !== 'mine'; } { const w = document.querySelector('[data-set="stage:weak"]'), l = T.weak(s.slips[s.lang], s.lang); w.disabled = !l.length && s.stage !== 'weak'; $('weak').textContent = l.length ? `자주 틀리는 글쇠 ${l.join(' ')}` : '더 치면 자주 틀리는 글쇠가 모여요'; }
      const l = line(); if ($('metro').value !== l.id || !$('from').options.length || $('from').dataset.line !== l.id) { $('metro').value = l.id; for (const id of ['from', 'to']) { $(id).replaceChildren(...l.stops.map(p => new Option(p[0], p[0]))); $(id).dataset.line = l.id; } }
      $('from').value = s.from; $('to').value = s.to; $('way').hidden = !l.loop; $('sum').textContent = `${path().length}개 역`; const b = s.best[name()]; $('best').textContent = b ? `내 최고 기록 ${score(b)}` : ''; $('days').textContent = s.day && [date(), date(new Date(Date.now() - 864e5))].includes(s.day.d) ? [s.day.run > 1 ? `${s.day.run}일째 이어서 연습하고 있어요` : '', s.day.d === date() ? `오늘 ${s.day.n}번 했어요` : ''].filter(Boolean).join('. ') : '';
    }
    const change = f => { f(); keep(); ready(!matchMedia('(pointer: coarse)').matches); };
    document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => { if (b.dataset.set.startsWith('board:')) { s.board = b.dataset.set === 'board:true'; keep(); paint(); boardShow(); if (!last && run) { if (s.mode === 'long' || s.mode === 'speed') aimKey(T.press(run.list[run.i], box.value.replace(/^\s+/, ''))); box.focus({ preventScroll: true }); } return; } const [k, v] = b.dataset.set.split(':'); change(() => { s[k] = typeof blank()[k] === 'number' ? Number(v) : typeof blank()[k] === 'boolean' ? v === 'true' : v; }); }));
    $('book').addEventListener('change', () => { change(() => { s.book[s.lang] = $('book').value; }); if ($('book').value === 'mine') $('own').focus(); }); $('own').value = s.mine; let calm; $('own').addEventListener('input', () => { clearTimeout(calm); calm = setTimeout(() => { s.mine = $('own').value; keep(); ready(false); }, 250); });
    $('then').addEventListener('click', () => change(() => { s.mode = 'keys'; s.stage = then.stage; s.lang = then.lang; }));
    const cities = [...new Set(M.map(l => l.city))]; $('metro').replaceChildren(...cities.map(c => { const g = document.createElement('optgroup'); g.label = c; g.append(...M.filter(l => l.city === c).map(l => new Option(l.name, l.id))); return g; }));
    const all = () => { const l = line(); s.from = l.stops[0][0]; s.to = l.loop ? s.from : l.stops.at(-1)[0]; s.back = false; };
    $('metro').addEventListener('change', () => change(() => { s.line = $('metro').value; all(); }));
    const ends = id => $(id).addEventListener('change', () => change(() => { const other = id === 'from' ? 'to' : 'from', was = s[id]; s[id] = $(id).value; if (s.from === s.to && !line().loop) s[other] = was; s.back = T.shorter(line(), spot(s.from), spot(s.to)) || false; })); ends('from'); ends('to');
    $('flip').addEventListener('click', () => change(() => { [s.from, s.to] = [s.to, s.from]; s.back = line().loop && !s.back; })); $('all').addEventListener('click', () => change(all));

    // ── 치기 ──
    box.addEventListener('input', () => {
      const v = box.value; if (!run || last) return; if (s.mode === 'keys') { if (run.press) { seen = [...(s.lang === 'en' ? v : T.keys(v))].length; return; } const k = [...(s.lang === 'en' ? v : T.keys(v))].filter(c => c !== '\n'); if (k.length > seen) for (const c of k.slice(seen)) keysHit(c); seen = k.length; return; } if (!run.on) { if (!v.trim()) { box.value = ''; return; } begin(); }
      { const k = T.keys(v).length; if (k > heard && s.mode !== 'rain') P.hit(.12, 1900); heard = k; }
      const text = s.mode === 'speed' || s.mode === 'long', wrongKey = !text || s.lang === 'ko' ? /[A-Za-z]{2}$/.test(v) : /[ㄱ-ㅎㅏ-ㅣ가-힣]{2}$/.test(v); ({ speed: speedType, long: speedType, metro: metroType, rain: rainType })[s.mode](v); if (last) return;
      if (wrongKey) say(text && s.lang === 'en' ? '한/영 키를 눌러 영어로 바꿔 주세요' : '한/영 키를 눌러 한글로 바꿔 주세요'); else if (!['metro', 'keys', 'rain'].includes(s.mode)) { const w = run.list[run.i]; say(T.open(w) && [...v].length >= [...w].length ? '스페이스를 누르면 다음으로 넘어가요' : ''); }
    });
    box.addEventListener('paste', e => e.preventDefault()); box.addEventListener('drop', e => e.preventDefault());
    // 커서는 늘 맨 끝에 둔다. 가운데를 고치면 순서가 어긋난다
    box.addEventListener('keydown', e => { if (s.mode === 'keys' && run && !last && !e.ctrlKey && !e.metaKey && !e.altKey) { const k = T.BOARD.find(k => k.code === e.code); if (k) { e.preventDefault(); run.press = true; if (!e.repeat) keysHit(s.lang === 'en' ? e.shiftKey !== e.getModifierState('CapsLock') ? k.en.toUpperCase() : k.en : e.shiftKey ? k.up : k.ko); return; } } if (e.key === 'Escape') { e.preventDefault(); ready(); } else if (/^(Arrow|Home|End|Page)/.test(e.key)) e.preventDefault(); }); box.addEventListener('focus', () => { box.setSelectionRange(box.value.length, box.value.length); stage.classList.add('is-focus'); if (matchMedia('(pointer: coarse)').matches) setTimeout(() => { if (document.activeElement === box) stage.scrollIntoView({ block: 'start' }); }, 350); }); box.addEventListener('pointerup', () => box.setSelectionRange(box.value.length, box.value.length));
    box.addEventListener('blur', () => { stage.classList.remove('is-focus'); if (run?.on) say('여기를 누르고 이어서 치세요'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && run?.on && s.mode === 'rain') { cancelAnimationFrame(frame); run.held = now(); } else if (run?.held) { run.t0 += now() - run.held; run.prev = now(); run.held = 0; frame = requestAnimationFrame(fall); } });
    $('again').addEventListener('click', () => ready()); $('retry').addEventListener('click', () => ready());
    let wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; if (s.mode === 'metro' && run?.names) mapSet(); });

    // ── 보내기와 그림 ──
    $('link').addEventListener('click', () => D.link($('link'), `${last.head} ${last.big}`, { mode: s.mode, sec: s.sec, lang: s.lang, line: s.line, from: s.from, to: s.to, back: s.back, start: s.start, stage: s.stage, book: s.book, score: last.value }));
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
    root.Party.button(); ready(!matchMedia('(pointer: coarse)').matches); root.TypingUI.now = { get s() { return s; }, get run() { return run; }, get last() { return last; }, set: o => { s = read(o); $('own').value = s.mine; ready(false); }, key: keysHit, type: v => { box.value = v; box.dispatchEvent(new Event('input', { bubbles: true })); }, finish, picture };
  }
  root.TypingUI = { read, start };
})(self);
