// 색 고르기 공통 부품. HTML은 build.js의 colorPicker(), 움직임은 Color.mount(). 다른 스크립트보다 먼저 불러온다
(root => {
  const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // #1c2742, 1c2742, #abc, "28, 39, 66", rgb(28 39 66)을 읽는다. 아니면 null
  function parse(t) {
    const s = t.trim().toLowerCase(), m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
    if (m) return '#' + (m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1]);
    const n = /^(?:rgb\()?\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/.exec(s), v = n && n.slice(1).map(Number);
    return v && v.every(x => x < 256) ? hex(...v) : null;
  }
  // 그림에서 많이 쓴 색을 서로 다른 것만 n개. 투명한 점은 뺀다
  function top(d, n) {
    const box = new Map(), out = [];
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const k = d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4, b = box.get(k) || [0, 0, 0, 0]; b[0]++; for (let j = 0; j < 3; j++) b[j + 1] += d[i + j]; box.set(k, b); }
    for (const b of [...box.values()].sort((a, c) => c[0] - a[0])) { const c = b.slice(1).map(v => Math.round(v / b[0])); if (out.every(o => o.reduce((a, v, i) => a + Math.abs(v - c[i]), 0) > 90)) out.push(c); if (out.length === n) break; }
    return out.map(c => hex(...c));
  }
  const light = h => { const [r, g, b] = rgb(h).map(v => v / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  // 두 색의 밝기 차이. 글자는 4.5 넘어야 잘 읽힌다
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const api = { hex, rgb, parse, top, light, contrast };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // 화면 스포이드가 되는 브라우저는 그것을 쓰고, 안 되면 그림(없으면 고른 사진)을 띄워 눌러서 고른다
  api.pick = async source => {
    if (root.EyeDropper) try { return (await new EyeDropper().open()).sRGBHex.toLowerCase(); } catch (e) { return null; }
    let pic = source;
    if (!pic) {
      const f = await new Promise(r => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.addEventListener('change', () => r(i.files[0])); i.addEventListener('cancel', () => r(null)); i.click(); });
      if (!f) return null; try { pic = await createImageBitmap(f); } catch (e) { return null; }
    }
    const d = document.createElement('dialog'), c = document.createElement('canvas'), k = Math.min(1, 1400 / Math.max(pic.width, pic.height)); let color = null;
    c.width = Math.max(1, pic.width * k); c.height = Math.max(1, pic.height * k); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0, c.width, c.height);
    d.className = 'picker'; d.setAttribute('aria-label', '그림에서 색 고르기');
    d.innerHTML = '<p>원하는 색을 누르세요</p><div class="picker-acts"><i class="dot"></i><button type="button" class="ds-button ds-button--medium ds-button--primary" disabled>이 색 쓰기</button><button type="button" class="ds-button ds-button--medium ds-button--ghost">취소</button></div>';
    const [use, no] = d.querySelectorAll('button'); d.firstChild.after(c); document.body.append(d);
    const at = e => { const r = c.getBoundingClientRect(), px = Math.floor((e.clientX - r.left) / r.width * c.width), py = Math.floor((e.clientY - r.top) / r.height * c.height); if (px < 0 || py < 0 || px >= c.width || py >= c.height) return; const v = x.getImageData(px, py, 1, 1).data; if (v[3] < 200) return; color = hex(v[0], v[1], v[2]); d.querySelector('.dot').style.background = color; use.disabled = false; };
    c.addEventListener('pointerdown', at); c.addEventListener('pointermove', e => { if (e.buttons) at(e); });
    return new Promise(r => { let ok = false; use.addEventListener('click', () => { ok = true; d.close(); }); no.addEventListener('click', () => d.close()); d.addEventListener('close', () => { d.remove(); r(ok ? color : null); }); d.showModal(); });
  };
  // value: { 자리: 색 }, sets: { 자리: { 색: 이름 } }, change(색, 자리, more): more는 색판을 끄는 중이라는 뜻, source(): 스포이드로 고를 그림
  api.mount = (box, { value, sets, change = () => {}, source = () => null }) => {
    const $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)], dots = $('[data-dots]'), wheel = $('[data-wheel]'), code = $('[data-hex]'), parts = all('[data-rgb]');
    let side = Object.keys(value)[0], extra = {}, more = false;
    // every가 아니면 지금 쓰고 있는 칸은 건드리지 않는다
    function paint(every) {
      const cur = value[side], set = { ...sets[side], ...extra }, live = every === true ? null : document.activeElement, had = dots.contains(document.activeElement);
      all('[data-side]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.side === side); b.querySelector('i').style.background = value[b.dataset.side]; });
      dots.replaceChildren(...Object.entries(set).map(([c, name]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.style.background = c; b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', c === cur); b.addEventListener('click', () => put(c)); return b; }));
      if (had) (dots.querySelector('[aria-pressed=true]') || dots.firstChild)?.focus();
      wheel.parentNode.style.setProperty('--now', cur); wheel.parentNode.classList.toggle('is-on', !(cur in set));
      if (wheel !== live || !more) wheel.value = cur; if (code !== live) code.value = cur;
      parts.forEach((e, i) => { if (e !== live) e.value = rgb(cur)[i]; });
    }
    const put = (c, going = false) => { if (!c || (c === value[side] && !going)) return paint(); value[side] = c; paint(); change(c, side, going); };
    // 바깥 폼의 다시 계산과 겹치지 않게 여기서 멈춘다
    box.addEventListener('input', e => {
      e.stopPropagation(); const t = e.target;
      if (t === wheel) { const going = more; more = true; put(t.value, going); }
      else if (t === code) { if (/^#?[0-9a-f]{6}$/i.test(t.value.trim())) put(parse(t.value)); }
      else { const v = parts.map(i => i.value === '' ? NaN : Number(i.value)); if (v.every(n => Number.isInteger(n) && n >= 0 && n < 256)) put(hex(...v)); }
    });
    box.addEventListener('change', e => { if (e.target === wheel) more = false; if (e.target === code) put(parse(code.value)); paint(true); });
    box.addEventListener('focusout', e => { if (e.target.matches('input')) setTimeout(() => paint()); });
    all('[data-side]').forEach(b => b.addEventListener('click', () => { side = b.dataset.side; paint(); }));
    $('[data-drop]').addEventListener('click', async () => put(await api.pick(source())));
    paint();
    return {
      value,
      // 밖에서 색을 바꿀 때. change는 부르지 않는다
      set(c, where = side) { value[where] = c; paint(); },
      show(set, c) { sets[side] = set; value[side] = c; paint(); },
      add(list) { extra = list; paint(); },
    };
  };
  root.Color = api;
})(globalThis);
