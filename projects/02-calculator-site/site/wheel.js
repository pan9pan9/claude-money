// 돌림판. 나올 칸을 먼저 고르게 뽑고, 그 칸이 바늘에 오도록 돌린다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw, MAX = 100, item = D.item, FALL = 3.2;
  const total = items => items.reduce((a, i) => a + i.n, 0), mod = v => (v % 360 + 360) % 360;
  // 칸마다 [시작, 끝]. 한 바퀴가 1
  function slices(items) { const all = total(items); let at = 0; return items.map(i => [at / all, (at += i.n) / all]); }
  // 바늘은 맨 위(0)에 있고 판은 시계 방향으로 돈다. deg만큼 돌았을 때 바늘이 가리키는 칸
  const under = (items, deg) => { const f = 1 - mod(deg) / 360; return slices(items).findIndex(([a, b]) => f >= a && f < b); };
  // 무엇이 나올지 고르고, 그 칸 안에서 설 자리를 정한다. 금 위에는 서지 않는다
  function choose(items) { let k = D.pick(total(items)), index = 0; while (k >= items[index].n) k -= items[index++].n; const [a, b] = slices(items)[index]; return { index, stop: (1 - (a + (b - a) * (.08 + .84 * D.pick(10001) / 10000))) * 360 }; }
  // 지금(now) 각도에서 여섯 바퀴 넘게 돌아 그 칸에 서는 각도
  function spin(items, now = 0) { const { index, stop } = choose(items); return { index, deg: now + 2160 + mod(stop - now) }; }
  // 움직임: up초 동안 빨라졌다가 천천히 느려져 stop에 선다. speed는 1초에 도는 각도. dir가 -1이면 거꾸로 돈다
  function travel(now, stop, { secs = 5, up = .35, speed = 1000, dir = 1 } = {}) {
    const rest = mod((stop - now) * dir), aim = speed * (up / 2 + (secs - up) / FALL), way = rest + 360 * Math.max(1, Math.round((aim - rest) / 360)), down = (way - speed * up / 2) * FALL / speed;
    return { end: now + dir * way, secs: up + down, at: t => now + dir * (t >= up + down ? way : t < up ? speed * t * t / 2 / up : speed * up / 2 + (way - speed * up / 2) * (1 - (1 - (t - up) / down) ** FALL)) };
  }
  // 테두리의 못. 칸 사이마다 있고, 칸이 적으면 칸 안에도 고르게 박는다. 한 바퀴를 1로 본 자리
  const pegs = items => { const more = Math.max(1, Math.ceil(12 / items.length)); return slices(items).flatMap(([a, b]) => Array.from({ length: more }, (_, k) => a + (b - a) * k / more)); };
  const read = o => Array.isArray(o?.w) && o.w.length > 1 && o.w.length <= MAX && o.w.every(s => typeof s === 'string' && s.trim() && s.length <= 60) ? o.w : null;

  // 색 묶음. 글자는 칸 색에 따라 흰색이나 남색 가운데 잘 읽히는 쪽을 쓴다
  const THEMES = {
    vivid: ['#f04452', '#ffb31a', '#12a150', '#2272eb', '#7a4dff', '#ff7ab6', '#0c8c99', '#ff8a3d'],
    soft: ['#ffc9c9', '#ffe3a3', '#bfe8c9', '#b9d9ff', '#d5c8ff', '#ffcbe3', '#b8e9ea', '#ffd5b3'],
    navy: ['#1c2742', '#a9b4cb', '#3d4c70', '#e7ebf3', '#7786a6'],
    sunset: ['#4a2545', '#b5446e', '#f26b5e', '#ffad5a', '#ffe08a', '#824670']
  };
  const theme = k => Object.hasOwn(THEMES, k) ? k : 'vivid', color = (k, i, n) => { const c = THEMES[k]; return c[n > 1 && i === n - 1 && i % c.length === 0 ? Math.min(3, c.length - 2) : i % c.length]; };
  const light = hex => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const ink = hex => 1.05 / (light(hex) + .05) >= 3 ? '#ffffff' : '#1c2742';
  const api = { MAX, THEMES, slices, under, spin, choose, travel, pegs, read, theme, color, ink, light };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), P = root.Party, KEY = 'wheel', face = $('face'), pin = $('pin'), SECS = { short: 2.6, mid: 5, long: 9 };
    const READY = { lunch: ['오늘 점심 뭐 먹지?', ['김치찌개', '돈가스', '초밥', '쌀국수', '햄버거', '샐러드', '제육볶음', '짜장면']], yes: ['할까, 말까?', ['한다', '안 한다']], dare: ['벌칙 정하기', ['커피 사기', '노래 한 곡', '설거지', '애교 부리기', '한 번 봐주기', '모두에게 칭찬 하나씩']] }, SAMPLE = READY.lunch[1].slice(0, 6);
    let list = SAMPLE, items = [], deg = 0, won = [], light = -1, going = '', before = null, seen = [], given = false, hold = null, lent = null, lean = 0, frame = 0, mine = [];
    const set = { title: '', color: 'vivid', time: 'mid', out: false, count: 1 };
    const text = (id, s) => { $(id).querySelector('[data-t]').textContent = s; }, save = () => { D.keep('wheel-set', set); if (!given) D.keep(KEY, before || list); };

    // 판 그리기. r은 테두리까지의 반지름, 가운데가 (0, 0). only가 있으면 그 칸만 또렷하다
    function draw(x, r, only = -1) {
      const parts = slices(items), n = items.length, R = r * .925; if (!n) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = '#e7ebf3'; x.fill(); return; }
      x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = '#1c2742'; x.fill();
      items.forEach((it, i) => { const [a, b] = parts[i].map(f => f * Math.PI * 2 - Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a, b); x.closePath(); x.fillStyle = color(set.color, i, n); x.fill(); if (n > 1) { x.strokeStyle = '#fff'; x.lineWidth = Math.max(1, r / (n > 40 ? 320 : 150)); x.lineJoin = 'round'; x.stroke(); } });
      // 안쪽을 살짝 어둡게 해서 판이 볼록해 보인다
      const g = x.createRadialGradient(0, 0, R * .15, 0, 0, R); g.addColorStop(0, 'rgba(21,26,35,.16)'); g.addColorStop(.55, 'rgba(21,26,35,0)'); g.addColorStop(.93, 'rgba(21,26,35,0)'); g.addColorStop(1, 'rgba(21,26,35,.14)'); x.beginPath(); x.arc(0, 0, R, 0, 7); x.fillStyle = g; x.fill();
      words(x, R, parts);
      if (only >= 0 && n > 1) { const [a, b] = parts[only].map(f => f * Math.PI * 2 - Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R + 1, b, a + Math.PI * 2); x.closePath(); x.fillStyle = 'rgba(255,255,255,.66)'; x.fill(); }
      const nails = pegs(items); if (nails.length <= 60) for (const f of nails) { const a = f * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.arc(Math.cos(a) * r * .9625, Math.sin(a) * r * .9625, r * .0135, 0, 7); x.fillStyle = '#fff'; x.fill(); }
    }
    // 칸이 넓으면 바늘 밑에 왔을 때 똑바로 읽히게 가로로, 좁으면 바깥에서 안쪽으로 쓴다
    function words(x, R, parts) {
      const wide = Math.min(...parts.map(([a, b]) => b - a)), room = f => 2 * R * .66 * Math.sin(Math.min(Math.PI, f * Math.PI * 2) / 2) * .84, n = items.length;
      const split = s => { const a = s.split(' '); if (a.length < 2) return [s]; let best = [s], gap = 1e9; for (let i = 1; i < a.length; i++) { const l = [a.slice(0, i).join(' '), a.slice(i).join(' ')], d = Math.abs(l[0].length - l[1].length); if (d < gap) { gap = d; best = l; } } return best; };
      const sized = items.map((it, i) => { const l = split(it.name); x.font = D.font(100, 700); const w = Math.max(...l.map(s => x.measureText(s).width)) / 100; return { l, px: Math.min(R * .135, room(parts[i][1] - parts[i][0]) / w) }; }), flat = wide >= 1 / 12 && sized.every(s => s.px >= R * .068), one = Math.min(...sized.map(s => s.px)), even = Math.min(R * .135, Math.max(R * .068, one * 1.25));
      items.forEach((it, i) => {
        const [a, b] = parts[i], mid = (a + b) * Math.PI; x.save(); x.rotate(mid); x.fillStyle = ink(color(set.color, i, n)); x.textBaseline = 'middle';
        if (flat) { const { l, px } = sized[i], p = Math.min(px, even); x.font = D.font(p, 700); x.textAlign = 'center'; l.forEach((s, k) => x.fillText(s, 0, -R * (l.length > 1 ? .67 : .7) + (k - (l.length - 1) / 2) * p * 1.18)); }
        else { const p = Math.min(R * .105, (b - a) * Math.PI * 2 * R * .6); if (p >= R * .024) { x.rotate(-Math.PI / 2); x.font = D.font(p, 700); x.textAlign = 'right'; x.fillText(D.fit(x, it.name, R * .62), R * .95, 0); } }
        x.restore();
      });
    }
    const turn = () => { face.style.transform = `rotate(${deg}deg)`; pin.style.transform = `rotate(${lean}deg)`; };
    function paint() { const s = Math.round(face.clientWidth * Math.min(3, devicePixelRatio || 1)); if (!s) return; if (face.width !== s) face.width = face.height = s; const x = face.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, s, s); x.translate(s / 2, s / 2); draw(x, s / 2, light); turn(); }

    function show() {
      const n = items.length, done = won.length > 0 && !going, k = Math.min(set.count, n), names = won.map(w => w.name);
      $('spin').disabled = n < 2 || !!going && going !== 'free'; $('spin').textContent = going === 'free' ? '멈추기' : '돌리기'; $('acts').hidden = !done; $('minus').hidden = set.out || set.count > 1 || !done || n < 3; $('again').hidden = n < 2;
      $('say').textContent = going === 'free' ? '멈추기를 눌러 세우세요' : going ? k > 1 ? `${won.length + 1}번째 뽑는 중` : '돌아가는 중' : done ? `나온 것: ${names.join(', ')}` : n < 2 ? '항목을 두 개 이상 적어 주세요' : k > 1 ? `${n}개 가운데 ${k}개를 차례로 뽑아요` : `${n}개 가운데 하나를 뽑아요`;
      const card = $('win'); card.hidden = !done || !card.dataset.on; $('spin').style.visibility = card.hidden ? '' : 'hidden'; if (done) { $('win-tag').textContent = names.length > 1 ? `${names.length}개 뽑았어요` : set.title || '당첨'; $('win-list').replaceChildren(...names.map((s, i) => { const li = document.createElement('li'); if (names.length > 1) { const b = document.createElement('b'); b.textContent = i + 1; li.append(b); } li.append(s); return li; })); $('win-list').className = names.length > 1 ? 'is-many' : [...names[0]].length > 9 ? 'is-long' : ''; }
      $('seen').replaceChildren(...seen.map(s => { const li = document.createElement('li'); li.textContent = s; return li; })); $('box-seen').hidden = !seen.length; text('reset', before ? '뺀 항목 되돌리기' : '기록 지우기'); $('settings').inert = !!going; $('board').classList.toggle('is-going', !!going);
    }
    const parse = () => { items = list.map(item); }, render = () => { parse(); paint(); show(); D.ready(items.map(i => i.name).join('')).then(() => { if (!going) paint(); }); };
    const calm = () => { won = []; light = -1; delete $('win').dataset.on; };

    // 바늘: 못이 지나가면 밀렸다가 튕겨 돌아온다
    let nails = [], spot = -1;
    function flick(dt, dir) {
      const near = Math.min(5, 180 / nails.length); let lean2 = 0, k = -1; const f = mod(-deg) / 360; for (let i = 0; i < nails.length && nails[i] <= f; i++) k = i; if (k < 0) k = nails.length - 1;
      if (spot >= 0 && k !== spot) P.sound.tick(); spot = k;
      for (const p of nails) { let d = mod(p * 360 + deg); if (d > 180) d -= 360; d *= dir; if (d > -near && d < near) { lean2 = -dir * 26 * (d + near) / near / 2; break; } }
      lean = Math.abs(lean2) > Math.abs(lean) ? lean2 : lean + (lean2 - lean) * Math.min(1, dt * 26);
    }
    // 정한 움직임(path)대로 돌리고 끝나면 끝난다. path.at(초) → 각도
    const run = (path, dir) => new Promise(ok => {
      const from = performance.now(); let was = from; cancelAnimationFrame(frame);
      frame = requestAnimationFrame(function go(now) { const t = Math.max(0, (now - from) / 1000), dt = Math.min(.05, (now - was) / 1000); was = now; deg = path.at(t); flick(dt, dir); turn(); if (t < path.secs && !path.over?.()) return void (frame = requestAnimationFrame(go)); (function settle() { lean *= .7; if (Math.abs(lean) < .3) lean = 0; turn(); if (lean) requestAnimationFrame(settle); })(); ok(); });
    });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let halt = false;
    async function once(dir, push, quick) {
      nails = pegs(items); spot = -1; const { index, stop } = choose(items);
      if (P.still()) { deg = stop; turn(); return index; }
      if (push) await run(travel(deg, stop, { secs: Math.max(3, Math.min(6, push / 260)), up: .01, speed: push, dir }), dir);
      else if (set.time === 'free' && !quick) {
        going = 'free'; halt = false; show(); const now = deg, speed = 900, up = .4; await run({ secs: 60, over: () => halt, at: t => now + (t < up ? speed * t * t / 2 / up : speed * (t - up / 2)) }, 1); going = 'stop'; show();
        await run(travel(deg, stop, { secs: 3, up: .001, speed }), 1);
      } else await run(travel(deg, stop, { secs: quick ? Math.min(2.8, SECS[set.time] || 2.8) : SECS[set.time], dir }), dir);
      deg = mod(deg); return index;
    }
    async function go(dir = 1, push = 0) {
      if (going || items.length < 2) return;
      if (lent && !set.out) { list = lent[0]; before = lent[1]; ent.set(list); parse(); } else if (set.out && won.length) remove(won); lent = null; calm(); const k = Math.min(set.count, items.length); if (items.length < 2) return render(); if (k > 1) lent = [list, before]; going = 'spin'; paint(); show(); $('board').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      for (let i = 0; i < k; i++) {
        const last = i === k - 1, index = items.length > 1 ? await once(dir, push, k > 1) : 0; won.push({ name: items[index].name, line: list[index] }); seen.push(items[index].name); light = index; paint();
        if (last) break; P.sound.good(); show(); await wait(P.still() ? 0 : 900); remove([won[i]]); light = -1; parse(); paint();
      }
      going = ''; $('win').dataset.on = 1; show(); P.sound.win(); P.confetti($('board'), { colors: THEMES[set.color].slice(0, 6), from: [.5, .45] }); save();
    }
    // 나온 것 빼기. 처음 명단은 before에 두고 '되돌리기'로 살린다
    function remove(gone) { before ||= list; list = [...list]; for (const w of gone) { const i = list.indexOf(w.line); if (i >= 0) list.splice(i, 1); } ent.set(list); parse(); }

    async function picture() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), names = won.map(w => w.name), many = names.length > 1; await D.ready(names.join('') + set.title + items.map(i => i.name).join('') + '돌림판 결과개 뽑았어요0123456789.도구팡tool.pangpang.me');
      const rows = many ? Math.ceil(names.length / 2) : 0, top = 250, low = top + 990 + (many ? rows * 60 + 40 : 0); c.width = 1080; c.height = low + 90; x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, c.height); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#4d5563'; x.font = D.font(34, 500); x.fillText(D.fit(x, set.title || '돌림판 결과', 960), 540, 74); x.fillStyle = '#1c2742'; x.font = D.font(88, 700); x.fillText(D.fit(x, many ? `${names.length}개 뽑았어요` : names[0], 960), 540, 162);
      x.save(); x.translate(540, top + 490); x.shadowColor = 'rgba(15,23,42,.22)'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.beginPath(); x.arc(0, 0, 468, 0, 7); x.fillStyle = '#1c2742'; x.fill(); x.shadowColor = 'transparent'; x.rotate(deg * Math.PI / 180); draw(x, 470, light); x.restore();
      x.beginPath(); x.arc(540, top + 490, 62, 0, 7); x.fillStyle = '#fff'; x.fill(); x.save(); x.translate(540, top - 14); x.scale(1.7, 1.7); x.translate(-20, 0); const p = new Path2D(PIN); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(p); x.fillStyle = '#ff7a2e'; x.fill(p); x.restore();
      if (many) { x.textAlign = 'left'; names.forEach((s, i) => { const a = 110 + (i % 2) * 450, b = top + 1020 + Math.floor(i / 2) * 60; x.font = D.font(32, 700); x.fillStyle = '#a9430d'; x.fillText(i + 1, a, b); x.font = D.font(32); x.fillStyle = '#151a23'; x.fillText(D.fit(x, s, 370), a + 56, b); }); x.textAlign = 'center'; }
      x.fillStyle = '#667080'; x.font = D.font(24, 400); x.fillText('도구팡 tool.pangpang.me', 540, c.height - 46); return c;
    }
    const PIN = 'M20 2C30 2 37 9 37 18.500 37 29 26 38 20 54 14 38 3 29 3 18.500 3 9 10 2 20 2Z';

    // 항목을 바꾸면 처음부터
    const ent = D.entries({ max: MAX, share: true, tint: (i, n) => color(set.color, i, n), change: l => { list = l; before = lent = null; calm(); given = false; D.forget(); limit(); save(); render(); } });
    const limit = () => { const e = $('count'); e.dataset.max = Math.max(1, Math.min(30, list.length)); set.count = Math.max(1, Math.min(set.count, e.dataset.max)); e.value = set.count; $('o-count').textContent = set.count; };
    const load = (l, title) => { list = l; before = lent = null; calm(); seen = []; if (title !== undefined) { set.title = title; $('title').value = title; } ent.set(list); limit(); render(); save(); };
    // 내 돌림판: 이 브라우저에만 남는다
    function shelf() {
      $('mine-list').replaceChildren(...mine.map((m, i) => { const li = document.createElement('li'), a = document.createElement('button'), b = document.createElement('button'), s = document.createElement('small'); a.type = b.type = 'button'; a.className = 'wheel-open'; b.className = 'ds-button ds-button--small ds-button--ghost'; a.textContent = m.t; s.textContent = `${m.w.length}개`; a.append(s); b.textContent = '지우기'; b.setAttribute('aria-label', `${m.t} 지우기`);
        a.addEventListener('click', () => { set.color = theme(m.c); pick('color'); load(m.w, m.t === m.w.slice(0, 3).join(', ') ? '' : m.t); $('board').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); b.addEventListener('click', () => { mine.splice(i, 1); D.keep('wheel-mine', mine); shelf(); }); li.append(a, b); return li; })); $('mine-none').hidden = mine.length > 0;
    }
    $('keep').addEventListener('click', e => { const l = before || list; if (l.length < 2) return; const t = set.title || l.slice(0, 3).map(s => item(s).name).join(', '), i = mine.findIndex(m => m.t === t); if (i >= 0) mine.splice(i, 1); mine.unshift({ t, w: l, c: set.color }); mine = mine.slice(0, 30); D.keep('wheel-mine', mine); shelf(); D.tell(e.currentTarget, '저장했어요'); });
    const pick = id => { $(id).value = set[id]; document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === set[id])); };

    document.querySelector('form').addEventListener('submit', e => e.preventDefault());
    document.querySelector('form').addEventListener('input', e => {
      const t = e.target; if (t.id === 'title') set.title = t.value.trim().slice(0, 40); else if (t.id === 'color') { set.color = theme(t.value); ent.talk(); paint(); } else if (t.id === 'time') set.time = t.value; else if (t.id === 'out') set.out = t.checked; else if (t.id === 'count') { set.count = Number(t.value); if (!going) calm(); paint(); }
      else if (t.id === 'till') { const n = Math.min(MAX, Number(t.value.replace(/\D/g, ''))); if (n > 1) load(Array.from({ length: n }, (_, i) => `${i + 1}번`)); return; } else return; save(); show();
    });
    document.querySelectorAll('[data-ready]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.ready; $('box-till').hidden = k !== 'number'; if (k === 'number') load(Array.from({ length: Number($('till').value) || 30 }, (_, i) => `${i + 1}번`), '번호 뽑기'); else load(READY[k][1], READY[k][0]); }));
    $('spin').addEventListener('click', () => { if (going === 'free') halt = true; else go(); }); $('again').addEventListener('click', () => go()); $('win').addEventListener('click', () => { delete $('win').dataset.on; show(); });
    // 판을 잡고 돌리거나 던진다. 톡 누르면 그냥 돈다
    const angle = e => { const r = face.parentNode.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    face.addEventListener('pointerdown', e => { if (going === 'free') { halt = true; return; } if (going || e.button || items.length < 2) return; hold = { id: e.pointerId, a: angle(e), t: e.timeStamp, v: 0, way: 0 }; try { face.setPointerCapture(e.pointerId); } catch (x) {} nails = pegs(items); spot = -1; });
    face.addEventListener('pointermove', e => { if (hold?.id !== e.pointerId) return; const a = angle(e); let d = a - hold.a; if (d > 180) d -= 360; if (d < -180) d += 360; const dt = Math.max(1, e.timeStamp - hold.t) / 1000; hold.way += Math.abs(d); if (hold.way < 2) return; if (won.length) { if (set.out) remove(won); calm(); paint(); show(); } hold.v = hold.v * .5 + d / dt * .5; hold.a = a; hold.t = e.timeStamp; deg += d; flick(dt, Math.sign(d) || 1); turn(); });
    const let_go = e => { if (hold?.id !== e.pointerId) return; const h = hold; hold = null; lean = 0; turn(); if (e.type === 'pointercancel') return; if (h.way < 2) return go(); if (Math.abs(h.v) > 160 && e.timeStamp - h.t < 90) go(Math.sign(h.v), Math.max(700, Math.min(1700, Math.abs(h.v) * 1.4))); }; ['pointerup', 'pointercancel'].forEach(k => face.addEventListener(k, let_go));
    $('minus').addEventListener('click', () => { remove(won); calm(); limit(); render(); go(); });
    $('reset').addEventListener('click', () => { if (going) return; lent = null; if (before) { list = before; before = null; ent.set(list); limit(); } seen = []; calm(); render(); save(); });
    $('copy').addEventListener('click', e => D.copy(e.currentTarget, (set.title ? set.title + '\n' : '') + seen.map((s, i) => `${i + 1}. ${s}`).join('\n')));
    const link = e => D.link(e.currentTarget, set.title || '돌림판', { w: before || list, t: set.title, c: set.color }); $('link').addEventListener('click', link); $('share').addEventListener('click', link);
    $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), '돌림판 결과.png'); });
    new ResizeObserver(() => { if (!going) paint(); }).observe(face);

    D.setup(); P.button(); const kept = read({ w: D.kept(KEY) }), was = D.kept('wheel-set') || {}, got = D.given(), shared = read(got); mine = (D.kept('wheel-mine') || []).filter?.(m => typeof m?.t === 'string' && read(m)) || [];
    Object.assign(set, { title: typeof was.title === 'string' ? was.title : '', color: theme(was.color), time: ['short', 'mid', 'long', 'free'].includes(was.time) ? was.time : 'mid', out: was.out === true, count: Number(was.count) || 1 });
    if (shared) { given = true; list = shared; set.title = typeof got.t === 'string' ? got.t.slice(0, 40) : ''; set.color = theme(got.c); } else if (kept) list = kept;
    $('title').value = set.title; $('out').checked = set.out; pick('color'); pick('time'); ent.set(list); limit(); shelf(); render();
  };
  root.Wheel = api;
})(globalThis);
