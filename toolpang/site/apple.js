// 사과게임의 판과 셈. 화면은 apple-ui.js. 쪽과 검사가 함께 쓴다
// 판은 17×10을 한 줄로 편 170칸. 1~9는 사과의 숫자, 0은 딴 자리. 네모로 묶은 사과의 합이 10이면 딴다
(root => {
  const W = 17, H = 10, SIZE = W * H, SUM = 10;
  // 씨앗이 같으면 언제나 같은 판이 나온다(오늘의 판, 친구에게 보낸 판)
  function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // 모두 더한 값이 10으로 나누어떨어지게 맞춘다. 그래야 남김없이 딸 길이 있을 수 있다
  function make(seed) {
    const any = dice(seed), b = Array.from({ length: SIZE }, () => 1 + Math.floor(any() * 9));
    for (let left = b.reduce((a, v) => a + v, 0) % SUM; left;) { const i = Math.floor(any() * SIZE), less = Math.min(left, b[i] - 1); b[i] -= less; left -= less; }
    return b;
  }
  // 두 칸을 모서리로 하는 네모 안의 칸들. 딴 자리도 들어 있다
  function box(p, q) { const l = [], x1 = Math.min(p % W, q % W), x2 = Math.max(p % W, q % W), y1 = Math.min(p / W | 0, q / W | 0), y2 = Math.max(p / W | 0, q / W | 0); for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) l.push(y * W + x); return l; }
  // 네모 안에 남은 사과와 그 합
  function pick(b, p, q) { const l = box(p, q).filter(i => b[i]); return { l, sum: l.reduce((a, i) => a + b[i], 0) }; }
  // 딸 수 있는 네모를 [모서리, 모서리, 사과 수]로 모두 찾는다. 사과가 없는 가장자리는 줄여서 같은 묶음을 한 번만 센다
  function ways(b) {
    const S = new Int16Array((W + 1) * (H + 1)), C = new Int16Array(S.length), at = (x, y) => y * (W + 1) + x, l = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = b[y * W + x], k = at(x + 1, y + 1); for (const [t, n] of [[S, v], [C, v ? 1 : 0]]) t[k] = n + t[at(x, y + 1)] + t[at(x + 1, y)] - t[at(x, y)]; }
    const sum = (t, x1, y1, x2, y2) => t[at(x2 + 1, y2 + 1)] - t[at(x1, y2 + 1)] - t[at(x2 + 1, y1)] + t[at(x1, y1)];
    for (let y1 = 0; y1 < H; y1++) for (let x1 = 0; x1 < W; x1++) for (let y2 = y1; y2 < H; y2++) for (let x2 = x1; x2 < W; x2++) {
      const s = sum(S, x1, y1, x2, y2); if (s > SUM) break; if (s < SUM) continue;
      if (sum(C, x1, y1, x2, y1) && sum(C, x1, y2, x2, y2) && sum(C, x1, y1, x1, y2) && sum(C, x2, y1, x2, y2)) l.push([y1 * W + x1, y2 * W + x2, sum(C, x1, y1, x2, y2)]);
    }
    return l;
  }
  // 오늘 날짜로 정해지는 씨앗
  const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const api = { W, H, SIZE, SUM, make, box, pick, ways, today };
  if (typeof module !== 'undefined') module.exports = api; else root.Apple = api;
})(typeof self !== 'undefined' ? self : globalThis);
