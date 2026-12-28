// 사다리타기. 누가 어디로 갈지를 먼저 고르게 뽑고, 그 결과가 나오는 가로줄을 긋는다. 그래서 어느 자리에 서도 확률이 같다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw, MAX = 30;
  const range = n => Array.from({ length: n }, (_, i) => i), rowsOf = n => Math.max(12, n + 8);
  // 한 층의 가로줄은 숫자 하나로 적는다. s번째 자리의 1은 s번과 s+1번 세로줄을 잇는 줄. 이웃한 줄이 같은 층에 없게 한 층 걸러 놓는다
  const slots = (n, r) => range(n - 1).filter(s => (s + r) % 2 === 0);
  const swap = (a, bits) => { for (let s = 0; s < a.length - 1; s++) if (bits >> s & 1) [a[s], a[s + 1]] = [a[s + 1], a[s]]; return a; };
  // want[자리] = 사람. 남은 층으로 want를 만들 수 있는 동안은 아무렇게나 긋고, 빠듯해지면 자리를 맞춰 가며 긋는다
  function build(want) {
    const n = want.length, rows = rowsOf(n), last = rows - 2, any = r => slots(n, r).reduce((v, s) => D.pick(5) < 3 ? v | 1 << s : v, 0);
    for (let tries = 0; ; tries++) {
      const levels = [], end = [any(last), any(last + 1)], rank = [], now = range(n); end.reduceRight(swap, [...want]).forEach((who, i) => { rank[who] = i; });
      const fix = (a, r) => slots(n, r).reduce((v, s) => rank[a[s]] > rank[a[s + 1]] ? v | 1 << s : v, 0);
      const need = (a, r) => { let k = 0; for (; a.some((who, i) => rank[who] !== i); k++) swap(a, fix(a, r + k)); return k; };
      for (let r = 0; r < last; r++) { const bits = any(r); levels[r] = need(swap([...now], bits), r + 1) < last - r ? bits : fix(now, r); swap(now, levels[r]); }
      levels.push(...end);
      // 세로줄 사이마다 가로줄이 둘은 있고, 텅 빈 곳이 길지 않아야 사다리답다. 결과(want)는 그대로이고 모양만 다시 그린다
      let empty = 0; const bare = levels.some(v => (empty = v ? 0 : empty + 1) > (n < 4 ? 4 : 2));
      if (tries > 200 || !bare && range(n - 1).every(s => levels.filter(v => v >> s & 1).length > 1)) return levels;
    }
  }
  const make = n => build(D.shuffle(range(n)));
  // 가로줄을 실제로 따라가서 to[사람] = 도착한 자리
  const follow = (levels, n) => { const to = []; levels.reduce(swap, range(n)).forEach((who, i) => { to[who] = i; }); return to; };
  // 층마다 줄 높이를 조금씩 어긋나게 해서 손으로 그은 것처럼 보인다. 순서는 바뀌지 않는다
  const height = (r, s, rows) => .03 + .94 * (r + .5 + ((r * 31 + s * 17) % 7 - 3) / 10) / rows;
  // 사람이 지나가는 점들. x는 세로줄 번호, y는 0(위)에서 1(아래)
  function route(levels, who) {
    const out = [[who, 0]]; let c = who;
    levels.forEach((v, r) => { const s = v >> c & 1 ? c : c && v >> c - 1 & 1 ? c - 1 : -1; if (s < 0) return; const y = height(r, s, levels.length); out.push([c, y]); c = s === c ? c + 1 : c - 1; out.push([c, y]); });
    return [...out, [c, 1]];
  }
  // 아래에 놓을 결과. k는 당첨 인원이나 팀 수
  const ends = (mode, n, k) => range(n).map(i => mode === 'order' ? `${i + 1}번` : mode === 'team' ? `${i % k + 1}팀` : i < k ? '당첨' : '꽝');
  // 결과가 같은 사람끼리 묶는다: [[결과, [이름, ...]], ...]
  function groups(names, results, to) { const m = new Map(results.map(r => [r, []])); names.forEach((name, i) => m.get(results[to[i]]).push(name)); return [...m]; }
  // 링크로 받은 내용은 남이 보낸 것이라 모양이 맞을 때만 쓴다
  function read(o) {
    const text = (a, n) => Array.isArray(a) && a.length === n && a.every(s => typeof s === 'string' && s.length <= 60), n = o?.n?.length;
    if (!(n >= 2 && n <= MAX && text(o.n, n) && text(o.e, n) && Array.isArray(o.l) && o.l.length === rowsOf(n))) return null;
    return o.l.every((v, r) => Number.isInteger(v) && v >= 0 && v === slots(n, r).reduce((b, s) => b | v & 1 << s, 0)) ? { names: o.n, ends: o.e, levels: o.l } : null;
  }
  const api = { MAX, build, make, follow, route, height, ends, groups, read };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), P = root.Party, SAMPLE = ['지민', '서준', '하은', '도윤'], KEY = 'ladder', NS = 'http://www.w3.org/2000/svg';
    let names = [...SAMPLE], results = [], levels = null, to = [], open = new Set(), running = 0, given = false, turn = 0;
    const mode = () => $('mode').value, called = () => names.map((s, i) => s || `이름${i + 1}`), told = () => results.map(s => s || '빈칸');
    const svg = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
    const tint = i => D.color(i, names.length);

    // 단추로 세는 값(인원, 당첨 수)과 숨긴 칸을 맞춘다
    const put = (id, v, min, max) => { const e = $(id); e.dataset.min = min; e.dataset.max = max; e.value = Math.max(min, Math.min(max, v)); $('o-' + id).textContent = e.value; return Number(e.value); };
    function settle() {
      const n = put('people', names.length, 2, MAX), m = mode(), k = m === 'team' ? put('teams', Number($('teams').value), 2, Math.min(n, 10)) : put('wins', Number($('wins').value), 1, n - 1);
      $('box-wins').hidden = m !== 'win'; $('box-teams').hidden = m !== 'team'; $('box-own').hidden = m !== 'own';
      results = m === 'own' ? range(n).map(i => results[i] ?? '') : ends(m, n, k);
    }
    const store = () => { if (!given) D.keep(KEY, { names, mode: mode(), wins: Number($('wins').value), teams: Number($('teams').value), ends: mode() === 'own' ? results : [] }); };

    // 위아래 칸. 고치는 중에는 글자 칸, 사다리가 나온 뒤에는 이름 단추와 결과 칸
    function cells() {
      const n = names.length, long = Math.max(...[...called(), ...told()].map(s => [...s].length)); $('ladder').style.setProperty('--n', n); $('ladder').style.setProperty('--w', Math.min(120, Math.max(64, long * 16 + 18)) + 'px'); $('board').classList.toggle('is-on', !!levels);
      const box = (list, i, label, hint, change) => { const e = document.createElement('input'); e.className = 'ds-input'; e.value = list[i]; e.maxLength = 30; e.autocomplete = 'off'; e.placeholder = hint; e.setAttribute('aria-label', label); e.addEventListener('focus', () => e.select()); e.addEventListener('input', ev => { ev.stopPropagation(); list[i] = e.value.trim(); change(); }); e.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); (e.nextElementSibling || $('start')).focus(); } }); return e; };
      if (!levels) {
        $('tops').replaceChildren(...names.map((_, i) => box(names, i, `${i + 1}번째 이름`, `이름${i + 1}`, () => { $('names').value = names.join('\n'); store(); })));
        $('ends').replaceChildren(...results.map((_, i) => box(results, i, `${i + 1}번째 결과`, '결과', () => { if (mode() !== 'own') { $('mode').value = 'own'; mark(); $('box-own').hidden = false; $('box-wins').hidden = $('box-teams').hidden = true; } $('own').value = results.join('\n'); store(); })));
        return;
      }
      $('tops').replaceChildren(...called().map((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'who'; b.textContent = s; b.style.setProperty('--c', tint(i)); b.addEventListener('click', () => go([i])); return b; }));
      $('ends').replaceChildren(...told().map(s => { const e = document.createElement('span'); e.className = 'end'; e.textContent = s; return e; }));
      open.forEach(done);
    }
    const mark = () => document.querySelectorAll('[data-seg=mode] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === mode()));
    const size = () => { const e = $('lines'); return [e.clientWidth, e.clientHeight, e.clientWidth / names.length]; };
    const path = (pts, w, h) => 'M' + pts.map(([x, y]) => `${((x + .5) * w).toFixed(1)} ${(y * h).toFixed(1)}`).join('L');
    // 가로줄은 모든 사람의 길에 들어 있어서 따로 그린다
    const base = (w, h) => { let d = range(names.length).map(i => `M${(i + .5) * w} 0V${h}`).join(''); levels?.forEach((v, r) => { for (let s = 0; s < names.length - 1; s++) if (v >> s & 1) d += `M${(s + .5) * w} ${height(r, s, levels.length) * h}h${w}`; }); return d; };
    function lines() {
      const [w, h, one] = size(), e = $('lines'); if (!w) return; e.setAttribute('viewBox', `0 0 ${w} ${h}`);
      e.replaceChildren(svg('path', { d: base(one, h), class: 'rail' }), ...[...open].map(i => svg('path', { d: path(route(levels, i), one, h), class: 'trail', stroke: tint(i) })));
    }
    const done = i => { $('tops').children[i].classList.add('is-done'); const e = $('ends').children[to[i]]; e.classList.add('is-done'); e.style.setProperty('--c', tint(i)); };

    // 고른 사람들이 한꺼번에 내려간다
    function go(list) {
      list = list.filter(i => !open.has(i)); if (!list.length || running) return;
      const [, h, one] = size(), mine = ++turn, box = $('ladder'), time = D.still() ? 0 : list.length > 1 ? 2600 : 2200;
      const runs = list.map(i => { open.add(i); const p = svg('path', { d: path(route(levels, i), one, h), class: 'trail', stroke: tint(i) }), dot = svg('g', { class: 'dot-go' }), big = one > 40, r = big ? 15 : 8; dot.append(svg('circle', { r, fill: tint(i) })); if (big) { const t = svg('text', { 'text-anchor': 'middle', dy: '.36em' }); t.textContent = [...called()[i]][0]; dot.append(t); } $('lines').append(p, dot); const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len; let far = 0; const pts = route(levels, i), turns = pts.slice(1, -1).map(([x, y], k) => { far += Math.hypot((x - pts[k][0]) * one, (y - pts[k][1]) * h); return far; }); return { i, p, dot, len, turns, k: 0 }; });
      running = list.length; after(); let from = 0;
      const step = now => {
        if (mine !== turn) return; from ||= now; const t = time ? Math.min(1, (now - from) / time) : 1;
        for (const r of runs) { const at = r.p.getPointAtLength(r.len * t); while (r.k < r.turns.length && r.turns[r.k] <= r.len * t) { if (r === runs[0] && time) P.sound.step(r.k); r.k++; } r.p.style.strokeDashoffset = r.len * (1 - t); r.dot.setAttribute('transform', `translate(${at.x} ${at.y})`); if (runs.length === 1 && box.scrollWidth > box.clientWidth) box.scrollLeft = at.x - box.clientWidth / 2; }
        if (t < 1) return requestAnimationFrame(step);
        running = 0; runs.forEach(r => { r.dot.remove(); r.p.removeAttribute('style'); done(r.i); }); after(runs.length === 1 ? runs[0].i : -1); cheer(runs.map(r => told()[to[r.i]]));
      };
      requestAnimationFrame(step);
    }
    // 당첨이 나왔거나 모두 나왔으면 크게, 꽝이면 짧게
    const cheer = got => { const hit = mode() === 'win' || given ? got.includes('당첨') : false, all = open.size === names.length; if (hit || all && got.length > 1) { P.sound.win(); P.confetti($('board')); } else if (got.includes('꽝')) P.sound.bad(); else P.sound.good(); };
    // 아래쪽 안내와 단추
    function after(just = -1) {
      const all = levels && open.size === names.length && !running, one = just >= 0 && !all; $('acts').hidden = !levels; $('all').hidden = all; $('all').disabled = !!running; $('image').hidden = $('copy').hidden = !all; $('list').hidden = !all;
      $('say').textContent = !levels ? '' : all ? '' : one ? `${called()[just]} → ${told()[to[just]]}` : running ? '내려가는 중' : given ? '받은 사다리예요. 이름을 누르면 결과가 나와요.' : '이름을 누르면 한 명씩 내려가요.'; $('say').classList.toggle('is-big', one);
      $('edit').querySelector('[data-t]').textContent = given ? '새 사다리' : '고치기'; $('again').hidden = given; $('settings').hidden = given; $('board').parentNode.classList.toggle('is-given', given);
      if (all) $('list').replaceChildren(...groups(called(), told(), to).map(([k, who]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = who.join(', '); if (k === '당첨') d.className = 'is-win'; d.append(a, b); return d; }));
    }
    function show() { cells(); lines(); after(); }
    function play(bits) { turn++; running = 0; levels = bits; to = follow(levels, names.length); open = new Set(); show(); }
    function edit() { turn++; running = 0; levels = null; open = new Set(); if (given) { given = false; D.forget(); load(); } settle(); show(); }

    function load() {
      const s = D.kept(KEY), ok = Array.isArray(s?.names) && s.names.length >= 2 && s.names.length <= MAX && s.names.every(v => typeof v === 'string');
      names = ok ? s.names : [...SAMPLE]; if (ok && ['win', 'order', 'team', 'own'].includes(s.mode)) { $('mode').value = s.mode; $('wins').value = Number(s.wins) || 1; $('teams').value = Number(s.teams) || 2; results = Array.isArray(s.ends) ? s.ends.map(String) : []; } else { $('mode').value = 'win'; $('wins').value = 1; $('teams').value = 2; results = []; }
      mark(); $('names').value = names.join('\n'); $('own').value = results.join('\n');
    }
    // 결과를 담은 그림. 화면 크기와 상관없이 같은 모양으로 그린다
    async function picture() {
      const who = called(), res = told(), n = who.length, list = groups(who, res, to), H = Math.max(520, levels.length * 24), c = document.createElement('canvas'), x = c.getContext('2d');
      await D.ready(who.join('') + res.join('') + '사다리타기결과tool.pangpang.me도구팡'); x.font = D.font(26);
      const long = Math.max(...[...who, ...res].map(s => x.measureText(s).width)), one = Math.max(104, Math.min(240, 960 / n), Math.min(180, long + 34)), W = Math.round(Math.max(1080, one * n + 120)), left = (W - one * n) / 2; x.font = D.font(34);
      const rows = []; for (const [k, a] of list) { let line = ''; const label = D.fit(x, k, 220), wide = W - 120 - 260; for (const name of a.length ? a : ['없음']) { const next = line ? line + ', ' + name : name; if (line && x.measureText(next).width > wide) { rows.push([rows.at(-1)?.key === k ? '' : label, line]); rows.at(-1).key = k; line = name; } else line = next; } rows.push([rows.at(-1)?.key === k ? '' : label, line]); rows.at(-1).key = k; }
      const top = 150, below = top + 64 + H + 64; c.width = W; c.height = below + 60 + rows.length * 56 + 80; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'middle';
      const text = (s, px, py, font, fill, align = 'center') => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.fillText(s, px, py); }, chip = (s, i, y, fill) => { x.fillStyle = fill; x.beginPath(); x[x.roundRect ? 'roundRect' : 'rect'](left + i * one + 5, y, one - 10, 56, 10); x.fill(); x.font = D.font(26); text(D.fit(x, s, one - 22), left + (i + .5) * one, y + 29, D.font(26), '#fff'); };
      text('사다리타기 결과', W / 2, 76, D.font(46), '#1c2742'); x.save(); x.translate(left, top + 64); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#cfd6e4'; x.lineWidth = 5; x.stroke(new Path2D(base(one, H))); x.lineWidth = 7; who.forEach((_, i) => { x.strokeStyle = tint(i); x.stroke(new Path2D(path(route(levels, i), one, H))); }); x.restore();
      who.forEach((s, i) => { chip(s, i, top, tint(i)); chip(res[to[i]], to[i], top + 64 + H + 8, tint(i)); });
      rows.forEach(([k, v], i) => { const y = below + 60 + i * 56 + 20; text(k, 60, y, D.font(34), '#1c2742', 'left'); text(v, 320, y, D.font(34, 400), '#171717', 'left'); });
      text('도구팡 tool.pangpang.me', W - 60, c.height - 36, D.font(22, 400), '#737373', 'right'); return c;
    }

    // 단추와 칸
    const form = document.querySelector('form'), change = () => { store(); levels ? edit() : show(); };
    form.addEventListener('input', e => {
      const id = e.target.id;
      if (id === 'people') { const n = Number(e.target.value); while (names.length < n) names.push(''); names.length = n; $('names').value = names.join('\n'); }
      else if (id === 'names') { names = D.names(e.target.value, MAX); while (names.length < 2) names.push(''); }
      else if (id === 'own') { const a = D.names(e.target.value, MAX); results = range(names.length).map(i => a[i] ?? ''); }
      else if (id === 'mode' && mode() === 'own') $('own').value = results.join('\n');
      settle(); change();
    });
    $('names').addEventListener('focus', () => { if (names.join() === SAMPLE.join()) $('names').select(); });
    $('names').addEventListener('blur', () => { if (D.names($('names').value, MAX).length < 2) $('names').value = names.join('\n'); });
    const deal = () => { play(make(names.length)); $('tops').firstChild.focus({ preventScroll: true }); };
    $('start').addEventListener('click', deal); $('again').addEventListener('click', deal); $('edit').addEventListener('click', edit); $('all').addEventListener('click', () => go(range(names.length)));
    $('copy').addEventListener('click', e => D.copy(e.currentTarget, '사다리타기 결과\n' + groups(called(), told(), to).map(([k, a]) => `${k}: ${a.join(', ') || '없음'}`).join('\n')));
    $('link').addEventListener('click', e => D.link(e.currentTarget, '사다리타기', { n: called(), e: told(), l: levels }));
    $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), '사다리타기 결과.png'); });
    new ResizeObserver(() => { if (!running) lines(); }).observe($('lines'));
    D.setup(); P.button(); load(); const got = read(D.given());
    if (got) { given = true; names = got.names; results = got.ends; play(got.levels); } else { settle(); show(); }
  };
  root.Ladder = api;
})(globalThis);
