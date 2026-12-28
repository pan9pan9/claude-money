// 키보드·마우스 테스트의 화면. 셈과 자판 자리는 keys.js, 모양은 design-system/tools/keyboard.css
(root => {
  const K = root.Keys, $ = id => document.getElementById(id), KEEP = 'keyboard', mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  const s = { mode: 'key', os: mac ? 'mac' : 'win', full: !mac && !touch, both: false, limit: 40 }, skip = new Set(), odd = new Set();
  try { const d = JSON.parse(localStorage.getItem(KEEP)) || {}; if (['win', 'mac'].includes(d.os)) { s.os = d.os; s.full = !!d.full; } if ([20, 40, 80].includes(d.limit)) s.limit = d.limit; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEEP, JSON.stringify({ os: s.os, full: s.full, limit: s.limit })); } catch (e) {} };
  const t = K.tester(s.limit), m = K.tester(s.limit), w = K.wheel(); let blocks = [], seen = true, paused = false, last = '', esc = 0, clicks = [];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, name = c => K.name(c, s.os);

  // 자판 그림
  function build() {
    blocks = K.board(s.os, s.full, s.both); $('board').classList.toggle('is-small', blocks.length === 1); $('board').classList.toggle('is-full', blocks.length === 3);
    $('board').replaceChildren(...blocks.map(b => { const box = el('div', 'kb-block is-' + b.name); for (const k of b.keys) { const e = el('span', 'kb-key'); e.dataset.code = k.code; if (k.blind) e.classList.add('is-blind'); e.style.cssText = `grid-column:${k.x * 4 + 1}/span ${k.w * 4};grid-row:${k.y * 4 + 1}/span ${k.h * 4}`;
      const a = el('b', k.tight ? 'is-wide' : '', k.label); e.append(a); if (k.tight) e.append(el('b', 'is-tight', k.tight)); if (k.jamo) e.append(el('i', '', k.jamo)); box.append(e); } return box; }));
    paint();
  }
  function paint() {
    document.querySelectorAll('.kb-key').forEach(e => { const c = e.dataset.code, d = e.classList; d.toggle('is-now', t.held.has(c)); d.toggle('is-done', t.count.has(c)); d.toggle('is-twice', t.twice.has(c)); d.toggle('is-skip', skip.has(c)); });
    const all = K.total(blocks, skip), no = K.left(blocks, t, skip), n = t.count.size;
    $('left').textContent = no.length; $('most').textContent = t.most.length; $('held').textContent = t.held.size > 1 ? `지금 ${t.held.size}개` : ''; const twice = [...t.twice.values()].reduce((a, b) => a + b.n, 0); $('twice').textContent = twice; $('twice').classList.toggle('is-bad', twice > 0);
    $('twice-who').textContent = [...t.twice].map(([c, b]) => `${name(c)} ${b.n}번`).join(', ');
    $('kb-say').textContent = paused ? '멈춰 있어요. 이제 Tab으로 옮겨 다닐 수 있어요.' : !n ? '자판을 하나씩 눌러 보세요' : !no.length ? '모든 키가 눌려요' : last;
    $('resume').hidden = !paused; $('kb-after').hidden = !n && !skip.size;
    // 거의 다 눌렀을 때만 남은 키를 말로 보인다
    const near = n > 0 && no.length > 0 && no.length <= 24; $('rest').hidden = !near; if (near) $('rest-list').replaceChildren(...no.map(c => { const b = el('button', 'ds-button ds-button--small ds-button--secondary', name(c)); b.type = 'button'; b.dataset.skip = c; return b; }));
    $('odd').textContent = odd.size ? '그림에 없지만 눌린 키: ' + [...odd].map(name).join(', ') : ''; $('unskip').hidden = !skip.size; $('unskip').textContent = `뺀 키 ${skip.size}개 다시 넣기`;
    $('log').hidden = !t.log.length; $('log-list').replaceChildren(...t.log.slice(-40).reverse().map(x => el('li', x.bad ? 'is-bad' : '', name(x.code))));
  }
  const has = c => blocks.some(b => b.keys.some(k => k.code === c));
  /** 한/영과 한자가 따로 있는 자판, 텐키가 있는 자판이면 그림을 저절로 바꾼다 */
  function suit(code) {
    if (has(code)) return; if (/^Numpad|^NumLock$/.test(code) && !s.full) { s.full = true; save(); marks(); build(); } else if (/^Lang[12]$/.test(code) && s.os === 'win' && !s.both) { s.both = true; build(); } else if (!s.full && s.os === 'mac' && /^(Home|End|PageUp|PageDown|Delete|F1[3-9])$/.test(code)) { s.full = true; save(); marks(); build(); }
    if (!has(code)) odd.add(code);
  }
  const LONE = new Set(['Lang1', 'Lang2']); // 떼는 신호를 보내지 않는 키
  function down(code, at, key = '') {
    suit(code); const r = t.down(code, at); if (!r) return; $('phone').hidden = true; skip.delete(code);
    last = r.bad ? `${name(code)} 키가 ${Math.max(1, Math.round(r.gap))}ms 만에 또 눌렸어요` : `${name(code)} 키가 눌렸어요`;
    if (LONE.has(code) || /^(HangulMode|HanjaMode)$/.test(key) || (mac && code === 'CapsLock')) setTimeout(() => { if (t.held.has(code)) { t.lift(code, at + 150); paint(); } }, 150);
    paint();
  }
  const live = e => seen && !paused && s.mode === 'key' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && !document.querySelector('dialog[open]');
  const read = e => e.code || (e.key === 'HangulMode' ? 'Lang1' : e.key === 'HanjaMode' ? 'Lang2' : '');
  function press(e) {
    if (!live(e)) return; const code = read(e); if (!code || code === 'Unidentified') return; e.preventDefault();
    if (code === 'Escape' && !document.fullscreenElement) { if (!e.repeat) esc = e.timeStamp; else if (e.timeStamp - esc > 1000) return stop(true); }
    if (!e.repeat) down(code, e.timeStamp, e.key);
  }
  function lift(e) {
    if (!live(e)) { if (t.held.size) { t.drop(); paint(); } return; } const code = read(e); if (!code) return; e.preventDefault();
    if (!t.held.has(code)) { if (code === 'PrintScreen' || (mac && code === 'CapsLock')) { down(code, e.timeStamp); t.lift(code, e.timeStamp); paint(); } return; } // 뗄 때만 신호가 오는 키
    t.lift(code, e.timeStamp); if (/^Meta/.test(code)) t.drop(c => /^(Shift|Control|Alt|Meta)/.test(c)); // 맥은 command를 누른 동안 다른 키를 뗀 신호를 주지 않는다
    paint();
  }
  function stop(on) { paused = on; t.drop(); paint(); if (on) $('resume').focus(); else document.activeElement?.blur(); }

  // 마우스
  const BTN = ['왼쪽 단추', '휠 누르기', '오른쪽 단추', '뒤로 단추', '앞으로 단추'], bname = c => BTN[c] || `${Number(c) + 1}번째 단추`;
  function mice() {
    document.querySelectorAll('[data-btn]').forEach(e => { const c = Number(e.dataset.btn), d = e.classList; d.toggle('is-now', m.held.has(c)); d.toggle('is-done', m.count.has(c)); d.toggle('is-twice', m.twice.has(c)); });
    for (const [id, n] of [['m-up', w.up], ['m-down', w.down]]) $(id).classList.toggle('is-done', n > 0);
    for (let i = 0; i < 5; i++) { $('n-' + i).textContent = m.count.get(i) || 0; const b = m.twice.get(i); $('b-' + i).textContent = b ? `두 번 눌림 ${b.n}번 (${b.gap}ms)` : ''; } $('n-up').textContent = w.up; $('n-down').textContent = w.down; $('b-down').textContent = w.bounce ? `거꾸로 튐 ${w.bounce}번` : '';
    const g = clicks.length > 1 ? Math.round(clicks.at(-1) - clicks.at(-2)) : 0; $('n-gap').textContent = g > 0 && g < 1000 ? `${g}ms` : '-';
    const any = m.count.size + w.up + w.down > 0, bad = m.twice.size > 0; $('m-say').textContent = !any ? '여기에서 단추를 누르고 휠을 굴려 보세요' : bad ? '한 번 눌렀는데 두 번 눌리는 단추가 있어요' : w.bounce ? '휠이 가끔 거꾸로 튀어요' : [0, 1, 2].every(c => m.count.has(c)) && w.up && w.down ? '단추와 휠이 모두 돼요' : '눌린 곳은 남색으로 남아요'; $('m-again').hidden = !any;
  }
  let kind = 'mouse';
  function mouse() {
    const pad = $('pad');
    addEventListener('pointerdown', e => { kind = e.pointerType; if (kind === 'touch' && pad.contains(e.target)) $('m-say').textContent = '손가락 말고 마우스를 연결해서 눌러 보세요'; }, true);
    pad.addEventListener('mousedown', e => { if (kind === 'touch') return; e.preventDefault(); if (e.button === 0) clicks = [...clicks.slice(-9), e.timeStamp]; m.down(e.button, e.timeStamp); mice(); });
    addEventListener('mouseup', e => { if (!m.held.has(e.button)) return; e.preventDefault(); m.lift(e.button, e.timeStamp); mice(); });
    for (const k of ['contextmenu', 'auxclick', 'dragstart']) pad.addEventListener(k, e => e.preventDefault());
    pad.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); if (!e.deltaY) return; w.roll(Math.sign(e.deltaY), e.timeStamp); mice(); }, { passive: false });
    $('m-again').addEventListener('click', () => { m.clear(); w.clear(); clicks = []; mice(); });
  }

  const marks = () => document.querySelectorAll('[data-set]').forEach(b => { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(s[k]) === v); });
  function show() { document.querySelectorAll('[data-on]').forEach(e => { e.hidden = e.dataset.on !== s.mode; }); $('phone').hidden = !touch || s.mode !== 'key' || t.count.size > 0; $('m-phone').hidden = !touch; marks(); }
  const said = (b, text) => { const a = b.querySelector('[data-t]'), was = a._was ||= a.textContent; a.textContent = text; clearTimeout(a._t); a._t = setTimeout(() => { a.textContent = was; }, 1600); };
  const copy = async (b, text) => { try { await navigator.clipboard.writeText(text); said(b, '복사했어요'); } catch (e) { said(b, '복사하지 못했어요'); } };

  function start() {
    document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.set.split(':'); s[k] = v === 'true' ? true : v === 'false' ? false : k === 'limit' ? Number(v) : v; if (k === 'os') { s.full = v === 'win'; s.both = false; odd.clear(); skip.clear(); } t.limit = m.limit = s.limit; t.drop(); save(); show(); if (k === 'os' || k === 'full') build(); else paint(); }));
    // 누르는 그 순간의 신호를 가장 먼저 받는다
    addEventListener('keydown', press, true); addEventListener('keyup', lift, true); const drop = () => { if (t.held.size) { t.drop(); paint(); } if (m.held.size) { m.drop(); mice(); } }; addEventListener('blur', drop); document.addEventListener('visibilitychange', drop);
    new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; if (!seen) drop(); }).observe($('board'));
    $('board').addEventListener('click', e => { const k = e.target.closest('.kb-key'); if (!k || k.classList.contains('is-blind') || t.count.has(k.dataset.code)) return; const c = k.dataset.code; skip.has(c) ? skip.delete(c) : skip.add(c); last = skip.has(c) ? `${name(c)} 키는 세지 않을게요` : ''; paint(); });
    $('rest-list').addEventListener('click', e => { const b = e.target.closest('[data-skip]'); if (b) { skip.add(b.dataset.skip); paint(); } }); $('unskip').addEventListener('click', () => { skip.clear(); paint(); });
    $('again').addEventListener('click', () => { t.clear(); odd.clear(); last = ''; paint(); }); $('resume').addEventListener('click', () => stop(false)); $('result').addEventListener('click', () => copy($('result'), K.report(blocks, t, skip, s.os)));
    $('wide').hidden = !document.fullscreenEnabled || touch; $('wide').addEventListener('click', async () => { if (document.fullscreenElement) return document.exitFullscreen(); try { await $('stage').requestFullscreen(); await navigator.keyboard?.lock?.(); } catch (e) {} });
    document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; $('wide').querySelector('[data-t]').textContent = on ? '전체 화면 끝내기' : '전체 화면'; $('wide-say').hidden = !on; $('wide-say').textContent = navigator.keyboard?.lock ? 'Win 키와 Esc도 여기에서 받아요. 끝내려면 Esc를 길게 누르세요.' : '끝내려면 Esc를 누르세요.'; if (!on) navigator.keyboard?.unlock?.(); drop(); });
    $('send').addEventListener('click', async () => { const url = location.origin + location.pathname; if (navigator.share) { try { await navigator.share({ title: '키보드 테스트', url }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy($('send'), url); });
    mouse(); if (location.hash === '#mouse') s.mode = 'mouse'; show(); build(); mice();
  }
  root.KeysUI = { start, s, t, m, w, skip, build, paint, get paused() { return paused; } };
})(window);
