(function (root) {
  // 근거: 식품표시광고법 시행규칙 별표 4 (2024-12-30 개정), 2026년 영양표시제도 주요 변경 사항 알림
  // stage 0: 이전부터 의무, 2: 2026-01-01 전면 의무, 3: 2022년 매출에 따라 2026/2028, x: 대상 아님
  const ITEMS = [
    ['떡·빵·과자', [['떡류', 2], ['빵류', 0], ['과자', 0], ['캔디류', 0], ['추잉껌', 'x']]],
    ['초콜릿·당류·잼', [['코코아가공품·초콜릿류', 0], ['잼류', 0], ['당류가공품', 2], ['설탕·당시럽·올리고당·포도당·과당·엿류', 3]]],
    ['소스·양념·장', [['소스·마요네즈·케첩·복합조미식품', 2], ['향신료조제품', 2], ['카레(커리)', 2], ['발효식초', 2], ['고춧가루·실고추·카레(커리)분', 3], ['된장·고추장·양조간장·혼합간장·춘장·혼합장', 0], ['청국장', 3], ['한식메주를 사용한 한식간장', 3], ['한식된장·한식메주', 'x'], ['천연향신료·소금(식염)·희석초산', 'x']]],
    ['김치·절임·조림', [['배추김치·김칫속', 2], ['배추김치가 아닌 김치', 'x'], ['절임류 (절임배추 제외)', 2], ['절임배추', 3], ['조림류', 2]]],
    ['두부·면·곡물·견과', [['두부류·묵류', 2], ['면류', 0], ['시리얼류', 0], ['밀가루류·전분류', 2], ['땅콩·견과류가공품', 2], ['과일·채소·곡류·두류·서류 가공품', 2], ['찐쌀·효소식품', 3]]],
    ['고기·달걀', [['햄류·소시지류', 0], ['베이컨류·건조저장육류', 2], ['양념육류(양념육, 분쇄가공육)', 2], ['식육추출가공품·식육함유가공품', 2], ['갈비가공품·식육간편조리세트', 3], ['알가공품류', 2], ['포장육·생고기·달걀', 'x']]],
    ['수산물', [['어묵·어육가공품류', 2], ['젓갈류', 2], ['건포류·조미김', 2], ['기타수산물가공품', 2], ['가공하지 않은 수산물', 'x']]],
    ['음료·차·커피', [['과일채소음료·탄산음료·두유·발효음료·기타음료', 0], ['액상커피', 0], ['액상차', 2], ['고형차', 3], ['침출차', 'x'], ['볶은커피·인스턴트커피', 'x'], ['주류', 'x']]],
    ['유제품·아이스크림', [['아이스크림류·빙과', 0], ['버터류', 3], ['농축유류·유크림류·유청류', 3], ['아이스크림믹스류', 3], ['우유·가공유·발효유·치즈', 0], ['산양유', 2], ['얼음류', 'x']]],
    ['즉석식품·꿀·기타', [['즉석섭취식품·즉석조리식품', 0], ['신선편의식품·간편조리세트(밀키트)', 3], ['벌꿀·로열젤리·화분가공식품', 3], ['생식류', 3], ['추출가공식품', 3], ['콩기름·참기름 등 식물성 식용유', 0], ['식물성크림', 2], ['효모식품·기타가공품', 3], ['가공하지 않은 농산물·임산물', 'x']]]
  ];
  const flat = ITEMS.flatMap(g => g[1]);
  function check({ item, maker, sales, small, material }) {
    const f = flat.find(i => i[0] === item);
    if (!f) return null;
    if (maker === 'instant') return { need: 'no', why: '즉석판매제조·가공업 영업자가 만들거나 덜어서 파는 식품은 영양표시 대상에서 빠져요.' };
    if (maker === 'meat') return { need: 'no', why: '식육즉석판매가공업 영업자가 만들거나 나누어 파는 식육가공품은 영양표시 대상에서 빠져요.' };
    if (material) return { need: 'no', why: '다른 식품의 원료로만 쓰이고 소비자에게 직접 가지 않는 식품은 빠져요.' };
    if (small) return { need: 'no', why: '포장의 주표시면이 30㎠ 이하인 식품은 빠져요.' };
    if (f[1] === 'x') return { need: 'no', why: '이 품목은 영양표시 대상이 아니에요.' };
    if (f[1] === 0) return { need: 'yes', since: '이미 의무', why: '이번 단계적 확대 전부터 대상이거나 앞 단계에서 이미 시행된 품목이에요.' };
    if (f[1] === 2) return { need: 'yes', since: '2026년 1월 1일', why: '2단계 61개 품목이에요. 매출이 작은 업체도 2026년 1월 1일 이후 만든 제품부터 표시해야 해요.' };
    if (sales === 'over') return { need: 'yes', since: '2026년 1월 1일', why: '3단계 품목이고, 2022년 업종별 매출액이 120억 원을 넘었어요.' };
    if (sales === 'under') return { need: 'later', since: '2028년 1월 1일', why: '3단계 품목이고, 2022년 업종별 매출액이 120억 원 이하예요.' };
    return { need: 'ask', why: '3단계 품목은 2022년 업종별 매출액으로 시작일이 갈려요. 2022년 이후에 시작했다면 관할 시·군·구 위생 부서에 확인하세요.' };
  }
  // 이름이 다르게 불리는 식품. 식품공전의 유형 이름으로 이어 준다
  const ALIAS = { 쿠키: '과자', 비스킷: '과자', 크래커: '과자', 스낵: '과자', 케이크: '빵류', 식빵: '빵류', 도넛: '빵류', 카스텔라: '빵류', 젤리: '캔디류', 사탕: '캔디류', 껌: '추잉껌', 꿀: '벌꿀', 라면: '면류', 국수: '면류', 파스타: '면류', 요거트: '발효유', 요구르트: '발효유', 도시락: '즉석섭취', 김밥: '즉석섭취', 샌드위치: '즉석섭취', 소주: '주류', 맥주: '주류', 와인: '주류', 막걸리: '주류', 육포: '건조저장육류', 원두: '볶은커피', 참치: '기타수산물', 계란: '달걀', 청: '당류가공품', 김: '조미김', 밀키트: '밀키트', 식초: '발효식초', 소금: '소금', 드레싱: '소스' };
  // 끝말로 잇는 이름. 식품공전 '과자류, 빵류 또는 떡류'의 정의에 이름이 나오거나 유형이 분명한 것만 넣는다(만두, 청, 마카롱, 떡볶이처럼 만드는 방법에 따라 갈리는 것은 넣지 않는다)
  const ENDS = [[/잼$/, '잼류'], [/(한과|약과|유과|웨이퍼)$/, '과자'], [/(양갱|캐러멜|카라멜)$/, '캔디류'], [/(피자|파이|핫도그|티라미[수스]|무스케이크|빵)$/, '빵류', /(초코파이|건빵)$/], [/(떡|인절미|송편|백설기)$/, '떡류', /(호|빈대)떡$/]];
  /** 식품 이름으로 품목 찾기. 여덟 개까지 */
  function find(q) {
    const s = q.replace(/\s/g, ''); if (!s) return []; const more = ALIAS[s] || ENDS.find(([re, , not]) => re.test(s) && !not?.test(s))?.[1] || Object.entries(ALIAS).find(([k]) => k.length > 1 && s.includes(k))?.[1], hit = w => w && flat.map(f => f[0]).filter(n => n.replace(/\s/g, '').includes(w));
    return [...new Set([...(more ? hit(more) : []), ...hit(s)])].slice(0, 8);
  }
  const stage = item => flat.find(i => i[0] === item)?.[1];

  // ---- 영양성분표. 근거: 식약처 「한눈에 보는 영양표시 가이드라인」(2024.12), 「식품등의 표시기준」 별지 1 ----
  const near = (n, k) => Math.round(n / k + 1e-9) * k, tenth = n => Math.round(n * 10 + 1e-9) / 10;
  const gram = n => n < .5 ? [0, '0g'] : n < 1 ? [n, '1g 미만'] : [near(n, 1), near(n, 1) + 'g'], fatty = n => { const v = n <= 5 ? tenth(n) : near(n, 1); return [v, v + 'g']; };
  const FACTS = [
    ['na', '나트륨', 2000, n => { const v = n < 5 ? 0 : near(n, n <= 120 ? 5 : 10); return [v, v.toLocaleString('ko-KR') + 'mg']; }], ['carb', '탄수화물', 324, gram], ['sugar', '당류', 100, gram, 1], ['fat', '지방', 54, n => n < .5 ? [0, '0g'] : fatty(n)],
    ['trans', '트랜스지방', 0, n => n < .2 ? [0, '0g'] : n < .5 ? [n, '0.5g 미만'] : fatty(n), 1], ['sat', '포화지방', 15, n => n < .5 ? [0, '0g'] : fatty(n), 1], ['chol', '콜레스테롤', 300, n => n < 2 ? [0, '0mg'] : n < 5 ? [n, '5mg 미만'] : [near(n, 5), near(n, 5) + 'mg']], ['prot', '단백질', 55, gram]
  ];
  /** v: 성적서 값 {na, carb, …}(없으면 null), from·to: 'total' 총 내용량당, '100' 100g당 */
  function facts({ v, total, from = '100', to = 'total', kcal = null }) {
    const base = x => x === '100' ? 100 : total, k = base(to) / base(from), warn = [], rows = FACTS.map(([id, name, day, show, sub]) => { if (v[id] == null) return { id, name, sub, value: null, text: '-', pct: '' }; const [value, text] = show(v[id] * k); return { id, name, sub, value, text, pct: day ? Math.round(value / day * 100 + 1e-9) + '%' : '' }; });
    const g = id => rows.find(r => r.id === id).value, sum = g('carb') * 4 + g('prot') * 4 + g('fat') * 9, real = kcal == null ? sum : kcal * k, cal = real < 5 ? 0 : near(real, 5);
    if (v.sugar > v.carb) warn.push('당류가 탄수화물보다 많아요. 당류는 탄수화물에 들어가는 값이에요.'); if ((v.trans || 0) + (v.sat || 0) > v.fat) warn.push('트랜스지방과 포화지방을 더한 값이 지방보다 많아요.');
    if ((v.carb || 0) + (v.prot || 0) + (v.fat || 0) > base(from) * 1.01) warn.push(`탄수화물, 단백질, 지방을 더하면 ${from === '100' ? '100g을' : '총 내용량을'} 넘어요. 값의 기준을 확인하세요.`);
    if (kcal != null && Math.abs(real - sum) > Math.max(20, sum * .2)) warn.push(`넣은 열량이 성분으로 계산한 ${near(sum, 5).toLocaleString('ko-KR')}kcal와 많이 달라요.`);
    if (to === '100' && total <= 100) warn.push('100g당은 총 내용량이 100g을 넘을 때만 쓸 수 있어요. 총 내용량당으로 바꿔 주세요.');
    const blank = rows.filter(r => r.value == null).map(r => r.name); if (blank.length) warn.push(`${blank.join(', ')}: 비워 둬서 ‘-’로 적었어요. 시험에서 나오지 않은 것만 비워 두세요.`);
    return { rows, kcal: cal, warn, total: total < 10 ? tenth(total) : near(total, 1) };
  }
  const api = { ITEMS, check, find, stage, FACTS, facts };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = ICON => {
    const $ = id => document.getElementById(id), L = root.Label, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }, FACE = '"Pretendard Variable", Pretendard, sans-serif', PT = 25.4 / 72, D = 23.622; // D: 600dpi에서 1mm의 점 수
    $('i').append(...ITEMS.map(([name, list]) => { const g = document.createElement('optgroup'); g.label = name; g.append(...list.map(x => new Option(x[0]))); return g; }));
    { const none = new Option('골라 주세요', ''); none.hidden = none.disabled = true; $('i').prepend(none); $('i').value = ITEMS[0][1][0][0]; }
    const wide = () => Number($('w').value), unit = () => $('unit').value; let said = '', turn = 0;
    function answer() {
      const list = find($('q').value); $('hits').replaceChildren(...list.map(n => { const b = el('button', 'ds-button ds-button--small ds-button--secondary', n); b.type = 'button'; b.setAttribute('aria-pressed', $('i').value === n); b.addEventListener('click', () => { $('i').value = n; run(); }); return b; }));
      const q = $('q').value.trim(), lost = !!q && !list.length, item = $('i').value; $('no-hit').hidden = !lost; $('cp').hidden = lost || !item;
      if (lost || !item) { $('s-box').hidden = $('since').hidden = $('go').hidden = true; $('v').className = 'verdict is-ask'; $('v').innerHTML = ICON.ask; $('v').append('식품 종류를 골라 주세요'); $('for').textContent = q; $('y').textContent = lost ? '이름으로는 찾지 못했어요. \'식품 종류\'에서 포장이나 품목제조보고서에 적힌 식품유형과 같은 것을 고르면 결과가 나와요.' : ''; $('peek').textContent = said = ''; return; }
      const out = $('sm').checked || $('mt').checked || $('m').value !== 'maker'; $('s-box').hidden = stage(item) !== 3 || out;
      const x = check({ item, maker: $('m').value, sales: $('s').value, small: $('sm').checked, material: $('mt').checked }), t = { yes: '영양표시 의무 대상이에요', later: '2028년부터 의무 대상이에요', no: '영양표시 대상이 아니에요', ask: '시작일을 확인해야 해요' }[x.need];
      $('v').className = 'verdict is-' + x.need; $('v').innerHTML = ICON[x.need]; $('v').append(t); $('for').textContent = item; $('y').textContent = x.why; $('since').hidden = !x.since; $('since').querySelector('dd').textContent = x.since || ''; $('go').hidden = x.need === 'no'; $('peek').textContent = t; said = `${item}: ${t}${x.since ? ` (시작일 ${x.since})` : ''}\n${x.why}`;
    }
    const num = id => { const s = $(id).value.replace(/,/g, '').trim(), n = Number(s); return s === '' || !(n >= 0) ? null : n; };
    const SAMPLE = { v: { na: 510, carb: 62, sugar: 24, fat: 15, trans: 0, sat: 7, chol: 12, prot: 8 }, total: 100 };
    /** 가이드라인의 기본 도안. 글자는 모두 10포인트 이상 */
    function draw(o, to, u) {
      const c = $('cv'), x = c.getContext('2d'), W = Math.round(wide() * D), px = 10 * PT * D, pad = px * .7, F = (w, k = 1) => { x.font = `${w} ${px * k}px ${FACE}`; }, row = px * 1.62, line = Math.round(D * .12), won = n => n.toLocaleString('ko-KR'), head = px * 3.3, per = to === '100' ? `100${u}당` : '총 내용량당';
      const lead = '1일 영양성분 기준치에 대한 비율(%)', foot = lead + '은 2,000kcal 기준이므로 개인의 필요 열량에 따라 다를 수 있습니다.'; F(700); const boldW = x.measureText(lead).width; F(500);
      const footL = []; { let l = ''; for (const ch of foot) { if (x.measureText(l + ch).width * 1.03 > W - pad * 2) { const cut = l.lastIndexOf(' '); footL.push(l.slice(0, cut)); l = l.slice(cut + 1); } l += ch; } footL.push(l); }
      F(500); const r2 = ['1일 영양성분', '기준치에 대한 비율'], H = Math.ceil(head + px * 3 + o.rows.length * row + footL.length * px * 1.4 + pad * 1.4); c.width = W; c.height = H;
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#111111'; x.fillRect(0, 0, W, head); x.fillStyle = '#ffffff'; x.textBaseline = 'middle';
      F(800, 1.55); x.fillText('영양정보', pad, head / 2); x.textAlign = 'right'; F(500); x.fillText(`총 내용량 ${won(o.total)}${u}`, W - pad, head * .31); F(700, to === '100' ? 1 : 1.2); x.fillText(`${to === '100' ? `100${u}당 ` : ''}${won(o.kcal)}kcal`, W - pad, head * .7);
      let y = head; x.fillStyle = '#111111'; x.textAlign = 'left'; F(700); x.fillText(per, pad, y + px * 1.5); x.textAlign = 'right'; F(500); r2.forEach((t, i) => x.fillText(t, W - pad, y + px * (.88 + i * 1.24))); y += px * 3; x.fillRect(pad, y - line * 1.5, W - pad * 2, line * 3);
      o.rows.forEach((r, i) => { const Y = y + row * (i + .5), X = pad + (r.sub ? px * .9 : 0); x.textAlign = 'left'; F(r.sub ? 500 : 700); x.fillText(r.name, X, Y); const w = x.measureText(r.name + ' ').width; F(500); x.fillText(r.text, X + w, Y); x.textAlign = 'right'; F(700); x.fillText(r.pct, W - pad, Y); if (i < o.rows.length - 1) x.fillRect(X, y + row * (i + 1) - line / 2, W - pad - X, line); });
      y += o.rows.length * row; x.fillRect(pad, y - line * 1.5, W - pad * 2, line * 3); x.textAlign = 'left'; let used = 0; footL.forEach((t, i) => { let X = pad; const Y = y + pad * .7 + px * 1.4 * (i + .5), bold = t.slice(0, Math.max(0, lead.length - used)), rest = t.slice(bold.length); if (bold) { F(700); x.fillText(bold, X, Y); X += x.measureText(bold).width; } F(500); x.fillText(rest, X, Y); used += t.length + 1; });
      x.strokeStyle = '#111111'; x.lineWidth = line * 3; x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, W - x.lineWidth, H - x.lineWidth); c.style.width = wide() * 5 + 'px';
      c.setAttribute('aria-label', `영양정보 총 내용량 ${o.total}${u}, ${per} ${o.kcal}kcal, ` + o.rows.map(r => `${r.name} ${r.text} ${r.pct}`).join(', '));
    }
    async function label() {
      const id = ++turn, v = Object.fromEntries(FACTS.map(f => [f[0], num('n-' + f[0])])), total = num('total'), u = unit(), ready = total > 0 && v.carb != null && v.prot != null && v.fat != null, to = $('to').value, o = ready ? facts({ v, total, from: $('from').value, to, kcal: num('n-kcal') }) : facts({ v: SAMPLE.v, total: SAMPLE.total });
      try { await document.fonts.load(`700 20px ${FACE}`, '영양정보'); } catch (e) {} if (id !== turn) return; draw(o, ready ? to : 'total', u); $('cv').classList.toggle('is-sample', !ready); $('need').hidden = ready; $('acts').hidden = !ready;
      $('nf-warn').hidden = !ready || !o.warn.length; $('nf-warn').replaceChildren(...(ready ? o.warn : []).map(t => el('li', '', u === 'mL' ? t.replace(/100g/g, '100mL') : t)));
    }
    function run() { const make = $('mode').value === 'label'; document.querySelectorAll('[data-mode]').forEach(e => { e.hidden = e.dataset.mode !== $('mode').value; }); document.querySelectorAll('.nf-g').forEach(e => { e.textContent = unit(); }); document.querySelectorAll('[data-seg=from] [data-v="100"],[data-seg=to] [data-v="100"]').forEach(e => { e.textContent = `100${unit()}당`; }); $('peek').textContent = ''; if (make) label(); else answer(); }
    $('q').addEventListener('input', () => { const n = find($('q').value)[0]; if (n) $('i').value = n; else if ($('q').value.trim()) $('i').value = ''; });
    $('i').addEventListener('change', () => { $('q').value = ''; });
    document.querySelector('form').addEventListener('input', run);
    $('go').addEventListener('click', () => { document.querySelector('[data-seg=mode] [data-v=label]').click(); $('total').focus(); });
    $('cp').addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(said); } catch (e) { ok = false; } L.say($('cp'), ok ? '복사했어요' : '복사 안 됨'); });
    const act = (id, go) => $(id).addEventListener('click', async () => { $('status').textContent = ''; try { await go($(id)); } catch (e) { console.error(e); $('status').textContent = '만들지 못했어요. 다시 눌러 주세요.'; } }), png = () => L.png($('cv'), wide());
    act('keep', async () => L.save(await png(), '영양성분표.png')); act('pic', async b => L.say(b, await L.copy(png) ? '복사했어요' : '복사 안 됨')); act('print', async () => { const g = await L.print([$('cv')], wide(), wide() * $('cv').height / $('cv').width); if (g.shrunk) $('status').textContent = '종이에 맞게 줄였어요.'; });
    addEventListener('pageshow', run); run();
  };
  root.Nutrition = api;
})(globalThis);
