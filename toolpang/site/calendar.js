// 달력 만들기. 공휴일·음력·절기는 한국천문연구원 달력자료(월력요항 기준)를 옮겼다. 해가 바뀌면 YEARS에 한 해를 더한다
// 그리는 순서는 하나(draw)이고, 펜만 화면(canvas)용과 PDF용이 따로 있다. 모든 일은 기기 안에서 한다
(root => {
  const YEARS = { 2027: {
    // 음력 달이 시작하는 양력 날짜, 음력 달, 날수
    lunar: [['2026-12-09', 11, 30], ['2027-01-08', 12, 30], ['2027-02-07', 1, 29], ['2027-03-08', 2, 30], ['2027-04-07', 3, 29], ['2027-05-06', 4, 30], ['2027-06-05', 5, 29], ['2027-07-04', 6, 29], ['2027-08-02', 7, 30], ['2027-09-01', 8, 29], ['2027-09-30', 9, 29], ['2027-10-29', 10, 30], ['2027-11-28', 11, 30], ['2027-12-28', 12, 30]],
    off: { '1-1': '신정', '2-6': '설날 연휴', '2-7': '설날', '2-8': '설날 연휴', '2-9': '대체공휴일', '3-1': '삼일절', '5-1': '노동절', '5-3': '대체공휴일', '5-5': '어린이날', '5-13': '부처님오신날', '6-6': '현충일', '7-17': '제헌절', '7-19': '대체공휴일', '8-15': '광복절', '8-16': '대체공휴일', '9-14': '추석 연휴', '9-15': '추석', '9-16': '추석 연휴', '10-3': '개천절', '10-4': '대체공휴일', '10-9': '한글날', '10-11': '대체공휴일', '12-25': '성탄절', '12-27': '대체공휴일' },
    near: { '2026-12-25': 1, '2028-1-1': 1, '2028-1-26': 1, '2028-1-27': 1, '2028-1-28': 1 }, // 앞뒤 달의 빨간 날
    terms: { '1-5': '소한', '1-20': '대한', '2-4': '입춘', '2-19': '우수', '3-6': '경칩', '3-21': '춘분', '4-5': '청명', '4-20': '곡우', '5-6': '입하', '5-21': '소만', '6-6': '망종', '6-21': '하지', '7-7': '소서', '7-23': '대서', '8-8': '입추', '8-23': '처서', '9-8': '백로', '9-23': '추분', '10-8': '한로', '10-24': '상강', '11-8': '입동', '11-22': '소설', '12-7': '대설', '12-22': '동지' },
    days: { '2-21': '정월대보름', '4-5': '식목일', '4-6': '한식', '4-19': '4·19혁명', '5-8': '어버이날', '5-15': '스승의날', '5-17': '성년의날', '5-18': '5·18민주화운동', '5-21': '부부의날', '6-9': '단오', '6-25': '6·25전쟁일', '7-20': '초복', '7-30': '중복', '8-8': '칠석', '8-9': '말복', '10-1': '국군의날' }
  } };
  const DOW = ['일', '월', '화', '수', '목', '금', '토'], RED = '#d92d20', BLUE = '#1d4ed8', INK = '#1f2937', SOFT = '#667085', PALE = '#c4cad4', LINE = '#d5dae2', MINE = '#c2410c';
  const num = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5, back = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: (n + 4) % 7 }; };
  const iso = s => num(...s.split('-').map(Number));
  // 한 달을 주마다 7칸으로. 앞뒤 달 날짜는 out
  function grid(y, m, start = 0) {
    const first = num(y, m, 1), n = num(y, m + 1, 1) - first, lead = (back(first).w - start + 7) % 7, out = [];
    for (let i = 0; i < Math.ceil((lead + n) / 7) * 7; i++) { const c = back(first - lead + i); if (i % 7 === 0) out.push([]); out.at(-1).push({ ...c, out: c.m !== m }); }
    return out;
  }
  function lunar(year, y, m, d) { const n = num(y, m, d); for (const [s, lm, len] of YEARS[year].lunar) { const k = n - iso(s); if (k >= 0 && k < len) return { m: lm, d: k + 1 }; } return null; }
  // 음력 날짜가 그해 양력 며칠인지. 그 달에 30일이 없으면 마지막 날로 본다. 한 해에 두 번 올 수도, 안 올 수도 있다
  const solar = (year, m, d) => YEARS[year].lunar.filter(l => l[1] === m).map(([s, , len]) => back(iso(s) + Math.min(d, len) - 1)).filter(c => c.y === year);
  // 내 기념일 [{ name, m, d, moon }]을 '월-일' → 이름들로
  function mark(year, mine) { const o = {}; for (const e of mine) for (const c of e.moon ? solar(year, e.m, e.d) : back(num(year, e.m, e.d)).m === e.m ? [{ m: e.m, d: e.d }] : []) (o[c.m + '-' + c.d] ||= []).push(e.name); return o; }
  function look(o, c) {
    const Y = YEARS[o.year], k = c.m + '-' + c.d, here = c.y === o.year, off = here ? Y.off[k] : '', red = c.w === 0 || !!off || !!Y.near[c.y + '-' + k];
    return { red, color: red ? RED : c.w === 6 ? BLUE : INK, off, names: here ? [...(off ? [[off, RED]] : []), ...(o.marks[k] || []).map(t => [t, MINE]), ...(o.days && Y.days[k] ? [[Y.days[k], SOFT]] : []), ...(o.days && Y.terms[k] ? [[Y.terms[k], SOFT]] : [])] : [], moon: o.moon ? lunar(o.year, c.y, c.m, c.d) : null };
  }
  // 3일 이상 이어서 쉬는 날(토·일·공휴일). 해를 넘기는 연휴는 그해 날짜만 센다
  function breaks(year) {
    const out = []; let run = [];
    for (let n = num(year, 1, 1), end = num(year + 1, 1, 1); n <= end; n++) { const c = back(n); if (n < end && (c.w % 6 === 0 || YEARS[year].off[c.m + '-' + c.d])) run.push(c); else { if (run.length > 2) out.push(run); run = []; } }
    return out;
  }
  // 이어진 공휴일을 '2.6~2.9 설날 연휴'처럼 묶는다. 떨어진 대체공휴일은 앞 휴일 이름을 붙인다
  function holidays(year) {
    const out = []; let last = '';
    for (const [k, name] of Object.entries(YEARS[year].off)) {
      const [m, d] = k.split('-').map(Number), n = num(year, m, d), p = out.at(-1), sub = name === '대체공휴일', base = name.replace(' 연휴', '');
      if (p && n === p.to + 1 && (sub || base === last)) { p.to = n; if (base === last) p.name = base; else p.sub = true; } else out.push({ from: n, to: n, name: sub ? `${last} 대체공휴일` : base });
      if (!sub) last = base;
    }
    return out.map(h => ({ name: h.name + (h.sub ? '(대체공휴일 포함)' : ''), from: back(h.from), to: back(h.to) }));
  }

  const A4 = [595.28, 841.89], size = o => o.way === 'wide' ? [A4[1], A4[0]] : A4;
  // 칸보다 긴 글은 줄이고, 그래도 길면 …로 자른다
  const cut = (p, t, s, bold, max) => { const w = p.width(t, s, bold); if (w <= max) return [t, s]; const k = Math.max(s * .74, s * max / w); if (p.width(t, k, bold) <= max + .1) return [t, k]; const u = [...t]; while (u.length > 1 && p.width(u.join('').trimEnd() + '…', k, bold) > max) u.pop(); return [u.join('').trimEnd() + '…', k]; };
  const say = (p, t, x, y, s, o = {}) => { if (o.max) [t, s] = cut(p, t, s, o.bold, o.max); const w = o.align ? p.width(t, s, o.bold) : 0; p.text(t, x - (o.align === 'end' ? w : o.align === 'middle' ? w / 2 : 0), y, s, o.bold, o.color || INK); return s; };

  // 작은 달 하나. 한 해 달력과 앞뒤 달에 쓴다
  function mini(p, o, y, m, x, top, w, h, title, big) {
    const rows = grid(y, m, o.start), cw = w / 7, rh = h / (big ? 8.8 : 8), s = Math.min(cw * .5, rh * .64);
    say(p, title, big ? x + cw * .5 - s * .45 : x + w / 2, top + rh * .72, s * (big ? 1.6 : 1.1), { bold: true, color: o.ink, align: big ? '' : 'middle' });
    for (let i = 0; i < 7; i++) { const d = (i + o.start) % 7; say(p, DOW[d], x + cw * (i + .5), top + rh * 1.72, s * .82, { color: d === 0 ? RED : d === 6 ? BLUE : SOFT, align: 'middle' }); }
    rows.forEach((r, j) => r.forEach((c, i) => {
      if (c.out) return; const v = look(o, c), cx = x + cw * (i + .5), cy = top + rh * (2.62 + j), own = c.y === o.year && o.marks[c.m + '-' + c.d];
      if (big && own) p.dot(cx, cy - s * .36, s * .92, '#ffe3cf');
      say(p, String(c.d), cx, cy, s, { bold: v.red || !!own, color: v.color, align: 'middle' });
    }));
  }
  // 한 달 한 장
  function month(p, o, m, pic) {
    const [W, H] = size(o), M = 32, wide = o.way === 'wide', band = o.look === 'band', huge = o.look === 'huge'; let L = M, T = M, R = W - M; const B = H - M;
    if (pic) { if (wide) { p.photo(pic, 0, 0, W * .4, H); L = W * .4 + 22; T = 28; } else { p.photo(pic, 0, 0, W, H * .42); T = H * .42 + 16; } }
    const head = pic ? 40 : wide ? 62 : 74, big = pic ? 32 : wide ? 46 : 54, on = band ? '#ffffff' : o.ink;
    if (band) p.rect(pic && wide ? W * .4 : 0, pic ? T - (wide ? 28 : 16) : 0, W, (pic ? head + (wide ? 28 : 16) : T + head) + 2, o.ink);
    say(p, m + '월', L, T + big * .84, big, { bold: true, color: on }); say(p, String(o.year), L + p.width(m + '월', big, true) + 10, T + big * .84, big * .38, { color: band ? '#ffffff' : SOFT });
    if (!pic && !band) { const mw = wide ? 82 : 88, mh = head + 2; [[m - 1, R - mw * 2 - 18], [m + 1, R - mw]].forEach(([k, x]) => { const c = back(num(o.year, k, 1)); mini(p, o, c.y, c.m, x, T - 12, mw, mh, c.m + '월'); }); }
    let top = T + head + 10; const cw = (R - L) / 7, dh = pic ? 20 : 24;
    if (band) p.rect(L, top, R - L, dh, o.ink + '14');
    for (let i = 0; i < 7; i++) { const d = (i + o.start) % 7; say(p, DOW[d], L + cw * (i + .5), top + dh * .68, huge ? 14 : pic ? 10 : 12, { bold: true, color: d === 0 ? RED : d === 6 ? BLUE : INK, align: 'middle' }); }
    top += dh; const rows = grid(o.year, m, o.start), rh = (B - top) / rows.length, small = pic || rh < 62, n = huge ? Math.min(cw * .5, rh * .46) : small ? 14 : 18;
    for (let j = 0; j <= rows.length; j++) p.line(L, top + rh * j, R, top + rh * j, j === 0 && !band ? o.ink : LINE, j === 0 && !band ? 1.4 : .7);
    for (let i = 1; i < 7; i++) p.line(L + cw * i, top, L + cw * i, B, LINE, .7);
    rows.forEach((r, j) => r.forEach((c, i) => {
      const x = L + cw * i, y = top + rh * j, v = look(o, c), pad = small ? 5 : 7, max = cw - pad * 2, ls = huge ? 9.5 : small ? 6.5 : 8;
      say(p, String(c.d), x + pad, y + n * .8 + pad, n, { bold: true, color: c.out ? PALE : v.color });
      if (c.out) return;
      if (v.moon) say(p, (v.moon.d === 1 || v.moon.d === 15 ? '음 ' : '') + v.moon.m + '.' + v.moon.d, x + cw - pad, y + pad + ls * .85, ls, { color: SOFT, align: 'end', max: Math.max(12, max - p.width(String(c.d), n, true) - 4) });
      const ns = huge ? 11.5 : small ? 7.8 : 10.2, room = Math.floor((rh - n - pad - 3) / (ns * 1.32)); let ny = y + n * .8 + pad + ns * 1.42;
      v.names.slice(0, Math.max(1, room)).forEach(([t, color]) => { say(p, t, x + pad, ny, ns, { color, bold: color !== SOFT, max }); ny += ns * 1.32; });
    }));
  }
  // 한 해 한 장
  function whole(p, o, pic) {
    const [W, H] = size(o), M = 34, wide = o.way === 'wide', band = o.look === 'band', huge = o.look === 'huge', cols = wide ? 4 : 3, lines = 12 / cols; let T = M;
    if (pic) { p.photo(pic, 0, 0, W, H * (wide ? .26 : .28)); T = H * (wide ? .26 : .28) + 14; }
    const hs = holidays(o.year), own = Object.entries(o.marks).map(([k, v]) => [k.split('-').map(Number), v.join(', ')]).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]);
    const list = [...hs.map(h => [`${h.from.m}.${h.from.d}${h.to.d !== h.from.d ? '~' + (h.to.m !== h.from.m ? h.to.m + '.' : '') + h.to.d : ''}`, h.name.replace('(대체공휴일 포함)', ''), RED]), ...own.map(([[m, d], t]) => [`${m}.${d}`, t, MINE])];
    const lc = wide ? 6 : 4, ls = 8.4, lh = 13, foot = huge ? 0 : Math.ceil(list.length / lc) * lh + 14, head = pic ? 34 : 56, big = pic ? 28 : 44;
    if (band) p.rect(0, pic ? T - 14 : 0, W, (pic ? 14 : T) + head, o.ink);
    say(p, String(o.year), W / 2, T + big * .8, big, { bold: true, color: band ? '#ffffff' : o.ink, align: 'middle' });
    const top = T + head + (band ? 14 : 4), gap = wide ? 26 : 24, cw = (W - M * 2 - gap * (cols - 1)) / cols, ch = (H - M - foot - top) / lines;
    for (let i = 0; i < 12; i++) mini(p, o, o.year, i + 1, M + (cw + gap) * (i % cols), top + ch * Math.floor(i / cols), cw, ch, i + 1 + '월', true);
    if (huge) return; const y = H - M - foot + 8, w = (W - M * 2) / lc; p.line(M, y, W - M, y, LINE, .7);
    const per = Math.ceil(list.length / lc);
    list.forEach(([d, t, color], i) => { const x = M + w * Math.floor(i / per), ly = y + 12 + lh * (i % per); say(p, d, x, ly, ls, { bold: true, color }); say(p, t, x + 38, ly, ls, { max: w - 42 }); });
  }
  const pages = o => o.span === 'year' ? 1 : 12;
  const draw = (p, o, i) => { const pic = o.photos?.length ? o.photos[i % o.photos.length] : null; p.rect(0, 0, ...size(o), '#ffffff'); if (o.span === 'year') whole(p, o, pic); else month(p, o, i + 1, pic); };

  // 엑셀: 달마다 시트 하나. 날짜는 진짜 날짜 값이라 계산에 쓸 수 있고, 오늘 칸에 색이 들어온다
  function sheets(o) {
    const Book = root.Book || require('./xlsx.js'), rgb = c => 'FF' + c.slice(1).toUpperCase(), col = 'ABCDEFG', xl = c => num(c.y, c.m, c.d) + 25569;
    const fonts = [['1F2937', 11, 0], [o.ink.slice(1), 26, 1], ['FFFFFF', 11, 1], ['1F2937', 14, 1], ['D92D20', 14, 1], ['1D4ED8', 14, 1], ['C4CAD4', 14, 1], ['667085', 9, 0], ['D92D20', 9, 1], ['C2410C', 9, 1]];
    const side = (t, on) => on ? `<${t} style="thin"><color rgb="${rgb(LINE)}"/></${t}>` : `<${t}/>`, border = (a, b) => `<border>${side('left', 1)}${side('right', 1)}${side('top', a)}${side('bottom', b)}<diagonal/></border>`;
    // 칸 모양: 0 기본, 1 제목, 2 요일, 3~6 날짜(평일, 빨간 날, 토요일, 다른 달), 7~9 이름(연한, 공휴일, 내 기념일), 10 메모
    const xf = (f, b, fill, fmt, h, v, wrap) => `<xf numFmtId="${fmt}" fontId="${f}" fillId="${fill}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="${v}"${wrap ? ' wrapText="1"' : ''}/></xf>`;
    const styles = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="d"/></numFmts><fonts count="${fonts.length}">${fonts.map(([c, s, b]) => `<font>${b ? '<b/>' : ''}<sz val="${s}"/><color rgb="FF${c.toUpperCase()}"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>`).join('')}</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="${rgb(o.ink)}"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="4"><border><left/><right/><top/><bottom/><diagonal/></border>${border(1, 0)}${border(0, 0)}${border(0, 1)}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="11"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1, 0, 0, 0, 'left', 'center')}${xf(2, 0, 2, 0, 'center', 'center')}${[3, 4, 5, 6].map(f => xf(f, 1, 0, 164, 'left', 'center')).join('')}${[7, 8, 9].map(f => xf(f, 2, 0, 0, 'left', 'center', 1)).join('')}${xf(0, 3, 0, 0, 'left', 'top', 1)}</cellXfs><cellStyles count="1"><cellStyle name="표준" xfId="0" builtinId="0"/></cellStyles><dxfs count="1"><dxf><fill><patternFill patternType="solid"><fgColor rgb="FFFFF3C4"/><bgColor rgb="FFFFF3C4"/></patternFill></fill></dxf></dxfs></styleSheet>`;
    const text = (ref, s, t) => t ? `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${Book.esc(t)}</t></is></c>` : `<c r="${ref}" s="${s}"/>`;
    const one = m => {
      const rows = grid(o.year, m, o.start); let n = 3, out = `<row r="1" ht="42" customHeight="1">${text('A1', 1, `${o.year}년 ${m}월`)}</row><row r="2" ht="22" customHeight="1">${[...col].map((c, i) => text(c + 2, 2, DOW[(i + o.start) % 7])).join('')}</row>`;
      const h = Math.floor((o.way === 'wide' ? 400 : 640) / rows.length) - 24 - 28;
      for (const r of rows) {
        const vs = r.map(c => look(o, c));
        out += `<row r="${n}" ht="24" customHeight="1">${r.map((c, i) => `<c r="${col[i] + n}" s="${c.out ? 6 : vs[i].red ? 4 : c.w === 6 ? 5 : 3}"><v>${xl(c)}</v></c>`).join('')}</row>`;
        out += `<row r="${n + 1}" ht="28" customHeight="1">${r.map((c, i) => { const v = vs[i], moon = !c.out && v.moon ? `음 ${v.moon.m}.${v.moon.d}` : ''; return text(col[i] + (n + 1), v.off ? 8 : v.names.some(a => a[1] === MINE) ? 9 : 7, c.out ? '' : [v.names.map(a => a[0]).join(', '), moon].filter(Boolean).join('\n')); }).join('')}</row>`;
        out += `<row r="${n + 2}" ht="${h}" customHeight="1">${[...col].map(c => text(c + (n + 2), 10, '')).join('')}</row>`; n += 3;
      }
      return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><tabColor rgb="${rgb(o.ink)}"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:G${n - 1}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"${m === 1 ? ' tabSelected="1"' : ''}><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16.5"/><cols><col min="1" max="7" width="${o.way === 'wide' ? 17 : 12.5}" customWidth="1"/></cols><sheetData>${out}</sheetData><mergeCells count="1"><mergeCell ref="A1:G1"/></mergeCells><conditionalFormatting sqref="A3:G${n - 1}"><cfRule type="expression" dxfId="0" priority="1"><formula>AND(ISNUMBER(A3),A3=TODAY())</formula></cfRule></conditionalFormatting><printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="${o.paper === 'a3' ? 8 : 9}" orientation="${o.way === 'wide' ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="1"/></worksheet>`;
    };
    const all = Array.from({ length: 12 }, (_, i) => i + 1);
    return Book.pack(all.map(i => i + '월'), all.map(one), styles);
  }

  // 한글파일: 달마다 제목 한 줄과 표 하나. 칸을 눌러 일정을 쓸 수 있다. e는 rhwp의 빈 문서
  function hwp(o, e) {
    e.createBlankDocument(); const J = JSON.stringify, page = JSON.parse(e.getPageDef(0)), wide = o.way === 'wide', big = o.paper === 'a3' ? Math.SQRT2 : 1, M = 2835;
    const short = Math.round(59528 * big), long = Math.round(84186 * big), W = wide ? long : short, H = wide ? short : long;
    e.setPageDef(0, J({ ...page, width: short, height: long, landscape: wide, marginLeft: M, marginRight: M, marginTop: M, marginBottom: M, marginHeader: 0, marginFooter: 0 }));
    const u = n => Math.round(n * 100 * big), cw = Math.floor((W - M * 2 - 600) / 7), edge = { type: 1, width: 1, color: LINE }, sides = { borderLeft: edge, borderRight: edge, borderTop: edge, borderBottom: edge };
    const sans = { fontId: e.findOrCreateFontId('함초롬돋움') };
    e.beginBatch();
    for (let m = 1; m <= 12; m++) {
      const rows = grid(o.year, m, o.start), p = (m - 1) * 2, title = `${o.year}년 ${m}월`;
      if (m > 1) { e.splitParagraph(0, p - 1, e.getLogicalLength(0, p - 1)); e.applyParaFormat(0, p, J({ pageBreakBefore: true })); }
      e.insertTextLogical(0, p, 0, title); e.splitParagraph(0, p, e.getLogicalLength(0, p)); if (m > 1) e.applyParaFormat(0, p + 1, J({ pageBreakBefore: false }));
      e.applyParaFormat(0, p, J({ alignment: 'left', lineSpacing: 130 })); e.applyCharFormat(0, p, 0, title.length, J({ ...sans, fontSize: u(24), bold: true, textColor: o.ink }));
      const top = u(9 + 9), rh = Math.floor((H - M * 2 - u(24) * 1.3 - top - 900 * big) / rows.length);
      const t = JSON.parse(e.createTableEx(J({ sectionIdx: 0, paraIdx: p + 1, charOffset: 0, rowCount: rows.length + 1, colCount: 7, treatAsChar: true, colWidths: Array(7).fill(cw), rowHeights: [top, ...rows.map(() => rh)] }))), a = [0, t.paraIdx, t.controlIdx];
      e.setTableProperties(...a, J({ pageBreak: 0 }));
      const put = (i, k, text, props) => { const at = e.getCellParagraphLength(...a, i, k); e.insertTextInCell(...a, i, k, at, text); e.applyCharFormatInCell(...a, i, k, at, at + text.length, J({ ...sans, ...props })); };
      for (let i = 0; i < 7; i++) { e.setCellProperties(...a, i, J({ ...sides, fillType: 'solid', fillColor: o.ink, verticalAlign: 1 })); put(i, 0, DOW[(i + o.start) % 7], { fontSize: u(11), bold: true, textColor: '#ffffff' }); e.applyParaFormatInCell(...a, i, 0, J({ alignment: 'center', lineSpacing: 100 })); }
      rows.flat().forEach((c, j) => {
        const i = j + 7, v = look(o, c); e.setCellProperties(...a, i, J({ ...sides, verticalAlign: 0 }));
        e.applyParaFormatInCell(...a, i, 0, J({ alignment: 'left', lineSpacing: 115 })); put(i, 0, String(c.d), { fontSize: u(15), bold: true, textColor: c.out ? PALE : v.color });
        if (c.out) return; if (v.moon) put(i, 0, `  음 ${v.moon.m}.${v.moon.d}`, { fontSize: u(7.5), bold: false, textColor: SOFT });
        v.names.forEach(([text, color], n) => { e.splitParagraphInCell(...a, i, n, e.getCellParagraphLength(...a, i, n)); put(i, n + 1, text, { fontSize: u(9), bold: color !== SOFT, textColor: color }); });
      });
    }
    e.endBatch(); return e;
  }

  const api = { YEARS, DOW, num, back, grid, lunar, solar, mark, look, breaks, holidays, pages, draw, size, sheets, hwp };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.Calendar = api;
  // ---- 화면 ----
  const FONT = '"Pretendard Variable",Pretendard,sans-serif', CDN = 'https://cdn.jsdelivr.net/', TTF = CDN + 'gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/alternative/Pretendard-';
  // 사진을 칸에 꽉 채울 때 보일 부분. fx, fy는 끌어서 맞춘 자리(0~1)
  const crop = (f, w, h) => { const k = Math.min(f.w / w, f.h / h), sw = w * k, sh = h * k; return [(f.w - sw) * f.fx, (f.h - sh) * f.fy, sw, sh]; };
  function brush(c, k) {
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingQuality = 'high'; const font = (s, b) => { x.font = `${b ? 600 : 400} ${s}px ${FONT}`; };
    const p = { width: (t, s, b) => { font(s, b); return x.measureText(t).width; }, rect: (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, dot: (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); },
      line: (a, b, c2, d, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }, text: (t, a, b, s, bold, c) => { font(s, bold); x.fillStyle = c; x.fillText(t, a, b); },
      photo: (f, a, b, w, h) => { p.at = { f, x: a, y: b, w, h }; x.drawImage(f.img, ...crop(f, w, h), a, b, w, h); } };
    return p;
  }
  api.start = () => {
    const $ = id => document.getElementById(id), I = root.Papers.inside, YEAR = 2027, KEEP = 'calendar';
    let photos = [], mine = [], at = 0, busy = false, pen = null, made = null;
    const now = new Date(); if (now.getFullYear() === YEAR) at = now.getMonth();
    const INKS = { '#1c2742': '남색', '#111827': '검정', '#1d4ed8': '파랑', '#0f766e': '청록', '#166534': '초록', '#b91c1c': '빨강', '#9d174d': '자주', '#6d28d9': '보라', '#7c2d12': '갈색' };
    const saved = (() => { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (e) { return {}; } })();
    if (innerWidth < 700) $('way').value = 'tall';
    for (const id of ['span', 'way', 'look', 'start', 'paper']) if ([...$(id).options].some(o => o.value === saved[id])) $(id).value = saved[id];
    for (const id of ['moon', 'days']) if (typeof saved[id] === 'boolean') $(id).checked = saved[id];
    if (Array.isArray(saved.mine)) mine = saved.mine.filter(e => e && typeof e.name === 'string' && e.m > 0 && e.m < 13 && e.d > 0 && e.d < 32).slice(0, 60);
    const tone = root.Color.mount($('tone'), { value: { ink: /^#[0-9a-f]{6}$/.test(saved.ink) ? saved.ink : '#1c2742' }, sets: { ink: INKS }, change: () => show() });
    const opts = () => ({ year: YEAR, span: $('span').value, way: $('way').value, look: $('look').value, start: Number($('start').value), paper: $('paper').value, ink: tone.value.ink, moon: $('moon').checked, days: $('days').checked, marks: mark(YEAR, mine), photos });
    const keep = o => { try { localStorage.setItem(KEEP, JSON.stringify({ span: o.span, way: o.way, look: o.look, start: String(o.start), paper: o.paper, ink: o.ink, moon: o.moon, days: o.days, mine })); } catch (e) { /* 저장이 막힌 브라우저 */ } };
    const all = o => o.span === 'year' ? `${YEAR}년 달력` : `${YEAR}년 ${at + 1}월`;
    const words = () => ['0123456789.~…년월음' + DOW.join(''), ...Object.values(YEARS[YEAR].off), ...Object.values(YEARS[YEAR].terms), ...Object.values(YEARS[YEAR].days), ...mine.map(e => e.name)].join('');
    const ready = () => Promise.race([Promise.allSettled([400, 600].map(w => document.fonts.load(`${w} 20px "Pretendard Variable"`, words()))), new Promise(r => setTimeout(r, 6000))]);
    function paint(c, o, i, width) { const [W, H] = size(o), k = width / W; c.width = Math.round(W * k); c.height = Math.round(H * k); const p = brush(c, k); draw(p, o, i); return p; }
    function show() {
      const o = opts(), c = $('view'), many = o.span !== 'year'; at = Math.min(at, 11); $('turn').hidden = !many; $('when').textContent = all(o); $('prev').disabled = at === 0; $('next').disabled = at === 11;
      pen = paint(c, o, many ? at : 0, Math.round(Math.max(700, c.clientWidth || 700) * Math.min(2.5, Math.max(1.5, devicePixelRatio || 1)))); c.setAttribute('aria-label', all(o)); c.classList.toggle('has-pic', !!pen.at); $('drag').hidden = !pen.at; keep(o);
      made = null; tell(''); $('rest').hidden = true;
    }
    const tell = t => { $('status').textContent = t; };
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const cross = () => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M18 6 6 18M6 6l12 12'); s.append(p); return s; };
    // 올해 양력 며칠인지. 음력 11월·12월은 한 해에 두 번 올 수 있다
    const dates = e => Object.keys(mark(YEAR, [e])).map(k => k.split('-').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]), read = ([m, d]) => `${m}월 ${d}일(${DOW[back(num(YEAR, m, d)).w]})`;
    let edit = -1, gone = null;
    // 넣은 생일 목록. 줄을 누르면 위 칸으로 올려 고치고, X는 뺀다
    const chips = () => {
      $('mine-list').replaceChildren(...mine.map((e, i) => { const li = el('li'), b = el('button', 'mine-row'), x = el('button', 'mine-off'); b.type = x.type = 'button'; b.setAttribute('aria-pressed', edit === i); b.append(el('b', '', e.name), el('span', '', `${e.moon ? `음력 ${e.m}.${e.d}, ` : ''}${dates(e).map(read).join(', ')}`)); b.addEventListener('click', () => load(edit === i ? -1 : i)); x.setAttribute('aria-label', `${e.name} 빼기`); x.append(cross()); x.addEventListener('click', () => { gone = { e, i }; mine.splice(i, 1); load(-1); tip(`'${e.name}'을 목록에서 뺐어요.`, true); show(); }); li.append(b, x); return li; }));
    };
    const tip = (t, back) => { $('mine-say').textContent = t; $('mine-back').hidden = !back; };
    function load(i) { edit = i; const e = mine[i]; $('name').value = e ? e.name : ''; if (e) { $('kind').value = e.moon ? 'moon' : 'sun'; $('mm').value = e.m; $('dd').value = e.d; const d = dates(e)[0]; if (d && $('span').value !== 'year') { at = d[0] - 1; show(); } } $('add').textContent = e ? '고치기' : '넣기'; tip(''); chips(); }
    // 사진을 누르면 그 사진이 들어간 달을 보여 주고, 아래 단추로 순서를 바꾸거나 뺀다
    let on = -1;
    const pics = () => {
      if (on >= photos.length) on = -1;
      $('pics').replaceChildren(...photos.map((f, i) => { const b = el('button', 'pic'), c = I.canvas(56, 56); c.getContext('2d').drawImage(f.img, ...crop({ ...f, fx: .5, fy: .5 }, 56, 56), 0, 0, 56, 56); b.type = 'button'; b.setAttribute('aria-pressed', on === i); b.setAttribute('aria-label', `사진 ${i + 1}`); b.append(c, el('span', '', String(i + 1))); b.addEventListener('click', () => { on = on === i ? -1 : i; pics(); if (on >= 0 && $('span').value !== 'year') { at = i; show(); } }); return b; }));
      $('pic-acts').hidden = on < 0; $('pic-left').disabled = on < 1; $('pic-right').disabled = on > photos.length - 2;
      $('pic-say').hidden = $('span').value === 'year' || !photos.length; $('pic-say').textContent = photos.length === 1 ? '12달에 같은 사진이 들어가요. 여러 장을 넣으면 달마다 달라져요.' : photos.length < 12 ? `${photos.length}장이 1월부터 차례로 되풀이돼요.` : '1월부터 차례로 들어가요.';
    };
    // ---- 저장 ----
    const save = (blob, name) => { made = { blob, name }; I.save(blob, name); tell(`'${name}' 파일을 저장했어요.`); };
    const base = o => `${YEAR}년 달력`, png = async (o, i) => { const c = I.canvas(1, 1); paint(c, o, i, o.way === 'wide' ? 2526 : 1786); const b = await I.encode(c, 'image/png'); I.free(c); return b; };
    let kit;
    // fontkit은 글자 위치를 2로 나눠 적어서, 길이가 홀수인 글자가 있으면 그다음 글자들이 깨진다. 길이를 4의 배수로 채운다
    const padded = fk => ({ create: (...a) => { const f = fk.create(...a), make = f.createSubset.bind(f); f.createSubset = () => { const s = make(), add = s._addGlyph.bind(s); s._addGlyph = id => { const i = add(id), b = s.glyf[i], n = -b.length & 3; if (n) { const c = new b.constructor(b.length + n).fill(0); c.set(b); s.glyf[i] = c; s.offset += n; } return i; }; return s; }; return f; } });
    async function pdf(o) {
      kit ||= Promise.all([import(CDN + 'npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js'), new Promise((ok, no) => { const e = document.createElement('script'); e.src = CDN + 'npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js'; e.onload = () => ok(root.fontkit); e.onerror = no; document.head.append(e); }), ...['Regular', 'SemiBold'].map(w => fetch(TTF + w + '.ttf').then(r => { if (!r.ok) throw Error('font'); return r.arrayBuffer(); }))]).catch(e => { kit = null; throw e; });
      const [lib, fk, ...files] = await kit, doc = await lib.PDFDocument.create(), [W, H] = size(o), K = o.paper === 'a3' ? Math.SQRT2 : 1; doc.registerFontkit(padded(fk)); doc.setTitle(`${YEAR}년 달력`); doc.setCreator('도구팡');
      const f = []; for (const b of files) f.push(await doc.embedFont(b, { subset: true })); const has = f.map(x => new Set(x.getCharacterSet())), hue = c => lib.rgb(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)), cache = new Map();
      // 글꼴에 없는 글자(한자, 이모지)가 든 글은 화면처럼 그 줄만 그림으로 그려 넣는다. 그냥 두면 그 글자가 빠진다
      const odd = (t, b) => [...t].some(ch => !has[+!!b].has(ch.codePointAt(0))), gauge = I.canvas(1, 1).getContext('2d'), face = (s, b) => `${b ? 600 : 400} ${s}px ${FONT}`, wide = (t, s, b) => { gauge.font = face(100, b); return gauge.measureText(t).width * s / 100; };
      const drawn = async (t, s, b, c) => { const n = 600 / 72 * K, w = wide(t, s, b), pad = s * .2, cv = I.canvas(Math.ceil((w + pad * 2) * n), Math.ceil(s * 1.6 * n)), x = cv.getContext('2d'); x.font = face(s * n, b); x.fillStyle = c; x.fillText(t, pad * n, s * 1.2 * n); const png = await I.encode(cv, 'image/png'), size = [cv.width / n, cv.height / n]; I.free(cv); return [await doc.embedPng(await png.arrayBuffer()), size, pad]; };
      for (let i = 0; i < pages(o); i++) {
        const g = doc.addPage([W * K, H * K]), Y = y => (H - y) * K, later = [], words = [];
        draw({ width: (t, s, b) => odd(t, b) ? wide(t, s, b) : f[+!!b].widthOfTextAtSize(t, s), rect: (x, y, w, h, c) => g.drawRectangle({ x: x * K, y: Y(y + h), width: w * K, height: h * K, color: hue(c), opacity: c.length > 7 ? parseInt(c.slice(7), 16) / 255 : 1 }), dot: (x, y, r, c) => g.drawCircle({ x: x * K, y: Y(y), size: r * K, color: hue(c) }),
          line: (a, b, c, d, color, w) => g.drawLine({ start: { x: a * K, y: Y(b) }, end: { x: c * K, y: Y(d) }, thickness: w * K, color: hue(color) }), text: (t, x, y, s, b, c) => { if (odd(t, b)) { const id = ['글', t, s, !!b, c].join(); if (!cache.has(id)) cache.set(id, drawn(t, s, b, c)); words.push([cache.get(id), x, y, s]); } else if (t) g.drawText(t, { x: x * K, y: Y(y), size: s * K, font: f[+!!b], color: hue(c) }); },
          photo: (pic, x, y, w, h) => { const id = [photos.indexOf(pic), pic.fx, pic.fy, w, h].join(); if (!cache.has(id)) { const [sx, sy, sw, sh] = crop(pic, w, h), n = Math.min(sw / w, 300 / 72 * K), c = I.canvas(w * n, h * n), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(pic.img, sx, sy, sw, sh, 0, 0, c.width, c.height); cache.set(id, I.jpeg(c, .9).then(async b => { I.free(c); return doc.embedJpg(await b.arrayBuffer()); })); } later.push([cache.get(id), { x: x * K, y: Y(y + h), width: w * K, height: h * K }]); } }, o, i);
        for (const [img, where] of later) g.drawImage(await img, where);
        for (const [job, x, y, s] of words) { const [img, [w, h], pad] = await job; g.drawImage(img, { x: (x - pad) * K, y: Y(y + h - s * 1.2), width: w * K, height: h * K }); }
      }
      return new Blob([await doc.save()], { type: 'application/pdf' });
    }
    const act = (id, say, job) => $(id).addEventListener('click', async () => {
      if (busy) return; busy = true; document.querySelectorAll('.saves button').forEach(b => { b.disabled = true; }); $('rest').hidden = true; tell(say);
      try { await ready(); await job(opts()); } catch (e) { console.error(e); tell('만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'); }
      busy = false; document.querySelectorAll('.saves button').forEach(b => { b.disabled = false; });
    });
    act('pdf', 'PDF 만드는 중', async o => save(await pdf(o), base(o) + '.pdf'));
    act('image', '이미지 만드는 중', async o => { if (o.span === 'year') return save(await png(o, 0), base(o) + '.png'); save(await png(o, at), `${YEAR}년 ${at + 1}월 달력.png`); $('rest').hidden = false; });
    act('rest', '12달 이미지 만드는 중', async o => { const files = []; for (let i = 0; i < 12; i++) { tell(`이미지 만드는 중 ${i + 1}/12`); files.push({ name: `${YEAR}년 ${String(i + 1).padStart(2, '0')}월.png`, bytes: new Uint8Array(await (await png(o, i)).arrayBuffer()) }); } save(new Blob(root.Papers.zip(files), { type: 'application/zip' }), base(o) + ' 이미지.zip'); });
    act('excel', '엑셀 만드는 중', async o => save(new Blob(root.Papers.zip(sheets(o)), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), base(o) + '.xlsx'));
    act('hwp', '한글파일 만드는 중', async o => { const mod = await import('/hwp.js'), Doc = await mod.load(p => tell(`한글파일 만드는 기능 받는 중 ${p}%`)); tell('한글파일 만드는 중'); const e = Doc.createEmpty(); try { save(new Blob([hwp(o, e).exportHwp()], { type: 'application/x-hwp' }), base(o) + '.hwp'); } finally { e.free(); } });
    act('print', '인쇄 준비하는 중', async o => {
      const box = document.createElement('div'), css = document.createElement('style'), urls = []; box.className = 'print-only'; css.textContent = `@page{size:${o.paper} ${o.way === 'wide' ? 'landscape' : 'portrait'};margin:0}`;
      for (let i = 0; i < pages(o); i++) { const img = new Image(); img.src = URL.createObjectURL(await png(o, i)); urls.push(img.src); await img.decode(); box.append(img); }
      document.head.append(css); document.body.append(box); const end = () => { box.remove(); css.remove(); urls.forEach(u => URL.revokeObjectURL(u)); removeEventListener('afterprint', end); }; addEventListener('afterprint', end); tell(''); print();
    });
    // ---- 누르기 ----
    const move = n => { at = Math.max(0, Math.min(11, at + n)); show(); }; $('prev').addEventListener('click', () => move(-1)); $('next').addEventListener('click', () => move(1));
    const add = () => { const name = $('name').value.trim(); if (!name) { $('name').focus(); return; } const was = edit, e = { name: name.slice(0, 20), m: Number($('mm').value), d: Number($('dd').value), moon: $('kind').value === 'moon' }, hit = Object.keys(mark(YEAR, [e]))[0]; if (!hit) return tip(`${YEAR}년에는 없는 날짜예요.`); if (was < 0 && mine.length > 59) return tip('60개까지 넣을 수 있어요.'); if (was < 0) mine.push(e); else mine[was] = e; load(-1); const first = dates(e)[0]; tip(was < 0 ? e.moon ? `음력 ${e.m}월 ${e.d}일은 ${YEAR}년 ${read(first)}이에요.` : '' : '고쳤어요.'); at = first[0] - 1; show(); };
    $('mine-back').addEventListener('click', () => { if (gone) mine.splice(gone.i, 0, gone.e); gone = null; load(-1); show(); });
    const swap = n => { [photos[on], photos[on + n]] = [photos[on + n], photos[on]]; on += n; if ($('span').value !== 'year') at = on; pics(); show(); }; $('pic-left').addEventListener('click', () => swap(-1)); $('pic-right').addEventListener('click', () => swap(1)); $('pic-off').addEventListener('click', () => { photos.splice(on, 1); on = -1; pics(); show(); });
    $('add').addEventListener('click', add); $('name').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } });
    $('photo').addEventListener('change', async () => {
      const list = [...$('photo').files], room = 12 - photos.length; $('photo').value = ''; let bad = 0; tell('사진 여는 중');
      for (const f of list.slice(0, Math.max(0, room))) try { const b = await I.bitmap(f, root.Papers.kind(await I.head(f), f.name)), k = Math.min(1, 3600 / Math.max(b.width, b.height)), c = I.canvas(b.width * k, b.height * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close?.(); photos.push({ img: c, w: c.width, h: c.height, fx: .5, fy: .5 }); } catch (e) { bad++; }
      const over = list.length - Math.max(0, room); pics(); show(); if (bad) tell('열지 못한 사진이 있어요. JPG나 PNG로 넣어 주세요.'); else if (over > 0) tell(`사진은 12장까지라 ${over}장은 넣지 않았어요.`);
    });
    // 사진을 끌어 보일 자리를 맞춘다
    const view = $('view'); let hold = null;
    const spot = e => { const r = view.getBoundingClientRect(), k = size(opts())[0] / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    view.addEventListener('pointerdown', e => { const b = pen?.at, [x, y] = spot(e); if (!b || x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h) return; const k = Math.min(b.f.w / b.w, b.f.h / b.h); hold = { b, x, y, fx: b.f.fx, fy: b.f.fy, rx: b.f.w / k - b.w, ry: b.f.h / k - b.h }; view.setPointerCapture(e.pointerId); e.preventDefault(); });
    view.addEventListener('pointermove', e => { if (!hold) return; const [x, y] = spot(e), lim = v => Math.max(0, Math.min(1, v)); if (hold.rx > 1) hold.b.f.fx = lim(hold.fx - (x - hold.x) / hold.rx); if (hold.ry > 1) hold.b.f.fy = lim(hold.fy - (y - hold.y) / hold.ry); show(); });
    ['pointerup', 'pointercancel'].forEach(t => view.addEventListener(t, () => { hold = null; }));
    let sx = null; view.addEventListener('touchstart', e => { sx = hold || e.touches.length > 1 ? null : e.touches[0].clientX; }, { passive: true }); view.addEventListener('touchend', e => { if (sx === null || $('span').value === 'year') return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) move(d < 0 ? 1 : -1); sx = null; });
    document.querySelector('form').addEventListener('input', e => { if (['name', 'mm', 'dd', 'kind', 'photo'].includes(e.target.id) || e.target.closest('#tone')) return; pics(); show(); });
    let wide = 0; new ResizeObserver(() => { const w = view.clientWidth; if (Math.abs(w - wide) > 40) { wide = w; if (!hold) show(); } }).observe(view);
    chips(); pics(); show(); ready().then(show);
  };
})(globalThis);
