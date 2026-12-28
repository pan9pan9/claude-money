// 스도쿠의 문제 만들기와 풀이 검사: node test-sudoku.js (node test.js가 함께 돌린다)
const assert = require('assert/strict'), S = require('./site/sudoku.js'), P = require('./site/sudoku-print.js'), { read } = require('./site/sudoku-ui.js'), G = require('./site/game.js');
let seed = 11; const any = () => (seed = seed * 48271 % 2147483647) / 2147483647, known = S.read('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
assert.equal(S.text(S.solve(known)[0]), '534678912672195348198342567859761423426853791713924856961537284287419635345286179'); assert.equal(S.solve(Array(81).fill(0), 2).length, 2); { const g = [...known]; g[2] = 5; assert.equal(S.solve(g).length, 0); assert.deepEqual(S.clash(g), [0, 2]); }
// 단계마다 답이 하나뿐이고, 찍지 않고 풀리고, 난이도에 맞는다
const RANGE = { easy: [37, 42, 1, 2], normal: [29, 34, 2, 3], hard: [23, 30, 4, 6], best: [22, 29, 7, 8] };
for (const level of S.LEVELS) for (let i = 0; i < (level === 'best' ? 3 : 12); i++) {
  const q = S.make(level, any, 60000), n = q.puzzle.filter(Boolean).length, [least, most, low, high] = RANGE[level]; assert.ok(n >= least && n <= most, `${level} 숫자 ${n}개`); assert.ok(q.level >= low && q.level <= high, `${level} 단계 ${q.level}`); assert.equal(S.solve(q.puzzle, 2).length, 1); assert.deepEqual(S.solve(q.puzzle)[0], q.answer); q.puzzle.forEach((d, i) => assert.equal(!d, !q.puzzle[80 - i], '마주 보는 칸'));
  // 풀이의 모든 단계가 답과 맞는다. 넣는 숫자는 답이고, 지우는 후보에 답이 들어 있지 않다. 말에는 조사가 맞게 붙는다
  const w = S.walk(q.puzzle, true); assert.ok(w.done); assert.deepEqual(w.grid, q.answer); for (const s of w.steps) { if (s.put) assert.equal(q.answer[s.put[0]], s.put[1]); else for (const [i, m] of s.cut) assert.equal(m & S.bit(q.answer[i]), 0, s.text); assert.doesNotMatch(s.text, /[2459](이|은|과) |[13678](가|는|와) /, s.text); assert.ok(s.cells.length && s.text.endsWith('요.')); }
}
// 못 푸는 어려운 문제는 done이 false이고 답은 따로 찾는다
{ const g = S.read('800000000003600000070090200050007000000045700000100030001000068008500010090000400'), w = S.walk(g); assert.equal(w.done, false); assert.equal(S.solve(g, 2).length, 1); }
// 인쇄: 쪽 수, 번호, 답
const list = Array.from({ length: 14 }, () => S.make('easy', any)); for (const [per, n] of [[1, 14], [2, 7], [4, 4], [6, 3]]) { const a = P.pages(list, { name: '초급', per, answers: true }), b = P.pages(list, { name: '초급', per, answers: false }); assert.equal(a.length, n + 2); assert.equal(b.length, n); for (const p of a) for (const o of p) { const xs = o.line ? [o.line[0], o.line[2]] : [o.x], ys = o.line ? [o.line[1], o.line[3]] : [o.y]; assert.ok(xs.every(x => x >= 15 && x <= 195) && ys.every(y => y >= 10 && y <= 290), `${per}개 ${JSON.stringify(o)}`); } if (per > 1) assert.ok(b.at(-1).some(o => o.text === '14번')); assert.equal(b[0].filter(o => o.mid).length, list.slice(0, per).reduce((s, q) => s + q.given, 0)); assert.equal(a.at(-1).filter(o => o.mid).length, 2 * 81); }
// 저장해 둔 것이 깨졌거나 남이 바꿨어도 모양이 맞는 것만 받는다. 답은 다시 센다
const z = read(null); assert.equal(z.puzzle, null); assert.equal(z.mode, 'play'); const ok = read({ v: 1, puzzle: known, answer: Array(81).fill(1), grid: known, memo: Array(81).fill(3), time: 5 }); assert.equal(ok.answer[2], 4); assert.equal(ok.memo[0], 0); assert.equal(ok.memo[2], 3); assert.equal(ok.done, false); assert.equal(read({ v: 1, puzzle: Array(81).fill(0), grid: Array(81).fill(0) }).puzzle, null, '답이 여럿이면 버린다'); assert.equal(read({ v: 1, puzzle: known, grid: Array(81).fill(12) }).puzzle, null); { const g = [...known]; g[0] = 9; assert.equal(read({ v: 1, puzzle: known, grid: g }).grid[0], 5, '문제의 숫자는 못 바꾼다'); } assert.equal(read({ v: 1, pages: 99, per: 3 }).pages, 3); assert.equal(read({ v: 1, puzzle: known, grid: S.solve(known)[0] }).done, true);
assert.deepEqual([0, 5e3, 65e3, 3725e3].map(G.clock), ['0:00', '0:05', '1:05', '1:02:05']);
console.log('스도쿠 검사 통과');
