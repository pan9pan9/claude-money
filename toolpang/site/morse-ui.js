// 모스부호 번역기 화면. 쓴 글이 부호인지 글인지 알아차려 바로 바꾸고, 소리·번쩍임·눌러서 치기·연습을 맡는다. 셈은 morse.js
(root => {
  const M = root.Morse, $ = id => document.getElementById(id), el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const sig = code => { const s = el('span', 'mo-sig'); s.append(...[...code].map(c => el('i', c === '-' ? 'is-long' : '', c))); return s; }, SHOW = 160;
  function start() {
    let picks = {}, was = '', lines = [], result = '', mode = 'text', typed = [], signs = '', first = true;
    const label = (id, t) => { $(id).querySelector('[data-t]').textContent = t; }, flash = (id, t) => { const e = $(id).querySelector('[data-t]'); e.dataset.was ??= e.textContent; e.textContent = t; clearTimeout(e.wait); e.wait = setTimeout(() => { e.textContent = e.dataset.was; }, 1500); };

    // ---- 바꾸기 ----
    const source = () => mode === 'key' ? typed.join(' ') + (signs ? ' ' + signs : '') : $('txt').value;
    function paint() {
      const src = source(), code = mode === 'key' || M.isCode(src); if (src !== was) { if (!src.startsWith(was) && !was.startsWith(src)) picks = {}; was = src; } stop();
      const lang = $('lang').value, d = code ? M.decode(src, lang, picks) : M.encode(src); lines = code ? d.lines.map(l => l.map(w => w.cells)) : d.lines; result = code ? d.text : d.code; let turns = 0;
      $('what').textContent = code ? '읽은 글' : '모스부호'; $('lang-box').hidden = !code || !result; $('out').classList.toggle('is-code', !code);
      // 브라우저는 붙임표 뒤에서 줄을 바꾼다. 부호가 잘리면 다른 글자로 읽히므로 글자마다 묶는다
      if (!code && result) $('out').replaceChildren(...result.split(/(\s+)/).map(t => t.trim() ? el('span', 'mo-one', t) : t));
      else if (!code) $('out').textContent = (src.trim() ? '바꿀 수 있는 글자가 없어요' : '글을 쓰면 여기에 부호가 나와요');
      else if (!result) $('out').textContent = mode === 'key' ? '치는 대로 여기에 글이 나와요' : '';
      else $('out').replaceChildren(...d.lines.flatMap((l, y) => [...(y ? ['\n'] : []), ...l.flatMap((w, x) => [...(x ? [' '] : []), ...w.cells.map((c, i) => { if (c.turn === undefined || !w.sets[c.turn]) return c.ch; if (w.cells[i - 1]?.turn === c.turn) return ''; // 함께 바뀌는 글자(학교)는 단추 하나로 묶는다
          let to = i; while (w.cells[to]?.turn === c.turn) to++; turns++; const b = el('button', 'mo-turn', w.cells.slice(i, to).map(k => k.ch).join('')), id = y + '.' + x; b.type = 'button'; b.title = '눌러서 다르게 읽기'; b.addEventListener('click', () => { picks[id] = { ...picks[id], [c.turn]: (w.sets[c.turn].at + 1) % w.sets[c.turn].n }; paint(); }); return b; })])]));
      $('out').classList.toggle('is-empty', !result);
      $('tip').textContent = [d.lost?.length ? code ? `표에 없는 부호는 □로 두었어요: ${[...new Set(d.lost)].slice(0, 5).join('  ')}` : `부호가 없는 글자는 뺐어요: ${d.lost.slice(0, 12).join(' ')}` : '', turns ? '밑줄 친 글자는 누르면 다르게 읽어요.' : ''].filter(Boolean).join(' ');
      cells(); for (const id of ['copy', 'play', 'wav', 'light']) $(id).disabled = !result; label('copy', code ? '글 복사' : '부호 복사'); $('copy').querySelector('[data-t]').dataset.was = code ? '글 복사' : '부호 복사'; $('note').textContent = '';
    }
    // 글자마다 낱자와 부호. 소리가 나면 지금 글자를 따라간다
    let boxes = [];
    function cells() {
      boxes = []; const list = [], all = lines.flat().reduce((n, w) => n + w.length, 0); let n = 0;
      for (const w of lines.flat()) { if (n >= SHOW) break; for (const c of w.slice(0, SHOW - n)) { const li = el('li'); li.append(el('b', '', c.ch)); const p = el('span', 'mo-parts'); c.parts.forEach(([j, code]) => { const s = el('span', 'mo-part'); if (c.parts.length > 1) s.append(el('small', '', j)); s.append(sig(code)); p.append(s); }); li.append(p); boxes.push(li); list.push(li); n++; } list.push(el('li', 'is-gap')); }
      if (list.length) list.pop(); $('cells').replaceChildren(...list); $('more').textContent = all > SHOW ? `글자마다 보기는 앞의 ${SHOW}글자까지만 보여요. 복사와 소리에는 모두 들어가요.` : '';
    }

    // ---- 소리 ----
    let x = null, out = null, on = null;
    async function wake() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} const C = root.AudioContext || root.webkitAudioContext; if (!C) return false; if (!x) { x = new C(); out = x.createGain(); out.gain.value = .5; out.connect(x.destination); } if (x.state !== 'running') await Promise.race([x.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))]); return x.state === 'running'; }
    const tone = () => { const o = x.createOscillator(), g = x.createGain(); o.frequency.value = +$('hz').value; g.gain.value = 0; o.connect(g).connect(out); o.start(); return { o, g }; };
    const mark = i => { boxes.forEach((b, k) => b.classList.toggle('is-now', k === i)); const b = boxes[i], c = $('cells'); if (b && (b.offsetTop < c.scrollTop || b.offsetTop + b.offsetHeight > c.scrollTop + c.clientHeight)) c.scrollTop = b.offsetTop - 8; };
    function stop() { if (!on) return; const p = on; on = null; clearInterval(p.timer); try { p.t.g.gain.cancelScheduledValues(0); p.t.g.gain.setTargetAtTime(0, x.currentTime, .005); p.t.o.stop(x.currentTime + .05); } catch (e) {} if (p.light) { $('flash').hidden = true; $('flash').classList.remove('is-on'); document.documentElement.classList.remove('mo-lock'); $(tapping() ? 'pad' : 'light').focus({ preventScroll: true }); } if (p.main) { mark(-1); label('play', '소리로 듣기'); } }
    /** 소리를 몇 초 앞까지만 예약해 가며 끝까지 낸다. light면 화면도 함께 번쩍인다 */
    async function play(list, { main = true, light = false } = {}) {
      stop(); if (!await wake()) { const t = '소리를 켜지 못했어요. 한 번 더 눌러 주세요.'; if (mode === 'drill') say(t, 'is-no'); else $('tip').textContent = t; return; } stop(); const flat = list.flat(2), wpm = light ? Math.min(M.CALM, +$('wpm').value) : +$('wpm').value, t = M.times(list, wpm), at = x.currentTime + (light ? 1.2 : .12), me = on = { t: tone(), light, main }; let next = 0, seen = -1;
      const book = () => { while (next < t.on.length && t.on[next].at + at < x.currentTime + 4) { const e = t.on[next++], a = at + e.at, g = me.t.g.gain; g.setValueAtTime(0, a); g.linearRampToValueAtTime(1, a + .005); g.setValueAtTime(1, a + e.long - .005); g.linearRampToValueAtTime(0, a + e.long); } if (x.currentTime > at + t.total + .15 && on === me) stop(); }; book(); me.timer = setInterval(book, 500);
      if (main) label('play', '멈춤'); if (light) { $('flash').hidden = false; document.documentElement.classList.add('mo-lock'); $('flash-ch').textContent = ''; $('flash-x').focus(); }
      let i = 0; requestAnimationFrame(function draw() { if (on !== me) return; const now = x.currentTime - (x.outputLatency || 0) - at; while (i + 1 < t.on.length && t.on[i + 1].at <= now) i++; const e = t.on[i], lit = !!e && now >= e.at && now < e.at + e.long; if (e && now >= e.at && e.cell !== seen) { seen = e.cell; if (main) mark(seen); if (light) $('flash-ch').textContent = flat[seen].ch; } if (light) $('flash').classList.toggle('is-on', lit); if (now > t.total + .15) return stop(); requestAnimationFrame(draw); });
    }

    // ---- 눌러서 치기 ----
    let key = null, keyer = M.keyer(180), letterWait = 0, wordWait = 0; const tapping = () => mode !== 'text';
    async function down() { if (key) return; const me = key = { at: performance.now() }; clearTimeout(letterWait); clearTimeout(wordWait); $('pad').classList.add('is-down'); stop(); if (await wake() && key === me) { me.t = tone(); me.t.g.gain.setTargetAtTime(1, x.currentTime, .003); } }
    function up(cancel) {
      if (!key) return; const me = key, ms = performance.now() - me.at; key = null; $('pad').classList.remove('is-down'); if (me.t) { me.t.g.gain.cancelScheduledValues(0); me.t.g.gain.setTargetAtTime(0, x.currentTime, .004); me.t.o.stop(x.currentTime + .05); } if (cancel === true) return;
      signs += keyer.press(ms); live(); letterWait = setTimeout(commit, keyer.letter); if (mode === 'key') paint();
    }
    const live = () => $('live').replaceChildren(...(signs ? [sig(signs)] : []));
    function commit() { clearTimeout(letterWait); if (!signs) return; const c = signs; signs = ''; live(); if (mode === 'drill') return judge(c); typed.push(c); wordWait = setTimeout(gap, keyer.word); paint(); }
    const gap = () => { clearTimeout(wordWait); if (typed.length && typed.at(-1) !== '/') { typed.push('/'); paint(); } };
    $('pad').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { $('pad').setPointerCapture(e.pointerId); } catch (x) {} down(); }); $('pad').addEventListener('pointerup', up); $('pad').addEventListener('pointercancel', () => up(true)); $('pad').addEventListener('contextmenu', e => e.preventDefault());
    // 마우스로 단추를 누르면 초점이 거기 남아 스페이스가 그 단추를 다시 누른다. 초점을 누르는 판으로 옮긴다
    $('mo').addEventListener('click', e => { if (tapping() && e.detail && e.target.closest('button,input[type=checkbox]')) $('pad').focus({ preventScroll: true }); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && on?.light) return stop(); if (!tapping() || e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey || on?.light) return; const t = e.target; if (t !== $('pad') && t.closest?.('input,textarea,button,summary,a')) return; e.preventDefault(); if (!e.repeat) down(); });
    addEventListener('keyup', e => { if (e.code === 'Space' && key) { e.preventDefault(); up(); } }); addEventListener('blur', () => up(true));
    // 마우스로 누른 단추에 초점이 남으면 스페이스가 그 단추를 또 누른다
    addEventListener('click', e => { if (tapping() && e.detail > 0) e.target.closest?.('button')?.blur(); });
    $('back').addEventListener('click', () => { clearTimeout(letterWait); clearTimeout(wordWait); if (signs) signs = ''; else { if (typed.at(-1) === '/') typed.pop(); typed.pop(); } live(); paint(); });
    $('space').addEventListener('click', () => { commit(); gap(); }); $('clear').addEventListener('click', () => { clearTimeout(letterWait); clearTimeout(wordWait); typed = []; signs = ''; live(); paint(); });

    // ---- 연습 ----
    const SETS = { ko: { ...M.CONS, ...M.VOWS }, en: M.ALPHA, num: M.DIGIT }; let goal = '', right = 0, row = 0; const missed = [];
    function ask() { const s = SETS[$('kind').value], all = Object.keys(s), old = missed.length && Math.random() < .35 ? missed.shift() : ''; let c = goal; while (c === goal) c = all.includes(old) && old !== goal ? old : all[Math.random() * all.length | 0]; goal = c; $('big').textContent = c; $('hint').replaceChildren(sig(s[c])); shade(); }
    const shade = () => { $('hint').classList.toggle('is-blind', $('blind').checked); $('hint').setAttribute('aria-hidden', $('blind').checked); };
    const say = (t, cls) => { $('said').textContent = t; $('said').className = 'mo-say ' + cls; };
    function judge(c) {
      const s = SETS[$('kind').value], ok = s[goal] === c; if (ok) { right++; row++; say(`맞았어요. ${goal}`, 'is-ok'); ask(); } else { row = 0; missed.push(goal); const got = Object.keys(s).find(k => s[k] === c); say(`${c}${got ? ` (${got})` : ''} 이렇게 쳤어요. 다시 해 보세요.`, 'is-no'); $('hint').classList.remove('is-blind'); }
      $('score').textContent = right ? `맞힌 글자 ${right}${row > 2 ? `, ${row}개 연달아` : ''}` : '';
    }

    // ---- 이어 붙이기 ----
    const tune = () => { $('wpm-o').textContent = `1분에 ${$('wpm').value}낱말`; $('hz-o').textContent = `${$('hz').value}Hz`; };
    function turn() { const m = $('mode').value; if (m === mode) return; stop(); up(true); clearTimeout(letterWait); clearTimeout(wordWait); signs = ''; live(); mode = m; $('write').hidden = m !== 'text'; $('tap').hidden = m === 'text'; $('tap-acts').hidden = m !== 'key'; $('read').hidden = m === 'drill'; $('goal').hidden = $('drill-set').hidden = m !== 'drill'; $('mo').classList.toggle('is-drill', m === 'drill'); if (m === 'drill') { if (!goal) ask(); } else paint(); }
    $('mo').addEventListener('input', e => { const id = e.target.id; if (id === 'txt') { first = false; paint(); } else if (id === 'lang') { picks = {}; paint(); } else if (id === 'mode') turn(); else if (id === 'hand') keyer = M.keyer(+$('hand').value); else if (id === 'kind') { missed.length = 0; say('', ''); ask(); } else if (id === 'blind') shade(); else if (id === 'wpm' || id === 'hz') { tune(); if (on?.main && !on.light) play(lines); } });
    $('txt').addEventListener('focus', () => { if (first) $('txt').select(); }); // 처음의 보기 글은 바로 덮어쓸 수 있게
    document.querySelectorAll('[data-try]').forEach(b => b.addEventListener('click', () => { first = false; $('txt').value = b.dataset.try; paint(); })); $('wipe').addEventListener('click', () => { first = false; $('txt').value = ''; paint(); $('txt').focus(); });
    $('copy').addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(result); } catch (e) { const t = el('textarea'); t.value = result; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } flash('copy', ok ? '복사했어요' : '복사하지 못했어요'); });
    $('play').addEventListener('click', () => on ? stop() : play(lines)); $('light').addEventListener('click', () => play(lines, { light: true })); $('flash-x').addEventListener('click', stop);
    $('wav').addEventListener('click', () => { const t = M.times(lines, +$('wpm').value); if (t.total > 900) { $('note').textContent = '소리가 15분을 넘어요. 글을 나누거나 더 빠르게 맞춰 주세요.'; return; } const url = URL.createObjectURL(new Blob([M.wav(t, +$('hz').value)], { type: 'audio/wav' })), a = el('a'); a.href = url; a.download = `모스부호 ${lines.flat(2).slice(0, 12).map(c => c.ch).join('').replace(/[\\/:*?"<>|.]/g, '') || '소리'}.wav`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 6e4); const s = Math.round(t.total); $('note').textContent = `${s >= 60 ? `${s / 60 | 0}분 ` : ''}${s % 60}초 길이로 저장했어요.`; });
    $('hear').addEventListener('click', () => play([[[{ ch: goal, parts: [[goal, SETS[$('kind').value][goal]]] }]]], { main: false })); $('pass').addEventListener('click', () => { say('', ''); ask(); });
    $('table').addEventListener('click', e => { const b = e.target.closest('.mo-key'); if (!b) return; const c = b.dataset.c; document.querySelectorAll('.mo-key.is-now').forEach(k => k.classList.remove('is-now')); b.classList.add('is-now'); play([[[{ ch: c, parts: [[c, M.one(c)]] }]]], { main: false }); });
    addEventListener('pagehide', stop); addEventListener('pageshow', () => { keyer = M.keyer(+$('hand').value); tune(); turn(); paint(); }); tune(); paint();
  }
  root.MorseUI = { start };
})(globalThis);
