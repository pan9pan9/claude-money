// BMI 계산기. 셈은 site/bmi.js
const B = require('../site/bmi.js');
module.exports = {
  tool: ['/bmi-calculator', 'BMI 계산기', '비만도와 내 키의 정상 몸무게', '계산기', 'bmi', 'BMI 계산기 비만도 계산기 체질량지수 bmi 지수 정상 체중 표준 체중 적정 몸무게 키 몸무게 허리둘레 복부비만 기초대사량 계산기 하루 칼로리'],
  art: 'person_heart', changed: '2026-12-29', near: ['/unit-converter', '/percent-calculator', '/date-calculator', '/timer', '/metronome'],
  check: [
    ['끝까지 큰 값', `T.type('cm','150');T.type('kg','148.5');document.querySelectorAll('details.opts').forEach(d=>d.open=true);T.type('waist','121.5');T.type('age','67');await T.until(()=>document.getElementById('r').textContent.includes('3단계 비만')&&document.getElementById('burn').textContent.includes('kcal'))`],
    ['저체중', `T.type('cm','182.4');T.type('kg','52');await T.until(()=>document.getElementById('r').textContent.includes('저체중'))`],
    ['비운 칸', `T.type('kg','');await T.until(()=>document.getElementById('r').textContent.includes('넣어 주세요'))`]
  ],
  build({ page, field, select, fold, opts }) {
    const unit = (id, label, u, attrs, hint = '') => field(id, label, `<span class="unit"><input class="ds-input ds-input--large" id="${id}" type="number" inputmode="decimal" step="any" ${attrs}><span>${u}</span></span>`, hint);
    const heights = Array.from({ length: 10 }, (_, i) => 145 + i * 5).map(h => { const w = B.weights(h), k = v => v.toFixed(1); return `<tr><td>${h}cm</td><td>${k(w[1].from)}~${k(w[1].to)}kg</td><td>${k(w[3].from)}kg부터</td></tr>`; }).join('');
    page('bmi-calculator.html', 'BMI 계산기 - 비만도와 키에 맞는 정상 몸무게, 기초대사량', '키와 몸무게만 넣으면 BMI와 비만도가 바로 나와요. 내 키에서 정상 몸무게가 몇 kg부터 몇 kg인지, 거기까지 얼마나 남았는지 함께 보여 줘요. 허리둘레와 기초대사량도 확인할 수 있어요.', `<form class="calc bmi"><div class="panel stack">
<div class="two">${unit('cm', '키', 'cm', 'min="120" max="230" value="168"')}${unit('kg', '몸무게', 'kg', 'min="20" max="300" value="68"')}</div>
${select('sex', '성별', '<option value="m">남자</option><option value="f" selected>여자</option>')}
${opts('허리둘레와 하루 열량도 보기', `${unit('waist', '허리둘레', 'cm', 'min="40" max="200"', '<p class="hint">숨을 내쉬고, 갈비뼈 맨 아래와 골반 맨 위의 가운데를 재세요.</p>')}<div class="two">${unit('age', '나이', '세', 'min="19" max="100"')}${field('move', '활동량', `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select ds-select--large" id="move"><option value="1.2">거의 앉아 지내요</option><option value="1.375" selected>주 1~3일 운동해요</option><option value="1.55">주 3~5일 운동해요</option><option value="1.725">거의 날마다 운동해요</option></select></span>`)}</div><div id="burn" aria-live="polite"></div>`)}
<p class="peek" id="peek" aria-hidden="true"></p></div><section class="panel result" id="r" aria-live="polite"></section></form>
<div class="prose"><h2>키별 정상 몸무게</h2><table><thead><tr><th scope="col">키</th><th scope="col">정상</th><th scope="col">비만</th></tr></thead><tbody>${heights}</tbody></table></div>
<div class="prose">${fold(`<h2>BMI는 어떻게 계산하나요?</h2><p>몸무게(kg)를 키(m)로 두 번 나눠요. 키 170cm에 몸무게 70kg이면 70 ÷ 1.7 ÷ 1.7 = 24.2예요.</p>
<h2>BMI가 얼마면 비만인가요?</h2><p>우리나라에서는 성인의 BMI가 25 이상이면 비만으로 봐요. 18.5부터 22.9까지가 정상이고, 23부터 24.9까지는 비만 전단계예요. 세계보건기구는 30부터를 비만으로 보기 때문에 외국 계산기와 결과가 다를 수 있어요.</p>
<h2>운동을 많이 해도 비만으로 나올 수 있나요?</h2><p>네. BMI는 키와 몸무게만 보기 때문에 근육이 많은 사람도 높게 나와요. 거꾸로 BMI가 정상이어도 허리둘레가 남자 90cm, 여자 85cm 이상이면 복부비만이에요. 허리둘레를 함께 보는 것이 더 정확해요.</p>
<h2>어린이와 청소년도 이 기준으로 보나요?</h2><p>아니요. 19세가 안 되면 같은 나이와 성별의 또래와 견줘서 봐요. 질병관리청의 소아청소년 성장도표를 쓰거나 소아청소년과에 물어보세요. 임신 중일 때도 이 기준을 쓰지 않아요.</p>
<h2>기초대사량은 무엇인가요?</h2><p>하루 종일 가만히 누워 있어도 숨 쉬고 체온을 지키는 데 쓰는 열량이에요. 여기에 움직이는 만큼을 더한 것이 하루에 쓰는 열량이에요. 사람마다 근육량이 달라서 실제와 10% 넘게 다를 수 있어요.</p>
<p class="note">비만 기준은 <a href="https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6694">질병관리청 국가건강정보포털</a>의 성인 기준과 대한비만학회 진료지침을, 기초대사량은 미플린-세인트 지어 식을 따랐어요. 참고용이고 진단이 아니에요.</p>`)}</div>`, `
const k1=v=>v.toFixed(1),A=14,Z=40,at=v=>(Math.min(Z,Math.max(A,v))-A)/(Z-A)*100;
function run(){const cm=num('cm'),kg=num('kg');$('peek').textContent='';if(cm===null||kg===null){$('burn').innerHTML='';return bad(cm===null?'키를 120~230cm로 넣어 주세요.':'몸무게를 20~300kg으로 넣어 주세요.')}
const v=BMI.value(cm,kg),n=BMI.level(v),L=BMI.LEVELS,W=BMI.weights(cm),g=BMI.gap(cm,kg),say=w=>w.from===null?k1(w.to)+'kg까지':w.to===null?k1(w.from)+'kg부터':k1(w.from)+'~'+k1(w.to)+'kg',waist=num('waist'),sex=$('sex').value,fat=waist!==null&&waist>=BMI.WAIST[sex];
$('r').innerHTML='<p class="result-label">BMI</p><p class="result-value">'+k1(v)+' <span class="bmi-name">'+L[n].name+'</span></p><div class="bmi-bar" aria-hidden="true"><div class="bmi-line">'+L.map((l,i)=>'<i class="'+(i===n?'is-on':'')+'" style="flex-grow:'+((i<5?L[i+1].from:Z)-(i?l.from:A))+'"></i>').join('')+'</div><b style="left:'+at(v)+'%"></b>'+L.slice(1).map(l=>'<small style="left:'+at(l.from)+'%">'+l.from+'</small>').join('')+'</div>'
+rows(row('내 키의 정상 몸무게',say(W[1]))+(g?row('정상까지',k1(Math.abs(g))+'kg '+(g<0?'줄이기':'늘리기')):'')+(waist===null?'':row('허리둘레',fat?'복부비만 (기준 '+BMI.WAIST[sex]+'cm)':'정상 (기준 '+BMI.WAIST[sex]+'cm)')))
+'<p class="result-label bmi-sub">내 키에서 단계별 몸무게</p>'+'<dl class="rows bmi-rows">'+W.map((w,i)=>'<div'+(i===n?' class="is-me"':'')+'><dt>'+w.name+'</dt><dd>'+say(w)+'</dd></div>').join('')+'</dl>';
$('peek').innerHTML='<span>BMI '+k1(v)+'</span><strong>'+L[n].name+'</strong>';
const age=num('age');if(age===null)$('burn').innerHTML='<p class="hint">나이를 19~100세로 넣으면 열량이 나와요.</p>';else{const r=BMI.rest(cm,kg,age,sex);$('burn').innerHTML=rows(row('기초대사량','약 '+r.toLocaleString('ko-KR')+'kcal')+row('하루에 쓰는 열량','약 '+(Math.round(r*$('move').value/10)*10).toLocaleString('ko-KR')+'kcal'))}}`, '<script src="/bmi.js"></script>');
  }
};
