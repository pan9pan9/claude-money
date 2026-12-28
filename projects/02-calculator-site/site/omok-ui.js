// 오목 화면. 규칙과 컴퓨터 상대는 omok.js, 모양은 design-system/tools/game.css
(root => {
  const O = typeof module !== 'undefined' ? require('./omok.js') : root.Omok, { N, SIZE } = O, KEY = 'toolpang-omok', $ = id => document.getElementById(id), PAD = .3, LEVEL = { easy: '쉬움', normal: '보통', hard: '어려움', best: '최강' }, STONE = ['', '흑', '백'];
  const blank = () => ({ v: 1, vs: 'bot', level: 'normal', me: 1, rule: 'renju', moves: [], rec: {} });
  // 저장해 둔 것은 모양이 맞는 것만 받는다. 규칙에 어긋난 판이면 새 판으로
  function read(o) {
    const s = blank(); if (!o || o.v !== 1) return s; if (o.vs === 'two') s.vs = 'two'; if (LEVEL[o.level]) s.level = o.level; if (o.me === 2) s.me = 2; if (o.rule === 'free') s.rule = 'free';
    for (const k in LEVEL) if (Array.isArray(o.rec?.[k]) && o.rec[k].length === 3 && o.rec[k].every(n => Number.isInteger(n) && n >= 0)) s.rec[k] = [...o.rec[k]];
    if (Array.isArray(o.moves) && o.moves.every(p => Number.isInteger(p) && p >= 0 && p < SIZE) && new Set(o.moves).size === o.moves.length) s.moves = [...o.moves]; return s;
  }
  const SVG = 'http://www.w3.org/2000/svg', el = (tag, at = {}, ...kids) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; }, mid = p => [p % N + .5, (p / N | 0) + .5];

  if (typeof module !== 'undefined') { module.exports = { read }; return; }
  root.OmokUI = { read, start };
  function start() {
    let s = blank(); try { s = read(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* 저장된 것이 없거나 깨졌다 */ }
    const host = $('board'); let b, end = null, view = null, busy = 0, spot = -1, cursor = -1, hint = -1, tell = '', worker, job = 0, wait;
    const turn = () => s.moves.length % 2 + 1, mine = () => s.vs === 'two' || turn() === s.me, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 저장 공간 없음 */ } };
    // 끝났는지 다시 센다. { c 이긴 돌(0 비김), line 다섯 칸 }
    function judge() { b = O.board(s.moves); const p = s.moves.at(-1), line = p === undefined ? null : O.won(b, p, s.rule); end = line ? { c: b[p], line } : s.moves.length === SIZE ? { c: 0, line: [] } : null; }
    const count = sign => { if (!end || s.vs === 'two') return; const r = s.rec[s.level] ||= [0, 0, 0], k = end.c === 0 ? 2 : end.c === s.me ? 0 : 1; r[k] = Math.max(0, r[k] + sign); };

    // ---- 판 ----
    const grid = Array.from({ length: N }, (_, i) => `M.5 ${i + .5}H${N - .5}M${i + .5} .5V${N - .5}`).join(''), marks = el('g'), stones = el('g'), over = el('g');
    const ball = (id, a, z) => el('radialGradient', { id, cx: '.36', cy: '.3', r: '.8' }, el('stop', { offset: 0, class: a }), el('stop', { offset: 1, class: z }));
    host.append(el('svg', { viewBox: `${-PAD} ${-PAD} ${N + PAD * 2} ${N + PAD * 2}`, 'aria-hidden': true }, el('defs', {}, ball('omok-1', 'gm-b1', 'gm-b2'), ball('omok-2', 'gm-w1', 'gm-w2')), el('path', { d: grid, class: 'gm-grid' }), ...[48, 56, 112, 168, 176].map(p => el('circle', { cx: mid(p)[0], cy: mid(p)[1], r: .11, class: 'gm-star' })), marks, stones, over));
    const stone = (p, c, cls = '') => el('g', { class: `gm-stone ${cls}`, transform: `translate(${mid(p)})` }, el('circle', { cy: .05, r: .45, class: 'gm-shade' }), el('circle', { r: .45, fill: `url(#omok-${c})` }));
    let shown = [];
    function paint() {
      const list = view === null ? s.moves : s.moves.slice(0, view), fresh = list.length === shown.length + 1 && shown.every((p, i) => p === list[i]); shown = [...list];
      stones.replaceChildren(...list.map((p, i) => { const g = stone(p, i % 2 + 1, fresh && i === list.length - 1 ? 'is-new' : ''); if (view !== null) g.append(Object.assign(el('text', { class: `gm-no is-${i % 2 + 1}`, dy: '.13', 'font-size': '.4' }), { textContent: i + 1 })); return g; }));
      marks.replaceChildren(...!end && view === null && s.rule === 'renju' && turn() === 1 && mine() ? banned().map(p => { const [x, y] = mid(p); return el('path', { d: `M${x - .16} ${y - .16}l.32 .32m0-.32l-.32 .32`, class: 'gm-ban' }); }) : []); top();
    }
    // 돌 위에 겹치는 표시: 마지막 수, 이긴 줄, 놓을 자리, 추천
    function top() {
      const l = [], last = view === null ? s.moves.at(-1) : s.moves[view - 1]; if (end && view === null && end.line.length) { const [x1, y1] = mid(end.line[0]), [x2, y2] = mid(end.line.at(-1)); l.push(el('path', { d: `M${x1} ${y1}L${x2} ${y2}`, class: 'gm-win' })); } else if (last !== undefined && view === null) { const [cx, cy] = mid(last); l.push(el('circle', { cx, cy, r: .12, class: 'gm-last' })); }
      if (hint >= 0) { const [cx, cy] = mid(hint); l.push(el('circle', { cx, cy, r: .4, class: 'gm-hint' })); }
      if (spot >= 0 && ready() && !b[spot]) { const [x, y] = mid(spot); if (host.classList.contains('is-touch')) l.unshift(el('path', { d: `M.5 ${y}H${N - .5}M${x} .5V${N - .5}`, class: 'gm-cross' })); l.push(stone(spot, turn(), 'is-ghost')); }
      if (cursor >= 0 && document.activeElement === host) { const [x, y] = mid(cursor); l.push(el('rect', { x: x - .5, y: y - .5, width: 1, height: 1, rx: .15, class: 'gm-cursor' })); } over.replaceChildren(...l);
    }
    const banned = () => { const l = []; for (let p = 0; p < SIZE; p++) if (!b[p] && O.ban(b, p)) l.push(p); return l; }, ready = () => !end && !busy && view === null && mine();

    // ---- 두기 ----
    function put(p) {
      if (b[p]) return; const why = O.banned(b, p, turn(), s.rule); if (why) { tell = `${why}이라 흑은 여기 둘 수 없어요`; return say(); }
      s.moves.push(p); hint = spot = -1; tell = ''; judge(); if (end) count(1); keep(); paint(); say(); go();
    }
    const bot = data => new Promise(done => { const id = ++job; try { if (!worker) { worker = new Worker('/omok.js'); worker.onerror = () => { worker = 0; }; } if (!worker) throw 0; worker.onmessage = e => { if (e.data.id === id) done(e.data.p); }; worker.postMessage({ id, ...data }); } catch (e) { worker = 0; setTimeout(() => done(O.think(data.moves, { ...data, time: Math.min(500, data.time) })), 30); } });
    // 컴퓨터 차례면 둘 자리를 셈해 둔다. 그새 물렀거나 새로 두면 버린다
    async function go() {
      if (end || mine() || busy) return; const me = busy = ++wait || (wait = 1); say(); const t = Date.now(), p = await bot({ moves: [...s.moves], rule: s.rule, level: s.level, time: 1500 }); await new Promise(r => setTimeout(r, Math.max(0, 420 - (Date.now() - t)))); if (busy !== me) return; busy = 0; if (p < 0) { end = { c: 0, line: [] }; count(1); keep(); return say(); } put(p);
    }
    const halt = () => { busy = 0; job++; hint = spot = -1; view = null; tell = ''; };
    function fresh() { halt(); s.moves = []; judge(); keep(); paint(); say(); go(); }
    // 고르는 것을 바꾸면 새 판을 시작한다. 두던 판이 있었으면 되돌릴 수 있게 한다. 실력만 바꾸면 두던 판을 이어 간다
    function change(k, v) { if (s[k] === v) return; const was = JSON.stringify(s), had = s.moves.length > (s.vs === 'bot' && s.me === 2 ? 1 : 0) && !end; s[k] = v; if (k === 'level' && !end) { keep(); return say(); } fresh(); if (had) note('새 판을 시작했어요', () => { halt(); s = read(JSON.parse(was)); judge(); keep(); paint(); say(); go(); }); }
    let hush; function note(t, fn) { const e = $('note'), x = document.createElement('span'), y = document.createElement('button'); x.textContent = t; y.type = 'button'; y.textContent = '되돌리기'; y.addEventListener('click', () => { e.hidden = true; fn(); }); e.replaceChildren(x, y); e.hidden = false; clearTimeout(hush); hush = setTimeout(() => { e.hidden = true; }, 7000); }

    // ---- 글과 단추 ----
    function say() {
      const who = turn(), r = s.rec[s.level], two = s.vs === 'two', look = view !== null, done = !!end && !look;
      $('say').textContent = look ? `${view}수째 / ${s.moves.length}수` : end ? end.c === 0 ? '비겼어요' : two ? `${STONE[end.c]}이 이겼어요` : end.c === s.me ? '이겼어요!' : '컴퓨터가 이겼어요' : tell || (busy ? '컴퓨터가 생각하고 있어요' : two ? `${STONE[who]} 차례예요` : s.moves.length > 1 ? '내 차례예요' : `${STONE[s.me]}이에요. 판을 눌러 두세요`);
      $('say').classList.toggle('is-big', done); $('dot').className = `gm-dot is-${end ? end.c || 1 : who}`; $('dot').hidden = look || !!end && end.c === 0;
      $('rec').textContent = !two && r?.some(Boolean) ? `${LEVEL[s.level]} 상대로 ${r[0]}승 ${r[1]}패${r[2] ? ` ${r[2]}무` : ''}` : ''; $('rule-say').textContent = s.rule === 'renju' ? '흑은 3-3, 4-4, 6목을 둘 수 없어요. 못 두는 자리는 ×로 보여요.' : '흑과 백 모두 아무 데나 둘 수 있어요. 먼저 두는 흑이 유리해요.';
      $('undo').disabled = look || !s.moves.some((_, i) => two || i % 2 + 1 === s.me); $('tip').hidden = !!end; $('tip').disabled = !ready(); $('look').hidden = !end || look; for (const id of ['prev', 'next', 'back']) $(id).hidden = !look; $('undo').hidden = $('again').hidden = look; if (look) { $('prev').disabled = view < 1; $('next').disabled = view >= s.moves.length; }
      $('again').classList.toggle('ds-button--primary', done); $('again').classList.toggle('ds-button--secondary', !done); for (const x of document.querySelectorAll('[data-set]')) { const [k, v] = x.dataset.set.split(':'); x.setAttribute('aria-pressed', String(s[k]) === v); } $('for-bot').hidden = two; host.classList.toggle('is-live', ready());
    }
    $('undo').addEventListener('click', () => { if (end) count(-1); halt(); s.moves.pop(); while (s.vs === 'bot' && s.moves.length && !mine()) s.moves.pop(); judge(); keep(); paint(); say(); go(); });
    $('again').addEventListener('click', fresh); $('tip').addEventListener('click', async () => { if (!ready()) return; const n = s.moves.length; tell = '좋은 자리를 찾고 있어요'; say(); $('tip').disabled = true; const p = await bot({ moves: [...s.moves], rule: s.rule, level: 'best', time: 900 }); if (n !== s.moves.length || !ready() || p < 0) return; hint = p; tell = '여기가 좋아 보여요'; top(); say(); });
    $('look').addEventListener('click', () => { view = s.moves.length; paint(); say(); }); $('back').addEventListener('click', () => { view = null; paint(); say(); }); $('prev').addEventListener('click', () => { view = Math.max(0, view - 1); paint(); say(); }); $('next').addEventListener('click', () => { view = Math.min(s.moves.length, view + 1); paint(); say(); });
    document.querySelectorAll('[data-set]').forEach(x => x.addEventListener('click', () => { const [k, v] = x.dataset.set.split(':'); change(k, k === 'me' ? Number(v) : v); }));

    // 마우스는 올리면 놓일 자리가 보인다. 손가락은 누른 채 움직여 맞추고 떼면 놓인다. 판 밖에서 떼면 놓지 않는다
    const find = e => { const r = host.getBoundingClientRect(), [x, y] = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(k => k < 0 || k > 1 ? -1 : Math.min(N - 1, Math.max(0, Math.floor(k * (N + PAD * 2) - PAD)))); return x < 0 || y < 0 || x >= N || y >= N ? -1 : O.at(x, y); }; let down = false;
    const aim = p => { if (p !== spot) { spot = p; top(); } }; host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || down) aim(find(e)); }); host.addEventListener('pointerleave', () => { if (!down) aim(-1); });
    host.addEventListener('pointerdown', e => { if (e.button) return; down = true; cursor = -1; host.classList.toggle('is-touch', e.pointerType !== 'mouse'); try { host.setPointerCapture(e.pointerId); } catch (x) { /* 옛 브라우저 */ } aim(find(e)); });
    host.addEventListener('pointerup', e => { if (!down) return; down = false; const p = find(e); if (e.pointerType !== 'mouse') spot = -1; if (p >= 0 && ready()) put(p); else top(); }); host.addEventListener('pointercancel', () => { down = false; aim(-1); });
    host.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const p = cursor < 0 ? s.moves.at(-1) ?? 112 : cursor; cursor = O.at(Math.min(N - 1, Math.max(0, p % N + d[0])), Math.min(N - 1, Math.max(0, (p / N | 0) + d[1]))); $('spot').textContent = `${O.name(cursor)} ${STONE[b[cursor]] || '빈칸'}`; return top(); }
      if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0) { e.preventDefault(); if (ready()) put(cursor); }
    }); host.addEventListener('blur', top); host.addEventListener('focus', top);
    judge(); paint(); say(); go(); root.OmokUI.now = { get s() { return s; }, put, set: v => { halt(); s = read(v); judge(); paint(); say(); go(); }, ready };
  }
})(globalThis);
