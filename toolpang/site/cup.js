// 토너먼트와 더블 엘리미네이션 쪽. 짜는 셈은 match.js, 화면 부품은 match-ui.js, 저장은 forms.js
(root => {
  const M = typeof module !== 'undefined' ? require('./match.js') : root.Match, KIND = { single: { key: 'tournament', max: 64, title: '토너먼트 대진표', opts: ['mode', 'third'] }, double: { key: 'double', max: 32, title: '더블 엘리미네이션 대진표', opts: ['mode', 'again'] } };
  // live: { names(자리 순서), seed, third | again, res }
  const make = (kind, l) => kind === 'single' ? M.single(l.names.length, l) : M.double(l.names.length, l);
  // 화면에 나눠 보일 묶음과 라운드 이름
  function layout(kind, list, v) {
    // 치르는 경기가 없는 라운드(모두 부전승)는 뺀다
    const plays = id => !v[id].off && !v[id].bye, real = parts => parts.map(p => ({ ...p, columns: p.columns.filter(c => c.ids.some(plays)) })).filter(p => p.columns.length);
    const by = (side, r) => list.filter(m => m.side === side && m.round === r).map(m => m.id), rounds = side => M.range(1 + Math.max(-1, ...list.filter(m => m.side === side).map(m => m.round)));
    if (kind === 'single') { const t = list.find(m => m.side === 'T'), main = { goal: '우승', cup: true, columns: rounds('W').map(r => ({ ids: by('W', r) })) }; main.columns.forEach(c => { c.title = M.called(c.ids.length); }); return real(t ? [main, { name: '3·4위전', columns: [{ title: '3·4위전', ids: [t.id] }], win: '3위', goal: '3위' }] : [main]); }
    const lane = (side, key) => { const all = rounds(key).map(r => by(key, r)).filter(ids => ids.some(plays)); return all.map((ids, r) => ({ ids, title: r === all.length - 1 ? side + ' 결승' : `${side} ${r + 1}라운드` })); }, L = lane('패자조', 'L');
    return real([{ title: '승자조', columns: lane('승자조', 'W'), win: '승자조 1위', goal: '결승 진출' }, ...L.length ? [{ title: '패자조', columns: L, win: '패자조 1위', goal: '결승 진출' }] : [], { title: '결승', goal: '우승', cup: true, columns: rounds('F').map(r => ({ ids: by('F', r), title: r ? '결승 2차전' : '결승', note: r ? '패자조 팀이 이기면 한 번 더' : '' })) }]);
  }
  // 끝난 만큼의 등수: [[등수, 사람], ...]
  function places(kind, list, v) {
    const out = [], end = v.filter(m => (m.side === 'W' || m.side === 'F') && !m.off).at(-1); if (!end || end.winner === undefined || kind === 'double' && list.some(m => m.side === 'F' && m.round) && end.round === 0 && end.result?.[0] === 1) return out;
    out.push([1, end.winner], [2, end.loser]); const t = kind === 'single' ? v.find(m => m.side === 'T') : v.filter(m => m.side === 'L').at(-1); if (t && t.loser != null) { if (kind === 'single') out.push([3, t.winner], [4, t.loser]); else out.push([3, t.loser]); } return out;
  }
  function read(kind, o) {
    const k = KIND[kind]; if (!M.isNames(o?.n, 2, k.max) || ![0, 1].includes(o.m) || ![0, 1].includes(o.x)) return null; const l = { names: o.n, seed: !!o.m, [kind === 'single' ? 'third' : 'again']: !!o.x };
    const list = make(kind, l); if (!M.isResults(o.r, list.length)) return null; l.res = o.r.map(r => r || null);
    // 아직 자리가 정해지지 않은 경기에 결과가 있으면 받지 않는다
    return M.resolve(list, l.res).every((m, i) => !l.res[i] || m.result) ? l : null;
  }
  // 늦게 온 팀을 부전승 자리에 앉힌다. 다른 팀의 자리와 경기 번호는 그대로다. → { live, to: 앞 번호 → 새 번호 }. 빈자리가 없으면 null
  // 부전승으로 올라간 팀이 다음 경기를 이미 했으면 그 결과는 지워진다
  function join(kind, l, more) {
    const was = l.names.length, n = was + more.length; if (n > KIND[kind].max || M.full(n) !== M.full(was)) return null; let names = [...l.names, ...more], to = M.range(was);
    if (!l.seed) { const old = M.seats(was, false), late = [...more]; names = []; to = []; M.seats(n, false).forEach((x, i) => { if (x === null) return; if (old[i] === null) names[x] = late.shift(); else { names[x] = l.names[old[i]]; to[old[i]] = x; } }); }
    const next = { ...l, names }, list = make(kind, next), res = list.map((_, i) => l.res[i] || null), old = M.resolve(make(kind, l), l.res), now = w => w == null ? w : to[w];
    for (const m of list) if (res[m.id]) { const v = M.resolve(list, res)[m.id]; if (v.a == null || v.b == null || v.a !== now(old[m.id].a) || v.b !== now(old[m.id].b)) res[m.id] = null; } return { live: { ...next, res }, to };
  }
  // 고친 명단에 앞 명단이 모두 있으면 결과를 남긴다. 적은 순서로 짠 대진표는 순서가 바뀌면 자리도 바뀌므로 새로 짠다
  function carry(kind, l, list, mode, spot) {
    const slot = spot?.length === l.names.length ? spot : M.range(l.names.length), t = M.trace(l.names, list, slot); if (!t || t.to.includes(-1)) return null;
    if (mode !== 'mix') { const row = M.range(l.names.length).sort((a, b) => slot[a] - slot[b]).map(i => t.to[i]); if (row.some((x, i) => i && x < row[i - 1]) || l.seed && t.more.some(x => x < row.at(-1))) return null; }
    const same = { ...l, names: t.to.map(i => list[i]) }; if (!t.more.length) return { live: same, to: M.range(l.names.length), say: '' }; const got = join(kind, same, t.more.map(i => list[i])); return got && { ...got, say: `새 팀은 부전승 자리에 들어가요.` };
  }
  const pack = (kind, l) => ({ n: l.names, m: +l.seed, x: +!!(kind === 'single' ? l.third : l.again), r: l.res.map(r => r || 0) });
  const api = { KIND, make, layout, places, read, pack, join, carry };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = kind => {
    const U = root.MatchUI, F = root.Forms, D = root.Draw, { $ } = U, K = KIND[kind], extra = K.opts[1]; let list, v, ord, parts;
    const where = id => { const c = parts.flatMap(p => p.columns).find(k => k.ids.includes(id)); return c.title; }, total = n => kind === 'single' ? n - 1 : n * 2 - 2;
    const open = id => U.pad({ title: `${where(id)}, ${ord.no[id]}경기`, names: [v[id].a, v[id].b].map(i => ui.live.names[i]), result: v[id].result, save: r => {
      const next = M.change(list, ui.live.res, id, r), gone = M.lost(ui.live.res, next, id); if (gone && !confirm(`이긴 쪽이 바뀌면 뒤 경기 ${gone}개의 결과가 지워져요. 바꿀까요?`)) return; ui.set({ ...ui.live, res: next }, r ? `${ord.no[id]}경기 결과를 넣었어요` : `${ord.no[id]}경기 결과를 지웠어요`); } });
    function show(l) {
      list = make(kind, l); v = M.resolve(list, l.res); ord = U.order(list); parts = layout(kind, list, v); const ids = ord.ids.filter(id => !v[id].off), done = ids.filter(id => v[id].result), rank = places(kind, list, v), me = ui.me;
      const must = ids.filter(id => v[id].again === undefined || v[id].a !== undefined); $('left').textContent = rank.length && done.length === must.length ? '모두 끝났어요' : done.length ? `${must.length}경기 중 ${done.length}경기 끝` : `${l.names.length}팀, 모두 ${must.length}경기`;
      $('say').textContent = ui.given ? '받은 대진표예요. 여기서 넣은 결과는 이 화면에만 남아요.' : done.length ? '결과가 바뀌면 링크를 다시 보내 주세요.' : '주황색이 지금 할 수 있는 경기예요. 누르면 결과를 넣어요.';
      $('champ').hidden = !rank.length; $('champ').replaceChildren(...rank.filter(([r]) => me >= 0 || r > 1).map(([r, who]) => { const e = U.el('span', r === 1 ? 'is-first' : ''); e.append(U.el('i', '', r === 1 ? '우승' : r === 2 ? '준우승' : r + '위'), U.el('b', '', l.names[who])); return e; }));
      U.bracket($('cup'), { v, names: l.names, no: ord.no, parts, me, open }); U.steps($('steps'), U.rounds($('cup'), parts, v)); next(l, ids, me, rank); $('again-draw').hidden = ui.given || ui.made?.mode !== 'mix'; }
    // 다음 경기, 또는 고른 팀의 다음 경기
    function next(l, ids, me, rank) {
      const id = ids.find(i => !v[i].result && (me < 0 ? v[i].a != null && v[i].b != null : v[i].a === me || v[i].b === me)), m = v[id], text = k => U.seat(m, k, l.names, ord.no, v).text, before = ids.filter(i => ord.no[i] < ord.no[id] && !v[i].result).length, place = rank.find(r => r[1] === me); $('mine-go').hidden = !m || m.a == null || m.b == null; $('mine-go').onclick = () => open(id); $('mine-team').hidden = !m;
      const out = me >= 0 && !m ? v.filter(x => x.result && x.loser === me).at(-1) : null; $('mine-when').textContent = !m ? me < 0 ? rank.length ? '우승' : '' : place ? '경기를 모두 마쳤어요' : out ? `${where(out.id)}에서 졌어요` : '' : me < 0 ? '다음 경기' : before ? `앞에 ${before}경기 남았어요` : '지금 할 차례예요';
      $('mine-where').textContent = m ? `${where(id)} ${ord.no[id]}경기` : me < 0 ? rank.length ? l.names[rank[0][1]] : '' : place ? place[0] === 1 ? '우승' : place[0] === 2 ? '준우승' : place[0] + '위' : '탈락'; if (m) { $('mine-a').textContent = me < 0 ? text(0) : text(v[id].a === me ? 1 : 0); $('mine-b').textContent = me < 0 ? text(1) : ''; $('mine-v').textContent = me < 0 ? '대' : '상대'; $('mine-team').classList.toggle('is-foe', me >= 0); }
    }
    const what = () => ({ v, names: ui.live.names, no: ord.no, parts }), name = () => `${ui.live.names.length}팀 ${K.title}`, seat = (m, k, linked) => { const s = U.seat(m, k, ui.live.names, ord.no, v); return s.soft && linked ? { text: '' } : s; };
    const text = () => [K.title, ...ord.ids.filter(id => !v[id].off).map(id => { const m = v[id], s = k => U.seat(m, k, ui.live.names, ord.no, v).text; return `${ord.no[id]}. [${where(id)}] ${s(0)} ${m.result ? m.result.length > 1 ? U.score(m.result).replace(/ /g, '') : m.result[0] ? '패:승' : '승:패' : '대'} ${s(1)}`; }), ...places(kind, list, v).map(([r, who]) => `${r === 1 ? '우승' : r === 2 ? '준우승' : r + '위'} ${ui.live.names[who]}`)].join('\n');
    const ui = U.app({
      ...K, min: kind === 'single' ? 2 : 3, team: true, unit: '팀', pick: '우리 팀 고르기',
      sum: (n, p) => { const bye = M.full(n) - n; return `모두 ${total(n) + (kind === 'single' && p.third === '1' && n > 3 ? 1 : 0)}경기${kind === 'double' && p.again === '1' ? ', 많으면 1경기 더' : ''}${bye ? `. 부전승 ${bye}팀` : ''}`; },
      build: (list, p, keep) => { const names = keep || p.mode !== 'mix' || list.every(M.blank) ? list : D.shuffle(list), l = { names, seed: p.mode === 'seed', [extra]: p[extra] === '1' }; return { ...l, res: make(kind, l).map((_, i) => keep?.res[i] || null) }; }, free: [extra],
      carry: (l, list, p, { stay, spot }) => stay ? carry(kind, { ...l, [extra]: p[extra] === '1', res: make(kind, { ...l, [extra]: p[extra] === '1' }).map((_, i) => l.res[i] || null) }, list, p.mode, spot) : null,
      why: (l, list) => list.length > l.names.length && M.full(list.length) !== M.full(l.names.length) ? '부전승 자리가 없어서 새 팀을 끼워 넣을 수 없어요.' : list.length < l.names.length ? '안 온 팀이 있으면 명단은 두고, 그 경기에서 남은 팀을 이긴 쪽으로 눌러 주세요.' : '',
      picks: l => ({ mode: l.seed ? 'seed' : 'order', [extra]: l[extra] ? '1' : '0' }),
      settle: (n, p) => { $('mode-hint').textContent = { mix: '만들 때 자리를 뽑아요.', order: '적은 순서대로 두 팀씩 붙어요.', seed: '잘하는 팀부터 적어 주세요. 1번과 2번은 결승에서야 만나요.' }[p.mode]; },
      read: o => read(kind, o), pack: l => pack(kind, l), show });
    ui.begin();
    $('image').addEventListener('click', async e => { const b = e.currentTarget, r = places(kind, list, v); D.image(b, await U.picture({ ...what(), title: name(), lead: r.length ? `우승 ${ui.live.names[r[0][1]]}` : '' }), name() + '.png'); });
    $('copy').addEventListener('click', e => D.copy(e.currentTarget, text())); $('excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, name(), () => F.xlsx(F.cup({ ...what(), title: name(), seat })))); $('hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, name(), () => F.cup({ ...what(), title: name(), seat })));
    $('print').addEventListener('click', () => F.print(F.cup({ ...what(), title: name(), seat }))); $('again-draw').addEventListener('click', () => ui.start(true)); new ResizeObserver(() => { if (v && !$('play').hidden) U.lines($('cup'), v); }).observe($('cup')); document.fonts?.ready.then(() => { if (v) U.lines($('cup'), v); });

    // 이름이 없는 빈 양식
    const empty = () => { const n = ui.n, list = kind === 'single' ? M.single(n) : M.double(n), v = M.resolve(list, []); return { v, names: Array(n).fill(''), no: U.order(list).no, parts: layout(kind, list, v), title: kind === 'single' && n > 2 && M.full(n) === n ? `${n}강 대진표` : `${n}팀 ${K.title}` }; }, blank = () => { const e = empty(); return F.cup({ ...e, seat: (m, k, linked) => { const s = U.seat(m, k, e.names, e.no, e.v); return linked ? { text: '' } : s; } }); }, label = () => empty().title + ' 양식';
    $('blank-print').addEventListener('click', () => F.print(blank())); $('blank-excel').addEventListener('click', e => F.saveXlsx(e.currentTarget, label(), () => F.xlsx(blank()))); $('blank-hwp').addEventListener('click', e => F.saveHwp(e.currentTarget, label(), blank)); $('blank-image').addEventListener('click', async e => { const b = e.currentTarget, q = empty(); D.image(b, await U.picture(q), label() + '.png'); });
  };
  root.Cup = api;
})(globalThis);
