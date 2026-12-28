// 장기 화면. 규칙과 컴퓨터 상대는 janggi.js, 차례와 단추는 duel.js, 모양은 tools/janggi.css와 game.css
(root => {
  const J = typeof module !== 'undefined' ? require('./janggi.js') : root.Janggi, WAYS = Object.keys(J.SETUPS), NAME = ['', '졸', '사', '상', '마', '포', '차', '궁'], CHO = ['', '卒', '士', '象', '馬', '包', '車', '楚'], HAN = ['', '兵', '士', '象', '馬', '包', '車', '漢'];
  const called = v => v === -1 ? '병' : NAME[Math.abs(v)], WHY = { face: '빅장이라 비겼어요', three: '같은 모양이 세 번 나와', rest: '둘 다 쉬어서', long: '300수가 되어' }, set = s => ({ cho: s.cho, han: s.han }), num = n => Number.isInteger(n) ? n : n.toFixed(1);
  const RULE = {
    key: 'toolpang-janggi', url: '/janggi.js', slow: d => ({ m: J.think(d.moves, { ...d, time: Math.min(500, d.time) }) }), names: ['초', '한'], max: 300, data: s => ({ set: set(s), rule: s.rule }),
    opts: { cho: { of: ['heeh', 'hehe', 'eheh', 'ehhe'] }, han: { of: ['heeh', 'hehe', 'eheh', 'ehhe'] }, rule: { of: ['score', 'face'] }, face: { of: ['hanja', 'hangul'], live: true } },
    play(moves, s) {
      const g = J.replay(moves, set(s)); if (!g) return null; const why = g.over(s.rule), p = g.points(), turn = g.side > 0 ? 1 : 2; let end = null; if (why === 'mate') end = { win: 3 - turn, say: '외통수!' }; else if (why) end = why === 'face' || s.rule === 'face' ? { win: 0, say: why === 'face' ? WHY.face : `${WHY[why]} 비겼어요` } : { win: p[0] > p[1] ? 1 : 2, say: `${WHY[why]} 점수로 가려요. ${num(Math.max(...p))} 대 ${num(Math.min(...p))}.` };
      return { b: g.b, board: g, turn: end ? 0 : turn, end, p, check: !end && g.check, face: !end && g.face };
    }
  };
  if (typeof module !== 'undefined') { module.exports = { RULE, read: require('./duel.js').reader(RULE) }; return; }
  function start() {
    const { $, el } = root.Game, { em } = root.Duel, host = $('board'), men = el('g'), under = el('g'), over = el('g'), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches; let hold = -1, shown, legal = [], cursor = null, drag = null, ui;
    // 가로 아홉 줄, 세로 열 줄. 줄이 만나는 곳에 말을 놓는다
    const lines = Array.from({ length: 10 }, (_, i) => `M.5 ${i + .5}H8.500`).join('') + Array.from({ length: 9 }, (_, i) => `M${i + .5} .5V9.500`).join('') + 'M3.500 .5L5.500 2.500M5.500 .5L3.500 2.500M3.500 7.500L5.500 9.500M5.500 7.500L3.500 9.500';
    host.append(el('svg', { viewBox: '0 0 9 10', 'aria-hidden': true }, el('path', { d: lines, class: 'gm-grid' }), under, men, over));
    const flip = () => ui.s.vs === 'bot' && ui.s.me === 2, xy = p => flip() ? [8 - J.col(p), 9 - J.row(p)] : [J.col(p), J.row(p)], cell = (x, y) => flip() ? J.at(9 - y, 8 - x) : J.at(y, x), mid = p => { const [x, y] = xy(p); return [x + .5, y + .5]; };
    const SIZE = [0, .33, .33, .4, .4, .4, .4, .47], cut = r => { const k = r * .41; return [[-k, -r], [k, -r], [r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k]].map(p => p.map(n => n.toFixed(3)).join()).join(' '); };
    const man = (p, v) => { const k = Math.abs(v), r = SIZE[k], hangul = ui.s.face === 'hangul', t = el('text', { class: `jg-word is-${v > 0 ? 'cho' : 'han'}${hangul ? '' : ' is-hanja'}`, 'font-size': r * 1.22, dy: '.36em' }); t.textContent = hangul ? called(v) : (v > 0 ? CHO : HAN)[k]; const [x, y] = mid(p); return el('g', { class: 'jg-man', transform: `translate(${x} ${y})`, 'data-p': p }, el('polygon', { points: cut(r), class: 'jg-shade', transform: 'translate(0 .05)' }), el('polygon', { points: cut(r), class: 'jg-body' }), el('polygon', { points: cut(r * .84), class: 'jg-rim' }), t); };
    function draw(u, g, list, slide) {
      ui = u; shown = g; const last = list.at(-1); men.replaceChildren(...J.CELLS.filter(p => g.b[p]).map(p => man(p, g.b[p]))); if (slide && last && !still()) { const [a, b] = [mid(J.from(last)), mid(J.to(last))]; men.querySelector(`[data-p="${J.to(last)}"]`)?.animate([{ transform: `translate(${a[0]}px,${a[1]}px)` }, { transform: `translate(${b[0]}px,${b[1]}px)` }], { duration: 190, easing: 'ease-out' }); }
      const l = []; if (last) for (const p of [J.from(last), J.to(last)]) { const [cx, cy] = mid(p); l.push(el('circle', { cx, cy, r: p === J.from(last) ? .14 : .5, class: 'jg-last' })); } if (g.check) { const [cx, cy] = mid(g.board.king[g.turn]); l.push(el('circle', { cx, cy, r: .56, class: 'jg-check' })); } under.replaceChildren(...l); legal = u.ready() ? g.board.legal() : []; top();
    }
    function top() {
      const l = [], g = shown; if (ui.hint) for (const p of [J.from(ui.hint), J.to(ui.hint)]) { const [cx, cy] = mid(p); l.push(el('circle', { cx, cy, r: .48, class: 'gm-hint' })); } if (hold >= 0) { const [cx, cy] = mid(hold); l.push(el('circle', { cx, cy, r: .455, class: 'jg-hold' })); for (const m of legal) if (m && J.from(m) === hold) { const p = J.to(m), [cx, cy] = mid(p); l.push(el('circle', { cx, cy, r: g.b[p] ? .455 : .15, class: g.b[p] ? 'jg-take' : 'jg-go' })); } }
      if (cursor && document.activeElement === host) l.push(el('rect', { x: cursor[0] + .04, y: cursor[1] + .04, width: .92, height: .92, rx: .1, class: 'gm-cursor' })); over.replaceChildren(...l);
    }
    const drop = p => { const m = legal.find(m => m && J.from(m) === hold && J.to(m) === p); if (!m) return false; hold = -1; ui.put(m, !drag?.moved); return true; };
    // 이 말이 못 움직이는 까닭을 알려 준다
    const stuck = p => { const g = ui.g, k = Math.abs(g.b[p]), raw = g.board.moves().some(m => J.from(m) === p); return g.check ? '장군이에요. 궁을 지키는 수만 둘 수 있어요' : raw ? '이 말을 움직이면 궁이 잡혀요' : k === 5 ? '포는 말 하나를 뛰어넘어야 해요. 포는 못 넘어요' : k === 4 || k === 3 ? `${em(NAME[k], '은', '는')} 가는 길이 막혀 있어요` : '갈 수 있는 곳이 없어요'; };
    function press(p) { const own = p && ui.g.b[p] && (ui.g.b[p] > 0 ? 1 : 2) === ui.g.turn; if (hold >= 0 && !own) { if (!drop(p)) { hold = -1; top(); } return false; } if (!own) return false; if (!legal.some(m => m && J.from(m) === p)) { hold = -1; ui.forget(); ui.tell = stuck(p); ui.say(); top(); root.Party?.sound.bad(); return false; } const same = hold === p; hold = p; ui.forget(); ui.say(); top(); return same ? 'same' : 'new'; }
    ui = root.Duel.start({ ...RULE, draw, halt: () => { hold = -1; drag = null; }, sound: (u, g) => { root.Party?.sound.place(); if (g.check) setTimeout(() => root.Party?.sound.hit(1, 700), 130); },
      idle: s => `${s.me === 1 ? '초' : '한'}예요. 말을 눌러 움직이세요`.replace('한예요', '한이에요'), tip: (m, g) => m ? `${em(called(g.b[J.from(m)]), '을', '를')} 여기로 옮겨 보세요` : '지금은 한 수 쉬는 것이 좋아 보여요',
      now: (u, g, busy) => { const last = u.s.moves.at(-1), rest = last === 0 && u.s.moves.length ? '상대가 한 수 쉬었어요. ' : ''; return busy ? '' : g.check ? u.s.vs === 'two' ? `장군! ${em(RULE.names[g.turn - 1], '은', '는')} 궁을 지키세요` : '장군! 궁을 지키세요' : g.face && u.s.rule === 'face' ? '빅장이에요. 풀지 않으면 비겨요' : rest ? rest + (u.s.vs === 'two' ? `${RULE.names[g.turn - 1]} 차례예요` : '내 차례예요') : ''; },
      more: (u, g, look) => { $('p1').textContent = num(g.p[0]); $('p2').textContent = num(g.p[1]); $('score').hidden = u.s.rule !== 'score'; $('rest').hidden = !!u.g.end || look; $('rest').disabled = !u.ready() || u.g.check; $('dot').classList.add('is-janggi'); $('rule-say').textContent = u.s.rule === 'score' ? '빅장이 없고, 승부가 안 나면 남은 말의 점수로 가려요.' : '두 궁이 마주 봤을 때 풀지 않으면 비겨요. 점수는 세지 않아요.'; } });
    $('rest').addEventListener('click', () => { if (ui.ready() && !ui.g.check) { hold = -1; ui.put(J.PASS, false); } });
    // 눌러서 고르고 눌러서 놓는다. 끌어서 놓아도 된다
    const box = root.Duel.grid(host, { w: 9, h: 10, first: [4, 6], name: (x, y) => { const v = ui.g.b[cell(x, y)]; return `${10 - y}째 줄 ${x + 1}째 칸 ${v ? `${v > 0 ? '초' : '한'} ${called(v)}` : '빈자리'}`; }, over: c => { cursor = c; top(); }, at: (x, y) => { if (!ui.ready()) return; const p = cell(x, y), how = press(p); drag = how ? { p, same: how === 'same', node: men.querySelector(`[data-p="${p}"]`), moved: false } : null; } });
    host.addEventListener('pointerdown', e => { if (!drag) return; drag.x = e.clientX; drag.y = e.clientY; men.append(drag.node); try { host.setPointerCapture(e.pointerId); } catch (x) { /* 옛 브라우저 */ } });
    host.addEventListener('pointermove', e => { if (!drag || drag.x === undefined) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.moved = true; const r = host.getBoundingClientRect(), up = e.pointerType === 'mouse' ? 0 : .55; drag.node.setAttribute('transform', `translate(${(e.clientX - r.left) / r.width * 9} ${(e.clientY - r.top) / r.height * 10 - up}) scale(${up ? 1.35 : 1.08})`); });
    const leave = e => { if (!drag) return; const d = drag, c = e.type === 'pointerup' ? box(e) : null, p = c ? cell(...c) : -1; if (d.moved) { const ok = p !== d.p && drop(p); drag = null; if (!ok) { if (p !== d.p) hold = -1; ui.paint(); } } else { drag = null; if (d.same) { hold = -1; top(); } } }; host.addEventListener('pointerup', leave); host.addEventListener('pointercancel', leave);
    host.addEventListener('keydown', e => { if (drag && drag.x === undefined) { if (drag.same) { hold = -1; top(); } drag = null; } if (e.key === 'Escape') { hold = -1; top(); } });
  }
  root.JanggiUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
