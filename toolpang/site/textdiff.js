// 두 글을 견주는 셈. 줄을 먼저 맞추고, 바뀐 줄 안에서 낱말과 글자를 견준다. 화면은 textdiff-ui.js, 파일 읽기는 textdiff-file.js
(root => {
  // ---- 가장 긴 공통 부분 ----
  /** 정수 배열 둘에서 짝이 맞는 자리 [[i, j], …]. 가장 긴 공통 부분을 찾고, 다른 곳이 limit을 넘게 많으면 한 번만 나오는 값을 기준으로 나눈다 */
  function match(A, B, limit = 3000) {
    const out = [];
    const go = (a0, a1, b0, b1) => {
      while (a0 < a1 && b0 < b1 && A[a0] === B[b0]) out.push([a0++, b0++]);
      const tail = []; while (a0 < a1 && b0 < b1 && A[a1 - 1] === B[b1 - 1]) tail.push([--a1, --b1]);
      if (a0 < a1 && b0 < b1) {
        // 한쪽에만 있는 값은 짝이 될 수 없으니 뺀다. 답은 그대로이고 셈이 크게 준다
        const inB = new Set(), inA = new Set(); for (let j = b0; j < b1; j++) inB.add(B[j]); for (let i = a0; i < a1; i++) inA.add(A[i]);
        const p = [], q = []; for (let i = a0; i < a1; i++) if (inB.has(A[i])) p.push(i); for (let j = b0; j < b1; j++) if (inA.has(B[j])) q.push(j);
        if (p.length && q.length) { const l = myers(p.map(i => A[i]), q.map(j => B[j])) || anchor(a0, a1, b0, b1); if (l.split) { let x = a0, y = b0; for (const [i, j] of l.split) { go(x, i, y, j); out.push([i, j]); x = i + 1; y = j + 1; } if (l.split.length) go(x, a1, y, b1); else if (a1 - a0 > 1) { const i = a0 + a1 >> 1, j = b0 + b1 >> 1; go(a0, i, b0, j); go(i, a1, j, b1); } } else for (const [i, j] of l) out.push([p[i], q[j]]); }
      }
      for (let k = tail.length - 1; k >= 0; k--) out.push(tail[k]);
    };
    // 마이어스 셈법. 걸음마다의 끝자리를 남겨 두고 거꾸로 짚어 온다
    function myers(a, b) {
      const n = a.length, m = b.length, max = n + m, v = new Int32Array(2 * max + 2), trace = [];
      for (let d = 0; d <= max; d++) {
        if (d > limit) return null; trace.push(v.slice(max - d, max + d + 2));
        for (let k = -d; k <= d; k += 2) {
          let x = k === -d || k !== d && v[max + k - 1] < v[max + k + 1] ? v[max + k + 1] : v[max + k - 1] + 1, y = x - k; while (x < n && y < m && a[x] === b[y]) { x++; y++; } v[max + k] = x;
          if (x >= n && y >= m) { const l = []; let i = n, j = m; for (let e = d; e >= 0; e--) { const w = trace[e], g = c => w[c + e], c = i - j, from = e === 0 ? 0 : c === -e || c !== e && g(c - 1) < g(c + 1) ? c + 1 : c - 1, px = e === 0 ? 0 : g(from), py = px - from; while (i > px && j > py && i > 0 && j > 0 && a[i - 1] === b[j - 1]) l.push([--i, --j]); if (e) { i = px; j = py; } } return l.reverse(); }
        }
      }
      return [];
    }
    // 양쪽에 한 번씩만 나오는 줄 가운데 순서가 맞는 가장 긴 줄기. 그런 줄이 없으면 반씩 나누어 견준다
    function anchor(a0, a1, b0, b1) {
      const seen = new Map(); for (let i = a0; i < a1; i++) { const s = seen.get(A[i]); s ? s[0]++ : seen.set(A[i], [1, i, 0, 0]); } for (let j = b0; j < b1; j++) { const s = seen.get(B[j]); if (s) { s[2]++; s[3] = j; } }
      const l = [...seen.values()].filter(s => s[0] === 1 && s[2] === 1).map(s => [s[1], s[3]]), top = [], prev = []; // 앞 글 순서로 이미 놓여 있다
      l.forEach(([, j], i) => { let lo = 0, hi = top.length; while (lo < hi) { const m = lo + hi >> 1; if (l[top[m]][1] < j) lo = m + 1; else hi = m; } prev[i] = lo ? top[lo - 1] : -1; top[lo] = i; });
      const split = []; for (let i = top.length ? top.at(-1) : -1; i >= 0; i = prev[i]) split.push(l[i]); return { split: split.reverse() };
    }
    go(0, A.length, 0, B.length); return out;
  }
  const ids = () => { const m = new Map(); return s => { let n = m.get(s); if (n === undefined) m.set(s, n = m.size); return n; }; };

  // ---- 글 다듬기 ----
  // 맥에서 풀려 저장된 한글(NFD), 줄바꿈 방식, 붙임 빈칸, 보이지 않는 글자는 다른 곳으로 치지 않는다
  const tidy = s => s.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u00a0\u202f]/g, ' ').replace(/[\u200b\u200c\u2060\ufeff\u00ad]/g, '');
  const keyOf = o => s => { if (o.space) s = s.replace(/\s+/g, ''); if (o.letter) s = s.toLowerCase(); return s; };
  /** 견줄 줄 목록 [{n, t}]. n은 원래 글에서 몇째 줄. flow면 줄바꿈을 무시하고 문장마다 나눈다 */
  function rowsOf(text, o) {
    text = tidy(text); if (!text) return [];
    let l = o.flow ? text.split(/\n\s*\n/).flatMap(p => p.replace(/\s*\n\s*/g, ' ').trim().split(/(?<=[.!?。…]["'”’)\]]?)\s+/)).filter(Boolean) : text.replace(/\n$/, '').split('\n');
    l = l.map((t, i) => ({ n: i + 1, t })); return o.blank ? l.filter(r => r.t.trim()) : l;
  }

  // ---- 줄 안 ----
  const TOKEN = /\d+(?:[.,:]\d+)*|[가-힣ㄱ-ㅎㅏ-ㅣ]+|[A-Za-z\u00c0-\u024f]+|\s+|[\s\S]/gu, IS = { num: /^\d/, word: /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z\u00c0-\u024f]/ };
  const chars = s => { const out = []; let at = 0; for (const c of s) { out.push({ c, at }); at += c.length; } return out; };
  /** 바뀐 두 줄에서 달라진 자리. 답: [a쪽 구간들, b쪽 구간들], 구간은 [처음, 끝) */
  function inline(a, b, o = {}) {
    const low = s => o.letter ? s.toLowerCase() : s, A = new Uint8Array(a.length), B = new Uint8Array(b.length), id = ids(); if (a === b) return [[], []];
    const fill = (m, x, y) => m.fill(1, x, y);
    // 글자끼리. 달라진 글자 사이에 낀 한두 글자는 우연히 같은 것이라 함께 묶는다
    const letters = (x, y, X, Y) => {
      const p = chars(x).filter(c => !o.space || c.c.trim()), q = chars(y).filter(c => !o.space || c.c.trim()), l = match(p.map(c => id(low(c.c))), q.map(c => id(low(c.c))), 1000), blocks = [];
      for (const [i, j] of l) { const t = blocks.at(-1); if (t && t[0] + t[2] === i && t[1] + t[2] === j) t[2]++; else blocks.push([i, j, 1]); }
      const keep = blocks.filter(([i, j, n], k) => { const head = !i && !j, tail = i + n === p.length && j + n === q.length; if (head || tail) return true; const was = blocks[k - 1], next = blocks[k + 1], left = Math.max(i - (was ? was[0] + was[2] : 0), j - (was ? was[1] + was[2] : 0)), right = Math.max((next ? next[0] : p.length) - i - n, (next ? next[1] : q.length) - j - n); return n > 2 || n >= Math.min(left, right) && n > 1 || n === 1 && Math.min(left, right) === 0; });
      const same = keep.reduce((s, k) => s + k[2], 0), P = new Uint8Array(p.length).fill(1), Q = new Uint8Array(q.length).fill(1);
      if (same * 4 >= Math.min(p.length, q.length)) for (const [i, j, n] of keep) { P.fill(0, i, i + n); Q.fill(0, j, j + n); }
      p.forEach((c, i) => { if (P[i]) fill(A, X + c.at, X + c.at + c.c.length); }); q.forEach((c, i) => { if (Q[i]) fill(B, Y + c.at, Y + c.at + c.c.length); });
    };
    if (o.space) letters(a, b, 0, 0);
    else {
      const cut = s => [...s.matchAll(TOKEN)].map(m => ({ t: m[0], at: m.index })), p = cut(a), q = cut(b), l = match(p.map(t => id(low(t.t))), q.map(t => id(low(t.t))), 1000);
      // 빈칸이나 쉼표 하나만 우연히 맞은 곳은 이어진 것으로 보지 않는다
      const solid = l.filter(([i, j], k) => { const c = p[i].t; if (IS.word.test(c) || IS.num.test(c)) return true; const pre = l[k - 1], post = l[k + 1], near = pre && pre[0] === i - 1 && pre[1] === j - 1 || post && post[0] === i + 1 && post[1] === j + 1, edge = !i && !j || i === p.length - 1 && j === q.length - 1; return near || edge || i - (pre ? pre[0] + 1 : 0) === j - (pre ? pre[1] + 1 : 0); });
      let i0 = 0, j0 = 0; for (const [i, j] of [...solid, [p.length, q.length]]) {
        const x = p.slice(i0, i), y = q.slice(j0, j); i0 = i + 1; j0 = j + 1; if (!x.length && !y.length) continue;
        const whole = l => l.forEach(t => fill(l === x ? A : B, t.at, t.at + t.t.length));
        if (!x.length || !y.length || x.length === 1 && y.length === 1 && !(IS.word.test(x[0].t) && IS.word.test(y[0].t))) { whole(x); whole(y); continue; }
        // 숫자는 한 자리만 바뀌어도 숫자 전체를 보인다(1,200 → 1,300)
        const join = l => l.map(t => t.t).join(''); if (x.some(t => IS.num.test(t.t)) || y.some(t => IS.num.test(t.t))) { const n = Math.min(x.length, y.length); if (x.length === y.length && x.every((t, k) => IS.num.test(t.t) === IS.num.test(y[k].t))) for (let k = 0; k < n; k++) { if (low(x[k].t) === low(y[k].t)) continue; if (IS.word.test(x[k].t) && IS.word.test(y[k].t)) letters(x[k].t, y[k].t, x[k].at, y[k].at); else { fill(A, x[k].at, x[k].at + x[k].t.length); fill(B, y[k].at, y[k].at + y[k].t.length); } } else { whole(x); whole(y); } continue; }
        letters(join(x), join(y), x[0].at, y[0].at);
      }
    }
    const spans = (m, s) => { const l = []; for (let i = 0; i < m.length; i++) { if (!m[i]) continue; let j = i; while (j < m.length && m[j]) j++; l.push([i, j]); i = j; } return l; };
    return [spans(A), spans(B)];
  }
  // 두 줄이 얼마나 닮았나(0~1). 이웃한 두 글자 묶음이 겹치는 만큼
  const pairs = s => { s = s.trim().slice(0, 600); const m = new Map(); for (let i = 0; i + 1 < s.length; i++) { const k = s.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } if (s.length === 1) m.set(s, 1); let n = 0; for (const v of m.values()) n += v; return { m, n, s }; };
  const like = (a, b) => { if (!a.n || !b.n) return 0; if (a.s === b.s) return 1; let n = 0; const [x, y] = a.m.size < b.m.size ? [a, b] : [b, a]; for (const [k, v] of x.m) n += Math.min(v, y.m.get(k) || 0); let h = 0; while (h < 40 && a.s[h] && a.s[h] === b.s[h]) h++; let t = 0; while (t < 40 && t < Math.min(a.s.length, b.s.length) - h && a.s.at(-1 - t) === b.s.at(-1 - t)) t++; return Math.max(2 * n / (a.n + b.n), Math.min(.95, (h + t) / Math.max(a.s.length, b.s.length))); };
  const ALIKE = .34;
  /** 빠진 줄 묶음과 더해진 줄 묶음에서 서로 고친 짝을 찾는다. 순서는 지킨다 */
  function couple(x, y) {
    const n = x.length, m = y.length, P = x.map(r => pairs(r.t)), Q = y.map(r => pairs(r.t)), out = [];
    if (n * m <= 6e4) {
      const S = Array.from({ length: n + 1 }, () => new Float32Array(m + 1)), W = Array.from({ length: n }, () => new Float32Array(m));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const s = W[i][j] = like(P[i], Q[j]); S[i][j] = Math.max(S[i + 1][j], S[i][j + 1], s >= ALIKE ? S[i + 1][j + 1] + s : 0); }
      for (let i = 0, j = 0; i < n && j < m;) { if (W[i][j] >= ALIKE && S[i][j] <= S[i + 1][j + 1] + W[i][j] + 1e-4) out.push([i++, j++]); else if (S[i + 1][j] >= S[i][j + 1]) i++; else j++; }
    } else for (let i = 0, j = 0; i < n && j < m; i++) { let best = -1, top = ALIKE; for (let k = 0; k < 12 && j + k < m; k++) { const s = like(P[i], Q[j + k]) - k * .01; if (s > top) { top = s; best = j + k; if (s > .8) break; } } if (best >= 0) { out.push([i, best]); j = best + 1; } }
    return out;
  }

  /** 두 글을 견준다. o: space(띄어쓰기) letter(대소문자) blank(빈 줄) flow(줄바꿈)를 무시할지.
      답 rows: {k:'same'|'edit'|'del'|'add', a, b, x, y}. a·b는 {n, t}, x·y는 달라진 구간. group은 이어진 다른 곳의 번호 */
  function compare(left, right, o = {}) {
    const L = rowsOf(left, o), R = rowsOf(right, o), key = keyOf(o), id = ids(), rows = [], hit = match(L.map(r => id(key(r.t))), R.map(r => id(key(r.t)))); let i0 = 0, j0 = 0;
    const count = { edit: 0, del: 0, add: 0, same: 0 }, push = r => { count[r.k]++; rows.push(r); };
    const gap = (x, y) => { if (!x.length && !y.length) return; let i = 0, j = 0; const rest = (p, q) => { while (i < p) push({ k: 'del', a: x[i++] }); while (j < q) push({ k: 'add', b: y[j++] }); }; if (x.length && y.length) for (const [p, q] of couple(x, y)) { rest(p, q); const [s, t] = inline(x[p].t, y[q].t, o); push({ k: 'edit', a: x[p], b: y[q], x: s, y: t }); i = p + 1; j = q + 1; } rest(x.length, y.length); };
    for (const [i, j] of hit) { gap(L.slice(i0, i), R.slice(j0, j)); push({ k: 'same', a: L[i], b: R[j] }); i0 = i + 1; j0 = j + 1; } gap(L.slice(i0), R.slice(j0));
    let g = -1, was = 'same'; for (const r of rows) { if (r.k !== 'same') { if (was === 'same') g++; r.group = g; } was = r.k; }
    return { rows, groups: g + 1, count, lines: [L.length, R.length], unit: o.flow ? '문장' : '줄', hint: g < 0 ? '' : why(left, right, o) };
  }
  // 다른 곳이 띄어쓰기·대소문자·빈 줄·줄바꿈뿐이면 그렇다고 알려 준다
  function why(left, right, o) {
    const same = q => { const k = keyOf(q), f = t => rowsOf(t, q).map(r => k(r.t)).join(q.flow ? '' : '\n'); return f(left) === f(right); };
    for (const [k, t] of [['blank', '빈 줄'], ['space', '띄어쓰기'], ['letter', '대소문자'], ['flow', '줄바꿈 자리']]) if (!o[k] && same({ ...o, [k]: true, ...(k === 'flow' ? { space: true } : {}) })) return t; return '';
  }
  /** 같은 줄이 길게 이어지면 앞뒤 near줄만 남기고 접는다. 답: [{rows}|{fold:[줄…]}] */
  function folded(rows, near = 2) {
    const out = [], add = r => { const l = out.at(-1); if (l?.rows) l.rows.push(r); else out.push({ rows: [r] }); };
    for (let i = 0; i < rows.length;) { if (rows[i].k !== 'same') { add(rows[i++]); continue; } let j = i; while (j < rows.length && rows[j].k === 'same') j++; const a = i ? i + near : i, b = j < rows.length ? j - near : j; if (b - a < 4) for (; i < j; i++) add(rows[i]); else { for (; i < a; i++) add(rows[i]); out.push({ fold: rows.slice(a, b) }); for (i = b; i < j; i++) add(rows[i]); } }
    return out;
  }

  // ---- 내보내기 ----
  const SAY = r => `바뀐 ${r.unit} ${r.count.edit}, 빠진 ${r.unit} ${r.count.del}, 더해진 ${r.unit} ${r.count.add}`;
  /** 메신저나 메일에 붙일 글. 달라진 곳만 */
  function asText(r, names = ['처음 글', '고친 글']) {
    const out = [`${names[0]} → ${names[1]}`, `다른 곳 ${r.groups}곳 (${SAY(r)})`]; let g = -1;
    for (const x of r.rows) { if (x.k === 'same') continue; if (x.group !== g) { g = x.group; out.push('', `${g + 1}.`); } if (x.a) out.push(`- ${x.a.n}${r.unit}: ${x.a.t}`); if (x.b) out.push(`+ ${x.b.n}${r.unit}: ${x.b.t}`); }
    return out.join('\n');
  }
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // 달라진 빈칸은 눈에 보이게 바꿔 보인다
  const seen = s => s.replace(/ /g, '␣').replace(/\t/g, '⇥');
  /** 줄 하나를 [[글, 달라졌나], …]로 */
  const pieces = (t, spans = []) => { const out = []; let at = 0; for (const [a, b] of spans) { if (a > at) out.push([t.slice(at, a), false]); out.push([/^\s+$/.test(t.slice(a, b)) ? seen(t.slice(a, b)) : t.slice(a, b), true]); at = b; } if (at < t.length) out.push([t.slice(at), false]); return out; };
  /** 혼자서도 열리는 웹 문서. 나란히 보이고 인쇄도 된다 */
  function asHtml(r, names, css) {
    const cell = (x, t, spans, tag) => x ? `<td class="n">${x.n}</td><td class="${t}">${pieces(x.t, spans).map(([s, on]) => on ? `<${tag}>${esc(s)}</${tag}>` : esc(s)).join('') || '&nbsp;'}</td>` : '<td class="n"></td><td class="none"></td>';
    const line = x => `<tr>${cell(x.a, x.k === 'same' ? 'same' : 'old', x.k === 'del' ? [[0, x.a.t.length]] : x.x, 'del')}${cell(x.b, x.k === 'same' ? 'same' : 'new', x.k === 'add' ? [[0, x.b.t.length]] : x.y, 'ins')}</tr>`;
    return `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(names.join(' / '))} 비교</title><style>${css}</style><h1>다른 곳 ${r.groups}곳</h1><p>${SAY(r)}</p><table><colgroup><col class="c"><col><col class="c"><col></colgroup><thead><tr><th colspan="2">${esc(names[0])}</th><th colspan="2">${esc(names[1])}</th></tr></thead><tbody>${folded(r.rows, 3).map(b => b.fold ? `<tr><td class="skip" colspan="4">같은 ${r.unit} ${b.fold.length}개</td></tr>` : b.rows.map(line).join('')).join('')}</tbody></table></html>`;
  }
  const api = { match, tidy, rowsOf, inline, compare, folded, pieces, asText, asHtml, like: (a, b) => like(pairs(a), pairs(b)) };
  if (typeof module !== 'undefined') module.exports = api; else root.TextDiff = api;
})(globalThis);
