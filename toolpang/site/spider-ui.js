// 스파이더 카드놀이 화면. 규칙과 풀이는 spider.js, 카드판은 cards.js, 모양은 tools/klondike.css와 tools/cards.css
(root => {
  const P = typeof module !== 'undefined' ? require('./spider.js') : root.Spider, STEP = 1.06, TOP = 1.62, WIDE = 10 * STEP - .06, KINDS = { one: 1, two: 2, four: 4 }, HARD = { 1: { look: 300, keep: 10 }, 2: { look: 2000, keep: 60 }, 4: { look: 6000, keep: 40 } };
  const RULE = {
    key: 'toolpang-spider', url: '/spider.js', levels: { one: '한 무늬', two: '두 무늬', four: '네 무늬' }, opts: { fair: ['on', 'off'] }, count: 104, wide: WIDE, rows: 10, top: TOP, steps: 1, stock: 10, auto: '끝까지 모으기', seedOk: n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff,
    replay: (seed, l, s) => P.replay(seed, l, KINDS[s.level]), play: (g, m) => P.play(g, m), won: P.won, score: g => g.done.length, suit: (c, s) => P.suit(c, KINDS[s.level]), lift: P.lift, spots: P.spots, fits: (g, c, b) => P.fits(g, c, b), code: P.code, part: P.part, isPush: m => m === 0, ready: g => !g.deck.length && g.down.every(n => !n) && !P.won(g), stuck: g => !P.share(g) && !P.moves(g).length, other: P.best,
    ask: g => ({ g, time: 3500, ...HARD[g.kinds] }), slow: d => d.g ? { way: P.solve(d.g, { ...d, time: 900 }) } : P.find(d.kinds, { time: 900 }),
    deal: async (s, brain) => s.fair === 'off' ? { seed: crypto.getRandomValues(new Uint32Array(1))[0] } : s.level === 'four' ? { seed: P.SOLVED[Math.floor(Math.random() * P.SOLVED.length)] } : brain.ask({ kinds: KINDS[s.level], time: 4000 }),
    push(ui) { const { g } = ui; if (P.share(g)) return ui.put(0); ui.say(g.deck.length ? '빈 줄을 먼저 채워야 카드를 나눌 수 있어요' : '나눌 카드를 다 썼어요'); ui.bad(); },
    slots: [...Array.from({ length: 10 }, (_, i) => ({ i, x: i * STEP, y: TOP })), { i: 10, x: 0, y: 0, push: true }], area: (slim, g) => Math.max(slim ? 8.6 : 5.4, ...g.rows.map((l, i) => 1.4 + g.down[i] * .1 + (l.length - g.down[i] - 1) * (slim ? .48 : .37))), called: i => `${i + 1}번째 줄`,
    layout(g, put, area, slim) {
      g.deck.forEach((c, j) => put(c, (j / 10 | 0) * .2, 0, false, [10, j, 0])); for (let i = 0; i < g.done.length; i++) g.gone.slice(i * 13, i * 13 + 13).reverse().forEach((c, j) => put(c, WIDE - 1 - (7 - i) * .56, 0, true, [11 + i, j, 0], j < 12 ? 'under' : ''));
      g.rows.forEach((l, i) => { const d = g.down[i], a = .15, n = Math.max(0, l.length - d - 1), step = Math.max(slim ? .48 : .37, Math.min(slim ? .54 : .42, (area - 1.4 - d * a) / Math.max(1, n))), hide = d ? Math.min(a, (area - 1.4 - n * step) / d) : 0; let y = TOP; l.forEach((c, j) => { put(c, i * STEP, y, j >= d, [i, j, j < d ? 0 : l.length - j], j < l.length - 1 ? 'below' : ''); y += j < d ? hide : step; }); });
    }
  };
  if (typeof module !== 'undefined') { module.exports = { RULE, read: require('./cards.js').reader(RULE) }; return; }
  root.SpiderUI = { start: () => root.Cards.start(RULE) };
})(typeof self !== 'undefined' ? self : globalThis);
