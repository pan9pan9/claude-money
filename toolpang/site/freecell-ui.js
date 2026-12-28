// 프리셀 화면. 규칙과 풀이는 freecell.js, 카드판은 cards.js, 모양은 tools/klondike.css와 tools/cards.css
(root => {
  const F = typeof module !== 'undefined' ? require('./freecell.js') : root.Freecell, STEP = 1.1, TOP = 1.68, MAX = 1000000, random = () => 1 + Math.floor(Math.random() * 32000);
  const RULE = {
    key: 'toolpang-freecell', url: '/freecell.js', levels: { all: '프리셀' }, opts: {}, count: 52, wide: 8 * STEP - .1, rows: 8, top: TOP, steps: 4, stock: -1, seedOk: n => Number.isInteger(n) && n > 0 && n <= MAX,
    replay: (no, l) => F.replay(no, l), play: (g, m) => F.play(g, m), won: F.won, score: g => g.found.reduce((a, n) => a + n, 0), suit: c => F.suit(c), lift: F.lift, spots: F.spots, fits: F.fits, code: F.code, part: F.part, ready: g => F.ready(g) && !F.won(g), stuck: g => !F.moves(g).length, other: g => F.moves(g)[0] ?? -1,
    ask: g => ({ g, time: 2500 }), slow: d => ({ way: F.solve(d.g, { time: 900 }) }), deal: async () => { let no = random(); while (no === 11982) no = random(); return { seed: no }; }, // 1~32000번 가운데 11982번만 풀리지 않는 것으로 알려져 있다
    slots: [...Array.from({ length: 8 }, (_, i) => ({ i, x: i * STEP, y: TOP })), ...Array.from({ length: 4 }, (_, i) => ({ i: i + 8, x: i * STEP, y: 0 })), ...Array.from({ length: 4 }, (_, i) => ({ i: i + 12, x: (i + 4) * STEP, y: 0, pip: i }))], area: (slim, g) => Math.max(slim ? 6.6 : 5.1, ...g.rows.map(l => 1.4 + (l.length - 1) * .37)), called: i => i > 11 ? `모으는 곳 ${['스페이드', '하트', '클로버', '다이아'][i - 12]}` : i > 7 ? `빈칸 ${i - 7}` : `${i + 1}번째 줄`,
    layout(g, put, area, slim) {
      g.found.forEach((n, i) => { for (let r = 0; r < n; r++) put(i * 13 + r, (i + 4) * STEP, 0, true, [12 + i, r, 0], r < n - 1 ? 'under' : ''); }); g.cells.forEach((c, i) => { if (c >= 0) put(c, i * STEP, 0, true, [8 + i, 0, 1]); });
      g.rows.forEach((l, i) => { const b = Math.min(slim ? .46 : .42, (area - 1.4) / Math.max(1, l.length - 1)); l.forEach((c, j) => put(c, i * STEP, TOP + j * b, true, [i, j, l.length - j], j < l.length - 1 ? 'below' : '')); });
    },
    tick(ui) { const e = document.getElementById('no'); if (document.activeElement !== e && ui.s.game) e.value = ui.s.game.seed; }
  };
  if (typeof module !== 'undefined') { module.exports = { RULE, read: require('./cards.js').reader(RULE) }; return; }
  function start() { const ui = root.Cards.start(RULE), no = document.getElementById('no'); document.getElementById('go-no').addEventListener('submit', e => { e.preventDefault(); const n = Number(no.value); if (!RULE.seedOk(n)) { root.Game.note(`1부터 ${MAX.toLocaleString('ko-KR')}까지 넣어 주세요`); return; } no.blur(); ui.renew(n); }); no.addEventListener('focus', () => no.select()); }
  root.FreecellUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
