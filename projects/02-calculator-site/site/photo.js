// 사진 용량 줄이기와 형식 바꾸기. 셈은 화면 없이 검사한다(test-photo.js)
(root => {
  const node = typeof module !== 'undefined', P = node ? require('./papers.js') : root.Papers;
  const MOST = 16.7e6, LIMIT = 50, between = (v, a, b) => Math.min(b, Math.max(a, v));
  // 자주 쓰는 크기. 픽셀은 300DPI로 뽑았을 때의 크기다. 여권 413×531은 외교부 권장 크기
  const SHAPE = { free: {}, id: { r: 3.5 / 4.5, w: 413, cm: 3.5, say: '3.5 × 4.5cm' }, pass: { r: 3.5 / 4.5, w: 413, cm: 3.5, say: '3.5 × 4.5cm', must: true }, half: { r: 3 / 4, w: 354, cm: 3, say: '3 × 4cm' }, square: { r: 1 }, own: {} };
  // 사진(W×H)에서 비율 r로 자를 네모. x, y는 가운데 자리(0~1)
  function frame(W, H, r, zoom = 1, cx = .5, cy = .5) {
    let w = W, h = w / r; if (h > H) { h = H; w = h * r; } w /= zoom; h /= zoom;
    cx = between(cx, w / 2 / W, 1 - w / 2 / W); cy = between(cy, h / 2 / H, 1 - h / 2 / H);
    return { x: cx * W - w / 2, y: cy * H - h / 2, w, h, cx, cy };
  }
  // 용량 아래로 맞춘다. make(가로, 화질)은 size가 있는 결과를 준다. hold면 가로를 바꾸지 않는다
  async function fit(make, w, ratio, limit, hold) {
    if (!hold) w = Math.min(w, Math.ceil(Math.sqrt(limit / .015 / ratio))); // 이보다 크면 어차피 못 맞춘다
    for (;;) { const r = await P.bestQuality(q => make(w, q), limit, hold ? .1 : .6); if (r.size <= limit || hold || w < 80) return r; w = Math.round(w * between(Math.sqrt(limit / r.size) * .97, .5, .93)); }
  }
  // JPG의 조각들. 사진이 끝난 뒤에 붙은 것(움직이는 사진, 밝기 사진)은 버린다
  function parts(b) {
    if (b[0] !== 255 || b[1] !== 0xd8) return null; const list = []; let i = 2;
    for (;;) {
      while (b[i] === 255 && b[i + 1] === 255) i++;
      if (b[i] !== 255 || i + 1 >= b.length) return null; const m = b[i + 1]; if (m === 0xd9) { list.push({ m, a: i, z: i + 2 }); return list; }
      let z = i + 2 + (b[i + 2] << 8 | b[i + 3]); if (m === 0xda) while (z < b.length && !(b[z] === 255 && b[z + 1] !== 0 && !(b[z + 1] >= 0xd0 && b[z + 1] <= 0xd7) && b[z + 1] !== 255)) z++;
      if (!(z <= b.length)) return null; list.push({ m, a: i, z }); i = z;
    }
  }
  const word = (b, i, n = 5) => String.fromCharCode(...b.subarray(i, i + n));
  // 찍은 곳, 기기 이름 같은 덧붙은 정보를 뺀다. 화질은 그대로다. 눕혀 찍은 사진(방향 정보가 있는 것)은 다시 그려야 해서 null
  function clean(b) {
    const list = parts(b); if (!list) return null;
    for (const p of list) if (p.m === 0xe1 && word(b, p.a + 4, 4) === 'Exif') {
      const t = p.a + 10, le = b[t] === 0x49, u16 = i => le ? b[i] | b[i + 1] << 8 : b[i] << 8 | b[i + 1], u32 = i => le ? u16(i) + u16(i + 2) * 65536 : u16(i) * 65536 + u16(i + 2), d = t + u32(t + 4), n = d + 2 < p.z ? u16(d) : 0;
      for (let k = 0; k < n && d + 14 + k * 12 <= p.z; k++) if (u16(d + 2 + k * 12) === 0x112 && u16(d + 10 + k * 12) > 1) return null;
    }
    const keep = list.filter(p => !(p.m > 0xe0 && p.m <= 0xef && p.m !== 0xee && !(p.m === 0xe2 && word(b, p.a + 4, 3) === 'ICC')) && p.m !== 0xfe), out = new Uint8Array(2 + keep.reduce((n, p) => n + p.z - p.a, 0)); out.set([255, 0xd8]); let at = 2;
    for (const p of keep) { out.set(b.subarray(p.a, p.z), at); at += p.z - p.a; } return out;
  }
  // 인쇄 크기(DPI)를 적는다. 원서접수처럼 100DPI 이상을 보는 곳이 있다
  function dpi(b, n) {
    const has = b[2] === 255 && b[3] === 0xe0 && word(b, 6, 4) === 'JFIF', d = [1, n >> 8, n & 255, n >> 8, n & 255];
    if (has) { const o = b.slice(); o.set(d, 13); return o; }
    const o = new Uint8Array(b.length + 18); o.set([255, 0xd8, 255, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, ...d, 0, 0]); o.set(b.subarray(2), 20); return o;
  }
  const api = { SHAPE, frame, fit, parts, clean, dpi };
  if (node) { module.exports = api; return; }

  const I = P.inside, { kind, size, safeName, unique, zip } = P, $ = id => document.getElementById(id), TYPE = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const board = (w, h) => typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.convertToBlob ? new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) : I.canvas(w, h);
  const encode = (c, type, quality) => c.convertToBlob ? c.convertToBlob({ type, quality }) : I.encode(c, type, quality);
  root.Photo = () => {
    const items = []; let cur = null, live = null, adding = false, going = false, compare = null, timer = 0, frameId = 0, packing = false;
    const say = t => { $('status').textContent = t; }, val = id => $(id).value, shape = () => SHAPE[val('ratio')], px = id => { const v = Number(val(id)); return v || 0; };
    const type = () => val('job') === 'type' ? val('type') : 'jpg', limit = () => val('job') === 'type' ? 0 : Number(val('kb')) * 1000;
    const wrong = () => val('job') === 'size' && !(Number(val('kb')) >= 5) ? '용량은 5KB 이상으로 넣어 주세요.' : [px('px'), px('py')].some(v => v && !(v >= 30 && v <= 6000)) ? '픽셀은 30~6000으로 넣어 주세요.' : '';
    // 자를 비율. 가로와 세로를 다 적으면 그 비율을 따른다
    const ratio = it => px('px') && px('py') ? px('px') / px('py') : shape().r || it.w / it.h;
    const box = it => val('ratio') === 'own' && !(px('px') && px('py')) ? { x: it.own.x * it.w, y: it.own.y * it.h, w: it.own.w * it.w, h: it.own.h * it.h, own: true } : frame(it.w, it.h, ratio(it), it.zoom, it.cx, it.cy);
    const whole = (it, b = box(it)) => b.w > it.w - 1 && b.h > it.h - 1;
    const sign = it => { const b = box(it); return JSON.stringify([type(), limit(), val('ratio'), val('px'), val('py'), it.rot, b.x, b.y, b.w, b.h]); };

    // ---- 사진 열기 ----
    async function read(it) {
      let b = it.src ? await createImageBitmap(it.src, { imageOrientation: 'from-image' }) : null;
      if (!b) { try { b = await createImageBitmap(it.file, { imageOrientation: 'from-image' }); it.src = it.file; } catch (e) { if (it.kind !== 'heic') throw e; b = await I.bitmap(it.file, 'heic'); const c = board(b.width, b.height); c.getContext('2d').drawImage(b, 0, 0); it.src = await encode(c, 'image/jpeg', .95); c.width = c.height = 1; } }
      const k = Math.min(1, Math.sqrt(MOST / (b.width * b.height))); it.less = k < 1; if (k === 1 && !it.rot) return b;
      const side = it.rot % 180, w = b.width * k, h = b.height * k, c = board(side ? h : w, side ? w : h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.rotate(it.rot * Math.PI / 180); x.drawImage(b, -w / 2, -h / 2, w, h); b.close(); b = await createImageBitmap(c); c.width = c.height = 1; return b;
    }
    async function show(it) { if (live?.it === it && live.rot === it.rot) return; const b = await read(it); if (cur !== it) { b.close(); return; } live?.pic.close(); live = { it, rot: it.rot, pic: b }; }
    function thumb(it, b) { const k = 112 / Math.max(b.width, b.height), c = I.canvas(b.width * k, b.height * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); it.thumb = c; it.w = b.width; it.h = b.height; }

    // ---- 만들기 ----
    async function make(it, pic) {
      const b = box(it), s = shape(), fmt = type(), max = limit(), all = whole(it, b), both = px('px') && px('py'), rate = both ? px('py') / px('px') : b.h / b.w, set = px('px') || (px('py') ? Math.round(px('py') / rate) : 0);
      // 바꿀 것이 없으면 다시 줄이지 않고 덧붙은 정보만 뺀다
      if (fmt === 'jpg' && all && !set && !it.rot && it.jpg && !it.less && (!max || it.file.size <= max)) { const raw = clean(new Uint8Array(await it.file.arrayBuffer())); if (raw) return { blob: new Blob([raw], { type: TYPE.jpg }), w: it.w, h: it.h, ext: '.jpg', same: true }; }
      const hold = set || (s.w && (s.must || b.w >= s.w) ? s.w : 0); let W = hold || Math.max(1, Math.round(b.w)), had = null, tall = 0;
      const draw = w => { if (had?.width === w) return had; if (had) had.width = had.height = 1; tall = both ? px('py') : Math.max(1, Math.round(w * rate)); const c = had = board(w, tall), x = c.getContext('2d'); if (fmt === 'jpg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, tall); } x.imageSmoothingQuality = 'high'; x.drawImage(pic, b.x, b.y, b.w, b.h, 0, 0, w, tall); return c; };
      const made = async (w, q) => encode(draw(w), TYPE[fmt], q);
      let blob = max ? await fit(made, W, rate, max, !!hold) : await made(W, fmt === 'webp' ? .9 : .93); const w = had.width, h = tall; had.width = had.height = 1;
      const ext = blob.type === TYPE.webp ? '.webp' : blob.type === TYPE.png ? '.png' : '.jpg', cm = s.cm && !both; let print = 0;
      if (cm && ext === '.jpg') { print = Math.round(w / (s.cm / 2.54)); blob = new Blob([dpi(new Uint8Array(await blob.arrayBuffer()), print)], { type: TYPE.jpg }); }
      return { blob, w, h, ext, print, over: !!max && blob.size > max, big: w > b.w * 1.02 };
    }
    const left = () => items.filter(it => !it.bad && it.made?.sign !== sign(it));
    // 지금 보는 사진부터 만든다. 도중에 고른 것이 바뀌면 바뀐 것으로 다시 만든다
    async function work() {
      if (going || adding) return; const bad = wrong(); if (bad) { say(bad); $('done').hidden = true; return; } going = true;
      for (let list; (list = left()).length && !wrong();) {
        const it = list.includes(cur) ? cur : list[0], want = sign(it); if (items.length > 1) say(`사진 만드는 중 (${items.length - list.length + 1}/${items.length})`); else if (!it.made) say('사진 만드는 중'); foot();
        let pic = live?.it === it && live.rot === it.rot ? live.pic : null; const lent = !!pic;
        try { pic ||= await read(it); try { const m = await make(it, pic); m.sign = want; it.made = m; } finally { if (!lent) pic.close(); } }
        catch (e) { if (!lent || live?.pic === pic) { it.bad = true; /* 만드는 사이 다른 사진을 골라 그림이 닫혔으면 다시 만든다 */ $('errs').append(I.banner(it.name + ': 사진을 만들지 못했어요. 다른 사진으로 해 주세요.')); } }
        if (it === cur) { info(); if (compare) await twin(); }
        await new Promise(r => setTimeout(r));
      }
      going = false; say(wrong()); foot(); strip();
    }
    const later = (ms = 180) => { clearTimeout(timer); timer = setTimeout(work, ms); };

    // ---- 화면 ----
    function info() {
      const m = cur?.made; $('before').textContent = cur ? `${size(cur.file.size)} · ${cur.w} × ${cur.h}픽셀` + (m && items.length > 1 ? ` → ${size(m.blob.size)} · ${m.w} × ${m.h}픽셀` : '') : '';
    }
    function foot() {
      const ok = items.filter(i => i.made && !i.bad), all = !left().length && ok.length > 0, many = ok.length > 1, m = many ? null : ok[0]?.made; $('done').hidden = !ok.length || !!wrong() || !all && $('done').hidden; if ($('done').hidden) return;
      const sum = ok.reduce((n, i) => n + i.made.blob.size, 0), was = ok.reduce((n, i) => n + i.file.size, 0), cut = Math.min(99, Math.round((1 - sum / was) * 100)), less = cut > 0 ? ` · ${cut}% 줄었어요` : '';
      document.querySelector('#done .result-label').textContent = '완성된 사진'; $('out').textContent = many ? `${ok.length}장` : size(sum);
      $('detail').textContent = many ? `모두 ${size(sum)} · 원래 ${size(was)}${less}` : `${m.w} × ${m.h}픽셀 · ${m.ext.slice(1).toUpperCase()}${m.print ? ` · ${m.print}DPI` : ''}${less}`;
      const over = ok.filter(i => i.made.over).length, big = ok.filter(i => i.made.big).length, some = n => many ? `${n}장은 ` : '';
      const note = over ? `${some(over)}이 크기로는 용량을 맞출 수 없어요. 픽셀을 줄이거나 비워 주세요.` : big ? `${some(big)}원본보다 크게 늘려서 흐릴 수 있어요.` : type() === 'webp' && ok.some(i => i.made.ext !== '.webp') ? '이 브라우저는 WebP로 저장하지 못해서 PNG로 만들었어요. 크롬이나 엣지에서 해 주세요.' : m?.same && !less ? (limit() ? '이미 더 작은 사진이에요. 화질은 그대로 두고 찍은 곳 같은 정보만 뺐어요.' : '이미 JPG예요. 화질은 그대로 두고 찍은 곳 같은 정보만 뺐어요.') : '';
      $('note').hidden = !note; $('note').firstElementChild.textContent = note;
      $('get').textContent = many ? `${ok.length}장 모두 저장 (ZIP)` : '저장하기'; $('get').disabled = !all || packing; $('one').hidden = !many; $('one').disabled = !cur?.made || cur.made.sign !== sign(cur); $('send').hidden = !shares(ok); $('send').disabled = !all || packing;
    }
    function strip() {
      $('strip').hidden = items.length < 2; $('strip').replaceChildren(...items.map(it => { const b = I.el('button', 'cut-pic'); b.type = 'button'; b.title = it.name; b.setAttribute('aria-label', it.name + (it.bad ? ' (못 만듦)' : '')); b.setAttribute('aria-pressed', it === cur); b.append(it.thumb); b.addEventListener('click', () => pick(it)); return b; }));
      $('stage').hidden = !cur; if (!cur) $('done').hidden = true;
    }
    async function pick(it) { cur = it; strip(); setCompare(false); if (!it) { live?.pic.close(); live = null; return; } $('zoom').value = it.zoom; info(); foot(); try { await show(it); } catch (e) { say('사진을 다시 열지 못했어요.'); return; } if (cur === it) paint(); }
    const soon = () => { frameId ||= requestAnimationFrame(() => { frameId = 0; compare ? both() : paint(); }); };
    const v = $('view'); let seen = null;
    function paint() {
      const it = cur; if (!it || live?.it !== it) return; const b = box(it), all = whole(it, b) && !b.own, pad = b.own ? .03 : all ? 0 : .12, x = v.getContext('2d');
      // 자르는 네모 둘레로 잘려 나갈 곳을 흐리게 함께 보인다
      const r = b.own ? { x: -it.w * pad, y: -it.h * pad, w: it.w * (1 + 2 * pad), h: it.h * (1 + 2 * pad) } : { x: b.x - b.w * pad, y: b.y - b.h * pad, w: b.w * (1 + 2 * pad), h: b.h * (1 + 2 * pad) }, k = 1100 / Math.max(r.w, r.h); seen = { r, k };
      v.width = Math.round(r.w * k); v.height = Math.round(r.h * k); x.imageSmoothingQuality = 'high'; x.drawImage(live.pic, -r.x * k, -r.y * k, it.w * k, it.h * k);
      const q = { x: (b.x - r.x) * k, y: (b.y - r.y) * k, w: b.w * k, h: b.h * k }, t = 1100 / (v.clientHeight > v.clientWidth ? v.clientHeight : v.clientWidth || 1100);
      if (!all) { x.fillStyle = 'rgba(247,248,250,.76)'; x.beginPath(); x.rect(0, 0, v.width, v.height); x.rect(q.x, q.y, q.w, q.h); x.fill('evenodd'); x.lineWidth = 2 * t; x.strokeStyle = '#1c2742'; x.strokeRect(q.x, q.y, q.w, q.h); }
      if (b.own) for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.beginPath(); x.arc(q.x + q.w * a, q.y + q.h * c, 9 * t, 0, 7); x.fillStyle = '#1c2742'; x.fill(); x.lineWidth = 2 * t; x.strokeStyle = '#fff'; x.stroke(); }
      if (val('ratio') === 'pass' && !(px('px') && px('py'))) { const h = q.h * 3.4 / 4.5; x.setLineDash([8 * t, 6 * t]); x.beginPath(); x.ellipse(q.x + q.w / 2, q.y + q.h * .1 + h / 2, h * .37, h / 2, 0, 0, 7); x.lineWidth = 3 * t; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); x.lineWidth = 1.5 * t; x.strokeStyle = '#1c2742'; x.stroke(); x.setLineDash([]); }
      v.classList.toggle('is-still', all); info();
    }
    // 원본과 줄인 것을 한 자리에 겹쳐 놓고 가운데 선을 옮겨 본다
    async function twin() { const m = cur?.made; if (!compare || !m || compare.of === m) return; const b = await createImageBitmap(m.blob); if (!compare) { b.close(); return; } compare.pic?.close(); compare.pic = b; compare.of = m; both(); }
    function both() {
      const c = compare, it = cur; if (!c?.pic || live?.it !== it) return; const b = box(it), z = Number(val('look')), k = 1100 / Math.max(b.w, b.h), x = v.getContext('2d'); v.width = Math.round(b.w * k); v.height = Math.round(b.h * k); x.imageSmoothingQuality = 'high';
      const w = 1 / z; c.x = between(c.x, w / 2, 1 - w / 2); c.y = between(c.y, w / 2, 1 - w / 2); const l = c.x - w / 2, t = c.y - w / 2, at = Math.round(v.width * c.line);
      const put = (pic, X, Y, W, H, from, to) => { x.save(); x.beginPath(); x.rect(from, 0, to - from, v.height); x.clip(); x.drawImage(pic, X + l * W, Y + t * H, w * W, w * H, 0, 0, v.width, v.height); x.restore(); };
      put(live.pic, b.x, b.y, b.w, b.h, 0, at); put(c.pic, 0, 0, c.pic.width, c.pic.height, at, v.width); const s = v.width / (v.clientWidth || v.width); x.fillStyle = '#fff'; x.fillRect(at - 2 * s, 0, 4 * s, v.height); x.beginPath(); x.arc(at, v.height / 2, 14 * s, 0, 7); x.fill(); x.fillStyle = '#1c2742'; x.fillRect(at - .5 * s, 0, s, v.height); x.beginPath(); x.arc(at, v.height / 2, 5 * s, 0, 7); x.fill();
      $('was-say').textContent = `원본 ${size(it.file.size)}`; $('now-say').textContent = `${val('job') === 'type' ? '바꾼 것' : '줄인 것'} ${size(it.made.blob.size)}`; v.classList.remove('is-still');
    }
    function setCompare(on) { if (!on) { compare?.pic?.close(); compare = null; } else compare = { x: .5, y: .5, line: .5 }; $('compare').setAttribute('aria-pressed', !!on); $('tags').hidden = !on; $('look-box').hidden = !on; $('zoom-box').hidden = on || val('ratio') === 'own'; if (on) { $('look').value = 1; twin(); } else if (cur) paint(); }

    // ---- 손으로 옮기기 ----
    let hold = null;
    root.Touch.pan(v, {
      down: e => {
        if (!cur || live?.it !== cur) return false; const r = v.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; hold = {};
        if (compare) { hold.line = Number(val('look')) === 1 || Math.abs(fx - compare.line) * r.width < 28; if (hold.line) { compare.line = between(fx, .02, .98); soon(); } return; }
        const b = box(cur); if (b.own) { const o = cur.own, ux = (seen.r.x + fx * seen.r.w) / cur.w, uy = (seen.r.y + fy * seen.r.h) / cur.h, near = (a, c, n) => Math.abs(a - c) * n < 26; hold.l = near(ux, o.x, r.width); hold.r = !hold.l && near(ux, o.x + o.w, r.width); hold.t = near(uy, o.y, r.height); hold.b = !hold.t && near(uy, o.y + o.h, r.height); }
        else if (whole(cur, b)) return false;
      },
      move: (dx, dy) => {
        const r = v.getBoundingClientRect(), fx = dx / r.width, fy = dy / r.height, it = cur; if (!it) return;
        if (compare) { if (hold.line) compare.line = between(compare.line + fx, .02, .98); else { const z = Number(val('look')); compare.x -= fx / z; compare.y -= fy / z; } soon(); return; }
        const b = box(it), gx = fx * seen.r.w / it.w, gy = fy * seen.r.h / it.h; if (b.own) { const o = it.own, L = o.x, T = o.y, R = L + o.w, B = T + o.h, m = .05; if (hold.l || hold.r || hold.t || hold.b) { const l = hold.l ? between(L + gx, 0, R - m) : L, t = hold.t ? between(T + gy, 0, B - m) : T, rr = hold.r ? between(R + gx, L + m, 1) : R, bb = hold.b ? between(B + gy, T + m, 1) : B; it.own = { x: l, y: t, w: rr - l, h: bb - t }; } else { o.x = between(L + gx, 0, 1 - o.w); o.y = between(T + gy, 0, 1 - o.h); } }
        else { it.cx = b.cx - gx; it.cy = b.cy - gy; const n = box(it); it.cx = n.cx; it.cy = n.cy; } soon(); later();
      },
      pinch: k => { if (!cur) return; const id = compare ? 'look' : 'zoom', e = $(id); if (id === 'zoom' && box(cur).own) return; e.value = Number(e.value) * k; if (id === 'zoom') { cur.zoom = Number(e.value); later(); } soon(); }
    });
    v.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !cur) return; e.preventDefault(); if (compare) compare.line = between(compare.line + d[0] * .03, .02, .98); else if (box(cur).own) { const o = cur.own; o.x = between(o.x + d[0] * .01, 0, 1 - o.w); o.y = between(o.y + d[1] * .01, 0, 1 - o.h); later(); } else { cur.cx += d[0] * .01; cur.cy += d[1] * .01; const n = box(cur); cur.cx = n.cx; cur.cy = n.cy; later(); } soon(); });
    $('zoom').addEventListener('input', () => { if (cur) { cur.zoom = Number(val('zoom')); soon(); later(); } }); $('look').addEventListener('input', soon);
    $('compare').addEventListener('click', () => setCompare(!compare));
    $('turn').addEventListener('click', async () => { const it = cur; if (!it || adding) return; it.rot = (it.rot + 90) % 360; it.cx = it.cy = .5; it.own = { x: 0, y: 0, w: 1, h: 1 }; it.made = null; [it.w, it.h] = [it.h, it.w]; const o = it.thumb, c = I.canvas(o.height, o.width), x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI / 2); x.drawImage(o, -o.width / 2, -o.height / 2); it.thumb = c; await pick(it); later(0); });
    $('del').addEventListener('click', () => { const i = items.indexOf(cur); if (i < 0 || adding) return; items.splice(i, 1); say(''); pick(items[Math.min(i, items.length - 1)] || null); foot(); });

    // ---- 고르기 ----
    function ways() {
      const t = val('job') === 'type', s = shape(); $('kb-box').hidden = t; $('type-box').hidden = !t; $('shape-say').textContent = val('ratio') === 'pass' ? '점선은 머리 크기예요. 머리끝부터 턱까지 맞추세요.' : s.say || (val('ratio') === 'own' ? '네모의 모서리를 끌어 자르세요.' : ''); $('zoom-box').hidden = !!compare || val('ratio') === 'own';
      const b = cur && !wrong() ? box(cur) : null, w = px('px'), h = px('py'); $('px').placeholder = b && h ? Math.round(h * b.w / b.h) : '자동'; $('py').placeholder = b && w ? Math.round(w * b.h / b.w) : '자동';
    }
    const change = e => { const id = e?.target?.id; if (id === 'px' && val('px') && (shape().r || val('ratio') === 'own')) $('py').value = ''; if (id === 'py' && val('py') && (shape().r || val('ratio') === 'own')) $('px').value = ''; if (id === 'ratio' && (shape().r || val('ratio') === 'own')) $('px').value = $('py').value = ''; ways(); if (!cur) return; soon(); if (compare) both(); later(); };
    ['job', 'type', 'ratio', 'kb', 'px', 'py'].forEach(id => $(id).addEventListener('input', change)); document.querySelectorAll('[data-for]').forEach(b => b.addEventListener('click', change));

    I.drop(async files => {
      if (adding || !files.length) return; adding = true; $('errs').replaceChildren(); const bad = t => $('errs').append(I.banner(t)); let first = null;
      for (const [n, f] of files.entries()) {
        if (items.length >= LIMIT) { bad(`한 번에 ${LIMIT}장까지 넣을 수 있어요.`); break; } say(files.length > 1 ? `사진 여는 중 (${n + 1}/${files.length})` : '사진 여는 중');
        try {
          const top = await I.head(f); let t = kind(top, f.name); if (t === 'unknown' && /^ftypavi[fs]/.test(word(top, 4, 8))) t = 'image'; if (t !== 'image' && t !== 'heic') throw new I.Say(t === 'pdf' ? 'PDF는 PDF 용량 줄이기에서 줄여 주세요.' : '사진 파일만 넣을 수 있어요.');
          const it = { file: f, kind: t, name: f.name, jpg: top[0] === 255 && top[1] === 0xd8, rot: 0, zoom: 1, cx: .5, cy: .5, own: { x: 0, y: 0, w: 1, h: 1 } }, b = await read(it); thumb(it, b); items.push(it); if (!first) { first = cur = it; live?.pic.close(); live = { it, rot: 0, pic: b }; strip(); $('zoom').value = 1; setCompare(false); } else b.close();
        } catch (e) { bad(f.name + ': ' + (e instanceof I.Say ? e.message : '사진을 열지 못했어요. 다른 사진으로 해 주세요.')); }
      }
      adding = false; say(''); strip(); ways(); paint(); work();
    });

    // ---- 저장 ----
    const called = it => safeName(it.name.replace(/\.[^.]+$/, ''), '사진'), tail = it => (val('job') === 'size' ? '_' + Math.round(it.made.blob.size / 1000) + 'KB' : ''), ready = () => items.filter(i => i.made && !i.bad);
    const one = it => { if (it?.made) I.save(it.made.blob, called(it) + tail(it) + it.made.ext); };
    const files = list => { const name = unique(); return list.map(it => new File([it.made.blob], name(called(it), it.made.ext), { type: it.made.blob.type })); };
    // 휴대폰에서는 사진 앱으로 바로 보낸다
    const shares = list => matchMedia('(pointer: coarse)').matches && list.length > 0 && !!navigator.canShare?.({ files: files(list.slice(0, 1)) });
    $('get').addEventListener('click', async () => {
      const ok = ready(); if (packing || !ok.length) return; if (ok.length === 1) return one(ok[0]); packing = true; foot();
      try { const list = []; for (const f of files(ok)) list.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }); const z = new Blob(zip(list), { type: 'application/zip' }); I.save(z, `사진 ${ok.length}장.zip`); say(`${ok.length}장을 저장했어요.`); } catch (e) { say('저장하지 못했어요. 사진 수를 줄여 다시 해 주세요.'); }
      packing = false; foot();
    });
    $('one').addEventListener('click', () => one(cur)); $('send').addEventListener('click', async () => { try { await navigator.share({ files: files(ready()) }); } catch (e) { if (e.name !== 'AbortError') say('보내지 못했어요. 저장하기를 눌러 주세요.'); } });
    if (location.hash === '#jpg') document.querySelector('[data-seg=job] [data-v=type]').click();
    addEventListener('resize', soon); ways(); strip(); root.PhotoUI = { items, get cur() { return cur; }, get busy() { return going || adding; } };
  };
})(globalThis);
