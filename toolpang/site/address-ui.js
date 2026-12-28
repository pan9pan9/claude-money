// 영문주소 변환 화면. 주소를 알아듣는 일은 address.js, 자료는 site/juso(필요한 묶음만 받는다)
const AddressUI = (() => {
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), MAX = 200;
  // 자료를 받아 푼다. 오래된 브라우저에는 압축을 푸는 기능이 없다
  async function get(name) { const r = await fetch(`/juso/${name}.gz`); if (!r.ok) throw Error(name + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text(); }
  const load = src => document.querySelector(`script[src="${src}"]`)?.ready || new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });

  function app(ICON) {
    const db = Address.store(get), q = $('addr'), many = $('addr-many'); let turn = 0, shown = null, list = [], timer, demo = true;
    // Jindong-myeon 같은 낱말이 줄 끝에서 잘리지 않게
    const en = t => esc(t).replace(/[\w.()]+(?:-[\w.()]+)+,?/g, '<span class="addr-word">$&</span>');
    const how = () => $('addr-how').value, one = (r, d) => Address.write(r, d, how());
    const say = t => { $('addr-list').innerHTML = ''; $('addr-hint').textContent = t; };
    const none = t => { shown = null; $('addr-style').hidden = true; $('r').innerHTML = `<p>${t}</p>`; };
    const copy = (key, name, v, more = '') => `<li><button type="button" data-copy="${esc(v)}"><span class="addr-key">${name}</span><strong>${en(v)}</strong>${more}<span class="addr-said" aria-hidden="true">${ICON.copy}</span></button></li>`;

    // 찾은 주소 하나
    function draw() {
      const { r, d } = shown, w = one(r, d), warn = [];
      if (!r.known) warn.push(r.zip ? `${r.lot ? '이 번지는' : '이 건물번호는'} 주소 자료에 없어요. 번호를 다시 확인해 주세요.` : `이 번호는 주소 자료에 없어서 우편번호를 찾지 못했어요. 번호를 다시 확인해 주세요.`);
      if (r.weak) warn.push(`적은 지역(${r.miss.join(' ')})과 다른 곳이에요. 아래 한글 주소가 맞는지 봐 주세요.`);
      if (r.zip0 && r.zip && r.zip0 !== r.zip) warn.push(`적은 우편번호는 ${r.zip0}인데 자료에는 ${r.zip}으로 나와요.`);
      if (r.kind === 'lot') warn.push('지번 주소예요. 해외에서 보낼 때는 도로명주소가 더 잘 통해요.');
      $('addr-style').hidden = !(d.dong || d.ho);
      $('r').innerHTML = `<p class="result-label">${esc(r.ko)}</p><p class="addr-full" lang="en">${en(w.full)}</p><button type="button" class="ds-button ds-button--large ds-button--primary addr-main" data-copy="${esc(w.full)}"><span class="addr-said">영문주소 복사</span></button>${warn.map(t => `<p class="addr-warn">${esc(t)}</p>`).join('')}${r.apt && !d.dong && !d.ho ? '<p class="addr-warn">아파트나 빌라예요. 동·호수를 적어 주세요.</p>' : ''}
<h2 class="addr-title">쇼핑몰 칸에 하나씩</h2><ul class="addr-rows">${copy('1', 'Address Line 1', w.line1)}${w.line2 ? copy('2', 'Address Line 2', w.line2) : ''}${copy('c', 'City', w.city)}${copy('s', 'State / Province', w.state, r.merged ? `<small>목록에 없으면 ${r.merged}</small>` : '')}${w.zip ? copy('z', 'ZIP / Postal Code', w.zip) : ''}${copy('n', 'Country', 'South Korea')}</ul>`;
    }

    // 여러 곳이거나 덜 적었을 때 고르는 줄
    function choose(r) {
      // 너무 많으면 시·도부터 고른다. 좁혀지면 그 번호가 진짜 있는 곳만 남는다(address.js)
      const sido = r.kind === 'typing' ? [] : [...new Set(r.list.map(o => o.ko.split(' ')[0]))], wide = r.list.length > 12 && sido.length > 1, L = r.list.slice(0, 24), text = q.value.trim().replace(/\s+/g, ' ');
      $('addr-hint').textContent = r.kind === 'typing' ? '' : wide ? `'${r.name}'은 ${r.list.length}곳에 있어요. 시·도를 고르거나 시·군·구를 함께 적어 주세요.` : r.kind === 'pick' ? `같은 이름이 ${r.list.length}곳에 있어요. 하나를 골라 주세요.` : r.lot ? '번지까지 적어 주세요. 예: 737' : '건물번호까지 적어 주세요. 예: 152';
      const line = (fill, html) => `<li><button type="button" data-fill="${esc(fill)}">${html}</button></li>`, tail = r.rest ? ' ' + r.rest : '';
      $('addr-list').innerHTML = wide ? sido.map(k => line(`${k} ${text}`, `<strong>${esc(k)}</strong><span>${r.list.filter(o => o.ko.split(' ')[0] === k).length}곳</span>`)).join('') : L.map(o => r.kind === 'pick' ? line(o.ko + tail, esc(o.ko)) : line(`${r.kind === 'typing' ? o.before || o.ko : o.ko} ${o.name} `.trimStart(), `<strong>${esc(o.name)}</strong>${o.ko ? `<span>${esc(o.ko)}</span>` : ''}`)).join('');
      none(r.kind === 'pick' ? '어느 곳인지 고르면 영문주소가 나와요.' : '번호까지 적으면 영문주소가 나와요.');
    }

    async function run() {
      const me = ++turn, rows = many.closest('details').open ? many.value.split('\n').map(s => s.trim()).filter(Boolean) : []; many.form.classList.toggle('is-many', rows.length > 0); if (rows.length) return all(rows, me);
      const text = q.value.trim(); if (!text) { say(''); return none('한글 주소를 적으면 영문주소가 나와요.'); }
      try {
        const [r, area] = [await Address.find(text, db), await db.area()]; if (me !== turn) return; if (r.list) return choose(r);
        if (r.kind !== 'road' && r.kind !== 'lot') { say(''); return none(r.region ? '길 이름과 건물번호까지 적어 주세요. 예: 테헤란로 152' : "주소를 찾지 못했어요. '강남구 테헤란로 152'처럼 길 이름과 번호를 적어 주세요."); }
        say(''); shown = { r, d: Address.detail([r.rest, $('addr-more').value].filter(Boolean).join(' '), r.notes, area) }; draw();
      } catch (e) { fail(e, me); }
    }
    const fail = (e, me) => { console.error(e); if (me !== turn) return; say(''); none(typeof DecompressionStream === 'undefined' ? '이 브라우저는 오래되어 주소 자료를 열지 못해요. 브라우저를 새로 고쳐 주세요.' : '주소 자료를 받지 못했어요. 인터넷 연결을 확인하고 다시 적어 주세요.'); };

    // 여러 주소
    async function all(rows, me) {
      const L = rows.slice(0, MAX), out = []; say(''); shown = null; $('addr-style').hidden = false;
      try { const area = await db.area(); for (const t of L) { const r = await Address.find(t, db); if (me !== turn) return; const ok = r.kind === 'road' || r.kind === 'lot', d = ok ? Address.detail(r.rest, r.notes, area) : null; out.push({ t, r, d, ok, sure: ok && r.known && !r.weak }); } } catch (e) { return fail(e, me); }
      list = out; const n = out.filter(o => o.ok).length, doubt = out.filter(o => !o.sure).length;
      $('r').innerHTML = `<p class="result-label">${rows.length > MAX ? `앞의 ${MAX}개만 바꿨어요` : `주소 ${L.length}개`}</p><p class="addr-count">${n}개를 바꿨어요</p>${doubt ? `<p class="addr-warn">확인할 주소가 ${doubt}개 있어요.</p>` : ''}<div class="addr-acts"><button type="button" class="ds-button ds-button--medium ds-button--primary" id="addr-xlsx">엑셀로 저장</button><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="addr-all"><span class="addr-said">모두 복사</span></button></div><ol class="addr-many">${out.map(o => `<li${o.sure ? '' : ' class="is-doubt"'}><span>${esc(o.t)}</span><strong lang="en">${o.ok ? en(one(o.r, o.d).full) : why(o.r)}</strong>${o.ok && !o.sure ? `<small>${o.r.weak ? '적은 지역과 달라요: ' + esc(o.r.ko) : '자료에 없는 번호예요'}</small>` : ''}</li>`).join('')}</ol><p id="addr-saved" role="status"></p>`;
    }
    const why = r => r.kind === 'pick' ? `같은 이름이 ${r.list.length}곳에 있어요. 시·군·구를 적어 주세요.` : r.kind === 'number' ? '번호가 없어요.' : '찾지 못했어요.';
    async function save() {
      const S = { head: { bold: 1, color: 'FFFFFF', fill: '1C2742', indent: 1 }, text: { line: 'D9DEE8', indent: 1, wrap: 1 }, doubt: { line: 'D9DEE8', indent: 1, wrap: 1, fill: 'FFF6D6' } }, cells = new Map();
      ['한글 주소', '영문주소', 'Address Line 1', 'Address Line 2', 'City', 'State', 'ZIP', '확인'].forEach((t, i) => cells.set('ABCDEFGH'[i] + 1, { v: t, s: S.head }));
      list.forEach((o, i) => { const w = o.ok ? one(o.r, o.d) : null; [o.t, w?.full, w?.line1, w?.line2, w?.city, w?.state, w?.zip, o.sure ? '' : o.ok ? o.r.weak ? '적은 지역과 달라요: ' + o.r.ko : '자료에 없는 번호예요' : why(o.r)].forEach((v, c) => cells.set('ABCDEFGH'[c] + (i + 2), { v: v || null, s: o.sure ? S.text : S.doubt })); });
      try { for (const f of ['/papers.js', '/xlsx.js']) await load(f); Papers.inside.save(new Blob(Papers.zip(Book.book([{ name: '영문주소', cells, tall: { 1: 26 }, merges: [], lists: [], cols: [44, 62, 36, 26, 16, 20, 9, 34], freeze: 1 }])), { type: Book.TYPE }), '영문주소.xlsx'); $('addr-saved').textContent = "'영문주소.xlsx'를 저장했어요."; } catch (e) { console.error(e); $('addr-saved').textContent = '만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }
    }

    const soon = () => { clearTimeout(timer); timer = setTimeout(run, 160); };
    [q, many, $('addr-more')].forEach(e => e.addEventListener('input', soon)); $('addr-how').addEventListener('change', () => shown ? draw() : run());
    many.closest('details').addEventListener('toggle', () => { if (many.value.trim()) run(); });
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const b = $('addr-list').querySelector('button'); if (b) b.click(); else q.blur(); } });
    // 처음 누르면 예시가 통째로 골라져서 바로 덮어쓸 수 있다
    const first = () => { if (!demo) return; demo = false; setTimeout(() => q.select()); }; q.addEventListener('click', first); q.addEventListener('keyup', e => { if (e.key === 'Tab') first(); }); q.addEventListener('input', () => { demo = false; });
    q.addEventListener('paste', () => setTimeout(() => { const L = q.value.split('\n').filter(s => s.trim()); if (L.length > 1) { many.value = q.value; q.value = ''; many.closest('details').open = true; run(); } else q.value = q.value.replace(/\n/g, ' '); }));
    $('addr-list').addEventListener('click', e => { const b = e.target.closest('[data-fill]'); if (!b) return; q.value = b.dataset.fill; q.focus(); q.setSelectionRange(q.value.length, q.value.length); run(); });
    $('r').addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.id === 'addr-xlsx') return save(); const text = b.id === 'addr-all' ? list.map(o => o.ok ? one(o.r, o.d).full : '').join('\n') : b.dataset.copy; if (text === undefined) return;
      const s = b.querySelector('.addr-said'), was = s.dataset.was ??= s.innerHTML; try { await navigator.clipboard.writeText(text); s.textContent = '복사됨'; } catch (err) { s.textContent = '복사 실패'; } clearTimeout(s.t); s.t = setTimeout(() => { s.innerHTML = was; }, 1500);
    });
    run(); return () => {};
  }
  return { app };
})();
