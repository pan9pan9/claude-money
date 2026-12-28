// 이력서를 한글파일과 워드로. 항목마다 표 하나이고 줄 사이 선만 둔다. 어느 쪽이든 그대로 고칠 수 있다. K0는 sheet-hwp.js나 sheet-docx.js
(root => {
  const R = typeof module !== 'undefined' ? require('./resume.js') : root.Resume, H = typeof module !== 'undefined' ? require('./sheet-hwp.js') : root.SheetHwp, INK = '#151a23', SUB = '#4d5563', MUTE = '#667080', FAINT = H.FAINT;
  // demo면 빈칸 자리에 예시를 옅은 글씨로 넣는다. 한글에서 지우고 쓰는 양식이 된다
  function hwp(e, s, demo, K0 = H) {
    const tone = R.TONES[s.tone][1], [air, fit] = R.FITS[s.fit], W = 170, { table, next, done } = K0.open(e, { font: '함초롬돋움', edge: [18, 20, 16, 20], fit });
    const pick = (v, ph) => (v || '').trim() ? [v.trim(), false] : demo && ph ? [ph, true] : null;
    // 맨 위: 이름과 연락처, 오른쪽에 사진
    const name = pick(s.name, '김하늘'), role = pick(s.role, '콘텐츠 마케터'), tel = [['생년월일', pick(s.birth, '1998.03.04')], ['연락처', pick(s.phone, '010-1234-5678')], ['이메일', pick(s.mail, 'haneul@email.com')], ['주소', pick(s.addr, '서울시 마포구')]].filter(x => x[1]), lead = pick(s.lead, '작은 브랜드의 이야기를 글로 전해 온 4년 차 마케터입니다. 독자가 끝까지 읽는 글을 쓰고, 숫자로 확인하며 고칩니다.');
    // 이름, 하는 일, 연락처 두 줄. 사진은 오른쪽 칸 하나로 합친다. 합친 칸은 왼쪽 위 칸만 남아서 번호가 당겨진다
    const pic = s.pic || demo, lines = Math.ceil(tel.length / 2), K = 17, cols = pic ? [K, 47, K, W - 36 - K * 2 - 47, 36] : [K, 47, K, W - K * 2 - 47], n = cols.length, tall = pic ? 40 : 34, foot = 6.2 * lines, high = [14, Math.max(8, tall - 14 - foot), ...Array(lines).fill(6.2)], top = table(cols, high), { merge } = top;
    if (pic && high.length > 1) merge(0, 4, high.length - 1, 4); merge(0, 0, 0, 3); merge(1, 0, 1, 3); const extra = pic ? 1 : 0; void n;
    top.box(0); if (name) top.text(0, [{ runs: [[name[0], 27, INK, true, name[1]]], space: 110 }]); top.box(1 + extra); if (role) top.text(1 + extra, [{ runs: [[role[0], 12.5, tone, true, role[1]]], space: 130 }]);
    for (let i = 0; i < lines * 2; i++) { const c = 2 + extra + i * 2, t = tel[i]; top.box(c); top.box(c + 1); if (t) { top.text(c, [{ runs: [[t[0], 10, MUTE]], space: 130 }]); top.text(c + 1, [{ runs: [[t[1][0], 10, INK, false, t[1][1]]], space: 130 }]); } }
    if (pic) { top.box(1); if (s.pic) top.picture(1, s.pic, [30, 40], [600, 800], '사진', 6); else top.text(1, [{ runs: [['사진 3×4cm', 9, FAINT, false, true]], align: 'right' }]); }
    if (lead) { next(); const t = table([W], [8]); t.box(0, { top: 7 * air, bottom: 9 * air }); t.text(0, lead[0].split('\n').map(x => ({ runs: [[x || ' ', 11, INK, false, lead[1]]], space: 170 }))); }
    for (const p of R.PARTS) {
      if (!s.on.includes(p.id)) continue;
      if (p.kind === 'text') { const v = pick(s[p.id], p.ph); if (!v) continue; next(); const t = table([W], [6, 6]); t.box(0, { line: { t: true }, top: 4 * air }); t.text(0, [{ runs: [[p.name, 12, tone, true]] }]); t.box(1, { top: 1.5 * air, bottom: 10 * air }); t.text(1, v[0].split('\n').map(x => ({ runs: [[x || ' ', 10.5, INK, false, v[1]]], space: 170 }))); continue; }
      const list = demo ? s[p.id] : s[p.id].filter(R.full); if (!list.length) continue; next(); const t = table([39, W - 39], Array(list.length + 1).fill(6)), sum = p.id === 'career' && list.filter(x => R.months(x.from, x.to)).length > 1 ? R.long(R.total(list)) : '';
      t.merge(0, 0, 0, 1); t.box(0, { line: { t: true }, top: 4 * air }); t.text(0, [{ runs: [[p.name, 12, tone, true], sum && ['   총 ' + sum, 9, MUTE]] }]);
      list.forEach((x, i) => {
        const ph = p.ph[Math.min(i, p.ph.length - 1)], from = pick(x.from, ph[0]), to = p.kind === 'short' ? null : pick(x.to, ph[1]), A = pick(x.a, ph[2]), B = pick(x.b, ph[3]), C = p.c && pick(x.c, ph[5]), last = i === list.length - 1, n = p.id === 'career' ? R.long(R.months(x.from, x.to)) : '', c = 1 + i * 2, does = p.kind === 'long' ? (x.does.some(d => d.trim()) ? x.does.filter(d => d.trim()).map(d => [d.trim(), false]) : demo ? ph[4].map(d => [d, true]) : []) : [], gap = { top: (i ? p.kind === 'short' ? 1.2 : 3.6 : 4.4) * air, bottom: (last ? 10 : p.kind === 'short' ? 1.2 : 3) * air };
        t.box(c, gap); t.box(c + 1, gap); t.text(c, [(from || to) && { runs: [from && [from[0], 10, SUB, false, from[1]], from && to && [' – ', 10, MUTE], to && [to[0], 10, SUB, false, to[1]]] }, n && { runs: [[n, 9, MUTE]], space: 140 }]);
        t.text(c + 1, [(A || B || C) && { runs: [A && [A[0], p.kind === 'long' ? 12 : 10.5, INK, true, A[1]], B && [(A ? '   ' : '') + B[0], 10.5, SUB, false, B[1]], C && [(A || B ? '   ' : '') + C[0], 10.5, SUB, false, C[1]]] }, ...does.map((d, k) => ({ runs: [['·\t', 10.5, MUTE], [d[0], 10.5, INK, false, d[1]]], before: k ? .4 : .9, indent: 3.6 }))]);
      });
    }
    return done();
  }
  if (typeof module !== 'undefined') module.exports = hwp; else root.ResumeHwp = hwp;
})(globalThis);
