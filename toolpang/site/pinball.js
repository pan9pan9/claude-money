// 핀볼 뽑기의 셈: 코스 만들기, 구슬 굴리기, 뽑힌 사람. 화면은 pinball-ui.js
// 똑같은 구슬의 출발 자리를 고르게 섞고, 굴려서 들어온 순서로 정한다. 이름은 움직임에 쓰이지 않는다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw;
  // VERSION: 구슬이 굴러가는 셈이나 코스를 바꾸면 하나 올린다. 옛 링크를 열었을 때 다른 결과가 나오지 않게 하려는 것
  const MAX = 300, VERSION = 2, W = 40, DT = 1 / 120, G = 12, FAST = 17, LIMIT = 120 * 300, WAIT = 2.2, READY = 1.8, THICK = .16, PI2 = 6.283185307179586;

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
    f -= Math.floor(f); const q = Math.floor(f * 4 + .5), a = (f - q / 4) * PI2, s = a * a;
    const sin = a * (1 - s / 6 * (1 - s / 20 * (1 - s / 42 * (1 - s / 72 * (1 - s / 110))))), cos = 1 - s / 2 * (1 - s / 12 * (1 - s / 30 * (1 - s / 56 * (1 - s / 90 * (1 - s / 132)))));
    return q % 4 === 0 ? [cos, sin] : q === 1 ? [-sin, cos] : q === 2 ? [-cos, -sin] : [sin, -cos];
  }

  // ---- 코스 ----
  // 조각은 폭 8짜리 길에서 시작해 폭 8짜리 길로 끝나므로 어떤 차례로도 이어진다. X(v)는 들어온 길 가운데에서 v만큼(좌우를 뒤집을 수 있다), Y(h)는 조각 위에서 h만큼
  // b.to(왼쪽, 오른쪽, 높이) 곧은 벽, b.bend(가운데, 반 폭, 높이) 부드럽게 굽는 벽, b.isle(점들) 길 가운데의 섬
  const PARTS = {
    // S자 길
    bends(b, r) { const s = b.mid < 20 ? 1 : -1, far = r.some(8, 10); b.bend(b.mid + s * far, 3.5, 9); b.bend(b.mid - s * (far + 5), 3.5, 13); b.peg(b.mid + s * 1.2, b.y - 1.5, .35); b.bend(20 + r.some(-3, 3), 4, 10); },
    // 못 밭
    pins(b, r) { b.open(9, 4); const y = b.y; b.sides(17); for (let i = 0; i < 6; i++) for (let k = -3; k <= 3; k++) { const v = k * 2.9 + (i % 2 ? 1.45 : 0); if (v > -8.4 && v < 8.4) b.peg(b.mid + v + r.some(-.15, .15), y + .8 + i * 2.8, .34); } b.shut(5); },
    // 갈림길. 한쪽은 못, 한쪽은 도는 막대
    fork(b, r) {
      const { X, Y, m } = b.here(r), drift = r.some(-1, 1); b.open(11.5, 6); b.sides(10); b.shut(7);
      b.isle([[X(drift), Y(4.5)], [X(5.4), Y(9)], [X(5.4), Y(14.5)], [X(1), Y(18)], [X(-1), Y(18)], [X(-5.4), Y(14.5)], [X(-5.4), Y(9)]]);
      b.spin(X(8.5), Y(12), 1.7, 2, m * r.some(.3, .42), r.real()); for (const [v, h] of [[-8.5, 9], [-7.4, 11.4], [-9.6, 11.4], [-8.5, 13.8]]) b.peg(X(v), Y(h), .32);
    },
    // 물레방아
    wheel(b, r) { const { X, Y, m } = b.here(r); b.to(b.mid - 7.6, b.mid + 7.6, 4.5); b.to(b.mid - 8.8, b.mid + 8.8, 3.5); b.sides(3); b.to(b.mid - 7.6, b.mid + 7.6, 3.5); b.to(b.mid - 4, b.mid + 4, 4.5); b.spin(X(0), Y(9.4), 5.8, 2, m * r.some(.13, .18), r.real()); },
    // 작은 바람개비들
    mills(b, r) { const { Y, m } = b.here(r); b.open(10, 5); b.sides(12); [[-7.2, 0, 7.2], [-3.7, 3.7], [-7.2, 0, 7.2]].forEach((l, i) => l.forEach((v, k) => b.spin(b.mid + v, Y(6.5 + i * 4.6), 1.9, 2, m * ((i + k) % 2 ? -1 : 1) * r.some(.28, .42), r.real()))); b.shut(6); },
    // 엇갈린 선반
    shelves(b, r) { const { X, Y, m } = b.here(r); b.open(9.5, 3); b.sides(18.5); for (let i = 0; i < 3; i++) { const s = i % 2 ? -1 : 1; b.wall(X(-9.5 * s), Y(3 + i * 6), X(4.8 * s), Y(8.4 + i * 6)); } b.spin(X(-5.8), Y(18.2), 1.7, 2, -m * r.some(.25, .35), r.real()); b.shut(5); },
    // 핀볼 범퍼와 옆에서 쳐 주는 세모
    bumpers(b, r) {
      const { Y } = b.here(r); b.open(10.5, 5); b.sides(12); b.shut(7);
      for (const [v, h] of [[0, 6], [-5.6, 8], [5.6, 8], [-2.6, 11.4], [2.6, 11.4], [0, 15.2]]) b.bump(b.mid + v + r.some(-.3, .3), Y(h), v ? 1.25 : 1.05, 10);
      for (const s of [-1, 1]) b.isle([[b.mid + s * 8.6, Y(12.2)], [b.mid + s * 6.2, Y(16.4)], [b.mid + s * 8.6, Y(15)]], s < 0 ? 0 : 0);
    },
    // 흔들리는 망치 둘
    hammers(b, r) { const { X, Y } = b.here(r); b.open(10, 4); b.sides(19); b.shut(6); b.swing(X(-3.4), Y(3.4), 6, .17, r.some(.24, .3), r.real(), 1.05); b.swing(X(3.4), Y(12), 6, .17, r.some(.24, .3), r.real(), 1.05); b.wall(X(-10), Y(13), X(-6), Y(15)); b.wall(X(10), Y(5), X(6), Y(7)); },
    // 튕겨 올리는 발판
    springs(b, r) { const { X, Y } = b.here(r); b.open(9.5, 4); b.sides(18); b.shut(6); for (const [v, h, d] of [[-5, 7, 1.1], [5, 10.4, -1.1], [-4.4, 15, 1.1], [4.6, 18.4, -1.1]]) b.wall(X(v - 2.3), Y(h - d / 2), X(v + 2.3), Y(h + d / 2), 9.5); b.peg(X(0), Y(5), .35); b.peg(X(0), Y(12.6), .35); },
    // 핀볼 채
    flippers(b, r) {
      const { X, Y } = b.here(r), every = r.some(1.7, 2.2), at = r.real(); b.open(10, 5); b.sides(7); b.bump(b.mid, Y(7), 1.2, 9); b.peg(X(-6.4), Y(6.6), .34); b.peg(X(6.4), Y(6.6), .34);
      b.to(b.mid - 5.2, b.mid + 5.2, 3.2); b.flip(b.mid - 5.2, b.y + .2, 3.4, 1, every, at); b.flip(b.mid + 5.2, b.y + .2, 3.4, -1, every, at + r.some(.3, .6)); b.to(b.mid - 7, b.mid + 7, 3); b.to(b.mid - 7, b.mid + 7, 3); b.shut(4);
    },
    // 좌우로 다니는 지붕
    roofs(b, r) { const { X, Y } = b.here(r); b.open(9.5, 4); b.sides(15); b.shut(6); [[-4, 5], [4, 9], [-4, 13], [4, 17]].forEach(([v, h]) => b.slide(X(v), Y(h), 2.7, 2.6, r.some(.2, .32), r.real())); },
    // 문. 앞서간 구슬이 기다리는 동안 무리가 다시 모인다
    gate(b) { b.open(8, 3); b.sides(3); b.to(b.mid - 2.3, b.mid + 2.3, 6); b.gate(0, WAIT); b.to(b.mid - 2.3, b.mid + 2.3, 1.6); b.to(b.mid - 4, b.mid + 4, 1.6); }
  };
  const MAPS = {
    neon: { name: '네온 골목', parts: ['bends', 'pins', 'wheel', 'fork', 'gate', 'mills', 'bumpers'] },
    lava: { name: '용암 동굴', parts: ['shelves', 'hammers', 'bends', 'springs', 'gate', 'fork', 'bumpers'] },
    space: { name: '우주 기지', parts: ['roofs', 'bumpers', 'bends', 'wheel', 'gate', 'pins', 'flippers'] }
  };
  // 구슬이 많으면 작게
  const size = n => n <= 12 ? .6 : n <= 30 ? .52 : n <= 60 ? .44 : n <= 120 ? .38 : .32;
  function course(n, r, map = 'any') {
    const any = !Object.hasOwn(MAPS, map), look = any ? r.shuffle(Object.keys(MAPS))[0] : map, R = size(n);
    const c = { look, lines: [], pegs: [], spins: [], flips: [], slides: [], swings: [], gates: [], isles: [], names: [], left: [], right: [], lane: [] };
    const b = {
      y: 0, l: 0, r: 0, get mid() { return (b.l + b.r) / 2; },
      here(r) { const m = r.pick(2) ? 1 : -1, x = b.mid, y = b.y; return { m, X: v => x + m * v, Y: h => y + h }; },
      wall: (ax, ay, bx, by, kick = 0) => c.lines.push({ ax, ay, bx, by, kick, hit: -99, free: true }),
      to(l, r, h) { for (const [list, from, x] of [[c.left, b.l, l], [c.right, b.r, r]]) { c.lines.push({ ax: from, ay: b.y, bx: x, by: b.y + h, kick: 0, hit: -99 }); list.push([x, b.y + h]); } b.l = l; b.r = r; b.y += h; c.lane.push([(l + r) / 2, b.y]); },
      sides: h => b.to(b.l, b.r, h), open: (half, h) => { const x = Math.max(half + .6, Math.min(W - half - .6, b.mid)); b.to(x - half, x + half, h); }, shut: h => b.to(b.mid - 4, b.mid + 4, h),
      bend(x, half, h) { const from = b.mid, was = (b.r - b.l) / 2, n = 9; for (let i = 1; i <= n; i++) { const t = i / n, s = t * t * (3 - 2 * t), a = from + (x - from) * s, w = was + (half - was) * t; b.to(a - w, a + w, h / n); } },
      isle(points) { c.isles.push(points); points.forEach(([ax, ay], i) => { const [bx, by] = points[(i + 1) % points.length]; c.lines.push({ ax, ay, bx, by, kick: 0, hit: -99 }); }); },
      peg: (x, y, r) => c.pegs.push({ x, y, r, kick: 0, hit: -99 }), bump: (x, y, r, kick) => c.pegs.push({ x, y, r, kick, hit: -99 }),
      spin: (x, y, len, arms, speed, at) => c.spins.push({ x, y, len, arms, speed, at }), flip: (x, y, len, side, every, at) => c.flips.push({ x, y, len, side, every, at }), slide: (x, y, len, far, speed, at) => c.slides.push({ x, y, len, far, speed, at }),
      swing: (x, y, len, far, speed, at, head) => c.swings.push({ x, y, len, far, speed, at, head }), gate: (open, wait) => c.gates.push({ ax: b.l, ay: b.y, bx: b.r, by: b.y, open, wait })
    };
    // 출발 칸. 구슬은 줄을 맞춰 서 있다가 바닥 문이 열리면 떨어진다
    const half = 6.4, gap = Math.max(R * 2.3, Math.min(1.7, (half * 2 - R * 3) / n)), per = Math.min(n, Math.floor((half * 2 - R * 3) / gap + 1e-6) + 1), rows = Math.ceil(n / per), tall = R * 2.3, top = 5;
    b.l = 20 - half; b.r = 20 + half; c.left.push([b.l, 0]); c.right.push([b.r, 0]); b.sides(top + rows * tall); b.gate(READY, 0); c.start = Array.from({ length: n }, (_, i) => { const row = Math.floor(i / per), full = row === rows - 1 ? n - row * per : per; return [20 + (i % per - (full - 1) / 2) * gap, b.y - THICK - R - .02 - row * tall]; }); b.shut(5);
    const list = any ? r.shuffle(Object.keys(PARTS).filter(k => k !== 'gate')).slice(0, 6) : [...MAPS[look].parts]; if (any) list.splice(4, 0, 'gate');
    for (const k of list) { c.names.push([k, b.y]); PARTS[k](b, r); b.sides(1); }
    // 결승: 도는 막대가 들어가려는 구슬을 쳐 낸다
    c.names.push(['end', b.y]); b.open(10, 5); b.sides(5); const y = b.y, m = r.pick(2) ? 1 : -1; for (const v of [-6.4, -2.2, 2.2, 6.4]) b.peg(b.mid + v, y - 4.4, .34); b.to(b.mid - 1.7, b.mid + 1.7, 8.5); c.spins.push({ x: b.mid - m * .9, y: b.y - 2.5, len: 3.1, arms: 1, speed: m * r.some(.34, .42), at: r.real(), end: true });
    c.mouth = b.y; b.sides(5); c.goal = b.y; b.to(b.mid - 1.7, b.mid + 1.7, 3); c.height = b.y; c.x = b.mid; return c;
  }

  // 움직이는 것들이 t초에 있는 자리. 선분마다 끝점, 굵기(t), 도는 가운데와 빠르기(w), 옆으로 가는 빠르기(v)
  function moving(c, t) {
    const out = [];
    for (const s of c.spins) for (let k = 0; k < s.arms; k++) { const [x, y] = around(s.at + s.speed * t + k / s.arms / 2); out.push({ ax: s.x - x * s.len, ay: s.y - y * s.len, bx: s.x + x * s.len, by: s.y + y * s.len, cx: s.x, cy: s.y, w: s.speed * PI2, v: 0, t: THICK * 1.4, far: s.len + 1.5 }); }
    // 채는 아래로 기울어 있다가 한 번씩 재빨리 올려 친다
    for (const f of c.flips) { let p = f.at + t / f.every; p -= Math.floor(p); const up = .1 / f.every, hold = .16 / f.every, down = .4 / f.every, turn = -.17; const [k, w] = p < up ? [p / up, turn / .1] : p < up + hold ? [1, 0] : p < up + hold + down ? [1 - (p - up - hold) / down, -turn / .4] : [0, 0];
      const [x, y] = around(.075 + turn * k); out.push({ ax: f.x, ay: f.y, bx: f.x + x * f.len * f.side, by: f.y + y * f.len, cx: f.x, cy: f.y, w: w * PI2 * f.side, v: 0, t: THICK * 2, far: f.len + 1.5, flip: true }); }
    for (const s of c.slides) { let p = s.at + s.speed * t; p -= Math.floor(p); const x = s.x + s.far * (p < .5 ? 4 * p - 1 : 3 - 4 * p), v = s.far * s.speed * (p < .5 ? 4 : -4); for (const e of [-1, 1]) out.push({ ax: x, ay: s.y, bx: x + e * s.len, by: s.y + 1.3, cx: x, cy: s.y, w: 0, v, t: THICK * 1.4, far: 3 }); }
    // 망치: 자루와 머리
    for (const s of c.swings) { const [co, si] = around(s.at + s.speed * t), [x, y] = around(.25 + s.far * si), w = s.far * s.speed * PI2 * co * PI2, bx = s.x + x * s.len, by = s.y + y * s.len; out.push({ ax: s.x, ay: s.y, bx, by, cx: s.x, cy: s.y, w, v: 0, t: THICK, far: s.len + 3 }, { ax: bx - y * .5, ay: by + x * .5, bx: bx + y * .5, by: by - x * .5, cx: s.x, cy: s.y, w, v: 0, t: s.head, far: s.len + 3, head: true }); }
    for (const g of c.gates) if (!g.open || t < g.open) out.push({ ax: g.ax, ay: g.ay, bx: g.bx, by: g.by, cx: g.ax, cy: g.ay, w: 0, v: 0, t: THICK * 1.4, far: 2, gate: g });
    return out;
  }

  // 경기 하나. items는 [{ name, n }], 구슬마다 주인(owner)이 있다. opts.map 코스, opts.push 충격파
  function race(items, seed, { map = 'any', push = true } = {}) {
    const r = random(seed), owner = r.shuffle(items.flatMap((it, i) => Array(it.n).fill(i))), n = owner.length, c = course(n, r, map), R = size(n);
    const x = new Float64Array(n), y = new Float64Array(n), u = new Float64Array(n), v = new Float64Array(n), px = new Float64Array(n), py = new Float64Array(n), best = new Float64Array(n), since = new Int32Array(n), stuck = new Int32Array(n), ghost = new Int32Array(n), idle = new Int32Array(n), inn = new Uint8Array(n), next = new Float64Array(n), order = [], times = [], line_ = Int32Array.from({ length: n }, (_, i) => i);
    c.start.forEach(([a, b], i) => { x[i] = a + r.some(-.05, .05); y[i] = best[i] = b; }); const rest = Math.max(9, n * .45); for (let i = 0; i < n; i++) next[i] = push ? READY + 2 + r.real() * rest : Infinity;
    // 높이마다 닿을 수 있는 것만 모아 둔다
    const ROW = 2, still = []; const put = (a, b, o) => { for (let k = Math.max(0, Math.floor((a - 1) / ROW)); k <= Math.floor((b + 1) / ROW); k++) (still[k] ||= { lines: [], pegs: [] })[o.r ? 'pegs' : 'lines'].push(o); };
    for (const l of c.lines) put(Math.min(l.ay, l.by), Math.max(l.ay, l.by), l); for (const p of c.pegs) put(p.y - p.r, p.y + p.r, p);
    // hits, waves는 화면이 불꽃과 소리에 쓰고 비운다. 셈에는 쓰지 않는다
    const me = { items, seed, map, push, owner, n, R, course: c, x, y, u, v, inn, order, times, time: 0, step: 0, hits: [], waves: [], moving: moving(c, 0), done: false, go, run };
    const spark = (i, p, a, b, kind) => { if (me.hits.length < 60) me.hits.push({ i, p, x: x[i] - a * R, y: y[i] - b * R, kind }); };

    // 구슬 i를 (nx, ny) 쪽으로 밀어내고 튕긴다. (mx, my)는 부딪힌 것의 빠르기
    function bounce(i, nx, ny, deep, mx, my, spring, kick) {
      x[i] += nx * deep; y[i] += ny * deep; const du = u[i] - mx, dv = v[i] - my, vn = du * nx + dv * ny; if (vn >= 0 && !kick) return; if (-vn > 2.5 || kick) spark(i, kick ? 12 : -vn, nx, ny, kick ? 'kick' : 'wall');
      const j = kick ? Math.max(kick, -vn * .8) - Math.min(vn, 0) : -vn * (1 + (vn < -1.2 ? spring : 0)); u[i] += j * nx; v[i] += j * ny;
    }
    function line(i, l, mx, my, w, cx, cy, spring, t) {
      const ex = l.bx - l.ax, ey = l.by - l.ay; let k = ((x[i] - l.ax) * ex + (y[i] - l.ay) * ey) / (ex * ex + ey * ey); k = k < 0 ? 0 : k > 1 ? 1 : k;
      const qx = l.ax + ex * k, qy = l.ay + ey * k, dx = x[i] - qx, dy = y[i] - qy, far = R + t, s = dx * dx + dy * dy; if (s >= far * far) return;
      const d = Math.sqrt(s) || 1e-9; if (l.kick) l.hit = me.time; bounce(i, dx / d, dy / d, far - d, mx - w * (qy - cy), my + w * (qx - cx), spring, l.kick || 0);
    }
    const side = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    // 세게 끼여도 벽을 넘지 못하게, 넘었으면 앞 자리로 되돌린다
    const crossed = (i, l) => side(l.ax, l.ay, l.bx, l.by, px[i], py[i]) * side(l.ax, l.ay, l.bx, l.by, x[i], y[i]) < 0 && side(px[i], py[i], x[i], y[i], l.ax, l.ay) * side(px[i], py[i], x[i], y[i], l.bx, l.by) < 0;
    function hold(i) { const near = still[Math.floor(y[i] / ROW)]; if (near?.lines.some(l => crossed(i, l)) || c.gates.some(g => (!g.open || me.time < g.open) && crossed(i, g))) { x[i] = px[i]; y[i] = py[i]; u[i] *= .3; v[i] *= .3; } }
    function go() {
      if (me.done) return; me.time = ++me.step * DT; const bars = me.moving = moving(c, me.time), late = [];
      for (let i = 0; i < n; i++) {
        if (inn[i]) { if (y[i] < c.height + 6) { v[i] += G * DT; y[i] += v[i] * DT; } continue; }
        const was = y[i]; px[i] = x[i]; py[i] = was; v[i] += G * DT; u[i] *= .9995; v[i] *= .9995; const s = Math.sqrt(u[i] * u[i] + v[i] * v[i]); if (s > FAST) { u[i] *= FAST / s; v[i] *= FAST / s; }
        x[i] += u[i] * DT; y[i] += v[i] * DT; if (y[i] >= c.goal) { late.push([(c.goal - was) / (y[i] - was), i]); continue; }
        for (const g of c.gates) if (!g.open && y[i] > g.ay - 1.8) g.open = me.time + g.wait;
        if (y[i] < R) { y[i] = R; if (v[i] < 0) v[i] *= -.3; }
        if (me.time > next[i]) { next[i] += rest + r.real() * rest; if (me.time > READY + 1) wave(i); }
        const free = me.step < ghost[i]; if (!free) for (const b of bars) { const e = b.cy - y[i]; if (e < b.far && e > -b.far) line(i, b, b.v, 0, b.w, b.cx, b.cy, .3, b.t); }
        const near = still[Math.floor(y[i] / ROW)];
        if (near) { for (const l of near.lines) if (!free || !l.free) line(i, l, 0, 0, 0, 0, 0, .38, THICK); if (!free) for (const p of near.pegs) { const dx = x[i] - p.x, dy = y[i] - p.y, far = R + p.r, s = dx * dx + dy * dy; if (s < far * far) { const d = Math.sqrt(s) || 1e-9; p.hit = me.time; bounce(i, dx / d, dy / d, far - d, 0, 0, .55, p.kick); } } }
        // 3초 넘게 멈춰 있거나 7초 동안 더 내려가지 못한 구슬은 톡 튕겨 준다. 세 번 해도 그대로면 잠깐 막대와 못을 통과시킨다
        idle[i] = u[i] * u[i] + v[i] * v[i] < 1 ? idle[i] + 1 : 0;
        if (y[i] > best[i] + .4) { best[i] = y[i]; since[i] = me.step; stuck[i] = 0; } else if (me.step - since[i] > 480 && idle[i] > 400 || me.step - since[i] > 840) { since[i] = me.step; best[i] = y[i]; if (++stuck[i] > 3) { ghost[i] = me.step + 90; stuck[i] = 0; } else { u[i] = r.some(-7, 7); v[i] = -r.some(4, 8); } }
      }
      // 높이 차례로 세워 두고 가까운 것끼리만 본다
      const near = R * 2; for (let a = 1; a < n; a++) { const i = line_[a], h = y[i]; let b = a - 1; while (b >= 0 && y[line_[b]] > h) { line_[b + 1] = line_[b]; b--; } line_[b + 1] = i; }
      for (let a = 0; a < n; a++) { const i = line_[a]; if (inn[i]) continue; for (let b = a + 1; b < n; b++) {
        const j = line_[b], dy = y[j] - y[i]; if (dy >= near + .3) break; if (inn[j] || dy >= near || dy <= -near) continue; const dx = x[j] - x[i], s = dx * dx + dy * dy; if (s >= near * near) continue;
        const d = Math.sqrt(s) || 1e-9, e = dx / d, f = dy / d, p = (near - d) / 2; x[i] -= e * p; y[i] -= f * p; x[j] += e * p; y[j] += f * p;
        const vn = (u[j] - u[i]) * e + (v[j] - v[i]) * f; if (vn < 0) { if (vn < -3) spark(j, -vn * .7, e, f, 'ball'); const k = -vn * (vn < -1 ? .75 : .5); u[i] -= k * e; v[i] -= k * f; u[j] += k * e; v[j] += k * f; }
      } }
      for (let i = 0; i < n; i++) if (!inn[i]) hold(i);
      for (const [, i] of late.sort((a, b) => a[0] - b[0] || a[1] - b[1])) { inn[i] = 1; order.push(i); times.push(me.time); }
      if (order.length < n && me.step >= LIMIT) for (const i of [...Array(n).keys()].filter(i => !inn[i]).sort((a, b) => y[b] - y[a] || a - b)) { inn[i] = 1; order.push(i); times.push(me.time); }
      me.done = order.length === n;
    }
    // 충격파: 둘레의 구슬을 밀어낸다. 모든 구슬이 같은 만큼 쓴다
    function wave(i) { const far = 4.2; let any = false; for (let j = 0; j < n; j++) { if (j === i || inn[j]) continue; const dx = x[j] - x[i], dy = y[j] - y[i], s = dx * dx + dy * dy; if (s > far * far) continue; const d = Math.sqrt(s) || 1e-9, k = 9 * (1 - d / far * .6); u[j] += dx / d * k; v[j] += dy / d * k - 2; any = true; } if (any && me.waves.length < 12) me.waves.push({ i, x: x[i], y: y[i], far }); }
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
  // 받은 링크가 쓸 수 있는 모양인지. k 코스, w 충격파
  function read(o) {
    if (!Array.isArray(o?.p) || o.p.length < 2 || o.p.length > MAX || !o.p.every(s => typeof s === 'string' && s.trim() && s.length <= 60) || !Object.hasOwn(MODES, o.m) || o.k !== undefined && o.k !== 'any' && !Object.hasOwn(MAPS, o.k)) return null;
    const people = balls(o.p).length; if (people !== o.p.length || !Number.isInteger(o.c) || o.c < 1 || o.c > most(o.m, people) || !Array.isArray(o.s) || o.s.length !== 4 || !o.s.every(v => Number.isInteger(v) && v === (v | 0))) return null;
    return { list: o.p, seed: o.s, mode: o.m, count: o.c, map: o.k || 'any', push: o.w !== 0, old: o.v !== VERSION };
  }
  const api = { MAX, VERSION, W, DT, THICK, READY, PARTS, MAPS, MODES, random, seed, around, course, moving, size, race, verdict, balls, most, read };
  if (typeof module !== 'undefined') module.exports = api; else root.Pinball = api;
})(globalThis);
