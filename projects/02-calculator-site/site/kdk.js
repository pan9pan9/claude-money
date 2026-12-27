// KDK 방식 복식 대진표: 짝을 바꿔 가며 한 사람이 4경기(또는 3경기)를 치고, 개인 승수와 게임차로 순위를 매긴다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw, MIN = 4, MAX = 16;
  // '인원-코트': 경기마다 번호 넷(앞 둘이 한 편). 뒤의 -3은 한 사람 3경기. 10은 a, 16은 g. make-kdk.js로 계산했다
  const TABLE = {
    '4-1-3': '1234 1423 1324',
    '5-1': '2534 1524 1345 1423 1235',
    '6-1': '2456 1634 1325 1546 2635 1423',
    '7-1': '2537 1634 1745 2736 1423 4657 1526',
    '8-1-3': '1827 3645 1625 2847 3856 1734',
    '8-2-3': '1827 3645 1548 2637 1735 2846',
    '8-1': '1827 3645 1625 1734 2846 1538 2637 4758',
    '8-2': '1827 3645 1548 2637 3847 1625 1735 2846',
    '9-1': '2947 5968 1634 1827 3957 2846 1756 2435 1938',
    '9-2': '2946 1735 3645 1827 1956 2837 6978 1524 3849',
    '10-1': '2745 1937 4856 6a79 3847 1625 1a46 2a39 1829 3a58',
    '10-2': '1726 495a 2534 6a78 3748 1a29 1938 2a56 3967 1845',
    '11-1': '1839 2b58 1956 3a4b 3857 1a28 2634 697b 4a59 2a67 1b47',
    '11-2': '2a47 1938 1856 2b3a 4967 3b58 4a59 1b27 687a 1324 5b69',
    '12-1-3': '7b8a 1c2b 3645 6978 2c4a 1b56 1734 5c89 2a39',
    '12-2-3': '8c9b 2635 4a5b 1728 4967 1c3a 3b59 2c68 1a47',
    '12-3-3': '1836 2c79 4b5a 1c2b 3957 4a68 2938 5c6a 1b47',
    '12-1': '1837 4b67 1c58 1a29 3c4a 5c7b 2b48 1946 8b9a 3a57 2c69 2635',
    '12-2': '3b57 2c49 4a67 1c38 1a2b 5968 2937 4c5b 1847 3c6a 1b69 2a58',
    '12-3': '1b68 2947 3c5a 1845 2c39 6b7a 1c67 2a58 3b49 798a 1623 4b5c',
    '13-1': '2a39 1c67 4c5a 3d6b 2956 7c8b 1735 1b49 6a78 1d2c 3b58 2d4a 4d89',
    '13-2': '1d67 3b59 6a7c 2d48 1c58 3a4b 1723 6d9b 7a89 4d5c 2a56 1b4c 2839',
    '13-3': '2c5d 3948 1b67 5c6b 2937 1d8a 6c89 2d4b 1a35 3d57 4a68 192b 4c7a',
    '14-1': '1739 3e5d 8c9b 4d6a 2837 1946 5e8b 7eac 3d4c 2e69 1d5b 6c8a 2745 1b2a',
    '14-2': '3c5b 1e2a 6d8a 4b79 1c39 4d5e 2e78 3b6a 7d9c 1b58 293a 4e6c 1d67 2845',
    '14-3': '2e4c 6d8a 1b39 4e9a 1d2c 3857 6e7d 2b5a 3c89 5967 2d3b 1c4a 4b78 1e56',
    '15-1': '7c8b 1f69 1c2a 4e5d 3b68 7fad 1e3c 2856 4f7b 6d9c 1a48 3d5b 2947 2f3e 5e9a',
    '15-2': '1f2d 4e89 3a67 9fbc 2856 4d7b 3f8a 1e4c 5d6c 7a9b 1b58 2e3d 2c4a 1936 5f7e',
    '15-3': '6c7b 2e4d 3f8a 7c9e 4a68 1f5d 2867 1d3b 5f9c 1946 2735 afbe 5e8b 3d4c 1a29',
    '16-1-3': '3d78 9gbe 2f8a 3e5c 4d6b 1g7a 8f9e 2d3c 4b5a 1726 1c49 5g6f',
    '16-2-3': '1d3b 8f9e 6gac 1524 3c78 aebd 1956 2g4f 7a89 3d4c 2f6b 5g7e',
    '16-3-3': '7eab 4f6d 1928 2f3e 5c7a 8gbd 6g8e 1f4c 3957 1d59 2g6c 3b4a',
    '16-4-3': '1827 3645 becd 9gaf 4f8b 1g3e 2d69 5c7a 1e5a 6b89 3g7c 2f4d',
    '16-1': 'agbe afcd 2g5d 3e89 6fab 4c78 1e2d 3g4f 5c6b 1g8a 7d9b 2e3c 4856 1f79 1735 2946',
    '16-2': '3g6d 1f5b 2e4d 5g9a 1c67 2f89 3d4b agce 7g8f 1a29 2536 cfde 8c9b 1734 5a78 4e6b',
    '16-3': '4g9a 1f3b 5e6d 3d8b 4f7c 1g2e 6e9c 1d7a 2845 2g6f 8cab 3957 9gbd 3f4e 1a56 2c78',
    '16-4': '8b9c 1g5d 3f4e 2a67 2d5a 3g8c 1e69 4f7b 1f2c 3e5b 6d78 4g9a 7a89 5g6f 1d3b 2e4c',
  };
  const courtsOf = (n, courts) => Math.min(courts, Math.floor(n / 4));
  // 한 사람이 치는 경기 수. 3경기는 4의 배수일 때만 나누어떨어지고, 4명은 짝이 셋뿐이라 늘 3경기
  const perOf = (n, per) => n === 4 ? 3 : n % 4 ? 4 : per;
  // 경기 목록: { round, court, a: [사람, 사람], b: [사람, 사람] }. 모두 0부터 센다
  function plan(n, courts, per = 4) {
    const c = courtsOf(n, courts);
    return TABLE[`${n}-${c}${perOf(n, per) === 3 ? '-3' : ''}`].split(' ').map((s, i) => { const [p, q, r, t] = [...s].map(x => parseInt(x, 17) - 1); return { round: Math.floor(i / c), court: i % c, a: [p, q], b: [r, t] }; });
  }
  // 순위: 승수, 그다음 게임차. 둘 다 같으면 같은 순위
  function rank(games, scores, n) {
    const t = Array.from({ length: n }, (_, who) => ({ who, win: 0, draw: 0, lose: 0, diff: 0 }));
    games.forEach((g, i) => { const s = scores[i]; if (!s) return; for (const [team, x, y] of [[g.a, s[0], s[1]], [g.b, s[1], s[0]]]) for (const who of team) { t[who].diff += x - y; t[who][x > y ? 'win' : x < y ? 'lose' : 'draw']++; } });
    t.sort((x, y) => y.win - x.win || y.diff - x.diff || x.who - y.who);
    t.forEach((r, i) => { const p = t[i - 1]; r.rank = p && p.win === r.win && p.diff === r.diff ? p.rank : i + 1; }); return t;
  }
  // 그 사람의 다음 경기와, 같은 코트에서 그 앞에 남은 경기 수
  function next(games, scores, who) {
    const i = games.findIndex((g, k) => !scores[k] && (g.a.includes(who) || g.b.includes(who))); if (i < 0) return null;
    const g = games[i], mine = g.a.includes(who) ? g.a : g.b, foes = mine === g.a ? g.b : g.a;
    return { i, court: g.court, mate: mine.find(x => x !== who), foes, before: games.filter((o, k) => k < i && o.court === g.court && !scores[k]).length };
  }
  // 카톡 명단: '토요일 참석자' 같은 줄은 빼고, 한 줄에 이어 쓴 이름과 번호도 나눈다. 같은 이름은 (2)를 붙인다
  function people(text) {
    const lines = text.split(/\r?\n/), head = l => /참석|명단|요일|모임|대회|정모|\d+\s*[월일시]/.test(l) && !/[,，、]/.test(l) || /[:：]\s*$/.test(l), kept = lines.filter(l => !head(l)), seen = new Map();
    const parts = (kept.some(l => l.trim()) ? kept : lines).flatMap(l => l.replace(/(^|[\s,，、])\d{1,2}\s*[.)]\s*(?=\D)/g, '$1,').split(/[\t,;，、]+/)).map(s => s.replace(/^\s*(\d{1,2}\s+|[-•·*]\s*)(?=\D)/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    return parts.flatMap(s => { const w = s.split(' '); return w.length > 1 && w.every(x => /^[가-힣]{2,4}$/.test(x)) ? w : [s]; }).map(s => [...s].slice(0, 16).join('').trim()).map(s => { const k = (seen.get(s) || 0) + 1; seen.set(s, k); return k > 1 ? `${s}(${k})` : s; });
  }
  // 새 명단이 치던 대진과 같은 사람들인지. 이름을 고치거나 두 명까지 바꿔 넣은 것이면 점수를 남긴다
  const same = (was, names) => was.length === names.length && (list => list.length <= 2 && list.every(s => !was.includes(s)))(names.filter((s, i) => s !== was[i]));
  // 링크로 받은 내용은 남이 보낸 것이라 모양이 맞을 때만 쓴다
  function read(o) {
    const n = o?.n?.length, ok = v => v === 0 || Array.isArray(v) && v.length === 2 && v.every(x => Number.isInteger(x) && x >= 0 && x <= 7);
    if (!Array.isArray(o?.n) || !(n >= MIN && n <= MAX) || !o.n.every(s => typeof s === 'string' && s && s.length <= 30) || ![1, 2, 3, 4].includes(o.c) || ![4, 6].includes(o.g) || ![3, 4].includes(o.p) || !Array.isArray(o.s) || o.s.length !== n * perOf(n, o.p) / 4 || !o.s.every(ok)) return null;
    return { names: o.n, courts: o.c, game: o.g, per: o.p, scores: o.s.map(v => v || null) };
  }
  const signed = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0', ro = n => [0, 3, 6].includes(n) ? '으로' : '로';
  const api = { MIN, MAX, TABLE, plan, rank, next, people, same, read, courtsOf, perOf, signed };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), KEY = 'kdk', SAMPLE = ['김민수', '박지훈', '이수진', '최영호', '정미경', '한동석', '오세라', '윤태식'];
    const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    // names는 고치는 중인 명단, live는 치고 있는 대진 { names, courts, game, per, scores }
    let names = [], live = null, games = [], given = false, me = -1, at = -1, pad = [-1, -1];
    const num = id => Number($(id).value), two = t => t.map(i => live.names[i]), many = () => courtsOf(live.names.length, live.courts);
    const pack = () => ({ n: live.names, c: live.courts, g: live.game, p: live.per, s: live.scores.map(s => s || 0) });
    const store = () => given ? history.replaceState({ made: D.pack(pack()), me }, '') : D.keep(KEY, { text: $('names').value, names, courts: num('courts'), game: num('game'), per: num('per'), live: live && pack(), me });
    const seg = (id, v) => { $(id).value = v; document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v))); };

    // 명단
    function roster() {
      const n = names.length, ok = n >= MIN && n <= MAX, per = ok && perOf(n, num('per')); $('found').textContent = !n ? '' : ok ? `${n}명 찾았어요` : n > MAX ? `${n}명이에요. ${MAX}명까지 할 수 있어요` : `${n}명이에요. ${MIN}명부터 할 수 있어요`;
      $('found-box').hidden = !n; $('sample').hidden = !!n; $('mix').hidden = n < 2; $('make').disabled = !ok; $('box-per').hidden = !ok || n % 4 > 0 || n === 4; $('sum').textContent = ok ? `한 사람 ${per}경기, 모두 ${n * per / 4}경기` : '';
      $('who').replaceChildren(...names.map((s, i) => { const e = make('li'); e.append(make('span', '', i + 1), make('b', '', s)); return e; }));
      $('few').textContent = ok && num('courts') > courtsOf(n, 4) ? `${n}명은 한 번에 ${courtsOf(n, 4)}면까지 써요.` : '';
    }

    // 경기 목록
    function team(t, won, lost) { const e = make('span', 'kdk-team' + (won ? ' is-won' : lost ? ' is-lost' : '')); t.forEach(i => e.append(make('b', i === me ? 'is-me' : '', live.names[i]))); return e; }
    const where = (g, i) => many() > 1 ? `${g.round + 1}라운드 ${g.court + 1}코트` : `${i + 1}경기`;
    function list() {
      const c = many(), done = live.scores.filter(Boolean).length, now = new Set(), out = []; let round = -1; for (let k = 0; k < c; k++) now.add(games.findIndex((g, j) => g.court === k && !live.scores[j]));
      games.forEach((g, i) => {
        if (c > 1 && g.round !== round) { round = g.round; out.push(make('h3', '', `${round + 1}라운드`)); }
        const s = live.scores[i], b = make('button', 'kdk-game' + (now.has(i) ? ' is-now' : '')), no = make('span', 'kdk-no', c > 1 ? `${g.court + 1}코트` : `${i + 1}경기`), mark = make('span', 'kdk-score'); b.type = 'button';
        if (now.has(i)) no.append(make('em', '', '지금')); mark.append(...s ? [make('b', '', s[0]), ' : ', make('b', '', s[1])] : [make('i', '', now.has(i) ? '점수 넣기' : '대')]);
        b.append(no, team(g.a, s && s[0] > s[1], s && s[0] < s[1]), mark, team(g.b, s && s[1] > s[0], s && s[1] < s[0]));
        b.setAttribute('aria-label', `${where(g, i)}, ${two(g.a).join(', ')} 대 ${two(g.b).join(', ')}, ${s ? `${s[0]} 대 ${s[1]}, 점수 고치기` : '점수 넣기'}`); b.addEventListener('click', () => open(i)); out.push(b);
      });
      $('games').replaceChildren(...out); $('left').textContent = done === games.length ? '모두 끝났어요' : done ? `${games.length}경기 중 ${done}경기 끝` : `모두 ${games.length}경기`;
    }
    function table() {
      const t = rank(games, live.scores, live.names.length), draw = t.some(r => r.draw); $('rank-title').textContent = live.scores.every(Boolean) ? '최종 순위' : '지금 순위'; $('rank-box').hidden = !live.scores.some(Boolean); $('draw-col').hidden = !draw;
      $('rank').replaceChildren(...t.map(r => { const e = make('tr', r.who === me ? 'is-me' : ''), th = make('th', '', live.names[r.who]); th.scope = 'row'; e.append(make('td', '', r.rank), th, make('td', '', r.win)); if (draw) e.append(make('td', '', r.draw)); e.append(make('td', '', r.lose), make('td', '', signed(r.diff))); return e; }));
      return t;
    }
    const tally = r => `${r.win}승 ${r.draw ? r.draw + '무 ' : ''}${r.lose}패`;
    // 내 다음 경기
    function mine(t) {
      $('me').replaceChildren(new Option('내 이름 고르기', ''), ...live.names.map((s, i) => new Option(s, i))); $('me').value = me < 0 ? '' : me; $('mine').hidden = me < 0; if (me < 0) return;
      const g = next(games, live.scores, me), r = t.find(x => x.who === me); $('mine-when').textContent = !g ? '경기를 모두 마쳤어요' : g.before ? `앞에 ${g.before}경기 남았어요` : '지금 칠 차례예요';
      $('mine-where').textContent = g ? many() > 1 ? `${g.court + 1}코트` : `${g.i + 1}경기` : `${t.filter(x => x.rank === r.rank).length > 1 ? '공동 ' : ''}${r.rank}위`;
      $('mine-team').hidden = !g; $('mine-sum').hidden = !!g; $('mine-sum').textContent = `${tally(r)}, 게임차 ${signed(r.diff)}`; if (g) { $('mine-mate').textContent = live.names[g.mate]; $('mine-foes').textContent = two(g.foes).join(', '); }
    }
    function show() {
      list(); mine(table()); $('say').textContent = given ? '받은 대진표예요. 여기서 넣은 점수는 이 화면에만 남아요.' : live.scores.some(Boolean) ? '점수가 바뀌면 링크를 다시 보내 주세요.' : '경기를 누르면 점수를 넣을 수 있어요.';
      $('edit').querySelector('[data-t]').textContent = given ? '새 대진표' : '명단 고치기';
    }
    function view(play) { $('play').hidden = !play; $('setup').hidden = play; if (play) { games = plan(live.names.length, live.courts, live.per); show(); } else roster(); }

    // 점수 넣기 창
    function open(i) {
      const g = games[at = i], s = live.scores[i]; pad = s ? [...s] : [-1, -1]; $('pad-title').textContent = where(g, i); $('pad-clear').hidden = !s; const top = live.game === 6 ? 7 : 5;
      [g.a, g.b].forEach((t, k) => { $('pad-n' + k).textContent = two(t).join(', '); $('pad-k' + k).style.setProperty('--n', (top + 1) / 2); $('pad-k' + k).replaceChildren(...Array.from({ length: top + 1 }, (_, v) => { const b = make('button', '', v); b.type = 'button'; b.setAttribute('aria-label', `${two(t).join(', ')} ${v}게임`); b.addEventListener('click', () => { pad[k] = v; keys(); }); return b; })); });
      keys(); $('pad').showModal(); $('pad-title').focus();
    }
    function keys() {
      const ready = pad[0] >= 0 && pad[1] >= 0, b = $('pad-save'); [0, 1].forEach(k => { $('pad-w' + k).hidden = !(ready && pad[k] > pad[1 - k]); [...$('pad-k' + k).children].forEach((e, v) => e.setAttribute('aria-pressed', v === pad[k])); });
      b.disabled = !ready; b.textContent = !ready ? '두 팀 점수를 눌러 주세요' : pad[0] === pad[1] ? `${pad[0]} 대 ${pad[1]}, 무승부로 저장` : `${pad[0]} 대 ${pad[1]}${ro(pad[1])} 저장`;
    }
    const put = v => { live.scores[at] = v; $('pad').close(); store(); show(); $('games').querySelectorAll('.kdk-game')[at].focus({ preventScroll: true }); };
    $('pad-save').addEventListener('click', () => put([...pad])); $('pad-clear').addEventListener('click', () => put(null)); $('pad-close').addEventListener('click', () => $('pad').close()); $('pad').addEventListener('click', e => { if (e.target === $('pad')) $('pad').close(); });

    // 단추와 칸
    const form = $('setup'), type = () => { names = people($('names').value); roster(); store(); };
    form.addEventListener('submit', e => e.preventDefault()); $('names').addEventListener('input', type); form.addEventListener('input', e => { if (e.target.id !== 'names') { roster(); store(); } });
    $('sample').addEventListener('click', () => { $('names').value = SAMPLE.join('\n'); type(); }); $('mix').addEventListener('click', () => { names = D.shuffle(names); roster(); store(); });
    $('make').addEventListener('click', () => {
      const now = { names: [...names], courts: courtsOf(names.length, num('courts')), game: num('game'), per: perOf(names.length, num('per')) }, keep = live && live.courts === now.courts && live.per === now.per && same(live.names, names);
      if (!keep && live?.scores.some(Boolean) && !confirm('넣은 점수가 지워져요. 대진표를 새로 만들까요?')) return;
      if (!keep || me >= names.length) me = -1; live = { ...now, scores: keep ? live.scores : Array(names.length * now.per / 4).fill(null) }; store(); view(true); scrollTo({ top: 0 });
    });
    $('edit').addEventListener('click', () => { if (given) { given = false; D.forget(); load(); } else { names = [...live.names]; $('names').value = names.join('\n'); } view(false); scrollTo({ top: 0 }); });
    $('me').addEventListener('change', () => { me = $('me').value === '' ? -1 : num('me'); store(); show(); });
    const text = () => ['KDK 대진표', ...games.map((g, i) => { const s = live.scores[i]; return `${many() > 1 ? `${g.round + 1}R ${g.court + 1}코트` : `${i + 1}.`} ${two(g.a).join('·')} ${s ? s.join(':') : '대'} ${two(g.b).join('·')}`; }), ...live.scores.some(Boolean) ? ['', $('rank-title').textContent, ...rank(games, live.scores, live.names.length).map(r => `${r.rank}위 ${live.names[r.who]} ${tally(r)} (${signed(r.diff)})`)] : []].join('\n');
    $('copy').addEventListener('click', e => D.copy(e.currentTarget, text())); $('link').addEventListener('click', e => D.link(e.currentTarget, 'KDK 대진표', pack())); $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), 'KDK 대진표.png'); });

    // 대진과 순위를 한 장으로
    async function picture() {
      const c = document.createElement('canvas'), x = c.getContext('2d'), n = games.length, any = live.scores.some(Boolean), t = rank(games, live.scores, live.names.length), W = 1080, row = 76, top = 150, mid = top + n * row + 40;
      await D.ready(live.names.join('') + 'KDK 대진표코트경기지금최종순위승무패도구팡tool.pangpang.me0123456789R+−:·…'); c.width = W; c.height = mid + (any ? 80 + t.length * 60 : 0) + 90; x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.textBaseline = 'middle';
      const say = (s, px, py, size, fill = '#171717', align = 'left', weight = 600, wide = 0) => { x.font = D.font(size, weight); x.fillStyle = fill; x.textAlign = align; x.fillText(wide ? D.fit(x, s, wide) : s, px, py); }, line = y => { x.fillStyle = '#e5e5e5'; x.fillRect(60, y, W - 120, 2); };
      say('KDK 대진표', 60, 78, 48, '#1c2742');
      games.forEach((g, i) => { const y = top + i * row + row / 2, s = live.scores[i]; line(top + i * row); say(many() > 1 ? `${g.round + 1}R ${g.court + 1}코트` : `${i + 1}경기`, 60, y, 26, '#525252', 'left', 400); say(two(g.a).join(' · '), 560, y, 32, s && s[0] < s[1] ? '#737373' : '#171717', 'right', 600, 330); say(s ? `${s[0]} : ${s[1]}` : ':', 625, y, 34, '#1c2742', 'center'); say(two(g.b).join(' · '), 690, y, 32, s && s[1] < s[0] ? '#737373' : '#171717', 'left', 600, 330); }); line(top + n * row);
      if (any) { say($('rank-title').textContent, 60, mid + 34, 36, '#1c2742'); t.forEach((r, i) => { const y = mid + 100 + i * 60; say(`${r.rank}위`, 60, y, 30); say(live.names[r.who], 200, y, 30, '#171717', 'left', 600, 400); say(tally(r), 820, y, 30, '#171717', 'right', 400); say(signed(r.diff), W - 60, y, 30, '#1c2742', 'right'); }); }
      say('도구팡 tool.pangpang.me', W - 60, c.height - 40, 22, '#737373', 'right', 400); return c;
    }

    const whose = v => Number.isInteger(v) && v >= 0 && live && v < live.names.length ? v : -1;
    function load() {
      const s = D.kept(KEY); $('names').value = typeof s?.text === 'string' ? s.text : ''; names = Array.isArray(s?.names) && s.names.every(v => typeof v === 'string') ? s.names : people($('names').value);
      seg('courts', [1, 2, 3, 4].includes(s?.courts) ? s.courts : 1); seg('game', s?.game === 4 ? 4 : 6); seg('per', s?.per === 3 ? 3 : 4); live = read(s?.live); me = whose(s?.me);
    }
    addEventListener('hashchange', () => { if (location.hash.startsWith('#s=')) location.reload(); });
    if (!(matchMedia('(pointer: coarse)').matches && navigator.share)) $('link').querySelector('[data-t]').textContent = '링크 복사';
    const got = read(D.given()); if (got) { given = true; live = got; me = whose(history.state?.me); } else load(); view(!!live);
  };
  root.Kdk = api;
})(globalThis);
