// 동영상 자르기, 움짤 만들기, 화면 녹화 뒤 다듬기가 함께 쓰는 편집 화면. 파일은 이 기기 안에서만 처리한다
// 자른 곳이 모두 장면의 첫 장(키프레임)이면 다시 압축하지 않고 그대로 옮겨 담는다(site/media.js의 mediabunny)
(root => {
  const round = (n, k = 1000) => Math.round(n * k) / k, even = n => Math.max(2, Math.round(n / 2) * 2);
  // '1:03.2'. 0.1초까지 보인다
  const clock = s => { const t = Math.max(0, Math.round(s * 10)), h = t / 36000 | 0, m = t % 36000 / 600 | 0, r = t % 600 / 10, p = n => String(n).padStart(2, '0'); return `${h ? h + ':' + p(m) : m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
  // 고른 곳들(겹치면 하나로)과 남길 곳. out이면 고른 곳을 빼고 나머지를 남긴다
  function kept(ranges, out, sec) {
    const on = []; for (const r of [...ranges].sort((x, y) => x.a - y.a)) { const l = on[on.length - 1]; if (l && r.a <= l.b + .001) l.b = Math.max(l.b, r.b); else on.push({ a: r.a, b: r.b }); }
    if (!out) return on.filter(r => r.b - r.a > .03); const left = []; let at = 0; for (const r of on) { left.push({ a: at, b: r.a }); at = r.b; } left.push({ a: at, b: sec }); return left.filter(r => r.b - r.a > .03);
  }
  const span = list => list.reduce((n, r) => n + r.b - r.a, 0);
  // t에서 가장 가까운 키프레임(둘씩 줄여 찾는다)
  function key(keys, t) { let a = 0, b = keys.length - 1; if (b < 0) return null; while (a < b) { const m = a + b + 1 >> 1; if (keys[m] <= t) a = m; else b = m - 1; } return a + 1 < keys.length && keys[a + 1] - t < t - keys[a] ? keys[a + 1] : keys[a]; }
  // 다시 압축하지 않아도 되는지: 조각마다 시작이 키프레임이거나 첫 장보다 앞이면 된다. 아니면 옮길 곳을 알려 준다
  const EPS = .021, clean = (list, keys) => keys.length > 0 && list.every(r => r.a <= keys[0] + EPS || Math.abs(key(keys, r.a) - r.a) <= EPS);
  // 화면 비율로 자를 네모. 가운데에서 가장 크게
  function box(ratio, w, h) { const k = ratio || w / h, W = Math.min(w, h * k), H = W / k; return { x: (w - W) / 2, y: (h - H) / 2, w: W, h: H }; }
  // 저장할 네모는 짝수 크기로 화면 안에 둔다
  function cut(c, w, h) { const W = Math.min(even(c.w), w - w % 2), H = Math.min(even(c.h), h - h % 2); return { left: Math.max(0, Math.min(w - W, Math.round(c.x))), top: Math.max(0, Math.min(h - H, Math.round(c.y))), width: W, height: H }; }
  // 움짤에 넣을 장면의 시각들. 남긴 조각을 이어서 초당 fps장
  function shots(list, fps) { const n = Math.max(1, Math.round(span(list) * fps)), out = []; let i = 0, gone = 0; for (let k = 0; k < n; k++) { let t = k / fps - gone; while (i < list.length - 1 && t >= list[i].b - list[i].a - 1e-6) { t -= list[i].b - list[i].a; gone += list[i].b - list[i].a; i++; } out.push(Math.min(list[i].b - .001, list[i].a + Math.max(0, t))); } return out; }
  // H.264 한 장을 조각(NAL)으로 나눈다. 조각마다 앞에 길이 4바이트가 있다
  function nals(d) { const out = []; for (let at = 0; at < d.length;) { if (at + 5 > d.length) return []; const n = d[at] * 2 ** 24 + (d[at + 1] << 16 | d[at + 2] << 8 | d[at + 3]); if (n <= 0 || at + 4 + n > d.length) return []; out.push(d.subarray(at + 4, at + 4 + n)); at += 4 + n; } return out; }
  const sets = d => nals(d).filter(n => (n[0] & 31) === 7 || (n[0] & 31) === 8), bare = d => { const list = nals(d), keep = list.filter(n => (n[0] & 31) !== 7 && (n[0] & 31) !== 8); if (!keep.length || keep.length === list.length) return d; const out = new Uint8Array(keep.reduce((n, k) => n + 4 + k.length, 0)); let at = 0; for (const k of keep) { new DataView(out.buffer).setUint32(at, k.length); out.set(k, at + 4); at += 4 + k.length; } return out; };
  // 크기 정보를 장마다 넣은 avc3는 아이폰과 맥의 재생기가 못 연다. 크기 정보를 머리말(avcC)로 옮겨 avc1로 바꾼다
  function avc1(config, first) { const list = sets(first), sps = list.filter(n => (n[0] & 31) === 7), pps = list.filter(n => (n[0] & 31) === 8); if (!sps.length || !pps.length) return null; const s = sps[0], put = l => l.flatMap(n => [n.length >> 8, n.length & 255, ...n]), high = [100, 110, 122, 144].includes(s[1]) ? [0xfd, 0xf8, 0xf8, 0] : []; return { ...config, codec: 'avc1.' + [...s.subarray(1, 4)].map(b => b.toString(16).padStart(2, '0')).join(''), description: Uint8Array.from([1, s[1], s[2], s[3], 0xff, 0xe0 | sps.length, ...put(sps), pps.length, ...put(pps), ...high]) }; }
  const api = { nals, sets, bare, avc1, clock, kept, span, key, clean, box, cut, shots }; if (typeof module !== 'undefined') { module.exports = api; return; }

  const $ = id => document.getElementById(id), I = root.Papers.inside, { size, safeName } = root.Papers, { bunny, open, pages, seconds, clock: hms } = { ...root.Media, ...root.Media.inside }, Say = I.Say;

  // ---- 저장 ----
  const MP4 = ['avc', 'hevc'], SOUND = ['aac', 'mp3', 'ac3', 'eac3'];
  // 어떻게 저장할지. copy면 다시 압축하지 않는다
  async function way(it, list, crop, mute) {
    const M = await bunny(), mp4 = /\.(mp4|m4v|mov)$/i.test(it.name) || it.mp4, fit = MP4.includes(it.vcodec) || mp4 && it.vcodec, can = typeof VideoEncoder !== 'undefined' && it.can && await M.canEncodeVideo('avc', { width: 1280, height: 720 });
    const why = crop ? 'crop' : it.mixed ? 'mixed' : !clean(list, it.keys) ? 'mid' : !fit ? 'type' : ''; if (!why || !can && !crop && !it.mixed) return { copy: true, webm: !fit, why: can ? '' : why }; return { copy: false, why, can };
  }
  // 두 줄(영상, 소리)을 시간 순서로 번갈아 넣는다. 한쪽만 먼저 넣으면 나머지를 기다리며 메모리에 쌓인다
  async function weave(lines, each) { const now = await Promise.all(lines.map(l => l.it.next())); for (;;) { let k = -1; now.forEach((n, i) => { if (!n.done && (k < 0 || n.value.at < now[k].value.at)) k = i; }); if (k < 0) return; await lines[k].put(now[k].value); each(now[k].value.at); now[k] = await lines[k].it.next(); } }
  async function movie(it, list, { crop, mute }, w, tell, halt) {
    const M = await bunny(), a = !mute && it.a, total = span(list), big = it.file.size * total / it.sec > 1.5e8, target = big ? pages(M) : new M.BufferTarget(), aac = a && !(w.copy && SOUND.includes(it.codec)) && !w.webm && it.sound && await a.canDecode() && await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000 });
    const out = new M.Output({ format: w.webm ? new M.WebMOutputFormat() : new M.Mp4OutputFormat({ fastStart: big ? false : 'in-memory' }), target: big ? target.target : target }), stopped = () => { if (halt()) throw Error('halt'); };
    let vs, W = it.w, H = it.h, moved = ''; const starts = [];
    if (w.copy) { vs = new M.EncodedVideoPacketSource(it.vcodec); out.addVideoTrack(vs, { rotation: await it.v.getRotation(), flip: await it.v.getFlip() }); }
    else {
      const c = crop ? cut(crop, it.w, it.h) : null; if (c) { W = c.width; H = c.height; } W = even(W); H = even(H); const now = Math.max(it.file.size * 8 / it.sec - (it.sound || 0), 3e5), pick = () => Math.round(Math.min(W * H * it.fps * .22, Math.max(W * H * it.fps * .06, now * (it.vcodec === 'avc' ? 1.15 : 1.7) * (W * H / it.w / it.h)))); let quality = new M.Quality({ bitrate: pick() });
      // 기기가 이만한 크기를 못 만들면 풀HD까지 줄인다
      if (!await M.canEncodeVideo('avc', { width: W, height: H, quality })) { const k = Math.min(1, 1920 / Math.max(W, H)); W = even(W * k); H = even(H * k); quality = new M.Quality({ bitrate: pick() }); moved = ` · ${W} × ${H}로 줄임`; }
      vs = new M.VideoSampleSource({ codec: 'avc', quality, keyFrameInterval: 2, sizeChangeBehavior: 'fill' }); vs.crop = c; out.addVideoTrack(vs);
    }
    const as = !a ? null : aac ? new M.AudioSampleSource({ codec: 'aac', quality: new M.Quality({ bitrate: Math.max(96000, Math.min(192000, Math.round((it.sound || 128000) * 1.1 / 1000) * 1000)) }) }) : new M.EncodedAudioPacketSource(it.codec); if (as) out.addAudioTrack(as); await out.start();
    // 조각마다 실제로 시작하는 곳과 결과에서 놓일 곳. 그대로 옮길 때는 키프레임에서 시작한다
    // B프레임 때문에 끝을 조금 넘어 들어가는 장까지의 끝. 다음 조각과 소리를 여기에 맞춘다
    async function tail(sink, t) { let p = await sink.getKeyPacket(t, { metadataOnly: true }) || await sink.getFirstKeyPacket({ metadataOnly: true }), end = t, over = t, n = 0; while (p && n <= 16) { if (p.timestamp < t - 1e-4) { end = over; n = 0; } else { over = Math.max(over, p.timestamp + p.duration); n++; } p = await sink.getNextPacket(p, { metadataOnly: true }); } return end; }
    let at = 0; const psink = new M.EncodedPacketSink(it.v); for (const r of list) { const k = w.copy ? await psink.getKeyPacket(r.a + EPS, { verifyKeyPackets: true }) || await psink.getFirstKeyPacket({ verifyKeyPackets: true }) : null, from = k ? k.timestamp : r.a; const to = k ? await tail(psink, r.b) : r.b; starts.push({ from, to: r.b, end: to, at, k }); at += to - from; }
    // 그대로 옮기기: 뒤에 나오는 장이 앞 장을 그릴 때 쓰이기도 해서(B프레임) tail이 정한 끝까지 넣는다
    async function* vcopy() { let dc = await it.v.getDecoderConfig(), strip = false; if (/^avc3/.test(dc.codec) && !it.mixed) { const one = avc1(dc, starts[0].k.data); if (one) { dc = one; strip = true; } } for (const s of starts) { let n = 0; for await (const p of psink.packets(s.k, undefined, { verifyKeyPackets: true })) { if (p.timestamp < s.from) continue; if (p.timestamp >= s.end - 1e-4) { if (++n > 16) break; continue; } n = 0; yield { at: p.timestamp - s.from + s.at, p: strip ? p.clone({ data: bare(p.data) }) : p, dc }; } } }
    async function* vmake() { const sink = new M.VideoSampleSink(it.v); for (const s of starts) for await (const f of sink.samples(s.from, s.to)) { const t = Math.max(f.timestamp, s.from); yield { at: t - s.from + s.at, f, dur: Math.min(s.to, f.timestamp + f.duration) - t }; } }
    async function* acopy() { const sink = new M.EncodedPacketSink(it.a), dc = await it.a.getDecoderConfig(); let last = -1; for (const s of starts) { const k = await sink.getPacket(s.from) || await sink.getFirstPacket(); if (k) for await (const p of sink.packets(k)) { if (p.timestamp >= s.end) break; const at = p.timestamp - s.from + s.at; if (p.timestamp < s.from - .005 || at <= last) continue; last = Math.max(0, at); yield { at: last, p, dc }; } } }
    async function* amake() { const sink = new M.AudioSampleSink(it.a); for (const s of starts) for await (const f of sink.samples(s.from, s.to)) { const a = Math.max(0, Math.round((s.from - f.timestamp) * f.sampleRate)), b = Math.min(f.numberOfFrames, Math.round((s.to - f.timestamp) * f.sampleRate)); if (b <= a) { f.close(); continue; } let g = f; if (a || b < f.numberOfFrames) { g = f.trim(a, b); f.close(); } yield { at: Math.max(0, f.timestamp + a / f.sampleRate - s.from + s.at), f: g }; } }
    let pen; const draw = f => { if (!pen) { pen = I.canvas(W, H); pen.g = pen.getContext('2d', { alpha: false }); } const g = pen.g, c = vs.crop || { left: 0, top: 0, width: it.w, height: it.h }, kx = W / c.width, ky = H / c.height; let k = Math.min(it.w / f.displayWidth, it.h / f.displayHeight), dw = f.displayWidth * k, dh = f.displayHeight * k; g.fillRect(0, 0, W, H); f.draw(g, ((it.w - dw) / 2 - c.left) * kx, ((it.h - dh) / 2 - c.top) * ky, dw * kx, dh * ky); return pen; };
    const plain = !w.copy && !vs.crop && W === it.w && H === it.h && !await it.v.getRotation() && !await it.v.getFlip();
    const lines = [{ it: w.copy ? vcopy() : vmake(), put: async v => { if (v.p) await vs.add(v.p.clone({ timestamp: v.at }), { decoderConfig: v.dc }); else { let f = v.f; if (plain && f.displayWidth === W && f.displayHeight === H) { f.setTimestamp(v.at); } else { f = new M.VideoSample(draw(v.f), { timestamp: v.at, duration: Math.max(.001, v.dur) }); v.f.close(); } await vs.add(f); f.close(); } } }];
    if (as) lines.push({ it: aac ? amake() : acopy(), put: async v => { if (v.p) await as.add(v.p.clone({ timestamp: v.at }), { decoderConfig: v.dc }); else { v.f.setTimestamp(v.at); await as.add(v.f); v.f.close(); } } });
    try { await weave(lines, t => { stopped(); tell(Math.min(.99, t / total)); }); vs.close(); as?.close(); await out.finalize(); stopped(); } catch (e) { await out.cancel().catch(() => {}); throw e; }
    const type = w.webm ? 'video/webm' : 'video/mp4', blob = big ? target.blob(type) : new Blob([target.buffer], { type }); return { blob, ext: w.webm ? '.webm' : '.mp4', say: `${size(blob.size)} · ${hms(total)}${moved}` };
  }
  // 시각마다 그림을 하나씩 준다. WebCodecs가 없으면 화면 밖 <video>를 옮겨 가며 찍는다
  async function* pictures(it, times, w, h, crop) {
    if (it.can) { const M = await bunny(), c = crop ? cut(crop, it.w, it.h) : null, sink = new M.CanvasSink(it.v, { width: w, height: h, fit: 'contain', poolSize: 2, ...(c ? { crop: c } : {}) }); let old = null; for await (const x of sink.canvasesAtTimestamps(times)) { if (x) old = x.canvas; yield old; } return; }
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = it.url; await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Say('이 브라우저가 못 읽는 영상이에요. 크롬이나 엣지에서 다시 해 보세요.')); });
    const c = I.canvas(w, h), g = c.getContext('2d'), b = crop || { x: 0, y: 0, w: it.w, h: it.h }; for (const t of times) { await new Promise(r => { v.onseeked = r; v.currentTime = t; setTimeout(r, 3000); }); g.drawImage(v, b.x, b.y, b.w, b.h, 0, 0, w, h); yield c; } v.src = '';
  }
  // 움짤. 색은 고르게 뽑은 열두 장에서 먼저 고른다. 한 장씩 일꾼에게 넘기고 답을 기다려 메모리가 쌓이지 않는다
  async function gif(it, times, cs, w, h, crop, tell, halt) {
    const worker = new Worker('/gif.js'), ask = (m, move = []) => new Promise((ok, no) => { worker.onmessage = e => ok(e.data); worker.onerror = () => no(Error('gif')); worker.postMessage(m, move); }), c = I.canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }), read = p => { g.drawImage(p, 0, 0, w, h); return g.getImageData(0, 0, w, h).data.buffer; };
    try {
      const pick = times.length <= 12 ? times : Array.from({ length: 12 }, (_, i) => times[Math.floor((i + .5) * times.length / 12)]), first = []; for await (const p of pictures(it, pick, w, h, crop)) { if (halt()) throw Error('halt'); if (p) first.push(read(p)); } if (!first.length) throw Error('empty'); await ask({ start: first, w, h }, first);
      const sizes = []; let i = 0; for await (const p of pictures(it, times, w, h, crop)) { if (halt()) throw Error('halt'); const b = read(p); sizes.push(await ask({ frame: b, cs: cs[i++] }, [b])); tell(i / times.length); } return { blob: await ask({ end: 1 }), sizes };
    } finally { worker.terminate(); I.free(c); }
  }

  // ---- 화면 ----
  // o: { name(파일 이름을 돌려준다), saved(저장한 뒤 부른다) } → { load(file, 더할 것) }
  api.mount = (o = {}) => {
    const view = $('view'), track = $('track'), film = $('film'); let it = null, ranges = [], on = 0, look = null, crop = null, made = null, busy = false, stop = false, turn = 0, playing = false;
    const say = t => { $('status').textContent = t; }, out = () => $('mode').value === 'out', isGif = () => $('kind').value === 'gif', list = () => kept(ranges, out(), it.sec), x = t => (t - look[0]) / (look[1] - look[0]) * 100;
    const width = () => { const w = crop ? crop.w : it.w, h = crop ? crop.h : it.h, want = Math.min(Number($('gw').value), Math.round(w)); return [even(want), even(want * h / w)]; };
    // 남길 곳만 이어서 보여 준다
    const seek = t => { t = Math.max(0, Math.min(it.sec - .01, t)); it.at = t; if (it.plays) { if (view.seeking) it.next = t; else view.currentTime = t; } head(); };
    view.addEventListener('seeked', () => { if (it?.next != null) { const t = it.next; it.next = null; view.currentTime = t; } });
    function head() { if (!it) return; $('head').style.left = x(it.at) + '%'; $('now').textContent = clock(it.at); }
    function run() { if (!playing) return; const t = view.currentTime, l = list(), p = l.find(r => t < r.b - .02); if (!p) { pause(); seek(l.length ? l[0].a : 0); return; } if (t < p.a - .05) view.currentTime = p.a; it.at = view.currentTime; head(); requestAnimationFrame(run); }
    function pause() { playing = false; view.pause(); face(); }
    const face = () => { $('play').setAttribute('aria-pressed', playing); $('play').lastElementChild.textContent = playing ? '멈춤' : '재생'; };
    async function play() { if (!it?.plays) return; if (playing) return pause(); const l = list(); if (!l.length) return; if (!l.some(r => it.at >= r.a - .05 && it.at < r.b - .1)) { it.at = (l.find(r => r.a > it.at) || l[0]).a; view.currentTime = it.at; } playing = true; face(); try { await view.play(); } catch (e) { return pause(); } run(); }
    $('play').addEventListener('click', play); view.addEventListener('click', () => { if (!crop) play(); }); addEventListener('keydown', e => { if (e.key === ' ' && it && (e.target === document.body || e.target === track)) { e.preventDefault(); play(); } });

    // 필름 줄: 보이는 구간만큼 그림을 채운다
    async function reel(keep) {
      const me = ++turn, w = track.clientWidth, h = track.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!w) return; let old = null; if (keep && film.width > 1) { old = I.canvas(film.width, film.height); old.getContext('2d').drawImage(film, 0, 0); } film.width = w * dpr; film.height = h * dpr; const g = film.getContext('2d'); if (old) g.drawImage(old, 0, 0, film.width, film.height); const tw = Math.max(28, Math.min(w, h * it.w / it.h)), n = Math.ceil(w / tw), times = Array.from({ length: n }, (_, i) => Math.min(it.sec - .01, look[0] + (i + .5) * tw / w * (look[1] - look[0])));
      try { let i = 0; for await (const p of pictures(it, times, even(tw * dpr), even(h * dpr))) { if (me !== turn) return; if (p) g.drawImage(p, i * tw * dpr, 0, tw * dpr + 1, h * dpr); i++; } } catch (e) { /* 그림이 없어도 시간으로 자를 수 있다 */ }
    }
    function paint() {
      const l = list(), gaps = []; let at = 0; for (const r of l) { if (r.a > at) gaps.push([at, r.a]); at = r.b; } if (at < it.sec) gaps.push([at, it.sec]);
      $('gaps').replaceChildren(...gaps.map(([a, b]) => { const d = I.el('i'); d.style.left = x(a) + '%'; d.style.width = x(b) - x(a) + '%'; return d; }));
      // 손잡이는 다시 만들지 않는다(끄는 중에 사라지면 놓친다)
      const box = $('parts'); while (box.children.length > ranges.length) box.lastChild.remove(); while (box.children.length < ranges.length) box.append(part());
      ranges.forEach((r, i) => { const d = box.children[i]; d.dataset.i = i; d.classList.toggle('is-on', i === on); d.style.left = x(r.a) + '%'; d.style.width = x(r.b) - x(r.a) + '%'; [r.a, r.b].forEach((t, k) => { const b = d.children[k]; b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', round(it.sec, 10)); b.setAttribute('aria-valuenow', round(t, 10)); b.setAttribute('aria-valuetext', clock(t)); b.setAttribute('aria-label', (ranges.length > 1 ? `${i + 1}번째 조각 ` : '') + (k ? '끝' : '시작')); }); });
      const r = ranges[on]; if (document.activeElement !== $('from')) $('from').value = clock(r.a); if (document.activeElement !== $('to')) $('to').value = clock(r.b); $('less').hidden = ranges.length < 2; $('zoom').hidden = it.sec < 45; $('zoom').setAttribute('aria-pressed', look[1] - look[0] < it.sec - .01); $('zoom').lastElementChild.textContent = look[1] - look[0] < it.sec - .01 ? '전체 보기' : '크게 보기'; frame(); head(); tellAll();
    }
    function part() { const d = I.el('div', 'clip-part'); for (const k of [0, 1]) { const b = I.el('button', 'clip-grip'); b.type = 'button'; b.setAttribute('role', 'slider'); b.dataset.k = k; d.append(b); } return d; }
    // 시작과 끝을 옮긴다. 끌 때는 여섯 점 안의 키프레임에 붙여 화질을 그대로 둘 수 있게 한다
    function set(i, k, t, snap) {
      const r = ranges[i], pull = snap ? (look[1] - look[0]) / track.clientWidth * 6 : 0; t = Math.max(0, Math.min(it.sec, t)); const start = k === 0 !== out(); if (pull && start && it.keys.length) { const q = key(it.keys, t); if (Math.abs(q - t) <= pull) t = q <= it.keys[0] + EPS ? 0 : q; } if (it.sec - t < .03) t = it.sec;
      if (k) r.b = Math.max(t, Math.min(it.sec, r.a + .1)); else r.a = Math.max(0, Math.min(t, r.b - .1)); drop(); seek(k ? r.b - .02 : r.a); paint();
    }
    const when = e => { const q = track.getBoundingClientRect(); return look[0] + (e.clientX - q.left) / q.width * (look[1] - look[0]); };
    $('strip').addEventListener('pointerdown', e => {
      if (!it || busy || e.button) return; pause(); const b = e.target.closest('.clip-grip'), id = e.pointerId; e.preventDefault(); let go;
      if (b) { const i = Number(b.parentNode.dataset.i), k = Number(b.dataset.k), off = when(e) - (k ? ranges[i].b : ranges[i].a); on = i; b.focus({ preventScroll: true }); go = v => set(i, k, when(v) - off, true); paint(); }
      else { const t = when(e), i = ranges.findIndex(r => t >= r.a && t <= r.b); if (i >= 0 && i !== on) { on = i; paint(); } track.focus({ preventScroll: true }); go = v => seek(when(v)); go(e); }
      const move = v => { if (v.pointerId === id) go(v); }, end = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    $('strip').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key]; if (!d || !it || busy) return; e.preventDefault(); const b = e.target.closest('.clip-grip'), n = d * (e.shiftKey ? 1 : .1); if (!b) return seek(it.at + n); on = Number(b.parentNode.dataset.i); const k = Number(b.dataset.k); set(on, k, (k ? ranges[on].b : ranges[on].a) + n); });
    ['from', 'to'].forEach((id, k) => { const e = $(id); e.addEventListener('change', () => { const t = seconds(e.value); if (t === null) { say('시간은 1:30.5처럼 분:초로 적어 주세요.'); e.value = clock(k ? ranges[on].b : ranges[on].a); return; } say(''); e.blur(); set(on, k, t); }); e.addEventListener('keydown', v => { if (v.key === 'Enter') e.blur(); }); });
    document.querySelectorAll('[data-nudge]').forEach(b => b.addEventListener('click', () => { const k = Number(b.dataset.k); set(on, k, (k ? ranges[on].b : ranges[on].a) + Number(b.dataset.nudge)); }));
    document.querySelectorAll('[data-here]').forEach(b => b.addEventListener('click', () => { pause(); const k = Number(b.dataset.here), t = it.at, r = ranges[on]; if (k ? t <= r.a + .1 : t >= r.b - .1) { if (k) r.a = Math.max(0, t - 1); else r.b = Math.min(it.sec, t + 1); } set(on, k, t); }));
    // 새 조각은 가장 넓은 빈 곳에 놓는다. 빈 곳이 없으면 지금 조각을 반으로 나눈다
    $('more').addEventListener('click', () => { const gaps = kept(ranges, true, it.sec).sort((p, q) => q.b - q.a - p.b + p.a), g = gaps[0]; pause(); if (g && g.b - g.a > .5) { const w = (g.b - g.a) / 3; ranges.push({ a: g.a + w, b: g.b - w }); on = ranges.length - 1; } else { const r = ranges[on], w = (r.b - r.a) / 3; if (w < .2) return say('더 나누기에는 너무 짧아요.'); ranges.push({ a: r.b - w, b: r.b }); r.b = r.a + w; on = ranges.length - 1; } drop(); seek(ranges[on].a); paint(); });
    $('less').addEventListener('click', () => { ranges.splice(on, 1); on = Math.max(0, on - 1); drop(); paint(); });
    $('zoom').addEventListener('click', () => { if (look[1] - look[0] < it.sec - .01) look = [0, it.sec]; else { const w = Math.max(10, it.sec / 12), c = Math.max(w / 2, Math.min(it.sec - w / 2, it.at)); look = [c - w / 2, c + w / 2]; } paint(); reel(); });

    // 화면 비율 네모: 안쪽을 끌면 옮기고 모서리를 끌면 크기가 바뀐다
    const ratio = () => ({ '1:1': 1, '9:16': 9 / 16, '16:9': 16 / 9, '4:5': .8 })[$('ratio').value] || 0;
    function frame() { const c = $('crop'); c.hidden = !crop || !it.plays; if (!crop) return; c.style.left = crop.x / it.w * 100 + '%'; c.style.top = crop.y / it.h * 100 + '%'; c.style.width = crop.w / it.w * 100 + '%'; c.style.height = crop.h / it.h * 100 + '%'; }
    $('crop').addEventListener('pointerdown', e => {
      if (busy) return; e.preventDefault(); pause(); const k = it.w / $('stage').clientWidth, s = { ...crop }, X = e.clientX, Y = e.clientY, c = e.target.dataset.c, r = ratio(), id = e.pointerId, least = Math.min(64, it.w / 4, it.h / 4), min = (a, b) => Math.max(0, Math.min(a, b));
      const move = v => { if (v.pointerId !== id) return; let dx = (v.clientX - X) * k, dy = (v.clientY - Y) * k; if (!c) { crop = { ...s, x: min(s.x + dx, it.w - s.w), y: min(s.y + dy, it.h - s.h) }; } else { const L = c.includes('w'), T = c.includes('n'), ax = L ? s.x + s.w : s.x, ay = T ? s.y + s.h : s.y; let w = Math.max(least, Math.min(s.w + (L ? -dx : dx), L ? ax : it.w - ax)), h = Math.max(least, Math.min(s.h + (T ? -dy : dy), T ? ay : it.h - ay)); if (r) { w = Math.min(w, (T ? ay : it.h - ay) * r); h = w / r; } crop = { x: L ? ax - w : ax, y: T ? ay - h : ay, w, h }; } drop(); frame(); tellAll(); };
      const end = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    $('ratio').addEventListener('change', () => { if (!it) return; const v = $('ratio').value; if (!v) crop = null; else if (v === 'free') { crop = crop || box(0, it.w, it.h); if (crop.w * crop.h > it.w * it.h * .98) crop = { x: it.w * .1, y: it.h * .1, w: it.w * .8, h: it.h * .8 }; } else crop = box(ratio(), it.w, it.h); drop(); paint(); });

    // 저장할 길이, 예상 용량, 화질을 그대로 둘 수 있는지
    let guess = 0, late; const drop = () => { made = null; $('get').hidden = true; say(''); };
    async function tellAll() {
      const l = list(), sec = span(l), me = ++guess; $('len').textContent = l.length ? clock(sec) : '0:00'; $('go').disabled = busy || !l.length; $('go').textContent = isGif() ? 'GIF로 저장' : '동영상 저장'; $('for-gif').hidden = !isGif(); $('mute-box').hidden = isGif() || !it.a; $('fix').hidden = true; if (!l.length) { $('how').textContent = '남는 곳이 없어요. 고른 곳을 줄여 주세요.'; return; }
      clearTimeout(late); if (isGif()) { const [w, h] = width(); $('how').textContent = `${w} × ${h} · 용량 재는 중`; late = setTimeout(() => weigh(me), 500); return; }
      const w = await way(it, l, crop, $('mute').checked); if (me !== guess) return; it.way = w; const about = w.copy ? it.file.size * sec / it.sec - ($('mute').checked ? (it.sound || 0) * sec / 8 : 0) : 0, size1 = about ? `약 ${size(about)} · ` : '';
      const hdr = it.hdr && !w.copy ? ' HDR 영상이라 색이 조금 달라질 수 있어요.' : ''; $('how').textContent = w.copy ? size1 + (w.why === 'mid' ? '이 브라우저는 다시 압축하지 못해서 시작이 조금 앞당겨져요' : '화질 그대로') : { crop: '화면을 잘라 내서 다시 압축해요.', mixed: '녹화하는 동안 화면 크기가 바뀌어서 한 크기로 맞춰 다시 압축해요.', mid: '시작이 장면 중간이라 다시 압축해요.', type: '어디서나 열리게 MP4로 바꿔요.' }[w.why] + hdr;
      if (!w.copy && w.why === 'mid') { const far = Math.max(...l.map(r => Math.abs(key(it.keys, r.a) - r.a))); $('fix').hidden = false; $('fix').textContent = `시작을 ${far < .1 ? '조금' : round(far, 10) + '초'} 옮겨 화질 그대로 두기`; }
    }
    $('fix').addEventListener('click', () => { const q = t => t <= it.keys[0] + EPS ? 0 : key(it.keys, t); if (out()) ranges.forEach(r => { if (r.b < it.sec) r.b = Math.max(r.a + .1, q(r.b)); }); else ranges.forEach(r => { r.a = Math.min(q(r.a), r.b - .1); }); drop(); paint(); });
    // 움짤 용량은 세 곳에서 네 장씩 실제로 만들어 보고 어림한다
    async function weigh(me) {
      const fps = Number($('fps').value), times = shots(list(), fps), n = times.length, [w, h] = width(); if (busy || me !== guess) return;
      try { const at = n <= 14 ? [[0, n]] : [0, .45, .85].map(k => [Math.floor(k * (n - 4)), 4]), pick = at.flatMap(([i, k]) => times.slice(i, i + k)), { sizes } = await gif(it, pick, pick.map(() => 10), w, h, crop, () => {}, () => me !== guess || busy); if (me !== guess) return;
        let sum = 0, k = 0, i = 0; for (const [, c] of at) { for (let j = 1; j < c; j++) { sum += sizes[i + j] - sizes[i + j - 1]; k++; } i += c; } const all = n <= 14 ? sizes[n - 1] : sizes[0] + sum / Math.max(1, k) * (n - 1); it.gif = all; $('how').textContent = `${w} × ${h} · ${n}장 · 약 ${size(all)}${all > 2e7 ? '. 길이나 크기를 줄이면 가벼워져요.' : ''}`;
      } catch (e) { if (me === guess && !busy) { $('how').textContent = `${w} × ${h} · ${n}장`; if (e.message !== 'halt') console.warn(e); } }
    }
    ['mode', 'kind', 'gw', 'fps', 'mute'].forEach(id => $(id).addEventListener('change', () => { if (!it) return; drop(); if (id === 'mode' && ranges.length === 1) { const r = ranges[0]; if (out() && r.a <= 0 && r.b >= it.sec) ranges = [{ a: it.sec / 3, b: it.sec * 2 / 3 }]; } if (id === 'kind' && isGif() && !it.gifs) { it.gifs = true; if (it.sec > 6 && ranges.length === 1 && !out() && ranges[0].b - ranges[0].a > 15) { const r = ranges[0]; r.b = r.a + 6; say('움짤은 짧을수록 가벼워서 6초만 골라 뒀어요. 손잡이로 바꿀 수 있어요.'); } } paint(); }));
    const lock = v => { busy = v; $('stop').hidden = !v; $('go').hidden = v; $('bar').hidden = !v; $('edit').inert = v; document.querySelectorAll('#opt-box button,#opt-box input,#kind-box button').forEach(b => { b.disabled = v; }); };
    $('stop').addEventListener('click', () => { stop = true; });
    $('go').addEventListener('click', async () => {
      if (!it || busy) return; const l = list(); if (!l.length) return; pause(); stop = false; lock(true); $('get').hidden = true; let wake; try { wake = await navigator.wakeLock?.request('screen'); } catch (e) {} const from = performance.now(), i = $('bar').firstElementChild, tell = p => { const t = (performance.now() - from) / 1000, left = p > .03 && t > 2 ? t / p * (1 - p) : 0; i.style.width = p * 100 + '%'; say(`${Math.floor(p * 100)}%${left > 1 ? ` · ${hms(left)} 남음` : ''}`); }; tell(0);
      try {
        const base = safeName((o.name?.() || it.name.replace(/\.[^.]+$/, '')), '동영상'); let r; if (isGif()) { const fps = Number($('fps').value), times = shots(l, fps); if (times.length > 3000) throw new Say('움짤로는 너무 길어요. 더 짧게 고르거나 초당 장 수를 줄여 주세요.'); const [w, h] = width(), g = await gif(it, times, root.Gif.delays(times.length, fps), w, h, crop, tell, () => stop); r = { blob: g.blob, ext: '.gif', say: `${size(g.blob.size)} · ${w} × ${h} · ${times.length}장` }; }
        else r = await movie(it, l, { crop, mute: $('mute').checked }, await way(it, l, crop, $('mute').checked), tell, () => stop);
        made = { blob: r.blob, name: base + (o.name ? '' : r.ext === '.gif' ? '' : '_자름') + r.ext }; I.save(made.blob, made.name); say('저장했어요. ' + r.say); $('get').hidden = false; o.saved?.();
      } catch (e) { if (stop) say('멈췄어요.'); else { say(e instanceof Say ? e.message : '저장하지 못했어요. 크롬이나 엣지에서 다시 해 보세요.'); if (!(e instanceof Say)) console.warn(e); } }
      wake?.release().catch(() => {}); lock(false);
    });
    $('get').addEventListener('click', () => { if (made) I.save(made.blob, made.name); }); addEventListener('beforeunload', e => { if (busy) e.preventDefault(); }); let wide = 0; new ResizeObserver(() => { if (it && track.clientWidth !== wide) { wide = track.clientWidth; reel(true); } }).observe(track);

    // 녹화하는 동안 창 크기가 바뀌면 영상 안의 크기 정보(SPS)가 달라진다. 하나라도 다르면 한 크기로 맞춰 다시 만들어야 한다
    async function varies(sink, on) { let was = '', p = await sink.getFirstKeyPacket(); while (p && on()) { const k = sets(p.data).map(n => n.join()).join('|'); if (k && was && k !== was) return true; was = k || was; p = await sink.getNextKeyPacket(p); } return false; }
    async function load(file, more = {}) {
      if (busy) return; const n = await open(file, 'video'); if (it) { it.input.dispose?.(); URL.revokeObjectURL(it.url); } pause(); Object.assign(n, more, { at: 0, url: URL.createObjectURL(file), keys: [] }); it = n; made = null; crop = null; $('ratio').value = ''; $('ratio').dispatchEvent(new Event('input', { bubbles: true })); ranges = [{ a: 0, b: it.sec }]; on = 0; look = [0, it.sec]; $('get').hidden = true; say('');
      it.vcodec = await it.v.getCodec(); it.can = typeof VideoDecoder !== 'undefined' && await it.v.canDecode().catch(() => false); it.hdr = await it.v.hasHighDynamicRange().catch(() => false);
      const M = await bunny(), sink = new M.EncodedPacketSink(it.v); let k = await sink.getFirstKeyPacket({ metadataOnly: true }); while (k && it.keys.length < 40000 && it === n) { it.keys.push(k.timestamp); k = await sink.getNextKeyPacket(k, { metadataOnly: true }); }
      if (!it.mixed && /^avc3/.test(await it.v.getCodecParameterString() || '')) it.mixed = await varies(sink, () => it === n);
      $('edit').hidden = false; $('stage').style.aspectRatio = `${it.w}/${it.h}`; $('stage').style.setProperty('--r', it.w / it.h); it.plays = await new Promise(r => { view.onloadeddata = () => r(true); view.onerror = () => r(false); view.src = it.url; view.load(); setTimeout(() => r(view.readyState > 0), 6000); }); $('stage').hidden = !it.plays; $('play').hidden = !it.plays; $('unseen').hidden = it.plays; wide = track.clientWidth; paint(); reel(); return it;
    }
    root.ClipUI = { get it() { return it; }, get ranges() { return ranges; }, get busy() { return busy; }, get made() { return made; }, get crop() { return crop; } }; return { load, get busy() { return busy; } };
  };
  // 동영상 자르기 쪽
  api.trim = () => { const ui = api.mount(); I.drop(async files => { if (ui.busy) return; $('errs').replaceChildren(); $('status').textContent = ''; $('opening').hidden = false; $('edit').hidden = true; try { await ui.load(files[0]); if (files.length > 1) $('errs').append(I.banner('첫 번째 파일만 열었어요.')); } catch (e) { $('errs').append(I.banner(files[0].name + ': ' + (e instanceof Say ? e.message : '파일을 열지 못했어요.'))); if (!(e instanceof Say)) console.warn(e); } $('opening').hidden = true; }); };
  root.Clip = api;
})(globalThis);
