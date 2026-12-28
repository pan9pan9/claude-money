// 현재 시간 시계 화면. 셈은 clock.js, 음력은 date.js. 크게 보기와 화면 켜 두기는 타이머(timer-ui.js)와 같은 방법으로 한다
(root => {
  const C = root.Clock, D = root.Dates, $ = id => document.getElementById(id), DAY = ['일', '월', '화', '수', '목', '금', '토'], SVG = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, text) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; }, put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  root.ClockUI = { start() {
    const stage = $('stage'), base = document.title; let off = 0, full = false, loop = 0, day = null, shape = '', hands = null, checked = false;
    const now = () => Date.now() + off, on = id => $(id).checked, val = id => $(id).value;
    // ---- 그리기 ----
    function dial() {
      hands = [svg('line', { x1: 0, y1: 12, x2: 0, y2: -54, class: 'hand is-hour' }), svg('line', { x1: 0, y1: 16, x2: 0, y2: -76, class: 'hand' }), svg('line', { x1: 0, y1: 22, x2: 0, y2: -96, class: 'hand is-sec' })];
      const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
      $('dial').replaceChildren(svg('circle', { r: 116, class: 'plate' }), ...Array.from({ length: 60 }, (_, i) => { const [x1, y1] = at(i * 6, i % 5 ? 107 : 103), [x2, y2] = at(i * 6, 111); return svg('line', { x1, y1, x2, y2, class: i % 5 ? 'tick' : 'tick is-big' }); }), ...Array.from({ length: 12 }, (_, i) => { const [x, y] = at((i + 1) * 30, 88); return svg('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 18 }, i + 1); }), ...hands, svg('circle', { r: 5, class: 'pin' }));
    }
    function digits(f) {
      const key = [f.half, f.list.length, f.list[0].length, !!f.tenth].join(); if (shape !== key) {
        // 글자 수가 바뀔 때만 새로 만들고 크기를 정한다. 숫자는 폭이 모두 같다
        shape = key; const box = $('digits'), span = (c, t) => { const e = document.createElement('span'); e.className = c; e.textContent = t; return e; }, all = []; if (f.half) all.push(span('ck-half', f.half)); f.list.forEach((t, i) => { if (i) all.push(span('ck-dot', ':')); all.push(span('ck-n', t)); }); if (f.tenth) all.push(span('ck-tenth', '.' + f.tenth)); box.replaceChildren(...all);
        const n = f.list.join('').length, w = n * .64 + (f.list.length - 1) * .3 + (f.tenth ? .5 : 0) + (f.half ? .72 : 0); box.style.setProperty('--len', w.toFixed(2)); box.style.setProperty('--rows', f.list.length + (f.half ? .4 : 0) + (f.tenth ? .5 : 0));
      }
      const n = $('digits').querySelectorAll('.ck-n'); f.list.forEach((t, i) => put(n[i], t)); if (f.half) put($('digits').firstChild, f.half); if (f.tenth) put($('digits').lastChild, '.' + f.tenth);
    }
    function paint() {
      const t = now(), p = C.parts(t), sec = val('sec'); if (val('view') !== 'dial') digits(C.face(t, { half: on('half'), sec }));
      if (val('view') !== 'digits') { const h = C.hands(t); [h.h, h.m, h.s].forEach((v, i) => hands[i].setAttribute('transform', `rotate(${v.toFixed(2)})`)); hands[2].style.display = sec === 'off' ? 'none' : ''; }
      const id = `${p.y}-${p.m}-${p.d}`; if (id !== day) { day = id; put($('date'), `${p.y}년 ${p.m}월 ${p.d}일 ${DAY[p.w]}요일`); const m = D.lunar(D.day(p.y, p.m, p.d)); put($('moon'), m ? `음력 ${m.leap ? '윤' : ''}${m.m}월 ${m.d}일` : ''); }
      if (document.hidden) put(document.querySelector('title'), `${C.face(t, { half: true, sec: 'off' }).half} ${C.face(t, { half: true, sec: 'off' }).list.join(':')} ${base}`);
    }
    // 초가 바뀌는 바로 그때 그린다
    function turn() { clearTimeout(loop); loop = setTimeout(() => { paint(); turn(); }, C.next(now(), val('sec')) + 1); }
    function layout() {
      stage.dataset.view = val('view'); stage.classList.toggle('is-dark', val('dark') === 'on'); $('date').hidden = !on('day'); $('moon').hidden = !on('lunar'); $('note').textContent = val('memo').trim(); $('note').hidden = !$('note').textContent; shape = ''; size(); paint(); turn(); awake();
    }
    // 휴대폰을 세워서 크게 보면 시, 분, 초를 세 줄로 쌓아 더 크게 보인다
    const size = () => { stage.classList.toggle('is-tall', full && innerHeight > innerWidth * 1.25 && val('view') === 'digits'); stage.classList.toggle('is-low', full && innerHeight < 500); };

    // ---- 크게 보기. 아이폰처럼 전체 화면을 못 쓰는 곳은 이 화면을 쪽 위에 덮는다. 3초 동안 가만두면 단추와 화살표를 감춘다 ----
    let still = 0; const calm = () => { stage.classList.remove('is-calm'); clearTimeout(still); if (full) still = setTimeout(() => stage.classList.add('is-calm'), 3000); };
    const big = v => { full = v; stage.classList.toggle('is-full', v); document.documentElement.classList.toggle('ck-lock', v); put($('full').querySelector('[data-t]'), v ? '작게 보기' : '크게 보기'); size(); calm(); awake(); };
    const toggle = async () => { if (full) { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); return big(false); } if (document.fullscreenEnabled) await stage.requestFullscreen().catch(() => {}); big(true); };
    $('full').addEventListener('click', toggle); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && full) big(false); }); for (const k of ['pointermove', 'pointerdown', 'keydown']) stage.addEventListener(k, calm); addEventListener('resize', size);
    addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button')?.blur(); });
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.target.closest?.('input,textarea,select,summary,a')) return; if (e.key === 'Escape' && full) toggle(); else if (e.code === 'KeyF' && !e.repeat) toggle(); });
    // 크게 보는 동안 화면이 꺼지지 않게
    let lock = null, asking = false; async function awake() { const want = on('awake') && full && !document.hidden; if (!navigator.wakeLock || asking) return; if (want && !lock) { asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {} asking = false; } else if (!want && lock) { lock.release().catch(() => {}); lock = null; } }

    // ---- 우리 서버의 시계와 견주기. 이 쪽의 머리글만 다시 묻고, 보내는 것은 없다. 못 하면 이 기기의 시계 그대로 ----
    let range = null, busy = false; const nap = ms => new Promise(r => setTimeout(r, ms));
    const ask = async () => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000), sent = Date.now(); try { const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store', signal: stop.signal }), got = Date.now(); if (!r.ok || !r.headers.get('date')) throw Error('date'); return { sent, got, date: Date.parse(r.headers.get('date')) }; } finally { clearTimeout(t); } };
    const use = r => { range = r; off = C.shift(r); paint(); turn(); }, tell = () => put($('fit'), range ? C.say(off) : '');
    async function match(quick = false) {
      if (busy) return; busy = true;
      try {
        // 다시 돌아왔을 때는 한 번만 물어보고, 기기의 시계가 바뀌었을 때만 처음부터 잰다
        if (quick && range) { const r = await ask(), m = C.meet(range, r); if (m) { busy = false; return; } }
        const r = await C.sync({ ask, nap, now: Date.now, on: x => { if (!checked) off = C.shift(x); } }); checked = true; use(r); tell();
      } catch (e) {} busy = false;
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { paint(); return; } put(document.querySelector('title'), base); paint(); turn(); awake(); if (checked) match(true); });

    dial(); $('ck').addEventListener('submit', e => e.preventDefault()); $('ck').addEventListener('input', layout); layout(); (root.requestIdleCallback || setTimeout)(() => match());
    root.ClockUI.now = () => ({ off, range, full, lock: !!lock });
  } };
})(window);
