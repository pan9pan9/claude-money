// 옛 엑셀 파일(xls, 엑셀 97~2003)에서 값만 읽는다. 표시 형식은 excel-csv.js가 넘겨주는 cell이 한다. Worker에서도 돈다
// 구조는 마이크로소프트가 공개한 [MS-CFB](파일 묶음)와 [MS-XLS](시트 기록)를 따른다
(root => {
  const ERR = { 0: '#NULL!', 7: '#DIV/0!', 15: '#VALUE!', 23: '#REF!', 29: '#NAME?', 36: '#NUM!', 42: '#N/A' };
  const u16 = (b, i) => b[i] | b[i + 1] << 8, u32 = (b, i) => (b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24) >>> 0;
  // 파일 묶음에서 이름으로 덩어리를 꺼낸다
  function store(b, broken) {
    const size = 1 << u16(b, 30), small = 1 << u16(b, 32), per = size / 4, sector = n => { const at = (n + 1) * size; if (at >= b.length) broken(); return b.subarray(at, at + size); }, fat = [], next = new Set();
    const table = n => { const s = sector(n); for (let i = 0; i + 4 <= s.length; i += 4) fat.push(u32(s, i)); };
    for (let i = 0; i < 109 && fat.length < u32(b, 44) * per; i++) table(u32(b, 76 + i * 4));
    for (let n = u32(b, 68); n < 0xfffffffa && fat.length < u32(b, 44) * per; n = u32(sector(n), size - 4)) { if (next.has(n)) broken(); next.add(n); const s = sector(n); for (let i = 0; i < per - 1 && fat.length < u32(b, 44) * per; i++) table(u32(s, i * 4)); }
    const chain = (n, list, get, unit) => { const parts = []; while (n < 0xfffffffa) { if (parts.length > list.length) broken(); parts.push(get(n)); n = list[n] ?? broken(); } const out = new Uint8Array(parts.length * unit); parts.forEach((p, i) => out.set(p, i * unit)); return out; };
    const dir = chain(u32(b, 48), fat, sector, size), items = []; for (let i = 0; i + 128 <= dir.length; i += 128) { const n = u16(dir, i + 64); if (dir[i + 66]) items.push({ name: new TextDecoder('utf-16le').decode(dir.subarray(i, i + Math.max(0, n - 2))), type: dir[i + 66], from: u32(dir, i + 116), size: u32(dir, i + 120) }); }
    const base = items.find(x => x.type === 5); let mini, body;
    return { has: name => items.some(x => x.name === name), get: name => {
      const x = items.find(x => x.name === name); if (!x) return null; if (x.size >= u32(b, 56)) return chain(x.from, fat, sector, size).subarray(0, x.size);
      if (!mini) { const m = u32(b, 60) < 0xfffffffa ? chain(u32(b, 60), fat, sector, size) : new Uint8Array(); mini = Array.from({ length: m.length / 4 }, (_, i) => u32(m, i * 4)); body = chain(base.from, fat, sector, size); }
      return chain(x.from, mini, n => body.subarray(n * small, (n + 1) * small), small).subarray(0, x.size);
    } };
  }
  // 이어지는 기록(CONTINUE)을 넘나들며 글자를 읽는다
  function reader(parts) {
    let k = 0, i = 0; const d8 = new TextDecoder('latin1'), d16 = new TextDecoder('utf-16le'), fit = () => { while (k < parts.length - 1 && i >= parts[k].length) { k++; i = 0; } };
    const byte = () => { fit(); return parts[k][i++]; }, two = () => byte() | byte() << 8, skip = n => { while (n > 0) { fit(); const x = Math.min(n, parts[k].length - i); if (x <= 0) return; i += x; n -= x; } };
    const text = n => { const f = byte(), runs = f & 8 ? two() : 0, more = f & 4 ? two() + two() * 65536 : 0; let deep = f & 1, s = ''; while (n > 0) { if (i >= parts[k].length) { if (k >= parts.length - 1) break; k++; i = 0; deep = parts[k][i++] & 1; } const x = Math.min(n, (parts[k].length - i) >> (deep ? 1 : 0)); if (!x) { i = parts[k].length; continue; } s += (deep ? d16 : d8).decode(parts[k].subarray(i, i += x << (deep ? 1 : 0))); n -= x; } skip(runs * 4 + more); return s; };
    return { byte, two, skip, text, end: () => { fit(); return i >= parts[k].length; } };
  }
  const rk = n => { let v; if (n & 2) v = n >> 2; else { const d = new DataView(new ArrayBuffer(8)); d.setUint32(4, n & 0xfffffffc, true); v = d.getFloat64(0, true); } return n & 1 ? v / 100 : v; };
  function read(b, { cell, wrapText, BUILT, Say }) {
    const broken = () => { throw new Say('파일이 깨져서 열 수 없어요. 원래 파일을 다시 받아 넣어 주세요.'); }, f = store(b, broken), lock = '비밀번호가 걸린 엑셀 파일이에요. 엑셀에서 비밀번호를 푼 뒤 넣어 주세요.';
    if (f.has('EncryptedPackage')) throw new Say(lock); const w = f.get('Workbook');
    if (!w) throw new Say(f.has('Book') ? '엑셀 95보다 오래된 파일은 못 열어요. 엑셀에서 xlsx로 저장한 뒤 넣어 주세요.' : '엑셀 파일이 아니에요. xlsx, csv, json 파일을 넣어 주세요.');
    const v = new DataView(w.buffer, w.byteOffset, w.byteLength), list = [], codes = {}, xfs = []; let shared = [], shift = 0;
    // 기록을 차례로 준다. 뒤에 이어지는 조각은 함께 묶는다
    function* records(at) { while (at + 4 <= w.length) { const id = u16(w, at), n = u16(w, at + 2), from = at + 4, parts = [w.subarray(from, from + n)]; at = from + n; while (at + 4 <= w.length && u16(w, at) === 0x3c) { parts.push(w.subarray(at + 4, at + 4 + u16(w, at + 2))); at += 4 + u16(w, at + 2); } yield { id, at: from, d: parts[0], parts }; } }
    for (const { id, d, parts } of records(0)) {
      if (id === 0x0a) break; if (id === 0x809 && u16(d, 0) !== 0x600) throw new Say('엑셀 95보다 오래된 파일은 못 열어요. 엑셀에서 xlsx로 저장한 뒤 넣어 주세요.'); if (id === 0x2f) throw new Say(lock);
      if (id === 0x22) shift = u16(d, 0) ? 1462 : 0; else if (id === 0x85) { if (!d[5]) list.push({ at: u32(d, 0), hidden: (d[4] & 3) > 0, name: reader([d.subarray(7)]).text(d[6]) }); } else if (id === 0x41e) codes[u16(d, 0)] = reader([d.subarray(4)]).text(u16(d, 2)); else if (id === 0xe0) xfs.push(u16(d, 2));
      else if (id === 0xfc) { const r = reader(parts), n = u32(d, 4); r.skip(8); shared = []; for (let i = 0; i < n && !r.end(); i++) shared.push(r.text(r.two()).replace(/\r\n?/g, '\n')); }
    }
    const code = i => codes[xfs[i]] ?? BUILT[xfs[i]] ?? '';
    return list.map(s => {
      const rows = []; let deep = 0, wait = null; const put = (r, c, x) => { (rows[r] ??= [])[c] = x; }, num = (r, c, x, n) => put(r, c, cell(n, code(x), undefined, shift)), flag = (r, c, n, bad) => put(r, c, bad ? ERR[n] || '#N/A' : { s: n ? 'TRUE' : 'FALSE', v: !!n, f: '', d: false });
      for (const { id, at, d, parts } of records(s.at)) {
        if (id === 0x809) { deep++; continue; } if (id === 0x0a) { if (!--deep) break; continue; } if (deep !== 1) continue; const r = u16(d, 0), c = u16(d, 2), x = u16(d, 4);
        if (id === 0xfd) put(r, c, wrapText(shared[u32(d, 6)] ?? '', code(x))); else if (id === 0x203) num(r, c, x, v.getFloat64(at + 6, true)); else if (id === 0x27e) num(r, c, x, rk(u32(d, 6) | 0));
        else if (id === 0xbd) for (let i = 4, k = c; i + 6 <= d.length - 2; i += 6, k++) num(r, k, u16(d, i), rk(u32(d, i + 2) | 0));
        else if (id === 0x205) flag(r, c, d[6], d[7]); else if (id === 0x204 || id === 0xd6) put(r, c, wrapText(reader([d.subarray(8)]).text(x === undefined ? 0 : u16(d, 6)), code(x)));
        else if (id === 0x06) { if (u16(d, 12) !== 0xffff) num(r, c, x, v.getFloat64(at + 6, true)); else if (d[6] === 0) wait = [r, c, x]; else if (d[6] === 1) flag(r, c, d[8], false); else if (d[6] === 2) flag(r, c, d[8], true); }
        else if (id === 0x207 && wait) { const q = reader(parts); put(wait[0], wait[1], wrapText(q.text(q.two()).replace(/\r\n?/g, '\n'), code(wait[2]))); wait = null; }
      }
      return { name: s.name, hidden: s.hidden, rows: Array.from(rows, r => r ? Array.from(r, c => c ?? '') : []) };
    });
  }
  const api = { read };
  if (typeof module === 'object') module.exports = api; else root.Xls = api;
})(globalThis);
