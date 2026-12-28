// 지렁이 게임의 규칙. 화면은 snake-ui.js. 쪽과 검사가 함께 쓴다
// Field는 넓은 판: 컴퓨터가 움직이는 지렁이들과 함께 먹이를 먹고, 남의 몸에 머리가 닿으면 죽는다. Grid는 옛날식 칸 판
(root => {
  const SIZE = 1500, GAP = 6, CELL = 64, SPEED = 150, FAST = 270, NAMES = ['콩이', '보리', '두부', '감자', '호두', '구름', '단추', '모찌', '초코', '쿠키', '라떼', '자두', '망고', '유자'], TAU = Math.PI * 2;
  const turnTo = (a, b, most) => { const d = ((b - a) % TAU + TAU * 1.5) % TAU - Math.PI; return a + Math.max(-most, Math.min(most, d)); }, wide = w => 8 + Math.min(15, Math.sqrt(w.mass) * .5), long = w => 80 + w.mass * 2.6, cell = (x, y) => (Math.floor(x / CELL) + 64) * 256 + Math.floor(y / CELL) + 64;
  class Field {
    constructor({ any = Math.random, bots = 14, food = 800 } = {}) { this.any = any; this.time = 0; this.food = new Map(); this.many = 0; this.want = food; this.worms = []; this.body = new Map(); this.late = []; while (this.many < food) this.seed(); this.me = this.add('나', 0, 0, 0, 12); this.me.me = true; for (let i = 0; i < bots; i++) this.bot(i); this.index(); }
    spot(r = SIZE - 60) { const a = this.any() * TAU, d = Math.sqrt(this.any()) * r; return [Math.cos(a) * d, Math.sin(a) * d]; }
    drop(x, y, v, c = Math.floor(this.any() * 5)) { const k = cell(x, y), l = this.food.get(k), f = { x, y, v, c }; if (l) l.push(f); else this.food.set(k, [f]); this.many++; }
    seed() { const [x, y] = this.spot(); this.drop(x, y, 1); }
    add(name, x, y, dir, mass) { const w = { name, x, y, dir, aim: dir, mass, kills: 0, color: 0, fast: false, alive: true, pts: [], think: 0, me: false }; const n = long(w) / GAP; for (let i = Math.floor(n); i > 0; i--) w.pts.push([x - Math.cos(dir) * i * GAP, y - Math.sin(dir) * i * GAP]); this.worms.push(w); return w; }
    // 컴퓨터 지렁이는 내 머리에서 먼 곳에서 나온다
    bot(i) { let x = 0, y = 0; for (let k = 0; k < 20; k++) { [x, y] = this.spot(SIZE - 200); if (Math.hypot(x - this.me.x, y - this.me.y) > 520 && !this.near(x, y, 120)) break; } const w = this.add(NAMES[i % NAMES.length], x, y, this.any() * TAU, 10 + Math.floor(this.any() ** 3 * 160)); w.i = i; w.color = 1 + i % 6; w.brave = this.any(); return w; }
    index() { for (const l of this.body.values()) l.length = 0; for (const w of this.worms) for (let i = 0; i < w.pts.length; i += 2) { const p = w.pts[i], k = cell(p[0], p[1]), l = this.body.get(k); if (l) l.push(w, p); else this.body.set(k, [w, p]); } }
    // 그 자리 둘레 r 안에 있는 남의 몸
    near(x, y, r, but) { const n = Math.ceil(r / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const l = this.body.get(cell(x + i * CELL, y + j * CELL)); if (l) for (let k = 0; k < l.length; k += 2) { const w = l[k], p = l[k + 1]; if (w !== but && w.alive && (p[0] - x) ** 2 + (p[1] - y) ** 2 < (r + wide(w)) ** 2) return w; } } return null; }
    // 컴퓨터가 갈 곳: 앞을 부채꼴로 살펴 막힌 쪽을 피하고, 가까운 먹이 쪽으로
    brain(w) {
      const r = wide(w); let best = null, near = Infinity; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const f of this.food.get(cell(w.x + i * CELL, w.y + j * CELL)) || []) { const dx = f.x - w.x, dy = f.y - w.y, off = Math.abs(((Math.atan2(dy, dx) - w.dir) % TAU + TAU * 1.5) % TAU - Math.PI), d = Math.hypot(dx, dy) * (1 + off * .5) / f.v; if (d < near) { near = d; best = f; } } const want = best ? Math.atan2(best.y - w.y, best.x - w.x) : w.dir + (this.any() - .5) * .9;
      let top = -Infinity, go = w.dir; for (let k = -4; k <= 4; k++) { const a = w.dir + k * .38; let clear = 0; for (let d = 1; d <= 4; d++) { const x = w.x + Math.cos(a) * d * 38, y = w.y + Math.sin(a) * d * 38; if (Math.hypot(x, y) > SIZE - 24 - r || this.near(x, y, r + 8, w)) break; clear = d; } const off = Math.abs(((a - want) % TAU + TAU * 1.5) % TAU - Math.PI), v = clear * 1.6 - off - Math.abs(k) * .04; if (v > top) { top = v; go = a; } } w.aim = go; w.fast = best && best.v > 2 && w.mass > 30 && w.brave > .45 && top > 5;
    }
    die(w, by) { w.alive = false; w.by = by || null; if (by) by.kills++; const n = Math.max(6, Math.floor(w.mass * .22)), v = Math.max(1, Math.min(6, w.mass * .65 / n)); for (let i = 0; i < n; i++) { const p = w.pts[Math.floor(i / n * w.pts.length)]; if (p) { const x = p[0] + (this.any() - .5) * 16, y = p[1] + (this.any() - .5) * 16; if (Math.hypot(x, y) < SIZE - 10) this.drop(x, y, v, w.color % 5); } } if (!w.me) this.late.push([this.time + 2 + this.any() * 3, w.i]); }
    // 한 걸음. input은 { aim: 갈 쪽(없으면 그대로), fast }
    step(dt, input = {}) {
      this.time += dt; this.ate = 0; const { me } = this; if (me.alive) { if (Number.isFinite(input.aim)) me.aim = input.aim; me.fast = !!input.fast; }
      for (const w of this.worms) {
        if (!w.me && (w.think -= dt) <= 0) { w.think = .1 + this.any() * .08; this.brain(w); } const r = wide(w), quick = w.fast && w.mass > 14; w.quick = quick; w.dir = turnTo(w.dir, w.aim, (5.2 - r * .1) * dt); const v = quick ? FAST : SPEED; w.x += Math.cos(w.dir) * v * dt; w.y += Math.sin(w.dir) * v * dt; if (quick) { w.mass -= 7 * dt; w.leak = (w.leak || 0) + 7 * dt; if (w.leak > 2) { w.leak = 0; const p = w.pts[0]; if (p) this.drop(p[0], p[1], 1, w.color % 5); } }
        let p = w.pts.at(-1); while (!p || Math.hypot(w.x - p[0], w.y - p[1]) >= GAP) { if (!p) { w.pts.push(p = [w.x, w.y]); continue; } const d = Math.hypot(w.x - p[0], w.y - p[1]); p = [p[0] + (w.x - p[0]) / d * GAP, p[1] + (w.y - p[1]) / d * GAP]; w.pts.push(p); } const most = Math.floor(long(w) / GAP); if (w.pts.length > most) w.pts.splice(0, w.pts.length - most);
        // 먹이는 가까우면 끌려온다
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = cell(w.x + i * CELL, w.y + j * CELL), l = this.food.get(k); if (!l) continue; for (let q = l.length - 1; q >= 0; q--) { const f = l[q], dx = w.x - f.x, dy = w.y - f.y, d = Math.hypot(dx, dy); if (d < r + 6) { l[q] = l.at(-1); l.pop(); this.many--; w.mass += f.v; if (w.me) this.ate += f.v; } else if (d < r + 34) { f.x += dx / d * 190 * dt; f.y += dy / d * 190 * dt; } } }
      }
      this.index(); const dead = []; for (const w of this.worms) { const r = wide(w); if (Math.hypot(w.x, w.y) > SIZE - r * .5) dead.push([w, null]); else { const by = this.near(w.x, w.y, r * .45, w); if (by) dead.push([w, by]); } } for (const [w, by] of dead) this.die(w, by); if (dead.length) { this.worms = this.worms.filter(w => w.alive); this.index(); }
      while (this.many < this.want) this.seed(); this.late = this.late.filter(([t, i]) => { if (t > this.time) return true; this.bot(i); return false; }); this.lost = dead.map(x => x[0]); return me.alive;
    }
    rank(w = this.me) { return 1 + this.worms.filter(x => x !== w && x.mass > w.mass).length; }
  }

  // ---- 옛날식 ----
  const WAY = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  class Grid {
    constructor({ n = 15, wall = true, any = Math.random } = {}) { this.n = n; this.wall = wall; this.any = any; const m = n >> 1; this.body = [[m, m], [m - 1, m], [m - 2, m]]; this.dir = 0; this.wish = []; this.eaten = 0; this.alive = true; this.put(); }
    // 방향 바꾸기는 두 번까지 미리 받아 둔다. 바로 뒤로는 못 돈다
    turn(d) { const last = this.wish.at(-1) ?? this.dir; if (d === last || (d + 2) % 4 === last || this.wish.length > 1) return false; this.wish.push(d); return true; }
    has(x, y, skip = 0) { return this.body.some((p, i) => i < this.body.length - skip && p[0] === x && p[1] === y); }
    put() { const free = []; for (let y = 0; y < this.n; y++) for (let x = 0; x < this.n; x++) if (!this.has(x, y)) free.push([x, y]); this.food = free.length ? free[Math.floor(this.any() * free.length)] : null; }
    // 한 칸 간다. 'go' 'eat' 'die' 'full'
    step() { if (!this.alive) return 'die'; if (this.wish.length) this.dir = this.wish.shift(); const [dx, dy] = WAY[this.dir], { n } = this; let [x, y] = this.body[0]; x += dx; y += dy; if (this.wall && (x < 0 || y < 0 || x >= n || y >= n)) { this.alive = false; return 'die'; } x = (x + n) % n; y = (y + n) % n; const eat = this.food && x === this.food[0] && y === this.food[1]; if (this.has(x, y, eat ? 0 : 1)) { this.alive = false; return 'die'; } this.tail = this.body.at(-1); this.body.unshift([x, y]); if (!eat) { this.body.pop(); return 'go'; } this.eaten++; this.put(); if (!this.food) { this.alive = false; return 'full'; } return 'eat'; }
  }
  const api = { SIZE, GAP, WAY, wide, long, Field, Grid }; if (typeof module !== 'undefined') module.exports = api; else root.Snake = api;
})(typeof self !== 'undefined' ? self : globalThis);
