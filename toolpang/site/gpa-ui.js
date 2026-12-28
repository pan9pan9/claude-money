// 학점 계산기 화면. 셈은 gpa.js
const GpaUI = (() => {
  const $ = id => document.getElementById(id), safe = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), KEEP = 'gpa';
  const blank = () => ({ n: '', c: '3', g: '', m: false, r: false }), fresh = name => ({ name, sum: false, gpa: '', credit: '', mgpa: '', mcredit: '', rows: Array.from({ length: 6 }, blank) });
  const row = (n, c, g, m) => ({ n, c, g, m: !!m, r: false });
  // 처음 온 사람에게 보이는 예시
  const demo = () => ({ demo: true, scale: '4.5', custom: {}, how: 'near', skipF: false, now: 2, pct: {}, goal: '4.0', rest: '72', terms: [
    { ...fresh('1학년 1학기'), rows: [row('글쓰기', '2', 'A0'), row('미적분학', '3', 'C+'), row('경제학원론', '3', 'B+', 1), row('영어회화', '2', 'A0'), row('컴퓨터의 이해', '3', 'B+'), row('채플', '1', 'P')] },
    { ...fresh('1학년 2학기'), rows: [row('경영학원론', '3', 'A0', 1), row('통계학', '3', 'B+', 1), row('심리학 개론', '3', 'A0'), row('세계사', '3', 'B0'), row('체육', '1', 'A+')] },
    { ...fresh('2학년 1학기'), rows: [row('회계원리', '3', 'A+', 1), row('마케팅', '3', 'A0', 1), row('조직행동론', '3', 'A0', 1), row('데이터 분석', '3', 'B+'), row('현대미술', '2', 'A+'), row('봉사활동', '1', 'P')] }] });
  const CREDITS = ['1', '2', '3', '4', '5', '6', '0.5', '1.5', '2.5', '3.5', '4.5', '7', '8', '9', '10', '12', '15', '18'];

  function app(ICON) {
    let S = demo(), found = null;
    try { const o = JSON.parse(localStorage.getItem(KEEP)); if (o && Array.isArray(o.terms) && o.terms.length && Gpa.SCALES[o.scale]) S = { ...demo(), demo: false, ...o, now: Math.min(o.now || 0, o.terms.length - 1) }; } catch (e) {}
    const save = () => { try { if (!S.demo) localStorage.setItem(KEEP, JSON.stringify(S)); } catch (e) {} };
    const T = () => S.terms[S.now], form = document.querySelector('.gpa'), top = () => (Gpa.SCALES[S.scale].max / 100).toFixed(1);
    const own = () => { S.demo = false; };

    const options = g => { const t = Gpa.points(S.scale, S.custom), l = [...Object.keys(t), ...Gpa.PASS]; return `<option value="">성적</option>${l.map(x => `<option${x === g ? ' selected' : ''}>${x}</option>`).join('')}${g && !l.includes(g) ? `<option selected>${g}</option>` : ''}`; };
    function drawRows() {
      const t = T(); $('gpa-name').value = t.name; $('gpa-each').hidden = t.sum; $('gpa-sum').hidden = !t.sum; form.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.mode === 'sum') === t.sum));
      form.querySelectorAll('[data-sum]').forEach(e => { e.value = t[e.dataset.sum] || ''; });
      $('gpa-rows').innerHTML = t.rows.map((r, i) => `<li data-i="${i}"><input class="ds-input" data-k="n" maxlength="60" autocomplete="off" placeholder="과목 이름" aria-label="${i + 1}번째 과목 이름" value="${safe(r.n)}"><select class="ds-input" data-k="c" aria-label="${i + 1}번째 과목 학점">${(CREDITS.includes(r.c) ? CREDITS : [r.c, ...CREDITS]).map(c => `<option value="${c}"${c === r.c ? ' selected' : ''}>${c}</option>`).join('')}</select><select class="ds-input" data-k="g" aria-label="${i + 1}번째 과목 성적">${options(r.g)}</select><button type="button" data-k="m" aria-pressed="${r.m}">전공</button><button type="button" data-k="r" aria-pressed="${r.r}">재수강</button><button type="button" class="gpa-x" data-k="x" aria-label="${i + 1}번째 과목 지우기" title="지우기">${ICON.close}</button></li>`).join('');
      $('gpa-del').hidden = S.terms.length < 2;
    }
    function drawAll() {
      $('scale').value = S.scale; $('how').value = S.how; $('skipf').checked = S.skipF; $('goal').value = S.goal; $('rest').value = S.rest; ['sum-gpa', 'sum-mgpa', 'goal'].forEach(i => { $('u-' + i).textContent = '/ ' + top(); });
      const t = Gpa.points(S.scale, S.custom); $('gpa-points').innerHTML = Gpa.GRADES.map(g => `<label><span>${g}</span><input class="ds-input" data-g="${g}" inputmode="decimal" maxlength="4" autocomplete="off" placeholder="없음" value="${t[g] === undefined ? '' : t[g] / 100}"></label>`).join('');
      const l = Object.entries(Gpa.PERCENT).filter(([, p]) => p.on.includes(S.scale)), how = S.pct[S.scale] && l.some(x => x[0] === S.pct[S.scale]) ? S.pct[S.scale] : (l[1] || l[0])[0]; $('pct').innerHTML = l.map(([k, p]) => `<option value="${k}"${k === how ? ' selected' : ''}>${p.name}</option>`).join('');
      drawRows(); if (typeof tidy === 'function') tidy();
    }

    // 학기별 흐름. 학기가 둘 이상일 때만 그린다
    function trend(terms) {
      const box = $('gpa-trend'), l = terms.map((t, i) => ({ ...t, i })).filter(t => t.gpa !== null); box.hidden = l.length < 2; if (box.hidden) { box.innerHTML = ''; return; }
      const W = box.clientWidth || 320, H = 156, up = 32, down = 28, side = 24, max = Gpa.SCALES[S.scale].max, low = Math.max(0, Math.floor((Math.min(...l.map(t => t.gpa)) - 20) / 50) * 50), x = i => side + (W - side * 2) * i / (l.length - 1), y = v => up + (H - up - down) * (max - v) / Math.max(50, max - low), every = Math.ceil(l.length * 44 / W);
      box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="학기별 평점: ${l.map(t => `${safe(t.name || '학기')} ${Gpa.say(t.gpa)}`).join(', ')}"><path class="gpa-base" d="M0 ${H - down + 8}H${W}"/><path class="gpa-line" d="M${l.map((t, i) => `${x(i).toFixed(1)} ${y(t.gpa).toFixed(1)}`).join('L')}"/>${l.map((t, i) => { const say = i === l.length - 1 || (l.length - 1 - i) % every === 0; return `<g${t.i === S.now ? ' class="is-now"' : ''}><circle cx="${x(i).toFixed(1)}" cy="${y(t.gpa).toFixed(1)}" r="5"><title>${safe(t.name)} ${Gpa.say(t.gpa)}</title></circle>${say ? `<text class="gpa-v" x="${x(i).toFixed(1)}" y="${(y(t.gpa) - 13).toFixed(1)}">${Gpa.say(t.gpa)}</text><text class="gpa-t" x="${x(i).toFixed(1)}" y="${H - 3}">${safe(Gpa.short(t.name).slice(0, 5))}</text>` : ''}</g>`; }).join('')}</svg>`;
    }

    function run() {
      const a = Gpa.compute(S), now = a.terms[S.now], max = top(), F = v => v / 10; save();
      $('gpa-demo').hidden = !S.demo; $('gpa-clear').hidden = S.demo;
      $('gpa-terms').innerHTML = S.terms.map((t, i) => `<button type="button" data-t="${i}" aria-pressed="${i === S.now}" title="${safe(t.name)}">${safe(Gpa.short(t.name).slice(0, 10))}${a.terms[i].gpa === null ? '' : `<b>${Gpa.say(a.terms[i].gpa)}</b>`}</button>`).join('');
      form.querySelectorAll('#gpa-rows li').forEach((li, j) => li.classList.toggle('is-gone', a.gone.has(S.now + '.' + j)));
      const odd = a.unknown.map(g => warn(`${S.scale} 만점에는 ${g}가 없어서 뺐어요. '우리 학교 방식으로 바꾸기'에서 점수를 넣으면 계산해요.`)), miss = a.lost.map(x => warn(`'${safe(x.name)}'의 예전 성적을 찾지 못해 빼지 못했어요. ${x.sum ? "'평점만' 넣은 학기에서는 과목을 뺄 수 없어요." : '예전 학기에 같은 이름으로 넣어 주세요.'}`)), dup = a.twice.map(n => warn(`'${safe(n)}'이 두 번 있어요. 다시 들은 과목이면 '재수강'을 누르세요.`)), over = S.terms.some(t => t.sum && [t.gpa, t.mgpa].some(g => Gpa.p100(g) > Gpa.SCALES[S.scale].max)) ? [warn(`평점이 ${max}보다 커요. 만점을 확인해 주세요.`)] : [];
      const none = a.all.gpa === null; $('excel').hidden = $('gpa-pct').hidden = none; $('made').textContent = '';
      $('peek').innerHTML = none ? '' : `전체 평점 <strong>${Gpa.say(a.all.gpa)}</strong>`;
      $('r').innerHTML = none ? '<p>과목의 성적을 고르면 평점이 여기에 나와요.</p>' : `<p class="result-label">전체 평점</p><p class="result-value">${Gpa.say(a.all.gpa)}<small>/ ${max}</small></p>${rows((a.major.gpa === null ? '' : row2('전공 평점', Gpa.say(a.major.gpa), F(a.major.credit))) + (now.gpa === null || S.terms.length < 2 ? '' : row2(safe(now.name || '이번 학기'), Gpa.say(now.gpa), F(now.credit))) + rowOf('이수 학점', F(a.all.earned) + '학점'))}`;
      $('r').innerHTML += [...over, ...odd, ...miss, ...dup].slice(0, 4).join('');
      if (!none) { const how = $('pct').value, v = Gpa.percent(how, a.all.gpa, Gpa.SCALES[S.scale].max); $('pct-v').textContent = v === null ? '표에 없음' : (Number.isInteger(v) && how.startsWith('pusan') ? v : v.toFixed(1)) + '점'; }
      trend(a.terms); goal(a);
    }
    const rowOf = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`, row2 = (k, v, c) => rowOf(`${k} <span>${c}학점</span>`, v);
    function goal(a) {
      const box = $('need'), max = Gpa.SCALES[S.scale].max, t = Gpa.p100(S.goal), rest = Gpa.c10(S.rest), T100 = Gpa.say(t);
      if (!t || t > max) { box.innerHTML = `<p>목표 평점을 0보다 크고 ${top()}보다 크지 않게 넣어 주세요.</p>`; return; } if (!rest) { box.innerHTML = '<p>앞으로 들을 학점을 넣어 주세요. 졸업에 필요한 학점에서 이수 학점을 빼면 돼요.</p>'; return; }
      const n = Gpa.need(a.all, t, rest, a.table), list = rows(n.all.map(x => rowOf(`모두 ${x.grade}를 받으면`, Gpa.say(x.gpa))).join(''));
      box.innerHTML = (n.done ? `<p class="result-label">남은 학점과 상관없이</p><p class="verdict">벌써 ${T100}을 넘겼어요</p>` : !n.ok ? `<p class="result-label">남은 ${S.rest}학점을 모두 ${n.all[0].grade}로 받아도</p><p class="result-value">${Gpa.say(n.best)}</p><p class="diff">목표 ${T100}에는 못 미쳐요. 들을 학점을 늘리거나 재수강을 생각해 보세요.</p>`
        : `<p class="result-label">남은 ${S.rest}학점에서 평균</p><p class="result-value">${Gpa.say(n.avg)}</p><p class="diff">${n.mix ? `3학점 과목 ${rest / 30}개 중 <strong>${n.mix.map(([g, k]) => `${g} ${k}개`).join(', ')}</strong>${n.mix.length > 1 ? '면 돼요' : '예요'}` : `${T100}이 되려면 이만큼 받아야 해요`}</p>`) + list;
    }

    form.addEventListener('input', e => {
      const el = e.target, k = el.dataset.k, li = el.closest('#gpa-rows li');
      if (li && k) { own(); T().rows[li.dataset.i][k] = el.value; }
      else if (el.dataset.sum) { own(); T()[el.dataset.sum] = el.value.replace(',', '.'); }
      else if (el.dataset.g) { const v = el.value.trim(), std = Gpa.SCALES[S.scale].points[el.dataset.g], p = v === '' ? null : Gpa.p100(v.replace(',', '.')); if (p === (std ?? null)) delete S.custom[el.dataset.g]; else S.custom[el.dataset.g] = p; own(); drawRows(); }
      else if (el.id === 'gpa-name') { own(); T().name = el.value; }
      else if (el.id === 'scale') { S.scale = el.value; S.custom = {}; if (Gpa.p100(S.goal) > Gpa.SCALES[S.scale].max) S.goal = top(); drawAll(); }
      else if (el.id === 'how') S.how = el.value; else if (el.id === 'skipf') S.skipF = el.checked; else if (el.id === 'goal') S.goal = el.value.replace(',', '.'); else if (el.id === 'rest') S.rest = el.value; else if (el.id === 'pct') S.pct[S.scale] = el.value;
    });
    form.querySelectorAll('[data-for=rest]').forEach(b => b.addEventListener('click', () => { S.rest = b.dataset.value; }));
    const more = () => { T().rows.push(blank()); own(); drawRows(); run(); $('gpa-rows').lastElementChild.querySelector('input').focus(); };
    $('gpa-more').addEventListener('click', more);
    $('gpa-rows').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const li = b.closest('li'), i = Number(li.dataset.i), r = T().rows[i], k = b.dataset.k; own();
      if (k === 'x') { T().rows.splice(i, 1); if (!T().rows.length) T().rows.push(blank()); drawRows(); $('gpa-rows').children[Math.min(i, T().rows.length - 1)].querySelector('input').focus({ preventScroll: true }); } else { r[k] = !r[k]; b.setAttribute('aria-pressed', r[k]); } run();
    });
    // 이름 칸에서 엔터를 누르면 다음 과목으로, 끝이면 새 줄
    $('gpa-rows').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing || e.target.dataset.k !== 'n') return; e.preventDefault(); const next = e.target.closest('li').nextElementSibling; next ? next.querySelector('input').focus() : more(); });
    $('gpa-terms').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; S.now = Number(b.dataset.t); drawRows(); run(); $('gpa-terms').children[S.now].focus({ preventScroll: true }); });
    $('gpa-add').addEventListener('click', () => { own(); S.terms.push(fresh(Gpa.nextName(S.terms.at(-1).name, S.terms.length))); S.now = S.terms.length - 1; drawRows(); run(); });
    form.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { own(); T().sum = b.dataset.mode === 'sum'; drawRows(); run(); }));
    $('gpa-del').addEventListener('click', () => { const t = T(); if ((t.sum ? t.gpa : t.rows.some(r => r.g || r.n)) && !confirm(`'${t.name || '이 학기'}'의 성적을 지울까요?`)) return; own(); S.terms.splice(S.now, 1); S.now = Math.max(0, S.now - 1); drawRows(); run(); });
    const start = () => { S = { ...S, demo: false, now: 0, terms: [fresh('1학년 1학기')] }; drawAll(); run(); $('gpa-rows').querySelector('input').focus(); };
    $('gpa-new').addEventListener('click', start); $('gpa-clear').addEventListener('click', () => { if (confirm('넣은 성적을 모두 지울까요?')) start(); });

    // 붙여넣기: 찾은 학기를 넣는다. 학기 이름이 없으면 지금 학기의 빈 줄부터 채운다
    const look = () => { const t = $('gpa-text').value; found = t.trim() ? Gpa.parse(t) : null; const n = found ? found.terms.reduce((s, x) => s + x.rows.length, 0) : 0; $('gpa-put').disabled = !n; $('gpa-put').textContent = n ? `과목 ${n}개 넣기` : '넣기';
      $('gpa-say').textContent = !found ? '' : !n ? '과목을 찾지 못했어요. 과목 이름, 학점, 성적이 한 줄에 있어야 해요.' : `${found.terms.filter(x => x.name).length ? `학기 ${found.terms.length}개, ` : ''}과목 ${n}개를 찾았어요.${found.bad.length ? ` 못 알아본 줄: ${found.bad.slice(0, 3).join(' / ')}` : ''}`; };
    const open = text => { $('gpa-text').value = text || ''; look(); $('gpa-dialog').showModal(); };
    $('gpa-text').addEventListener('input', look); $('gpa-paste').addEventListener('click', () => open()); $('gpa-close').addEventListener('click', () => $('gpa-dialog').close());
    $('gpa-rows').addEventListener('paste', e => { const t = e.clipboardData.getData('text/plain'); if (/\n/.test(t.trim()) && Gpa.parse(t).terms.length) { e.preventDefault(); open(t); } });
    $('gpa-put').addEventListener('click', () => {
      if (S.demo) S.terms = []; own();
      for (const t of found.terms) {
        const same = S.terms.find(x => x.name === t.name && t.name) || (!t.name && S.terms[S.now] && !S.terms[S.now].sum && S.terms[S.now]) || S.terms.find(x => !x.sum && !x.rows.some(r => r.g || r.n.trim()));
        if (same) { same.sum = false; same.rows = [...same.rows.filter(r => r.g || r.n.trim()), ...t.rows]; if (t.name) same.name = t.name; S.now = S.terms.indexOf(same); } else S.now = S.terms.push({ ...fresh(t.name || Gpa.nextName(S.terms.at(-1)?.name, S.terms.length)), rows: t.rows }) - 1;
      }
      S.now = Math.min(S.now, S.terms.length - 1); $('gpa-dialog').close(); drawAll(); run();
    });

    const got = {}, load = src => got[src] ||= new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { delete got[src]; e.remove(); no(Error(src)); }; document.head.append(e); });
    $('excel').addEventListener('click', async () => { const b = $('excel'), say = t => { $('made').textContent = t; }; b.disabled = true; say('엑셀 파일 만드는 중');
      try { for (const f of ['/papers.js', '/xlsx.js', '/gpa-xlsx.js']) await load(f); Papers.inside.save(new Blob(Papers.zip(GpaBook.files(S)), { type: Book.TYPE }), '학점 계산.xlsx'); say("'학점 계산.xlsx'를 저장했어요. 노란 칸을 고치면 평점이 다시 계산돼요."); } catch (e) { console.error(e); say('만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'); } b.disabled = false; });
    let wide = 0; addEventListener('resize', () => { if (wide !== innerWidth) { wide = innerWidth; trend(Gpa.compute(S).terms); } });
    drawAll(); return run;
  }
  return { app };
})();
