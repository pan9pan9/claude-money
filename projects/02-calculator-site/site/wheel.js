// 돌림판. 나올 칸을 먼저 고르게 뽑고, 그 칸이 화살표에 오도록 돌린다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw, MAX = 100;
  // '피자*2'는 칸이 2배. 나머지는 1칸
  function item(line) { const m = /^(.+?)\s*[*×]\s*(\d{1,3})$/.exec(line), n = m ? Number(m[2]) : 1; return m && n > 0 ? { name: m[1], n } : { name: line, n: 1 }; }
  const total = items => items.reduce((a, i) => a + i.n, 0);
  // 칸마다 [시작, 끝]. 한 바퀴가 1
  function slices(items) { const all = total(items); let at = 0; return items.map(i => [at / all, (at += i.n) / all]); }
  // 화살표는 맨 위(0)에 있고 판은 시계 방향으로 돈다. deg만큼 돌았을 때 화살표가 가리키는 칸
  const under = (items, deg) => { const f = 1 - ((deg % 360) + 360) % 360 / 360; return slices(items).findIndex(([a, b]) => f >= a && f < b); };
  // 무엇이 나올지 고르고, 지금(now) 각도에서 여섯 바퀴 넘게 돌아 그 칸에 서는 각도. 금 위에는 서지 않는다
  function spin(items, now = 0) {
    let k = D.pick(total(items)), index = 0; while (k >= items[index].n) k -= items[index++].n;
    const [a, b] = slices(items)[index], stop = (1 - (a + (b - a) * (.08 + .84 * D.pick(10001) / 10000))) * 360;
    return { index, deg: now + 2160 + (stop - now % 360 + 360) % 360 };
  }
  const read = o => Array.isArray(o?.w) && o.w.length > 1 && o.w.length <= MAX && o.w.every(s => typeof s === 'string' && s.trim() && s.length <= 60) ? o.w : null;
  const api = { MAX, item, slices, under, spin, read };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), SAMPLE = ['김치찌개', '돈가스', '초밥', '쌀국수', '햄버거', '샐러드'], KEY = 'wheel', face = $('face');
    let list = SAMPLE, items = [], deg = 0, last = -1, going = false, before = null, seen = [], given = false;
    // 판 그리기. r은 반지름, 가운데가 (0, 0)
    function draw(x, r) {
      const parts = slices(items), n = items.length;
      items.forEach((it, i) => {
        const [a, b] = parts[i].map(f => f * Math.PI * 2 - Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, a, b); x.closePath(); x.fillStyle = D.color(i, n); x.fill(); if (n > 1) { x.strokeStyle = '#fff'; x.lineWidth = r / 130; x.stroke(); }
        const px = Math.min(r * .13, (b - a) * r * .62); if (px < r * .022) return;
        x.save(); x.rotate((a + b) / 2); x.font = D.font(px); x.fillStyle = '#fff'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(D.fit(x, it.name, r * .64), r * .94, 0); x.restore();
      });
    }
    function paint() { const s = face.clientWidth * Math.min(3, devicePixelRatio || 1); if (!s) return; face.width = face.height = s; const x = face.getContext('2d'); x.translate(s / 2, s / 2); draw(x, s / 2); face.style.transform = `rotate(${deg}deg)`; }
    const parse = () => { items = list.map(item); }, store = () => { if (!given) D.keep(KEY, before || list); };
    function show() {
      const won = last >= 0; $('spin').disabled = going || items.length < 2; $('acts').hidden = !won || going; $('minus').hidden = items.length < 3;
      $('say').textContent = going ? '돌아가는 중' : won ? items[last].name : items.length < 2 ? '항목을 두 개 이상 넣어 주세요' : `${items.length}개 가운데 하나를 뽑아요`; $('say').classList.toggle('is-big', won && !going);
      $('seen').replaceChildren(...seen.map(s => { const li = document.createElement('li'); li.textContent = s; return li; })); $('box-seen').hidden = !seen.length; $('reset').querySelector('[data-t]').textContent = before ? '뺀 항목 되돌리기' : '기록 지우기';
    }
    const render = () => { parse(); paint(); show(); D.ready(items.map(i => i.name).join('')).then(() => { if (!going) paint(); }); };
    async function go() {
      if (going || items.length < 2) return; const r = spin(items, deg % 360), from = deg % 360; going = true; last = -1; show();
      const move = face.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${r.deg}deg)` }], { duration: D.still() ? 0 : 4600, easing: 'cubic-bezier(.12,.62,.08,1)', fill: 'forwards' });
      await move.finished; deg = r.deg % 360; face.style.transform = `rotate(${deg}deg)`; move.cancel(); going = false; last = r.index; seen.push(items[last].name); show();
    }
    async function picture() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), name = items[last].name; c.width = 1080; c.height = 1320; await D.ready(name + items.map(i => i.name).join('') + '도구팡tool.pangpang.me');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, 1320); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1c2742'; x.font = D.font(84); x.fillText(D.fit(x, name, 960), 540, 110);
      x.save(); x.translate(540, 730); x.rotate(deg * Math.PI / 180); draw(x, 470); x.restore(); x.beginPath(); x.arc(540, 730, 60, 0, 7); x.fillStyle = '#fff'; x.fill();
      x.beginPath(); x.moveTo(505, 215); x.lineTo(575, 215); x.lineTo(540, 300); x.closePath(); x.fillStyle = '#171717'; x.strokeStyle = '#fff'; x.lineWidth = 8; x.lineJoin = 'round'; x.stroke(); x.fill();
      x.fillStyle = '#737373'; x.font = D.font(24, 400); x.fillText('도구팡 tool.pangpang.me', 540, 1270); return c;
    }
    document.querySelector('form').addEventListener('input', e => { if (e.target.id !== 'names') return; list = D.names(e.target.value, MAX); before = null; last = -1; given = false; D.forget(); store(); render(); });
    $('names').addEventListener('focus', () => { if (list === SAMPLE) $('names').select(); });
    $('spin').addEventListener('click', go); face.addEventListener('click', go);
    $('minus').addEventListener('click', () => { before ||= list; list = list.filter((_, i) => i !== last); last = -1; $('names').value = list.join('\n'); render(); go(); });
    $('reset').addEventListener('click', () => { if (going) return; if (before) { list = before; before = null; $('names').value = list.join('\n'); } seen = []; last = -1; render(); });
    $('link').addEventListener('click', e => D.link(e.currentTarget, '돌림판', { w: before || list }));
    $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), '돌림판 결과.png'); });
    new ResizeObserver(() => { if (!going) paint(); }).observe(face);
    D.setup(); const got = read(D.given()), kept = read({ w: D.kept(KEY) }); if (got) { given = true; list = got; } else if (kept) list = kept;
    $('names').value = list.join('\n'); render();
  };
  root.Wheel = api;
})(globalThis);
