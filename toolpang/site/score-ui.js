// 악보 PPT 변환기(/score-to-ppt)와 악보 키 변환기(/score-key)의 화면. 키 변환기는 start({ paper: true })로 켜서 16:9 화면 대신 A4 종이에 그린다. 셈은 score.js, 배경은 score-back.js, 부품은 site/score/. 사용자가 만든 '악보 변환기'(2027-01-02)를 도구팡에 맞게 옮겼다
(root => {
  const { Score, Music, Reader, EXAMPLE } = root.ScoreKit, Back = root.ScoreBack, NS = 'http://www.w3.org/2000/svg';
  const $ = i => document.getElementById(i), q = s => document.querySelector(s), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
  const BTN = 'ds-button ds-button--medium ds-button--secondary', clone = o => JSON.parse(JSON.stringify(o)), sync = () => tidy();
  const S = { pages: [], song: null, view: 'eng', pc: null, oct: 0, per: 2, bars: 0, size: 60, chords: true, verse: 0, title: '', credit: '', cur: 0, pick: null, example: false, id: null };
  const set = { back: 'sky', color: '#1c2742', ink: 'auto', dim: 30, pic: null };
  let slides = [], undo = [], ctl = null, look = { white: true, ink: '#ffffff', rgb: [255, 255, 255], soft: '#d6ecff', pick: '#ffe14d', hover: '#ffe98a', shade: 'rgba(0,58,128,.5)' }, backUrl = '', P, colors, paper = false, SZ = { w: 1920, h: 1080, k: 1 };

  /* ── 부품: 쓸 때만 받는다 ── */
  const LIB = { abc: 'abcjs', zip: 'jszip', ppt: 'pptxgen', cfb: 'cfb' }, got = {};
  const lib = n => got[n] ||= new Promise((ok, no) => { const s = el('script', { src: `/score/${LIB[n]}.js`, onload: ok, onerror: () => { delete got[n]; s.remove(); no(new Error('lib')); } }); document.head.append(s); });
  const ready = () => Promise.all([lib('abc'), ...[['PaperMid', '가A'], ['PaperLight', '가A'], ['PaperAcc', '♯♭']].map(([f, t]) => document.fonts.load(`20px ${f}`, t).catch(() => {}))]);
  const systems = () => S.pages.flatMap((p, pi) => p.sys.filter(s => s.on).map(s => ({ p, pi, s })));
  const say = (t, o = {}) => { $('say').hidden = !t; $('say-t').textContent = t || ''; $('say-t').classList.toggle('is-bad', !!o.bad); $('bar').hidden = o.v == null; if (o.v != null) $('bar').firstElementChild.style.width = Math.round(o.v * 100) + '%'; $('stop').hidden = !o.stop; };
  const open = on => q('.mus').classList.toggle('is-on', on);

  /* ── 화면 만들기: 1920×1080 한 장이나 A4 한 쪽(1240×1754)에 줄을 놓는다 ── */
  let AREA = { w: 1700, top: 184, h: 780, gap: 50 };
  function imageItems() {
    const L = systems(); if (!L.length) return [];
    const ext = L.map(({ p, s }) => Score.white(p.I, s, .2).c.width / .2), f = .7 + S.size / 200;
    return L.map(({ p, s }) => { const maxW = Math.max(...L.map((t, j) => t.p === p ? ext[j] : 0)), h = s.bot - s.top, k = paper ? AREA.w / maxW : Math.min(AREA.w / maxW, (AREA.h - AREA.gap * (S.per - 1)) / S.per / h) * Math.min(1, f), key = [s.top, s.bot, k.toFixed(3), look.ink].join(); if (s._k !== key) { s._k = key; s._c = Score.white(p.I, s, k, look.rgb).c; } return { node: s._c, w: s._c.width, h: s._c.height, sys: [{ p, s }] }; });
  }
  const FMT = { vocalfont: 'PaperMid 19', gchordfont: 'PaperMid 13.5', vocalspace: 12, stretchlast: 1, staffsep: 0, sysstaffsep: 0, topspace: 0, botmargin: 0, topmargin: 0 };
  function rows() {
    const g = S.song, out = []; let si = 0; for (const Y of g.sys) { Y.m.forEach((m, mi) => { if (!out.length || (S.bars ? out[out.length - 1].length >= S.bars : mi === 0)) out.push([]); out[out.length - 1].push({ m, si, mi }); }); si++; }
    if (S.bars && out.length > 1 && Music.total(out[0][0].m) < Music.beats(g.meter) && out[0].length === S.bars && out[1]) { const f = out.flat(); out.length = 0; out.push(f.splice(0, S.bars + 1)); while (f.length) out.push(f.splice(0, S.bars)); }
    return out;
  }
  function engraveItems() {
    const g = S.song; Music.sounding(g); const sh = Music.shift(g, S.pc, S.oct), R = rows(), V = S.verse < 0 ? [...Array(Music.verses(g)).keys()] : [S.verse];
    const draw = (r, i, w) => {
      const o = Music.line(g, r, { shift: sh, chords: S.chords, verses: V, meter: i === 0, close: i < R.length - 1 }), host = el('div'); $('lab').append(host); ABCJS.renderAbc(host, o.abc, { add_classes: true, staffwidth: w, paddingleft: 0, paddingright: 0, paddingtop: 0, paddingbottom: 0, foregroundColor: look.ink, lineThickness: .22, format: FMT });
      const raw = host.querySelector('svg'), b = raw.getBBox(), v = raw.cloneNode(true), W = b.width + 6, H = b.height + 6; v.setAttribute('viewBox', `${b.x - 3} ${b.y - 3} ${W} ${H}`); v.removeAttribute('style'); v.querySelectorAll('text').forEach(t => t.setAttribute('font-family', 'PaperMid,PaperAcc,sans-serif')); host.remove(); return { v, W, H, ev: o.ev, abc: o.abc };
    };
    const want = paper ? 1050 - S.size * 4.5 : 900 - S.size * 4.2; let D = R.map((r, i) => draw(r, i, want)); const maxW = Math.max(...D.map(d => d.W)); if (maxW > want + 12) D = R.map((r, i) => draw(r, i, maxW - 6));
    const mW = Math.max(...D.map(d => d.W)), mH = Math.max(...D.map(d => d.H)), k = paper ? AREA.w / mW : Math.min(AREA.w / mW, (AREA.h - AREA.gap * (S.per - 1)) / S.per / mH), src = systems();
    return D.map((d, i) => { d.v.setAttribute('width', d.W * k); d.v.setAttribute('height', d.H * k); const G = [...d.v.querySelectorAll('.abcjs-note,.abcjs-rest')]; if (G.length === d.ev.length) G.forEach((n, j) => { n.dataset.at = [d.ev[j].si, d.ev[j].mi, d.ev[j].ni].join(); }); return { node: d.v, w: d.W * k, h: d.H * k, sys: [...new Set(R[i].map(t => t.si))].map(n => src[n]).filter(Boolean), abc: d.abc, rows: R[i] }; });
  }
  function build() {
    const I = S.view === 'img' ? imageItems() : S.song?.sys.length ? engraveItems() : []; slides = []; if (paper) return leaves(I);
    for (let i = 0; i < I.length; i += S.per) { const g = I.slice(i, i + S.per), H = g.reduce((a, t) => a + t.h, 0) + AREA.gap * (g.length - 1); let y = AREA.top + Math.max(0, (AREA.h - H) / 2); slides.push(g.map(t => { const o = { ...t, x: (1920 - t.w) / 2, y }; y += t.h + AREA.gap; return o; })); }
    S.cur = Math.max(0, Math.min(S.cur, slides.length - 1));
  }
  // 종이에는 들어가는 만큼 줄을 채우고, 남는 자리는 줄 사이를 조금 벌려 쓴다. 줄 사이를 좁혀서 한 쪽이 줄면 좁힌다
  function leaves(I, retry = true) {
    const gap0 = retry ? AREA.gap : 8; slides = []; let g = [], sum = 0; const top = () => slides.length || !(S.title || S.credit) ? 100 : AREA.top, room = () => SZ.h - 110 - top();
    const put = () => { if (!g.length) return; const gap = Math.min(64, g.length > 1 ? (room() - sum) / (g.length - 1) : 0); let y = top(); slides.push(g.map(t => { const o = { ...t, x: (SZ.w - t.w) / 2, y }; y += t.h + gap; return o; })); g = []; sum = 0; };
    for (const t of I) { if (g.length && sum + t.h + gap0 * g.length > room()) put(); g.push(t); sum += t.h; } put(); if (retry && slides.length > 1) { const wide = slides; leaves(I, false); if (slides.length === wide.length) slides = wide; } S.cur = Math.max(0, Math.min(S.cur, slides.length - 1));
  }
  const text = (cls, t, css) => { const e = el('div', { className: cls, textContent: t }); Object.assign(e.style, css); return e; };
  function sheet(items, live, i = 0) {
    const d = el('div', { className: 'mus-sheet' }), head = !paper || !i; if (head) d.append(text('mus-title', S.title, { fontSize: paper ? '46px' : '42px', color: look.soft }));
    for (const t of items || []) { let n = t.node; if (!live) { if (n.tagName === 'CANVAS') { const c = el('canvas', { width: n.width / 4, height: n.height / 4 }); c.getContext('2d').drawImage(n, 0, 0, c.width, c.height); n = c; } else n = n.cloneNode(true); } Object.assign(n.style, { left: t.x + 'px', top: t.y + 'px', width: t.w + 'px', height: t.h + 'px' }); d.append(n); }
    if (S.credit && head) d.append(text('mus-credit', S.credit, { fontSize: '24px', color: look.ink })); if (paper && slides.length > 1) d.append(text('mus-folio', `${i + 1} / ${slides.length}`, { fontSize: '22px', color: look.ink })); return d;
  }
  const fit = b => { const s = b.firstElementChild; if (s) s.style.transform = `scale(${b.clientWidth / SZ.w})`; };
  function paint() {
    const st = $('stage'); st.replaceChildren(sheet(slides[S.cur], true, S.cur)); fit(st); $('count').textContent = `${slides.length ? S.cur + 1 : 0} / ${slides.length}`; $('prev').disabled = S.cur <= 0; $('next').disabled = S.cur >= slides.length - 1; if (paper) $('prev').hidden = $('next').hidden = $('count').hidden = slides.length < 2;
    const sp = $('strip'), L = sp.scrollLeft, had = sp.contains(document.activeElement); sp.hidden = slides.length < 2;
    sp.replaceChildren(...slides.map((t, i) => { const b = el('button', { type: 'button', className: 'mus-thumb', ariaLabel: `${i + 1}번째 ${paper ? '쪽' : '화면'}`, onclick: () => go(i) }); b.setAttribute('aria-current', i === S.cur); b.append(sheet(t, false, i)); return b; })); sp.querySelectorAll('.mus-thumb').forEach(fit); sp.scrollLeft = L; if (had) sp.children[S.cur]?.focus({ preventScroll: true });
    mark(); original(); checks();
  }
  const go = i => { S.cur = i; S.pick = null; paint(); panel(); const t = $('strip').children[i]; if (t) $('strip').scrollLeft = t.offsetLeft - $('strip').offsetLeft - 60; };
  const render = () => { build(); paint(); panel(); };

  /* ── 배경 ── */
  const keepSet = () => { try { if (paper) localStorage.setItem('score-paper', JSON.stringify({ size: S.size, chords: S.chords })); else localStorage.setItem('score-set', JSON.stringify({ back: set.back === 'own' ? 'sky' : set.back, color: set.color, ink: set.ink, per: S.per, size: S.size, chords: S.chords })); } catch { } };
  let turn = 0; async function backdrop() {
    const me = ++turn, c = await Back.draw(set).catch(() => null); if (!c) { $('back-say').textContent = '배경 사진을 불러오지 못했어요. 인터넷 연결을 확인하거나 다른 배경을 골라 주세요.'; return; } if (me !== turn) return;
    const was = look.ink; look = Back.look(set, c); const b = await P.encode(c, 'image/jpeg', .9); if (me !== turn) return; const old = backUrl; backUrl = URL.createObjectURL(b); if (old) setTimeout(() => URL.revokeObjectURL(old), 2000); backdrop.blob = b; backdrop.now = c;
    const v = q('.mus').style; v.setProperty('--mus-back', `url(${backUrl})`); v.setProperty('--mus-pick', look.pick); v.setProperty('--mus-hover', look.hover); v.setProperty('--mus-shade', look.shade ? `drop-shadow(0 3px 6px ${look.shade})` : 'none');
    if (slides.length) was === look.ink ? paint() : render(); backPanel();
  }
  function backPanel() { for (const b of $('backs').children) b.setAttribute('aria-pressed', b.dataset.back === set.back); $('solid-box').hidden = set.back !== 'solid'; $('own-box').hidden = set.back !== 'own'; $('back-say').textContent = ''; }
  async function thumbs() {
    for (const [id, name] of Back.LIST) $('backs').append(el('button', { type: 'button', className: 'mus-back', onclick: () => { if (id === 'own' && !set.pic) return $('pic').click(); if (id === 'own' && set.back === 'own') return $('pic').click(); set.back = id; backPanel(); keepSet(); backdrop(); } }, el('i'), el('span', { textContent: name }))), $('backs').lastChild.dataset.back = id;
    backPanel(); for (const b of $('backs').children) await thumb(b.dataset.back);
  }
  async function thumb(id) { const i = q(`[data-back=${id}] i`); if (id === 'solid') { i.style.background = set.color; return; } if (id === 'own' && !set.pic) return; try { const c = await Back.draw({ ...set, back: id }, .1); i.replaceChildren(c); } catch { } }

  /* ── 오른쪽 조절판 ── */
  const WK = [0, 2, 4, 5, 7, 9, 11], BK = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };
  const DUR = [[4, '온음표'], [2, '2분'], [1, '4분'], [.5, '8분'], [.25, '16분']];
  function controls() {
    for (const pc of [...WK, ...Object.keys(BK).map(Number)]) { const b = el('button', { type: 'button', className: WK.includes(pc) ? 'mus-wk' : 'mus-bk', onclick: () => { S.pc = pc; S.oct = 0; S.view = 'eng'; render(); } }, el('em'), el('span')); b.dataset.pc = pc; if (BK[pc]) b.style.left = `calc(100% * ${BK[pc] / 7})`; $('piano').append(b); }
    for (const mi of [0, 1]) for (const k of [0, 1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6]) $('src-key').append(el('option', { value: k + ',' + mi, textContent: Music.pretty(Music.keyName(k, !!mi)) }));
    $('durs').append(...DUR.map(([d, t]) => { const b = el('button', { type: 'button', textContent: t, onclick: () => edit(n => { n.d = d; }) }); b.dataset.d = d; return b; }));
  }
  function panel() {
    const g = S.song, eng = S.view === 'eng' && g, has = S.pages.length > 0, live = g && !(S.example && has);
    for (const i of ['title', 'credit']) if (document.activeElement !== $(i)) $(i).value = S[i];
    if (!paper) { $('view-seg').hidden = !(has && g); for (const b of $('view-seg').children) b.setAttribute('aria-pressed', b.dataset.v === S.view); }
    $('read').hidden = !has || !!ctl || !!g; $('key-box').hidden = !live; $('src-box').hidden = !live;
    const names = pc => Music.pretty(Music.keyName(Music.fifthsFor(pc, g?.minor), g?.minor)), src = g ? Music.pcOf((g.minor ? Music.MIN : Music.MAJ)[g.k + 7]) : -1;
    for (const b of $('piano').children) { const pc = +b.dataset.pc; b.lastChild.textContent = names(pc); b.firstChild.textContent = pc === src ? '원래' : ''; b.setAttribute('aria-pressed', !!eng && pc === S.pc); b.setAttribute('aria-label', names(pc) + ' 키' + (pc === src ? ' (원래 키)' : '')); }
    if (live) { const sh = Music.shift(g, S.pc, S.oct), r = Music.range(g, sh); $('keyline').textContent = (sh.s ? `${Music.pretty(Music.keyName(g.k, g.minor))}에서 ${Music.pretty(Music.keyName(sh.k, g.minor))}로 반음 ${Math.abs(sh.s)}개 ${sh.s > 0 ? '올림' : '내림'}. ` : '원래 키 그대로예요. ') + (r ? `가장 높은 음 ${r.hi}, 낮은 음 ${r.lo}` : ''); $('src-key').value = g.k + ',' + (g.minor ? 1 : 0); $('meter').value = g.meter; $('oct-d').disabled = S.oct <= -1; $('oct-u').disabled = S.oct >= 1; }
    if (paper) { if (live) for (const b of $('horns').children) { const [up, oct] = b.dataset.horn.split(',').map(Number); b.setAttribute('aria-pressed', S.pc === (src + up) % 12 && S.oct === oct); } } else { $('per').value = S.per; $('ink').value = set.ink; } $('bars').value = S.bars; $('size').value = S.size; $('chords').checked = S.chords; $('bars-box').hidden = $('chord-box').hidden = !eng; $('cut-btn').hidden = !has;
    const nv = g ? Music.verses(g) : 1; $('verse-box').hidden = !eng || nv < 2; if (nv > 1) { $('verse').replaceChildren(...[...Array(nv).keys()].map(i => el('option', { value: i, textContent: i + 1 + '절' })), el('option', { value: -1, textContent: '모두' })); $('verse').value = S.verse; }
    $('keep').hidden = !live || S.example; for (const i of ['ppt', 'pdf', 'png', 'print']) if ($(i)) $(i).disabled = !slides.length || !!ctl || paper && !eng; $('tip').textContent = eng && !ctl ? (S.example ? '예시 악보예요. 건반을 눌러 키를 바꿔 보세요.' : '틀린 음표는 눌러서 고치세요.') : '';
    const n = at(S.pick); $('ed').hidden = !(eng && n); if (n && eng) { for (const b of $('durs').children) b.setAttribute('aria-pressed', +b.dataset.d === base(n.d)); const on = (s, v) => q(s).setAttribute('aria-pressed', v); on('[data-a=dot]', n.d !== base(n.d)); on('[data-a=tie]', !!n.t); on('[data-a=rest]', !!n.r); document.querySelectorAll('[data-acc]').forEach(b => b.setAttribute('aria-pressed', n.a === b.dataset.acc)); if (document.activeElement !== $('ed-l')) $('ed-l').value = Music.lyric(n, Math.max(0, S.verse)); if (document.activeElement !== $('ed-c')) $('ed-c').value = Music.pretty(Music.chord(n.c, Music.shift(g, S.pc, S.oct))); }
    $('undo').hidden = !undo.length; sync();
  }
  const base = d => [4, 2, 1, .5, .25].find(v => v <= d) || .25, at = p => p && S.song?.sys[p[0]]?.m[p[1]]?.n[p[2]];

  /* ── 음표 고치기 ── */
  function mark() { const s = $('stage'); s.querySelectorAll('.is-pick').forEach(n => n.classList.remove('is-pick')); if (S.pick) s.querySelectorAll(`[data-at="${S.pick.join()}"]`).forEach(n => n.classList.add('is-pick')); }
  function touch(e) { let n = e.target.closest?.('[data-at]'); if (!n) { let D = 34; for (const g of $('stage').querySelectorAll('[data-at]')) { const r = g.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)) + Math.abs((r.left + r.right) / 2 - e.clientX) * .2; if (d < D) { D = d; n = g; } } } S.pick = n ? n.dataset.at.split(',').map(Number) : null; mark(); panel(); }
  function edit(f) { const n = at(S.pick); if (!n) return; undo.push(JSON.stringify(S.song)); if (undo.length > 60) undo.shift(); if (S.example) S.example = !!S.pages.length; const M = S.song.sys[S.pick[0]].m[S.pick[1]]; M.n.forEach(t => { delete t.fx; }); f(n, M); render(); }
  const ACT = { up: n => { if (!n.r) { n.p = Music.unstep(Music.step(n.p) + 1); delete n.a; } }, down: n => { if (!n.r) { n.p = Music.unstep(Music.step(n.p) - 1); delete n.a; } }, dot: n => { n.d = n.d === base(n.d) ? n.d * 1.5 : base(n.d); }, tie: n => { n.t ? delete n.t : n.t = 1; }, rest: n => { if (n.r) { delete n.r; n.p ||= 'B4'; } else { n.r = 1; delete n.t; } }, add: (n, m) => { m.n.splice(S.pick[2] + 1, 0, { p: n.p || 'B4', d: n.d }); S.pick[2]++; }, del: (n, m) => { m.n.splice(S.pick[2], 1); if (!m.n.length) S.song.sys[S.pick[0]].m.splice(S.pick[1], 1); S.pick = null; } };
  function back() { if (!undo.length) return; S.song = JSON.parse(undo.pop()); if (!at(S.pick)) S.pick = null; render(); }
  function keys(e) { if (!q('.mus').classList.contains('is-on') || e.target.closest?.('input,select,textarea,details,a,[role=group]')) return; const k = e.key; if (S.pick && (k === 'ArrowUp' || k === 'ArrowDown')) { e.preventDefault(); edit(ACT[k === 'ArrowUp' ? 'up' : 'down']); } else if (S.pick && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); edit(ACT.del); } else if ((e.ctrlKey || e.metaKey) && k === 'z' && undo.length) { e.preventDefault(); back(); } else if (k === 'ArrowRight' && S.cur < slides.length - 1) go(S.cur + 1); else if (k === 'ArrowLeft' && S.cur > 0) go(S.cur - 1); }
  function wrong() { const g = S.song, out = []; if (!g || S.example) return out; const B = Music.beats(g.meter), all = g.sys.flatMap((Y, si) => Y.m.map((m, mi) => ({ m, si, mi }))); all.forEach((t, i) => { const v = Music.total(t.m); if (Math.abs(v - B) < .02) return; if (v < B && (i === 0 || i === all.length - 1)) return; const nx = all[i + 1], pv = all[i - 1]; if (v < B && (nx && Math.abs(Music.total(nx.m) + v - B) < .02 || pv && Math.abs(Music.total(pv.m) + v - B) < .02)) return; out.push({ ...t, t: v, B }); }); return out; }
  function checks() {
    const c = $('checks'); c.replaceChildren(); if (S.view !== 'eng' || !S.song || S.example) return; const jump = (si, mi, ni = 0) => { const i = slides.findIndex(s => s.some(r => r.rows?.some(z => z.si === si && z.mi === mi))); S.cur = Math.max(0, i); S.pick = [si, mi, ni]; paint(); panel(); if (paper) ($('stage').querySelector('.is-pick') || $('view')).scrollIntoView({ block: 'center' }); else $('view').scrollIntoView({ block: 'nearest' }); }, f = v => +v.toFixed(2);
    const put = (t, L) => L.length && c.append(el('div', { className: 'mus-check' }, el('p', { textContent: t }), el('div', { className: 'mus-spots' }, ...L.slice(0, 12).map(([name, ...p]) => el('button', { type: 'button', className: 'ds-button ds-button--small ds-button--secondary', textContent: name, onclick: () => jump(...p) })))));
    const W = wrong(), G = S.song.sys.flatMap((Y, si) => Y.m.flatMap((m, mi) => { const ni = m.n.findIndex(n => n.fx); return ni < 0 ? [] : [[`${si + 1}번째 줄 ${mi + 1}마디`, si, mi, ni]]; }));
    put(`박자가 안 맞는 마디가 ${W.length}곳 있어요. 눌러서 확인해 주세요.`, W.map(w => [`${w.si + 1}번째 줄 ${w.mi + 1}마디 (${f(w.t)}박)`, w.si, w.mi])); put(`박자를 짐작해서 맞춘 마디가 ${G.length}곳 있어요. 원본과 같은지 봐 주세요.`, G);
  }
  function original() { const box = $('orig-box'), L = S.view === 'eng' && slides[S.cur] ? [...new Set(slides[S.cur].flatMap(t => t.sys))] : []; box.hidden = !L.length || S.example; if (box.hidden) return; $('orig').replaceChildren(...L.map(({ p, s }) => { const k = Math.min(2, 1400 / p.I.w), c = Score.canvas(p.I.w * k, (s.bot - s.top) * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(p.cv, 0, s.top, p.I.w, s.bot - s.top, 0, 0, c.width, c.height); return c; })); }

  /* ── 악보 올리기 ── */
  // PPT 안의 그림을 꺼낸다
  async function fromPptx(f) { await lib('zip'); const z = await JSZip.loadAsync(f), out = []; for (const s of Object.keys(z.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/))) { const r = await z.file(s.replace('slides/', 'slides/_rels/') + '.rels')?.async('string'); for (const m of (r || '').matchAll(/Target="\.\.\/(media\/[^"]+\.(?:png|jpe?g|gif|webp|bmp))"/gi)) { const e = z.file('ppt/' + m[1]); if (e && !out.some(o => o.n === m[1])) out.push({ n: m[1], b: new Blob([await e.async('arraybuffer')]) }); } } return out.map(o => o.b); }
  async function fromPpt(f) { await lib('cfb'); const c = CFB.read(new Uint8Array(await f.arrayBuffer()), { type: 'buffer' }), e = CFB.find(c, 'Pictures') || CFB.find(c, '/Pictures'), d = e && Uint8Array.from(e.content), out = []; if (!d) return out; const v = new DataView(d.buffer); for (let i = 0; i + 8 < d.length;) { const inst = v.getUint16(i, true) >> 4, t = v.getUint16(i + 2, true), n = v.getUint32(i + 4, true); if (t === 0xF01D || t === 0xF01E) { const two = t === 0xF01D ? inst === 0x46B || inst === 0x6E3 : inst === 0x6E1, h = two ? 33 : 17; out.push(new Blob([d.subarray(i + 8 + h, i + 8 + n)], { type: t === 0xF01E ? 'image/png' : 'image/jpeg' })); } i += 8 + n; } return out; }
  const MAX = 30;
  async function fromPdf(f) { const it = await P.open(f, () => {}, true), out = []; try { for (let n = 1; n <= Math.min(MAX, it.pages); n++) { const v = (await it.doc.getPage(n)).getViewport({ scale: 1 }); out.push(await P.pageCanvas(it.doc, n, 2400 / Math.max(v.width, v.height), 0)); } } finally { it.doc.destroy(); } return out; }
  async function pictures(f) {
    if (/\.pptx$/i.test(f.name)) return { deck: true, list: await fromPptx(f) };
    if (/\.ppt$/i.test(f.name)) return { deck: true, list: await fromPpt(f) };
    const kind = P.kind(await P.head(f), f.name); if (kind === 'pdf') return { list: await fromPdf(f) };
    if (kind === 'hwp' || kind === 'office') throw new P.Say('사진, PDF, PPT로 된 악보를 넣어 주세요.');
    return { list: [f], kind };
  }
  async function upload(files) {
    if (!files.length) return; ctl?.abort(); ctl = null; const before = { ...S }; cutter(false); say('악보를 나누고 있어요.', { v: .03 }); $('songs-box').hidden = true; const pages = []; let why = '', n = 0;
    for (const f of files) { try { const { deck, list, kind } = await pictures(f); for (const b of list) { if (pages.length >= MAX) break; try { const img = b.tagName === 'CANVAS' ? b : await P.bitmap(b, kind); await new Promise(r => setTimeout(r)); const o = Score.open(img); img.close?.(); if (!o.sys.length && deck) continue; pages.push({ I: o.I, sys: o.sys, cv: Score.toCanvas(o.I), deck }); } catch { why ||= '그림을 열지 못했어요.'; } say('악보를 나누고 있어요.', { v: ++n / (n + 2) }); } } catch (e) { why ||= e instanceof P.Say ? e.message : e.message === 'lib' ? '필요한 프로그램을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.' : '파일을 열지 못했어요.'; } }
    library(); if (!pages.length) { if (!before.song && !before.pages.length) open(false); return say((why || '악보를 찾지 못했어요.') + ' 악보가 잘 보이는 사진이나 PDF로 다시 넣어 보세요.', { bad: 1 }); }
    try { await ready(); } catch { if (!before.song && !before.pages.length) open(false); return say('필요한 프로그램을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.', { bad: 1 }); }
    const name = files[0].name.replace(/\.[^.]+$/, '').normalize('NFC'); Object.assign(S, { pages, song: null, example: false, view: 'img', cur: 0, pick: null, id: null, oct: 0, verse: paper ? -1 : 0, title: /image|^img|스크린|screenshot|캡처|붙여넣은|^dsc|kakao|photo|pasted|^[\d_ .-]+$|^[\da-f-]{8,}$/i.test(name) ? '' : name, typed: false, credit: '' }); undo = [];
    const c = systems().length; render(); if (!c) { say('오선을 찾지 못했어요. 줄을 직접 나눠 주세요.', { bad: 1 }); return cutter(true); } await read();
  }

  /* ── 줄 나누기 직접 고치기 ── */
  function cutter(on) {
    $('cutter').hidden = !on; if (!on) return; $('cut-body').replaceChildren(...S.pages.map(p => { const d = el('div', { className: 'mus-cut' }, p.cv), H = p.I.h; p.sys.forEach(s => { const b = el('div', { className: 'mus-band' + (s.on ? '' : ' is-off') }), pos = () => { b.style.top = s.top / H * 100 + '%'; b.style.height = (s.bot - s.top) / H * 100 + '%'; }; pos();
      for (const e of ['top', 'bot']) { const h = el('i', { className: 'is-' + e }); h.onpointerdown = ev => { ev.preventDefault(); h.setPointerCapture(ev.pointerId); h.onpointermove = m => { const r = d.getBoundingClientRect(), y = Math.max(0, Math.min(H, (m.clientY - r.top) / r.height * H)); if (e === 'top') s.top = Math.min(y, s.bot - 12); else s.bot = Math.max(y, s.top + 12); pos(); }; h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; }; }; b.append(h); }
      b.append(el('button', { type: 'button', className: 'ds-button ds-button--small ds-button--secondary', textContent: s.on ? '빼기' : '넣기', onclick: () => { s.on = !s.on; cutter(true); render(); } })); d.append(b); }); return d; }));
  }
  const addBand = () => { const p = S.pages[S.pages.length - 1], l = p.sys[p.sys.length - 1], a = l && l.bot < p.I.h - 30 ? l.bot : p.I.h * .4, b = Math.min(p.I.h, a + p.I.h * .2); p.sys.push({ top: a, bot: b, on: true, staff: { ...(l?.staff || { s: 8, x0: 0, x1: 0 }), y: a + (b - a) * .3, x1: l ? l.staff.x1 : 0 } }); cutter(true); };

  async function read() {
    const L = systems(); if (!L.length) return; ctl = new AbortController(); const mine = ctl; panel(); let g = null, h = {}; const keep = S.pages;
    try { say('음표를 읽고 있어요.', { v: .03, stop: 1 }); h = S.pages[0].deck ? {} : await Reader.heading(S.pages[0]).catch(() => ({})); g = await Reader.read(L, { signal: mine.signal, tell: (i, n) => { if (!mine.signal.aborted) say(`음표, 코드, 가사를 읽고 있어요. ${i + 1} / ${n}줄`, { v: (i + .3) / n, stop: 1 }); } }); } catch { }
    if (ctl === mine) ctl = null; if (keep !== S.pages) return; if (mine.signal.aborted) { say(''); return panel(); }
    if (!g?.sys.length) { say(paper ? '음표를 읽지 못했어요. 더 크고 반듯한 악보로 다시 넣어 보세요.' : '음표를 읽지 못했어요. 원본 그림으로는 저장할 수 있어요.', { bad: 1 }); return render(); }
    adopt(g, h); const small = S.pages.some(p => p.sys[0]?.staff?.s < 7); render(); say('다 읽었어요. ' + (paper ? '건반에서 바꿀 키를 누르세요. ' : '') + '원본과 비교해 보고, 틀린 곳은 눌러서 고쳐 주세요.' + (g.nolyric ? ' 가사는 읽지 못했어요.' : '') + (small ? ' 그림이 작아서 틀린 곳이 더 있을 수 있어요.' : '') + (S.title ? '' : ' 제목을 적어 주세요.'));
  }
  function adopt(g, h) { const notes = g.sys.reduce((a, Y) => a + Y.m.reduce((b, m) => b + m.n.length, 0), 0) / g.sys.length; Object.assign(S, { song: g, view: 'eng', example: false, pc: Music.pcOf((g.minor ? Music.MIN : Music.MAJ)[g.k + 7]), oct: 0, bars: notes > 16 && !paper ? 2 : 0, cur: 0, pick: null, title: S.typed && S.title || h.title || S.title, credit: S.credit || h.credit || '' }); undo = []; }

  /* ── 저장 ── */
  let fontCss; const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  const fonts = () => fontCss ||= Promise.all(['PaperMid', 'PaperAcc'].map(async n => `@font-face{font-family:${n};src:url(${await b64(await (await fetch(`/score/${n}.woff2`)).blob())}) format("woff2")}`)).then(a => a.join('')).catch(e => { fontCss = null; throw e; });
  // 배경 없이 악보만 그린 한 장
  async function overlay(items) {
    const c = Score.canvas(SZ.w * SZ.k, SZ.h * SZ.k), x = c.getContext('2d'); if (look.shade) { x.shadowColor = look.shade; x.shadowBlur = 12; x.shadowOffsetY = look.white ? 3 : 0; }
    for (const t of items) { let n = t.node; if (n.tagName !== 'CANVAS') { const v = n.cloneNode(true); v.removeAttribute('style'); v.querySelectorAll('.is-pick').forEach(e => e.classList.remove('is-pick')); v.setAttribute('xmlns', NS); v.setAttribute('width', t.w * SZ.k); v.setAttribute('height', t.h * SZ.k); const st = document.createElementNS(NS, 'style'); st.textContent = await fonts(); v.prepend(st); n = new Image(); n.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(v)); await n.decode(); Score.canvas(8, 8).getContext('2d').drawImage(n, 0, 0, 8, 8); await new Promise(r => setTimeout(r, 60)); } x.drawImage(n, t.x * SZ.k, t.y * SZ.k, t.w * SZ.k, t.h * SZ.k); }
    return c;
  }
  const fname = () => ((S.title || '악보').replace(/[\\/:*?"<>|#&']/g, ' ').trim() + (S.view === 'eng' && S.song ? ' ' + Music.keyName(Music.shift(S.song, S.pc, 0).k, S.song.minor).replace('#', '샵').replace(/^([A-G])b/, '$1플랫') + '키' : '')).replace(/\s+/g, ' ');
  async function busy(id, t, f) { const b = $(id); b.disabled = true; $('status').textContent = t; try { await ready(); const [name, data] = await f(); P.save(data, name); $('status').textContent = '저장했어요.'; } catch (e) { $('status').textContent = e.message === 'lib' ? '필요한 프로그램을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.' : '만들다가 문제가 생겼어요. 다시 눌러 주세요.'; } b.disabled = false; }
  // 배경은 마스터에 한 번만 넣고, 단색이면 그림 대신 색으로 넣어 파워포인트에서 바꿀 수 있다. 제목은 고칠 수 있는 글자다
  async function makePpt() {
    await Promise.all([lib('ppt'), lib('zip')]); const D = new PptxGenJS(), FACE = 'Paperlogy 3 Light', hex = c => c.slice(1).toUpperCase(); D.layout = 'LAYOUT_WIDE'; D.title = S.title || '악보'; D.theme = { headFontFace: FACE, bodyFontFace: FACE };
    D.defineSlideMaster({ title: 'score', background: set.back === 'solid' ? { color: hex(set.color) } : { data: (await b64(backdrop.blob)).replace('data:', '') } });
    const k = 13.333 / 1920; for (let i = 0; i < slides.length; i++) { const s = D.addSlide({ masterName: 'score' }), f = { fontFace: FACE, margin: 0, isTextBox: true, lang: 'ko-KR' }; s.addImage({ data: (await overlay(slides[i])).toDataURL('image/png').replace('data:', ''), x: 0, y: 0, w: 13.333, h: 7.5, altText: `${S.title || ''} 악보 ${i + 1}/${slides.length}`.trim() }); if (S.title) s.addText(S.title, { ...f, x: 120 * k, y: 80 * k, w: 1680 * k, h: 62 * k, align: 'center', valign: 'middle', fontSize: 21, color: hex(look.soft) }); if (S.credit) s.addText(S.credit, { ...f, x: 960 * k, y: 1012 * k, w: 912 * k, h: 36 * k, align: 'right', valign: 'middle', fontSize: 12, color: hex(look.ink) }); }
    // 배경 JPG가 png 이름으로 들어가는 것을 바로잡는다
    const raw = await JSZip.loadAsync(await D.write({ outputType: 'blob' })), z = new JSZip(), sky = 'score-image-1.'; for (const n in raw.files) { if (raw.files[n].dir) continue; let d = await raw.files[n].async('uint8array'), to = n; if (n.includes(sky) && d[0] === 0xFF) to = n.replace(/\.\w+$/, '.jpeg'); else if (/\.rels$/.test(n)) d = new TextDecoder().decode(d).replace(/score-image-1\.\w+/g, sky + 'jpeg'); else if (n === '[Content_Types].xml') d = new TextDecoder().decode(d).replace('"image/jpg"', '"image/jpeg"'); z.file(to, d, { createFolders: false }); }
    return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  }
  // A4 한 쪽을 300dpi 그림으로
  async function leaf(items, i) {
    const c = Score.canvas(SZ.w * SZ.k, SZ.h * SZ.k), x = c.getContext('2d'), put = (t, size, px, py, align) => { x.font = `${size}px PaperLight,PaperAcc,sans-serif`; x.textAlign = align; x.fillText(t, px, py); };
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(await overlay(items), 0, 0); x.scale(SZ.k, SZ.k); x.fillStyle = look.ink; x.textBaseline = 'middle';
    if (!i) { put(S.title, 46, SZ.w / 2, 120, 'center'); put(S.credit, 24, SZ.w - 90, 180, 'right'); } if (slides.length > 1) put(`${i + 1} / ${slides.length}`, 22, SZ.w / 2, SZ.h - 64, 'center'); return P.encode(c, 'image/png');
  }
  async function makePdf() { const { PDFDocument } = await P.pdfLib().catch(() => { throw new Error('lib'); }), d = await PDFDocument.create(), W = 595.28, H = 841.89; d.setTitle(S.title || '악보'); for (let i = 0; i < slides.length; i++) d.addPage([W, H]).drawImage(await d.embedPng(await (await leaf(slides[i], i)).arrayBuffer()), { x: 0, y: 0, width: W, height: H }); return new Blob([await d.save()], { type: 'application/pdf' }); }
  async function printOut() {
    $('print').disabled = true; $('status').textContent = '인쇄할 악보를 만들고 있어요.';
    try { await ready(); const box = el('div', { className: 'print-only' }), css = el('style', { textContent: '@page{size:A4 portrait;margin:0}' }), urls = []; for (let i = 0; i < slides.length; i++) { const u = URL.createObjectURL(await leaf(slides[i], i)), m = el('img', { src: u, alt: '' }); urls.push(u); await m.decode(); box.append(m); } document.head.append(css); document.body.append(box); addEventListener('afterprint', () => { box.remove(); css.remove(); urls.forEach(u => URL.revokeObjectURL(u)); }, { once: true }); $('status').textContent = ''; print(); } catch { $('status').textContent = '만들다가 문제가 생겼어요. 다시 눌러 주세요.'; }
    $('print').disabled = false;
  }
  async function picture(items, i) { if (paper) return leaf(items, i); const c = Score.canvas(1920, 1080), x = c.getContext('2d'); x.drawImage(backdrop.now, 0, 0); x.drawImage(await overlay(items), 0, 0); x.fillStyle = look.soft; x.font = '42px PaperLight,PaperAcc,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(S.title, 960, 111); x.globalAlpha = .85; x.fillStyle = look.ink; x.font = '24px PaperLight,sans-serif'; x.textAlign = 'right'; x.fillText(S.credit, 1872, 1030); return P.encode(c, 'image/png'); }
  async function makePng() { if (slides.length === 1) return [fname() + '.png', await picture(slides[0], 0)]; await lib('zip'); const z = new JSZip(); for (let i = 0; i < slides.length; i++) z.file(`${String(i + 1).padStart(2, '0')}.png`, await picture(slides[i], i)); return [fname() + '.zip', await z.generateAsync({ type: 'blob' })]; }

  /* ── 곡 보관: 이 브라우저에만 ── */
  const pack = () => JSON.stringify({ song: S.song, pc: S.pc, oct: S.oct, per: S.per, bars: S.bars, size: S.size, chords: S.chords, title: S.title, credit: S.credit, paper }, (k, v) => k[0] === '_' ? undefined : v);
  const shelf = () => { try { return JSON.parse(localStorage.getItem('score-songs')) || {}; } catch { return {}; } }, store = b => localStorage.setItem('score-songs', JSON.stringify(b));
  function keep() { try { const b = shelf(); S.id ||= 's' + Date.now().toString(36); b[S.id] = { title: S.title || '제목 없음', key: Music.keyName(S.song.k, S.song.minor), data: pack(), at: new Date().toISOString() }; store(b); library(); $('status').textContent = '이 브라우저에 보관했어요. ‘보관한 곡’에서 다시 열 수 있어요.'; } catch { $('status').textContent = '보관하지 못했어요. 브라우저의 저장 공간이 꽉 찼거나 막혀 있어요.'; } }
  async function reopen(d, id) { let o; try { o = JSON.parse(d.data); if (!o.song?.sys) throw 0; if (!!o.paper !== paper) for (const k of ['per', 'bars', 'size']) delete o[k]; delete o.paper; } catch { return say('이 곡을 열지 못했어요.', { bad: 1 }); } try { await ready(); } catch { return say('필요한 프로그램을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', { bad: 1 }); } ctl?.abort(); ctl = null; Object.assign(S, o, { pages: [], view: 'eng', cur: 0, pick: null, example: false, id, verse: paper ? -1 : 0 }); undo = []; cutter(false); say(''); open(true); render(); q('.mus').scrollIntoView({ block: 'start' }); }
  function library() {
    const L = Object.entries(shelf()).filter(([, d]) => typeof d?.data === 'string').sort((a, b) => String(a[1].title).localeCompare(String(b[1].title), 'ko')); $('songs-box').hidden = !L.length;
    $('songs').replaceChildren(...L.map(([id, d]) => { const x = el('button', { type: 'button', className: 'ds-button ds-button--small ds-button--ghost', textContent: '지우기' }); x.onclick = () => { if (x.textContent === '지우기') { x.textContent = '정말 지울까요?'; setTimeout(() => { x.textContent = '지우기'; }, 3500); } else { const b = shelf(); delete b[id]; if (S.id === id) S.id = null; store(b); library(); } }; return el('li', {}, el('button', { type: 'button', className: 'mus-song', onclick: () => reopen(d, id) }, el('strong', { textContent: d.title }), el('small', { textContent: '원래 ' + Music.pretty(d.key) + '키' })), x); }));
  }
  async function demo() { const b = $('demo'); b.disabled = true; try { await ready(); Object.assign(S, { song: clone(EXAMPLE), pages: [], example: true, view: 'eng', pc: 7, oct: 0, verse: paper ? -1 : 0, cur: 0, pick: null, id: null, title: EXAMPLE.title, credit: EXAMPLE.credit }); undo = []; say(''); open(true); render(); } catch { say('필요한 프로그램을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', { bad: 1 }); } b.disabled = false; }

  /* ── 단추 연결과 시작 ── */
  function start(o = {}) {
    P = root.Papers.inside; paper = !!o.paper; controls(); P.drop(upload);
    if (paper) { SZ = { w: 1240, h: 1754, k: 2 }; AREA = { w: 1060, top: 226, gap: 28 }; S.verse = -1; look = { white: false, ink: '#000000', rgb: [0, 0, 0], soft: '#000000', shade: '' }; try { const o = JSON.parse(localStorage.getItem('score-paper')) || {}; if (o.size >= 0 && o.size <= 100) S.size = o.size; if (o.chords === false) S.chords = false; } catch { } }
    else     try { const o = JSON.parse(localStorage.getItem('score-set')) || {}; if (Back.LIST.some(([i]) => i === o.back)) set.back = o.back; if (/^#[0-9a-f]{6}$/.test(o.color)) set.color = o.color; if (['white', 'black'].includes(o.ink)) set.ink = o.ink; if ([1, 2, 3].includes(o.per)) S.per = o.per; if (o.size >= 0 && o.size <= 100) S.size = o.size; if (o.chords === false) S.chords = false; } catch { }
    new ResizeObserver(() => { fit($('stage')); $('strip').querySelectorAll('.mus-thumb').forEach(fit); }).observe($('stage'));
    const on = (i, f, t = 'click') => $(i).addEventListener(t, f);
    on('demo', demo); on('prev', () => go(S.cur - 1)); on('next', () => go(S.cur + 1)); on('oct-u', () => { if (S.oct < 1) { S.oct++; S.view = 'eng'; render(); } }); on('oct-d', () => { if (S.oct > -1) { S.oct--; S.view = 'eng'; render(); } }); on('undo', back); on('stop', () => ctl?.abort()); on('read', read);
    on('stage', touch); addEventListener('keydown', keys);
    on('ed', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) edit(ACT[b.dataset.a]); else if (b.dataset.acc) edit(n => { n.a === b.dataset.acc ? delete n.a : n.a = b.dataset.acc; }); });
    on('ed-l', e => { const t = e.target.value.trim(); edit(n => { const v = Math.max(0, S.verse); if (Array.isArray(n.l)) n.l[v] = t; else if (v) { n.l = [n.l || '']; n.l[v] = t; } else n.l = t; }); }, 'change');
    on('ed-c', e => { const t = e.target.value.trim(), g = S.song, sh = Music.shift(g, S.pc, S.oct); edit(n => { n.c = Music.chord(t, { s: -sh.s, d: -sh.d }); if (!t) delete n.c; }); }, 'change');
    if (!paper) on('view-seg', e => { const v = e.target.dataset.v; if (v) { S.view = v; S.pick = null; cutter(false); render(); } });
    on('title', e => { S.title = e.target.value; S.typed = true; paper ? render() : paint(); }, 'input'); on('credit', e => { S.credit = e.target.value.replace(/\s*\n\s*/g, ' '); paper ? render() : paint(); }, 'input');
    for (const i of ['per', 'bars', 'verse', 'size']) if ($(i)) on(i, e => { S[i] = +e.target.value; S.pick = null; keepSet(); render(); }, 'change'); on('chords', e => { S.chords = e.target.checked; keepSet(); render(); }, 'change');
    on('src-key', e => { const [k, m] = e.target.value.split(',').map(Number), same = S.pc === Music.pcOf((S.song.minor ? Music.MIN : Music.MAJ)[S.song.k + 7]); undo.push(JSON.stringify(S.song)); S.song.k = k; S.song.minor = !!m; S.song.sys.forEach(Y => Y.m.forEach(t => { delete t.k; })); if (same) S.pc = Music.pcOf((m ? Music.MIN : Music.MAJ)[k + 7]); render(); }, 'change');
    on('meter', e => { undo.push(JSON.stringify(S.song)); S.song.meter = e.target.value; render(); }, 'change');
    on('cut-btn', () => { S.view = 'img'; render(); cutter(true); $('cutter').scrollIntoView({ behavior: 'smooth', block: 'start' }); }); on('cut-done', () => { S.pages.forEach(p => p.sys.sort((a, b) => a.top - b.top)); cutter(false); $('view').scrollIntoView({ block: 'center' }); render(); read(); }); on('add-band', addBand);
    on('png', () => busy('png', '그림을 만들고 있어요.', makePng)); on('keep', keep); library();
    if (paper) { on('pdf', () => busy('pdf', 'PDF를 만들고 있어요.', async () => [fname() + '.pdf', await makePdf()])); on('print', printOut); on('horns', e => { const h = e.target.dataset.horn; if (!h) return; const [up, oct] = h.split(',').map(Number); S.pc = (Music.pcOf((S.song.minor ? Music.MIN : Music.MAJ)[S.song.k + 7]) + up) % 12; S.oct = oct; render(); }); return; }
    on('ppt', () => busy('ppt', 'PPT를 만들고 있어요.', async () => [fname() + '.pptx', await makePpt()]));
    on('ink', e => { set.ink = e.target.value; keepSet(); backdrop(); }, 'change'); on('dim', e => { set.dim = +e.target.value; backdrop(); }, 'change');
    on('pic', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { set.pic = await P.bitmap(f, P.kind(await P.head(f), f.name)); } catch { $('back-say').textContent = '이 사진은 열지 못했어요. JPG나 PNG로 넣어 주세요.'; return; } set.back = 'own'; backPanel(); thumb('own'); backdrop(); }, 'change');
    colors = Color.mount($('solid'), { value: { back: set.color }, sets: { back: Back.COLORS }, source: () => set.pic, change: c => { set.color = c; thumb('solid'); keepSet(); backdrop(); } });
    thumbs(); backdrop();
  }
  root.ScoreUI = { S, set, start, upload, makePpt, makePng, makePdf, get slides() { return slides; }, get look() { return look; }, get busy() { return !!ctl; } };
})(globalThis);
