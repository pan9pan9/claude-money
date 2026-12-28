// 바코드 화면. 번호와 자리는 barcode.js, 다시 읽어 확인하기는 barcode-read.js, 저장은 label.js와 papers.js. 넣은 번호는 이 기기 밖으로 나가지 않는다
const BarcodeUI = (() => {
  const $ = id => document.getElementById(id), B = Barcode, L = Label, FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', DIGIT = 'Arial, Helvetica, sans-serif';
  const INKS = { '#000000': '검정', '#1c2742': '남색', '#1e3a8a': '파랑', '#14532d': '초록', '#4a1d0f': '갈색' }, BACKS = { '#ffffff': '흰색', '#fff8e7': '아이보리', '#fef3c7': '연노랑', '#ffe4e6': '연분홍', '#fed7aa': '살구' };
  const f2 = n => String(Math.round(n * 100) / 100), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), short = s => s.length > 24 ? s.slice(0, 22) + '…' : s;
  const pen = document.createElement('canvas').getContext('2d'), width = (t, size) => { pen.font = `500 100px ${FONT}`; return pen.measureText(t).width / 100 * size; };
  const num = (id, min, max, or) => { const v = $(id).value.trim(), n = Number(v); return v && n >= min && n <= max ? n : or; };

  function start() {
    let now = [], turn = 0, timer, touched = false; const seen = new Map();
    const tone = Color.mount($('tone'), { value: { ink: '#000000', back: '#ffffff' }, sets: { ink: INKS, back: BACKS }, change: () => run() });
    const nude = () => $('clear').checked, look = o => ({ pct: num('pct', 30, 300, 100), high: num('high', 3, 200, null), digits: $('digits').checked, name: $('names').checked ? o.name : '', price: $('prices').checked ? o.price : '', width });

    /** 캔버스에 그린다. k는 1mm에 몇 점. 막대가 점에 딱 맞게 k를 고른다(dots) */
    const dots = (l, c, want) => Math.max(2, 2 * Math.round(want / 2)) / (B.KINDS[c.kind].x * l.pct / 100);
    function draw(c, l, k, bare = nude()) {
      const x = c.getContext('2d', { willReadFrequently: true }), r = n => Math.round(n * k); c.width = r(l.w); c.height = Math.ceil(l.h * k); if (!bare) { x.fillStyle = tone.value.back; x.fillRect(0, 0, c.width, c.height); }
      x.fillStyle = tone.value.ink; for (const [a, b, w, h] of l.bars) x.fillRect(r(a), r(b), r(a + w) - r(a), r(b + h) - r(b)); words(x, l, k); return c;
    }
    function words(x, l, k) { x.fillStyle = tone.value.ink; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (const t of l.texts) { x.font = `${t.bold ? 700 : t.digit ? 400 : 500} ${t.size * k}px ${t.digit ? DIGIT : FONT}`; x.fillText(t.t, t.x * k, t.y * k); } }
    const px = (l, c) => dots(l, c, Math.max(6, B.KINDS[c.kind].x * l.pct / 100 * 600 / 25.4)); // 600dpi쯤
    const png = o => { const l = B.layout(o.code, look(o)); return L.png(draw(document.createElement('canvas'), l, px(l, o.code)), l.w); };
    const rects = (l, dx = 0, dy = 0) => l.bars.map(([x, y, w, h]) => `M${f3(x + dx)} ${f3(y + dy)}h${f3(w)}v${f3(h)}h-${f3(w)}z`).join(''), f3 = n => String(Math.round(n * 1e4) / 1e4);
    /** 인쇄소용 SVG. 막대는 선 그대로, 글은 글꼴이 없는 곳에서도 똑같이 보이게 그림으로 넣는다 */
    function svg(o) {
      const l = B.layout(o.code, look(o)); let pic = ''; if (l.texts.length) { const c = document.createElement('canvas'), k = Math.min(48, 6000 / l.w); c.width = l.w * k; c.height = l.h * k; words(c.getContext('2d'), l, k); pic = `<image width="${f3(l.w)}" height="${f3(l.h)}" href="${c.toDataURL('image/png')}"/>`; }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${f3(l.w)}mm" height="${f3(l.h)}mm" viewBox="0 0 ${f3(l.w)} ${f3(l.h)}">${nude() ? '' : `<rect width="${f3(l.w)}" height="${f3(l.h)}" fill="${tone.value.back}"/>`}<path fill="${tone.value.ink}" d="${rects(l)}"/>${pic}</svg>`;
    }
    const file = o => ([o.code.show, o.name].filter(Boolean).join(' ')).replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 60) || '바코드';

    // ---- A4 ----
    const own = () => $('paper').value === 'own';
    function plan() {
      const kind = $('paper').value; if (!now.length) return null; if (kind === 'loose') { const all = now.map(o => B.layout(o.code, look(o))); return B.loose(Math.max(...all.map(l => l.w)), Math.max(...all.map(l => l.h))); }
      const base = own() ? B.paper(num('cols', 1, 20, 4), num('rows', 1, 40, 10), num('wide', 10, 210, 47), num('tall', 5, 297, 26.9)) : B.sheet(kind), g = { ...base, gapX: num('gapx', 0, 100, base.gapX), gapY: num('gapy', 0, 100, base.gapY) }, mid = B.paper(g.cols, g.rows, g.w, g.h, g.gapX, g.gapY);
      return { ...g, left: num('left', -20, 200, mid.left), top: num('top', -20, 290, mid.top), base: mid };
    }
    /** A4 한 쪽을 SVG로. 화면에서 미리 보는 것과 인쇄하는 것이 같다 */
    function pageSvg(cells, p, fits, cls) {
      const line = p.cut || cls === 'bar-mini', body = cells.map(({ k, x, y }) => {
        const l = fits[k], z = p.k || 1, dx = x + (p.w - l.w * z) / 2, dy = y + (p.h - l.h * z) / 2;
        return `${tone.value.back === '#ffffff' || nude() ? '' : `<rect x="${f3(p.cut ? dx : x)}" y="${f3(p.cut ? dy : y)}" width="${f3(p.cut ? l.w * z : p.w)}" height="${f3(p.cut ? l.h * z : p.h)}" fill="${tone.value.back}"/>`}<g transform="translate(${f3(dx)} ${f3(dy)})${z < 1 ? ` scale(${z})` : ''}"><path fill="${tone.value.ink}" d="${rects(l)}"/>${l.texts.map(t => `<text x="${f3(t.x)}" y="${f3(t.y)}" font-size="${f3(t.size)}" font-weight="${t.bold ? 700 : t.digit ? 400 : 500}" font-family='${t.digit ? DIGIT : FONT}' text-anchor="middle" fill="${tone.value.ink}">${esc(t.t)}</text>`).join('')}</g>`;
      }).join('');
      const gx = p.cut ? p.gapX / 2 : 0, gy = p.cut ? p.gapY / 2 : 0, spots = !line ? [] : p.cut ? cells : Array.from({ length: p.cols * p.rows }, (_, i) => ({ x: p.left + i % p.cols * (p.w + p.gapX), y: p.top + Math.floor(i / p.cols) * (p.h + p.gapY) }));
      const cut = spots.map(c => `<rect x="${f3(c.x - gx)}" y="${f3(c.y - gy)}" width="${f3(p.w + gx * 2)}" height="${f3(p.h + gy * 2)}" rx="${p.cut ? 0 : 1}" fill="none" stroke="#bbb" stroke-width=".15"${p.cut ? ' stroke-dasharray="1 1"' : ''}/>`).join('');
      return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 296.9" aria-hidden="true">${cut}${body}</svg>`;
    }
    function sheets() {
      const p = plan(); if (!p) return null; const loose = p.cut, fits = now.map(o => loose ? B.layout(o.code, look(o)) : B.fit(o.code, look(o), p.w, p.h));
      return { p, fits, pages: B.pages(now.length, p, loose ? 1 : num('from', 1, p.cols * p.rows, 1), num('each', 1, 500, 0)) };
    }
    /** 라벨 칸에 넣느라 규격보다 작아진 것을 알린다 */
    const tight = s => { if (s.p.cut) return s.p.k < .999 ? 'A4보다 커서 종이에 맞게 줄였어요. 크기를 줄이거나 짧은 번호를 쓰세요.' : ''; const n = s.fits.filter(l => l.over || l.small).length, low = s.fits.filter(l => l.low).length; return s.fits.some(l => l.over) ? '칸이 너무 낮아서 넘쳐요. 이름이나 가격을 빼거나 더 큰 라벨지를 고르세요.' : n ? `칸이 좁아서 ${now.length > 1 ? n + '개가 ' : ''}권하는 크기보다 작아졌어요. 더 큰 라벨지를 고르거나 한 장 뽑아 읽어 보세요.` : low ? '막대가 1cm보다 낮아요. 이름이나 가격을 빼거나 더 큰 라벨지를 고르면 더 잘 읽혀요.' : ''; };

    // ---- 화면 ----
    const tell = (t, warn = true) => { $('status').textContent = t; $('status').classList.toggle('is-warn', warn); }, ok = t => { $('read').hidden = !t; $('read').lastElementChild.textContent = t; };
    /** 그린 그림 한 줄을 스캐너처럼 빨간 빛의 밝기로 읽는다 */
    function check(o) {
      const l = B.layout(o.code, look(o)), key = [o.code.kind, o.code.text, tone.value.ink, tone.value.back, nude()].join(); if (seen.has(key)) return seen.get(key);
      const c = draw(document.createElement('canvas'), { ...l, texts: [] }, dots(l, o.code, 4)), d = c.getContext('2d').getImageData(0, Math.round(l.scan * c.height / l.h), c.width, 1).data, line = []; for (let i = 0; i < d.length; i += 4) line.push(d[i + 3] < 128 ? 255 : d[i]);
      const good = BarcodeRead.same(o.code, BarcodeRead.read(line)); if (seen.size > 3000) seen.clear(); seen.set(key, good); return good;
    }
    const swap = (line, from, to) => { $('codes').value = $('codes').value.split('\n').map(l => l.trim() === line.trim() ? l.replace(from, to) : l).join('\n'); };
    const button = (t, go) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ds-button ds-button--small ds-button--secondary'; b.textContent = t; b.addEventListener('click', go); return b; };
    function wrong(list, many) {
      const box = $('wrong'), acts = []; box.hidden = !list.length; if (!list.length) return; const one = list[0].code;
      $('wrong-say').textContent = many ? `${list.length}개는 못 만들었어요. ${short(list[0].value || '빈 번호')}: ${one.error}` : one.error;
      const fix = list.filter(o => o.code.fix); if (fix.length) acts.push(button(many ? `끝 숫자 ${fix.length}개 고치기` : '끝 숫자 고치기', () => { fix.forEach(o => swap(o.line, o.value, o.code.fix)); run(); }));
      if (list.some(o => o.code.other)) acts.push(button('CODE128로 만들기', () => { $('kind').value = 'code128'; run(); }));
      if (list.some(o => o.code.qr)) { const a = document.createElement('a'); a.className = 'ds-button ds-button--small ds-button--secondary'; a.href = '/qr-code'; a.textContent = 'QR코드 만들기'; acts.push(a); }
      $('wrong-acts').replaceChildren(...acts);
    }
    const K0 = k => B.KINDS[k]?.name || '';
    function run() {
      const id = ++turn, { list, over } = B.lines($('codes').value), kind = $('kind').value, all = list.map(o => ({ ...o, code: B.make(o.value, kind) })), fail = all.filter(o => o.code.error); now = all.filter(o => !o.code.error); const many = now.length > 1; $('codes').rows = Math.min(8, Math.max(3, $('codes').value.split('\n').length));
      const has = !!now.length, sheet = many && has, paper = $('paper').value; $('acts').hidden = !has; $('one-acts').hidden = many; $('many-acts').hidden = !many; $('bar').hidden = !has || many; $('thumbs').hidden = !sheet; $('empty').hidden = has || !!list.length; $('peek').hidden = !has; $('sample').hidden = touched; wrong(fail, list.length > 1);
      const names = [...new Set(now.map(o => B.KINDS[o.code.kind].name))]; $('kind-now').textContent = [!kind && '자동', names.join(', ')].filter(Boolean).join(' · ') || K0(kind); $('look-now').textContent = num('pct', 30, 300, 100) + '%';
      $('own').hidden = !own(); $('cells').hidden = paper === 'loose'; ok(''); $('own-note').hidden = !now.some(o => ['ean13', 'ean8', 'upca', 'itf14'].includes(o.code.kind));
      let msg = over ? `한 번에 500개까지예요. 뒤의 ${over}개는 빠졌어요.` : ''; if (!has) { $('meta').textContent = ''; $('sheet').hidden = true; tell(msg); return; }
      const first = now[0], l = B.layout(first.code, look(first)), K = B.KINDS[first.code.kind], view = k => draw(document.createElement('canvas'), k[0], dots(k[0], k[1], k[2]));
      if (!many) { const k = dots(l, first.code, Math.max(2, 660 * K.x * l.pct / 100 / l.w)); draw($('bar'), l, k); $('bar').style.width = $('bar').width / 2 + 'px'; $('bar').setAttribute('aria-label', `${K.name} 바코드 ${first.code.show}`); }
      else $('thumbs').replaceChildren(...now.slice(0, 12).map(o => { const c = view([B.layout(o.code, look(o)), o.code, 3]); c.setAttribute('role', 'img'); c.setAttribute('aria-label', [o.code.show, o.name].filter(Boolean).join(' ')); return c; }));
      draw($('bar-mini'), { ...l, texts: [], h: Math.min(l.h, l.scan * 2) }, dots(l, first.code, 2)); $('mini-say').textContent = many ? `${now.length}개` : short(first.code.show);
      $('meta').innerHTML = (many ? [`바코드 ${now.length}개`, now.length > 12 && '12개만 먼저 보여요'] : [`${K.name} ${K.use}`, `가로 ${f2(l.w)} × 세로 ${f2(l.h)}mm`]).filter(Boolean).map(t => `<span>${t}</span>`).join(' ');
      // 종이
      const s = sheets(), p = s.p, per = p.cols * p.rows; $('sheet').hidden = p.cut && !many; $('sheet-say').textContent = `A4 ${s.pages.length}장 · 한 장에 ${per}칸 (${p.cols}×${p.rows})`; $('sheet-view').innerHTML = $('sheet').hidden ? '' : pageSvg(s.pages[0], p, s.fits, 'bar-mini'); $('each').placeholder = many ? '1장씩' : '종이 한 장 가득';
      if (!p.cut) for (const [k, v] of [['left', p.base.left], ['top', p.base.top], ['gapx', p.base.gapX], ['gapy', p.base.gapY]]) $(k).placeholder = f2(v);
      const same = many ? now.length - new Set(now.map(o => o.code.text)).size : 0, pct = num('pct', 30, 300, 100), high = num('high', 3, 200, null), dim = nude() ? !B.clear(tone.value.ink, '#ffffff') : !B.clear(tone.value.ink, tone.value.back);
      msg ||= dim ? '빨간 빛으로 읽는 스캐너에는 이 색이 안 보일 수 있어요. 막대는 검정이나 남색, 바탕은 밝은색으로 고르세요.' : pct < K.min || pct > K.max ? `${K.name}는 ${K.min}~${K.max}% 크기를 권해요.` : high && high < 10 ? '막대가 1cm보다 낮으면 잘 안 읽힐 수 있어요.' : $('sheet').hidden && !p.cut ? '' : tight(s);
      const warn = !!msg; msg ||= [...new Set(now.flatMap(o => o.code.say))].slice(0, many ? 1 : 3).map(t => many && /^끝에/.test(t) ? `검사 숫자가 없는 ${now.filter(o => o.code.added).length}개에 붙였어요` : t).join('. '); if (msg && !/[.!]$/.test(msg)) msg += '.'; if (same) msg += ` 같은 번호가 ${same}개 겹쳐요.`; tell(msg.trim(), warn || !!same);
      clearTimeout(timer); timer = setTimeout(() => { if (id !== turn) return; const no = now.filter(o => !check(o)); if (no.length) tell(`다시 읽어 보니 ${many ? no.length + '개가 ' : ''}안 읽혀요. 색을 더 진하게 고르세요.`); else ok(many ? `${now.length}개 모두 읽어서 확인했어요` : `읽어서 확인했어요. ${short(first.code.show)}`); }, 250);
    }

    document.querySelector('form').addEventListener('input', e => { if (e.target.id === 'codes') touched = true; run(); });
    const busy = async (b, go) => { b.disabled = true; try { await go(); } catch (e) { console.error(e); tell('저장하지 못했어요. 다시 눌러 주세요.'); } b.disabled = false; }, act = (id, go) => $(id).addEventListener('click', () => now.length && busy($(id), go));
    const one = async () => L.save(await png(now[0]), file(now[0]) + '.png'), bytes = async b => new Uint8Array(await b.arrayBuffer());
    const zip = async () => { const list = [], name = Papers.unique(), all = [...now], was = $('meta').innerHTML; for (const [i, o] of all.entries()) { $('meta').textContent = `만드는 중 ${i + 1}/${all.length}`; const n = name(file(o), ''); list.push({ name: `PNG/${n}.png`, bytes: await bytes(await png(o)) }, { name: `SVG/${n}.svg`, bytes: new TextEncoder().encode(svg(o)) }); } L.save(new Blob(Papers.zip(list), { type: 'application/zip' }), `바코드 ${all.length}개.zip`); $('meta').innerHTML = was; };
    act('png', one); act('png-mini', () => now.length > 1 ? zip() : one()); act('zip', zip); act('svg', () => L.save(new Blob([svg(now[0])], { type: 'image/svg+xml' }), file(now[0]) + '.svg'));
    act('copy', async () => L.say($('copy'), await L.copy(() => png(now[0])) ? '복사했어요' : '복사 안 됨'));
    const print = async () => {
      const s = sheets(), box = document.createElement('div'), css = document.createElement('style'); box.className = 'print-only'; css.textContent = '@page{size:A4 portrait;margin:0}'; box.innerHTML = s.pages.map(c => pageSvg(c, s.p, s.fits, 'bar-page')).join('');
      document.head.append(css); document.body.append(box); const end = () => { box.remove(); css.remove(); removeEventListener('afterprint', end); }; addEventListener('afterprint', end); tell('인쇄 창에서 배율을 100%(실제 크기)로 두세요. ‘용지에 맞춤’이면 크기가 달라져요.', false); await document.fonts?.ready; window.print();
    };
    act('print', print); act('print-all', print);

    $('sample').addEventListener('click', () => { $('codes').value = '8801234560016, 딸기우유 200ml, 1500\n8801234560023, 초코우유 200ml, 1500\n8801234560030, 바나나우유 200ml, 1700\nA-0001, 냉장고 1번'; touched = true; run(); });
    document.querySelectorAll('[data-for=pct]').forEach(b => b.addEventListener('click', () => setTimeout(run)));
    // 이어지는 번호
    const next = () => { const l = B.series($('first').value, num('many', 1, 500, 10)); $('series-say').textContent = l.length ? `${l[0]} ~ ${l.at(-1)}, ${l.length}개` : '숫자로 끝나는 번호를 넣으세요.'; $('series').disabled = !l.length; return l; };
    for (const id of ['first', 'many']) $(id).addEventListener('input', next); $('series').addEventListener('click', () => { const l = next(); if (!l.length) return; $('codes').value = l.join('\n'); touched = true; run(); $('codes').scrollIntoView({ block: 'center' }); }); next();
    addEventListener('pageshow', run); run(); document.fonts?.load(`500 20px ${FONT}`, '가').then(run, () => {});
    return { get now() { return now; }, sheets, svg, png, pageSvg };
  }
  return { start };
})();
