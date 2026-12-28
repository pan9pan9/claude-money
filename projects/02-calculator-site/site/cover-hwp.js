// 자기소개서를 한글파일과 워드로. 글은 표에 넣지 않고 본문 문단으로 둔다(쪽을 넘어가도 이어지고, 고치기 쉽다). K는 sheet-hwp.js나 sheet-docx.js
(root => {
  const INK = '#151a23', MUTE = '#667080', W = 170, C = root.Cover;
  root.CoverHwp = (e, s, demo, K = root.SheetHwp) => {
    const [air, fit] = C.FITS[s.fit], tone = C.TONES[s.tone][1], { table, next, flow, keep, done } = K.open(e, { font: '함초롬돋움', edge: [18, 20, 16, 20], fit });
    const top = table([W], [16]); top.box(0); top.text(0, [{ runs: [['자기소개서', 25, INK, true]], space: 110 }]);
    const head = C.HEAD.filter(([, k]) => demo || s[k].trim()), rows = Math.ceil(head.length / 2);
    if (rows) { next(); const t = table([20, W / 2 - 20, 20, W / 2 - 20], Array(rows).fill(6.6)); for (let i = 0; i < rows * 4; i += 2) { const h = head[i / 2]; t.box(i, { low: 1 }); t.box(i + 1, { low: 1 }); if (h) { t.text(i, [{ runs: [[h[0], 10, MUTE]], space: 130 }]); if (s[h[1]].trim()) t.text(i + 1, [{ runs: [[s[h[1]].trim(), 10.5, INK]], space: 130 }]); } } }
    const list = demo ? C.blank().qs : C.kept(s), space = () => flow([{ runs: [[' ', 5, INK]], space: Math.round(100 + 300 * air) }]);
    list.forEach(x => {
      next(); space(); next(); const body = !demo && x.t.trim(), t = table([W], body ? [6] : [6, demo ? 37 : 30]); t.box(0, { line: { t: true }, top: 4 * air, bottom: 1.6 * air }); if (x.q.trim()) t.text(0, [{ runs: [[x.q.trim(), 12, tone, true]], space: 145 }]);
      if (!body) { t.box(1); return; } keep(); next(); flow(body.split('\n').map((l, i) => ({ runs: [[l || ' ', 10.5, INK]], space: 175, before: i ? 0 : 1.6 * air })));
    }); return done();
  };
})(globalThis);
