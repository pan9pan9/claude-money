// 견적서의 단추와 고를 것. 쓰는 동작과 저장은 sheet.js, 종이는 quote.js, 한글파일과 워드는 quote-hwp.js, 엑셀은 quote-xlsx.js
(root => {
  const Q = root.Quote, L = root.Letter, $ = id => document.getElementById(id), at = (ui, i, k) => ui.all().find(e => e._f.o === ui.s.items[i] && e._f.k === k);
  const clear = ui => { $('clear').querySelector('[data-t]').textContent = Q.any(ui.s) && Q.mine(ui.s) ? Q.again(ui.s) ? '새 견적서 쓰기' : '공급자 정보까지 지우기' : '모두 지우고 새로 쓰기'; };
  const side = ui => { L.pick(ui, side)('vat', Q.VAT, k => ui.s.vat === k, k => { ui.s.vat = k; }); clear(ui); };
  const ui = root.SheetUI = root.Sheet.app({
    key: 'toolpang-quote', blank: Q.blank, read: Q.read, any: Q.any, sheet: Q.sheet, blocks: Q.blocks, fits: Q.FITS, hwp: root.QuoteHwp, xlsx: root.quoteXlsx, clear: Q.again, side, hello: '수량과 단가를 쓰면 합계가 저절로 나와요.',
    start: s => { const { name, phone } = L.known(); return name || phone ? { ...s, from: { ...s.from, ceo: name || '', phone: phone || '' } } : null; },
    title: (s, none) => none ? '견적서 양식' : [s.to.trim(), '견적서', s.title.trim()].filter(Boolean).join(' '),
    on: ui => { Q.tell(ui.page, ui.s); clear(ui); },
    act: ui => ({
      ...L.signing(ui, '도장'), known: () => { const k = L.known(); return { ceo: k.name, phone: k.phone, addr: k.addr }; },
      more: () => { ui.s.items.push(Q.item()); ui.draw(); ui.put(at(ui, ui.s.items.length - 1, 'name')); ui.store(); },
      // 단가에서 엔터: 다음 줄로. 마지막 줄이면 한 줄 늘린다
      next: i => { if (!ui.s.items[i + 1]) { ui.s.items.push(Q.item()); ui.draw(); ui.store(); } ui.put(at(ui, i + 1, 'name')); },
      move: (i, d) => { const l = ui.s.items; [l[i], l[i + d]] = [l[i + d], l[i]]; ui.draw(); at(ui, i + d, 'name').focus({ preventScroll: true }); ui.store(); },
      drop: i => { const was = JSON.stringify(ui.s), l = ui.s.items, had = Q.full(l[i]); l.splice(i, 1); if (!l.length) l.push(Q.item()); ui.draw(); ui.store(); if (had) ui.back('품목 하나를 지웠어요', was); },
    }),
  });
  // 엑셀에서 여러 칸을 복사해 붙이면 품목 줄로 나눈다
  $('sheet').addEventListener('paste', e => { const f = e.target.closest?.('.cv-f')?._f, i = f ? ui.s.items.indexOf(f.o) : -1, rows = i < 0 ? null : Q.pasted(e.clipboardData.getData('text/plain')); if (!rows?.length) return; e.preventDefault(); e.stopPropagation(); const was = JSON.stringify(ui.s), l = ui.s.items, tail = l.slice(i + 1).filter(Q.full); ui.s.items = [...l.slice(0, i), ...Q.full(l[i]) ? [l[i]] : [], ...rows, ...tail]; const over = ui.s.items.length - Q.MOST; ui.s.items.length = Math.min(ui.s.items.length, Q.MOST); ui.draw(); ui.store(); ui.back(over > 0 ? `품목은 ${Q.MOST}줄까지예요. 끝의 ${over}줄은 넣지 못했어요` : `${rows.length}줄을 붙여 넣었어요`, was); }, true);
})(globalThis);
