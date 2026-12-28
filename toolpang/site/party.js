// 소리와 꽃가루. 뽑기와 놀이가 함께 쓴다. 소리는 파일 없이 브라우저가 바로 만들고, 끄면 모든 도구에서 꺼진다
(root => {
  const KEY = 'sound', still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = true, ctx = null, out = null, hiss = null, last = 0; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  // 소리는 사람이 누른 뒤에만 켤 수 있다. 누를 때마다 깨워 둔다(아이폰은 화면을 벗어나면 다시 잠든다)
  function wake() {
    if (!on) return null; const Kind = root.AudioContext || root.webkitAudioContext; if (!Kind) return null;
    if (!ctx) { ctx = new Kind(); out = ctx.createDynamicsCompressor(); const g = ctx.createGain(); g.gain.value = .8; out.connect(g); g.connect(ctx.destination); hiss = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx;
  }
  ['pointerdown', 'keydown'].forEach(k => document.addEventListener(k, wake, { capture: true, passive: true }));
  const live = () => on && ctx && ctx.state === 'running';
  // 음 하나. at초 뒤에 시작해 long초 동안 사그라든다
  function note(hz, { at = 0, long = .2, loud = .2, kind = 'sine', to = hz } = {}) {
    if (!live()) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = kind; o.frequency.setValueAtTime(hz, t); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g); g.connect(out); o.start(t); o.stop(t + long + .02);
  }
  // 바람 소리를 좁게 걸러 딱딱한 것이 부딪히는 소리를 낸다
  function tap(hz, { at = 0, long = .03, loud = .3, q = 2 } = {}) {
    if (!live()) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q;
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .1); s.stop(t + long + .02);
  }
  // 너무 잦으면 한 덩어리로 들린다. gap초 안에 다시 부르면 넘어간다
  const spaced = (gap, f) => { if (!live() || ctx.currentTime - last < gap) return; last = ctx.currentTime; f(); };
  const sound = {
    // 돌림판 바늘이 못에 걸리는 소리
    tick: () => spaced(.028, () => { tap(2600, { loud: .5, long: .024 }); note(1150, { long: .03, loud: .05, kind: 'triangle', to: 700 }); }),
    // 구슬이나 말이 부딪히는 소리. power는 0~1
    hit: (power = .5, hz = 1500) => spaced(.02, () => { tap(hz, { loud: .08 + .4 * power, long: .03 + .02 * power, q: 3 }); }),
    // 핀볼 범퍼가 튕겨 내는 소리와 충격파
    pong: (k = 0) => spaced(.04, () => { note(520 + k * 70, { long: .12, loud: .16, kind: 'square', to: 1040 + k * 90 }); tap(1800, { loud: .3, long: .03 }); }),
    boom: () => { note(170, { long: .26, loud: .3, to: 52 }); tap(420, { loud: .28, long: .14, q: .8 }); },
    // 판에 돌이나 말을 놓는 소리
    place: () => { tap(900, { loud: .7, long: .05, q: 1.4 }); note(210, { long: .07, loud: .22, to: 120 }); },
    // 한 걸음 옮길 때. 갈수록 높아지게 k를 올린다
    step: (k = 0) => note(392 * 2 ** (k % 15 / 12), { long: .11, loud: .1, kind: 'triangle' }),
    // 되는 것, 안 되는 것
    good: () => { note(784, { long: .14, loud: .13, kind: 'triangle' }); note(1175, { at: .08, long: .22, loud: .13, kind: 'triangle' }); },
    bad: () => { note(233, { long: .16, loud: .16, kind: 'triangle', to: 196 }); },
    // 당첨, 이김
    win: () => { [523, 659, 784, 1047].forEach((hz, i) => { note(hz, { at: i * .09, long: i === 3 ? .9 : .32, loud: .16, kind: 'triangle' }); note(hz * 2, { at: i * .09, long: .3, loud: .04 }); }); [1319, 1568].forEach(hz => note(hz, { at: .27, long: .8, loud: .07, kind: 'triangle' })); },
    // 짐
    lose: () => { [392, 349, 294].forEach((hz, i) => note(hz, { at: i * .15, long: .34, loud: .13, kind: 'triangle' })); }
  };
  // 소리 켜고 끄는 단추(build.js의 soundBtn). 여러 쪽이 한 값을 쓴다
  function button(id = 'sound') {
    const b = document.getElementById(id); if (!b) return; const paint = () => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); b.title = on ? '소리 끄기' : '소리 켜기'; };
    b.addEventListener('click', () => { on = !on; try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, 'off'); } catch (e) {} paint(); if (on) { wake(); setTimeout(sound.good, 60); } }); paint();
  }
  // host 위에 꽃가루를 뿌린다. 움직임을 줄인 기기에서는 하지 않는다
  const COLORS = ['#ff5a5f', '#ffb31a', '#22b573', '#2d8cff', '#7a5cff', '#ff7ab6'];
  function confetti(host, { colors = COLORS, n = 140, from = [.5, .42] } = {}) {
    if (still() || !host) return; host.querySelector(':scope>.party')?.remove(); const c = document.createElement('canvas'), r = host.getBoundingClientRect(), p = Math.min(2, devicePixelRatio || 1), w = r.width, h = r.height; if (!w) return;
    c.className = 'party'; c.setAttribute('aria-hidden', 'true'); c.width = w * p; c.height = h * p; host.append(c); const x = c.getContext('2d'); x.scale(p, p);
    const big = Math.min(1.3, Math.max(.7, w / 560)), bits = Array.from({ length: n }, () => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.5, v = (300 + Math.random() * 620) * big; return { x: w * from[0], y: h * from[1], u: Math.cos(a) * v, v: Math.sin(a) * v, a: Math.random() * 7, s: (Math.random() - .5) * 14, f: 3 + Math.random() * 6, w: (6 + Math.random() * 6) * big, h: (4 + Math.random() * 5) * big, c: colors[Math.floor(Math.random() * colors.length)], round: Math.random() < .25 }; });
    let was = 0, age = 0; const LIFE = 2.6;
    requestAnimationFrame(function go(now) {
      if (!c.isConnected) return; const dt = Math.min(.04, (now - (was || now)) / 1000); was = now; age += dt; if (age > LIFE) return c.remove(); x.clearRect(0, 0, w, h); x.globalAlpha = Math.min(1, (LIFE - age) / .6);
      for (const b of bits) { b.v += 900 * big * dt; b.u *= 1 - 1.6 * dt; b.v *= 1 - 1.1 * dt; b.x += b.u * dt; b.y += b.v * dt; b.a += b.s * dt; x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.scale(1, Math.cos(age * b.f + b.a)); x.fillStyle = b.c; if (b.round) { x.beginPath(); x.arc(0, 0, b.w / 2.4, 0, 7); x.fill(); } else x.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); x.restore(); }
      requestAnimationFrame(go);
    });
  }
  root.Party = { sound, button, confetti, still, get on() { return on; } };
})(globalThis);
