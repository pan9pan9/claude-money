// 공학용 계산기 화면. 셈은 sci.js. 식은 그대로 두고 고치며, 쓰는 동안에도 답이 보인다
const SciUI = (() => {
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)], S = Sci, KEY = 'sci', esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const minus = t => t.replace(/-/g, '−'), power = t => minus(esc(t)).replace(/×10\^(−?\d+)/, '×10<sup>$1</sup>');
  const stack = t => { const [a, b] = minus(t).split('/'), m = a.startsWith('−'); return b ? `${m ? '−' : ''}<span class="sci-frac"><span>${m ? a.slice(1) : a}</span><i>/</i><span>${b}</span></span>` : a; };

  function app() {
    const q = $('sci-q'); let st = { past: [], angle: 'deg', ans: null, mem: null, exact: false }, now = null, shown = '', done = true, shift = false, mode = location.hash === '#graph' ? 'graph' : 'calc';
    try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.past)) st = { ...st, ...o, past: o.past.filter(p => Array.isArray(p) && p.length === 3 && p.every(x => typeof x === 'string')).slice(0, 50) }; } catch (e) { }
    if (!['deg', 'rad', 'grad'].includes(st.angle)) st.angle = 'deg';
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }, env = () => ({ angle: st.angle, ans: S.unpack(st.ans), mem: S.unpack(st.mem) });
    if (matchMedia('(pointer:coarse)').matches) q.inputMode = 'none'; // 휴대폰에서는 화면 단추로 치므로 자판을 띄우지 않는다
    const fit = () => { q.style.height = 'auto'; q.style.height = q.scrollHeight + 'px'; }, end = () => q.setSelectionRange(q.value.length, q.value.length), focus = () => q.focus({ preventScroll: true });

    function show(final) {
      const box = $('sci-a'), flip = document.querySelector('[data-do=flip]'), mem = S.unpack(st.mem); now = null; let err = null; try { now = S.evaluate(q.value, env()); } catch (e) { if (!(e instanceof S.Bad)) throw e; err = e; }
      $('sci-calc').classList.toggle('is-done', !!final); flip.hidden = true; $('sci-copy').hidden = now === null; $('sci-m').textContent = mem !== null ? 'M = ' + minus(S.dec(mem, 8)) : ''; fit();
      if (now === null) { box.innerHTML = err && (final || err.at === undefined) ? `<p class="sci-error">${esc(err.message)}</p>` : ''; if (final && err?.at !== undefined) { done = false; focus(); q.setSelectionRange(err.at, err.at); } return; }
      const ex = S.exact(now), dec = S.dec(now), as = ex && st.exact ? ex : dec, mix = S.mixed(now), big = S.whole(now) && dec.includes('^'), digits = big ? now.n.toString() : ''; shown = big ? digits : as; flip.hidden = !ex; flip.textContent = st.exact ? '소수로' : /[√π]/.test(ex || '') ? '√, π로' : '분수로';
      box.innerHTML = `<p class="sci-value${as.length > 20 ? ' is-long' : as.length > 12 ? ' is-mid' : ''}">${ex && st.exact ? stack(ex) : power(dec)}</p>${ex && st.exact && mix ? `<p class="sci-also">${minus(mix)}</p>` : ''}${big ? `<details class="sci-digits"><summary>${digits.replace('-', '').length}자리 모두 보기</summary><p>${minus(digits).replace(/\B(?=(\d{3})+$)/g, ',')}</p></details>` : ''}`;
    }
    function equal() {
      if (!q.value.trim()) return; const open = [...q.value].reduce((d, c) => Math.max(0, d + (c === '(' ? 1 : c === ')' ? -1 : 0)), 0); if (open && !/[-−+×÷^(,]\s*$/.test(q.value)) q.value = q.value.trimEnd() + ')'.repeat(open);
      show(true); if (now === null) return; const text = q.value.trim(), item = [text, S.dec(now), S.back(now)]; if (st.past[0]?.[0] !== text || st.past[0]?.[1] !== item[1]) st.past = [item, ...st.past].slice(0, 50); st.ans = S.pack(now); done = true; end(); save(); past();
    }
    function past() { $('sci-past').hidden = !st.past.length; $('sci-list').innerHTML = st.past.map(([a, b], i) => `<li><button type="button" class="sci-expr" data-old="${i}" title="식 다시 쓰기">${esc(a)}</button><button type="button" class="sci-got" data-got="${i}" title="답을 식에 넣기">= ${power(b)}</button></li>`).join(''); }
    // 답이 나온 뒤에 수를 누르면 새 식, 셈 기호를 누르면 앞의 답에 이어서. 처음 예시 식에서는 답을 아직 담지 않았으므로 여기서 담는다
    const fresh = t => { if (!done) return; done = false; if (/^[-+−×÷*/^!%²³⁻CP°]/.test(t) && now !== null) { st.ans = S.pack(now); q.value = 'Ans'; } else q.value = ''; end(); };
    const put = t => { fresh(t); q.setRangeText(t, q.selectionStart, q.selectionEnd, 'end'); focus(); show(); };
    const load = t => { q.value = t; done = false; focus(); end(); show(); };
    const WORDS = ['sin⁻¹(', 'cos⁻¹(', 'tan⁻¹(', 'root(', 'sinh(', 'cosh(', 'tanh(', 'sin(', 'cos(', 'tan(', 'log(', 'gcd(', 'lcm(', '³√(', 'ln(', '√(', 'Ans', '⁻¹'];
    const step = d => { done = false; const v = q.value, i = d < 0 ? q.selectionStart : q.selectionEnd, w = WORDS.find(w => d < 0 ? v.slice(0, i).endsWith(w) : v.startsWith(w, i)), at = Math.max(0, Math.min(v.length, i + d * (w ? w.length : 1))); focus(); q.setSelectionRange(at, at); };
    const keys = () => { document.querySelector('[data-do=shift]').setAttribute('aria-pressed', shift); all('[data-n2]').forEach(b => { b.children[0].hidden = shift; b.children[1].hidden = !shift; b.setAttribute('aria-label', shift ? b.dataset.n2 : b.dataset.n); }); };
    const DO = {
      equal, clear() { q.value = ''; done = false; focus(); show(); },
      back() { done = false; let a = q.selectionStart; const b = q.selectionEnd; if (a === b) { if (!a) return; const left = q.value.slice(0, a), w = WORDS.find(w => left.endsWith(w)); a -= w ? w.length : 1; } q.setRangeText('', a, b, 'end'); focus(); show(); },
      left: () => step(-1), right: () => step(1), shift() { shift = !shift; keys(); },
      mplus() { if (now === null) return; st.mem = S.pack(S.add(S.unpack(st.mem) || S.ZERO, shift ? S.neg(now) : now)); done = true; save(); show(true); if (shift) DO.shift(); }, mem() { if (!shift) return put('M'); st.mem = null; save(); show(done); DO.shift(); },
      flip() { st.exact = !st.exact; save(); show(done); }, forget() { st.past = []; save(); past(); },
      async copy() { const b = $('sci-copy'); try { await navigator.clipboard.writeText(shown); b.textContent = '복사됨'; } catch (e) { b.textContent = '복사 실패'; } setTimeout(() => { b.textContent = '복사'; }, 1500); }
    };
    $('sci-calc').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    document.querySelector('.sci-tool').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.k !== undefined) { put(shift && d.k2 ? d.k2 : d.k); if (shift && d.k2) DO.shift(); } else if (d.do) DO[d.do](); else if (d.a) { st.angle = d.a; save(); angle(); show(done); } else if (d.old) load(st.past[d.old][0]); else if (d.got) put(st.past[d.got][2]);
      else if (d.try) { q.value = d.try; equal(); if (matchMedia('(max-width:767px)').matches) q.scrollIntoView({ block: 'center' }); } else if (d.m) { mode = d.m; tab(); }
    });
    const pretty = t => t.replace(/\*(?!\*)/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/sqrt/gi, '√').replace(/cbrt/gi, '³√').replace(/pi/gi, 'π').replace(/\s*\n\s*/g, ' ');
    q.addEventListener('pointerdown', () => { done = false; });
    q.addEventListener('beforeinput', e => { if (e.inputType === 'insertText' && e.data && q.selectionStart === q.selectionEnd) fresh(e.data); done = false; });
    q.addEventListener('input', e => { if (e.isComposing) return; const v = q.value, at = q.selectionStart, left = pretty(v.slice(0, at)), full = left + pretty(v.slice(at)); if (full !== v) { q.value = full; q.setSelectionRange(left.length, left.length); } show(); });
    q.addEventListener('keydown', e => { if (e.isComposing) return; if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equal(); } else if (e.key === 'Escape') DO.clear(); else if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') done = false; });
    // 아무 데도 고르지 않았을 때 바로 치면 식에 들어간다
    addEventListener('keydown', e => { if (mode !== 'calc' || e.ctrlKey || e.metaKey || e.altKey || e.target !== document.body || !/^[\d.(+\-*/a-zA-Z|]$/.test(e.key)) return; focus(); if (done) end(); });
    const angle = () => all('[data-a]').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === st.angle)), graph = Graph();
    function tab() { const g = mode === 'graph'; all('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); $('sci-calc').hidden = $('sci-side').hidden = g; $('sci-graph').hidden = $('g-side').hidden = !g; if (g) graph.draw(); else fit(); }
    angle(); past(); show(true); tab(); document.fonts?.ready.then(() => mode === 'graph' ? graph.draw() : fit()); addEventListener('resize', () => mode === 'graph' ? graph.draw() : fit());
    return () => { };
  }

  // 함수 그래프. 가운데(cx, cy)와 수 1이 몇 픽셀인지(sx, sy)로 본다
  function Graph() {
    const c = $('g-c'), x = c.getContext('2d'), input = $('g-q'); let W = 0, H = 0, V = null, f = null, found = null, spot = null, late = 0;
    const X = v => W / 2 + (v - V.cx) * V.sx, Y = v => H / 2 - (v - V.cy) * V.sy, back = p => V.cx + (p - W / 2) / V.sx, home = () => { const s = Math.min(W, H) / 11; V = { cx: 0, cy: 0, sx: s, sy: s }; };
    const nice = v => minus(S.dec(Math.abs(v) < 1e-9 ? 0 : v, 6)), gap = s => { const w = 64 / s, p = 10 ** Math.floor(Math.log10(w)), m = w / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
    function draw() {
      const box = c.getBoundingClientRect(), r = devicePixelRatio || 1; if (!box.width) return; W = box.width; H = box.height; if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); } if (!V) { home(); return read(); }
      const css = getComputedStyle(c), col = n => css.getPropertyValue('--ds-' + n).trim(), ground = col('surface'), brand = col('text-brand'), grid = col('line'), mute = col('text-mute'); x.setTransform(r, 0, 0, r, 0, 0); x.fillStyle = ground; x.fillRect(0, 0, W, H); x.font = `12px ${css.fontFamily}`;
      const gx = gap(V.sx), gy = gap(V.sy), low = V.cy - H / 2 / V.sy, high = V.cy + H / 2 / V.sy, half = v => Math.round(v) + .5, ox = Math.max(0, Math.min(W, X(0))), oy = Math.max(0, Math.min(H, Y(0))), line = (a, b, d, e, s) => { x.strokeStyle = s; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
      for (let i = Math.ceil(back(0) / gx); i * gx <= back(W); i++) line(half(X(i * gx)), 0, half(X(i * gx)), H, grid); for (let i = Math.ceil(low / gy); i * gy <= high; i++) line(0, half(Y(i * gy)), W, half(Y(i * gy)), grid);
      line(0, half(oy), W, half(oy), mute); line(half(ox), 0, half(ox), H, mute);
      if (f) { x.strokeStyle = brand; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); let pen = false, pa = 0, pb = 0; for (let p = -1; p <= W + 1; p += .5) { const a = back(p), b = f(a); if (!Number.isFinite(b)) { pen = false; continue; } if (pen && Math.abs(b - pb) * V.sy > 6 && S.broken(f, pa, a, pb, b)) pen = false; const y = Math.max(-H, Math.min(2 * H, Y(b))); pen ? x.lineTo(p, y) : x.moveTo(p, y); pen = true; pa = a; pb = b; } x.stroke(); }
      const label = (t, a, b, al, bl) => { x.textAlign = al; x.textBaseline = bl; x.lineWidth = 3; x.strokeStyle = ground; x.strokeText(t, a, b); x.fillStyle = col('text-sub'); x.fillText(t, a, b); }, under = oy < H - 24, side = ox > 40;
      for (let i = Math.ceil(back(0) / gx); i * gx <= back(W); i++) { const p = X(i * gx); if (i && p > 12 && p < W - 12) label(nice(i * gx), p, under ? oy + 6 : H - 6, 'center', under ? 'top' : 'bottom'); } for (let i = Math.ceil(low / gy); i * gy <= high; i++) { const p = Y(i * gy); if (i && p > 10 && p < H - 10) label(nice(i * gy), side ? ox - 6 : 6, p, side ? 'right' : 'left', 'middle'); }
      const dot = (p, s) => { x.beginPath(); x.arc(X(p.x), Y(p.y), s, 0, 7); x.fillStyle = ground; x.fill(); x.lineWidth = 2; x.strokeStyle = brand; x.stroke(); }; if (found) [...found.zero, ...found.top, ...found.low].slice(0, 60).forEach(p => dot(p, 4));
      if (f && spot !== null) { const b = f(spot), ok = Number.isFinite(b); line(half(X(spot)), 0, half(X(spot)), H, mute); if (ok) dot({ x: spot, y: b }, 6); $('g-read').textContent = ok ? `x = ${nice(spot)}, y = ${nice(b)}` : `x = ${nice(spot)}에서는 값이 없어요`; } else $('g-read').textContent = f ? '그래프를 누르면 그 점의 값이 나와요. 끌면 움직여요.' : '';
    }
    function list() {
      if (!f || !V) return; found = S.points(f, back(0), back(W)); const y0 = f(0), many = (l, g) => l.slice(0, 6).map(p => `<span>${g(p)}</span>`).join(', ') + (l.length > 6 ? ` 외 ${l.length - 6}개` : ''), xy = p => `(${nice(p.x)}, ${nice(p.y)})`, row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`;
      const rows = [found.zero.length && row('x축과 만나는 점', 'x = ' + many(found.zero, p => nice(p.x))), Number.isFinite(y0) && row('y축과 만나는 점', 'y = ' + nice(y0)), found.top.length && row('볼록하게 높은 점', many(found.top, xy)), found.low.length && row('오목하게 낮은 점', many(found.low, xy))].filter(Boolean);
      $('g-points').innerHTML = rows.length ? `<dl class="sci-points">${rows.join('')}</dl><p class="hint">화면에 보이는 범위에서 찾은 값이에요.</p>` : ''; draw();
    }
    const soon = () => { clearTimeout(late); draw(); late = setTimeout(list, 120); };
    function read() { clearTimeout(late); spot = found = f = null; $('g-points').innerHTML = ''; try { f = S.plot(input.value); if (!f) $('g-points').innerHTML = '<p class="hint">x가 든 식을 써 주세요. 예: x^2-2x-3</p>'; } catch (e) { if (!(e instanceof S.Bad)) throw e; $('g-points').innerHTML = `<p class="sci-error">${esc(e.message)}</p>`; } f ? list() : draw(); }
    const zoom = (k, px = W / 2, py = H / 2) => { const ax = back(px), ay = V.cy + (H / 2 - py) / V.sy, s = Math.max(1e-6, Math.min(1e9, V.sx * k)) / V.sx; V.sx *= s; V.sy *= s; V.cx = ax - (px - W / 2) / V.sx; V.cy = ay - (H / 2 - py) / V.sy; soon(); };
    const ACT = {
      in: () => zoom(1.5), out: () => zoom(1 / 1.5), home() { home(); spot = null; soon(); },
      fit() { if (!f) return; const l = []; for (let i = 0; i <= 600; i++) { const v = f(back(W * i / 600)); if (Number.isFinite(v)) l.push(v); } if (!l.length) return; l.sort((a, b) => a - b); const cut = Math.floor(l.length * .02), a = l[cut], b = l[l.length - 1 - cut], d = b - a || Math.abs(a) || 1; V.cy = (a + b) / 2; V.sy = H / (d * 1.25); soon(); },
      save() { c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '함수 그래프.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }); }
    };
    all('[data-g]').forEach(b => b.addEventListener('click', () => ACT[b.dataset.g]())); all('[data-fn]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.fn; home(); read(); }));
    all('[data-put]').forEach(b => { b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => { input.setRangeText(b.dataset.put, input.selectionStart, input.selectionEnd, 'end'); input.focus({ preventScroll: true }); read(); }); });
    input.addEventListener('input', read);
    const P = new Map(), at = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }; let moved = 0;
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, at(e)); moved = 0; });
    c.addEventListener('pointermove', e => {
      const p = at(e), o = P.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') { spot = back(p[0]); draw(); } return; }
      if (P.size === 1) { const dx = p[0] - o[0], dy = p[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved <= 4) return; V.cx -= dx / V.sx; V.cy += dy / V.sy; soon(); }
      else { const other = [...P].find(([k]) => k !== e.pointerId)[1], far = a => Math.hypot(a[0] - other[0], a[1] - other[1]) || 1; moved = 9; zoom(far(p) / far(o), (p[0] + other[0]) / 2, (p[1] + other[1]) / 2); }
      P.set(e.pointerId, p);
    });
    const up = e => { if (P.has(e.pointerId) && moved <= 4 && e.type === 'pointerup') { spot = back(at(e)[0]); draw(); } P.delete(e.pointerId); }; ['pointerup', 'pointercancel'].forEach(t => c.addEventListener(t, up)); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !P.size) { spot = null; draw(); } });
    c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY / 300), ...at(e)); }, { passive: false });
    c.addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (m) { V.cx += m[0] * 40 / V.sx; V.cy += m[1] * 40 / V.sy; soon(); } else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(.8); else return; e.preventDefault(); });
    return { draw };
  }
  return { app };
})();
