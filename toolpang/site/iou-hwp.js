// 차용증을 한글파일과 워드로. 글꼴은 함초롬바탕(고딕을 고르면 함초롬돋움). K는 sheet-hwp.js나 sheet-docx.js
(root => {
  const INK = '#151a23', SUB = '#4d5563', MUTE = '#667080', W = 154, M = root.Iou, T = root.Sheet, { comma, won } = T;
  // demo면 손으로 적을 빈 양식
  root.IouHwp = (e, s, demo, K = root.SheetHwp) => {
    const [air, fit] = M.FITS[s.fit], g = n => n * air, { table, next, fresh, keep, done } = K.open(e, { fit, font: s.face === 'sans' ? '함초롬돋움' : '함초롬바탕', edge: [g(22), 28, g(16), 28] }), thick = { c: INK, w: 6 }, p = demo ? null : M.plan(s), P = won(s.amount), blank = (x, n) => (demo ? '' : x.trim()) || '_'.repeat(n);
    const edge = (r, n) => ({ t: r ? true : thick, b: r === n - 1 ? thick : true }), label = x => [{ runs: [[x, 10, SUB]], space: 130 }], value = (x, space = 140) => x.split('\n').map(t => ({ runs: [[t || ' ', 12, INK]], space }));
    const top = table([W], [g(19)]); top.box(0); top.text(0, [{ runs: [['차 용 증', 34, INK, true, false, 20]], align: 'center', space: 120 }]); next();
    const line = { t: thick, b: true }, sum = table([24, W - 24 - 42, 42], [g(6) + 7]); for (let i = 0; i < 3; i++) sum.box(i, { line, low: 1, top: 1, bottom: 1 }); sum.text(0, label('빌린 금액')); sum.text(1, [{ runs: [[P > 0 && !demo ? M.spell(P) : `일금${' '.repeat(20)}원정`, 11, INK, true]], space: 130 }]); sum.text(2, [{ runs: [[`₩${P > 0 && !demo ? comma(P) : ''}`, 16, INK, true]], align: P > 0 && !demo ? 'right' : 'left', space: 120 }]); next();
    const say = table([W], [g(17)]); say.box(0, { low: 1, top: g(3) }); say.text(0, [{ runs: [[`본인은 아래의 빌려주는 사람에게서 위 금액을 ${blank(s.lend, 20)}에 빌렸고, 다음과 같이 갚겠습니다.`, 13, INK]], space: 165 }]); next();
    const head = (name, sub) => { const t = table([W], [g(12)]); t.box(0, { low: 2, bottom: g(2) }); t.text(0, [{ runs: [[name, 11.5, INK, true], sub && [`  ${sub}`, 10, MUTE]], space: 120 }]); next(); };
    const wide = { rate: 6, due: 20, first: 20, times: 5, late: 6 }, of = k => k === 'first' && !demo && !s.first.trim() && M.firstOf(s) ? M.text(M.firstOf(s)) : wide[k] ? blank(s[k], wide[k]) : demo ? '' : s[k].trim();
    const rows = M.terms(s).filter(([, , k]) => demo || !k || s[k].trim()).map(([name, l]) => [name, l.map(x => typeof x === 'string' ? x : of(x[0])).join('')]); if (p) rows.splice(2, 0, ['갚을 돈', M.money(p) + (M.listed(s, p) ? ', 날짜는 뒤의 표와 같다.' : '')]);
    head('갚는 약속'); const t = table([24, W - 24], rows.map(([k, v]) => v || k !== '그 밖의 약속' ? g(9.4) : g(20))); rows.forEach(([k, v], i) => { const line = edge(i, rows.length); t.box(i * 2, { line, low: 1 }); t.text(i * 2, label(k)); t.box(i * 2 + 1, { line, low: 1, top: g(1.5), bottom: g(1.5) }); if (v) t.text(i * 2 + 1, value(v, 145)); }); next();
    // 두 사람의 표. 한 줄에 하나뿐이면 뒤 칸을 합친다. 합치면 뒤 칸의 번호가 당겨진다
    const people = rows => { const t = table([24, 53, 24, 53], rows.map(() => g(9.4))), pad = { top: g(1.5), bottom: g(1.5) }; rows.forEach((r, i) => { if (r.length < 2) t.merge(i, 1, i, 3); }); let at = 0; rows.forEach((r, i) => r.forEach(([name, o, key]) => { const line = edge(i, rows.length), v = o?.[key]?.trim(); t.box(at, { line, low: 1 }); t.text(at++, label(name)); t.box(at, { line, low: 1, right: 2, ...v ? pad : {} }); if (v) t.text(at, value(v)); at++; })); next(); };
    head('빌려주는 사람', '채권자'); people(M.people(s, s.a, M.PH.a)); head('빌리는 사람', '채무자'); people(M.people(s, s.b, M.PH.b));
    const when = table([W], [g(17)]); when.box(0, { low: 1, top: g(3) }); when.text(0, [{ runs: [[demo ? `${new Date().getFullYear()}년      월      일` : blank(s.date, 20), 12, INK]], align: 'center' }]); keep(); next();
    const name = s.b.name.trim(), by = table([W - 30, 30], [15 * fit]); by.box(0, { low: 1, right: 3 }); by.box(1, { low: 1 }); by.text(0, [{ runs: [['빌리는 사람   ', 10, SUB], [name || '_'.repeat(10), 14.5, INK, !!name, false, name ? 6 : 0]], align: 'right', space: 130 }]);
    if (s.sign) { const p = T.png(s.sign, 30, 14); by.picture(1, s.sign, p.mm, p.px, '서명', (30 - p.mm[0]) / 2); } else by.text(1, [{ runs: [['(인)', 10, MUTE]], align: 'center', space: 130 }]);
    if (!M.listed(s, p)) return done();
    // 갚는 표는 새 쪽에. 합계 줄까지 한 표다
    next(); fresh(); const h = table([W], [16]); h.box(0, { bottom: 3 }); h.text(0, [{ runs: [['갚는 표', 16, INK, true]], space: 130 }, { runs: [[`빌린 금액 ${comma(p.principal)}원${s.free === 'yes' ? ', 이자 없음' : `, 연 ${M.pct(s.rate)}%`}`, 10, SUB]], space: 150 }]); next();
    const list = [['번째', '갚는 날', '원금', '이자', '낼 돈', '남은 원금'], ...p.rows.map((x, i) => [String(i + 1), x.d.join('. '), comma(x.p), comma(x.i), comma(x.p + x.i), comma(x.left)]), ['', '합계', comma(p.principal), comma(p.interest), comma(p.total), '']], x = table([12, 32, 28, 24, 28, 30], list.map(() => 6.6), true);
    list.forEach((r, i) => r.forEach((v, c) => { const k = i * 6 + c, hard = i < 1 || i > list.length - 2; x.box(k, { low: 1, top: .6, bottom: .6, line: { t: i === 0 ? false : i === 1 || i === list.length - 1 ? { c: INK, w: 1 } : true, b: i === 0 || i >= list.length - 2 ? { c: INK, w: 1 } : true } }); if (v) x.text(k, [{ runs: [[v, i ? 10 : 9.5, i ? INK : MUTE, hard && i > 0]], align: c < 2 ? 'left' : 'right', space: 130 }]); }));
    next(); const n = table([W], [10]); n.box(0, { top: 3 }); n.text(0, [{ runs: [[s.free === 'yes' ? '원 아래는 버리고, 남은 돈은 마지막에 더했다.' : M.NOTE, 9.5, MUTE]], space: 150 }]); return done();
  };
})(globalThis);
