// 둘이 번갈아 두는 놀이(오델로, 장기, 사목)가 함께 쓰는 뼈대: 차례, 컴퓨터 상대, 무르기, 힌트, 되짚어 보기, 이긴 횟수, 저장.
// 규칙은 놀이마다 다른 파일에 있고, 판 그리기도 놀이가 한다. 저장·알림·일꾼은 game.js, 소리는 party.js
(root => {
  const LEVEL = { easy: '쉬움', normal: '보통', hard: '어려움', best: '최강' }, em = (s, a, b) => { const c = s.charCodeAt(s.length - 1) - 0xac00; return s + (c >= 0 && c % 28 ? a : b); };
  /* k: 놀이가 주는 것
     key 저장 이름, url 일꾼 파일, slow(data) 일꾼이 없을 때, names ['흑','백'], opts { 이름: { of: [고를 값], live: 바꿔도 두던 판을 잇나 } }
     play(moves, s) 판 { turn 1|2|0, end null|{ win 0|1|2, say 비긴 까닭이나 이긴 까닭 } } 또는 null(틀린 수), max 수의 한도
     draw(ui, g, moves, slide) 판 그리기, idle(s) 처음 안내, tip(m, g) 힌트 말, data(s) 일꾼에게 더 줄 것, more(ui, g) 덧붙일 것(g는 지금 보이는 판) */
  function reader(k) {
    const { record } = typeof module !== 'undefined' ? require('./game.js') : root.Game, blank = () => ({ v: 1, vs: 'bot', level: 'normal', me: 1, moves: [], ...Object.fromEntries(Object.entries(k.opts || {}).map(([n, o]) => [n, o.of[0]])) });
    // 저장해 둔 것은 모양이 맞는 것만 받는다. 규칙에 어긋난 수가 섞였으면 새 판으로
    return o => {
      const s = blank(), ok = o && o.v === 1; record.read(s, ok ? o : null, Object.keys(LEVEL)); if (!ok) return s; if (o.vs === 'two') s.vs = 'two'; if (LEVEL[o.level]) s.level = o.level; if (o.me === 2) s.me = 2; for (const n in k.opts) if (k.opts[n].of.includes(o[n])) s[n] = o[n];
      if (Array.isArray(o.moves) && o.moves.length <= (k.max || 400) && o.moves.every(m => Number.isInteger(m) && m >= 0) && k.play(o.moves, s)) s.moves = [...o.moves]; return s;
    };
  }
  function start(k) {
    const { $, store, helper, note, choices, record, player } = root.Game, { sound, confetti } = root.Party, NEXT = { easy: 'normal', normal: 'hard', hard: 'best' }, read = reader(k), disk = store(k.key, read), brain = helper(k.url, k.slow), slip = $('board'); let s = disk.load(), g, view = null, busy = 0, wait = 0, tell = '', hint = null, after = 0;
    const mine = () => s.vs === 'two' || g.turn === s.me, ready = () => !g.end && !busy && view === null && mine(), keep = () => disk.save(s), judge = () => { g = k.play(s.moves, s); }, seen = () => view === null ? g : k.play(s.moves.slice(0, view), s);
    const count = sign => { if (!g.end || s.vs === 'two') return; if (sign < 0) return record.undo(s); record.add(s, !g.end.win ? 2 : g.end.win === s.me ? 0 : 1); };
    const paint = (slide = false) => k.draw(ui, seen(), view === null ? s.moves : s.moves.slice(0, view), slide);
    function put(m, slide = true) { s.moves.push(m); hint = null; tell = ''; judge(); if (g.end) count(1); keep(); paint(slide); say(); if (k.sound) k.sound(ui, g, m); else sound.place(); if (g.end) after = setTimeout(cheer, 450); else go(); }
    function cheer() { const w = g.end?.win; if (!g.end) return; if (w && (s.vs === 'two' || w === s.me)) { sound.win(); confetti(slip.closest('.game-main')); } else if (w) sound.lose(); else sound.good(); }
    // 컴퓨터 차례면 둘 자리를 맡겨 둔다. 그새 물렀거나 새로 두면 버린다
    async function go() {
      if (g.end || mine() || busy) return; const me = busy = ++wait; say(); const t = Date.now(), { m } = await brain.ask({ moves: [...s.moves], level: s.level, time: 1400, ...k.data?.(s) }); await new Promise(r => setTimeout(r, Math.max(0, (k.pause || 480) - (Date.now() - t)))); if (busy !== me) return; busy = 0; if (m >= 0) put(m); else say();
    }
    const halt = () => { busy = 0; brain.stop(); clearTimeout(after); hint = null; view = null; tell = ''; rest(); k.halt?.(ui); }, show = () => { judge(); keep(); paint(); say(); go(); }, fresh = () => { halt(); s.moves = []; show(); };
    const underway = () => s.moves.length > (s.vs === 'bot' && s.me === 2 ? 1 : 0) && !g.end, bring = was => { halt(); s = read(JSON.parse(was)); show(); };
    // 상대나 내 편, 규칙을 바꾸면 새 판을 시작한다. 두던 판이 있었으면 되돌릴 수 있게 한다
    function change(n, v) { if (n === 'me') v = Number(v); if (s[n] === v) return; const was = JSON.stringify(s), had = underway(); s[n] = v; if (k.opts?.[n]?.live || n === 'level' && !g.end) { keep(); paint(); return say(); } fresh(); if (had) note('새 판을 시작했어요', () => bring(was)); }
    function say() {
      const two = s.vs === 'two', look = view !== null, done = !!g.end && !look, w = g.end?.win, won = !!w && !two && w === s.me, up = won && !look && NEXT[s.level], name = i => k.names[i - 1], row = s.row[s.level]?.[0];
      $('say').textContent = look ? tell || `${view}수째 / ${s.moves.length}수` : g.end ? !w ? g.end.say || '비겼어요' : `${g.end.say ? g.end.say + ' ' : ''}${two ? em(name(w), '이', '가') + ' 이겼어요' : won ? `이겼어요!${row > 1 ? ` ${row}연승` : ''}` : '컴퓨터가 이겼어요'}` : tell || k.now?.(ui, g, busy) || (busy ? '컴퓨터가 생각하고 있어요' : two ? `${name(g.turn)} 차례예요` : s.moves.length > 1 ? '내 차례예요' : k.idle(s));
      $('say').classList.toggle('is-big', done && $('say').textContent.length < 22); $('dot').className = `gm-dot is-${done ? w || 1 : g.turn || 1}`; $('dot').hidden = look || done && !w; record.show($('rec'), s, LEVEL); $('up').hidden = !up; if (up) $('up').querySelector('[data-t]').textContent = `${LEVEL[up]} 도전`;
      $('undo').disabled = !s.moves.some((_, i) => two || k.play(s.moves.slice(0, i), s)?.turn === s.me); $('tip').hidden = !!g.end && !look; $('tip').disabled = look ? view >= s.moves.length : !ready(); $('acts').classList.toggle('is-look', look); $('look').hidden = !g.end || look; for (const id of ['prev', 'play', 'next', 'back']) $(id).hidden = !look; $('again').hidden = look; $('undo').hidden = look || !!up; if (look) { $('prev').disabled = view < 1; $('next').disabled = view >= s.moves.length; }
      $('again').classList.toggle('ds-button--primary', done && !up); $('again').classList.toggle('ds-button--secondary', !done || !!up); $('for-bot').hidden = two; mark(s); slip.classList.toggle('is-live', ready()); k.more?.(ui, seen(), look);
    }
    const on = (id, f) => $(id).addEventListener('click', f), see = (n, slide) => { view = n; hint = null; tell = ''; paint(slide); say(); }, step = d => { rest(); if (view !== null) see(Math.min(s.moves.length, Math.max(0, view + d)), d > 0); }, rest = player($('play'), () => { if (view >= s.moves.length) see(0); }, () => { if (view === null || view >= s.moves.length) return false; see(view + 1, true); sound.place(); return view < s.moves.length; });
    on('again', () => { const was = JSON.stringify(s), had = underway(); fresh(); if (had) note('새 판을 시작했어요', () => bring(was)); }); on('up', () => change('level', NEXT[s.level])); on('undo', () => { if (g.end) count(-1); halt(); s.moves.pop(); judge(); while (s.vs === 'bot' && s.moves.length && !mine()) { s.moves.pop(); judge(); } show(); });
    on('look', () => see(s.moves.length)); on('back', () => { rest(); see(null); }); on('prev', () => step(-1)); on('next', () => step(1));
    document.addEventListener('keydown', e => { if (view === null || e.target.closest?.('select,input,textarea')) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); step(d); } else if (e.key === 'Escape') { rest(); see(null); } }, true);
    // 힌트. 되짚어 볼 때는 그 자리에서 컴퓨터라면 둘 수를 알려 준다
    on('tip', async () => { const v = view, n = v ?? s.moves.length, look = v !== null, had = s.moves; if (look ? n >= s.moves.length : !ready()) return; rest(); k.halt?.(ui); tell = '좋은 수를 찾고 있어요'; say(); $('tip').disabled = true; const { m } = await brain.ask({ moves: s.moves.slice(0, n), ...k.data?.(s), level: 'best', time: 900 }); if (view !== v || had !== s.moves || !look && (n !== s.moves.length || !ready()) || !(m >= 0)) return; hint = m; tell = look ? m === s.moves[n] ? '여기가 좋아요. 실제로도 이렇게 뒀어요' : '컴퓨터라면 이렇게 둬요' : k.tip(m, g); paint(); say(); });
    const ui = { get s() { return s; }, get g() { return g; }, get hint() { return hint; }, get view() { return view; }, get busy() { return busy; }, ready, put, paint, say, set tell(t) { tell = t; }, forget() { hint = null; tell = ''; }, set: v => { halt(); s = read(v); show(); } }; root.DuelNow = ui;
    const mark = choices(change); root.Party.button(); judge(); paint(); say(); go(); return ui;
  }
  // 칸이 나뉜 판을 누르거나 화살표로 고른다. at(칸 x, 칸 y)는 눌렀을 때, name(x, y)은 읽어 줄 말, over(x, y)는 커서가 옮겨 갔을 때
  function grid(host, { w, h, at, name, over, first = [w >> 1, h >> 1] }) {
    let c = null; const box = e => { const r = host.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * w), y = Math.floor((e.clientY - r.top) / r.height * h); return x < 0 || y < 0 || x >= w || y >= h ? null : [x, y]; };
    host.addEventListener('pointerdown', e => { if (e.button) return; c = null; over?.(null); const p = box(e); if (p) at(...p); });
    host.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); c = c ? [Math.max(0, Math.min(w - 1, c[0] + d[0])), Math.max(0, Math.min(h - 1, c[1] + d[1]))] : [...first]; document.getElementById('spot').textContent = name(...c); over?.(c); } else if ((e.key === 'Enter' || e.key === ' ') && c) { e.preventDefault(); at(...c); document.getElementById('spot').textContent = name(...c); } });
    host.addEventListener('blur', () => over?.(null)); host.addEventListener('focus', () => { if (c) over?.(c); }); return box;
  }
  const api = { start, reader, grid, em, LEVEL }; if (typeof module !== 'undefined') module.exports = api; else root.Duel = api;
})(typeof self !== 'undefined' ? self : globalThis);
