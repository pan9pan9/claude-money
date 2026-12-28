// 특수문자 모음의 화면. 자료와 찾기는 special.js, 모양은 design-system/tools/special.css
(root => {
  const S = root.Special, $ = id => document.getElementById(id), KEEP = 'special', MOST = 24, best = document.querySelector('[data-set=best]');
  const now = { recent: [], tray: '', many: false, at: 'best' };
  try { const d = JSON.parse(localStorage.getItem(KEEP)) || {}; now.recent = (Array.isArray(d.recent) ? d.recent : []).filter(c => typeof c === 'string' && c.length < 60).slice(0, MOST); now.tray = typeof d.tray === 'string' ? d.tray.slice(0, 5000) : ''; now.many = d.many === true; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEEP, JSON.stringify({ recent: now.recent, tray: now.tray, many: now.many })); } catch (e) {} };

  // 이 기기에 글꼴이 없어 네모로 보이는 글자를 찾는다. 있을 수 없는 글자를 그린 그림과 똑같으면 글꼴이 없는 것이다
  const known = new Map(); let pen, none;
  const draw = c => { pen.clearRect(0, 0, 32, 32); pen.fillText(c, 4, 24); const d = pen.getImageData(0, 0, 32, 32).data; let h = 7; for (let i = 3; i < d.length; i += 4) h = (h * 31 + d[i]) | 0; return h; };
  const broken = text => [...text].some(c => {
    if (c < '\u0250' || S.blank(c) || S.hanja(c) || /[\s\p{M}가-힣\ufe0e]/u.test(c)) return false; if (known.has(c)) return known.get(c);
    if (!pen) { const v = document.createElement('canvas'); v.width = v.height = 32; pen = v.getContext('2d', { willReadFrequently: true }); if (!pen) return false; pen.font = '20px ' + getComputedStyle($('one')).fontFamily; none = ['\u0378', '\u{1fbff}', '\uffff', '\u2fe0'].map(draw); }
    const bad = none.includes(draw(c + (S.colors(c) ? '\ufe0e' : ''))); known.set(c, bad); return bad;
  });

  const textOf = b => b.dataset.c || b.textContent.replace(/\ufe0e/g, '');
  const tile = c => { const b = document.createElement('button'), x = S.get(c); b.type = 'button'; b.className = 'sc-key'; b.setAttribute('aria-label', x ? x.name : c); if (S.blank(c)) { b.dataset.c = c; b.classList.add('is-blank'); b.textContent = '빈칸'; } else { b.textContent = S.show(c); if (x && !x.wide && S.pair(c)) b.classList.add('is-pair'); } return b; };
  const fill = (box, list) => box.replaceChildren(...list.filter(c => !broken(c)).map(tile));

  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const a = document.createElement('textarea'); a.value = t; a.className = 'sc-off'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); return ok; } };
  const FAIL = '복사하지 못했어요. 글자를 길게 눌러 복사해 주세요';
  let last = 0;
  const tell = (t, bad = false) => { const e = $('say'); e.classList.toggle('is-bad', bad); e.textContent = t; const me = ++last; if (!bad) setTimeout(() => { if (me === last) e.classList.remove('is-new'); }, 1200); e.classList.remove('is-new'); void e.offsetWidth; e.classList.add('is-new'); };
  /** 방금 누른 글자를 크게 보이고, 윈도우에서 넣는 법도 알린다 */
  function look(c, name) {
    const x = S.get(c), one = $('one'), long = !!(x?.wide || !x) || [...c].length > 4; one.textContent = S.blank(c) ? '빈칸' : S.show(c); one.classList.toggle('is-long', long); $('name').textContent = name || x?.name || '';
    const k = x && !x.wide ? S.hanja(c) : '', tips = [];
    if (S.blank(c)) tips.push('눈에 보이지 않지만 복사됐어요'); if (k) tips.push(`윈도우에서는 ${k} 치고 한자 키`); if (x && [...c].length === 1) tips.push(S.codes(c)); if (S.colors(c)) tips.push('휴대폰에서는 색 있는 그림으로 보일 수 있어요');
    $('tip').replaceChildren(...tips.map(t => Object.assign(document.createElement('span'), { textContent: t })));
  }
  async function pick(c, name, b) {
    look(c, name); document.querySelectorAll('.sc-key.is-now,.sc-line.is-now').forEach(e => e.classList.remove('is-now')); b?.classList.add('is-now');
    if (S.get(c)) { now.recent = [c, ...now.recent.filter(r => r !== c)].slice(0, MOST); }
    if (now.many) { const t = $('tray'), a = t.selectionStart ?? t.value.length, z = t.selectionEnd ?? a; t.value = t.value.slice(0, a) + c + t.value.slice(z); t.setSelectionRange(a + c.length, a + c.length); now.tray = t.value; t.scrollLeft = t.scrollWidth; bar(); }
    save(); const ok = await copy(now.many ? now.tray : c); tell(ok ? now.many ? `${S.clusters(now.tray).length}글자 모두 복사했어요` : '복사했어요' : FAIL, !ok);
  }
  const bar = () => { const n = now.tray.length > 0; $('all').disabled = $('back').disabled = $('wipe').disabled = !n; };
  function mode() { $('many').setAttribute('aria-pressed', now.many); $('basket').hidden = !now.many; document.querySelector('.sc-side').classList.toggle('is-many', now.many); $('tray').value = now.tray; bar(); }

  const recent = () => { const box = $('recent'), list = now.recent.filter(c => !broken(c)); box.hidden = now.at !== 'best' || !!$('q').value.trim() || !list.length; if (box.hidden) return; const narrow = list.filter(c => !S.get(c)?.wide), wide = list.filter(c => S.get(c)?.wide).slice(0, 6); fill(box.querySelector('.sc-keys'), narrow); fill(box.querySelector('.sc-wide'), wide); };
  function open(key, note = true) {
    if (!document.querySelector(`[data-set="${key}"]`)) key = 'best'; now.at = key; $('q').value = ''; $('found').hidden = true;
    document.querySelectorAll('[data-set]').forEach(e => { e.hidden = e.dataset.set !== key; }); document.querySelectorAll('[data-open]').forEach(b => b.setAttribute('aria-pressed', b.dataset.open === key)); recent();
    if (note) history.replaceState(history.state, '', key === 'best' ? location.pathname : '#' + key);
  }
  function find() {
    const q = $('q').value.trim(); if (!q) { $('found').hidden = true; return open(now.at, false); }
    const list = S.search(q).filter(x => !broken(x.c)), narrow = list.filter(x => !x.wide), wide = list.filter(x => x.wide); document.querySelectorAll('[data-set],#recent').forEach(e => { e.hidden = true; }); document.querySelectorAll('[data-open]').forEach(b => b.setAttribute('aria-pressed', false));
    $('found').hidden = false; $('found-n').textContent = list.length ? `찾은 글자 ${list.length}개` : `'${q}' 글자를 찾지 못했어요`; $('found-no').hidden = !!list.length; fill($('found-a'), narrow.map(x => x.c)); fill($('found-b'), wide.map(x => x.c));
  }
  function dress() {
    const v = $('text').value, box = $('dressed'); box.replaceChildren(...S.dress(v.trim() ? v : 'Hello 도구팡').filter(([, t]) => !broken(t)).map(([name, t]) => { const b = document.createElement('button'), a = document.createElement('span'), n = document.createElement('small'); b.type = 'button'; b.className = 'sc-line'; a.textContent = S.show(t); n.textContent = name; b.append(a, n); b._t = t; b._n = name; return b; }));
  }

  function start() {
    document.querySelector('.sc-main').addEventListener('click', e => {
      const k = e.target.closest('.sc-key'), l = e.target.closest('.sc-line'), o = e.target.closest('[data-open]'), w = e.target.closest('[data-find]');
      if (k) pick(textOf(k), '', k); else if (l) pick(l._t, l._n, l); else if (o) { open(o.dataset.open); o.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else if (w) { $('q').value = w.dataset.find; find(); }
    });
    $('q').addEventListener('input', find); $('q').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const b = document.querySelector('#found .sc-key'); if (b && !$('found').hidden) pick(textOf(b), '', b); });
    $('text').addEventListener('input', dress); $('forget').addEventListener('click', () => { now.recent = []; save(); recent(); });
    $('many').addEventListener('click', () => { now.many = !now.many; save(); mode(); });
    $('tray').addEventListener('input', () => { now.tray = $('tray').value; bar(); save(); });
    $('all').addEventListener('click', async () => { const ok = await copy(now.tray); tell(ok ? `${S.clusters(now.tray).length}글자 모두 복사했어요` : FAIL, !ok); });
    $('back').addEventListener('click', () => { now.tray = S.clusters(now.tray).slice(0, -1).join(''); mode(); save(); }); $('wipe').addEventListener('click', () => { now.tray = ''; mode(); save(); });
    addEventListener('hashchange', () => open(location.hash.slice(1), false));
    mode(); dress(); open(location.hash.slice(1), false);
    // 글꼴이 없는 글자는 한가할 때 나눠서 찾아 숨긴다
    const all = [...document.querySelectorAll('[data-set] .sc-key')]; let gone = 0;
    const sweep = () => { const until = performance.now() + 12; while (all.length && performance.now() < until) { const b = all.pop(); if (broken(textOf(b))) { b.remove(); gone++; } } if (all.length) return setTimeout(sweep, 16); api.gone = gone; if (gone) { $('gone').textContent = `이 기기에 글꼴이 없는 글자 ${gone}개는 숨겼어요.`; } };
    setTimeout(sweep, 200);
  }
  const api = root.SpecialUI = { start, now, pick, open, find, broken, gone: null };
})(window);
