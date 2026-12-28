// QR코드 만들기. 넣은 내용은 QR 그림 안에 바로 담기고 서버로 가지 않는다.
(root => {
  const esc = s => s.replace(/([\\;,:"])/g, '\\$1'), v = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const web = s => /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : 'https://' + s;
  // 종류별로 휴대폰이 알아듣는 글로 바꾼다. 필수 칸이 비면 빈 글
  function payload(type, f) {
    const t = k => (f[k] || '').trim();
    if (type === 'link') { const s = t('link'); return s && web(s); }
    if (type === 'text') return f.text || '';
    if (type === 'wifi') return t('ssid') ? `WIFI:T:${f.pass ? 'WPA' : 'nopass'};S:${esc(t('ssid'))};${f.pass ? `P:${esc(f.pass)};` : ''}${f.hide ? 'H:true;' : ''};` : '';
    if (type === 'tel') return t('tel') ? 'tel:' + t('tel').replace(/[^\d+*#]/g, '') : '';
    if (type === 'card') return t('name') ? ['BEGIN:VCARD', 'VERSION:3.0', `N:${v(t('name'))};;;;`, `FN:${v(t('name'))}`, t('org') && `ORG:${v(t('org'))}`, t('job') && `TITLE:${v(t('job'))}`, t('phone') && `TEL;TYPE=CELL:${t('phone').replace(/[^\d+]/g, '')}`, t('mail') && `EMAIL:${v(t('mail'))}`, t('home') && `URL:${v(web(t('home')))}`, 'END:VCARD'].filter(Boolean).join('\r\n') : '';
    return '';
  }
  const C = root.Color || require('./color.js');
  // 바탕이 더 밝고 차이가 4배 넘어야 잘 읽힌다
  const readable = (ink, back) => C.light(back) > C.light(ink) && C.contrast(ink, back) >= 4;
  const path = (n, dark) => { let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (dark(y, x)) { let w = 1; while (x + w < n && dark(y, x + w)) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } return d; };
  // ---- 모양. 한 칸을 1로 보고 둘레에 네 칸을 비운다 ----
  const HOLE = .22, EDGE = 4;
  const box = (x, y, w, r) => r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${w - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${w - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z` : `M${x} ${y}h${w}v${w}h-${w}z`;
  const EYES = { square: [0, 0, 0], round: [2.2, 1.3, .9], circle: [3.5, 2.5, 1.5] };
  // 읽을 때 기준이 되는 작은 네모(버전 2부터)의 가운데 자리. 점으로 흩어 그리면 못 읽는 기기가 있어 언제나 이어 그린다
  function marks(n) {
    const v = (n - 17) / 4; if (v < 2) return []; const k = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2, at = [6]; for (let p = n - 7; at.length < k; p -= step) at.splice(1, 0, p);
    return at.flatMap(y => at.map(x => [x, y])).filter(([x, y]) => !((x === 6 && y === 6) || (x === 6 && y === n - 7) || (x === n - 7 && y === 6)));
  }
  /** dots: 점, eyes: 세 모서리의 큰 네모(겹친 곳을 비우는 evenodd로 칠한다). hole: 가운데 로고 자리를 비운다 */
  function shape(n, dark, { dot = 'square', eye = 'square', hole = false } = {}) {
    const all = n + EDGE * 2, from = all * (1 - HOLE) / 2 - EDGE, to = all * (1 + HOLE) / 2 - EDGE;
    const inHole = (x, y) => hole && x + 3 > from && x - 2 < to && y + 3 > from && y - 2 < to, small = dot === 'square' ? [] : marks(n).filter(([x, y]) => !inHole(x, y)), solid = new Set(small.flatMap(([x, y]) => Array.from({ length: 25 }, (_, i) => (y - 2 + Math.floor(i / 5)) * n + x - 2 + i % 5)));
    const on = (y, x) => y >= 0 && x >= 0 && y < n && x < n && dark(y, x) && !((y < 7 && (x < 7 || x >= n - 7)) || (y >= n - 7 && x < 7)) && !(hole && x + 1 > from && x < to && y + 1 > from && y < to) && !solid.has(y * n + x);
    let dots = '';
    if (dot === 'square') dots = path(n, on);
    else for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(y, x)) {
      const X = x + EDGE, Y = y + EDGE;
      if (dot === 'dot') { dots += `M${X + .02} ${Y + .5}a.48 .48 0 1 0 .96 0a.48 .48 0 1 0 -.96 0z`; continue; }
      // 이웃이 없는 모퉁이만 둥글린다. 이웃 쪽으로는 조금 겹쳐 실금이 안 보이게 한다
      const U = on(y - 1, x), D = on(y + 1, x), L = on(y, x - 1), R = on(y, x + 1), r = .5, l = X - (L ? .02 : 0), t = Y - (U ? .02 : 0), b = Y + 1 + (D ? .02 : 0), q = X + 1 + (R ? .02 : 0);
      const c = (free, ex, ey) => free ? `Q${ex[0]} ${ex[1]} ${ey[0]} ${ey[1]}` : `L${ex[0]} ${ex[1]}L${ey[0]} ${ey[1]}`;
      dots += `M${X + r} ${t}` + c(!U && !R, [q, t], [q, Y + r]) + c(!D && !R, [q, b], [X + r, b]) + c(!D && !L, [l, b], [l, Y + r]) + c(!U && !L, [l, t], [X + r, t]) + 'z';
    }
    const [a, b, c] = EYES[eye], eyes = [[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => box(x + EDGE, y + EDGE, 7, a) + box(x + EDGE + 1, y + EDGE + 1, 5, b) + box(x + EDGE + 2, y + EDGE + 2, 3, c)).join('') + small.map(([x, y]) => box(x + EDGE - 2, y + EDGE - 2, 5, 1.2) + box(x + EDGE - 1, y + EDGE - 1, 3, .6) + `M${x + EDGE} ${y + EDGE + .5}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0z`).join('');
    return { all, dots, eyes };
  }
  const LIMIT = 200, filled = text => text.split(/\r?\n/).filter(l => l.trim());
  /** 여러 개 한꺼번에: 한 줄에 '이름, 주소' 또는 주소만. 엑셀에서 두 칸을 복사하면 탭으로 나뉜다 */
  function lines(text) {
    return filled(text).slice(0, LIMIT).map((l, i) => {
      let name = '', value = l.trim(); const cut = l.includes('\t') ? l.indexOf('\t') : l.search(/[,，]/);
      if (cut > 0 && !/:\/\/|^www\.|^[\w-]+(\.[\w-]+)+\//i.test(l.slice(0, cut).trim())) { name = l.slice(0, cut).trim(); value = l.slice(cut + 1).trim(); }
      if (value && !/\s/.test(value) && /^[^:/?#]+\.[^.]{2,}/.test(value) && !/@/.test(value)) value = web(value);
      return { name: name || `QR ${i + 1}`, named: !!name, value };
    }).filter(x => x.value);
  }
  /** 만들지 못하고 빠진 줄을 알리는 글. 없으면 빈 글 */
  function missed(text) {
    const all = filled(text).length, more = Math.max(0, all - LIMIT), typing = !more && /[,，]\s*$/.test(text), empty = all - more - lines(text).length - typing; // 이름까지 쓰고 주소를 쓰려는 줄은 세지 않는다
    return [more && `한 번에 ${LIMIT}개까지 만들어서 뒤의 ${more}줄은 빠졌어요. 저장한 뒤 그 줄만 다시 넣어 주세요.`, empty && `이름만 있고 주소가 없는 ${empty}줄은 빠졌어요.`].filter(Boolean).join(' ');
  }
  const INKS = { '#000000': '검정', '#1c2742': '남색', '#1d4ed8': '파랑', '#0f766e': '청록', '#166534': '초록', '#b91c1c': '빨강', '#9d174d': '자주', '#6d28d9': '보라', '#7c2d12': '갈색' };
  const BACKS = { '#ffffff': '흰색', '#fff8e7': '아이보리', '#fef3c7': '연노랑', '#ffe4e6': '연분홍', '#e0f2fe': '하늘', '#dcfce7': '연두', '#ede9fe': '연보라', '#f3f4f6': '연회색' };
  const api = { payload, readable, path, shape, marks, lines, missed, LIMIT, HOLE, INKS, BACKS };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), L = root.Label, KEYS = ['link', 'text', 'ssid', 'pass', 'tel', 'name', 'org', 'job', 'phone', 'mail', 'home'], SAMPLE = 'https://tool.pangpang.me';
    let logo = null, now = [], turn = 0, timer, lost = '', warned = false;
    const ready = import('https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.mjs').then(m => { const q = m.default || m.qrcode; q.stringToBytes = s => [...new TextEncoder().encode(s)]; return q; });
    // 만든 QR을 그 자리에서 읽어 보는 부품. 처음 만들 때 받는다
    let reader; const read = () => reader ||= new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js'; e.onload = () => ok(root.jsQR); e.onerror = () => { reader = null; no(Error('jsqr')); }; document.head.append(e); });
    const style = () => ({ dot: $('dot').value, eye: $('eye').value, hole: !!logo }), clear = () => $('clear').checked, FONT = px => `700 ${px}px "Pretendard Variable", Pretendard, sans-serif`;
    function make(q, text, name = '') { const code = q(0, logo ? 'H' : 'M'); code.addData(text); code.make(); const n = code.getModuleCount(); return { n, text, name, say: name || $('say').value.trim(), ...shape(n, (r, c) => code.isDark(r, c), style()) }; }
    const tall = o => o.all * (o.say ? 1.13 : 1);
    function words(x, o, k) { // 아래에 넣는 글
      if (!o.say) return; let px = o.all * k * .1; x.font = FONT(px); const w = x.measureText(o.say).width, max = o.all * k * .9; if (w > max) { px = Math.max(o.all * k * .045, px * max / w); x.font = FONT(px); }
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = tone.value.ink; x.fillText(o.say, o.all * k / 2, o.all * k * 1.035, max);
    }
    function draw(c, o, px) {
      const k = Math.max(1, Math.round(px / o.all)), x = c.getContext('2d'), W = o.all * k; c.width = W; c.height = Math.round(tall(o) * k);
      if (!clear()) { x.fillStyle = tone.value.back; x.fillRect(0, 0, c.width, c.height); }
      x.fillStyle = tone.value.ink; x.setTransform(k, 0, 0, k, 0, 0); x.fill(new Path2D(o.dots)); x.fill(new Path2D(o.eyes), 'evenodd'); x.setTransform(1, 0, 0, 1, 0, 0);
      if (logo) { const b = W * HOLE * .9, s = Math.min(b / logo.w, b / logo.h); x.imageSmoothingQuality = 'high'; x.drawImage(logo.img, (W - logo.w * s) / 2, (W - logo.h * s) / 2, logo.w * s, logo.h * s); }
      words(x, o, k); return c;
    }
    const tone = C.mount($('tone'), { value: { ink: '#000000', back: '#ffffff' }, sets: { ink: INKS, back: BACKS }, change: () => run() });
    const cm = () => { const n = Number($('cm').value); return n >= 1 && n <= 100 ? n : 5; };
    const big = o => draw(document.createElement('canvas'), o, Math.min(5000, Math.max(1000, cm() * 118.11))); // 300dpi, 작아도 1,000점
    const png = o => L.png(big(o), cm() * 10), file = o => (o.name || 'QR코드').replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 60) || 'QR코드';
    function svg(o) {
      const h = tall(o); let pic = '';
      if (logo) { const c = document.createElement('canvas'), b = o.all * HOLE * .9, at = (o.all - b) / 2; c.width = logo.w; c.height = logo.h; c.getContext('2d').drawImage(logo.img, 0, 0, logo.w, logo.h); pic += `<image x="${at}" y="${at}" width="${b}" height="${b}" href="${c.toDataURL('image/png')}"/>`; }
      // 글은 글꼴이 없는 곳에서도 똑같이 보이게 그림으로 넣는다
      if (o.say) { const c = document.createElement('canvas'), k = 40; c.width = o.all * k; c.height = Math.round(o.all * .13 * k); const x = c.getContext('2d'); x.translate(0, -o.all * k * .97); words(x, o, k); pic += `<image x="0" y="${o.all * .97}" width="${o.all}" height="${c.height / k}" href="${c.toDataURL('image/png')}"/>`; }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${o.all} ${h}" width="${cm()}cm" height="${(cm() * h / o.all).toFixed(3)}cm">${clear() ? '' : `<rect width="${o.all}" height="${h}" fill="${tone.value.back}"/>`}<g fill="${tone.value.ink}"><path d="${o.dots}"${$('dot').value === 'square' ? ' shape-rendering="crispEdges"' : ''}/><path fill-rule="evenodd" d="${o.eyes}"/></g>${pic}</svg>`;
    }
    const short = t => t.length > 60 ? t.slice(0, 57) + '…' : t;
    const opens = (type, f) => type === 'link' ? `비추면 ${short(payload('link', f))} 열려요` : type === 'wifi' ? `비추면 와이파이 ‘${f.ssid.trim()}’에 연결돼요` : type === 'tel' ? `비추면 ${f.tel.trim()} 번호로 전화를 걸 수 있어요` : type === 'card' ? `비추면 ‘${f.name.trim()}’ 연락처를 저장할 수 있어요` : '비추면 쓴 글이 나와요';
    const tell = t => { $('status').textContent = [lost, t].filter(Boolean).join(' '); }, ok = t => { $('read').hidden = !t; $('read').lastElementChild.textContent = t; };
    /** 그린 그림을 다시 읽어 본다. 못 읽으면 알려 준다 */
    async function test(id, list, good) {
      let r; try { r = await read(); } catch (e) { return; } if (id !== turn) return;
      const bad = []; for (const o of list) { const c = draw(document.createElement('canvas'), o, 500), w = document.createElement('canvas'), x = w.getContext('2d', { willReadFrequently: true }); w.width = c.width; w.height = c.height; x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height); x.drawImage(c, 0, 0); const got = r(x.getImageData(0, 0, w.width, w.height).data, w.width, w.height); if (!got || new TextDecoder().decode(Uint8Array.from(got.binaryData)) !== o.text) bad.push(o); if (list.length > 20) { await new Promise(r => setTimeout(r)); if (id !== turn) return; } }
      if (id !== turn) return;
      if (bad.length) { ok(''); tell(list.length > 1 ? `읽어 보니 ${bad.length}개가 안 읽혀요: ${bad.slice(0, 3).map(o => o.name).join(', ')}. 색이나 모양을 바꿔 보세요.` : '읽어 보니 안 읽혀요. 색을 더 진하게 하거나 로고, 모양을 바꿔 보세요.'); } else ok(warned ? '' : good);
    }
    async function run() {
      const id = ++turn, type = $('type').value, many = type === 'bulk'; document.querySelectorAll('[data-kind]').forEach(e => { e.hidden = e.dataset.kind !== type; });
      $('logo-off').hidden = !logo; $('say-box').hidden = many; $('size-say').textContent = cm() + 'cm'; $('say-now').textContent = [logo && '로고', !many && $('say').value.trim() && '글'].filter(Boolean).join(', ');
      let q; try { [q] = await Promise.all([ready, document.fonts.load(FONT(20), '가').catch(() => {})]); } catch (e) { tell('QR 만드는 기능을 받지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'); return; } if (id !== turn) return;
      const f = { ...Object.fromEntries(KEYS.map(k => [k, $(k).value])), hide: $('hide').checked }, list = many ? lines($('bulk').value) : [], text = many ? '' : payload(type, f); let msg = '';
      now = []; try { now = many ? list.map(x => { const o = make(q, x.value, x.name); if (!$('names').checked) o.say = ''; return o; }) : text ? [make(q, text)] : []; } catch (e) { msg = many ? '너무 긴 줄이 있어요. 글을 줄여 주세요.' : '내용이 너무 길어요. 글을 줄여 주세요.'; now = []; }
      const has = !!now.length, sheet = many && has; $('acts').hidden = !has; $('empty').hidden = has; $('one-acts').hidden = many; $('many-acts').hidden = !many; $('qr').hidden = sheet; $('thumbs').hidden = !sheet; $('qr').classList.toggle('is-sample', !has); $('peek').hidden = !has;
      const first = now[0] || make(q, SAMPLE); draw($('qr'), first, 560); draw($('qr-mini'), first, 200); ok(''); $('qr').setAttribute('aria-label', has ? '만든 QR코드' : '보기로 그린 QR코드');
      if (sheet) { $('thumbs').replaceChildren(...now.slice(0, 12).map(o => { const c = draw(document.createElement('canvas'), o, 200); c.setAttribute('role', 'img'); c.setAttribute('aria-label', o.name); return c; })); $('sum').textContent = `QR ${now.length}개${now.length > 12 ? ' · 12개만 먼저 보여요' : ''}`; }
      if (has) {
        const need = Math.ceil(Math.max(...now.map(o => o.all)) * .4 / 5) / 2; // 한 칸이 0.4mm는 되어야 잘 찍힌다
        if (!clear() && !readable(tone.value.ink, tone.value.back)) msg = '색 차이가 작아서 안 읽힐 수 있어요. QR은 진하게, 바탕은 밝게 골라 주세요.';
        else if (clear() && C.contrast(tone.value.ink, '#ffffff') < 4) msg = '색이 옅어서 안 읽힐 수 있어요. 더 진한 색으로 골라 주세요.';
        else if (cm() < need) msg = `내용이 길어서 칸이 작아요. ${need}cm보다 크게 인쇄하세요.`;
        else if (type === 'link' && (/\s/.test(text) || !/^[^:]+:\/*[^/]*[.:]/.test(text))) msg = '주소가 맞는지 봐 주세요. 글을 담으려면 위에서 ‘글’을 고르세요.';
        clearTimeout(timer); timer = setTimeout(() => test(id, now, many ? `${now.length}개 모두 읽어서 확인했어요` : `읽어서 확인했어요. ${opens(type, f)}`), 300);
      }
      lost = many ? missed($('bulk').value) : ''; warned = !!msg; tell(msg);
    }
    document.querySelector('form').addEventListener('input', run);
    const busy = async (b, go) => { b.disabled = true; try { await go(); } catch (e) { console.error(e); tell('저장하지 못했어요. 다시 눌러 주세요.'); } b.disabled = false; }, act = (id, go) => $(id).addEventListener('click', () => now.length && busy($(id), go));
    const one = async () => L.save(await png(now[0]), 'QR코드.png'); act('png', one); act('png-mini', () => now.length > 1 ? zip() : one());
    act('svg', () => L.save(new Blob([svg(now[0])], { type: 'image/svg+xml' }), 'QR코드.svg'));
    act('copy', async () => L.say($('copy'), await L.copy(() => png(now[0])) ? '복사했어요' : '복사 안 됨'));
    const print = async () => { const h = cm() * 10 * Math.max(...now.map(o => tall(o) / o.all)), list = []; for (const o of now) { const c = big(o); list.push(c); } const g = await L.print(list, cm() * 10, h); tell(g.shrunk ? 'A4보다 커서 종이에 맞게 줄였어요.' : ''); }; act('print', print); act('print-all', print);
    const zip = async () => { const files = [], name = root.Papers.unique(); for (const [i, o] of now.entries()) { $('sum').textContent = `만드는 중 ${i + 1}/${now.length}`; files.push({ name: name(file(o), '.png'), bytes: new Uint8Array(await (await png(o)).arrayBuffer()) }); } L.save(new Blob(root.Papers.zip(files), { type: 'application/zip' }), `QR코드 ${now.length}개.zip`); $('sum').textContent = `QR ${now.length}개`; }; act('zip', zip);
    document.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => { $('say').value = $('say').value === b.dataset.say ? '' : b.dataset.say; run(); }));
    $('logo').addEventListener('change', async () => { const f = $('logo').files[0]; $('logo').value = ''; if (!f) return; try { const b = await createImageBitmap(f), k = Math.min(1, 600 / Math.max(b.width, b.height)); logo = { img: b, w: Math.max(1, Math.round(b.width * k)), h: Math.max(1, Math.round(b.height * k)) }; const c = document.createElement('canvas'), s = Math.min(1, 80 / Math.max(b.width, b.height)); c.width = Math.max(1, b.width * s); c.height = Math.max(1, b.height * s); const x = c.getContext('2d'); x.drawImage(b, 0, 0, c.width, c.height); tone.add(Object.fromEntries(C.top(x.getImageData(0, 0, c.width, c.height).data, 4).map((v, i) => [v, `로고 색 ${i + 1}`]))); } catch (e) { logo = null; await run(); tell('사진을 열지 못했어요. JPG나 PNG로 넣어 주세요.'); return; } run(); });
    $('logo-off').addEventListener('click', () => { logo = null; tone.add({}); run(); });
    addEventListener('pageshow', run); run();
  };
  root.QR = api;
})(globalThis);
