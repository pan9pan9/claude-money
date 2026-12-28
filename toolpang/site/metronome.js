// 메트로놈의 셈: 다음 소리가 언제 무엇인지, 두드려서 빠르기 재기, 점점 빠르게. 화면은 metronome-ui.js
(root => {
  const MIN = 20, MAX = 300, clamp = v => Math.min(MAX, Math.max(MIN, Math.round(v)));
  // 박마다의 세기: 3 강, 2 중간, 1 약, 0 쉼. 6/8은 8분음표 하나를 한 박으로 센다
  const SIGNS = { '2/4': [3, 1], '3/4': [3, 1, 1], '4/4': [3, 1, 2, 1], '5/4': [3, 1, 1, 2, 1], '6/8': [3, 1, 1, 2, 1, 1], '7/8': [3, 1, 2, 1, 2, 1, 1], '9/8': [3, 1, 1, 2, 1, 1, 2, 1, 1], '12/8': [3, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1] };
  // 한 박 안에서 소리가 나는 자리(0부터 1 앞까지)
  const SUBS = { 1: [0], 2: [0, 1 / 2], 3: [0, 1 / 3, 2 / 3], 4: [0, 1 / 4, 1 / 2, 3 / 4], swing: [0, 2 / 3] };
  // 메트로놈에 흔히 적힌 빠르기말. [이 빠르기부터, 이름, 뜻]
  const WORDS = [[200, '프레스티시모', '더 빠를 수 없이 빠르게'], [168, '프레스토', '매우 빠르게'], [120, '알레그로', '빠르게'], [108, '모데라토', '보통 빠르기로'], [76, '안단테', '걷는 빠르기로'], [66, '아다지오', '느리게'], [60, '라르게토', '라르고보다 조금 빠르게'], [0, '라르고', '아주 느리게']];
  const word = bpm => { const [, name, mean] = WORDS.find(w => bpm >= w[0]); return { name, mean }; };

  // 점점 빠르게: every마디마다 by씩 바꾸어 goal에서 멈춘다. bar는 0부터 센 마디
  const ramp = (from, bar, { every, by, goal }) => { const d = Math.sign(goal - from) * by * Math.floor(bar / every); return goal >= from ? Math.min(goal, from + d) : Math.max(goal, from + d); };
  // 쉬는 마디: play마디 치고 mute마디 쉰다
  const silent = (bar, { play, mute }) => bar % (play + mute) >= play;

  // 다음에 날 소리. at은 {time, bar, beat, sub}이고, 이 소리가 무엇인지와 그다음 자리를 함께 준다. 시각은 초
  // 한 박의 시작 시각(from)에서 자리마다 더해 나누기 때문에 소리가 여러 번 더해도 어긋나지 않는다
  function next(at, { bpm, beats, sub, gap }) {
    const spots = SUBS[sub] || SUBS[1], size = 60 / bpm, beat = at.beat % beats.length, level = beats[beat], quiet = !!gap && silent(at.bar, gap), i = Math.min(at.sub, spots.length - 1);
    const hit = { time: at.from + spots[i] * size, bar: at.bar, beat, sub: i, level: quiet || !level ? 0 : i ? .5 : level, quiet };
    if (i + 1 < spots.length) return { hit, at: { from: at.from, bar: at.bar, beat, sub: i + 1 } };
    const end = beat + 1 >= beats.length; return { hit, at: { from: at.from + size, bar: at.bar + (end ? 1 : 0), beat: end ? 0 : beat + 1, sub: 0 } };
  }

  // 두드린 시각들(ms)로 빠르기를 잰다. 마지막 여덟 번만 쓰고, 2.5초 넘게 쉬었으면 새로 센다
  function tap(times) { let l = times.slice(-8); const cut = l.findLastIndex((t, i) => i && t - l[i - 1] > 2500); if (cut > 0) l = l.slice(cut); return l.length < 2 ? null : clamp(60000 * (l.length - 1) / (l.at(-1) - l[0])); }

  // 소리. 딸깍 하나는 짧아야 겹치지 않는다. 세기에 따라 높이와 크기가 다르다. level .5는 박 사이의 작은 소리
  const env = (x, out, at, vol, len) => { const g = x.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(vol / 1000, at + len); g.connect(out); return g; };
  const osc = (x, out, at, hz, vol, len, type = 'sine', to = hz) => { const o = x.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz, at); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + len); o.connect(env(x, out, at, vol, len)); o.start(at); o.stop(at + len + .01); return o; };
  let hiss = null; const noise = (x, out, at, hz, vol, len, type = 'bandpass') => { if (!hiss || hiss.x !== x) { const b = x.createBuffer(1, x.sampleRate / 4, x.sampleRate), d = b.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = s * 48271 % 2147483647; d[i] = s / 1073741823.5 - 1; } hiss = { x, b }; } const n = x.createBufferSource(), f = x.createBiquadFilter(); n.buffer = hiss.b; f.type = type; f.frequency.value = hz; n.connect(f).connect(env(x, out, at, vol, len)); n.start(at); n.stop(at + len + .01); return n; };
  const V = { 3: 1, 2: .8, 1: .62, .5: .34 }, P = { 3: 1.5, 2: 1.2, 1: 1, .5: .84 };
  const SOUNDS = {
    click: ['딸깍', (x, o, t, l) => [osc(x, o, t, 1700 * P[l], V[l] * .7, .035, 'triangle'), noise(x, o, t, 3400 * P[l], V[l] * .5, .02)]],
    wood: ['나무', (x, o, t, l) => [osc(x, o, t, 760 * P[l], V[l] * .8, .07), osc(x, o, t, 760 * P[l] * 2.42, V[l] * .3, .03)]],
    beep: ['삐', (x, o, t, l) => [osc(x, o, t, 880 * (l === 3 ? 2 : l === 2 ? 1.5 : 1), V[l] * .55, .09)]],
    bell: ['카우벨', (x, o, t, l) => [osc(x, o, t, 562 * P[l], V[l] * .3, .16, 'square'), osc(x, o, t, 845 * P[l], V[l] * .3, .13, 'square')]],
    drum: ['드럼', (x, o, t, l) => l === 3 ? [osc(x, o, t, 160, 1, .16, 'sine', 48), noise(x, o, t, 8000, .22, .04, 'highpass')] : l === 2 ? [noise(x, o, t, 1800, .8, .11), osc(x, o, t, 210, .45, .08)] : [noise(x, o, t, 8000, V[l] * .75, .045, 'highpass')]]
  };

  const api = { MIN, MAX, SIGNS, SUBS, WORDS, SOUNDS, clamp, word, ramp, silent, next, tap };
  if (typeof module !== 'undefined') module.exports = api; else root.Metronome = api;
})(globalThis);
