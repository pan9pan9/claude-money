// 위임장의 단추와 도움말. 쓰는 동작과 저장은 sheet.js, 종이는 mandate.js, 한글파일과 워드는 mandate-hwp.js
(root => {
  const M = root.Mandate, L = root.Letter, { el } = root.Sheet, $ = id => document.getElementById(id);
  const link = ([name, url]) => { const a = el('a', '', name); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const help = ui => $('help').replaceChildren(...M.help(ui.s).map(t => typeof t === 'string' ? el('p', '', t) : el('p', 'md-links', ...t.links.map(link))));
  const choose = (ui, id) => { const was = JSON.stringify(ui.s), lost = M.choose(ui.s, id); ui.draw(); side(ui); ui.store(); if (lost) ui.back('위임하는 일을 바꿨어요', was); return id; };
  function side(ui) {
    const { s } = ui, pick = L.pick(ui, side); $('kinds').replaceChildren(...M.KINDS.map(k => { const b = root.Sheet.button('', k.name, () => choose(ui, k.id)); b.setAttribute('aria-pressed', s.kind === k.id); return b; })); help(ui);
    pick('who', [['me', '개인'], ['firm', '회사']], k => s.who === k, k => { s.who = k; }); pick('faces', [['serif', '명조'], ['sans', '고딕']], k => s.face === k, k => { s.face = k; });
    pick('parts', [['term', '위임 기간'], ['to', '내는 곳'], ['rrn', '주민번호 칸', '주민등록번호 칸']], k => s.on.includes(k), k => { s.on = L.flip(s.on, k); });
  }
  root.SheetUI = root.Sheet.app({
    key: 'toolpang-mandate', blank: M.blank, read: M.read, any: M.any, sheet: M.sheet, blocks: M.blocks, fits: M.FITS, hwp: root.MandateHwp, side, hello: '맡길 일을 고르고, 종이 위 글자를 눌러 바로 쓰세요.',
    title: (s, none) => { const n = (s.who === 'firm' ? s.b.co : s.b.name).trim(); return none ? '위임장 양식' : n ? n + ' 위임장' : '위임장'; }, on: ui => help(ui),
    act: ui => ({ ...L.signing(ui), known: L.known, kind: id => { if (choose(ui, id) === 'office') ui.note('정해진 서식이 따로 있어요. 도움말을 봐 주세요'); }, more: () => { if (ui.s.does.at(-1).trim()) ui.s.does.push(''); ui.draw(); ui.put(ui.all().find(e => e._f.x === ui.s && e._f.n === ui.s.does.length - 1)); ui.store(); } }),
  });
})(globalThis);
