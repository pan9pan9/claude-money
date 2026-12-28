// 사직서의 단추와 도움말. 쓰는 동작과 저장은 sheet.js, 종이는 resign.js, 한글파일은 resign-hwp.js
(root => {
  const R = root.Resign, { button, el, ro } = root.Sheet, $ = id => document.getElementById(id); let signer;
  // 이 기기에 쓴 이력서가 있으면 이름과 지금 다니는 회사를 추천한다. 저절로 넣지는 않는다
  const known = () => { try { const s = JSON.parse(localStorage.getItem('toolpang-resume')), now = s.career?.find(x => /^(현재|재직)/.test(x.to)); return { name: s.name, birth: s.birth, co: now?.a }; } catch (e) { return {}; } };
  const help = ui => { $('help').replaceChildren(...R.help(ui.s).map(t => el('p', '', t))); };
  // 나눠 받는 나눔명조는 빈칸이 글자만큼 넓다(본래 0.3배). 받은 글꼴을 재서 넘치는 만큼 줄인다
  const space = async () => { const x = document.createElement('canvas').getContext('2d'); await Promise.all([400, 700].map(w => document.fonts.load(`${w} 100px "Nanum Myeongjo"`, '가 1'))); x.font = '400 100px "Nanum Myeongjo", serif'; const w = x.measureText(' ').width; if (w > 40) document.documentElement.style.setProperty('--gap-word', `${(32 - w) / 100}em`); };
  space().catch(() => {});
  root.SheetUI = root.Sheet.app({
    key: 'toolpang-resign', blank: R.blank, read: R.read, any: R.any, sheet: R.sheet, blocks: () => [], hwp: root.ResignHwp, hello: '문장에서 색이 있는 곳을 누르면 사유와 날짜를 고를 수 있어요.',
    title: (s, none) => none ? '사직서 양식' : s.name.trim() ? s.name.trim() + ' 사직서' : '사직서',
    on: (ui, f) => { if (!f || f.k === 'why') ui.page.querySelector('.rs-ro').textContent = ro(ui.s.why || '사유'); if (!f || f.k === 'why' || f.k === 'leave') help(ui); },
    act: ui => ({ known, sign: () => { signer ||= root.Sign.mount(c => { const k = Math.min(1, 720 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); ui.s.sign = o.toDataURL('image/png'); ui.draw(); ui.store(); }); signer.open(); }, unsign: () => { const was = JSON.stringify(ui.s); ui.s.sign = ''; ui.draw(); ui.store(); ui.back('서명을 지웠어요', was); } }),
    side: function side(ui) {
      const { s } = ui, pick = (id, list, on, go) => $(id).replaceChildren(...list.map(([k, name]) => { const b = button('', name, () => { go(k); ui.draw(); side(ui); ui.store(); }); b.setAttribute('aria-pressed', on(k)); return b; }));
      pick('faces', [['serif', '명조'], ['sans', '고딕']], k => s.face === k, k => { s.face = k; }); pick('parts', [['box', '결재란'], ['birth', '생년월일']], k => s.on.includes(k), k => { s.on = s.on.includes(k) ? s.on.filter(x => x !== k) : [...s.on, k]; });
    },
  });
})(globalThis);
