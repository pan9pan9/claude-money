// 이력서를 한글파일과 워드로. 항목마다 표 하나이고 줄 사이 선만 둔다. 어느 쪽이든 그대로 고칠 수 있다. K0는 sheet-hwp.js나 sheet-docx.js
(root => {
  const R = typeof module !== 'undefined' ? require('./resume.js') : root.Resume, H = typeof module !== 'undefined' ? require('./sheet-hwp.js') : root.SheetHwp, INK = '#151a23', SUB = '#4d5563', MUTE = '#667080';
  // 아무것도 안 썼을 때의 빈 양식. 칸 이름만 있고 예시는 없다. 줄마다 칸이 나뉘어 있어 한글이나 워드에서 바로 채운다
  function form(s, tone, air, { table, next, done }) {
    const K = 18, V = 47, top = table([K, V, K, V, 10, 30], [16, 8, 8, 8]), box = { t: true, b: true, l: true, r: true }, title = [{ runs: [['이력서', 27, INK, true]], space: 110 }];
    top.merge(0, 5, 3, 5); top.merge(0, 0, 0, 4); top.box(0); top.text(0, title); top.box(1, { line: box, low: 1 }); top.text(1, [{ runs: [['사진 3×4cm', 9, MUTE]], align: 'center' }]);
    R.HEAD.forEach((k, i) => { const c = 2 + (i >> 1) * 5 + i % 2 * 2; top.box(c, { low: 1 }); top.box(c + 1, { low: 1 }); top.text(c, [{ runs: [[k, 10, MUTE]], space: 130 }]); if (i % 2) top.box(c + 2, { line: { r: true } }); }); // 옆 칸의 선이 없으면 한글이 사진 칸의 왼쪽 선을 지운다
    // 위 표와 첫 항목 사이
    next(); table([170], [8]).box(0);
    for (const p of R.PARTS) {
      if (!s.on.includes(p.id)) continue; const [cols, rows] = R.FORM[p.id], n = Math.max(1, cols.length), foot = 8 * air; next();
      const t = table(cols.length ? cols.map(c => c[1]) : [170], cols.length ? [10, 6, ...Array(rows - 1).fill(R.ROW), R.ROW + foot] : [10, rows * R.ROW + foot]); if (n > 1) t.merge(0, 0, 0, n - 1);
      t.box(0, { line: { t: true }, top: 4 * air }); t.text(0, [{ runs: [[p.name, 12, tone, true]] }]); if (!cols.length) { t.box(1, { top: 1.5 * air, bottom: foot }); continue; }
      cols.forEach(([k], i) => { t.box(1 + i, { low: 1 }); t.text(1 + i, [{ runs: [[k, 9, MUTE]], space: 130 }]); for (let r = 0; r < rows; r++) t.box(1 + n * (r + 1) + i, { line: { t: true }, low: 1, bottom: r === rows - 1 ? foot : 0 }); });
    }
    return done();
  }
  function hwp(e, s, demo, K0 = H) {
    const tone = R.TONES[s.tone][1], [air, fit] = R.FITS[s.fit], W = 170, kit = K0.open(e, { font: '함초롬돋움', edge: [18, 20, 16, 20], fit }), { table, next, done } = kit; if (demo) return form(s, tone, air, kit);
    const pick = v => (v || '').trim() || null;
    // 맨 위: 이름과 연락처, 오른쪽에 사진
    const name = pick(s.name), role = pick(s.role), tel = [['생년월일', pick(s.birth)], ['연락처', pick(s.phone)], ['이메일', pick(s.mail)], ['주소', pick(s.addr)]].filter(x => x[1]), lead = pick(s.lead);
    // 이름, 하는 일, 연락처 두 줄. 사진은 오른쪽 칸 하나로 합친다. 합친 칸은 왼쪽 위 칸만 남아서 번호가 당겨진다
    const pic = s.pic, lines = Math.ceil(tel.length / 2), K = 17, cols = pic ? [K, 47, K, W - 36 - K * 2 - 47, 36] : [K, 47, K, W - K * 2 - 47], n = cols.length, tall = pic ? 40 : 34, foot = 6.2 * lines, high = [14, Math.max(8, tall - 14 - foot), ...Array(lines).fill(6.2)], top = table(cols, high), { merge } = top;
    if (pic && high.length > 1) merge(0, 4, high.length - 1, 4); merge(0, 0, 0, 3); merge(1, 0, 1, 3); const extra = pic ? 1 : 0; void n;
    top.box(0); if (name) top.text(0, [{ runs: [[name, 27, INK, true]], space: 110 }]); top.box(1 + extra); if (role) top.text(1 + extra, [{ runs: [[role, 12.5, tone, true]], space: 130 }]);
    for (let i = 0; i < lines * 2; i++) { const c = 2 + extra + i * 2, t = tel[i]; top.box(c); top.box(c + 1); if (t) { top.text(c, [{ runs: [[t[0], 10, MUTE]], space: 130 }]); top.text(c + 1, [{ runs: [[t[1], 10, INK]], space: 130 }]); } }
    if (pic) { top.box(1); top.picture(1, s.pic, [30, 40], [600, 800], '사진', 6); }
    if (lead) { next(); const t = table([W], [8]); t.box(0, { top: 7 * air, bottom: 9 * air }); t.text(0, lead.split('\n').map(x => ({ runs: [[x || ' ', 11, INK]], space: 170 }))); }
    for (const p of R.PARTS) {
      if (!s.on.includes(p.id)) continue;
      if (p.kind === 'text') { const v = pick(s[p.id]); if (!v) continue; next(); const t = table([W], [6, 6]); t.box(0, { line: { t: true }, top: 4 * air }); t.text(0, [{ runs: [[p.name, 12, tone, true]] }]); t.box(1, { top: 1.5 * air, bottom: 10 * air }); t.text(1, v.split('\n').map(x => ({ runs: [[x || ' ', 10.5, INK]], space: 170 }))); continue; }
      const list = s[p.id].filter(R.full); if (!list.length) continue; next(); const t = table([39, W - 39], Array(list.length + 1).fill(6)), sum = p.id === 'career' && list.filter(x => R.months(x.from, x.to)).length > 1 ? R.long(R.total(list)) : '';
      t.merge(0, 0, 0, 1); t.box(0, { line: { t: true }, top: 4 * air }); t.text(0, [{ runs: [[p.name, 12, tone, true], sum && ['   총 ' + sum, 9, MUTE]] }]);
      list.forEach((x, i) => {
        const from = pick(x.from), to = p.kind === 'short' ? null : pick(x.to), A = pick(x.a), B = pick(x.b), C = p.c && pick(x.c), last = i === list.length - 1, n = p.id === 'career' ? R.long(R.months(x.from, x.to)) : '', c = 1 + i * 2, does = p.kind === 'long' ? x.does.map(d => d.trim()).filter(Boolean) : [], gap = { top: (i ? p.kind === 'short' ? 1.2 : 3.6 : 4.4) * air, bottom: (last ? 10 : p.kind === 'short' ? 1.2 : 3) * air };
        t.box(c, gap); t.box(c + 1, gap); t.text(c, [(from || to) && { runs: [from && [from, 10, SUB], from && to && [' – ', 10, MUTE], to && [to, 10, SUB]] }, n && { runs: [[n, 9, MUTE]], space: 140 }]);
        t.text(c + 1, [(A || B || C) && { runs: [A && [A, p.kind === 'long' ? 12 : 10.5, INK, true], B && [(A ? '   ' : '') + B, 10.5, SUB], C && [(A || B ? '   ' : '') + C, 10.5, SUB]] }, ...does.map((d, k) => ({ runs: [['·\t', 10.5, MUTE], [d, 10.5, INK]], before: k ? .4 : .9, indent: 3.6 }))]);
      });
    }
    return done();
  }
  if (typeof module !== 'undefined') module.exports = hwp; else root.ResumeHwp = hwp;
})(globalThis);
