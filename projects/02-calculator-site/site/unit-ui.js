// 단위 변환기 화면. 셈은 unit.js. 답의 모든 줄이 넣는 칸이라 아무 줄이나 고치면 나머지가 바뀐다
const UnitUI = (() => {
  const $ = id => document.getElementById(id), U = Unit.U, SHOW = 7;
  const FIRST = { area: [25, 'py'], length: [55, 'inch'], weight: [10, 'lb'], volume: [1, 'gal'], temp: [100, 'f'], speed: [60, 'mph'], data: [512, 'gb'], press: [35, 'psi'], fuel: [30, 'mpg'], time: [36, 'h'], energy: [2000, 'kcal'], power: [150, 'ps'] };
  const trim = (v, n) => Unit.show(v, n), cell = v => { const t = trim(v, 6); if (t.length < 14) return t; const [m, e] = v.toExponential(4).split('e'); return `${Number(m)}e${Number(e)}`; }, sign = id => U[id].sign, glue = id => /^[가-힣°]/.test(sign(id)) || id === 'm2' ? '' : ' ', say = (v, id, n) => trim(v, n) + glue(id) + sign(id);

  function app(ICON) {
    let S = { v: 25, u: 'py', to: null, size: null, sum: null }, open = false, rooms = [['320', '450']], drawn = null;
    const group = () => U[S.u].group;
    // 5.58ft처럼 읽기 어려운 답은 5피트 7인치로도 보인다
    const also = (v, u) => {
      const a = Math.abs(v); if (U[u].group === 'length' && !S.sum && u !== 'ft') { const inch = Unit.convert(a, u, 'inch'); if (inch >= 12 && inch < 1200) { let f = Math.floor(inch / 12), i = Math.round((inch - f * 12) * 10) / 10; if (i === 12) { f++; i = 0; } return `${f}피트 ${i}인치`; } }
      if (U[u].group === 'time') { const s = Math.round(Unit.convert(a, u, 's')); if (s >= 90 && s < 864e5) { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), r = s % 60; return [d && d + '일', h && h + '시간', m && m + '분', r && r + '초'].filter(Boolean).join(' '); } }
      return ''; };
    function rows() {
      const g = group(), ids = Object.keys(Unit.GROUPS[g].units); if (drawn !== g) { drawn = g; open = false; $('unit-rows').innerHTML = ids.map(id => `<li data-u="${id}"><label for="u-${id}">${U[id].name}</label><input id="u-${id}" type="text" inputmode="${Unit.GROUPS[g].signed ? 'text' : 'decimal'}" autocomplete="off" maxlength="26"><span aria-hidden="true">${sign(id)}</span></li>`).join(''); }
      const to = S.to || Unit.pair(S.u), more = document.querySelector('[data-more]'); let hid = 0;
      ids.forEach((id, i) => { const li = document.querySelector(`[data-u="${id}"]`), e = li.querySelector('input'); li.classList.toggle('is-from', id === S.u); li.hidden = !open && i >= SHOW && id !== S.u && id !== to; if (li.hidden) hid++; if (e !== document.activeElement) e.value = cell(Unit.convert(S.v, S.u, id)); });
      more.hidden = !hid && !open; more.textContent = open ? '단위 접기' : `단위 ${hid}개 더 보기`; more.setAttribute('aria-expanded', open);
    }
    function draw() {
      const to = S.to || Unit.pair(S.u), v = Unit.convert(S.v, S.u, to), from = S.size ? S.size : S.sum ? S.sum.map(([n, u]) => trim(n) + (u ? sign(u) : '')).join(' ') : say(S.v, S.u), small = also(S.v, S.u);
      const text = `${from} = ${say(v, to, 6)}`, long = trim(v, 6).length + sign(to).length > 11;
      $('unit-out').hidden = false; $('r').innerHTML = `<p class="result-label">${from}</p><p class="result-value unit-big${long ? ' is-long' : ''}">${trim(v, 6)}<small>${sign(to)}</small></p>${small ? `<p class="diff">${small}</p>` : ''}${S.size && to === 'py' ? `<p class="diff">${say(S.v, 'm2', 6)}</p>` : ''}<button type="button" class="ds-button ds-button--small ds-button--secondary" id="unit-copy">복사</button>`;
      copyBtn($('unit-copy'), text); $('peek').innerHTML = `${from} <strong>${trim(v, 6)}${glue(to)}${sign(to)}</strong>`;
      document.querySelectorAll('#unit-groups button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === group())); $('unit-rooms').hidden = group() !== 'area'; rows();
    }
    const lost = () => { $('peek').textContent = ''; $('unit-out').hidden = true; $('r').innerHTML = $('unit-q').value.trim() ? "<p>단위를 알아듣지 못했어요. '25평', '180cm', '3.5 lb to kg'처럼 써 보세요.</p>" : '<p>바꿀 값을 쓰거나 단위 종류를 골라 주세요.</p>'; };
    function ask(keep) {
      const r = Unit.read($('unit-q').value); if (!r) return lost();
      const unit = r.unit || S.u; S = { v: r.value, u: unit, to: r.target, sum: r.sum, size: r.size ? `${trim(r.size[0])}${sign(r.size[1])} × ${trim(r.size[2])}${sign(r.size[3])}` : null };
      if (r.size && !keep) { const [w, a, h, b] = r.size, l = ['cm', 'm', 'ft'].includes(a) ? a : 'cm'; $('unit-len').value = l; rooms = [[trim(Unit.convert(w, a, l)), trim(Unit.convert(h, b, l))]]; list(); }
      draw();
    }
    // 방 여러 개
    function list() { $('unit-list').innerHTML = rooms.map(([w, h], i) => `<li><label class="ds-field-label" for="w${i}">가로</label><label class="ds-field-label" for="h${i}">세로</label><input class="ds-input" id="w${i}" data-r="${i}" data-s="0" type="text" inputmode="decimal" autocomplete="off" maxlength="9" value="${w}"><span aria-hidden="true">×</span><input class="ds-input" id="h${i}" data-r="${i}" data-s="1" type="text" inputmode="decimal" autocomplete="off" maxlength="9" value="${h}"><button type="button" class="ds-button ds-button--ghost" data-del="${i}" aria-label="${i + 1}번째 방 빼기" title="빼기"${rooms.length < 2 ? ' hidden' : ''}>${ICON.close}</button></li>`).join(''); }
    function add() {
      const l = $('unit-len').value, ok = rooms.map(r => r.map(Unit.number)).filter(([w, h]) => w > 0 && h > 0); if (!ok.length) return; const m2 = ok.reduce((s, [w, h]) => s + Unit.convert(w, l, 'm') * Unit.convert(h, l, 'm'), 0);
      S = { v: m2, u: 'm2', to: 'py', sum: null, size: ok.length > 1 ? `방 ${ok.length}개` : `${trim(ok[0][0])}${sign(l)} × ${trim(ok[0][1])}${sign(l)}` }; $('unit-q').value = ok.length > 1 ? trim(m2) + '㎡' : `${trim(ok[0][0])} x ${trim(ok[0][1])}${sign(l)}`; draw();
    }
    document.querySelector('.unit-tool').addEventListener('input', e => {
      const t = e.target, li = t.closest('#unit-rows li');
      if (li) { const n = Unit.number(t.value); if (n === null) return; S = { v: n, u: li.dataset.u, to: S.to === li.dataset.u || li.dataset.u === S.u ? S.to && S.to !== li.dataset.u ? S.to : null : null, sum: null, size: null }; $('unit-q').value = say(n, S.u); draw(); }
      else if (t.dataset.r) { rooms[t.dataset.r][t.dataset.s] = t.value; add(); } else if (t.id === 'unit-len') add(); else if (t.id === 'unit-q') ask();
    });
    $('unit-rows').addEventListener('focusin', e => e.target.select?.()); $('unit-rows').addEventListener('focusout', () => setTimeout(rows));
    $('unit-groups').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; const [v, u] = FIRST[b.dataset.g]; S = { v, u, to: null, sum: null, size: null }; $('unit-q').value = say(v, u); draw(); });
    document.querySelectorAll('[data-try]').forEach(b => b.addEventListener('click', () => { $('unit-q').value = b.dataset.try; ask(); }));
    document.querySelector('[data-more]').addEventListener('click', () => { open = !open; rows(); });
    $('unit-add').addEventListener('click', () => { document.querySelector('#unit-rooms .opts').open = true; rooms.push(['', '']); list(); add(); $('w' + (rooms.length - 1)).focus(); });
    $('unit-list').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) { rooms.splice(b.dataset.del, 1); list(); add(); } });
    list(); ask(true); return () => {};
  }
  return { app };
})();
