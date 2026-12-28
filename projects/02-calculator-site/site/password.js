// PDF 비밀번호 해제·설정. 비밀번호를 아는 파일만 푼다. 모르는 비밀번호를 찾거나 맞혀 보는 기능은 넣지 않는다.
(root => {
  // ---- 화면 없이 검사할 수 있는 것 ----
  // qpdf --show-encryption이 알려 주는 글을 읽는다. owner: 넣은 비밀번호가 소유자(권한) 비밀번호인지, can: 허락된 일
  const LIMITS = { extract: 'extract for any purpose', low: 'print low resolution', high: 'print high resolution', assemble: 'modify document assembly', form: 'modify forms', annotate: 'modify annotations', other: 'modify other' };
  function read(text) {
    const can = {}; for (const k in LIMITS) can[k] = !text.includes(LIMITS[k] + ': not allowed');
    return { owner: text.includes('Supplied password is owner password'), can, free: Object.values(can).every(Boolean) };
  }
  // 제한을 그대로 옮기는 qpdf 설정
  const limits = can => { const yn = v => v ? 'y' : 'n'; return [`--print=${can.high ? 'full' : can.low ? 'low' : 'none'}`, `--extract=${yn(can.extract)}`, `--assemble=${yn(can.assemble)}`, `--form=${yn(can.form)}`, `--annotate=${yn(can.annotate)}`, `--modify-other=${yn(can.other)}`]; };
  const encrypt = (user, owner, more = []) => ['--encrypt', `--user-password=${user}`, `--owner-password=${owner}`, '--bits=256', ...more, '--'];
  // 같은 글자도 기기에 따라 다르게 저장된다(맥의 한글). 넣은 비밀번호를 세 가지 모양으로만 견준다
  const forms = p => [...new Set([p, p.normalize('NFC'), p.normalize('NFD')])];
  const bytes = p => new TextEncoder().encode(p.normalize('NFC')).length;
  const api = { read, limits, encrypt, forms, bytes };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const P = root.Papers, { Say, drop, save, stem, banner, kind, head } = P.inside, $ = id => document.getElementById(id);
  let worker, seq = 0; const wait = new Map();
  const ask = (file, steps, out) => new Promise((ok, no) => {
    if (!worker) { worker = new Worker('/qpdf-worker.js'); worker.onmessage = ({ data: d }) => { const w = wait.get(d.id); wait.delete(d.id); if (d.fail) { worker.terminate(); worker = null; w[1](new Say(d.fail === 'load' ? '필요한 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.' : '파일이 너무 크거나 깨져서 열지 못했어요.')); } else w[0](d); }; worker.onerror = () => { for (const w of wait.values()) w[1](new Say('이 브라우저에서는 열지 못했어요. 다른 브라우저로 해 주세요.')); wait.clear(); worker = null; }; }
    const id = ++seq; wait.set(id, [ok, no]); worker.postMessage({ id, file, steps, out });
  });
  // 0·3이면 된 것(3은 경고가 있어도 만들어진 것)
  const fine = r => r.code === 0 || r.code === 3;
  const pages = r => Number(/^\d+$/m.exec(r.text)?.[0] || 0);

  // open: 비밀번호 없음, locked: 열 때 필요, limited: 열리지만 인쇄·복사 제한이 있음
  async function look(file) {
    const type = kind(await head(file), file.name);
    if (type === 'hwp') throw new Say('한글 파일은 한글파일 편집·서명에서 비밀번호를 풀 수 있어요. 여기에는 PDF를 넣어 주세요.');
    if (type !== 'pdf') throw new Say('PDF를 넣어 주세요.');
    const { got: [r, n] } = await ask(file, [['--requires-password', '/in.pdf'], ['--show-npages', '/in.pdf']]);
    if (r.code === 0 || /invalid password/.test(r.text + n.text)) return { state: 'locked' };
    if (r.code === 3) return { state: 'limited' };
    if (!fine(n)) throw new Say('파일이 깨져서 열 수 없어요.');
    // 전자서명이 있는지. 큰 파일도 8MB씩 나눠 본다
    let signed = false; for (let at = 0; at < file.size && !signed; at += 8e6) signed = new TextDecoder('latin1').decode(await file.slice(at, at + 8e6 + 16).arrayBuffer()).includes('/ByteRange');
    return { state: 'open', signed };
  }
  async function unlock(it, typed) {
    for (const p of forms(typed)) {
      const { got: [r] } = await ask(it.file, [['--show-encryption', `--password=${p}`, '/in.pdf']]);
      if (!fine(r)) { if (/invalid password/.test(r.text)) continue; throw new Say('이 방식으로 잠근 PDF는 열지 못해요.'); }
      const info = read(r.text), keep = !info.owner && !info.free;
      if (it.state === 'limited' && !info.owner) continue;
      // 여는 비밀번호만 알고 제한이 있으면 제한은 그대로 두고 여는 비밀번호만 뺀다
      const how = keep ? encrypt('', crypto.randomUUID(), limits(info.can)) : ['--decrypt'];
      const { got: [a, b, c], bytes: out } = await ask(it.file, [[`--password=${p}`, '/in.pdf', ...how, '/out.pdf'], ['--show-npages', `--password=${p}`, '/in.pdf'], ['--show-npages', '/out.pdf']], true);
      if (!fine(a) || !out || !pages(b) || pages(b) !== pages(c)) throw new Say('풀지 못했어요. 파일이 깨졌을 수 있어요.');
      return { out, keep };
    }
    return null;
  }
  async function lock(it, typed) {
    const p = typed.normalize('NFC'), { got: [a, b, c, d], bytes: out } = await ask(it.file, [['/in.pdf', ...encrypt(p, p), '/out.pdf'], ['--show-npages', '/in.pdf'], ['--show-npages', `--password=${p}`, '/out.pdf'], ['--show-npages', '/out.pdf']], true);
    if (!fine(a) || !out || !pages(b) || pages(b) !== pages(c) || fine(d)) throw new Say('비밀번호를 걸지 못했어요. 파일이 깨졌을 수 있어요.');
    return { out };
  }

  P.password = () => {
    let items = [], busy = false, chosen = false, kept = false; const errs = [];
    const status = t => { $('status').textContent = t; }, how = () => $('how').value;
    const fits = it => how() === 'lock' ? it.state === 'open' : it.state !== 'open';
    const NOTE = { unlock: { open: '비밀번호 없음', locked: '비밀번호 걸림', limited: '인쇄·복사 제한 걸림' }, lock: { open: '비밀번호 없음', locked: '이미 비밀번호가 있음', limited: '이미 제한이 걸림' } };
    const say = it => it.out ? it.note : it.wrong ? '비밀번호가 달라요' : NOTE[how()][it.state];
    function paint() {
      const mine = items.filter(fits), left = mine.filter(i => !i.out), ready = mine.filter(i => i.out), on = how() === 'lock';
      $('list').replaceChildren(...items.map(it => {
        const li = $('row').content.firstElementChild.cloneNode(true), [get, del] = li.querySelectorAll('button'), info = li.querySelector('.file-info');
        li.querySelector('strong').textContent = it.name; info.textContent = P.size(it.file.size) + ' · ' + say(it); info.classList.toggle('is-bad', !!it.wrong && !it.out);
        get.hidden = !it.out; get.setAttribute('aria-label', it.name + ' 저장'); get.addEventListener('click', () => save(blob(it), nameOf(it)));
        del.setAttribute('aria-label', it.name + ' 빼기'); del.disabled = busy; del.addEventListener('click', () => { if (busy) return; items.splice(items.indexOf(it), 1); paint(); });
        return li;
      }));
      $('sum').textContent = items.length ? `파일 ${items.length}개` : '파일을 넣어 주세요'; $('l-pw').textContent = on ? '새 비밀번호' : left.length && left.every(i => i.state === 'limited') ? '제한을 건 비밀번호' : '비밀번호';
      $('go').textContent = on ? '비밀번호 걸어서 저장' : ready.length && left.length ? `남은 ${left.length}개 풀기` : '비밀번호 풀어서 저장'; $('go').hidden = !!ready.length && !left.length; $('go').disabled = busy || !left.length;
      const limited = !on && left.some(i => i.state === 'limited'); $('limit').hidden = !limited;
      $('errs').replaceChildren(...errs.map(banner)); $('done').hidden = busy || !ready.length;
      if (ready.length) {
        $('out').textContent = `파일 ${ready.length}개`; $('detail').textContent = on ? '이 비밀번호를 넣어야 열려요. 잊으면 아무도 풀 수 없어요.' : '이제 비밀번호 없이 열려요.';
        const notes = [ready.some(i => i.keep) && '인쇄·복사 제한이 함께 걸린 파일이 있어요. 여는 비밀번호만 빼고 제한은 그대로 두었어요.', ready.some(i => i.signed) && '전자서명이 있는 PDF는 비밀번호를 걸면 서명 확인이 깨져요. 원본도 함께 보관하세요.'].filter(Boolean);
        $('note').hidden = !notes.length; $('note').firstElementChild.textContent = notes.join(' '); $('get').classList.toggle('ds-button--primary', !kept); $('get').classList.toggle('ds-button--secondary', kept); $('get').textContent = kept ? '다시 저장하기' : ready.length > 1 ? '모두 저장하기 (ZIP)' : '저장하기';
      }
    }
    const blob = it => new Blob([it.out], { type: 'application/pdf' }), nameOf = it => stem(it.name) + (how() === 'lock' ? '_잠금' : '_해제') + '.pdf';
    const show = () => { $('pw').type = $('see').checked ? 'text' : 'password'; };
    const clear = () => { kept = false; items.forEach(i => { i.out = null; i.wrong = false; i.keep = false; }); };
    const turn = v => { if (how() === v) return; $('how').value = v; $('how').dispatchEvent(new Event('input', { bubbles: true })); };
    drop(async files => {
      if (busy || !files.length) return; busy = true; kept = false; errs.length = 0; paint();
      for (const f of files) { status('파일 여는 중'); try { items.push({ file: f, name: f.name, ...await look(f) }); } catch (e) { errs.push(f.name + ': ' + (e instanceof Say ? e.message : '파일을 열지 못했어요. 다른 파일로 다시 해 주세요.')); } paint(); }
      busy = false; status('');
      // 넣은 파일에 맞는 일을 먼저 골라 둔다. 직접 고른 뒤에는 바꾸지 않는다
      if (!chosen && items.length && !items.some(fits)) { turn(how() === 'lock' ? 'unlock' : 'lock'); chosen = false; }
      paint(); if (items.length && matchMedia('(min-width:1024px)').matches) $('pw').focus();
    });
    $('how').addEventListener('input', () => { chosen = true; clear(); $('pw').value = ''; $('see').checked = how() === 'lock'; show(); status(''); paint(); });
    $('see').addEventListener('input', show);
    $('pw').addEventListener('input', () => { status(''); if (how() === 'lock' && items.some(i => i.out)) { clear(); paint(); } });
    $('pw').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!$('go').disabled && !$('go').hidden) $('go').click(); } });
    $('go').addEventListener('click', async () => {
      const p = $('pw').value, on = how() === 'lock'; if (busy) return;
      if (!p) { status('비밀번호를 넣어 주세요.'); $('pw').focus(); return; }
      if (on && bytes(p) > 127) { status('비밀번호가 너무 길어요. 한글은 42자, 영어와 숫자는 127자까지 돼요.'); return; }
      busy = true; errs.length = 0; const todo = items.filter(i => fits(i) && !i.out); todo.forEach(i => { i.wrong = false; }); paint(); let miss = 0;
      for (const [n, it] of todo.entries()) {
        status((on ? '비밀번호 거는 중' : '비밀번호 푸는 중') + (todo.length > 1 ? ` ${n + 1}/${todo.length}` : ''));
        try { const r = await (on ? lock : unlock)(it, p); if (r) { it.out = r.out; it.keep = r.keep; it.note = on ? '비밀번호 걸었음' : r.keep ? '여는 비밀번호만 풀림' : '풀림'; } else { it.wrong = true; miss++; } }
        catch (e) { errs.push(it.name + ': ' + (e instanceof Say ? e.message : '하지 못했어요. 다른 파일로 다시 해 주세요.')); }
        paint();
      }
      busy = false; status(miss ? miss === todo.length ? '비밀번호가 맞지 않아요. 대문자와 한/영을 확인해 주세요.' : `${miss}개는 비밀번호가 달라요. 다른 비밀번호를 넣고 다시 눌러 주세요.` : ''); paint(); if (miss) $('pw').select();
      // 넣은 파일이 모두 되면 바로 저장한다
      else if (!errs.length && items.some(i => i.out)) { $('get').click(); kept = true; paint(); }
    });
    $('get').addEventListener('click', () => {
      const ready = items.filter(i => i.out && fits(i)); if (!ready.length) return; if (ready.length === 1) return save(blob(ready[0]), nameOf(ready[0]));
      const name = P.unique(); save(new Blob(P.zip(ready.map(i => ({ name: name(nameOf(i).slice(0, -4), '.pdf'), bytes: i.out }))), { type: 'application/zip' }), how() === 'lock' ? '비밀번호 건 PDF.zip' : '비밀번호 푼 PDF.zip');
    });
    show(); paint();
  };
})(globalThis);
