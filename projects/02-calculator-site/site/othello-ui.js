// 오델로 화면. 규칙과 컴퓨터 상대는 othello.js, 차례와 단추는 duel.js, 모양은 tools/othello.css와 game.css
(root => {
  const O = typeof module !== 'undefined' ? require('./othello.js') : root.Othello;
  const RULE = {
    key: 'toolpang-othello', url: '/othello.js', slow: d => ({ m: O.think(d.moves, { ...d, time: Math.min(400, d.time) }) }), names: ['흑', '백'], opts: { show: { of: ['on', 'off'], live: true } }, max: 60, pause: 650,
    play(moves) { const r = O.replay(moves); if (!r) return null; const n = O.count(r.b); return { ...r, turn: r.turn > 0 ? 1 : r.turn < 0 ? 2 : 0, n, end: r.turn ? null : { win: n[0] === n[1] ? 0 : n[0] > n[1] ? 1 : 2, say: n[0] === n[1] ? '32 대 32로 비겼어요' : `${Math.max(...n)} 대 ${Math.min(...n)}.` } }; }
  };
  if (typeof module !== 'undefined') { module.exports = { RULE, read: require('./duel.js').reader(RULE) }; return; }
  function start() {
    const { $, el } = root.Game, host = $('board'), xy = p => [p % 10 - 1, (p / 10 | 0) - 1], stones = el('g'), over = el('g'), under = el('g'), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches; let was = null, cursor = null, timer = [];
    const ball = (id, a, z) => el('radialGradient', { id, cx: '.36', cy: '.3', r: '.85' }, el('stop', { offset: 0, class: a }), el('stop', { offset: 1, class: z }));
    host.append(el('svg', { viewBox: '0 0 8 8', 'aria-hidden': true }, el('defs', {}, ball('ot-1', 'gm-b1', 'gm-b2'), ball('ot-2', 'gm-w1', 'gm-w2')), el('path', { d: Array.from({ length: 7 }, (_, i) => `M${i + 1} 0V8M0 ${i + 1}H8`).join(''), class: 'ot-grid' }), ...[[2, 2], [6, 2], [2, 6], [6, 6]].map(([cx, cy]) => el('circle', { cx, cy, r: .07, class: 'ot-star' })), under, stones, over));
    const face = v => `url(#ot-${v > 0 ? 1 : 2})`, stone = (p, v) => { const [x, y] = xy(p); return el('g', { class: 'ot-stone', transform: `translate(${x + .5} ${y + .5})`, 'data-p': p }, el('ellipse', { cy: .05, rx: .41, ry: .41, class: 'ot-shade' }), el('circle', { r: .41, fill: face(v) })); };
    function draw(ui, g, list, slide) {
      timer.forEach(clearTimeout); timer = []; const last = list.at(-1), old = was; was = Int8Array.from(g.b); stones.replaceChildren(...O.CELLS.filter(p => g.b[p]).map(p => stone(p, g.b[p])));
      // 막 뒤집힌 돌은 놓은 자리에서 가까운 것부터 넘어간다
      if (slide && old && last !== undefined && !still()) for (const p of O.CELLS) if (old[p] && old[p] !== g.b[p]) { const c = stones.querySelector(`[data-p="${p}"]>circle`), [x, y] = xy(p), [u, v] = xy(last), late = Math.max(Math.abs(x - u), Math.abs(y - v)) * 55; c.setAttribute('fill', face(old[p])); c.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.04)', offset: .5 }, { transform: 'scaleX(1)' }], { duration: 240, delay: late, easing: 'ease-in-out' }); timer.push(setTimeout(() => { c.setAttribute('fill', face(g.b[p])); root.Party?.sound.step(Math.min(14, late / 55)); }, late + 120)); } else if (!old[p] && p === last) stones.querySelector(`[data-p="${p}"]`).classList.add('is-new');
      const l = []; if (last !== undefined) { const [x, y] = xy(last); l.push(el('circle', { cx: x + .5, cy: y + .5, r: .1, class: 'gm-last' })); } { if (ui.view === null && ui.ready() && ui.s.show === 'on') for (const p of O.moves(g.b, g.turn === 1 ? 1 : -1)) { const [x, y] = xy(p); l.push(el('circle', { cx: x + .5, cy: y + .5, r: .13, class: `ot-go is-${g.turn}` })); } if (ui.hint !== null) { const [x, y] = xy(ui.hint); l.push(el('circle', { cx: x + .5, cy: y + .5, r: .36, class: 'gm-hint' })); } }
      if (cursor && document.activeElement === host) l.push(el('rect', { x: cursor[0] + .05, y: cursor[1] + .05, width: .9, height: .9, rx: .1, class: 'gm-cursor' })); over.replaceChildren(...l);
    }
    const ui = root.Duel.start({ ...RULE, draw,
      idle: s => `${s.me === 1 ? '흑' : '백'}이에요. 점이 있는 칸에 두세요`, tip: m => `${O.name(m)}, 여기가 좋아 보여요`,
      now: (ui, g, busy) => g.skip && ui.s.moves.length ? ui.s.vs === 'two' ? `${g.turn === 1 ? '백' : '흑'}은 둘 곳이 없어요. ${g.turn === 1 ? '흑' : '백'}이 또 둬요` : busy ? '둘 곳이 없어서 컴퓨터가 또 둬요' : '컴퓨터가 둘 곳이 없어요. 또 두세요' : '',
      more: (ui, { n }) => { $('n1').textContent = n[0]; $('n2').textContent = n[1]; $('bar').style.width = n[0] / (n[0] + n[1]) * 100 + '%'; }
    });
    const cell = (x, y) => (y + 1) * 10 + x + 1; root.Duel.grid(host, { w: 8, h: 8, first: [3, 2], name: (x, y) => { const p = cell(x, y), v = ui.g.b[p]; return `${O.name(p)} ${v ? v > 0 ? '흑' : '백' : O.can(ui.g.b, p, ui.g.turn === 1 ? 1 : -1) ? '둘 수 있는 칸' : '빈칸'}`; }, over: c => { cursor = c; ui.paint(); },
      at: (x, y) => { if (!ui.ready()) return; const p = cell(x, y), c = ui.g.turn === 1 ? 1 : -1; if (O.can(ui.g.b, p, c)) return ui.put(p); if (!ui.g.b[p]) { ui.tell = '상대 돌을 사이에 끼울 수 있는 칸에만 둬요'; ui.say(); root.Party?.sound.bad(); } } });
  }
  root.OthelloUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
