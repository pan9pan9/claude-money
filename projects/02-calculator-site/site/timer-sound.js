// 타이머 소리. 녹음한 파일 없이 Web Audio로 그 자리에서 만든다
(root => {
  // 한 음: 크기는 바로 올렸다가 서서히 줄인다. up은 커지는 데 걸리는 초, hold는 줄기 시작하기 전까지의 초
  function note(x, out, at, hz, len, vol, { type = 'sine', up = .004, hold = 0 } = {}) {
    const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + up); if (hold) g.gain.setValueAtTime(vol, at + up + hold); g.gain.exponentialRampToValueAtTime(vol / 1000, at + len); g.gain.linearRampToValueAtTime(0, at + len + .01);
    o.connect(g).connect(out); o.start(at); o.stop(at + len + .02); return o;
  }
  const bell = (x, out, at, hz, len, vol) => [[1, 1, 1], [2, .6, .8], [2.76, .4, .55], [4.07, .25, .35], [5.4, .16, .22]].map(([k, v, l]) => note(x, out, at, hz * k, len * l, vol * v));
  const wood = (x, out, at, hz, vol) => [note(x, out, at, hz, .55, vol), note(x, out, at, hz * 3.93, .12, vol * .35), note(x, out, at, hz * 9.2, .04, vol * .15)];
  // [이름, 한 번 우는 길이(초), 만드는 법]. 되풀이할 때는 이 길이마다 다시 운다
  const RINGS = {
    bell: ['종소리', 2.4, (x, out, t) => [...bell(x, out, t, 660, 2.2, .34), ...bell(x, out, t + .8, 660, 1.6, .34)]],
    beep: ['삐삐', 1.3, (x, out, t) => [0, .14, .28, .42].map(d => note(x, out, t + d, 2093, .1, .3, { type: 'square', hold: .07 }))],
    chime: ['딩동댕', 2.8, (x, out, t) => [523.25, 659.25, 783.99, 1046.5].flatMap((hz, i) => [note(x, out, t + i * .32, hz, 1.5, .4), note(x, out, t + i * .32, hz * 2, .8, .13), note(x, out, t + i * .32, hz * 3, .3, .06)])],
    wood: ['실로폰', 2, (x, out, t) => [783.99, 1046.5, 1318.51, 1046.5, 1318.51, 1567.98].flatMap((hz, i) => wood(x, out, t + i * .16, hz, .5))],
    buzz: ['부저', 1.8, (x, out, t) => { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; f.connect(out); return [185, 187.5, 370].map((hz, i) => note(x, f, t, hz, 1.25, i === 2 ? .14 : .27, { type: 'sawtooth', up: .01, hold: 1.1 })); }],
    bowl: ['은은하게', 5, (x, out, t) => [[261.63, .36], [262.6, .22], [709, .15], [1330, .07]].map(([hz, v]) => note(x, out, t, hz, 4.6, v, { up: .12 }))]
  };
  // 짧은 알림: 3·2·1, 시작, 쉬기, 미리 알림
  const CUES = {
    tick: (x, out, t) => [note(x, out, t, 880, .14, .5, { hold: .06 })], go: (x, out, t) => [note(x, out, t, 1318.51, .5, .5, { hold: .3 }), note(x, out, t, 2637, .5, .12, { hold: .3 })],
    rest: (x, out, t) => [note(x, out, t, 659.25, .28, .5, { hold: .15 }), note(x, out, t + .28, 493.88, .5, .5, { hold: .25 })], soon: (x, out, t) => [0, .22].map(d => note(x, out, t + d, 987.77, .18, .45, { hold: .08 }))
  };
  const api = { RINGS, CUES };

  // 브라우저는 화면을 한 번 누르기 전에는 소리를 내지 못하게 막는다. 누를 때마다 wake()를 불러 풀고, ready()로 풀렸는지 본다
  api.make = () => {
    let x = null, out = null, vol = .7, live = []; const loud = v => v ** 1.6 * 1.25;
    function open() { if (x) return; const C = root.AudioContext || root.webkitAudioContext; if (!C) return; x = new C(); out = x.createGain(); out.gain.value = loud(vol); const press = x.createDynamicsCompressor(); press.threshold.value = -8; press.ratio.value = 8; out.connect(press).connect(x.destination); }
    // 아이폰의 무음 스위치가 켜져 있어도 알람은 나게 한다(사파리 16.4부터)
    const wake = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} open(); return x && x.state !== 'running' ? x.resume().catch(() => {}) : Promise.resolve(); };
    const play = (make, wait = 0) => { if (!x || x.state !== 'running') return false; const nodes = make(x, out, x.currentTime + .01 + Math.max(0, wait)); live.push(...nodes); nodes.forEach(n => { n.onended = () => { live = live.filter(o => o !== n); }; }); return true; };
    return {
      wake, ready: () => x?.state === 'running', ring: (kind, wait) => play((RINGS[kind] || RINGS.bell)[2], wait), cue: (kind, wait) => play(CUES[kind], wait), get volume() { return vol; }, set volume(v) { vol = v; if (out) out.gain.value = loud(v); },
      stop() { live.forEach(n => { try { n.stop(); } catch (e) {} }); live = []; }
    };
  };
  if (typeof module !== 'undefined') module.exports = api; else root.TimerSound = api;
})(globalThis);
