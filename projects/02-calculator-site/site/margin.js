// 판매가와 마진. 화면은 margin-ui.js, 엑셀은 margin-xlsx.js. 셈을 고치면 엑셀 수식도 함께 고친다(test-margin.js가 둘을 견준다)
(root => {
  // o = { cost(원가), extra(배송비·포장비), fee(수수료 %), vat(부가세를 내는 일반과세자) }. 부가세는 판매가·원가·수수료에 모두 10%가 들어 있다고 본다
  const TAX = 1.1, part = o => o.cost + o.extra;
  function at(price, o) {
    const charge = Math.round(price * o.fee / 100 + 1e-7), left = price - charge - part(o), vat = o.vat ? Math.round(left / 11) : 0, profit = left - vat;
    return { price, charge, vat, profit, margin: price ? Math.round(profit / price * 1000) / 10 : 0, up: part(o) ? Math.round(profit / part(o) * 1000) / 10 : null };
  }
  // 마진율이 margin % 남는 판매가. 10원 단위로 올린다. 못 구하면 null
  function priceFor(margin, o) {
    const left = 100 - o.fee - margin * (o.vat ? TAX : 1);
    return left <= 1e-9 ? null : Math.ceil(part(o) * 10 / left - 1e-9) * 10;
  }
  const even = o => priceFor(0, o); // 본전 판매가
  const off = (price, pct) => Math.round(price * (100 - pct) / 100 + 1e-7);
  // 한 달에 나가는 돈을 메우려면 몇 개를 팔아야 하나
  const count = (fixed, profit) => profit > 0 ? Math.ceil(fixed / profit) : null;
  // 스마트스토어 수수료 %(부가세 포함). 판매자센터 도움말 15759, 5004(2025-10-01 결제부터). 2026-12-28 확인
  const NAVER = { sale: { store: 3, link: 1 }, pay: { small: 1.947, mid1: 2.563, mid2: 2.728, mid3: 3.003, big: 3.63 } };
  const naver = (way, size) => Math.round((NAVER.sale[way] + NAVER.pay[size]) * 1000) / 1000;
  // 엑셀에서 복사한 줄: 상품, 원가, 배송비, 판매가. 숫자가 둘이면 원가와 판매가로 본다
  function rows(text) {
    const money = s => { const t = s.replace(/[,\s원₩]/g, ''); return /^\d+(\.\d+)?$/.test(t) ? Math.round(Number(t)) : null; };
    return text.split(/\r?\n/).map(line => {
      const c = line.split('\t').map(s => s.trim()); if (!c.some(Boolean)) return null;
      const first = money(c[0]) === null || c.length > 3 ? c.shift() : '', n = c.map(money).filter(v => v !== null); if (!n.length) return null;
      return { name: first, cost: n[0], extra: n.length > 2 ? n[1] : null, price: n.length > 2 ? n[2] : n[1] ?? null };
    }).filter(Boolean);
  }
  const api = { at, priceFor, even, off, count, NAVER, naver, rows };
  if (typeof module === 'object') module.exports = api; else root.Margin = api;
})(globalThis);
