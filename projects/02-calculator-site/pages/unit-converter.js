// 단위 변환기. 셈과 글 알아듣기는 site/unit.js, 화면은 site/unit-ui.js
const U = require('../site/unit.js');
module.exports = {
  tool: ['/unit-converter', '단위 변환기', '평, 인치, 파운드를 한 번에', '계산기', 'unit', '단위 변환 평수 계산기 평 제곱미터 m2 ㎡ 제곱미터 평 환산 가로 세로 전용면적 인치 cm 피트 파운드 kg 온스 g 갤런 리터 화씨 섭씨 마일 km 길이 무게 부피 넓이 온도 속도 압력 psi bar 연비 mpg 용량 mb gb 근 돈 되 컵 ml 환산표 unit converter'],
  art: 'data_scatter', changed: '2026-12-28', before: '대진표', order: 2,
  check: [
    // 모든 종류의 모든 단위 칸에서 숫자 끝이 가려지지 않는지 잰다
    ['모든 단위의 긴 숫자', `const cut=[];for(const g of document.querySelectorAll('[data-g]')){g.click();const m=document.querySelector('[data-more]');if(!m.hidden&&m.getAttribute('aria-expanded')==='false')m.click();const L=[...document.querySelectorAll('#unit-rows input')];for(const from of L)for(const v of ['1','0.0123457','25','1234567.89','987654321.12']){from.value=v;from.dispatchEvent(new Event('input',{bubbles:true}));for(const e of L)if(e.checkVisibility()&&e.scrollWidth>e.clientWidth)cut.push(e.id+' '+e.value+' '+(e.scrollWidth-e.clientWidth)+'px')}}document.querySelector('[data-g=area]').click();if(cut.length)throw Error(cut.length+'칸 잘림: '+cut.slice(0,4).join(', '))`],
    ['인치로 쓴 키', `T.type('unit-q','5ft 7in')`],
    ['가로 세로', `T.type('unit-q','3.2m x 4.5m');document.getElementById('unit-add').click();T.type('w1','280');T.type('h1','360');document.querySelector('[data-more]').click()`],
    ['긴 이름과 큰 수', `T.type('unit-q','1500000 제곱마일 제곱센티미터')`],
    ['모르는 말', `T.type('unit-q','안녕하세요')`],
    ['압력', `document.querySelector('[data-g=press]').click();const e=document.querySelector('[data-u=bar] input');e.value='2.4';e.dispatchEvent(new Event('input',{bubbles:true}))`]
  ],
  build({ page, field, fold, icon, opts, select }) {
    const n = v => U.show(v), py = v => (Math.round(v * 100) / 100).toFixed(2);
    const homes = [39, 49, 59, 74, 84, 101, 114, 135].map(v => `<tr><td>${v}㎡</td><td>${py(U.convert(v, 'm2', 'py'))}평</td><td>${n(Math.round(U.convert(v, 'm2', 'ft2') * 10) / 10)}ft²</td></tr>`).join('');
    const pys = [1, 5, 10, 15, 18, 20, 24, 25, 30, 32, 34, 40, 50, 60, 100].map(v => `<tr><td>${v}평</td><td>${(Math.round(U.convert(v, 'py', 'm2') * 100) / 100).toFixed(2)}㎡</td></tr>`).join('');
    const often = [['1인치', '2.54cm'], ['1피트', '30.48cm (12인치)'], ['1마일', '1.609344km'], ['1파운드', '453.59237g (16온스)'], ['1온스', '28.35g'], ['1근', '600g'], ['금 1돈', '3.75g'], ['금 1트로이온스', '31.1g (8.29돈)'], ['미국 1갤런', '3.785L'], ['쌀 1되', '1.804L'], ['1평', '3.3058㎡ (121평이 400㎡)'], ['1에이커', '4,046.86㎡ (1,224평)'], ['화씨 100도', '섭씨 37.8도']].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    page('unit-converter.html', '단위 변환기 - 평수 계산기, 길이·무게·넓이 환산 (평 ㎡, 인치 cm)', '25평, 5ft 7in, 3.5 lb to kg처럼 쓰면 바로 알아듣고 모든 단위로 한꺼번에 바꿔요. 평수는 가로와 세로로도 계산하고, 여러 방을 더할 수 있어요. 길이, 무게, 부피, 온도, 연비, 압력, 데이터까지 12가지예요.', `<form class="calc unit-tool"><div class="panel stack">
${field('unit-q', '바꿀 값을 그대로 써 보세요', `<input class="ds-input ds-input--large" id="unit-q" type="text" value="25평" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="예: 25평, 5ft 7in, 3.5 lb to kg">`, `<div class="chips">${['84㎡', '5ft 7in', '3.5 lb', '화씨 100도', '금 10돈', '3.2m x 4.5m'].map(t => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-try="${t}">${t}</button>`).join('')}</div>`)}
<div><p class="ds-field-label unit-label" id="l-unit">단위 종류</p><div class="seg is-wrap" id="unit-groups" role="group" aria-labelledby="l-unit">${Object.entries(U.GROUPS).map(([k, g]) => `<button type="button" data-g="${k}" aria-pressed="${k === 'area'}">${g.name}</button>`).join('')}</div></div>
<div id="unit-rooms">${opts('가로 × 세로로 평수 구하기', `${select('unit-len', '잰 단위', '<option value="cm" selected>cm</option><option value="m">m</option><option value="ft">피트</option>')}<ul class="unit-rooms" id="unit-list"></ul><div class="unit-acts"><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="unit-add">${icon('plus')}방 더하기</button></div>`)}</div>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result" aria-label="바꾼 값"><div id="r" aria-live="polite"></div><div id="unit-out"><p class="hint unit-hint">아래 숫자를 고쳐도 나머지가 바뀌어요.</p><ul class="unit-rows" id="unit-rows"></ul><button type="button" class="ds-button ds-button--medium ds-button--ghost unit-more" data-more aria-expanded="false"></button></div></section></form>
<div class="prose is-num"><h2>평수 환산표</h2><table><thead><tr><th scope="col">평</th><th scope="col">제곱미터</th></tr></thead><tbody>${pys}</tbody></table>
<h2>아파트 전용면적은 몇 평인가요</h2><table><thead><tr><th scope="col">전용면적</th><th scope="col">평</th><th scope="col">제곱피트</th></tr></thead><tbody>${homes}</tbody></table><p class="hint">흔히 말하는 '34평형'은 복도와 계단을 더한 공급면적이라 전용면적보다 커요.</p>
<h2>자주 찾는 단위</h2><table><tbody>${often}</tbody></table></div>
<div class="prose">${fold(`<h2>평수는 어떻게 계산하나요?</h2><p>제곱미터를 3.3058로 나누면 돼요. 정확히는 1평이 400/121㎡라서 121평이 딱 400㎡예요. 가로 5m, 세로 6.6m인 방은 33㎡이고 9.98평이에요.</p>
<h2>전용면적 84㎡가 왜 34평이라고 하나요?</h2><p>84㎡는 25.41평이에요. 분양할 때는 복도와 계단까지 더한 공급면적으로 불러서 숫자가 커져요. 전용률이 75%라면 84 ÷ 0.75 = 112㎡, 33.88평이에요. 전용률은 집마다 달라요.</p>
<h2>방 여러 개의 평수를 더할 수 있나요?</h2><p>네. '가로 × 세로로 평수 구하기'를 열고 '방 더하기'를 누르세요. 방마다 가로와 세로를 넣으면 모두 더한 평수가 나와요.</p>
<h2>한 근은 몇 g인가요?</h2><p>이 계산기는 600g으로 계산해요. 채소나 과일은 한 근을 375g이나 400g으로 파는 곳도 있으니 가게에서 확인하세요.</p>
<h2>금 한 돈과 1온스는 어떻게 다른가요?</h2><p>금 한 돈은 3.75g이에요. 금값에 쓰는 온스는 트로이온스라서 31.1035g, 8.29돈이에요. 음식이나 택배에 쓰는 온스는 28.35g이에요.</p>
<h2>컵과 큰술은 나라마다 다른가요?</h2><p>'컵'은 계량컵 200mL, 큰술은 15mL, 작은술은 5mL로 계산해요. 미국 요리법의 cup은 236.6mL예요. 'cup'이라고 영어로 쓰면 미국 컵으로 알아들어요.</p>
<h2>512GB인데 컴퓨터에는 왜 476GB로 나오나요?</h2><p>파는 쪽은 1GB를 10억 바이트로 세고, 윈도는 1,073,741,824바이트로 세서 그래요. 뒤의 단위 이름은 GiB예요. 512GB는 476.84GiB예요.</p>
<h2>계약서나 광고에 평을 써도 되나요?</h2><p>거래와 증명, 광고에는 ㎡ 같은 법정 단위를 써야 해요. 평은 법정 단위가 아니에요. 여기서 나온 평수는 크기를 짐작할 때만 쓰세요.</p>
<p class="note">1평·1자·1근·1돈은 <a href="https://www.kats.go.kr/content.do?cmsid=78">국가기술표준원</a>, 되·홉·정보는 <a href="https://www.paju.go.kr/www/www_02/industry/industry_01/industry_01_05.jsp">파주시 법정단위 안내</a>, 인치·파운드·갤런·압력은 <a href="https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8">미국 NIST SP 811</a>의 값과 맞는지 2026년 12월 28일에 확인했어요. 1kcal은 4.184kJ로 계산해요.</p>`)}</div>`,
    `const run=UnitUI.app(${JSON.stringify({ close: icon('close', 'small') })});`, '<script src="/unit.js"></script><script src="/unit-ui.js"></script>');
  }
};
