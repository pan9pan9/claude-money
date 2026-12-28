// 이력서를 쓰는 동작과 저장. 종이는 resume.js의 sheet()가 그린다
(root => {
  const R = root.Resume, I = root.Papers.inside, { el } = R, $ = id => document.getElementById(id), KEY = 'toolpang-resume', phone = matchMedia('(max-width:767px)');
  let s = R.blank(), page, undo = null; try { s = R.read(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* 저장된 것이 없거나 깨졌다 */ }

  // ---- 이 기기에 저장 ----
  let timer; const store = () => { clearTimeout(timer); timer = setTimeout(() => { let ok = true; try { if (R.any(s)) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) { ok = false; } say(ok); }, 250); };
  addEventListener('pagehide', () => { try { if (R.any(s)) localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 자리가 없다 */ } });

  // ---- 그리기 ----
  const act = {
    add(p) { s[p.id].unshift({ from: '', to: '', a: '', b: '', c: '', does: [''] }); draw(); $('sheet').querySelector(`[data-id=${p.id}] .cv-f`).focus(); store(); },
    move(p, i, d) { const l = s[p.id]; [l[i], l[i + d]] = [l[i + d], l[i]]; draw(); $('sheet').querySelectorAll(`[data-id=${p.id}] .cv-item`)[i + d].querySelector('.cv-a').focus({ preventScroll: true }); store(); },
    drop(p, i) { const was = JSON.stringify(s), gone = R.full(s[p.id][i]); s[p.id].splice(i, 1); if (!s[p.id].length) s[p.id].push({ from: '', to: '', a: '', b: '', c: '', does: [''] }); draw(); store(); if (gone) back(`${p.name} 하나를 지웠어요`, was); },
    async pic(file) { if (!file) { s.pic = ''; draw(); store(); return; } try { const b = await I.bitmap(file, root.Papers.kind(await I.head(file), file.name)), W = 600, H = 800, k = Math.max(W / b.width, H / b.height), c = I.canvas(W, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(b, (W - b.width * k) / 2, Math.min(0, (H - b.height * k) * .3), b.width * k, b.height * k); b.close?.(); s.pic = c.toDataURL('image/jpeg', .88); draw(); store(); } catch (e) { note('사진을 열지 못했어요. JPG나 PNG로 넣어 주세요.'); } },
  };
  function draw() { tip(); page = R.sheet(s, 'edit', act); $('sheet').replaceChildren(page); fold(); state(); }
  const fold = () => { if (phone.matches) { page.querySelectorAll('.cv-leaf').forEach(x => x.remove()); page.querySelectorAll('[data-push]').forEach(x => { x.style.marginTop = ''; }); page.style.minHeight = ''; const l = el('div', 'cv-leaf'); l.style.top = 0; page.prepend(l); } else R.leaves(page, 24); };
  // 저장될 종이. 안 보이는 곳에 진짜 크기(A4, 794px)로 그려서 쪽수와 PDF에 쓴다
  function ready(fit = s.fit) { const box = $('real'), e = R.sheet({ ...s, fit }, R.any(s) ? 'out' : 'demo'); box.replaceChildren(e); return { e, n: R.leaves(e) }; }
  let pages = 1, idle; const state = () => { clearTimeout(idle); idle = setTimeout(() => { pages = ready().n; say(true); const better = pages > 1 && R.any(s) ? R.FITS.findIndex((_, i) => i > s.fit && ready(i).n < pages) : -1; $('fit').hidden = better < 0 && !s.fit; $('fit').dataset.to = better < 0 ? 0 : better; $('fit').textContent = better < 0 ? '원래 크기로' : pages === 2 ? '한 장에 맞추기' : `${pages - 1}장으로 줄이기`; }, 200); };
  const say = ok => { $('say').textContent = !R.any(s) ? '종이 위 글자를 누르고 바로 쓰세요. 비워 둔 칸은 저장할 때 빠져요.' : `${pages}쪽 · ${ok ? '이 기기에 저장됐어요' : '저장 공간이 없어 이 기기에 못 남겼어요'}${page.querySelectorAll('.cv-leaf').length > pages ? '. 옅은 글씨는 저장할 때 빠져요' : ''}`; };
  let hush; const note = (t, fn) => { const b = $('note'); clearTimeout(hush); b.replaceChildren(el('span', '', t)); if (fn) { const u = el('button', '', '되돌리기'); u.type = 'button'; u.addEventListener('click', () => { fn(); b.hidden = true; }); b.append(u); } b.hidden = false; hush = setTimeout(() => { b.hidden = true; }, fn ? 7000 : 3500); };
  const back = (t, was) => note(t, () => { s = R.read(JSON.parse(was)); draw(); side(); store(); });

  // ---- 칸 사이를 옮겨 다니기 ----
  const all = () => [...page.querySelectorAll('.cv-f')], range = () => { const g = getSelection(); return g.rangeCount ? g.getRangeAt(0) : null; };
  const put = (e, end = true) => { e.focus(); const r = document.createRange(); r.selectNodeContents(e); r.collapse(!end); const g = getSelection(); g.removeAllRanges(); g.addRange(r); };
  const caret = e => { const r = range(); if (!r || !e.contains(r.startContainer)) return e.textContent.length; const q = document.createRange(); q.selectNodeContents(e); q.setEnd(r.startContainer, r.startOffset); return q.toString().length; };
  const rows = e => { const r = range(), b = e.getBoundingClientRect(), c = r?.getClientRects()[0] || (r && !e.textContent ? b : b), h = parseFloat(getComputedStyle(e).lineHeight) || b.height; return { x: c.left || b.left, first: !e.textContent || c.top - b.top < h * .8, last: !e.textContent || b.bottom - c.bottom < h * .8 }; };
  // 위아래 화살표: 바로 윗줄이나 아랫줄에서 가장 가까운 칸으로
  function hop(e, d) { const { x } = rows(e), b = e.getBoundingClientRect(); let best, low = 1e9; for (const o of all()) { if (o === e) continue; const c = o.getBoundingClientRect(), dy = d > 0 ? c.top - b.bottom : b.top - c.bottom; if (dy < -4) continue; const dx = x < c.left ? c.left - x : x > c.right ? x - c.right : 0, n = Math.max(0, dy) * 4 + dx; if (n < low) { low = n; best = o; } } if (best) put(best, d < 0 || best.textContent.length < 40); }
  const line = (x, n) => [...page.querySelectorAll('.cv-f')].find(e => e._f.x === x && e._f.n === n);

  const host = $('sheet');
  host.addEventListener('input', e => { const f = e.target._f; if (!f) return; if (!e.target.textContent.trim() && !e.isComposing) e.target.textContent = ''; f.o[f.k] = e.target.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, ''); if (f.k === 'from' || f.k === 'to') R.sums(page, s); if (!phone.matches) R.leaves(page, 24); store(); state(); });
  host.addEventListener('focusin', e => { if (e.target._f) tip(e.target); });
  host.addEventListener('focusout', e => { const f = e.target._f; tip(); if (!f) return; const v = f.o[f.k].trim(), n = f.fix ? f.fix(v) : v; if (n !== f.o[f.k]) { f.o[f.k] = n; e.target.textContent = n; } if (f.fix) { R.sums(page, s); store(); state(); } });
  host.addEventListener('keydown', e => {
    const t = e.target, f = t._f; if (!f || e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && f.kind === 'line') { e.preventDefault(); const at = caret(t), v = f.o[f.k]; if (!v && !f.x.does.slice(f.n).some(d => d.trim())) { f.x.does.length = Math.max(1, f.n); draw(); const l = all(), i = l.indexOf(line(f.x, f.x.does.length - 1)); (l[i + 1] || l[i]).focus(); store(); return; } if (at === v.length && f.x.does[f.n + 1] === '') { line(f.x, f.n + 1).focus(); return; } f.x.does.splice(f.n, 1, v.slice(0, at).trimEnd(), v.slice(at).trimStart()); draw(); put(line(f.x, f.n + 1), false); store(); return; }
    if (e.key === 'Enter' && f.kind !== 'text') { e.preventDefault(); const l = all(); l[l.indexOf(t) + 1]?.focus(); return; }
    if (e.key === 'Backspace' && f.kind === 'line' && f.n && caret(t) === 0 && range()?.collapsed) { e.preventDefault(); const up = f.x.does[f.n - 1], rest = f.o[f.k]; f.x.does.splice(f.n - 1, 2, up && rest ? `${up} ${rest}` : up + rest); draw(); const p = line(f.x, f.n - 1); p.focus(); if (p.firstChild) getSelection().collapse(p.firstChild, up.length); store(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.shiftKey && !e.metaKey && !e.altKey) { const r = rows(t); if (e.key === 'ArrowDown' ? r.last : r.first) { e.preventDefault(); hop(t, e.key === 'ArrowDown' ? 1 : -1); } }
  });
  // 붙여 넣기는 글자만. 한 일을 여러 줄 붙이면 줄마다 하나씩 나눈다
  host.addEventListener('paste', e => { const t = e.target.closest?.('.cv-f'), f = t?._f; if (!f) return; e.preventDefault(); const text = e.clipboardData.getData('text/plain').replace(/\r/g, ''), lines = text.split('\n').map(x => x.replace(/^\s*[-•·▪*]\s*/, '').trim()).filter(Boolean); if (f.kind === 'line' && lines.length > 1) { const at = caret(t), v = f.o[f.k]; f.x.does.splice(f.n, 1, (v.slice(0, at) + lines[0]).trim(), ...lines.slice(1, -1), lines.at(-1) + v.slice(at)); draw(); put(line(f.x, f.n + lines.length - 1)); store(); return; } document.execCommand('insertText', false, f.kind === 'text' ? text : lines.join(' ')); });
  host.addEventListener('drop', e => { const x = e.dataTransfer?.files?.[0]; if (x) { e.preventDefault(); if (/^image\//.test(x.type)) act.pic(x); } });
  // 줄의 빈 곳을 눌러도 가장 가까운 칸에 커서를 둔다
  host.addEventListener('mousedown', e => { if (e.target.closest('.cv-f,button,label,input')) return; const box = e.target.closest('.cv-line1,li,.cv-when,.cv-tel div,.cv-name,.cv-role,.cv-lead,.cv-text'); const f = box && [...box.querySelectorAll('.cv-f')].at(-1); if (f) { e.preventDefault(); put(f); } });

  // 자주 쓰는 말: 비어 있는 칸을 누르면 바로 아래에 나온다
  let bubble; function tip(e) { bubble?.remove(); bubble = null; const list = e?._f.tips; if (!list || e.textContent.trim()) return; const b = el('div', 'cv-tip'), r = e.getBoundingClientRect(), p = page.getBoundingClientRect(); for (const t of list) { const c = el('button', '', t); c.type = 'button'; c.tabIndex = -1; c.addEventListener('pointerdown', x => x.preventDefault()); c.addEventListener('click', () => { e.textContent = t; e._f.o[e._f.k] = t; R.sums(page, s); tip(); store(); state(); const l = all(); l[l.indexOf(e) + 1]?.focus(); }); b.append(c); } b.style.top = r.bottom - p.top + 8 + 'px'; b.style.left = Math.max(0, Math.min(r.left - p.left, p.width - 270)) + 'px'; page.append(b); b.style.position = 'absolute'; bubble = b; }
  host.addEventListener('input', () => tip());

  // ---- 오른쪽 ----
  function side() { $('tones').replaceChildren(...R.TONES.map(([name, c], i) => { const b = el('button'); b.type = 'button'; b.style.setProperty('--c', c); b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', s.tone === i); b.addEventListener('click', () => { s.tone = i; page.style.setProperty('--tone', c); side(); store(); }); return b; })); $('parts').replaceChildren(...R.PARTS.map(p => { const b = el('button', '', p.name), on = s.on.includes(p.id); b.type = 'button'; b.setAttribute('aria-pressed', on); b.addEventListener('click', () => { s.on = R.PARTS.map(x => x.id).filter(id => id === p.id ? !on : s.on.includes(id)); draw(); side(); store(); if (!on) { const t = page.querySelector(`[data-id=${p.id}]`); t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.querySelector('.cv-f').focus({ preventScroll: true }); } }); return b; })); }
  $('fit').addEventListener('click', () => { s.fit = Number($('fit').dataset.to); draw(); store(); });
  $('clear').addEventListener('click', () => { if (!R.any(s)) return; const was = JSON.stringify(s); s = R.blank(); draw(); side(); store(); back('모두 지웠어요', was); });

  // ---- 저장 ----
  const title = () => R.any(s) ? (s.name.trim() ? s.name.trim() + ' 이력서' : '이력서') : '이력서 양식', CDN = 'https://cdn.jsdelivr.net/', TTF = CDN + 'gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/alternative/Pretendard-', WEIGHT = ['Regular', 'SemiBold', 'Bold'];
  let kit; const tools = () => kit ||= Promise.all([import(CDN + 'npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js'), new Promise((ok, no) => { const e = document.createElement('script'); e.src = CDN + 'npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js'; e.onload = () => ok(root.fontkit); e.onerror = no; document.head.append(e); }), ...WEIGHT.map(w => fetch(TTF + w + '.ttf').then(r => { if (!r.ok) throw Error('font'); return r.arrayBuffer(); }))]).catch(e => { kit = null; throw e; });
  // 화면에 놓인 글자 자리를 그대로 읽어 PDF에 진짜 글자로 놓는다. 그래서 화면과 똑같고, 글자를 고르거나 찾을 수 있다
  async function pdf() {
    await Promise.race([Promise.allSettled([400, 600, 700].map(w => document.fonts.load(`${w} 20px "Pretendard Variable"`, $('sheet').textContent))), new Promise(r => setTimeout(r, 6000))]);
    const [lib, fk, ...files] = await tools(), { e, n } = ready(), doc = await lib.PDFDocument.create(), K = 595.28 / e.clientWidth, H = e.clientWidth / 210 * 297, at = e.getBoundingClientRect(); doc.registerFontkit(padded(fk)); doc.setTitle(title()); doc.setCreator('도구팡'); doc.setLanguage('ko');
    const font = []; for (const b of files) font.push(await doc.embedFont(b, { subset: true })); const has = font.map(f => new Set(f.getCharacterSet())), leaf = Array.from({ length: n }, () => doc.addPage([595.28, 841.89]));
    const hue = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return lib.rgb(r / 255, g / 255, b / 255); }, spot = y => { const i = Math.min(n - 1, Math.max(0, Math.floor(y / H))); return [leaf[i], y - i * H]; }, pen = document.createElement('canvas').getContext('2d');
    for (const p of e.querySelectorAll('.cv-part')) { const r = p.getBoundingClientRect(), [g, y] = spot(r.top - at.top + .5), u = e.clientWidth / 210; g.drawRectangle({ x: (r.left - at.left) * K, y: 841.89 - (y - .5 + u * .25) * K, width: r.width * K, height: u * .25 * K, color: hue(getComputedStyle(e).getPropertyValue('--rule').trim().replace(/^#(..)(..)(..)$/, (_, a, b, c) => [a, b, c].map(x => parseInt(x, 16)).join())) }); }
    for (const d of e.querySelectorAll('.cv-dot')) { const r = d.getBoundingClientRect(), [g, y] = spot(r.top - at.top); g.drawCircle({ x: (r.left - at.left + r.width / 2) * K, y: 841.89 - (y + r.height / 2) * K, size: r.width / 2 * K, color: hue(getComputedStyle(d).backgroundColor) }); }
    const img = e.querySelector('.cv-pic img'); if (img) { const r = img.getBoundingClientRect(), [g, y] = spot(r.top - at.top); g.drawImage(await doc.embedJpg(s.pic), { x: (r.left - at.left) * K, y: 841.89 - (y + r.height) * K, width: r.width * K, height: r.height * K }); }
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let t; (t = walk.nextNode());) {
      const c = getComputedStyle(t.parentNode), size = parseFloat(c.fontSize), w = +c.fontWeight > 650 ? 2 : +c.fontWeight > 500 ? 1 : 0, gap = parseFloat(c.letterSpacing) || 0, color = hue(c.color); pen.font = `${c.fontWeight} ${size}px "Pretendard Variable"`; const m = pen.measureText('가'), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent;
      for (const word of t.data.matchAll(/\S+/g)) {
        // 낱말이 두 줄로 갈라졌으면 줄마다 나눈다
        const bits = []; r.setStart(t, word.index); r.setEnd(t, word.index + word[0].length); if (r.getClientRects().length < 2) bits.push([word[0], r.getBoundingClientRect()]); else for (let i = 0; i < word[0].length; i++) { r.setStart(t, word.index + i); r.setEnd(t, word.index + i + 1); const b = r.getBoundingClientRect(), last = bits.at(-1); if (last && Math.abs(last[1].top - b.top) < 2) last[0] += word[0][i]; else bits.push([word[0][i], b]); }
        for (const [text, b] of bits) { const ok = [...text].filter(ch => ch !== '\u2060' && has[w].has(ch.codePointAt(0))).join(''); if (!ok) continue; const [g, y] = spot(b.top - at.top + b.height / 2), base = y - b.height / 2 + (b.height - tall) / 2 + up; g.pushOperators(lib.setCharacterSpacing(gap * K)); g.drawText(ok, { x: (b.left - at.left) * K, y: 841.89 - base * K, size: size * K, font: font[w], color }); g.pushOperators(lib.setCharacterSpacing(0)); }
      }
    }
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }
  // fontkit은 글자 위치를 2로 나눠 적어서, 길이가 홀수인 글자가 있으면 그다음 글자들이 깨진다. 길이를 4의 배수로 채운다
  const padded = fk => ({ create: (...a) => { const f = fk.create(...a), make = f.createSubset.bind(f); f.createSubset = () => { const b = make(), add = b._addGlyph.bind(b); b._addGlyph = id => { const i = add(id), g = b.glyf[i], n = -g.length & 3; if (n) { const c = new g.constructor(g.length + n).fill(0); c.set(g); b.glyf[i] = c; b.offset += n; } return i; }; return b; }; return f; } });

  async function hwp(tell) { const mod = await import('/hwp.js'), Doc = await mod.load(p => tell(`받는 중 ${p}%`)); tell('만드는 중'); const e = Doc.createEmpty(); try { root.ResumeHwp(e, s, !R.any(s)); return new Blob([e.exportHwp()], { type: 'application/x-hwp' }); } finally { e.free(); } }
  let busy = false; const job = (b, make) => async () => { if (busy) return; busy = true; const t = b.querySelector('[data-t]'), was = t.textContent; document.activeElement?.blur?.(); t.textContent = '만드는 중'; try { const [blob, ext] = await make(x => { t.textContent = x; }); I.save(blob, `${title()}.${ext}`); t.textContent = '저장했어요'; } catch (e) { console.error(e); t.textContent = '다시 눌러 주세요'; } setTimeout(() => { t.textContent = was; busy = false; }, 1600); };
  for (const id of ['pdf', 'look-pdf']) $(id).addEventListener('click', job($(id), async () => [await pdf(), 'pdf'])); $('hwp').addEventListener('click', job($('hwp'), async tell => [await hwp(tell), 'hwp']));

  // ---- 미리보기 ----
  const look = $('look'); $('see').addEventListener('click', () => { document.activeElement?.blur?.(); look.showModal(); $('look-page').focus(); const e = R.sheet(s, R.any(s) ? 'out' : 'demo'); $('look-page').replaceChildren(e); R.leaves(e, 24); look.scrollTop = 0; }); $('look-x').addEventListener('click', () => look.close());

  let w = 0; new ResizeObserver(() => { if (host.clientWidth !== w) { w = host.clientWidth; if (page && !page.contains(document.activeElement)) fold(); } }).observe(host); phone.addEventListener('change', draw); document.fonts?.ready.then(() => fold());
  draw(); side(); root.ResumeUI = { get state() { return s; }, set state(v) { s = R.read(v); draw(); side(); }, pdf, hwp, ready };
})(globalThis);
