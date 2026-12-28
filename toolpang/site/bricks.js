// 벽돌깨기의 규칙. 화면은 bricks-ui.js. 쪽과 검사가 함께 쓴다
// 판은 360×480. 벽돌은 가로 아홉, 한 개 40×18. 1~3은 맞아야 하는 횟수, #은 안 깨지는 벽돌
(root => {
  const W = 360, H = 480, BW = 40, BH = 18, TOP = 40, R = 6, PY = 446, PH = 12, STAGES = [
    '.........|111111111|111111111|111111111',
    '1.1.1.1.1|.1.1.1.1.|1.1.1.1.1|.2.2.2.2.|1.1.1.1.1',
    '....1....|...111...|..11211..|.1122211.|..11211..|...111...|....1....',
    '222...222|111...111|111...111|111...111|222...222',
    '.11...11.|1221.1221|122222221|.1222221.|..12221..|...121...|....1....',
    '#.......#|111111111|122222221|122222221|111111111',
    '1........|12.......|123......|1232.....|12321....|123212...|1232123..|12321232.',
    '..#...#..|111111111|2.2.2.2.2|111111111|.3.3.3.3.|111111111',
    '..11111..|.1222221.|12.121.21|122222221|121222121|.1211121.|..11111..',
    '333333333|.........|111#1#111|111111111|222222222|.........|1.1.1.1.1',
    '#1#1#1#1#|212121212|.2.2.2.2.|212121212|.3.3.3.3.|212121212',
    '..33333..|.3222223.|321111123|32111.123|321111123|.3222223.|..33333..'
  ], ITEMS = ['wide', 'three', 'slow', 'drill'], LAST = 1e6;
  const read = i => STAGES[i % STAGES.length].split('|').flatMap((l, y) => [...l].flatMap((c, x) => c === '.' ? [] : [{ x: x * BW, y: TOP + y * BH, n: c === '#' ? Infinity : Number(c), max: c === '#' ? Infinity : Number(c) }]));
  class Game {
    constructor({ stage = 0, score = 0, lives = 3, any = Math.random } = {}) { this.any = any; this.stage = stage; this.score = score; this.lives = lives; this.load(); }
    load() { this.bricks = read(this.stage); this.x = W / 2; this.items = []; this.time = { wide: 0, slow: 0, drill: 0 }; this.serve(); }
    // 공을 막대 위에 올려 둔다. 단계가 오를수록 조금씩 빨라진다
    serve() { this.balls = [{ x: this.x, y: PY - R, vx: 0, vy: 0, held: true }]; this.combo = 0; this.base = Math.min(400, 235 + this.stage * 9); this.dull = 0; }
    get half() { return this.time.wide > 0 ? 52 : 33; }
    get left() { return this.bricks.filter(b => b.n !== Infinity).length; }
    shoot() { let ok = false; for (const b of this.balls) if (b.held) { b.held = false; const a = (this.any() - .5) * .7; b.vx = Math.sin(a); b.vy = -Math.cos(a); ok = true; } return ok; }
    // dt초 나아간다. 무슨 일이 있었는지 목록으로: hit break bounce wall item lose clear over
    step(dt, to) {
      const say = []; if (Number.isFinite(to)) this.x = to; this.x = Math.max(this.half, Math.min(W - this.half, this.x)); for (const k in this.time) this.time[k] = Math.max(0, this.time[k] - dt); this.base = Math.min(430, this.base + dt * 1.1); const v = this.base * (this.time.slow > 0 ? .68 : 1), parts = Math.max(1, Math.ceil(v * dt / 2)); this.dull += dt;
      for (const b of this.balls) { if (b.held) { b.x = this.x; continue; } for (let i = 0; i < parts && !b.gone; i++) this.fly(b, v * dt / parts, say); }
      // 오래 아무것도 못 맞히면 공의 길을 조금 튼다. 같은 길만 도는 것을 막는다
      if (this.dull > 9) { this.dull = 6; for (const b of this.balls) if (!b.held) { const a = Math.atan2(b.vy, b.vx) + (this.any() - .5) * .5; b.vx = Math.cos(a); b.vy = Math.sin(a); this.keep(b); } }
      for (const m of this.items) { m.y += 120 * dt; if (m.y > PY - 8 && m.y < PY + PH + 8 && Math.abs(m.x - this.x) < this.half + 14) { m.gone = true; this.take(m.kind); say.push(['item', m.kind]); } else if (m.y > H + 20) m.gone = true; } this.items = this.items.filter(m => !m.gone); this.balls = this.balls.filter(b => !b.gone);
      if (!this.left) { say.push(['clear']); return say; } if (!this.balls.length) { this.lives--; this.items = []; this.time = { wide: 0, slow: 0, drill: 0 }; if (this.lives > 0) { this.serve(); say.push(['lose']); } else say.push(['over']); } return say;
    }
    keep(b) { const d = Math.hypot(b.vx, b.vy) || 1; b.vx /= d; b.vy /= d; if (Math.abs(b.vy) < .22) { b.vy = b.vy < 0 ? -.22 : .22; b.vx = Math.sign(b.vx || 1) * Math.sqrt(1 - .22 * .22); } }
    fly(b, d, say) {
      b.x += b.vx * d; b.y += b.vy * d; if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); say.push(['wall']); } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); say.push(['wall']); } if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); say.push(['wall']); } if (b.y > H + R) { b.gone = true; return; }
      // 막대: 맞은 자리에 따라 튀는 쪽이 달라진다. 가운데면 똑바로, 끝이면 60도쯤
      if (b.vy > 0 && b.y > PY - R && b.y < PY + PH && Math.abs(b.x - this.x) < this.half + R) { const a = Math.max(-1, Math.min(1, (b.x - this.x) / this.half)) * 1.05; b.vx = Math.sin(a); b.vy = -Math.cos(a); b.y = PY - R; this.combo = 0; this.keep(b); say.push(['bounce']); }
      for (const k of this.bricks) {
        const nx = Math.max(k.x, Math.min(b.x, k.x + BW)), ny = Math.max(k.y, Math.min(b.y, k.y + BH)), dx = b.x - nx, dy = b.y - ny; if (dx * dx + dy * dy >= R * R) continue; const through = this.time.drill > 0 && k.n !== Infinity; if (!through) { const px = b.x < k.x + BW / 2 ? b.x + R - k.x : k.x + BW + R - b.x, py = b.y < k.y + BH / 2 ? b.y + R - k.y : k.y + BH + R - b.y; if (px < py) { b.vx = b.x < k.x + BW / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); b.x += b.x < k.x + BW / 2 ? -px : px; } else { b.vy = b.y < k.y + BH / 2 ? -Math.abs(b.vy) : Math.abs(b.vy); b.y += b.y < k.y + BH / 2 ? -py : py; } this.keep(b); }
        if (k.n === Infinity) { say.push(['wall']); return; } this.dull = 0; k.n = through ? 0 : k.n - 1; k.flash = 1; if (k.n > 0) { say.push(['hit', k]); return; } this.combo++; const gain = 10 * k.max * Math.min(8, this.combo); this.score += gain; say.push(['break', k, gain]); this.bricks.splice(this.bricks.indexOf(k), 1); if (this.any() < .16 && this.items.length < 3) this.items.push({ x: k.x + BW / 2, y: k.y + BH / 2, kind: ITEMS[Math.floor(this.any() * ITEMS.length)] }); return;
      }
    }
    take(kind) { if (kind === 'three') { const b = this.balls.find(x => !x.held) || this.balls[0]; if (b && !b.held) for (const t of [-.4, .4]) { const a = Math.atan2(b.vy, b.vx) + t, n = { x: b.x, y: b.y, vx: Math.cos(a), vy: Math.sin(a) }; this.keep(n); if (this.balls.length < 9) this.balls.push(n); } } else this.time[kind] = kind === 'drill' ? 6 : 14; }
    next() { this.stage++; this.load(); }
  }
  const api = { W, H, BW, BH, R, PY, PH, STAGES, ITEMS, read, Game, LAST }; if (typeof module !== 'undefined') module.exports = api; else root.Bricks = api;
})(typeof self !== 'undefined' ? self : globalThis);
