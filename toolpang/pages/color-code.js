// 색상코드. 셈은 site/color-code.js, 색 이름 자료는 site/color-names.js, 화면은 site/color-code-ui.js
const M = require('../site/color-code.js');
module.exports = {
  tool: ['/color-code', '색상코드', '사진에서 색 뽑고 HEX·RGB·CMYK 바꾸기', '사진·동영상', 'color', '색상코드 추출 사이트 색상 추출 스포이드 색상코드 찾기 색상코드표 색상표 코드 rgb 색상표 색상코드 변환 색상코드 확인 hex rgb hsl hsv cmyk oklch 사진 색상 추출 이미지 색 뽑기 컬러피커 팔레트 배색 보색 어울리는 색 명도 대비 남색 하늘색 네이비 베이지 버건디 color picker'],
  art: 'agents', changed: '2026-12-29', order: 3, near: ['/paint', '/photo-edit', '/qr-code', '/ad-disclosure', '/photo-resize'],
  check: [
    ['사진 넣음', `T.put([await T.photo('증명사진 원본 파일 이름이 아주 길어요.png')]);await T.until(()=>T.see('clr-stage')&&document.querySelectorAll('#clr-mains .clr-tile').length>1,9000);const v=document.getElementById('clr-pic'),r=v.getBoundingClientRect(),e=t=>v.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:1,pointerType:'mouse',clientX:r.left+r.width*.2,clientY:r.top+r.height*.1}));e('pointermove');if(!T.see('clr-glass'))throw Error('돋보기가 안 나옴')`],
    ['직접 고르기', `document.querySelector('[data-tab=pad]').click();T.type('clr-hue','200')`],
    ['색상표', `document.querySelector('[data-tab=table]').click()`],
    ['긴 이름 묶음', `document.querySelector('[data-group=red]').click()`],
    ['없는 이름', `T.type('clr-find','없는색이름이에요')`],
    ['색 모으고 못 읽는 값', `T.type('clr-find','');for(const c of ['#ff6347','#ffffff','#1c2742'])  {T.type('clr-i-hex',c);T.click('clr-keep')}T.type('clr-i-rgb','300, 1, 2');if(!document.getElementById('clr-bad').textContent)throw Error('안내가 없음')`],
    ['회색과 안 읽히는 글자', `T.click('clr-css');if(!document.getElementById('clr-i-hsl').value.startsWith('hsl('))throw Error('CSS 모양이 아님');T.click('clr-css');T.type('clr-i-hex','#c8c8c8')`]
  ],
  build(k) {
    const { icon } = k, seg = (attr, list, on, label) => `<div class="seg" role="group" aria-label="${label}" style="--n:${list.length}">${list.map(([v, t]) => `<button type="button" data-${attr}="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
    const btn = (id, t, i, kind = 'secondary', size = 'medium', more = '') => `<button type="button" class="ds-button ds-button--${size} ds-button--${kind}" id="${id}"${more}>${icon(i, 'small')}<span>${t}</span></button>`;
    const rows = [['hex', 'HEX'], ['rgb', 'RGB'], ['hsl', 'HSL'], ['hsv', 'HSV'], ['cmyk', 'CMYK'], ['oklch', 'OKLCH']].map(([v, t]) => `<li><label for="clr-i-${v}">${t}</label><input class="ds-input" id="clr-i-${v}" data-code="${v}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60"><button type="button" class="ds-button ds-button--medium ds-button--secondary" data-copy="${v}" aria-label="${t} 복사">복사</button></li>`).join('');
    const seen = ['red', 'orange', 'yellow', 'green', 'skyblue', 'blue', 'navy', 'purple', 'pink', 'brown', 'beige', 'ivory', 'burgundy', 'gray', 'black', 'white'].map(n => M.all().find(b => b.more === n)).map(b => `<tr><td><i class="clr-dot" style="background:${b.hex}"></i>${b.name}</td><td>${b.hex.toUpperCase()}</td><td>${M.rgb(b.hex).join(', ')}</td></tr>`).join('');
    k.page('color-code.html', '색상코드 추출·변환 - 사진 색상 추출, 색상코드표 (HEX RGB CMYK)', '사진을 넣으면 주된 색을 바로 뽑고, 돋보기로 확대해 원하는 한 점의 색상코드를 찾아요. HEX, RGB, HSL, HSV, CMYK, OKLCH를 서로 바꾸고 하나씩 복사해요. 남색, 하늘색 같은 색 이름으로 찾는 색상코드표도 있어요. 사진은 기기 밖으로 나가지 않아요.', `<div id="clr"><form class="calc clr-top"><div class="panel stack">
${seg('tab', [['photo', '사진에서'], ['pad', '직접 고르기'], ['table', '색상표']], 'photo', '색을 고르는 방법')}
<div id="clr-photo">${k.dropzone('사진을', 'image/*,.heic,.heif', false, 'color')}<p class="hint clr-paste by-mouse">캡처한 그림은 <span id="clr-key">Ctrl+V</span>로 붙여 넣어도 돼요.</p><p class="clr-err" id="clr-err" role="alert"></p>
<div class="clr-stage" id="clr-stage" hidden><canvas id="clr-pic" tabindex="0" role="img" aria-label="넣은 사진. 누르거나 끌어서 색을 고르고, 화살표로 한 점씩 옮겨요"></canvas><i class="clr-spot" id="clr-spot" hidden></i><div class="clr-glass" id="clr-glass" aria-hidden="true" hidden><canvas></canvas><span></span></div></div>
<p class="hint" id="clr-tip" hidden><span class="by-mouse">누르면 그 점의 색이 골라져요. 화살표로 한 점씩 옮겨요.</span><span class="by-touch">사진을 누른 채 끌어 보세요. 돋보기 가운데 색이 골라져요.</span></p>
<div id="clr-wide" hidden>${k.check('clr-avg', '둘레까지 섞어서 고르기 (5×5점 평균)')}</div>
<div id="clr-main" hidden><h2 class="ds-field-label">이 사진의 주된 색</h2><div class="clr-grid" id="clr-mains"></div></div></div>
<div id="clr-pad" hidden><div class="clr-area" id="clr-area" tabindex="0" role="slider" aria-label="진하기와 밝기. 화살표로 옮겨요" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i></i></div><input class="clr-hue" id="clr-hue" type="range" min="0" max="360" step="1" aria-label="색깔"></div>
<div id="clr-table" hidden><span class="search clr-search">${icon('find')}<input class="ds-input ds-input--large" id="clr-find" type="search" aria-label="색 이름 찾기" placeholder="예: 남색, 살구색, navy" autocomplete="off" spellcheck="false" maxlength="40"></span><div class="chips clr-groups">${[['often', '많이 찾는 색'], ...Object.entries(M.GROUPS)].map(([v, t]) => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-group="${v}" aria-pressed="${v === 'often'}">${t}</button>`).join('')}</div><div class="clr-list" id="clr-list"></div></div>
<div class="clr-eye">${btn('clr-eye', '화면 아무 곳에서나 고르기', 'drop', 'secondary', 'medium', ' hidden')}</div>
<p class="peek" id="peek" aria-hidden="true"><span class="clr-peek"><i></i>지금 고른 색</span><strong></strong></p></div>
<section class="panel result clr-result" aria-label="지금 고른 색"><div class="clr-now" id="clr-now"><p id="clr-name"></p><p class="clr-big" id="clr-hex"></p></div>
<div class="clr-acts">${btn('clr-copy', 'HEX 복사', 'copy', 'secondary', 'large', ' data-copy="hex"')}${btn('clr-keep', '색 모으기', 'plus', 'secondary', 'large')}</div>
<ul class="clr-codes">${rows}</ul><p class="clr-err" id="clr-bad" role="alert"></p>${k.check('clr-css', 'rgb(…)처럼 CSS 모양으로 쓰기')}<p class="hint">어느 칸이든 고쳐 쓰면 나머지가 바뀌어요. CMYK는 잉크와 종이를 모르는 단순 셈이라 인쇄 색과 다를 수 있어요.</p><p class="clr-say" id="clr-say" role="status"></p></section></form>
<div class="clr-more"><section id="clr-kept" hidden><h2>모은 색</h2><div class="clr-grid is-wide" id="clr-keeps"></div><div class="clr-acts is-left">${btn('clr-all', '모두 복사', 'copy')}${btn('clr-save', '그림으로 저장', 'save')}</div></section>
<section><h2>밝기 단계</h2><div class="clr-ramp" id="clr-ramp"></div></section>
<section><h2>어울리는 색</h2><div class="clr-match" id="clr-match"></div><p class="clr-none" id="clr-plain" hidden>흰색, 회색, 검정은 색감이 없어서 색상환으로 어울리는 색을 찾을 수 없어요. 색이 있는 것을 골라 보세요.</p></section>
<section><h2>글자로 쓰면 읽힐까</h2><div class="clr-read"><div class="clr-paper" id="clr-paper"><p>오늘의 할인 30%</p><p>작은 글씨도 편하게 읽을 수 있는지 살펴보세요.</p></div>
<div class="clr-judge">${seg('way', [['ink', '이 색을 글자로'], ['back', '이 색을 바탕으로']], 'ink', '고른 색을 어디에 쓸지')}<div><p class="ds-field-label" id="clr-otherl">바탕색</p>${k.colorPicker('clr-other', [['other', '상대 색']], true)}</div>
<div><p class="clr-rate"><strong id="clr-rate"></strong><span id="clr-word"></span></p><dl class="clr-tests"><div><dt>본문 글자 (4.5 이상)</dt><dd id="clr-t1"></dd></div><div><dt>큰 글자 (3 이상)</dt><dd id="clr-t2"></dd></div><div><dt>더 엄격한 기준 (7 이상)</dt><dd id="clr-t3"></dd></div></dl></div>
<button type="button" class="ds-button ds-button--medium ds-button--secondary clr-fix" id="clr-fix" hidden><i></i><span id="clr-fixhex"></span></button></div></div></section></div></div>
<div class="prose is-num"><h2>자주 찾는 색상코드표</h2><table><thead><tr><th scope="col">색</th><th scope="col">HEX</th><th scope="col">RGB</th></tr></thead><tbody>${seen}</tbody></table></div>
<div class="prose">${k.fold(`<h2>색상코드가 뭔가요?</h2><p>색을 글자로 적은 것이에요. HEX는 빨강, 초록, 파랑의 세기를 두 글자씩 적어서 #FF6347처럼 써요. FF는 255, 63은 99, 47은 71이라서 RGB로는 255, 99, 71이에요. 셋 다 0이면 검정, 셋 다 255면 흰색이에요.</p>
<h2>사진에서 색상코드는 어떻게 뽑나요?</h2><p>사진을 넣으면 많이 쓰인 색을 여섯 가지까지 골라 줘요. 더 정확한 자리는 사진을 누르세요. 돋보기 가운데 네모가 고른 점이에요. 사진은 비슷해 보여도 점마다 색이 조금씩 달라서, 옷이나 벽 색을 뽑을 때는 '둘레까지 섞어서 고르기'를 켜는 편이 나아요.</p>
<h2>뽑은 색이 실제 물건 색과 다른 까닭은 뭔가요?</h2><p>사진 색은 조명과 카메라가 바꿔 놓은 색이에요. 흰 종이도 노란 전등 아래에서 찍으면 누렇게 나와요. 여기서 나온 코드는 사진 속 색이라서, 페인트나 천을 주문할 때는 실제 견본과 맞춰 보세요.</p>
<h2>인쇄하려는데 CMYK 값을 그대로 써도 되나요?</h2><p>참고만 하세요. 여기 CMYK는 잉크, 종이, 인쇄기를 모르고 RGB에서 바로 셈한 값이에요. 인쇄소가 쓰는 색 프로파일로 바꾸면 숫자가 달라지고, 아주 밝은 파랑이나 형광빛은 인쇄로 똑같이 나오지 않아요. 색이 중요하면 인쇄소에서 시험 인쇄를 받아 보세요.</p>
<h2>같은 이름인데 색상코드가 왜 여러 개인가요?</h2><p>누가 정했는지에 따라 달라요. 웹에서 쓰는 남색(navy)은 #000080이고, 한국 표준색 이름의 남색은 먼셀 5PB 2/6이라 화면 색으로 바꾸면 #${M.find('남색').find(b => b.from === 'ks').hex.slice(1).toUpperCase()}쯤이에요. 화면에 쓸 거면 웹 이름을, 색 이름이 뜻하는 느낌을 찾으면 한국 표준색 이름을 보세요.</p>
<h2>글자색은 어떻게 골라야 잘 읽히나요?</h2><p>글자와 바탕의 밝기 차이를 보세요. 웹 접근성 기준(WCAG)은 본문 글자 4.5 이상, 큰 글자 3 이상이에요. 큰 글자는 24px부터, 굵은 글자는 18.66px부터예요. 모자라면 색감은 그대로 두고 밝기만 바꾼 색을 알려 드려요.</p>
<h2>모은 색은 어디에 남나요?</h2><p>주소 끝에 적혀요. 즐겨찾기를 하거나 주소를 보내면 고른 색과 모은 색이 그대로 열려요. 사진은 주소에 들어가지 않고 기기 밖으로도 나가지 않아요.</p>
<p class="note">한국 표준색 이름 ${M.all().filter(b => b.from === 'ks').length}개는 기술표준원이 <a href="https://koreascience.kr/article/JAKO200544948168418.pdf">2005년에 발표한 대표색(먼셀 값)</a>을 화면 색으로 셈한 값이에요. 화면으로 낼 수 없는 진한 색은 가장 가까운 색으로 맞췄어요. 웹 색 이름은 <a href="https://www.w3.org/TR/css-color-4/#named-colors">W3C CSS 색 이름</a>, 읽히는지는 <a href="https://www.w3.org/TR/WCAG22/#contrast-minimum">WCAG 2.2</a> 기준이에요.</p>`)}</div>`, 'const run=()=>{};ColorCodeUI.start();', '<script src="/papers.js"></script><script src="/color.js"></script><script src="/color-names.js"></script><script src="/color-code.js"></script><script src="/color-code-ui.js"></script>');
  }
};
