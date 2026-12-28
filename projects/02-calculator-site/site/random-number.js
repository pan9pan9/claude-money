// 랜덤 숫자 뽑기. 무엇이 나올지 먼저 고르게 뽑고, 통 안의 공은 그 번호를 달고 굴러 나온다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw, TOP = 999999, MOST = 1000, BALLS = 40;
  // '4, 13, 20-25'처럼 쓴 뺄 번호. 범위 안의 것만 남긴다. 못 읽은 것은 bad에 담는다
  function ban(text, from, to) {
    const out = new Set(), bad = []; for (const s of String(text).replace(/\s*[-~–]\s*/g, '-').split(/[\s,;，、]+/).filter(Boolean)) { const m = /^(\d{1,6})(?:-(\d{1,6}))?$/.exec(s); if (!m) { bad.push(s); continue; } const a = Number(m[1]), b = m[2] === undefined ? a : Number(m[2]); for (let v = Math.max(from, Math.min(a, b)); v <= Math.min(to, Math.max(a, b)); v++) out.add(v); } return { out, bad };
  }
  // 남은 번호 가운데 r번째. 뺀 번호를 작은 것부터 건너뛴다. 남은 번호마다 r이 꼭 하나라서 고르게 뽑은 r이면 번호도 고르다
  const nth = (r, from, gone) => { let v = from + r; for (const g of gone) if (g <= v) v++; else break; return v; };
  // n개를 뽑는다. again이면 같은 번호가 또 나올 수 있다. gone은 이미 나온 번호와 뺄 번호
  function draw({ from, to, n, again, gone }) {
    const out = [], list = [...new Set(gone)].filter(v => v >= from && v <= to).sort((a, b) => a - b); for (let i = 0; i < n; i++) { const left = to - from + 1 - list.length; if (left < 1) break; const v = nth(D.pick(left), from, list); out.push(v); if (!again) { let k = list.length; while (k && list[k - 1] > v) k--; list.splice(k, 0, v); } } return out;
  }
  const left = ({ from, to, gone }) => { let k = 0; for (const v of new Set(gone)) if (v >= from && v <= to) k++; return to - from + 1 - k; };
  const api = { TOP, MOST, BALLS, ban, draw, left };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), KEY = 'random-number', form = $('num'), board = $('board'), can = $('drum'), x = can.getContext('2d'), el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, wait = ms => new Promise(r => setTimeout(r, ms));
    const S = { from: 1, to: 30, n: 1, ban: '', again: false, sort: false, seen: [], last: [], ...D.kept(KEY) }; if (!Array.isArray(S.seen) || !Array.isArray(S.last)) S.seen = S.last = [];
    let bans = ban(S.ban, S.from, S.to), going = false, hurry = false, full = false, why = '';
    const save = () => D.keep(KEY, S), pool = () => ({ from: S.from, to: S.to, again: S.again, n: S.n, gone: S.again ? bans.out : [...bans.out, ...S.seen] }), rest = () => why ? 0 : left(pool());

    // ---- 공이 든 통 ----
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, r = 0, balls = [], mix = 0, run = 0, before = 0; const DROP = 1.06;
    const paintOf = v => D.COLORS[(v % 12 + 12) % 12], font = v => D.font(r * Math.min(1, 2.3 / String(v).length), 700);
    // 남은 번호가 많으면 그 가운데 아무거나 40개만 담는다. 이미 나온 번호는 담지 않는다
    function load() { const p = pool(), names = draw({ ...p, again: false, n: Math.min(BALLS, why ? 0 : left(p)) }); r = R * Math.min(.2, Math.sqrt(.4 / Math.max(1, names.length))); balls = names.map((v, i) => { const k = i / Math.max(1, names.length), a = i * 2.4, d = (R - r) * Math.sqrt(k) * .9; return { v, x: cx + d * Math.cos(a), y: cy + d * Math.sin(a), vx: 0, vy: 0, a: 0 }; }); for (let i = 0; i < 240; i++) step(1 / 120); D.ready(names.join('')).then(paint); paint(); }
    function size() { const w = can.clientWidth, h = can.clientHeight; if (!w || !h) return; const k = Math.min(3, devicePixelRatio || 1); can.width = w * k; can.height = h * k; x.setTransform(k, 0, 0, k, 0, 0); if (w === W && h === H) return paint(); W = w; H = h; R = Math.min(W / 2 - 4, (H - 10) / (1 + DROP)); cx = W / 2; cy = R + 4; load(); }
    function step(dt) {
      for (const b of balls) { b.vy += R * 5 * dt; if (mix) { const dx = (b.x - cx) / R, low = (b.y - cy) / R; b.vy -= R * mix * (low > .1 ? 26 : 6) * Math.exp(-dx * dx * 5) * dt; b.vx += R * mix * (Math.random() - .5) * 26 * dt; } const drag = 1 - .5 * dt; b.vx *= drag; b.vy *= drag; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx / r * dt; }
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01; if (d >= 2 * r) continue; const nx = dx / d, ny = dy / d, push = (2 * r - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const k = v * .8; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k; } }
      for (const b of balls) { const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), far = R - r - 2; if (d > far) { const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x = cx + nx * far; b.y = cy + ny * far; if (v > 0) { b.vx -= nx * v * 1.55; b.vy -= ny * v * 1.55; } } }
    }
    function ball(b, s = r) { x.beginPath(); x.arc(b.x, b.y, s, 0, 7); x.fillStyle = paintOf(b.v); x.fill(); x.save(); x.translate(b.x, b.y); x.rotate(Math.sin(b.a) * .5); x.fillStyle = '#fff'; x.font = font(b.v); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.v, 0, r * .06); x.restore(); }
    function paint() { x.clearRect(0, 0, W, H); if (!R) return; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#e7ebf3'; x.fill(); x.beginPath(); x.moveTo(cx - r * 1.5, cy + R * .97); x.lineTo(cx + r * 1.5, cy + R * .97); x.lineTo(cx + r * 1.25, cy + R * DROP); x.lineTo(cx - r * 1.25, cy + R * DROP); x.closePath(); x.fillStyle = '#cfd6e4'; x.fill(); balls.forEach(b => ball(b)); }
    function loop(t) { const dt = Math.min(.033, (t - before) / 1000 || .016); before = t; for (let i = 0; i < 4; i++) step(dt / 4); paint(); if (mix || balls.some(b => Math.hypot(b.vx, b.vy) > R * .06)) run = requestAnimationFrame(loop); else run = 0; }
    const stir = v => { mix = v; if (v && !run) { before = performance.now(); run = requestAnimationFrame(loop); } };
    // 뽑힌 번호의 공을 통에서 뺀다. 담긴 40개에 없던 번호면 맨 아래 공이 그 번호를 단다
    function out(v) { let i = balls.findIndex(b => b.v === v); if (i < 0) i = balls.reduce((m, b, k) => b.y > (balls[m]?.y ?? -1) ? k : m, 0); if (S.again || !balls.length) return; balls.splice(i, 1); }

    // ---- 결과 ----
    const show = v => { const e = el('span', 'num-ball', v); e.style.setProperty('--c', paintOf(v)); e.style.setProperty('--w', Math.max(2, String(v).length)); return e; };
    const grade = n => n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : n < 13 ? 4 : n < 41 ? 5 : 6;
    function result(list, k = list.length) { const box = $('got'); box.dataset.size = grade(k); box.replaceChildren(...(S.sort && !going ? [...list].sort((a, b) => a - b) : list).map(show)); if (!list.length && !going) { const e = el('span', 'num-ball is-empty', '?'); e.setAttribute('aria-hidden', 'true'); box.append(e); } }
    function face() {
      const n = rest(), many = Math.min(S.n, S.again && n ? S.n : n), done = S.seen.length > 0; const say = $('say'); say.textContent = going ? '뽑는 중' : why ? why : !n ? '번호가 모두 나왔어요' : S.again ? `${S.from}부터 ${S.to}까지에서 ${S.n}개를 뽑아요` : done ? `남은 번호 ${n.toLocaleString()}개` : `번호 ${n.toLocaleString()}개에서 ${many}개를 뽑아요`;
      const word = going ? '결과 바로 보기' : done && !S.again ? many > 1 ? `이어서 ${many}개 뽑기` : '이어서 뽑기' : done ? '또 뽑기' : many > 1 ? `${many}개 뽑기` : '뽑기'; $('go').querySelector('[data-t]').textContent = word; $('go').hidden = !going && !why && !n; $('go').disabled = !!why; $('reset').hidden = !done || going; $('reset').classList.toggle('ds-button--primary', !n && !why); $('reset').classList.toggle('ds-button--secondary', !!n || !!why);
      for (const id of ['copy', 'rows', 'image']) $(id).hidden = !done || going; if (S.last.length < 2) $('rows').hidden = true; const cp = $('copy').querySelector('[data-t]'); if (!cp.dataset.was) cp.textContent = S.last.length < 2 ? '복사' : '쉼표로 복사'; else cp.dataset.was = S.last.length < 2 ? '복사' : '쉼표로 복사'; const old = S.seen.slice(0, S.seen.length - S.last.length); $('box-seen').hidden = !old.length; $('seen').replaceChildren(...old.slice(-300).map(v => el('li', '', v))); $('seen-say').textContent = `앞에 나온 번호 ${old.length}개`;
      $('ban-say').textContent = bans.bad.length ? `'${bans.bad[0]}' 부분은 숫자가 아니라서 넘어갔어요` : bans.out.size ? `${bans.out.size.toLocaleString()}개를 빼고 뽑아요` : ''; for (const e of form.querySelectorAll('#set :is(input,button)')) e.disabled = going;
    }
    async function go() {
      if (going) { hurry = true; return; } if (why || !rest()) return; const list = draw(pool()); if (!list.length) return; S.last = list; S.seen.push(...list); if (S.seen.length > 20000) S.seen = S.seen.slice(-20000); save();
      if (D.still()) { load(); result(list); return face(); } going = true; hurry = false; face(); result([], list.length);
      // 한 개면 2초쯤, 많아도 모두 6초 안에
      const each = Math.max(90, Math.min(900, 5000 / list.length)), nap = async ms => { for (let t = 0; t < ms && !hurry; t += 40) await wait(40); }; stir(1); await nap(1100);
      for (const v of list) { if (hurry) break; stir(.7); await nap(each * .35); out(v); const e = show(v); $('got').append(e); const a = can.getBoundingClientRect(), b = e.getBoundingClientRect(), dx = a.left + cx - b.left - b.width / 2, dy = a.top + cy + R * DROP - b.top - b.height / 2, k = r * 2 / b.height, turn = dx > 0 ? -1 : 1;
        e.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${-360 * turn}deg) scale(${k})` }, { transform: `translate(${dx * .8}px,0) rotate(${-250 * turn}deg) scale(${Math.min(1, k * 1.6)})`, offset: .35, easing: 'ease-out' }, { transform: 'none' }], { duration: Math.max(260, each * .8), easing: 'ease-in' }); await nap(each * .65); }
      stir(0); going = false; result(list); if (hurry) load(); face();
    }
    function reset() { if (going) return; S.seen = []; S.last = []; save(); result([]); load(); face(); }
    const sorted = () => S.sort ? [...S.last].sort((a, b) => a - b) : S.last;
    // 저장하는 그림: 범위와 뽑은 때를 함께 적는다
    async function picture() {
      const list = sorted().slice(0, 100), c = el('canvas'), g = c.getContext('2d'), cols = list.length < 4 ? list.length : list.length < 13 ? Math.min(4, list.length) : list.length < 41 ? 6 : 10, s = Math.min(300, 960 / cols), lines = Math.ceil(list.length / cols), when = new Date().toLocaleString('ko-KR', { dateStyle: 'long', timeStyle: 'short' }), head = `${S.from}부터 ${S.to}까지에서 ${S.last.length}개`; c.width = 1080; c.height = Math.max(1080, 380 + lines * s); await D.ready(list.join('') + head + when + '도구팡tool.pangpang.me오전오후');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1c2742'; g.font = D.font(56, 700); g.fillText(head, 540, 120); const top = 190 + (c.height - 290 - lines * s) / 2;
      list.forEach((v, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, list.length - row * cols), px = 540 + (i % cols - (inRow - 1) / 2) * s, py = top + (row + .5) * s; g.beginPath(); g.arc(px, py, s * .44, 0, 7); g.fillStyle = paintOf(v); g.fill(); g.fillStyle = '#fff'; g.font = D.font(s * Math.min(.42, 1.15 / String(v).length), 700); g.fillText(v, px, py + s * .02); });
      g.fillStyle = '#667080'; g.font = D.font(26, 400); g.fillText(`${when}   도구팡 tool.pangpang.me`, 540, c.height - 60); return c;
    }

    // ---- 넣기 ----
    const whole = id => { const s = $(id).value.trim(); return /^\d{1,6}$/.test(s) ? Number(s) : null; };
    function read(e) {
      const a = whole('from'), b = whole('to'), n = whole('n'); why = a === null || b === null ? `0부터 ${TOP.toLocaleString()}까지의 숫자를 넣어 주세요` : a > b ? '끝 번호가 처음 번호보다 작아요' : !n || n > MOST ? `한 번에 1개부터 ${MOST.toLocaleString()}개까지 뽑을 수 있어요` : '';
      S.again = $('again').checked; S.sort = $('sort').checked; S.ban = $('ban').value.slice(0, 2000); const moved = a !== S.from || b !== S.to; if (!why) Object.assign(S, { from: a, to: b, n }); if (!why && (moved || e?.target?.id === 'again')) { S.seen = []; S.last = []; result([]); }
      bans = ban(S.ban, S.from, S.to); for (const c of $('chips').children) c.setAttribute('aria-pressed', S.from === 1 && +c.dataset.to === S.to); save(); if (e?.target?.id === 'sort') result(S.last); else if (e?.target?.id !== 'n') load(); face();
    }
    for (const id of ['from', 'to', 'n', 'ban']) $(id).value = S[id]; for (const id of ['again', 'sort']) $(id).checked = S[id]; form.addEventListener('input', read);
    $('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('from').value = 1; $('to').value = b.dataset.to; read(); });
    $('go').addEventListener('click', go); can.addEventListener('click', go); $('reset').addEventListener('click', reset);
    $('copy').addEventListener('click', e => D.copy(e.currentTarget, sorted().join(', '))); $('rows').addEventListener('click', e => D.copy(e.currentTarget, sorted().join('\n'))); $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), '뽑은 숫자.png'); });
    // 크게 보기. 전체 화면을 못 쓰는 아이폰은 쪽 위에 덮는다
    const big = v => { full = v; board.classList.toggle('is-full', v); document.documentElement.classList.toggle('num-lock', v); $('full').querySelector('[data-t]').textContent = v ? '작게 보기' : '크게 보기'; };
    const toggle = async () => { if (full) { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); return big(false); } if (document.fullscreenEnabled) await board.requestFullscreen().catch(() => {}); big(true); };
    $('full').addEventListener('click', toggle); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && full) big(false); });
    addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button')?.blur(); });
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,summary,a,button')) return; if (e.key === ' ') { e.preventDefault(); if (!e.repeat) go(); } else if (e.code === 'KeyF') { if (!e.repeat) toggle(); } else if (e.key === 'Escape' && full) toggle(); });
    new ResizeObserver(size).observe(can); read(); result(S.last); size();
  };
  root.RandomNumber = api;
})(globalThis);
