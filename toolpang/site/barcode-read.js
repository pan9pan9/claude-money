// 바코드 읽기. 그린 그림을 다시 읽어 번호가 맞는지 확인한다. 만드는 쪽(barcode.js)의 표를 쓰지 않고 따로 적은 표로 읽는다
(root => {
  // 숫자 하나를 일곱 칸의 흑백(1이 검정)으로 적은 표. 오른쪽 모양 하나에서 왼쪽 두 모양을 얻는다
  const RIGHT = [0b1110010, 0b1100110, 0b1101100, 0b1000010, 0b1011100, 0b1001110, 0b1010000, 0b1000100, 0b1001000, 0b1110100], ODD = new Map(RIGHT.map((v, i) => [v ^ 127, i])), flip = v => [...v.toString(2).padStart(7, '0')].reverse().join(''), EVEN = new Map(RIGHT.map((v, i) => [parseInt(flip(v), 2), i])), EVENS = [0, 11, 13, 14, 19, 25, 28, 21, 22, 26];
  const T39 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*', V39 = [52, 289, 97, 352, 49, 304, 112, 37, 292, 100, 265, 73, 328, 25, 280, 88, 13, 268, 76, 28, 259, 67, 322, 19, 274, 82, 7, 262, 70, 22, 385, 193, 448, 145, 400, 208, 133, 388, 196, 168, 162, 138, 42, 148];
  const T7 = '0123456789-$:/.+ABCD', V7 = [3, 6, 9, 96, 18, 66, 33, 36, 48, 72, 12, 24, 69, 81, 84, 21, 26, 41, 11, 14];
  // CODE128의 글자 하나를 열한 칸의 흑백으로 적은 표(끝 무늬는 앞 열한 칸)
  const V128 = [1740, 1644, 1638, 1176, 1164, 1100, 1224, 1220, 1124, 1608, 1604, 1572, 1436, 1244, 1230, 1484, 1260, 1254, 1650, 1628, 1614, 1764, 1652, 1902, 1868, 1836, 1830, 1892, 1844, 1842, 1752, 1734, 1590, 1304, 1112, 1094, 1416, 1128, 1122, 1672, 1576, 1570, 1464, 1422, 1134, 1496, 1478, 1142, 1910, 1678, 1582, 1768, 1762, 1774, 1880, 1862, 1814, 1896, 1890, 1818, 1914, 1602, 1930, 1328, 1292, 1200, 1158, 1068, 1062, 1424, 1412, 1232, 1218, 1076, 1074, 1554, 1616, 1978, 1556, 1146, 1340, 1212, 1182, 1508, 1268, 1266, 1956, 1940, 1938, 1758, 1782, 1974, 1400, 1310, 1118, 1512, 1506, 1960, 1954, 1502, 1518, 1886, 1966, 1668, 1680, 1692, 1594];
  const sum = a => a.reduce((n, v) => n + v, 0), ten = s => [...s].reverse().reduce((n, c, i) => n + c * (i % 2 ? 3 : 1), 0) % 10 === 0;
  /** 폭들을 칸 수로 바꿔 흑백 숫자로. 칸 수가 안 맞으면 -1 */
  function bits(r, n, dark) { const u = sum(r) / n; let v = 0, all = 0; for (const w of r) { const k = Math.max(1, Math.round(w / u)); for (let i = 0; i < k; i++) v = v * 2 + (dark ? 1 : 0); all += k; dark = !dark; } return all === n ? v : -1; }
  const even = (r, n) => { const u = sum(r) / n; return r.length === n && r.every(w => w > u * .5 && w < u * 1.5); };
  function ean(r, half, n) {
    if (r.length !== 11 + half * 8 || !even(r.slice(0, 3), 3) || !even(r.slice(-3), 3) || !even(r.slice(3 + half * 4, 8 + half * 4), 5)) return null;
    let out = '', mark = 0;
    for (let i = 0; i < half; i++) { const v = bits(r.slice(3 + i * 4, 7 + i * 4), 7, false), o = ODD.get(v), e = EVEN.get(v); if (o === undefined && e === undefined) return null; out += o ?? e; mark = mark * 2 + (o === undefined ? 1 : 0); }
    for (let i = 0; i < half; i++) { const d = RIGHT.indexOf(bits(r.slice(8 + (half + i) * 4, 12 + (half + i) * 4), 7, true)); if (d < 0) return null; out += d; }
    if (n === 8) return !mark && ten(out) ? ['ean8', out] : null;
    const first = EVENS.indexOf(mark); return first >= 0 && ten(first + out) ? ['ean13', first + out] : null;
  }
  function c128(r) {
    if ((r.length - 7) % 6 || r.length < 25) return null; const v = []; for (let i = 0; i + 7 < r.length; i += 6) { const k = V128.indexOf(bits(r.slice(i, i + 6), 11, true)); if (k < 0) return null; v.push(k); }
    if (V128.indexOf(bits(r.slice(-7, -1), 11, true)) !== 106 || v[0] < 103) return null; const check = v.pop(); if (v.reduce((n, x, i) => n + x * Math.max(1, i), 0) % 103 !== check) return null;
    let set = 'ABC'[v[0] - 103], out = ''; for (const x of v.slice(1)) { if (set === 'C') { if (x < 100) out += String(x).padStart(2, '0'); else set = x === 100 ? 'B' : 'A'; } else if (x === 99) set = 'C'; else if (x < 96) out += String.fromCharCode(set === 'B' || x < 64 ? x + 32 : x - 64); else if (x === 100 || x === 101) set = x === 100 ? 'B' : 'A'; else return null; }
    return ['code128', out];
  }
  // 넓은 것을 1, 가는 것을 0으로
  const wide = r => { const m = Math.min(...r) * 1.8; return r.reduce((n, w) => n * 2 + (w > m ? 1 : 0), 0); };
  function by(r, size, codes, chars) { if ((r.length + 1) % (size + 1)) return null; let out = ''; for (let i = 0; i < r.length; i += size + 1) { const k = codes.indexOf(wide(r.slice(i, i + size))); if (k < 0) return null; out += chars[k]; } return out; }
  function itf(r) {
    if ((r.length - 7) % 10 || r.length < 17) return null; const m = (Math.min(...r) + Math.max(...r)) / 2, w = r.map(x => x > m ? 1 : 0); if (w.slice(0, 4).join('') !== '0000' || w.slice(-3).join('') !== '100') return null;
    let out = ''; for (let i = 4; i < r.length - 3; i += 10) for (const odd of [0, 1]) { const n = [1, 2, 4, 7, 0].reduce((s, k, j) => s + (w[i + odd + j * 2] ? k : 0), 0); if (sum([0, 2, 4, 6, 8].map(j => w[i + odd + j])) !== 2) return null; out += n === 11 ? 0 : n; }
    return ['itf', out];
  }
  /** 한 줄의 밝기(0~255)를 읽는다. 결과: [종류, 번호] 또는 null */
  function read(row) {
    const lo = Math.min(...row), hi = Math.max(...row), cut = (lo + hi) / 2; if (hi - lo < 40) return null; const runs = []; let dark = false, n = 0;
    for (const v of row) { const d = v < cut; if (d === dark) n++; else { runs.push(n); dark = d; n = 1; } } runs.push(n); // 틈부터, 틈과 막대가 번갈아
    const parts = [[]]; const thin = Math.min(...runs.slice(1, -1).filter(Boolean)); runs.forEach((w, i) => { if (i % 2) parts.at(-1).push(w); else if (w > thin * 6.5) parts.push([]); else if (parts.at(-1).length) parts.at(-1).push(w); });
    for (const r of parts) { if (r.length < 17) continue; const a = ean(r, 6, 13) || ean(r, 4, 8) || c128(r) || itf(r); if (a) return a; const c = by(r, 9, V39, T39); if (c && /^\*[^*]+\*$/.test(c)) return ['code39', c.slice(1, -1)]; const d = by(r, 7, V7, T7); if (d && /^[A-D][^A-D]+[A-D]$/.test(d)) return ['codabar', d]; }
    return null;
  }
  /** 만든 바코드와 읽은 것이 같은지 */
  const same = (made, got) => !!got && got[1] === (made.kind === 'upca' ? '0' : '') + made.text && got[0] === ({ upca: 'ean13', itf14: 'itf' }[made.kind] || made.kind);
  const api = { read, same };
  if (typeof module !== 'undefined') module.exports = api; else root.BarcodeRead = api;
})(globalThis);
