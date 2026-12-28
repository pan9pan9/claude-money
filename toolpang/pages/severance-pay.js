const V = require('../site/severance.js');
module.exports = {
  tool: ['/severance-pay', '퇴직금 계산기', '세금을 떼고 실제로 받을 돈까지', '급여·세금', 'severance', '퇴직금 계산기 엑셀 세전 세후 알바 세금 고용노동부 퇴직소득세 평균임금 통상임금 irp 퇴사 1년 미만 실수령액 근속연수'],
  art: 'vault', changed: '2026-12-28', order: 2,
  check: [['달마다', `document.querySelector('[data-seg=same] [data-v=no]').click();document.querySelectorAll('#months input')[1].value='450,000';document.querySelectorAll('#months input')[1].dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('.result details').open=true`], ['긴 근속', `document.querySelector('[data-seg=same] [data-v=yes]').click();T.type('hire','1996-05-13');T.type('wage','12,500,000')`], ['1년 미만', `T.type('hire','2026-03-02')`], ['주 15시간 미만', `T.type('hire','2023-03-02');document.querySelector('[data-seg=week] [data-v=less]').click()`]],
  build(k) {
    const { icon, select, number, field, fold, page } = k, won = n => n.toLocaleString('ko-KR');
    const when = (id, label, value, chips = '') => field(id, label, `<input class="ds-input ds-input--large" id="${id}" type="date" min="1970-01-01" max="2099-12-31" value="${value}">`, chips);
    const body = `<form class="calc"><div class="panel stack">${when('hire', '입사일', '2023-03-02')}
${when('last', '마지막으로 일한 날', '2026-12-31')}
${number('wage', '한 달 월급, 세금 떼기 전 (원)', 'inputmode="numeric" min="1" max="1000000000" value="3000000"')}
${select('same', '퇴사 전 석 달 월급이 같았나요?', '<option value="yes">같아요</option><option value="no">달라요</option>')}
<div id="months" class="sev-months" hidden></div>
${select('week', '일주일에 일한 시간', '<option value="more">15시간 이상</option><option value="less">15시간 미만</option>')}
<details class="faq"><summary>상여금·수당 넣기${icon('down', 'small')}</summary><div class="stack">${number('bonus', '한 해 상여금 (원)', 'inputmode="numeric" min="0" max="10000000000" placeholder="0"')}${number('leave', '최근 1년에 받은 연차수당 (원)', 'inputmode="numeric" min="0" max="1000000000" placeholder="0"')}<div id="f-extra">${number('extra', '월급에 든 연장·야간·휴일수당 (원)', 'inputmode="numeric" min="0" max="1000000000" placeholder="0"', [], '<p class="hint">일한 시간에 따라 달라지는 돈만 넣어요. 통상임금에서 빼요.</p>')}</div></div></details>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result" aria-label="계산 결과"><div id="r" aria-live="polite"></div><div id="more"><button type="button" class="ds-button ds-button--large ds-button--primary keep" id="excel">${icon('save')}엑셀로 저장</button><p class="hint" id="made" role="status"></p></div></section></form>`;
    const table = [1, 2, 3, 5, 10, 15, 20].map(y => { const hire = V.day(2027 - y, 1, 1), row = [3e6, 4e6, 5e6].map(w => V.count({ hire, last: V.day(2026, 12, 31), wage: w }).tax.net); return `<tr><td>${y}년</td>${row.map(n => `<td>${n >= 1e8 ? '1억 ' + won(Math.round(n / 1e4) - 1e4) : won(Math.round(n / 1e4))}만</td>`).join('')}</tr>`; }).join('');
    const ex = V.count({ hire: V.day(2023, 3, 2), last: V.day(2026, 12, 31), wage: 3e6 });
    const text = `<h2>월급과 근속별 퇴직금</h2><p>세금을 뺀 금액이에요. 2026년 12월 31일까지 일했고, 월급이 모두 매달 똑같이 받는 돈일 때예요.</p><table><thead><tr><th scope="col">근속</th><th scope="col">월 300만 원</th><th scope="col">월 400만 원</th><th scope="col">월 500만 원</th></tr></thead><tbody>${table}</tbody></table>` + fold(`<h2>퇴직금은 어떻게 계산하나요?</h2><p>하루 임금 × 30일 × 일한 날 ÷ 365예요. 하루 임금은 퇴사 전 석 달 동안 받은 돈을 그 기간의 날 수로 나눈 평균임금이에요. 월급 300만 원이고 석 달이 92일이면 900만 원 ÷ 92일 = ${won(ex.mean)}원이에요.</p>
<h2>왜 평균임금이 아니라 통상임금으로 계산되나요?</h2><p>법에서 평균임금이 통상임금보다 적으면 통상임금을 쓰라고 정했어요. 월급 300만 원이 모두 매달 똑같이 받는 돈이면 하루 통상임금은 300만 원 ÷ 209시간 × 8시간 = ${won(ex.plain)}원이라 평균임금보다 커요. 월급에 연장·야간수당이 섞여 있으면 그만큼 빼야 하니 '상여금·수당 넣기'에 적어 주세요.</p>
<h2>정기상여금도 통상임금에 들어가나요?</h2><p>들어갈 수 있어요. 정해진 날에 모두에게 주는 상여금은 재직 조건이 붙어 있어도 통상임금이라는 <a href="https://www.moel.go.kr/local/tongyeong/news/notice/noticeView.do?bbs_seq=20250200626">대법원 판결(2024년 12월 19일)</a>이 있어요. 여기서는 상여금을 평균임금에만 넣어요. 회사 상여금이 여기에 해당하면 실제 퇴직금이 더 클 수 있으니 회사나 고용노동부(1350)에 물어보세요.</p>
<h2>알바도 퇴직금을 받나요?</h2><p>1년 넘게 일했고 일주일에 평균 15시간 이상 일했으면 받아요. 시급으로 받았다면 '달라요'를 골라 달마다 받은 돈을 넣고, 월급 칸에는 평소 한 달에 받은 돈을 주휴수당까지 넣어 주세요.</p>
<h2>세금은 얼마나 떼나요?</h2><p>오래 일할수록 적게 떼요. 퇴직금 1억 원에 근속 20년이면 퇴직소득세 1,120,000원과 지방소득세 112,000원이에요. 근속연수만큼 먼저 빼 주고, 남은 돈을 한 해 치로 바꿔 세율을 매기기 때문이에요.</p>
<h2>IRP로 받으면 세금이 줄어드나요?</h2><p>받을 때는 세금을 떼지 않고 모두 들어와요. 세금은 나중에 꺼낼 때 내요. 55세 이후 연금으로 나눠 받으면 원래 낼 세금의 70%만 내고, 받은 지 10년이 넘으면 60%, 20년이 넘으면 50%만 내요. 한 번에 꺼내면 원래 세금을 그대로 내요. 55세가 넘어 퇴직했거나 퇴직금이 300만 원 이하이면 보통 통장으로도 받을 수 있어요.</p>
<h2>퇴직금은 언제까지 받아야 하나요?</h2><p>퇴사한 날부터 14일 안에 받아야 해요. 회사와 합의하면 늦출 수 있어요.</p>
<h2>퇴직연금(DC형)이면 금액이 다른가요?</h2><p>네. DC형은 회사가 해마다 그해 임금의 12분의 1 이상을 계좌에 넣어 주고, 그 돈과 굴린 결과를 받아요. 이 계산은 퇴직금 제도와 DB형에 맞아요.</p>
<h2>넣은 월급이 저장되나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 계산하고, 창을 닫으면 사라져요.</p>
<p class="note">근로자퇴직급여 보장법 제4조·제8조·제9조, 근로기준법 제2조, 소득세법 제48조·제55조·제129조를 2026년 12월에 확인했어요. 세금 계산은 2027년 1월 1일에 시행하는 소득세법에서도 같아요. 육아휴직이나 병가처럼 석 달 안에 쉰 기간이 있으면 그 기간과 임금을 빼고 계산해야 해서 결과가 달라요.</p>`);
    const script = `
const TODAY=(()=>{const t=new Date();return Severance.day(t.getFullYear(),t.getMonth()+1,t.getDate())})(),two=v=>v.toLocaleString('ko-KR',{maximumFractionDigits:2})+'원',md=n=>{const p=Severance.parts(n);return p[1]+'월 '+p[2]+'일'};
let book=null,shape='',mine=false;
const inputs=()=>[...$('months').querySelectorAll('input')],plain=e=>Number(noDot(e.value).replace(/\\D/g,''))||0;
// 달마다 넣는 칸. 처음에는 월급을 날 수로 나눠 채워 두고, 손댄 뒤에는 그대로 둔다
function months(last,wage){const list=Severance.spans(last+1),key=list.map(x=>x.from).join();if(key===shape&&(mine||!wage))return;if(key!==shape){const old=mine?inputs().map(e=>e.value):[];shape=key;
$('months').innerHTML='<div class="sev-head" aria-hidden="true"><span></span><span>기본급 등</span><span>연장·야간 등</span></div>'+list.map((x,i)=>{const p=Severance.parts(x.from),q=Severance.parts(x.to),t=x.days===x.whole?p[1]+'월':p[1]+'월 '+p[2]+'~'+q[2]+'일';return '<div class="sev-month"><span>'+t+'</span><input class="ds-input" inputmode="numeric" autocomplete="off" data-money data-min="0" data-max="1000000000" aria-label="'+t+' 기본급 등" value="'+(old[i*2]||'')+'"><input class="ds-input" inputmode="numeric" autocomplete="off" data-money data-min="0" data-max="1000000000" placeholder="0" aria-label="'+t+' 연장·야간 등" value="'+(old[i*2+1]||'')+'"></div>'}).join('');if(mine)return}
if(wage)inputs().forEach((e,i)=>{if(i%2===0){const x=list[i/2];e.value=Math.round(wage*x.days/x.whole).toLocaleString('ko-KR')}})}
$('months').addEventListener('input',()=>{mine=true},true);
const none=(t,why)=>{$('r').innerHTML='<p class="verdict is-no">'+t+'</p><p class="why">'+why+'</p>';$('peek').innerHTML='퇴직금 <strong>없음</strong>'};
function run(){const differ=$('same').value==='no',hire=Severance.date($('hire').value),last=Severance.date($('last').value),wage=num('wage');book=null;$('more').hidden=true;$('made').textContent='';$('peek').textContent='';$('months').hidden=!differ;$('f-extra').hidden=differ;document.querySelector('label[for=wage]').textContent=differ?'다달이 정해진 월급, 세금 떼기 전':'한 달 월급, 세금 떼기 전';
if(last!==null&&differ)months(last,wage);
if(hire===null)return bad('입사일을 넣어 주세요.');if(last===null)return bad('마지막으로 일한 날을 넣어 주세요.');if(last<hire)return bad('마지막으로 일한 날이 입사일보다 앞이에요. 날짜를 확인해 주세요.');if(wage===null)return bad('한 달 월급을 넣어 주세요.');
if($('week').value==='less')return none('퇴직금을 받는 대상이 아니에요','4주 평균으로 일주일에 15시간 미만 일하면 법으로 정한 퇴직금이 없어요. 15시간을 넘긴 기간이 1년 이상이면 받을 수 있으니, 주마다 일한 시간을 확인해 보세요.');
const o={hire,last,wage,extra:differ?0:num('extra')||0,bonus:num('bonus')||0,leave:num('leave')||0};if(o.extra>wage)return bad('연장·야간·휴일수당이 월급보다 많아요. 금액을 확인해 주세요.');
if(differ)o.got=inputs().reduce((a,e)=>a+plain(e),0);const r=Severance.count(o),t=r.tax;
if(!r.enough)return none('아직 1년이 안 됐어요',Severance.say(r.full-1)+'까지 일하면 퇴직금을 받을 수 있어요. 지금은 '+r.days.toLocaleString('ko-KR')+'일 일했어요.');
book=o;$('more').hidden=false;$('peek').innerHTML='세금 뺀 퇴직금 <strong>'+won(t.net)+'</strong>';
const by=r.by==='plain';
$('r').innerHTML='<p class="result-label">퇴직금 (세금 떼기 전)</p><p class="result-value'+MoneyBook.fit(r.pay)+'">'+won(r.pay)+'</p>'+rows(row('퇴직소득세',t.income?'−'+won(t.income):'없음')+row('지방소득세',t.local?'−'+won(t.local):'없음'))+'<div class="money-net"><span>세금을 뺀 퇴직금</span><strong>'+won(t.net)+'</strong></div>'
+'<p class="hint sev-irp">'+(t.all?'IRP로 받으면 세금을 나중에 내서, 떼기 전 금액이 모두 들어와요.':'')+'</p>'
+'<details class="faq"'+(open?' open':'')+'><summary>어떻게 나온 금액인가요?'+${JSON.stringify(icon('down', 'small'))}+'</summary><div class="stack sev-how"><p class="hint">'+two(r.use)+' × 30일 × '+r.days.toLocaleString('ko-KR')+'일 ÷ 365</p>'+rows(row('일한 날',r.days.toLocaleString('ko-KR')+'일')+row('하루 평균임금',two(r.mean))+row('하루 통상임금',two(r.plain))+row('석 달 ('+r.span+'일)',md(r.start)+'~'+md(last))+row('근속연수 (세금)',t.years+'년'))+'<p class="hint">'+(by?'통상임금이 더 커서 법에 따라 통상임금으로 계산했어요.':'평균임금이 통상임금보다 커서 평균임금으로 계산했어요.')+'</p></div></details>'}
let open=false;$('r').addEventListener('toggle',e=>{open=e.target.open},true);
MoneyBook.button($('excel'),$('made'),'퇴직금 계산',()=>book&&Severance.sheets(book,MoneyBook),'날짜나 월급을 고치면 세금까지 다시 계산돼요.');`;
    page('severance-pay.html', '퇴직금 계산기 - 세전·세후, 퇴직소득세와 알바까지, 엑셀 저장', '입사일, 퇴사일, 월급을 넣으면 퇴직소득세를 뺀 퇴직금이 나와요. 고용노동부 방식대로 평균임금과 통상임금을 견주고, 달마다 다른 월급과 상여금도 넣을 수 있어요.', body + `<div class="prose is-table is-num">${text}</div>`, script.replace('let open=false;', '').replace("let book=null,", 'let open=false,book=null,'), '<script src="/money-xlsx.js"></script><script src="/severance.js"></script>');
  }
};
