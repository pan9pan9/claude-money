// 사직서의 단추와 도움말. 쓰는 동작과 저장은 sheet.js, 서명과 고르는 단추는 letter.js, 종이는 resign.js, 한글파일은 resign-hwp.js
(root => {
  const R = root.Resign, L = root.Letter, { el, ro } = root.Sheet, $ = id => document.getElementById(id);
  const help = ui => { $('help').replaceChildren(...R.help(ui.s).map(t => el('p', '', t))); };
  root.SheetUI = root.Sheet.app({
    key: 'toolpang-resign', blank: R.blank, read: R.read, any: R.any, sheet: R.sheet, blocks: R.blocks, fits: R.FITS, hwp: root.ResignHwp, hello: '문장에서 색이 있는 곳을 누르면 사유와 날짜를 고를 수 있어요.',
    title: (s, none) => none ? '사직서 양식' : s.name.trim() ? s.name.trim() + ' 사직서' : '사직서',
    on: (ui, f) => { if (!f || f.k === 'why') ui.page.querySelector('.rs-ro').textContent = ro(ui.s.why || '사유'); if (!f || f.k === 'why' || f.k === 'leave') help(ui); },
    act: ui => ({ known: L.known, ...L.signing(ui) }),
    side: function side(ui) {
      const { s } = ui, pick = L.pick(ui, side);
      pick('faces', [['serif', '명조'], ['sans', '고딕']], k => s.face === k, k => { s.face = k; }); pick('parts', [['box', '결재란'], ['birth', '생년월일']], k => s.on.includes(k), k => { s.on = L.flip(s.on, k); });
    },
  });
})(globalThis);
