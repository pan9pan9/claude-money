// 차용증의 단추와 도움말. 쓰는 동작과 저장은 sheet.js, 종이는 iou.js, 한글파일과 워드는 iou-hwp.js
(root => {
  const M = root.Iou, L = root.Letter, { el } = root.Sheet, $ = id => document.getElementById(id); let told = null;
  const help = ui => $('help').replaceChildren(...M.help(ui.s).map(([cls, t]) => el('p', cls && 'is-' + cls, t)));
  function side(ui) {
    const { s } = ui, pick = L.pick(ui, side); for (const k of Object.keys(M.PICK)) pick(k, M.PICK[k], v => s[k] === v, v => { s[k] = v; });
    $('pay').parentNode.hidden = s.way !== 'once' || s.free === 'yes'; $('even').parentNode.hidden = s.way !== 'split' || s.free === 'yes'; pick('faces', [['serif', '명조'], ['sans', '고딕']], k => s.face === k, k => { s.face = k; });
    pick('parts', [['plan', '갚는 표'], ['late', '늦게 갚으면'], ['bank', '받는 계좌'], ['more', '그 밖의 약속'], ['rrn', '주민번호 칸', '주민등록번호 칸']], k => s.on.includes(k), k => { s.on = L.flip(s.on, k); }); help(ui);
  }
  root.SheetUI = root.Sheet.app({
    key: 'toolpang-iou', blank: M.blank, read: M.read, any: M.any, sheet: M.sheet, blocks: M.blocks, fits: M.FITS, hwp: root.IouHwp, side, hello: '금액과 갚는 날을 쓰면 갚을 돈을 셈해 드려요.',
    title: (s, none) => { const n = s.b.name.trim(); return none ? '차용증 양식' : n ? n + ' 차용증' : '차용증'; }, on: (ui, f) => { if (f) M.tell(ui.page, ui.s, 'edit'); help(ui); const r = M.pct(ui.s.rate); if (f?.k === 'rate' && r > M.CAP && r !== told) ui.note(`이자는 연 ${M.CAP}%까지만 받을 수 있어요`); told = r; },
    act: ui => ({ ...L.signing(ui), known: L.known, me: o => { const k = L.known(); for (const x of ['name', 'birth', 'addr', 'phone']) if (k[x]?.trim() && !ui.s[o][x].trim()) ui.s[o][x] = x === 'birth' ? root.Sheet.day(k[x]) : k[x]; ui.draw(); help(ui); ui.store(); } }),
  });
})(globalThis);
