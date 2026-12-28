// 틱택토 화면. 규칙과 컴퓨터 상대는 tictactoe.js, 차례와 단추는 duel.js, 모양은 tools/tictactoe.css와 game.css
(root => {
  const T = typeof module !== 'undefined' ? require('./tictactoe.js') : root.TicTacToe, MARK = ['O', 'X'];
  const RULE = {
    key: 'toolpang-tictactoe', url: '/tictactoe.js', slow: d => ({ m: T.think(d.moves, d) }), names: MARK, max: 60, opts: { rule: { of: ['basic', 'fade'] } }, data: s => ({ rule: s.rule }),
    play(moves, s) { const r = T.replay(moves, s.rule); return r && { ...r, end: r.turn ? null : { win: r.win, say: r.full ? s.rule === 'fade' ? '60수가 되어 비겼어요' : '비겼어요' : '' } }; }
  };
  if (typeof module !== 'undefined') { module.exports = { RULE, read: require('./duel.js').reader(RULE) }; return; }
  function start() {
    const { $, el } = root.Game, host = $('board'), men = el('g'), over = el('g'), xy = p => [p % 3, p / 3 | 0]; let cursor = null;
    host.append(el('svg', { viewBox: '0 0 3 3', 'aria-hidden': true }, el('path', { d: 'M1 .12V2.88M2 .12V2.88M.12 1H2.88M.12 2H2.88', class: 'tt-grid' }), men, over));
    const shape = (v, cls) => v === 1 ? el('circle', { cx: .5, cy: .5, r: .27, class: `tt-o ${cls}`, pathLength: 1 }) : el('path', { d: 'M.24 .24L.76 .76M.76 .24L.24 .76', class: `tt-x ${cls}` });
    function draw(ui, g, list, slide) {
      const last = list.at(-1), old = ui.s.rule === 'fade' && g.turn && g.men[g.turn - 1].length === T.KEEP ? g.men[g.turn - 1][0] : -1; men.replaceChildren(...g.b.flatMap((v, p) => { if (!v) return []; const [x, y] = xy(p); return [el('g', { transform: `translate(${x} ${y})` }, shape(v, `${slide && p === last ? 'is-new' : ''}${p === old || g.line && !g.line.includes(p) ? ' is-old' : ''}`))]; }));
      const l = []; if (g.line) { const [a, , z] = g.line, [x1, y1] = xy(a), [x2, y2] = xy(z), dx = Math.sign(x2 - x1) * .34, dy = Math.sign(y2 - y1) * .34; l.push(el('path', { d: `M${x1 + .5 - dx} ${y1 + .5 - dy}L${x2 + .5 + dx} ${y2 + .5 + dy}`, class: 'gm-win', pathLength: 1 })); } if (ui.hint !== null) { const [x, y] = xy(ui.hint); l.push(el('rect', { x: x + .1, y: y + .1, width: .8, height: .8, rx: .12, class: 'tt-hint' })); } if (cursor && document.activeElement === host) l.push(el('rect', { x: cursor[0] + .06, y: cursor[1] + .06, width: .88, height: .88, rx: .1, class: 'tt-cursor' })); over.replaceChildren(...l);
    }
    const ui = root.Duel.start({ ...RULE, draw, idle: s => `${MARK[s.me - 1]}예요. 세 개를 한 줄로 이으세요`, tip: () => '여기가 좋아 보여요', now: (ui, g, busy) => !busy && ui.s.rule === 'fade' && g.men[g.turn - 1].length === T.KEEP ? '흐린 말이 곧 사라져요' : '' });
    root.Duel.grid(host, { w: 3, h: 3, name: (x, y) => `${y + 1}줄 ${x + 1}칸 ${['빈칸', ...MARK][ui.g.b[y * 3 + x]]}`, over: c => { cursor = c; ui.paint(); }, at: (x, y) => { const p = y * 3 + x; if (ui.ready() && !ui.g.b[p]) ui.put(p); } });
  }
  root.TicTacToeUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
