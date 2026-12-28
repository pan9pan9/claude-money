// 지렁이 게임 화면. 규칙은 snake.js, 함께 쓰는 것은 game.js, party.js, arcade.js, 모양은 tools/arcade.css
(root => {
  const S = typeof module !== 'undefined' ? require('./snake.js') : root.Snake, SPEED = { slow: 5, normal: 8, fast: 12 };
  // 저장해 둔 것은 모양이 맞는 것만 받는다. best는 놀이마다 가장 긴 길이
  function read(o) { const s = { v: 1, mode: 'field', speed: 'normal', wall: 'on', best: {} }; if (!o || o.v !== 1) return s; if (o.mode === 'grid') s.mode = 'grid'; if (SPEED[o.speed]) s.speed = o.speed; if (o.wall === 'off') s.wall = 'off'; for (const k in o.best || {}) if (/^(field|grid-(slow|normal|fast)-(on|off))$/.test(k) && Number.isInteger(o.best[k]) && o.best[k] > 0) s.best[k] = o.best[k]; return s; }
  if (typeof module !== 'undefined') { module.exports = { read }; return; }
  function start() {
    const { $ } = root.Game, { fit, loop, ink } = root.Arcade, sound = root.Party.sound, disk = root.Game.store('toolpang-snake', read), host = $('board'), c = $('art'), x = c.getContext('2d'), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches; let s = disk.load(), g, state = 'ready', high = 1, top = false, zoom = 1, aim = null, fast = false, wait = 0, pops = [], hold = new Set(); const HUE = ['accent-500', 'brand-500', 'felt-500', 'apple-500', 'file-word', 'board-600', 'brand-400'], FOOD = ['accent-400', 'felt-500', 'apple-300', 'brand-300', 'board-300'], field = () => s.mode === 'field', name = () => field() ? 'field' : `grid-${s.speed}-${s.wall}`, size = () => field() ? Math.floor(g.me.mass) : g.body.length;
    const make = () => { g = field() ? new S.Field() : new S.Grid({ wall: s.wall === 'on' }); high = field() ? g.rank() : 1; top = false; wait = 0; aim = null; fast = false; pops = []; hold.clear(); };

    // ---- 그리기 ----
    const disc = (a, b, r, color) => { x.fillStyle = color; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    function eyes(px, py, dir, r) { for (const k of [-1, 1]) { const a = px + Math.cos(dir) * r * .35 - Math.sin(dir) * r * .45 * k, b = py + Math.sin(dir) * r * .35 + Math.cos(dir) * r * .45 * k; disc(a, b, r * .34, ink('gray-0')); disc(a + Math.cos(dir) * r * .12, b + Math.sin(dir) * r * .12, r * .18, ink('gray-900')); } }
    function drawField() {
      const { me } = g, W = c.width, H = c.height, want = Math.min(W, H) / (560 + Math.min(420, me.mass * .7)); zoom = zoom ? zoom + (want - zoom) * .06 : want; if (state !== 'play') zoom = want; const w = W / zoom, h = H / zoom, x0 = me.x - w / 2, y0 = me.y - h / 2, inside = (a, b, r) => a > x0 - r && a < x0 + w + r && b > y0 - r && b < y0 + h + r;
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = ink('gray-200'); x.fillRect(0, 0, W, H); x.setTransform(zoom, 0, 0, zoom, -x0 * zoom, -y0 * zoom); disc(0, 0, S.SIZE, ink('gray-50')); x.strokeStyle = ink('apple-300'); x.lineWidth = 8; x.beginPath(); x.arc(0, 0, S.SIZE, 0, 7); x.stroke();
      x.fillStyle = ink('gray-200'); for (let a = Math.floor(x0 / 60) * 60; a < x0 + w; a += 60) for (let b = Math.floor(y0 / 60) * 60; b < y0 + h; b += 60) if (a * a + b * b < S.SIZE * S.SIZE) x.fillRect(a - 1.5, b - 1.5, 3, 3);
      for (const l of g.food.values()) for (const f of l) if (inside(f.x, f.y, 12)) disc(f.x, f.y, 3.6 + Math.sqrt(f.v) * 1.5, ink(FOOD[f.c]));
      x.lineCap = x.lineJoin = 'round'; for (const m of [...g.worms].sort((a, b) => a.mass - b.mass)) {
        const r = S.wide(m), p = m.pts; if (!p.length) continue; let seen = inside(m.x, m.y, r); x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i += 2) { x.lineTo(p[i][0], p[i][1]); if (!seen && inside(p[i][0], p[i][1], r)) seen = true; } x.lineTo(m.x, m.y); if (!seen) continue; if (m.quick) { x.strokeStyle = ink('accent-100'); x.lineWidth = r * 2 + 10; x.stroke(); } x.strokeStyle = ink(m.me ? HUE[0] : HUE[m.color]); x.lineWidth = r * 2; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = r * 1.1; x.setLineDash([.1, r * 1.9]); x.lineDashOffset = 0; x.stroke(); x.setLineDash([]); eyes(m.x, m.y, m.dir, r);
        if (!m.me) { x.fillStyle = ink('gray-600'); x.font = `600 ${13 / Math.max(.6, zoom / (c.width / host.clientWidth))}px ${getComputedStyle(host).fontFamily}`; x.textAlign = 'center'; x.fillText(m.name, m.x, m.y - r - 8); }
      }
      // 작은 지도: 나와 큰 지렁이
      const k = c.width / host.clientWidth, q = 30 * k, mx = W - q - 10 * k, my = q + 10 * k; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = .8; disc(mx, my, q, ink('gray-0')); x.globalAlpha = 1; for (const m of g.worms) if (!m.me && m.mass > 80) disc(mx + m.x / S.SIZE * q, my + m.y / S.SIZE * q, 2 * k, ink('gray-400')); if (me.alive) disc(mx + me.x / S.SIZE * q, my + me.y / S.SIZE * q, 3 * k, ink('accent-500'));
    }
    function drawGrid() {
      const W = c.width, u = W / g.n, f = state === 'play' && !still() ? Math.min(1, wait) : 1; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = ink('felt-100'); x.fillRect(0, 0, W, W); x.fillStyle = 'rgba(255,255,255,.4)'; for (let a = 0; a < g.n; a++) for (let b = a & 1; b < g.n; b += 2) x.fillRect(a * u, b * u, u, u);
      if (g.food) { const [a, b] = g.food, cx = (a + .5) * u, cy = (b + .54) * u; disc(cx, cy, u * .36, ink('apple-500')); x.strokeStyle = ink('board-600'); x.lineWidth = u * .07; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy - u * .3); x.lineTo(cx + u * .06, cy - u * .46); x.stroke(); disc(cx - u * .12, cy - u * .12, u * .08, 'rgba(255,255,255,.6)'); }
      // 머리는 앞 칸으로, 꼬리는 뒤 칸에서 미끄러진다. 벽을 지나는 곳에서는 줄을 끊는다
      const l = g.body.map(p => [...p]), near = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1; if (f < 1 && g.alive) { const h = l[0], n = l[1]; if (near(h, n)) l[0] = [n[0] + (h[0] - n[0]) * f, n[1] + (h[1] - n[1]) * f]; const e = l.at(-1); if (g.tail && near(g.tail, e)) l.push([g.tail[0] + (e[0] - g.tail[0]) * f, g.tail[1] + (e[1] - g.tail[1]) * f]); }
      x.strokeStyle = ink('accent-500'); x.lineWidth = u * .72; x.lineCap = x.lineJoin = 'round'; x.beginPath(); l.forEach((p, i) => { const a = (p[0] + .5) * u, b = (p[1] + .5) * u; if (!i || Math.abs(p[0] - l[i - 1][0]) + Math.abs(p[1] - l[i - 1][1]) > 1.5) { x.moveTo(a, b); x.lineTo(a, b); } else x.lineTo(a, b); }); x.stroke(); eyes((l[0][0] + .5) * u, (l[0][1] + .5) * u, Math.atan2(S.WAY[g.dir][1], S.WAY[g.dir][0]), u * .4);
    }
    const draw = () => { fit(c); field() ? drawField() : drawGrid(); };

    // ---- 놀이 ----
    function step() {
      if (state !== 'play') return; if (field()) { if (hold.has('left') || hold.has('right')) aim = g.me.dir + (hold.has('left') ? -.7 : .7); const was = g.me.kills, live = g.step(1 / 60, { aim, fast: fast || hold.has('fast') }); if (g.ate) sound.hit(.12, 900 + Math.min(900, g.me.mass * 2)); if (g.me.kills > was) { sound.good(); tell(`${g.lost.find(w => w.by === g.me)?.name || '지렁이'}를 잡았어요`); } const r = g.rank(); if (r < high) high = r; if (r === 1 && !top && g.time > 5) { top = true; sound.win(); tell('1등이 됐어요!'); } if (!live) return end(); if (++wait % 12 === 0) say(); return; }
      wait += SPEED[s.speed] / 60; if (wait < 1) return; wait -= 1; const r = g.step(); if (r === 'eat') { sound.step(Math.min(16, g.eaten / 3)); say(); } else if (r === 'die' || r === 'full') { wait = 1; end(r); }
    }
    const run = loop(60, step, draw); let told = '', until = 0; const tell = t => { told = t; until = performance.now() + 2200; say(); };
    function go() { if (state === 'play') return; if (state !== 'pause') { make(); zoom = 0; } state = 'play'; host.focus({ preventScroll: true }); run.go(); say(); }
    function pause() { if (state !== 'play') return; state = 'pause'; run.stop(); fast = false; hold.clear(); draw(); say(); }
    function end(r) { state = 'over'; run.stop(); const n = size(), k = name(), best = !s.best[k] || n > s.best[k]; end.best = best && n > 3; end.full = r === 'full'; if (best) s.best[k] = n; disk.save(s); if (end.best || end.full) { sound.win(); root.Party.confetti(document.querySelector('.game-main')); } else sound.lose(); draw(); say(); }
    function say() {
      const n = size(), b = s.best[name()] || 0; $('n').textContent = n; $('best').textContent = Math.max(b, state === 'play' ? 0 : b); $('best').parentElement.hidden = !b; $('rank').textContent = field() ? `${g.me.alive ? g.rank() : high}등` : '';
      $('say').textContent = state === 'over' ? end.full ? '판을 다 채웠어요!' : field() ? `${end.best ? '새 기록! ' : ''}${g.me.by ? `${g.me.by.name}에게 부딪혔어요` : '벽에 부딪혔어요'}. 가장 높이 ${high}등` : `${end.best ? '새 기록! ' : ''}길이 ${n}까지 갔어요` : state === 'pause' ? '잠깐 멈췄어요' : performance.now() < until && told ? told : state === 'ready' ? field() ? '먹이를 먹고 1등 지렁이가 되세요' : '사과를 먹으면 길어져요' : '';
      $('go').hidden = state === 'play'; $('go').querySelector('[data-t]').textContent = state === 'over' ? '다시 하기' : state === 'pause' ? '이어서 하기' : '시작'; $('stop').disabled = state !== 'play'; $('fast').hidden = !field(); $('fast').disabled = state !== 'play'; $('for-grid').hidden = field(); host.classList.toggle('is-play', state === 'play'); $('how').textContent = field() ? matchMedia('(pointer:coarse)').matches ? '가고 싶은 쪽으로 손가락을 끄세요' : '마우스를 따라가요. 누르고 있으면 빨라져요' : matchMedia('(pointer:coarse)').matches ? '가고 싶은 쪽으로 미세요' : '화살표로 움직여요'; mark(s);
    }
    const mark = root.Game.choices((k, v) => { if (s[k] === v) return; s[k] = v; disk.save(s); run.stop(); state = 'ready'; make(); zoom = 0; draw(); say(); });

    // ---- 움직이기: 마우스는 가리키는 쪽, 손가락은 끄는 쪽 ----
    let from = null; const toward = e => { const r = c.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }, WAYS = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3, d: 0, s: 1, a: 2, w: 3 };
    const steer = e => { const dx = e.clientX - from[0], dy = e.clientY - from[1], d = Math.hypot(dx, dy); if (field()) { if (d > 8) aim = Math.atan2(dy, dx); if (d > 60) from = [e.clientX - dx / d * 60, e.clientY - dy / d * 60]; } else if (d > 18) { const k = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 0 : 2 : dy > 0 ? 1 : 3; if (g.turn(k)) sound.tick(); from = [e.clientX, e.clientY]; } };
    host.addEventListener('pointerdown', e => { if (e.button || state !== 'play') return; from = [e.clientX, e.clientY]; try { host.setPointerCapture(e.pointerId); } catch (z) { /* 옛 브라우저 */ } if (field() && e.pointerType === 'mouse') { fast = true; aim = toward(e); } });
    host.addEventListener('pointermove', e => { if (state !== 'play') return; if (field() && e.pointerType === 'mouse') aim = toward(e); else if (from) steer(e); }); for (const k of ['pointerup', 'pointercancel']) host.addEventListener(k, e => { from = null; if (e.pointerType === 'mouse') fast = false; });
    const boost = $('fast'); boost.addEventListener('pointerdown', e => { e.preventDefault(); fast = true; }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) boost.addEventListener(k, () => { fast = false; }); boost.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, d = WAYS[k]; if (state === 'play') { if (k === 'Escape' || k === 'p') { pause(); return; } if (d !== undefined) { e.preventDefault(); if (!field()) { if (g.turn(d)) sound.tick(); } else if (d === 2) hold.add('left'); else if (d === 0) hold.add('right'); else if (d === 3) hold.add('fast'); } else if (k === ' ') { e.preventDefault(); if (field()) hold.add('fast'); } } else if (e.target === host && (k === 'Enter' || k === ' ')) { e.preventDefault(); go(); } });
    document.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (WAYS[k] === 2) hold.delete('left'); if (WAYS[k] === 0) hold.delete('right'); if (WAYS[k] === 3 || k === ' ') hold.delete('fast'); });
    $('go').addEventListener('click', go); $('stop').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', pause); new ResizeObserver(() => { if (!run.on) draw(); }).observe(host);
    root.Party.button(); make(); draw(); say(); root.SnakeUI.now = { get s() { return s; }, get g() { return g; }, get state() { return state; }, go, pause, set(o) { run.stop(); s = read(o); state = 'ready'; make(); zoom = 0; draw(); say(); }, steps(n, f) { for (let i = 0; i < n && state === 'play'; i++) { f?.(g); step(); } draw(); say(); }, aim(a) { aim = a; } };
  }
  root.SnakeUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
