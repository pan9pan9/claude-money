// 뽑기 도구(사다리타기·돌림판·핀볼)가 함께 쓰는 것: 치우침 없는 뽑기, 이름 목록, 링크, 그림 저장
(root => {
  // 0부터 n-1 가운데 하나. 나머지 때문에 앞 번호가 유리해지지 않게, 남는 큰 수는 버리고 다시 뽑는다
  const pick = n => { const top = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; };
  const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = pick(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 줄바꿈, 쉼표, 엑셀에서 복사한 칸을 모두 나눈다. '1. 지민'처럼 1부터 번호를 붙인 명단이면 번호는 뺀다
  function names(text, max) {
    const a = text.split(/[\n\r\t,;，、]+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean), no = a.map(s => /^(\d+)\s*[.)]\s*(?=\D)/.exec(s));
    return (a.length > 1 && no.every((m, i) => m && Number(m[1]) === i + 1) ? a.map((s, i) => s.slice(no[i][0].length)) : a).slice(0, max).map(s => [...s].slice(0, 30).join(''));
  }
  // '초밥*2'는 두 몫. 나머지는 한 몫
  function item(line) { const m = /^(.+?)\s*[*×]\s*(\d{1,3})$/.exec(line), n = m ? Number(m[2]) : 1; return m && n > 0 ? { name: m[1], n } : { name: line, n: 1 }; }
  // 링크에 담을 글자. 주소의 # 뒤에만 넣어서 서버로 가지 않는다
  const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unpack = s => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch (e) { return null; } };
  // 여럿을 구분하는 색. 모두 흰 글자가 읽히고, 옆에 놓일 색끼리 다르다
  const COLORS = ['#1d4ed8', '#c2410c', '#15803d', '#be185d', '#0e7490', '#7c3aed', '#a16207', '#1c2742', '#b91c1c', '#0f766e', '#a21caf', '#4d7c0f'];
  const color = (i, n = 0) => COLORS[n > 1 && i === n - 1 && i % COLORS.length === 0 ? 6 : i % COLORS.length];
  // '3번', '3팀'처럼 이름 대신 넣은 번호
  const isNumber = s => /^\d{1,2}(번|팀)$/.test(s);
  const api = { pick, shuffle, names, item, pack, unpack, COLORS, color, isNumber };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const FONT = '"Pretendard Variable", Pretendard, sans-serif', touch = matchMedia('(pointer: coarse)').matches, apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  api.font = (size, weight = 600) => `${weight} ${size}px ${FONT}`;
  // 글꼴은 글자마다 나눠 받는다. 그림에 쓸 글자를 먼저 받아 둔다
  api.ready = text => document.fonts.load(api.font(20), text).catch(() => {});
  api.fit = (x, text, width) => { if (x.measureText(text).width <= width) return text; const a = [...text]; while (a.length > 1 && x.measureText(a.join('') + '…').width > width) a.pop(); return a.join('') + '…'; };
  api.still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 단추 글자를 잠깐 바꿔 알린다
  const tell = (b, text) => { const s = b.querySelector('[data-t]'); s.dataset.was ||= s.textContent; s.textContent = text; clearTimeout(b.wait); b.wait = setTimeout(() => { s.textContent = s.dataset.was; }, 1800); };
  api.copy = async (b, text) => { try { await navigator.clipboard.writeText(text); tell(b, '복사했어요'); } catch (e) { tell(b, '복사하지 못했어요'); } };
  const sheet = async data => { try { await navigator.share(data); return true; } catch (e) { return e.name === 'AbortError'; } };
  // 휴대폰은 보내기 창(카톡 등)을 열고, 컴퓨터는 주소를 복사한다
  const sends = touch && !!navigator.share;
  api.link = async (b, title, data) => { const url = location.origin + location.pathname + '#s=' + pack(data); if (!sends || !await sheet({ title, url })) await api.copy(b, url); };
  // 아이폰은 보내기 창의 '이미지 저장'을 눌러야 사진 앱에 들어간다. 나머지는 바로 내려받는다
  api.image = async (b, canvas, name) => { const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); return blob ? api.file(b, blob, name) : tell(b, '저장하지 못했어요'); };
  api.file = async (b, blob, name) => {
    const file = new File([blob], name, { type: blob.type }); if (apple && navigator.canShare?.({ files: [file] }) && await sheet({ files: [file] })) return;
    const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); tell(b, '저장했어요');
  };
  // 링크로 들어왔으면 그 내용. 주소창의 글자는 쪽 머리의 스크립트가 이미 지웠다
  api.given = () => unpack(history.state?.made || '');
  api.forget = () => history.replaceState(null, '');
  api.keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };
  api.kept = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  // 인원 고르기(build.js의 many). min~max의 모든 수를 누르거나, 쓰거나, 하나씩 바꾼다. floor는 이름을 적은 사람 수라서 그 아래로는 못 내린다
  api.crowd = ({ min, max, change }) => {
    const at = id => document.getElementById(id), box = at('n'), less = at('n-less'), more = at('n-more'), all = [...at('n-all').children]; let n = Number(box.value), floor = min;
    const paint = (keep = false) => { if (!keep) box.value = n; less.disabled = n <= floor; more.disabled = n >= max; all.forEach(b => { const v = Number(b.textContent); b.setAttribute('aria-pressed', v === n); b.disabled = v < floor; }); };
    const set = (v, quiet = false, keep = false) => { n = Math.min(max, Math.max(floor, v)); paint(keep); if (!quiet) change(); };
    less.addEventListener('click', () => set(n - 1)); more.addEventListener('click', () => set(n + 1)); all.forEach(b => b.addEventListener('click', () => set(Number(b.textContent))));
    box.addEventListener('input', () => { const v = Number(box.value.replace(/\D/g, '')); if (v >= floor && v <= max) set(v, false, true); }); box.addEventListener('blur', () => paint()); box.addEventListener('focus', () => box.select()); paint();
    return { get n() { return n; }, set, least(v) { floor = Math.min(max, Math.max(min, v)); if (n < floor) n = floor; paint(); } };
  };
  // 이름을 적지 않은 자리는 번호로 부른다
  api.numbered = (names, n, unit) => [...names, ...Array.from({ length: Math.max(0, n - names.length) }, (_, i) => `${names.length + i + 1}${unit === '팀' ? '팀' : '번'}`)];
  // 뽑기 도구 화면에 똑같이 있는 단추
  api.setup = () => {
    const $ = id => document.getElementById(id), full = $('full'), board = $('board');
    if (!sends) $('link').querySelector('[data-t]').textContent = '링크 복사';
    full.hidden = !document.fullscreenEnabled; full.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : board.requestFullscreen().catch(() => {}));
    document.addEventListener('fullscreenchange', () => { full.querySelector('[data-t]').textContent = document.fullscreenElement ? '작게 보기' : '크게 보기'; });
    addEventListener('hashchange', () => { if (location.hash.startsWith('#s=')) location.reload(); });
  };
  root.Draw = api;
})(globalThis);
