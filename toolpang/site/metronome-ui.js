// 메트로놈 화면. 소리는 소리 카드의 시계로 조금 앞까지 예약하고, 화면은 그 시각이 되면 따라 그린다
(root => {
  const M = root.Metronome, KEY = 'metronome', $ = id => document.getElementById(id), el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, LEVEL = ['쉬기', '약하게', '중간', '강하게'];
  const FIRST = { bpm: 100, sign: '4/4', beats: M.SIGNS['4/4'], sub: '1', sound: 'click', vol: 80, ramp: false, gap: false, 'r-every': 4, 'r-by': 5, 'r-goal': 120, 'g-play': 3, 'g-mute': 1, songs: [] };
  function start() {
    const S = { ...FIRST, ...get() }, stage = $('stage'), form = $('mt'); if (!M.SIGNS[S.sign]) S.sign = '4/4'; if (S.beats?.length !== M.SIGNS[S.sign].length) S.beats = [...M.SIGNS[S.sign]]; S.beats = [...S.beats]; S.bpm = M.clamp(S.bpm) || 100; if (!Array.isArray(S.songs)) S.songs = [];
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
    let x = null, out = null, on = false, at = null, from = 0, base = 0, live = [], shows = [], worker = null, spare = 0, full = false, cells = [], bar = 0, began = 0;

    // ---- 소리 ----
    const loud = () => (S.vol / 100) ** 1.5 * 1.1;
    async function wake() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} if (!x) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return false; x = new C(); out = x.createGain(); out.gain.value = loud(); const press = x.createDynamicsCompressor(); press.threshold.value = -6; press.ratio.value = 8; press.attack.value = .001; out.connect(press).connect(x.destination); } if (x.state !== 'running') await Promise.race([x.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))]); return x.state === 'running'; }
    const play = (time, level) => { const l = M.SOUNDS[S.sound][1](x, out, time, level); live.push(...l); l.forEach(n => { n.onended = () => { live = live.filter(o => o !== n); }; }); };
    // 지금 마디의 빠르기. '저절로 빨라지게'면 시작한(또는 손으로 고친) 마디부터 센다
    const speed = b => S.ramp ? M.ramp(S.bpm, b - base, { every: S['r-every'], by: S['r-by'], goal: S['r-goal'] }) : S.bpm;
    // 워커가 25ms마다 부른다. 화면이 가려지면 1초 앞까지 넉넉히 예약한다
    function book() {
      if (!on) return; const until = x.currentTime + (document.hidden ? 1 : .15); if (at.from < x.currentTime - .5) at.from = x.currentTime + .05;
      for (let i = 0; i < 400; i++) { const bpm = speed(at.bar), r = M.next(at, { bpm, beats: S.beats, sub: S.sub, gap: S.gap && { play: S['g-play'], mute: S['g-mute'] } }); if (r.hit.time >= until) break; at = r.at; if (r.hit.level) play(Math.max(r.hit.time, x.currentTime), r.hit.level); if (!r.hit.sub) shows.push({ ...r.hit, bpm }); }
    }
    const beat = go => { worker?.terminate(); worker = null; clearInterval(spare); if (!go) return; try { const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),25)'])); worker = new Worker(url); worker.onmessage = book; URL.revokeObjectURL(url); } catch (e) { spare = setInterval(book, 25); } };
    const quiet = () => { live.forEach(n => { try { n.stop(); } catch (e) {} }); live = []; };
    async function go() {
      if (on) { on = false; beat(false); quiet(); shows = []; bar = 0; light(-1); face(); awake(); return; }
      if (!await wake()) { $('say').textContent = '소리를 켜지 못했어요. 한 번 더 눌러 주세요.'; return; } quiet(); on = true; base = 0; began = x.currentTime; at = { from: x.currentTime + .08, bar: 0, beat: 0, sub: 0 }; shows = []; book(); beat(true); face(); awake(); requestAnimationFrame(draw);
    }

    // ---- 화면 ----
    let now = null; const light = (i, silent) => { cells.forEach((c, k) => { c.classList.toggle('is-now', k === i); c.classList.toggle('is-silent', k === i && !!silent); }); };
    function draw() { if (!on) return; const t = x.currentTime - (x.outputLatency || 0); let h = null; while (shows.length && shows[0].time <= t) h = shows.shift(); if (h) { now = h; bar = h.bar; light(h.beat, h.quiet); number(h.bpm); say(); } requestAnimationFrame(draw); }
    const number = bpm => { if (document.activeElement !== $('bpm') && Number($('bpm').value) !== bpm) $('bpm').value = bpm; $('slide').value = bpm; const w = M.word(bpm); if ($('word').textContent !== w.name) { $('word').textContent = w.name; $('mean').textContent = w.mean; } };
    function say() { const goal = S['r-goal'], b = speed(bar), left = S['r-every'] - (bar - base) % S['r-every'], next = S.ramp && b !== goal ? M.ramp(S.bpm, bar - base + left, { every: S['r-every'], by: S['r-by'], goal }) : 0, s = on ? `${bar + 1}마디째${now?.quiet ? ', 소리 없는 마디' : next ? `, ${left}마디 뒤 ${next}` : S.ramp ? ', 다 올랐어요' : ''}` : S.ramp ? S.bpm === goal ? '정한 빠르기와 지금 빠르기가 같아요' : `${S.bpm}에서 ${goal}까지 ${S['r-every']}마디마다 ${S['r-by']}씩` : ''; if ($('say').textContent !== s) $('say').textContent = s; }
    const PLAY = $('go').querySelector('svg').innerHTML;
    function face() { $('go').querySelector('[data-t]').textContent = on ? '멈춤' : '시작'; $('go').querySelector('svg').innerHTML = on ? '<path d="M8 5v14M16 5v14"/>' : PLAY; now = on ? now : null; if (!on) number(S.bpm); say(); $('ramp-box').hidden = !S.ramp; $('gap-box').hidden = !S.gap; }
    function beats() {
      const n = S.beats.length; $('beats').style.setProperty('--n', n); $('beats').style.setProperty('--half', n > 6 ? Math.ceil(n / 2) : n);
      cells = S.beats.map((l, i) => { const b = el('button', 'mt-beat'); b.type = 'button'; b.append(el('i'), el('span', '', i + 1)); const tag = () => { b.dataset.level = S.beats[i]; b.setAttribute('aria-label', `${i + 1}박 ${LEVEL[S.beats[i]]}`); }; tag(); b.addEventListener('click', () => { S.beats[i] = (S.beats[i] + 3) % 4; tag(); save(); }); return b; }); $('beats').replaceChildren(...cells);
    }
    function set(bpm) { bpm = M.clamp(bpm); if (!bpm) return; S.bpm = bpm; base = bar; save(); number(bpm); say(); }

    // ---- 누르기 ----
    $('go').addEventListener('click', go);
    $('bpm').addEventListener('input', () => { const v = Number($('bpm').value); if (v >= M.MIN && v <= M.MAX) set(v); }); $('bpm').addEventListener('blur', () => { $('bpm').value = on ? speed(bar) : S.bpm; }); $('bpm').addEventListener('focus', () => $('bpm').select()); $('bpm').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('bpm').blur(); } });
    $('slide').addEventListener('input', () => set(+$('slide').value));
    // 길게 누르면 빠르게 바뀐다
    for (const b of document.querySelectorAll('.mt-step')) { let t = 0, held = false; const move = () => set((on ? speed(bar) : S.bpm) + +b.dataset.by), stop = () => clearTimeout(t); b.addEventListener('pointerdown', e => { held = false; if (e.button) return; t = setTimeout(function more() { held = true; move(); t = setTimeout(more, 60); }, 420); }); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(k, stop); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', () => { if (!held) move(); held = false; }); }
    let taps = [], calm = 0; async function tap(e) { const t = e?.timeStamp ?? performance.now(); if (taps.length && t - taps.at(-1) > 2500) taps = []; taps.push(t); if (taps.length > 16) taps.shift(); const v = M.tap(taps), s = $('tap').querySelector('[data-t]'); if (v) set(v); s.textContent = v ? `${taps.length}번 두드림` : '계속 두드리세요'; clearTimeout(calm); calm = setTimeout(() => { s.textContent = '두드려서 맞추기'; }, 2500); if (!on && await wake()) play(x.currentTime, 1); }
    // 손가락이 닿는 순간을 잰다. 자판으로 누른 단추는 click으로 온다
    $('tap').addEventListener('pointerdown', e => { if (!e.button) tap(e); }); $('tap').addEventListener('click', e => { if (!e.detail) tap(e); });
    form.addEventListener('input', async e => {
      const id = e.target.id, box = e.target; if (['bpm', 'slide'].includes(id) || !(id in FIRST)) return; const num = typeof FIRST[id] === 'number'; if (num && (box.value === '' || !box.checkValidity())) return; S[id] = box.type === 'checkbox' ? box.checked : num ? Number(box.value) : box.value;
      if (id === 'sign') { S.beats = [...M.SIGNS[S.sign]]; if (on && at) at.beat = Math.min(at.beat, S.beats.length - 1); beats(); } if (/^r/.test(id)) base = bar; if (id === 'vol' && out) out.gain.value = loud(); save(); face();
      if ((id === 'sound' || id === 'vol') && !on && await wake()) { quiet(); play(x.currentTime + .02, 3); play(x.currentTime + .32, 1); }
    });
    form.addEventListener('focusout', e => { const id = e.target.id; if (/^[rg]-/.test(id)) e.target.value = S[id]; });

    // 곡마다 저장. 줄의 숫자를 누르면 그대로 불러온다
    function songs() {
      $('songs').replaceChildren(...S.songs.map((g, i) => { const li = el('li'), name = el('input', 'ds-input'), pick = el('button', 'ds-button ds-button--medium ds-button--secondary', `${g.bpm} · ${g.sign}`), del = el('button', 'ds-button ds-button--medium ds-button--ghost', '지우기'); pick.type = del.type = 'button'; Object.assign(name, { type: 'text', maxLength: 30, value: g.name, placeholder: '곡 이름', autocomplete: 'off' }); name.setAttribute('aria-label', '곡 이름'); pick.setAttribute('aria-label', `${g.name || '이름 없는 곡'} ${g.bpm} BPM ${g.sign} 불러오기`);
        name.addEventListener('input', () => { g.name = name.value.trim(); save(); }); del.addEventListener('click', () => { S.songs.splice(i, 1); save(); songs(); }); pick.addEventListener('click', () => { S.sign = M.SIGNS[g.sign] ? g.sign : '4/4'; S.beats = g.beats?.length === M.SIGNS[S.sign].length ? [...g.beats] : [...M.SIGNS[S.sign]]; S.sub = M.SUBS[g.sub] ? g.sub : '1'; if (at) at.beat = 0; fill(); beats(); set(g.bpm); }); li.append(name, pick, del); return li; }));
      $('keep').disabled = S.songs.length >= 50;
    }
    $('keep').addEventListener('click', () => { S.songs.push({ name: '', bpm: on ? speed(bar) : S.bpm, sign: S.sign, beats: [...S.beats], sub: S.sub }); save(); songs(); $('songs').lastChild.firstChild.focus(); });
    const fill = () => { for (const id of ['sign', 'sub', 'sound', 'vol', 'r-every', 'r-by', 'r-goal', 'g-play', 'g-mute']) $(id).value = S[id]; for (const id of ['ramp', 'gap']) $(id).checked = S[id]; for (const id of ['sign', 'sub', 'sound']) document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S[id])); };

    // 크게 보기(전체 화면이 안 되는 아이폰은 쪽 위에 덮는다), 화면 꺼짐 막기
    let lock = null, asking = false; async function awake() { const want = on && !document.hidden; if (!navigator.wakeLock || asking) return; if (want && !lock) { asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {} asking = false; } else if (!want && lock) { lock.release().catch(() => {}); lock = null; } }
    const big = v => { full = v; stage.classList.toggle('is-full', v); document.documentElement.classList.toggle('mt-lock', v); $('full').querySelector('[data-t]').textContent = v ? '작게 보기' : '크게 보기'; };
    const toggle = async () => { if (full) { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); return big(false); } if (document.fullscreenEnabled) await stage.requestFullscreen().catch(() => {}); big(true); };
    $('full').addEventListener('click', toggle); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && full) big(false); }); document.addEventListener('visibilitychange', () => { if (on) book(); awake(); });
    // 마우스로 누른 단추에 초점이 남으면 스페이스가 그 단추를 또 누른다
    addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button')?.blur(); });
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return; const t = e.target, range = t.type === 'range', k = e.key; if (!range && t.closest?.('input:not([type=checkbox]),textarea,select,summary,a')) return;
      if (k === ' ') { if (t.closest?.('button,[type=checkbox]')) return; e.preventDefault(); if (!e.repeat) go(); } else if (/^Arrow/.test(k)) { if (range) return; e.preventDefault(); set((on ? speed(bar) : S.bpm) + { ArrowUp: 1, ArrowDown: -1, ArrowRight: 5, ArrowLeft: -5 }[k]); } else if (e.code === 'KeyT') { if (!e.repeat) tap(e); } else if (e.code === 'KeyF') { if (!e.repeat) toggle(); } else if (k === 'Escape' && full) toggle();
    });
    const byHash = () => { const v = Number(location.hash.slice(1)); if (v >= M.MIN && v <= M.MAX) set(v); }; addEventListener('hashchange', byHash);
    fill(); beats(); songs(); face(); byHash();
  }
  root.MetronomeUI = { start };
})(globalThis);
