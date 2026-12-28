// 자기소개서의 단추와 고를 것. 쓰는 동작과 저장은 sheet.js, 종이는 cover.js, 한글파일과 워드는 cover-hwp.js
(root => {
  const C = root.Cover, L = root.Letter, { button } = root.Sheet, $ = id => document.getElementById(id);
  const at = (ui, i, k) => ui.all().find(e => e._f.o === ui.s.qs[i] && e._f.k === k);
  function side(ui) {
    L.pick(ui, side)('by', [['all', '공백 포함'], ['bare', '공백 제외']], k => ui.s.by === k, k => { ui.s.by = k; });
    $('tones').replaceChildren(...C.TONES.map(([name, c], i) => { const b = button('', '', () => { ui.s.tone = i; ui.draw(); side(ui); ui.store(); }, name); b.style.setProperty('--c', c); b.title = name; b.setAttribute('aria-pressed', ui.s.tone === i); return b; }));
  }
  root.SheetUI = root.Sheet.app({
    key: 'toolpang-cover', long: true, blank: C.blank, read: C.read, any: C.any, sheet: C.sheet, blocks: C.blocks, fits: C.FITS, hwp: root.CoverHwp, side, hello: '문항을 눌러 바꾸고, 그 아래에 바로 쓰세요.',
    start: s => { const { name, phone } = L.known(); return name || phone ? { ...s, name: name || '', phone: phone || '' } : null; },
    title: (s, none) => none ? '자기소개서 양식' : [s.name.trim(), '자기소개서', s.co.trim()].filter(Boolean).join(' '),
    on: (ui, f) => { if (f?.k === 'q') C.heard(ui.page, f.o); C.tell(ui.page, ui.s); },
    act: ui => ({
      more: () => { ui.s.qs.push(C.item()); ui.draw(); ui.put(at(ui, ui.s.qs.length - 1, 'q')); ui.store(); },
      move: (i, d) => { const l = ui.s.qs; [l[i], l[i + d]] = [l[i + d], l[i]]; ui.draw(); at(ui, i + d, 't').focus(); ui.store(); },
      drop: i => { const was = JSON.stringify(ui.s), l = ui.s.qs; l.splice(i, 1); if (!l.length) l.push(C.item()); ui.draw(); ui.store(); ui.back('문항 하나를 지웠어요', was); },
      copy: async x => { try { await navigator.clipboard.writeText(x.t.trim()); ui.note('글을 복사했어요. 지원 사이트 칸에 붙여 넣으세요'); } catch (e) { ui.note('복사하지 못했어요. 글을 직접 골라 복사해 주세요'); } },
    }),
  });
})(globalThis);
