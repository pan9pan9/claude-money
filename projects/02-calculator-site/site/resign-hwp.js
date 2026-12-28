// 사직서를 한글파일과 워드로. 글꼴은 함초롬바탕(고딕을 고르면 함초롬돋움), 워드에서는 바탕과 맑은 고딕. K는 sheet-hwp.js나 sheet-docx.js
(root => {
  const H = root.SheetHwp, { ro } = root.Sheet, INK = '#151a23', SUB = '#4d5563', MUTE = '#667080';
  // 글이 길어 두 쪽이 되면 받는 사람 위의 빈 곳을 줄여 다시 만든다. 그래도 넘치면 두 쪽으로 둔다
  root.ResignHwp = (e, s, demo, K = H) => { if (K !== H) return make(e, s, demo, spill(s), K); for (let cut = 0; cut <= 48; cut += 8) { make(e, s, demo, cut); if (e.pageCount() < 2) return e; } return make(e, s, demo, 0); };
  // 워드는 쪽수를 셀 수 없어서 글 길이로 어림한다. 한 줄에 28자, 한 줄이 11mm. 넘치는 만큼 아래 빈 곳을 줄이고 6mm는 여유로 둔다
  const wide = t => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : .55), 0), spill = s => { const n = Math.ceil(wide(`본인은 ${s.why}로 ${s.leave}자로 사직하고자 이 사직서를 제출합니다.`) / 28) + (s.more.trim() ? s.more.trim().split('\n').reduce((a, x) => a + Math.max(1, Math.ceil(wide(x) / 28)), 0) : 0); return 6 + Math.max(0, 30 + n * 11 - 66); };
  // demo면 손으로 적을 빈 양식
  const make = (e, s, demo, cut, K = H) => {
    const W = 154, { table, next, done } = K.open(e, { font: s.face === 'sans' ? '함초롬돋움' : '함초롬바탕', edge: [s.on.includes('box') ? 16 : 26, 28, 24, 28] }), v = (x, n) => x.trim() || (demo ? '' : ' '.repeat(n || 1)), blank = (x, n) => x.trim() || '_'.repeat(n), box = { c: SUB };
    if (s.on.includes('box')) { const t = table([W - 57, 19, 19, 19], [6.6, 17.4]); t.box(0); t.box(4); for (let i = 1; i < 4; i++) { const line = { t: box, b: box, l: box, r: box }; t.box(i, { line, low: 1 }); t.text(i, [{ runs: [[s.boxes[i - 1] || ' ', 10, SUB]], align: 'center', space: 100 }]); t.box(i + 4, { line }); } next(); }
    const top = table([W], [s.on.includes('box') ? 38 : 50]); top.box(0, { top: s.on.includes('box') ? 6 : 18 }); top.text(0, [{ runs: [['사 직 서', 34, INK, true, false, 20]], align: 'center', space: 120 }]); next();
    const cell = [['소속', s.dept], ['직위', s.pos], ['성명', s.name], ['입사일', s.join]]; if (s.on.includes('birth')) cell.push(['생년월일', s.birth], ['', '']); const n = cell.length / 2, t = table([21, 56, 21, 56], Array(n).fill(11.5)), thick = { c: INK, w: 6 };
    cell.forEach(([k, x], i) => { const r = i >> 1, line = { t: r ? true : thick, b: r === n - 1 ? thick : true }; t.box(i * 2, { line, low: 1 }); t.box(i * 2 + 1, { line, low: 1 }); if (k) t.text(i * 2, [{ runs: [[k, 10, SUB]], space: 130 }]); if (x.trim()) t.text(i * 2 + 1, [{ runs: [[x.trim(), 12, INK]], space: 130 }]); }); next();
    const say = table([W], [demo ? 62 : 66]); say.box(0, { top: 18, bottom: 8 }); say.text(0, [{ runs: [[`본인은 ${blank(s.why, 20)}${ro(s.why || '사유')} ${blank(s.leave, 22)}자로 사직하고자 이 사직서를 제출합니다.`, 14.5, INK]], space: 210 }, ...s.more.trim() ? s.more.trim().split('\n').map((x, i) => ({ runs: [[x || ' ', 14.5, INK]], space: 210, before: i ? 0 : 4 })) : []]); next();
    const when = table([W], [20]); when.box(0, { low: 1 }); when.text(0, [{ runs: [[demo ? `${new Date().getFullYear()}년      월      일` : v(s.date), 12, INK]], align: 'center' }]); next();
    const wide = s.name.trim().length > 4 ? 46 : 32, by = table([W - 50 - wide, 20, wide, 30], [16]); for (let i = 0; i < 4; i++) by.box(i, { low: 1 }); by.text(1, [{ runs: [['제출인', 10, SUB]], align: 'right', space: 130 }]); by.text(2, [{ runs: [[s.name.trim() || '________', 14.5, INK, !!s.name.trim(), false, s.name.trim() ? 6 : 0]], align: 'center', space: 130 }]);
    if (s.sign) { const m = /^data:image\/png;base64,/.test(s.sign) && size(s.sign), k = Math.min(30 / m[0], 15 / m[1]); by.picture(3, s.sign, [m[0] * k, m[1] * k], m, '서명', (30 - m[0] * k) / 2); } else by.text(3, [{ runs: [['(인)', 10, MUTE]], align: 'center', space: 130 }]); next();
    const rest = (s.on.includes('box') ? 257 - 24 - 38 : 247 - 50) - n * 11.5 - (demo ? 62 : 66) - 20 - 16, to = table([W], [Math.max(14, Math.min(64, rest - 8) - cut)]); to.box(0, { low: 2 }); to.text(0, [{ runs: [[`${blank(s.co, 16)} ${s.to.trim() || '대표이사 귀하'}`, 17, INK, true]], align: 'center', space: 140 }]); return done();
  };
  // PNG 머리에서 가로와 세로를 읽는다
  function size(url) { const b = atob(url.split(',')[1].slice(0, 44)), n = i => [0, 1, 2, 3].reduce((s, k) => s * 256 + b.charCodeAt(i + k), 0); return [n(16), n(20)]; }
})(globalThis);
