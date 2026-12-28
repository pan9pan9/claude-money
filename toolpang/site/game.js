// 판에서 두는 놀이(오목, 스도쿠, 체스)가 함께 쓰는 부품: 그림 조각, 이 기기에 저장, 되돌리기 알림, 일꾼에게 셈 맡기기, 고르는 단추
(root => {
  const SVG = 'http://www.w3.org/2000/svg', $ = id => document.getElementById(id);
  const el = (tag, at = {}, ...kids) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  // 저장해 둔 것을 읽을 때는 read로 모양을 확인한다
  const store = (key, read) => ({ load: () => { try { return read(JSON.parse(localStorage.getItem(key))); } catch (e) { return read(null); } }, save: s => { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* 저장 공간 없음 */ } } });
  // 아래에 잠깐 뜨는 알림. fn이 있으면 되돌리기 단추가 붙는다
  let hush; function note(t, fn) { const e = $('note'), x = document.createElement('span'); x.textContent = t; e.replaceChildren(x); if (fn) { const y = document.createElement('button'); y.type = 'button'; y.textContent = '되돌리기'; y.addEventListener('click', () => { e.hidden = true; fn(); }); e.append(y); } e.hidden = false; clearTimeout(hush); hush = setTimeout(() => { e.hidden = true; }, fn ? 7000 : 3500); }
  // 일꾼에게 셈을 맡긴다. 일꾼을 못 쓰는 브라우저에서는 slow로 여기서 센다. stop을 부르면 앞서 맡긴 것은 버린다
  function helper(url, slow) {
    let worker, id = 0; const ask = data => new Promise(done => { const me = ++id; try { if (worker === undefined) { worker = new Worker(url); worker.onerror = () => { worker = null; }; } if (!worker) throw 0; worker.onmessage = e => { if (e.data.id === me) done(e.data); }; worker.postMessage({ id: me, ...data }); } catch (e) { worker = null; setTimeout(() => { if (me === id) done(slow(data)); }, 30); } });
    return { ask, stop: () => { id++; } };
  }
  // data-set="이름:값"이 붙은 단추. 누르면 change(이름, 값), mark(s)는 고른 것을 켜 보인다
  function choices(change) { const all = [...document.querySelectorAll('[data-set]')], of = x => x.dataset.set.split(':'); all.forEach(x => x.addEventListener('click', () => change(...of(x)))); return s => all.forEach(x => { const [k, v] = of(x); x.setAttribute('aria-pressed', String(s[k]) === v); }); }
  const clock = t => { const s = Math.floor(t / 1000), m = s / 60 | 0; return `${m > 59 ? `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };
  // 컴퓨터와 둔 기록. s.rec[실력] = [이김, 짐, 비김], s.row[실력] = [지금 몇 연승, 가장 긴 연승]. 무르면 s.was로 되돌린다
  const whole = (a, n) => Array.isArray(a) && a.length === n && a.every(x => Number.isInteger(x) && x >= 0) ? [...a] : null;
  const record = {
    read(s, o, levels) { s.rec = {}; s.row = {}; for (const k of levels) { const a = whole(o?.rec?.[k], 3), b = whole(o?.row?.[k], 2); if (a) s.rec[k] = a; if (b) s.row[k] = b; } const w = o?.was, a = whole(w?.rec, 3), b = whole(w?.row, 2); s.was = a && b && levels.includes(w.level) ? { level: w.level, rec: a, row: b } : null; },
    add(s, k) { const r = s.rec[s.level] ||= [0, 0, 0], l = s.row[s.level] ||= [0, 0]; s.was = { level: s.level, rec: [...r], row: [...l] }; r[k]++; if (!k) { l[0]++; l[1] = Math.max(l[1], l[0]); } else if (k === 1) l[0] = 0; },
    undo(s) { if (s.was?.level !== s.level) return; s.rec[s.level] = s.was.rec; s.row[s.level] = s.was.row; s.was = null; },
    // 실력마다 한 줄. 둔 적이 있는 것만 보인다
    show(host, s, names) { host.replaceChildren(...Object.keys(names).filter(k => s.rec[k]?.some(Boolean)).map(k => { const [w, l, d] = s.rec[k], [now, top] = s.row[k] || [0, 0], x = document.createElement('div'), put = (tag, text) => { const e = document.createElement(tag); e.textContent = text; x.append(e); }; put('dt', names[k]); put('dd', `${w}승 ${l}패${d ? ` ${d}무` : ''}`); put('dd', now > 1 ? `${now}연승 중` : top > 1 ? `최고 ${top}연승` : ''); if (k === s.level) x.className = 'is-now'; return x; })); host.parentElement.hidden = !host.children.length; }
  };
  // 되짚어 보기의 재생 단추. step은 한 수 넘기고 더 있으면 true. stop을 돌려준다
  function player(b, begin, step) { let t = 0; const paint = () => { b.querySelector('[data-t]').textContent = t ? '멈춤' : '재생'; }, stop = () => { clearInterval(t); t = 0; paint(); }; b.addEventListener('click', () => { if (t) return stop(); begin(); t = setInterval(() => { if (!step()) stop(); }, 700); paint(); }); return stop; }
  const api = { $, el, store, note, helper, choices, clock, record, player }; if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(typeof self !== 'undefined' ? self : globalThis);
