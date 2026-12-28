// KDK 방식 복식 대진표: 짝을 바꿔 가며 한 사람이 4경기(또는 3경기)를 치고, 개인 승수와 게임차로 순위를 매긴다
(root => {
  const D = typeof module !== 'undefined' ? require('./draw.js') : root.Draw, MIN = 4, MAX = 24;
  // '인원-코트': 경기마다 번호 넷(앞 둘이 한 편). 뒤의 -3은 한 사람 3경기. 10은 a, 16은 g, 24는 o. make-kdk.js로 계산했다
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
    '17-3': '8gae 3f6c 1b29 4h9a 1d58 2g7c 3h5e 4c6b 7f9d 5f8b 1e6a 2h3g 6879 2c4a 1g3d 4e5d 7hbf',
    '17-1': '1d59 3h7c 4g5e 2d68 bfce 2745 9hag 1836 9dbc 2g3f 6h9e 3c5a 4f8b 7e8d 1h2f 4b6a 1g7a',
    '17-2': '2d3a 5h6g 3g7c 9fbd 1e6a 2h4f 8hcd 1b57 2f69 3c5a 4h7e 1g8b cgdf 1634 798a 2e5b 4e89',
    '17-4': '3745 6gad bfce 1928 2a48 6d7b 5h9e 1g3f 4h8d 1c59 2f6a 7gbe 5d8a 6e9c 2h3g 1f4b 3h7c',
    '18-3': '2b56 3f8a 4h7d 1c58 7h9e 2i4g becf 1i9a 3g6d 5haf 4d6b 2738 4e89 7ibc 1h2g 5a69 cidf 1g3e',
    '18-1': '6i7h agbf 1i5f 9hce 1423 4d6b 7c8a 3f5d cieg 2d79 1h8b 1f4c 5a69 2h3g 4i9d 3e7b 8gae 2856',
    '18-2': '8h9g 4f6d 1e3d 4a5b 2e79 3c68 bhdf 1i4g 3h7c 2d5a 6g9e 2i8c 3a49 1b57 5i6h 1g2f 8ibe 7fac',
    '18-4': '7h8g 2b59 6iaf 1d3c 1e69 2g4d ahbf 3i8c 6f9c 3d4b 1i5g 2e78 6c7b 4g5f 8ead 2i3h 5h9e 1a47',
    '19-3': '2g5c 3i8d 6f9b 4f5e 1d2a 7j8h 1h4g 3e69 bjci 8g9f 2537 adbc difh 2846 1j7e 5hac 1b39 4j6g 7iae',
    '19-1': '3h7d 1g4e 5f8c 4967 2j3i agbf 5i6h 1827 3d4c 1j6f 7hae 9jch 6i8g 1f5b 2e4d 3g9a 5jbd 8eac 2i9b',
    '19-2': 'cjeh 6gab 2i5f 4d89 4iac 1h7b 2e3d 6j9g 1j8f 5i7h 1g4e 3c5a 9jbi 3746 2h8a cgdf 1625 3e8b 7f9d',
    '19-4': '1g9a 4h7f djei 2836 4jad 3i6f 1b57 9gce 1524 cieh 8dab 6j7g 3c5a 6h9d 1i8b 2g4f 5h8e 2j9c 3f7b',
    '20-1-3': '2h8b 3j6g 8kdf 2a57 4j9e 1h6c 2k3i 7g8f aibh 5k6j 1d49 agce 1937 bief 4d5c',
    '20-2-3': '2g3f 1k4h 5j6i 9dac 7h8g 4kbe 1c3a 9jdf 2i4g 6978 5kaf cjeh 1i6d 3e7b 2b58',
    '20-3-3': '5h6g 2938 1j7e aebd 9kch 4i7f 6k8i 1f3d 2j5g 7j8h agce 2b49 3iab 4d5c 1k6f',
    '20-3': '1756 2k4h 9jce 5d8a 2i3g 7jbf ckei 1f4d 6h9g 2h5e 3c78 akbj 3f6b 4g7d 8j9i 2e6a 4i5h 1k9c 1d3b 8gaf',
    '20-4-3': '2g4d 9hbf 7j8i 1e3c 4k8f 1d59 6b7a 2i3h 4f6d 1kab 2j7e 5g9c ajch 3856 ekgi',
    '20-1': 'akdh 2c3b djfh 6c8a 1i3g 7hbe 2j4i 8f9e 5c6d 1k7e 5gab 2h8c 3k4j 2d79 3i6f 1e5a 8jbg 7k9i 4g5f 1946',
    '20-2': '1j8c 2k5i 1b2a 3h6e 7f8d 9icg 5e9a 1k4h 2d3c 8jbg ejfi 4756 8hcd 3k7g 6jae 1f5b 2g4d 7i9h 6kbf 3a49',
    '20-4': '4b69 ajch 1e2d 3k8f 7f8e 2k5h 1j9b 3i4g 4h7e 5kag 8icd 2j6f 7k9i 2g8a 1h6c 3d5b 6g9c 4jad bief 1735',
    '21-3': '9kai 5l8h 2c67 ehfg 3b4a 1k8d flij 3957 2e4c cldk 1a56 8jbg 4g7d 3k9f 6h8e 4iac 1j3h 2f5b 6j7i 9leg 1d2b',
    '21-1': '4k6i 2j8d 4l8h 3e5c 1i9b 2a57 6g8f 3j4i 9kdh 1f2e 8lci 1l7f 4b5a 2h3g 6kce 9lbj 5f7d 1d3a ejgh 6c9a 7kbg',
    '21-2': '3d7a 1l4g 9kbi 2c68 3h5f dlej 4k7h 9gaf 2lbc 1i6d 1g3e 5a78 bfcd 8j9i 4l5k 6h7g 8ibe 2635 4h9c ajef 1k2j',
    '21-4': '1k3i 6lbg 7jaf 4958 5hbc 4iad 1827 9kef 1g4e bkcj 3d79 2l6h 5g8d 6c9a 2f3e hlij 3b4a 5j6i 2k7g 1l8f chde',
    '22-3': '1k2j 7eab fhgi 4k6i 5lcd 3m8g 2c3b 8hae 9jdf 1m7i 5g6e 2l4j 1b39 5kaf 4h8d 8lbi cmek 6f7d 2g7c 3j5h 1946 9mal',
    '22-1': '9jai 8lef 7m9k 5h6g 3b4a 1k9c 2j7e bldi 3k8f 4g7c 9meh 1634 2d5a 7jbf 4l5k 8mci 6had 1c2b 5g8e 2m3l fjgh 1i6d',
    '22-2': '5m9i 1634 4j7g 8lbh aebd 2f5c iljk 8h9g 1mbc 3f4e 1725 6kag emhj 4lcd 3iab 9mfg 1c67 2k8e 2d69 3l5i 8kdf 7jah',
    '22-4': '1l4i 9hbe 3a57 8kdf 4m7j 2k3l ahcg 5e6d 6j8i 7mch 1b2a 9lfg ekgj 1d69 3c4b 5i8f 3h9a 1e78 2m5k 4lbd cmgi 2j6f',
    '23-3': '1h5c 8nbk fmij 9ibg 1n3l 4d7a 2856 9kch 3f4e dlhi 6naj 1m7g 4c5b 3e8a 2k9d 7m9l 5nef 1g6b clfj 8gad 2i3h 4m6k 2j7e',
    '23-1': '5j9f 4857 3k6h 1d2c hnjl 4mag 5e7b 2i3h 2f89 7lai 1j4g 6kcd ameh 2n5k 9ibg 1a38 bmdl 6g7f 4jbc 8n9m elfk 1i6d 3nce',
    '23-2': '6hbc 2938 2n5k 1m4i 7jag 6lde 6m9k 3h5f 4c78 bjei 1h2g 3ncd 4kbd 9mal 2j6f 5i7g 8mdg 1e3c 4f9a 1n7h elfk 5nbi 8laj',
    '23-4': '5d6c 9kaj 1m2l 8nei 4l7i akfg 1e3b 6j8h 9nbl 7mdg 2c48 3h5f 2j3i 1ncd 5e9a 6m7k 1k4h 6lce 8iag bnfj 3g4d 2b57 9mfh',
    '24-1-3': '1mbc 3i6f 7kah 1n8g 2c59 3m4l 6jbd fogn 3e7a 1l5h 2m6i 8kcg 9ndj 4hab 2k8e 9ofi 5l7j 4ode',
    '24-2-3': '2k4h 7neg 1o5k 3h9c bogj 2m6i 8nal 7f9d 4e6c 1k3i amfh 2b58 doen 6j9g 7lai 1f4c 5m8j 3lbd',
    '24-3-3': '2j4g 5d7b 3oah 6n9k 8lbi 4mce 6odg 1i2h 5kaf 7n8m 1b39 clej 4o6m difg 2k5h 8f9e 1lac 3n7j',
    '24-3': '2k5i 3d6a 7c8b 1j9b 8leg 2h4f 5mde 3o9i 6nak 4lcd 1m7g 8ibf 3l5j 2o6k 9neh 3i7e 1a28 cjfg 6mbh dofn 1945 aocm glhk 4n7j',
    '24-4-3': '7ofg cidh 4a58 2n3l 6lbh 5n9j aoek 1m7g 6k8i 1f3d 4mce 2j9b 5o7n 8ldg 3iac 2h4f 1j6e 9mbk',
    '24-1': '5i9e 3d4c aofk 6m9j 1o2n 8hbd foil 1m7g 2635 8jce 4k9f 3oah 6ndg 1j9b knlm 2h4f 7j8i 1e3c 5g8d 7nbk aleh 2m6i 4b5a 7lcg',
    '24-2': '3l9g 5mbf 3o8j 1e2d 5k7i 4c6a 9ogh 2n4m 1f3e bldj 2kac 5i6g emhj 4958 1n7f aodl bich fkgj 3m4l 2e79 6o7n 1i8b 8hcd 6nak',
    '24-4': 'dofm 7e9c 4n5l 1j3g 2l6h 7o8n emik 9dab 2g4c 6kaj 1i5f 3h8b 1ocd 3m4l 7neg 5j9f anbm 8l9k 6oeh 2i7d akgh 2j5i 3f6c 1b48',
  };
  const courtsOf = (n, courts) => Math.min(courts, Math.floor(n / 4));
  // 한 사람이 치는 경기 수. 3경기는 4의 배수일 때만 나누어떨어지고, 4명은 짝이 셋뿐이라 늘 3경기
  const perOf = (n, per) => n === 4 ? 3 : n % 4 ? 4 : per;
  // 경기 목록: { round, court, a: [사람, 사람], b: [사람, 사람] }. 모두 0부터 센다
  function plan(n, courts, per = 4) {
    const c = courtsOf(n, courts);
    return TABLE[`${n}-${c}${perOf(n, per) === 3 ? '-3' : ''}`].split(' ').map((s, i) => { const [p, q, r, t] = [...s].map(x => parseInt(x, 36) - 1); return { round: Math.floor(i / c), court: i % c, a: [p, q], b: [r, t] }; });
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
  // 새 명단이 치던 대진과 같은 사람들인지. 이름을 고치거나 두 명까지 바꿔 넣은 것, 번호로 있던 자리에 이름을 적은 것이면 점수를 남긴다
  const same = (was, names) => was.length === names.length && (list => list.length <= 2 && list.every(s => !was.includes(s)))(names.filter((s, i) => s !== was[i] && !D.isNumber(was[i])));
  // 엑셀·한글·인쇄로 저장할 표(forms.js의 복식 표)에 맞춘 모양
  const lined = (names, games, scores = []) => ({ names, games: games.map(g => [g.round, ...g.a, ...g.b]), res: games.map((g, i) => { const s = scores[i]; return s ? [s[0] > s[1] ? 0 : s[0] < s[1] ? 1 : 2, ...s] : null; }) });
  // 링크로 받은 내용은 남이 보낸 것이라 모양이 맞을 때만 쓴다
  function read(o) {
    const n = o?.n?.length, ok = v => v === 0 || Array.isArray(v) && v.length === 2 && v.every(x => Number.isInteger(x) && x >= 0 && x <= 7);
    if (!Array.isArray(o?.n) || !(n >= MIN && n <= MAX) || !o.n.every(s => typeof s === 'string' && s && s.length <= 30) || ![1, 2, 3, 4].includes(o.c) || ![4, 6].includes(o.g) || ![3, 4].includes(o.p) || !Array.isArray(o.s) || o.s.length !== n * perOf(n, o.p) / 4 || !o.s.every(ok)) return null;
    return { names: o.n, courts: o.c, game: o.g, per: o.p, scores: o.s.map(v => v || null) };
  }
  const signed = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0', ro = n => [0, 3, 6].includes(n) ? '으로' : '로';
  const api = { MIN, MAX, TABLE, plan, rank, next, people, same, read, courtsOf, perOf, signed, lined };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  // 번호로 된 빈 대진표 그림. 위에는 경기와 점수 칸, 아래에는 번호마다 이름을 적을 줄
  api.sheet = async (n, courts = 1, per = 4) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), games = plan(n, courts, per), k = courtsOf(n, courts), each = perOf(n, per), W = 1080, X = 64, row = 68, top = 196, cols = n > 12 ? 3 : 2, lines = Math.ceil(n / cols), mid = top + games.length * row + 72, INK = '#151a23', DIM = '#667080', NAVY = '#1c2742', LINE = '#e4e7ec', FILL = '#f1f3f6';
    await D.ready(`KDK 대진표한사람모두경기코트면번이름라운드도구팡tool.pangpang.me0123456789·:,`); c.width = W; c.height = mid + 56 + lines * 60 + 84; x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.textBaseline = 'middle';
    const say = (s, px, py, size, fill, align = 'left', weight = 600) => { x.font = D.font(size, weight); x.fillStyle = fill; x.textAlign = align; x.fillText(s, px, py); }, box = (px, py) => { x.fillStyle = FILL; x.beginPath(); x.roundRect(px, py - 23, 62, 46, 10); x.fill(); };
    say(`${n}명 KDK 대진표`, X, 78, 54, INK, 'left', 700); say(`한 사람 ${each}경기, 모두 ${games.length}경기${k > 1 ? `, 코트 ${k}면` : ''}`, X, 136, 28, DIM, 'left', 400);
    games.forEach((g, i) => { const y = top + i * row + row / 2, t = p => p.map(v => v + 1).join(' · '); if (i) { x.fillStyle = LINE; x.fillRect(X, top + i * row, W - X * 2, 1); } say(k > 1 ? `${g.round + 1}라운드 ${g.court + 1}코트` : `${i + 1}경기`, X, y, 24, DIM, 'left', 400); say(t(g.a), 452, y, 36, INK, 'right'); box(500, y); say(':', 578, y, 30, DIM, 'center'); box(594, y); say(t(g.b), 704, y, 36, INK, 'left'); });
    say('이름', X, mid, 28, INK, 'left', 700); const wide = (W - X * 2 - 40 * (cols - 1)) / cols; for (let i = 0; i < n; i++) { const px = X + Math.floor(i / lines) * (wide + 40), y = mid + 56 + (i % lines) * 60 + 22; say(String(i + 1), px, y, 26, NAVY, 'left'); x.fillStyle = '#cdd3dc'; x.fillRect(px + 48, y + 22, wide - 48, 2); }
    say('도구팡 tool.pangpang.me', W - X, c.height - 40, 22, DIM, 'right', 400); return c;
  };

  api.start = () => {
    const $ = id => document.getElementById(id), KEY = 'kdk';
    const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    // live는 치고 있는 대진 { names, courts, game, per, scores }. 고치는 중인 명단은 crew에 있다
    let live = null, games = [], given = false, me = -1, at = -1, pad = [-1, -1];
    const num = id => Number($(id).value), two = t => t.map(i => live.names[i]), many = () => courtsOf(live.names.length, live.courts);
    const pack = () => ({ n: live.names, c: live.courts, g: live.game, p: live.per, s: live.scores.map(s => s || 0) });
    const store = () => given ? history.replaceState({ made: D.pack(pack()), me }, '') : D.keep(KEY, { names: crew.names, n: crew.n, courts: num('courts'), game: num('game'), per: num('per'), live: live && pack(), me });
    const seg = (id, v) => { $(id).value = v; document.querySelectorAll(`[data-seg=${id}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v))); };

    const crew = D.roster({ min: MIN, max: MAX, unit: '명', people, change: () => { roster(); store(); } });
    function roster() { const n = crew.n, per = perOf(n, num('per')); $('box-per').hidden = n % 4 > 0 || n === 4; $('sum').textContent = `한 사람 ${per}경기, 모두 ${n * per / 4}경기`; $('few').textContent = num('courts') > courtsOf(n, 4) ? `${n}명은 한 번에 ${courtsOf(n, 4)}면까지 써요.` : '';
      const had = live ? live.scores.filter(Boolean).length : 0, x = live && fresh(), back = !!x && x.keep && x.now.game === live.game && x.now.names.join('\n') === live.names.join('\n'); $('make').textContent = !live ? '대진표 만들기' : back ? '보던 대진표로' : x.keep ? '바꾼 대로 고치기' : '새 대진표 만들기'; $('back').hidden = !live || back;
      $('keep-say').textContent = !live || back || !had ? '' : x.keep ? `넣은 점수 ${had}개는 그대로 남아요.` : `처음부터 다시 짜서 넣은 점수 ${had}개가 지워져요.`; }
    // 지금 명단과 고른 것으로 만들 대진과, 점수를 남겨도 되는지
    const fresh = () => { const l = crew.all, now = { names: l, courts: courtsOf(l.length, num('courts')), game: num('game'), per: perOf(l.length, num('per')) }; return { now, keep: !!live && live.courts === now.courts && live.per === now.per && same(live.names, l) }; };
    // 이름 칸과 고르기를 지금 대진대로
    const refill = () => { crew.set(live.names); seg('courts', live.courts); seg('game', live.game); seg('per', live.per); };
    const log = root.MatchUI.past(() => ({ live: { ...live, scores: [...live.scores] }, me }), x => { ({ live, me } = x); if (!given) refill(); store(); view(true); });


    // 경기 목록
    const where = (g, i) => many() > 1 ? `${g.round + 1}라운드 ${g.court + 1}코트` : `${i + 1}경기`;
    function list() {
      const c = many(), done = live.scores.filter(Boolean).length, U = root.MatchUI, res = seen(), first = [...Array(c).keys()].map(k => games.findIndex((g, j) => g.court === k && !live.scores[j])).filter(i => i >= 0), mine = me < 0 ? null : next(games, live.scores, me), hot = me < 0 ? first : mine ? [mine.i] : [];
      // 코트가 하나면 라운드로 나누지 않고 경기 순서대로 이어 보인다
      const all = games.map((g, i) => i), rounds = c > 1 ? [...new Set(games.map(g => g.round))].map(r => { const ids = all.filter(i => games[i].round === r), busy = ids.flatMap(i => [...games[i].a, ...games[i].b]); return { title: `${r + 1}라운드`, ids, rest: live.names.map((_, w) => w).filter(w => !busy.includes(w)) }; }) : [{ title: '', ids: all }];
      U.games($('games'), { rounds, games: games.map(g => [g.a, g.b]), names: live.names, res, no: games.map((g, i) => c > 1 ? `${g.court + 1}코트` : `${i + 1}경기`), me, now: hot, open, word: '점수', rested: '쉬는 사람' });
      U.strip($('strip'), { names: live.names, heads: (c > 1 ? rounds : games).map((_, i) => String(i + 1)), games: games.map(g => [g.a, g.b]), at: games.map((g, i) => c > 1 ? g.round : i), say: games.map(g => c > 1 ? g.court + 1 : ''), res, me, now: hot });
      U.steps($('steps'), U.turns($('games'), c > 1 ? rounds : all.map(i => ({ title: '', ids: [i] })), res)); $('left').textContent = done === games.length ? '모두 끝났어요' : done ? `${games.length}경기 중 ${done}경기 끝` : `모두 ${games.length}경기`;
    }
    function table() {
      const t = rank(games, live.scores, live.names.length), draw = t.some(r => r.draw); $('rank-title').textContent = live.scores.every(Boolean) ? '최종 순위' : '지금 순위'; $('rank-box').hidden = !live.scores.some(Boolean); $('draw-col').hidden = !draw;
      $('rank').replaceChildren(...t.map(r => { const e = make('tr', r.who === me ? 'is-me' : ''), th = make('th', '', live.names[r.who]); th.scope = 'row'; e.append(make('td', '', r.rank), th, make('td', '', r.win)); if (draw) e.append(make('td', '', r.draw)); e.append(make('td', '', r.lose), make('td', '', signed(r.diff))); return e; }));
      return t;
    }
    const tally = r => `${r.win}승 ${r.draw ? r.draw + '무 ' : ''}${r.lose}패`;
    // 내 다음 경기
    let turn = -1; // 고른 사람의 다음 경기
    function mine(t) {
      $('me').replaceChildren(new Option(me < 0 ? '내 이름 고르기' : '전체 보기', ''), ...live.names.map((s, i) => new Option(s, i))); $('me').value = me < 0 ? '' : me; $('next-card').hidden = me < 0; if (me < 0) return;
      const g = next(games, live.scores, me), r = t.find(x => x.who === me); $('mine-when').textContent = !g ? '경기를 모두 마쳤어요' : g.before ? `앞에 ${g.before}경기 남았어요` : '지금 칠 차례예요';
      $('mine-where').textContent = g ? many() > 1 ? `${g.court + 1}코트` : `${g.i + 1}경기` : `${t.filter(x => x.rank === r.rank).length > 1 ? '공동 ' : ''}${r.rank}위`;
      turn = g ? g.i : -1; $('mine-go').hidden = !g; $('mine-team').hidden = !g; $('mine-sum').hidden = !!g; $('mine-sum').textContent = `${tally(r)}, 게임차 ${signed(r.diff)}`; if (g) { $('mine-mate').textContent = live.names[g.mate]; $('mine-foes').textContent = two(g.foes).join(', '); }
    }
    function show() {
      list(); mine(table()); $('say').textContent = given ? '받은 대진표예요. 여기서 넣은 점수는 이 화면에만 남아요.' : live.scores.some(Boolean) ? '점수가 바뀌면 링크를 다시 보내 주세요.' : '주황색이 지금 칠 경기예요. 누르면 점수를 넣어요.';
      $('edit').querySelector('[data-t]').textContent = given ? '새 대진표' : '명단 고치기'; $('take').hidden = !given; $('wipe').hidden = given || !live.scores.some(Boolean); $('to-rank').hidden = $('rank-box').hidden;
    }
    function view(play) { root.MatchUI.quiet(); $('play').hidden = !play; $('setup').hidden = play; if (play) { games = plan(live.names.length, live.courts, live.per); show(); } else roster(); }

    // 점수 넣기 창
    $('mine-go').addEventListener('click', () => { if (turn >= 0) open(turn); });
    function open(i) {
      root.MatchUI.quiet(); const g = games[at = i], s = live.scores[i]; pad = s ? [...s] : [-1, -1]; $('pad-title').textContent = where(g, i); $('pad-clear').hidden = !s; const top = live.game === 6 ? 7 : 5;
      [g.a, g.b].forEach((t, k) => { $('pad-n' + k).textContent = two(t).join(', '); $('pad-k' + k).style.setProperty('--n', (top + 1) / 2); $('pad-k' + k).replaceChildren(...Array.from({ length: top + 1 }, (_, v) => { const b = make('button', '', v); b.type = 'button'; b.setAttribute('aria-label', `${two(t).join(', ')} ${v}게임`); b.addEventListener('click', () => { pad[k] = v; keys(); }); return b; })); });
      keys(); $('pad').showModal(); $('pad-title').focus();
    }
    function keys() {
      const ready = pad[0] >= 0 && pad[1] >= 0, b = $('pad-save'); [0, 1].forEach(k => { $('pad-w' + k).hidden = !(ready && pad[k] > pad[1 - k]); [...$('pad-k' + k).children].forEach((e, v) => e.setAttribute('aria-pressed', v === pad[k])); });
      b.disabled = !ready; b.textContent = !ready ? '두 팀 점수를 눌러 주세요' : pad[0] === pad[1] ? `${pad[0]} 대 ${pad[1]}, 무승부로 저장` : `${pad[0]} 대 ${pad[1]}${ro(pad[1])} 저장`;
    }
    const put = v => { log.keep(`${where(games[at], at)} 점수를 ${v ? '넣었어요' : '지웠어요'}`); live = { ...live, scores: live.scores.map((s, i) => i === at ? v : s) }; $('pad').close(); store(); show(); $('games').querySelector(`[data-id="${at}"]`).focus({ preventScroll: true }); };
    $('pad-save').addEventListener('click', () => put([...pad])); $('pad-clear').addEventListener('click', () => put(null)); $('pad-close').addEventListener('click', () => $('pad').close()); $('pad').addEventListener('click', e => { if (e.target === $('pad')) $('pad').close(); });

    $('blank-image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await api.sheet(crew.n, num('courts'), num('per')), `${crew.n}명 KDK 대진표.png`); });

    // 단추와 칸
    const form = $('setup');
    form.addEventListener('submit', e => e.preventDefault()); form.addEventListener('input', e => { if (['courts', 'game', 'per'].includes(e.target.id)) { roster(); store(); } });
    $('make').addEventListener('click', () => {
      const { now, keep } = fresh(), was = !!live, still = $('make').textContent === '보던 대진표로'; if (still) { view(true); return scrollTo({ top: 0 }); }
      if (!keep && live?.scores.some(Boolean) && !confirm(`넣은 점수 ${live.scores.filter(Boolean).length}개가 지워져요. 대진표를 새로 만들까요?`)) return;
      const say = keep ? '명단을 고쳤어요' : '새로 짰어요'; if (was) log.keep(say); if (!keep) me = -1; live = { ...now, scores: keep ? live.scores : Array(now.names.length * now.per / 4).fill(null) }; store(); view(true); if (was) log.say(say); scrollTo({ top: 0 });
    });
    $('back').addEventListener('click', () => { refill(); store(); view(true); scrollTo({ top: 0 }); }); $('to-rank').addEventListener('click', () => $('rank-box').scrollIntoView({ behavior: D.still() ? 'auto' : 'smooth', block: 'start' }));
    $('wipe').addEventListener('click', () => { if (!confirm(`넣은 점수 ${live.scores.filter(Boolean).length}개를 모두 지울까요?`)) return; log.keep('점수를 모두 지웠어요'); live = { ...live, scores: live.scores.map(() => null) }; store(); show(); scrollTo({ top: 0 }); });
    // 받은 대진표를 내 것으로. 다른 기기에서 이어서 쓸 때
    $('take').addEventListener('click', () => { if (read(D.kept(KEY)?.live)?.scores.some(Boolean) && !confirm('이 기기에서 쓰던 대진표가 지워져요. 받은 대진표로 바꿀까요?')) return; given = false; D.forget(); log.clear(); refill(); store(); view(true); root.MatchUI.note('이 기기에 저장했어요. 다음에 열면 이어져요.'); });
    // 표로 저장하고 인쇄한다
    const F = root.Forms, title = () => `${live.names.length}명 KDK`, sheets = (l, k, name, blank, table) => { const o = F.duos(l, { title: name, blank, single: k === 1, table, rest: r => { const busy = l.games.filter(g => g[0] === r).flatMap(g => g.slice(1)); return l.names.map((_, i) => i).filter(i => !busy.includes(i)); } }); return [...o.order, o.mine, ...o.place]; }, now = () => sheets(lined(live.names, games, live.scores), many(), title(), false, rank(games, live.scores, live.names.length)), only = l => l.filter(p => /^사람마다/.test(p.name));
    const empty = () => { const n = crew.n, names = Array.from({ length: n }, (_, i) => `${i + 1}번`); return { l: lined(names, plan(n, num('courts'), num('per'))), k: courtsOf(n, num('courts')), name: `${n}명 KDK` }; };
    $('print').addEventListener('click', () => F.print(now())); $('hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, title() + ' 대진표', now)); $('excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, title() + ' 대진표', () => F.xlsx(only(now()), F.duoBook(lined(live.names, games, live.scores), title()))));
    $('blank-print').addEventListener('click', () => { const b = empty(); F.print(sheets(b.l, b.k, b.name, true)); }); $('blank-hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, `${crew.n}명 KDK 대진표 양식`, () => { const b = empty(); return sheets(b.l, b.k, b.name, true); })); $('blank-excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, `${crew.n}명 KDK 대진표 양식`, () => { const b = empty(); return F.xlsx(only(sheets(b.l, b.k, b.name, true)), F.duoBook(b.l, b.name)); }));
    $('edit').addEventListener('click', () => { if (given) { given = false; D.forget(); log.clear(); load(); } view(false); scrollTo({ top: 0 }); });
    $('me').addEventListener('change', () => { me = $('me').value === '' ? -1 : num('me'); store(); show(); });
    const text = () => ['KDK 대진표', ...games.map((g, i) => { const s = live.scores[i]; return `${many() > 1 ? `${g.round + 1}R ${g.court + 1}코트` : `${i + 1}.`} ${two(g.a).join('·')} ${s ? s.join(':') : '대'} ${two(g.b).join('·')}`; }), ...live.scores.some(Boolean) ? ['', $('rank-title').textContent, ...rank(games, live.scores, live.names.length).map(r => `${r.rank}위 ${live.names[r.who]} ${tally(r)} (${signed(r.diff)})`)] : []].join('\n');
    $('copy').addEventListener('click', e => D.copy(e.currentTarget, text())); $('link').addEventListener('click', e => D.link(e.currentTarget, 'KDK 대진표', pack())); $('image').addEventListener('click', async e => { const b = e.currentTarget; D.image(b, await picture(), 'KDK 대진표.png'); });

    // 대진과 순위를 한 장으로
    const seen = () => live.scores.map(s => s && [s[0] > s[1] ? 0 : s[0] < s[1] ? 1 : 2, ...s]);
    function picture() {
      const c = many(), res = seen(), one = (g, i) => ({ label: c > 1 ? `${g.court + 1}코트` : `${i + 1}경기`, a: two(g.a), b: two(g.b), res: res[i] }), rounds = c > 1 ? [...new Set(games.map(g => g.round))] : [], t = rank(games, live.scores, live.names.length), draw = t.some(r => r.draw);
      const blocks = c > 1 ? rounds.map(r => { const busy = games.filter(g => g.round === r).flatMap(g => [...g.a, ...g.b]); return { title: `${r + 1}라운드`, courts: games.map(one).filter((_, i) => games[i].round === r), rest: live.names.filter((_, w) => !busy.includes(w)) }; }) : [{ title: '경기 순서', courts: games.map(one) }];
      if (live.scores.some(Boolean)) blocks.unshift({ title: $('rank-title').textContent, head: ['순위', '이름', '승', ...draw ? ['무'] : [], '패', '게임차'], cols: [70, 0, 70, ...draw ? [70] : [], 70, 100], align: 'cl' + 'c'.repeat(draw ? 4 : 3), rows: t.map(r => [r.rank, live.names[r.who], r.win, ...draw ? [r.draw] : [], r.lose, signed(r.diff)]) });
      return root.MatchUI.paper({ title: 'KDK 대진표', blocks });
    }

    const whose = v => Number.isInteger(v) && v >= 0 && live && v < live.names.length ? v : -1;
    function load() {
      const s = D.kept(KEY), names = Array.isArray(s?.names) && s.names.every(v => typeof v === 'string') ? s.names : []; crew.set(names, Number.isInteger(s?.n) ? s.n : names.length || crew.n);
      seg('courts', [1, 2, 3, 4].includes(s?.courts) ? s.courts : 1); seg('game', s?.game === 4 ? 4 : 6); seg('per', s?.per === 3 ? 3 : 4); $('setup').querySelector('.opts').open = s?.game === 4 || s?.per === 3; live = read(s?.live); me = whose(s?.me);
    }
    addEventListener('hashchange', () => { if (location.hash.startsWith('#s=')) location.reload(); });
    if (!(matchMedia('(pointer: coarse)').matches && navigator.share)) $('link').querySelector('[data-t]').textContent = '링크 복사';
    const got = read(D.given()); if (got) { given = true; live = got; me = whose(history.state?.me); } else load(); view(!!live);
  };
  root.Kdk = api;
})(globalThis);
