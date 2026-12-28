// 화면 녹화. 화면과 소리는 이 기기 안에서만 다룬다. 녹화하는 동안 2초마다 조각을 IndexedDB에 적어 메모리를 비우고, 창이 갑자기 닫혀도 남아 있게 한다
(root => {
  // 브라우저와 운영체제마다 컴퓨터 소리가 되는지(2026-12-28 MDN 호환표). 실제로 들어오는지는 녹화를 시작한 뒤 다시 본다
  function sound(ua) {
    if (/Firefox\//.test(ua)) return { can: false, say: '파이어폭스는 컴퓨터 소리를 녹화하지 못해요. 소리가 필요하면 크롬이나 엣지에서 열어 주세요.' };
    if (!/Chrome\//.test(ua) && /Safari\//.test(ua)) return { can: false, say: '사파리는 컴퓨터 소리를 녹화하지 못해요. 소리가 필요하면 크롬이나 엣지에서 열어 주세요.' };
    if (/Windows|CrOS/.test(ua)) return { can: true, say: '고르는 창에서 오디오 공유를 켜야 컴퓨터 소리가 들어가요.' };
    if (/Mac OS X/.test(ua)) return { can: true, say: '맥에서는 탭을 고르고 오디오 공유를 켜야 소리가 들어가요. 전체 화면 소리는 크롬과 맥 버전에 따라 안 될 수 있어요.' };
    return { can: true, say: '탭을 고르고 오디오 공유를 켜야 소리가 들어가요.' };
  }
  const phone = (ua, touch) => /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && touch > 1 ? 'iphone' : /Android/.test(ua) ? 'galaxy' : '';
  // 크기가 바뀌어도 깨지지 않는 avc3를 먼저 고른다. avc1은 창 크기가 바뀌면 그 뒤가 모두 깨진다(크롬 159에서 확인)
  const TYPES = ['video/mp4;codecs=avc3.640033,mp4a.40.2', 'video/mp4;codecs=avc3.640033,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/mp4', 'video/webm'];
  // 화면 글씨가 뭉개지지 않을 만큼. 가만히 있는 화면은 실제로 훨씬 덜 쓴다
  const rate = (w, h, fps) => Math.round(Math.max(3e6, Math.min(2e7, w * h * fps * .09)));
  const pad = n => String(n).padStart(2, '0'), label = d => `화면녹화_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
  const api = { sound, phone, rate, label, TYPES }; if (typeof module !== 'undefined') { module.exports = api; return; }

  const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  // ---- 녹화 조각 보관함 ----
  const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); let opened;
  const db = () => opened ||= new Promise((ok, no) => { const r = indexedDB.open('toolpang-rec', 1); r.onupgradeneeded = () => { r.result.createObjectStore('rec', { keyPath: 'id' }); r.result.createObjectStore('chunk', { keyPath: ['id', 'n'] }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const put = async (store, v) => { const t = (await db()).transaction(store, 'readwrite'); t.objectStore(store).put(v); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); };
  const all = id => IDBKeyRange.bound([id, 0], [id, Infinity]);
  const forget = async id => { try { const t = (await db()).transaction(['rec', 'chunk'], 'readwrite'); t.objectStore('rec').delete(id); t.objectStore('chunk').delete(all(id)); } catch (e) {} };
  const parts = async id => (await ask((await db()).transaction('chunk').objectStore('chunk').getAll(all(id)))).map(c => c.blob);
  // 다른 창에서 지금 녹화하거나 다듬는 것은 건드리지 않는다. 창이 닫히면 자물쇠가 저절로 풀린다
  const hold = id => navigator.locks?.request('rec-' + id, () => new Promise(() => {})), held = async id => !!(await navigator.locks?.query())?.held.some(l => l.name === 'rec-' + id);

  api.start = () => {
    const I = root.Papers.inside, ua = navigator.userAgent, ui = root.Clip.mount({ name: () => rec ? label(new Date(rec.id)) : '화면녹화', saved: () => { if (rec) { rec.saved = true; put('rec', { ...rec, live: undefined }).catch(() => {}); } } });
    let rec = null, screen = null, mic = null, voice = null, maker = null, ctx = null, tick = 0, from = 0, spent = 0, wake = null, loose = []; const title = document.title, say = t => { $('live-say').textContent = t; }, warn = t => { $('errs').replaceChildren(...(t ? [I.banner(t)] : [])); };
    const step = n => { $('start').hidden = n !== 'start'; $('live').hidden = n !== 'live'; $('opening').hidden = n !== 'open'; $('edit').hidden = n !== 'edit'; $('calc').classList.toggle('is-on', n === 'edit'); };
    // 휴대폰: 기기에 든 녹화 기능을 바로 알려 준다
    api.phone = who => { $('start').hidden = true; $('phone-at').append($('phone')); $('phone').classList.add('is-top'); $(who === 'iphone' ? 'way-iphone' : 'way-galaxy').open = true; $(who === 'iphone' ? 'way-galaxy' : 'way-iphone').open = false; };
    const who = phone(ua, navigator.maxTouchPoints); if (who || !navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') { if (who) api.phone(who); else { $('begin').disabled = true; warn('이 브라우저는 화면 녹화를 지원하지 않아요. 크롬이나 엣지에서 열어 주세요.'); } return; }
    const can = sound(ua); $('sys').checked = can.can; $('sys').disabled = !can.can; $('sys-say').textContent = can.say; const tellSys = () => { $('sys-say').hidden = can.can && !$('sys').checked; }; $('sys').addEventListener('change', tellSys);

    // 마이크는 켜는 순간에 허락을 받는다. 화면을 고른 뒤에 물으면 다른 탭에 가려 못 본다
    const level = stream => { ctx ||= new AudioContext(); ctx.resume(); const a = ctx.createAnalyser(); a.fftSize = 512; ctx.createMediaStreamSource(stream).connect(a); const b = new Uint8Array(256); return () => { a.getByteTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 60); }; };
    let hear = null; setInterval(() => { if (hear && !$('start').hidden) $('mic-bar').firstElementChild.style.width = hear() * 100 + '%'; }, 120);
    $('mic').addEventListener('change', async () => { warn(''); if (!$('mic').checked) { mic?.getTracks().forEach(t => t.stop()); mic = hear = null; $('mic-bar').hidden = true; return; } $('begin').disabled = true; try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); hear = level(mic); $('mic-bar').hidden = false; } catch (e) { $('mic').checked = false; warn(e.name === 'NotFoundError' ? '연결된 마이크가 없어요.' : '마이크를 쓸 수 없어요. 주소창 옆 설정에서 마이크를 허용한 뒤 다시 켜 주세요.'); } $('begin').disabled = false; });

    const now = () => spent + (from ? performance.now() - from : 0), hms = ms => root.Media.clock(Math.floor(ms / 1000));
    function clock() { const t = hms(now()), off = maker?.state === 'paused'; $('time').textContent = t; document.title = off ? `멈춤 ${t} | 도구팡` : `● ${t} 녹화 중 | 도구팡`; for (const [id, f] of [['meter-sys', rec?.live?.sys], ['meter-mic', rec?.live?.mic]]) if (f) $(id).firstElementChild.style.width = (off ? 0 : f() * 100) + '%'; }
    async function begin() {
      warn(''); const fps = Number($('fps-rec').value), sys = $('sys').checked; $('begin').disabled = true;
      try { screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: fps, max: fps }, width: { max: 2560 }, height: { max: 1600 } }, audio: sys ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : false, systemAudio: sys ? 'include' : 'exclude', windowAudio: sys ? 'system' : 'exclude', surfaceSwitching: 'include', selfBrowserSurface: 'exclude' }); }
      catch (e) { $('begin').disabled = false; if (e.name !== 'NotAllowedError') warn('화면을 가져오지 못했어요. 다른 화면을 골라 다시 해 주세요.'); else if (/Mac OS X/.test(ua) && /system/i.test(e.message)) warn('맥이 화면 녹화를 막고 있어요. 시스템 설정의 개인정보 보호 및 보안 → 화면 및 시스템 오디오 녹음에서 이 브라우저를 켜고 다시 열어 주세요.'); return; }
      $('begin').disabled = false; const v = screen.getVideoTracks()[0], heard = screen.getAudioTracks(), live = {}; loose = []; spent = 0; from = 0;
      try {
        const seen = $('seen'); seen.srcObject = new MediaStream([v]); seen.play().catch(() => {}); step('live'); $('live').classList.remove('is-off'); say('곧 시작해요'); $('time').textContent = '0:00';
        // 탭을 고르면 '공유 중' 줄이 생기면서 화면 크기가 한 번 바뀐다. 크기가 가라앉은 뒤에 시작해야 다시 압축할 일이 없다
        let mixed = false, was = '', still = 0; const dim = () => { const s = v.getSettings(); return `${seen.videoWidth || s.width}x${seen.videoHeight || s.height}`; }; for (let i = 0; i < 15 && still < 5; i++) { const d = dim(); still = d === was && !d.startsWith('0') ? still + 1 : 0; was = d; await sleep(100); } seen.onresize = () => { if (from || spent) { if (dim() !== was) { mixed = true; if (rec) rec.mixed = true; } } };
        if (v.readyState === 'ended') throw Error('ended'); let audio = []; if (heard.length) live.sys = level(new MediaStream(heard)); if (mic) live.mic = level(mic); if (heard.length && mic) { voice = ctx.createMediaStreamDestination(); for (const s of [new MediaStream(heard), mic]) ctx.createMediaStreamSource(s).connect(voice); audio = voice.stream.getAudioTracks(); } else audio = heard.length ? heard : mic ? mic.getAudioTracks().map(t => t.clone()) : [];
        const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '', s = v.getSettings(), w = seen.videoWidth || s.width, h = seen.videoHeight || s.height; maker = new MediaRecorder(new MediaStream([v, ...audio]), { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: rate(w, h, fps), audioBitsPerSecond: 160000, videoKeyFrameIntervalDuration: 1000 });
        rec = { id: Date.now(), type: (maker.mimeType || type).split(';')[0], ms: 0, bytes: 0, mixed, saved: false, live }; const me = rec; hold(me.id); let n = 0, line = Promise.resolve(); const done = new Promise(r => { maker.onstop = r; });
        maker.ondataavailable = e => { if (!e.data.size) return; const k = n++, blob = e.data; me.bytes += blob.size; me.ms = now(); line = line.then(async () => { try { await put('chunk', { id: me.id, n: k, blob }); await put('rec', { id: me.id, type: me.type, ms: me.ms, bytes: me.bytes, mixed: me.mixed, saved: false }); } catch (err) { if (!loose.length) say('저장 공간이 모자라 메모리에 담고 있어요. 곧 멈추고 저장해 주세요.'); loose.push([k, blob]); } }); };
        maker.onerror = () => { if (maker.state !== 'inactive') maker.stop(); }; v.addEventListener('ended', finish); maker.start(2000); from = performance.now(); clock(); tick = setInterval(clock, 250);
        $('meter-sys').parentNode.hidden = !live.sys; $('meter-mic').parentNode.hidden = !live.mic; $('pause').lastElementChild.textContent = '잠깐 멈추기'; const lost = sys && !heard.length; say(''); if (lost) warn(`지금 녹화에는 컴퓨터 소리가 들어가지 않아요. ${can.say}`);
        try { wake = await navigator.wakeLock?.request('screen'); } catch (e) {} const room = await navigator.storage?.estimate?.().catch(() => null); if (room && room.quota - room.usage < 1e9) say(`브라우저가 쓸 수 있는 공간이 ${Math.round((room.quota - room.usage) / 1e6)}MB 남았어요. 길게 녹화하면 모자랄 수 있어요.`);
        await done; await line; await wrap(me, n);
      } catch (e) { if (e.message !== 'ended') { console.warn(e); warn('녹화하지 못했어요. 다른 화면을 골라 다시 해 주세요.'); } close(); step('start'); }
    }
    const finish = () => { if (maker && maker.state !== 'inactive') { if (from) spent += performance.now() - from; from = 0; maker.stop(); } };
    function close() { clearInterval(tick); document.title = title; screen?.getTracks().forEach(t => t.stop()); $('seen').srcObject = null; voice = null; wake?.release().catch(() => {}); wake = null; if (mic) { mic.getTracks().forEach(t => t.stop()); mic = hear = null; $('mic').checked = false; $('mic-bar').hidden = true; } from = 0; }
    // 조각을 모아 편집 화면으로 넘긴다. 디스크에 있는 조각을 잇기만 해서 길어도 메모리를 거의 쓰지 않는다
    async function wrap(r) { close(); step('open'); let list = []; try { list = await parts(r.id); } catch (e) {} for (const [k, b] of loose) list.splice(k, 0, b); if (!list.length) { warn('녹화된 것이 없어요. 다시 녹화해 주세요.'); step('start'); return; }
      const file = new File(list, label(new Date(r.id)) + (r.type.includes('mp4') ? '.mp4' : '.webm'), { type: r.type }); step('edit'); try { await ui.load(file, { mixed: r.mixed, mp4: false }); rec = r; } catch (e) { console.warn(e); $('edit').hidden = true; $('calc').classList.remove('is-on'); warn('녹화한 파일을 여는 데 실패해서 그대로 저장했어요.'); I.save(file, file.name); step('start'); } }
    $('begin').addEventListener('click', begin); $('end').addEventListener('click', finish);
    $('pause').addEventListener('click', () => { if (!maker) return; if (maker.state === 'recording') { maker.pause(); spent += performance.now() - from; from = 0; $('pause').lastElementChild.textContent = '이어서 녹화'; } else if (maker.state === 'paused') { maker.resume(); from = performance.now(); $('pause').lastElementChild.textContent = '잠깐 멈추기'; } $('live').classList.toggle('is-off', maker.state === 'paused'); clock(); });
    $('again').addEventListener('click', () => { if (ui.busy) return; if (rec && !rec.saved && !confirm('저장하지 않은 녹화가 지워져요. 새로 녹화할까요?')) return; if (rec) forget(rec.id); rec = null; $('view').removeAttribute('src'); warn(''); $('status').textContent = ''; step('start'); });
    addEventListener('beforeunload', e => { if (maker?.state === 'recording' || maker?.state === 'paused' || rec && !rec.saved) e.preventDefault(); });
    // 지난번에 저장하지 않은 녹화가 남아 있으면 알려 준다. 저장한 것은 지운다
    (async () => { let old = []; try { old = await ask((await db()).transaction('rec').objectStore('rec').getAll()); } catch (e) { return; } for (const r of old) { if (await held(r.id)) continue; if (r.saved || !r.bytes) { forget(r.id); continue; } if (!$('left').hidden) continue; $('left').hidden = false; $('left-say').textContent = `저장하지 않은 녹화가 있어요. ${new Date(r.id).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}, ${hms(r.ms)}`; $('left-open').onclick = () => { $('left').hidden = true; hold(r.id); loose = []; wrap(r); }; $('left-del').onclick = () => { $('left').hidden = true; forget(r.id); }; } })();
    tellSys(); step('start'); root.RecUI = { get rec() { return rec; }, get maker() { return maker; }, get mic() { return mic; }, step, load: ui.load };
  };
  root.Rec = api;
})(globalThis);
