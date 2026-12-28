// 엑셀 CSV 변환 화면. 읽고 바꾸고 만드는 일은 Worker(excel-csv.js)가 하고, 여기서는 목록과 미리보기만 그린다
(root => {
  const ENC = { 'utf-8': 'UTF-8', 'euc-kr': 'CP949', 'utf-16le': 'UTF-16', 'utf-16be': 'UTF-16' }, SEP = { comma: ',', tab: '\t', semi: ';', bar: '|' }, KIND = { xlsx: '엑셀', csv: 'CSV', json: 'JSON' };
  function start() {
    const $ = id => document.getElementById(id), I = Papers.inside, n = x => x.toLocaleString('ko-KR');
    const WANT = /[?&]to=(xlsx|csv|json)\b/.exec(location.search)?.[1]; // 문서 변환기가 바꿀 형식까지 정해 보냈을 때
    let files = [], errors = [], at = 0, mine = false, busy = 0, turn = 0, last = 0, worker, no = 0; const wait = new Map();
    // ---- Worker에 시키기 ----
    const lost = () => { worker?.terminate(); worker = null; for (const w of wait.values()) w.no(Error('변환하는 프로그램을 불러오지 못했어요. 인터넷 연결을 확인하고 쪽을 새로 고쳐 주세요.')); wait.clear(); };
    const ask = (job, data, tell) => new Promise((ok, bad) => {
      if (!worker) { worker = new Worker('/excel-csv.js'); worker.onerror = lost; worker.onmessage = ({ data: d }) => { const w = wait.get(d.id); if (!w) return; if (d.at) { w.tell?.(d.at); return; } wait.delete(d.id); if ('ok' in d) w.ok(d.ok); else { if (d.why) console.warn(d.why); w.no(Error(d.no || '')); } }; }
      wait.set(++no, { ok, no: bad, tell }); worker.postMessage({ id: no, job, data });
    });
    const status = t => { $('status').textContent = t; }, tables = () => files.flatMap(f => f.tables.map(t => ({ ...t, file: f }))), many = () => tables().length > 1;
    const plan = ids => ({ ids: ids || tables().map(t => t.id), to: $('to').value, join: ids || !many() ? 'apart' : $('join').value, mark: $('mark').checked, raw: !!$('raw').value, word: !!$('word').value, enc: $('enc').value, sep: SEP[$('sep').value] });
    const fail = (f, e) => errors.push(`${f.name}: ${e.message || '파일을 열지 못했어요. 다른 파일로 다시 해 주세요.'}`);

    // ---- 그리기 ----
    function controls() {
      const to = $('to').value, l = tables(), text = files.some(f => f.kind === 'text'), loose = files.some(f => f.loose), excel = files.some(f => f.kind === 'excel' && !f.loose);
      $('join-box').hidden = l.length < 2; document.querySelector('[data-seg=join] [data-v=sheets]').hidden = to !== 'xlsx'; if (to !== 'xlsx' && $('join').value === 'sheets') { $('join').value = 'apart'; }
      $('mark-box').hidden = $('join').value !== 'one'; const on = { enc: to === 'csv', sep: to === 'csv', raw: to !== 'xlsx' && excel, word: to !== 'csv' && loose, from: text, cut: text };
      for (const k in on) $(k + '-box').hidden = !on[k]; document.querySelector('.opts').hidden = !Object.values(on).some(Boolean);
      $('opt-say').textContent = to === 'csv' ? '글자 방식·구분 글자' + (excel ? '·숫자 모양' : '') : loose ? '숫자로 넣을지, 읽는 방식' : text ? '읽는 방식' : '숫자 모양'; tidy(); // 고르는 단추를 값에 맞춘다. 쪽 공통 스크립트에 있다
    }
    function list() {
      const l = tables(); if (!l.some(t => t.id === at)) at = l[0]?.id || 0;
      $('list').replaceChildren(...l.map(t => {
        const li = $('row').content.firstElementChild.cloneNode(true), q = s => li.querySelector(s), f = t.file, multi = f.of > 1, name = multi ? t.name : f.name;
        q('.xc-ext').textContent = f.name.split('.').pop().slice(0, 5).toUpperCase(); q('strong').textContent = name; q('strong').title = name;
        q('.file-info').textContent = [multi ? f.name : '', t.hidden ? '숨긴 시트' : '', `${n(t.rows)}줄`, f.kind === 'text' ? ENC[f.enc] || f.enc : ''].filter(Boolean).join(' · ');
        q('.xc-pick').setAttribute('aria-pressed', t.id === at); q('.xc-pick').disabled = l.length < 2; q('[data-do=get]').hidden = l.length < 2;
        li.querySelectorAll('button').forEach(b => { if (b.title) b.setAttribute('aria-label', `${name} ${b.title}`); b.addEventListener('click', () => act(b.dataset.do, t)); }); return li;
      }));
      $('errs').replaceChildren(...errors.map(I.banner)); if (!l.length) { document.querySelector('.calc').classList.remove('is-on'); $('seen').hidden = $('done').hidden = true; }
    }
    // 저장할 표를 미리 보여 준다. 그사이에 다른 것을 고르면 앞의 답은 버린다
    async function look() {
      const me = ++turn, l = tables(); if (!l.length) return; const p = plan(), one = p.join === 'one'; let r; try { r = await ask('look', { plan: p, at }); } catch (e) { if (me === turn) status(e.message || '미리 보지 못했어요.'); return; } if (me !== turn || !r) return;
      const t = l.find(t => t.id === at), row = (cells, i, tag) => { const tr = document.createElement('tr'); tr.append(I.el('th', '', String(i + 1)), ...cells.map(([s, num]) => { const c = I.el(tag, num ? 'is-n' : '', s.replace(/\n/g, ' ↵ ').slice(0, 200)); if (s.length > 20) c.title = s.slice(0, 1000); return c; })); tr.firstChild.scope = 'row'; return tr; };
      const head = document.createElement('thead'), body = document.createElement('tbody'); if (r.head.length) head.append(row(r.head[0], 0, 'th')); body.append(...r.head.slice(1).map((c, i) => row(c, i + 1, 'td'))); $('view').replaceChildren(head, body);
      $('seen').hidden = false; $('seen-name').textContent = one ? '합친 표' : !many() ? '미리보기' : t.file.of > 1 ? t.name : t.file.name;
      $('seen-say').textContent = [r.rows > r.head.length ? `${n(r.rows)}줄 가운데 처음 ${r.head.length}줄이에요.` : '', r.cols > 60 ? `${n(r.cols)}칸 가운데 앞의 60칸이에요.` : ''].filter(Boolean).join(' ');
      const say = []; if (p.to === 'csv' && r.risk) say.push(`저장한 파일을 엑셀에서 바로 열면 다르게 보일 칸이 ${n(r.risk)}개 있어요. 앞자리 0이 빠지거나 날짜로 바뀌어요. 파일에는 그대로 들어 있어요.`);
      if (r.some.length) say.push(`일부 파일에만 있는 칸: ${r.some.slice(0, 5).join(', ')}${r.some.length > 5 ? ` 등 ${r.some.length}개` : ''}`); if (r.above) say.push(`제목 줄 위에 있던 ${n(r.above)}줄은 뺐어요.`);
      note(say); const k = l.length, ext = p.to === 'csv' && p.sep === '\t' ? 'TSV' : KIND[p.to];
      $('out').textContent = one || k === 1 ? `${n(r.rows)}줄` : `${k}개`; $('detail').textContent = one ? `표 ${k}개를 ${ext} 파일 하나로 합쳐요` : k === 1 ? `${ext} 파일로 저장해요` : p.join === 'sheets' ? '엑셀 파일 하나에 시트로 넣어요' : `${ext} 파일 ${k}개를 ZIP으로 묶어요`;
      $('done').hidden = false;
    }
    const note = l => { $('note').hidden = !l.length; $('note').firstElementChild.textContent = l.join('\n'); };
    const fresh = () => { controls(); list(); look(); };

    // ---- 하는 일 ----
    async function save(ids) {
      if (busy) return; busy++; $('get').disabled = true; status('만드는 중');
      try { const r = await ask('make', { plan: plan(ids) }, p => status(`만드는 중 ${p}%`)); I.save(r.blob, r.name); status(`저장했어요: ${r.name}`); if (r.notes.length) note([...new Set([...$('note').hidden ? [] : [$('note').textContent.trim()], ...r.notes])]); }
      catch (e) { status(e.message || '파일을 만들지 못했어요. 표가 너무 크면 나눠서 해 주세요.'); } busy--; $('get').disabled = false;
    }
    function act(what, t) {
      if (what === 'see') { at = t.id; list(); look(); } if (what === 'get') save([t.id]);
      if (what === 'del') { t.file.tables = t.file.tables.filter(x => x.id !== t.id); ask('drop', { table: t.id }); if (!t.file.tables.length) { ask('close', { id: t.file.id }); files = files.filter(f => f !== t.file); } errors = []; status(''); fresh(); }
    }
    // 파일 하나를 연다. again이면 글자 방식이나 구분 글자를 바꿔 다시 읽는다
    async function open(f, file, tell) {
      const r = await ask('open', { id: f.id, name: f.name, file, enc: $('from').value, sep: SEP[$('cut').value] || '' }, tell);
      if (!r.tables[0]?.rows) { ask('close', { id: f.id }); throw Error('내용이 없는 파일이에요.'); }
      Object.assign(f, { kind: r.kind, loose: r.loose, enc: r.enc, tables: r.tables, of: r.tables.length }); const none = r.tables.reduce((a, t) => a + t.nocalc, 0);
      if (r.lost) errors.push(`${f.name}: 읽지 못한 글자가 ${n(r.lost)}개 있어요. 아래 ‘넣은 파일의 글자 방식’을 바꿔 보세요.`); if (none) errors.push(`${f.name}: 결과가 저장되지 않은 수식 칸 ${n(none)}개는 비어 있어요. 엑셀에서 열어 한 번 저장한 뒤 넣어 주세요.`);
    }
    I.drop(async got => {
      if (!got.length) return; busy++; errors = []; $('get').disabled = true;
      for (const [i, file] of got.entries()) {
        const f = { id: ++last, name: file.name, tables: [] }, of = got.length > 1 ? ` (${i + 1}/${got.length})` : ''; status(`여는 중${of}`);
        try { await open(f, file, p => status(`여는 중 ${p}%${of}`)); files.push(f); } catch (e) { fail(f, e); } list();
      }
      busy--; $('get').disabled = busy > 0; if (!busy) status(''); if (!mine) $('to').value = files.length && files.every(f => f.kind === 'excel') ? 'csv' : 'xlsx'; fresh();
    });
    $('to').addEventListener('change', () => { mine = true; });
    if (WANT) { mine = true; $('to').value = WANT; }
    ['to', 'join', 'mark', 'raw', 'word', 'enc', 'sep'].forEach(k => $(k).addEventListener('change', () => { status(''); controls(); look(); }));
    ['from', 'cut'].forEach(k => $(k).addEventListener('change', async () => { errors = []; status('다시 읽는 중'); for (const f of files.filter(f => f.kind === 'text')) try { await open(f); } catch (e) { fail(f, e); } status(''); fresh(); }));
    $('get').addEventListener('click', () => save());
  }
  root.ExcelCsv = { start };
})(globalThis);
