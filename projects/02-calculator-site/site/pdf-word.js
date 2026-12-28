// PDF를 고칠 수 있는 워드(docx)로. 쪽에서 글자, 선, 그림의 자리를 읽어(pull) 줄, 문단, 표, 단으로 묶고(Reflow.page) 워드 문서로 쓴다(Reflow.docx).
// 좌표는 모두 쪽 왼쪽 위가 0이고 단위는 pt. 글자는 { t, x, y(밑줄 자리), w, size, font, bold, italic, serif, color }
(root => {
  const max = Math.max, min = Math.min, abs = Math.abs, mid = b => (b.x1 + b.x2) / 2, cy = b => (b.y1 + b.y2) / 2, inside = (x, y, b, m = 0) => x >= b.x1 - m && x <= b.x2 + m && y >= b.y1 - m && y <= b.y2 + m, area = b => max(0, b.x2 - b.x1) * max(0, b.y2 - b.y1);
  const HAN = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/, MARK = /^(?:[•·∙◦▪▫■□○●◇◆▶▷※✓✔*\-–]\s|\d{1,3}[.)](?!\d)|[가-하][.)]|[①-⑳]|\(\s?(?:\d{1,2}|[가-하])\s?\)|제\s?\d+\s?[조장절](?![가-힣]))/;
  // ---- 줄이 끊긴 자리를 띄울지: 표(pdf-gap.js)의 점수를 더해 0보다 크면 띄운다 ----
  const feats = (L, R) => { const l = L.split(/\s/).at(-1), r = R.split(/[\s.,?!)]/)[0]; return ['e' + L.at(-1), 's' + R[0], 'E' + L.slice(-2), 'S' + R.slice(0, 2), 'p' + L.at(-1) + R[0], 'l' + min(5, l.length), 'r' + min(5, r.length), 'w' + (r.length < 4 ? r : '')]; };
  let table = null; const score = (L, R) => { if (!table) { table = new Map(); for (const g of (root.GapTable || '').split('|')) { const [v, ...k] = g.split(' '); k.forEach(x => table.set(x, Number(v))); } } return feats(L, R).reduce((z, k) => z + (table.get(k) || 0), table.get('') || 0); };
  const mode = list => { const m = new Map(); let best = list[0], n = 0; for (const v of list) { const k = m.get(v) + 1 || 1; m.set(v, k); if (k > n) { n = k; best = v; } } return best; };

  // ---- 줄: 밑줄 자리가 같은 글자를 모으고, 사이가 넓은 곳에서 조각(seg)으로 끊는다 ----
  function lines(chars) {
    const rows = [];
    for (const c of [...chars].sort((a, b) => a.y - b.y || a.x - b.x)) { let r; for (let i = rows.length - 1; i >= 0 && i > rows.length - 12; i--) if (abs(rows[i].y - c.y) <= max(.8, .12 * min(c.size, rows[i].size))) { r = rows[i]; break; } if (r) { r.list.push(c); if (c.t.trim()) r.size = max(r.size, c.size); } else rows.push({ y: c.y, size: c.size, list: [c] }); }
    const wide = r => { const l = r.list.filter(c => c.t.trim()); r.x1 = min(...l.map(c => c.x)); r.x2 = max(...l.map(c => c.x + c.w)); return l.length; };
    let out = rows.filter(wide);
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length && out[j].y - out[i].y < out[i].size * .4; j++) { const a = out[i], b = out[j], n = a.list.concat(b.list).filter(c => c.t.trim()), gap = max(b.x1 - a.x2, a.x1 - b.x2); if (gap > max(a.size, b.size) * .4 && b.y - a.y < min(a.size, b.size) * .4 && n.length) { if (b.list.length > a.list.length) a.y = b.y; a.list = a.list.concat(b.list); a.size = max(a.size, b.size); wide(a); out.splice(j--, 1); } }
    // 위·아래 첨자는 본문 줄로 옮긴다
    out = out.filter(s => { const b = out.find(b => b !== s && b.size * .82 > s.size && s.y - b.y < b.size * .35 && b.y - s.y < b.size * .75 && abs(b.y - s.y) > .5 && s.list.filter(c => c.t.trim()).every(c => b.list.some(q => q.t.trim() && (abs(c.x - q.x - q.w) < b.size * .3 || abs(q.x - c.x - c.w) < b.size * .3 || s.list.some(z => z !== c && abs(c.x - z.x - z.w) < s.size * .3))))); if (!b) return true; s.list.forEach(c => { c.lift = s.y < b.y ? 'superscript' : 'subscript'; c.full = b.size; b.list.push(c); }); wide(b); return false; });
    return out.sort((a, b) => a.y - b.y).map(r => {
      const segs = []; let seg, last, blank = 0;
      for (const c of r.list.sort((a, b) => a.x - b.x)) {
        if (!c.t.trim()) { if (last) blank++; continue; }
        if (last && c.t === last.t && c.t !== '-' && abs(c.x - last.x) < .12 * c.size) { last.bold = true; continue; } // 두 번 겹쳐 찍어 굵게 만든 글자
        const gap = last ? c.x - last.x - last.w : 0, size = min(c.size, last ? last.size : c.size);
        if (!last || gap > (blank ? max(2.2, blank * .75) : 1.4) * size) segs.push(seg = { chars: [], x1: c.x }); else if (blank || gap > .2 * size) seg.chars.push(...Array.from({ length: max(1, min(blank, 12)) }, () => ({ ...last, t: ' ', x: last.x + last.w, w: 0, lift: undefined, made: !blank })));
        seg.chars.push(c); seg.x2 = c.x + c.w; last = c; blank = 0;
      }
      // 모든 글자를 고르게 벌려 놓은 제목은 띄어쓰기가 아니라 글자 사이를 벌린 것이다
      for (const s of segs) { const made = s.chars.filter(c => c.made), c = s.chars.filter(c => c.t !== ' '), gap = c.slice(1).map((q, i) => q.x - c[i].x - c[i].w); if (made.length > 1 && made.length === gap.length && s.chars.length === c.length + made.length && max(...gap) - min(...gap) < r.size * .1) { s.chars = c; c.forEach((q, i) => { q.step = gap[min(i, gap.length - 1)] + q.w; }); } }
      const n = new Map(); r.list.forEach(c => { if (c.t.trim() && !c.lift) n.set(c.size, (n.get(c.size) || 0) + 1); }); const size = [...n].sort((a, b) => b[1] - a[1])[0]?.[0] || r.size;
      return { y: r.y, size, segs, x1: segs[0].x1, x2: segs.at(-1).x2, tail: blank > 0, top: r.y - size * .9, low: r.y + size * .25 };
    });
  }
  const textOf = l => l.segs.map(s => s.chars.map(c => c.t).join('')).join('\t');

  // ---- 표: 가로선과 세로선이 만나는 곳을 찾아 칸을 만든다 ----
  function join(segs, flat) {
    const [a, b, c] = flat ? ['x1', 'x2', 'y'] : ['y1', 'y2', 'x'], out = [];
    for (const s of [...segs].sort((p, q) => p[c] - q[c] || p[a] - q[a])) { const o = out.find(o => abs(o[c] - s[c]) < 1.6 && s[a] <= o[b] + 2.5 && s[b] >= o[a] - 2.5); if (o) { o[a] = min(o[a], s[a]); o[b] = max(o[b], s[b]); if (s.w > o.w) { o.w = s.w; o.color = s.color; } o.bits.push(s); } else out.push({ ...s, bits: [s] }); }
    return out;
  }
  const snap = (list, gap = 3) => { const out = []; for (const v of [...list].sort((a, b) => a - b)) { const g = out.at(-1); if (g && v - g.at(-1) < gap) g.push(v); else out.push([v]); } return out.map(g => g.reduce((a, b) => a + b, 0) / g.length); };
  function grid(hs, vs, fills) {
    const xs = snap([...vs.map(v => v.x), ...hs.flatMap(h => [h.x1, h.x2])]), ys = snap([...hs.map(h => h.y), ...vs.flatMap(v => [v.y1, v.y2])]), R = ys.length - 1, C = xs.length - 1; if (R < 1 || C < 1) return null;
    const cover = (bits, a, b, p, q) => { let n = 0, best = null; for (const s of bits) { const k = min(s[q], b) - max(s[p], a); if (k > 0) { n += k; if (s.w && (!best || s.w > best.w)) best = s; } } return n > (b - a) * .6 ? best || { w: 0 } : null; };
    const hb = hs.flatMap(h => h.bits), vb = vs.flatMap(v => v.bits), H = ys.map(y => { const l = hb.filter(b => abs(b.y - y) < 3); return xs.slice(1).map((x, i) => cover(l, xs[i], x, 'x1', 'x2')); }), V = xs.map(x => { const l = vb.filter(b => abs(b.x - x) < 3); return ys.slice(1).map((y, i) => cover(l, ys[i], y, 'y1', 'y2')); });
    // 사이에 선이 없는 칸끼리 합치고, 네모가 될 때까지 넓힌다
    let cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) cells.push({ r, c, r2: r, c2: c });
    const at = (r, c) => cells.find(x => r >= x.r && r <= x.r2 && c >= x.c && c <= x.c2), melt = (a, b) => { let z = { r: min(a.r, b.r), c: min(a.c, b.c), r2: max(a.r2, b.r2), c2: max(a.c2, b.c2) }; for (let more = true; more;) { more = false; for (const x of cells) if (x.r <= z.r2 && x.r2 >= z.r && x.c <= z.c2 && x.c2 >= z.c && (x.r < z.r || x.c < z.c || x.r2 > z.r2 || x.c2 > z.c2)) { z = { r: min(x.r, z.r), c: min(x.c, z.c), r2: max(x.r2, z.r2), c2: max(x.c2, z.c2) }; more = true; } } cells = cells.filter(x => x.r > z.r2 || x.r2 < z.r || x.c > z.c2 || x.c2 < z.c).concat(z); };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (c + 1 < C && !V[c + 1][r] && at(r, c) !== at(r, c + 1)) melt(at(r, c), at(r, c + 1)); if (r + 1 < R && !H[r + 1][c] && at(r, c) !== at(r + 1, c)) melt(at(r, c), at(r + 1, c)); }
    cells.sort((a, b) => a.r - b.r || a.c - b.c);
    const edge = e => e && e.w ? { w: e.w, color: e.color } : null;
    for (const x of cells) { Object.assign(x, { x1: xs[x.c], x2: xs[x.c2 + 1], y1: ys[x.r], y2: ys[x.r2 + 1] }); x.line = { top: edge(H[x.r][x.c]), left: edge(V[x.c][x.r]), bottom: edge(H[x.r2 + 1][x.c]), right: edge(V[x.c2 + 1][x.r]) }; const f = fills.filter(f => inside(mid(x), cy(x), f) && area(f) < area(x) * 60).at(-1); x.shade = f && f.color !== '#ffffff' ? f.color : null; }
    return { type: 'table', xs, ys, cells, x1: xs[0], x2: xs.at(-1), y1: ys[0], y2: ys.at(-1) };
  }
  function tables(segs, fills, rows, size) {
    const hs = join(segs.filter(s => s.y !== undefined), true), vs = join(segs.filter(s => s.x !== undefined), false), all = [...hs, ...vs], group = new Map(all.map(s => [s, s])), root = s => { while (group.get(s) !== s) s = group.get(s); return s; };
    for (const h of hs) for (const v of vs) if (v.x >= h.x1 - 3 && v.x <= h.x2 + 3 && h.y >= v.y1 - 3 && h.y <= v.y2 + 3) group.set(root(h), root(v));
    const sets = new Map(); all.forEach(s => { const k = root(s); sets.set(k, [...sets.get(k) || [], s]); });
    const out = [], alone = [];
    for (const set of sets.values()) { const h = set.filter(s => s.y !== undefined), v = set.filter(s => s.x !== undefined), t = h.length + v.length > 1 && v.length && h.length && grid(h, v, fills); if (t && t.x2 - t.x1 > 8 && t.y2 - t.y1 > 6) out.push(t); else alone.push(...h.filter(s => s.w)); }
    // 세로선 없이 가로선만 있는 표: 왼쪽과 오른쪽 끝이 같은 선이 셋 이상이고, 사이 글자가 여러 칸으로 줄이 맞는다
    const used = new Set();
    for (const s of alone) { if (used.has(s)) continue; let set = alone.filter(q => !used.has(q) && abs(q.x1 - s.x1) < 3 && abs(q.x2 - s.x2) < 3).sort((a, b) => a.y - b.y); if (set.length < 3) continue;
      // 글자 줄이 넷 넘게 든 사이는 표의 줄이 아니다
      const part = []; let now = [set[0]]; for (let i = 1; i < set.length; i++) { const n = rows.filter(l => l.y > set[i - 1].y && l.y < set[i].y && l.x1 >= s.x1 - 3 && l.x2 <= s.x2 + 3).length; if (n >= 1 && n <= 4) now.push(set[i]); else { part.push(now); now = [set[i]]; } } part.push(now);
      for (const p of part) { if (p.length < 3) continue; const y1 = p[0].y, y2 = p.at(-1).y, inner = rows.filter(l => l.y > y1 && l.y < y2 && l.x1 >= s.x1 - 3 && l.x2 <= s.x2 + 3), many = inner.filter(l => l.segs.length > 1); if (many.length < 2 || many.length < inner.length * .5) continue;
        // 줄마다 첫 줄이 여러 칸이어야 표다. 제목과 내용이 든 묶음을 선으로 나눈 것은 표가 아니다
        const heads = p.slice(1).map((q, i) => inner.find(l => l.y > p[i].y && l.y < q.y)).filter(Boolean); if (heads.filter(l => l.segs.length > 1).length < heads.length * .7) continue;
        const spans = many.flatMap(l => l.segs).sort((a, b) => a.x1 - b.x1), col = []; for (const g of spans) { const z = col.at(-1); if (z && g.x1 < z.x2 + size * .5) z.x2 = max(z.x2, g.x2); else col.push({ x1: g.x1, x2: g.x2 }); } if (col.length < 2) continue;
        const v = [s.x1, ...col.slice(1).map((c, i) => max(col[i].x2 + 1, c.x1 - 5)), s.x2].map(x => ({ x, y1, y2, w: 0, bits: [{ x, y1, y2, w: 0 }] })), t = grid(p, v, fills); if (t) { t.open = true; out.push(t); p.forEach(q => used.add(q)); } }
    }
    return { tables: out, rules: alone.filter(s => !used.has(s)) };
  }

  // ---- 문단: 앞줄이 끝까지 찼고 간격과 왼쪽이 같으면 한 문단으로 잇는다 ----
  const width = cs => cs.length ? cs.at(-1).x + cs.at(-1).w - cs[0].x : 0;
  function first(l) { const cs = l.segs[0].chars, i = cs.findIndex(c => c.t === ' '); return width(i < 0 ? cs : cs.slice(0, i)); }
  // 줄을 이을 때 낱말 사이인지, 낱말 가운데가 잘린 것인지. 같은 문서에 붙은 낱말이 있으면 그것을 따른다
  function gapOf(a, b, box, o) {
    const A = textOf(a), B = textOf(b), e = A.at(-1), s = B[0];
    // 영어 낱말이 줄 끝에서 잘린 붙임표는 뺀다. 두 쪽이 저마다 낱말이면 원래 있던 붙임표다
    if (e === '-' && /[A-Za-z]-$/.test(A) && /^[a-z]/.test(B)) { const l = A.slice(0, -1).split(/[\s(]/).at(-1), r = B.split(/[\s.,?!)]/)[0], n = k => o.words?.get(k) || 0; return !n(l + r) && n(l) && n(r) || l.includes('-') ? '' : null; }
    if (a.tail) return ' '; if (!HAN.test(e) && !HAN.test(s)) return /[-/@.]/.test(e) && /[a-z\d]/.test(s) && !/\s/.test(A.slice(-8)) && (e !== '.' || /[@/]/.test(A)) ? '' : ' ';
    if (o.keeps) return ''; if (/[.,?!;:)」』”’]/.test(e)) return ' '; if (/[.,?!;:)」』”’%]/.test(s)) return ''; if (/[(「『“‘]/.test(e)) return ''; if (box.x2 - a.x2 > a.size * 1.05 + (o.cell ? 6 : 0)) return ' ';
    const l = A.split(/\s/).at(-1), r = B.split(/[\s.,?!)]/)[0], w = o.words; if (w && r) { const one = w.get(l + r) || 0, two = min(w.get(l) || 0, w.get(r) || 0); if (one && one >= two) return ''; if (two > 1 && !one) return ' '; }
    if (/\d$/.test(e) && /^[년월일원개명시분초차호층번%]/.test(s)) return ''; return HAN.test(e) && HAN.test(s) ? score(A.slice(-12), B.slice(0, 12)) > 0 ? ' ' : '' : /[A-Za-z\d]/.test(e) ? /^(?:[은는이가을를의에로와과도]|에서|으로|부터|까지)(?:\s|$)/.test(B) ? '' : ' ' : ' ';
  }
  function paras(rows, box, o) {
    const { keeps, cell, just } = o;
    const out = [], W = box.x2 - box.x1, pitch = new Map(), key = l => Math.round(l.size * 2) / 2; { const m = {}; rows.forEach((l, i) => { const n = rows[i + 1]; if (n && abs(n.size - l.size) < .8) { const d = n.y - l.y; if (d > l.size * .9 && d < l.size * 2.3) (m[key(l)] ||= []).push(Math.round(d * 2) / 2); } }); for (const k in m) { const l = m[k].sort((a, b) => a - b); pitch.set(Number(k), l.length > 5 ? mode(l) : l[0]); } }
    // 칸 안에서는 가운데 정렬을 여유 있게 본다
    const alignOf = l => { const a = l.x1 - box.x1, b = box.x2 - l.x2; if (l.segs.length > 1) return 'left'; if (cell) return a > 3 && abs(a - b) < max(2.5, W * .03) && a + b > 14 ? 'center' : b < a - 4 && b < 14 ? 'right' : 'left'; return a > l.size * 1.5 && abs(a - b) < max(3, W * .012) ? 'center' : b < 2 && a > W * .3 ? 'right' : 'left'; };
    let p = null;
    for (const l of rows) {
      const al = alignOf(l), a = p && p.rows.at(-1), t = textOf(l); let ok = false;
      if (a && abs(a.size - l.size) < .8 && l.segs.length === 1) {
        const d = l.y - a.y, common = pitch.get(key(l)), pad = cell ? box.pad ?? 0 : 0, room = p.align === 'center' ? W - pad * 2 - (a.x2 - a.x1) : (o.of === box ? o.edge : box.x2) - pad - a.x2, need = first(l) + (HAN.test(l.segs[0].chars[0].t) && HAN.test(a.segs.at(-1).chars.at(-1).t) && keeps ? 0 : l.size * .22), sameGap = d > l.size * .85 && d < l.size * 2.4 && (!common || d < common * 1.13 + .3) && (!p.pitch || abs(d - p.pitch) < max(.9, l.size * .08));
        const hang = a.segs.length > 1 || p.tab ? abs(l.x1 - p.body) < 2.5 : p.rows.length === 1 ? abs(l.x1 - a.x1) < l.size * 5 : abs(l.x1 - p.body) < 2;
        const goes = !cell && /^[a-z]/.test(t) && !/[.:;!?]$/.test(textOf(a)) && room < W * .2; // 영어 문장이 소문자로 이어지면 끝이 덜 찼어도 한 문단
        ok = sameGap && !(MARK.test(t) && !(/^[가-하\d]/.test(t) && /[가-힣a-z,]$/i.test(textOf(a)) && !/[다요음함됨임]$/.test(textOf(a)))) && (room < need + .5 || goes) && (p.align === 'center' ? abs(l.x1 + l.x2 - a.x1 - a.x2) < 5 : p.align === 'right' ? al === 'right' : hang && (al !== 'center' || l.x1 - p.body < 3));
      }
      if (ok) { p.pitch ||= l.y - a.y; p.body = l.x1; p.rows.push(l); } else { p = { type: 'para', align: al, rows: [l], body: l.segs.length > 1 ? l.segs.at(-1).x1 : l.x1, tab: l.segs.length > 1 }; out.push(p); }
    }
    for (const p of out) {
      const f = p.rows[0], z = p.rows.at(-1); p.size = f.size; p.pitch ||= pitch.get(key(f)) || 0; p.x1 = p.rows.length > 1 ? p.body : f.x1; p.first = f.x1 - p.x1; p.y = f.y; p.last = z.y; p.y2 = z.low;
      if (p.align === 'left' && p.rows.length > 1) { const full = p.rows.slice(0, -1).filter(l => box.x2 - l.x2 < 1.8 + (cell ? 6 : 0)).length; if (full === p.rows.length - 1 && (p.rows.length > 2 || just)) p.align = 'both'; }
      // 여러 줄 문단의 글: 줄을 잇는다
      p.parts = []; p.rows.forEach((l, i) => { if (i) { const g = gapOf(p.rows[i - 1], l, box, o); if (g) p.parts.push({ ...p.parts.at(-1), t: g, w: 0 }); else if (g === null) p.parts.pop(); } l.segs.forEach((s, k) => { if (k) p.parts.push({ ...s.chars[0], t: '\t' }); p.parts.push(...s.chars); }); });
      // 줄 안에서 떨어진 조각은 탭으로 맞춘다
      p.tabs = f.segs.slice(1).map((s, i) => i === f.segs.length - 2 && p.rows.length === 1 && box.x2 - s.x2 < 2 && s.x1 - f.segs[i].x2 > f.size * 3 ? { x: s.x2, right: true } : { x: s.x1 });
    }
    return out;
  }

  // ---- 단: 가운데 세로로 빈 길이 길게 이어지고 양쪽 글이 저마다 폭을 채우면 두 단이다 ----
  function gutter(rows, box) {
    const W = box.x2 - box.x1; let best = null; if (rows.length < 5) return null;
    for (const g of snap(rows.flatMap(l => l.segs.map(s => s.x1)), 1.5)) {
      if (g < box.x1 + W * .22 || g > box.x1 + W * .8) continue; let run = [], top = null;
      const end = () => { const r = run.find(l => l.segs.some(s => s.x1 >= g - 2)); run = r ? run.filter(l => l.y > r.y - r.size * 1.2) : []; if (run.length) { const L = run.flatMap(l => l.segs.filter(s => s.x2 < g)), R = run.flatMap(l => l.segs.filter(s => s.x1 >= g - 2)), at = R.filter(s => abs(s.x1 - g) < 2).length, gap = g - max(...L.map(s => s.x2), box.x1), mean = (l, w) => l.reduce((n, s) => n + s.x2 - s.x1, 0) / l.length / w; if (L.length > 3 && R.length > 3 && at > 3 && gap > 8 && mean(L, g - gap - box.x1) > .62 && mean(R, box.x2 - g) > .62 && (!best || run.length > best.rows.length)) best = { g, x: g - gap, rows: run }; } run = []; };
      for (const l of rows) { if (l.segs.some(s => s.x1 < g - 2 && s.x2 > g - 6)) end(); else run.push(l); } end(top);
    }
    return best;
  }

  /** 쪽 하나를 읽는 차례대로 덩어리 목록으로. raw: { w, h, chars, segs, fills, pics, dots } */
  function page(raw, keeps, wide, words) {
    const { w, h } = raw, o = { keeps, words }, whole = { x1: 0, y1: 0, x2: w, y2: h };
    let chars = raw.chars.filter(c => inside(c.x + c.w / 2, c.y - c.size * .3, whole)), pics = raw.pics.filter(p => area(p) < w * h * .8 || !chars.length); chars = chars.filter(c => !pics.some(p => p.art && inside(c.x + c.w / 2, c.y - c.size * .3, p)));
    const rows = lines(chars), size = mode(rows.map(l => l.size)) || 10, segs = [], fills = raw.fills.filter(f => area(f) < w * h * .6);
    // 글자 바로 밑의 짧은 선은 밑줄, 가운데를 지나는 선은 취소선
    for (const s of raw.segs) { const l = s.y !== undefined && rows.find(l => { const on = l.segs.flatMap(g => g.chars).filter(c => c.x + c.w / 2 > s.x1 && c.x + c.w / 2 < s.x2 && c.t !== ' '); return on.length && s.y > l.y - l.size * .5 && s.y < l.y + l.size * .28 && s.x1 > on[0].x - 2.5 && s.x2 < on.at(-1).x + on.at(-1).w + 2.5; }); if (l) for (const c of l.segs.flatMap(g => g.chars)) { if (c.x + c.w / 2 >= s.x1 - .5 && c.x + c.w / 2 <= s.x2 + .5) c[s.y > l.y - l.size * .05 ? 'under' : 'strike'] = true; } else segs.push(s); }
    // 바탕색 네모의 네 변도 칸을 찾는 데 쓴다(선 굵기 0). 글자 몇 개만 칠한 것은 형광펜이다
    const box = [];
    for (const f of fills) { const on = rows.filter(l => l.y > f.y1 && l.y < f.y2 + 1 && l.x2 > f.x1 && l.x1 < f.x2); if (f.color === '#ffffff' || !on.length && !fills.some(q => q !== f && abs(q.y1 - f.y1) < 2 && abs(q.y2 - f.y2) < 2) && !segs.some(s => s.y !== undefined && abs(s.y - f.y1) < 2)) continue;
      const near = on.length === 1 && on[0].segs.some(s => s.x1 < f.x1 - 1 && s.x2 > f.x1 + 1 || s.x2 > f.x2 + 1 && s.x1 < f.x2 - 1); if (near && f.y2 - f.y1 < on[0].size * 2.2) { on[0].segs.flatMap(s => s.chars).forEach(c => { if (inside(c.x + c.w / 2, c.y - 2, f)) c.back = f.color; }); continue; }
      box.push(f); segs.push({ y: f.y1, x1: f.x1, x2: f.x2, w: 0 }, { y: f.y2, x1: f.x1, x2: f.x2, w: 0 }, { x: f.x1, y1: f.y1, y2: f.y2, w: 0 }, { x: f.x2, y1: f.y1, y2: f.y2, w: 0 }); }
    let { tables: tb, rules } = tables(segs, box, rows, size);
    // 쪽을 두른 테두리는 표가 아니다
    tb = tb.filter(t => !(t.cells.length === 1 && area(t) > w * h * .45)); tb.sort((a, b) => area(a) - area(b));
    const inTable = (x, y) => tb.find(t => inside(x, y, t)), host = b => tb.find(t => t !== b && area(t) > area(b) && inside(mid(b), cy(b), t));
    const own = new Map(tb.map(t => [t, { chars: [], pics: [], tables: [] }])), top = { chars: [], pics: [], tables: [] };
    for (const l of rows) for (const s of l.segs) for (const c of s.chars) (own.get(inTable(c.x + c.w / 2, c.y - c.size * .3)) || top).chars.push(c);
    pics.forEach(p => (own.get(host(p)) || top).pics.push(p)); tb.forEach(t => (own.get(host(t)) || top).tables.push(t));
    const seen = lines(top.chars), tails = new Map(rows.map(l => [Math.round(l.y * 10), l.tail])); seen.forEach(l => { l.tail ||= rows.some(r => abs(r.y - l.y) < .5 && abs(r.x2 - l.x2) < .5 && r.tail); });
    const bound = { x1: min(...seen.map(l => l.x1), ...top.tables.map(t => t.x1)), x2: max(...seen.map(l => l.x2), ...top.tables.map(t => t.x2)) }; if (!isFinite(bound.x1)) { bound.x1 = min(...pics.map(p => p.x1), w * .1); bound.x2 = max(...pics.map(p => p.x2), w * .9); }
    if (wide && seen.length) { bound.x1 = min(bound.x1, wide.x1); bound.x2 = max(bound.x2, wide.x2); }
    // 점 글머리표: 그림으로 그린 작은 동그라미를 글자로
    for (const d of raw.dots) { const l = [...seen, ...rows].find(l => cy(d) > l.y - l.size * .75 && cy(d) < l.y + 1 && l.x1 > d.x2 && l.x1 - d.x2 < 34); if (l && !l.dot) { l.dot = true; const c = l.segs[0].chars[0]; l.segs.unshift({ x1: d.x1, x2: d.x2, chars: [{ ...c, t: '•', x: d.x1, w: d.x2 - d.x1, bold: false, under: false }] }); l.x1 = d.x1; } }
    const fold = t => { const o = own.get(t), pads = t.cells.map(x => min(...o.chars.filter(c => inside(c.x + c.w / 2, c.y - c.size * .3, x)).map(c => c.x - x.x1))).filter(v => v < 12); t.cells.forEach(x => { x.pad = pads.length ? max(0, min(...pads)) : 0; }); for (const x of t.cells) { const cs = o.chars.filter(c => inside(c.x + c.w / 2, c.y - c.size * .3, x)); x.blocks = flow(lines(cs), x, { ...o, cell: true }, o.tables.filter(b => inside(mid(b), cy(b), x)), o.pics.filter(b => inside(mid(b), cy(b), x)), []); } };
    tb.forEach(fold);
    // 글이 쪽의 왼쪽에만 있으면 줄마다 끝낸 짧은 줄이다(명세, 목록). 그때는 종이의 오른쪽 여백까지를 줄 끝으로 보고 잇지 않는다
    const flush = seen.filter(l => bound.x2 - l.x2 < l.size * 1.1).length / (seen.length || 1), far = w - bound.x1; if (bound.x2 < w * .62 || bound.x2 < far - size * 6 && flush < .6) { o.edge = far; o.of = bound; }
    const blocks = layout(seen, bound, o, top.tables, top.pics, rules);
    return { w, h, blocks, x1: bound.x1, x2: bound.x2 };
  }
  function layout(rows, box, o, tb, pics, rules, deep = 0) {
    const g = deep < 3 && gutter(rows, box); if (!g) return flow(rows, box, o, tb, pics, rules);
    const y1 = g.rows[0].top, y2 = g.rows.at(-1).low, side = b => cy(b) < y1 ? 0 : cy(b) > y2 ? 3 : mid(b) < g.g - 4 ? 1 : 2, L = { x1: box.x1, x2: g.x }, R = { x1: g.g, x2: box.x2 }, cut = f => g.rows.map(l => { const s = l.segs.filter(f); return s.length ? { ...l, y: mode(s.flatMap(g => g.chars.filter(c => c.t.trim() && !c.lift).map(c => c.y))) ?? l.y, segs: s, x1: s[0].x1, x2: s.at(-1).x2, tail: l.tail && s.at(-1) === l.segs.at(-1) } : null; }).filter(Boolean);
    const pick = n => [tb.filter(b => side(b) === n), pics.filter(b => side(b) === n), rules.filter(r => (r.y < y1 ? 0 : r.y > y2 ? 3 : (r.x1 + r.x2) / 2 < g.g - 4 ? 1 : 2) === n)];
    return [...layout(rows.filter(l => l.y < g.rows[0].y - .1 && !g.rows.includes(l)), box, o, ...pick(0), deep + 1), { type: 'cols', y1, y2, gap: g.g - g.x, cols: [{ ...L, blocks: layout(cut(s => s.x2 < g.g), L, o, ...pick(1), deep + 1) }, { ...R, blocks: layout(cut(s => s.x1 >= g.g - 2), R, o, ...pick(2), deep + 1) }] }, ...layout(rows.filter(l => l.y > g.rows.at(-1).y + .1 && !g.rows.includes(l)), box, o, ...pick(3), deep + 1)];
  }
  function flow(rows, box, o, tb, pics, rules) {
    // 글과 나란한 그림은 그 자리에 띄우고, 글이 비켜 간 만큼은 문단의 폭으로 옮긴다
    const wrap = p => { const l = rows.filter(l => l.y > p.y1 + 1 && l.top < p.y2 - 1); return l.length ? l : null; }, ps = [];
    let run = [], now = null; const push = () => { if (run.length) ps.push(...paras(run, now || box, o)); run = []; };
    const zone = l => { const p = pics.find(p => wrap(p)?.includes(l) && (p.x2 < l.x1 || p.x1 > l.x2)); if (!p) return null; const key = p.zone ||= p.x2 < l.x1 ? { x1: min(...wrap(p).map(l => l.x1)), x2: box.x2 } : { x1: box.x1, x2: max(...wrap(p).map(l => l.x2)) }; return key; };
    const bars = [...tb, ...rules.map(r => ({ y1: r.y, y2: r.y }))]; let lastY = null;
    for (const l of rows) { const z = zone(l); if (z !== now || bars.some(b => lastY !== null && b.y1 > lastY - 2 && b.y1 < l.y)) { push(); now = z; } run.push(l); lastY = l.y; } push();
    ps.forEach(p => { p.y1 = p.y - p.size * .95; const z = pics.map(q => q.zone).find(z => z && p.rows.some(l => zone(l) === z)); if (z) { p.right = max(0, box.x2 - z.x2); } p.box = box; });
    return [...ps, ...tb, ...rules.map(r => ({ type: 'rule', x1: r.x1, x2: r.x2, y1: r.y, y2: r.y, w: r.w, color: r.color })), ...pics.map(p => ({ ...p, type: 'pic', float: !!wrap(p) }))].sort((a, b) => a.y1 - b.y1 || a.x1 - b.x1);
  }

  /** 여러 쪽에 되풀이되는 머리글·바닥글과 쪽 번호를 떼어 낸다 */
  function margins(raws) {
    if (raws.length < 2) return {}; const all = raws.map(r => lines(r.chars)), out = {}, plain = l => textOf(l).replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
    for (const [name, f] of [['head', (l, r) => l.y < r.h * .09], ['foot', (l, r) => l.top > r.h * .91]]) {
      const sets = all.map((ls, i) => ls.filter(l => f(l, raws[i]))), take = []; for (const l of sets[0]) { const same = sets.map(s => s.find(q => plain(q) === plain(l) && abs(q.y - l.y) < 3)); if (same.every(Boolean)) take.push(same); }
      if (!take.length || take.some(s => /[.다]$/.test(textOf(s[0])) && textOf(s[0]).length > 60)) continue;
      out[name] = take.map(s => { const n = s.map(l => (textOf(l).match(/\d+/g) || []).map(Number)), k = n[0].findIndex((v, i) => n.every((m, p) => m[i] === v + p)); return { line: s[0], at: k, start: k < 0 ? 0 : n[0][k] }; });
      take.forEach(s => s.forEach((l, i) => { const gone = new Set(l.segs.flatMap(g => g.chars)); raws[i].chars = raws[i].chars.filter(c => !gone.has(c) && !(!c.t.trim() && abs(c.y - l.y) < 1)); }));
    } return out;
  }

  /** 모든 쪽을 읽는다. 돌려주는 것: { pages, head, foot, scans } */
  function read(raws) {
    const scans = raws.map(r => r.chars.filter(c => c.t.trim())).map((w, i) => w.length ? 0 : i + 1).filter(Boolean), edges = margins(raws);
    // 줄 끝에 빈칸을 남기는 프로그램인지 본다. 그런 파일은 빈칸 없이 끝난 줄이 낱말 가운데서 잘린 것이다
    let tail = 0, all = 0; for (const r of raws) for (const l of lines(r.chars)) { if (HAN.test(textOf(l))) { all++; if (l.tail) tail++; } }
    const keeps = all > 3 && tail > all * .15, wide = new Map(); raws.forEach(r => { const cs = r.chars.filter(c => c.t.trim() && c.x > 0 && c.x + c.w < r.w); if (!cs.length) return; const k = Math.round(r.w) + 'x' + Math.round(r.h), z = wide.get(k) || { x1: Infinity, x2: 0 }; for (const c of cs) { z.x1 = min(z.x1, c.x); z.x2 = max(z.x2, c.x + c.w); } wide.set(k, z); });
    const words = new Map(); for (const r of raws) for (const l of lines(r.chars)) { const t = textOf(l).split(/[\s.,?!()]+/); t.slice(1, -1).forEach(w => { if (w) words.set(w, (words.get(w) || 0) + 1); }); }
    return { ...edges, scans, pages: raws.map(r => page(r, keeps, wide.get(Math.round(r.w) + 'x' + Math.round(r.h)), words)) };
  }

  const api = { feats, read, lines, textOf, tables, paras, page, margins, gutter }; root.Reflow = api; if (typeof module !== 'undefined') { try { root.GapTable ||= require('./pdf-gap.js'); } catch {} module.exports = api; }
})(globalThis);
