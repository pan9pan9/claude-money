// 종이에 바로 쓰는 서식이 함께 쓰는 부품: 글자 칸, 자동 저장, 칸 옮겨 다니기, 추천 말, 쪽 나누기, 미리보기, PDF·한글파일 저장.
// 서식마다 종이 그리기(sheet)와 한글파일(hwp)만 따로 만든다. 이력서는 resume.js, 사직서는 resign.js
(root => {
  // ---- 화면 없이 검사할 수 있는 셈 ----
  const real = (y, m, d) => y >= 1900 && y <= 2099 && m >= 1 && m <= 12 && (d === undefined || d >= 1 && d <= new Date(y, m, 0).getDate()), pad = n => String(n).padStart(2, '0');
  // 여러 모양으로 쓴 날짜를 [년, 월, 일]로. 일은 없을 수 있다. 날짜가 아니면 null
  function parts(s) {
    const t = String(s).trim(), d = t.replace(/\D/g, ''); if (!d || /[가-힣a-z]/i.test(t.replace(/[년월일]/g, ''))) return null; const p = t.match(/\d+/g).map(Number), full = y => y < 100 ? y + (y > 50 ? 1900 : 2000) : y, ok = a => real(...a) ? a : null;
    if (p.length > 1) return p.length < 4 ? ok([full(p[0]), ...p.slice(1)]) : null; if (d.length === 8) return ok([+d.slice(0, 4), +d.slice(4, 6), +d.slice(6)]); return d.length === 6 ? ok([+d.slice(0, 4), +d.slice(4)]) || ok([full(+d.slice(0, 2)), +d.slice(2, 4), +d.slice(4)]) : null;
  }
  // 202303, 2023-3, 23.3처럼 써도 2023.03으로. 현재, 재학 같은 말은 그대로 둔다
  const date = s => { const p = parts(s); return p ? [p[0], ...p.slice(1).map(pad)].join('.') : String(s).trim(); };
  // 2027년 1월 31일
  const day = s => { const p = parts(s); return p ? `${p[0]}년 ${p[1]}월${p[2] ? ` ${p[2]}일` : ''}` : String(s).trim(); };
  function phone(s) { const t = String(s).trim(), d = t.replace(/\D/g, ''); if (/[^\d\s().-]/.test(t)) return t; const m = d.match(/^(02|0\d{2})(\d{3,4})(\d{4})$/); return m ? m.slice(1).join('-') : t; }
  // 다가오는 날짜 칸. 1월 15일이나 1.15처럼 연도를 빼도 된다. 두 달 넘게 지난 날이면 내년으로 본다
  const soon = (s, now = new Date()) => { const m = /^\s*(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})\s*일?\s*$/.exec(s); if (!m || !real(now.getFullYear(), +m[1], +m[2])) return day(s); const y = now.getFullYear(); return `${new Date(y, m[1] - 1, +m[2]) < now - 60 * 864e5 ? y + 1 : y}년 ${+m[1]}월 ${+m[2]}일`; };
  // 받침을 보고 '로'와 '으로'를 고른다
  const ro = s => { const c = String(s).trim().replace(/[)\]'"]+$/, '').slice(-1).charCodeAt(0), n = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0; return n && n !== 8 ? '으로' : '로'; };
  // PNG(data:)의 머리에서 가로와 세로를 읽어 w×h(mm) 안에 맞춘다
  function png(url, w, h) { const b = atob(url.split(',')[1].slice(0, 44)), n = i => [0, 1, 2, 3].reduce((s, k) => s * 256 + b.charCodeAt(i + k), 0), px = [n(16), n(20)], k = Math.min(w / px[0], h / px[1]); return { px, mm: px.map(x => x * k) }; }
  // 금액을 한글로. 1100000 → 일백일십만. 돈을 적는 서류는 고치지 못하게 '일'도 다 적는다
  const hangul = n => { let s = ''; for (let i = 0, k = BigInt(Math.round(Math.abs(n))); k; i++, k /= 10000n) { const four = String(k % 10000n).padStart(4, '0'), t = [...four].map((d, j) => +d ? '일이삼사오육칠팔구'[d - 1] + ['천', '백', '십', ''][j] : '').join(''); if (t) s = t + ['', '만', '억', '조', '경'][i] + s; } return s || '영'; };
  const comma = n => n.toLocaleString('ko-KR');
  // 쓴 금액을 숫자로. 1,100,000 / 110만 / 1억 2천만 / 5만 5천원. 금액이 아니면 null
  function won(v) {
    const t = String(v).replace(/[\s,₩]|원정?$/g, ''), m = /^(-?)(?:([\d.천백십]+)억)?(?:([\d.천백십]+)만)?([\d.천백십]+)?$/.exec(t); if (!m || !/\d/.test(t)) return null;
    const small = x => { if (!x) return 0; const p = /^(?:(\d*\.?\d+)천)?(?:(\d*\.?\d+)백)?(?:(\d*\.?\d+)십)?(\d*\.?\d+)?$/.exec(x); return p ? (p[1] || 0) * 1000 + (p[2] || 0) * 100 + (p[3] || 0) * 10 + Number(p[4] || 0) : NaN; };
    const n = Math.round((small(m[2]) * 1e8 + small(m[3]) * 1e4 + small(m[4])) * 100) / 100; return Number.isFinite(n) && n < 1e15 ? (m[1] ? -n : n) : null;
  }
  // 사업자등록번호 열 자리에 줄을 넣는다
  const bizno = s => { const t = String(s).trim(), d = t.replace(/\D/g, ''); return d.length === 10 && !/[^\d\s-]/.test(t) ? `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}` : t; };
  // 연도를 넘겨 달을 더한다. 그달에 같은 날이 없으면 말일
  const after = (y, m, d, n) => { const last = new Date(y, m + n, 0).getDate(), t = new Date(y, m - 1 + n, Math.min(d, last)); return [t.getFullYear(), t.getMonth() + 1, t.getDate()]; };
  // 낱말을 PDF에 놓을 글자들로. [글자, 글꼴에 있나]. 낱글자가 아니라 눈에 보이는 한 글자씩이라 ☎️나 👍🏻도 하나다. 안 보이는 이음 글자는 뺀다
  const HIDDEN = /[\p{Cf}\ufe0e\ufe0f]/gu, each = Intl.Segmenter ? s => [...new Intl.Segmenter('ko').segment(s)] : s => { let i = 0; return [...s].map(c => ({ segment: c, index: (i += c.length) - c.length })); };
  const glyphs = (word, has) => each(word).map(({ segment: g, index }) => { const t = g.normalize('NFC').replace(HIDDEN, ''); return { g, index, t, ok: [...t].every(c => has.has(c.codePointAt(0))) }; });
  const LONG = 2e5; // 저장해 둔 긴 글을 다시 읽을 때의 한도. 짧게 두면 새로 고칠 때 뒤가 잘려 사라진다
  const api = { parts, date, day, soon, phone, ro, png, hangul, comma, after, won, bizno, glyphs, LONG };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // ---- 종이에 놓는 것 ----
  // 단추 안의 선 그림. 종이에 바로 쓰는 서식의 단추는 모두 여기 것을 쓴다
  const ICON = { plus: 'M12 5v14M5 12h14', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', close: 'M18 6 6 18M6 6l12 12', check: 'M20 6 9 17l-5-5', copy: 'M8 8h13v13H8zM16 8V3H3v13h5', pen: 'M17 3a2.8 2.8 0 1 1 4 4L7.5 20.500 2 22l1.500-5.500zM15 5l4 4', photo: 'M4 7h4l2-3h4l2 3h4v13H4zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7' };
  const icon = name => { const N = 'http://www.w3.org/2000/svg', g = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('class', 'cv-ico'); g.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[name]); g.append(p); return g; };
  const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined && k !== '')); return e; };
  // text는 글자나 [그림, 글자]. 그림만 있는 단추는 label을 꼭 준다
  const button = (cls, text, fn, label = [text].flat().filter(x => typeof x === 'string').join(' ')) => { const b = el('button', cls, ...[text].flat()); b.type = 'button'; b.setAttribute('aria-label', label); if (![text].flat().some(x => typeof x === 'string' && x)) b.title = label; b.addEventListener('click', fn); return b; };
  // 켜고 끄는 단추: 넣었으면 체크, 뺐으면 더하기 그림
  const toggle = (name, on, fn, label = name) => { const b = button('', [icon(on ? 'check' : 'plus'), name], fn, label); b.setAttribute('aria-pressed', on); return b; };
  // 줄을 옮기고 지우는 단추 묶음. up과 down이 없으면 눌리지 않는다
  const acts = (name, up, down, drop) => el('div', 'cv-acts', ...[['up', '위로', up], ['down', '아래로', down], ['trash', '지우기', drop]].map(([i, say, fn]) => { const b = button('', icon(i), fn || (() => {}), `${name} ${say}`.trim()); b.disabled = !fn; return b; }));
  // 추천 말에 넣는 '달력에서 고르기'. 브라우저의 날짜 고르기를 띄운다
  const calendar = done => { const i = el('input'); i.type = 'date'; i.tabIndex = -1; if (!i.showPicker) return ''; i.addEventListener('change', () => i.value && done(day(i.value))); const b = button('cv-cal', '달력에서 고르기', () => i.showPicker()); b.tabIndex = -1; b.addEventListener('pointerdown', e => e.preventDefault()); b.append(i); return b; };
  const RAW = (() => { const e = document.createElement('i'); try { e.contentEditable = 'plaintext-only'; } catch (x) { /* 옛 브라우저 */ } return e.contentEditable === 'plaintext-only' ? 'plaintext-only' : 'true'; })();
  // '31%로'가 % 뒤에서 갈라지지 않게 안 보이는 이음 글자를 넣는다
  const glue = t => t.replace(/([%‰℃])(?=[가-힣])/g, '$1\u2060');
  // 글자 한 칸을 만드는 함수를 준다. mode: edit 쓰는 화면, out 저장할 것(비었으면 null이라 자리도 없어진다), demo 예시가 옅게 든 양식
  // more: fix 다 쓰면 고쳐 적기, tips 자주 쓰는 말(함수도 된다), kind text(엔터로 줄 바꿈)·line(줄마다 한 칸), mode 휴대폰 자판, cls
  const field = mode => (o, k, ph, name, more = {}) => {
    const v = o[k] || ''; if (mode !== 'edit') return !v.trim() && (mode !== 'demo' || ph === null) ? null : el('span', 'cv-v' + (more.cls ? ' ' + more.cls : '') + (v.trim() ? '' : ' is-ph'), glue(v.trim() || ph));
    const e = el('span', 'cv-f' + (more.cls ? ' ' + more.cls : '')); e.contentEditable = RAW; e.tabIndex = 0; e.dataset.ph = ph ?? ''; e.setAttribute('role', 'textbox'); e.setAttribute('aria-label', name); e.spellcheck = false; e.enterKeyHint = more.kind === 'text' ? 'enter' : 'next'; if (more.mode) e.inputMode = more.mode; e.textContent = v; e._f = { o, k, ...more }; return e;
  };
  // 긴 글을 놓인 줄마다 한 덩이로 나눈다. 저장할 종이에서만 한다. 쓰는 칸은 나누면 글을 고칠 수 없다
  function lines(v) {
    const p = v.firstChild, out = []; if (!p || v.dataset.cut) return [...v.children]; v.dataset.cut = 1; const r = document.createRange(); let at = 0;
    for (const row of p.data.split('\n')) { let top = null, line = ''; for (const m of row.matchAll(/\s*\S+/g)) { const a = at + m.index + m[0].search(/\S/); r.setStart(p, a); r.setEnd(p, at + m.index + m[0].length); const y = r.getClientRects()[0]?.top ?? 0; if (top !== null && y - top > 4) { out.push(line); line = m[0].trimStart(); } else line += m[0]; top = r.getClientRects().length > 1 ? [...r.getClientRects()].at(-1).top : y; } out.push(line); at += row.length + 1; }
    v.replaceChildren(...out.map(t => el('span', 'cv-ln', t || '\u00a0'))); return [...v.children];
  }
  // 글 v를 줄마다 내릴 수 있는 덩이들로. 첫 두 줄은 앞의 제목(head)과 함께 다니고, 마지막 한 줄만 다음 쪽으로 넘기지 않는다
  function cut(head, v) { const l = lines(v), n = l.length, out = [[head, l[Math.min(1, n - 1)]]]; for (let i = 2; i < n; i++) if (i === n - 2) { out.push([l[i], l[n - 1]]); break; } else out.push([l[i]]); return out; }
  const wipe = e => { e.querySelectorAll('.cv-leaf,[data-copy]').forEach(x => x.remove()); e.querySelectorAll('[data-push]').forEach(x => { x.style.marginTop = ''; delete x.dataset.push; }); };
  // 쪽 나누기. 한 덩이가 쪽 끝에 걸리면 다음 쪽 첫 줄로 내린다. 덩이는 [내릴 것, 끝, 늘 새 쪽에서 시작하나, 새 쪽 맨 위에 되풀이할 머리줄, 쪽 끝에 걸리면 통째로 내리지 않고 나눌 긴 글인가]. gap은 화면에서 종이 사이의 틈. 위아래 여백은 종이의 padding을 쓴다
  // 한 덩이가 한 쪽보다 길면 그 안의 글을 줄마다 나눈다. 쓰는 화면에서는 나눌 수 없어 0을 돌려준다
  // 종이에 data-airs(여백의 배율들)가 있으면, 빈 곳만 줄여 한 쪽에 들어가는 첫 배율을 쓴다. 그래도 넘치면 본래 여백으로 나눈다
  function leaves(e, gap = 0, blocks = []) {
    const airs = e.dataset.airs?.split(' ') || []; for (const air of airs) { e.style.setProperty('--air', air); if (lay(e, gap, blocks) === 1) return 1; } if (airs.length) e.style.setProperty('--air', airs[0]); return lay(e, gap, blocks);
  }
  function lay(e, gap, blocks) {
    const box = e.parentNode, H = e.clientWidth / 210 * 297, css = getComputedStyle(e), top = parseFloat(css.paddingTop), low = parseFloat(css.paddingBottom), room = H - top - low, y = () => e.getBoundingClientRect().top, list = [...blocks], edit = !!e.querySelector('.cv-f'), done = new Set(); let last = 0; // done: 이번에 줄로 나눈 글. 여백을 바꿔 다시 잴 때는 앞에 나눈 줄을 또 쓴다
    // 앞에 정한 높이가 남아 있으면 맨 아래에 붙는 글의 자리를 잘못 잰다. 재는 동안 화면이 튀지 않게 바깥 높이를 잡아 둔다
    box.style.minHeight = box.offsetHeight + 'px'; wipe(e); e.style.minHeight = H + 'px';
    for (let i = 0; i < list.length; i++) {
      const [push, end = push, fresh, head, flow] = list[i], y0 = y(), a = push.getBoundingClientRect().top - y0, b = end.getBoundingClientRect().bottom - y0, n = Math.floor(a / (H + gap)), limit = n * (H + gap) + H - low;
      if (b - a >= room || flow && b > limit + .5 && b - a > room / 4) {
        if (edit) { box.style.minHeight = ''; return 0; } const tall = x => x.getBoundingClientRect().height, v = [push, end].flatMap(x => [x, ...x.querySelectorAll('.cv-v')]).filter(x => x.matches('.cv-v') && !done.has(x) && x.firstChild && ![...x.parentNode.childNodes].some(k => k.nodeType === 3)).sort((p, q) => tall(q) - tall(p))[0];
        if (v) { done.add(v); const parts = cut(push, v); parts.at(-1)[1] = end; parts[0].push(fresh, head); list.splice(i--, 1, ...parts); continue; }
      }
      if (fresh || b > limit + .5 && b - a < room) { let at = push; if (head) { at = head.cloneNode(true); for (const k in { ...at.dataset }) delete at.dataset[k]; at.dataset.copy = ''; at.setAttribute('aria-hidden', 'true'); push.before(at); } const was = parseFloat(getComputedStyle(at).marginTop); at.style.marginTop = was + (n + 1) * (H + gap) + top - (at.getBoundingClientRect().top - y0) + 'px'; at.dataset.push = ''; }
      last = Math.floor((end.getBoundingClientRect().bottom - y() - .5) / (H + gap));
    }
    const n = last + 1; for (let i = n - 1; i >= 0; i--) { const l = el('div', 'cv-leaf'); l.style.top = i * (H + gap) + 'px'; l.style.height = H + 'px'; e.prepend(l); } e.classList.toggle('is-over', n > 1); e.style.minHeight = n * (H + gap) - gap + 'px'; box.style.minHeight = ''; return n;
  }

  // ---- PDF ----
  const CDN = 'https://cdn.jsdelivr.net/', TTF = CDN + 'gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/alternative/Pretendard-', MYEONGJO = CDN + 'gh/fonts-archive/NanumMyeongjo/NanumMyeongjo';
  const FONTS = { 400: TTF + 'Regular.ttf', 600: TTF + 'SemiBold.ttf', 700: TTF + 'Bold.ttf', m400: MYEONGJO + '.ttf', m700: MYEONGJO + 'Bold.ttf' }, got = {};
  const bytes = k => got[k] ||= fetch(FONTS[k]).then(r => { if (!r.ok) throw Error('font'); return r.arrayBuffer(); }).catch(e => { delete got[k]; throw e; });
  let kit; const tools = () => kit ||= Promise.all([import(CDN + 'npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js'), new Promise((ok, no) => { const e = document.createElement('script'); e.src = CDN + 'npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js'; e.onload = () => ok(root.fontkit); e.onerror = no; document.head.append(e); })]).catch(e => { kit = null; throw e; });
  // fontkit은 글자 위치를 2로 나눠 적어서, 길이가 홀수인 글자가 있으면 그다음 글자들이 깨진다. 길이를 4의 배수로 채운다
  const padded = fk => ({ create: (...a) => { const f = fk.create(...a), make = f.createSubset.bind(f); f.createSubset = () => { const b = make(), add = b._addGlyph.bind(b); b._addGlyph = id => { const i = add(id), g = b.glyf[i], n = -g.length & 3; if (n) { const c = new g.constructor(g.length + n).fill(0); c.set(g); b.glyf[i] = c; b.offset += n; } return i; }; return b; }; return f; } });
  const face = c => (/^"?Nanum Myeongjo/.test(c.fontFamily) ? 'm' : '') + (+c.fontWeight > 650 ? 700 : +c.fontWeight > 500 ? (/^"?Nanum Myeongjo/.test(c.fontFamily) ? 700 : 600) : 400);
  // 화면에 놓인 글자 자리를 그대로 읽어 PDF에 진짜 글자로 놓는다. 그래서 화면과 똑같고, 글자를 고르거나 찾을 수 있다.
  // 글자 말고는 선(.cv-rule), 점(.cv-dot), 그림(.cv-img)만 그린다. 종이에 새 모양을 더하면 이 셋으로 만든다
  // 글꼴에 없는 글자(한자, ㉠, ☎, 그림 글자)는 화면에 보이는 그대로 작은 그림으로 놓고, 찾고 복사할 수 있게 안 보이는 글자를 얹는다. 기기도 못 그리는 글자는 lost에 그 언저리 글을 알린다
  async function pdf(make, title, lost = () => {}) {
    const { e, n } = make(), all = []; for (let t, w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); (t = w.nextNode());) if (t.data.trim()) all.push([t, getComputedStyle(t.parentNode)]); const need = [...new Set(all.map(([, c]) => face(c)))];
    await Promise.race([Promise.allSettled(all.map(([t, c]) => document.fonts.load(`${c.fontWeight} 20px ${c.fontFamily.split(',')[0]}`, t.data))), new Promise(r => setTimeout(r, 6000))]);
    const [[lib, fk], ...files] = await Promise.all([tools(), ...need.map(bytes)]), doc = await lib.PDFDocument.create(), PH = 841.89, K = 595.28 / e.clientWidth, H = e.clientWidth / 210 * 297, at = e.getBoundingClientRect(); doc.registerFontkit(padded(fk)); doc.setTitle(title); doc.setCreator('도구팡'); doc.setLanguage('ko');
    const font = {}; for (const [i, k] of need.entries()) { const f = await doc.embedFont(files[i], { subset: true }); font[k] = [f, new Set(f.getCharacterSet())]; } const leaf = Array.from({ length: n }, () => doc.addPage([595.28, PH]));
    const hue = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return lib.rgb(r / 255, g / 255, b / 255); }, spot = y => { const i = Math.min(n - 1, Math.max(0, Math.floor(y / H))); return [leaf[i], y - i * H]; }, pen = document.createElement('canvas').getContext('2d');
    for (const x of e.querySelectorAll('.cv-rule')) { const b = x.getBoundingClientRect(), [g, y] = spot(b.top - at.top); g.drawRectangle({ x: (b.left - at.left) * K, y: PH - (y + b.height) * K, width: b.width * K, height: b.height * K, color: hue(getComputedStyle(x).backgroundColor) }); }
    for (const x of e.querySelectorAll('.cv-dot')) { const b = x.getBoundingClientRect(), [g, y] = spot(b.top - at.top); g.drawCircle({ x: (b.left - at.left + b.width / 2) * K, y: PH - (y + b.height / 2) * K, size: b.width / 2 * K, color: hue(getComputedStyle(x).backgroundColor) }); }
    // 글꼴에 없는 글자 하나를 그림으로 놓는다. pen의 글꼴로 그려서 화면과 같다. 기기에도 없으면 false
    const pics = new Map(), names = new Map(), gone = []; let blank;
    async function stamp(g, text, wide, { x, base, size, up, tall, color }) {
      const Z = 4, pad = size * .3, w = Math.ceil((wide + pad * 2) * Z), h = Math.ceil((tall + pad * 2) * Z), key = [text, pen.font, color, w].join('|');
      const draw = ch => { const k = document.createElement('canvas'); k.width = w; k.height = h; const p = k.getContext('2d'); p.scale(Z, Z); p.font = pen.font; p.fillStyle = color; p.fillText(ch, pad, pad + up); return k.toDataURL('image/png'); };
      if (!pics.has(key)) { const url = draw(text); pics.set(key, url === draw('') ? null : !/[\p{Co}\p{Cn}]/u.test(text) && url !== draw('\u0378') && await doc.embedPng(url)); } const pic = pics.get(key); if (!pic) return pic === null; // 빈칸처럼 그릴 것이 없는 글자는 그대로 둔다
      g.drawImage(pic, { x: (x - pad) * K, y: PH - (base - up - pad) * K - h / Z * K, width: w / Z * K, height: h / Z * K });
      const N = v => lib.PDFNumber.of(Math.round(v * 1e4) / 1e4), op = (name, ...a) => lib.PDFOperator.of(name, a), hex = [...Array(text.length).keys()].map(i => text.charCodeAt(i).toString(16).padStart(4, '0')).join(''); if (/[\ud800-\udfff]/.test(text)) return true; blank ||= import('/hwp.js').then(m => m.blankFont(doc, lib)).catch(() => null);
      const ref = await blank; if (ref && !names.has(g)) names.set(g, g.node.newFontDictionary('Blank', ref)); if (ref) g.pushOperators(op('q'), op('BT'), op('Tr', N(3)), op('Tf', names.get(g), N(size * K)), op('Tz', N(wide / (text.length * size) * 100)), op('Td', N(x * K), N(PH - base * K)), op('Tj', lib.PDFHexString.of(hex)), op('ET'), op('Q')); return true;
    }
    const r = document.createRange();
    for (const [t, c] of all) {
      const size = parseFloat(c.fontSize), [f, has] = font[face(c)], gap = parseFloat(c.letterSpacing) || 0, color = hue(c.color); pen.font = `${c.fontWeight} ${size}px ${c.fontFamily}`; const m = pen.measureText('가'), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent;
      for (const word of t.data.matchAll(/\S+/g)) {
        // 낱말이 두 줄로 갈라졌거나 글꼴에 없는 글자가 있으면 글자마다 자리를 읽어, 같은 줄에 이어진 글자끼리 묶는다
        const bits = [], list = glyphs(word[0], has); r.setStart(t, word.index); r.setEnd(t, word.index + word[0].length);
        if (r.getClientRects().length < 2 && list.every(x => x.ok)) bits.push([list.map(x => x.t).join(''), r.getBoundingClientRect(), true]);
        else for (const x of list) { if (!x.t) continue; r.setStart(t, word.index + x.index); r.setEnd(t, word.index + x.index + x.g.length); const b = r.getBoundingClientRect(), last = bits.at(-1); if (x.ok && last?.[2] && Math.abs(last[1].top - b.top) < 2) last[0] += x.t; else bits.push([x.ok ? x.t : x.g, b, x.ok]); }
        for (const [text, b, ok] of bits) {
          const [g, y] = spot(b.top - at.top + b.height / 2), x = b.left - at.left, base = y - b.height / 2 + (b.height - tall) / 2 + up; if (!ok) { if (!await stamp(g, text, b.width, { x, base, size, up, tall, color: c.color })) gone.push(t.data.slice(Math.max(0, word.index - 6), word.index + word[0].length + 8).trim()); continue; }
          g.pushOperators(lib.setCharacterSpacing(gap * K)); g.drawText(text, { x: x * K, y: PH - base * K, size: size * K, font: f, color }); g.pushOperators(lib.setCharacterSpacing(0));
        }
      }
    }
    if (gone.length) lost([...new Set(gone)]);
    for (const x of e.querySelectorAll('.cv-img')) { const b = x.getBoundingClientRect(), [g, y] = spot(b.top - at.top + b.height / 2), pic = await (x.src.startsWith('data:image/png') ? doc.embedPng(x.src) : doc.embedJpg(x.src)), k = getComputedStyle(x).objectFit === 'contain' && Math.min(b.width / pic.width, b.height / pic.height), w = k ? pic.width * k : b.width, h = k ? pic.height * k : b.height; g.drawImage(pic, { x: (b.left - at.left + (b.width - w) / 2) * K, y: PH - (y + h / 2) * K, width: w * K, height: h * K }); }
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }

  // ---- 서식 한 쪽을 움직인다 ----
  // o: key 저장 이름, blank, read, any, sheet(s, mode, act), blocks(종이), title(s, 비었나), hwp(e, s, 비었나), hello 처음 안내, act(ui) 단추가 할 일, on 바뀔 때마다, after 그린 뒤, fits 줄이는 단계
  // 있을 때만: long(긴 글이라 쓰는 화면을 쪽으로 나누지 않는다), start(s) 처음 열 때 다른 서식에서 옮겨 올 내용(없으면 null), xlsx(s, 비었나) 엑셀 파일 목록, clear(s) 새로 쓸 때 남길 것을 담은 새 내용(못 지우면 null)
  api.app = o => {
    const I = root.Papers.inside, $ = id => document.getElementById(id), host = $('sheet'), small = matchMedia('(max-width:767px)'); let s = o.blank(), page; try { s = o.read(JSON.parse(localStorage.getItem(o.key))); } catch (e) { /* 저장된 것이 없거나 깨졌다 */ }
    const came = !o.any(s) && o.start?.(s); if (came) s = came;
    const ui = { get s() { return s; }, get page() { return page; }, draw, store, note, back, put, all, set: v => { s = o.read(v); draw(); o.side?.(ui); } }, act = o.act(ui);

    // 이 기기에 저장
    const keep = () => { try { if (o.any(s)) localStorage.setItem(o.key, JSON.stringify(s)); else localStorage.removeItem(o.key); return true; } catch (e) { return false; } };
    let timer, drawing = false; function store() { clearTimeout(timer); timer = setTimeout(() => say(keep()), 250); state(); } addEventListener('pagehide', keep);

    // 그리기
    function draw() { drawing = true; tip(); page = o.sheet(s, 'edit', act); host.replaceChildren(page); drawing = false; fold(); state(); o.on?.(ui); }
    // 넓은 화면에서는 저장될 쪽대로 나눠 보인다. 휴대폰이거나, 한 쪽보다 긴 글이 있으면 한 장으로 잇는다
    function fold() { if (!small.matches && !o.long && leaves(page, 24, o.blocks(page))) return; wipe(page); page.style.minHeight = small.matches ? '' : page.clientWidth / 210 * 297 + 'px'; const l = el('div', 'cv-leaf'); l.style.top = 0; l.style.height = '100%'; page.prepend(l); }
    // 저장될 종이. 안 보이는 곳에 진짜 크기(A4, 794px)로 그려서 쪽수와 PDF에 쓴다
    const paper = (box, gap, v = s) => { const e = o.sheet(v, o.any(s) ? 'out' : 'demo', act); box.replaceChildren(e); return { e, n: leaves(e, gap, o.blocks(e)) }; }, ready = (fit = s.fit) => paper($('real'), 0, { ...s, fit });
    let pages = 1, idle; function state() { clearTimeout(idle); idle = setTimeout(() => { pages = ready().n; say(true); if (!o.fits) return; const better = pages > 1 && o.any(s) ? o.fits.findIndex((_, i) => i > s.fit && ready(i).n < pages) : -1, b = $('fit'); b.hidden = better < 0 && !s.fit; b.dataset.to = better < 0 ? 0 : better; b.textContent = better < 0 ? '원래 크기로' : pages === 2 ? '한 장에 맞추기' : `${pages - 1}장으로 줄이기`; }, 200); }
    function say(ok) { $('say').textContent = !o.any(s) ? o.hello : `${pages}쪽 · ${ok ? '이 기기에 저장됐어요' : '저장 공간이 없어 이 기기에 못 남겼어요'}${page.querySelectorAll('.cv-leaf').length > pages ? '. 옅은 글씨는 저장할 때 빠져요' : ''}`; }
    let hush; function note(t, fn) { const b = $('note'); clearTimeout(hush); b.replaceChildren(el('span', '', t)); if (fn) b.append(button('', '되돌리기', () => { fn(); b.hidden = true; })); b.hidden = false; hush = setTimeout(() => { b.hidden = true; }, fn || t.length > 40 ? 7000 : 3500); }
    function back(t, was) { note(t, () => { ui.set(JSON.parse(was)); store(); }); }

    // 칸 사이를 옮겨 다니기
    function all() { return [...page.querySelectorAll('.cv-f')]; } const range = () => { const g = getSelection(); return g.rangeCount ? g.getRangeAt(0) : null; };
    function put(e, end = true) { e.focus(); const r = document.createRange(); r.selectNodeContents(e); r.collapse(!end); const g = getSelection(); g.removeAllRanges(); g.addRange(r); }
    const caret = e => { const r = range(); if (!r || !e.contains(r.startContainer)) return e.textContent.length; const q = document.createRange(); q.selectNodeContents(e); q.setEnd(r.startContainer, r.startOffset); return q.toString().length; };
    const rows = e => { const b = e.getBoundingClientRect(), c = range()?.getClientRects()[0] || b, h = parseFloat(getComputedStyle(e).lineHeight) || b.height; return { x: c.left || b.left, first: !e.textContent || c.top - b.top < h * .8, last: !e.textContent || b.bottom - c.bottom < h * .8 }; };
    // 위아래 화살표: 바로 윗줄이나 아랫줄에서 가장 가까운 칸으로
    function hop(e, d) { const { x } = rows(e), b = e.getBoundingClientRect(); let best, low = 1e9; for (const q of all()) { if (q === e) continue; const c = q.getBoundingClientRect(), dy = d > 0 ? c.top - b.bottom : b.top - c.bottom; if (dy < -4) continue; const dx = x < c.left ? c.left - x : x > c.right ? x - c.right : 0, n = Math.max(0, dy) * 4 + dx; if (n < low) { low = n; best = q; } } if (best) put(best, d < 0 || best.textContent.length < 40); }
    const line = (x, n) => all().find(e => e._f.x === x && e._f.n === n), next = e => { const l = all(); l[l.indexOf(e) + 1]?.focus(); };
    const write = (e, v) => { e.textContent = v; e._f.o[e._f.k] = v; mirror(e); }, mirror = e => { const v = e._f.o[e._f.k]; page.querySelectorAll('.cv-f').forEach(q => { if (q !== e && q._f.o === e._f.o && q._f.k === e._f.k) q.textContent = v; }); };

    host.addEventListener('input', e => { const f = e.target._f; if (!f) return; if (!e.target.textContent.trim() && !e.isComposing) e.target.textContent = ''; f.o[f.k] = e.target.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, ''); mirror(e.target); tip(); o.on?.(ui, f); if (!small.matches && !o.long) fold(); store(); });
    host.addEventListener('focusin', e => { if (e.target._f) tip(e.target); });
    host.addEventListener('focusout', e => { const f = e.target._f; if (drawing) return; tip(); if (!f) return; const v = f.o[f.k].trim(), n = f.fix ? f.fix(v) : v; if (n !== f.o[f.k]) write(e.target, n); o.on?.(ui, f); store(); });
    host.addEventListener('keydown', e => {
      const t = e.target, f = t._f; if (!f || e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') return tip();
      if (e.key === 'Enter' && f.kind === 'line') { e.preventDefault(); const at = caret(t), v = f.o[f.k], d = f.x.does; if (!v && !d.slice(f.n).some(q => q.trim())) { d.length = Math.max(1, f.n); draw(); const l = all(), i = l.indexOf(line(f.x, d.length - 1)); (l[i + 1] || l[i]).focus(); store(); return; } if (at === v.length && d[f.n + 1] === '') { line(f.x, f.n + 1).focus(); return; } d.splice(f.n, 1, v.slice(0, at).trimEnd(), v.slice(at).trimStart()); draw(); put(line(f.x, f.n + 1), false); store(); return; }
      if (e.key === 'Enter' && f.kind !== 'text') { e.preventDefault(); if (f.enter) f.enter(); else next(t); return; }
      if (e.key === 'Backspace' && f.kind === 'line' && f.n && caret(t) === 0 && range()?.collapsed) { e.preventDefault(); const up = f.x.does[f.n - 1], rest = f.o[f.k]; f.x.does.splice(f.n - 1, 2, up && rest ? `${up} ${rest}` : up + rest); draw(); const p = line(f.x, f.n - 1); p.focus(); if (p.firstChild) getSelection().collapse(p.firstChild, up.length); store(); return; }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.shiftKey && !e.metaKey && !e.altKey) { const r = rows(t); if (e.key === 'ArrowDown' ? r.last : r.first) { e.preventDefault(); hop(t, e.key === 'ArrowDown' ? 1 : -1); } }
    });
    // 붙여 넣기는 글자만. 줄마다 한 칸인 곳에 여러 줄을 붙이면 줄마다 나눈다
    host.addEventListener('paste', e => { const t = e.target.closest?.('.cv-f'), f = t?._f; if (!f) return; e.preventDefault(); const text = e.clipboardData.getData('text/plain').replace(/\r/g, ''), lines = text.split('\n').map(x => x.replace(/^\s*[-•·▪*]\s*/, '').trim()).filter(Boolean); if (f.kind === 'line' && lines.length > 1) { const at = caret(t), v = f.o[f.k]; f.x.does.splice(f.n, 1, (v.slice(0, at) + lines[0]).trim(), ...lines.slice(1, -1), lines.at(-1) + v.slice(at)); draw(); put(line(f.x, f.n + lines.length - 1)); store(); return; } document.execCommand('insertText', false, f.kind === 'text' ? text : lines.join(' ')); });
    host.addEventListener('drop', e => { const x = e.dataTransfer?.files?.[0]; if (x) { e.preventDefault(); if (/^image\//.test(x.type)) act.pic?.(x); } });
    // 줄의 빈 곳을 눌러도 그 줄의 칸에 커서를 둔다
    host.addEventListener('mousedown', e => { if (e.target.closest('.cv-f,button,label,input')) return; const box = e.target.closest('[data-row],.cv-line1,li,.cv-when,.cv-tel div,.cv-name,.cv-role,.cv-lead,.cv-text'), f = box && [...box.querySelectorAll('.cv-f')].at(-1); if (f) { e.preventDefault(); put(f); } });

    // 자주 쓰는 말: 비어 있는 칸을 누르면 바로 아래에 나온다. [보이는 말, 넣을 말]도 된다. always면 차 있어도 나온다
    let bubble; function tip(e) {
      bubble?.remove(); bubble = null; const f = e?._f, list = (typeof f?.tips === 'function' ? f.tips() : f?.tips)?.filter(Boolean); if (!list?.length || e.textContent.trim() && !f.always) return;
      const b = el('div', 'cv-tip'), r = e.getBoundingClientRect(), p = page.getBoundingClientRect(); for (const x of list) { if (typeof x === 'function') { b.append(x(v => { write(e, v); tip(); o.on?.(ui, f); store(); next(e); })); continue; } const [t, v] = Array.isArray(x) ? x : [x, x], c = button('', t, () => { write(e, v); tip(); o.on?.(ui, f); store(); next(e); }); c.tabIndex = -1; if (v === f.o[f.k]) c.setAttribute('aria-pressed', true); c.addEventListener('pointerdown', q => q.preventDefault()); b.append(c); }
      b.style.position = 'absolute'; page.append(b); b.style.top = r.bottom - p.top + 8 + 'px'; b.style.left = Math.max(8, Math.min(r.left - p.left, p.width - b.offsetWidth - 8)) + 'px'; bubble = b;
    }

    // 저장과 미리보기
    const title = () => o.title(s, !o.any(s)); let busy = false;
    const job = (b, make) => async () => { if (busy) return; busy = true; const t = b.querySelector('[data-t]'), was = b._was ||= t.textContent; clearTimeout(b._back); document.activeElement?.blur?.(); t.textContent = '만드는 중'; try { const [blob, ext] = await make(x => { t.textContent = x; }); I.save(blob, `${title()}.${ext}`); t.textContent = '저장했어요'; } catch (e) { console.error(e); t.textContent = '다시 눌러 주세요'; } busy = false; b._back = setTimeout(() => { t.textContent = was; }, 1600); }; // 저장이 끝나면 다른 저장 단추를 바로 누를 수 있다
    // PDF는 따로 그린 종이로 만든다. 글꼴을 받는 동안 쪽수를 다시 세면서 $('real')이 바뀌어도 깨지지 않는다
    ui.pdf = async () => { const box = el('div', 'cv cv-hide'); box.setAttribute('aria-hidden', 'true'); $('real').after(box); try { return await pdf(() => paper(box, 0), title(), l => note(`PDF에 넣지 못한 글자가 있어요: ${l.slice(0, 3).map(x => `‘${x}’`).join(', ')}${l.length > 3 ? ` 말고도 ${l.length - 3}곳` : ''}. 네모로 보이는 글자를 바꿔 주세요`)); } finally { box.remove(); } }; ui.hwp = async (tell = () => {}) => { const mod = await import('/hwp.js'), Doc = await mod.load(p => tell(`받는 중 ${p}%`)); tell('만드는 중'); const e = Doc.createEmpty(); try { o.hwp(e, s, !o.any(s)); return new Blob([e.exportHwp()], { type: 'application/x-hwp' }); } finally { e.free(); } };
    // 워드는 받을 것이 없어 바로 만든다. 배치는 한글파일과 같은 것을 쓴다
    ui.docx = async () => new Blob(root.Papers.zip(o.hwp({ title: title() }, s, !o.any(s), root.SheetDocx)), { type: root.SheetDocx.TYPE }); $('docx').addEventListener('click', job($('docx'), async () => [await ui.docx(), 'docx']));
    if (o.xlsx) { ui.xlsx = async () => new Blob(root.Papers.zip(o.xlsx(s, !o.any(s))), { type: root.Book.TYPE }); $('xlsx').addEventListener('click', job($('xlsx'), async () => [await ui.xlsx(), 'xlsx'])); }
    for (const id of ['pdf', 'look-pdf']) $(id).addEventListener('click', job($(id), async () => [await ui.pdf(), 'pdf'])); $('hwp').addEventListener('click', job($('hwp'), async tell => [await ui.hwp(tell), 'hwp']));
    const look = $('look'); $('see').addEventListener('click', () => { document.activeElement?.blur?.(); look.showModal(); $('look-page').focus(); paper($('look-page'), 24); look.scrollTop = 0; }); $('look-x').addEventListener('click', () => look.close());
    $('fit')?.addEventListener('click', () => { s.fit = Number($('fit').dataset.to); draw(); store(); }); $('clear').addEventListener('click', () => { if (!o.any(s)) return; const was = JSON.stringify(s), kept = o.clear?.(s); s = kept || o.blank(); draw(); o.side?.(ui); store(); back(kept ? '새로 쓸 수 있게 비웠어요' : '모두 지웠어요', was); });
    let w = 0; new ResizeObserver(() => { if (host.clientWidth !== w) { w = host.clientWidth; if (page && !page.contains(document.activeElement)) fold(); } }).observe(host); small.addEventListener('change', draw); document.fonts?.ready.then(() => fold());
    draw(); o.side?.(ui); if (came) note('이력서에 쓴 내용을 가져왔어요', () => { s = o.blank(); draw(); o.side?.(ui); store(); }); return ui;
  };
  Object.assign(api, { el, button, icon, toggle, acts, calendar, field, cut, leaves, pdf, kit: { tools, bytes, padded } }); root.Sheet = api;
})(globalThis);
