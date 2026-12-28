// 스도쿠 화면: 풀기, 인쇄, 내 문제 풀이. 셈은 sudoku.js, 인쇄는 sudoku-print.js, 함께 쓰는 것은 game.js, 모양은 tools/sudoku.css
(root => {
  const S = typeof module !== 'undefined' ? require('./sudoku.js') : root.Sudoku, { CELLS, PEERS, UNITS, bit } = S, NAME = { easy: '초급', normal: '중급', hard: '고급', best: '최고급' }, zero = () => Array(81).fill(0);
  const blank = () => ({ v: 1, mode: 'play', level: 'normal', warn: 'on', puzzle: null, answer: null, grid: zero(), memo: zero(), time: 0, done: false, rec: {}, mine: zero(), pages: 3, per: 4, answers: 'on' });
  // 저장해 둔 것은 모양이 맞는 것만 받는다. 답은 저장된 것을 믿지 않고 다시 센다
  function read(o) {
    const s = blank(); if (!o || o.v !== 1) return s; const digits = a => Array.isArray(a) && a.length === 81 && a.every(n => Number.isInteger(n) && n >= 0 && n < 10); if (['play', 'print', 'mine'].includes(o.mode)) s.mode = o.mode; if (NAME[o.level]) s.level = o.level; if (o.warn === 'off') s.warn = 'off'; if (o.answers === 'off') s.answers = 'off'; if ([1, 2, 4, 6].includes(o.per)) s.per = o.per; if (Number.isInteger(o.pages) && o.pages > 0 && o.pages <= 20) s.pages = o.pages; if (digits(o.mine)) s.mine = [...o.mine];
    for (const k in NAME) if (Number.isFinite(o.rec?.[k]) && o.rec[k] > 0) s.rec[k] = o.rec[k];
    if (digits(o.puzzle) && digits(o.grid)) { const a = S.solve(o.puzzle, 2); if (a.length === 1) { s.puzzle = [...o.puzzle]; s.answer = a[0]; s.grid = o.grid.map((d, i) => o.puzzle[i] || d); if (Array.isArray(o.memo) && o.memo.length === 81) s.memo = o.memo.map((m, i) => Number.isInteger(m) && m >= 0 && m < 512 && !s.grid[i] ? m : 0); if (Number.isFinite(o.time) && o.time >= 0) s.time = o.time; s.done = s.grid.every((d, i) => d === s.answer[i]); } } return s;
  }
  if (typeof module !== 'undefined') { module.exports = { read }; return; }
  root.SudokuUI = { read, start };
  function start() {
    const { $, el, note, clock } = root.Game, disk = root.Game.store('toolpang-sudoku', read), maker = root.Game.helper('/sudoku.js', d => ({ i: 0, ...S.make(d.level) })), host = $('board'); let s = disk.load();
    let at = 40, pen = false, past = [], cuts = [], hint = null, tell = '', busy = false, walk = null, sheet = [], tick = 0;
    const play = () => s.mode === 'play', now = () => play() ? s.grid : walk ? walk.view : s.mine, fixed = i => play() ? !!s.puzzle?.[i] : !!walk;

    // ---- 판 ----
    const cells = CELLS.map(i => el('rect', { x: i % 9, y: i / 9 | 0, width: 1, height: 1, class: 'sd-cell' })), ink = el('g'), rules = [1, 2, 4, 5, 7, 8].map(k => `M0 ${k}H9M${k} 0V9`).join(''), bold = [0, 3, 6, 9].map(k => `M-.03 ${k}H9.03M${k} -.03V9.03`).join('');
    host.append(el('svg', { viewBox: '-.06 -.06 9.12 9.12', 'aria-hidden': true }, ...cells, el('path', { d: rules, class: 'sd-thin' }), el('path', { d: bold, class: 'sd-bold' }), ink));
    function paint() {
      const g = now(), same = g[at], bad = new Set(S.clash(g)), wrong = i => bad.has(i) || play() && s.warn === 'on' && s.answer && g[i] && g[i] !== s.answer[i], mark = new Set(hint?.cells), aim = hint?.put?.[0] ?? -1, over = play() ? s.done : !!walk;
      cells.forEach((c, i) => { c.setAttribute('class', 'sd-cell' + (hint ? i === aim ? ' is-aim' : mark.has(i) ? ' is-mark' : '' : over ? '' : i === at ? ' is-at' : same && g[i] === same ? ' is-same' : PEERS[at].includes(i) ? ' is-near' : '')); });
      ink.replaceChildren(...CELLS.flatMap(i => { const x = i % 9, y = i / 9 | 0; if (g[i]) return [Object.assign(el('text', { x: x + .5, y: y + .71, 'font-size': .6, class: `sd-no${fixed(i) && (play() || s.mine[i]) ? ' is-given' : ''}${!fixed(i) && wrong(i) || bad.has(i) ? ' is-wrong' : ''}` }), { textContent: g[i] })]; return play() && s.memo[i] ? S.list(s.memo[i]).map(d => Object.assign(el('text', { x: x + .2 + (d - 1) % 3 * .3, y: y + .29 + ((d - 1) / 3 | 0) * .3, 'font-size': .24, class: 'sd-memo' + (d === same ? ' is-same' : '') }), { textContent: d })) : []; }));
      const left = d => 9 - g.filter(x => x === d).length; document.querySelectorAll('[data-n]').forEach(b => { const n = left(Number(b.dataset.n)); b.disabled = over || n < 1 && play(); b.querySelector('small').textContent = play() ? n > 0 ? n : '' : ''; });
      const [r, c] = [(at / 9 | 0) + 1, at % 9 + 1]; $('spot').textContent = `${r}행 ${c}열 ${g[at] || '빈칸'}${fixed(at) && g[at] ? ' 문제' : ''}`;
    }

    // ---- 글과 단추 ----
    function say() {
      const m = s.mode, steps = walk?.steps, end = play() && s.done; for (const x of document.querySelectorAll('[data-on]')) x.hidden = !x.dataset.on.split(' ').includes(m === 'mine' && walk ? 'walk' : m); mark(s);
      $('say').textContent = m === 'print' ? '첫 장 미리보기' : busy ? '문제를 만들고 있어요' : tell || (m === 'mine' ? walk ? walk.at ? steps[walk.at - 1].text : walk.done ? `${steps.length}단계로 풀려요. ‘다음’을 눌러 보세요.` : steps.length ? `${steps.length}단계까지 말로 풀 수 있어요. ‘다음’을 눌러 보세요.` : '아주 어려운 문제예요. ‘답 보기’를 누르세요.' : '가지고 있는 문제의 숫자를 넣으세요' : end ? `다 풀었어요! ${clock(s.time)}` : `${NAME[s.level]} ${clock(s.time)}`); $('say').classList.toggle('is-big', end && !tell); $('say').classList.toggle('is-long', $('say').textContent.length > 34);
      $('undo').disabled = !past.length || end; $('pen').setAttribute('aria-pressed', pen); $('tip').querySelector('[data-t]').textContent = hint?.cut ? '다음 힌트' : '힌트'; $('tip').disabled = $('erase').disabled = end || busy; if (walk) { $('prev').disabled = !walk.at; $('next').disabled = $('all').disabled = walk.at >= steps.length + (walk.done ? 0 : 1); } $('solve').disabled = m === 'mine' && s.mine.every(d => !d);
      $('new').classList.toggle('ds-button--primary', end); $('new').classList.toggle('ds-button--secondary', !end); const r = s.rec[s.level]; $('rec').textContent = r ? `가장 빠른 기록 ${clock(r)}` : ''; $('o-pages').textContent = s.pages; $('sum').textContent = `문제 ${s.pages * s.per}개${s.answers === 'on' ? `, 답 ${Math.ceil(s.pages * s.per / 12)}장` : ''}`;
    }
    const all = () => { paint(); say(); if (s.mode === 'print') show(); }, save = () => disk.save(s);

    // ---- 풀기 ----
    async function fresh() { busy = true; maker.stop(); hint = null; tell = ''; past = []; cuts = []; say(); const q = await maker.ask({ n: 1, level: s.level }); busy = false; Object.assign(s, { puzzle: q.puzzle, answer: q.answer, grid: [...q.puzzle], memo: zero(), time: 0, done: false }); at = CELLS.find(i => !s.grid[i] && i > 35) ?? 40; save(); all(); }
    const step = () => { past.push(play() ? { g: [...s.grid], m: [...s.memo] } : { g: [...s.mine] }); if (past.length > 300) past.shift(); }, clear = () => { hint = null; tell = ''; };
    function put(d, memo = pen) {
      if (busy || walk || play() && (s.done || !s.puzzle)) return; const g = now(); if (fixed(at)) { clear(); tell = '문제에 적힌 숫자는 바꿀 수 없어요'; return all(); } clear();
      if (memo && play() && d) { if (g[at]) return all(); step(); s.memo[at] ^= bit(d); save(); return all(); } if (!d && !g[at] && !(play() && s.memo[at])) return all(); step(); g[at] = g[at] === d ? 0 : d; if (play()) { s.memo[at] = 0; if (g[at]) for (const j of PEERS[at]) s.memo[j] &= ~bit(d); if (g.every((x, i) => x === s.answer[i])) finish(); } save(); all();
    }
    function finish() { s.done = true; const r = s.rec[s.level], best = !r || s.time < r; if (best && s.time) s.rec[s.level] = s.time; if (best && r) note('가장 빠른 기록이에요'); }
    function help() {
      if (s.done || busy) return; const wrong = CELLS.filter(i => s.grid[i] && s.grid[i] !== s.answer[i]); if (wrong.length) { hint = { cells: wrong }; tell = wrong.length > 1 ? `틀린 숫자가 ${wrong.length}개 있어요. 표시한 칸을 먼저 고치세요.` : '틀린 숫자가 있어요. 표시한 칸을 먼저 고치세요.'; return all(); }
      const c = S.open(s.grid, cuts), h = S.next(s.grid, c); if (!h) { const i = CELLS.find(j => !s.grid[j]); hint = { cells: [], put: [i, s.answer[i]] }; tell = `이 칸은 ${s.answer[i]}이에요.`; } else { hint = h; tell = h.text; if (h.cut) { cuts.push(...h.cut); for (const [i, m] of h.cut) s.memo[i] &= ~m; save(); } else at = h.put[0]; } all();
    }

    // ---- 내 문제 풀이 ----
    function solve() { const g = s.mine, bad = S.clash(g), n = g.filter(Boolean).length, a = bad.length ? [] : S.solve(g, 2); clear(); if (bad.length) { hint = { cells: bad }; tell = '한 줄에 같은 숫자가 두 번 있어요. 표시한 칸을 확인하세요.'; } else if (!a.length) tell = '답이 없는 문제예요. 숫자를 잘못 넣지 않았는지 확인하세요.'; else if (a.length > 1) tell = n < 17 ? `숫자가 ${n}개뿐이라 답이 여러 개예요. 빠진 숫자가 없는지 확인하세요.` : '답이 여러 개인 문제예요. 빠진 숫자가 없는지 확인하세요.'; else { const w = S.walk(g, true); walk = { steps: w.steps, done: w.done, answer: a[0], at: 0, view: [...g] }; past = []; } all(); }
    function go(k) { const n = walk.steps.length + (walk.done ? 0 : 1); walk.at = Math.max(0, Math.min(n, k)); walk.view = [...s.mine]; clear(); for (const x of walk.steps.slice(0, walk.at)) if (x.put) walk.view[x.put[0]] = x.put[1]; if (walk.at > walk.steps.length) { walk.view = [...walk.answer]; tell = '여기부터는 숫자를 넣어 보고 맞는지 확인해야 풀려요. 그래서 답을 바로 보여 드려요.'; } else if (walk.at === n && walk.done) tell = `다 풀었어요. ${walk.steps.length}단계예요.`; else if (walk.at) hint = walk.steps[walk.at - 1]; all(); }
    const quit = () => { walk = null; clear(); all(); };

    // ---- 인쇄 ----
    let wish = ''; async function show() { const key = [s.level, s.per].join(); if (wish !== key) { wish = key; sheet = []; } const n = s.per; while (sheet.length < n && wish === key && s.mode === 'print') { const q = await maker.ask({ n: 1, level: s.level }); if (wish !== key) return; sheet.push(q); } if (s.mode === 'print' && wish === key) $('leaf').replaceChildren(root.SudokuPrint.svg(root.SudokuPrint.pages(sheet.slice(0, n), { name: NAME[s.level], per: s.per, answers: false })[0])); }
    async function pdf() { const b = $('pdf'), t = b.querySelector('[data-t]'), was = t.textContent; if (busy) return; busy = true; b.disabled = true; try { const n = s.pages * s.per; await show(); while (sheet.length < n) { t.textContent = `만드는 중 ${sheet.length}/${n}`; sheet.push(await maker.ask({ n: 1, level: s.level })); } t.textContent = '저장하는 중'; const title = `스도쿠 ${NAME[s.level]} ${n}문제`, blob = await root.SudokuPrint.pdf(root.SudokuPrint.pages(sheet.slice(0, n), { name: NAME[s.level], per: s.per, answers: s.answers === 'on' }), title); root.SudokuUI.last = blob; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = title + '.pdf'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); sheet = sheet.slice(n); note(`${n}문제를 저장했어요. 다시 누르면 새 문제로 만들어요`); } catch (e) { console.error(e); note('저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요'); } busy = false; b.disabled = false; t.textContent = was; all(); }

    // ---- 누르기와 글자판 ----
    host.addEventListener('pointerdown', e => { const r = host.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 9), y = Math.floor((e.clientY - r.top) / r.height * 9); if (x < 0 || y < 0 || x > 8 || y > 8) return; at = y * 9 + x; if (hint) clear(); all(); });
    host.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key], n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1]; if (d) { e.preventDefault(); const c = at % 9; if (d === -1 && !c || d === 1 && c === 8 || at + d < 0 || at + d > 80) return; at += d; if (hint) clear(); return all(); } if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); return back(); } if (e.ctrlKey || e.metaKey || e.altKey) return; if (n) { e.preventDefault(); put(Number(n), e.shiftKey ? !pen : pen); } else if (['Backspace', 'Delete', '0', ' '].includes(e.key)) { e.preventDefault(); put(0); } else if (/^[nm]$/i.test(e.key)) { pen = !pen; say(); } });
    const back = () => { const p = past.pop(); if (!p) return; clear(); if (play()) { s.grid = p.g; s.memo = p.m; } else s.mine = p.g; save(); all(); }, on = (id, fn) => $(id).addEventListener('click', fn);
    document.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => put(Number(b.dataset.n)))); on('erase', () => put(0)); on('undo', back); on('pen', () => { pen = !pen; say(); }); on('tip', help); on('new', () => again('새 문제를 만들었어요')); on('fill', () => { if (busy || s.done || !s.puzzle) return; step(); clear(); const c = S.open(s.grid, cuts); s.memo = c.map((m, i) => s.grid[i] ? 0 : m); save(); all(); });
    on('solve', solve); on('wipe', () => { step(); clear(); s.mine = zero(); save(); all(); }); on('prev', () => go(walk.at - 1)); on('next', () => go(walk.at + 1)); on('all', () => go(Infinity)); on('edit', quit); on('pdf', pdf); on('less', () => { s.pages = Math.max(1, s.pages - 1); save(); say(); }); on('more', () => { s.pages = Math.min(20, s.pages + 1); save(); say(); });
    const started = () => !!s.puzzle && !s.done && (s.memo.some(Boolean) || s.grid.some((d, i) => d !== s.puzzle[i]));
    // 푸는 중에 새 문제로 바꾸면 되돌릴 수 있게 한다
    async function again(t) { const was = JSON.stringify(s), had = started(); await fresh(); if (had) note(t, () => { s = read(JSON.parse(was)); past = []; cuts = []; clear(); save(); all(); }); }
    const mark = root.Game.choices((k, v) => { const x = ['per'].includes(k) ? Number(v) : v; if (s[k] === x) return; const was = s.level; s[k] = x; clear(); past = []; if (k === 'mode') { walk = null; pen = false; if (play() && !s.puzzle) return fresh(); } if (k === 'level' && play()) { s.level = was; const keep = JSON.stringify(s), had = started(); s.level = v; return fresh().then(() => { if (had) note('새 문제를 만들었어요', () => { s = read(JSON.parse(keep)); cuts = []; clear(); save(); all(); }); }); } save(); all(); });
    // 보고 있을 때만 시간을 잰다
    setInterval(() => { const t = Date.now(), d = t - tick; tick = t; if (play() && s.puzzle && !s.done && !busy && !document.hidden && d < 3000) { s.time += d; if (!tell) $('say').textContent = `${NAME[s.level]} ${clock(s.time)}`; } }, 1000); tick = Date.now(); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { tick = Date.now(); if (document.hidden) save(); });
    all(); if (play() && !s.puzzle) fresh(); Object.assign(root.SudokuUI, { now: { get s() { return s; }, get walk() { return walk; }, set: v => { s = read(v); walk = null; past = []; cuts = []; clear(); all(); }, at: i => { at = i; all(); }, put, busy: () => busy } });
  }
})(typeof self !== 'undefined' ? self : globalThis);
