// 4대보험 계산기 화면. 셈과 엑셀은 insurance.js. $, won, row, rows, main, warn, bad, num, tidy는 build.js의 공통 스크립트에 있다
const InsuranceUI = (() => {
  const I = Insurance, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, n0 = v => v.toLocaleString('ko-KR'), pct = v => (v / 100).toLocaleString('ko-KR', { maximumFractionDigits: 4 }) + '%';
  const read = v => { const t = String(v ?? '').replace(/\D/g, ''); return t ? Math.min(1e9, Number(t)) : null; }, blank = () => ({ name: '', month: null, free: null, kind: 0 });
  let items = [{ name: '김하나', month: 3000000, free: 200000, kind: 0 }, { name: '이두리', month: 2500000, free: 200000, kind: 0 }, { name: '박세찬 (주말 알바)', month: 520000, free: null, kind: 4 }], book = null, icons = {}, open = false;
  const common = () => { const own = $('risk').value === 'own', name = own ? null : $('risk').value, rate = own ? Number($('risk-own').value) : 0; if (own && ($('risk-own').value === '' || !(rate >= 0 && rate <= 40))) return null; return { year: Number($('year').value), size: Number($('size').value), job: Number($('year').value) >= 2027 ? Number($('job').value) : 9, riskName: name, risk: own ? Math.round(rate * 100) : I.RISKS.find(x => x[0] === name)[1] + I.RIDE }; };

  function draw() {
    const box = $('items'); box.textContent = '';
    items.forEach((x, i) => {
      const li = el('li'), top = el('div', 'pay-name'), name = el('input', 'ds-input'), del = el('button', 'ds-button ds-button--ghost'); name.value = x.name; name.placeholder = '이름'; name.maxLength = 40; name.autocomplete = 'off'; name.dataset.k = 'name'; name.setAttribute('aria-label', `${i + 1}번째 직원 이름`);
      del.type = 'button'; del.innerHTML = icons.close; del.dataset.del = i; del.setAttribute('aria-label', `${x.name || i + 1 + '번째 직원'} 지우기`); top.append(name, del); li.append(top);
      [['month', '월급'], ['free', '비과세']].forEach(([k, t]) => { const l = el('label', '', t), e = el('input', 'ds-input'); e.type = 'text'; e.inputMode = 'numeric'; e.autocomplete = 'off'; e.dataset.k = k; e.dataset.money = ''; e.dataset.min = 0; e.dataset.max = 1e9; e.placeholder = '0'; e.value = x[k] === null ? '' : n0(x[k]); l.append(e); li.append(l); });
      const l = el('label', 'ins-kind', '나이·근무 시간'), wrap = el('span', 'ds-select-wrap'), pick = el('select', 'ds-input ds-select'); pick.dataset.k = 'kind'; I.KINDS.forEach(([t], k) => pick.append(new Option(t, k, false, k === x.kind))); wrap.append(pick); wrap.insertAdjacentHTML('beforeend', icons.down); l.append(wrap); li.append(l); box.append(li);
    });
  }
  const table = (head, list, sum) => { const box = el('div', 'pay-box ins-box'), t = el('table', 'pay-list ins-list'), h = t.createTHead().insertRow(), b = t.createTBody(); head.forEach(x => { const th = el('th', '', x); th.scope = 'col'; h.append(th); }); list.forEach((r, i) => { const tr = b.insertRow(); if (sum && i === list.length - 1) tr.className = 'is-sum'; r.forEach((v, k) => { const c = el(k ? 'td' : 'th'); if (!k) { c.scope = 'row'; if (Array.isArray(v)) { c.append(v[0], el('small', '', v[1])); } else c.textContent = v; } else c.textContent = v; tr.append(c); }); }); box.append(t); return box; };
  const two = (a, b) => { const size = Math.max(a, b) >= 1e8 ? ' is-huge' : Math.max(a, b) >= 1e6 ? ' is-long' : ''; return `<div class="ins-two${size}"><div><p class="result-label">직원이 낼 돈</p><p class="ins-big">${won(a)}</p></div><div><p class="result-label">회사가 낼 돈</p><p class="ins-big">${won(b)}</p></div></div>`; };
  const stop = t => { $('more').hidden = true; $('peek').textContent = ''; bad(t); };

  function run() {
    const many = $('md').value === 'many'; document.querySelectorAll('[data-md]').forEach(e => { e.hidden = e.dataset.md !== $('md').value; }); $('own-box').hidden = $('risk').value !== 'own'; $('job-box').hidden = Number($('year').value) < 2027; $('long-box').hidden = $('hours').value === 'full'; $('made').textContent = ''; book = null;
    const c = common(); if (!c) return stop('산재보험 요율을 0~40% 사이로 넣어 주세요.');
    $('more').hidden = false; if (many) return runMany(c);
    const month = num('month'), free = num('free'); if (month === null) return stop('한 달 월급을 넣어 주세요.'); if (free === null) return stop('비과세 금액을 0원 이상으로 넣어 주세요.');
    const o = { ...c, month, free, age: $('age').value, hours: $('hours').value === 'full' ? 'full' : $('long').value }, r = I.count(o), old = c.year >= 2027 ? I.count({ ...o, year: 2026, job: 9 }) : null; book = { ...c, items: [{ name: '', ...o }] };
    $('peek').innerHTML = `<span>직원 ${n0(r.mine)}</span><strong>회사 ${n0(r.theirs)}</strong>`;
    const line = (k, name, rate, a, b) => [[name, rate], a ? n0(a) : r.has[k] ? '0' : '없음', b ? n0(b) : r.has[k] ? '0' : '없음'], up = old && r.mine - old.mine, up2 = old && r.theirs - old.theirs;
    $('r').innerHTML = two(r.mine, r.theirs) + (up || up2 ? `<p class="diff">2026년보다 ${up === up2 ? `직원과 회사 모두 ${won(Math.abs(up))}` : `직원은 ${won(Math.abs(up))}, 회사는 ${won(Math.abs(up2))}`} ${up < 0 ? '덜' : '더'} 내요</p>` : '');
    $('r').append(table([`${c.year}년, 한 달`, '직원', '회사'], [line('pension', '국민연금', pct(r.rate.pension), r.pension, r.pension), line('health', '건강보험', pct(r.rate.health), r.health, r.health), line('health', '장기요양보험', `건강보험료의 ${pct(r.rate.care)}`, r.care, r.care), line('job', '고용보험', pct(r.rate.job), r.job, r.job), [['고용안정·직업능력', pct(r.rate.skill)], '', r.has.skill ? n0(r.skill) : '없음'], [['산재보험', pct(r.rate.risk)], '', n0(r.risk)]]));
    $('r').insertAdjacentHTML('beforeend', (c.year > I.RISK_YEAR && c.riskName ? `<p class="hint">산재보험은 ${I.RISK_YEAR}년 요율이에요. ${c.year}년 요율은 아직 고시되지 않았어요.</p>` : '') + `<div class="money-net"><span>직원이 받는 돈<small>소득세 떼기 전</small></span><strong>${won(r.get)}</strong></div><div class="money-net ins-cost"><span>회사가 쓰는 돈<small>월급과 회사 몫</small></span><strong>${won(r.cost)}</strong></div>`
      + why(o, r) + (free >= month ? warn('비과세 금액이 월급보다 많아요. 금액을 확인하세요.') : '')
      + `<details class="faq"${open ? ' open' : ''}><summary>퇴직금까지 넣어 보기${icons.fold}</summary>${r.save ? rows(row('퇴직금으로 모을 돈', won(r.save)) + row('한 달에 모두', won(r.cost + r.save)) + row('1년이면', won((r.cost + r.save) * 12))) + '<p class="hint">1년 넘게 일하면 한 해에 한 달 치 월급쯤이 퇴직금이라, 월급의 12분의 1을 더했어요.</p>' : '<p class="hint">일주일에 평균 15시간 미만으로 일하면 법으로 정한 퇴직금이 없어요.</p>'}</details>`);
  }
  // 빠진 보험이 있으면 까닭을 한 줄씩
  function why(o, r) {
    const l = []; if (o.age === 'sixty' && o.hours === 'full') l.push('국민연금은 60세가 되면 회사에서 더 내지 않아요.');
    if (o.age === 'late') l.push('65세가 넘어 새로 입사하면 고용보험 가운데 실업급여 몫은 없고, 회사만 고용안정·직업능력 몫을 내요.' + (o.hours === 'full' ? ' 국민연금도 60세부터 없어요.' : '')); if (o.age === 'stay' && o.hours === 'full') l.push('국민연금은 60세부터 없어요. 고용보험은 65세 전부터 이어서 다니면 그대로 내요.');
    if (o.hours !== 'full') l.push(r.has.pension ? '한 달 60시간 미만이면 건강보험은 없어요. 국민연금은 월급이 220만 원 이상이라 내야 해요.' : '한 달 60시간 미만으로 일하면 국민연금과 건강보험은 없어요.');
    if (o.hours === 'long') l.push('3개월 넘게 이어서 일하면 고용보험은 내요.'); if (o.hours === 'short' && !r.soon) l.push('3개월이 안 되면 고용보험도 없고 산재보험만 내요.');
    return (l.length ? `<p class="why">${l.join(' ')}</p>` : '') + (r.soon ? warn(`2027년부터 고용보험은 일한 시간이 아니라 월급으로 정해요. 기준은 월 80만 원으로 입법예고됐지만 2026년 12월 29일까지 확정되지 않았어요. 확정되면 직원 ${won(r.soon.mine)}, 회사 ${won(r.soon.theirs)}이 더해져요.`) : '');
  }
  function runMany(c) {
    const list = items.filter(x => x.month), got = list.map(x => { const [, age, hours] = I.KINDS[x.kind]; return I.count({ ...c, month: x.month, free: x.free || 0, age, hours }); }); if (!list.length) return stop('직원의 월급을 넣으면 회사가 낼 돈이 여기에 나와요.');
    const t = I.total(got); book = { ...c, items: list.map(x => ({ name: x.name, month: x.month, free: x.free || 0, age: I.KINDS[x.kind][1], hours: I.KINDS[x.kind][2] })) }; $('peek').innerHTML = `<span>직원 ${n0(t.mine)}</span><strong>회사 ${n0(t.theirs)}</strong>`;
    $('r').innerHTML = two(t.mine, t.theirs) + `<p class="diff">직원 ${list.length}명, ${c.year}년 한 달</p>`; $('r').append(table(['한 달', '직원', '회사'], got.map((r, i) => [[list[i].name || `직원 ${i + 1}`, `회사가 쓰는 돈 ${n0(r.cost)}`], n0(r.mine), n0(r.theirs)])));
    $('r').insertAdjacentHTML('beforeend', (c.year > I.RISK_YEAR && c.riskName ? `<p class="hint">산재보험은 ${I.RISK_YEAR}년 요율이에요. ${c.year}년 요율은 아직 고시되지 않았어요.</p>` : '') + `<div class="money-net"><span>공단에 낼 돈<small>직원 몫과 회사 몫</small></span><strong>${won(t.all)}</strong></div><div class="money-net ins-cost"><span>회사가 쓰는 돈<small>월급과 회사 몫</small></span><strong>${won(t.cost)}</strong></div>` + (got.some(r => r.soon) ? warn('2027년부터 고용보험은 월급으로 정해요. 기준(월 80만 원 입법예고)이 확정되면 3개월 안 된 단시간 직원도 고용보험료가 더해질 수 있어요.') : ''));
  }

  function start(given) {
    icons = given; draw(); const go = () => { tidy(); run(); }, put = i => $('items').children[i]?.querySelector('[data-k=name]')?.focus();
    $('items').addEventListener('input', e => { const li = e.target.closest('li'), k = e.target.dataset.k; if (li && k) items[[...li.parentNode.children].indexOf(li)][k] = k === 'name' ? e.target.value : k === 'kind' ? Number(e.target.value) : read(e.target.value); });
    $('items').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; items.splice(Number(b.dataset.del), 1); if (!items.length) items.push(blank()); draw(); go(); });
    $('items').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const l = [...$('items').querySelectorAll('input,select')], n = l[l.indexOf(e.target) + 1]; if (n) n.focus(); else $('add').click(); });
    // 엑셀에서 여러 칸을 복사해 붙이면 그 줄부터 채운다
    $('items').addEventListener('paste', e => { const t = e.clipboardData?.getData('text') || ''; if (!/[\t\n]/.test(t.trim())) return; const got = I.rows(t).slice(0, 300); if (!got.length) return; e.preventDefault(); const i = [...$('items').children].indexOf(e.target.closest('li')); items.splice(i, items.slice(i).some(x => x.month) && got.length < 2 ? 1 : got.length, ...got); draw(); go(); });
    $('add').addEventListener('click', () => { if (items.length >= 300) return; items.push(blank()); draw(); go(); put(items.length - 1); }); $('wipe').addEventListener('click', () => { items = [blank()]; draw(); go(); put(0); });
    $('r').addEventListener('toggle', e => { open = e.target.open; }, true);
    MoneyBook.button($('excel'), $('made'), '4대보험료 계산', () => book && I.sheets(book, MoneyBook), '월급이나 요율을 고치면 다시 계산돼요.');
  }
  return { start, run };
})();
