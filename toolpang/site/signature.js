// 서명·도장 만들기: 직접 그리기, 이름을 글씨체로, 도장, 종이에 쓴 것을 찍은 사진. 그림은 이 기기 안에서만 만든다
(root => {
  // ---- 도장 칸 나누기. 도장은 오른쪽 줄부터 위에서 아래로 읽는다. 돌려주는 것: [글자, x, y, w, h] (0~1) ----
  function cells(text, shape) {
    const t = [...text.replace(/\s/g, '')], n = t.length; if (!n) return [];
    const cols = shape === 'oval' ? 1 : n < 3 ? 1 : n < 7 ? 2 : 3, per = Math.ceil(n / cols), out = [];
    // 앞(오른쪽) 줄에 글자를 더 많이 둔다: 셋이면 둘과 하나, 다섯이면 셋과 둘
    for (let c = 0, i = 0; c < cols && i < n; c++) { const k = Math.min(per, Math.ceil((n - i) / (cols - c))); for (let r = 0; r < k; r++, i++) out.push([t[i], 1 - (c + 1) / cols, r / k, 1 / cols, 1 / k]); }
    return out;
  }
  // 도장 글자. 이름 뒤에 '인'을 붙인다. 이미 '인'이나 '印'으로 끝나는 두 글자 넘는 이름에는 붙이지 않는다
  const sealText = (name, tail) => { const t = name.replace(/\s/g, ''); return tail && t && !(t.length > 3 && /[인印]$/.test(t)) ? t + '인' : t; };
  const api = { cells, sealText };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const HAND = ['Nanum Pen Script', 'Nanum Brush Script', 'East Sea Dokdo', 'Hi Melody', 'Gaegu', 'Dokdo', 'Poor Story', 'Gamja Flower'], LATIN = ['Great Vibes', 'Dancing Script', 'Sacramento', 'Allura', 'Alex Brush', 'Caveat', 'Mrs Saint Delafield', 'Reenie Beanie'];
  const SEAL = [['round', 'Nanum Myeongjo'], ['round', 'Song Myung'], ['square', 'Nanum Myeongjo'], ['square', 'Song Myung'], ['oval', 'Nanum Myeongjo'], ['oval', 'Song Myung']], SHAPE = { round: '둥근 도장', square: '네모 도장', oval: '타원 도장' };
  api.start = () => {
    const I = root.Papers.inside, S = root.Sign, { bitmap, kind, head, canvas, free, save, encode } = I, $ = id => document.getElementById(id);
    const can = !!(navigator.clipboard?.write && root.ClipboardItem), tell = t => { $('copy-say').textContent = t; }, other = "'저장하기'로 저장한 뒤 문서에 그림으로 넣으세요.";
    let mode = 'draw', pick = { name: 0, seal: 0 }, src = null, art = null, now = null, turnNo = 0; const said = { draw: '#111111', name: '#111111', seal: '#c8161d' };
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&family=Nanum+Brush+Script&family=East+Sea+Dokdo&family=Hi+Melody&family=Gaegu&family=Dokdo&family=Poor+Story&family=Gamja+Flower&family=Great+Vibes&family=Dancing+Script&family=Sacramento&family=Allura&family=Alex+Brush&family=Caveat&family=Mrs+Saint+Delafield&family=Reenie+Beanie&family=Song+Myung&family=Nanum+Myeongjo:wght@800&display=swap'; let sheet;
    const fonts = text => { sheet ||= new Promise(ok => { css.onload = css.onerror = ok; document.head.append(css); }); return Promise.race([sheet.then(() => Promise.allSettled([...HAND, ...LATIN, 'Song Myung'].map(f => document.fonts.load(`40px "${f}"`, text)).concat(document.fonts.load('800 40px "Nanum Myeongjo"', text)))), new Promise(ok => setTimeout(ok, 8000))]); };
    const color = () => $('color').value, wide = () => +$('wide').value, name = () => $(mode === 'seal' ? 'seal-name' : 'name').value.trim(), list = () => /[가-힣]/.test(name()) ? HAND : LATIN;

    // ---- 그리는 일 ----
    function words(text, font, w, paint) {
      const size = 300, probe = canvas(8, 8), px = probe.getContext('2d'); px.font = `${size}px "${font}"`; const m = px.measureText(text), W = m.width + size * 1.2, c = canvas(W, size * 2.4), x = c.getContext('2d', { willReadFrequently: true });
      // 손으로 쓴 것처럼 오른쪽을 살짝 올린다
      x.translate(size * .6, size * 1.5); x.rotate(-.045); x.font = px.font; x.fillStyle = paint; x.fillText(text, 0, 0); free(probe); const t = S.trim(c); free(c); return t && fit(t, w);
    }
    function fit(c, w) { const k = w / c.width, o = canvas(c.width * k, c.height * k), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); free(c); return o; }
    function seal(text, [shape, font], w, paint) {
      const W = shape === 'oval' ? w * .62 : w, c = canvas(W, w), x = c.getContext('2d'), line = w * .04, e = line / 2 + 1; x.strokeStyle = x.fillStyle = paint; x.lineWidth = line; x.beginPath();
      if (shape === 'square') x.roundRect(e, e, W - e * 2, w - e * 2, w * .06); else x.ellipse(W / 2, w / 2, W / 2 - e, w / 2 - e, 0, 0, 7); x.stroke();
      // 글자를 칸에 꽉 차게 늘린다. 둥근 도장은 모서리에 닿지 않게 안쪽 네모에 넣는다
      const [bw, bh] = shape === 'square' ? [W * .82, w * .82] : shape === 'oval' ? [W * .56, w * .74] : [W * .68, w * .68], ox = (W - bw) / 2, oy = (w - bh) / 2, size = 400; x.font = `800 ${size}px "${font}"`;
      for (const [t, cx, cy, cw, ch] of cells(text, shape)) { const m = x.measureText(t), l = m.actualBoundingBoxLeft, gw = l + m.actualBoundingBoxRight, up = m.actualBoundingBoxAscent, gh = up + m.actualBoundingBoxDescent, tw = cw * bw * .9, th = ch * bh * .9, kx = tw / gw, ky = Math.min(th / gh, kx * 2.2), kk = Math.min(kx, ky * 1.6); x.save(); x.translate(ox + (cx + cw / 2) * bw, oy + (cy + ch / 2) * bh); x.scale(kk, ky); x.fillText(t, l - gw / 2, up - gh / 2); x.restore(); }
      return c;
    }
    function photo() {
      if (art) free(art); art = null; if (!src) return; const c = canvas(src.width, src.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0); const i = x.getImageData(0, 0, c.width, c.height);
      if (!S.clear(i.data)) { S.lift(i.data, c.width, c.height, +$('cut').value / 100); x.putImageData(i, 0, 0); } art = S.trim(c); free(c); $('bad').hidden = !!art; $('bad').textContent = '남은 그림이 없어요. 지우는 정도를 줄여 보세요.';
    }
    const draw = w => mode === 'draw' ? (c => c && fit(c, w))(pad.any && pad.write()) : mode === 'photo' ? art && fit(S.trim(art), w) : !name() ? null : mode === 'name' ? words(name(), list()[pick.name], w, color()) : seal(sealText(name(), $('tail').checked), SEAL[pick.seal], Math.min(w, 1200), color());

    // ---- 화면 ----
    function show() {
      if (can) tell(''); now && free(now); now = draw(720) || null; $('empty').hidden = !!now; $('made').hidden = !now; $('undo').hidden = $('wipe').hidden = !pad.any; $('pad-area').classList.toggle('is-used', pad.any);
      $('empty').textContent = { draw: '왼쪽 칸에 손가락이나 마우스로 서명하세요', name: '이름을 쓰면 여러 글씨체로 보여 줘요', seal: '이름을 쓰면 도장으로 만들어 줘요', photo: '종이에 쓴 서명이나 도장을 찍어 넣으세요' }[mode];
      if (now) { const p = $('proof'); p.width = now.width; p.height = now.height; p.getContext('2d').drawImage(now, 0, 0); }
    }
    async function cards() {
      const my = ++turnNo, seal_ = mode === 'seal', box = $(seal_ ? 'seals' : 'names'), text = name(); box.hidden = !text; if (!text) { box.replaceChildren(); return show(); }
      await fonts(text + '인'); if (my !== turnNo) return; const all = seal_ ? SEAL : list();
      box.replaceChildren(...all.map((f, i) => { const b = document.createElement('button'), c = seal_ ? seal(sealText(text, $('tail').checked), f, 220, color()) : words(text, f, 360, color()); b.type = 'button'; b.className = 'sg-card'; b.setAttribute('aria-pressed', i === pick[mode]); b.setAttribute('aria-label', seal_ ? `${SHAPE[f[0]]} ${i % 2 + 1}` : `글씨체 ${i + 1}`); if (c) b.append(c); b.addEventListener('click', () => { pick[mode] = i; box.querySelectorAll('button').forEach((x, k) => x.setAttribute('aria-pressed', k === i)); show(); }); return b; })); show();
    }
    const again = () => { if (mode === 'draw') pad.paint(color()); if (mode === 'name' || mode === 'seal') cards(); else show(); };
    const seg = (id, v) => { $(id).value = v; document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
    let paint = 0; const pad = S.pad($('pad'), () => { cancelAnimationFrame(paint); paint = requestAnimationFrame(show); });
    $('mode').addEventListener('change', () => { mode = $('mode').value; for (const m of ['draw', 'name', 'seal', 'photo']) $('of-' + m).hidden = m !== mode; $('box-color').hidden = mode === 'photo'; if (said[mode]) seg('color', said[mode]); if (mode === 'seal' && !$('seal-name').value) $('seal-name').value = $('name').value; if (mode === 'name' && !$('name').value) $('name').value = $('seal-name').value; again(); });
    $('color').addEventListener('change', () => { said[mode] = color(); again(); }); let later; for (const id of ['name', 'seal-name']) $(id).addEventListener('input', () => { clearTimeout(later); later = setTimeout(cards, 180); }); $('tail').addEventListener('change', cards);
    $('undo').addEventListener('click', () => pad.undo()); $('wipe').addEventListener('click', () => pad.wipe()); let size = 0; const fitPad = () => { const w = $('pad').clientWidth; if (w && !pad.any && w !== size) { size = w; pad.wipe(); } }; new ResizeObserver(fitPad).observe($('pad')); fitPad();
    async function take(f) {
      if (!f) return; try { const b = await bitmap(f, kind(await head(f), f.name)), k = Math.min(1, 1600 / Math.max(b.width, b.height)); if (src) free(src); src = canvas(b.width * k, b.height * k); const x = src.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, src.width, src.height); b.close?.(); $('cut-set').hidden = false; photo(); show(); }
      catch (e) { console.error(e); $('bad').hidden = false; $('bad').textContent = '사진을 열지 못했어요. 다른 사진으로 해 주세요.'; }
    }
    $('shot').addEventListener('change', () => { take($('shot').files[0]); $('shot').value = ''; }); let turn = 0; $('cut').addEventListener('input', () => { cancelAnimationFrame(turn); turn = requestAnimationFrame(() => { photo(); show(); }); });
    addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (f) { document.querySelector('[data-seg=mode] [data-v=photo]').click(); take(f); } });
    const png = async () => { const c = draw(wide()), b = await encode(c, 'image/png'); free(c); return b; };
    $('get').addEventListener('click', async () => { if (now) save(await png(), (mode === 'seal' ? '도장' : '서명') + '.png'); });
    // 복사가 안 되는 브라우저에서는 단추 대신 까닭과 다른 길을 적는다
    $('copy').hidden = !can; if (!can) tell('이 브라우저는 그림을 복사하지 못해요. ' + other);
    $('copy').addEventListener('click', async () => { if (!now) return; const ok = await root.Label.copy(png); if (ok) root.Label.say($('copy'), '복사했어요'); tell(ok ? '문서에 붙여 넣으세요.' : '브라우저가 복사를 막았어요. ' + other); });
    show();
  };
  root.Signature = api;
})(typeof window !== 'undefined' ? window : globalThis);
