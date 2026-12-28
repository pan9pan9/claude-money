// 내 도구: 즐겨찾기와 최근 쓴 도구. 도구 주소만 이 브라우저에 남긴다. 첫 화면은 #mine, 도구 쪽은 제목 옆 별(#star)
(root => {
  const RECENT = 6;
  // 즐겨찾기 먼저, 그다음 최근 것. 없어진 도구는 뺀다
  const pick = (saved, known) => { const s = saved.stars.filter(u => known.includes(u)); return [...s, ...saved.recent.filter(u => known.includes(u) && !s.includes(u)).slice(0, RECENT)]; };
  const opened = (saved, url) => ({ ...saved, recent: [url, ...saved.recent.filter(u => u !== url)].slice(0, 20) });
  const starred = (saved, url) => ({ ...saved, stars: saved.stars.includes(url) ? saved.stars.filter(u => u !== url) : [...saved.stars, url] });
  const clean = o => { const l = v => Array.isArray(v) ? [...new Set(v.filter(u => typeof u === 'string' && /^\/[a-z0-9-]+$/.test(u)))] : []; return { stars: l(o?.stars), recent: l(o?.recent) }; };
  if (typeof module !== 'undefined') { module.exports = { pick, opened, starred, clean }; return; }
  const read = () => { try { return clean(JSON.parse(localStorage.getItem('mine'))); } catch (e) { return clean(); } }, write = o => { try { localStorage.setItem('mine', JSON.stringify(o)); return true; } catch (e) { return false; } };
  const $ = id => document.getElementById(id), star = $('star'), box = $('mine-clear') && $('mine'); // 대진표 쪽의 #mine(내 경기)은 건드리지 않는다
  if (star) {
    const url = star.dataset.url, show = () => star.setAttribute('aria-pressed', read().stars.includes(url)); write(opened(read(), url)); show();
    star.addEventListener('click', () => { write(starred(read(), url)); show(); }); addEventListener('storage', show); addEventListener('pageshow', show);
  }
  if (box) {
    const all = new Map([...document.querySelectorAll('.group:not(#mine):not(#found) li')].map(li => [li.firstElementChild.getAttribute('href'), li]));
    const show = () => {
      const saved = read(), list = pick(saved, [...all.keys()]); box.dataset.none = list.length ? '' : '1'; box.hidden = !list.length;
      box.querySelector('ul').replaceChildren(...list.map(u => { const li = all.get(u).cloneNode(true); li.hidden = false; if (saved.stars.includes(u)) li.append($('mine-star').content.cloneNode(true)); return li; }));
    };
    $('mine-clear').addEventListener('click', () => { write({ ...read(), recent: [] }); show(); $('find').focus({ preventScroll: true }); }); show(); addEventListener('storage', show); addEventListener('pageshow', show);
  }
})(globalThis);
