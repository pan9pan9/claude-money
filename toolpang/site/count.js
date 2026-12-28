// 글자수 세기. 셈은 calc.js의 Calc.count, 여기는 넘은 자리 찾기, 원고지, 글 정리와 화면. 쓴 글은 이 브라우저에만 남는다
(root => {
  const UNITS = { all: ['공백 포함', '자'], bare: ['공백 제외', '자'], neis: ['나이스 바이트', '바이트'], euc: ['한글 2바이트', '바이트'] };
  const cost = (c, unit) => { const n = c.codePointAt(0); return unit === 'all' ? 1 : unit === 'bare' ? (/\s/.test(c) ? 0 : 1) : unit === 'euc' ? (n < 0x80 ? 1 : 2) : n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4; };
  /** 제한을 처음 넘는 글자의 자리. 안 넘으면 -1 */
  function over(text, unit, limit) {
    if (!limit) return -1; let n = 0, at = 0;
    for (const c of text) { n += cost(c, unit); if (n > limit) return at; at += c.length; }
    return -1;
  }
  /** 200자 원고지(한 줄 20칸)에 옮기면 몇 줄인지. 문단마다 한 칸 들여 쓰고, 숫자와 영어 소문자는 두 자에 한 칸, 쉼표와 마침표 뒤는 띄지 않는다 */
  function paper(text) {
    let rows = 0;
    for (const p of text.replace(/\r\n?/g, '\n').split('\n')) {
      const t = p.trim().replace(/([.,。、])\s+/g, '$1').replace(/\s+/g, ' '); if (!t) continue;
      let col = 1; rows++;
      const cells = t.match(/[0-9a-z]{1,2}|[\s\S]/gu) || [];
      for (const c of cells) {
        if (col >= 20) { if (/^[.,!?)\]'"”’」』]$/.test(c)) continue; rows++; col = 0; } // 줄 끝의 문장부호는 마지막 칸에 함께 넣는다
        if (c === ' ' && !col) continue; col++;
      }
    }
    return { rows, sheets: Math.ceil(rows / 10) };
  }
  const TIDY = [
    ['space', '겹친 공백을 한 칸으로', t => t.replace(/[^\S\n]{2,}/g, ' ').replace(/[^\S\n]+(?=\n|$)/g, '').replace(/(^|\n)[^\S\n]+/g, '$1')],
    ['blank', '빈 줄 없애기', t => t.replace(/\n[^\S\n]*(?=\n)/g, '').replace(/^\n+|\n+$/g, '')],
    ['join', '줄바꿈을 띄어쓰기로', t => t.replace(/[^\S\n]*\n+\s*/g, ' ').trim()],
    ['none', '공백 모두 없애기', t => t.replace(/\s+/g, '')]
  ];
  const api = { UNITS, over, paper, TIDY };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), KEY = 'count', f = n => n.toLocaleString('ko-KR'), ta = $('t'), back = $('cc-back');
    const CHIPS = { all: [500, 700, 1000, 1500, 2000], bare: [500, 700, 1000, 1500, 2000], neis: [900, 1500, 2100, 3000], euc: [600, 1000, 2000, 3000, 4000] };
    const fresh = () => ({ t: '', u: 'all', m: '' });
    let s = { list: [fresh()], at: 0 }, undo = null, timer;
    try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.list) && o.list.length) s = { list: o.list.slice(0, 20).map(x => ({ t: String(x.t || ''), u: UNITS[x.u] ? x.u : 'all', m: /^\d{1,7}$/.test(x.m) ? String(x.m) : '' })), at: Math.min(Math.max(0, o.at | 0), o.list.length - 1) }; } catch (e) {}
    const now = () => s.list[s.at], limit = () => { const n = Number($('m').value.replace(/\D/g, '')); return n > 0 ? n : 0; };
    let kept = true;
    const write = () => { clearTimeout(timer); try { if (s.list.length === 1 && !now().t && !now().m && now().u === 'all') localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify({ v: 1, ...s })); kept = true; } catch (e) { kept = false; } $('cc-keep').textContent = kept ? '쓴 글은 이 브라우저에만 남아요' : '이 브라우저에는 글이 남지 않아요. 닫기 전에 복사해 두세요'; };
    const load = () => { const x = now(); ta.value = x.t; $('u').value = x.u; $('m').value = x.m ? f(Number(x.m)) : ''; sync(); };
    // 단추로 글을 바꿀 때는 앞의 모습을 남겨 되돌린다
    const change = (say, go) => { undo = { s: structuredClone(s), say }; go(); load(); write(); paint(); };
    const back1 = () => { if (!undo) return; s = undo.s; undo = null; load(); write(); paint(); };
    const sync = () => { document.querySelectorAll('[data-seg=u] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === $('u').value)); };
    // 넘은 글자는 글칸 뒤에 똑같이 놓은 글에 색을 칠해 보인다
    function mark(at) {
      const v = ta.value, m = document.createElement('mark'); back.style.width = ta.clientWidth + 'px'; back.style.height = ta.clientHeight + 'px';
      if (at < 0) back.replaceChildren(); else { m.textContent = v.slice(at); back.replaceChildren(v.slice(0, at), m, '\n'); }
      back.scrollTop = ta.scrollTop;
    }
    function paint() {
      const v = ta.value, u = $('u').value, c = root.Calc.count(v), m = limit(), n = c[u], [name, unit] = UNITS[u], at = m ? over(v, u, m) : -1, p = paper(v);
      mark(at);
      document.querySelectorAll('.cc-now').forEach(e => { e.querySelector('.cc-name').textContent = name; e.querySelector('.cc-n').textContent = f(n) + unit; e.querySelector('.bar').hidden = !m; e.querySelector('.bar i').style.width = (m ? Math.min(100, (n > m ? m / n : n / m) * 100) : 0) + '%'; const l = e.querySelector('.cc-left'); l.textContent = !m ? '' : n > m ? `${f(n - m)}${unit} 넘었어요` : n === m ? '딱 맞아요' : `${f(m - n)}${unit} 남았어요`; e.classList.toggle('is-over', n > m && !!m); });
      Object.keys(UNITS).forEach(k => { $('n-' + k).textContent = f(c[k]) + UNITS[k][1]; });
      $('unit-m').textContent = unit; $('n-words').textContent = f(c.words) + '개'; $('n-lines').textContent = f(v ? c.line + 1 : 0) + '줄'; $('n-paper').textContent = v.trim() ? `${f(p.sheets)}장` : '0장';
      $('cc-over').hidden = at < 0;
      $('m-chips').replaceChildren(...CHIPS[u].map(q => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ds-button ds-button--small ds-button--secondary'; b.textContent = f(q); b.setAttribute('aria-pressed', q === m); b.addEventListener('click', () => { $('m').value = q === m ? '' : f(q); typed(); }); return b; }));
      $('cc-copy').disabled = $('cc-clear').disabled = !v; $('cc-undo').hidden = !undo; $('cc-say').textContent = undo ? undo.say : '';
      tidies(); tabs(); pick();
    }
    // 누르면 얼마나 주는지 미리 보인다. 접혀 있으면 세지 않는다
    function tidies() { if (!$('cc-tidy').open) return; const v = ta.value, u = $('u').value, n = root.Calc.count(v)[u]; $('cc-tidy').querySelectorAll('button').forEach((b, i) => { const t = TIDY[i][2](v), cut = n - root.Calc.count(t)[u]; b.disabled = t === v; b.querySelector('em').textContent = cut > 0 ? `−${f(cut)}${UNITS[u][1]}` : ''; }); }
    function tabs() {
      const box = $('cc-tabs'), many = s.list.length > 1; box.hidden = !many; $('cc-drop').hidden = !many;
      if (many) box.replaceChildren(...s.list.map((x, i) => { const b = document.createElement('button'), n = root.Calc.count(x.t)[x.u], bad = x.m && n > Number(x.m); b.type = 'button'; b.setAttribute('aria-pressed', i === s.at); b.append(`글 ${i + 1}`); const e = document.createElement('span'); e.textContent = f(n) + (bad ? ' 넘음' : ''); e.className = bad ? 'is-over' : ''; b.append(e); b.addEventListener('click', () => { undo = null; s.at = i; load(); write(); paint(); }); return b; }));
    }
    // 고른 글만 따로 센다
    function pick() { const a = ta.selectionStart, b = ta.selectionEnd, on = document.activeElement === ta && b > a, u = $('u').value; $('cc-pick').textContent = on ? `고른 글 ${f(root.Calc.count(ta.value.slice(a, b))[u])}${UNITS[u][1]}` : ''; }
    function typed() { const x = now(); if (x.t !== ta.value) undo = null; x.t = ta.value; x.u = $('u').value; x.m = limit() ? String(limit()) : ''; clearTimeout(timer); timer = setTimeout(write, 400); paint(); }
    $('cc').addEventListener('input', e => { if (e.target.id === 'u' && UNITS[now().u][1] !== UNITS[$('u').value][1]) $('m').value = ''; typed(); }); // 글자에서 바이트로 바꾸면 제한도 다시 고른다
    ta.addEventListener('scroll', () => { back.scrollTop = ta.scrollTop; }); new ResizeObserver(() => { back.style.width = ta.clientWidth + 'px'; back.style.height = ta.clientHeight + 'px'; back.scrollTop = ta.scrollTop; }).observe(ta);
    document.addEventListener('selectionchange', pick); ta.addEventListener('select', pick); ta.addEventListener('blur', pick);
    ta.addEventListener('keydown', e => { if (undo && (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); back1(); } });
    $('cc-over').addEventListener('click', () => { const at = over(ta.value, $('u').value, limit()); if (at < 0) return; ta.focus(); ta.setSelectionRange(at, ta.value.length); const y = back.querySelector('mark').offsetTop; ta.scrollTop = Math.max(0, y - ta.clientHeight / 3); pick(); });
    $('cc-copy').addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.focus(); ta.select(); ok = document.execCommand('copy'); } root.Label.say($('cc-copy'), ok ? '복사했어요' : '복사 안 됨'); });
    $('cc-clear').addEventListener('click', () => change('지웠어요', () => { now().t = ''; }));
    $('cc-undo').addEventListener('click', back1);
    $('cc-add').addEventListener('click', () => { if (s.list.length >= 20) return; undo = null; const x = now(); s.list.push({ t: '', u: x.u, m: x.m }); s.at = s.list.length - 1; load(); write(); paint(); ta.focus(); });
    $('cc-drop').addEventListener('click', () => change(`글 ${s.at + 1}을 뺐어요`.replace(/([2459])을/, '$1를'), () => { s.list.splice(s.at, 1); s.at = Math.min(s.at, s.list.length - 1); }));
    $('cc-tidy').querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => change('글을 정리했어요', () => { now().t = TIDY[i][2](now().t); })));
    addEventListener('pagehide', write); addEventListener('pageshow', () => { load(); paint(); });
    $('cc-tidy').addEventListener('toggle', tidies);
    load(); write(); paint(); api.now = { get s() { return s; }, paint };
  };
  root.Count = api;
})(globalThis);
