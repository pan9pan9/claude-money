// 돈 계산기들(부가세, 퇴직금, 이자, 대출, 퍼센트)이 함께 쓰는 엑셀 틀. 노란 칸은 고치는 칸, 나머지는 수식이다
(root => {
  const node = typeof module === 'object', INK = '151A23', SUB = '667080', NAVY = '1C2742', LINE = 'D9DEE8', PAPER = 'F4F6FA', WON = '#,##0', PCT = '0.00"%"';
  const input = { color: '0000FF', fill: 'FFF6D6', line: 'E5D28A', box: 1 };
  const S = {
    title: { size: 16, bold: 1, color: 'FFFFFF', fill: NAVY, indent: 1 }, lead: { size: 10, color: 'FFFFFF', fill: NAVY, indent: 1 }, head: { size: 10, bold: 1, color: SUB, fill: PAPER, line: LINE, h: 'center', wrap: 1 },
    key: { size: 11, color: INK, line: LINE, indent: 1 }, bold: { size: 11, bold: 1, color: NAVY, line: LINE, indent: 1 }, note: { size: 10, color: SUB, line: LINE, indent: 1 }, no: { size: 10, color: SUB, line: LINE, h: 'center' },
    text: { ...input, indent: 1 }, won: { ...input, h: 'right', fmt: WON }, rate: { ...input, h: 'right', fmt: PCT }, count: { ...input, h: 'right', fmt: 'General' }, pick: { ...input, h: 'center' }, date: { ...input, h: 'center', fmt: 'yyyy-mm-dd' },
    out: { size: 11, color: INK, line: LINE, h: 'right', fmt: WON }, num: { size: 11, color: INK, line: LINE, h: 'right', fmt: '#,##0.##' }, day: { size: 11, color: INK, line: LINE, h: 'center', fmt: 'yyyy-mm-dd' }, sum: { size: 12, bold: 1, color: NAVY, line: LINE, h: 'right', fmt: WON }
  };
  const AZ = 'ABCDEFGHIJKLMNOP';
  // 시트 하나. put('B3', 값 또는 '=수식', 모양, 엑셀에만 적을 수식). 마지막 것은 우리 셈이 모르는 함수(PMT, 거듭제곱)일 때 쓴다
  function make(name, cols, more) {
    const s = { name, cols, cells: new Map(), tall: {}, merges: [], lists: [], native: {}, ...more };
    s.put = (ref, v, look, own) => { s.cells.set(ref, typeof v === 'string' && v[0] === '=' ? { f: v.slice(1), s: look } : { v: v ?? null, s: look }); if (own) s.native[ref] = own; return s; };
    s.band = (title, lead) => { const last = AZ[cols.length - 1]; cols.forEach((_, i) => { s.put(AZ[i] + 1, i ? null : title, S.title); s.put(AZ[i] + 2, i ? null : lead, S.lead); }); s.merges.push(`A1:${last}1`, `A2:${last}2`); s.tall[1] = 34; s.tall[2] = 22; return s; };
    s.row = (r, list) => { list.forEach(([v, look], i) => s.put(AZ[i] + r, v, look)); return s; };
    return s;
  }
  const esc = s => s.replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`);
  function files(sheets, Book) {
    const out = Book.book(sheets);
    sheets.forEach((s, i) => { const f = out.find(x => x.name === `xl/worksheets/sheet${i + 1}.xml`), refs = Object.entries(s.native); if (!refs.length) return;
      let x = new TextDecoder().decode(f.bytes); for (const [ref, own] of refs) { const next = x.replace(new RegExp(`(<c r="${ref}" s="\\d+">)(?:<f>[^<]*</f>)?<v>`), (_, a) => `${a}<f>${esc(own)}</f><v>`); if (next === x) throw Error('칸 없음 ' + ref); x = next; }
      f.bytes = new TextEncoder().encode(x); });
    return out;
  }
  const got = {}, load = src => got[src] ||= new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { delete got[src]; e.remove(); no(Error(src)); }; document.head.append(e); });
  // 단추를 누르면 엑셀을 만들어 저장한다. sheets()는 누를 때 부른다
  function button(b, say, name, sheets, after) {
    b.addEventListener('click', async () => { const list = sheets(); if (!list) return; b.disabled = true; say.textContent = '만드는 중';
      try { for (const f of ['/papers.js', '/xlsx.js']) await load(f); root.Papers.inside.save(new Blob(root.Papers.zip(files(list, root.Book)), { type: root.Book.TYPE }), name + '.xlsx'); say.textContent = `'${name}.xlsx' 파일을 저장했어요. ${after}`; }
      catch (e) { console.error(e); say.textContent = '만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; } b.disabled = false; });
  }
  // 누르면 숫자만 복사되는 줄. data-copy에 복사할 숫자를 둔다
  function copies(box) {
    box.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; const say = b.querySelector('.copy-say'); let ok = true;
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch (x) { const t = document.createElement('textarea'); t.value = b.dataset.copy; t.style.position = 'fixed'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); b.focus(); }
      say.textContent = ok ? '복사했어요' : '복사 못 했어요'; b.classList.add('is-done'); clearTimeout(b.wait); b.wait = setTimeout(() => { say.textContent = ''; b.classList.remove('is-done'); }, 1500); });
  }
  // 큰 숫자가 두 줄로 갈라지지 않게 길이에 맞춰 글씨를 줄인다(money.css의 is-fit-…)
  const fit = v => { const l = (typeof v === 'number' ? v.toLocaleString('ko-KR') : v).length; return l > 13 ? ' is-fit-3' : l > 10 ? ' is-fit-2' : l > 8 ? ' is-fit-1' : ''; };
  const api = { S, AZ, make, files, button, copies, fit }; if (node) module.exports = api; else root.MoneyBook = api;
})(globalThis);
