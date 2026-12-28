// 동영상 용량 줄이기, MP3 변환. 파일은 이 기기 안에서만 처리한다. 읽고 쓰는 부품은 mediabunny(MPL-2.0), MP3는 @mediabunny/mp3-encoder(LAME)
(root => {
  const LINES = [2160, 1440, 1080, 720, 540, 480, 360, 240], even = n => Math.max(2, Math.round(n / 2) * 2);
  // 목표 용량에 맞는 화면 크기와 초당 용량. 화면이 뭉개지지 않게 용량이 모자라면 크기를 먼저 줄인다
  // o: { sec, w, h, fps, sound(소리의 초당 비트), bytes(목표) } → { video, w, h, fps } 또는 { least }(가장 작게 할 수 있는 바이트)
  function plan(o) {
    const rate = bytes => bytes * 8 * .965 / o.sec - o.sound, low = 90000, video = rate(o.bytes);
    if (video < low) return { least: Math.ceil((low + o.sound) * o.sec / 8 / .965) };
    const short = Math.min(o.w, o.h), fps = o.fps > 32 && video / (o.w * o.h * o.fps) < .04 ? 30 : o.fps, enough = p => video / (o.w * o.h * (p / short) ** 2 * fps) >= .04;
    const to = [short, ...LINES.filter(p => p < short)].filter(p => p <= (o.top || Infinity)).find(enough) || Math.min(short, 240), k = to / short;
    // 원본보다 화질을 높여 봐야 용량만 는다
    return { video: Math.round(Math.min(video, o.now || Infinity, o.w * o.h * k * k * fps * .22)), w: even(o.w * k), h: even(o.h * k), fps };
  }
  const clock = s => { s = Math.max(0, Math.round(s)); const h = s / 3600 | 0, m = s % 3600 / 60 | 0, p = n => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; };
  // '1:30', '90', '1:02:03'을 초로. 못 읽으면 null
  const seconds = t => { t = t.trim(); if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(t)) return null; return t.split(':').reduce((a, v) => a * 60 + Number(v), 0); };
  // 자를 곳. 비우면 처음과 끝이다
  function span(from, to, sec) { const a = from.trim() ? seconds(from) : 0, b = to.trim() ? seconds(to) : sec; if (a === null || b === null) return { bad: '시간은 1:30처럼 분:초로 적어 주세요.' }; if (a >= sec) return { bad: `시작이 파일 길이(${clock(sec)})보다 뒤예요.` }; if (b <= a) return { bad: '끝이 시작보다 뒤여야 해요.' }; return { a, b: Math.min(b, sec), cut: a > 0 || b < sec - .05 }; }
  // 처음 고를 목표 용량(MB). 넣은 파일보다 충분히 작은 것 중 가장 큰 것, 없으면 절반
  const target = bytes => [100, 50, 25, 10].find(m => m * 1.3e6 <= bytes) || Math.max(1, Math.round(bytes / 2e6));
  const api = { target, plan, clock, seconds, span };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const CDN = 'https://cdn.jsdelivr.net/npm/', I = root.Papers.inside, { size, safeName, unique, zip } = root.Papers, $ = id => document.getElementById(id), Say = I.Say;
  let lib; const bunny = () => lib ||= import('mediabunny').catch(e => { lib = null; throw new Say('바꾸는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.'); });
  let lame; const mp3 = () => lame ||= import(CDN + '@mediabunny/mp3-encoder@1.66.8/dist/bundles/mediabunny-mp3-encoder.min.mjs').then(m => m.registerMp3Encoder()).catch(e => { lame = null; throw new Say('MP3 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); });
  // 여기서는 못 하지만 다른 도구가 할 수 있는 파일. 알림에 그 도구로 파일을 들고 가는 단추가 붙는다
  const away = (text, path, label) => Object.assign(new Say(text), { away: { path, label } });
  const OLD = /\.(avi|wmv|asf|flv|mpe?g|3gp|vob|m?ts|m2ts|divx|ogv|rm|rmvb|mov|mp4|m4v|mkv|webm|wma|amr|ac3|aiff?|au|mp2|caf)$/i, toFilm = t => away(t, '/video-converter', 'MP4로 먼저 바꾸기'), toSound = t => away(t, '/audio-converter', '음원 변환기로 바꾸기');
  async function open(file, need) {
    const M = await bunny(), input = new M.Input({ formats: M.ALL_FORMATS, source: new M.BlobSource(file) }); let v, a, sec;
    try { v = await input.getPrimaryVideoTrack(); a = await input.getPrimaryAudioTrack(); sec = await input.computeDuration(); } catch (e) { if (file.size && OLD.test(file.name)) { const t = '여기서 바로 읽지 못하는 형식이에요. 파일 변환기에서 바꿀 수 있어요.'; throw need === 'video' ? toFilm(t) : need === 'audio' ? toSound(t) : new Say(t); } throw new Say('읽을 수 없는 파일이에요. mp4, mov, webm, mkv 같은 파일을 넣어 주세요.'); }
    if (need === 'video' && !v) throw new Say(a ? '영상이 없고 소리만 있는 파일이에요.' : '영상을 찾지 못했어요.'); if (need === 'audio' && !a) throw new Say('소리가 없는 영상이에요.'); if (!(sec > 0)) throw new Say('길이를 알 수 없는 파일이에요.');
    const it = { file, name: file.name, input, v, a, sec };
    if (v) { it.w = await v.getDisplayWidth(); it.h = await v.getDisplayHeight(); const s = await v.computePacketStats(120); it.fps = Math.min(120, s.averagePacketRate || 30); it.rate = s.averageBitrate; }
    if (a) { it.sound = (await a.computePacketStats(200)).averageBitrate; it.codec = await a.getCodec(); } return it;
  }
  // 큰 결과를 담는 곳. 16MB마다 Blob으로 바꿔 두면 브라우저가 디스크로 내려 메모리가 넘치지 않는다. 앞쪽 머리말을 나중에 고쳐 쓰는 것도 받는다
  function pages(M) {
    const P = 2 ** 24, list = []; let end = 0, spare = null; const page = () => { const b = spare ? spare.fill(0) : new Uint8Array(P); spare = null; return b; };
    const writable = new WritableStream({ async write({ data, position }) { for (let at = 0; at < data.length;) { const i = Math.floor((position + at) / P), from = position + at - i * P, n = Math.min(P - from, data.length - at); let b = list[i]; if (!b) b = page(); else if (b instanceof Blob) b = new Uint8Array(await b.arrayBuffer()); b.set(data.subarray(at, at + n), from); at += n; end = Math.max(end, position + at); if (end >= (i + 1) * P) { list[i] = new Blob([b]); spare = b; } else list[i] = b; } } });
    return { target: new M.StreamTarget(writable, { chunked: true }), blob: type => new Blob(list.map((b, i) => b instanceof Blob ? b : (b || new Uint8Array(P)).subarray(0, Math.min(P, end - i * P))), { type }) };
  }
  // 여러 파일 줄과 진행 막대. run(it, tell, stop)이 { blob, ext, say }를 돌려준다
  function queue({ open: opener, limit = 20, tail, run, look, ready }) {
    const items = []; let busy = false, stop = null, wake = null; const say = t => { $('status').textContent = t; };
    const link = it => it.url ||= URL.createObjectURL(it.out.blob);
    function row(it) {
      const li = $('row').content.firstElementChild.cloneNode(true), q = s => li.querySelector(s); it.li = li; q('strong').textContent = it.name; const f = q('[data-do=save]'); f.hidden = !it.out; f.addEventListener('click', () => I.save(it.out.blob, it.out.name)); q('[data-do=del]').disabled = busy; q('[data-do=del]').addEventListener('click', () => { items.splice(items.indexOf(it), 1); if (it.url) URL.revokeObjectURL(it.url); paint(); }); q('.media-bar').hidden = !it.on; info(it); return li;
    }
    function info(it) { it.li.querySelector('.file-info').textContent = it.on ? it.say || '' : it.bad || (it.out ? it.out.say : look(it)); it.li.classList.toggle('is-bad', !!it.bad); }
    // 시간을 잘못 적으면 누르기 전에 바로 알린다
    function when() { const s = items.filter(i => i.sec > 0).map(i => span($('from').value, $('to').value, i.sec)), bad = s.find(x => x.bad); $('span-say').textContent = bad ? bad.bad : items.length === 1 && s[0]?.cut ? `${clock(s[0].b - s[0].a)} 길이로 저장해요.` : ''; ['from', 'to'].forEach(k => $(k).setAttribute('aria-invalid', !!bad)); }
    function paint() {
      $('list').replaceChildren(...items.map(row)); const done = items.filter(i => i.out), one = items.length === 1 ? items[0] : null; $('go').disabled = busy || !items.some(i => !i.dead); $('go').hidden = busy || items.length > 0 && items.every(i => i.out || i.bad); $('stop').hidden = !busy; $('all').hidden = busy || done.length < 2; $('all').lastChild.textContent = `${done.length}개 모두 저장 (ZIP)`;
      $('get').hidden = busy || done.length !== 1 || items.length !== 1; $('sum').textContent = items.length > 1 ? `파일 ${items.length}개` : ''; const p = $('play'); p.hidden = !one || busy || !!(one.out ? one.out.blind : one.blind); if (one) p.classList.toggle('is-sound', !!one.a && !one.v); if (one && !busy) { const src = one.out ? link(one) : one.raw ||= URL.createObjectURL(one.file); if (p.getAttribute('src') !== src) p.src = src; } else p.pause?.(); if ($('here')) { $('here').hidden = p.hidden; when(); } ready?.(items, busy);
    }
    // 브라우저가 못 보여 주는 형식이면 미리 보기를 감춘다. 바꾸는 것은 된다
    $('play').addEventListener('error', () => { const it = items[0]; if (it) (it.out || it).blind = true; $('play').hidden = true; if ($('here')) $('here').hidden = true; });
    I.drop(async files => {
      if (busy) return; busy = true; $('errs').replaceChildren(); $('go').disabled = true; const gone = []; let far = null;
      for (const f of files) { say('파일 여는 중'); try { if (items.length >= limit) throw new Say(`한 번에 ${limit}개까지 넣을 수 있어요.`); items.push(await opener(f)); } catch (e) { if (!(e instanceof Say)) console.warn(e); $('errs').append(I.banner(f.name + ': ' + (e instanceof Say ? e.message : '파일을 열지 못했어요.'))); if (e.away) { gone.push(f); far = e.away; } } }
      if (far) { const b = I.el('button', 'ds-button ds-button--small ds-button--secondary', gone.length > 1 ? `${gone.length}개 ${far.label}` : far.label); b.type = 'button'; b.addEventListener('click', async () => { b.disabled = true; try { location.href = far.path + await I.give(gone); } catch (e) { console.warn(e); location.href = far.path; } }); $('errs').lastElementChild.append(b); }
      busy = false; say(''); paint();
    });
    const stale = () => { if (busy) return; items.forEach(i => { i.bad = ''; if (i.out) { if (i.url) URL.revokeObjectURL(i.url); i.out = i.url = null; } }); say(''); paint(); };
    $('go').addEventListener('click', async () => {
      if (busy) return; stale(); busy = true; const name = unique(); let halt = false; try { wake = await navigator.wakeLock?.request('screen'); } catch (e) {}
      paint(); const bar = $('stop'); const off = () => { halt = true; stop?.(); }; bar.addEventListener('click', off);
      for (const it of items) {
        if (halt) break; it.on = true; it.li.querySelector('.media-bar').hidden = false; const from = performance.now(), i = it.li.querySelector('.media-bar i');
        const tell = (p, note = '') => { const t = (performance.now() - from) / 1000, left = p > .03 && t > 2 ? t / p * (1 - p) : 0; i.style.width = p * 100 + '%'; it.say = `${Math.floor(p * 100)}%${left > 1 ? ` · ${clock(left)} 남음` : ''}${note}`; info(it); }; tell(0);
        try { const r = await run(it, tell, f => { stop = f; }); it.out = { at: $('from') ? span($('from').value, $('to').value, it.sec).a || 0 : 0, ...r, name: name(safeName(it.name.replace(/\.[^.]+$/, ''), '파일') + tail(), r.ext) }; }
        catch (e) { if (!halt) { it.bad = e instanceof Say ? e.message : '이 파일은 바꾸지 못했어요. 파일이 깨졌거나 이 브라우저가 못 읽는 형식일 수 있어요.' + (/Chrome\//.test(navigator.userAgent) ? '' : ' 크롬이나 엣지에서 다시 해 보세요.'); if (!(e instanceof Say)) console.warn(e); } }
        stop = null; it.on = false; info(it); it.li.querySelector('.media-bar').hidden = true;
      }
      bar.removeEventListener('click', off); wake?.release().catch(() => {}); busy = false; say(halt ? '멈췄어요.' : ''); paint();
      // 다 되면 바로 저장한다. 하나라도 안 된 것이 있으면 무엇이 됐는지 보고 저장하게 둔다
      if (!halt && items.length && items.every(i => i.out)) $(items.length > 1 ? 'all' : 'get').click();
    });
    $('get').addEventListener('click', () => { const o = items[0].out; I.save(o.blob, o.name); });
    $('all').addEventListener('click', async () => { const ok = items.filter(i => i.out), n = ok.reduce((a, i) => a + i.out.blob.size, 0); if (n > 1.5e9) { say('합쳐서 1.5GB가 넘어요. 하나씩 저장해 주세요.'); return; } say('묶는 중'); try { const files = []; for (const i of ok) files.push({ name: i.out.name, bytes: new Uint8Array(await i.out.blob.arrayBuffer()) }); I.save(new Blob(zip(files), { type: 'application/zip' }), '도구팡.zip'); say(''); } catch (e) { say('묶지 못했어요. 하나씩 저장해 주세요.'); } });
    ['from', 'to'].forEach(k => $(k)?.addEventListener('input', stale));
    // 보던 곳을 시작이나 끝으로. 바꾼 결과를 보고 있었으면 원본의 시간으로 되돌려 적는다
    $('here')?.querySelectorAll('[data-at]').forEach(b => b.addEventListener('click', () => { const p = $('play'), it = items[0]; if (!it || busy) return; const t = Math.min(it.sec, p.currentTime + (it.out ? it.out.at || 0 : 0)), d = Math.floor(t * 10) / 10; $(b.dataset.at).value = clock(Math.floor(d)) + (d % 1 ? '.' + Math.round(d % 1 * 10) : ''); const was = !!it.out; stale(); if (was) p.addEventListener('loadedmetadata', () => { p.currentTime = t; }, { once: true }); })); addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });
    paint(); root.MediaUI = { items, get busy() { return busy; } }; return { stale, paint, items };
  }
  const part = it => { const s = span($('from').value, $('to').value, it.sec); if (s.bad) throw new Say(s.bad); return s; };
  const blobOf = (b, type) => b instanceof Blob ? b.slice(0, b.size, type) : new Blob([b], { type });
  async function convert(M, o, tell, stop) {
    // 결과가 크면 메모리에 다 담지 않고 조각으로 나누어 담는다
    const big = o.big > 2e8 ? pages(M) : null, target = big ? big.target : new M.BufferTarget(), output = new M.Output({ format: o.format, target }), c = await M.Conversion.init({ input: o.input, output, video: o.video, audio: o.audio, showWarnings: false, ...(o.span.cut ? { trim: { start: o.span.a, end: o.span.b } } : {}) });
    if (!c.isValid || o.keep && c.discardedTracks.some(d => d.track === o.keep)) throw Error('discarded ' + c.discardedTracks.map(d => d.reason)); let halted = false; stop(() => { halted = true; c.cancel(); }); c.onProgress = p => tell(p); await c.execute(); if (halted) throw Error('halt'); return big ? big.blob() : target.buffer;
  }

  // 다시 압축하지 않고 소리 묶음(0.02초쯤)을 그대로 옮겨 담는다. 부품의 자르기(trim)는 처음이 묶음 중간이면 다시 압축해서 쓰지 않는다
  async function carry(M, track, codec, format, r, size, tell, stop) {
    let off = false; stop(() => { off = true; }); const sec = r.b - r.a, big = size > 2e8 ? pages(M) : null, target = big ? big.target : new M.BufferTarget(), out = new M.Output({ format, target }), src = new M.EncodedAudioPacketSource(codec), s = new M.EncodedPacketSink(track), dc = await track.getDecoderConfig(); out.addAudioTrack(src); await out.start(); let zero = null;
    try { for await (const p of s.packets(await s.getPacket(r.a) || await s.getFirstPacket())) { if (off) throw Error('halt'); if (p.timestamp >= r.b - .002) break; if (p.timestamp + p.duration <= r.a + .002) continue; zero ??= p.timestamp; await src.add(p.clone({ timestamp: Math.max(0, p.timestamp - zero) }), { decoderConfig: dc }); tell(Math.min(.99, (p.timestamp - zero) / sec)); } src.close(); await out.finalize(); } catch (e) { await out.cancel().catch(() => {}); throw e; }
    return big ? big.blob() : target.buffer;
  }

  api.shrink = () => {
    const goal = () => { const s = $('mb').value; return s === '' || !(Number(s) >= 1) || Number(s) > 1500 ? 0 : Number(s) * 1e6; };
    // 목표를 직접 고르기 전에는 넣은 파일에 맞춰 둔다. 그대로 눌러도 줄어들게 한다
    let mine = false, auto = false, seen = 0;
    const suit = items => { if (mine || !items.length || items.length === seen) return; seen = items.length; const v = String(target(Math.max(...items.map(i => i.file.size)))); if ($('mb').value === v) return; auto = true; $('mb').value = v; $('mb').dispatchEvent(new Event('input', { bubbles: true })); auto = false; };
    $('mb').addEventListener('input', () => { if (!auto) mine = true; }); document.querySelectorAll('[data-for=mb]').forEach(b => b.addEventListener('click', () => { mine = true; }));
    // 누르기 전에 화면이 얼마로 줄지 보여 준다. 소리는 넉넉히 잡아 어림한다
    const soon = it => { const bytes = goal(), s = span($('from').value, $('to').value, it.sec); if (!bytes || s.bad) return ''; if (!s.cut && it.file.size <= bytes) return ' · 이미 목표보다 작아요'; const sec = s.b - s.a, p = plan({ sec, w: it.w, h: it.h, fps: it.fps, sound: !it.a || $('mute').checked ? 0 : Math.max(48000, Math.min(128000, it.sound * 1.05, bytes * 8 / sec * .2)), bytes, now: it.rate }); return p.least ? ` · ${Math.ceil(p.least / 1e6)}MB부터 돼요` : p.w >= it.w - 1 ? ' · 화면 크기 그대로' : ` → ${p.w} × ${p.h}`; };
    const q = queue({ open: async f => { const it = await open(f, 'video'); if (typeof VideoDecoder !== 'undefined' && !await it.v.canDecode()) throw toFilm('이 브라우저가 못 읽는 영상이에요. MP4로 바꾼 다음 줄일 수 있어요.'); return it; }, ready: (items, busy) => { if (!busy) suit(items); }, tail: () => '_줄임', look: it => `${size(it.file.size)} · ${clock(it.sec)} · ${it.w} × ${it.h}${soon(it)}`, run: async (it, tell, stop) => {
      const M = await bunny(), bytes = goal(), s = part(it), sec = s.b - s.a; if (!bytes) throw new Say('목표 용량을 1~1500MB로 넣어 주세요.');
      if (!s.cut && it.file.size <= bytes) throw new Say(`이미 ${size(it.file.size)}라 더 줄이지 않아도 돼요.`); if (typeof VideoEncoder === 'undefined') throw new Say('이 브라우저는 동영상을 다시 만들지 못해요. 크롬이나 엣지, 최신 사파리에서 열어 주세요.');
      if (!await it.v.canDecode()) throw new Say('이 브라우저가 못 읽는 영상이에요. 동영상 파일 변환기에서 MP4로 바꾼 다음 줄여 주세요.');
      const mute = $('mute').checked, keepSound = !it.a || mute, aac = !keepSound && await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000 }), all = bytes * 8 / sec, copy = !keepSound && (it.codec === 'aac' && (it.sound <= 1.4e5 && it.sound < all * .3 || !aac));
      if (!keepSound && !aac && it.codec !== 'aac') throw new Say('이 브라우저는 이 영상의 소리를 다루지 못해요. 크롬에서 하거나 소리 없애기를 켜 주세요.');
      const sound = keepSound ? 0 : copy ? it.sound : Math.max(48000, Math.min(128000, it.sound * 1.05, all * .2)); const fit = b => plan({ sec, w: it.w, h: it.h, fps: it.fps, sound, bytes: b, now: it.rate, top }); let top = 0, p = fit(bytes);
      if (p.least) throw new Say(`${clock(sec)} 길이는 ${size(bytes)}에 담을 수 없어요. ${Math.ceil(p.least / 1e6)}MB 이상으로 하거나 짧게 잘라 주세요.`);
      let buf, aim = Math.min(bytes, (p.video + sound) * sec / 8 / .965);
      for (let n = 0; n < 4; n++) {
        buf = blobOf(await convert(M, { input: it.input, format: new M.Mp4OutputFormat({ fastStart: bytes > 2e8 ? false : 'in-memory' }), big: bytes, span: s, keep: it.v, video: { codec: 'avc', width: p.w, height: p.h, fit: 'fill', quality: new M.Quality({ bitrate: p.video }), forceTranscode: true, ...(p.fps < it.fps - 1 ? { frameRate: p.fps } : {}) }, audio: keepSound ? { discard: true } : copy ? {} : { codec: 'aac', quality: new M.Quality({ bitrate: Math.round(sound / 1000) * 1000 }), forceTranscode: true, ...(sound < 65000 ? { numberOfChannels: 1 } : {}) } }, v => tell(v, n ? ' · 용량에 다시 맞추는 중' : ''), stop), 'video/mp4');
        if (buf.size <= bytes || n === 3) break;
        // 조금 넘쳤으면 그만큼 낮춘다. 많이 넘쳤으면 이 화면 크기로는 더 못 줄이는 영상(밤에 찍어 거친 것)이라 용량은 두고 화면을 한 단계 줄인다
        const now = Math.min(p.w, p.h); if (buf.size > bytes * 1.2 && now > 240) top = LINES.find(v => v < now); else aim *= bytes / buf.size * .95; const next = fit(aim); if (next.least) break; p = next;
      }
      const blob = buf, over = blob.size > bytes; if (over && blob.size >= it.file.size && !s.cut) throw new Say('이 영상은 이미 많이 줄어 있어서 더 줄이지 못했어요.');
      return { blob, ext: '.mp4', say: `${size(it.file.size)} → ${size(blob.size)} · ${p.w} × ${p.h}${over ? ' · 목표보다 조금 커요' : ''}` };
    } });
    ['mb', 'mute'].forEach(k => $(k).addEventListener(k === 'mb' ? 'input' : 'change', q.stale)); document.querySelectorAll('[data-for=mb]').forEach(b => b.addEventListener('click', () => setTimeout(q.stale)));
  };
  api.sound = () => {
    // WebCodecs로 소리를 못 읽는 브라우저(예전 사파리)는 웹 오디오로 풀어서 넘긴다
    async function byWeb(M, it, s, format, codec, rate, tell) {
      if (it.file.size > 5e8) throw new Say('이 브라우저에서는 500MB까지만 돼요. 크롬이나 엣지에서 해 주세요.'); tell(.1); const all = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await it.file.arrayBuffer()), from = Math.floor(s.a * all.sampleRate), len = Math.min(all.length, Math.floor(s.b * all.sampleRate)) - from, b = new AudioBuffer({ length: len, numberOfChannels: Math.min(2, all.numberOfChannels), sampleRate: all.sampleRate });
      for (let c = 0; c < b.numberOfChannels; c++) b.copyToChannel(all.getChannelData(c).subarray(from, from + len), c); tell(.4); const target = new M.BufferTarget(), o = new M.Output({ format, target }), src = new M.AudioBufferSource({ codec, ...(rate ? { quality: new M.Quality({ bitrate: rate }) } : {}) }); o.addAudioTrack(src); await o.start(); await src.add(b); src.close(); await o.finalize(); return new Blob([target.buffer]);
    }
    const SAME = ['aac', 'mp3', 'opus', 'vorbis', 'flac'], q = queue({ open: async f => { const it = await open(f, 'audio'); if (typeof AudioDecoder !== 'undefined' && !SAME.includes(it.codec) && !await it.a.canDecode()) throw toSound('이 브라우저가 못 읽는 소리예요. 음원 변환기에서는 바꿀 수 있어요.'); return it; }, tail: () => '', look: it => `${size(it.file.size)} · ${clock(it.sec)}`, run: async (it, tell, stop) => {
      const M = await bunny(), s = part(it), way = $('kind').value, rate = Number($('rate').value) * 1000, can = typeof AudioDecoder !== 'undefined' && await it.a.canDecode().catch(() => false); let buf, ext, type;
      if (way === 'same') {
        const m = { aac: ['Mp4OutputFormat', '.m4a', 'audio/mp4'], mp3: ['Mp3OutputFormat', '.mp3', 'audio/mpeg'], opus: ['OggOutputFormat', '.ogg', 'audio/ogg'], vorbis: ['OggOutputFormat', '.ogg', 'audio/ogg'], flac: ['FlacOutputFormat', '.flac', 'audio/flac'] }[it.codec]; if (!m) throw new Say('이 소리는 그대로 꺼낼 수 없어요. MP3로 바꿔 주세요.');
        [, ext, type] = m; buf = await carry(M, it.a, it.codec, new M[m[0]](), s, it.sound * (s.b - s.a) / 8, tell, stop);
      } else {
        const codec = way === 'mp3' ? 'mp3' : 'pcm-s16', format = way === 'mp3' ? new M.Mp3OutputFormat() : new M.WavOutputFormat(); [ext, type] = way === 'mp3' ? ['.mp3', 'audio/mpeg'] : ['.wav', 'audio/wav']; if (way === 'mp3') await mp3();
        buf = can ? await convert(M, { input: it.input, format, big: (way === 'mp3' ? rate : 1536000) * (s.b - s.a) / 8, span: s, keep: it.a, video: { discard: true }, audio: { codec, numberOfChannels: Math.min(2, await it.a.getNumberOfChannels()), forceTranscode: true, ...(way === 'mp3' ? { quality: new M.Quality({ bitrate: rate }) } : {}) } }, tell, stop) : await byWeb(M, it, s, format, codec, way === 'mp3' ? rate : 0, tell);
      }
      const blob = blobOf(buf, type); return { blob, ext, say: `${ext.slice(1).toUpperCase()} · ${size(blob.size)} · ${clock(s.b - s.a)}` };
    }, ready: () => { const k = $('kind').value; $('rate-box').hidden = k !== 'mp3'; $('go').textContent = { mp3: 'MP3로 저장', wav: 'WAV로 저장', same: '소리만 저장' }[k]; } });
    ['kind', 'rate'].forEach(k => $(k).addEventListener('input', q.stale));
  };
  // 파일 변환기(convert.js)가 함께 쓴다
  api.kit = { queue, open, convert, carry, part, bunny, mp3, clock, span, away };
  api.inside = { bunny, open, pages }; root.Media = api;
})(globalThis);
