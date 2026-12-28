// 핀볼 뽑기. 똑같은 구슬의 출발 자리를 고르게 섞고, 굴려서 들어온 순서로 정한다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw;
  // VERSION: 구슬이 굴러가는 셈이나 코스를 바꾸면 하나 올린다. 옛 링크를 열었을 때 다른 결과가 나오지 않게 하려는 것
  const MAX = 300, VERSION = 1, W = 20, DT = 1 / 120, G = 11, FAST = 15, LIMIT = 120 * 240, WAIT = 2.5;

  // 씨앗이 같으면 언제나 같은 수가 나온다(sfc32). 링크를 받은 사람도 똑같은 경기를 본다
  function random(seed) {
    let [a, b, c, d] = seed; const next = () => { const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0; return t >>> 0; };
    for (let i = 0; i < 16; i++) next();
    const pick = n => { const top = Math.floor(4294967296 / n) * n; let v; do v = next(); while (v >= top); return v % n; }, real = () => next() / 4294967296;
    return { pick, real, some: (a, b) => a + (b - a) * real(), shuffle: list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = pick(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
  }
  const seed = () => Array.from(crypto.getRandomValues(new Int32Array(4)));
  // 한 바퀴를 1로 본 각도의 [cos, sin]. Math.cos는 브라우저마다 끝자리가 달라서 더하기와 곱하기로만 구한다
  function around(f) {
    f -= Math.floor(f); const q = Math.floor(f * 4 + .5), a = (f - q / 4) * 6.283185307179586, s = a * a;
    const sin = a * (1 - s / 6 * (1 - s / 20 * (1 - s / 42 * (1 - s / 72 * (1 - s / 110))))), cos = 1 - s / 2 * (1 - s / 12 * (1 - s / 30 * (1 - s / 56 * (1 - s / 90 * (1 - s / 132)))));
    return q % 4 === 0 ? [cos, sin] : q === 1 ? [-sin, cos] : q === 2 ? [-cos, -sin] : [sin, -cos];
  }

  // 코스 조각. 받은 y에서 시작해 높이를 돌려준다. add.line 벽, add.peg 핀, add.bump 튕기는 범퍼, add.spin 도는 막대, add.flip 핀볼 채, add.slide 좌우로 움직이는 지붕, add.gate 첫 구슬이 오면 WAIT초 뒤에 열리는 문
  const PARTS = {
    pegs(y, add, r) { for (let i = 0; i < 4; i++) for (let k = 0; k < (i % 2 ? 5 : 6); k++) add.peg((i % 2 ? 3.6 : 2) + 3.2 * k + r.some(-.2, .2), y + 1 + i * 2.5, .3); return 10; },
    mills(y, add, r) { const s = r.pick(2) ? 1 : -1; [4, 10, 16].forEach((x, i) => add.spin(x, y + 2.6, 2.1, 2, s * (i % 2 ? -1 : 1) * r.some(.28, .42), r.real())); add.line(0, y + 6, 2.2, y + 7.4); add.line(20, y + 6, 17.8, y + 7.4); [7, 13].forEach((x, i) => add.spin(x, y + 8, 2.1, 2, s * (i ? -1 : 1) * r.some(.28, .42), r.real())); return 11.5; },
    slopes(y, add, r) { const m = r.pick(2), x = v => m ? W - v : v; for (let i = 0; i < 2; i++) { const l = i % 2 ? v => W - v : v => v; add.line(x(l(0)), y + i * 5.6, x(l(14.4)), y + i * 5.6 + 4); } return 12; },
    neck(y, add, r) { add.line(0, y, 7.4, y + 4.6); add.line(20, y, 12.6, y + 4.6); add.spin(10, y + 7.6, 3.2, 1, (r.pick(2) ? 1 : -1) * r.some(.4, .55), r.real()); add.peg(3, y + 8.4, .3); add.peg(17, y + 8.4, .3); return 12; },
    bumpers(y, add, r) { [[5, 1.8], [15, 1.8], [10, 4.4], [4.4, 7], [15.6, 7], [10, 9.6]].forEach(([x, h]) => add.bump(x + r.some(-.3, .3), y + h, 1.2)); return 12.5; },
    flippers(y, add, r) { add.line(0, y, 5.6, y + 2.8); add.line(20, y, 14.4, y + 2.8); const p = r.some(1.9, 2.5), s = r.real(); add.flip(5.6, y + 3, 3.1, 1, p, s); add.flip(14.4, y + 3, 3.1, -1, p, s + r.some(.3, .6)); add.bump(10, y + 8, .9); add.peg(5, y + 7.4, .3); add.peg(15, y + 7.4, .3); return 10.5; },
    roofs(y, add, r) { [[6, 1], [14, 4], [6, 7], [14, 10]].forEach(([x, h]) => add.slide(x, y + h, 2.6, 3, r.some(.22, .34), r.real())); return 13; }
  };
  // 문. 앞서간 구슬이 기다리는 동안 무리가 다시 모인다
  function gate(y, add) { add.line(0, y, 8, y + 5); add.line(20, y, 12, y + 5); add.line(8, y + 5, 8, y + 6.4); add.line(12, y + 5, 12, y + 6.4); add.gate(8, y + 6, 12); return 8.5; }
  // 구슬이 많으면 작게
  const size = n => n <= 12 ? .55 : n <= 30 ? .48 : n <= 60 ? .42 : n <= 120 ? .36 : .3;
  function course(n, r) {
    const c = { lines: [], pegs: [], spins: [], flips: [], slides: [], gates: [], names: [] }, R = size(n), gap = Math.max(R * 2.6, Math.min(3, (W - 2) / n)), per = Math.min(n, Math.floor((W - 2) / gap + 1e-6)), rows = Math.ceil(n / per), tall = R * 2.6;
    c.start = Array.from({ length: n }, (_, i) => { const row = Math.floor(i / per), full = row === rows - 1 ? n - row * per : per; return [W / 2 + (i % per - (full - 1) / 2) * gap, 2.5 + (rows - 1 - row) * tall]; });
    const add = { line: (ax, ay, bx, by) => c.lines.push({ ax, ay, bx, by }), peg: (x, y, r) => c.pegs.push({ x, y, r, kick: 0, hit: -99 }), bump: (x, y, r) => c.pegs.push({ x, y, r, kick: 9, hit: -99 }),
      spin: (x, y, len, arms, speed, at) => c.spins.push({ x, y, len, arms, speed, at }), flip: (x, y, len, side, every, at) => c.flips.push({ x, y, len, side, every, at }), slide: (x, y, len, far, speed, at) => c.slides.push({ x, y, len, far, speed, at }), gate: (a, y, b) => c.gates.push({ ax: a, ay: y, bx: b, by: y, open: 0 }) };
    let y = 2.5 + rows * tall + 3; c.top = y;
    // 조각 일곱 가지를 모두 넣고 차례만 섞는다. 가운데와 도착선 앞에는 문이 있다
    r.shuffle(Object.keys(PARTS)).forEach((k, i) => { if (i === 4) { c.names.push(['gate', y]); y += gate(y, add); } c.names.push([k, y]); y += PARTS[k](y, add, r); });
    y += 1; add.line(0, y, 8.5, y + 6); add.line(20, y, 11.5, y + 6); add.spin(10, y + 3, 1.2, 1, (r.pick(2) ? 1 : -1) * .6, r.real()); add.line(8.5, y + 6, 8.5, y + 13.5); add.line(11.5, y + 6, 11.5, y + 13.5); add.gate(8.5, y + 7, 11.5);
    c.names.push(['end', y]); c.goal = y + 10.5; c.height = y + 14.5; return c;
  }

  const THICK = .16;
  // 움직이는 것들이 t초에 있는 자리. 선분마다 끝점, 도는 가운데와 빠르기(w), 옆으로 가는 빠르기(v)
  function moving(c, t) {
    const out = [];
    for (const s of c.spins) for (let k = 0; k < s.arms; k++) { const [x, y] = around(s.at + s.speed * t + k / s.arms / 2); out.push({ ax: s.x - x * s.len, ay: s.y - y * s.len, bx: s.x + x * s.len, by: s.y + y * s.len, cx: s.x, cy: s.y, w: s.speed * 6.283185307179586, v: 0 }); }
    // 채는 아래로 기울어 있다가 한 번씩 재빨리 올려 친다
    for (const f of c.flips) { let p = f.at + t / f.every; p -= Math.floor(p); const up = .1 / f.every, hold = .16 / f.every, down = .4 / f.every, turn = -.17; const [k, w] = p < up ? [p / up, turn / .1] : p < up + hold ? [1, 0] : p < up + hold + down ? [1 - (p - up - hold) / down, -turn / .4] : [0, 0];
      const [x, y] = around(.075 + turn * k); out.push({ ax: f.x, ay: f.y, bx: f.x + x * f.len * f.side, by: f.y + y * f.len, cx: f.x, cy: f.y, w: w * 6.283185307179586 * f.side, v: 0, flip: true }); }
    for (const s of c.slides) { let p = s.at + s.speed * t; p -= Math.floor(p); const x = s.x + s.far * (p < .5 ? 4 * p - 1 : 3 - 4 * p), v = s.far * s.speed * (p < .5 ? 4 : -4); for (const e of [-1, 1]) out.push({ ax: x, ay: s.y, bx: x + e * s.len, by: s.y + 1.3, cx: x, cy: s.y, w: 0, v }); }
    for (const g of c.gates) if (!g.open || t < g.open) out.push({ ax: g.ax, ay: g.ay, bx: g.bx, by: g.by, cx: g.ax, cy: g.ay, w: 0, v: 0, gate: g });
    return out;
  }

  // 경기 하나. items는 [{ name, n }], 구슬마다 주인(owner)이 있다
  function race(items, seed) {
    const r = random(seed), owner = r.shuffle(items.flatMap((it, i) => Array(it.n).fill(i))), n = owner.length, c = course(n, r), R = size(n);
    const x = new Float64Array(n), y = new Float64Array(n), u = new Float64Array(n), v = new Float64Array(n), best = new Float64Array(n), since = new Int32Array(n), stuck = new Int32Array(n), ghost = new Int32Array(n), idle = new Int32Array(n), inn = new Uint8Array(n), order = [], times = [];
    c.start.forEach(([a, b], i) => { x[i] = a + r.some(-.05, .05); y[i] = best[i] = b; });
    // 높이마다 닿을 수 있는 것만 모아 둔다
    const ROW = 2, still = []; const put = (a, b, o) => { for (let k = Math.max(0, Math.floor((a - 1) / ROW)); k <= Math.floor((b + 1) / ROW); k++) (still[k] ||= { lines: [], pegs: [] })[o.r ? 'pegs' : 'lines'].push(o); };
    for (const l of c.lines) put(Math.min(l.ay, l.by), Math.max(l.ay, l.by), l); for (const p of c.pegs) put(p.y - p.r, p.y + p.r, p);
    const me = { items, seed, owner, n, R, course: c, x, y, u, v, inn, order, times, time: 0, step: 0, hit: 0, moving: moving(c, 0), done: false, go, run };

    // 구슬 i를 (nx, ny) 쪽으로 밀어내고 튕긴다. (mx, my)는 부딪힌 것의 빠르기
    function bounce(i, nx, ny, deep, mx, my, spring, kick) {
      x[i] += nx * deep; y[i] += ny * deep; const du = u[i] - mx, dv = v[i] - my, vn = du * nx + dv * ny; if (vn >= 0 && !kick) return; if (-vn > me.hit || kick) me.hit = Math.max(-vn, kick || 0);
      const j = kick ? Math.max(kick, -vn * .8) - Math.min(vn, 0) : -vn * (1 + (vn < -1.2 ? spring : 0)); u[i] += j * nx; v[i] += j * ny;
    }
    function line(i, l, mx, my, w, cx, cy, spring) {
      const ex = l.bx - l.ax, ey = l.by - l.ay; let k = ((x[i] - l.ax) * ex + (y[i] - l.ay) * ey) / (ex * ex + ey * ey); k = k < 0 ? 0 : k > 1 ? 1 : k;
      const px = l.ax + ex * k, py = l.ay + ey * k, dx = x[i] - px, dy = y[i] - py, far = R + THICK, s = dx * dx + dy * dy; if (s >= far * far) return;
      const d = Math.sqrt(s) || 1e-9; bounce(i, dx / d, dy / d, far - d, mx - w * (py - cy), my + w * (px - cx), spring, 0);
    }
    function go() {
      if (me.done) return; me.time = ++me.step * DT; const bars = me.moving = moving(c, me.time), late = [];
      for (let i = 0; i < n; i++) {
        if (inn[i]) { if (y[i] < c.height + 4) { v[i] += G * DT; y[i] += v[i] * DT; } continue; }
        const was = y[i]; v[i] += G * DT; u[i] *= .9995; v[i] *= .9995; const s = Math.sqrt(u[i] * u[i] + v[i] * v[i]); if (s > FAST) { u[i] *= FAST / s; v[i] *= FAST / s; }
        x[i] += u[i] * DT; y[i] += v[i] * DT;
        if (y[i] >= c.goal) { late.push([(c.goal - was) / (y[i] - was), i]); continue; }
        if (x[i] < R) { x[i] = R; if (u[i] < 0) u[i] *= -.5; } else if (x[i] > W - R) { x[i] = W - R; if (u[i] > 0) u[i] *= -.5; }
        for (const g of c.gates) if (!g.open && y[i] > g.ay - 1.6) g.open = me.time + WAIT;
        if (y[i] < R) { y[i] = R; if (v[i] < 0) v[i] *= -.3; }
        if (me.step < ghost[i]) continue;
        const near = still[Math.floor(y[i] / ROW)];
        if (near) { for (const l of near.lines) line(i, l, 0, 0, 0, 0, 0, .35); for (const p of near.pegs) { const dx = x[i] - p.x, dy = y[i] - p.y, far = R + p.r, s = dx * dx + dy * dy; if (s < far * far) { const d = Math.sqrt(s) || 1e-9; if (p.kick) p.hit = me.time; bounce(i, dx / d, dy / d, far - d, 0, 0, .55, p.kick); } } }
        for (const b of bars) if (b.cy - y[i] < 5 && y[i] - b.cy < 5) line(i, b, b.v, 0, b.w, b.cx, b.cy, .3);
        // 3초 넘게 멈춰 있거나 12초 동안 더 내려가지 못한 구슬은 톡 튕겨 준다. 네 번 해도 그대로면 잠깐 통과시킨다
        idle[i] = u[i] * u[i] + v[i] * v[i] < 1 ? idle[i] + 1 : 0;
        if (y[i] > best[i] + .4) { best[i] = y[i]; since[i] = me.step; stuck[i] = 0; } else if (me.step - since[i] > 480 && idle[i] > 400 || me.step - since[i] > 1440) { since[i] = me.step; best[i] = y[i]; if (++stuck[i] > 4) { ghost[i] = me.step + 60; stuck[i] = 0; } else { u[i] = r.some(-7, 7); v[i] = -r.some(4, 8); } }
      }
      const near = R * 2; for (let i = 0; i < n; i++) if (!inn[i]) for (let j = i + 1; j < n; j++) {
        const dy = y[j] - y[i]; if (dy >= near || dy <= -near || inn[j]) continue; const dx = x[j] - x[i], s = dx * dx + dy * dy; if (s >= near * near) continue;
        const d = Math.sqrt(s) || 1e-9, a = dx / d, b = dy / d, p = (near - d) / 2; x[i] -= a * p; y[i] -= b * p; x[j] += a * p; y[j] += b * p;
        const vn = (u[j] - u[i]) * a + (v[j] - v[i]) * b; if (vn < 0) { const k = -vn * (vn < -1 ? .7 : .5); u[i] -= k * a; v[i] -= k * b; u[j] += k * a; v[j] += k * b; }
      }
      for (const [, i] of late.sort((a, b) => a[0] - b[0] || a[1] - b[1])) { inn[i] = 1; order.push(i); times.push(me.time); }
      if (order.length < n && me.step >= LIMIT) for (const i of [...Array(n).keys()].filter(i => !inn[i]).sort((a, b) => y[b] - y[a] || a - b)) { inn[i] = 1; order.push(i); times.push(me.time); }
      me.done = order.length === n;
    }
    // stop이 참이 될 때까지 화면 없이 굴린다
    function run(stop = () => false) { while (!me.done && !stop()) go(); return me; }
    return me;
  }

  // 사람은 처음 들어온 구슬로 순서를 매긴다. 꼴찌는 마지막 구슬까지 다 들어온 사람을 빼고 남은 사람. 아직 모르면 null
  function verdict(mode, count, game) {
    const people = game.items.length, first = [...new Set(game.order.map(i => game.owner[i]))], all = [...Array(people).keys()];
    if (mode === 'order') return first.length < people - 1 ? null : [...first, ...all.filter(i => !first.includes(i))];
    if (mode === 'last') { const left = new Set(game.owner.filter((_, i) => !game.inn[i])); if (left.size > count) return null; const late = [...new Set(game.order.map(i => game.owner[i]).reverse())].filter(i => !left.has(i)); return [...all.filter(i => left.has(i)), ...late].slice(0, count); }
    return first.length < count ? null : mode === 'nth' ? [first[count - 1]] : first.slice(0, count);
  }
  const MODES = { win: '1등 뽑기', last: '꼴찌 뽑기', nth: '등수 고르기', order: '순서 정하기' };
  // 이름 줄을 구슬로. 구슬이 MAX를 넘으면 뒤는 버린다
  function balls(list) { let left = MAX; const out = []; for (const line of list) { const it = D.item(line); it.n = Math.min(it.n, left); if (!it.n) break; left -= it.n; out.push(it); } return out; }
  const most = (mode, people) => mode === 'nth' ? people : Math.max(1, people - 1);
  // 받은 링크가 쓸 수 있는 모양인지
  function read(o) {
    if (!Array.isArray(o?.p) || o.p.length < 2 || o.p.length > MAX || !o.p.every(s => typeof s === 'string' && s.trim() && s.length <= 60) || !Object.hasOwn(MODES, o.m)) return null;
    const people = balls(o.p).length; if (people !== o.p.length || !Number.isInteger(o.c) || o.c < 1 || o.c > most(o.m, people) || !Array.isArray(o.s) || o.s.length !== 4 || !o.s.every(v => Number.isInteger(v) && v === (v | 0))) return null;
    return { list: o.p, seed: o.s, mode: o.m, count: o.c, old: o.v !== VERSION };
  }
  const api = { MAX, VERSION, W, THICK, PARTS, MODES, random, seed, around, course, moving, size, race, verdict, balls, most, read };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // 화면. 좌표는 코스의 칸(가로 20)이고, k를 곱하면 점이 된다. z는 글자 크기의 배율
  const NAVY = '#1c2742', ORANGE = '#ff7a2e', turn = Math.PI * 2;
  const box = (x, a, b, w, h, r) => { x.beginPath(); x[x.roundRect ? 'roundRect' : 'rect'](a, b, w, h, r); };
  const write = (x, s, a, b, size, fill, align = 'left', weight = 600) => { x.font = D.font(size, weight); x.fillStyle = fill; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  function frame(w, h, z) { const wide = w > h && w >= 560 * z, side = wide ? 168 * z : 0, bar = 18 * z, room = w - side - bar - 8 * z, k = Math.min(room / W, h / 21); return { w, h, z, k, wide, tall: h / k, left: side + 4 * z + (room - W * k) / 2, bar: w - bar / 2 }; }
  // 앞선 차례. 들어온 사람이 먼저고, 나머지는 아래에 있는 순서. 꼴찌 뽑기에서는 가장 늦은 구슬로 본다
  function ranks(g, late) { const run = []; for (let i = 0; i < g.n; i++) if (!g.inn[i]) run.push(i); run.sort((a, b) => g.y[b] - g.y[a]); const all = [...g.order, ...run].map(i => g.owner[i]); return late ? [...new Set(all.reverse())].reverse() : [...new Set(all)]; }
  const lead = g => { let b = -1; for (let i = 0; i < g.n; i++) if (!g.inn[i] && (b < 0 || g.y[i] > g.y[b])) b = i; return b; };
  function draw(x, f, g, cam, more) {
    const { w, h, z, k, left } = f, c = g.course, X = v => left + v * k, Y = v => (v - cam) * k, seen = (a, b) => b > cam - 1 && a < cam + f.tall + 1, people = g.items.length, tint = i => D.color(g.owner[i], people);
    x.fillStyle = '#eef1f7'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(X(0), 0, W * k, h);
    x.fillStyle = '#f4f6fa'; for (let v = Math.floor(cam / 8) * 8; v < cam + f.tall; v += 8) x.fillRect(X(0), Y(v), W * k, 4 * k);
    // 도착선
    if (seen(c.goal, c.goal)) { const s = 3 / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : NAVY; x.fillRect(X(8.5 + i * s), Y(c.goal + j * s), s * k + .5, s * k + .5); } write(x, '도착', X(12.4), Y(c.goal + s), 15 * z, NAVY); }
    x.lineCap = 'round'; const wall = (l, color) => { x.strokeStyle = color; x.lineWidth = THICK * 2 * k; x.beginPath(); x.moveTo(X(l.ax), Y(l.ay)); x.lineTo(X(l.bx), Y(l.by)); x.stroke(); };
    for (const l of c.lines) if (seen(Math.min(l.ay, l.by), Math.max(l.ay, l.by))) wall(l, NAVY);
    x.fillStyle = NAVY; x.fillRect(X(0) - THICK * k, 0, THICK * k, h); x.fillRect(X(W), 0, THICK * k, h);
    for (const p of c.pegs) if (seen(p.y - 2, p.y + 2)) {
      const lit = p.kick ? Math.max(0, 1 - (g.time - p.hit) / .25) : 0; x.beginPath(); x.arc(X(p.x), Y(p.y), (p.r + lit * .18) * k, 0, turn); x.fillStyle = p.kick ? ORANGE : '#8d99b5'; x.fill();
      if (p.kick) { x.beginPath(); x.arc(X(p.x), Y(p.y), p.r * .56 * k, 0, turn); x.fillStyle = lit ? '#fff' : '#ffd9c2'; x.fill(); }
    }
    for (const b of g.moving) if (seen(b.cy - 4, b.cy + 4)) wall(b, b.flip || b.gate ? ORANGE : '#5c6f9e'); x.fillStyle = '#fff'; for (const s of c.spins) if (seen(s.y, s.y)) { x.beginPath(); x.arc(X(s.x), Y(s.y), .13 * k, 0, turn); x.fill(); }
    for (const o of c.gates) if (o.open > g.time && seen(o.ay, o.ay)) { const a = X((o.ax + o.bx) / 2), b = Y(o.ay + 1.5), r = 13 * z; x.beginPath(); x.arc(a, b, r, 0, turn); x.fillStyle = ORANGE; x.fill(); write(x, String(Math.ceil(o.open - g.time)), a, b + z, 16 * z, '#171717', 'center'); }
    // 구슬, 그 위에 이름. 많으면 앞선 구슬부터 겹치지 않는 만큼만 쓴다
    const list = []; for (let i = 0; i < g.n; i++) if (seen(g.y[i], g.y[i])) list.push(i); list.sort((a, b) => g.y[a] - g.y[b]);
    for (const i of list) { const a = X(g.x[i]), b = Y(g.y[i]), r = g.R * k; x.beginPath(); x.arc(a, b, r, 0, turn); x.fillStyle = tint(i); x.fill(); x.beginPath(); x.arc(a - r * .32, b - r * .34, r * .26, 0, turn); x.fillStyle = 'rgb(255 255 255/.75)'; x.fill(); }
    const size = Math.max(12, Math.min(16, g.R * k * 1.5 / z)) * z, put = []; x.font = D.font(size); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4 * z; x.strokeStyle = 'rgb(255 255 255/.9)';
    for (const i of list.reverse()) {
      const s = D.fit(x, g.items[g.owner[i]].name, 90 * z), half = x.measureText(s).width / 2, a = Math.max(half + 2, Math.min(w - half - 2, X(g.x[i]))), b = Y(g.y[i]) - g.R * k - size * .62;
      if (g.n > 12 && put.some(p => Math.abs(p[0] - a) < p[2] + half + 2 && Math.abs(p[1] - b) < size)) continue; put.push([a, b, half]); x.strokeText(s, a, b); x.fillStyle = '#171717'; x.fillText(s, a, b); if (put.length >= (g.n > 60 ? 15 : 40)) break;
    }
    // 오른쪽 길잡이: 코스 전체에서 구슬이 어디쯤인지
    const t0 = 14 * z, t1 = h - 14 * z, at = v => t0 + (t1 - t0) * Math.min(1, v / c.goal); x.strokeStyle = '#cfd6e4'; x.lineWidth = 4 * z; x.beginPath(); x.moveTo(f.bar, t0); x.lineTo(f.bar, t1); x.stroke(); for (let i = 0; i < g.n; i++) { x.beginPath(); x.arc(f.bar, at(g.y[i]), 4 * z, 0, turn); x.fillStyle = tint(i); x.fill(); }
    if (more.live || f.wide) board(x, f, g, more.live, more.mode === 'last'); if (more.won) card(x, f, g, more);
  }
  // 앞선 사람. 넓은 화면은 왼쪽에 세로로, 휴대폰은 위에 한 줄로. 굴리기 전에는 번호 없이 넣은 차례로
  function board(x, f, g, live, late) {
    const { w, h, z } = f, all = live ? ranks(g, late) : g.items.map((_, i) => i), wait = new Set(g.owner.filter((_, i) => !g.inn[i])), inn = new Set(!live ? all : late ? all.filter(p => !wait.has(p)) : g.order.map(i => g.owner[i])), n = Math.min(all.length, f.wide ? Math.floor((h - 32 * z) / (30 * z)) : 3), tag = (p, i, a, b, wide) => { const c = D.color(p, g.items.length); x.beginPath(); x.arc(a + 11 * z, b, 11 * z, 0, turn); x.fillStyle = inn.has(p) ? c : '#fff'; x.fill(); x.lineWidth = 2 * z; x.strokeStyle = c; x.stroke(); if (live) write(x, String(i + 1), a + 11 * z, b + z * .5, (i > 98 ? 9 : 12) * z, inn.has(p) ? '#fff' : c, 'center'); x.font = D.font(14 * z); write(x, D.fit(x, g.items[p].name, wide), a + 29 * z, b, 14 * z, '#171717'); };
    if (f.wide) { for (let i = 0; i < n; i++) tag(all[i], i, 16 * z, (26 + i * 30) * z, Math.max(100 * z, f.left - 60 * z)); return; }
    x.fillStyle = 'rgb(255 255 255/.92)'; x.fillRect(0, 0, w, 36 * z); const one = (w - 24 * z) / 3; for (let i = 0; i < n; i++) tag(all[i], i, 10 * z + i * one, 18 * z, one - 36 * z);
  }
  // 결과 카드
  function card(x, f, g, { won, mode, count, age }) {
    const { w, h, z } = f, name = i => g.items[i].name, one = won.length === 1, pop = Math.min(1, age / .22), rows = one ? won : won.slice(0, 6), rest = won.length - rows.length, W1 = Math.min(w - 40 * z, 380 * z), head = one || mode === 'last' ? 50 : 0, H1 = (one ? 150 : head + 44 + rows.length * 40 + (rest ? 34 : 0)) * z, a = (w - W1) / 2, b = (h - H1) / 2;
    x.save(); x.fillStyle = `rgb(238 241 247/${.72 * pop})`; x.fillRect(0, 0, w, h); x.translate(w / 2, h / 2); const s = .86 + .14 * pop; x.scale(s, s); x.translate(-w / 2, -h / 2); x.globalAlpha = pop;
    x.shadowColor = 'rgb(10 16 29/.24)'; x.shadowBlur = 24 * z; x.shadowOffsetY = 6 * z; x.fillStyle = '#fff'; box(x, a, b, W1, H1, 16 * z); x.fill(); x.shadowColor = 'transparent';
    if (head) { const label = mode === 'last' ? '꼴찌' + (one ? '' : ` ${won.length}명`) : mode === 'nth' ? `${count}등` : '1등'; x.font = D.font(16 * z); const half = x.measureText(label).width / 2 + 14 * z; x.fillStyle = ORANGE; box(x, w / 2 - half, b + 24 * z, half * 2, 32 * z, 16 * z); x.fill(); write(x, label, w / 2, b + 40.5 * z, 16 * z, '#171717', 'center'); }
    if (one) { let px = 44 * z; x.font = D.font(px, 700); while (px > 22 * z && x.measureText(name(won[0])).width > W1 - 40 * z) { px -= 2 * z; x.font = D.font(px, 700); } write(x, D.fit(x, name(won[0]), W1 - 40 * z), w / 2, b + 98 * z, px, NAVY, 'center', 700); }
    else { rows.forEach((p, i) => { const y = b + (head + 42 + i * 40) * z, label = mode === 'last' ? '' : `${i + 1}등`; if (label) write(x, label, a + 28 * z, y, 18 * z, '#c2410c'); x.font = D.font(22 * z, 700); write(x, D.fit(x, name(p), W1 - (label ? 110 : 56) * z), a + (label ? 82 : 28) * z, y, 22 * z, NAVY, 'left', 700); }); if (rest) write(x, `그리고 ${rest}명 더`, a + 28 * z, b + H1 - 32 * z, 16 * z, '#525252', 'left', 400); }
    x.restore();
    for (const p of f.paper ||= Array.from({ length: 70 }, () => ({ x: Math.random(), v: .25 + Math.random() * .5, d: Math.random() * .5, s: 5 + Math.random() * 6, r: Math.random() * 7, c: D.COLORS[Math.floor(Math.random() * 12)] }))) { const y = (age - p.d) * p.v * 1.3; if (y < 0 || y > 1) continue; x.save(); x.translate(p.x * w + Math.sin(age * 3 + p.r) * 14 * z, y * h); x.rotate(p.r + age * 4); x.fillStyle = p.c; x.fillRect(-p.s * z / 2, -p.s * z / 4, p.s * z, p.s * z / 2); x.restore(); }
  }

  api.start = () => {
    const $ = id => document.getElementById(id), P = root.Party, SAMPLE = ['지민', '서준', '하은', '도윤', '서연', '민준', '지우', '유나'], KEY = 'pinball', view = $('view'), HOLD = 2.6;
    let list = SAMPLE, items = [], key = seed(), game, scout, won = null, going = false, fast = false, given = false, note = '', before = null, out = [], cam = 0, rate = 1, age = 0, last = 0, loop = 0, film = null, video = null, heard = 0;
    const mode = () => $('mode').value, count = () => Number($('count').value), text = (b, s) => { $(b).querySelector('[data-t]').textContent = s; }, name = i => items[i].name;
    const screen = () => { const p = Math.min(3, devicePixelRatio || 1), w = view.clientWidth, h = view.clientHeight, a = Math.round(w * p), b = Math.round(h * p); if (view.width !== a || view.height !== b) { view.width = a; view.height = b; } const f = frame(a, b, p * Math.max(1, Math.min(2, h / 600))); $('roll').style.left = (f.left + W * f.k / 2) / p + 'px'; return f; };
    // 앞선 구슬을 따라간다. 도착선이 보이면 거기 멈춘다
    const aim = f => { const i = lead(game), y = i < 0 || won ? game.course.goal : game.y[i]; return Math.max(0, Math.min(game.course.height - f.tall, y - f.tall * .45)); };
    function paint() { const f = screen(); if (!f.w) return; if (!going && !won) cam = 0; draw(view.getContext('2d'), Object.assign(f, { paper: view.paper }), game, cam, { live: going || !!won, won: won && age > 0 ? won : null, mode: mode(), count: count(), age }); view.paper = f.paper; }
    // 다음 도착까지 멀면 빨리, 승부가 나는 순간은 천천히
    function pace() {
      const t = game.time, next = scout.times[game.order.length], end = scout.end; if (won) return 1; if (end && end - t < .7) return .35;
      return (next && next - t > (game.order.length ? 2.5 : 14) ? 2 : 1) * (fast ? 3 : 1);
    }
    function look() { const until = performance.now() + 5; while (!scout.done && !scout.end && performance.now() < until) { scout.go(); if (verdict(mode(), count(), scout)) scout.end = scout.time; } }
    function tick(now) {
      if (!going && !won) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; look(); rate += (pace() - rate) * Math.min(1, dt * 10);
      let left = dt * rate + (tick.rest || 0); while (left >= DT) { left -= DT; if (!game.done) game.go(); if (!won) settle(); } tick.rest = left; noise();
      const f = screen(), to = aim(f); cam += (to - cam) * Math.min(1, dt * 5 * Math.max(1, rate)); if (won) age += dt; paint(); if (film) film.draw(dt);
      if (won && age > HOLD + 1.4) { loop = 0; film?.stop(); return; } loop = requestAnimationFrame(tick);
    }
    // 부딪힌 세기만큼 소리를 낸다. 셈에는 손대지 않는다. 도착할 때마다 한 음씩 높아진다
    function noise() { if (game.hit > 1.5) P.sound.hit(Math.min(1, game.hit / 14), 1100 + game.hit % 1 * 1300); game.hit = 0; if (game.order.length > heard) { heard = game.order.length; if (going) P.sound.step(heard + 4); } }
    function settle() { const r = verdict(mode(), count(), game); if (!r) return; won = r; going = false; age = 0; view.paper = null; P.sound.win(); if (!film) P.confetti(view.parentNode, { from: [.5, .55] }); if (!given && !film && mode() !== 'order') out.push(...r.map(name)); show(); }
    function make() { items = balls(list); if (items.length < 2) return; heard = 0; game = race(items, key); scout = race(items, key); won = null; going = false; fast = false; age = 0; rate = 1; tick.rest = 0; view.paper = null; }
    function roll(film = false) {
      if (items.length < 2) return; make(); going = true; if (!film) video = null;
      if (D.still() && !film) return skip(); show(); $('board').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); last = performance.now(); cancelAnimationFrame(loop); loop = requestAnimationFrame(tick);
    }
    function skip() { game.run(() => verdict(mode(), count(), game)); settle(); cam = aim(screen()); age = D.still() ? 9 : 0; paint(); if (D.still()) return; last = performance.now(); cancelAnimationFrame(loop); loop = requestAnimationFrame(tick); }

    const RANK = { win: n => n > 1 ? `1등부터 ${n}등까지` : '1등을', last: n => n > 1 ? `끝에 남은 ${n}명을` : '꼴찌를', nth: n => `${n}등을`, order: () => '' };
    function show() {
      const m = mode(), few = items.length < 2; $('roll').hidden = going || !!won; $('roll').disabled = few; $('run').hidden = !going || !!film; $('acts').hidden = !won || !!film; $('fast').setAttribute('aria-pressed', fast);
      $('say').textContent = note || (few ? '이름을 두 개 이상 넣어 주세요' : film ? '녹화 중, 화면을 켜 두세요' : won ? m === 'order' ? '순서가 정해졌어요' : `${m === 'last' ? '꼴찌' : m === 'nth' ? `${count()}등` : '당첨'}: ${won.map(name).join(', ')}` : going ? `${MODES[m]}, 굴러가는 중` : m === 'order' ? `${items.length}명의 순서를 정해요` : `${items.length}명 가운데 ${RANK[m](count())} 뽑아요`);
      $('list').hidden = !won || m !== 'order'; if (won && m === 'order') $('list').replaceChildren(...won.map(i => { const li = document.createElement('li'); li.textContent = name(i); return li; }));
      $('minus').hidden = given || m === 'order' || !won || items.length - won.length < 2; text('again', given ? '다시 보기' : '다시 굴리기'); text('edit', '새로 뽑기'); text('minus', `${m === 'last' ? '꼴찌' : '당첨자'} 빼고 굴리기`); $('edit').hidden = !given; $('film').hidden = !TYPE; text('film', video ? '영상 저장' : '영상 만들기');
      $('settings').hidden = given; $('settings').inert = going || !!film; $('board').parentNode.classList.toggle('is-given', given);
      $('seen').replaceChildren(...out.map(s => { const li = document.createElement('li'); li.textContent = s; return li; })); $('box-seen').hidden = !out.length; text('reset', before ? '뺀 이름 되돌리기' : '기록 지우기');
    }
    // 설정이 바뀌면 처음부터
    function fresh() {
      const n = balls(list).length, m = mode(), c = $('count'); c.dataset.max = most(m, n); c.value = Math.max(1, Math.min(count(), c.dataset.max)); $('o-count').textContent = c.value; $('l-count').textContent = { win: '당첨 인원', last: '뽑을 인원', nth: '몇 등' }[m] || ''; $('box-count').hidden = m === 'order'; document.querySelectorAll('[data-seg=mode] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === m));
      note = n < list.length ? `구슬은 ${MAX}개까지 넣을 수 있어요` : ''; cancelAnimationFrame(loop); video = null; items = balls(list); if (n > 1) make(); show(); if (game) { paint(); D.ready(list.join('') + '1234567890등꼴찌그리고명더도착').then(() => { if (!going) paint(); }); }
    }
    const store = () => { if (!given) D.keep(KEY, { p: before || list, m: mode(), c: count() }); };

    // 결과를 담은 그림. 많으면 여러 줄로 나눈다
    async function picture() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), m = mode(), n = won.length, cols = n > 60 ? 4 : n > 24 ? 3 : n > 10 ? 2 : 1, rows = Math.ceil(n / cols), big = n === 1, one = 960 / cols, size = cols > 2 ? 26 : 34; await D.ready(won.map(name).join('') + '핀볼 뽑기 결과1등꼴찌0123456789.:명도구팡tool.pangpang.me');
      c.width = 1080; c.height = (big ? 560 : 330 + rows * (size + 26)) + 60; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); write(x, '핀볼 뽑기 결과', 60, 90, 46, NAVY, 'left', 700); const d = new Date(), two = v => String(v).padStart(2, '0'); write(x, `${MODES[m]} · 모두 ${items.length}명 · ${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`, 60, 152, 26, '#525252', 'left', 400);
      x.fillStyle = '#eef1f7'; x.fillRect(60, 196, 960, 3); if (big) { write(x, m === 'last' ? '꼴찌' : m === 'nth' ? `${count()}등` : '1등', 540, 290, 40, '#c2410c', 'center'); x.font = D.font(96, 700); write(x, D.fit(x, name(won[0]), 940), 540, 400, 96, NAVY, 'center', 700); }
      else won.forEach((p, i) => { const a = 60 + Math.floor(i / rows) * one, b = 250 + i % rows * (size + 26), label = m === 'last' ? '' : `${i + 1}등`; if (label) write(x, label, a, b, size, '#c2410c'); const at = label ? size * 2.9 : 0; x.font = D.font(size); write(x, D.fit(x, name(p), one - at - 20), a + at, b, size, '#171717'); });
      write(x, '도구팡 tool.pangpang.me', 1020, c.height - 44, 24, '#737373', 'right', 400); return c;
    }
    // 같은 경기를 한 번 더 굴리면서 세로 영상으로 녹화한다
    const TYPE = typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const sorry = () => { note = '이 브라우저에서는 영상을 만들지 못했어요'; show(); note = ''; };
    function record() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), f = frame(720, 1160, 2), bits = []; c.width = 720; c.height = 1280; let at = 0, over = false;
      const rec = new MediaRecorder(c.captureStream(30), { mimeType: TYPE, videoBitsPerSecond: 4e6 }), title = `핀볼 뽑기 · ${MODES[mode()]}`;
      film = { draw(dt) { const to = aim(f); at += (to - at) * Math.min(1, dt * 5 * Math.max(1, rate)); x.fillStyle = NAVY; x.fillRect(0, 0, 720, 1280); write(x, title, 32, 34, 28, '#fff'); write(x, 'tool.pangpang.me', 688, 34, 22, '#cfd6e4', 'right', 400); x.save(); x.translate(0, 68); x.beginPath(); x.rect(0, 0, 720, 1160); x.clip(); draw(x, f, game, at, { live: true, won: won && age > 0 ? won : null, mode: mode(), count: count(), age }); x.restore(); }, stop() { if (!over) { over = true; rec.stop(); } } };
      rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; rec.onstop = () => { film = null; const type = TYPE.split(';')[0]; video = bits.length ? new File(bits, `핀볼 뽑기.${type === 'video/mp4' ? 'mp4' : 'webm'}`, { type }) : null; show(); if (!video) sorry(); $('film').focus({ preventScroll: true }); };
      roll(true); film.draw(0); rec.start(1000);
    }

    const form = document.querySelector('form'), ent = D.entries({ max: MAX, share: true, tint: D.color, change: l => { list = l; before = null; out = []; fresh(); store(); } });
    form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('input', e => {
      if (e.target.id !== 'mode' && e.target.id !== 'count') return;
      fresh(); store();
    });
    $('roll').addEventListener('click', () => roll()); view.addEventListener('click', () => { if (!going && !won) roll(); });
    $('again').addEventListener('click', () => { if (!given) key = seed(); roll(); });
    $('minus').addEventListener('click', () => { before ||= list; const gone = new Set(won); list = list.filter((_, i) => !gone.has(i)); ent.set(list); key = seed(); fresh(); roll(); });
    $('reset').addEventListener('click', () => { if (before) { list = before; before = null; ent.set(list); } out = []; fresh(); });
    $('fast').addEventListener('click', () => { fast = !fast; $('fast').setAttribute('aria-pressed', fast); }); $('skip').addEventListener('click', skip);
    $('edit').addEventListener('click', () => { given = false; D.forget(); key = seed(); load(); fresh(); });
    $('copy').addEventListener('click', e => { const m = mode(); D.copy(e.currentTarget, `핀볼 뽑기 결과 (${MODES[m]}, 모두 ${items.length}명)\n` + won.map((p, i) => `${m === 'last' ? '꼴찌' : m === 'nth' ? `${count()}등` : `${i + 1}등`}: ${name(p)}`).join('\n')); });
    $('link').addEventListener('click', e => D.link(e.currentTarget, '핀볼 뽑기', { v: VERSION, p: list, s: key, m: mode(), c: count() }));
    $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), '핀볼 뽑기 결과.png'); });
    $('film').addEventListener('click', e => { if (video) return D.file(e.currentTarget, video, video.name); try { record(); } catch (err) { film = null; if (going) skip(); sorry(); } });
    new ResizeObserver(() => { if (game && !going) paint(); }).observe(view);

    function load() { const s = D.kept(KEY), ok = read({ ...s, s: [0, 0, 0, 0] }); list = ok ? ok.list : SAMPLE; $('mode').value = ok ? ok.mode : 'win'; $('count').value = ok ? ok.count : 1; ent.set(list); }
    D.setup(); P.button(); load(); const got = read(D.given()); if (got) { list = got.list; $('mode').value = got.mode; $('count').value = got.count; ent.set(list); if (got.old) D.forget(); else { given = true; key = got.seed; } }
    fresh(); if (got) { note = given ? '받은 핀볼이에요. 굴리면 보낸 사람과 똑같이 나와요.' : '예전 링크라 그때 경기는 볼 수 없어요. 새로 굴려 주세요.'; show(); note = ''; }
  };
  root.Pinball = api;
})(globalThis);
