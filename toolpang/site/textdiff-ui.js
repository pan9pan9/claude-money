// 텍스트 비교 화면. 쓰거나 파일을 넣으면 바로 견주고, 다른 곳을 색과 기호(−, +, 취소선, 밑줄)로 보인다. 글은 저장하지 않는다
(root => {
  const D = root.TextDiff, F = root.TextFile, $ = id => document.getElementById(id), el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const FLAGS = { space: '띄어쓰기', letter: '대소문자', blank: '빈 줄', flow: '줄바꿈' }, NAMES = { a: '처음 글', b: '고친 글' }, CHUNK = 120;
  const DEMO = ['공급 계약서\n\n제1조 (목적)\n갑은 을에게 간판을 만들어 준다.\n제2조 (기간)\n계약 기간은 2026년 12월 1일부터 2027년 2월 28일까지로 한다.\n제3조 (대금)\n을은 물건을 받은 날부터 30일 안에 1,200,000원을 준다.\n늦으면 하루에 0.1%를 더한다.\n제4조 (비밀)\n갑과 을은 계약 내용을 다른 사람에게 알리지 않는다.', '공급 계약서\n\n제1조 (목적)\n갑이 을에게 간판을 만들어 준다.\n제2조 (기간)\n계약 기간은 2026년 12월 1일부터 2027년 3월 31일까지로 한다.\n제3조 (대금)\n을은 물건을 받은 날부터 14일 안에 1,350,000원을 준다.\n제4조 (비밀)\n갑과 을은 계약 내용을 다른 사람에게 알리지 않는다.\n제5조 (해지)\n한쪽이 계약을 어기면 해지할수 있다.'];
  const CSS = 'body{margin:0 auto;max-width:1200px;padding:24px;font:16px/1.7 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#151a23}h1{margin:0;font-size:24px}p{margin:4px 0 24px;color:#4d5563}table{width:100%;border-collapse:collapse;table-layout:fixed}th{padding:8px;text-align:left;overflow-wrap:anywhere}td{padding:4px 8px;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}.c{width:52px}.n{color:#667080;text-align:right;font-size:13px}.old{background:#fff5ee}.new{background:#eef7f2}.none{background:#f7f8fa}.skip{padding:8px;text-align:center;color:#667080;background:#f1f3f6}del{background:#ffd3b3;text-decoration:line-through}ins{background:#b9dfca;text-decoration:underline;text-decoration-thickness:2px}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{margin:12mm}';
  function start() {
    const name = { a: '', b: '' }, busy = { a: 0, b: 0 }; let res = null, at = -1, turn = 0, wait = 0, firsts = [], rest = null, chosen = '', was = ['', '', ''];
    const label = (id, t) => { const e = $(id).querySelector('[data-t]'); e.dataset.was ??= e.textContent; e.textContent = t; clearTimeout(e.wait); e.wait = setTimeout(() => { e.textContent = e.dataset.was; }, 1500); };
    const opt = () => Object.fromEntries(Object.keys(FLAGS).map(k => [k, $(k).checked])), names = () => [name.a || NAMES.a, name.b || NAMES.b];

    // ---- 견주기 ----
    function compare() {
      clearTimeout(wait); fit(); const a = $('a').value, b = $('b').value, o = opt(), key = [a, b, JSON.stringify(o)]; if (key.every((k, i) => k === was[i])) return; was = key; const on = Object.keys(FLAGS).filter(k => o[k]); $('opt-say').textContent = on.length ? `무시하는 것: ${on.map(k => FLAGS[k]).join(', ')}` : '무시할 것 고르기';
      $('demo').hidden = !!(a || b); $('swap').hidden = $('wipe').hidden = !(a || b); const ready = a.trim() && b.trim(); $('result').hidden = !ready; if (!ready) { res = null; return; }
      res = D.compare(a, b, o); at = -1; const n = res.count, same = !res.groups;
      $('sum').textContent = same ? on.length ? `${on.map(k => FLAGS[k]).join(', ')} 말고는 두 글이 같아요` : '두 글이 똑같아요' : `다른 곳 ${res.groups.toLocaleString('ko-KR')}곳`; const unit = res.unit;
      $('count').textContent = same ? `${unit} ${res.lines[0].toLocaleString('ko-KR')}개를 비교했어요` : [[n.edit, '바뀐'], [n.del, '빠진'], [n.add, '더해진']].filter(x => x[0]).map(([v, t]) => `${t} ${unit} ${v.toLocaleString('ko-KR')}개`).join(', ');
      $('hint').hidden = !res.hint; if (res.hint) { const k = { 띄어쓰기: 'space', 대소문자: 'letter', '빈 줄': 'blank', '줄바꿈 자리': 'flow' }[res.hint]; $('hint-t').textContent = `${res.hint}만 달라요.`; $('ignore').dataset.k = k; }
      $('bar').hidden = $('key').hidden = same; for (const id of ['copy', 'save', 'print']) $(id).hidden = same;
      if (!chosen) { const v = res.rows.length > 60 ? 'near' : 'all'; if ($('show').value !== v) { $('show').value = v; press('show'); } } draw(); step(0);
    }
    const later = () => { clearTimeout(wait); wait = setTimeout(compare, $('a').value.length + $('b').value.length > 2e5 ? 500 : 120); };
    const press = id => document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === $(id).value));

    // ---- 그리기 ----
    const text = (t, spans, tag) => { const s = el('span', 'tc-t'); s.append(...D.pieces(t, spans).map(([c, on]) => on ? el(tag, '', c) : c)); if (!t) s.append('\u200b'); return s; };
    function row(r) {
      const d = el('div', `tc-row is-${r.k}`), cell = (x, side) => { const c = el('div', `tc-cell is-${side}`); if (!x) { c.classList.add('is-none'); return c; } c.append(el('span', 'tc-n', x.n), el('span', 'tc-m', r.k === 'same' ? '' : side === 'old' ? '−' : '+'), text(x.t, r.k === 'edit' ? side === 'old' ? r.x : r.y : [], side === 'old' ? 'del' : 'ins')); return c; };
      d.append(cell(r.a, 'old'), cell(r.b, 'new')); if (r.group !== undefined && !firsts[r.group]) firsts[r.group] = []; if (r.group !== undefined) firsts[r.group].push(d); return d;
    }
    // 긴 글은 조금씩 나누어 그려서 화면이 멈추지 않게 한다. 안 보이는 덩어리는 브라우저가 그리지 않는다(content-visibility)
    function draw() {
      const me = ++turn; firsts = []; const view = $('view'), jobs = []; view.replaceChildren(); view.classList.toggle('is-stack', $('view-kind').value === 'stack');
      if (!res.groups) return; for (const b of $('show').value === 'all' ? [{ rows: res.rows }] : D.folded(res.rows)) if (b.fold) jobs.push(b); else for (let i = 0; i < b.rows.length; i += CHUNK) jobs.push({ rows: b.rows.slice(i, i + CHUNK) });
      const block = rows => { const d = el('div', 'tc-block'); d.style.containIntrinsicSize = `auto ${rows.length * 32}px`; d.append(...rows.map(row)); return d; };
      const make = j => { if (!j.fold) return block(j.rows); const b = el('button', 'tc-fold', `같은 ${res.unit} ${j.fold.length.toLocaleString('ko-KR')}개 펼치기`); b.type = 'button'; b.addEventListener('click', () => { const l = []; for (let i = 0; i < j.fold.length; i += CHUNK) l.push(block(j.fold.slice(i, i + CHUNK))); b.replaceWith(...l); }); return b; };
      let i = 0; const some = ms => { const t = performance.now(), f = document.createDocumentFragment(); while (i < jobs.length && performance.now() - t < ms) f.append(make(jobs[i++])); view.append(f); };
      some(40); rest = () => { some(1e9); rest = null; }; (function more() { if (me !== turn || !rest) return; if (i >= jobs.length) { rest = null; return; } setTimeout(() => { if (me !== turn || !rest) return; some(12); more(); }, 0); })();
    }
    // ---- 다음 다른 곳 ----
    function step(d) {
      if (!res?.groups) return; if (d) { firsts[at]?.forEach(e => e.classList.remove('is-at')); at = at < 0 ? d > 0 ? 0 : res.groups - 1 : (at + d + res.groups) % res.groups; if (!firsts[at]) rest?.(); const l = firsts[at]; l.forEach(e => e.classList.add('is-at')); const y = l[0].getBoundingClientRect(), bar = $('bar').getBoundingClientRect().height; scrollTo({ top: scrollY + y.top - Math.max(bar + 24, innerHeight * .3), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(y.top) > 3000 ? 'auto' : 'smooth' }); }
      $('at').textContent = at < 0 ? '' : `${at + 1} / ${res.groups}`;
    }

    // ---- 파일 ----
    const title = side => { $(side + '-name').textContent = name[side] || NAMES[side]; };
    async function load(side, file) {
      const me = ++busy[side], say = t => { if (me === busy[side]) $(side + '-say').textContent = t; }; say('파일 여는 중');
      try { const t = await F.read(file, say); if (me !== busy[side]) return; $(side).value = t; $(side).scrollTop = 0; name[side] = file.name; title(side); say(''); return true; }
      catch (e) { if (!(e instanceof F.Say)) console.error(e); say(e instanceof F.Say ? e.message : '파일을 열지 못했어요. 글을 복사해서 붙여 넣어 주세요.'); }
    }
    // 한쪽만 PDF면 줄이 나뉘는 자리가 서로 달라서 문장마다 견준다. 저절로 켠 것은 PDF를 빼면 다시 끄고, 사람이 고른 것은 건드리지 않는다
    let auto = [], hand = false; const PDF = 'PDF는 줄이 나뉘는 자리가 달라서 줄바꿈과 띄어쓰기는 무시했어요.';
    function fit() {
      const pdf = s => /\.pdf$/i.test(name[s]), need = $('a').value.trim() && $('b').value.trim() && pdf('a') !== pdf('b');
      if (need && !hand && !auto.length && !$('flow').checked) { auto = ['flow', 'space'].filter(k => !$(k).checked); for (const k of auto) $(k).checked = true; $((pdf('a') ? 'a' : 'b') + '-say').textContent = PDF; }
      else if (!need && auto.length) { for (const k of auto) $(k).checked = false; auto = []; for (const s of ['a', 'b']) if ($(s + '-say').textContent === PDF) $(s + '-say').textContent = ''; }
    }
    async function take(side, files) {
      if (!files.length) return; const other = side === 'a' ? 'b' : 'a', two = files.length > 1, ok = await Promise.all(two ? [load('a', files[0]), load('b', files[1])] : [load(side, files[0])]); if (!ok.some(Boolean)) return;
      if (two) $(other + '-say').textContent = ''; compare();
    }
    for (const side of ['a', 'b']) {
      const box = document.querySelector(`[data-side=${side}]`); $(side + '-file').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; take(side, f); }); let deep = 0; const files = e => [...e.dataTransfer.types].includes('Files');
      box.addEventListener('dragenter', e => { if (files(e)) { deep++; box.classList.add('is-over'); } }); box.addEventListener('dragleave', e => { if (files(e) && !--deep) box.classList.remove('is-over'); });
      box.addEventListener('dragover', e => { if (files(e)) e.preventDefault(); }); box.addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); deep = 0; box.classList.remove('is-over'); take(side, [...e.dataTransfer.files]); });
    }
    for (const t of ['dragover', 'drop']) document.addEventListener(t, e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); }); // 칸 밖에 놓아도 쪽이 넘어가지 않게

    // ---- 이어 붙이기 ----
    $('tc').addEventListener('input', e => { const id = e.target.id; if (id === 'a' || id === 'b') { if (!e.target.value) { name[id] = ''; title(id); $(id + '-say').textContent = ''; } later(); } else if (id in FLAGS) { auto = []; hand = true; compare(); } else if (id === 'show') { chosen = $('show').value; if (res) { draw(); at = -1; step(0); } } else if (id === 'view-kind') $('view').classList.toggle('is-stack', $('view-kind').value === 'stack'); });
    const put = (a, b) => { $('a').value = a; $('b').value = b; for (const s of ['a', 'b']) { title(s); $(s + '-say').textContent = ''; } compare(); };
    $('demo').addEventListener('click', () => put(...DEMO)); $('swap').addEventListener('click', () => { [name.a, name.b] = [name.b, name.a]; put($('b').value, $('a').value); }); $('wipe').addEventListener('click', () => { name.a = name.b = ''; busy.a++; busy.b++; chosen = ''; hand = false; put('', ''); $('a').focus(); });
    $('ignore').addEventListener('click', () => { if (!$('ignore').dataset.k) return; auto = []; hand = true; $($('ignore').dataset.k).checked = true; if ($('ignore').dataset.k === 'flow') $('space').checked = true; compare(); }); $('down').addEventListener('click', () => step(1)); $('up').addEventListener('click', () => step(-1));
    $('copy').addEventListener('click', async () => { const t = D.asText(res, names()); let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { const x = el('textarea'); x.value = t; document.body.append(x); x.select(); ok = document.execCommand('copy'); x.remove(); } label('copy', ok ? '복사했어요' : '복사하지 못했어요'); });
    $('save').addEventListener('click', () => { const url = URL.createObjectURL(new Blob(['\ufeff' + D.asHtml(res, names(), CSS)], { type: 'text/html;charset=utf-8' })), a = el('a'); a.href = url; a.download = `비교 결과${name.b ? ' ' + name.b.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '').slice(0, 60) : ''}.html`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 6e4); label('save', '저장했어요'); });
    $('print').addEventListener('click', () => { rest?.(); const p = el('div', 'print-only tc-print'), v = $('view').cloneNode(true); v.removeAttribute('id'); v.querySelectorAll('.tc-fold').forEach(b => b.replaceWith(el('p', 'tc-skip', b.textContent.replace(' 펼치기', '')))); p.append(el('h1', '', `${names().join(' → ')}`), el('p', '', `${$('sum').textContent} (${$('count').textContent})`), v); document.body.append(p); addEventListener('afterprint', () => p.remove(), { once: true }); print(); });
    addEventListener('pageshow', () => { press('show'); press('view-kind'); compare(); }); compare();
  }
  root.DiffUI = { start };
})(globalThis);
