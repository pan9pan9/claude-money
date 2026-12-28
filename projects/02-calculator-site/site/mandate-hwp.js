// 위임장을 한글파일과 워드로. 글꼴은 함초롬바탕(고딕을 고르면 함초롬돋움). K는 sheet-hwp.js나 sheet-docx.js
(root => {
  const INK = '#151a23', SUB = '#4d5563', MUTE = '#667080', W = 154, M = root.Mandate, T = root.Sheet;
  // demo면 손으로 적을 빈 양식
  root.MandateHwp = (e, s, demo, K = root.SheetHwp) => {
    const [air, fit] = M.FITS[s.fit], g = n => n * air, { table, next, done } = K.open(e, { fit, font: s.face === 'sans' ? '함초롬돋움' : '함초롬바탕', edge: [g(24), 28, g(18), 28] }), thick = { c: INK, w: 6 }, kind = M.kindOf(s), firm = s.who === 'firm';
    const edge = (r, n) => ({ t: r ? true : thick, b: r === n - 1 ? thick : true }), label = x => [{ runs: [[x, 10, SUB]], space: 130 }], value = x => [{ runs: [[x, 12, INK]], space: 140 }];
    const top = table([W], [g(22)]); top.box(0, { top: g(3) }); top.text(0, [{ runs: [['위 임 장', 34, INK, true, false, 20]], align: 'center', space: 120 }]); next();
    const head = (name, sub) => { const t = table([W], [g(13.5)]); t.box(0, { low: 2, bottom: g(2.2) }); t.text(0, [{ runs: [[name, 11.5, INK, true], sub && [`  ${sub}`, 10, MUTE]], space: 120 }]); next(); };
    // 두 사람의 표. 한 줄에 하나뿐이면 뒤 칸을 합친다. 합치면 뒤 칸의 번호가 당겨진다
    const people = rows => { const t = table([24, 53, 24, 53], rows.map(() => g(10.2))), pad = { top: g(1.7), bottom: g(1.7) }; rows.forEach((r, i) => { if (r.length < 2) t.merge(i, 1, i, 3); }); let at = 0; rows.forEach((r, i) => r.forEach(([name, o, key]) => { const line = edge(i, rows.length), v = o?.[key]?.trim(); t.box(at, { line, low: 1 }); t.text(at++, label(name)); t.box(at, { line, low: 1, right: 2, ...v ? pad : {} }); if (v) t.text(at, value(v)); at++; })); next(); };
    head('위임하는 사람', '위임인'); people(M.giver(s)); head('위임받는 사람', '대리인'); people(M.taker(s));
    const say = table([W], [g(18)]); say.box(0, { low: 1, top: g(3) }); say.text(0, [{ runs: [[M.say(s), 13, INK]], space: 170 }]); next();
    head('위임하는 일'); const does = M.filled(s), rows = [], blank = (x, n) => x.trim() || '_'.repeat(n); if (kind?.what || s.what.trim()) rows.push([kind?.what || '대상', g(10.2), s.what.trim() && value(s.what.trim())]);
    rows.push(['하는 일', does.length ? g(10.2) : g(30), does.map((d, i) => ({ runs: [[does.length > 1 ? `${i + 1}. ${d}` : d, 12, INK]], space: 155, indent: does.length > 1 ? 5 : 0 }))]);
    if (s.on.includes('term')) rows.push(['위임 기간', g(10.2), value(`${blank(s.from, 18)}부터 ${blank(s.until, 18)}까지`)]);
    const work = table([24, W - 24], rows.map(r => r[1])); rows.forEach(([name, , v], i) => { const line = edge(i, rows.length), tall = name === '하는 일' && (does.length > 1 || !does.length); work.box(i * 2, { line, low: tall ? 0 : 1, top: tall ? g(2.4) : 0 }); work.text(i * 2, label(name)); work.box(i * 2 + 1, { line, low: 1, ...v?.length ? { top: g(1.8), bottom: g(1.8) } : {} }); if (v?.length) work.text(i * 2 + 1, v); }); next();
    const when = table([W], [g(20)]); when.box(0, { low: 1, top: g(3) }); when.text(0, [{ runs: [[demo ? `${new Date().getFullYear()}년      월      일` : blank(s.date, 20), 12, INK]], align: 'center' }]); next();
    const name = (firm ? s.b.ceo : s.b.name).trim(), by = table([W - 30, 30], [16 * fit]); by.box(0, { low: 1, right: 3 }); by.box(1, { low: 1 }); by.text(0, [{ runs: [[`${firm ? '대표자' : '위임하는 사람'}   `, 10, SUB], [name || '_'.repeat(10), 14.5, INK, !!name, false, name ? 6 : 0]], align: 'right', space: 130 }]);
    if (s.sign) { const p = T.png(s.sign, 30, 15); by.picture(1, s.sign, p.mm, p.px, '서명', (30 - p.mm[0]) / 2); } else by.text(1, [{ runs: [['(인)', 10, MUTE]], align: 'center', space: 130 }]);
    if (s.on.includes('to')) { next(); const to = table([W], [g(15)]); to.box(0, { low: 2 }); to.text(0, [{ runs: [[s.to.trim() || '____________________ 귀중', 16, INK, true]], align: 'center', space: 130 }]); } return done();
  };
})(globalThis);
