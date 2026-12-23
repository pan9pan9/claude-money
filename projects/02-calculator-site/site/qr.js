// QR코드 만들기. 넣은 내용은 QR 그림 안에 바로 담기고 서버로 가지 않는다.
(root => {
  const esc = s => s.replace(/([\\;,:"])/g, '\\$1'), v = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  // 종류별로 휴대폰이 알아듣는 글로 바꾼다. 필수 칸이 비면 빈 글
  function payload(type, f) {
    const t = k => (f[k] || '').trim();
    if (type === 'link') { const s = t('link'); return s && !/^[a-z][a-z0-9+.-]*:/i.test(s) ? 'https://' + s : s; }
    if (type === 'text') return f.text || '';
    if (type === 'wifi') return t('ssid') ? `WIFI:T:${f.pass ? 'WPA' : 'nopass'};S:${esc(t('ssid'))};${f.pass ? `P:${esc(f.pass)};` : ''};` : '';
    if (type === 'tel') return t('tel') ? 'tel:' + t('tel').replace(/[^\d+*#]/g, '') : '';
    if (type === 'card') return t('name') ? ['BEGIN:VCARD', 'VERSION:3.0', `N:${v(t('name'))};;;;`, `FN:${v(t('name'))}`, t('org') && `ORG:${v(t('org'))}`, t('job') && `TITLE:${v(t('job'))}`, t('phone') && `TEL;TYPE=CELL:${t('phone').replace(/[^\d+]/g, '')}`, t('mail') && `EMAIL:${v(t('mail'))}`, 'END:VCARD'].filter(Boolean).join('\r\n') : '';
    return '';
  }
  const C = root.Color || require('./color.js');
  // 바탕이 더 밝고 차이가 4배 넘어야 잘 읽힌다
  const readable = (ink, back) => C.light(back) > C.light(ink) && C.contrast(ink, back) >= 4;
  const path = (n, dark) => { let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (dark(y, x)) { let w = 1; while (x + w < n && dark(y, x + w)) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } return d; };
  const INKS = { '#000000': '검정', '#1c2742': '남색', '#1d4ed8': '파랑', '#0f766e': '청록', '#166534': '초록', '#b91c1c': '빨강', '#9d174d': '자주', '#6d28d9': '보라', '#7c2d12': '갈색' };
  const BACKS = { '#ffffff': '흰색', '#fff8e7': '아이보리', '#fef3c7': '연노랑', '#ffe4e6': '연분홍', '#e0f2fe': '하늘', '#dcfce7': '연두', '#ede9fe': '연보라', '#f3f4f6': '연회색' };
  const api = { payload, readable, path, INKS, BACKS };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), KEYS = ['link', 'text', 'ssid', 'pass', 'tel', 'name', 'org', 'job', 'phone', 'mail'];
    let logo = null, now = null, url;
    const ready = import('https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.mjs').then(m => { const q = m.default || m.qrcode; q.stringToBytes = s => [...new TextEncoder().encode(s)]; return q; });
    const save = (blob, name) => { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };
    const HOLE = .22;
    function draw(c, px) {
      const all = now.n + 8, k = Math.max(1, Math.floor(px / all)), x = c.getContext('2d'); c.width = c.height = all * k;
      x.fillStyle = now.back; x.fillRect(0, 0, c.width, c.height); x.fillStyle = now.ink; x.setTransform(k, 0, 0, k, 0, 0); x.fill(new Path2D(now.d)); x.setTransform(1, 0, 0, 1, 0, 0);
      if (logo) { const b = c.width * HOLE, p = b * .1, s = Math.min((b - p * 2) / logo.w, (b - p * 2) / logo.h); x.fillStyle = now.back; x.fillRect((c.width - b) / 2, (c.width - b) / 2, b, b); x.imageSmoothingQuality = 'high'; x.drawImage(logo.img, (c.width - logo.w * s) / 2, (c.width - logo.h * s) / 2, logo.w * s, logo.h * s); }
      return c;
    }
    const tone = C.mount($('tone'), { value: { ink: '#000000', back: '#ffffff' }, sets: { ink: INKS, back: BACKS }, change: () => run() });
    async function run() {
      const type = $('type').value; document.querySelectorAll('[data-kind]').forEach(e => { e.hidden = e.dataset.kind !== type; });
      const text = payload(type, Object.fromEntries(KEYS.map(k => [k, $(k).value]))); $('logo-off').hidden = !logo;
      let q; try { q = await ready; } catch (e) { $('status').textContent = 'QR 만드는 기능을 받지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'; return; }
      now = null; let msg = '';
      if (text) try { const code = q(0, logo ? 'H' : 'M'); code.addData(text); code.make(); const n = code.getModuleCount(); now = { n, d: path(n, (r, c) => code.isDark(r, c)), ...tone.value, text }; } catch (e) { msg = '내용이 너무 길어요. 글을 줄여 주세요.'; }
      $('made').hidden = !now; $('empty').hidden = !!now || !!msg;
      if (now) { draw($('qr'), 480); if (!readable(now.ink, now.back)) msg = '색 차이가 작아서 안 읽힐 수 있어요. QR은 진하게, 바탕은 밝게 골라 주세요.'; else if (now.n > 73) msg = '내용이 길어서 칸이 작아요. 인쇄할 때는 크게 쓰세요.'; }
      $('status').textContent = msg;
    }
    document.querySelector('form').addEventListener('input', run);
    $('png').addEventListener('click', () => { if (now) draw(document.createElement('canvas'), Number($('px').value)).toBlob(b => save(b, 'QR코드.png'), 'image/png'); });
    $('svg').addEventListener('click', () => {
      if (!now) return; const n = now.n + 8, b = n * HOLE, p = b * .1; let pic = '';
      if (logo) { const c = document.createElement('canvas'); c.width = logo.w; c.height = logo.h; c.getContext('2d').drawImage(logo.img, 0, 0, logo.w, logo.h); pic = `<rect x="${(n - b) / 2}" y="${(n - b) / 2}" width="${b}" height="${b}" fill="${now.back}"/><image x="${(n - b) / 2 + p}" y="${(n - b) / 2 + p}" width="${b - p * 2}" height="${b - p * 2}" href="${c.toDataURL('image/png')}"/>`; }
      save(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="1024" height="1024" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${now.back}"/><path fill="${now.ink}" d="${now.d}"/>${pic}</svg>`], { type: 'image/svg+xml' }), 'QR코드.svg');
    });
    $('logo').addEventListener('change', async () => { const f = $('logo').files[0]; $('logo').value = ''; if (!f) return; try { const b = await createImageBitmap(f), k = Math.min(1, 600 / Math.max(b.width, b.height)); logo = { img: b, w: Math.round(b.width * k), h: Math.round(b.height * k) }; const c = document.createElement('canvas'), s = Math.min(1, 80 / Math.max(b.width, b.height)); c.width = Math.max(1, b.width * s); c.height = Math.max(1, b.height * s); const x = c.getContext('2d'); x.drawImage(b, 0, 0, c.width, c.height); tone.add(Object.fromEntries(C.top(x.getImageData(0, 0, c.width, c.height).data, 4).map((v, i) => [v, `로고 색 ${i + 1}`]))); } catch (e) { logo = null; $('status').textContent = '사진을 열지 못했어요. JPG나 PNG로 넣어 주세요.'; return; } run(); });
    $('logo-off').addEventListener('click', () => { logo = null; tone.add({}); run(); });
    run();
  };
  root.QR = api;
})(globalThis);
