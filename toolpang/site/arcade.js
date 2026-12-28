// 저절로 움직이는 놀이(지렁이, 벽돌깨기)가 함께 쓰는 것: 그림판 크기 맞추기, 일정한 빠르기로 돌리기, 색 읽기
(root => {
  // 그림판을 보이는 크기에 맞춘다. 바뀌면 true
  function fit(c) { const r = c.getBoundingClientRect(), k = Math.min(3, root.devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (c.width === w && c.height === h) return false; c.width = w; c.height = h; return true; }
  // 화면이 빠르든 느리든 1초에 hz번 step을 부르고, 그릴 때마다 draw(남은 몫 0~1)를 부른다
  function loop(hz, step, draw) { let id = 0, last = 0, rest = 0; const tick = now => { id = requestAnimationFrame(tick); rest += Math.min(.1, (now - last) / 1000) * hz; last = now; while (rest >= 1 && id) { rest--; step(); } draw(Math.min(1, rest)); }; return { get on() { return !!id; }, go() { if (id) return; last = performance.now(); rest = 0; id = requestAnimationFrame(tick); }, stop() { cancelAnimationFrame(id); id = 0; } }; }
  const seen = {}, ink = name => seen[name] ||= getComputedStyle(document.documentElement).getPropertyValue(`--ds-palette-${name}`).trim();
  root.Arcade = { fit, loop, ink };
})(self);
