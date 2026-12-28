module.exports = {
  tool: ['/vat-calculator', '부가세 계산기', '공급가액, 세액, 합계를 한 번에', '급여·세금', 'vat', '부가세 계산기 엑셀 공식 소수점 1.1 다운로드 부가가치세 vat 공급가액 세액 합계 역산 포함 별도 분리 세금계산서 간이과세자 10%'],
  art: 'building_government', changed: '2026-12-28', order: 1,
  check: [['공급가액', `document.querySelector('[data-seg=by] [data-v=supply]').click();T.type('amount','12,345,678,905')`], ['여러 줄', `document.getElementById('add').click();document.querySelectorAll('.vat-line')[3].querySelector('input').value='긴 품목 이름';const m=document.querySelectorAll('.vat-line')[3].querySelectorAll('input')[1];m.value='9876543210';m.dispatchEvent(new Event('input',{bubbles:true}))`], ['지우기', `document.getElementById('clear').click()`]],
  build(k) {
    const { icon, select, number, fold, page } = k;
    const body = `<form><div class="calc"><div class="panel stack">${select('by', '어떤 금액을 알고 있나요?', '<option value="total">합계 (부가세 포함)</option><option value="supply">공급가액 (부가세 별도)</option>')}
${number('amount', '합계 금액 (원)', 'inputmode="numeric" min="0" max="9999999999999" value="1100000"')}
${select('way', '부가세의 1원 미만', '<option value="round">반올림</option><option value="down">버림</option><option value="up">올림</option>')}<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result" id="r" aria-live="polite" aria-label="계산 결과"></section></div>
<section class="vat-many"><div class="vat-top"><h2>여러 줄 한꺼번에</h2><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="clear">모두 비우기</button></div><p class="hint">위에서 고른 기준으로 줄마다 계산해요. 엑셀에서 품목과 금액을 복사해 칸에 붙여 넣어도 돼요.</p>
<div class="vat-head" aria-hidden="true"><span>품목</span><span id="col-0"></span><span id="col-1"></span><span id="col-2"></span><span></span></div><div id="lines"></div>
<button type="button" class="ds-button ds-button--medium ds-button--secondary" id="add">${icon('plus')}줄 더하기</button><div class="vat-sum" id="sum" aria-live="polite"></div>
<button type="button" class="ds-button ds-button--large ds-button--primary" id="excel">${icon('save')}엑셀로 저장</button><p class="hint" id="made" role="status"></p></section></form>`;
    const text = fold(`<h2>합계에서 부가세는 어떻게 빼나요?</h2><p>합계를 1.1로 나누면 공급가액이에요. 합계가 1,100,000원이면 1,100,000 ÷ 1.1 = 1,000,000원이 공급가액이고, 나머지 100,000원이 부가세예요. 합계에서 10%를 바로 빼면 990,000원이 되어 틀려요. 부가세는 합계가 아니라 공급가액의 10%라서 그래요.</p>
<h2>엑셀에서는 어떤 공식을 쓰나요?</h2><p>A1에 합계가 있으면 부가세는 =ROUND(A1/11,0), 공급가액은 =A1-ROUND(A1/11,0)이에요. A1에 공급가액이 있으면 부가세는 =ROUND(A1*0.1,0), 합계는 =A1+ROUND(A1*0.1,0)이에요. 버리려면 ROUND 대신 ROUNDDOWN을 쓰세요.</p>
<h2>1원 미만 소수점이 나오면 어떻게 하나요?</h2><p>합계가 5,000원이면 부가세는 454.54원이에요. 반올림하면 부가세 455원에 공급가액 4,545원, 버리면 454원에 4,546원이에요. 어느 쪽이든 둘을 더하면 5,000원으로 맞아요. 거래처나 프로그램이 쓰는 방법과 같은 것을 고르면 1원 차이가 나지 않아요.</p>
<h2>부가세가 붙지 않는 것도 있나요?</h2><p>네. 가공하지 않은 농축수산물, 수돗물, 책과 신문처럼 법에 정해진 것은 부가세가 없어요. 이런 품목은 받은 돈이 그대로 공급가액이라 1.1로 나누지 않아요.</p>
<h2>간이과세자도 10%를 내나요?</h2><p>간이과세자는 받은 돈(공급대가) × 업종별 부가가치율 × 10%로 계산해요. 음식점과 소매업은 부가가치율이 15%라서, 한 해에 6,000만 원을 받았으면 6,000만 × 15% × 10% = 90만 원이에요. 여기서 세금계산서나 카드로 산 금액의 0.5%를 빼요. 한 해에 받은 돈이 4,800만 원 미만이면 내지 않아요. 간이과세는 지난해에 받은 돈이 1억 400만 원 미만인 개인사업자가 대상이고, 업종에 따라 안 되는 곳도 있어요.</p>
<p class="note">세율 10%는 부가가치세법 제30조, 간이과세는 같은 법 제61조·제63조·제69조와 시행령 제109조·제111조예요. 2027년 1월 1일에 시행하는 법으로 확인했어요. 신고할 때는 판 것의 부가세에서 산 것의 부가세를 빼고 내요.</p>`);
    const script = `
const KEY='vat',COPY=${JSON.stringify(icon('copy', 'small'))},CUT=${JSON.stringify(icon('close', 'small'))},n=v=>v.toLocaleString('ko-KR'),safe=t=>String(t).replace(/[<>&"]/g,c=>'&#'+c.charCodeAt(0)+';');
let lines=[['디자인 작업',1650000],['인쇄 500장',132000],['택배비',5000]];
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.lines)){lines=s.lines.filter(l=>Array.isArray(l)).slice(0,300).map(l=>[String(l[0]||''),Number.isFinite(l[1])?l[1]:null]);if(['total','supply'].includes(s.by))$('by').value=s.by;if(Vat.WAYS[s.way])$('way').value=s.way}}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify({by:$('by').value,way:$('way').value,lines}))}catch(e){}};
const cost=(k,v,big)=>'<button type="button" class="copy-row'+(big?' is-big':'')+'" data-copy="'+v+'" title="누르면 숫자를 복사해요"><span class="copy-k">'+k+'</span><span class="copy-v'+(big?MoneyBook.fit(v):'')+'">'+n(v)+'<small>원</small></span><span class="copy-say" role="status"></span>'+COPY+'</button>';
function draw(){$('lines').innerHTML=lines.map((l,i)=>'<div class="vat-line" data-i="'+i+'"><input class="ds-input" aria-label="'+(i+1)+'번째 줄 품목" placeholder="품목" autocomplete="off" value="'+safe(l[0])+'"><input class="ds-input" aria-label="'+(i+1)+'번째 줄 금액" placeholder="금액" inputmode="numeric" autocomplete="off" value="'+(l[1]===null?'':n(l[1]))+'"><div class="vat-out"><span></span><span></span></div><button type="button" class="ds-button ds-button--ghost vat-cut" aria-label="'+(i+1)+'번째 줄 지우기">'+CUT+'</button></div>').join('');fill()}
function fill(){const by=$('by').value,way=$('way').value,got=[];const show=by==='total'?[['total','합계'],['supply','공급가액'],['vat','부가세']]:[['supply','공급가액'],['vat','부가세'],['total','합계']];show.forEach((k,i)=>{$('col-'+i).textContent=k[1]});
document.querySelectorAll('.vat-line').forEach((e,i)=>{const v=lines[i][1],x=v===null?null:Vat.split(v,by,way);if(x)got.push(x);e.classList.toggle('is-empty',!x);show.slice(1).forEach((k,j)=>{const c=e.children[2].children[j];c.textContent=x?n(x[k[0]]):'';c.dataset.t=k[1]})});
const t=Vat.sum(got);$('sum').innerHTML=got.length?'<p class="vat-count">'+got.length+'줄을 모두 더하면</p>'+cost('공급가액',t.supply)+cost('부가세',t.vat)+cost('합계',t.total):'<p class="vat-count">금액을 넣으면 여기에 모두 더한 값이 나와요.</p>';$('excel').disabled=!got.length}
function run(){const by=$('by').value,way=$('way').value;document.querySelector('label[for=amount]').textContent=by==='total'?'합계 금액':'공급가액';fill();keep();$('peek').textContent='';const v=num('amount');if(v===null)return bad('금액을 넣어 주세요.');
const x=Vat.split(v,by,way),big=by==='total'?['공급가액',x.supply]:['합계',x.total];$('peek').innerHTML=big[0]+' <strong>'+won(big[1])+'</strong>';
$('r').innerHTML=cost(big[0],big[1],true)+cost('부가세',x.vat)+(by==='total'?cost('합계',x.total):cost('공급가액',x.supply))+'<p class="hint">'+(by==='total'?n(v)+' ÷ 1.1 = '+n(x.supply):n(v)+' × 1.1 = '+n(x.total))+(v%(by==='total'?11:10)?' ('+Vat.WAYS[way]+')':'')+'. 금액을 누르면 숫자가 복사돼요.</p>'}
$('lines').addEventListener('input',e=>{e.stopPropagation();const i=+e.target.closest('.vat-line').dataset.i;if(e.target===e.target.parentNode.children[0])lines[i][0]=e.target.value.slice(0,80);else{const at=e.target,left=at.value.slice(0,at.selectionStart).replace(/\\D/g,'').length;lines[i][1]=Vat.digits(at.value.replace(/\\D/g,'').slice(0,13));at.value=lines[i][1]===null?'':n(lines[i][1]);let k=0,c=0;while(k<at.value.length&&c<left)if(at.value[k++]!==',')c++;at.setSelectionRange(k,k)}fill();keep()});
$('lines').addEventListener('paste',e=>{const t=e.clipboardData.getData('text');if(!/[\\t\\n]/.test(t.trim()))return;e.preventDefault();const i=+e.target.closest('.vat-line').dataset.i,got=Vat.paste(t),end=lines[i][0]||lines[i][1]!==null?i+1:i;lines.splice(end,end===i?1:0,...got);lines=lines.slice(0,300);draw();keep()});
$('lines').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing||!e.target.matches('input'))return;e.preventDefault();const i=+e.target.closest('.vat-line').dataset.i;if(e.target===e.target.parentNode.children[0])return e.target.nextElementSibling.focus();if(i===lines.length-1){lines.push(['',null]);draw()}$('lines').children[i+1].children[0].focus()});
$('lines').addEventListener('click',e=>{const b=e.target.closest('.vat-cut');if(!b)return;lines.splice(+b.closest('.vat-line').dataset.i,1);if(!lines.length)lines=[['',null]];draw();keep()});
$('add').addEventListener('click',()=>{lines.push(['',null]);draw();keep();$('lines').lastElementChild.children[0].focus()});
$('clear').addEventListener('click',()=>{lines=[['',null],['',null],['',null]];draw();keep();$('lines').children[0].children[0].focus()});
MoneyBook.copies($('r'));MoneyBook.copies($('sum'));MoneyBook.button($('excel'),$('made'),'부가세 계산',()=>Vat.sheets({by:$('by').value,way:$('way').value,lines:lines.filter(l=>l[0]||l[1]!==null)},MoneyBook),'금액을 고치면 합계까지 저절로 바뀌어요.');draw();`;
    page('vat-calculator.html', '부가세 계산기 - 공급가액·세액 역산, 엑셀 공식과 다운로드', '합계를 넣으면 공급가액과 부가세를 나누고, 공급가액을 넣으면 부가세를 더해요. 소수점은 반올림·버림·올림에서 고르고, 여러 품목을 한꺼번에 계산해 수식이 든 엑셀로 저장해요.', body + `<div class="prose">${text}</div>`, script, '<script src="/money-xlsx.js"></script><script src="/vat.js"></script>');
  }
};
