// PDF 워드 변환 화면과, pdf.js가 쪽을 그리는 명령에서 글자·선·그림의 자리를 꺼내는 일. 묶기는 pdf-word.js, 워드 파일은 pdf-docx.js
(root => {
  const P = root.Papers, { Say, hangul, open, drop, save, stem, banner, why, shot, pageCanvas, encode, jpeg, canvas, free, pdfJs, kind, head } = P.inside, $ = id => document.getElementById(id);
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]], to = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const boxOf = ps => ({ x1: Math.min(...ps.map(p => p[0])), y1: Math.min(...ps.map(p => p[1])), x2: Math.max(...ps.map(p => p[0])), y2: Math.max(...ps.map(p => p[1])) }), wide = b => b.x2 - b.x1, tall = b => b.y2 - b.y1, area = b => Math.max(0, wide(b)) * Math.max(0, tall(b)), cross = (a, b, m = 0) => a.x1 - m < b.x2 && a.x2 + m > b.x1 && a.y1 - m < b.y2 && a.y2 + m > b.y1, over = (a, b) => ({ x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), x2: Math.min(a.x2, b.x2), y2: Math.min(a.y2, b.y2) }), sum = (a, b) => ({ x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) });
  const color = a => { if (typeof a[0] === 'string') return a[0]; return '#' + [0, 1, 2].map(i => Math.max(0, Math.min(255, Math.round(a[i] || 0))).toString(16).padStart(2, '0')).join(''); };
  const object = (page, id) => new Promise(ok => { const t = setTimeout(() => ok(null), 8000); (id.startsWith('g_') ? page.commonObjs : page.objs).get(id, o => { clearTimeout(t); ok(o); }); });

  // pdf.js가 준 그림을 쪽에 놓인 방향대로 그려 파일로. 투명한 곳이 있으면 PNG
  async function picture(img, m, b) {
    if (!img || !(img.bitmap || img.data)) return null; const { width: w, height: h } = img, k = Math.min(Math.max(w / Math.max(1, Math.hypot(m[0], m[1])), h / Math.max(1, Math.hypot(m[2], m[3]))), 2400 / Math.max(wide(b), tall(b)), 6), src = canvas(w, h), x = src.getContext('2d'); let clear = false;
    if (img.bitmap) x.drawImage(img.bitmap, 0, 0);
    else { const d = new ImageData(w, h), s = img.data, t = d.data; if (img.kind === 3 || s.length === w * h * 4) t.set(s.subarray(0, t.length)); else if (img.kind === 2 || s.length === w * h * 3) for (let i = 0, j = 0; j < t.length; i += 3, j += 4) { t[j] = s[i]; t[j + 1] = s[i + 1]; t[j + 2] = s[i + 2]; t[j + 3] = 255; } else { const row = (w + 7) >> 3; for (let y = 0, j = 0; y < h; y++) for (let i = 0; i < w; i++, j += 4) { t[j] = t[j + 1] = t[j + 2] = s[y * row + (i >> 3)] & (128 >> (i & 7)) ? 255 : 0; t[j + 3] = 255; } } x.putImageData(d, 0, 0); }
    const c = canvas(wide(b) * k, tall(b) * k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.setTransform(m[0] * k, m[1] * k, m[2] * k, m[3] * k, (m[4] - b.x1) * k, (m[5] - b.y1) * k); g.scale(1 / w, -1 / h); g.drawImage(src, 0, -h); free(src);
    const seen = g.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < seen.length; i += 4 * 7) if (seen[i] < 250) { clear = true; break; }
    const png = clear || c.width * c.height < 40000 ? await encode(c, 'image/png') : null, out = png || await jpeg(c, .9); free(c); return { ...b, ext: png ? 'png' : 'jpeg', bytes: new Uint8Array(await out.arrayBuffer()) };
  }

  /** 쪽 하나에서 글자, 선, 칠한 네모, 그림을 꺼낸다 */
  async function pull(doc, n) {
    const { OPS: O } = await pdfJs(), page = await doc.getPage(n), v = page.getViewport({ scale: 1 }), list = await page.getOperatorList(), whole = { x1: 0, y1: 0, x2: v.width, y2: v.height }, raw = { w: v.width, h: v.height, chars: [], segs: [], fills: [], pics: [], dots: [] }, art = [], wait = [];
    let g = { m: v.transform, fill: '#000000', stroke: '#000000', lw: 1, cs: 0, ws: 0, hs: 1, rise: 0, lead: 0, mode: 0, size: 0, font: null, clip: whole }, tm = [1, 0, 0, 1, 0, 0], x = 0, y = 0, lx = 0, ly = 0, path = null, clip = false, broken = 0; const stack = [];
    const push = () => stack.push({ ...g }), pop = () => { if (stack.length) g = stack.pop(); }, next = (a, b) => { x = lx += a; y = ly += b; };
    const add = b => { b = over(b, g.clip); if (wide(b) > .1 && tall(b) > .1) art.push(b); };
    function paint(fill, stroke) {
      if (!path) return; const w = g.lw * Math.sqrt(Math.abs(g.m[0] * g.m[3] - g.m[1] * g.m[2])) || .3;
      for (const s of path) {
        if (!s.pts.length) continue; const b = boxOf(s.pts), W = wide(b), H = tall(b), straight = s.pts.every((p, i) => { const q = s.pts[(i + 1) % s.pts.length]; return Math.abs(p[0] - q[0]) < .3 || Math.abs(p[1] - q[1]) < .3 || (!s.closed && !fill && i === s.pts.length - 1); });
        // 모서리만 둥근 네모는 네모로 본다
        const round = s.curves.length && W > 14 && H > 8 && s.curves.every(c => wide(c) < W * .35 && tall(c) <= H * .51) && s.curves.length <= 8 && (W > 40 || H > 40);
        if (s.curves.length && !round) { if (W < 9 && H < 9 && Math.abs(W - H) < 1.5 && fill) raw.dots.push(b); else add(b); continue; }
        if (!straight && !round) { add(b); continue; }
        if (fill) { const c = over(b, g.clip); if (H < 2.6 && W > H * 2) raw.segs.push({ y: (b.y1 + b.y2) / 2, x1: c.x1, x2: c.x2, w: Math.max(.25, H), color: g.fill }); else if (W < 2.6 && H > W * 2) raw.segs.push({ x: (b.x1 + b.x2) / 2, y1: c.y1, y2: c.y2, w: Math.max(.25, W), color: g.fill }); else if (area(c) > 6) raw.fills.push({ ...c, color: g.fill }); }
        if (stroke && !(fill && g.stroke === g.fill)) { const ps = round ? [[b.x1, b.y1], [b.x2, b.y1], [b.x2, b.y2], [b.x1, b.y2]] : s.pts, end = s.closed || round ? ps.length : ps.length - 1; for (let i = 0; i < end; i++) { const p = ps[i], q = ps[(i + 1) % ps.length]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 3) continue; if (Math.abs(p[1] - q[1]) < .3) raw.segs.push({ y: p[1], x1: Math.max(g.clip.x1, Math.min(p[0], q[0])), x2: Math.min(g.clip.x2, Math.max(p[0], q[0])), w, color: g.stroke }); else raw.segs.push({ x: p[0], y1: Math.max(g.clip.y1, Math.min(p[1], q[1])), y2: Math.min(g.clip.y2, Math.max(p[1], q[1])), w, color: g.stroke }); } }
      }
      raw.segs = raw.segs.filter(s => s.y !== undefined ? s.x2 - s.x1 > 1 : s.y2 - s.y1 > 1);
    }
    const done = () => { if (clip && path) { const ps = path.flatMap(s => s.pts); if (ps.length) g.clip = over(g.clip, boxOf(ps)); } clip = false; path = null; };
    // 그림으로 넣은 글꼴(Type 3)의 눈금. 한 글자를 1000칸이나 2048칸으로 나눈 것은 적힌 크기가 그대로 글자 크기다
    const em = fm => { const v = Math.abs(fm?.[3] || .001); return [1000, 2048].some(n => Math.abs(v * n - 1) < .05) ? 1 : v * 1000; };
    function text(glyphs) {
      const f = g.font; if (!f) return; const k = g.size * (f.fontMatrix?.[0] || .001), m = mul(g.m, mul(tm, [1, 0, 0, 1, 0, g.rise])), high = Math.hypot(m[2], m[3]) * Math.abs(g.size) * (f.isType3Font ? em(f.fontMatrix) : 1), flat = Math.abs(m[1]) < Math.abs(m[0]) * .02 && m[0] > 0;
      for (const c of glyphs) {
        if (typeof c === 'number') { x -= c / 1000 * g.size * g.hs; continue; } if (!c) continue;
        const w = c.width * k * g.hs, step = w + (g.cs + (c.isSpace ? g.ws : 0)) * g.hs, [a, b] = to(m, x, y); let t = (c.unicode || '').replace(/[\u00a0\u2000-\u200a\u3000]/g, ' ').replace(/[\u200b-\u200d\ufeff\u00ad]/g, ''); if (/[\ufb00-\ufb06\u2f00-\u2fdf]/.test(t)) t = t.normalize('NFKC');
        if (/[\u0000-\u001f\ufffd\ue000-\uf8ff]/.test(t)) { if (/[\uf0a7\uf0b7\uf06c\uf09f\uf0d8]/.test(t)) t = '•'; else { if (/[\ufffd\ue000-\uf8ff]/.test(t) || c.originalCharCode > 32 && !c.isSpace && w > 0 && !/[\t\n\r]/.test(t)) broken++; t = t.replace(/[\u0000-\u001f\ufffd\ue000-\uf8ff]/g, ''); } }
        const name = (f.name || '').replace(/^[A-Z]{6}\+/, ''); if (t && flat) raw.chars.push({ t, x: a, y: b, w: w * Math.hypot(m[0], m[1]), size: Math.round(high * 10) / 10, bold: !!(f.bold || f.black) || /bold|black|heavy|extrab|semib|-(?:B|EB|SB)$|(?:^|[^a-z])B$/i.test(name) || g.mode === 2, italic: !!f.italic || /italic|oblique/i.test(name) || Math.abs(m[2]) > Math.abs(m[3]) * .1, serif: /batang|myeong|myung|serif|roman|times|바탕|명조|신명|궁서|gungs|song|ming|garamond|georgia|cambria/i.test(name) && !/sans/i.test(name) || (!!f.isSerifFont && !/gothic|gulim|dotum|sans|돋움|굴림|고딕/i.test(name)), mono: /courier|mono|consol|menlo|d2coding/i.test(name) || !!f.isMonospace, color: g.mode === 1 ? g.stroke : g.fill, hide: g.mode === 3, face: f.loadedName, base: name, drawn: !!f.isType3Font });
        x += step;
      }
    }
    list.fnArray.forEach((fn, i) => {
      const a = list.argsArray[i];
      switch (fn) {
        case O.save: push(); break; case O.restore: pop(); break; case O.transform: g.m = mul(g.m, a); break;
        case O.paintFormXObjectBegin: push(); if (a[0]) g.m = mul(g.m, a[0]); if (a[1]) { const [p, q, r, s] = a[1]; g.clip = over(g.clip, boxOf([to(g.m, p, q), to(g.m, r, q), to(g.m, p, s), to(g.m, r, s)])); } break; case O.paintFormXObjectEnd: pop(); break;
        case O.setLineWidth: g.lw = a[0]; break; case O.setFillRGBColor: g.fill = color(a); break; case O.setStrokeRGBColor: g.stroke = color(a); break; case O.setFillColorN: g.fill = '#888888'; break; case O.setStrokeColorN: g.stroke = '#888888'; break;
        case O.setGState: for (const [k, v] of a[0]) if (k === 'LW') g.lw = v; else if (k === 'Font') { g.font = page.commonObjs.has(v[0]) ? page.commonObjs.get(v[0]) : null; g.size = v[1]; } break;
        case O.beginText: tm = [1, 0, 0, 1, 0, 0]; x = y = lx = ly = 0; break; case O.setFont: g.font = page.commonObjs.has(a[0]) ? page.commonObjs.get(a[0]) : null; g.size = a[1]; break;
        case O.setCharSpacing: g.cs = a[0]; break; case O.setWordSpacing: g.ws = a[0]; break; case O.setHScale: g.hs = a[0] / 100; break; case O.setLeading: g.lead = -a[0]; break; case O.setTextRise: g.rise = a[0]; break; case O.setTextRenderingMode: g.mode = a[0] & 3; break;
        case O.setTextMatrix: tm = a.length === 1 ? [...a[0]] : [...a]; x = y = lx = ly = 0; break; case O.moveText: next(a[0], a[1]); break; case O.setLeadingMoveText: g.lead = a[1]; next(a[0], a[1]); break; case O.nextLine: next(0, g.lead); break;
        case O.showText: case O.showSpacedText: text(a[0]); break; case O.nextLineShowText: next(0, g.lead); text(a[0]); break;
        case O.constructPath: { path ||= []; const [ops, c] = a; let j = 0, s = path.at(-1), at = [0, 0]; const pt = () => at = to(g.m, c[j++], c[j++]);
          for (const op of ops) {
            if (op === O.rectangle) { const p = c[j++], q = c[j++], w = c[j++], h = c[j++]; path.push(s = { pts: [to(g.m, p, q), to(g.m, p + w, q), to(g.m, p + w, q + h), to(g.m, p, q + h)], curves: [], closed: true }); }
            else if (op === O.moveTo) path.push(s = { pts: [pt()], curves: [] }); else if (op === O.lineTo) s?.pts.push(pt());
            else if (op === O.curveTo || op === O.curveTo2 || op === O.curveTo3) { const from = s?.pts.at(-1) || at, ps = Array.from({ length: op === O.curveTo ? 3 : 2 }, pt); s?.curves.push(boxOf([from, ...ps])); s?.pts.push(ps.at(-1)); }
            else if (op === O.closePath && s) s.closed = true;
          } break; }
        case O.clip: case O.eoClip: clip = true; break; case O.endPath: done(); break;
        case O.stroke: case O.closeStroke: paint(false, true); done(); break; case O.fill: case O.eoFill: paint(true, false); done(); break; case O.fillStroke: case O.eoFillStroke: case O.closeFillStroke: case O.closeEOFillStroke: paint(true, true); done(); break;
        case O.paintImageXObject: case O.paintInlineImageXObject: { const m = g.m, full = boxOf([to(m, 0, 0), to(m, 1, 0), to(m, 0, 1), to(m, 1, 1)]), b = over(full, whole), cut = over(full, g.clip); if (wide(b) < 4 || tall(b) < 4 || wide(cut) < 4 || tall(cut) < 4) { if (wide(b) > 20 && tall(b) > .1 && tall(b) < 2.6) raw.segs.push({ y: (b.y1 + b.y2) / 2, x1: b.x1, x2: b.x2, w: tall(b), color: '#444444' }); break; } if (area(cut) < area(full) * .97) { add(cut); break; } wait.push((async () => picture(typeof a[0] === 'string' ? await object(page, a[0]) : a[0], m, full))().catch(() => null).then(p => p || void art.push(full))); break; }
        case O.paintImageMaskXObject: case O.paintImageXObjectRepeat: case O.paintImageMaskXObjectRepeat: case O.paintImageMaskXObjectGroup: { const b = boxOf([to(g.m, 0, 0), to(g.m, 1, 0), to(g.m, 0, 1), to(g.m, 1, 1)]); if (fn === O.paintImageMaskXObject && area(b) < v.width * v.height * .5) add(b); break; }
      }
    });
    raw.pics = (await Promise.all(wait)).filter(Boolean); raw.broken = broken; const dark = raw.chars.filter(c => !c.hide && c.t.trim()); if (raw.chars.some(c => c.hide) && dark.length > raw.chars.length * .3) raw.chars = raw.chars.filter(c => !c.hide);
    // 굵은 글꼴이 없어 획을 부풀려 그린 글자는 글꼴 이름으로 알 수 없다. 먹의 양을 재 두고 bolden에서 견준다
    if (raw.chars.some(c => c.drawn)) {
      const c = await pageCanvas(doc, n, 2, 0), W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data, k = W / v.width; free(c);
      for (const q of raw.chars) { if (!q.t.trim() || q.bold) continue; const x1 = Math.max(0, Math.floor(q.x * k)), y1 = Math.max(0, Math.floor((q.y - q.size * .9) * k)), x2 = Math.min(W, Math.ceil((q.x + q.w) * k)), y2 = Math.min(H, Math.ceil((q.y + q.size * .25) * k)), at = (x, y) => d[(y * W + x) * 4 + 1]; let s = 0, back = 0; for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) back = Math.max(back, at(x, y)); for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) s += back - at(x, y); const full = back - parseInt(q.color.slice(3, 5), 16); if (full > 90) q.ink = s / full / (q.size * k) ** 2; }
    }
    // 그래프와 도형: 가까운 조각을 묶어 그 자리를 그림 한 장으로 찍는다. 글자가 없는 색칠한 네모(막대)도 함께 묶는다
    const words = b => raw.chars.filter(c => c.t.trim() && c.x + c.w / 2 > b.x1 && c.x + c.w / 2 < b.x2 && c.y - c.size * .3 > b.y1 && c.y - c.size * .3 < b.y2).length;
    let sets = art.filter(b => area(b) < v.width * v.height * .6); const bars = raw.fills.filter(f => f.color !== '#ffffff' && !words(f) && area(f) < v.width * v.height * .3);
    for (let more = true; more;) { more = false; for (let i = 0; i < sets.length && !more; i++) { for (let j = i + 1; j < sets.length; j++) if (cross(sets[i], sets[j], 5)) { sets[i] = sum(sets[i], sets[j]); sets.splice(j, 1); more = true; break; } if (!more) { const k = bars.findIndex(f => cross(sets[i], f, 3)); if (k >= 0) { sets[i] = sum(sets[i], bars.splice(k, 1)[0]); more = true; } } } }
    // 그래프의 작은 점도 그림에 넣는다
    raw.dots = raw.dots.filter(d => { const b = sets.find(b => cross(b, d, 2) && wide(b) > 20); if (b) Object.assign(b, sum(b, d)); return !b; });
    sets = sets.filter(b => wide(b) > 7 && tall(b) > 7 && !(words(b) > 80 && area(b) > v.width * v.height * .2));
    if (sets.length) {
      const k = 2.5, c = await pageCanvas(doc, n, Math.min(k, Math.sqrt(16e6 / (v.width * v.height))), 0), s = c.width / v.width;
      for (const b of sets) {
        // 축과 이름표가 살짝 걸친 만큼 넓힌다
        for (const q of raw.segs) { const z = q.y !== undefined ? { x1: q.x1, x2: q.x2, y1: q.y, y2: q.y } : { x1: q.x, x2: q.x, y1: q.y1, y2: q.y2 }; if (cross(b, z, 2) && Math.max(wide(z), tall(z)) < Math.max(wide(b), tall(b)) * 1.6) Object.assign(b, sum(b, z)); }
        const q = over({ x1: b.x1 - 2, y1: b.y1 - 2, x2: b.x2 + 2, y2: b.y2 + 2 }, whole), o = canvas(wide(q) * s, tall(q) * s); o.getContext('2d').drawImage(c, -q.x1 * s, -q.y1 * s); raw.pics.push({ ...q, art: true, ext: 'png', bytes: new Uint8Array(await (await encode(o, 'image/png')).arrayBuffer()) }); free(o);
        raw.segs = raw.segs.filter(z => !(z.y !== undefined ? z.x1 > q.x1 - 2 && z.x2 < q.x2 + 2 && z.y > q.y1 - 2 && z.y < q.y2 + 2 : z.x > q.x1 - 2 && z.x < q.x2 + 2 && z.y1 > q.y1 - 2 && z.y2 < q.y2 + 2)); raw.fills = raw.fills.filter(z => !(z.x1 > q.x1 - 2 && z.x2 < q.x2 + 2 && z.y1 > q.y1 - 2 && z.y2 < q.y2 + 2));
      } free(c);
    }
    page.cleanup(); return raw;
  }

  /** 같은 글꼴의 같은 글자보다 먹이 1.2배 넘게 많으면 굵은 글씨로 본다 */
  function bolden(chars) {
    const thin = new Map(), sets = new Map(); for (const c of chars) { if (!c.ink) continue; const k = c.base + c.t; thin.set(k, Math.min(thin.get(k) || 9, c.ink)); const s = c.base + c.size + c.y.toFixed(1); sets.set(s, [...sets.get(s) || [], c]); }
    const typical = new Map(); for (const [k, v] of thin) { const b = k.slice(0, -1); typical.set(b, [...typical.get(b) || [], v]); } for (const [k, v] of typical) typical.set(k, v.sort((a, b) => a - b)[v.length >> 1]);
    // 한 줄 안에서도 일부만 굵을 수 있어 글꼴이 바뀌는 곳에서 나눈다
    for (const set of sets.values()) { const runs = []; for (const c of set.sort((a, b) => a.x - b.x)) { const r = c.ink / thin.get(c.base + c.t) > 1.17, l = runs.at(-1); if (l && l.bold === r) l.list.push(c); else runs.push({ bold: r, list: [c] }); }
      const han = set.filter(c => /[가-힣]/.test(c.t)), n = han.filter(c => c.ink / thin.get(c.base + c.t) > 1.17).length, mean = han.reduce((a, c) => a + c.ink, 0) / (han.length || 1); if (han.length > 1 && (n > han.length * .5 || mean > typical.get(set[0].base) * 1.24)) set.forEach(c => { c.bold = true; }); else for (const r of runs) if (r.bold && r.list.filter(c => /[가-힣]/.test(c.t)).length > 2) r.list.forEach(c => { c.bold = true; }); }
  }

  /** PDF 하나를 덩어리로 읽는다. 돌려주는 것: { doc, scans(글자가 없어 그림으로 넣은 쪽), veil(쪽을 덮은 그림을 뺐는지) } */
  async function read(it, tell = () => {}) {
    const raws = []; for (let n = 1; n <= it.pages; n++) { tell(n, it.pages); raws.push(await pull(it.doc, n)); }
    const count = raws.reduce((a, r) => a + r.chars.filter(c => c.t.trim()).length, 0), bad = raws.reduce((a, r) => a + r.broken, 0);
    if (!count && !bad) throw new Say('글자가 없는 PDF예요. 종이를 스캔했거나 사진으로 만든 파일은 바꿀 수 없어요.'); if (bad > count * .2) throw new Say('이 PDF는 글자 정보가 빠져 있어 바꾸면 글자가 깨져요.');
    const scans = []; for (const [i, r] of raws.entries()) if (!r.chars.some(c => c.t.trim()) && (r.pics.length || r.fills.length || r.segs.length)) { const c = await shot(it, i + 1, 150); r.pics = [{ x1: 0, y1: 0, x2: r.w, y2: r.h * .985, ext: 'jpeg', bytes: new Uint8Array(await (await jpeg(c, .85)).arrayBuffer()) }]; r.segs = []; r.fills = []; r.dots = []; free(c); scans.push(i + 1); }
    const veil = raws.some(r => r.chars.some(c => c.t.trim()) && r.pics.some(p => area(p) >= r.w * r.h * .8));
    bolden(raws.flatMap(r => r.chars)); return { doc: root.Reflow.read(raws), scans, veil };
  }
  /** PDF 하나를 워드 파일로. blob이 더 붙는다 */
  async function convert(it, tell) { const r = await read(it, tell); return { blob: new Blob(P.zip(root.PdfDocx.make(r.doc, stem(it.name))), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), scans: r.scans, veil: r.veil }; }
  P.toWord = { pull, read, convert };

  /** PDF 하나를 한글 파일로. 돌려주는 것: { hwp, hwpx, scans, veil }. 쪽수가 원본보다 늘면 글자와 줄 사이를 조금씩 좁혀 본다 */
  async function toHwp(it, tell, load) {
    const r = await read(it, tell), Doc = await load(), pack = async tight => new Uint8Array(await new Blob(P.zip(root.PdfHwpx.make(r.doc, stem(it.name), { tight }))).arrayBuffer()); let best;
    for (const tight of [0, 2, 4, 6]) { const bytes = await pack(tight), doc = new Doc(bytes), pages = doc.pageCount(); if (!best || pages < best.pages) { best?.doc.free(); best = { bytes, doc, pages }; } else doc.free(); if (pages <= r.doc.pages.length) break; await new Promise(ok => setTimeout(ok)); }
    try { return { hwp: new Blob([best.doc.exportHwp()], { type: 'application/x-hwp' }), hwpx: new Blob([best.bytes], { type: 'application/hwp+zip' }), scans: r.scans, veil: r.veil }; } finally { best.doc.free(); }
  }
  P.toHwp = toHwp;

  /** 화면. o: name(워드, 한글), zip(묶어 저장할 이름), type()(확장자), blob(it), convert(it, tell, status), change(다시 그리기)(고르는 칸을 이을 때) */
  function screen(o) {
    let items = [], busy = false; const errs = [], status = t => { $('status').textContent = t; }, nameOf = it => `${stem(it.name)}.${o.type()}`;
    async function add(f) {
      if (kind(await head(f), f.name) !== 'pdf') throw new Say('PDF 파일만 바꿀 수 있어요.');
      const it = await open(f, () => {}, true);
      try {
        // 복사를 막아 둔 PDF의 글자는 꺼내지 않는다
        const may = await it.doc.getPermissions(); if (may && !may.includes((await pdfJs()).PermissionFlag.COPY)) throw new Say('복사가 막힌 PDF라 바꿀 수 없어요.');
        const r = await o.convert(it, (n, all) => status(`${items.length + 1}번째 파일 바꾸는 중 · ${n}/${all}쪽`), status); items.push({ name: f.name, pages: it.pages, thumb: await shot(it, 1, 20), ...r });
      } finally { it.doc.destroy(); }
    }
    const say = it => `${it.pages}쪽 · ` + (it.scans.length ? `${it.scans.length}쪽은 글자가 없어 그림으로 넣었어요` : it.veil ? '바탕 그림은 빼고 글자만 넣었어요' : `${o.name}로 바꿨어요`);
    function paint() {
      $('list').replaceChildren(...items.map((it, i) => {
        const li = $('row').content.firstElementChild.cloneNode(true), [get, del] = li.querySelectorAll('button'); li.querySelector('.file-pic').append(it.thumb); li.querySelector('strong').textContent = nameOf(it); li.querySelector('.file-info').textContent = say(it);
        get.disabled = busy; get.setAttribute('aria-label', nameOf(it) + ' 저장'); get.addEventListener('click', () => save(o.blob(it), nameOf(it)));
        del.disabled = busy; del.setAttribute('aria-label', nameOf(it) + ' 빼기'); del.addEventListener('click', () => { if (busy) return; items.splice(i, 1); paint(); }); return li;
      }));
      $('errs').replaceChildren(...errs.map(banner)); $('hint').hidden = busy || !!items.length; $('done').hidden = busy || !items.length; if ($('done').hidden) return;
      $('out').textContent = items.length > 1 ? `${items.length}개` : `${items[0].pages}쪽`; $('detail').textContent = `${o.name} 파일(${o.type()}) · ${P.size(items.reduce((a, i) => a + o.blob(i).size, 0))}`; $('get').textContent = items.length > 1 ? '모두 저장하기 (ZIP)' : '저장하기';
    }
    drop(async files => {
      if (busy || !files.length) return; busy = true; errs.length = 0; paint(); status('준비하는 중');
      for (const f of files) { try { await add(f); } catch (e) { if (!(e instanceof Say)) console.error(e); errs.push(`${f.name}: ${why(e)}`); } paint(); }
      busy = false; status(''); paint();
    });
    $('get').addEventListener('click', async () => {
      if (busy || !items.length) return; if (items.length === 1) return save(o.blob(items[0]), nameOf(items[0]));
      const name = P.unique(), all = []; for (const i of items) all.push({ name: name(stem(i.name), '.' + o.type()), bytes: new Uint8Array(await o.blob(i).arrayBuffer()) }); save(new Blob(P.zip(all), { type: 'application/zip' }), o.zip);
    });
    o.change?.(paint); paint();
  }
  P.word = () => screen({ name: '워드', zip: 'PDF 워드 변환.zip', type: () => 'docx', blob: it => it.blob, convert });
  P.hangulFrom = () => {
    const type = () => $('type').value; let doc;
    const load = tell => doc ||= hangul().then(m => m.load(n => tell(`처음 한 번 준비하는 중 ${n}%`))).catch(() => { doc = null; throw new Say('한글 파일을 만드는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); });
    screen({ name: '한글', zip: 'PDF 한글 변환.zip', type, blob: it => it[type()], convert: (it, tell, status) => toHwp(it, tell, () => load(status)), change: paint => $('type').addEventListener('change', paint) });
  };
})(globalThis);
