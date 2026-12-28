// 쪽 번호와 워터마크. PDF 합치기와 PDF 편집이 함께 쓴다. 자리는 화면에 보이는 쪽의 왼쪽 위가 0, 단위는 PDF 포인트.
(root => {
  // 보이는 자리를 PDF 안의 자리로 바꾸는 값. 돌아간 쪽, 잘라 놓은 쪽에서도 화면과 같은 곳에 찍는다
  function matrix({ x, y, width: w, height: h }, rot) {
    return { 0: [1, 0, 0, -1, x, y + h], 90: [0, 1, 1, 0, x, y], 180: [-1, 0, 0, 1, x + w, y], 270: [0, -1, -1, 0, x + w, y + h] }[((rot % 360) + 360) % 360];
  }
  // 쪽마다 넣을 번호. skip쪽은 건너뛰고 그다음부터 from으로 센다. null이면 넣지 않는다
  function labels(total, { form = 'n', from = 1, skip = 0 } = {}) {
    const end = from + total - skip - 1;
    return Array.from({ length: total }, (_, i) => { const n = i - skip + from; return i < skip ? null : form === 'dash' ? `- ${n} -` : form === 'of' ? `${n} / ${end}` : String(n); });
  }
  // 글자의 왼쪽과 밑줄 자리. 'o'는 양면 인쇄에서 늘 바깥쪽
  function place(at, W, H, w, size, i) {
    const m = 30 * size / 10, k = at[1] === 'o' ? i % 2 ? 'l' : 'r' : at[1];
    return { x: k === 'l' ? m : k === 'r' ? W - m - w : (W - w) / 2, y: at[0] === 't' ? m * .8 + size * .72 : H - m * .8 };
  }
  // 큰 종이에는 크게
  const size = (W, H) => Math.round(Math.max(8, Math.min(W, H) / 595 * 10) * 10) / 10;
  // 번호 글자의 너비(Helvetica). 화면과 PDF에서 같은 자리에 놓으려고 직접 잰다
  const width = (t, s) => [...t].reduce((a, c) => a + (c === '-' ? .333 : /[ /]/.test(c) ? .278 : .556), 0) * s;
  const api = { matrix, labels, place, size, width };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const cm = (L, m) => L.PDFOperator.of('cm', m.map(v => L.PDFNumber.of(Math.round(v * 1e5) / 1e5)));
  // pdf-lib 문서의 모든 쪽에 번호를 진짜 글자로 넣는다
  async function numbers(L, doc, set) {
    const font = await doc.embedFont('Helvetica'), pages = doc.getPages(), list = labels(pages.length, set), op = (n, ...a) => L.PDFOperator.of(n, a.map(v => typeof v === 'number' ? L.PDFNumber.of(Math.round(v * 100) / 100) : v));
    pages.forEach((page, i) => {
      if (list[i] === null) return; const box = page.getCropBox(), rot = page.getRotation().angle, side = rot % 180, W = side ? box.height : box.width, H = side ? box.width : box.height, s = size(W, H), p = place(set.at, W, H, width(list[i], s), s, i), name = page.node.newFontDictionary('TpN', font.ref);
      page.pushOperators(op('q'), cm(L, matrix(box, rot)), op('BT'), op('rg', .2, .2, .2), op('Tf', name, s), op('Tm', 1, 0, 0, -1, p.x, p.y), op('Tj', font.encodeText(list[i])), op('ET'), op('Q'));
    });
  }
  // 쪽 크기의 투명한 워터마크 그림. set: { text | image, how: 'one' 비스듬히 크게 | 'tile' 촘촘히, deep 진하기(0~1), color }
  function picture(set, W, H, k = 2) {
    k = Math.min(k, Math.sqrt(5e6 / (W * H))); const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const x = c.getContext('2d'), long = Math.hypot(W, H), F = s => `700 ${s}px "Pretendard Variable",Pretendard,sans-serif`; x.scale(c.width / W, c.height / H); x.globalAlpha = set.deep; x.fillStyle = set.color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.imageSmoothingQuality = 'high'; x.translate(W / 2, H / 2);
    const one = (cx, cy, w, s) => { if (set.image) { const h = w * set.image.height / set.image.width; x.drawImage(set.image, cx - w / 2, cy - h / 2, w, h); } else x.fillText(set.text, cx, cy); };
    if (!set.image) x.font = F(100); const wide = set.image ? 0 : x.measureText(set.text).width / 100;
    if (set.how === 'tile') {
      x.rotate(-Math.PI / 6); const s = Math.min(W, H) / 26, w = set.image ? Math.min(W, H) / 5 : wide * s, dx = w + s * 3.2, dy = set.image ? w * set.image.height / set.image.width + s * 2.4 : s * 4.4; if (!set.image) x.font = F(s);
      for (let j = 0, y = 0; y < long / 2 + dy; y = ++j * dy) for (const sy of j ? [y, -y] : [0]) for (let i = 0, a = (j % 2) * dx / 2; a < long / 2 + dx; a = (j % 2) * dx / 2 + ++i * dx) for (const sx of a ? [a, -a] : [0]) one(sx, sy, w, s);
    } else if (set.image) one(0, 0, Math.min(W * .6, H * .6 * set.image.width / set.image.height));
    else { x.rotate(-Math.atan2(H, W) * .8); const s = Math.min(long * .62 / wide, Math.min(W, H) / 4); x.font = F(s); one(0, 0, 0, s); }
    return c;
  }
  root.PageMark = { ...api, numbers, picture, cm };
})(typeof window !== 'undefined' ? window : globalThis);
