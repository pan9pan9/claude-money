// 엑셀 CSV 변환의 셈: 파일 읽기(xlsx, csv, json, HTML 표), 엑셀에 보이는 모양으로 바꾸기, 합치기, 저장할 파일 만들기.
// 화면 없이 돌고 Worker로도 돈다(맨 아래). 화면은 excel-csv-ui.js, 엑셀 파일의 틀은 xlsx.js, 옛 xls는 excel-xls.js
(root => {
  if (typeof importScripts === 'function') importScripts('/xlsx.js', '/excel-xls.js');
  const node = typeof module === 'object', Book = node ? require('./xlsx.js') : root.Book, Xls = node ? require('./excel-xls.js') : root.Xls;
  class Say extends Error {}
  // 표 하나: { name, rows: [[칸]], loose }. 칸은 글자이거나 { s: 보이는 모양, v: 값, f: 엑셀 표시 형식, d: 날짜인지 }.
  // loose는 csv처럼 숫자와 글자가 구분되지 않은 표. typed()가 모양이 그대로 남는 것만 숫자로 바꾼다
  const show = c => c === undefined ? '' : typeof c === 'string' ? c : c.s;
  const wide = rows => { let n = 0; for (const r of rows) if (r && r.length > n) n = r.length; return n; };
  const blank = r => !r || !r.some(c => show(c) !== '');
  const trim = rows => { for (const r of rows) while (r?.length && show(r[r.length - 1]) === '') r.pop(); while (rows.length && blank(rows[rows.length - 1])) rows.pop(); for (let i = 0; i < rows.length; i++) rows[i] ??= []; return rows; };

  // ---- 엑셀 표시 형식: 숫자를 엑셀에 보이는 모양으로 ----
  const WON = '"₩"', NUM = '#,##0', STAMP = 'yyyy"年" mm"月" dd"日"';
  // 파일에 안 적힌 형식 번호. 나라마다 다른 것은 한국어 엑셀의 모양으로
  const BUILT = { 1: '0', 2: '0.00', 3: NUM, 4: '#,##0.00', 5: `${WON}${NUM};(${WON}${NUM})`, 6: `${WON}${NUM};(${WON}${NUM})`, 7: `${WON}#,##0.00;(${WON}#,##0.00)`, 8: `${WON}#,##0.00;(${WON}#,##0.00)`, 9: '0%', 10: '0.00%', 11: '0.00E+00', 12: '# ?/?', 13: '# ??/??', 14: 'yyyy-mm-dd', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm', 21: 'h:mm:ss', 22: 'yyyy-mm-dd h:mm', 27: STAMP, 28: 'mm-dd', 29: 'mm-dd', 30: 'mm-dd-yy', 31: 'yyyy"년" mm"월" dd"일"', 32: 'h"시" mm"분"', 33: 'h"시" mm"분" ss"초"', 34: 'yyyy-mm-dd', 35: 'yyyy-mm-dd', 36: STAMP, 37: '#,##0_);(#,##0)', 38: '#,##0_);(#,##0)', 39: '#,##0.00_);(#,##0.00)', 40: '#,##0.00_);(#,##0.00)', 41: `${NUM};(${NUM});"-";@`, 42: `${WON}${NUM};${WON}(${NUM});${WON}"-";@`, 43: '#,##0.00;(#,##0.00);"-"??;@', 44: `${WON}#,##0.00;${WON}(#,##0.00);${WON}"-"??;@`, 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss.0', 48: '##0.0E+0', 49: '@', 50: STAMP, 51: 'mm-dd', 52: 'yyyy-mm-dd', 53: 'yyyy-mm-dd', 54: 'mm-dd', 55: 'yyyy-mm-dd', 56: 'yyyy-mm-dd', 57: STAMP, 58: 'mm-dd' };
  const EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], KO = '일월화수목금토';
  const made = new Map();
  function compile(code) {
    if (made.has(code)) return made.get(code);
    const list = [{ t: [] }]; let s = list[0], i = 0; const put = (k, v) => s.t.push({ k, v }), lit = v => { const l = s.t[s.t.length - 1]; l?.k === 'lit' ? l.v += v : put('lit', v); };
    while (i < code.length) {
      const c = code[i], rest = code.slice(i, i + 12); let m;
      if (c === '"') { const e = code.indexOf('"', i + 1); lit(code.slice(i + 1, e < 0 ? code.length : e)); i = e < 0 ? code.length : e + 1; }
      else if (c === '\\') { lit(code[i + 1] || ''); i += 2; }
      else if (c === '_' || c === '*') { if (c === '_') put('gap'); i += 2; }
      else if (c === ';') { list.push(s = { t: [] }); i++; }
      else if (c === '[') {
        const e = code.indexOf(']', i), x = code.slice(i + 1, e < 0 ? code.length : e); i = e < 0 ? code.length : e + 1;
        if (/^(h+|m+|s+)$/i.test(x)) put('lap', x.toLowerCase());
        else if (x[0] === '$') { const k = x.indexOf('-'), sign = x.slice(1, k < 0 ? undefined : k), lang = k < 0 ? '' : x.slice(k + 1).toLowerCase(); if (sign) lit(sign); if (/^(0*412|ko-kr)$/.test(lang)) s.ko = true; if (/^(f800|x-sysdate)/.test(lang)) s.sys = 'yyyy"년" m"월" d"일" aaaa'; if (/^(f400|x-systime)/.test(lang)) s.sys = '[$-412]AM/PM h:mm:ss'; }
        else if ((m = /^(<=|>=|<>|<|>|=)\s*(-?[\d.]+(?:E[+-]?\d+)?)$/i.exec(x))) s.when = [m[1], Number(m[2])];
      }
      else if ((m = /^(General|G\/표준)/i.exec(rest))) { put('gen'); i += m[0].length; }
      else if ((m = /^(AM\/PM|A\/P|오전\/오후)/i.exec(rest))) { put('noon', m[0].toUpperCase()); i += m[0].length; }
      else if ((m = /^E[+-]/i.exec(rest))) { put('exp', m[0][1]); i += 2; }
      else if ((m = /^(y+|m+|d+|h+|s+|e+|a{3,4})/i.exec(rest))) { put('date', m[0].toLowerCase()); i += m[0].length; }
      else if ('0#?'.includes(c)) { put('n', c); i++; }
      else if ('.,%/@'.includes(c)) { put(c); i++; }
      else { lit(c); i++; }
    }
    for (const x of list) prepare(x);
    made.set(code, list); return list;
  }
  function prepare(s) {
    const t = s.t; if (s.sys) { Object.assign(s, compile(s.sys)[0]); return; }
    s.text = t.some(x => x.k === '@'); s.date = t.some(x => /^(date|lap|noon)$/.test(x.k)); s.gen = t.some(x => x.k === 'gen');
    if (s.date) {
      // m은 시간 뒤나 초 앞이면 분, 아니면 달. 초 뒤의 .000은 1초보다 작은 자리
      const d = t.filter(x => /^(date|lap)$/.test(x.k)); d.forEach((x, i) => { if (x.v[0] === 'm' && x.k === 'date' && (d[i - 1]?.v[0] === 'h' || d[i + 1]?.v[0] === 's')) x.min = true; });
      s.part = 0; for (let i = 0; i < t.length; i++) if (t[i].k === '.' && t[i + 1]?.k === 'n') { let n = 0; while (t[i + 1 + n]?.k === 'n') n++; t.splice(i, n + 1, { k: 'part', v: n }); s.part = Math.min(3, n); }
      s.sec = d.some(x => x.v[0] === 's'); s.cal = d.some(x => x.k === 'date' && !x.min && /^[ymdea]/.test(x.v)); return;
    }
    const holes = t.map((x, i) => x.k === 'n' ? i : -1).filter(i => i >= 0), dot = t.findIndex(x => x.k === '.'), e = t.findIndex(x => x.k === 'exp'), cut = t.findIndex(x => x.k === '/');
    s.pct = t.filter(x => x.k === '%').length; s.any = holes.length > 0; s.big = 0;
    if (cut > 0) { let a = cut; while (t[a - 1]?.k === 'n' || t[a - 1]?.k === 'gap') a--; const tail = t.slice(cut + 1), fixed = Number(tail.map(x => x.k === 'lit' ? x.v : x.k === 'n' && x.v === '0' ? '0' : '').join('').trim()); s.frac = { max: 10 ** Math.min(3, tail.filter(x => x.k === 'n').length) - 1, fixed: fixed || 0, whole: t.slice(0, a).some(x => x.k === 'n') }; return; }
    const end = dot >= 0 ? dot : e >= 0 ? e : t.length; s.ints = holes.filter(i => i < end); s.decs = dot < 0 ? [] : holes.filter(i => i > dot && (e < 0 || i < e)); s.exps = e < 0 ? null : holes.filter(i => i > e);
    // 숫자 자리 사이의 쉼표는 세 자리 구분, 마지막 자리 뒤의 쉼표는 천 단위로 줄이기
    const last = holes.filter(i => i < (e < 0 ? t.length : e)).at(-1), li = s.ints.at(-1);
    t.forEach((x, i) => { if (x.k !== ',') return; if (i < (li ?? -1) && i > s.ints[0]) s.group = true; else if (i > (last ?? -1) || (dot >= 0 && i > (li ?? -1) && i < dot)) s.big++; });
  }
  // 엑셀은 15자리까지만 센다. 그 자리에서 반올림해야 1.005가 1.01이 된다
  function digits(x) { const [a, b] = x.toExponential(14).split('e'); return [a.replace('.', ''), Number(b) + 1]; }
  function round(d, p, n) {
    if (p < 1) { d = '0'.repeat(1 - p) + d; p = 1; } const keep = p + n; if (keep < 1) return ['', ''];
    if (d.length <= keep) d = d.padEnd(keep, '0'); else if (d[keep] < '5') d = d.slice(0, keep); else { d = (BigInt(d.slice(0, keep)) + 1n).toString().padStart(keep, '0'); if (d.length > keep) p++; }
    return [d.slice(0, p).replace(/^0+/, ''), d.slice(p)];
  }
  // minus: 앞에 -를 붙일지. 반올림해서 0이 되면 엑셀처럼 붙이지 않는다
  function number(v, s, minus) {
    const t = s.t, sign = minus ? '-' : '';
    if (s.frac) {
      const x = v * 100 ** s.pct, w = s.frac.whole ? Math.floor(x) : 0, r = x - w; let top = 0, low = 1;
      if (s.frac.fixed) { low = s.frac.fixed; top = Math.round(r * low); } else for (let q = 1, best = 9; q <= s.frac.max; q++) { const p = Math.round(r * q), gap = Math.abs(r - p / q); if (gap < best - 1e-12) { best = gap; top = p; low = q; } }
      if (top === low && s.frac.whole) return sign + (w + 1); return !top && s.frac.whole ? (w ? sign : '') + w : (top ? sign : '') + (w ? w + ' ' : '') + top + '/' + low;
    }
    let [d, p] = digits(v), e = 0; if (!v) p = 1; p += s.pct * 2 - s.big * 3;
    let I, F;
    if (s.exps) { const k = Math.max(1, s.ints.length); e = v ? Math.floor((p - 1) / k) * k : 0; [I, F] = round(d, p - e, s.decs.length); if (I.length > k) { e += k; [I, F] = round(d, p - e, s.decs.length); } }
    else [I, F] = round(d, p, s.decs.length);
    const out = new Array(t.length).fill('');
    let at = I.length; for (let j = s.ints.length - 1; j >= 0; j--) {
      const i = s.ints[j]; let from = j ? Math.max(0, at - 1) : 0, x = I.slice(from, at); const n = s.ints.length - 1 - j; if (!x) x = t[i].v === '0' ? '0' : t[i].v === '?' ? ' ' : '';
      if (s.group && x.trim()) { let y = ''; for (let q = 0; q < x.length; q++) { const right = (j ? n : n + x.length - 1 - q); y += x[q] + (right && right % 3 === 0 ? ',' : ''); } x = y; }
      out[i] = x; at = from;
    }
    const lead = !s.ints.length && s.any ? I : ''; let tail = F.replace(/0+$/, '').length;
    s.decs.forEach((i, k) => { out[i] = k < tail || t[i].v === '0' ? F[k] : t[i].v === '?' ? ' ' : ''; });
    if (s.exps) { const x = String(Math.abs(e)).padStart(s.exps.length, '0'); s.exps.forEach((i, k) => { out[i] = k ? '' : x; }); }
    t.forEach((x, i) => { if (x.k === 'lit') out[i] = x.v; else if (x.k === '%') out[i] = '%'; else if (x.k === '.') out[i] = lead + '.'; else if (x.k === 'exp') out[i] = 'E' + (e < 0 ? '-' : x.v === '+' ? '+' : ''); else if (x.k === 'gap') out[i] = ' '; });
    return (/[1-9]/.test(I + F) ? sign : '') + out.join('').trim();
  }
  // 엑셀의 날 수를 날짜로. 엑셀에는 진짜로 없던 1900-02-29(60)가 있다
  function day(n) { if (n === 60) return [1900, 2, 29, 3]; if (n < 1) return [1900, 1, 0, 6]; const t = new Date((n < 60 ? n - 25568 : n - 25569) * 864e5); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), (n + 6) % 7]; }
  function when(v, s) {
    const unit = s.sec ? 10 ** (3 - s.part) : 1, ms = Math.round(Math.round(v * 864e5) / unit) * unit, n = Math.floor(ms / 864e5), rest = ms - n * 864e5, sec = Math.floor(rest / 1000), h = Math.floor(sec / 3600), all = Math.floor(ms / 1000), [y, m, d, w] = day(n), noon = s.t.some(x => x.k === 'noon'), two = (x, k) => String(x).padStart(k, '0');
    return s.t.map(({ k, v: x, min }) => {
      if (k === 'lit') return x; if (k === 'gap') return ' '; if (k === '.' || k === ',' || k === '/' || k === '%') return k; if (k === 'n') return x;
      if (k === 'part') return '.' + two(rest % 1000, 3).padEnd(x, '0').slice(0, x);
      if (k === 'noon') return x === 'A/P' ? (h < 12 ? 'A' : 'P') : s.ko || x === '오전/오후' ? (h < 12 ? '오전' : '오후') : h < 12 ? 'AM' : 'PM';
      if (k === 'lap') return two(x[0] === 'h' ? Math.floor(all / 3600) : x[0] === 'm' ? Math.floor(all / 60) : all, x.length);
      if (k !== 'date') return ''; const c = x[0], q = x.length;
      if (min) return two(Math.floor(sec / 60) % 60, Math.min(q, 2)); if (c === 'y') return q < 3 ? two(y % 100, 2) : String(y); if (c === 'e') return String(y);
      if (c === 'm') return q < 3 ? two(m, q) : s.ko ? m + '월' : q === 3 ? MON[m - 1].slice(0, 3) : q === 5 ? MON[m - 1][0] : MON[m - 1];
      if (c === 'd') return q < 3 ? two(d, q) : s.ko ? KO[w] + (q > 3 ? '요일' : '') : q === 3 ? EN[w].slice(0, 3) : EN[w]; if (c === 'a') return KO[w] + (q > 3 ? '요일' : '');
      if (c === 'h') return two(noon ? h % 12 || 12 : h, Math.min(q, 2)); return two(sec % 60, Math.min(q, 2));
    }).join('');
  }
  // 형식이 없는 숫자. 1.2E+15로 줄이지 않고 자리를 다 쓴다
  function plain(v, raw) {
    if (raw && /^-?(?:0|[1-9]\d*)$/.test(raw)) return raw === '-0' ? '0' : raw; const x = Number(v.toPrecision(15)), a = Math.abs(x); if (!a) return '0';
    if (a >= 1e21 || a < 1e-9) return x.toExponential().toUpperCase().replace(/E([+-])(\d)$/, 'E$10$2'); if (a >= 1e-6) return String(x); const [d, p] = digits(a); return (x < 0 ? '-' : '') + '0.' + '0'.repeat(-p) + d.replace(/0+$/, '');
  }
  const pick = (list, v) => {
    if (list.some(s => s.when)) { for (const s of list) { if (!s.when) return [s, v < 0 && !(list[0] !== s && list[0].when && /</.test(list[0].when[0]) && list[0].when[1] >= 0)]; const [o, n] = s.when; if (o === '<' ? v < n : o === '<=' ? v <= n : o === '>' ? v > n : o === '>=' ? v >= n : o === '=' ? v === n : v !== n) return [s, v < 0 && !(/</.test(o) && n <= 0)]; } return [list.at(-1), v < 0]; }
    const n = list[list.length - 1].text && list.length > 1 ? list.length - 1 : list.length; if (v < 0 && n > 1) return [list[1], false]; if (v === 0 && n > 2) return [list[2], false]; return [list[0], v < 0];
  };
  // { s: 보이는 모양, d: 날짜인지 }
  function format(v, code, raw) {
    if (!code || code === 'General') return { s: plain(v, raw), d: false };
    const [s, minus] = pick(compile(code), v);
    if (s.date) { if (v < 0 || v >= 2958466) return { s: plain(v, raw), d: false }; return { s: when(v, s).trim(), d: true }; }
    if (s.text && !s.any && !s.gen) return { s: plain(v, raw), d: false };
    if (s.gen) return { s: ((minus ? '-' : '') + s.t.map(x => x.k === 'gen' ? plain(Math.abs(v)) : x.k === 'lit' ? x.v : x.k === '%' ? '%' : '').join('')).trim(), d: false };
    if (!s.any) return { s: s.t.map(x => x.k === 'lit' ? x.v : '').join('').trim(), d: false };
    // 16자리가 넘는 정수는 계산하면 끝자리가 바뀌므로 파일에 적힌 그대로 쓴다
    if (raw && /^-?\d{16,}$/.test(raw) && !s.pct && !s.big && !s.exps && !s.frac && !s.decs.length && s.ints.length < 2) return { s: raw, d: false };
    return { s: number(Math.abs(v), s, minus), d: false };
  }
  const isDate = code => !!code && code !== 'General' && compile(code)[0].date === true, hasDay = code => isDate(code) && compile(code)[0].cal;
  const wrapText = (t, code) => { if (!code || code === '@' || code === 'General') return t; const list = compile(code), s = list.find((x, i) => x.text && (i === 3 || i === list.length - 1)); if (!s) return t; const l = s.t.map(x => x.k === '@' ? '\u0000' : x.k === 'lit' ? x.v : ''), k = l.join('').trim(); return k === '\u0000' ? t : k.split('\u0000').join(t); };
  // 숫자 칸 하나
  function cell(v, code, raw, shift = 0) { if (shift && hasDay(code)) v += shift; // 1904년부터 센 파일. 시간만 든 칸은 그대로 둔다
     const r = format(v, code, raw); return { s: r.s, v, f: !code || code === 'General' ? '' : code, d: r.d }; }

  // ---- ZIP ----
  const CRC = Int32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = (b, c) => { for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return c; };
  function unzip(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), bad = () => { throw new Say('파일이 깨져서 열 수 없어요. 원래 파일을 다시 받아 넣어 주세요.'); };
    let e = b.length - 22; while (e >= 0 && e > b.length - 65558 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0 || v.getUint32(e, true) !== 0x06054b50) bad();
    let n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); const big = q => Number(v.getBigUint64(q, true));
    if ((n === 0xffff || p === 0xffffffff) && e >= 20 && v.getUint32(e - 20, true) === 0x07064b50) { const q = big(e - 12); n = big(q + 32); p = big(q + 48); }
    const files = new Map(), dec = new TextDecoder();
    for (let i = 0; i < n; i++) {
      if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) bad(); const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), f = { how: v.getUint16(p + 10, true), lock: v.getUint16(p + 8, true) & 1, press: v.getUint32(p + 20, true), size: v.getUint32(p + 24, true), at: v.getUint32(p + 42, true) };
      for (let q = p + 46 + nl; q + 4 <= p + 46 + nl + xl; q += 4 + v.getUint16(q + 2, true)) if (v.getUint16(q, true) === 1) { let z = q + 4; for (const k of ['size', 'press', 'at']) if (f[k] === 0xffffffff) { f[k] = big(z); z += 8; } }
      files.set(dec.decode(b.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/').replace(/^\//, ''), f); p += 46 + nl + xl + v.getUint16(p + 32, true);
    }
    const low = new Map([...files.keys()].map(k => [k.toLowerCase(), k])), find = name => files.get(name) || files.get(low.get(name.toLowerCase()));
    // 풀린 글자를 조각으로 준다. 큰 시트를 한 덩어리로 들고 있지 않으려고
    async function each(name, on) {
      const f = find(name); if (!f) return false; if (f.lock) throw new Say('비밀번호가 걸린 파일이에요. 비밀번호를 푼 뒤 넣어 주세요.');
      const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), part = b.subarray(s, s + f.press), d = new TextDecoder(); if (part.length < f.press) bad();
      if (f.how === 0) { on(d.decode(part), 1); return true; } if (f.how !== 8) bad();
      if (typeof DecompressionStream === 'undefined') throw new Say('이 브라우저에서는 엑셀 파일을 열 수 없어요. 브라우저를 새 판으로 바꾼 뒤 해 주세요.');
      let got = 0; try { const r = new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(); for (let x; !(x = await r.read()).done;) { got += x.value.length; on(d.decode(x.value, { stream: true }), f.size ? got / f.size : 0); } on(d.decode(), 1); } catch (x) { if (x instanceof Say) throw x; bad(); }
      return true;
    }
    return { names: [...files.keys()], has: name => !!find(name), each, text: async name => { let s = ''; return await each(name, t => { s += t; }) ? s : null; } };
  }
  // 줄여서 묶는다. files: [{ name, parts: 바이트 조각들 }]
  async function zip(files) {
    const out = [], list = [], names = new TextEncoder(); let at = 0, dir = 0; const w2 = n => [n & 255, n >>> 8 & 255], w4 = n => [...w2(n), ...w2(n >>> 16)];
    for (const f of files) {
      let c = -1, size = 0; const can = typeof CompressionStream !== 'undefined', body = [];
      if (can) { const cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter(), read = (async () => { const r = cs.readable.getReader(); for (let x; !(x = await r.read()).done;) body.push(x.value); })(); for await (const p of f.parts) { c = crc(p, c); size += p.length; await w.write(p); } await w.close(); await read; }
      else for await (const p of f.parts) { c = crc(p, c); size += p.length; body.push(p); }
      const name = names.encode(f.name), press = body.reduce((a, x) => a + x.length, 0), meta = [20, 0, 0, 8, can ? 8 : 0, 0, 0, 0, 33, 0, ...w4(~c >>> 0), ...w4(press), ...w4(size), ...w2(name.length), 0, 0];
      if (at + press > 4294e6) throw new Say('만들 파일이 4GB를 넘어요. 표를 나눠서 저장해 주세요.');
      out.push(Uint8Array.from([80, 75, 3, 4, ...meta]), name, ...body); list.push(Uint8Array.from([80, 75, 1, 2, 20, 0, ...meta, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...w4(at)]), name); at += 30 + name.length + press; dir += 46 + name.length;
    }
    return new Blob([...out, ...list, Uint8Array.from([80, 75, 5, 6, 0, 0, 0, 0, ...w2(files.length), ...w2(files.length), ...w4(dir), ...w4(at), 0, 0])]);
  }

  // ---- xlsx 읽기 ----
  const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', copy: '©', reg: '®', deg: '°', times: '×', bull: '•', yen: '¥', euro: '€' };
  const entity = s => s.includes('&') ? s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (m, h, d, n) => { if (n) return NAMED[n.toLowerCase()] ?? m; const c = h ? parseInt(h, 16) : Number(d); return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : ''; }) : s;
  // 엑셀은 글자로 못 적는 것을 _x000D_처럼 적는다
  const xml = s => { s = entity(s); return s.includes('_x') ? s.replace(/_x([0-9A-Fa-f]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\r\n?/g, '\n') : s.includes('\r') ? s.replace(/\r\n?/g, '\n') : s; };
  const attrs = {}, attr = (s, k) => { const m = (attrs[k] ??= new RegExp(`(?:^|\\s)${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)).exec(s); return m ? m[1] ?? m[2] : undefined; };
  const words = s => { let t = ''; for (const m of s.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)) t += m[1]; return xml(t); };
  // <x:row>처럼 앞에 붙은 이름을 뗀다
  const strip = s => { const k = /<(\w+):(?:worksheet|workbook|sst|styleSheet)[\s>]/.exec(s.slice(0, 4000))?.[1]; return k ? t => t.replaceAll(`<${k}:`, '<').replaceAll(`</${k}:`, '</') : t => t; };
  const cdata = s => s.includes('<![CDATA[') ? s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, t) => t.replace(/[<>&]/g, c => `&#${c.charCodeAt(0)};`)) : s;
  // 큰 파일을 여는 태그 묶음(<row>, <si>) 단위로 읽는다
  function chunks(tag, on) { const end = `</${tag}>`; let buf = '', fix; return (t, share) => { buf += t; if (!fix) { if (buf.length < 4000 && share < 1) return; fix = strip(buf); } if (share >= 1) { on(cdata(fix(buf)), 1); buf = ''; return; } const f = fix(buf), i = f.lastIndexOf(end); if (i < 0) { buf = f; return; } on(cdata(f.slice(0, i + end.length)), share); buf = f.slice(i + end.length); }; }
  const letters = s => { let n = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c >= 65 && c <= 90) n = n * 26 + c - 64; else if (c >= 97 && c <= 122) n = n * 26 + c - 96; else break; } return n - 1; };
  const iso = t => { const m = /^(?:(\d{4})-(\d\d)-(\d\d))?T?(?:(\d\d):(\d\d)(?::(\d\d(?:\.\d+)?))?)?/.exec(t); return m && (m[1] || m[4]) ? (m[1] ? Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5 + 25569 : 0) + ((+(m[4] || 0)) * 3600 + (+(m[5] || 0)) * 60 + (+(m[6] || 0))) / 86400 : null; };
  async function xlsx(b, tell = () => {}) {
    const z = unzip(b), rels = async f => { const at = f.lastIndexOf('/') + 1, dir = f.slice(0, at), t = await z.text(`${dir}_rels/${f.slice(at)}.rels`), m = new Map(); for (const [, a] of (t || '').matchAll(/<(?:\w+:)?Relationship\b([^>]*)>/g)) { const to = entity(attr(a, 'Target') || ''), path = to[0] === '/' ? to.slice(1) : (dir + to).split('/').reduce((l, x) => (x === '..' ? l.pop() : x !== '.' && l.push(x), l), []).join('/'); m.set(attr(a, 'Id'), { path, type: (attr(a, 'Type') || '').split('/').pop() }); } return m; };
    const main = [...(await rels('')).values()].find(r => r.type === 'officeDocument')?.path || 'xl/workbook.xml';
    if (/\.bin$/.test(main)) throw new Say('xlsb 파일은 아직 못 열어요. 엑셀에서 ‘다른 이름으로 저장’을 누르고 xlsx로 저장한 뒤 넣어 주세요.');
    if (!z.has(main) || !/workbook/i.test(main)) throw new Say(z.names.some(n => /^content\.xml$/.test(n)) ? 'ods 파일은 아직 못 열어요. 프로그램에서 xlsx로 저장한 뒤 넣어 주세요.' : '엑셀 파일이 아니에요. xlsx, csv, json 파일을 넣어 주세요.');
    let w = await z.text(main); w = strip(w)(w); const link = await rels(main), shift = /^(1|true)$/i.test(attr(/<workbookPr\b([^>]*)>/.exec(w)?.[1] || '', 'date1904') || '') ? 1462 : 0;
    const of = type => [...link.values()].find(r => r.type === type)?.path, st = of('styles') && await z.text(of('styles')), codes = [];
    if (st) { const s = strip(st)(st), own = {}; for (const [, a] of s.matchAll(/<numFmt\b([^>]*?)\/?>/g)) own[attr(a, 'numFmtId')] = xml(attr(a, 'formatCode') || ''); for (const [, a] of (/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(s)?.[1] || '').matchAll(/<xf\b([^>]*)>/g)) { const n = attr(a, 'numFmtId') || 0; codes.push(own[n] ?? BUILT[n] ?? ''); } }
    const shared = [], sst = of('sharedStrings'); if (sst) await z.each(sst, chunks('si', t => { for (const m of t.matchAll(/<si(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/si>)/g)) shared.push(m[1] ? words(m[1]) : ''); }));
    const tables = [], sheets = [...w.matchAll(/<sheet\b([^>]*)>/g)].map(([, a]) => ({ name: xml(attr(a, 'name') || ''), hidden: /hidden/i.test(attr(a, 'state') || ''), rel: link.get(attr(a, '[\\w]+:id')) })).filter(s => s.rel?.type === 'worksheet' && z.has(s.rel.path));
    if (!sheets.length) throw new Say('이 파일에는 표가 든 시트가 없어요.');
    for (const [k, s] of sheets.entries()) {
      const rows = []; let r = -1, lost = 0;
      await z.each(s.rel.path, chunks('row', (t, share) => {
        for (const m of t.matchAll(/<row(?=[\s>/])([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
          r = Number(attr(m[1], 'r') || r + 2) - 1; if (!m[2]) continue; const row = []; let c = -1;
          for (const x of m[2].matchAll(/<c(?=[\s>/])([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
            const at = attr(x[1], 'r'); c = at ? letters(at) : c + 1; const y = x[2]; if (!y) continue; const type = attr(x[1], 't') || 'n', code = codes[attr(x[1], 's') || 0] || '';
            if (type === 'inlineStr') { row[c] = wrapText(words(y), code); continue; } const v = /<v(?:\s[^>]*)?>([^<]*)<\/v>/.exec(y)?.[1]; if (v === undefined) { if (y.includes('<f')) lost++; continue; }
            if (type === 's') row[c] = wrapText(shared[v] ?? '', code); else if (type === 'str') row[c] = wrapText(xml(v), code); else if (type === 'b') row[c] = { s: v === '1' || v === 'true' ? 'TRUE' : 'FALSE', v: v === '1' || v === 'true', f: '', d: false }; else if (type === 'e') row[c] = xml(v);
            else if (type === 'd') { const n = iso(v); row[c] = n === null ? xml(v) : cell(n, isDate(code) ? code : 'yyyy-mm-dd'); } else { const raw = v.trim(), n = Number(raw); if (raw !== '') row[c] = Number.isFinite(n) ? cell(n, code, raw, shift) : xml(v); }
          }
          if (row.length) rows[r] = row;
        }
        tell((k + share) / sheets.length);
      }));
      for (const row of rows) if (row) for (let i = 0; i < row.length; i++) row[i] ??= '';
      tables.push({ name: s.name, hidden: s.hidden, rows: trim(Array.from(rows)), lost });
    }
    return tables;
  }

  // ---- 글자 방식과 csv ----
  const bad = s => { let n = 0; for (let i = s.indexOf('\ufffd'); i >= 0; i = s.indexOf('\ufffd', i + 1)) n++; return n; };
  // 글자 방식을 알아낸다. { s, enc, lost: 못 읽은 글자 수 }
  function decode(b, enc = '') {
    if (b.length > 5e8) throw new Say('글자 파일이 500MB를 넘어요. 나눠서 넣어 주세요.');
    const go = (e, x = b) => { const s = new TextDecoder(e).decode(x); return { s, enc: e, lost: bad(s) }; };
    if (enc) return go(enc);
    if (b[0] === 0xff && b[1] === 0xfe) return go('utf-16le'); if (b[0] === 0xfe && b[1] === 0xff) return go('utf-16be'); if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return { ...go('utf-8'), bom: true };
    // 표식이 없는 UTF-16은 영문과 줄바꿈의 한쪽 바이트가 0이다
    const n = Math.min(b.length, 65536) & ~1; let even = 0, odd = 0; for (let i = 0; i < n; i += 2) { if (!b[i]) even++; if (!b[i + 1]) odd++; }
    if (even || odd) { if (odd > even * 4 && odd > n / 40) return go('utf-16le'); if (even > odd * 4 && even > n / 40) return go('utf-16be'); if (even + odd > n / 200) throw new Say('글자로 된 파일이 아니에요. xlsx, csv, json 파일을 넣어 주세요.'); }
    try { return { s: new TextDecoder('utf-8', { fatal: true }).decode(b), enc: 'utf-8', lost: 0 }; } catch (e) { /* 한글 윈도의 옛 방식이거나 깨진 UTF-8 */ }
    const k = go('euc-kr'); if (!k.lost) return k; const u = go('utf-8'); return u.lost < k.lost ? u : k;
  }
  const SEPS = [',', '\t', ';', '|'];
  function csv(s, sep, limit = Infinity) {
    const rows = [], q = 34, d = sep.charCodeAt(0), n = s.length; let row = [], i = 0;
    while (i < n) {
      let v; if (s.charCodeAt(i) === q) {
        let j = i + 1, t = ''; for (;;) { const e = s.indexOf('"', j); if (e < 0) { t += s.slice(j); j = n; break; } t += s.slice(j, e); if (s.charCodeAt(e + 1) === q) { t += '"'; j = e + 2; } else { j = e + 1; break; } }
        // 닫은 따옴표 뒤에 남은 글자도 버리지 않는다
        i = j; while (i < n) { const c = s.charCodeAt(i); if (c === d || c === 10 || c === 13) break; i++; } v = t.includes('\r') ? t.replace(/\r\n?/g, '\n') : t; if (i > j) v += s.slice(j, i);
      } else { const a = i; while (i < n) { const c = s.charCodeAt(i); if (c === d || c === 10 || c === 13) break; i++; } v = s.slice(a, i); }
      row.push(v); if (i >= n) break; const c = s.charCodeAt(i++);
      if (c === d) { if (i >= n) row.push(''); continue; } if (c === 13 && s.charCodeAt(i) === 10) i++; rows.push(row); row = []; if (rows.length >= limit) return rows;
    }
    if (row.length) rows.push(row); return rows;
  }
  // 줄마다 칸 수가 가장 고른 구분 글자를 고른다
  function split(s, none = ',') {
    const part = s.slice(0, 200000); let best = none, top = 0;
    for (const c of SEPS) {
      if (!part.includes(c)) continue; const rows = csv(part, c, 200); if (rows.length > 1 && part.length < s.length) rows.pop(); const seen = new Map(), l = rows.filter(r => r.length > 1 || r[0] !== ''); for (const r of l) seen.set(r.length, (seen.get(r.length) || 0) + 1);
      const [n, k] = [...seen].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] || [1, 0]; if (n < 2) { const more = l.filter(r => r.length > 1).length / l.length; if (more > .5 && more * .3 > top) { top = more * .3; best = c; } continue; }
      const score = k / l.length + Math.min(n, 20) / 200 + (c === '\t' ? .01 : 0); if (score > top) { top = score; best = c; }
    }
    return best;
  }
  // free: 나누는 글자가 뚜렷하지 않으면 나누지 않는다(보통 글이 든 txt)
  function text(s, sep = '', free = false) {
    if (s.charCodeAt(0) === 0xfeff) s = s.slice(1); const m = /^sep=(.)(?:\r\n?|\n)/i.exec(s); if (m) { s = s.slice(m[0].length); sep ||= m[1]; } sep ||= split(s, free ? '\u0000' : ',');
    const rows = csv(s, sep); for (const r of rows) for (let i = 0; i < r.length; i++) if (r[i].charCodeAt(0) === 61) { const x = /^="([^"]*)"$/.exec(r[i]); if (x) r[i] = x[1]; } // ="00123"은 엑셀에 글자로 넣는 옛 방법
    return { rows: trim(rows), sep };
  }

  // ---- json과 HTML 표 ----
  // 이름표에 \u0001을 붙여 2025 같은 이름이 앞으로 옮겨지지 않게 하고, 16자리가 넘는 숫자는 \u0002를 붙인 글자로 읽는다
  function parse(s) {
    const t = s.replace(/"[^"\\]*(?:\\[\s\S][^"\\]*)*"(\s*:)?|-?\d[\d.eE+-]*/g, (m, key) => m[0] === '"' ? key ? '"\\u0001' + m.slice(1) : m : /^-?\d{16,}$/.test(m) ? `"\\u0002${m}"` : m);
    return JSON.parse(t);
  }
  const obj = v => v !== null && typeof v === 'object', keyOf = k => k[0] === '\u0001' ? k.slice(1) : k;
  const back = v => Array.isArray(v) ? '[' + v.map(back).join(',') + ']' : obj(v) ? '{' + Object.keys(v).map(k => JSON.stringify(keyOf(k)) + ':' + back(v[k])).join(',') + '}' : typeof v === 'string' && v[0] === '\u0002' ? v.slice(1) : JSON.stringify(v);
  const value = v => v === null || v === undefined ? '' : typeof v === 'number' ? { s: /e/.test(v) ? plain(v) : String(v), v, f: '', d: false } : typeof v === 'boolean' ? { s: String(v), v, f: '', d: false } : typeof v === 'string' ? (v[0] === '\u0002' ? v.slice(1) : v.replace(/\r\n?/g, '\n')) : back(v);
  function grid(list) {
    if (list.every(Array.isArray)) return trim(list.map(r => r.map(value))); if (!list.some(obj)) return trim(list.map(v => [value(v)]));
    const cols = new Map(), flat = (o, at, row) => { for (const k of Object.keys(o)) { const name = at + keyOf(k), v = o[k]; if (obj(v) && !Array.isArray(v) && Object.keys(v).length) flat(v, name + '.', row); else { if (!cols.has(name)) cols.set(name, cols.size); row[cols.get(name)] = value(v); } } };
    const rows = list.map(o => { const row = []; if (obj(o) && !Array.isArray(o)) flat(o, '', row); else { if (!cols.has('값')) cols.set('값', cols.size); row[cols.get('값')] = value(o); } return Array.from(row, c => c ?? ''); }); return trim([[...cols.keys()], ...rows]);
  }
  function json(s) {
    let v; s = s.replace(/^\ufeff/, ''); try { v = parse(s); } catch (e) {
      // 한 줄에 하나씩 적은 json(jsonl)
      const lines = s.split(/\r?\n/).filter(l => l.trim()); try { if (lines.length < 2) throw e; v = lines.map(parse); } catch (x) { let line = 0; try { JSON.parse(s); } catch (y) { const p = /position (\d+)/.exec(y.message), l = /line (\d+)/.exec(y.message); line = l ? +l[1] : p ? s.slice(0, +p[1]).split('\n').length : 0; } throw new Say(`JSON의 모양이 맞지 않아요.${line ? ` ${line}번째 줄 근처를 확인해 주세요.` : ' 괄호나 쉼표가 빠졌는지 확인해 주세요.'}`); }
    }
    if (Array.isArray(v)) return [{ name: '', rows: grid(v) }]; if (!obj(v)) return [{ name: '', rows: [[value(v)]] }];
    const lists = Object.keys(v).filter(k => Array.isArray(v[k]) && v[k].some(obj)); if (lists.length) return lists.map(k => ({ name: lists.length > 1 ? keyOf(k) : '', rows: grid(v[k]) })); return [{ name: '', rows: grid([v]) }];
  }
  // 확장자만 xls인 HTML 표. 합친 칸은 왼쪽 위에만 값을 넣는다
  function html(s) {
    const rows = []; let deep = 0, row = null, now = null, y = 0, hold = [], next = []; const add = t => { if (now) now.t += t; };
    const shut = () => { // 칸 하나를 끝낸다. 위에서 내려온 합친 칸은 건너뛴다
      if (!now) return; const t = now.t.replace(/[ \t\f\r\n]+/g, ' ').replace(/ ?\u0001 ?/g, '\n'); let c = 0; while (hold[c] > 0 || row[c] !== undefined) c++;
      for (let i = 0; i < now.w; i++) { row[c + i] = i ? '' : entity(t).replace(/\u00a0/g, ' ').trim(); if (now.h > 1) next[c + i] = now.h - 1; } now = null;
    };
    const line = () => { shut(); if (!row) return; rows[y++] = Array.from(row, c => c ?? ''); hold = Array.from({ length: Math.max(hold.length, next.length) }, (_, i) => next[i] || Math.max(0, (hold[i] || 0) - 1)); next = []; row = null; };
    s = s.replace(/<!--[\s\S]*?-->|<(style|script|xml)\b[\s\S]*?<\/\1>/gi, '');
    for (const m of s.matchAll(/<(\/?)([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+|</gi)) {
      const tag = m[2]?.toLowerCase(), end = m[1]; if (!tag) { add(m[0]); continue; }
      if (tag === 'table') { if (!end) { if (deep++) add('\u0001'); } else if (deep && !--deep) { line(); hold = []; } continue; }
      if (deep > 1) { if (/^(br|tr|p|div|li)$/.test(tag)) add('\u0001'); else if (/^t[dh]$/.test(tag)) add(' '); continue; } if (!deep) continue;
      if (tag === 'tr') { line(); if (!end) row = []; }
      else if (tag === 'td' || tag === 'th') { shut(); if (!end) { row ??= []; const n = k => Math.min(1000, Math.max(1, Number(new RegExp(`\\b${k}\\s*=\\s*["']?\\s*(\\d+)`, 'i').exec(m[3])?.[1]) || 1)); now = { t: '', w: n('colspan'), h: n('rowspan') }; } }
      else if (tag === 'br' || (end && /^(p|div|li)$/.test(tag))) add('\u0001');
    }
    line(); if (!rows.length) throw new Say('이 파일에서 표를 찾지 못했어요.'); return trim(rows);
  }

  // ---- 파일 하나 열기 ----
  const starts = (b, ...l) => l.every((x, i) => b[i] === x);
  // 돌려주는 것: { kind, tables: [{ name, hidden, rows, loose }], enc, sep, lost }
  async function open(b, name, set = {}, tell) {
    const ext = name.toLowerCase().split('.').pop(); if (!b.length) throw new Say('내용이 없는 파일이에요.');
    if (starts(b, 80, 75)) return { kind: 'excel', tables: await xlsx(b, tell) };
    if (starts(b, 0xd0, 0xcf, 0x11, 0xe0)) { const r = Xls.read(b, { cell, wrapText, BUILT, Say }); return { kind: 'excel', tables: r.map(t => ({ ...t, rows: trim(t.rows) })) }; }
    if (starts(b, 37, 80, 68, 70)) throw new Say('PDF는 여기서 바꿀 수 없어요. xlsx, csv, json 파일을 넣어 주세요.');
    const d = decode(b, set.enc), top = d.s.slice(0, 3000).replace(/^\ufeff/, '').trimStart(), info = { enc: d.enc, bom: d.bom, lost: d.lost };
    if (/^<\?xml[\s\S]*urn:schemas-microsoft-com:office:spreadsheet/i.test(top)) throw new Say('엑셀 2003 XML 파일은 아직 못 열어요. 엑셀에서 xlsx로 저장한 뒤 넣어 주세요.');
    if (top[0] === '<' && /<(html|table|!doctype|meta|head|body|div|style)\b/i.test(top)) return { kind: 'excel', ...info, tables: [{ name: '', rows: html(d.s), loose: true }] };
    if (ext === 'json' || ext === 'jsonl' || ext === 'ndjson') return { kind: 'json', ...info, tables: json(d.s) };
    if (/^[[{]/.test(top) && !set.sep) { try { return { kind: 'json', ...info, tables: json(d.s) }; } catch (e) { /* 괄호로 시작하는 보통 글 */ } }
    const t = text(d.s, set.sep, ext === 'txt'); return { kind: 'text', ...info, sep: t.sep, tables: [{ name: '', rows: t.rows, loose: true }] };
  }

  // ---- 글자를 숫자로: 엑셀에서 보이는 모양이 원래 글자와 똑같을 때만 ----
  const LIKE = /^(-?)([₩$€¥]?)(0|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d*)(\.\d+)?(%|원)?$/, DAY = /^(\d{4})-(\d\d)-(\d\d)(?: (\d\d):(\d\d)(?::(\d\d))?)?$/, CODE = /^(?:0\d+|\d{16,})$/;
  function guess(t) {
    const c = t.charCodeAt(0); if (!(c >= 48 && c <= 57 || c === 45 || c === 36 || c === 0x20a9 || c === 0x20ac || c === 0xa5) || t.length > 40) return t;
    const m = LIKE.exec(t); if (m) {
      const n = m[3].replaceAll(',', ''), dec = m[4] ? m[4].length - 1 : 0, all = (n + (m[4] || '').slice(1)).replace(/^0+/, ''); if (all.length > 15 || dec > 20 || (m[1] && !/[1-9]/.test(all)) || (m[2] && m[5])) return t;
      const v = Number(m[1] + n + (m[4] || '') + (m[5] === '%' ? 'e-2' : '')), dress = m[2] || m[5] || n !== m[3], f = !dress && !dec && n.length < 12 ? '' : (m[2] ? `"${m[2]}"` : '') + (n !== m[3] ? NUM : '0') + (dec ? '.' + '0'.repeat(dec) : '') + (m[5] === '원' ? '"원"' : m[5] || '');
      return { s: t, v, f, d: false };
    }
    const k = DAY.exec(t); if (!k || +k[1] < 1901) return t; const ms = Date.UTC(+k[1], k[2] - 1, +k[3]), x = new Date(ms); if (x.getUTCMonth() !== k[2] - 1 || x.getUTCDate() !== +k[3] || +(k[4] || 0) > 23 || +(k[5] || 0) > 59 || +(k[6] || 0) > 59) return t;
    return { s: t, v: ms / 864e5 + 25569 + (+(k[4] || 0) * 3600 + +(k[5] || 0) * 60 + +(k[6] || 0)) / 86400, f: 'yyyy-mm-dd' + (k[4] ? ' hh:mm' + (k[6] ? ':ss' : '') : ''), d: true };
  }
  // 우편번호, 상품코드처럼 앞자리 0이나 16자리 숫자가 하나라도 든 칸은 그 줄 전체를 글자로 둔다
  function typed(t, off) {
    if (!t.loose || off) return t.rows; if (t.typed) return t.typed; const code = []; for (const r of t.rows) for (let i = 0; i < r.length; i++) if (!code[i] && CODE.test(r[i])) code[i] = true;
    return t.typed = t.rows.map(r => r.map((c, i) => { const x = guess(c); return code[i] && typeof x === 'object' && /^\d+$/.test(c) ? c : x; }));
  }

  // ---- 합치기 ----
  // 제목 줄: 칸이 절반 이상 찬 첫 줄(한 칸만 찼으면 절반을 넘어야 한다). 그 위의 '2026년 매출' 같은 줄은 제목이 아니다
  function title(rows) { const n = wide(rows); let first = -1; for (let i = 0; i < Math.min(rows.length, 20); i++) { const k = rows[i].filter(c => show(c) !== '').length; if (!k) continue; if (first < 0) first = i; if (k > n / 2 || k > 1 && k >= n / 2) return i; } return first; }
  const norm = s => s.normalize('NFC').replace(/\s+/g, ' ').trim();
  // list: [{ label, rows }]. 제목이 같은 칸끼리 맞춘다. { rows, some: 일부에만 있는 제목, above: 제목 위에서 뺀 줄 수 }
  function join(list, mark) {
    const cols = new Map(), head = [], out = [], count = []; let above = 0, used = 0;
    for (const t of list) {
      const h = title(t.rows); if (h < 0) continue; used++; above += t.rows.slice(0, h).filter(r => !blank(r)).length; const n = wide(t.rows), seen = new Map(), map = [];
      for (let i = 0; i < n; i++) { const c = t.rows[h][i] ?? '', k = norm(show(c)), no = seen.get(k) || 0, key = k + '\u0000' + no; seen.set(k, no + 1); if (!cols.has(key)) { cols.set(key, head.length); head.push(c); count.push(0); } count[map[i] = cols.get(key)]++; }
      for (let r = h + 1; r < t.rows.length; r++) { const from = t.rows[r]; if (blank(from)) continue; const row = []; for (let i = 0; i < from.length; i++) row[map[i]] = from[i]; out.push([row, t.label]); }
    }
    const n = head.length, rows = out.map(([r, l]) => { for (let i = 0; i < n; i++) r[i] ??= ''; if (mark) r.push(l); return r; });
    return { rows: n ? [mark ? [...head, '파일 이름'] : head, ...rows] : [], some: head.filter((_, i) => count[i] < used).map(show).filter(Boolean), above };
  }

  // ---- 저장할 파일 ----
  const pureNumber = (s, v) => /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s) && (s === String(v) || s.replace(/\D/g, '').replace(/^0+/, '').length < 16);
  // raw: 쉼표와 단위를 뺀 숫자만
  const say = (c, raw) => typeof c === 'string' || c === undefined ? c || '' : raw && typeof c.v === 'number' && !c.d ? (/^-?\d{16,}$/.test(c.s) ? c.s : plain(c.v)) : c.s;
  let table949; // 브라우저에는 CP949로 쓰는 기능이 없어서, 읽는 기능으로 모든 글자를 읽어 거꾸로 된 표를 만든다
  function cp949(s) {
    if (!table949) { table949 = new Uint16Array(65536); const d = new TextDecoder('euc-kr'), b = new Uint8Array(2); for (let a = 0x81; a < 0xff; a++) for (let z = 0x41; z < 0xff; z++) { b[0] = a; b[1] = z; const t = d.decode(b); if (t.length === 1 && t !== '\ufffd' && !table949[t.charCodeAt(0)]) table949[t.charCodeAt(0)] = a << 8 | z; } table949[0x20a9] = table949[0xffe6]; } // ₩는 온각 ￦만 있다
    const out = new Uint8Array(s.length * 2), lost = new Map(); let n = 0;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c < 128) { out[n++] = c; continue; } const k = c === 0xa0 ? 32 : table949[c]; if (k > 255) { out[n++] = k >> 8; out[n++] = k & 255; } else if (k) out[n++] = k; else { const x = String.fromCodePoint(s.codePointAt(i)); if (x.length > 1) i++; lost.set(x, (lost.get(x) || 0) + 1); out[n++] = 63; } }
    return { bytes: out.slice(0, n), lost };
  }
  function toCsv(rows, { sep = ',', raw } = {}) {
    const n = wide(rows), need = new RegExp(`["\\r\\n${sep === '|' ? '\\|' : sep}]`), out = []; for (const r of rows) { let l = ''; for (let i = 0; i < n; i++) { const t = say(r[i], raw); l += (i ? sep : '') + (need.test(t) ? '"' + t.replaceAll('"', '""') + '"' : t); } out.push(l); } return out.length ? out.join('\r\n') + '\r\n' : '';
  }
  function toJson(rows, { raw } = {}) {
    const h = title(rows); if (h < 0) return '[]\n'; const n = wide(rows), used = new Set(), keys = []; for (let i = 0; i < n; i++) { const base = norm(show(rows[h][i])) || `${i + 1}번째 칸`; let k = base; for (let j = 2; used.has(k); j++) k = `${base} (${j})`; used.add(k); keys.push(JSON.stringify(k) + ': '); }
    const out = []; for (let r = h + 1; r < rows.length; r++) { if (blank(rows[r])) continue; const l = []; for (let i = 0; i < n; i++) { const c = rows[r][i]; let v; if (c && typeof c === 'object') { const t = say(c, raw), x = c.d ? '' : t.replaceAll(',', ''); v = typeof c.v === 'boolean' ? String(c.v) : pureNumber(x, c.v) ? x : JSON.stringify(t); } else v = JSON.stringify(c ?? ''); l.push(keys[i] + v); } out.push('  { ' + l.join(', ') + ' }'); }
    return '[\n' + out.join(',\n') + '\n]\n';
  }
  const names = []; const col = n => names[n] ??= (n > 25 ? col(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
  const ODD = /[<>&"\u0000-\u0008\u000b-\u001f\ufffe\uffff]|_x[0-9a-f]{4}_/i, safe = s => ODD.test(s) ? s.replace(/_(?=x[0-9a-f]{4}_)/gi, '_x005F_').replace(/[\ufffe\uffff]/g, '').replace(/\r\n?/g, '\n').replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`).replace(/[\u0000-\u0008\u000b-\u001f]/g, '') : s;
  // 고칠 때 엑셀이 숫자나 날짜로 바꿔 버릴 글자는 칸 형식을 '텍스트'로
  const RISK = /^(?:[-+]?\d[\d,.]*(?:[eE][-+]?\d+)?%?|\d{1,4}[-/.]\d{1,2}(?:[-/.]\d{1,4})?|\d{1,2}:\d{1,2}(?::\d{1,2})?)$/;
  const size = s => { let n = 0; for (let i = 0; i < s.length && i < 200; i++) { const c = s.charCodeAt(i); if (c === 10) break; n += c > 0x1100 ? 2 : 1; } return n; };
  const ROWS = 1048576, COLS = 16384, LONG = 32767, enc = new TextEncoder();
  // sheets: [{ name, rows }]. 엑셀 한 시트에 못 들어가는 줄은 다음 시트로 넘긴다. { blob, notes }
  async function toXlsx(sheets, tell = () => {}) {
    const all = [], notes = [], used = new Set(); let long = 0;
    for (const s of sheets) for (let i = 0; i === 0 || i < s.rows.length; i += ROWS) { const base = (s.name || '표').replace(/[[\]:*?/\\\u0000-\u001f]/g, ' ').replace(/^'+|'+$/g, '').trim() || '표'; let n = base.slice(0, 31), k = 2; while (used.has(n.toLowerCase())) { const tail = ` (${k++})`; n = base.slice(0, 31 - tail.length) + tail; } used.add(n.toLowerCase()); all.push({ name: n, rows: i || s.rows.length > ROWS ? s.rows.slice(i, i + ROWS) : s.rows }); if (i) notes.push(`한 시트에 ${ROWS.toLocaleString('ko-KR')}줄까지만 들어가서 나머지는 ‘${n}’ 시트에 넣었어요.`); }
    const L = Book.looks(), look = new Map(), style = (f, wrap) => { const k = (wrap ? 1 : 0) + f; let n = look.get(k); if (n === undefined) look.set(k, n = f || wrap ? L.id({ fmt: f, wrap }) : 0); return n ? ` s="${n}"` : ''; };
    const total = all.reduce((a, s) => a + s.rows.length, 0) || 1; let doneRows = 0;
    async function* sheet(s) {
      const n = Math.min(COLS, wide(s.rows)), w = new Array(n).fill(6); s.rows.forEach((r, y) => { for (let i = 0; i < r.length && i < n; i++) { const c = r[i]; if (typeof c === 'object') { if (c.s.length > w[i]) w[i] = c.s.length; } else if (y < 300 && c) w[i] = Math.max(w[i], Math.min(50, size(c))); } });
      if (wide(s.rows) > COLS) notes.push(`한 시트에 ${COLS.toLocaleString('ko-KR')}칸까지만 들어가서 나머지 칸은 빠졌어요.`);
      yield enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${s === all[0] ? ' tabSelected="1"' : ''}/></sheetViews><sheetFormatPr defaultRowHeight="17"/>${n ? `<cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(60, x + 3)}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>`);
      let buf = '';
      for (let y = 0; y < s.rows.length; y++) {
        const r = s.rows[y]; let l = '';
        for (let i = 0; i < r.length && i < n; i++) {
          let c = r[i]; if (c === '' || c === undefined) continue; const at = `<c r="${col(i)}${y + 1}"`;
          if (typeof c === 'object') { if (typeof c.v === 'boolean') { l += `${at} t="b"><v>${c.v ? 1 : 0}</v></c>`; continue; } if (!/^-?\d{16,}$/.test(c.s)) { l += `${at}${style(c.f || (Math.abs(c.v) >= 1e11 && Number.isInteger(c.v) ? '0' : ''))}><v>${c.v}</v></c>`; continue; } c = c.s; }
          if (c.length > LONG) { c = c.slice(0, LONG); long++; } l += `${at}${style(RISK.test(c) ? '@' : '', c.includes('\n'))} t="inlineStr"><is><t xml:space="preserve">${safe(c)}</t></is></c>`;
        }
        if (l) buf += `<row r="${y + 1}">${l}</row>`; if (buf.length > 1e6) { yield enc.encode(buf); buf = ''; tell((doneRows + y) / total); }
      }
      doneRows += s.rows.length; yield enc.encode(buf + `</sheetData>${n ? `<ignoredErrors><ignoredError sqref="A1:${col(n - 1)}${s.rows.length}" numberStoredAsText="1"/></ignoredErrors>` : ''}</worksheet>`);
    }
    // 칸 모양은 시트를 다 만든 뒤에 모이므로 맨 끝에 넣는다
    const shell = styles => Book.pack(all.map(s => s.name), all.map(() => ''), styles), last = 'xl/styles.xml', head = shell('').filter(f => f.name !== last && !f.name.startsWith('xl/worksheets/')).map(f => ({ name: f.name, parts: [f.bytes] }));
    const blob = await zip([...head, ...all.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, parts: sheet(s) })), { name: last, parts: (async function* () { yield shell(L.xml()).find(f => f.name === last).bytes; })() }]); if (long) notes.push(`글자가 ${LONG.toLocaleString('ko-KR')}자를 넘는 칸 ${long}개는 엑셀에 다 들어가지 않아 뒤를 잘랐어요.`); return { blob: new Blob([blob], { type: Book.TYPE }), notes };
  }

  // ---- 화면이 시키는 일 ----
  // plan: { ids, to: xlsx|csv|json, join: apart|sheets|one, mark, raw, word(모두 글자로), enc: bom|utf8|cp949, sep }
  const clean = s => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 80) || '표', stem = s => clean(s.replace(/\.[^.]+$/, ''));
  function engine() {
    const books = new Map(), tables = new Map(); let last = 0;
    const about = t => { if (t.about) return t.about; let risk = 0; for (const r of t.rows) for (const c of r) { const x = show(c); if (/^(?:0\d+|\d{12,}|\d{1,2}[-/]\d{1,2})$/.test(x)) risk++; } return t.about = { rows: t.rows.length, cols: wide(t.rows), risk }; };
    const list = plan => plan.ids.map(id => tables.get(id)).filter(Boolean);
    const joined = plan => join(list(plan).map(t => ({ label: t.label, rows: typed(t, plan.word) })), plan.mark);
    const api = {
      async open({ id, name, file, enc, sep }, tell) {
        const b = file ? new Uint8Array(await file.arrayBuffer()) : books.get(id).bytes, r = await open(b, name, { enc, sep }, tell); api.close({ id }); if (r.tables.some(t => t.rows.length)) r.tables = r.tables.filter(t => t.rows.length); // 빈 Sheet2, Sheet3은 뺀다
        const one = r.tables.length === 1, base = stem(name);
        const ids = r.tables.map(t => { const k = ++last; Object.assign(t, { label: one ? name : `${name} ${t.name}`, base: one ? base : `${base} - ${clean(t.name)}`, tab: one ? base : t.name }); tables.set(k, t); return k; });
        books.set(id, { ids, bytes: r.kind === 'text' ? b : null, base }); return { kind: r.kind, loose: !!r.tables[0]?.loose, enc: r.enc, bom: r.bom, sep: r.sep, lost: r.lost, tables: r.tables.map((t, i) => ({ id: ids[i], name: t.name, hidden: !!t.hidden, nocalc: t.lost || 0, ...about(t) })) };
      },
      close({ id }) { for (const k of books.get(id)?.ids || []) tables.delete(k); books.delete(id); },
      drop({ table }) { tables.delete(table); },
      // 저장하면 이렇게 나온다: 처음 몇 줄과 줄 수
      look({ plan, at, top = 30 }) {
        const l = list(plan); if (!l.length) return null; const j = plan.join === 'one' && l.length > 1 ? joined(plan) : null, t = tables.get(at) || l[0], rows = j ? j.rows : plan.to === 'xlsx' || plan.to === 'json' ? typed(t, plan.word) : t.rows;
        return { rows: rows.length, cols: wide(rows), risk: l.reduce((a, x) => a + about(x).risk, 0), some: j?.some || [], above: j?.above || 0, head: rows.slice(0, top).map(r => Array.from({ length: Math.min(60, wide(rows)) }, (_, i) => { const c = r[i]; return [plan.to === 'xlsx' ? show(c) : say(c, plan.raw), typeof c === 'object' ? 1 : 0]; })) };
      },
      async make({ plan }, tell) {
        const l = list(plan), notes = new Set(), files = [], seen = new Map(), name = (base, ext) => { const k = seen.get(base) || 0; seen.set(base, k + 1); return base + (k ? ` (${k + 1})` : '') + ext; }, lost = new Map();
        const text = s => { if (plan.enc === 'cp949') { const r = cp949(s); for (const [c, n] of r.lost) lost.set(c, (lost.get(c) || 0) + n); return new Blob([r.bytes], { type: 'text/csv' }); } return new Blob(plan.enc === 'utf8' ? [s] : ['\ufeff', s], { type: 'text/csv;charset=utf-8' }); };
        const one = plan.join === 'one' && l.length > 1, items = one ? [{ base: '합친 표', tab: '합친 표', rows: joined(plan).rows }] : l;
        if (plan.to === 'xlsx' && plan.join === 'sheets') { const from = [...books.values()].filter(b => b.ids.some(i => plan.ids.includes(i))), r = await toXlsx(l.map(t => ({ name: t.tab, rows: typed(t, plan.word) })), tell); r.notes.forEach(n => notes.add(n)); files.push({ name: (from.length === 1 ? from[0].base : '모은 엑셀') + '.xlsx', blob: r.blob }); }
        else for (const [i, t] of items.entries()) {
          const at = p => tell?.((i + p) / items.length); at(0);
          if (plan.to === 'xlsx') { const r = await toXlsx([{ name: t.tab, rows: one ? t.rows : typed(t, plan.word) }], at); r.notes.forEach(n => notes.add(n)); files.push({ name: name(t.base, '.xlsx'), blob: r.blob }); }
          else if (plan.to === 'csv') files.push({ name: name(t.base, plan.sep === '\t' ? '.tsv' : '.csv'), blob: text(toCsv(t.rows, plan)) });
          else files.push({ name: name(t.base, '.json'), blob: new Blob([toJson(one ? t.rows : typed(t, plan.word), plan)], { type: 'application/json' }) });
        }
        if (lost.size) notes.add(`CP949에 없는 글자 ${[...lost.values()].reduce((a, b) => a + b, 0).toLocaleString('ko-KR')}개는 ?로 바뀌었어요: ${[...lost.keys()].slice(0, 8).join(' ')}. 그대로 두려면 UTF-8로 저장하세요.`);
        if (files.length === 1) return { ...files[0], count: 1, notes: [...notes] };
        const blob = await zip(files.map(f => ({ name: f.name, parts: (async function* () { yield new Uint8Array(await f.blob.arrayBuffer()); })() }))); return { name: `${plan.to.toUpperCase()} ${files.length}개.zip`, blob: new Blob([blob], { type: 'application/zip' }), count: files.length, notes: [...notes] };
      }
    };
    return api;
  }

  const api = { Say, format, cell, plain, compile, guess, typed, decode, csv, split, text, json, html, xlsx, open, title, join, cp949, toCsv, toJson, toXlsx, unzip, zip, engine, show, BUILT };
  if (node) { module.exports = api; return; } root.Tables = api;
  // Worker로 열렸을 때: { id, job, data }를 받아 { id, ok } 또는 { id, no }를 돌려준다
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    const e = engine(); let line = Promise.resolve();
    root.onmessage = ({ data: { id, job, data } }) => { line = line.then(async () => { let at = 0; const tell = p => { const n = Math.floor(p * 100); if (n > at) root.postMessage({ id, at: at = n }); }; try { root.postMessage({ id, ok: await e[job](data, tell) }); } catch (x) { root.postMessage({ id, no: x instanceof Say ? x.message : '', why: String(x?.message || x) }); } }); };
    root.postMessage({ ready: true });
  }
})(globalThis);
