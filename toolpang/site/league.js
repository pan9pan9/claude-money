// 리그전 대진표 쪽. 짜는 셈과 순위는 match.js, 화면 부품은 match-ui.js, 저장은 forms.js
(root => {
  const M = typeof module !== 'undefined' ? require('./match.js') : root.Match, MIN = 3, MAX = 20, RULES = ['point', 'wins'];
  // live: { names, twice, rule, res }
  const rounds = l => M.league(l.names.length, l.twice), list = l => rounds(l).flatMap(r => r.games);
  function read(o) {
    if (!M.isNames(o?.n, MIN, MAX) || ![0, 1].includes(o.w) || ![0, 1].includes(o.p)) return null; const l = { names: o.n, twice: !!o.w, rule: RULES[o.p] };
    return M.isResults(o.r, list(l).length, true) ? { ...l, res: o.r.map(r => r || null) } : null;
  }
  const pack = l => ({ n: l.names, w: +l.twice, p: RULES.indexOf(l.rule), r: l.res.map(r => r || 0) });
  // 그 팀의 다음 경기. 없으면 -1. who가 -1이면 아직 안 한 첫 경기
  const next = (games, res, who) => games.findIndex((g, i) => !res[i] && (who < 0 || g.includes(who)));
  // 고친 명단으로 결과를 옮긴다. 팀이 늘거나 줄거나 두 번씩으로 바꿔도 이미 만난 두 팀의 결과는 남는다
  function carry(l, names, p) { const t = M.trace(l.names, names), next = { names, twice: p.twice === '1', rule: p.rule }; return t && { live: { ...next, res: M.moved(list(l), l.res, list(next), t.to) }, to: t.to, say: t.more.length ? '새 팀의 경기가 더해지고 경기 순서가 바뀌어요.' : t.to.includes(-1) ? '빠진 팀의 경기는 없어져요.' : '' }; }
  const api = { MIN, MAX, rounds, list, read, pack, next, carry };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const U = root.MatchUI, F = root.Forms, D = root.Draw, { $ } = U, name = () => `${ui.live.names.length}팀 리그전`; let rs, games, rank;
    const open = i => U.pad({ title: `${i + 1}경기`, names: games[i].map(w => ui.live.names[w]), draw: ui.live.rule === 'point' || ui.live.res[i]?.[0] === 2, result: ui.live.res[i], save: r => { const res = [...ui.live.res]; res[i] = r; ui.set({ ...ui.live, res }, r ? `${i + 1}경기 결과를 넣었어요` : `${i + 1}경기 결과를 지웠어요`); } });
    function show(l) {
      rs = rounds(l); games = rs.flatMap(r => r.games); rank = M.standings(M.range(l.names.length), games, l.res, l.rule); const me = ui.me, done = l.res.filter(Boolean).length, now = next(games, l.res, me); let at = 0;
      $('left').textContent = done === games.length ? '모두 끝났어요' : done ? `${games.length}경기 중 ${done}경기 끝` : `모두 ${games.length}경기`; $('say').textContent = ui.given ? '받은 대진표예요. 여기서 넣은 결과는 이 화면에만 남아요.' : done ? '결과가 바뀌면 링크를 다시 보내 주세요.' : '주황색이 지금 할 경기예요. 누르면 결과를 넣어요.';
      const list = rs.map((r, i) => ({ title: `${i + 1}라운드`, rest: r.rest === null ? [] : [r.rest], ids: r.games.map(() => at++) })); U.games($('games'), { rounds: list, games, names: l.names, res: l.res, me, now, open }); U.steps($('steps'), U.turns($('games'), list, l.res));
      U.table($('rank'), rank, l.names, l.rule, me); $('rank-box').hidden = !done; $('rank-title').textContent = done === games.length ? '최종 순위' : done ? '지금 순위' : '순위'; U.cross($('cross'), M.range(l.names.length), games, l.res, l.names, me);
      const top = rank.filter(r => r.rank === 1), g = games[now], mine = rank.find(r => r.who === me), before = l.res.slice(0, now < 0 ? 0 : now).filter(r => !r).length;
      $('mine-go').hidden = $('mine-team').hidden = now < 0; $('mine-go').onclick = () => open(now); $('mine-when').textContent = now < 0 ? me < 0 ? top.length > 1 ? '공동 1위' : '1위' : '경기를 모두 마쳤어요' : me < 0 ? '다음 경기' : before ? `앞에 ${before}경기 남았어요` : '지금 할 차례예요';
      $('mine-where').textContent = now < 0 ? me < 0 ? top.map(r => l.names[r.who]).join(', ') : `${done === games.length ? '' : '지금 '}${mine.rank}위` : `${now + 1}경기`; $('mine-team').classList.toggle('is-foe', me >= 0); if (g) { $('mine-a').textContent = l.names[me < 0 ? g[0] : g.find(w => w !== me)]; $('mine-v').textContent = me < 0 ? '대' : '상대'; $('mine-b').textContent = me < 0 ? l.names[g[1]] : ''; }
    }
    const ui = U.app({
      key: 'league', title: '리그전 대진표', min: MIN, max: MAX, team: true, unit: '팀', pick: '우리 팀 고르기', opts: ['twice', 'rule'], free: ['rule'],
      sum: (n, p) => { const k = p.twice === '1' ? 2 : 1; return `${(n - 1 + n % 2) * k}라운드, 모두 ${n * (n - 1) / 2 * k}경기. 팀마다 ${(n - 1) * k}경기`; },
      settle: (n, p) => { $('rule-hint').textContent = p.rule === 'point' ? '이기면 3점, 비기면 1점. 같으면 득실차, 다득점, 맞대결 순서예요.' : '이긴 경기가 같으면 맞대결, 득실차 순서예요.'; },
      build: (names, p, keep) => { const l = { names, twice: p.twice === '1', rule: p.rule }; return { ...l, res: keep ? keep.res : Array(list(l).length).fill(null) }; }, carry, picks: l => ({ twice: l.twice ? '1' : '0', rule: l.rule }), read, pack, show });
    ui.begin();
    const sheet = () => ({ title: name(), names: ui.live.names, rounds: rs, res: ui.live.res, list: rank, rule: ui.live.rule }), word = r => !r ? ':' : U.score(r) || (r[0] === 2 ? '무승부' : r[0] ? '패 : 승' : '승 : 패');
    $('image').addEventListener('click', async e => {
      const b = e.currentTarget, l = ui.live, done = l.res.some(Boolean), top = rank.filter(r => r.rank === 1); let at = 0; const blocks = rs.map((r, i) => ({ title: `${i + 1}라운드`, rest: r.rest === null ? [] : [l.names[r.rest]], duels: r.games.map(([x, y]) => ({ a: l.names[x], b: l.names[y], res: l.res[at++], label: at })) }));
      if (done) blocks.unshift({ title: '순위', head: U.HEAD[l.rule], cols: [70, 0, ...U.HEAD[l.rule].slice(2).map(() => 76)], align: 'cl' + 'c'.repeat(5), rows: rank.map(r => U.line(r, l.names, l.rule)) }); D.image(b, await U.paper({ title: name() + ' 대진표', lead: l.res.every(Boolean) ? `1위 ${top.map(r => l.names[r.who]).join(', ')}` : '', blocks }), name() + ' 대진표.png'); });
    $('copy').addEventListener('click', e => {
      const l = ui.live, out = [name() + ' 대진표']; let at = 0; rs.forEach((r, i) => { out.push('', `${i + 1}라운드${r.rest === null ? '' : ` (쉬는 팀 ${l.names[r.rest]})`}`); r.games.forEach(([x, y]) => { const s = l.res[at++]; out.push(`${at}. ${l.names[x]} ${s ? word(s) : '대'} ${l.names[y]}`); }); });
      if (l.res.some(Boolean)) out.push('', '순위', ...rank.map(r => `${r.rank}. ${l.names[r.who]} ${r.win}승 ${r.draw ? r.draw + '무 ' : ''}${r.lose}패${l.rule === 'point' ? ` ${r.point}점` : ''}`)); D.copy(e.currentTarget, out.join('\n')); });
    $('excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, name() + ' 대진표', () => F.xlsx([F.league(sheet())[0]], F.leagueBook(sheet())))); $('hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, name() + ' 대진표', () => F.league(sheet()))); $('print').addEventListener('click', () => F.print(F.league(sheet())));
    // 이름이 없는 빈 양식
    const blank = () => { const n = ui.n; return { title: `${n}팀 리그전`, names: M.range(n).map(i => `${i + 1}`), rounds: M.league(n), rule: 'point', blank: true }; }, label = () => blank().title + ' 대진표 양식';
    $('blank-print').addEventListener('click', () => F.print(F.league(blank()))); $('blank-hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, label(), () => F.league(blank()))); $('blank-excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, label(), () => { const b = blank(); return F.xlsx([F.league(b)[0]], F.leagueBook({ ...b, names: b.names.map(s => s + '팀') })); }));
  };
  root.League = api;
})(globalThis);
