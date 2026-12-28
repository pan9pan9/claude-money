// 판매가·마진율 계산기 화면. 셈은 margin.js, 엑셀은 margin-xlsx.js. $, won, row, rows, main, warn, bad, num, noDot, tidy는 build.js의 공통 스크립트에 있다
const MarginUI = (() => {
  const M = Margin, KEY = 'toolpang-margin', el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const read = v => { const t = noDot(String(v ?? '')).replace(/\D/g, ''); return t ? Math.min(1e9, Number(t)) : null; }, comma = v => v === null ? '' : v.toLocaleString('ko-KR'), pct = v => v.toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '%';
  const blank = () => ({ name: '', cost: null, extra: null, price: null }), full = x => x.cost !== null || x.price !== null;
  let items = [{ name: '머그컵', cost: 4000, extra: null, price: 12000 }, { name: '에코백', cost: 5500, extra: null, price: 9900 }, { name: '키링', cost: 1200, extra: null, price: null }], book = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ items, v: Object.fromEntries(['e', 'f', 'mg'].map(k => [k, $(k).value])), vat: $('vat').checked })); } catch (e) { /* 저장을 막아 둔 브라우저 */ } };
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !Array.isArray(o.items) || !o.items.length) return;
      items = o.items.slice(0, 200).map(x => ({ name: String(x?.name ?? '').slice(0, 60), cost: read(x?.cost), extra: read(x?.extra), price: read(x?.price) })); ['e', 'f', 'mg'].forEach(k => { if (typeof o.v?.[k] === 'string') $(k).value = o.v[k]; }); $('vat').checked = !!o.vat;
    } catch (e) { /* 깨진 값은 버린다 */ }
  }

  function draw() {
    const box = $('items'); box.textContent = '';
    items.forEach((x, i) => {
      const li = el('li'), top = el('div', 'pay-name'), name = el('input', 'ds-input'), del = el('button', 'ds-button ds-button--ghost'); name.value = x.name; name.placeholder = '상품 이름'; name.maxLength = 60; name.autocomplete = 'off'; name.dataset.k = 'name'; name.setAttribute('aria-label', `${i + 1}번째 상품 이름`);
      del.type = 'button'; del.innerHTML = MarginUI.CLOSE; del.dataset.del = i; del.setAttribute('aria-label', `${x.name || i + 1 + '번째 상품'} 지우기`); top.append(name, del); li.append(top);
      [['cost', '원가'], ['extra', '배송비'], ['price', '판매가']].forEach(([k, t]) => { const l = el('label', '', t), e = el('input', 'ds-input'); e.type = 'text'; e.inputMode = 'numeric'; e.autocomplete = 'off'; e.dataset.k = k; e.dataset.money = ''; e.dataset.min = 0; e.dataset.max = 1e9; e.value = comma(x[k]); l.append(e); li.append(l); });
      box.append(li);
    });
    hints();
  }
  // 비워 둔 칸에는 대신 쓰는 값을 흐리게 보인다
  const hints = () => document.querySelectorAll('#items li').forEach(li => { li.querySelector('[data-k=extra]').placeholder = $('e').value || '0'; li.querySelector('[data-k=price]').placeholder = '자동'; });
  const put = (at, k) => $('items').children[at]?.querySelector(`[data-k=${k}]`)?.focus();
  const table = (head, list, loss) => { const box = el('div', 'pay-box'), t = el('table', 'pay-list'), h = t.createTHead().insertRow(), b = t.createTBody(); head.forEach(x => { const th = el('th', '', x); th.scope = 'col'; h.append(th); }); list.forEach((r, i) => { const tr = b.insertRow(); if (loss[i]) tr.className = 'is-loss'; r.forEach((v, k) => { const c = el(k ? 'td' : 'th'); if (!k) c.scope = 'row'; if (k === 2) c.append(el('strong', '', v)); else c.textContent = v; tr.append(c); }); }); box.append(t); return box; };
  const n0 = v => v.toLocaleString('ko-KR'), OFF = [5, 10, 15, 20, 30, 40, 50];

  function run() {
    const md = $('md').value, many = md === 'many'; document.querySelectorAll('[data-md]').forEach(e => { e.hidden = !e.dataset.md.split(' ').includes(md); }); $('peek').textContent = ''; $('more').hidden = !many; $('made').textContent = ''; book = null; hints(); save();
    const extra = num('e'), fee = num('f'), goal = md === 'margin' ? 0 : num('mg'), vat = $('vat').checked, room = '수수료와 마진율을 더해 100%보다 작아야 해요.';
    if (extra === null) { $('more').hidden = true; return bad('배송비를 0원 이상으로 넣어 주세요.'); } if (fee === null) { $('more').hidden = true; return bad('수수료를 0~99% 사이로 넣어 주세요.'); } if (goal === null) { $('more').hidden = true; return bad('원하는 마진율을 0~99% 사이로 넣어 주세요.'); }
    if (many) return runMany(extra, fee, goal, vat);
    const cost = num('c'); if (cost === null) return bad('원가를 0원 이상으로 넣어 주세요.'); const o = { cost, extra, fee, vat }, price = md === 'price' ? M.priceFor(goal, o) : num('p');
    if (price === null) return bad(md === 'price' ? room : '판매가를 1원 이상으로 넣어 주세요.'); if (!price) return bad('원가나 배송비를 넣어 주세요.');
    const a = M.at(price, o), even = M.even(o), fixed = num('fix'), n = fixed ? M.count(fixed, a.profit) : null, label = md === 'price' ? '추천 판매가' : '마진율', big = md === 'price' ? won(price) : pct(a.margin);
    $('peek').innerHTML = `${label} <strong>${big}</strong>`;
    const list = [['남는 돈', won(a.profit)], md === 'price' ? ['마진율', pct(a.margin)] : ['판매가', won(price)], ['판매 수수료', won(a.charge)], ...(vat ? [['낼 부가세', won(a.vat)]] : []), ...(a.up === null ? [] : [['들인 돈에 견주면', pct(a.up)]]), ...(even === null ? [] : [['본전 판매가', won(even)]])];
    if (n) list.push([`${won(fixed)}을 메우려면`, `한 달 ${n.toLocaleString('ko-KR')}개`]);
    $('r').innerHTML = main(label, big) + `<p class="diff">하나 팔면 ${a.profit < 0 ? won(-a.profit) + ' 손해예요' : won(a.profit) + ' 남아요'}</p>` + rows(list.map(([k, v]) => row(k, v)).join('')) + (a.profit < 0 ? warn(`손해예요. ${even === null ? '수수료를 확인해 주세요.' : won(even) + '부터 본전이에요.'}`) : '') + (fixed && !n ? warn('하나도 남지 않아서 몇 개를 팔아도 한 달에 나가는 돈을 메울 수 없어요.') : '');
    const cut = OFF.map(d => M.at(M.off(price, d), o)), title = el('p', 'pay-title', '할인해서 팔면'); $('r').append(title, table(['할인', '판매가', '남는 돈', '마진율'], cut.map((x, i) => [OFF[i] + '%', n0(x.price), n0(x.profit), pct(x.margin)]), cut.map(x => x.profit < 0)));
  }
  function runMany(extra, fee, goal, vat) {
    const list = items.filter(x => x.cost !== null).map(x => { const o = { cost: x.cost, extra: x.extra ?? extra, fee, vat }, price = x.price || M.priceFor(goal, o); return { x, o, price, a: price ? M.at(price, o) : null }; }), good = list.filter(r => r.a);
    if (!good.length) { $('more').hidden = true; return bad(list.length ? '수수료와 마진율을 더해 100%보다 작아야 해요.' : '상품의 원가를 넣으면 남는 돈이 여기에 나와요.'); }
    const loss = good.filter(r => r.a.profit < 0).length, low = good.reduce((m, r) => r.a.margin < m.a.margin ? r : m); book = { items: list.map(r => ({ name: r.x.name, cost: r.x.cost, extra: r.o.extra, fee, price: r.x.price || null })), goal, off: 10, vat };
    $('peek').innerHTML = `가장 낮은 마진율 <strong>${pct(low.a.margin)}</strong>`; $('r').innerHTML = main('가장 낮은 마진율', pct(low.a.margin)); $('r').append(el('p', 'diff', `상품 ${good.length}개 가운데 ${low.x.name || '이름 없는 상품'}${loss ? `. 손해 보는 상품이 ${loss}개 있어요` : '. 손해 보는 상품은 없어요'}`));
    $('r').append(table(['상품', '판매가', '남는 돈', '마진율'], good.map(r => [r.x.name || '이름 없음', n0(r.price), n0(r.a.profit), pct(r.a.margin)]), good.map(r => r.a.profit < 0)));
  }

  function start() {
    load(); draw(); const go = () => { tidy(); run(); };
    $('items').addEventListener('input', e => { const li = e.target.closest('li'), k = e.target.dataset.k; if (li && k) items[[...li.parentNode.children].indexOf(li)][k] = k === 'name' ? e.target.value : read(e.target.value); });
    $('items').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; items.splice(Number(b.dataset.del), 1); if (!items.length) items.push(blank()); draw(); go(); });
    $('items').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const l = [...$('items').querySelectorAll('input')], n = l[l.indexOf(e.target) + 1]; if (n) n.focus(); else $('add').click(); });
    // 엑셀에서 여러 칸을 복사해 붙이면 그 줄부터 채운다
    $('items').addEventListener('paste', e => {
      const t = e.clipboardData?.getData('text') || ''; if (!/[\t\n]/.test(t.trim())) return; const got = M.rows(t).slice(0, 200); if (!got.length) return; e.preventDefault();
      const i = [...$('items').children].indexOf(e.target.closest('li')); items.splice(i, items.slice(i).some(full) && got.length < 2 ? 1 : got.length, ...got); draw(); go();
    });
    $('add').addEventListener('click', () => { if (items.length >= 200) return; items.push(blank()); draw(); go(); put(items.length - 1, 'name'); });
    $('wipe').addEventListener('click', () => { items = [blank()]; draw(); go(); put(0, 'name'); });
    const mall = () => { const g = $('size').value; $('way-box').hidden = !g; if (g) $('f').value = M.naver($('way').value, $('size').value); go(); }; ['way', 'size'].forEach(k => $(k).addEventListener('input', mall));
    const got = {}, script = src => got[src] ||= new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { delete got[src]; e.remove(); no(Error(src)); }; document.head.append(e); });
    $('excel').addEventListener('click', async () => {
      const b = $('excel'), o = book, say = t => { $('made').textContent = t; }; if (!o) return; b.disabled = true; say('만드는 중');
      try { for (const f of ['/papers.js', '/xlsx.js', '/margin-xlsx.js']) await script(f); Papers.inside.save(new Blob(Papers.zip(MarginBook.files(o)), { type: Book.TYPE }), '상품별 마진표.xlsx'); say("'상품별 마진표.xlsx' 파일을 저장했어요. 노란 칸을 고치면 다시 계산돼요."); }
      catch (e) { console.error(e); say('만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'); } b.disabled = false;
    });
  }
  return { start, run };
})();
