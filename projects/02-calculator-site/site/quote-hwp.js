// 견적서를 한글파일과 워드로. 금액은 셈한 값을 글자로 넣는다(수식이 든 파일은 quote-xlsx.js). K는 sheet-hwp.js나 sheet-docx.js
(root => {
  const INK = '#151a23', SUB = '#4d5563', MUTE = '#667080', W = 170, Q = root.Quote, T = root.Sheet, { comma } = T, HARD = { c: INK, w: 5 };
  root.QuoteHwp = (e, s, demo, K = root.SheetHwp) => {
    const [air, fit] = Q.FITS[s.fit], g = n => n * air, { table, next, done } = K.open(e, { font: '함초롬돋움', edge: [18, 20, 16, 20], fit }), n = Q.sums(s), v = x => (x || '').trim(), one = (t, size = 10.5, color = INK, bold = false, more = {}) => [{ runs: [[t, size, color, bold]], space: 135, ...more }];
    const now = new Date(), top = table([W - 66, 22, 44], [7, 7]); top.merge(0, 0, 1, 0); top.box(0); top.text(0, one('견적서', 27, INK, true, { space: 110 }));
    const meta = [['견적일', demo ? `${now.getFullYear()}년      월      일` : v(s.date)], ['견적번호', v(s.no)]].filter(x => demo || x[1]); for (let i = 1; i < 5; i++) top.box(i, { low: 1 }); meta.forEach(([k, t], i) => { const c = [1, 3][i]; top.text(c, one(k, 9.5, MUTE)); if (t) top.text(c + 1, one(t, 10)); }); next();
    // 왼쪽은 받는 분, 오른쪽은 공급자. 도장은 대표자 줄의 오른쪽 칸에 놓는다
    const left = [['건명', v(s.title)], ['유효기간', v(s.until)]].filter(x => demo || x[1]), right = Q.HEAD.map(([name, k]) => [name, v(s.from[k]), k]).filter(x => demo || x[1] || x[2] === 'ceo'), rows = Math.max(left.length + 1, right.length);
    const two = table([20, 60, 6, 20, 40, 24], [9 * air + 4, ...Array(rows).fill(6.8)]); two.merge(0, 0, 0, 1); two.merge(0, 3, 0, 5);
    for (let r = 1; r <= rows; r++) { if (r === 1) two.merge(1, 0, 1, 1); if (right[r - 1]?.[2] !== 'ceo') two.merge(r, 4, r, 5); }
    let at = 0; const put = (lines, more) => { two.box(at, { low: 1, top: .7, bottom: .7, ...more }); if (lines) two.text(at, lines); at++; }; const cap = { low: 2, bottom: 1.6 }; put(one('받는 분', 9.5, MUTE), cap); put(null); put(one('공급자', 9.5, MUTE), cap);
    for (let r = 1; r <= rows; r++) {
      if (r === 1) put([{ runs: [[v(s.to) || (demo ? ' '.repeat(26) : ''), 15, INK, true], [' 귀하', 11, SUB]], space: 130 }]); else { const l = left[r - 2]; put(l && one(l[0], 9.5, MUTE)); put(l?.[1] && one(l[1])); }
      put(null); const x = right[r - 1]; put(x && one(x[0], 9.5, MUTE)); put(x?.[1] && one(x[1])); if (x?.[2] === 'ceo') { if (s.sign) { const p = T.png(s.sign, 22, 13); two.box(at); two.picture(at, s.sign, p.mm, p.px, '도장'); at++; } else put(one('(인)', 9.5, MUTE)); }
    } next();
    const gap = h => { const t = table([W], [h]); t.box(0); next(); }; gap(g(6));
    const total = table([26, W - 26 - 58, 58], [g(8) + 8]), line = { t: HARD, b: true }; total.box(0, { line, low: 1 }); total.text(0, one('합계 금액', 10.5, SUB)); total.box(1, { line, low: 1, top: 1.5, bottom: 1.5 }); total.text(1, one(n.has ? Q.spell(n.total) || ' ' : `일금${' '.repeat(24)}원정`, 11.5, INK, true));
    total.box(2, { line, low: 1, top: 1.5, bottom: 1.5 }); total.text(2, [{ runs: [[n.has ? `₩${comma(n.total)}` : '₩', 17, INK, true]], align: n.has ? 'right' : 'left', space: 125 }, n.has && { runs: [[s.vat === 'none' ? '부가세 없음' : `부가세 ${comma(n.vat)}원 포함`, 9.5, MUTE]], align: 'right', space: 130 }]); next(); gap(g(7));
    // 품목
    const own = s.items.some(Q.full), list = own ? s.items.filter(Q.full) : Array.from({ length: Q.EMPTY }, Q.item), spec = !own || list.some(x => v(x.spec)), cols = spec ? [56, 36, 18, 28, 32] : [90, 20, 28, 32], c = cols.length, t = table(cols, [7.5, ...list.map(() => 9 * air)], true), end = { align: 'right' };
    ['품목', ...spec ? ['규격'] : [], '수량', '단가', '금액'].forEach((x, i) => { t.box(i, { line: { b: { c: SUB, w: 1 } }, low: 1 }); t.text(i, one(x, 9.5, MUTE, false, i >= c - 3 ? end : {})); });
    list.forEach((x, r) => { const a = Q.amount(x); [v(x.name), ...spec ? [v(x.spec)] : [], v(x.qty), v(x.price), a === null ? '' : comma(a)].forEach((y, i) => { const k = (r + 1) * c + i; t.box(k, { line: { t: r ? true : { c: SUB, w: 1 }, b: r === list.length - 1 ? { c: SUB, w: 1 } : true }, low: 1, top: g(1.6), bottom: g(1.6), right: i < c - 3 ? 2 : 0 }); if (y) t.text(k, one(y, 10.5, INK, false, i >= c - 3 ? end : {})); }); }); next();
    const sum = [['공급가액', n.supply], ...n.has && s.vat === 'none' ? [] : [['부가세', n.vat]], ['합계', n.total]], b = table([W - 70, 32, 38], sum.map((_, i) => i ? 6.6 : 6.6 + g(2.5))); sum.forEach(([k, x], i) => { const last = i === sum.length - 1; b.box(i * 3); b.box(i * 3 + 1, { low: 2 }); b.box(i * 3 + 2, { low: 2 }); b.text(i * 3 + 1, one(k, last ? 11 : 10, last ? INK : SUB, last)); if (n.has) b.text(i * 3 + 2, one(comma(x), last ? 11 : 10, INK, last, end)); });
    if (v(s.memo) || demo) { next(); const m = table([W], [g(8) + 5, demo ? 24 : 6]); m.box(0, { low: 2, bottom: 1.4 }); m.text(0, one('비고', 9.5, MUTE)); m.box(1); if (v(s.memo)) m.text(1, v(s.memo).split('\n').map(x => ({ runs: [[x || ' ', 10.5, INK]], space: 160 }))); } return done();
  };
})(globalThis);
