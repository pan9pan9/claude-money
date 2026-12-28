// 퍼센트 셈. 문장 한 줄이 셈 하나다. 글 속의 {a}, {b}가 숫자 칸
(root => {
  const node = typeof module === 'object', clean = x => Number(x.toPrecision(12));
  // 보이는 숫자. 소수점은 둘째 자리까지, 0.01보다 작으면 의미 있는 세 자리까지
  const show = x => { const v = clean(x), a = Math.abs(v); return v.toLocaleString('ko-KR', a && a < .01 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 2 }); };
  const rough = x => { const v = clean(x); return Math.abs(v) >= .01 && Math.abs(v * 100 - Math.round(v * 100)) > 1e-9 * Math.max(1, Math.abs(v)); };
  const s = x => x.toLocaleString('ko-KR', { maximumFractionDigits: 10 }), stop = t => ({ stop: t });
  /* 글: 앞, a 뒤, b 뒤. now(a, b)는 { value 답, unit, sub 덧붙일 말, how 식 } 또는 { stop 안내 } */
  const LINES = [
    { id: 'of', text: ['', '의', '%는?'], a: 80000, b: 15, names: ['전체', '퍼센트'], now: (a, b) => ({ value: a * b / 100, unit: '', how: `${s(a)} × ${s(b)} ÷ 100` }) },
    { id: 'rate', text: ['', '중에서', '은/는 몇 %?'], a: 250, b: 45, names: ['전체', '일부'], now: (a, b) => a ? { value: b / a * 100, unit: '%', how: `${s(b)} ÷ ${s(a)} × 100` } : stop('전체는 0보다 커야 해요.') },
    { id: 'change', text: ['', '에서', '으로/로 바뀌면?'], a: 40000, b: 50000, names: ['처음 값', '바뀐 값'], now: (a, b) => a ? { value: Math.abs(b - a) / a * 100, unit: '%', sub: b > a ? '늘었어요' : b < a ? '줄었어요' : '그대로예요', how: b >= a ? `(${s(b)} − ${s(a)}) ÷ ${s(a)} × 100` : `(${s(a)} − ${s(b)}) ÷ ${s(a)} × 100` } : stop('처음 값은 0보다 커야 해요.') },
    { id: 'off', text: ['', '에서', '% 빼면?'], a: 39000, b: 30, names: ['원래 값', '빼는 퍼센트'], now: (a, b) => b <= 100 ? { value: a - a * b / 100, unit: '', sub: `${show(a * b / 100)} 줄어요`, how: `${s(a)} × (100 − ${s(b)}) ÷ 100` } : stop('100% 넘게 뺄 수는 없어요.') },
    { id: 'add', text: ['', '에', '% 더하면?'], a: 50000, b: 10, names: ['원래 값', '더하는 퍼센트'], now: (a, b) => ({ value: a + a * b / 100, unit: '', sub: `${show(a * b / 100)} 늘어요`, how: `${s(a)} × (100 + ${s(b)}) ÷ 100` }) },
    { id: 'before', text: ['', '이/가', '% 뺀 값이면 원래는?'], a: 27300, b: 30, names: ['빼고 난 값', '뺀 퍼센트'], now: (a, b) => b < 100 ? { value: a / (100 - b) * 100, unit: '', how: `${s(a)} ÷ (100 − ${s(b)}) × 100` } : stop('100%보다 작아야 원래 값을 알 수 있어요.') }
  ];
  // 넣은 글을 쉼표 찍은 글로. 소수점은 하나만 둔다
  function tidy(t) { let v = String(t).replace(/[^\d.]/g, ''); const at = v.indexOf('.'); if (at >= 0) v = v.slice(0, at + 1) + v.slice(at + 1).replace(/\./g, '').slice(0, 8); let [whole, rest] = v.split('.'); whole = whole.replace(/^0+(?=\d)/, '').slice(0, 15); return whole.replace(/\B(?=(\d{3})+$)/g, ',') + (rest === undefined ? '' : (whole ? '.' : '0.') + rest); }
  const read = t => { const v = String(t).replace(/,/g, ''); return /^\d+(\.\d*)?$/.test(v) ? Number(v) : null; };
  // 숫자를 읽은 소리에 맞춘 조사. '은/는 몇 %?' 가운데 맞는 쪽만 남긴다. 45는(오), 50,000으로(만), 7로(칠)
  function josa(value, text) {
    const m = /^(은\/는|이\/가|으로\/로)/.exec(text); if (!m) return text; const [yes, no] = m[1].split('/'), v = String(value).replace(/,/g, '').replace(/\.$/, ''), d = v.at(-1) || '0', zeros = v.includes('.') ? 0 : /0*$/.exec(v)[0].length;
    const none = zeros >= 12 && zeros < 16 ? true : '2459'.includes(d), rieul = '178'.includes(d); return (none || rieul && yes === '으로' ? no : yes) + text.slice(m[1].length);
  }
  const api = { LINES, clean, show, rough, tidy, read, josa }; if (node) module.exports = api; else root.Percent = api;
})(globalThis);
