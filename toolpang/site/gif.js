// 움짤(GIF89a) 만들기. 직접 짠 것이라 바깥 부품이 없다. 화면이 멈추지 않게 일꾼(Worker)에서 돌고, node에서도 그대로 검사한다(test-clip.js)
// 색 255개를 골라(분산이 큰 상자부터 나누기) 옅은 점무늬로 섞고, 앞 장과 같은 곳은 투명하게 비워 용량을 줄인다
(root => {
  const CLEAR = 256, END = 257, NONE = 255, SAME = 14, BAYER = (() => { let m = [[0]]; while (m.length < 8) { const n = m.length, r = Array.from({ length: n * 2 }, () => []); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = m[y][x] * 4; r[y][x] = v; r[y][x + n] = v + 2; r[y + n][x] = v + 3; r[y + n][x + n] = v + 1; } m = r; } return Float32Array.from(m.flat(), v => (v / 63 - .5) * 11); })();
  // 그림들(rgba 배열)에서 자주 나오는 색을 모아 255개로 줄인다
  function palette(frames, max = 255) {
    const N = 32768, sum = new Float64Array(N * 4);
    for (const d of frames) { const step = Math.max(1, Math.floor(d.length / 4 / 90000)) * 4; for (let i = 0; i < d.length; i += step) { const k = ((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3) * 4; sum[k] += d[i]; sum[k + 1] += d[i + 1]; sum[k + 2] += d[i + 2]; sum[k + 3]++; } }
    const pts = []; for (let k = 0; k < N; k++) { const n = sum[k * 4 + 3]; if (n) pts.push([sum[k * 4] / n, sum[k * 4 + 1] / n, sum[k * 4 + 2] / n, n]); }
    const box = list => { const m = [0, 0, 0], v = [0, 0, 0]; let n = 0; for (const p of list) { n += p[3]; for (let c = 0; c < 3; c++) m[c] += p[c] * p[3]; } for (let c = 0; c < 3; c++) m[c] /= n; for (const p of list) for (let c = 0; c < 3; c++) v[c] += (p[c] - m[c]) ** 2 * p[3]; const at = v.indexOf(Math.max(...v)); return { list, m, at, bad: list.length > 1 ? v[at] : -1 }; };
    const all = pts.length ? [box(pts)] : [{ m: [0, 0, 0], bad: -1 }];
    while (all.length < max) { let w = 0; for (let i = 1; i < all.length; i++) if (all[i].bad > all[w].bad) w = i; const b = all[w]; if (b.bad <= 0) break; const lo = [], hi = []; for (const p of b.list) (p[b.at] <= b.m[b.at] ? lo : hi).push(p); if (!lo.length || !hi.length) { b.bad = -1; continue; } all.splice(w, 1, box(lo), box(hi)); }
    const rgb = new Uint8Array(768); all.forEach((b, i) => { for (let c = 0; c < 3; c++) rgb[i * 3 + c] = Math.round(b.m[c]); }); return { rgb, n: all.length, near: new Int16Array(262144).fill(-1) };
  }
  // 가장 가까운 색 번호. 한 번 찾은 색은 적어 둔다
  function near(p, r, g, b) {
    const k = (r >> 2) << 12 | (g >> 2) << 6 | b >> 2, was = p.near[k]; if (was >= 0) return was; const R = (r & 252) + 2, G = (g & 252) + 2, B = (b & 252) + 2, c = p.rgb; let best = 0, d = Infinity;
    for (let i = 0, j = 0; i < p.n; i++, j += 3) { const x = R - c[j], y = G - c[j + 1], z = B - c[j + 2], e = x * x * 3 + y * y * 4 + z * z * 2; if (e < d) { d = e; best = i; } } p.near[k] = best; return best;
  }
  const lost = (p, d) => { let e = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 37) { const k = near(p, d[i], d[i + 1], d[i + 2]) * 3; e += (d[i] - p.rgb[k]) ** 2 + (d[i + 1] - p.rgb[k + 1]) ** 2 + (d[i + 2] - p.rgb[k + 2]) ** 2; n++; } return e / n; };
  const kids = new Uint16Array(4096 * 256);
  // 색 번호 줄을 LZW로 줄이고 255바이트씩 나눈다
  function lzw(px) {
    let out = new Uint8Array(1024 + px.length / 2 | 0), at = 0, acc = 0, bits = 0, size = 9, next = 258; const byte = v => { if (at === out.length) { const n = new Uint8Array(out.length * 2); n.set(out); out = n; } out[at++] = v; }, put = c => { acc |= c << bits; bits += size; while (bits >= 8) { byte(acc & 255); acc >>>= 8; bits -= 8; } };
    kids.fill(0); put(CLEAR); let cur = px[0];
    for (let i = 1; i < px.length; i++) { const k = cur << 8 | px[i], c = kids[k]; if (c) { cur = c; continue; } put(cur); if (next < 4096) { if (next === 1 << size) size++; kids[k] = next++; } else { put(CLEAR); kids.fill(0); size = 9; next = 258; } cur = px[i]; }
    put(cur); if (next === 1 << size && size < 12) size++; put(END); if (bits) byte(acc & 255);
    const blocks = Math.ceil(at / 255), r = new Uint8Array(at + blocks + 2); r[0] = 8; for (let i = 0, w = 1; i < at; i += 255) { const n = Math.min(255, at - i); r[w++] = n; r.set(out.subarray(i, i + n), w); w += n; } return r;
  }
  const u16 = n => [n & 255, n >> 8 & 255];
  // colors: 처음에 정한 색표. add(rgba, 백분의 몇 초)를 장마다 부르고 end()로 닫는다. 나온 조각을 이으면 파일이다
  function maker(w, h, colors) {
    const parts = [Uint8Array.from([71, 73, 70, 56, 57, 97, ...u16(w), ...u16(h), 0xf7, 0, 0]), colors.rgb.slice(), Uint8Array.from([33, 255, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt()), 3, 1, 0, 0, 0])], seen = new Uint8Array(w * h * 3); let use = colors, first = true, held = null, bytes = 800;
    const push = () => { if (!held) return; const { x, y, bw, bh, data, local } = held; parts.push(Uint8Array.from([33, 249, 4, 5, ...u16(held.cs), NONE, 0, 44, ...u16(x), ...u16(y), ...u16(bw), ...u16(bh), local ? 0x87 : 0])); if (local) parts.push(local); parts.push(data); bytes += data.length + 18 + (local ? 768 : 0); held = null; };
    return {
      add(d, cs) {
        let x0 = w, y0 = h, x1 = -1, y1 = -1; const px = new Uint8Array(w * h).fill(NONE);
        // 장면이 크게 바뀌어 처음 색표로는 색이 틀어지면 이 장부터 새 색표를 쓴다
        const e = lost(use, d); if (e > 60) { const other = palette([d]); if (lost(other, d) < e * .6) use = other; }
        for (let y = 0, i = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4, j += 3) {
          const r = d[i], g = d[i + 1], b = d[i + 2]; if (!first && Math.abs(r - seen[j]) + Math.abs(g - seen[j + 1]) + Math.abs(b - seen[j + 2]) <= SAME) continue; seen[j] = r; seen[j + 1] = g; seen[j + 2] = b;
          const t = BAYER[(y & 7) << 3 | x & 7], q = v => v < 0 ? 0 : v > 255 ? 255 : v; px[y * w + x] = near(use, q(r + t), q(g + t), q(b + t)); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y;
        }
        if (x1 < 0) { if (held.cs + cs < 65000) { held.cs += cs; return bytes; } x0 = y0 = x1 = y1 = 0; }
        push(); const bw = x1 - x0 + 1, bh = y1 - y0 + 1; let cut = px; if (bw !== w || bh !== h) { cut = new Uint8Array(bw * bh); for (let y = 0; y < bh; y++) cut.set(px.subarray((y + y0) * w + x0, (y + y0) * w + x0 + bw), y * bw); }
        held = { x: x0, y: y0, bw, bh, cs, data: lzw(cut), local: use === colors ? null : use.rgb }; first = false; return bytes + held.data.length;
      },
      end() { push(); parts.push(Uint8Array.of(59)); return parts; },
    };
  }
  // 장마다 보일 시간(백분의 1초). 초당 15장처럼 나누어떨어지지 않으면 6, 7, 7로 섞어 전체 길이를 맞춘다
  const delays = (n, fps) => Array.from({ length: n }, (_, i) => Math.max(2, Math.round((i + 1) * 100 / fps) - Math.round(i * 100 / fps)));
  const api = { palette, maker, delays, lzw }; if (typeof module !== 'undefined') { module.exports = api; return; }
  if (typeof document === 'undefined') { let m; root.onmessage = ({ data: q }) => { if (q.start) { m = maker(q.w, q.h, palette(q.start.map(b => new Uint8ClampedArray(b)))); root.postMessage(0); } else if (q.frame) root.postMessage(m.add(new Uint8ClampedArray(q.frame), q.cs)); else { root.postMessage(new Blob(m.end(), { type: 'image/gif' })); m = null; } }; } else root.Gif = api;
})(globalThis);
