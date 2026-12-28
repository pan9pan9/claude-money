const P = require('../site/percent.js');
module.exports = {
  tool: ['/percent-calculator', '퍼센트 계산기', '문장에 숫자만 넣으면 바로 답', '계산기', 'percent', '퍼센트 계산기 사용법 공식 엑셀 백분율 비율 증감률 증가율 감소율 할인율 할인가 할인 전 가격 몇 퍼센트 % 계산'],
  art: 'data_line', changed: '2026-12-28', before: '대진표', order: 3,
  check: [['긴 숫자', `T.type('of-a','123,456,789,012');T.type('rate-a','7');T.type('rate-b','3');T.type('change-a','98,765,432');T.type('change-b','1,234,567.89');T.type('before-a','999,999,999')`], ['비운 칸', `T.type('of-a','');T.type('off-b','120');T.type('rate-a','0')`]],
  build(k) {
    const { icon, fold, page } = k;
    const box = (l, i) => { const v = P.tidy(String(i ? l.b : l.a)); return `<input class="ds-input" id="${l.id}-${i ? 'b' : 'a'}" inputmode="decimal" autocomplete="off" maxlength="24" aria-label="${l.names[i]}" value="${v}" style="--n:${v.length}">`; };
    const body = `<form class="pct" id="r">${l4(P.LINES)}</form><div class="pct-foot"><p class="hint">답을 누르면 숫자가 복사돼요. 넣은 숫자는 이 기기에만 남아요.</p><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="reset">예시로 되돌리기</button></div>`;
    function l4(list) { return list.map(l => `<div class="pct-line" data-line="${l.id}"><p class="pct-ask">${[l.a, l.b].map((v, i) => `<span class="pct-part">${box(l, i)}<span data-after="${i}">${P.josa(P.tidy(String(v)), l.text[i + 1])}</span></span>`).join('')}</p><div class="pct-out" aria-live="polite"></div></div>`).join(''); }
    const sheet = [['80,000의 15%', '80000', '15', '=A1*B1/100'], ['250 중에서 45는 몇 %', '250', '45', '=B1/A1*100'], ['40,000에서 50,000으로 몇 % 변화', '40000', '50000', '=(B1-A1)/A1*100'], ['39,000에서 30% 빼기', '39000', '30', '=A1*(100-B1)/100'], ['50,000에 10% 더하기', '50000', '10', '=A1*(100+B1)/100'], ['30% 뺀 값이 27,300이면 원래 값', '27300', '30', '=A1/(100-B1)*100']];
    const text = `<h2>엑셀 공식</h2><p>A1에 앞 숫자, B1에 뒤 숫자를 넣고 쓰세요.</p><table><thead><tr><th scope="col">구하는 것</th><th scope="col">엑셀 공식</th></tr></thead><tbody>${sheet.map(([t, , , f]) => `<tr><td>${t}</td><td>${f}</td></tr>`).join('')}</tbody></table>` + fold(`<h2>몇 퍼센트인지는 어떻게 계산하나요?</h2><p>일부를 전체로 나누고 100을 곱해요. 250명 중 45명이면 45 ÷ 250 × 100 = 18%예요.</p>
<h2>늘고 줄어든 퍼센트는 어떻게 구하나요?</h2><p>바뀐 만큼을 처음 값으로 나눠요. 40,000원이 50,000원이 되면 10,000 ÷ 40,000 × 100 = 25% 늘었어요. 거꾸로 50,000원이 40,000원이 되면 10,000 ÷ 50,000 × 100 = 20% 줄었어요. 똑같이 10,000원이 바뀌어도 처음 값이 달라서 퍼센트가 달라요.</p>
<h2>20% 할인에 10% 더 할인이면 30% 할인인가요?</h2><p>아니요. 28% 할인이에요. 100,000원에서 20%를 빼면 80,000원이고, 80,000원에서 10%를 빼면 72,000원이에요. 두 번째 할인은 이미 줄어든 값에서 빼기 때문이에요.</p>
<h2>할인하기 전 가격은 어떻게 찾나요?</h2><p>할인된 가격을 남은 퍼센트로 나눠요. 30% 할인해서 27,300원이면 남은 것이 70%라서 27,300 ÷ 70 × 100 = 39,000원이에요. 27,300원에 30%를 더하면 35,490원이라 맞지 않아요.</p>
<h2>퍼센트와 퍼센트포인트는 무엇이 다른가요?</h2><p>퍼센트끼리 뺀 차이는 퍼센트포인트(%p)라고 불러요. 이자율이 4%에서 5%가 되면 1%p 오른 것이고, 비율로는 1 ÷ 4 × 100 = 25% 오른 거예요.</p>
<p class="note">답은 소수점 둘째 자리까지 보여요. 뒤가 더 있으면 앞에 '약'을 붙이고, 복사할 때는 더 긴 숫자를 넣어요.</p>`);
    const script = `
const KEY='percent',COPY=${JSON.stringify(icon('copy', 'small'))},START=Object.fromEntries(Percent.LINES.flatMap(l=>[[l.id+'-a',$(l.id+'-a').value],[l.id+'-b',$(l.id+'-b').value]]));
const all=()=>[...document.querySelectorAll('.pct input')],put=(e,v)=>{e.value=v;e.style.setProperty('--n',Math.max(2,v.length))};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)all().forEach(e=>{if(typeof s[e.id]==='string')put(e,Percent.tidy(s[e.id]))})}catch(e){}
function run(){const on=document.activeElement;all().forEach(e=>{const v=Percent.tidy(e.value);if(v!==e.value){const left=e.value.slice(0,e.selectionStart).replace(/[^\\d.]/g,'').length;put(e,v);if(e===on){let i=0,n=0;while(i<v.length&&n<left)if(v[i++]!==',')n++;e.setSelectionRange(i,i)}}else put(e,v)});
try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(all().map(e=>[e.id,e.value]))))}catch(e){}
Percent.LINES.forEach(l=>{const box=document.querySelector('[data-line='+l.id+']'),A=$(l.id+'-a').value,B=$(l.id+'-b').value,a=Percent.read(A),b=Percent.read(B),out=box.querySelector('.pct-out');box.querySelector('[data-after="0"]').textContent=Percent.josa(A,l.text[1]);box.querySelector('[data-after="1"]').textContent=Percent.josa(B,l.text[2]);
const x=a===null||b===null?{stop:'두 칸에 숫자를 넣어 주세요.'}:l.now(a,b);if(x.stop){out.innerHTML='<p class="pct-stop">'+x.stop+'</p>';return}
const v=Percent.clean(x.value);out.innerHTML='<button type="button" class="pct-copy" data-copy="'+v+'" title="누르면 숫자를 복사해요"><span class="pct-value'+(Percent.show(v).length>10?' is-long':'')+'">'+(Percent.rough(v)?'<small>약</small> ':'')+Percent.show(v)+x.unit+'</span>'+(x.sub?'<span class="pct-sub">'+x.sub+'</span>':'')+COPY+'<span class="copy-say" role="status"></span></button><p class="pct-how">'+x.how+'</p>'})}
$('reset').addEventListener('click',()=>{all().forEach(e=>put(e,START[e.id]));run()});$('r').addEventListener('focusin',e=>{if(e.target.matches('input'))e.target.select()});MoneyBook.copies($('r'));`;
    page('percent-calculator.html', '퍼센트 계산기 - 몇 %인지, 증감률, 할인가, 할인 전 가격과 공식', '문장에 숫자만 넣으면 답이 바로 나와요. 전체의 몇 퍼센트인지, 늘고 줄어든 비율, 할인가, 할인하기 전 가격을 한 화면에서 계산하고 식과 엑셀 공식도 함께 보여 줘요.', body + `<div class="prose is-table pct-prose">${text}</div>`, script, '<script src="/money-xlsx.js"></script><script src="/percent.js"></script>');
  }
};
