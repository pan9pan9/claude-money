// 이력서의 단추와 고를 것. 쓰는 동작과 저장은 sheet.js, 종이는 resume.js, 한글파일은 resume-hwp.js
(root => {
  const R = root.Resume, I = root.Papers.inside, { button } = root.Sheet, $ = id => document.getElementById(id), empty = () => ({ from: '', to: '', a: '', b: '', c: '', does: [''] });
  root.SheetUI = root.Sheet.app({
    key: 'toolpang-resume', blank: R.blank, read: R.read, any: R.any, sheet: R.sheet, blocks: R.blocks, fits: R.FITS, hwp: root.ResumeHwp, hello: '종이 위 글자를 누르고 바로 쓰세요. 비워 둔 칸은 저장할 때 빠져요.',
    title: (s, none) => none ? '이력서 양식' : s.name.trim() ? s.name.trim() + ' 이력서' : '이력서',
    on: (ui, f) => { if (!f || f.k === 'from' || f.k === 'to') R.sums(ui.page, ui.s); },
    act: ui => ({
      add(p) { ui.s[p.id].unshift(empty()); ui.draw(); ui.page.querySelector(`[data-id=${p.id}] .cv-f`).focus(); ui.store(); },
      move(p, i, d) { const l = ui.s[p.id]; [l[i], l[i + d]] = [l[i + d], l[i]]; ui.draw(); ui.page.querySelectorAll(`[data-id=${p.id}] .cv-item`)[i + d].querySelector('.cv-a').focus({ preventScroll: true }); ui.store(); },
      drop(p, i) { const l = ui.s[p.id], was = JSON.stringify(ui.s), gone = R.full(l[i]); l.splice(i, 1); if (!l.length) l.push(empty()); ui.draw(); ui.store(); if (gone) ui.back(`${p.name} 하나를 지웠어요`, was); },
      async pic(file) { if (!file) { ui.s.pic = ''; ui.draw(); ui.store(); return; } try { const b = await I.bitmap(file, root.Papers.kind(await I.head(file), file.name)), W = 600, H = 800, k = Math.max(W / b.width, H / b.height), c = I.canvas(W, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(b, (W - b.width * k) / 2, Math.min(0, (H - b.height * k) * .3), b.width * k, b.height * k); b.close?.(); ui.s.pic = c.toDataURL('image/jpeg', .88); ui.draw(); ui.store(); } catch (e) { ui.note('사진을 열지 못했어요. JPG나 PNG로 넣어 주세요.'); } },
    }),
    side: function side(ui) {
      const { s } = ui; $('tones').replaceChildren(...R.TONES.map(([name, c], i) => { const b = button('', '', () => { s.tone = i; ui.page.style.setProperty('--tone', c); side(ui); ui.store(); }, name); b.style.setProperty('--c', c); b.title = name; b.setAttribute('aria-pressed', s.tone === i); return b; }));
      $('parts').replaceChildren(...R.PARTS.map(p => { const on = s.on.includes(p.id), b = button('', p.name, () => { s.on = R.PARTS.map(x => x.id).filter(id => id === p.id ? !on : s.on.includes(id)); ui.draw(); side(ui); ui.store(); if (!on) { const t = ui.page.querySelector(`[data-id=${p.id}]`); t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.querySelector('.cv-f').focus({ preventScroll: true }); } }); b.setAttribute('aria-pressed', on); return b; }));
    },
  });
})(globalThis);
