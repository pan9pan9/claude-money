// 그림으로 만든 라벨을 저장, 복사, 인쇄하는 공통 부품. QR코드, 공정위 문구, 알레르기 표시, 영양성분표가 함께 쓴다
(root => {
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = b => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const u32 = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255];
  /** PNG에 실제 크기(1m에 몇 점)를 적는다. 한글이나 워드에 넣으면 그 크기로 들어간다 */
  function stamp(png, perMeter) {
    const n = Math.round(perMeter), body = [112, 72, 89, 115, ...u32(n), ...u32(n), 1], chunk = Uint8Array.from([...u32(9), ...body, ...u32(crc32(body))]);
    const at = 33, had = String.fromCharCode(...png.slice(at + 4, at + 8)) === 'pHYs' ? 21 : 0, out = new Uint8Array(png.length + 21 - had); // 첫 덩어리(IHDR)는 언제나 33바이트에서 끝난다
    out.set(png.slice(0, at)); out.set(chunk, at); out.set(png.slice(at + had), at + 21); return out;
  }
  /** A4(210×297mm)에 w×h짜리가 가로 몇 개, 세로 몇 개 들어가는지. 한 장에 하나도 안 들어가면 줄여서 하나 */
  function grid(w, h, gap = 4, edge = 10) {
    const k = Math.min(1, (210 - edge * 2) / w, (297 - edge * 2) / h), W = w * k, H = h * k;
    return { cols: Math.max(1, Math.floor((210 - edge * 2 + gap) / (W + gap))), rows: Math.max(1, Math.floor((297 - edge * 2 + gap) / (H + gap))), w: W, h: H, gap, edge, shrunk: k < .999 };
  }
  const api = { crc32, stamp, grid };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  let url;
  api.save = (blob, name) => { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
  /** 캔버스를 PNG로. mm를 주면 가로 실제 크기를 적는다 */
  api.png = async (c, mm = 0) => {
    const b = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('png')), 'image/png')); if (!mm) return b;
    return new Blob([stamp(new Uint8Array(await b.arrayBuffer()), c.width / mm * 1000)], { type: 'image/png' });
  };
  /** 그림을 복사한다. 사파리는 누른 바로 그때 약속(Promise)을 넘겨야 한다 */
  api.copy = async make => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': make() })]); return true; } catch (e) { return false; } };
  /** 단추 글자를 잠깐 바꿔 결과를 알린다 */
  api.say = (b, text, ms = 1600) => { const t = b.querySelector('span:last-child') || b, was = b.dataset.was ||= t.textContent; t.textContent = text; clearTimeout(b._t); b._t = setTimeout(() => { t.textContent = was; }, ms); };
  /** 글이 폭을 넘으면 낱말에서, 낱말이 길면 글자에서 줄을 바꾼다 */
  api.wrap = (x, text, max) => {
    const lines = []; let l = '';
    for (const w of text.trim().split(/\s+/)) {
      const n = l ? l + ' ' + w : w; if (x.measureText(n).width <= max) { l = n; continue; } if (l) lines.push(l); l = '';
      for (const c of w) { if (l && x.measureText(l + c).width > max) { lines.push(l); l = c; } else l += c; }
    }
    if (l) lines.push(l); return lines;
  };
  /** A4에 채워 인쇄한다. list: 캔버스들. 하나면 한 장을 가득 채우고, 여럿이면 차례로 놓는다. 자르는 선은 연한 점선 */
  api.print = async (list, mmW, mmH, { fill = list.length === 1, cut = true } = {}) => {
    const g = grid(mmW, mmH), per = g.cols * g.rows, all = fill ? Array(per).fill(list[0]) : list, D = 11.811, box = document.createElement('div'), css = document.createElement('style'), urls = [];
    box.className = 'print-only'; css.textContent = '@page{size:A4 portrait;margin:0}';
    for (let p = 0; p < all.length; p += per) {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2480; c.height = 3508; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
      const left = (210 - g.cols * g.w - (g.cols - 1) * g.gap) / 2; x.strokeStyle = '#bbb'; x.lineWidth = 2; x.setLineDash([12, 12]);
      all.slice(p, p + per).forEach((one, i) => { const X = (left + i % g.cols * (g.w + g.gap)) * D, Y = (g.edge + Math.floor(i / g.cols) * (g.h + g.gap)) * D; x.drawImage(one, X, Y, g.w * D, g.h * D); if (cut) x.strokeRect(X - g.gap / 2 * D, Y - g.gap / 2 * D, (g.w + g.gap) * D, (g.h + g.gap) * D); });
      const img = new Image(); img.src = URL.createObjectURL(await api.png(c)); urls.push(img.src); c.width = c.height = 1; await img.decode(); box.append(img);
    }
    document.head.append(css); document.body.append(box);
    const end = () => { box.remove(); css.remove(); urls.forEach(u => URL.revokeObjectURL(u)); removeEventListener('afterprint', end); }; addEventListener('afterprint', end); print();
    return { ...g, per, pages: Math.ceil(all.length / per) };
  };
  root.Label = api;
})(globalThis);
