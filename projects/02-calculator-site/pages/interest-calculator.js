const I = require('../site/interest.js');
module.exports = {
  tool: ['/interest-calculator', '복리·적금·예금 이자 계산기', '세금 뺀 이자와 목표 금액까지', '계산기', 'interest', '복리 계산기 적금 이자 계산기 예금 이자 단리 월복리 연복리 이자소득세 비과세 세금우대 목표 금액 투자 수익률 엑셀 정기예금 정기적금'],
  art: 'data_trending', changed: '2026-12-28', before: '대진표', order: 1,
  check: [['예금', `document.querySelector('[data-seg=kind] [data-v=deposit]').click()`], ['복리 투자', `document.querySelector('[data-seg=kind] [data-v=invest]').click();T.type('years','40');document.querySelector('.result details').open=true`], ['목표', `document.querySelector('[data-seg=kind] [data-v=save]').click();document.querySelector('[data-seg=aim] [data-v=need]').click();T.type('goal','3,000,000,000');document.querySelector('.panel .faq').open=true`]],
  build(k) {
    const { icon, select, number, field, fold, page } = k, n = v => v.toLocaleString('ko-KR'), won = 'inputmode="numeric" max="100000000000"', rate = 'inputmode="decimal" min="0" max="100" step="any"';
    const length = (id, unit, max, value, chips) => field(id, '기간', `<span class="unit"><input class="ds-input ds-input--large" id="${id}" type="number" inputmode="numeric" min="1" max="${max}" step="1" value="${value}"><span>${unit}</span></span>`, `<div class="chips">${chips.map(([v, t]) => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-for="${id}" data-value="${v}">${t}</button>`).join('')}</div>`);
    const on = (kinds, html) => `<div data-kinds="${kinds}">${html}</div>`;
    const body = `<form class="calc"><div class="panel stack">${select('kind', '무엇을 계산할까요?', '<option value="deposit">예금</option><option value="save" selected>적금</option><option value="invest">복리 투자</option>')}
${select('aim', '알고 싶은 것', '<option value="end">모이는 돈</option><option value="need">목표 맞추기</option>')}
${on('need', number('goal', '모으고 싶은 돈 (원)', won + ' min="1" value="10000000"'))}
${on('deposit-end', number('deposit', '맡길 돈 (원)', won + ' min="1" value="10000000"', [['10000000', '1천만'], ['50000000', '5천만'], ['100000000', '1억']]))}
${on('save-end', number('monthly', '한 달에 넣을 돈 (원)', won + ' min="1" value="500000"', [['300000', '30만'], ['500000', '50만'], ['1000000', '100만']]))}
${on('invest', number('first', '처음 넣을 돈 (원)', won + ' min="0" value="5000000"'))}
${on('invest-end', number('more', '한 달에 더 넣을 돈 (원)', won + ' min="0" value="300000"'))}
${on('deposit save', number('rate', '연 이자율 (%)', rate + ' value="3"'))}
${on('invest', number('grow', '한 해 수익률 (%)', rate + ' value="5"', [], '<p class="hint">해마다 똑같이 늘어난다고 보고 계산해요.</p>'))}
${on('deposit save', length('months', '개월', 600, 12, [['6', '6개월'], ['12', '1년'], ['24', '2년'], ['36', '3년']]))}
${on('invest', length('years', '년', 60, 10, [['5', '5년'], ['10', '10년'], ['20', '20년'], ['30', '30년']]))}
<details class="faq"><summary><span id="how-say">이자 방식과 세금</span>${icon('down', 'small')}</summary><div class="stack">${on('deposit save', select('way', '이자 방식', '<option value="simple">단리</option><option value="month">월복리</option>'))}${on('invest', select('turn', '불어나는 방식', '<option value="year">연복리</option><option value="month">월복리</option>'))}
${on('deposit save', select('tax', '이자에 붙는 세금', '<option value="normal">일반 15.4%</option><option value="low">조합, 소득 기준에 맞으면 1.4%</option><option value="low26">조합, 2026년 가입 5.9%</option><option value="low27">조합, 2027년 가입 9.5%</option><option value="free">비과세 0%</option>') + '<p class="hint">조합은 농협·수협·신협·새마을금고의 예탁금이에요. 한 사람에 3천만 원까지 세금이 낮아요.</p>')}${on('invest', select('levy', '수익에 붙는 세금', '<option value="free">빼지 않기</option><option value="normal">15.4% 빼기</option>'))}</div></details>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result" aria-label="계산 결과"><div id="r" aria-live="polite"></div><div class="grow" id="growth" hidden><p class="grow-say" id="grow-say"></p><svg id="plot" class="grow-plot" role="img" aria-label="기간에 따라 불어나는 돈"></svg><div class="grow-ends"><span id="grow-a"></span><span id="grow-b"></span></div><p class="grow-key"><span><i></i>넣은 돈</span><span><i class="is-gain"></i>이자</span></p><details class="faq"><summary>표로 보기${icon('down', 'small')}</summary><div class="grow-box" tabindex="0" role="region" aria-label="기간별 표"><table class="grow-list"><thead><tr><th scope="col">기간</th><th scope="col" id="gain-head">이자</th><th scope="col">합계</th></tr></thead><tbody id="list"></tbody></table></div></details></div>
<div id="more"><button type="button" class="ds-button ds-button--large ds-button--primary keep" id="excel">${icon('save')}엑셀로 저장</button><p class="hint" id="made" role="status"></p></div></section></form>`;
    const a = I.count({ first: 1e7, rate: 4, months: 36, grow: 'simple', tax: 'free' }).gain, b = I.count({ first: 1e7, rate: 4, months: 36, grow: 'month', tax: 'free' }).gain, c = I.count({ monthly: 5e5, rate: 4, months: 12, grow: 'simple', tax: 'normal' });
    const text = fold(`<h2>단리와 복리는 얼마나 차이 나나요?</h2><p>단리는 처음 넣은 돈에만 이자가 붙고, 복리는 이자에도 이자가 붙어요. 1,000만 원을 연 4%로 3년 맡기면 단리는 ${n(a)}원, 월복리는 ${n(b)}원이에요. 세금을 떼기 전 금액이고, 기간이 길수록 차이가 커져요.</p>
<h2>적금 이자는 왜 생각보다 적나요?</h2><p>나중에 넣은 돈은 맡긴 기간이 짧아서 그래요. 연 4% 적금에 50만 원씩 12달 넣으면 600만 원의 4%인 240,000원이 아니라 ${n(c.gain)}원이 붙어요. 첫 달에 넣은 돈은 12달 치, 마지막 달에 넣은 돈은 한 달 치만 받아요. 세금을 빼면 ${n(c.gain - c.tax.all)}원이에요.</p>
<h2>이자에서 세금은 얼마나 떼나요?</h2><p>이자소득세 14%와 지방소득세 1.4%를 더해 15.4%예요. 이자가 300,000원이면 42,000원과 4,200원을 떼고 253,800원을 받아요.</p>
<h2>세금을 덜 내는 예금도 있나요?</h2><p>기초연금을 받는 65세 이상, 등록 장애인, 기초생활수급자 등은 비과세종합저축에 원금 5천만 원까지 세금 없이 맡길 수 있어요. 2028년 말까지 가입할 수 있어요. 농협·수협·신협·새마을금고 같은 조합의 예탁금은 3천만 원까지 세금이 낮아요. 지난해 총급여가 7천만 원 이하인 직장인처럼 소득 기준에 맞으면 2028년 말까지 가입한 예탁금은 소득세가 없고 농어촌특별세 1.4%만 내요. 기준을 넘으면 2026년 가입은 5.9%, 2027년 가입부터는 9.5%예요.</p>
<h2>목표 금액은 어떻게 계산하나요?</h2><p>'목표 맞추기'를 고르면 세금을 뺀 뒤 목표가 되는 금액을 찾아요. 1년 뒤 1,000만 원을 모으려면 연 3% 적금에 한 달 ${n(I.need(1e7, { rate: 3, months: 12, grow: 'simple', tax: 'normal' }, 'monthly'))}원씩 넣으면 돼요.</p>
<h2>엑셀에서는 어떤 공식을 쓰나요?</h2><p>단리 적금 이자는 =500000*4%/12*12*13/2처럼 써요. 월복리 적금이 만기에 되는 돈은 =FV(4%/12,12,-500000,0,1), 월복리 예금은 =10000000*(1+4%/12)^12예요. 모두 세금을 떼기 전 금액이에요.</p>
<p class="note">소득세법 제129조와 조세특례제한법 제88조의2·제89조의3은 2027년 1월 1일에 시행하는 법으로, 농어촌특별세법 제5조는 지금 시행 중인 법으로 확인했어요. 은행은 날 수로 이자를 계산해서 몇 원에서 몇백 원까지 다를 수 있어요. 복리 투자는 넣은 수익률이 이어진다고 본 계산일 뿐이고, 실제로는 원금보다 줄 수도 있어요.</p>`);
    const script = `
const short=v=>v>=1e8?(Math.floor(v/1e6)/100).toLocaleString('ko-KR')+'억 원':v>=1e7?Math.round(v/1e4).toLocaleString('ko-KR')+'만 원':won(Math.round(v));let book=null,word='이자',marks=[],points=[];
const KEY='interest',IDS=['kind','aim','goal','deposit','monthly','first','more','rate','grow','months','years','way','turn','tax','levy'],start={};IDS.forEach(i=>start[i]=$(i).value);
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)IDS.forEach(i=>{const e=$(i);if(typeof s[i]!=='string')return;if(e.tagName==='SELECT'){if([...e.options].some(o=>o.value===s[i]))e.value=s[i]}else e.value=s[i]})}catch(e){}
function show(i){const at=i<0?marks.length-1:i,[paid,gain]=points[marks[at]-1];$('grow-say').innerHTML='<strong>'+Interest.span(marks[at])+' 뒤</strong><span>넣은 돈 '+short(paid)+'</span><span>'+word+' '+short(gain)+'</span>';$('plot').querySelectorAll('g').forEach((g,j)=>g.classList.toggle('is-off',i>=0&&j!==i))}
function draw(r,months){points=r.points;marks=Interest.marks(months);const H=160,top=Math.max(...marks.map(m=>points[m-1][0]+points[m-1][1])),w=100/marks.length,gap=marks.length>30?.14:.24;
$('plot').innerHTML=marks.map((m,i)=>{const [a,b]=points[m-1],x=(i+gap/2)*w,h=a/top*H,g=b/top*H,cut=g>3?2:0;return '<g><rect class="hit" x="'+i*w+'%" y="0" width="'+w+'%" height="'+H+'"/><rect class="paid" x="'+x+'%" y="'+(H-h)+'" width="'+w*(1-gap)+'%" height="'+h+'" rx="2"/>'+(g?'<rect class="gain" x="'+x+'%" y="'+(H-h-g)+'" width="'+w*(1-gap)+'%" height="'+Math.max(1,g-cut)+'" rx="2"/>':'')+'</g>'}).join('');
$('grow-a').textContent=marks.length>1?Interest.span(marks[0]):'';$('grow-b').textContent=Interest.span(months);$('list').innerHTML=marks.map(m=>{const [a,b]=points[m-1];return '<tr><th scope="row">'+Interest.span(m)+'</th><td>'+Math.round(b).toLocaleString('ko-KR')+'</td><td>'+Math.round(a+b).toLocaleString('ko-KR')+'</td></tr>'}).join('');show(-1);$('growth').hidden=false}
const over=e=>{const b=$('plot').getBoundingClientRect(),i=Math.min(marks.length-1,Math.max(0,Math.floor((e.clientX-b.left)/b.width*marks.length)));show(i)};$('plot').addEventListener('pointermove',over);$('plot').addEventListener('pointerdown',over);$('plot').addEventListener('pointerleave',()=>show(-1));
function run(){const kind=$('kind').value,aim=$('aim').value,inv=kind==='invest';document.querySelectorAll('[data-kinds]').forEach(e=>{e.hidden=!e.dataset.kinds.split(' ').some(v=>v===kind||v===aim||v===kind+'-'+aim)});
try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(IDS.map(i=>[i,$(i).value]))))}catch(e){}
const grow=inv?$('turn').value:$('way').value,tax=inv?$('levy').value:$('tax').value;$('how-say').textContent='이자 방식과 세금: '+Interest.GROWS[grow]+', '+(tax==='free'?(inv?'세금 안 뺌':'비과세'):tax==='normal'?'15.4%':Interest.TAXES[tax][0].slice(3));
book=null;$('more').hidden=$('growth').hidden=true;$('made').textContent='';$('peek').textContent='';
const rate=num(inv?'grow':'rate'),span=num(inv?'years':'months');if(rate===null)return bad((inv?'수익률':'이자율')+'을 0에서 100 사이 숫자로 넣어 주세요.');if(span===null)return bad(inv?'기간을 1년에서 60년 사이로 넣어 주세요.':'기간을 1개월에서 600개월 사이로 넣어 주세요.');
const o={first:0,monthly:0,rate,months:inv?span*12:span,grow,tax};let need=null,key=kind==='deposit'?'first':'monthly';
if(inv){o.first=num('first');if(o.first===null)return bad('처음 넣을 돈을 넣어 주세요. 없으면 0을 넣어요.')}
if(aim==='need'){const goal=num('goal');if(goal===null)return bad('모으고 싶은 돈을 넣어 주세요.');need=o[key]=Interest.need(goal,o,key)}else{const id=kind==='deposit'?'deposit':inv?'more':'monthly';o[key]=num(id);if(o[key]===null)return bad(inv?'한 달에 더 넣을 돈을 넣어 주세요. 없으면 0을 넣어요.':'금액을 넣어 주세요.')}
const r=Interest.count(o);if(!r.paid)return bad('넣을 돈을 적어 주세요.');book=o;$('more').hidden=false;
const label=need===null?Interest.span(o.months)+' 뒤 '+(tax==='free'&&inv?'모이는 돈':'받는 돈'):key==='first'?'지금 맡길 돈':'한 달에 넣을 돈',big=need===null?r.net:need,gain=inv?'늘어난 돈':'이자';
$('peek').innerHTML=label+' <strong>'+won(big)+'</strong>';
$('r').innerHTML='<p class="result-label">'+label+'</p><p class="result-value'+MoneyBook.fit(big)+'">'+won(big)+'</p>'+rows(row('넣은 돈 모두',won(r.paid))+row(gain+(r.tax.all?' (세금 떼기 전)':''),'+'+won(r.gain))+(r.tax.all?row('세금','−'+won(r.tax.all)):''))+(need===null?(r.tax.all?'<div class="money-net"><span>세금 뺀 '+gain+'</span><strong>'+won(r.gain-r.tax.all)+'</strong></div>':''):'<div class="money-net"><span>'+Interest.span(o.months)+' 뒤 받는 돈</span><strong>'+won(r.net)+'</strong></div>')+(need===0?'<p class="hint sev-irp">처음 넣는 돈만으로 목표를 채워서, 달마다 더 넣지 않아도 돼요.</p>':'');
word=gain;document.querySelector('.grow-key span:last-child').lastChild.textContent=$('gain-head').textContent=gain;draw(r,o.months)}
MoneyBook.button($('excel'),$('made'),'이자 계산',()=>book&&Interest.sheets(book,MoneyBook),'금액이나 이자율을 고치면 달마다 표도 다시 계산돼요.');`;
    page('interest-calculator.html', '복리 계산기 - 적금·예금 이자, 세후 금액과 목표 금액, 엑셀', '예금, 적금, 복리 투자를 한 곳에서 계산해요. 단리와 월복리, 이자소득세 15.4%를 뺀 금액, 해마다 불어나는 그래프, 목표까지 한 달에 넣을 돈이 바로 나와요.', body + `<div class="prose">${text}</div>`, script, '<script src="/money-xlsx.js"></script><script src="/interest.js"></script>');
  }
};
