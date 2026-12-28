// 뽑기 도구(사다리타기·돌림판·핀볼)가 함께 쓰는 것: 치우침 없는 뽑기, 이름 목록, 링크, 그림 저장
(root => {
  // 0부터 n-1 가운데 하나. 나머지 때문에 앞 번호가 유리해지지 않게, 남는 큰 수는 버리고 다시 뽑는다
  const pick = n => { const top = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; };
  const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = pick(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 줄바꿈, 쉼표, 엑셀에서 복사한 칸을 모두 나눈다. '1. 지민'처럼 1부터 번호를 붙인 명단이면 번호는 뺀다
  function names(text, max) {
    const a = text.split(/[\n\r\t,;，、]+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean), no = a.map(s => /^(\d+)\s*[.)]\s*(?=\D)/.exec(s));
    return (a.length > 1 && no.every((m, i) => m && Number(m[1]) === i + 1) ? a.map((s, i) => s.slice(no[i][0].length)) : a).slice(0, max).map(s => [...s].slice(0, 30).join(''));
  }
  // '초밥*2'는 두 몫. 나머지는 한 몫
  function item(line) { const m = /^(.+?)\s*[*×]\s*(\d{1,3})$/.exec(line), n = m ? Number(m[2]) : 1; return m && n > 0 ? { name: m[1], n } : { name: line, n: 1 }; }
  // 링크에 담을 글자. 주소의 # 뒤에만 넣어서 서버로 가지 않는다
  const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = s => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch (e) { return null; } };
  // 여럿을 구분하는 색. 모두 흰 글자가 읽히고, 옆에 놓일 색끼리 다르다
  const COLORS = ['#1d4ed8', '#c2410c', '#15803d', '#be185d', '#0e7490', '#7c3aed', '#a16207', '#1c2742', '#b91c1c', '#0f766e', '#a21caf', '#4d7c0f'];
  const color = (i, n = 0) => COLORS[n > 1 && i === n - 1 && i % COLORS.length === 0 ? 6 : i % COLORS.length];
  // '3번', '3팀'처럼 이름 대신 넣은 번호
  const isNumber = s => /^\d{1,2}(번|팀)$/.test(s);
  const api = { pick, shuffle, names, item, pack, unpack, COLORS, color, isNumber };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const FONT = '"Pretendard Variable", Pretendard, sans-serif', touch = matchMedia('(pointer: coarse)').matches, apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  api.font = (size, weight = 600) => `${weight} ${size}px ${FONT}`;
  // 글꼴은 글자마다 나눠 받는다. 그림에 쓸 글자를 먼저 받아 둔다
  api.ready = text => document.fonts.load(api.font(20), text).catch(() => {});
  api.fit = (x, text, width) => { if (x.measureText(text).width <= width) return text; const a = [...text]; while (a.length > 1 && x.measureText(a.join('') + '…').width > width) a.pop(); return a.join('') + '…'; };
  api.still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 단추 글자를 잠깐 바꿔 알린다
  const tell = (b, text) => { const s = b.querySelector('[data-t]'); s.dataset.was ||= s.textContent; s.textContent = text; clearTimeout(b.wait); b.wait = setTimeout(() => { s.textContent = s.dataset.was; }, 1800); };
  api.tell = tell; api.copy = async (b, text) => { try { await navigator.clipboard.writeText(text); tell(b, '복사했어요'); } catch (e) { tell(b, '복사하지 못했어요'); } };
  const sheet = async data => { try { await navigator.share(data); return true; } catch (e) { return e.name === 'AbortError'; } };
  // 휴대폰은 보내기 창(카톡 등)을 열고, 컴퓨터는 주소를 복사한다
  const sends = touch && !!navigator.share;
  api.link = async (b, title, data) => { const url = location.origin + location.pathname + '#s=' + pack(data); if (!sends || !await sheet({ title, url })) await api.copy(b, url); };
  // 아이폰은 보내기 창의 '이미지 저장'을 눌러야 사진 앱에 들어간다. 나머지는 바로 내려받는다
  api.image = async (b, canvas, name) => { const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); return blob ? api.file(b, blob, name) : tell(b, '저장하지 못했어요'); };
  api.file = async (b, blob, name) => {
    const file = new File([blob], name, { type: blob.type }); if (apple && navigator.canShare?.({ files: [file] }) && await sheet({ files: [file] })) return;
    const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); tell(b, '저장했어요');
  };
  // 링크로 들어왔으면 그 내용. 주소창의 글자는 쪽 머리의 스크립트가 이미 지웠다
  api.given = () => unpack(history.state?.made || '');
  api.forget = () => history.replaceState(null, '');
  api.keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };
  api.kept = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  // 인원과 이름 칸(build.js의 many, nameBox). 인원만큼 칸이 나오고, 안 적은 칸은 1번, 2번(팀은 1팀)으로 부른다
  // people(글) → 줄 목록, change() 바뀔 때마다. 줄에 성별처럼 이름 말고도 있으면 part(줄, 앞의 꼬리) → [이름, 꼬리], extra(지금 줄 읽기, 고친 줄 넣기) → 칸 옆에 둘 것(없으면 null)
  api.roster = ({ min, max, unit, people, change, part = s => [s, ''], extra = () => null }) => {
    const at = id => document.getElementById(id), make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, tidy = s => s.replace(/\s+/g, ' ').trim(), mark = unit === '팀' ? '팀' : '번', own = i => `${i + 1}${mark}`, FIRST = 12;
    // slots: [이름, 꼬리]. 인원을 줄여도 뒤에 적은 이름은 남겨 두었다가 늘리면 다시 보인다
    const box = at('n'), list = at('names-list'), rows = []; let n = Number(box.value), slots = [], open = false, wide = false, told = '';
    const slot = i => slots[i] || (slots[i] = ['', '']), full = i => (slot(i)[0] || own(i)) + slot(i)[1], cut = (s, i, tail) => { const [name, rest] = part(s, tail); return [name === own(i) ? '' : name, rest]; }, face = i => slot(i)[0] ? slot(i)[0] + (wide ? '' : slot(i)[1]) : '', named = () => slots.slice(0, n).filter(s => s?.[0]).length;
    // 같은 이름은 뒤에 (2)를 붙여 가른다
    const all = () => { const seen = new Set(); return Array.from({ length: n }, (_, i) => { const name = slot(i)[0] || own(i); let s = name; for (let k = 2; seen.has(s); k++) s = `${name}(${k})`; seen.add(s); return s + slot(i)[1]; }); };
    const twin = () => { const l = slots.slice(0, n).map(s => s?.[0]).filter(Boolean); return new Set(l).size < l.length; };
    const cross = () => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M18 6 6 18M6 6l12 12'); s.append(p); return s; };
    function row(i) {
      const li = make('li'), label = make('label'), input = make('input'); Object.assign(input, { type: 'text', maxLength: 20, autocomplete: 'off', spellcheck: false, placeholder: unit === '팀' ? '팀 이름' : '이름', enterKeyHint: 'next' }); input.setAttribute('aria-label', `${i + 1}번째 ${unit === '팀' ? '팀' : '사람'} 이름`); const off = make('button', 'names-off'); off.type = 'button'; off.setAttribute('aria-label', `${i + 1}번째 칸 빼기`); off.append(cross()); label.append(make('span', '', i + 1), input, off); li.append(label);
      // 한 칸을 통째로 뺀다. 뒤 이름이 한 칸씩 올라온다. 가장 적은 인원이면 이름만 지운다
      off.addEventListener('pointerdown', e => e.preventDefault()); off.addEventListener('click', e => { e.preventDefault(); const name = slot(i)[0]; slots.splice(i, 1); if (n > min) n--; else slots.splice(n - 1, 0, ['', '']); told = name ? `${name}${unit === '팀' ? ' 팀을' : ' 님을'} 뺐어요.` : ''; if (rows[Math.min(i, n - 1)]) rows[Math.min(i, n - 1)].input.blur(); paint(); change(); });
      input.addEventListener('input', () => { slots[i] = cut(tidy(input.value), i, wide ? slot(i)[1] : ''); rows[i].more?.paint(); told = ''; talk(); change(); }); input.addEventListener('change', () => { input.value = face(i); fit(); });
      input.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if (i + 1 < n) go(i + 1); else input.blur(); });
      // 여러 이름을 붙여 넣으면 이 칸부터 차례로 채운다
      input.addEventListener('paste', e => { const text = e.clipboardData?.getData('text') || '', l = people(text); if (l.length < 2 || unit === '팀' && !/[\n\t,;，、]/.test(text.trim())) return; e.preventDefault(); if (i + l.length > max) return paste(text); l.forEach((s, k) => { slots[i + k] = cut(s, i + k); }); n = Math.max(n, i + l.length); told = `${l.length}${unit}을 넣었어요.`; paint(); change(); go(Math.min(n, i + l.length) - 1); });
      return { li, input, more: null };
    }
    const go = i => { if (rows[i]?.li.hidden !== false) { open = true; paint(); } rows[i].input.focus(); };
    const talk = () => { $say.textContent = told || (twin() ? '이름이 같으면 뒤에 (2)를 붙여요.' : named() < n ? `안 적은 칸은 1${mark}, 2${mark}으로 나와요.` : ''); if (at('mix')) at('mix').hidden = named() < 2; }, $say = at('names-say');
    // 반 칸에 안 들어가는 긴 이름이 있으면 한 줄에 한 칸씩 놓는다
    const ruler = document.createElement('canvas').getContext('2d'), fit = () => { const w = list.clientWidth; if (!w || wide || !rows.length) return; const e = rows[0].input, c = getComputedStyle(e), no = rows[0].li.firstChild, pad = getComputedStyle(no); ruler.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; const room = (w - parseFloat(getComputedStyle(list).columnGap)) / 2 - no.firstChild.offsetWidth - parseFloat(pad.paddingLeft) * 2; list.classList.toggle('is-long', slots.slice(0, n).some(s => s?.[0] && ruler.measureText(s.join('')).width > room - 2)); };
    new ResizeObserver(fit).observe(list); document.fonts?.ready.then(fit);
    // 칸이 많으면 적은 데까지만 보이고 나머지는 펼친다
    function paint(keep = false) {
      if (!keep) box.value = n; at('n-less').disabled = n <= min; at('n-more').disabled = n >= max; while (rows.length < n) { rows.push(row(rows.length)); list.append(rows.at(-1).li); }
      const probe = extra(() => full(0), () => {}); wide = !!probe; list.classList.toggle('is-wide', wide); let last = 0; for (let i = 0; i < n; i++) if (slot(i)[0]) last = i + 1; let cap = open || wide ? n : Math.max(FIRST, last); if (n - cap < 5) cap = n;
      rows.forEach((r, i) => { r.li.hidden = i >= cap; if (i >= n) return; if (r.input.value !== face(i) && !(keep && r.input === document.activeElement)) r.input.value = face(i); r.more?.remove(); r.more = wide ? extra(() => full(i), s => { slots[i] = cut(s, i); r.more.paint(); talk(); change(); }) : null; if (r.more) { r.li.append(r.more); r.more.paint(); } });
      at('names-rest').hidden = cap >= n; at('names-rest').textContent = `나머지 ${n - cap}칸 펼치기`; talk(); fit();
    }
    // 줄일 때는 빈칸부터 뺀다. 모두 적었으면 맨 뒤를 뺀다
    const step = d => { const to = Math.min(max, Math.max(min, n + d)); if (to === n) return; told = ''; if (d < 0) { let k = n - 1; while (k >= 0 && slot(k)[0]) k--; if (k >= 0) slots.splice(k, 1); else told = `${slot(n - 1)[0]}${unit === '팀' ? ' 팀' : ''} 이름은 뺐어요. 다시 늘리면 돌아와요.`; } n = to; paint(); change(); };
    // 길게 누르고 있으면 빠르게 바뀐다
    for (const [id, d] of [['n-less', -1], ['n-more', 1]]) { let t = 0, held = false; const b = at(id), stop = () => clearTimeout(t); b.addEventListener('pointerdown', e => { held = false; if (e.button) return; t = setTimeout(function more() { held = true; step(d); if (!b.disabled) t = setTimeout(more, 90); }, 450); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, stop)); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', () => { if (!held) step(d); held = false; }); }
    box.addEventListener('input', () => { const v = Number(box.value.replace(/\D/g, '')); if (v >= min && v <= max && v !== n) { n = v; told = ''; paint(true); change(); } }); box.addEventListener('blur', () => { box.value = n; }); box.addEventListener('focus', () => box.select()); box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } });
    at('names-rest').addEventListener('click', () => { const i = rows.findIndex(r => r.li.hidden); open = true; paint(); rows[i].input.focus(); });
    // 한꺼번에 넣는 창. 지금 적은 이름을 담아 열고, 넣으면 그 수가 인원이 된다
    const text = at('names'), told2 = at('paste-say'), put = at('paste-go'); const read = () => { const l = people(text.value), much = l.length > max; put.disabled = much || !l.length && !named(); put.textContent = l.length ? `${l.length}${unit} 넣기` : named() ? '이름 모두 지우기' : '넣기'; told2.textContent = much ? `${l.length}${unit}이에요. ${max}${unit}까지 할 수 있어요.` : l.length ? `찾은 이름: ${l.join(', ')}` : ''; return l; };
    const paste = s => { text.value = s ?? slots.slice(0, n).filter(x => x?.[0]).map(x => x.join('')).join('\n'); read(); at('paste').showModal(); text.focus(); text.select(); }, shut = () => at('paste').close();
    at('paste-open').addEventListener('click', () => paste()); text.addEventListener('input', read); at('paste-close').addEventListener('click', shut); at('paste').addEventListener('click', e => { if (e.target === at('paste')) shut(); });
    put.addEventListener('click', () => { const l = read(); if (put.disabled) return; shut(); set(l, l.length || n); told = l.length ? `${l.length}${unit}을 넣었어요.${l.length < min ? ` ${min}${unit}부터 할 수 있어요.` : ''}` : ''; talk(); change(); });
    at('mix')?.addEventListener('click', () => { const on = Array.from({ length: n }, (_, i) => i).filter(i => slot(i)[0]), l = shuffle(on.map(i => slots[i])); on.forEach((i, k) => { slots[i] = l[k]; }); told = '번호를 섞었어요.'; paint(); change(); });
    const set = (l, count = l.length) => { slots = l.map((s, i) => cut(s, i)); n = Math.min(max, Math.max(min, count)); open = false; told = ''; paint(); };
    list.replaceChildren(); paint(); return { get n() { return n; }, get all() { return all(); }, get names() { return slots.slice(0, n).map(s => s?.[0] || s?.[1] ? s[0] + s[1] : ''); }, set, paint: () => paint(true) };
  };
  // 뽑을 것을 한 줄에 하나씩 적는 칸(build.js의 entries). 엔터로 다음 줄, 명단은 아무 칸에 붙여 넣거나 창에서 한꺼번에 넣는다
  // 줄은 '초밥'이나 '초밥*2'. tint(몇째, 모두) → 앞의 점 색, share가 있으면 몇 배로 할지 고를 수 있다
  api.entries = ({ max, tint, change, share = false }) => {
    const at = id => document.getElementById(id), list = at('ent-list'), $say = at('ent-say'), title = at('ent-title').dataset.unit, more = share ? at('ent-more') : null; let rows = [], told = '';
    const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const read = lines => lines.slice(0, max).map(s => { const it = item(s); return { name: it.name, n: Math.min(100, it.n) }; }), full = () => rows.filter(r => r.name), lines = () => full().map(r => r.n > 1 ? `${r.name}*${r.n}` : r.name);
    const seen = r => full().indexOf(r), sum = () => full().reduce((a, r) => a + r.n, 0), on = () => !!more?.checked;
    // 색과 확률처럼 다른 줄이 바뀌면 함께 바뀌는 것만 다시 쓴다
    function talk() {
      const n = full().length, all = sum(); rows.forEach(r => { if (!r.el) return; const i = seen(r); r.dot.style.setProperty('--c', i < 0 ? 'transparent' : tint(i, n)); if (r.rate) { r.rate.textContent = i < 0 ? '' : `${(r.n / all * 100).toFixed(all > 99 ? 1 : 0)}%`; r.much.textContent = r.n; r.less.disabled = r.n < 2; r.plus.disabled = r.n > 99; } });
      at('ent-n').textContent = n || ''; $say.textContent = told; at('ent-add').hidden = rows.length >= max; at('ent-mix').hidden = n < 3;
    }
    const touched = () => { told = ''; talk(); change(lines()); };
    const icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
    const press = (label, d, f) => { const b = make('button', 'ent-btn'); b.type = 'button'; b.setAttribute('aria-label', label); b.append(icon(d)); b.addEventListener('click', f); return b; };
    const focus = i => { const e = rows[Math.max(0, Math.min(rows.length - 1, i))]?.input; if (e) { e.focus(); e.scrollIntoView({ block: 'nearest' }); } };
    function add(i, r = { name: '', n: 1 }) { if (rows.length >= max) return; rows.splice(i, 0, r); list.insertBefore(row(r), list.children[i] || null); talk(); }
    function drop(r, back) { const i = rows.indexOf(r); if (rows.length < 3) { r.name = ''; r.n = 1; r.input.value = ''; } else { rows.splice(i, 1); r.el.remove(); } touched(); if (back) focus(i - 1); }
    function row(r) {
      const li = r.el = make('li'), input = r.input = make('input'); r.dot = make('i', 'ent-dot'); Object.assign(input, { type: 'text', value: r.name, maxLength: 30, autocomplete: 'off', spellcheck: false, placeholder: title, enterKeyHint: 'next' }); input.setAttribute('aria-label', title); const label = make('label'); label.append(r.dot, input); li.append(label);
      input.addEventListener('input', e => { e.stopPropagation(); r.name = input.value.replace(/\s+/g, ' ').trim(); touched(); });
      // '초밥*2'라고 쓰던 사람도 그대로 쓸 수 있다
      input.addEventListener('change', e => { e.stopPropagation(); const it = share ? item(r.name) : null; if (!it || it.name === r.name) return; r.name = it.name; r.n = Math.min(100, it.n); input.value = r.name; more.checked = true; paint(); touched(); });
      input.addEventListener('keydown', e => { if (e.isComposing) return; const i = rows.indexOf(r); if (e.key === 'Enter') { e.preventDefault(); input.dispatchEvent(new Event('change')); if (i === rows.length - 1 || rows[i + 1].name) add(i + 1); focus(i + 1); } else if (e.key === 'Backspace' && !input.value && rows.length > 2) { e.preventDefault(); drop(r, true); } else if (e.key === 'ArrowDown') { e.preventDefault(); focus(i + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); focus(i - 1); } });
      input.addEventListener('paste', e => { const l = names(e.clipboardData?.getData('text') || '', max + 1); if (l.length < 2) return; e.preventDefault(); const i = rows.indexOf(r), room = max - (rows.length - (r.name ? 0 : 1)), put = read(l).slice(0, room); rows.splice(r.name ? i + 1 : i, r.name ? 0 : 1, ...put); if (more && put.some(x => x.n > 1)) more.checked = true; paint(); touched(); told = l.length > room ? `${max}개까지라서 ${put.length}개만 넣었어요.` : `${put.length}개를 넣었어요.`; talk(); focus(i + put.length); });
      if (on()) { const step = d => { r.n = Math.max(1, Math.min(100, r.n + d)); touched(); }; r.rate = make('span', 'ent-rate'); r.much = make('span', 'ent-much'); r.less = press('줄이기', 'M5 12h14', () => step(-1)); r.plus = press('늘리기', 'M12 5v14M5 12h14', () => step(1)); const set = make('span', 'ent-set'); set.append(r.less, r.much, r.plus); li.append(r.rate, set); } else r.rate = null;
      li.append(press('지우기', 'M18 6 6 18M6 6l12 12', () => drop(r))); return li;
    }
    function paint() { while (rows.length < 2) rows.push({ name: '', n: 1 }); list.classList.toggle('is-share', on()); list.replaceChildren(...rows.map(row)); talk(); }
    const set = l => { rows = read(l); told = ''; if (more) more.checked = rows.some(r => r.n > 1); paint(); };
    at('ent-add').addEventListener('click', () => { const i = rows.findIndex(r => !r.name); if (i < 0) add(rows.length); focus(i < 0 ? rows.length - 1 : i); });
    at('ent-mix').addEventListener('click', () => { rows = shuffle(full()); paint(); touched(); told = '순서를 섞었어요.'; talk(); });
    more?.addEventListener('change', e => { e.stopPropagation(); if (!more.checked) rows.forEach(r => { r.n = 1; }); paint(); touched(); }); more?.addEventListener('input', e => e.stopPropagation());
    // 한꺼번에 넣는 창
    const text = at('names'), put = at('paste-go'), shut = () => at('paste').close(), look = () => { const l = names(text.value, 1000); put.disabled = l.length < 2 || l.length > max; put.textContent = l.length > 1 ? `${l.length}개 넣기` : '넣기'; at('paste-say').textContent = l.length > max ? `${l.length}개예요. ${max}개까지 넣을 수 있어요.` : ''; return l; };
    at('paste-open').addEventListener('click', () => { text.value = lines().join('\n'); look(); at('paste').showModal(); text.focus(); text.select(); }); text.addEventListener('input', e => { e.stopPropagation(); look(); }); at('paste-close').addEventListener('click', shut); at('paste').addEventListener('click', e => { if (e.target === at('paste')) shut(); });
    put.addEventListener('click', () => { const l = look(); if (put.disabled) return; shut(); set(l); told = `${l.length}개를 넣었어요.`; touched(); });
    return { set, talk, get lines() { return lines(); } };
  };
  // 뽑기 도구 화면에 똑같이 있는 단추
  api.setup = () => {
    const $ = id => document.getElementById(id), full = $('full'), board = $('board');
    if (!sends) $('link').querySelector('[data-t]').textContent = '링크 복사';
    full.hidden = !document.fullscreenEnabled; full.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : board.requestFullscreen().catch(() => {}));
    document.addEventListener('fullscreenchange', () => { full.querySelector('[data-t]').textContent = document.fullscreenElement ? '작게 보기' : '크게 보기'; });
    addEventListener('hashchange', () => { if (location.hash.startsWith('#s=')) location.reload(); });
  };
  root.Draw = api;
})(globalThis);
