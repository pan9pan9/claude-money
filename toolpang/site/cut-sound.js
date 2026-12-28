// MP3 자르기·합치기. 파일은 이 기기 안에서만 처리한다. 읽고 쓰는 부품은 media.js의 mediabunny와 LAME, 못 읽는 형식은 convert.js의 ffmpeg가 먼저 WAV로 푼다
// 듣기와 저장이 같은 섞기(mix)를 쓴다. 들은 그대로 저장된다
(root => {
  const BINS = 100, SEAM = .008; // 소리 모양은 1초에 100칸. 한 곡 안에서 이은 자리는 0.008초 겹쳐 '틱' 소리를 막는다
  const clock = s => { const t = Math.max(0, Math.round(s * 10)), h = t / 36000 | 0, m = t % 36000 / 600 | 0, r = t % 600 / 10, p = n => String(n).padStart(2, '0'); return `${h ? h + ':' + p(m) : m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
  // 한 곡에서 남길 곳. out이면 고른 곳을 빼고 앞뒤를 남긴다
  const kept = s => (s.out ? [{ a: 0, b: s.a }, { a: s.b, b: s.sec }] : [{ a: s.a, b: s.b }]).filter(r => r.b - r.a > .03);
  // 이어 붙일 차례. 곡 사이는 gap초(음수면 겹치기). lap은 다음 조각과 겹치는 길이, rest는 뒤에 쉬는 길이
  function plan(songs, gap = 0) {
    const parts = songs.flatMap((s, i) => kept(s).map(r => ({ song: i, a: r.a, b: r.b, len: r.b - r.a, lap: 0, rest: 0 }))); let at = 0;
    parts.forEach((p, i) => { const n = parts[i + 1]; p.at = at; if (n) { const same = n.song === p.song; if (same || gap < 0) p.lap = Math.min(same ? SEAM : -gap, p.len / 2, n.len / 2); else p.rest = gap; } at += p.len - p.lap + p.rest; });
    return { parts, total: at };
  }
  // 만들 소리의 t초가 어느 곡의 몇 초인지. 듣는 동안 표시 줄을 옮길 때 쓴다
  const where = (parts, t) => { let p = parts[0]; for (const q of parts) if (q.at <= t) p = q; return p && { song: p.song, t: Math.min(p.b, p.a + Math.max(0, t - p.at)) }; };

  // 소리의 빠르기(sample rate)를 바꾼다. 조각으로 나누어 넣어도 이은 자리가 티 나지 않는다
  function rater(from, to, ch) {
    if (from === to) return { push: x => x, end: () => null };
    const step = from / to, wide = Math.max(1, step), half = Math.ceil(16 * wide), N = 512, table = new Float32Array(half * N + 2);
    for (let i = 0; i <= half * N; i++) { const x = i / N, s = x / wide, w = .42 + .5 * Math.cos(Math.PI * x / half) + .08 * Math.cos(2 * Math.PI * x / half); table[i] = (s < 1e-9 ? 1 : Math.sin(Math.PI * s) / (Math.PI * s)) * w / wide; }
    let buf = Array.from({ length: ch }, () => new Float32Array(half)), base = 0, took = 0, gave = 0; // base: buf에서 버린 칸 수, took: 받은 칸, gave: 낸 칸. 앞은 half칸의 고요. 자리를 매번 처음부터 셈해 오차가 쌓이지 않는다
    const pull = (x, last) => {
      took += x[0].length; const at = half + gave * step - base, join = buf.map((b, c) => { const j = new Float32Array(b.length + x[c].length + (last ? half + 1 : 0)); j.set(b); j.set(x[c], b.length); return j; }), len = join[0].length, m = Math.max(0, Math.min(last ? Math.round(took / step) - gave : Infinity, Math.floor((len - half - 1 - at) / step) + 1)), out = Array.from({ length: ch }, () => new Float32Array(m));
      for (let k = 0; k < m; k++) { const pos = at + k * step, i0 = Math.max(0, Math.ceil(pos - half)), i1 = Math.min(len - 1, Math.floor(pos + half)); for (let i = i0; i <= i1; i++) { const d = Math.abs(i - pos) * N, j = d | 0, w = table[j] + (table[j + 1] - table[j]) * (d - j); for (let c = 0; c < ch; c++) out[c][k] += join[c][i] * w; } }
      gave += m; const cut = Math.max(0, Math.min(len, Math.floor(half + gave * step - base) - half)); buf = join.map(j => j.slice(cut)); base += cut; return out;
    };
    return { push: x => pull(x, false), end: () => pull(Array.from({ length: ch }, () => new Float32Array(0)), true) };
  }
  // 크게 키워도 찢어지지 않게 끝을 둥글게 누른다. 0.8까지는 그대로다
  const soft = v => { const a = Math.abs(v); return a <= .8 ? v : Math.sign(v) * (.8 + .19 * Math.tanh((a - .8) / .19)); };
  // parts를 차례로 이어 [왼쪽, 오른쪽] 조각을 낸다. read(p)는 그 조각의 소리를 rate·ch로 맞춰 차례로 준다
  // o: { rate, ch, in(서서히 커지는 초), out(서서히 작아지는 초), gain(곡마다 곱할 값) }
  async function* mix(parts, total, read, o) {
    const { rate, ch } = o, size = Math.round(total * rate), fi = Math.min(o.in || 0, total / 2) * rate, fo = Math.min(o.out || 0, total / 2) * rate, make = n => Array.from({ length: ch }, () => new Float32Array(n)), curve = x => Math.sin(Math.min(1, Math.max(0, x)) * Math.PI / 2); let done = 0, carry = null;
    const send = b => { const n = b[0].length, loud = (o.gain || []).some(g => g > 1) || parts.some(p => p.lap > SEAM); for (let i = 0; i < n; i++) { const t = done + i; let g = 1; if (t < fi) g = curve(t / fi); if (t >= size - fo) g *= curve((size - t) / fo); for (let c = 0; c < ch; c++) { const v = b[c][i] * g; b[c][i] = loud ? soft(v) : v; } } done += n; return b; };
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k], n = Math.max(1, Math.round((p.at + p.len) * rate) - Math.round(p.at * rate)), before = carry, lead = before ? before[0].length : 0, step = k + 1 < parts.length ? Math.round(parts[k + 1].at * rate) - Math.round((p.at + p.len) * rate) : 0, lap = Math.min(Math.max(0, -step), n - lead), tail = lap ? make(lap) : null, vol = o.gain?.[p.song] ?? 1; let at = 0;
      const put = x => {
        const m = Math.min(x[0].length, n - at), go = Math.max(0, Math.min(m, n - lap - at)), out = make(go);
        for (let i = 0; i < m; i++) { const t = at + i; let g = vol; if (t < lead) g *= curve(t / lead); if (t >= n - lap) g *= curve((n - t) / lap); for (let c = 0; c < ch; c++) { const v = x[c][i] * g + (t < lead ? before[c][t] : 0); if (i < go) out[c][i] = v; else tail[c][t - (n - lap)] = v; } } at += m; return go ? out : null;
      };
      for await (const x of read(p)) { if (at >= n) break; if (!x || !x[0].length) continue; const b = put(x); if (b) yield send(b); }
      while (at < n) { const b = put(make(Math.min(16384, n - at))); if (b) yield send(b); } // 파일이 적힌 길이보다 조금 짧으면 고요로 채운다
      carry = tail; if (step > 0) { let left = step; while (left > 0) { const m = Math.min(16384, left); yield send(make(m)); left -= m; } }
    }
  }
  // 앞뒤의 조용한 곳을 뺀 자리. 0.006(약 -44dB)보다 크면 소리로 보고, 작게 녹음한 파일은 가장 큰 소리의 3%로 낮춰 본다
  function trim(peaks, sec) { let top = 0; for (const p of peaks) top = Math.max(top, p); const lim = Math.min(.03 * top, .006) || 1; let a = 0, b = peaks.length - 1; while (a < b && peaks[a] < lim) a++; while (b > a && peaks[b] < lim) b--; return top < .001 ? { a: 0, b: sec } : { a: Math.max(0, a / BINS - .05), b: Math.min(sec, (b + 1) / BINS + .1) }; }
  // 귀에 들리는 크기. 조용한 곳은 빼고 0.1초씩 힘을 잰다
  function loud(power, a, b) { const list = []; for (let i = Math.floor(a * BINS); i + 10 <= Math.min(power.length, b * BINS); i += 10) { let s = 0; for (let k = 0; k < 10; k++) s += power[i + k]; list.push(s / 10); } const top = Math.max(0, ...list.slice(0, 1e5)), on = list.filter(p => p > top / 1000); return on.length ? Math.sqrt(on.reduce((s, p) => s + p, 0) / on.length) : 0; }
  // 곡마다 곱할 값. 가장 큰 곡에 맞추되 4배 넘게 키우지 않는다
  const even = rms => { const top = Math.max(...rms); return rms.map(r => r > 0 ? Math.min(4, top / r) : 1); };
  const api = { BINS, clock, kept, plan, where, rater, mix, trim, loud, even, soft }; if (typeof module !== 'undefined') { module.exports = api; return; }

  const $ = id => document.getElementById(id), P = root.Papers, I = P.inside, K = root.Media.kit, { size, safeName } = P, Say = I.Say, { seconds } = root.Media;
  const TYPE = { mp3: 'audio/mpeg', m4a: 'audio/mp4', m4r: 'audio/mp4', wav: 'audio/wav' }, NAME = { mp3: 'MP3', m4a: 'M4A', m4r: '벨소리', wav: 'WAV' };
  async function open(file, tell) {
    let it = null; try { it = await K.open(file); } catch (e) { if (!(e instanceof Say)) throw e; if (!file.size) throw new Say('빈 파일이에요.'); }
    if (it && !it.a) throw new Say('소리가 없는 파일이에요.'); if (it && file.name.toLowerCase().endsWith('.ts')) it = null;
    if (!it || !await it.a.canDecode().catch(() => false)) { const wav = await root.Convert.turn(file, 'wav', 0, tell, () => {}); it = await K.open(new File([wav], file.name)); it.codec = ''; }
    it.rate = await it.a.getSampleRate(); it.ch = Math.min(2, await it.a.getNumberOfChannels()); return it;
  }
  const sink = async it => { const M = await K.bunny(); return new M.AudioSampleSink(it.track); };
  const planes = (f, ch) => Array.from({ length: ch }, (_, c) => { const x = new Float32Array(f.numberOfFrames); f.copyTo(x, { planeIndex: Math.min(c, f.numberOfChannels - 1), format: 'f32-planar' }); return x; });
  // 한 조각의 소리를 rate·ch로 맞춰 준다
  async function* read(it, a, b, rate, ch) {
    const r = rater(it.rate, rate, ch), s = await sink(it); let first = true;
    for await (const f of s.samples(a, b)) { let x; const from = Math.round((a - f.timestamp) * f.sampleRate), n = f.numberOfFrames; try { if (from >= n) continue; x = planes(f, ch); } finally { f.close(); } if (from > 0) x = x.map(p => p.subarray(from)); else if (first && from < 0) x = x.map(p => { const q = new Float32Array(p.length - from); q.set(p, -from); return q; }); first = false; yield r.push(x); }
    const end = r.end(); if (end) yield end;
  }

  api.start = () => {
    const songs = [], wave = $('film'), track = $('track'); let on = 0, look = [0, 1], at = 0, busy = false, stop = null, made = null, sound = null, wantKind = '';
    const say = t => { $('status').textContent = t; }, cur = () => songs[on], x = t => (t - look[0]) / (look[1] - look[0]) * 100, val = id => Number($(id).value), kind = () => $('kind').value;
    const seg = (id, v) => { $(id).value = v; document.querySelectorAll(`[data-seg=${id}] [data-v]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
    const all = () => plan(songs, val('gap')), drop = () => { made = null; $('get').hidden = true; say(''); };
    const gains = () => { const g = $('even').checked && songs.length > 1 ? even(songs.map(s => loud(s.power, 0, s.sec))) : songs.map(() => 1); return g.map(v => v * val('boost')); };
    const changed = () => $('even').checked && songs.length > 1 || val('boost') !== 1 || val('fade-in') > 0 || val('fade-out') > 0;

    // 소리 모양. 1초에 100칸씩 가장 큰 값과 힘을 재 둔다. 재는 동안에도 자를 수 있다
    function scan(it) {
      it.peaks = new Float32Array(Math.ceil(it.sec * BINS) + 1); it.power = new Float32Array(it.peaks.length); const count = new Uint32Array(it.peaks.length);
      return it.ready = (async () => { let seen = performance.now(); try { const s = await sink(it); for await (const f of s.samples()) { if (!songs.some(o => o.peaks === it.peaks)) { f.close(); return; } const [l, r] = planes(f, 2), t = f.timestamp; f.close(); for (let i = 0; i < l.length; i++) { const b = (t + i / it.rate) * BINS | 0; if (b < 0 || b >= it.peaks.length) continue; const v = Math.max(Math.abs(l[i]), Math.abs(r[i])); if (v > it.peaks[b]) it.peaks[b] = v; it.power[b] += (l[i] * l[i] + r[i] * r[i]) / 2; count[b]++; } if (performance.now() - seen > 250) { seen = performance.now(); if (cur()?.peaks === it.peaks) draw(); await new Promise(r => setTimeout(r)); } } } catch (e) { console.warn('소리 모양', e); } for (let i = 0; i < count.length; i++) if (count[i]) it.power[i] /= count[i]; it.scanned = true; if (cur()?.peaks === it.peaks) draw(); })();
    }
    function draw() {
      const it = cur(); if (!it) return; const w = track.clientWidth, h = track.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!w) return; wave.width = w * dpr; wave.height = h * dpr; const g = wave.getContext('2d'), n = Math.floor(w / 3), top = Math.max(.05, it.peaks.reduce((m, p) => Math.max(m, p), 0)); g.scale(dpr, dpr); g.fillStyle = getComputedStyle(wave).color;
      for (let i = 0; i < n; i++) { const a = (look[0] + i / n * (look[1] - look[0])) * BINS | 0, b = Math.max(a + 1, (look[0] + (i + 1) / n * (look[1] - look[0])) * BINS | 0); let p = 0; for (let k = a; k < b && k < it.peaks.length; k++) p = Math.max(p, it.peaks[k]); const y = Math.max(2, p / top * (h - 16)); g.fillRect(i * 3, (h - y) / 2, 2, y); }
    }
    const head = () => { $('head').style.left = x(at) + '%'; $('head').hidden = at < look[0] || at > look[1]; $('now').textContent = clock(at); };
    function paint() {
      const it = cur(); $('edit').hidden = !it; $('songs').hidden = songs.length < 2; if (!it) { document.querySelector('.calc').classList.remove('is-on'); return; }
      const box = $('list'); box.replaceChildren(...songs.map((s, i) => { const li = $('row').content.firstElementChild.cloneNode(true), q = d => li.querySelector(`[data-do=${d}]`), l = kept(s).reduce((n, r) => n + r.b - r.a, 0); li.querySelector('.cs-no').textContent = i + 1; li.querySelector('strong').textContent = s.name; li.querySelector('.file-info').textContent = l < s.sec - .05 ? `${clock(l)} / ${clock(s.sec)}` : clock(s.sec); li.classList.toggle('is-now', i === on); li.querySelector('.cs-pick').setAttribute('aria-pressed', i === on); li.querySelector('.cs-pick').addEventListener('click', () => pick(i)); q('up').disabled = busy || !i; q('down').disabled = busy || i === songs.length - 1; q('del').disabled = busy; const move = d => { const keep = cur(); [songs[i], songs[i + d]] = [songs[i + d], songs[i]]; on = songs.indexOf(keep); drop(); hush(); paint(); $('list').children[i + d].querySelector(`[data-do=${d < 0 ? 'up' : 'down'}]`).focus(); }; q('up').addEventListener('click', () => move(-1)); q('down').addEventListener('click', () => move(1)); q('del').addEventListener('click', () => remove(i)); return li; }));
      const gaps = it.out ? [[it.a, it.b]] : [[0, it.a], [it.b, it.sec]]; $('gaps').replaceChildren(...gaps.filter(([a, b]) => b > a).map(([a, b]) => { const d = I.el('i'); d.style.left = x(a) + '%'; d.style.width = x(b) - x(a) + '%'; return d; }));
      const part = $('part'); part.style.left = x(it.a) + '%'; part.style.width = x(it.b) - x(it.a) + '%'; [it.a, it.b].forEach((t, k) => { const b = part.children[k]; b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', Math.round(it.sec * 10) / 10); b.setAttribute('aria-valuenow', Math.round(t * 10) / 10); b.setAttribute('aria-valuetext', clock(t)); b.setAttribute('aria-label', k ? '끝' : '시작'); });
      if (document.activeElement !== $('from')) $('from').value = clock(it.a); if (document.activeElement !== $('to')) $('to').value = clock(it.b); seg('mode', it.out ? 'out' : 'in');
      const far = look[1] - look[0] < it.sec - .01; $('zoom').hidden = it.sec < 20; $('zoom').setAttribute('aria-pressed', far); $('zoom').lastElementChild.textContent = far ? '전체 보기' : '크게 보기'; $('title').textContent = it.name; $('title').hidden = songs.length < 2; head(); total();
    }
    // 다시 만들지 않고 그대로 옮겨 담을 수 있나: 한 곡에서 한 곳만 남기고, 같은 형식이고, 소리를 바꾸지 않을 때
    const same = () => { const s = songs[0], k = kind(); return songs.length === 1 && kept(s).length === 1 && !changed() && (k === 'mp3' && s.codec === 'mp3' || (k === 'm4a' || k === 'm4r') && s.codec === 'aac'); };
    function total() {
      const { total: t } = all(), k = kind(), ring = k === 'm4r' && t > 30.05; $('len').textContent = clock(t); $('go').disabled = busy || t < .05; $('go').textContent = k === 'm4r' ? '벨소리로 저장' : `${NAME[k]}로 저장`; $('go').hidden = busy || !!made; $('stop').hidden = !busy; $('get').hidden = busy || !made; $('hear').hidden = songs.length < 2 && !changed(); $('rate-box').hidden = k === 'wav' || same(); $('many').hidden = songs.length < 2; $('even-box').hidden = songs.length < 2;
      $('how').textContent = t < .05 ? '남는 곳이 없어요. 고른 곳을 줄여 주세요.' : ring ? '아이폰 벨소리는 30초까지 쓸 수 있어요.' : same() ? '음질은 그대로예요.' : songs.length > 1 ? `${songs.length}곡을 한 파일로 이어요.` : ''; $('fix').hidden = !ring || songs.length > 1 || songs[0].out || busy;
    }
    // 크게 볼 때 보이는 구간을 지금 자리로
    function zoom(c) { const it = cur(), w = Math.min(it.sec, Math.max(8, Math.min(it.sec / 6, 40))); c = Math.max(w / 2, Math.min(it.sec - w / 2, c)); look = [c - w / 2, c + w / 2]; }
    function pick(i) { hush(); on = i; look = [0, cur().sec]; at = cur().a; paint(); draw(); }
    function remove(i) { hush(); songs.splice(i, 1); if (on >= songs.length || i < on) on = Math.max(0, on - 1); drop(); if (songs.length) pick(on); else paint(); }
    function set(k, t) { const it = cur(); t = Math.max(0, Math.min(it.sec, t)); if (it.sec - t < .03) t = it.sec; if (k) it.b = Math.max(t, Math.min(it.sec, it.a + .1)); else it.a = Math.max(0, Math.min(t, it.b - .1)); at = k ? it.b : it.a; drop(); paint(); }

    // ---- 듣기 ----
    const face = () => { const p = sound?.of; for (const [id, name] of [['play', '듣기'], ['hear', '이어서 듣기']]) { $(id).setAttribute('aria-pressed', p === id); $(id).lastElementChild.textContent = p === id ? '멈춤' : name; } };
    function hush() { if (!sound) return; const s = sound; sound = null; s.off = true; s.ctx.close().catch(() => {}); face(); }
    async function listen(id, parts, len, songOf, fx) {
      hush(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* 아이폰 무음 스위치. 없는 브라우저도 있다 */ }
      const ctx = new (root.AudioContext || root.webkitAudioContext)(), me = sound = { of: id, ctx }; face(); ctx.resume(); const rate = ctx.sampleRate; let when = 0, begun = 0;
      const tick = () => { if (me.off) return; if (begun) { const t = ctx.currentTime - begun; if (t >= 0) { const w = where(parts, Math.min(t, len)); if (w) { const i = songOf(w.song); if (i !== on) { on = i; look = [0, cur().sec]; at = w.t; paint(); draw(); } at = w.t; if ((at < look[0] || at > look[1]) && look[1] - look[0] < cur().sec - .01) { zoom(at + (look[1] - look[0]) * .4); paint(); draw(); } head(); } if (t >= len) { hush(); return; } } } requestAnimationFrame(tick); }; tick();
      try { for await (const b of mix(parts, len, p => read(songs[songOf(p.song)], p.a, p.b, rate, 2), { rate, ch: 2, ...fx })) { if (me.off) return; const buf = ctx.createBuffer(2, b[0].length, rate), n = ctx.createBufferSource(); buf.copyToChannel(b[0], 0); buf.copyToChannel(b[1], 1); n.buffer = buf; n.connect(ctx.destination); if (!begun) begun = when = ctx.currentTime + .12; if (when < ctx.currentTime) { begun += ctx.currentTime + .05 - when; when = ctx.currentTime + .05; } n.start(when); when += buf.duration; while (!me.off && when - ctx.currentTime > 2) await new Promise(r => setTimeout(r, 120)); } }
      catch (e) { if (!me.off) { console.warn(e); hush(); say('이 부분을 들려주지 못했어요.'); } }
    }
    // 고른 곡만. 표시 줄이 고른 곳 안이면 거기부터 듣는다
    $('play').addEventListener('click', () => {
      if (sound?.of === 'play') return hush(); const it = cur(), i = on, rows = kept(it); if (!rows.length) return; const from = rows.some(r => at >= r.a - .01 && at < r.b - .1) ? at : (rows.find(r => r.a > at) || rows[0]).a, left = rows.filter(r => r.b > from + .05).map(r => ({ ...r, a: Math.max(r.a, from) })), p = plan([{ sec: it.sec, a: 0, b: it.sec }]); p.parts = left.map((r, k) => ({ song: 0, a: r.a, b: r.b, len: r.b - r.a, lap: k < left.length - 1 ? SEAM : 0, rest: 0 })); let t = 0; for (const q of p.parts) { q.at = t; t += q.len - q.lap; }
      listen('play', p.parts, t, () => i, {});
    });
    $('hear').addEventListener('click', async () => { if (sound?.of === 'hear') return hush(); if ($('even').checked) { say('소리 크기 재는 중'); await Promise.all(songs.map(s => s.ready)); say(''); } const p = all(); if (p.total > .05) listen('hear', p.parts, p.total, i => i, { in: val('fade-in'), out: val('fade-out'), gain: gains() }); });
    addEventListener('keydown', e => { if (e.key === ' ' && cur() && !busy && (e.target === document.body || e.target === track)) { e.preventDefault(); $('play').click(); } });

    // ---- 자르기 ----
    const time = e => { const q = track.getBoundingClientRect(); return look[0] + (e.clientX - q.left) / q.width * (look[1] - look[0]); };
    $('strip').addEventListener('pointerdown', e => {
      if (!cur() || busy || e.button) return; hush(); e.preventDefault(); const b = e.target.closest('.clip-grip'), id = e.pointerId; let go;
      if (b) { const k = Number(b.dataset.k), off = time(e) - (k ? cur().b : cur().a); b.focus({ preventScroll: true }); go = v => set(k, time(v) - off); } else { track.focus({ preventScroll: true }); go = v => { at = Math.max(0, Math.min(cur().sec, time(v))); head(); }; go(e); }
      const move = v => { if (v.pointerId === id) go(v); }, end = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    $('strip').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key]; if (!d || !cur() || busy) return; e.preventDefault(); hush(); const b = e.target.closest('.clip-grip'), n = d * (e.shiftKey ? 1 : .1); if (!b) { at = Math.max(0, Math.min(cur().sec, at + n)); return head(); } const k = Number(b.dataset.k); set(k, (k ? cur().b : cur().a) + n); });
    ['from', 'to'].forEach((id, k) => { const e = $(id); e.addEventListener('change', () => { const t = seconds(e.value); if (t === null) { say('시간은 1:30.5처럼 분:초로 적어 주세요.'); e.value = clock(k ? cur().b : cur().a); return; } e.blur(); hush(); set(k, t); }); e.addEventListener('keydown', v => { if (v.key === 'Enter') { v.preventDefault(); e.blur(); } }); });
    document.querySelectorAll('[data-nudge]').forEach(b => b.addEventListener('click', () => { hush(); const k = Number(b.dataset.k); set(k, (k ? cur().b : cur().a) + Number(b.dataset.nudge)); }));
    document.querySelectorAll('[data-here]').forEach(b => b.addEventListener('click', () => { const k = Number(b.dataset.here), t = at, s = cur(); hush(); if (k ? t <= s.a + .1 : t >= s.b - .1) { if (k) s.a = Math.max(0, t - 1); else s.b = Math.min(s.sec, t + 1); } set(k, t); }));
    $('zoom').addEventListener('click', () => { const it = cur(); if (look[1] - look[0] < it.sec - .01) look = [0, it.sec]; else zoom(at); paint(); draw(); });
    $('mode').addEventListener('input', () => { if (!cur()) return; const v = $('mode').value === 'out'; if (v === !!cur().out) return; cur().out = v; if (v && cur().a <= 0 && cur().b >= cur().sec) { cur().a = cur().sec / 3; cur().b = cur().sec * 2 / 3; } hush(); drop(); paint(); });
    $('quiet').addEventListener('click', async () => { const it = cur(); if (!it.scanned) { say('소리 재는 중'); await it.ready; say(''); } const r = trim(it.peaks, it.sec); hush(); it.out = false; it.a = r.a; it.b = r.b; at = r.a; drop(); paint(); say(r.a < .06 && r.b > it.sec - .06 ? '앞뒤에 조용한 곳이 없어요.' : `앞 ${clock(r.a)}, 뒤 ${clock(it.sec - r.b)}를 뺐어요.`); });
    $('twice').addEventListener('click', () => { hush(); const s = cur(); songs.splice(on + 1, 0, { ...s, out: false, a: s.b < s.sec - 1 ? s.b : 0, b: s.sec }); drop(); pick(on + 1); });
    $('fix').addEventListener('click', () => { hush(); const s = songs[0]; s.b = Math.min(s.sec, s.a + 30); drop(); paint(); });
    ['kind', 'rate', 'gap', 'fade-in', 'fade-out', 'boost', 'even'].forEach(k => ['input', 'change'].forEach(t => $(k).addEventListener(t, () => { if (sound?.of === 'hear') hush(); if (k === 'kind') wantKind = kind(); drop(); if (cur()) total(); }))); addEventListener('resize', () => draw()); document.fonts?.ready.then(() => cur() && draw());

    // ---- 넣기와 저장 ----
    I.drop(async files => {
      if (busy) return; busy = true; hush(); $('errs').replaceChildren(); const first = songs.length; $('opening').hidden = false;
      for (const f of files) try { if (songs.length >= 30) throw new Say('한 번에 30곡까지 이을 수 있어요.'); $('opening').textContent = '여는 중이에요'; const it = await open(f, (p, more = '') => { $('opening').textContent = more ? more.replace(' · ', '') : `여는 중이에요 ${Math.floor(p * 100)}%`; }); const s = { name: it.name, a: 0, b: it.sec, sec: it.sec, out: false, codec: it.codec, rate: it.rate, ch: it.ch, input: it.input, file: it.file, track: it.a, bits: it.sound }; songs.push(s); }
      catch (e) { if (!(e instanceof Say)) console.warn(e); $('errs').append(I.banner(f.name + ': ' + (e instanceof Say ? e.message : '파일을 열지 못했어요.'))); }
      $('opening').hidden = true; busy = false; drop(); if (!songs.length) { document.querySelector('.calc').classList.remove('is-on'); return; }
      if (!wantKind) { const c = songs[0].codec; seg('kind', songs.length === 1 && c === 'aac' ? 'm4a' : 'mp3'); } for (const s of songs) if (!s.peaks) scan(s); pick(first < songs.length ? first : on);
    });
    async function make(tell, halt) {
      const M = await K.bunny(), k = kind(), p = all(), s0 = songs[0]; let wake = null; try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { /* 화면 꺼짐 막기를 못 해도 저장은 된다 */ }
      try {
        if (same()) { const b = await K.carry(M, s0.track, s0.codec, k === 'mp3' ? new M.Mp3OutputFormat() : new M.Mp4OutputFormat({ fastStart: 'in-memory' }), kept(s0)[0], s0.bits * p.total / 8, tell, halt); return b instanceof Blob ? b : new Blob([b]); }
        if ($('even').checked && songs.length > 1) await Promise.all(songs.map(s => s.ready)); const rates = [...new Set(songs.map(s => s.rate))], rate = rates.length === 1 && [32000, 44100, 48000].includes(rates[0]) ? rates[0] : Math.max(...rates) === 44100 ? 44100 : 48000, ch = Math.max(...songs.map(s => s.ch)), kbps = val('rate') * 1000; let off = false; halt(() => { off = true; });
        const aac = (k === 'm4a' || k === 'm4r') && await M.canEncodeAudio('aac', { numberOfChannels: ch, sampleRate: rate }), wav = k === 'wav' || k !== 'mp3' && !aac; if (k === 'mp3') await K.mp3();
        const est = p.total * (wav ? rate * ch * 2 : kbps / 8), big = est > 2e8 ? root.Media.inside.pages(M) : null, target = big ? big.target : new M.BufferTarget(), out = new M.Output({ format: wav ? new M.WavOutputFormat() : k === 'mp3' ? new M.Mp3OutputFormat() : new M.Mp4OutputFormat({ fastStart: big ? false : 'in-memory' }), target }), src = new M.AudioSampleSource(wav ? { codec: 'pcm-s16' } : { codec: k === 'mp3' ? 'mp3' : 'aac', quality: new M.Quality({ bitrate: kbps }) });
        out.addAudioTrack(src); await out.start(); let n = 0; const size = p.total * rate;
        try { for await (const b of mix(p.parts, p.total, q => read(songs[q.song], q.a, q.b, rate, ch), { rate, ch, in: val('fade-in'), out: val('fade-out'), gain: gains() })) { if (off) throw Error('halt'); const m = b[0].length, data = new Float32Array(m * ch); b.forEach((c, i) => data.set(c, i * m)); const f = new M.AudioSample({ data, format: 'f32-planar', numberOfChannels: ch, sampleRate: rate, timestamp: n / rate }); await src.add(f); f.close(); n += m; tell(Math.min(.99, n / size)); } src.close(); await out.finalize(); } catch (e) { await out.cancel().catch(() => {}); throw e; }
        let blob = big ? big.blob() : new Blob([target.buffer]); if (wav && k !== 'wav') blob = new Blob([await root.Convert.turn(new File([blob], 'a.wav'), 'm4a', val('rate'), tell, halt)]); return blob;
      } finally { wake?.release().catch(() => {}); }
    }
    const save = () => I.save(made.blob, made.name);
    $('go').addEventListener('click', async () => {
      if (busy || !cur()) return; hush(); busy = true; let halted = false; const bar = $('bar'), i = bar.firstElementChild; bar.hidden = false; i.style.width = 0; paint(); const from = performance.now();
      try {
        const k = kind(), blob = await make((p, more = '') => { i.style.width = p * 100 + '%'; const t = (performance.now() - from) / 1000, left = p > .03 && t > 2 ? t / p * (1 - p) : 0; say(`${Math.floor(p * 100)}%${left > 1 ? ` · ${root.Media.clock(left)} 남음` : ''}${more}`); }, f => { stop = () => { halted = true; f(); }; }); if (halted) throw Error('halt');
        const base = safeName(songs[0].name.replace(/\.[^.]+$/, ''), '소리'); made = { blob: blob.slice(0, blob.size, TYPE[k]), name: `${base}_${songs.length > 1 ? '합침' : '자름'}.${k}` }; busy = false; save(); say(`${size(blob.size)} · 저장했어요`);
      } catch (e) { busy = false; if (halted) say('멈췄어요.'); else { if (!(e instanceof Say)) console.warn(e); say(e instanceof Say ? e.message : '저장하지 못했어요. 크롬이나 엣지에서 다시 해 보세요.'); } }
      stop = null; bar.hidden = true; const t = $('status').textContent; paint(); say(t);
    });
    $('stop').addEventListener('click', () => stop?.()); $('get').addEventListener('click', save); addEventListener('beforeunload', e => { if (busy) e.preventDefault(); }); addEventListener('pagehide', hush);
    root.CutUI = { songs, get cur() { return cur(); }, all, get busy() { return busy; }, get playing() { return !!sound; } }; face();
  };
  root.CutSound = api;
})(globalThis);
