// 사과게임 화면. 판과 셈은 apple.js, 함께 쓰는 것은 game.js와 party.js, 모양은 tools/apple.css
(root => {
  const A = typeof module !== 'undefined' ? require('./apple.js') : root.Apple, { W, H, SIZE } = A, LIMIT = 120000, MODES = ['timer', 'free', 'today', 'friend'];
  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  // 저장해 둔 것. 시간을 재는 판은 이어 하지 않는다. 시간 없이 하던 판만 남긴다
  function read(o) {
    const s = { v: 1, mode: 'timer', sums: 'on', best: { timer: 0, free: 0 }, day: [0, 0], free: null }; if (!o || o.v !== 1) return s; if (['timer', 'free', 'today'].includes(o.mode)) s.mode = o.mode; if (o.sums === 'off') s.sums = 'off'; for (const k in s.best) if (whole(o.best?.[k], SIZE)) s.best[k] = o.best[k];
    if (Array.isArray(o.day) && whole(o.day[0], 99999999) && whole(o.day[1], SIZE)) s.day = [o.day[0], o.day[1]]; const f = o.free; if (f && whole(f.seed, 0xffffffff) && Array.isArray(f.cuts) && f.cuts.every(c => Array.isArray(c) && c.length === 2 && c.every(p => whole(p, SIZE - 1)))) s.free = { seed: f.seed, cuts: f.cuts.map(c => [...c]) }; return s;
  }
  // 친구가 보낸 판: #p=씨앗-점수
  const given = h => { const m = /^#p=(\d{1,10})-(\d{1,3})$/.exec(h); return m && +m[1] <= 0xffffffff && +m[2] <= SIZE ? { seed: +m[1], score: +m[2] } : null; };
  if (typeof module !== 'undefined') { module.exports = { read, given }; return; }
  function start() {
    const { $, el, note } = root.Game, sound = root.Party.sound, disk = root.Game.store('toolpang-apple', read), host = $('board'), slim = matchMedia('(max-width:767px)'), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches; let s = disk.load(), mode = s.mode, friend = given(location.hash), seed, b, score, cuts, state = 'ready', left = LIMIT, beat = 0, tick = 0, a = -1, z = -1, hint = null, record = false; if (friend) { mode = 'friend'; history.replaceState(null, '', location.pathname); }
    const keep = () => disk.save(s), timed = () => mode !== 'free', fresh = () => crypto.getRandomValues(new Uint32Array(1))[0], turned = () => slim.matches, size = () => turned() ? [H, W] : [W, H], xy = p => turned() ? [p / W | 0, p % W] : [p % W, p / W | 0], at = (x, y) => turned() ? x * W + y : y * W + x;

    // ---- 판 ----
    const men = el('g'), over = el('g'), svg = el('svg', { 'aria-hidden': true }, men, over); host.prepend(svg);
    // 사과 하나. 도구팡이 새로 그린 것이다
    const BODY = 'M.5 .27C.4 .17 .1 .17 .1 .5C.1 .76 .27 .93 .4 .93C.45 .93 .47 .91 .5 .91C.53 .91 .55 .93 .6 .93C.73 .93 .9 .76 .9 .5C.9 .17 .6 .17 .5 .27Z', LEAF = 'M.52 .2C.53 .08 .64 .03 .75 .05C.74 .16 .64 .22 .52 .2Z', STEM = 'M.5 .27C.5 .2 .48 .14 .45 .1';
    function apple(p) { const [x, y] = xy(p), t = el('text', { x: .5, y: .72, 'font-size': .46 }); t.textContent = state === 'ready' && timed() ? '' : b[p]; return el('g', { class: 'ap-one', transform: `translate(${x} ${y})`, 'data-p': p }, el('g', {}, el('path', { d: STEM, class: 'ap-stem' }), el('path', { d: LEAF, class: 'ap-leaf' }), el('path', { d: BODY, class: 'ap-body' }), el('ellipse', { cx: .27, cy: .42, rx: .06, ry: .11, class: 'ap-shine', transform: 'rotate(18 .27 .42)' }), t)); }
    function paint() { const [w, h] = size(); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); host.style.aspectRatio = `${w}/${h}`; men.replaceChildren(...b.flatMap((v, p) => v ? [apple(p)] : [])); top(); }
    function top() {
      const l = []; men.querySelectorAll('.is-in').forEach(e => e.classList.remove('is-in')); if (hint) { const [x, y, w, h] = frame(...hint); l.push(el('rect', { x: x + .04, y: y + .04, width: w - .08, height: h - .08, rx: .16, class: 'ap-hint' })); }
      if (a >= 0) { const { l: in_, sum } = A.pick(b, a, z), [x, y, w, h] = frame(a, z), ok = sum === A.SUM; for (const p of in_) men.querySelector(`[data-p="${p}"]`)?.classList.add('is-in'); l.push(el('rect', { x: x + .03, y: y + .03, width: w - .06, height: h - .06, rx: .16, class: `ap-pick${ok ? ' is-ok' : ''}` })); $('sum').textContent = s.sums === 'on' ? sum : ''; $('sum').hidden = s.sums !== 'on'; $('sum').classList.toggle('is-ok', ok); const [W2, H2] = size(); $('sum').style.left = Math.min(94, Math.max(6, (x + w / 2) / W2 * 100)) + '%'; $('sum').style.top = y / H2 * 100 + '%'; $('sum').classList.toggle('is-under', y < 1); if (y < 1) $('sum').style.top = (y + h) / H2 * 100 + '%'; } else $('sum').hidden = true; over.replaceChildren(...l);
    }
    const frame = (p, q) => { const [x1, y1] = xy(p), [x2, y2] = xy(q); return [Math.min(x1, x2), Math.min(y1, y2), Math.abs(x1 - x2) + 1, Math.abs(y1 - y2) + 1]; };

    // ---- 놀이 ----
    function ready(same) {
      stop(); a = z = -1; hint = null; record = false; if (mode === 'free') { if (!same || !s.free) s.free = { seed: fresh(), cuts: [] }; seed = s.free.seed; cuts = s.free.cuts; } else { seed = mode === 'today' ? A.today() : mode === 'friend' ? friend.seed : fresh(); cuts = []; } b = A.make(seed); score = 0; if (mode === 'free') for (const [p, q] of cuts) { const { l, sum } = A.pick(b, p, q); if (sum !== A.SUM) { cuts.length = 0; b = A.make(seed); score = 0; break; } for (const i of l) b[i] = 0; score += l.length; }
      state = timed() ? 'ready' : 'play'; left = LIMIT; keep(); paint(); say(); if (!timed()) check();
    }
    function begin() { state = 'play'; left = LIMIT; beat = performance.now(); paint(); say(); sound.good(); host.focus({ preventScroll: true }); tick = setInterval(clock, 100); }
    function clock() { const now = performance.now(), was = Math.ceil(left / 1000); left -= now - beat; beat = now; const sec = Math.ceil(left / 1000); if (sec !== was && sec > 0 && sec <= 5) sound.step(12 - sec); if (left <= 0) finish('time'); else times(); }
    const stop = () => { clearInterval(tick); tick = 0; };
    function finish(why) {
      stop(); left = Math.max(0, left); state = 'done'; a = z = -1; const k = mode === 'free' ? 'free' : 'timer'; if (mode === 'today') { const d = A.today(); record = s.day[0] !== d || score > s.day[1]; if (record) s.day = [d, score]; } if (score > s.best[k]) { s.best[k] = score; record = true; } else if (mode !== 'today') record = false; keep(); finish.why = why; top(); say(); const beatFriend = mode === 'friend' && score > friend.score; if (score && (record || beatFriend) || score === SIZE) { sound.win(); root.Party.confetti(document.querySelector('.game-main')); } else sound.lose();
    }
    const check = () => { if (state === 'play' && !A.ways(b).length) finish(score === SIZE ? 'all' : 'none'); };
    function cut(p, q) {
      const { l, sum } = A.pick(b, p, q); if (state !== 'play' || sum !== A.SUM) return false; hint = null; for (const i of l) { b[i] = 0; const e = men.querySelector(`[data-p="${i}"]`); if (!e) continue; if (still()) e.remove(); else { e.classList.add('is-gone'); const [x, y] = xy(i), k = (Math.random() - .5) * 1.6; e.firstChild.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${k * .4}px,-.5px) rotate(${k * 20}deg) scale(1.12)`, opacity: 1, offset: .3 }, { transform: `translate(${k}px,2.4px) rotate(${k * 70}deg) scale(.7)`, opacity: 0 }], { duration: 480, easing: 'ease-in' }).onfinish = () => e.remove(); men.append(e); void x; void y; } }
      score += l.length; cuts.push([p, q]); if (mode === 'free') keep(); sound.good(); say(); check(); return true;
    }

    // ---- 글과 단추 ----
    const times = () => { const sec = Math.ceil(left / 1000); $('time').textContent = `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`; $('bar').style.width = left / LIMIT * 100 + '%'; $('meter').classList.toggle('is-late', left < 15000); };
    function say() {
      const done = state === 'done', free = mode === 'free', ends = { time: '시간이 다 됐어요', none: '더 묶을 수 있는 사과가 없어요', all: '사과를 모두 땄어요!' }; $('score').textContent = score; times(); $('meter').hidden = free; $('time').hidden = free;
      $('say').textContent = done ? finish.why !== 'time' ? ends[finish.why] : mode === 'friend' ? score > friend.score ? `친구보다 ${score - friend.score}개 더 땄어요!` : score === friend.score ? '친구와 똑같아요' : `친구가 ${friend.score - score}개 더 땄어요` : record ? '새 최고 기록이에요!' : ends.time : state === 'ready' ? mode === 'friend' ? `친구는 ${friend.score}개를 땄어요. 같은 판이에요` : mode === 'today' ? '오늘은 모두 같은 판이에요' : '합이 10이 되게 묶으면 따져요' : hint ? '여기를 묶어 보세요' : '합이 10이 되게 묶으세요';
      $('go').hidden = state !== 'ready'; $('again').hidden = state === 'ready'; $('again').classList.toggle('ds-button--primary', done); $('again').classList.toggle('ds-button--secondary', !done); $('again').querySelector('[data-t]').textContent = free ? '새 판' : done && (mode === 'today' || mode === 'friend') ? '한 번 더' : '다시 하기'; $('undo').hidden = !free; $('undo').disabled = !cuts.length; $('tip').hidden = !free || done; $('send').hidden = !done || !score;
      $('rec').textContent = mode === 'today' ? s.day[0] === A.today() ? `오늘 내 기록 ${s.day[1]}개` : '' : s.best[free ? 'free' : 'timer'] ? `최고 기록 ${s.best[free ? 'free' : 'timer']}개` : ''; $('mode-friend').hidden = !friend; host.classList.toggle('is-live', state === 'play'); host.classList.toggle('is-wait', state === 'ready'); mark({ mode, sums: s.sums });
    }
    const mark = root.Game.choices((k, v) => { if (k === 'sums') { s.sums = v; keep(); return say(); } if (v === mode) return; mode = v; if (v !== 'friend') s.mode = v; ready(true); }), on = (id, f) => $(id).addEventListener('click', f);
    on('go', begin); on('again', () => { if (mode === 'free' && cuts.length && state === 'play') { const was = JSON.stringify(s.free); ready(); note('새 판을 시작했어요', () => { s.free = JSON.parse(was); mode = 'free'; ready(true); }); return; } ready(); if (timed()) begin(); });
    on('undo', () => { cuts.pop(); s.free.cuts = cuts; ready(true); }); on('tip', () => { const l = A.ways(b); if (!l.length) return; const few = Math.min(...l.map(x => x[2])), some = l.filter(x => x[2] === few), x = some[Math.floor(Math.random() * some.length)]; hint = [x[0], x[1]]; top(); say(); });
    on('send', async () => { const url = `${location.origin}/apple-game#p=${seed}-${score}`, text = `사과게임에서 ${score}개를 땄어요. 같은 판으로 해 보세요`; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text, url }); await navigator.clipboard.writeText(`${text}\n${url}`); note('링크를 복사했어요. 친구에게 붙여 넣으세요'); } catch (e) { if (e.name !== 'AbortError') note('복사하지 못했어요'); } });

    // 끌어서 네모로 묶는다. 판 밖으로 나가면 가장자리까지만
    const find = e => { const r = svg.getBoundingClientRect(), [w, h] = size(), f = (v, m) => Math.max(0, Math.min(m - 1, Math.floor(v * m))); return at(f((e.clientX - r.left) / r.width, w), f((e.clientY - r.top) / r.height, h)); }; let down = false, cursor = -1;
    host.addEventListener('pointerdown', e => { if (e.button || state !== 'play' || e.target.closest('button')) return; down = true; cursor = -1; a = z = find(e); try { host.setPointerCapture(e.pointerId); } catch (x) { /* 옛 브라우저 */ } top(); });
    host.addEventListener('pointermove', e => { if (!down) return; const p = find(e); if (p !== z) { z = p; top(); } }); host.addEventListener('pointerup', () => { if (!down) return; down = false; const [p, q] = [a, z]; a = z = -1; const n = A.pick(b, p, q); if (!cut(p, q) && n.l.length > 1) sound.bad(); top(); }); host.addEventListener('pointercancel', () => { down = false; a = z = -1; top(); });
    // 자판: 화살표로 옮기고 엔터로 묶기 시작, 다시 엔터로 딴다
    host.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], [w, h] = size(); if (state !== 'play') return; if (d) { e.preventDefault(); const [x, y] = xy(cursor < 0 ? at(0, 0) : cursor); cursor = cursor < 0 ? at(0, 0) : at(Math.max(0, Math.min(w - 1, x + d[0])), Math.max(0, Math.min(h - 1, y + d[1]))); if (!cursorHold) a = cursor; z = cursor; top(); $('spot').textContent = cursorHold ? `합 ${A.pick(b, a, z).sum}` : b[cursor] || '빈자리'; } else if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0 && !e.target.closest('button')) { e.preventDefault(); if (!cursorHold) { cursorHold = true; a = z = cursor; } else { cursorHold = false; if (!cut(a, z)) sound.bad(); a = z = cursor; } top(); } else if (e.key === 'Escape') { cursorHold = false; a = z = cursor; top(); } }); let cursorHold = false;
    slim.addEventListener('change', paint); root.Party.button(); ready(true); root.AppleUI.now = { get b() { return b; }, get score() { return score; }, get state() { return state; }, begin, cut, set(m) { mode = m; ready(); }, end: () => { left = 0; clock(); }, hold(p, q) { a = p; z = q; top(); } };
  }
  root.AppleUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
