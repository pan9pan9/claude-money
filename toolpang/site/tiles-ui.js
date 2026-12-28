// 2048 화면. 규칙과 추천은 tiles.js, 함께 쓰는 것은 game.js와 party.js, 모양은 tools/tiles.css
(root => {
  const M = typeof module !== 'undefined' ? require('./tiles.js') : root.Tiles, SIZES = [3, 4, 5, 6], WAY = ['왼쪽으로', '위로', '오른쪽으로', '아래로'], whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  // 저장해 둔 것. 크기마다 하던 판과 최고 점수를 따로 둔다
  function read(o) {
    const s = { v: 1, n: 4, best: {}, top: {}, games: {} }; if (!o || o.v !== 1) return s; if (SIZES.includes(o.n)) s.n = o.n;
    for (const n of SIZES) { if (whole(o.best?.[n], 1e9)) s.best[n] = o.best[n]; if (whole(o.top?.[n], 40)) s.top[n] = o.top[n]; const g = o.games?.[n], ok = b => Array.isArray(b) && b.length === n * n && b.every(v => whole(v, 40)); if (g && ok(g.b) && g.b.some(Boolean) && whole(g.score, 1e9)) s.games[n] = { b: [...g.b], score: g.score, past: Array.isArray(g.past) ? g.past.filter(p => Array.isArray(p) && ok(p[0]) && whole(p[1], 1e9)).slice(-30).map(p => [[...p[0]], p[1]]) : [] }; } return s;
  }
  if (typeof module !== 'undefined') { module.exports = { read }; return; }
  function start() {
    const { $, note } = root.Game, sound = root.Party.sound, disk = root.Game.store('toolpang-2048', read), brain = root.Game.helper('/tiles.js', d => ({ d: M.think(d.b, d.n, { time: 60 }) })), host = $('board'), tiles = $('tiles'), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches; let s = disk.load(), g, nodes = [], busy = null, next = -1, hint = -1, auto = false, ended = false; const keep = () => disk.save(s);
    const fresh = () => ({ b: M.start(s.n), score: 0, past: [] }), spot = (e, p) => { e.style.setProperty('--x', p % s.n); e.style.setProperty('--y', p / s.n | 0); };
    function tile(p, v, cls = '') { const e = document.createElement('div'), f = document.createElement('b'); e.className = `mg-tile ${cls}`; f.className = `is-${Math.min(v, 12)}`; f.textContent = 2 ** v; f.dataset.len = String(2 ** v).length; e.append(f); spot(e, p); return e; }
    function paint(born = -1, joined = []) { nodes = g.b.map((v, p) => v ? tile(p, v, p === born ? 'is-born' : joined.includes(p) ? 'is-joined' : '') : null); tiles.replaceChildren(...nodes.filter(Boolean)); }
    function lay() { host.style.setProperty('--n', s.n); $('cells').replaceChildren(...Array.from({ length: s.n * s.n }, () => document.createElement('i'))); }
    function settle() { if (!busy) return; clearTimeout(busy.t); const f = busy.f; busy = null; f(); }
    function go(d) {
      if (ended) return; if (busy) { next = d; return; } const m = M.move(g.b, s.n, d); if (!m) return; const was = Math.max(...g.b); g.past.push([g.b, g.score]); if (g.past.length > 30) g.past.shift(); g.b = m.b; g.score += m.gain; const born = M.drop(g.b), joined = m.go.filter(x => x[2]).map(x => x[1]), high = Math.max(...m.b); hint = -1; s.best[s.n] = Math.max(s.best[s.n] || 0, g.score); s.top[s.n] = Math.max(s.top[s.n] || 0, high); keep();
      for (const [p, q] of m.go) if (nodes[p]) spot(nodes[p], q); if (joined.length) sound.step(Math.max(...joined.map(p => m.b[p])) + (joined.length > 1 ? 2 : 0)); else sound.hit(.12, 700); if (m.gain) plus(m.gain); say();
      const f = () => { paint(born, joined); if (high > was && high >= 11) { sound.win(); root.Party.confetti(document.querySelector('.game-main')); if (high === 11) note('2048을 만들었어요! 계속 더 키울 수 있어요'); } if (M.over(g.b, s.n)) { ended = true; stop(); say(); sound.lose(); return; } if (next >= 0) { const k = next; next = -1; go(k); } else if (auto) help(); }; busy = { f, t: 0 }; if (still()) settle(); else busy.t = setTimeout(settle, auto ? 90 : 105);
    }
    function plus(n) { if (still()) return; const e = document.createElement('i'); e.className = 'mg-plus'; e.textContent = '+' + n.toLocaleString('ko-KR'); $('score').parentNode.append(e); e.addEventListener('animationend', () => e.remove()); }
    async function help() { if (ended) return; const at = g.b, { d } = await brain.ask({ b: [...g.b], n: s.n, time: auto ? 60 : 200 }); if (at !== g.b || d < 0) return; if (auto) return go(d); hint = d; say(); }
    const stop = () => { auto = false; brain.stop(); next = -1; }, show = () => { ended = M.over(g.b, s.n); lay(); paint(); say(); };
    function change(n) { if (n === s.n) return; stop(); if (busy) settle(); s.n = n; g = s.games[n] ||= fresh(); hint = -1; keep(); show(); }
    function say() {
      const high = Math.max(...g.b); $('score').textContent = g.score.toLocaleString('ko-KR'); $('best').textContent = (s.best[s.n] || 0).toLocaleString('ko-KR'); $('say').textContent = ended ? `더 밀 곳이 없어요. ${(2 ** high).toLocaleString('ko-KR')}까지 만들었어요` : auto ? '대신 밀고 있어요' : hint >= 0 ? `${WAY[hint]} 밀어 보세요` : g.score ? '' : root.matchMedia('(pointer:coarse)').matches ? '판을 밀면 같은 수끼리 합쳐져요' : '화살표를 누르면 같은 수끼리 합쳐져요';
      $('undo').disabled = !g.past.length; $('tip').disabled = ended || auto; $('auto').disabled = ended; $('auto').setAttribute('aria-pressed', auto); $('auto').querySelector('[data-t]').textContent = auto ? '멈추기' : '대신 해 보기'; $('again').classList.toggle('ds-button--primary', ended); $('again').classList.toggle('ds-button--secondary', !ended); $('aim').hidden = hint < 0 || ended; $('aim').dataset.d = hint; $('rec').textContent = s.top[s.n] ? `지금까지 가장 큰 수 ${(2 ** s.top[s.n]).toLocaleString('ko-KR')}` : ''; mark({ n: s.n }); $('spot').textContent = `점수 ${g.score}, 가장 큰 수 ${2 ** high}`;
    }
    const mark = root.Game.choices((k, v) => change(Number(v))), on = (id, f) => $(id).addEventListener('click', f), begin = () => { stop(); if (busy) settle(); g = s.games[s.n] = fresh(); hint = -1; keep(); show(); };
    on('again', () => { const was = g, had = g.score && !ended; begin(); if (had) note('새 판을 시작했어요', () => { stop(); if (busy) settle(); g = s.games[s.n] = was; keep(); show(); }); }); on('undo', () => { stop(); if (busy) settle(); const p = g.past.pop(); if (!p) return; [g.b, g.score] = p; hint = -1; keep(); show(); }); on('tip', help); on('auto', () => { if (auto) { stop(); return say(); } if (busy) settle(); auto = true; hint = -1; say(); help(); });
    document.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,dialog,[role=group]')) return; const d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3, ㅁ: 0, ㅈ: 1, ㅇ: 2, ㄴ: 3 }[e.key]; if (d === undefined) return; e.preventDefault(); if (auto) { stop(); say(); } go(d); });
    // 손가락이나 마우스로 민다. 한 번 누른 채로 여러 번 밀어도 된다
    let from = null; host.addEventListener('pointerdown', e => { if (e.button) return; from = [e.clientX, e.clientY]; try { host.setPointerCapture(e.pointerId); } catch (x) { /* 옛 브라우저 */ } }); host.addEventListener('pointermove', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 26) return; from = null; if (auto) { stop(); say(); } go(Math.abs(x) > Math.abs(y) ? x < 0 ? 0 : 2 : y < 0 ? 1 : 3); }); for (const k of ['pointerup', 'pointercancel']) host.addEventListener(k, () => { from = null; });
    root.Party.button(); g = s.games[s.n] ||= fresh(); keep(); show(); root.TilesUI.now = { get g() { return g; }, get s() { return s; }, get ended() { return ended; }, go, settle, set: (b, score = 0) => { stop(); if (busy) settle(); s.n = Math.sqrt(b.length); g = s.games[s.n] = { b, score, past: [] }; show(); } };
  }
  root.TilesUI = { start };
})(typeof self !== 'undefined' ? self : globalThis);
