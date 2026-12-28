// 사목 화면. 규칙과 컴퓨터 상대는 four.js, 차례와 단추는 duel.js, 모양은 tools/four.css와 game.css
(root => {
  const F = typeof module !== 'undefined' ? require('./four.js') : root.Four, { W, H, SIZE } = F;
  const RULE = {
    key: 'toolpang-four', url: '/four.js', slow: d => ({ m: F.think(d.moves, { ...d, time: Math.min(400, d.time) }) }), names: ['남색', '주황'], max: SIZE, pause: 560,
    play(moves) { const g = F.replay(moves); if (!g) return null; const full = !g.line && g.count === SIZE; return { b: g.b, top: g.top, line: g.line, turn: g.line || full ? 0 : g.turn, end: g.line ? { win: 3 - g.turn, say: '' } : full ? { win: 0, say: '판이 다 차서 비겼어요' } : null }; }
  };
  if (typeof module !== 'undefined') { module.exports = { RULE, read: require('./duel.js').reader(RULE) }; return; }
  function start() {
    const { $, el } = root.Game, host = $('board'), men = el('g'), under = el('g'), over = el('g'), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, spot = p => [p % W + .5, H - (p / W | 0) - .5]; let col = -1, cursor = null, ui;
    // 구멍 뚫린 판 뒤로 말이 떨어진다
    const holes = Array.from({ length: SIZE }, (_, p) => { const [x, y] = spot(p); return `M${x - .4} ${y}a.4 .4 0 1 0 .8 0a.4 .4 0 1 0-.8 0Z`; }).join(''); host.append(el('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': true }, under, men, el('path', { d: `M0 0H${W}V${H}H0Z${holes}`, class: 'fr-board', 'fill-rule': 'evenodd' }), over));
    function draw(u, g, list, slide) {
      ui = u; const last = list.length ? (g.top[list.at(-1)] - 1) * W + list.at(-1) : -1; men.replaceChildren(...Array.from(g.b).flatMap((v, p) => { if (!v) return []; const [cx, cy] = spot(p), e = el('g', { class: `fr-man is-${v}` }, el('circle', { cx, cy, r: .43 }), el('circle', { cx, cy, r: .28, class: 'fr-in' })); if (slide && p === last && !still()) { const h = cy + .5; e.animate([{ transform: `translateY(${-h}px)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none', offset: .72, easing: 'ease-out' }, { transform: `translateY(${-h * .06}px)`, offset: .86, easing: 'ease-in' }, { transform: 'none' }], { duration: 260 + h * 45 }); } return [e]; })); top(g, last);
    }
    function top(g = ui.g, last = -2) { if (last === -2) { const x = ui.s.moves.at(ui.view === null ? -1 : ui.view - 1); last = x === undefined || ui.view === 0 ? -1 : (g.top[x] - 1) * W + x; } const l = [], on = cursor ? cursor[0] : col; if (last >= 0) { const [cx, cy] = spot(last); l.push(el('circle', { cx, cy, r: .1, class: 'fr-last' })); } if (g.line) g.line.forEach(p => { const [cx, cy] = spot(p); l.push(el('circle', { cx, cy, r: .4, class: 'fr-win' })); }); const show = (x, cls) => { if (g.top[x] < H) { const [cx, cy] = spot(g.top[x] * W + x); l.push(el('circle', { cx, cy, r: .36, class: cls })); } }; if (ui.hint !== null) show(ui.hint, 'gm-hint'); if (on >= 0 && ui.ready()) show(on, `fr-ghost is-${g.turn}`); over.replaceChildren(...l); under.replaceChildren(...(on >= 0 && ui.ready() ? [el('rect', { x: on, y: 0, width: 1, height: H, class: 'fr-col' })] : [])); }
    ui = root.Duel.start({ ...RULE, draw, idle: s => `${RULE.names[s.me - 1]}이에요. 떨어뜨릴 줄을 누르세요`, tip: m => `왼쪽에서 ${m + 1}번째 줄이 좋아 보여요` });
    root.Duel.grid(host, { w: W, h: H, name: x => `${x + 1}번째 줄, ${ui.g.top[x]}개 쌓임`, over: c => { cursor = c; top(); }, at: x => { if (!ui.ready()) return; if (ui.g.top[x] < H) { col = -1; ui.put(x); } else root.Party.sound.bad(); } });
    host.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = host.getBoundingClientRect(), x = Math.max(0, Math.min(W - 1, Math.floor((e.clientX - r.left) / r.width * W))); if (x !== col) { col = x; top(); } }); host.addEventListener('pointerleave', () => { col = -1; top(); });
  }
  root.FourUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
