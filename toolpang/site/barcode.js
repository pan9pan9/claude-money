// 바코드. 번호를 보고 종류를 고르고, 검사 숫자를 셈하고, 막대 자리를 mm로 낸다. 그리기와 화면은 barcode-ui.js, 읽어서 확인하기는 barcode-read.js
(root => {
  // 규격의 100% 크기. x: 가장 가는 막대(mm), h: 막대 높이(mm), min~max: 줄이고 키울 수 있는 폭(%)
  const KINDS = {
    ean13: { name: 'EAN-13', use: '상품 바코드', x: .33, h: 22.85, min: 80, max: 200 },
    ean8: { name: 'EAN-8', use: '작은 상품 바코드', x: .33, h: 18.23, min: 80, max: 200 },
    upca: { name: 'UPC-A', use: '북미 상품 바코드', x: .33, h: 22.85, min: 80, max: 200 },
    itf14: { name: 'ITF-14', use: '박스 바코드', x: 1.016, h: 31.75, min: 50, max: 100 },
    code128: { name: 'CODE128', use: '숫자·영문 바코드', x: .33, h: 15, min: 60, max: 200 },
    code39: { name: 'CODE39', use: '숫자·영문 대문자 바코드', x: .33, h: 15, min: 60, max: 200 },
    codabar: { name: 'CODABAR', use: '도서관·택배에서 쓰는 숫자 바코드', x: .33, h: 15, min: 60, max: 200 }
  };
  const LONG = 60, bad = (error, more = {}) => ({ error, ...more });

  /** 검사 숫자. 오른쪽부터 3, 1을 번갈아 곱해 더하고 10의 배수까지 모자란 만큼 */
  const digit = body => (10 - [...body].reverse().reduce((n, c, i) => n + c * (i % 2 ? 1 : 3), 0) % 10) % 10;
  const good = d => digit(d.slice(0, -1)) === Number(d.at(-1));

  // ---- EAN·UPC. 숫자 하나는 막대와 틈 네 개, 폭을 더하면 7 ----
  const L = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'], G = L.map(s => [...s].reverse().join(''));
  const SIDE = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']; // 13자리의 맨 앞 숫자는 왼쪽 여섯 숫자의 모양으로 나타낸다
  const ean13 = d => '111' + [...d.slice(1, 7)].map((c, i) => (SIDE[d[0]][i] === 'L' ? L : G)[c]).join('') + '11111' + [...d.slice(7)].map(c => L[c]).join('') + '111';
  const ean8 = d => '111' + [...d.slice(0, 4)].map(c => L[c]).join('') + '11111' + [...d.slice(4)].map(c => L[c]).join('') + '111';

  // ---- ITF. 두 숫자가 막대와 틈으로 맞물린다. 넓은 것은 2.5배 ----
  const TWO = ['00110', '10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010'];
  function itf(d) { const w = [1, 1, 1, 1]; for (let i = 0; i < d.length; i += 2) for (let j = 0; j < 5; j++) w.push(TWO[d[i]][j] === '1' ? 2.5 : 1, TWO[d[i + 1]][j] === '1' ? 2.5 : 1); return [...w, 2.5, 1, 1]; }

  // ---- CODE128. 값 0~102는 글자, 103~105는 시작, 106은 끝 ----
  const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  /** B(글자 하나씩)와 C(숫자 두 개씩) 가운데 가장 짧은 길을 찾는다 */
  function values(s) {
    const n = s.length, best = [], INF = 1e9, two = i => /^\d\d$/.test(s.slice(i, i + 2)); best[n] = { B: [0], C: [0] };
    for (let i = n - 1; i >= 0; i--) { // [남은 길이, 다음 할 일]
      const b = 1 + best[i + 1].B[0], c = two(i) ? 1 + best[i + 2].C[0] : INF;
      best[i] = { B: b <= 1 + c ? [b, 'take'] : [1 + c, 'turn'], C: c <= 1 + b ? [c, 'take'] : [1 + b, 'turn'] };
    }
    let set = best[0].C[0] < best[0].B[0] ? 'C' : 'B', i = 0; const out = [set === 'C' ? 105 : 104];
    while (i < n) { if (best[i][set][1] === 'turn') { set = set === 'B' ? 'C' : 'B'; out.push(set === 'C' ? 99 : 100); } if (set === 'C') { out.push(Number(s.slice(i, i + 2))); i += 2; } else out.push(s.charCodeAt(i++) - 32); }
    return [...out, out.reduce((n, v, i) => n + v * (i || 1), 0) % 103, 106];
  }

  // ---- CODE39, CODABAR. n은 가는 것, w는 넓은 것(3배) ----
  const C39 = Object.fromEntries('0nnnwwnwnn 1wnnwnnnnw 2nnwwnnnnw 3wnwwnnnnn 4nnnwwnnnw 5wnnwwnnnn 6nnwwwnnnn 7nnnwnnwnw 8wnnwnnwnn 9nnwwnnwnn Awnnnnwnnw Bnnwnnwnnw Cwnwnnwnnn Dnnnnwwnnw Ewnnnwwnnn Fnnwnwwnnn Gnnnnnwwnw Hwnnnnwwnn Innwnnwwnn Jnnnnwwwnn Kwnnnnnnww Lnnwnnnnww Mwnwnnnnwn Nnnnnwnnww Ownnnwnnwn Pnnwnwnnwn Qnnnnnnwww Rwnnnnnwwn Snnwnnnwwn Tnnnnwnwwn Uwwnnnnnnw Vnwwnnnnnw Wwwwnnnnnn Xnwnnwnnnw Ywwnnwnnnn Znwwnwnnnn -nwnnnnwnw .wwnnnnwnn $nwnwnwnnn /nwnwnnnwn +nwnnnwnwn %nnnwnwnwn *nwnnwnwnn'.split(' ').map(s => [s[0], s.slice(1)]).concat([[' ', 'nwwnnnwnn']]));
  const NW7 = { 0: 'nnnnnww', 1: 'nnnnwwn', 2: 'nnnwnnw', 3: 'wwnnnnn', 4: 'nnwnnwn', 5: 'wnnnnwn', 6: 'nwnnnnw', 7: 'nwnnwnn', 8: 'nwwnnnn', 9: 'wnnwnnn', '-': 'nnnwwnn', $: 'nnwwnnn', ':': 'wnnnwnw', '/': 'wnwnnnw', '.': 'wnwnwnn', '+': 'nnwnwnw', A: 'nnwwnwn', B: 'nwnwnnw', C: 'nnnwnww', D: 'nnnwwwn' };
  const thin = (t, s) => [...s].map(c => t[c] + 'n').join('').slice(0, -1).replace(/./g, c => c === 'w' ? 3 : 1);

  const tidy = s => String(s ?? '').normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').trim();
  /** 하이픈과 빈칸을 뺀 것이 진짜 상품 번호일 때만 뺀다. 010-1234-5678이나 A-01은 그대로 둔다 */
  function plain(t) { const d = t.replace(/[\s-]/g, ''); return d !== t && /^\d+$/.test(d) && [7, 8, 12, 13, 14].includes(d.length) && (/^(88[01]|97[89])/.test(d) || (d.length > 7 && good(d))) ? d : t; }
  /** 번호를 보고 종류를 고른다 */
  function guess(t) {
    if (!/^\d+$/.test(t)) return 'code128';
    const kr = /^88[01]/.test(t);
    if (t.length === 13) return 'ean13'; if (t.length === 14) return 'itf14';
    if (t.length === 12) return !/^(88[01]|97[89])/.test(t) && good(t) ? 'upca' : 'ean13';
    if (t.length === 8) return kr || good(t) ? 'ean8' : 'code128'; if (t.length === 7) return kr ? 'ean8' : 'code128';
    return 'code128';
  }
  const SIZE = { ean13: 13, ean8: 8, upca: 12, itf14: 14 }, eun = c => '013678'.includes(c) ? '이' : '가';

  /**
   * 번호로 바코드를 만든다. kind를 비우면 알아서 고른다.
   * 결과: { kind, text(담긴 번호), show(아래에 쓰는 번호), bars(막대와 틈의 폭, 막대부터), added(붙인 검사 숫자), say(알릴 말) } 또는 { error, fix(고친 번호), other(대신 쓸 종류) }
   */
  function make(raw, kind = '') {
    let t = tidy(raw); if (!t) return bad('번호를 넣으세요');
    if (/^\d(\.\d+)?E\+?\d+$/i.test(t)) return bad('엑셀에서 숫자가 줄어든 모양이에요. 엑셀에서 셀 서식을 ‘숫자’로 바꾼 뒤 다시 복사하세요.');
    if (/[^\x20-\x7e]/.test(t)) return bad('한글이나 특수 글자는 막대 바코드에 넣을 수 없어요. 숫자와 영문으로 쓰세요.', { qr: true });
    const auto = !kind; if (auto || SIZE[kind]) t = plain(t); if (auto) kind = guess(t); else if (SIZE[kind]) t = t.replace(/[\s-]/g, '');
    const n = SIZE[kind], K = KINDS[kind], say = [];
    if (n) {
      if (!/^\d+$/.test(t)) return bad(`${K.name}에는 숫자만 넣을 수 있어요.`, { kind, other: 'code128' });
      if (kind === 'itf14' && t.length === 13 && good(t)) { t = '1' + t.slice(0, 12); say.push('상품 번호 앞에 물류식별코드 1을 붙였어요'); }
      if (t.length !== n && t.length !== n - 1) return bad(`${K.name} 번호는 ${n}자리예요. 지금은 ${t.length}자리예요.`, { kind, other: 'code128' });
      const body = t.slice(0, n - 1), c = String(digit(body)); let added = '';
      if (t.length === n - 1) { added = c; say.push(`끝에 검사 숫자 ${c}${eun(c) === '이' ? '을' : '를'} 붙였어요`); }
      else if (t.at(-1) !== c) return bad(`끝 숫자가 맞지 않아요. ${t.at(-1)}${eun(t.at(-1)) === '이' ? '이' : '가'} 아니라 ${c}${eun(c) === '이' ? '이어야' : '여야'} 해요.`, { kind, fix: body + c, other: 'code128' });
      t = body + c;
      return { kind, text: t, show: t, added, say, bars: kind === 'itf14' ? itf(t) : [...(kind === 'ean8' ? ean8(t) : ean13(kind === 'upca' ? '0' + t : t))].map(Number) };
    }
    if (t.length > LONG) return bad(`${LONG}자까지 넣을 수 있어요. 지금은 ${t.length}자예요. 길면 QR코드가 나아요.`, { qr: true });
    if (auto && /^88[01]\d{6,8}$/.test(t)) say.push(`880 상품 번호는 13자리예요. 지금은 ${t.length}자리라 CODE128로 만들었어요`);
    if (kind === 'code128') return { kind, text: t, show: t, added: '', say, bars: [...values(t).map(v => C128[v]).join('')].map(Number) };
    const up = t.toUpperCase(); if (up !== t) say.push('소문자를 대문자로 바꿨어요');
    if (kind === 'code39') {
      const no = [...up].find(c => c === '*' || !C39[c]); if (no) return bad(`CODE39에는 ‘${no}’${/[A-Z0-9]/.test(no) ? '를' : ' 글자를'} 넣을 수 없어요. 숫자, 영문, - . $ / + % 와 빈칸만 돼요.`, { kind, other: 'code128' });
      return { kind, text: up, show: up, added: '', say, bars: [...thin(C39, `*${up}*`)].map(Number) };
    }
    const m = /^([A-D])?([\d$:/.+-]+)([A-D])?$/.exec(up); if (!m || !m[1] !== !m[3]) return bad('CODABAR에는 숫자와 - $ : / . + 만 넣을 수 있어요. 앞뒤 글자는 A~D 가운데 하나씩이에요.', { kind, other: 'code128' });
    return { kind, text: (m[1] || 'A') + m[2] + (m[3] || 'A'), show: up, added: '', say, bars: [...thin(NW7, (m[1] || 'A') + m[2] + (m[3] || 'A'))].map(Number) };
  }

  // ---- 줄 읽기 ----
  const PRICE = /^₩?\s*\d{1,3}(,\d{3})+\s*원?$|^₩?\s*\d+\s*원?$/;
  /** 1500 → 1,500원. 숫자가 아니면 쓴 그대로 */
  const price = s => { const t = tidy(s); return PRICE.test(t) ? Number(t.replace(/\D/g, '')).toLocaleString('ko-KR') + '원' : t; };
  function cells(line, by) { const out = []; let c = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (ch === '"' && (q || !c.trim())) { if (q && line[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (ch === by && !q) { out.push(c); c = ''; } else c += ch; } return [...out, c].map(s => s.trim()); }
  const code = s => !!s && /^[\x20-\x7e]+$/.test(tidy(s)) && /\d/.test(s);
  /** 한 줄에 '번호, 이름, 가격'. 엑셀에서 복사한 칸(탭)도 된다. 이름이 먼저 와도 번호를 찾는다 */
  function lines(text, max = 500) {
    const all = String(text).split(/\r?\n/).filter(l => l.trim()), out = [];
    all.forEach((l, i) => {
      const f = cells(l, l.includes('\t') ? '\t' : ','); if (!l.includes('\t') && f.length > 1 && !PRICE.test(f[0])) f[0] = f[0].trim();
      if (!i && all.length > 1 && f.length > 1 && f.every(c => !/\d/.test(c))) return; // 엑셀 제목 줄
      if (f.length > 1 && !code(f[0]) && code(f[1])) f.splice(0, 2, f[1], f[0]);
      let [value, ...rest] = f, name = '', cost = ''; const join = rest.filter(Boolean).join(',');
      if (join && PRICE.test(join)) cost = join; else { name = rest[0] || ''; cost = rest.slice(1).filter(Boolean).join(','); }
      out.push({ value, name, price: price(cost), line: l });
    });
    return { list: out.slice(0, max), over: Math.max(0, out.length - max) };
  }
  /** 이어지는 번호. A0009 다음은 A0010, 자리 수를 지킨다. 끝에 숫자가 없으면 빈 목록 */
  function series(from, n) {
    const m = /^(.*?)(\d+)$/.exec(tidy(from)); if (!m) return [];
    return Array.from({ length: Math.max(0, Math.min(500, n)) }, (_, i) => m[1] + String(BigInt(m[2]) + BigInt(i)).padStart(m[2].length, '0'));
  }

  // ---- 자리 잡기. 모든 값은 mm ----
  const about = (t, size) => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? .95 : c === ' ' ? .28 : .56), 0) * size;
  function wrap(t, size, max, width, two = 2) { // 두 줄까지(two가 1이면 한 줄). 넘치면 …
    const out = []; let l = '';
    for (const c of t.trim().replace(/\s+/g, ' ')) { if (l && width(l + c, size) > max) { const cut = c === ' ' ? l.length : l.lastIndexOf(' ') + 1; out.push(l.slice(0, cut > l.length / 2 ? cut : l.length).trim()); l = (cut > l.length / 2 ? l.slice(cut) : '') + c; } else l += c; }
    if (l.trim()) out.push(l.trim()); if (out.length <= two) return out;
    let end = out[two - 1]; while (end && width(end + '…', size) > max) end = end.slice(0, -1); return [...out.slice(0, two - 1), end.trim() + '…'];
  }
  /**
   * 막대와 글자의 자리. o: { pct 크기(%), high 막대 높이(mm, 비우면 규격대로), digits 번호 쓰기, name, price, mini 이름과 가격을 작게, width(글, 크기) 글 폭 재기 }
   * 결과: { w, h, bars: [[x, y, 폭, 높이]], texts: [{ t, x, y(글자 바닥), size, bold }], high, pct }
   */
  function layout(c, o = {}) {
    const K = KINDS[c.kind], pct = o.pct || 100, s = pct / 100, X = K.x * s, width = o.width || about, digits = o.digits !== false, H = o.high || K.h * s, bars = [], texts = [];
    const sum = c.bars.reduce((n, w) => n + w, 0), box = c.kind === 'itf14', edge = box ? 4.75 : 0, left = { ean13: 11, ean8: 7, upca: 9 }[c.kind] || 10, right = c.kind === 'ean13' ? 7 : left, w = (left + sum + right + edge * 2) * X;
    let y = 0; const small = o.mini ? 2.2 : Math.max(2.4, Math.min(4, 2.9 * Math.max(.85, s) * (box ? 1.2 : 1)));
    if (o.name) for (const l of wrap(o.name, small, w, width, o.mini ? 1 : 2)) { y += small * 1.18; texts.push({ t: l, x: w / 2, y: y - small * .18, size: small, bold: false }); }
    if (o.name) y += .5;
    const top = y + edge * X, shop = left < 10 || c.kind === 'ean13', long = digits && shop ? 5 * X : 0, tall = { ean13: [[0, 3], [45, 50], [92, 95]], ean8: [[0, 3], [31, 36], [64, 67]], upca: [[0, 10], [45, 50], [85, 95]] }[c.kind] || [];
    let at = 0; c.bars.forEach((b, i) => { if (!(i % 2)) bars.push([(edge + left + at) * X, top, b * X, H + (tall.some(([a, z]) => at >= a && at < z) ? long : 0)]); at += b; });
    if (box) { const e = edge * X, all = H + e * 2; bars.push([0, y, w, e], [0, y + e + H, w, e], [0, y + e, e, H], [w - e, y + e, e, H]); y += all; } else y += H;
    if (digits && shop) {
      const size = 3.84 * s, base = y + .5 * X + 2.75 * s, put = (t, x, k = 1) => texts.push({ t, x: x * X, y: base, size: size * k, bold: false, digit: true }), d = c.text, cell = i => left + 3 + i * 7 + 3.5, half = i => left + 50 + i * 7 + 3.5;
      if (c.kind === 'ean13') { put(d[0], 4.6); for (let i = 0; i < 6; i++) { put(d[i + 1], cell(i)); put(d[i + 7], half(i)); } }
      if (c.kind === 'ean8') for (let i = 0; i < 4; i++) { put(d[i], cell(i)); put(d[i + 4], left + 36 + i * 7 + 3.5); }
      if (c.kind === 'upca') { put(d[0], 4.4, .85); for (let i = 0; i < 5; i++) { put(d[i + 1], cell(i + 1)); put(d[i + 6], half(i)); } put(d[11], left + 95 + 4.6, .85); }
      y = base + .5 * X;
    } else if (digits) {
      let size = box ? 6.4 * s : Math.max(2.6, 3.4 * s * (o.mini ? .85 : 1)); const n = width(c.show, size); if (n > w) size *= w / n; // 번호가 길면 폭에 맞춰 줄인다
      y += .5 + size * .74; texts.push({ t: c.show, x: w / 2, y, size, bold: false, digit: true }); y += size * .2;
    }
    if (o.price) { const size = Math.min(small * 1.25, w / Math.max(.1, width(o.price, 1))); y += .4 + size * .92; texts.push({ t: o.price, x: w / 2, y, size, bold: true }); y += size * .2; }
    return { w, h: y, bars, texts, high: H, pct, scan: top + H / 2 };
  }
  /** 라벨 한 칸(w×h mm)에 맞춘다. 폭이 넘치면 전체를, 높이가 넘치면 막대 높이만 줄인다. small: 규격보다 작아짐, low: 막대가 1cm보다 낮아짐 */
  function fit(c, o, w, h) {
    const K = KINDS[c.kind], W = w - 1, T = h - 1.2, one = layout(c, { ...o, pct: 100 }).w, pct = Math.min(o.pct || 100, W / one * 100); let l = layout(c, { ...o, pct });
    const press = x => layout(c, { ...x, pct, high: Math.max(3, l.high - (l.h - T)) });
    if (l.h > T) { let n = press(o); if (n.high < 10 && (o.name || o.price)) { const x = { ...o, mini: true }; l = layout(c, { ...x, pct }); n = l.h > T ? press(x) : l; } l = n; } // 막대가 1cm보다 낮아지면 이름과 가격을 작게 쓴다
    return { ...l, small: pct < K.min - .01, low: l.high < 9.95, over: l.h > h + .01, cut: pct < (o.pct || 100) - .01 };
  }

  // ---- 종이. 칸 수와 칸 크기는 폼텍이 적어 둔 값, 간격은 남는 폭을 고르게 나눈 값 ----
  const SHEETS = [[65, 5, 13, 38.1, 21.2], [40, 4, 10, 47, 26.9], [27, 3, 9, 62.7, 30.1], [24, 3, 8, 64, 34], [21, 3, 7, 63.5, 38.1], [18, 2, 9, 100, 30], [16, 2, 8, 99.1, 33.9], [14, 2, 7, 99.1, 38.1], [12, 2, 6, 100, 45], [8, 2, 4, 99.1, 67.7]];
  const round = n => Math.round(n * 100) / 100;
  function paper(cols, rows, w, h, gapX = cols > 1 ? Math.min(2.5, Math.max(0, (210 - cols * w) / (cols + 1))) : 0, gapY = 0) { return { cols, rows, w, h, gapX: round(gapX), gapY, left: round((210 - cols * w - (cols - 1) * gapX) / 2), top: round((297 - rows * h - (rows - 1) * gapY) / 2) }; }
  const sheet = n => { const s = SHEETS.find(s => s[0] === Number(n)); return s && paper(...s.slice(1)); };
  /** 보통 A4에 크기대로 놓고 잘라 쓴다. 칸은 가장 큰 바코드에 맞춘다 */
  function loose(w, h, gap = 4, edge = 8) {
    const k = Math.min(1, (210 - edge * 2) / w, (297 - edge * 2) / h), W = w * k, H = h * k, cols = Math.max(1, Math.floor((210 - edge * 2 + gap) / (W + gap) + 1e-9)), rows = Math.max(1, Math.floor((297 - edge * 2 + gap) / (H + gap) + 1e-9));
    return { cols, rows, w: W, h: H, gapX: gap, gapY: gap, left: (210 - cols * W - (cols - 1) * gap) / 2, top: (297 - rows * H - (rows - 1) * gap) / 2, k, cut: true };
  }
  /** 쪽마다 칸에 놓을 차례. start: 몇 번째 칸부터(1부터), each: 하나당 몇 장(0이면 하나일 때 한 장 가득, 여럿일 때 하나씩) */
  function pages(n, p, start = 1, each = 0) {
    const per = p.cols * p.rows, skip = Math.max(0, Math.min(per - 1, start - 1)), list = each ? Array.from({ length: n * each }, (_, i) => Math.floor(i / each)) : n === 1 ? Array(per - skip).fill(0) : Array.from({ length: n }, (_, i) => i), out = [];
    list.forEach((k, i) => { const at = i + skip, pg = Math.floor(at / per), c = at % per; (out[pg] ||= []).push({ k, x: p.left + c % p.cols * (p.w + p.gapX), y: p.top + Math.floor(c / p.cols) * (p.h + p.gapY) }); });
    return out;
  }
  /** 빨간 빛으로 읽는 스캐너에서도 보이는 색인지. 빨간 빛을 되쏘는 정도로 본다 */
  const clear = (ink, back) => { const r = h => (parseInt(h.slice(1, 3), 16) / 255) ** 2.2; return r(back) - r(ink) >= .5; };

  const api = { KINDS, SHEETS, LONG, digit, good, guess, make, values, C128, lines, price, series, layout, fit, paper, sheet, loose, pages, clear, about, wrap };
  if (typeof module !== 'undefined') module.exports = api; else root.Barcode = api;
})(globalThis);
