// 파일 변환기(음원·동영상·사진·문서). 파일은 이 기기 안에서만 처리한다.
// 흔한 형식은 브라우저의 빠른 기능(media.js의 mediabunny)으로, 나머지는 ffmpeg로 바꾼다. 사진은 캔버스로 다시 그린다
(root => {
  const SOUND = ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'opus', 'wma', 'aiff', 'ac3', 'm4r'], FILM = ['mp4', 'mov', 'mkv', 'webm', 'avi', 'wmv', 'flv', 'mpg', 'ts', '3gp', 'gif', 'webp'];
  const MIME = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', m4r: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', ogg: 'audio/ogg', opus: 'audio/ogg', wma: 'audio/x-ms-wma', aiff: 'audio/aiff', ac3: 'audio/ac3', mp4: 'video/mp4', mov: 'video/quicktime', mkv: 'video/x-matroska', webm: 'video/webm', avi: 'video/x-msvideo', wmv: 'video/x-ms-wmv', flv: 'video/x-flv', mpg: 'video/mpeg', ts: 'video/mp2t', '3gp': 'video/3gpp', gif: 'image/gif', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', bmp: 'image/bmp', tiff: 'image/tiff', ico: 'image/x-icon', pdf: 'application/pdf' };
  // 같은 형식의 다른 이름
  const SAME = { jpeg: 'jpg', jfif: 'jpg', tif: 'tiff', heif: 'heic', aif: 'aiff', aifc: 'aiff', mpeg: 'mpg', m4v: 'mp4', oga: 'ogg', mts: 'ts', m2ts: 'ts', qt: 'mov', '3g2': '3gp', asf: 'wmv', m4b: 'm4a', jpx: 'jp2', j2k: 'jp2', svgz: 'svg' };
  const NAMES = { webm: 'WebM', webp: 'WebP', opus: 'Opus', ts: 'TS' };
  const ext = name => { const e = /\.([a-z0-9]{1,5})$/i.exec(name)?.[1].toLowerCase() || ''; return SAME[e] || e; };
  const label = f => NAMES[f] || f.toUpperCase();
  // 'WAV를 MP3로'의 토씨. 받침 있게 읽는 이름만 '으로'
  const ro = f => label(f) + (['flac', 'webm'].includes(f) ? '으로' : '로');
  // ffmpeg가 파일을 열며 적은 글에서 길이와 형식을 읽는다
  function probe(log) {
    const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(log), v = /Stream #0:\d+.*?: Video: (\w+)([^\n]*)/.exec(log), a = /Stream #0:\d+.*?: Audio: (\w+)/.exec(log), wh = v && /, (\d{2,5})x(\d{2,5})/.exec(v[2]);
    return { sec: d ? d[1] * 3600 + d[2] * 60 + Number(d[3]) : 0, video: v && !/attached pic/.test(v[2]) ? v[1] : '', plain: !!v && /yuvj?420p[(,\s]/.test(v[2]), audio: a ? a[1] : '', w: wh ? Number(wh[1]) : 0, h: wh ? Number(wh[2]) : 0 };
  }
  // ffmpeg에 줄 말. o: { rate(kbps), q(0 작게·1 보통·2 좋게), width, fps, cut: {a,b}|null, info: probe 결과, picture: 그림 파일 이름 }
  function recipe(to, input, out, o) {
    const i = o.info || {}, q = o.q ?? 1, trim = o.cut ? ['-ss', String(o.cut.a), '-t', String(o.cut.b - o.cut.a)] : [], even = 'scale=trunc(iw/2)*2:trunc(ih/2)*2', k = r => ['-b:a', r + 'k'], rate = o.rate || 192;
    const sound = { mp3: ['libmp3lame', ...k(rate), '-id3v2_version', '3'], wav: ['pcm_s16le'], m4a: ['aac', ...k(rate), '-f', 'ipod'], m4r: ['aac', ...k(rate), '-f', 'ipod'], aac: ['aac', ...k(rate)], flac: ['flac', '-sample_fmt', 's16'], ogg: ['libvorbis', ...k(rate), '-f', 'ogg'], opus: ['libopus', ...k(Math.min(rate, 256))], wma: ['wmav2', ...k(Math.min(rate, 192)), '-ac', '2', '-ar', '44100'], aiff: ['pcm_s16be'], ac3: ['ac3', ...k(Math.max(rate, 192))] };
    if (o.picture) return ['-loop', '1', '-framerate', '5', '-i', o.picture, ...trim, '-i', input, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', ...k(rate), '-t', String(o.cut ? o.cut.b - o.cut.a : i.sec), '-movflags', '+faststart', out];
    if (sound[to]) {
      const copy = !o.cut && i.audio === 'aac' && ['m4a', 'm4r', 'aac'].includes(to) || !o.cut && i.audio === 'flac' && to === 'flac';
      return [...trim, '-i', input, '-map', '0:a:0', '-vn', '-c:a', ...(copy ? ['copy', ...(to === 'm4a' || to === 'm4r' ? ['-f', 'ipod'] : [])] : sound[to]), out];
    }
    if (to === 'gif' || to === 'webp') {
      const size = `fps=${o.fps || 12},scale='min(${o.width || 480},iw)':-2:flags=lanczos`;
      return [...trim, '-i', input, '-an', ...(to === 'gif' ? ['-filter_complex', `[0:v:0]${size},split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a`] : ['-map', '0:v:0', '-vf', size, '-c:v', 'libwebp_anim', '-q:v', '70', '-compression_level', '3']), '-loop', '0', out];
    }
    const pick = (list, n = q) => String(list[n]), h264 = !o.cut && i.video === 'h264' && i.plain && !o.again, aac = !o.cut && i.audio === 'aac' && !o.again;
    const x264 = h264 ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', pick([28, 22, 18]), '-pix_fmt', 'yuv420p', '-vf', even], soft = aac ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '160k'], m4 = [...x264, ...soft];
    const film = {
      mp4: [...m4, '-movflags', '+faststart'], mov: [...m4, '-movflags', '+faststart'], mkv: m4, ts: m4, '3gp': m4, flv: [...x264, ...(aac ? soft : [...soft, '-ar', '44100'])],
      webm: ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-crf', pick([20, 12, 6]), '-b:v', pick(['1500k', '3M', '6M']), '-pix_fmt', 'yuv420p', '-vf', even, '-c:a', 'libopus', '-b:a', '128k'],
      avi: ['-c:v', 'mpeg4', '-vtag', 'xvid', '-q:v', pick([7, 4, 2]), '-pix_fmt', 'yuv420p', '-vf', even, '-c:a', 'libmp3lame', '-b:a', '160k'],
      wmv: ['-c:v', 'wmv2', '-q:v', pick([7, 4, 2]), '-pix_fmt', 'yuv420p', '-vf', even, '-c:a', 'wmav2', '-b:a', '160k', '-ac', '2', '-ar', '44100'],
      mpg: ['-c:v', 'mpeg2video', '-q:v', pick([7, 4, 2]), '-pix_fmt', 'yuv420p', '-vf', even, '-c:a', 'mp2', '-b:a', '192k', '-ac', '2', '-ar', '44100']
    }[to];
    return film && [...trim, '-i', input, '-map', '0:v:0', '-map', '0:a:0?', ...film, out];
  }
  // 32비트 색(RGBA)을 BMP로. 위아래를 뒤집어 적는 형식이다
  function bmp(px, w, h) {
    const line = Math.ceil(w * 3 / 4) * 4, b = new Uint8Array(54 + line * h), v = new DataView(b.buffer); b.set([66, 77]); v.setUint32(2, b.length, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, line * h, true); v.setInt32(38, 3780, true); v.setInt32(42, 3780, true);
    for (let y = 0; y < h; y++) for (let x = 0, p = (h - 1 - y) * w * 4, o = 54 + y * line; x < w; x++, p += 4) { b[o++] = px[p + 2]; b[o++] = px[p + 1]; b[o++] = px[p]; } return b;
  }
  // 아이콘 파일. list: [{ size, png }] 또는 [{ size, px }]. 작은 크기는 옛 프로그램도 읽게 그림점으로 넣는다
  function ico(list) {
    const body = list.map(({ size: s, png, px }) => {
      if (png) return png; const mask = Math.ceil(s / 32) * 4, b = new Uint8Array(40 + s * s * 4 + mask * s), v = new DataView(b.buffer); v.setUint32(0, 40, true); v.setInt32(4, s, true); v.setInt32(8, s * 2, true); v.setUint16(12, 1, true); v.setUint16(14, 32, true); v.setUint32(20, s * s * 4 + mask * s, true);
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const p = ((s - 1 - y) * s + x) * 4, o = 40 + (y * s + x) * 4; b[o] = px[p + 2]; b[o + 1] = px[p + 1]; b[o + 2] = px[p]; b[o + 3] = px[p + 3]; if (!px[p + 3]) b[40 + s * s * 4 + y * mask + (x >> 3)] |= 128 >> (x & 7); } return b;
    });
    const head = new Uint8Array(6 + list.length * 16), v = new DataView(head.buffer); v.setUint16(2, 1, true); v.setUint16(4, list.length, true); let at = head.length;
    list.forEach(({ size: s }, i) => { const o = 6 + i * 16; head[o] = head[o + 1] = s & 255; v.setUint16(o + 4, 1, true); v.setUint16(o + 6, 32, true); v.setUint32(o + 8, body[i].length, true); v.setUint32(o + 12, at, true); at += body[i].length; });
    const all = new Uint8Array(at); let o = 0; for (const b of [head, ...body]) { all.set(b, o); o += b.length; } return all;
  }
  // 넣은 형식에서 처음 고를 결과. 사람들이 가장 많이 찾는 짝
  const FIRST = { sound: { mp3: 'wav', '': 'mp3' }, film: { mp4: 'mp3', '': 'mp4' }, photo: { jpg: 'png', '': 'jpg' } };
  const first = (kind, from) => FIRST[kind][from] || FIRST[kind][''];
  const api = { ext, label, ro, probe, recipe, bmp, ico, first, SOUND, FILM, MIME };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const CDN = 'https://cdn.jsdelivr.net/npm/', $ = id => document.getElementById(id), I = root.Papers.inside, { size, zip, kind } = root.Papers, Say = I.Say, { queue, open, convert, carry, part, bunny, mp3, clock, span, away } = root.Media.kit;
  const WANT = new URLSearchParams(location.search).get('to'); // 다른 쪽에서 바꿀 형식까지 정해 보냈을 때. 파일을 꺼내면서 주소가 짧아지니 먼저 읽어 둔다
  const once = f => { let p; return () => p ||= f().catch(e => { p = null; throw e; }); };

  // ---- ffmpeg. 처음 쓸 때 한 번 받는다(받는 크기 약 11MB) ----
  let note = () => {};
  const core = once(async () => {
    const at = CDN + '@ffmpeg/core@0.13.0/dist/umd/ffmpeg-core', r = await fetch(at + '.wasm'); if (!r.ok) throw Error('ffmpeg ' + r.status);
    const all = 34716119, bytes = new Uint8Array(all), reader = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; bytes.set(value, n); n += value.length; note(n / all); } if (n !== all) throw Error('ffmpeg size ' + n);
    return { js: at + '.js', wasm: URL.createObjectURL(new Blob([bytes], { type: 'application/wasm' })) };
  });
  let hand = null;
  async function worker(tell) {
    if (hand) return hand; note = p => tell(0, ` · 변환 기능 받는 중 ${Math.floor(p * 100)}%`); let c; try { c = await core(); } catch (e) { throw new Say('변환 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); }
    const w = new Worker('/convert-worker.js'); await new Promise((ok, no) => { w.onmessage = e => e.data.ready ? ok() : no(Error(e.data.fail)); w.onerror = no; w.postMessage(c); }).catch(e => { w.terminate(); console.warn(e); throw new Say('이 브라우저에서는 이 형식을 바꾸지 못해요. 크롬이나 엣지에서 다시 해 보세요.'); }); return hand = w;
  }
  const drop = () => { hand?.terminate(); hand = null; };
  async function ffmpeg(files, args, out, { tell, stop, sec }) {
    let halted = false; stop(() => { halted = true; }); const w = await worker(tell); if (halted) throw Error('halt');
    const r = await new Promise((ok, no) => { stop(() => { drop(); no(Error('halt')); }); w.onmessage = ({ data: d }) => { if (d.time !== undefined) { if (sec) tell(Math.min(.99, d.time / sec)); return; } ok(d); }; w.onerror = e => { drop(); no(e); }; w.postMessage({ files, args, out }); });
    if (r.fail) { drop(); console.warn(r.fail, r.log); throw new Say('이 파일은 너무 크거나 깨져서 바꾸지 못했어요. 짧게 잘라서 다시 해 보세요.'); } return r;
  }
  // ffmpeg가 이름의 특별한 글자를 잘못 읽지 않게 짧은 이름으로 넣는다
  const alias = (file, e) => ({ name: 'in.' + (/^[a-z0-9]{1,5}$/.test(e) ? e : 'bin'), data: file });
  async function slow(it, to, o, tell, stop) {
    const src = alias(it.file, it.ext), at = '/in/' + src.name; it.info ||= probe((await ffmpeg([src], ['-i', at], '', { tell, stop })).log); const info = it.info;
    if (!info.video && !info.audio) throw new Say('읽을 수 없는 파일이에요. 파일이 깨졌거나 이름만 다른 형식일 수 있어요.'); it.sec ||= info.sec;
    const film = FILM.includes(to) && !o.picture; if (film && !info.video) throw new Say('영상이 없고 소리만 있는 파일이에요. 음원 변환기에서 바꿔 주세요.'); if (!film && !info.audio) throw new Say('소리가 없는 파일이에요.');
    const s = it.sec ? part(it) : span('', '', Infinity), sec = it.sec ? s.b - s.a : 0; if ((to === 'gif' || to === 'webp') && sec > 60) throw new Say(`${label(to)}는 60초까지 만들 수 있어요. 자를 시작과 끝을 적어 주세요.`);
    const files = [src]; let picture = ''; if (o.picture) { files.push({ name: 'pic.png', data: o.picture }); picture = '/in/pic.png'; }
    const out = '/out.' + to, go = again => ffmpeg(files, recipe(to, at, out, { ...o, picture, info, again, cut: s.cut && it.sec ? s : null }), out, { tell, stop, sec });
    let r = await go(false); if (r.code || !r.bytes?.length) r = await go(true); // 그대로 옮기지 못하는 영상은 다시 만든다
    if (r.code || !r.bytes?.length) { console.warn(r.log); throw new Say('이 파일은 바꾸지 못했어요. 파일이 깨졌거나 잠긴(DRM) 파일일 수 있어요.'); } return { bytes: r.bytes, sec };
  }

  // 파일 하나를 다른 형식으로. 자르거나 고르는 화면이 없는 곳(소리 자르기)에서 쓴다
  api.turn = async (file, to, rate, tell, stop) => {
    const src = alias(file, ext(file.name)), at = '/in/' + src.name, info = probe((await ffmpeg([src], ['-i', at], '', { tell, stop })).log); if (!info.audio) throw new Say(info.video ? '소리가 없는 파일이에요.' : '읽을 수 없는 파일이에요. 파일이 깨졌거나 이름만 다른 형식일 수 있어요.');
    const out = '/out.' + to, r = await ffmpeg([src], recipe(to, at, out, { rate, info }), out, { tell, stop, sec: info.sec }); if (r.code || !r.bytes?.length) { console.warn(r.log); throw new Say('이 파일은 읽지 못했어요. 파일이 깨졌거나 잠긴(DRM) 파일일 수 있어요.'); } return r.bytes;
  };

  // ---- 고르는 줄: [WAV]에서 [MP3]로 ----
  function picker(kind, after) {
    const src = $('src'), dst = $('dst'); let mine = false;
    const has = (s, v) => [...s.options].some(o => o.value === v), show = () => {
      document.querySelectorAll('[data-on]').forEach(e => { e.hidden = !e.dataset.on.split(' ').includes(dst.value); }); $('ro').textContent = ro(dst.value).slice(label(dst.value).length); $('go').textContent = ro(dst.value) + ' 저장';
      document.querySelectorAll('[data-pair]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pair === src.value + '-' + dst.value));
    };
    const set = (from, to) => { if (from !== undefined) { if (!has(src, from)) src.add(new Option(from === 'mix' ? '여러 형식' : label(from), from)); src.value = from; } if (to && has(dst, to)) dst.value = to; show(); after(); };
    src.addEventListener('change', () => { if (!mine || dst.value === src.value) dst.value = first(kind, src.value); show(); after(); }); dst.addEventListener('change', () => { mine = true; show(); after(); });
    document.querySelectorAll('[data-pair]').forEach(b => b.addEventListener('click', () => { const [f, t] = b.dataset.pair.split('-'); mine = true; set(f, t); }));
    const h = /^#([a-z0-9]+)-([a-z0-9]+)$/.exec(location.hash); if (h && has(src, h[1]) && has(dst, h[2])) { mine = true; src.value = h[1]; dst.value = h[2]; } else if (WANT && has(dst, WANT)) { mine = true; dst.value = WANT; } show();
    // 넣은 파일에 맞춘다. 고른 것과 같은 형식이면 가장 많이 찾는 짝으로 바꾼다
    let last = ''; const suit = items => { const all = [...new Set(items.map(i => i.ext))], from = all.length > 1 ? 'mix' : all[0]; if (!from || from === last) return; last = from; if (from === src.value) return; const to = mine && dst.value !== from ? undefined : first(kind, from); set(from, to); };
    return { ready(items, busy) { src.disabled = dst.disabled = busy; document.querySelectorAll('[data-pair]').forEach(b => { b.disabled = busy; }); if (!busy) suit(items); }, get to() { return dst.value; } };
  }
  const wire = (ids, q) => ids.forEach(k => $(k)?.addEventListener('input', q.stale));
  // 빠른 기능이 못 읽는 파일도 받아 둔다. 바꿀 때 ffmpeg가 읽는다. TS는 0초에서 시작하지 않아 길이가 틀리게 나와서 바로 ffmpeg로 보낸다
  const take = async f => { const e = ext(f.name); try { if (e === 'ts') throw new Say(''); return { ...await open(f), ext: e }; } catch (x) { if (!(x instanceof Say)) throw x; if (f.size === 0) throw new Say('빈 파일이에요.'); return { file: f, name: f.name, ext: e, rare: true }; } };
  const about = it => [size(it.file.size), it.sec ? clock(it.sec) : '', it.w ? `${it.w} × ${it.h}` : ''].filter(Boolean).join(' · ');
  const tail = (to, bytes, sec, more = '') => ({ blob: new Blob([bytes], { type: MIME[to] }), ext: '.' + to, say: [label(to), size(bytes.byteLength), sec ? clock(sec) : '', more].filter(Boolean).join(' · ') });
  // 빠른 길을 먼저 가 보고, 안 되면 ffmpeg로 간다. 멈춘 것과 알려 줄 말은 그대로 올린다
  async function either(fast, late) { if (fast) try { return await fast(); } catch (e) { if (e instanceof Say || e.message === 'halt') throw e; console.warn('빠른 길 실패', e); } return late(); }

  async function quickSound(it, to, rate, tell, stop) {
    const M = await bunny(), s = part(it), sec = s.b - s.a, copy = to === 'm4a' && it.codec === 'aac', codec = { mp3: 'mp3', wav: 'pcm-s16', m4a: 'aac' }[to], ch = Math.min(2, await it.a.getNumberOfChannels());
    if (!copy && !await it.a.canDecode()) throw Error('decode'); if (to === 'mp3') await mp3(); else if (to === 'm4a' && !copy && !await M.canEncodeAudio('aac', { numberOfChannels: ch, sampleRate: await it.a.getSampleRate() })) throw Error('aac');
    if (copy) return { bytes: await carry(M, it.a, 'aac', new M.Mp4OutputFormat({ fastStart: 'in-memory' }), s, 0, tell, stop), sec };
    const buf = await convert(M, { input: it.input, format: to === 'mp3' ? new M.Mp3OutputFormat() : to === 'wav' ? new M.WavOutputFormat() : new M.Mp4OutputFormat({ fastStart: 'in-memory' }), span: s, keep: it.a, video: { discard: true }, audio: { codec, numberOfChannels: ch, forceTranscode: true, ...(to === 'wav' ? {} : { quality: new M.Quality({ bitrate: rate * 1000 }) }) } }, tell, stop); return { bytes: buf, sec };
  }
  // 소리만 있는 파일을 동영상으로 만들 때 띄울 화면. 사진을 고르지 않으면 까만 화면
  async function screen(file) {
    const c = I.canvas(1280, 720), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); if (file) { const b = (await pages(file, ext(file.name), () => {}, () => {}))[0], k = Math.min(1280 / b.width, 720 / b.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, (1280 - b.width * k) / 2, (720 - b.height * k) / 2, b.width * k, b.height * k); } const png = await I.encode(c, 'image/png'); I.free(c); return png;
  }
  api.sound = () => {
    let P; const q = queue({ open: take, tail: () => '', look: about, ready: (items, busy) => P?.ready(items, busy), run: async (it, tell, stop) => {
      const to = P.to, rate = Number($('rate').value), quick = !it.rare && it.a && ['mp3', 'wav', 'm4a'].includes(to); if (!it.rare && !it.a) throw new Say('소리가 없는 파일이에요.');
      const pic = to === 'mp4' ? await screen($('pic').files[0]) : null, r = await either(quick && (() => quickSound(it, to, rate, tell, stop)), () => slow(it, to, { rate, picture: pic }, tell, stop)); return tail(to, r.bytes, r.sec);
    } }); P = picker('sound', q.stale); wire(['rate', 'pic'], q); $('pic').addEventListener('change', () => { $('pic-name').textContent = $('pic').files[0]?.name || '사진 고르기'; });
  };

  async function quickFilm(it, to, q, tell, stop) {
    const M = await bunny(), s = part(it), web = to === 'webm', codec = web ? 'vp9' : 'avc', from = await it.v.getCodec(), copy = !s.cut && from === codec, sound = web ? 'opus' : 'aac', same = it.codec === sound;
    if (!copy && (typeof VideoEncoder === 'undefined' || !await it.v.canDecode() || !await M.canEncodeVideo(codec, { width: it.w, height: it.h }))) throw Error('video'); if (it.a && !same && (!await it.a.canDecode() || !await M.canEncodeAudio(sound, { numberOfChannels: 2, sampleRate: 48000 }))) throw Error('audio');
    const even = n => Math.max(2, Math.round(n / 2) * 2), rate = Math.min(it.w * it.h * it.fps * [.06, .11, .19][q], Math.max(4e5, (it.rate || Infinity) * [1, 1.6, 2.4][q])), format = { mp4: () => new M.Mp4OutputFormat({ fastStart: 'in-memory' }), mov: () => new M.MovOutputFormat({ fastStart: 'in-memory' }), mkv: () => new M.MkvOutputFormat(), webm: () => new M.WebMOutputFormat() }[to]();
    const buf = await convert(M, { input: it.input, format, span: s, keep: it.v, video: copy ? {} : { codec, width: even(it.w), height: even(it.h), fit: 'fill', quality: new M.Quality({ bitrate: Math.round(rate) }), forceTranscode: true }, audio: !it.a ? { discard: true } : same ? {} : { codec: sound, numberOfChannels: Math.min(2, await it.a.getNumberOfChannels()), quality: new M.Quality({ bitrate: 160000 }), forceTranscode: true } }, tell, stop); return { bytes: buf, sec: s.b - s.a, copy };
  }
  api.film = () => {
    let P; const q = queue({ open: take, tail: () => '', look: about, ready: (items, busy) => P?.ready(items, busy), run: async (it, tell, stop) => {
      const to = P.to, rate = 192, o = { rate, q: Number($('q').value), width: Number($('wide').value), fps: Number($('fps').value) }, film = FILM.includes(to); if (!it.rare && film && !it.v) throw new Say('영상이 없고 소리만 있는 파일이에요. 음원 변환기에서 바꿔 주세요.'); if (!it.rare && !film && !it.a) throw new Say('소리가 없는 영상이에요.');
      const fast = !it.rare && (film ? ['mp4', 'mov', 'mkv', 'webm'].includes(to) && (() => quickFilm(it, to, o.q, tell, stop)) : ['mp3', 'wav', 'm4a'].includes(to) && (() => quickSound(it, to, rate, tell, stop))), r = await either(fast, () => slow(it, to, o, tell, stop)); return tail(to, r.bytes, r.sec, r.copy ? '화질 그대로' : '');
    } }); P = picker('film', q.stale); wire(['q', 'wide', 'fps'], q);
  };

  // ---- 사진 ----
  const utif = once(() => import(CDN + 'utif2@4.1.0/+esm').then(m => m.default || m));
  const gif = once(() => import(CDN + 'gifenc@1.0.3/dist/gifenc.esm.js'));
  const paint = (src, w, h) => { const c = I.canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; };
  async function vector(file) {
    const text = await file.text(), doc = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement; if (doc.nodeName !== 'svg') throw new Say('읽을 수 없는 SVG 파일이에요.'); const box = (doc.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), n = k => { const v = doc.getAttribute(k) || ''; return /^[\d.]+(px)?$/.test(v) ? parseFloat(v) : 0; };
    // 작게 적힌 그림도 크게 뽑는다. 선으로 된 그림이라 흐려지지 않는다
    let w = n('width') || box[2] || 300, h = n('height') || box[3] || 300; const k = Math.max(1, 2048 / Math.max(w, h)); if (box.length !== 4) doc.setAttribute('viewBox', `0 0 ${w} ${h}`); w = Math.round(w * k); h = Math.round(h * k); doc.setAttribute('width', w); doc.setAttribute('height', h);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' })), im = new Image(); try { im.src = url; await im.decode(); return paint(im, w, h); } catch (e) { throw new Say('이 SVG 파일은 그리지 못했어요.'); } finally { URL.revokeObjectURL(url); }
  }
  // 파일을 캔버스로. 여러 쪽인 TIFF만 여러 장이 나온다
  async function pages(file, e, tell, stop) {
    const h = await I.head(file), s = String.fromCharCode(...h.slice(0, 4)); if (e === 'svg' || /^\s*(<\?xml|<svg)/.test(new TextDecoder().decode(h))) return [await vector(file)];
    if (s === 'II*\0' || s === 'MM\0*') { try { const U = await utif(), buf = await file.arrayBuffer(), list = U.decode(buf).filter(d => d.t256 || d.width); return list.map(d => { U.decodeImage(buf, d); const c = I.canvas(d.width, d.height); c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(new Uint8ClampedArray(U.toRGBA8(d)), d.width, d.height), 0, 0); return c; }); } catch (x) { console.warn(x); } }
    try { const b = await I.bitmap(file, kind(h, file.name)), c = paint(b, b.width, b.height); b.close(); return [c]; } catch (x) { if (x instanceof Say) throw x; }
    const src = alias(file, e), r = await ffmpeg([src], ['-i', '/in/' + src.name, '-frames:v', '1', '-pix_fmt', 'rgba', '/out.png'], '/out.png', { tell, stop }); if (!r.bytes?.length) { console.warn(r.log); throw new Say('읽을 수 없는 사진이에요. 파일이 깨졌거나 이름만 다른 형식일 수 있어요.'); } const b = await createImageBitmap(new Blob([r.bytes], { type: 'image/png' })), c = paint(b, b.width, b.height); b.close(); return [c];
  }
  const flat = c => { const f = I.canvas(c.width, c.height), x = f.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, f.width, f.height); x.drawImage(c, 0, 0); return f; }, pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const square = (c, s) => { const k = Math.min(s / c.width, s / c.height), o = I.canvas(s, s), x = o.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, (s - c.width * k) / 2, (s - c.height * k) / 2, c.width * k, c.height * k); return o; };
  async function shape(c, to, q, tell, stop) {
    if (to === 'jpg') { const f = flat(c), b = await I.jpeg(f, q); I.free(f); return b; } if (to === 'png') return I.encode(c, 'image/png');
    if (to === 'webp') { const b = await I.encode(c, 'image/webp', q); if (b.type === 'image/webp') return b; const png = await I.encode(c, 'image/png'), r = await ffmpeg([{ name: 'in.png', data: png }], ['-i', '/in/in.png', '-c:v', 'libwebp', '-q:v', String(Math.round(q * 100)), '/out.webp'], '/out.webp', { tell, stop }); if (!r.bytes?.length) throw Error('webp'); return r.bytes; }
    if (to === 'bmp') { const f = flat(c); return bmp(pixels(f), f.width, f.height); } if (to === 'tiff') return (await utif()).encodeImage(pixels(c), c.width, c.height);
    if (to === 'gif') { const G = await gif(), px = pixels(c); let clear = false; for (let i = 3; i < px.length; i += 4) if (px[i] < 128) { clear = true; break; } const format = clear ? 'rgba4444' : 'rgb565', colors = G.quantize(px, 256, { format, oneBitAlpha: clear }), e = G.GIFEncoder(), at = clear ? colors.findIndex(p => p[3] === 0) : -1; e.writeFrame(G.applyPalette(px, colors, format), c.width, c.height, { palette: colors, ...(at >= 0 ? { transparent: true, transparentIndex: at } : {}) }); e.finish(); return e.bytes(); }
    const list = []; for (const s of [16, 32, 48, 256]) { const o = square(c, s); list.push(s < 256 ? { size: s, px: pixels(o) } : { size: s, png: new Uint8Array(await (await I.encode(o, 'image/png')).arrayBuffer()) }); } return ico(list);
  }
  async function toPdf(list, q) {
    const { PDFDocument } = await I.pdfLib(), doc = await PDFDocument.create(); for (const c of list) { const f = flat(c), im = await doc.embedJpg(new Uint8Array(await (await I.jpeg(f, q)).arrayBuffer())), k = Math.min(.75, 14400 / Math.max(c.width, c.height)); doc.addPage([c.width * k, c.height * k]).drawImage(im, { x: 0, y: 0, width: c.width * k, height: c.height * k }); I.free(f); } return doc.save();
  }
  api.photo = () => {
    let P; const q = queue({ open: async f => { if (!f.size) throw new Say('빈 파일이에요.'); const e = ext(f.name); if (f.type.startsWith('video/') || FILM.includes(e) && !['gif', 'webp'].includes(e)) throw away('사진이 아니라 동영상이에요. 동영상 변환기에서 GIF나 MP4로 바꿀 수 있어요.', '/video-converter?to=gif', '동영상 변환기로 열기'); return { file: f, name: f.name, ext: e }; }, limit: 100, tail: () => '', look: it => size(it.file.size), ready: (items, busy) => P?.ready(items, busy), run: async (it, tell, stop) => {
      const to = P.to, quality = Number($('q').value), long = Number($('long').value), list = (await pages(it.file, it.ext, tell, stop)).map(c => { const k = long / Math.max(c.width, c.height); if (!long || k >= 1) return c; const s = paint(c, Math.max(1, Math.round(c.width * k)), Math.max(1, Math.round(c.height * k))); I.free(c); return s; }); if (!list.length) throw new Say('그림이 없는 파일이에요.'); const px = `${list[0].width} × ${list[0].height}`; let blob, e = '.' + to; tell(.5);
      if (to === 'pdf') blob = new Blob([await toPdf(list, quality)], { type: MIME.pdf });
      else { const made = []; for (const c of list) { const b = await shape(c, to, quality, tell, stop); made.push(b instanceof Blob ? b : new Blob([b], { type: MIME[to] })); } if (made.length === 1) blob = made[0]; else { e = '.zip'; blob = new Blob(zip(await Promise.all(made.map(async (b, i) => ({ name: `${String(i + 1).padStart(2, '0')}.${to}`, bytes: new Uint8Array(await b.arrayBuffer()) })))), { type: 'application/zip' }); } }
      list.forEach(I.free); return { blob, ext: e, say: [label(to), size(blob.size), to === 'ico' ? '16~256' : px, list.length > 1 ? `${list.length}쪽` : ''].filter(Boolean).join(' · ') };
    } }); P = picker('photo', q.stale); wire(['q', 'long'], q);
  };

  // ---- 문서: 짝에 맞는 도구로 파일을 들고 간다 ----
  api.paper = ways => {
    const src = $('src'), dst = $('dst'), fill = () => { const old = dst.value; dst.replaceChildren(...Object.keys(ways[src.value]).map(t => new Option(label(t), t))); if (ways[src.value][old]) dst.value = old; show(); }, show = () => { $('ro').textContent = ro(dst.value).slice(label(dst.value).length); document.querySelectorAll('[data-pair]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pair === src.value + '-' + dst.value)); };
    src.addEventListener('change', fill); dst.addEventListener('change', show); document.querySelectorAll('[data-pair]').forEach(b => b.addEventListener('click', () => { const [f, t] = b.dataset.pair.split('-'); src.value = f; fill(); dst.value = t; show(); }));
    const h = /^#([a-z0-9]+)-([a-z0-9]+)$/.exec(location.hash); if (h && ways[h[1]]?.[h[2]]) { src.value = h[1]; fill(); dst.value = h[2]; show(); } else fill();
    I.drop(async files => {
      $('errs').replaceChildren(); const e = ext(files[0].name); if (!ways[e]) { $('errs').append(I.banner(['docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt'].includes(e) ? '워드·엑셀·파워포인트 파일은 아직 못 바꿔요. 그 프로그램에서 PDF로 저장할 수 있어요.' : `${files[0].name}: 여기서 바꿀 수 없는 파일이에요.`)); document.querySelector('.calc').classList.remove('is-on'); return; }
      if (e !== src.value) { src.value = e; fill(); } $('status').textContent = '파일 여는 중'; try { const key = await I.give(files.filter(f => ext(f.name) === e)); location.href = ways[e][dst.value] + key; } catch (x) { console.warn(x); $('status').textContent = ''; $('errs').append(I.banner('파일을 넘기지 못했어요. 아래 도구에서 바로 넣어 주세요.')); }
    });
  };
  root.Convert = api;
})(globalThis);
