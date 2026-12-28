// 네모로직의 그림과 풀이. 화면은 nono-ui.js. 쪽과 검사가 함께 쓴다
// 그림은 n×n을 한 줄로 편 것. 1 칠한 칸. PICS는 도구팡이 새로 그린 그림: [크기, 이름, 색, 네 칸을 한 글자로 적은 그림]
(root => {
  const PICS = [
    [5, '하트', 'red', '57fee20'],
    [5, '집', 'gold', '23bea70'],
    [5, '화살표', 'gold', '20be220'],
    [5, '나무', 'green', '77dc420'],
    [5, '배', 'blue', '2189f70'],
    [5, '컵', 'gold', 'f7fde60'],
    [5, '물고기', 'blue', '6ffed40'],
    [5, '웃는 얼굴', 'blue', '5280070'],
    [5, '우산', 'red', '77c9460'],
    [5, '번개', 'gold', '333c440'],
    [5, '고양이', 'gold', '8febf70'],
    [5, '꽃', 'red', '555c460'],
    [10, '하트', 'red', '61bfffffffffdfe3f0780c000'],
    [10, '집', 'gold', '0c0783f1feffdfe4c9327f986'],
    [10, '나무', 'green', '0c0783f0783f1fe3f3ff0c030'],
    [10, '고양이', 'gold', '80733fffffbf6fdf3dfe3f000'],
    [10, '토끼', 'blue', '61986619b67fbffdefcf7f8fc'],
    [10, '로봇', 'blue', '0c0fc7f97a7f878ffefdbf4cc'],
    [10, '유령', 'blue', '1e1fe7fb7b9e7fffffffffeb5'],
    [10, '왕관', 'gold', '000308c77bfffffb37ffffc00'],
    [10, '트로피', 'gold', '7fbffbf6fd7f8fc1e0303f1fe'],
    [10, '버섯', 'red', '1e1fe4cb33fffff1e0481e0fc'],
    [10, '로켓', 'red', '0c0781e0cc330fc7fbffdec30'],
    [10, '눈사람', 'blue', '1e0fc2d0fc1e1fef3ffff3dfe'],
    [10, '종', 'gold', '0c0783f0fc3f1fe7fbff00030'],
    [10, '꽃게', 'red', '807338c77b7f9feffdfea1649'],
    [10, '부엉이', 'gold', 'c0fff8c6b58c7b7ffefd7f884'],
    [10, '개구리', 'green', '61acdbf7ffffe01c0dfe7fb87'],
    [10, '오리', 'gold', '1c0f82e3f83e0733fdff7f8fc'],
    [10, '물고기', 'blue', '1e1fedfbfe7f87d0ec1300400'],
    [10, '자동차', 'blue', '0007c35992fffff9e4b400000'],
    [10, '음표', 'blue', '1fc7f104411044171fcff3d86'],
    [10, '사과', 'red', '0603077bffbfeffffdfe7f8cc'],
    [10, '열쇠', 'gold', '3c198421983c0601807818078'],
    [10, '커피', 'gold', '2412024000ff3ffff7ff7e3ff'],
    [10, '고래', 'blue', '014023c9faff6ffffffe7f060'],
    [10, '돛단배', 'blue', '080301c0bc6f3be083ff7f8fc'],
    [10, '딸기', 'red', '140786b3ffbbfef7b0fe1f030'],
    [10, '강아지', 'blue', '00180f06c1ff5ff3f8fe2a8aa'],
    [10, '열기구', 'red', '1e0fc779feffdfe558ac16030'],
    [15, '고양이 얼굴', 'gold', '8003800f843f9cfffffffff9f3e9cbd397cf9ffbfbf7e7bbc70707fc0'],
    [15, '판다', 'blue', '701de73fdf7ffff4004800a60cde3dac6b78f664ce003610c60303f80'],
    [15, '토끼', 'blue', '183078f0b1a163424484a90ffe3006400495492092082628c60307fc0'],
    [15, '나비', 'blue', 'c007e23e6acc6b1a7cbafad9f31ffc1ff06fb19f32b6a6eec78f060c0'],
    [15, '왕관', 'gold', '010007000404081c38687099f337f67ffcfff8ffe15543ff87ff00000'],
    [15, '성', 'green', 'a00bc01f8e3f1c76aacdfd9fff3ffe67cccf99fbf3e3e7c7cf8fbfff8'],
    [15, '문어', 'blue', '07c03fe0ffe1ffc7ffccf99aeb33e67ffc7ff07fc5ffdd556eab83580'],
    [15, '로켓', 'red', '010007000e003e006c008801b003e007c06fb0ffe1ffc37d845100400'],
    [15, '부엉이', 'gold', '8003870ffffe1c3993368b6952cc99c387dfdffffd555d556fff860c0'],
    [15, '우주인', 'blue', '0fe07ff18032002c007800f001a082600c7ff1fff680b97d328a47fc0'],
    [15, '코끼리', 'blue', '00001fc0ffe3dfe6dfefdf9fff33fe67fccff99ee339c67398e701ce0'],
    [15, '거북이', 'green', '00000f806b816d86ab8b6d3d55fffbfffafff0c181830387000000000'],
    [15, '찻주전자', 'gold', '030006003f00ff09fedbfe5ffebffd3ffa7fe87fc07f00fe03fe00000'],
    [15, '공룡', 'green', '00fc037c07f80ff01e003fa0f063f8efd1ff81ff01fc01d8031007300']
  ];
  const unpack = (hex, n) => { const l = []; for (const c of hex) { const v = parseInt(c, 16); l.push(v >> 3 & 1, v >> 2 & 1, v >> 1 & 1, v & 1); } return l.slice(0, n * n); }, pack = b => { let o = ''; for (let i = 0; i < b.length; i += 4) o += (b[i] * 8 + (b[i + 1] || 0) * 4 + (b[i + 2] || 0) * 2 + (b[i + 3] || 0)).toString(16); return o; };
  // 줄은 0~n-1이 가로, n~2n-1이 세로. at은 줄 i의 x번째 칸
  const at = (n, i, x) => i < n ? i * n + x : x * n + i - n, row = (b, n, i) => Array.from({ length: n }, (_, x) => b[at(n, i, x)]);
  // 이어진 칸의 수들. 칠한 것이 없으면 빈 목록
  function clue(l) { const o = []; let k = 0; for (const v of l) if (v === 1) k++; else if (k) { o.push(k); k = 0; } if (k) o.push(k); return o; }
  const clues = (b, n) => Array.from({ length: 2 * n }, (_, i) => clue(row(b, n, i)));
  // 한 줄에서 확실한 칸. 아는 칸은 1 칠함, 0 빈칸, -1 모름. 모든 놓는 법에서 같은 칸만 정한다. 맞는 길이 없으면 null
  function line(c, k) {
    const n = k.length, L = c.length, memo = new Map(), full = new Uint8Array(n), empty = new Uint8Array(n);
    const go = (i, j) => {
      if (j === L) { for (let x = i; x < n; x++) if (k[x] === 1) return false; for (let x = i; x < n; x++) empty[x] = 1; return true; } if (i >= n) return false; const id = i * 32 + j, was = memo.get(id); if (was !== undefined) return was;
      let ok = false; if (k[i] !== 1 && go(i + 1, j)) { empty[i] = 1; ok = true; } const z = i + c[j]; if (z <= n) { let room = z === n || k[z] !== 1; for (let x = i; x < z && room; x++) if (k[x] === 0) room = false; if (room && go(Math.min(n, z + 1), j + 1)) { for (let x = i; x < z; x++) full[x] = 1; if (z < n) empty[z] = 1; ok = true; } } memo.set(id, ok); return ok;
    };
    return go(0, 0) ? k.map((_, x) => full[x] && empty[x] ? -1 : full[x]) : null;
  }
  // 한 줄씩 보며 끝까지 푼다. 모르는 칸(-1)이 남지 않으면 답이 하나뿐이고 찍지 않아도 풀린다
  function solve(c, n, from) { const k = from ? [...from] : new Array(n * n).fill(-1); for (let more = true; more;) { more = false; for (let i = 0; i < 2 * n; i++) { const r = line(c[i], row(k, n, i)); if (!r) return null; r.forEach((v, x) => { const p = at(n, i, x); if (v >= 0 && k[p] < 0) { k[p] = v; more = true; } }); } } return k; }
  // 지금 판에서 바로 알 수 있는 칸이 가장 많은 줄: { i, l: [[칸, 값]] }
  function next(c, n, k) { let best = null; for (let i = 0; i < 2 * n; i++) { const r = line(c[i], row(k, n, i)); if (!r) continue; const l = r.flatMap((v, x) => v >= 0 && k[at(n, i, x)] < 0 ? [[at(n, i, x), v]] : []); if (l.length && (!best || l.length > best.l.length)) best = { i, l }; } return best; }
  // 좌우가 같은 무늬를 새로 만든다. 막히는 칸을 바꿔 가며 찍지 않아도 풀리게 고친다
  function make(n, any = Math.random) {
    for (;;) {
      const half = Math.ceil(n / 2), twin = i => (i / n | 0) * n + n - 1 - i % n, b = new Array(n * n).fill(0), put = (i, v) => { b[i] = b[twin(i)] = v; }; let g = Array.from({ length: n * half }, () => any() < .56 ? 1 : 0);
      g = g.map((v, i) => { const x = i % half, y = i / half | 0; let s = v * 2, w = 2; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= half || Y >= n) continue; s += g[Y * half + X]; w++; } return s / w > .5 ? 1 : 0; }); g.forEach((v, i) => put((i / half | 0) * n + i % half, v));
      const c0 = b.reduce((a, v) => a + v, 0) / b.length; if (c0 < .4 || c0 > .72) continue; for (let k = 0; k < 40; k++) { const r = solve(clues(b, n), n), stuck = r.flatMap((v, i) => v < 0 ? [i] : []); if (!stuck.length) return b; const i = stuck[Math.floor(any() * stuck.length)]; put(i, 1 - b[i]); }
    }
  }
  const api = { PICS, unpack, pack, at, row, clue, clues, line, solve, next, make }; if (typeof module !== 'undefined') module.exports = api; else root.Nono = api;
})(typeof self !== 'undefined' ? self : globalThis);
