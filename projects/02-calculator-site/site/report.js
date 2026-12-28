// 통신판매업 신고 면제 확인. 근거: 통신판매업 신고 면제 기준에 대한 고시(제2022-4호), 전자상거래법 제10조(쇼핑몰 첫 화면에 적을 것)
(root => {
  /** tx: simple 간이과세자, general 일반과세자, corp 법인. n: 작년 온라인 판매 under 50회 미만, over 50회 이상, new 올해 시작 */
  function check(tx, n) {
    const s = tx === 'simple', free = s || n !== 'over';
    return { free, why: s ? '간이과세자는 판매 횟수와 관계없이 면제예요.' : n === 'under' ? '작년 온라인 판매가 50회 미만이라 면제예요.' : n === 'new' ? '작년 판매가 없어 50회 미만에 들어가요. 새로 시작한 경우는 고시에 따로 적혀 있지 않으니 구청에 한 번 확인하세요.' : '간이과세자가 아니고 작년 온라인 판매가 50회 이상이에요. 사업장이 있는 시·군·구청에 신고하세요.',
      warn: !s && n !== 'over' ? '올해 판매가 50회 이상이면 내년에는 신고 대상이 될 수 있어요.' : '', ask: free ? `안녕하세요. 저희는 ${s ? '간이과세자' : n === 'new' ? '올해 판매를 시작해 작년 온라인 판매가 없는 사업자' : '작년 온라인 판매가 50회 미만인 사업자'}로, 「통신판매업 신고 면제 기준에 대한 고시」에 따른 신고 면제 대상입니다. 통신판매업 신고번호 없이 입점할 수 있는지, 대신 필요한 서류가 있는지 알려 주시면 감사하겠습니다.` : '' };
  }
  const digits = s => s.replace(/\D/g, '');
  /** 사업자등록번호 끝자리 확인. 열 자리가 아니면 null */
  function bizOk(s) { const d = [...digits(s)].map(Number); if (d.length !== 10) return null; const k = [1, 3, 7, 1, 3, 7, 1, 3, 5], sum = k.reduce((a, w, i) => a + d[i] * w, 0) + Math.floor(d[8] * 5 / 10); return (10 - sum % 10) % 10 === d[9]; }
  const biz = s => { const d = digits(s); return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}` : s.trim(); };
  const ROWS = [['shop', '상호'], ['boss', '대표자'], ['no', '사업자등록번호'], ['sale', '통신판매업 신고번호'], ['addr', '주소'], ['tel', '전화'], ['mail', '이메일'], ['host', '호스팅 서비스']];
  /** 쇼핑몰 맨 아래에 넣을 글. 신고번호는 비우면 뺀다 */
  function footer(v) { const t = k => (v[k] || '').trim().replace(/\s+/g, ' '), list = ROWS.filter(([k]) => t(k)).map(([k, n]) => `${n}: ${k === 'no' ? biz(t(k)) : t(k)}`), need = ROWS.filter(([k]) => k !== 'sale' && !t(k)).map(x => x[1]); return { text: list.join('\n'), need }; }
  const api = { check, bizOk, biz, footer, ROWS };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = ICON => {
    const $ = id => document.getElementById(id), copy = (id, text) => $(id).addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(text()); } catch (e) { ok = false; } root.Label.say($(id), ok ? '복사했어요' : '복사 안 됨'); });
    function run() {
      const a = check($('tx').value, $('n').value); $('v').className = 'verdict is-' + (a.free ? 'yes' : 'ask'); $('v').innerHTML = ICON[a.free ? 'yes' : 'ask']; $('v').append(a.free ? '신고하지 않아도 돼요' : '신고해야 해요'); $('y').textContent = a.why;
      $('w').hidden = !a.warn; $('w').lastElementChild.textContent = a.warn; $('free').hidden = !a.free; $('must').hidden = a.free; $('msg').textContent = a.ask; document.querySelectorAll('[data-who]').forEach(e => { e.hidden = (e.dataset.who === 'corp') !== ($('tx').value === 'corp'); });
    }
    function foot() { const o = footer(Object.fromEntries(ROWS.map(([k]) => [k, $('f-' + k).value]))), bad = bizOk($('f-no').value) === false; $('ft').textContent = o.text; $('ft-box').hidden = !o.text; $('ft-need').textContent = [bad && '사업자등록번호가 맞는지 봐 주세요.', o.need.length && `아직 안 넣은 것: ${o.need.join(', ')}`].filter(Boolean).join(' '); }
    document.querySelector('form').addEventListener('input', run); $('foot').addEventListener('input', foot);
    copy('cp', () => $('msg').textContent); copy('ft-cp', () => $('ft').textContent); addEventListener('pageshow', () => { run(); foot(); }); run(); foot();
  };
  root.Report = api;
})(globalThis);
