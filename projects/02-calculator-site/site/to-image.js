// PDF를 JPG·PNG로. papers.js, pages.js 다음에 불러온다.
(root => {
  // 길게 이어 붙일 때 몇 쪽씩, 얼마나 크게 그릴지. sizes: 쪽마다 [가로, 세로](포인트).
  // 휴대폰이 그릴 수 있는 크기(한 변 side, 넓이 area)를 넘지 않게 하고, 가로가 least보다 좁아지면 여러 장으로 나눈다
  function long(sizes, want, { side = 16000, area = 16e6, least = 1000 } = {}) {
    const wide = Math.max(...sizes.map(s => s[0])), high = sizes.map(s => s[1] * wide / s[0]), k = l => { const h = l.reduce((a, b) => a + b, 0); return Math.min(want, side / h, Math.sqrt(area / (wide * h))); };
    for (let n = 1; ; n++) {
      const per = Math.ceil(sizes.length / n), parts = []; for (let i = 0; i < sizes.length; i += per) parts.push([i, Math.min(sizes.length, i + per)]);
      const z = Math.min(...parts.map(([a, b]) => k(high.slice(a, b)))); if (per === 1 || z * wide >= Math.min(least, want * wide)) return { parts, z, wide };
    }
  }
  const api = { long };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const P = root.Papers, { open, shot, pageCanvas, drop, save, stem, banner, why, encode, jpeg, el, canvas, free } = P.inside, { board, follow, sender, thumb } = root.Pages, $ = id => document.getElementById(id);
  P.images = () => {
    let items = [], pages = [], busy = false, made = []; const errs = [], touch = matchMedia('(pointer: coarse)').matches;
    const status = t => { $('status').textContent = t; }, chosen = () => grid.picked.size ? pages.filter(p => grid.picked.has(p.id)) : pages, ext = () => $('type').value === 'png' ? '.png' : '.jpg';
    const name = p => (items.length > 1 ? `${items.indexOf(p.it) + 1}번 파일 ` : '') + p.n + '쪽';
    const bar = follow(), show = sender(() => made.map(m => new File([m.blob], m.name, { type: m.blob.type })), () => status(made.length > 1 ? '한꺼번에 보내지 못했어요. 그림마다 있는 저장을 눌러 주세요.' : '보내지 못했어요. 다시 저장하기를 눌러 주세요.'));
    const clear = () => { made = []; $('grid').querySelectorAll('[data-save]').forEach(b => b.remove()); $('done').hidden = true; $('send').hidden = true; $('go').hidden = false; };
    const grid = board($('grid'), { on: () => !busy, name, picked: () => { const all = items.length === 1 ? P.ranges(pages.filter(p => grid.picked.has(p.id)).map(p => p.n)) : ''; $('pages').value = all; clear(); mark(); } });
    function mark() {
      const n = grid.picked.size, kind = $('type').value === 'png' ? 'PNG' : 'JPG'; $('go').textContent = `${n && n < pages.length ? `고른 ${n}쪽만 ` : ''}${kind}로 저장`; $('go').disabled = busy || !pages.length; $('tools').hidden = !pages.length;
      $('all-t').textContent = n && n === pages.length ? '모두 풀기' : '모두 고르기'; $('grid-say').textContent = n ? '' : '모두 바꿔요. 몇 쪽만 바꾸려면 누르세요.'; document.querySelectorAll('.page-tools [data-do]').forEach(b => { b.disabled = busy || b.dataset.do === 'turn' && !n; });
      $('sum').textContent = pages.length ? `파일 ${items.length}개 · ${n ? `${pages.length}쪽 중 ${n}쪽` : pages.length + '쪽'}` : '파일을 넣어 주세요'; bar(n ? `${n}쪽 고름` : `모두 ${pages.length}쪽`, $('go'));
    }
    function paint() {
      $('list').replaceChildren(...items.map((it, i) => {
        const li = $('row').content.firstElementChild.cloneNode(true), b = li.querySelector('button');
        li.querySelector('.file-pic').append(it.thumb); li.querySelector('strong').textContent = it.name; li.querySelector('.file-info').textContent = it.pages + '쪽 · ' + P.size(it.bytes);
        b.setAttribute('aria-label', it.name + ' 빼기'); b.disabled = busy; b.addEventListener('click', () => { if (busy) return; items.splice(i, 1); pages = pages.filter(p => p.it !== it); clear(); $('pages').value = ''; paint(); it.doc.destroy(); });
        return li;
      }));
      $('errs').replaceChildren(...errs.map(banner)); grid.set(pages); mark();
    }
    drop(async files => {
      if (busy || !files.length) return;
      busy = true; errs.length = 0; clear(); mark();
      for (const f of files) {
        status('파일 여는 중');
        try { const it = await open(f, status, true); it.thumb = await thumb({ it, n: 1, rot: 0 }, 160); items.push(it); pages = [...pages, ...root.Pages.pages(it)]; } catch (e) { errs.push(f.name + ': ' + why(e)); }
        paint();
      }
      busy = false; status(''); paint();
    });
    ['type', 'dpi', 'long'].forEach(id => $(id).addEventListener('input', () => { if (!busy) { clear(); mark(); } }));
    $('pages').addEventListener('input', () => { if (busy || !pages.length) return; const t = $('pages').value, r = P.range(t, Math.max(...items.map(i => i.pages))); clear(); status(r ? '' : '쪽 번호를 1-3, 5처럼 넣어 주세요.'); grid.pick(r ? pages.filter(p => r.includes(p.n)).map(p => p.id) : []); mark(); });
    document.querySelectorAll('.page-tools [data-do]').forEach(b => b.addEventListener('click', () => { if (busy) return; if (b.dataset.do === 'all') grid.all(); else { pages = pages.map(p => grid.picked.has(p.id) ? { ...p, rot: (p.rot + 90) % 360 } : p); clear(); grid.set(pages); mark(); } }));

    const pack = c => $('type').value === 'png' ? encode(c, 'image/png') : jpeg(c, .92);
    // 쪽마다 한 장. 그림을 화면에 다시 띄우지 않아서 쪽이 많아도 휴대폰이 느려지지 않는다
    async function each(todo, dpi) {
      const called = P.unique();
      for (const [i, p] of todo.entries()) {
        status(`그림으로 바꾸는 중 ${i + 1}/${todo.length}`); const c = await shot(p.it, p.n, dpi, p.rot), w = c.width, h = c.height, blob = await pack(c); free(c);
        const m = { blob, name: called(stem(p.it.name) + (p.it.pages > 1 ? '_' + String(p.n).padStart(String(p.it.pages).length, '0') : ''), ext()) }; made.push(m);
        const b = el('button', 'ds-button ds-button--small ds-button--secondary', '저장'); b.type = 'button'; b.dataset.save = ''; b.title = `${w}×${h}픽셀 · ${P.size(blob.size)}`; b.setAttribute('aria-label', m.name + ' 저장'); b.addEventListener('click', () => save(m.blob, m.name)); grid.card(p.id)?.append(b);
      }
      return '';
    }
    // 카톡으로 보내기 좋게 위에서 아래로 이어 붙인다. 파일마다 따로
    async function strip(todo, dpi) {
      const called = P.unique(); let cut = 0, low = false;
      for (const it of items) {
        const mine = todo.filter(p => p.it === it); if (!mine.length) continue; const sizes = []; for (const p of mine) { const v = (await it.doc.getPage(p.n)).getViewport({ scale: 1 }); sizes.push(p.rot % 180 ? [v.height, v.width] : [v.width, v.height]); }
        const { parts, z, wide } = long(sizes, dpi / 72, touch ? {} : { area: 48e6 }), W = Math.round(wide * z); if (parts.length > 1) cut++; if (z < dpi / 72 * .98) low = true;
        for (const [a, b] of parts) {
          const hs = sizes.slice(a, b).map(s => Math.round(s[1] * W / s[0])), c = canvas(W, hs.reduce((x, y) => x + y, 0)), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); let y = 0;
          for (let i = a; i < b; i++) { status(`이어 붙이는 중 ${i + 1}/${mine.length}`); const g = await pageCanvas(it.doc, mine[i].n, W / sizes[i][0], mine[i].rot); x.drawImage(g, 0, y, W, hs[i - a]); free(g); if (i > a) { x.fillStyle = '#d9dde3'; x.fillRect(0, y, W, 2); } y += hs[i - a]; }
          made.push({ blob: await pack(c), name: called(stem(it.name) + '_이어붙임', ext()) }); free(c);
        }
      }
      return cut ? '쪽이 많아서 글자가 읽히는 크기로 몇 장에 나눠 이어 붙였어요.' : low ? '한 장에 모두 넣으려고 화질을 조금 낮췄어요.' : '';
    }
    $('go').addEventListener('click', async () => {
      const t = $('pages').value.trim(); if (busy || !pages.length) return; if (t && !grid.picked.size) { status('쪽 번호를 1-3, 5처럼 넣어 주세요.'); return; }
      busy = true; clear(); mark();
      try {
        const todo = chosen(), say = await ($('long').checked ? strip : each)(todo, Number($('dpi').value));
        $('out').textContent = made.length + '장'; $('detail').textContent = `모두 ${P.size(made.reduce((a, m) => a + m.blob.size, 0))}${made.length > 1 ? ' · ZIP으로 묶음' : ''}`; $('note').hidden = !say; $('note').firstElementChild.textContent = say; $('done').hidden = false; $('go').hidden = true; status(''); show(); $('get').click();
      } catch (e) { console.error(e); clear(); status('그림으로 바꾸지 못했어요. 쪽을 나눠서 다시 해 주세요.'); }
      busy = false; mark();
    });
    $('get').addEventListener('click', async () => {
      if (made.length === 1) return save(made[0].blob, made[0].name);
      const files = []; for (const m of made) files.push({ name: m.name, bytes: new Uint8Array(await m.blob.arrayBuffer()) });
      save(new Blob(P.zip(files), { type: 'application/zip' }), stem(items[0].name) + '_그림.zip');
    });
    paint();
  };
})(typeof window !== 'undefined' ? window : globalThis);
