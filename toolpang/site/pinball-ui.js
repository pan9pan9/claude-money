// 핀볼 뽑기 화면: 그리기, 카메라, 소리, 결과, 영상. 셈은 pinball.js. 여기 있는 것은 결과를 바꾸지 않는다
(root => {
  const D = root.Draw, B = root.Pinball, { W, DT, THICK, READY, MAPS, MODES, MAX, VERSION, race, verdict, balls, most, seed, read } = B, turn = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 코스마다 다른 빛. sky 바깥, road 길의 위·가운데·아래, wall 벽의 심, glow 벽의 빛, move 움직이는 것, bump 범퍼
  const LOOK = {
    neon: { sky: '#070b18', road: ['#13203f', '#1a1f4a', '#12304a'], wall: '#d8f7ff', glow: '#25b7ff', move: '#ff5fc4', bump: '#ffd84a' },
    lava: { sky: '#12080a', road: ['#33161a', '#3b1c14', '#2b1430'], wall: '#fff0d6', glow: '#ff7a2e', move: '#ffd23f', bump: '#ff5148' },
    space: { sky: '#080718', road: ['#1c1746', '#241552', '#10294f'], wall: '#ece4ff', glow: '#8d6bff', move: '#3df0b4', bump: '#ff8a3d' }
  };
  const BALLS = ['#3fb8ff', '#ff8a3d', '#4fd66e', '#ff62ad', '#ffd23f', '#9d7bff', '#ff5757', '#2cd9c0', '#b9e83c', '#ff9ad5', '#6f97ff', '#e8a466'];
  const tint = i => i < BALLS.length ? BALLS[i] : `hsl(${Math.round(i * 137.508) % 360} ${70 + i % 3 * 10}% ${58 + i % 4 * 4}%)`;
  const box = (x, a, b, w, h, r) => { x.beginPath(); x[x.roundRect ? 'roundRect' : 'rect'](a, b, w, h, r); };
  const write = (x, s, a, b, size, fill, align = 'left', weight = 600) => { x.font = D.font(size, weight); x.fillStyle = fill; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, a, b); };

  // 유리구슬 그림. 색마다 한 번만 그려 두고 돌려 가며 쓴다. 0 속 무늬(도는 것), 1 빛(안 도는 것)
  const glass = new Map();
  function marble(color) {
    if (glass.has(color)) return glass.get(color); const S = 128, h = S / 2, make = f => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.beginPath(); x.arc(h, h, h - 1, 0, turn); x.clip(); f(x); return c; };
    const body = make(x => { x.fillStyle = color; x.fillRect(0, 0, S, S); x.lineCap = 'round'; for (const [w, fill, bend] of [[26, 'rgb(255 255 255/.5)', 1], [15, 'rgb(0 0 0/.2)', -1]]) { x.strokeStyle = fill; x.lineWidth = w; x.beginPath(); x.moveTo(h - 60 * bend, h - 14); x.bezierCurveTo(h - 20 * bend, h - 58, h + 20 * bend, h + 58, h + 60 * bend, h + 14); x.stroke(); } });
    const light = make(x => { let g = x.createRadialGradient(h * .72, h * .6, h * .1, h, h, h); g.addColorStop(0, 'rgb(255 255 255/.34)'); g.addColorStop(.5, 'rgb(255 255 255/0)'); g.addColorStop(.8, 'rgb(0 0 0/.12)'); g.addColorStop(1, 'rgb(0 0 0/.5)'); x.fillStyle = g; x.fillRect(0, 0, S, S); g = x.createRadialGradient(h * .66, h * .5, 0, h * .66, h * .5, h * .34); g.addColorStop(0, 'rgb(255 255 255/.95)'); g.addColorStop(1, 'rgb(255 255 255/0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.strokeStyle = 'rgb(255 255 255/.35)'; x.lineWidth = 5; x.beginPath(); x.arc(h, h, h * .8, .3, 1.5); x.stroke(); });
    const out = [body, light]; glass.set(color, out); return out;
  }
  // 코스의 길, 벽, 섬을 한 번만 만들어 둔다
  function shape(c) {
    if (c.shape) return c.shape; const road = new Path2D(), wall = new Path2D(), isle = new Path2D(), kick = c.lines.filter(l => l.kick); c.left.forEach(([a, b], i) => i ? road.lineTo(a, b) : road.moveTo(a, b)); [...c.right].reverse().forEach(([a, b]) => road.lineTo(a, b)); road.closePath();
    for (const l of c.lines) if (!l.kick) { wall.moveTo(l.ax, l.ay); wall.lineTo(l.bx, l.by); } for (const p of c.isles) { p.forEach(([a, b], i) => i ? isle.lineTo(a, b) : isle.moveTo(a, b)); isle.closePath(); }
    const lamps = [...c.left, ...c.right].filter(([, b], i, l) => i && Math.abs(b - l[i - 1][1]) > 2.4), stars = Array.from({ length: 90 }, (_, i) => [i * 61.8 % 97 / 97, i * 37.3 % 89 / 89, .5 + i % 3 * .5]); return c.shape = { road, wall, isle, kick, lamps, stars };
  }

  // 화면 하나의 크기. z는 글자 배율, pad는 좁은 화면에서 지도가 차지하는 왼쪽 띠
  const frame = (w, h, z) => ({ w, h, z, wide: w >= 700 * z, pad: w >= 700 * z ? 0 : 38 * z });
  // 카메라: 가운데(x, y)와 보이는 높이(h)
  const base = f => clamp(20.5 * f.h / (f.w - f.pad), 24, 42);
  const lead = g => { let b = -1; for (let i = 0; i < g.n; i++) if (!g.inn[i] && (b < 0 || g.y[i] > g.y[b])) b = i; return b; };
  const middle = (c, y) => { const l = c.lane; let i = 1; while (i < l.length - 1 && l[i][1] < y) i++; const [a, b] = l[i - 1], [p, q] = l[i], t = q > b ? clamp((y - b) / (q - b), 0, 1) : 0; return a + (p - a) * t; };
  function aim(f, g, { follow = -1, won, close }) {
    const c = g.course, H = base(f); if (!g.step) { const y = c.start.at(-1)[1]; return { x: 20, y: Math.max(H * .36, c.start[0][1] - H * .16), h: H * .92, y0: y }; }
    let i = -1; if (follow >= 0) for (let k = 0; k < g.n; k++) if (g.owner[k] === follow && !g.inn[k] && (i < 0 || g.y[k] > g.y[i])) i = k; if (i < 0) i = lead(g); if (won || i < 0) return { x: c.x, y: c.goal - H * .12, h: H * .62 };
    let sx = 0, sy = 0, sw = 0; for (let k = 0; k < g.n; k++) { if (g.inn[k]) continue; const d = g.y[i] - g.y[k]; if (d < 0 || d > 9) continue; const w = k === i ? 2.2 : .8 * (1 - d / 9); sx += g.x[k] * w; sy += g.y[k] * w; sw += w; }
    const near = clamp((g.y[i] - (c.mouth - 15)) / 9, 0, 1), x = sx / sw, y = Math.min(sy / sw + H * .08, c.goal + 1), ease = near * near * (3 - 2 * near);
    // 뒤에 바짝 붙은 구슬이 있으면 조금 물러나 함께 보여 준다
    let gap = 0; for (let k = 0; k < g.n; k++) if (!g.inn[k]) { const d = g.y[i] - g.y[k]; if (d < 16) gap = Math.max(gap, d); }
    const h = H * (1 + .2 * clamp((gap - 7) / 9, 0, 1) * (1 - ease) - .34 * ease) * (close ? .82 : 1), hold = .75, side = x + (middle(c, y) - x) * hold;
    return { x: side + (c.x - side) * ease * .6, y: y + (c.mouth - 2.5 - y) * ease * .75, h };
  }
  function pan(eye, to, dt, quick = 1) { const k = 1 - Math.exp(-dt * 3.6 * quick), z = 1 - Math.exp(-dt * 2.4 * quick); eye.x += (to.x - eye.x) * k; eye.y += (to.y - eye.y) * k; eye.h += (to.h - eye.h) * z; }

  // 앞선 차례. 들어온 사람이 먼저고, 나머지는 아래에 있는 순서. 꼴찌 뽑기에서는 가장 늦은 구슬로 본다
  function ranks(g, late) { const run = []; for (let i = 0; i < g.n; i++) if (!g.inn[i]) run.push(i); run.sort((a, b) => g.y[b] - g.y[a]); const all = [...g.order, ...run].map(i => g.owner[i]); return late ? [...new Set(all.reverse())].reverse() : [...new Set(all)]; }

  // 꼬리, 불꽃, 물결, 구슬이 구른 각도. 보기 좋으라고 있는 것이라 셈과 따로다
  const LONG = 14, effects = g => ({ tail: new Float32Array(g.n * LONG * 2).fill(NaN), at: 0, spin: new Float32Array(g.n), bits: [], rings: [], rows: new Map(), shake: 0 });
  function stir(fx, g, dt, look) {
    fx.at = (fx.at + 1) % LONG; for (let i = 0; i < g.n; i++) { const k = (i * LONG + fx.at) * 2; fx.tail[k] = g.x[i]; fx.tail[k + 1] = g.y[i]; fx.spin[i] += g.u[i] / g.R * dt; }
    for (const h of g.hits) { if (fx.bits.length > 160) break; const n = h.kind === 'kick' ? 9 : h.p > 6 ? 4 : h.p > 4 ? 2 : 0, color = h.kind === 'kick' ? look.bump : h.kind === 'ball' ? '#ffffff' : look.wall; for (let i = 0; i < n; i++) { const a = Math.random() * turn, v = 2 + Math.random() * h.p * .6; fx.bits.push({ x: h.x, y: h.y, u: Math.cos(a) * v, v: Math.sin(a) * v - 1, life: 1, fall: 1.6 + Math.random() * 1.6, color, s: .06 + Math.random() * .08 }); } if (h.kind === 'kick') fx.shake = Math.min(1, fx.shake + .25); }
    for (const w of g.waves) fx.rings.push({ ...w, life: 1, color: tint(g.owner[w.i]) }); for (const p of fx.bits) { p.x += p.u * dt; p.y += p.v * dt; p.v += 9 * dt; p.life -= p.fall * dt; } fx.bits = fx.bits.filter(p => p.life > 0); for (const r of fx.rings) r.life -= dt * 1.9; fx.rings = fx.rings.filter(r => r.life > 0); fx.shake *= Math.exp(-dt * 9);
  }

  function draw(x, f, g, eye, fx, o) {
    const { w, h, z } = f, c = g.course, look = LOOK[c.look], s = shape(c), k = h / eye.h, half = w / k / 2, L = eye.x - half - f.pad / 2 / k, T = eye.y - eye.h / 2, Bm = T + eye.h, jx = fx.shake * Math.sin(g.time * 90) * .12, jy = fx.shake * Math.cos(g.time * 77) * .12, X = v => (v - L + jx) * k, Y = v => (v - T + jy) * k, seen = (y, r = 1) => y > T - r && y < Bm + r;
    const world = () => x.setTransform(k, 0, 0, k, (jx - L) * k, (jy - T) * k), flat = () => x.setTransform(1, 0, 0, 1, 0, 0);
    flat(); x.globalAlpha = 1; x.fillStyle = look.sky; x.fillRect(0, 0, w, h); x.fillStyle = look.glow; for (const [a, b, r] of s.stars) { x.globalAlpha = .12 + r * .16; const p = (b - T * .0025 * r) % 1; x.fillRect(a * w, (p < 0 ? p + 1 : p) * h, r * 2 * z, r * 2 * z); } x.globalAlpha = 1;
    // 길
    world(); const paint = s.paint ||= {}, fill = paint.x === x ? paint.fill : (paint.x = x, paint.fill = x.createLinearGradient(0, 0, 0, c.height), look.road.forEach((v, i) => paint.fill.addColorStop(i / 2, v)), paint.fill); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = look.glow; for (const [wide, a] of [[2.6, .05], [1.5, .08]]) { x.globalAlpha = a; x.lineWidth = wide; x.stroke(s.road); } x.globalAlpha = 1; x.fillStyle = fill; x.fill(s.road);
    x.save(); x.clip(s.road); x.fillStyle = look.glow; x.globalAlpha = .16; for (let b = Math.floor(T / 2) * 2; b < Bm; b += 2) for (let a = Math.floor(L / 2) * 2 + (b / 2 & 1); a < L + half * 2; a += 2) x.fillRect(a - .035, b - .035, .07, .07); x.globalAlpha = 1;
    x.strokeStyle = look.glow; x.lineWidth = .05; x.globalAlpha = .13; x.beginPath(); for (let b = Math.floor(T / 6) * 6; b < Bm; b += 6) { x.moveTo(L, b); x.lineTo(L + half * 2, b); } for (let a = 2; a < W; a += 6) { x.moveTo(a, T); x.lineTo(a, Bm); } x.stroke();
    x.lineWidth = .34; for (let b = Math.floor(T / 3) * 3; b < Bm; b += 3) { if (b < c.start[0][1] + 8 || b > c.mouth - 7) continue; const wave = (g.time * 1.4 - b / 9) % 1, on = wave < 0 ? wave + 1 : wave, a = middle(c, b), d = middle(c, b + .8) - middle(c, b - .8), q = Math.hypot(d, 1.6), p = d / q, v = 1.6 / q, put = (m, n, go) => x[go](a + m * v + n * p, b - m * p + n * v); x.globalAlpha = .1 + .34 * Math.max(0, 1 - on * 2.6); x.beginPath(); put(-.95, -.4, 'moveTo'); put(0, .45, 'lineTo'); put(.95, -.4, 'lineTo'); x.stroke(); } x.globalAlpha = 1;
    // 결승선
    if (seen(c.goal, 8)) { const a = c.x - 1.7, q = 3.4 / 8, g1 = x.createLinearGradient(0, c.goal - 5, 0, c.goal); g1.addColorStop(0, 'rgb(255 255 255/0)'); g1.addColorStop(1, 'rgb(255 255 255/.22)'); x.fillStyle = g1; x.fillRect(a, c.goal - 5, 3.4, 5); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#101828'; x.fillRect(a + i * q, c.goal + j * q, q + .02, q + .02); } } x.restore();
    // 섬과 벽. 넓고 옅은 빛부터 가는 심까지 겹쳐 긋는다
    x.fillStyle = look.sky; x.fill(s.isle); x.strokeStyle = look.glow; for (const [wide, a] of [[1.15, .13], [.66, .3]]) { x.globalAlpha = a; x.lineWidth = wide; x.stroke(s.wall); } x.globalAlpha = 1; x.strokeStyle = look.wall; x.lineWidth = THICK * 1.7; x.stroke(s.wall);
    // 벽의 등. 구슬이 지나가면 켜진다
    for (const [a, b] of s.lamps) { if (!seen(b)) continue; let on = 0; for (let i = 0; i < g.n && !on; i++) if (!g.inn[i] && Math.abs(g.y[i] - b) < 2.4) on = 1; x.globalAlpha = on ? .35 : .08; x.fillStyle = look.bump; x.beginPath(); x.arc(a, b, .62, 0, turn); x.fill(); x.globalAlpha = on ? 1 : .4; x.beginPath(); x.arc(a, b, .22, 0, turn); x.fill(); } x.globalAlpha = 1;
    const bar = (ax, ay, bx, by, t, color, glow = .28) => { x.strokeStyle = color; x.globalAlpha = glow; x.lineWidth = t * 2 + .7; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); x.globalAlpha = 1; x.lineWidth = t * 2; x.stroke(); x.strokeStyle = 'rgb(255 255 255/.55)'; x.lineWidth = Math.max(.06, t * .5); x.stroke(); };
    for (const l of s.kick) if (seen(l.ay, 3)) { const lit = Math.max(0, 1 - (g.time - l.hit) / .25); bar(l.ax, l.ay, l.bx, l.by, THICK * (1.7 + lit), look.bump, .28 + lit * .5); }
    for (const p of c.pegs) if (seen(p.y, 3)) {
      const lit = Math.max(0, 1 - (g.time - p.hit) / .3); if (!p.kick) { x.globalAlpha = .16 + lit * .5; x.fillStyle = look.glow; x.beginPath(); x.arc(p.x, p.y, p.r * 2, 0, turn); x.fill(); x.globalAlpha = 1; x.fillStyle = lit ? '#fff' : look.wall; x.beginPath(); x.arc(p.x, p.y, p.r, 0, turn); x.fill(); continue; }
      const r = p.r * (1 + lit * .12); x.globalAlpha = .18 + lit * .4; x.fillStyle = look.bump; x.beginPath(); x.arc(p.x, p.y, r * 1.5, 0, turn); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(p.x, p.y, r, 0, turn); x.fill(); x.fillStyle = look.sky; x.beginPath(); x.arc(p.x, p.y, r * .74, 0, turn); x.fill(); x.fillStyle = lit > .1 ? '#fff' : look.bump; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * turn - turn / 4, d = r * (i % 2 ? .24 : .52); x.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); } x.closePath(); x.fill();
    }
    for (const b of g.moving) if (seen(b.cy, b.far)) bar(b.ax, b.ay, b.bx, b.by, b.t, b.gate ? look.bump : look.move); for (const l of [c.spins, c.swings, c.flips]) for (const p of l) if (seen(p.y)) { x.fillStyle = look.sky; x.beginPath(); x.arc(p.x, p.y, .3, 0, turn); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, .15, 0, turn); x.fill(); }
    // 꼬리, 물결
    const list = []; for (let i = 0; i < g.n; i++) if (seen(g.y[i], 4)) list.push(i); list.sort((a, b) => g.y[a] - g.y[b]); x.globalCompositeOperation = 'lighter'; const long = g.n > 120 ? 6 : LONG;
    x.lineCap = 'butt'; if (o.live) for (const i of list) { x.strokeStyle = tint(g.owner[i]); let a = g.x[i], b = g.y[i]; for (let j = 0; j < long; j++) { const q = (i * LONG + (fx.at - j + LONG) % LONG) * 2, p = fx.tail[q], r = fx.tail[q + 1]; if (!(Math.abs(p - a) + Math.abs(r - b) < 3)) break; const t = 1 - j / long; x.globalAlpha = .34 * t; x.lineWidth = g.R * 1.7 * t; x.beginPath(); x.moveTo(a, b); x.lineTo(p, r); x.stroke(); a = p; b = r; } } x.lineCap = 'round';
    for (const r of fx.rings) { const t = 1 - r.life, e = 1 - (1 - t) * (1 - t); x.strokeStyle = r.color; x.globalAlpha = r.life * .9; x.lineWidth = .4 * r.life + .05; x.beginPath(); x.arc(r.x, r.y, r.far * e, 0, turn); x.stroke(); x.fillStyle = r.color; x.globalAlpha = r.life * .16; x.fill(); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    // 구슬
    const first = o.live ? lead(g) : -1; for (const i of list) { const [body, light] = marble(tint(g.owner[i])), r = g.R, a = g.x[i], b = g.y[i]; if (i === first || g.owner[i] === o.follow) { x.strokeStyle = '#fff'; x.globalAlpha = .9; x.lineWidth = .1; x.beginPath(); x.arc(a, b, r + .16, 0, turn); x.stroke(); x.globalAlpha = 1; } x.save(); x.translate(a, b); x.rotate(fx.spin[i]); x.drawImage(body, -r, -r, r * 2, r * 2); x.restore(); x.drawImage(light, a - r, b - r, r * 2, r * 2); }
    for (const p of fx.bits) { x.globalAlpha = clamp(p.life, 0, 1); x.fillStyle = p.color; x.beginPath(); x.arc(p.x, p.y, p.s, 0, turn); x.fill(); } x.globalAlpha = 1; flat();
    // 이름. 많으면 앞선 구슬부터 겹치지 않는 만큼만 쓴다
    const size = clamp(g.R * k * .95, 12 * z, 19 * z), put = []; x.font = D.font(size, 700); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4 * z; x.strokeStyle = 'rgb(5 8 18/.82)';
    for (const i of [...list].reverse()) { if (g.inn[i]) continue; const t = D.fit(x, g.items[g.owner[i]].name, 100 * z), m = x.measureText(t).width / 2, a = clamp(X(g.x[i]), m + 3, w - m - 3), b = Y(g.y[i]) - g.R * k - size * .72; if (g.owner[i] !== o.follow && put.some(p => Math.abs(p[0] - a) < p[2] + m + 3 * z && Math.abs(p[1] - b) < size)) continue; put.push([a, b, m]); x.strokeText(t, a, b); x.fillStyle = '#fff'; x.fillText(t, a, b); if (put.length >= (g.n > 60 ? 16 : 40)) break; }
    // 문이 열리기까지, 출발 셈
    for (const q of c.gates) if (q.wait && q.open > g.time && seen(q.ay)) { const a = X((q.ax + q.bx) / 2), b = Y(q.ay + 1.7), r = 17 * z; x.fillStyle = look.bump; x.beginPath(); x.arc(a, b, r, 0, turn); x.fill(); write(x, String(Math.ceil(q.open - g.time)), a, b + z, 20 * z, '#14100a', 'center', 700); }
    if (o.live && g.time < READY && !o.won) { const t = (READY - g.time) / (READY / 3), n = Math.ceil(t), p = t - n + 1; x.globalAlpha = Math.min(1, p * 2); write(x, String(n || 1), w / 2, h * .62, (90 + 50 * p) * z, '#fff', 'center', 700); x.globalAlpha = 1; }
    map(x, f, g, eye, half, look, s); if (o.live || f.wide) board(x, f, g, fx, o); if (o.won) card(x, f, g, look, o);
  }
  // 왼쪽 코스 지도. 좁은 화면에서는 가는 띠가 된다. 누르면 그곳을 본다
  function map(x, f, g, eye, half, look, s) {
    const { h, z, wide } = f, c = g.course, a = (wide ? 12 : 8) * z, b = 12 * z, sy = (h - 24 * z) / c.height, sx = wide ? Math.min(150 * z / W, sy) : 26 * z / W, mw = W * sx, mh = c.height * sy; f.map = [a, b, mw, mh, sx, sy]; x.fillStyle = 'rgb(5 8 18/.62)'; box(x, a - 4 * z, b - 4 * z, mw + 8 * z, mh + 8 * z, 10 * z); x.fill();
    x.save(); x.translate(a, b); x.scale(sx, sy); x.fillStyle = 'rgb(255 255 255/.16)'; x.fill(s.road); x.fillStyle = look.sky; x.fill(s.isle); x.strokeStyle = look.move; x.lineWidth = 1.4 * z / sy; x.globalAlpha = .75; x.beginPath(); for (const m of g.moving) { x.moveTo(m.ax, m.ay); x.lineTo(m.bx, m.by); } x.stroke(); x.fillStyle = look.bump; x.globalAlpha = .7; for (const p of c.pegs) if (p.kick) { x.beginPath(); x.arc(p.x, p.y, p.r, 0, turn); x.fill(); } x.globalAlpha = 1; x.fillStyle = '#fff'; x.fillRect(c.x - 1.7, c.goal, 3.4, 1.2); x.restore();
    const mid = eye.x - f.pad / 2 * eye.h / h, l = wide ? Math.max(0, mid - half) : 0, r = wide ? Math.min(W, mid + half) : W, t = Math.max(0, eye.y - eye.h / 2), e = Math.min(c.height, eye.y + eye.h / 2); x.strokeStyle = 'rgb(255 255 255/.7)'; x.lineWidth = 1.2 * z; x.strokeRect(a + l * sx, b + t * sy, (r - l) * sx, (e - t) * sy);
    const dot = (g.n > 60 ? 2 : 3) * z; for (let i = 0; i < g.n; i++) if (g.y[i] < c.height) { x.fillStyle = tint(g.owner[i]); x.beginPath(); x.arc(a + g.x[i] * sx, b + g.y[i] * sy, dot, 0, turn); x.fill(); }
  }
  // 오른쪽 순위표. 차례가 바뀌면 줄이 움직인다. 누르면 그 사람 구슬을 따라간다
  function board(x, f, g, fx, o) {
    const { w, h, z, wide } = f, late = o.mode === 'last', all = o.live ? ranks(g, late) : g.items.map((_, i) => i), wait = new Set(g.owner.filter((_, i) => !g.inn[i])), inn = new Set(!o.live ? [] : late ? all.filter(p => !wait.has(p)) : g.order.map(i => g.owner[i])), row = (wide ? 28 : 23) * z, wideness = (wide ? 176 : 98) * z, fit = wide ? Math.floor((h - 44 * z) / row) : 5, n = all.length === fit + 1 ? fit + 1 : Math.min(all.length, fit), a = w - wideness - 8 * z, b = 8 * z, more = all.length - n;
    x.fillStyle = 'rgb(5 8 18/.62)'; box(x, a, b, wideness, n * row + (more ? 24 : 10) * z, 10 * z); x.fill(); f.rows = []; const mark = o.mode === 'order' || late || !o.live ? -1 : o.count - 1;
    for (let i = n - 1; i >= 0; i--) { const p = all[i], want = i, was = fx.rows.get(p), at = was === undefined || !o.dt || Math.abs(was - want) > 4 ? want : was + (want - was) * (1 - Math.exp(-o.dt * 12)); fx.rows.set(p, at); const y = b + 5 * z + (at + .5) * row; f.rows.push([a, y - row / 2, wideness, row, p]);
      if (p === o.follow) { x.fillStyle = 'rgb(255 255 255/.18)'; box(x, a + 4 * z, y - row / 2 + z, wideness - 8 * z, row - 2 * z, 6 * z); x.fill(); } const done = inn.has(p), size = (wide ? 14 : 12) * z; if (o.live) write(x, String(i + 1), a + (wide ? 26 : 21) * z, y + z * .5, size, i <= mark && o.mode === 'win' || i === mark ? '#ffd84a' : 'rgb(255 255 255/.7)', 'right', 700);
      x.fillStyle = tint(p); x.beginPath(); x.arc(a + (wide ? 41 : 32) * z, y, (wide ? 6 : 5) * z, 0, turn); x.fill(); if (done) { x.strokeStyle = '#fff'; x.lineWidth = 2 * z; x.stroke(); } x.font = D.font(size); x.globalAlpha = done && !late ? 1 : .92; write(x, D.fit(x, g.items[p].name, wideness - (wide ? 64 : 48) * z), a + (wide ? 54 : 42) * z, y + z * .5, size, '#fff'); x.globalAlpha = 1; }
    for (const p of all.slice(n)) fx.rows.set(p, n); if (more) write(x, `그 밖에 ${more}명`, a + wideness / 2, b + n * row + 14 * z, 12 * z, 'rgb(255 255 255/.7)', 'center');
  }
  // 결과. 뒤에서 빛이 돌고 이름이 튀어나온다
  function card(x, f, g, look, { won, mode, count, age }) {
    const { w, h, z } = f, name = i => g.items[i].name, one = won.length === 1, t = Math.min(1, age / .4), pop = t < 1 ? 1 - Math.pow(1 - t, 3) * Math.cos(t * 7) : 1, rows = one ? won : won.slice(0, won.length > 8 ? 6 : 8), rest = won.length - rows.length, W1 = Math.min(w - 32 * z, 420 * z), head = one || mode === 'last' ? 54 : 0, H1 = (one ? 172 : head + 44 + rows.length * 42 + (rest ? 34 : 0)) * z, a = (w - W1) / 2, b = (h - H1) / 2, fade = Math.min(1, age / .3);
    x.save(); x.fillStyle = `rgb(5 8 18/${.62 * fade})`; x.fillRect(0, 0, w, h); x.translate(w / 2, h / 2); x.globalCompositeOperation = 'lighter'; x.fillStyle = one ? tint(won[0]) : look.glow; x.globalAlpha = .13 * fade; const far = Math.hypot(w, h) / 2; for (let i = 0; i < 12; i++) { const q = i / 12 * turn + age * .25; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(q) * far, Math.sin(q) * far); x.lineTo(Math.cos(q + .26) * far, Math.sin(q + .26) * far); x.fill(); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = fade; const s = .5 + .5 * pop; x.scale(s, s); x.translate(-w / 2, -h / 2);
    const edge = one ? tint(won[0]) : look.glow; x.fillStyle = edge; x.globalAlpha = .3 * fade; box(x, a - 6 * z, b - 6 * z, W1 + 12 * z, H1 + 12 * z, 24 * z); x.fill(); x.globalAlpha = fade; x.fillStyle = '#0d1428'; box(x, a, b, W1, H1, 18 * z); x.fill(); x.strokeStyle = edge; x.lineWidth = 3 * z; x.stroke();
    if (head) { const label = mode === 'last' ? '꼴찌' + (one ? '' : ` ${won.length}명`) : mode === 'nth' ? `${count}등` : '1등'; x.font = D.font(18 * z, 700); const m = x.measureText(label).width / 2 + 16 * z; x.fillStyle = '#ffd84a'; box(x, w / 2 - m, b + 24 * z, m * 2, 36 * z, 18 * z); x.fill(); write(x, label, w / 2, b + 42.5 * z, 18 * z, '#14100a', 'center', 700); }
    if (one) { let px = 56 * z; x.font = D.font(px, 700); while (px > 24 * z && x.measureText(name(won[0])).width > W1 - 48 * z) { px -= 2 * z; x.font = D.font(px, 700); } write(x, D.fit(x, name(won[0]), W1 - 48 * z), w / 2, b + 112 * z, px, '#fff', 'center', 700); }
    else { rows.forEach((p, i) => { const y = b + (head + 42 + i * 42) * z, label = mode === 'last' ? '' : `${i + 1}등`; if (label) write(x, label, a + 28 * z, y, 18 * z, '#ffd84a', 'left', 700); x.drawImage(marble(tint(p))[0], a + (label ? 82 : 28) * z, y - 10 * z, 20 * z, 20 * z); x.drawImage(marble(tint(p))[1], a + (label ? 82 : 28) * z, y - 10 * z, 20 * z, 20 * z); x.font = D.font(23 * z, 700); write(x, D.fit(x, name(p), W1 - (label ? 146 : 92) * z), a + (label ? 114 : 60) * z, y, 23 * z, '#fff', 'left', 700); }); if (rest) write(x, `그리고 ${rest}명 더`, a + 28 * z, b + H1 - 32 * z, 16 * z, 'rgb(255 255 255/.75)', 'left', 400); }
    x.restore(); if (D.still()) return;
    for (const p of f.paper ||= Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), v: .25 + Math.random() * .5, d: Math.random() * .6, s: 5 + Math.random() * 6, r: Math.random() * 7, c: BALLS[i % 12] }))) { const y = (age - p.d) * p.v * 1.3; if (y < 0 || y > 1) continue; x.save(); x.translate(p.x * w + Math.sin(age * 3 + p.r) * 14 * z, y * h); x.rotate(p.r + age * 4); x.fillStyle = p.c; x.fillRect(-p.s * z / 2, -p.s * z / 4, p.s * z, p.s * z / 2); x.restore(); }
  }

  B.start = () => {
    const $ = id => document.getElementById(id), P = root.Party, SAMPLE = ['지민', '서준', '하은', '도윤', '서연', '민준', '지우', '유나'], KEY = 'pinball', view = $('view'), form = document.querySelector('form'), HOLD = 2.8;
    let list = SAMPLE, items = [], key = seed(), game, scout, fx, eye = { x: 20, y: 10, h: 24 }, won = null, going = false, fast = false, given = false, note = '', before = null, out = [], rate = 1, age = 0, last = 0, loop = 0, film = null, video = null, heard = 0, beep = 0, follow = -1, look = null, f = null;
    const mode = () => $('mode').value, count = () => Number($('count').value), opts = () => ({ map: $('map').value, push: $('push').checked }), text = (b, s) => { $(b).querySelector('[data-t]').textContent = s; }, name = i => items[i].name;
    const screen = () => { const p = Math.min(2, devicePixelRatio || 1), w = view.clientWidth, h = view.clientHeight, a = Math.round(w * p), b = Math.round(h * p), paper = f?.paper; if (view.width !== a || view.height !== b) { view.width = a; view.height = b; } f = frame(a, b, p * clamp(h / 700, 1, 1.6)); f.paper = paper; return f; };
    const goal = f => look ? { x: look.x, y: look.y, h: base(f) } : aim(f, game, { follow, won, close: rate < .6 });
    function paint(dt = 0) { const f = screen(); if (!f.w) return; if (!going && !won) Object.assign(eye, goal(f)); draw(view.getContext('2d'), f, game, eye, fx, { live: going || !!won, won: won && age > 0 ? won : null, mode: mode(), count: count(), age, dt, follow }); }
    // 다음 도착까지 멀면 빨리, 승부가 나는 순간은 천천히
    function pace() { const t = game.time, next = scout.times[game.order.length], end = scout.end; if (won) return 1; if (end && end - t < .8) return .3; if (end && end - t < 2) return .7; return (next && game.order.length && next - t > 2.5 ? 2 : 1) * (fast ? 3 : 1); }
    function ahead() { const until = performance.now() + 5; while (!scout.done && !scout.end && performance.now() < until) { scout.go(); scout.hits.length = scout.waves.length = 0; if (verdict(mode(), count(), scout)) scout.end = scout.time; } }
    function tick(now) {
      if (!going && !won) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; ahead(); rate += (pace() - rate) * Math.min(1, dt * 10);
      let left = dt * rate + (tick.rest || 0); while (left >= DT) { left -= DT; if (!game.done) game.go(); if (!won) settle(); } tick.rest = left; noise(); stir(fx, game, dt * Math.min(1, rate), LOOK[game.course.look]); game.hits.length = game.waves.length = 0;
      if (look && now > look.until) look = null; pan(eye, goal(screen()), dt, look ? 2 : Math.max(1, rate)); if (won) age += dt; paint(dt); if (film) film.draw(dt);
      if (won && age > HOLD + 1.4) { loop = 0; film?.stop(); return; } loop = requestAnimationFrame(tick);
    }
    // 부딪힌 세기만큼 소리를 낸다. 셈에는 손대지 않는다. 도착할 때마다 한 음씩 높아진다
    function noise() {
      let top = null, kick = false; for (const h of game.hits) { if (h.kind === 'kick') kick = true; if (!top || h.p > top.p) top = h; } if (kick) P.sound.pong(top.x * 31 % 5); else if (top) P.sound.hit(Math.min(1, top.p / 14), top.kind === 'ball' ? 2600 + top.x * 17 % 700 : 1100 + top.x * 37 % 1200); if (game.waves.length) P.sound.boom();
      if (going && beep < 4) { const n = game.time >= READY ? 4 : 1 + Math.floor(game.time / (READY / 3)); if (n > beep) { beep = n; n === 4 ? P.sound.good() : P.sound.step(3); } } if (game.order.length > heard) { heard = game.order.length; if (going) P.sound.step(heard + 4); }
    }
    function settle() { const r = verdict(mode(), count(), game); if (!r) return; won = r; going = false; age = 0; look = null; if (f) f.paper = null; P.sound.win(); if (!given && !film && mode() !== 'order') out.push(...r.map(name)); show(); }
    function make() { items = balls(list); if (items.length < 2) return; heard = beep = 0; follow = -1; look = null; game = race(items, key, opts()); scout = race(items, key, opts()); fx = effects(game); won = null; going = false; fast = false; age = 0; rate = 1; tick.rest = 0; if (f) f.paper = null; }
    function roll(film = false) {
      if (items.length < 2) return; make(); going = true; if (!film) video = null; form.classList.add('is-rolling'); show(); Object.assign(eye, goal(screen()));
      if (D.still() && !film) return skip(); $('board').scrollIntoView({ block: 'start', behavior: 'smooth' }); last = performance.now(); cancelAnimationFrame(loop); loop = requestAnimationFrame(tick);
    }
    function skip() { game.run(() => { game.hits.length = game.waves.length = 0; return verdict(mode(), count(), game); }); settle(); Object.assign(eye, goal(screen())); age = D.still() ? 9 : 0; paint(); if (D.still()) return; last = performance.now(); cancelAnimationFrame(loop); loop = requestAnimationFrame(tick); }

    const RANK = { win: n => n > 1 ? `1등부터 ${n}등까지` : '1등을', last: n => n > 1 ? `끝에 남은 ${n}명을` : '꼴찌를', nth: n => `${n}등을`, order: () => '' };
    function show() {
      const m = mode(), few = items.length < 2; $('roll').hidden = going || !!won; $('roll').disabled = few; $('run').hidden = !going || !!film; $('acts').hidden = !won || !!film; $('fast').setAttribute('aria-pressed', fast);
      $('say').textContent = note || (few ? '이름을 두 개 이상 넣어 주세요' : film ? '녹화 중, 화면을 켜 두세요' : won ? m === 'order' ? '순서가 정해졌어요' : `${m === 'last' ? '꼴찌' : m === 'nth' ? `${count()}등` : '당첨'}: ${won.map(name).join(', ')}` : going ? `${MODES[m]}, ${game.map === 'any' ? '아무 코스' : MAPS[game.map].name}` : m === 'order' ? `${items.length}명의 순서를 정해요` : `${items.length}명 가운데 ${RANK[m](count())} 뽑아요`);
      $('list').hidden = !won || m !== 'order'; if (won && m === 'order') $('list').replaceChildren(...won.map(i => { const li = document.createElement('li'); li.textContent = name(i); return li; }));
      $('minus').hidden = given || m === 'order' || !won || items.length - won.length < 2; text('again', given ? '다시 보기' : '다시 굴리기'); $('edit').hidden = false; text('edit', given ? '새로 뽑기' : '이름 고치기'); text('minus', `${m === 'last' ? '꼴찌' : '당첨자'} 빼고 굴리기`); $('film').hidden = !TYPE; text('film', video ? '영상 저장' : '영상 만들기');
      $('settings').hidden = given || form.classList.contains('is-rolling'); $('settings').inert = going || !!film; form.classList.toggle('is-given', given);
      $('seen').replaceChildren(...out.map(s => { const li = document.createElement('li'); li.textContent = s; return li; })); $('box-seen').hidden = !out.length; text('reset', before ? '뺀 이름 되돌리기' : '기록 지우기');
    }
    // 설정이 바뀌면 처음부터
    function fresh() {
      const n = balls(list).length, m = mode(), c = $('count'); c.dataset.max = most(m, n); c.value = Math.max(1, Math.min(count(), c.dataset.max)); $('o-count').textContent = c.value; $('l-count').textContent = { win: '당첨 인원', last: '뽑을 인원', nth: '몇 등' }[m] || ''; $('box-count').hidden = m === 'order'; for (const id of ['mode', 'map']) document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === $(id).value));
      form.classList.remove('is-rolling'); note = n < list.length ? `구슬은 ${MAX}개까지 넣을 수 있어요` : ''; cancelAnimationFrame(loop); loop = 0; video = null; items = balls(list); if (n > 1) make(); show(); if (game) { paint(); D.ready(list.join('') + '1234567890등꼴찌그리고명더밖에').then(() => { if (!going) paint(); }); }
    }
    const store = () => { if (!given) D.keep(KEY, { p: before || list, m: mode(), c: count(), k: $('map').value, w: $('push').checked ? 1 : 0 }); };

    // 결과를 담은 그림. 많으면 여러 줄로 나눈다
    async function picture() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), m = mode(), n = won.length, cols = n > 60 ? 4 : n > 24 ? 3 : n > 10 ? 2 : 1, rows = Math.ceil(n / cols), big = n === 1, one = 960 / cols, size = cols > 2 ? 26 : 34; await D.ready(won.map(name).join('') + '핀볼 뽑기 결과1등꼴찌0123456789.:명도구팡tool.pangpang.me');
      c.width = 1080; c.height = (big ? 620 : 330 + rows * (size + 26)) + 60; x.fillStyle = '#0b1122'; x.fillRect(0, 0, c.width, c.height); write(x, '핀볼 뽑기 결과', 60, 90, 46, '#fff', 'left', 700); const d = new Date(), two = v => String(v).padStart(2, '0'); write(x, `${MODES[m]} · 모두 ${items.length}명 · ${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`, 60, 152, 26, 'rgb(255 255 255/.72)', 'left', 400);
      x.fillStyle = 'rgb(255 255 255/.16)'; x.fillRect(60, 196, 960, 3); if (big) { const [p, q] = marble(tint(won[0])); x.drawImage(p, 490, 236, 100, 100); x.drawImage(q, 490, 236, 100, 100); write(x, m === 'last' ? '꼴찌' : m === 'nth' ? `${count()}등` : '1등', 540, 382, 38, '#ffd84a', 'center', 700); x.font = D.font(96, 700); write(x, D.fit(x, name(won[0]), 940), 540, 478, 96, '#fff', 'center', 700); }
      else won.forEach((p, i) => { const a = 60 + Math.floor(i / rows) * one, b = 250 + i % rows * (size + 26), label = m === 'last' ? '' : `${i + 1}등`; if (label) write(x, label, a, b, size, '#ffd84a'); const at = label ? size * 2.9 : 0; x.font = D.font(size); write(x, D.fit(x, name(p), one - at - 20), a + at, b, size, '#fff'); });
      write(x, '도구팡 tool.pangpang.me', 1020, c.height - 44, 24, 'rgb(255 255 255/.6)', 'right', 400); return c;
    }
    // 같은 경기를 한 번 더 굴리면서 세로 영상으로 녹화한다
    const TYPE = typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const sorry = () => { note = '이 브라우저에서는 영상을 만들지 못했어요'; show(); note = ''; };
    function record() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), inner = document.createElement('canvas'), q = inner.getContext('2d'), f = frame(720, 1212, 2), bits = [], at = {}; c.width = inner.width = 720; c.height = 1280; inner.height = 1212; let over = false;
      const rec = new MediaRecorder(c.captureStream(30), { mimeType: TYPE, videoBitsPerSecond: 6e6 }), title = `핀볼 뽑기 · ${MODES[mode()]}`;
      film = { draw(dt) { const to = aim(f, game, { follow, won, close: rate < .6 }); if (!dt) Object.assign(at, to); else pan(at, to, dt, Math.max(1, rate)); x.fillStyle = '#0b1122'; x.fillRect(0, 0, 720, 68); write(x, title, 32, 35, 28, '#fff'); write(x, 'tool.pangpang.me', 688, 35, 22, 'rgb(255 255 255/.7)', 'right', 400); draw(q, f, game, at, fx, { live: true, won: won && age > 0 ? won : null, mode: mode(), count: count(), age, dt: 0, follow }); x.drawImage(inner, 0, 68); }, stop() { if (!over) { over = true; rec.stop(); } } };
      rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; rec.onstop = () => { film = null; const type = TYPE.split(';')[0]; video = bits.length ? new File(bits, `핀볼 뽑기.${type === 'video/mp4' ? 'mp4' : 'webm'}`, { type }) : null; show(); if (!video) sorry(); $('film').focus({ preventScroll: true }); };
      roll(true); film.draw(0); rec.start(1000);
    }

    const ent = D.entries({ max: MAX, share: true, tint, change: l => { list = l; before = null; out = []; fresh(); store(); } });
    form.addEventListener('submit', e => e.preventDefault()); form.addEventListener('input', e => { if (['mode', 'count', 'map', 'push'].includes(e.target.id)) { fresh(); store(); } });
    // 판 누르기: 굴리기 전에는 굴리고, 굴러가는 동안에는 지도에서 볼 곳을, 순위표에서 따라갈 사람을 고른다
    const point = e => { const r = view.getBoundingClientRect(), p = view.width / r.width; return [(e.clientX - r.left) * p, (e.clientY - r.top) * p]; }, inside = (q, [a, b, w, h]) => q[0] >= a && q[0] <= a + w && q[1] >= b && q[1] <= b + h; let press = null;
    const peek = q => { const [a, b, , , sx, sy] = f.map; look = { x: clamp((q[0] - a) / sx, 8, W - 8), y: clamp((q[1] - b) / sy, 0, game.course.height), until: performance.now() + 3000 }; };
    view.addEventListener('pointerdown', e => { if (!f || !going) return; const q = point(e); if (inside(q, f.map)) { press = 'map'; view.setPointerCapture(e.pointerId); peek(q); } else { const row = f.rows?.find(r => inside(q, r)); if (row) { follow = follow === row[4] ? -1 : row[4]; look = null; } } });
    view.addEventListener('pointermove', e => { if (!f) return; const q = point(e); if (press && going) peek(q); view.style.cursor = !won && (!going || inside(q, f.map) || f.rows?.some(r => inside(q, r))) ? 'pointer' : ''; }); for (const k of ['pointerup', 'pointercancel']) view.addEventListener(k, () => { press = null; }); view.addEventListener('click', () => { if (!going && !won) roll(); });
    $('roll').addEventListener('click', () => roll());
    $('again').addEventListener('click', () => { if (!given) key = seed(); roll(); });
    $('minus').addEventListener('click', () => { before ||= list; const gone = new Set(won); list = list.filter((_, i) => !gone.has(i)); ent.set(list); key = seed(); fresh(); roll(); });
    $('reset').addEventListener('click', () => { if (before) { list = before; before = null; ent.set(list); } out = []; fresh(); });
    $('fast').addEventListener('click', () => { fast = !fast; $('fast').setAttribute('aria-pressed', fast); }); $('skip').addEventListener('click', skip);
    $('edit').addEventListener('click', () => { if (given) { given = false; D.forget(); load(); } key = seed(); fresh(); });
    $('copy').addEventListener('click', e => { const m = mode(); D.copy(e.currentTarget, `핀볼 뽑기 결과 (${MODES[m]}, 모두 ${items.length}명)\n` + won.map((p, i) => `${m === 'last' ? '꼴찌' : m === 'nth' ? `${count()}등` : `${i + 1}등`}: ${name(p)}`).join('\n')); });
    $('link').addEventListener('click', e => D.link(e.currentTarget, '핀볼 뽑기', { v: VERSION, p: list, s: key, m: mode(), c: count(), k: $('map').value, w: $('push').checked ? 1 : 0 }));
    $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), '핀볼 뽑기 결과.png'); });
    $('film').addEventListener('click', e => { if (video) return D.file(e.currentTarget, video, video.name); try { record(); } catch (err) { film = null; if (going) skip(); sorry(); } });
    new ResizeObserver(() => { if (game && !loop) paint(); }).observe(view);

    const set = o => { $('mode').value = o ? o.mode : 'win'; $('count').value = o ? o.count : 1; $('map').value = o ? o.map : 'any'; $('push').checked = o ? o.push : true; };
    function load() { const s = D.kept(KEY), ok = read({ ...s, s: [0, 0, 0, 0] }); list = ok ? ok.list : SAMPLE; set(ok); ent.set(list); }
    D.setup(); P.button(); load(); const got = read(D.given()); if (got) { list = got.list; set(got); ent.set(list); if (got.old) D.forget(); else { given = true; key = got.seed; } }
    fresh(); if (got) { note = given ? '받은 핀볼이에요. 굴리면 보낸 사람과 똑같이 나와요.' : '예전 링크라 그때 경기는 볼 수 없어요. 새로 굴려 주세요.'; show(); note = ''; }
    // 화면 검사와 손으로 볼 때 쓴다
    B.now = { get game() { return game; }, get eye() { return eye; }, get rate() { return rate; }, to(t, s, map) { if (s) key = s; if (map) $('map').value = map; form.classList.add('is-rolling'); make(); going = true; show(); let k = 0; while (game.time < t && !game.done && !won) { game.go(); settle(); if (++k % 2 === 0) { stir(fx, game, DT * 2, LOOK[game.course.look]); game.hits.length = game.waves.length = 0; pan(eye, goal(screen()), DT * 2); } } if (won) age = 1.2; paint(1); } };
  };
})(globalThis);
