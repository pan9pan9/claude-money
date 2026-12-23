// HWPX와 HWP를 서로 바꾼다. 파일은 이 기기 안에서만 처리한다
(root => {
  const P = root.Papers, { Say, hangul, drop, save, stem, banner, why, el, kind, head } = P.inside, $ = i => document.getElementById(i);
  const MIME = { hwp: 'application/x-hwp', hwpx: 'application/hwp+zip' };

  P.swap = () => {
    let items = [], busy = false, chosen = false, again = false, Doc, mod; const errs = [], status = t => { $('status').textContent = t; }, rest = () => new Promise(r => setTimeout(r, 20));
    const open = bytes => {
      let d; try { d = new Doc(bytes); } catch (e) {
        const m = String(e?.message || e); throw new Say(m.includes('비밀번호') ? '비밀번호가 걸려 있어요. 한글 뷰어·편집기에서 비밀번호를 넣고 열면 다른 형식으로 저장할 수 있어요.' : m.includes('EMPTY_FILE') ? '내용이 없는 파일이에요.' : '이 한글 파일은 열지 못했어요. 파일이 깨졌거나 오래된 형식일 수 있어요.');
      }
      return d;
    };
    function picture(d) { // 첫 쪽을 작게 그려 맞는 파일인지 보이게 한다
      const c = el('canvas'); try { mod.heavy(c.getContext('2d')); const i = JSON.parse(d.getPageInfo(0)); d.renderPageToCanvas(0, c, Math.min(1, 160 / Math.max(i.width, i.height))); } catch (e) { /* 그림이 없어도 바꿀 수 있다 */ } return c;
    }
    async function add(f) {
      const bytes = new Uint8Array(await f.arrayBuffer()), type = kind(await head(f), f.name); if (type !== 'hwp') throw new Say('한글 파일(hwp, hwpx)만 바꿀 수 있어요.');
      const d = open(bytes);
      try {
        const from = d.getSourceFormat(), pages = d.pageCount(), thumb = picture(d);
        // 만든 사람이 고치지 못하게 잠근 배포용 문서는 풀지 않는다
        if (JSON.parse(d.convertToEditable()).converted) throw new Say('고칠 수 없게 만든 배포용 문서라서 바꾸지 않았어요.');
        items.push({ name: f.name, bytes, from: from === 'hwpx' ? 'hwpx' : 'hwp', old: from !== 'hwpx' && from !== 'hwp', pages, thumb, out: null, warn: '' });
        if (!chosen) { chosen = true; $('to').value = from === 'hwpx' ? 'hwp' : 'hwpx'; tidy(); }
      } finally { d.free(); }
    }
    function turn(it, to) {
      if (it.from === to && !it.old) { it.out = it.bytes; it.to = to; it.warn = ''; it.same = true; return; }
      const d = open(it.bytes); let r;
      try {
        d.convertToEditable(); const out = to === 'hwpx' ? d.exportHwpx() : d.exportHwp();
        // 바꾼 파일을 다시 열어 글과 쪽수가 그대로인지 본다
        r = new Doc(out); it.warn = r.getTextFileText() !== d.getTextFileText() ? '글이 조금 달라요. 원본과 비교해 보세요.' : r.pageCount() !== d.pageCount() ? `쪽수가 ${d.pageCount()}쪽에서 ${r.pageCount()}쪽으로 바뀌었어요.` : '';
        it.out = out; it.to = to; it.same = false;
      } finally { d.free(); r?.free(); }
    }
    const nameOf = it => `${stem(it.name)}.${it.to}`, blob = it => new Blob([it.out], { type: MIME[it.to] });
    function paint() {
      const to = $('to').value, ready = items.filter(i => i.out && i.to === to), odd = ready.filter(i => i.warn).length;
      $('list').replaceChildren(...items.map((it, i) => {
        const li = $('row').content.firstElementChild.cloneNode(true), [get, del] = li.querySelectorAll('button'), ok = it.out && it.to === to;
        li.querySelector('.file-pic').append(it.thumb); li.querySelector('strong').textContent = ok ? nameOf(it) : it.name;
        li.querySelector('.file-info').textContent = `${it.pages}쪽 · ` + (it.bad ? '바꾸지 못했어요' : !ok ? '바꾸는 중' : it.same ? `이미 ${to} 파일이에요` : it.warn || `${it.from}에서 바꿨어요 · 글과 쪽수 같음`);
        get.disabled = !ok || busy; get.setAttribute('aria-label', nameOf(it) + ' 저장'); get.addEventListener('click', () => { save(blob(it), nameOf(it)); });
        del.disabled = busy; del.setAttribute('aria-label', it.name + ' 빼기'); del.addEventListener('click', () => { if (busy) return; items.splice(i, 1); if (!items.length) chosen = false; paint(); });
        return li;
      }));
      $('errs').replaceChildren(...errs.map(banner)); $('done').hidden = busy || !ready.length; if ($('done').hidden) return;
      $('out').textContent = `${ready.length}개`; $('detail').textContent = `${to} 파일 · ${P.size(ready.reduce((a, i) => a + i.out.length, 0))}`;
      $('note').hidden = !odd; $('note').firstElementChild.textContent = `${odd}개는 바꾼 뒤 모양이 조금 달라요. 원본도 함께 보관하세요.`; $('get').textContent = ready.length > 1 ? '모두 저장하기 (ZIP)' : '저장하기';
    }
    async function work() {
      if (busy) { again = true; return; } busy = true;
      do {
        again = false; const to = $('to').value, todo = items.filter(i => !(i.out && i.to === to)); paint();
        for (const [n, it] of todo.entries()) { if (again) break; status(todo.length > 1 ? `바꾸는 중 ${n + 1}/${todo.length}` : '바꾸는 중'); await rest(); it.bad = false; try { turn(it, to); } catch (e) { console.error(e); it.bad = true; it.out = null; } paint(); }
      } while (again);
      busy = false; status(''); paint();
    }
    drop(async files => {
      if (busy || !files.length) return; busy = true; errs.length = 0; paint();
      try { status('준비하는 중'); mod = await hangul(); Doc = await mod.load(p => status(`처음 한 번 준비하는 중 ${p}%`)); } catch (e) { errs.push('한글 여는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'); busy = false; status(''); return paint(); }
      for (const [n, f] of files.entries()) { status(files.length > 1 ? `파일 여는 중 ${n + 1}/${files.length}` : '파일 여는 중'); await rest(); try { await add(f); } catch (e) { errs.push(`${f.name}: ${why(e)}`); } }
      busy = false; await work();
    });
    $('to').addEventListener('input', () => { chosen = true; if (items.length) work(); });
    $('get').addEventListener('click', () => {
      const ready = items.filter(i => i.out && i.to === $('to').value); if (!ready.length || busy) return; if (ready.length === 1) return save(blob(ready[0]), nameOf(ready[0]));
      const name = P.unique(); save(new Blob(P.zip(ready.map(i => ({ name: name(stem(i.name), '.' + i.to), bytes: i.out }))), { type: 'application/zip' }), `한글 파일 ${$('to').value} 변환.zip`);
    });
    paint();
  };
})(globalThis);
