// 바코드 만들기. 번호와 자리는 site/barcode.js, 다시 읽기는 site/barcode-read.js, 화면은 site/barcode-ui.js
const B = require('../site/barcode.js');
module.exports = {
  tool: ['/barcode', '바코드 만들기', '상품·박스·재고 바코드, 라벨지 인쇄', '가게·부업', 'barcode', '바코드 생성기 바코드생성 상품 바코드 ean 13 8 upc code128 code39 itf14 codabar 880 881 체크디지트 검사 숫자 라벨 라벨지 라벨 인쇄 폼텍 재고 물류 박스 엑셀 barcode'],
  art: 'barcode', changed: '2026-12-29', order: 9,
  check: [
    ['검사 숫자', `T.type('codes','880123456001');await T.until(()=>T.see('read')&&/8801234560016/.test(document.getElementById('read').textContent)&&/37.29 × 세로 25.93mm/.test(document.getElementById('meta').textContent));T.click('png');await T.until(()=>SAVED.length===1);T.click('svg');await T.until(()=>SAVED.length===2);if(SAVED[0]!=='8801234560016.png'||SAVED[1]!=='8801234560016.svg')throw Error(SAVED)`],
    ['틀린 끝 숫자', `T.type('codes','8801234560017');await T.until(()=>T.see('wrong')&&!T.see('acts')&&/6이어야/.test(document.getElementById('wrong-say').textContent))`],
    ['고친 뒤 박스', `document.querySelector('#wrong-acts button').click();if(document.getElementById('codes').value!=='8801234560016')throw Error('안 고쳐짐');document.querySelectorAll('.bar-look details').forEach(d=>d.open=true);T.type('kind','itf14');await T.until(()=>T.see('read')&&/18801234560013/.test(document.getElementById('read').textContent)&&/152.4/.test(document.getElementById('meta').textContent))`],
    ['여러 개와 라벨지', `T.type('kind','');T.type('codes',${JSON.stringify("상품명\t바코드\t가격\n딸기우유 200ml 아주 긴 이름의 상품\t8801234560016\t1500\n초코우유\t880123456002\t1,500\n창고 A-01\tA-0001\t\n" + Array.from({ length: 14 }, (_, i) => `상품 ${i + 1}\tB-${100 + i}\t${1000 + i * 100}`).join('\n'))}.replace(/\\\\t/g,'\\t'));T.type('paper','40');await T.until(()=>T.see('read')&&/17개 모두/.test(document.getElementById('read').textContent)&&T.see('sheet')&&/4×10/.test(document.getElementById('sheet-say').textContent));T.click('zip');await T.until(()=>SAVED.at(-1)==='바코드 17개.zip',9000)`],
    ['칸 직접, 색', `T.type('paper','own');T.type('cols','3');T.type('rows','8');T.type('wide','64');T.type('tall','34');T.type('from','4');await T.until(()=>/3×8/.test(document.getElementById('sheet-say').textContent));document.querySelector('#tone [data-side=back]').click();document.querySelectorAll('#tone .dot')[4].click();await T.until(()=>T.see('read'))`],
    ['긴 번호와 한글', `T.type('codes','한글바코드\\nABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789-abcdefghijklmnop');await T.until(()=>T.see('wrong')&&T.see('one-acts')&&T.see('bar')&&T.see('read'))`],
    ['이어지는 번호', `T.click('series');await T.until(()=>/10개 모두/.test(document.getElementById('read').textContent)&&!T.see('wrong'));T.type('paper','loose');T.type('from','1')`]
  ],
  build({ page, field, select, check, fold, icon, colorPicker }) {
    const num = (id, label, unit, attrs, hint = '') => field(id, label, `<span class="unit"><input class="ds-input ds-input--large" id="${id}" type="number" inputmode="decimal" autocomplete="off" ${attrs}><span>${unit}</span></span>`, hint);
    const input = (id, label, attrs = '') => field(id, label, `<input class="ds-input ds-input--large" id="${id}" autocomplete="off" ${attrs}>`);
    const on = html => html.replace('type="checkbox"', 'type="checkbox" checked'), btn = (id, text, size, look, lead = '') => `<button type="button" class="ds-button ds-button--${size} ds-button--${look}" id="${id}">${lead}<span>${text}</span></button>`;
    const papers = `<option value="loose">보통 A4 종이에 뽑아 자르기</option>${B.SHEETS.map(([n, , , w, h]) => `<option value="${n}">A4 라벨지 ${n}칸 (${w}×${h}mm)</option>`).join('')}<option value="own">칸 직접 정하기</option>`;
    const kinds = `<option value="">번호를 보고 알아서</option>${Object.entries(B.KINDS).map(([k, v]) => `<option value="${k}">${v.name} · ${v.use}</option>`).join('')}`;
    const part = (label, now, body, open = '') => `<details class="fold"${open}><summary><span>${label}</span>${now ? `<em class="cut" id="${now}"></em>` : ''}${icon('down', 'small')}</summary><div class="stack">${body}</div></details>`;
    const table = [['EAN-13', '숫자 13자리', '마트·편의점 상품', '37.29×22.85mm'], ['EAN-8', '숫자 8자리', '껌처럼 작은 상품', '26.73×18.23mm'], ['UPC-A', '숫자 12자리', '미국·캐나다 상품', '37.29×22.85mm'], ['ITF-14', '숫자 14자리', '상품이 든 박스', '152.40×41.40mm'], ['CODE128', '숫자·영문·기호', '재고, 자산, 주문 번호', '번호 길이만큼'], ['CODE39', '숫자·영문 대문자', '재고, 자산, 부품', '번호 길이만큼'], ['CODABAR', '숫자와 - $ : / . +', '도서관, 택배', '번호 길이만큼']].map(([a, b, c, d]) => `<tr><td>${a}<small>${b}</small></td><td>${c}</td><td>${d}</td></tr>`).join('');
    page('barcode.html', '바코드 생성기 - 상품 바코드 만들기, 라벨지 인쇄까지 무료', '번호만 넣으면 EAN-13, CODE128, 박스용 ITF-14까지 알아서 골라 바코드를 만들어요. 검사 숫자를 붙여 주고, 엑셀에서 여러 개를 붙여넣어 A4 라벨지에 mm 크기 그대로 인쇄하거나 PNG와 SVG로 저장해요.', `<form class="calc bar-app"><div class="panel stack">
${field('codes', '바코드 번호', '<textarea class="ds-input ds-input--large" id="codes" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off">880123456001</textarea>', `<p class="hint">여러 개는 한 줄에 하나씩, ‘번호, 이름, 가격’으로 써도 돼요. 엑셀에서 복사해 붙여도 돼요.</p><div class="chips"><button type="button" class="ds-button ds-button--small ds-button--secondary" id="sample">여러 개 예시 보기</button></div>`)}
${select('paper', '어떤 종이에 인쇄하나요?', papers)}</div>
<section class="panel result bar-out" aria-label="바코드"><canvas id="bar" role="img" aria-label="바코드"></canvas><div class="bar-thumbs" id="thumbs" hidden></div><p id="empty" hidden>번호를 넣으면 바코드가 나와요</p>
<p class="bar-meta" id="meta" role="status"></p><div class="bar-wrong" id="wrong" role="alert" hidden><p id="wrong-say"></p><div id="wrong-acts"></div></div>
<p class="bar-read" id="read" role="status" hidden>${icon('yes', 'small')}<span></span></p><p id="status" role="status"></p>
<div id="acts" hidden><div class="bar-acts" id="one-acts">${btn('png', 'PNG 저장', 'large', 'primary', icon('save'))}${btn('copy', '그림 복사', 'medium', 'secondary')}${btn('svg', 'SVG 저장', 'medium', 'secondary')}${btn('print', 'A4에 인쇄', 'medium', 'secondary')}</div>
<div class="bar-acts is-many" id="many-acts" hidden>${btn('zip', '모두 저장 (ZIP)', 'large', 'primary', icon('save'))}${btn('print-all', 'A4에 인쇄', 'medium', 'secondary')}</div></div>
<div class="bar-sheet" id="sheet" hidden><p id="sheet-say"></p><div id="sheet-view"></div></div>
<p class="hint bar-note" id="own-note" hidden>마트·편의점에서 팔 상품의 번호는 GS1 코리아에서 받아야 해요.</p></section>
<div class="panel bar-look"><div class="folds">${part('바코드 종류', 'kind-now', select('kind', '종류', kinds))}
${part('크기와 글자', 'look-now', `<div>${num('pct', '크기', '%', 'min="30" max="300" step="any" value="100"')}<div class="chips">${[80, 100, 150, 200].map(n => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-for="pct" data-value="${n}">${n}%</button>`).join('')}</div></div>${num('high', '막대 높이', 'mm', 'min="3" max="200" step="any" placeholder="표준"')}<div class="checks">${on(check('digits', '번호 쓰기'))}${on(check('names', '이름 쓰기'))}${on(check('prices', '가격 쓰기'))}</div>`)}
${part('색', '', `${colorPicker('tone', [['ink', '막대 색'], ['back', '바탕색']])}<div class="checks">${check('clear', '바탕을 투명하게')}</div>`)}
${part('장수와 라벨지 맞추기', '', `${input('each', '바코드 하나를 몇 장씩 뽑을까요?', 'type="number" inputmode="numeric" min="1" max="500" step="1"')}<div class="stack" id="cells" hidden><div class="bar-four" id="own" hidden>${num('cols', '가로 칸', '칸', 'min="1" max="20" step="1" value="4"')}${num('rows', '세로 칸', '칸', 'min="1" max="40" step="1" value="10"')}${num('wide', '칸 가로', 'mm', 'min="10" max="210" step="any" value="47"')}${num('tall', '칸 세로', 'mm', 'min="5" max="297" step="any" value="26.9"')}</div>
${num('from', '몇 번째 칸부터', '번째', 'min="1" max="800" step="1" value="1"')}<div class="bar-four">${num('left', '왼쪽 여백', 'mm', 'min="-20" max="200" step="any"')}${num('top', '위 여백', 'mm', 'min="-20" max="290" step="any"')}${num('gapx', '가로 간격', 'mm', 'min="0" max="100" step="any"')}${num('gapy', '세로 간격', 'mm', 'min="0" max="100" step="any"')}</div><p class="hint">라벨지마다 여백이 조금씩 달라요. 보통 종이에 한 장 뽑아 라벨지와 겹쳐 보고, 어긋난 만큼 고치세요.</p></div>`)}
${part('이어지는 번호 만들기', '', `<div class="two">${input('first', '첫 번호', 'spellcheck="false" autocapitalize="off" value="A0001"')}${num('many', '몇 개', '개', 'min="1" max="500" step="1" value="10"')}</div><p class="hint" id="series-say"></p>${btn('series', '번호 넣기', 'medium', 'secondary')}`)}</div>
<div class="peek bar-peek" id="peek" hidden><canvas id="bar-mini" aria-hidden="true"></canvas><span id="mini-say"></span>${btn('png-mini', '저장', 'medium', 'secondary')}</div></div></form>
<div class="prose bar-kinds"><h2>바코드 종류와 표준 크기</h2><table><thead><tr><th scope="col">종류와 넣는 것</th><th scope="col">쓰는 곳</th><th scope="col">표준 크기</th></tr></thead><tbody>${table}</tbody></table><p class="hint">크기는 양옆 여백을 넣은 가로와 막대 높이예요. 아래 숫자가 들어가면 조금 더 길어요.</p></div>
<div class="prose">${fold(`<h2>바코드 번호는 마음대로 정해도 되나요?</h2><p>마트나 편의점에서 팔 상품은 안 돼요. GS1 코리아(대한상공회의소 유통물류진흥원)에 회원으로 가입해 받은 번호를 써야 다른 회사 상품과 겹치지 않아요. 온라인 쇼핑몰은 파는 곳마다 달라서 먼저 물어보세요. 가게 안에서만 쓰는 재고·자산 번호는 CODE128로 마음대로 정해도 돼요.</p>
<h2>880으로 시작하는 번호는 무엇인가요?</h2><p>대한민국에서 받은 번호예요. 원산지를 뜻하지는 않아요. 2026년 12월부터 881로 시작하는 번호도 새로 나오고 있고, 이미 받은 880 번호는 계속 쓸 수 있어요.</p>
<h2>맨 끝의 검사 숫자는 어떻게 정하나요?</h2><p>오른쪽 숫자부터 3과 1을 번갈아 곱해 더하고, 10의 배수가 되려면 모자란 만큼이 검사 숫자예요. 880123456001은 더하면 74라서 6이 붙어 8801234560016이 돼요. 12자리만 넣으면 알아서 붙이고, 13자리를 넣었는데 틀리면 알려 드려요.</p>
<h2>바코드는 얼마나 크게 인쇄해야 하나요?</h2><p>상품 바코드(EAN-13)는 가로 37.29mm, 막대 높이 22.85mm가 표준이고 80%에서 200%까지 쓸 수 있어요. 자리가 좁으면 막대 높이를 1cm까지 줄여도 돼요. 양옆의 흰 여백은 자르지 마세요.</p>
<h2>라벨지에 딱 맞게 인쇄하려면 어떻게 하나요?</h2><p>포장지에 적힌 칸 수로 라벨지를 고르고, 인쇄 창에서 배율을 100%(실제 크기)로 두세요. 라벨이 어긋나면 ‘장수와 라벨지 맞추기’에서 여백을 1mm씩 고치면 돼요. 쓰던 라벨지는 몇 번째 칸부터 찍을지 정할 수 있어요.</p>
<h2>엑셀에 있는 상품을 한꺼번에 만들 수 있나요?</h2><p>네. 엑셀에서 상품명, 바코드, 가격 칸을 복사해 붙이면 500개까지 만들어요. 숫자가 8.80123E+12처럼 보이면 셀 서식을 ‘숫자’로 바꾼 뒤 복사하세요.</p>
<h2>바코드 색을 바꿔도 되나요?</h2><p>밝은 바탕에 어두운 막대면 돼요. 스캐너는 빨간색 계열을 흰색으로 보기 때문에 빨강이나 주황 막대는 안 읽혀요.</p>
<h2>잘 읽히는지 어떻게 확인하나요?</h2><p>만들 때마다 그림을 다시 읽어 번호가 같은지 확인해요. 프린터와 종이에 따라 번질 수 있으니 한 장 뽑아 쓰는 스캐너로 찍어 본 뒤에 많이 인쇄하세요.</p>
<h2>PNG와 SVG는 무엇이 다른가요?</h2><p>한글, 워드, 엑셀에 넣을 때는 PNG를 쓰세요. 실제 크기가 적혀 있어서 그 크기로 들어가요. 포장지를 인쇄소에 맡길 때는 키워도 흐려지지 않는 SVG가 좋아요.</p>
<h2>넣은 번호와 상품 이름이 저장되나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 만들고 서버로 보내지 않아요.</p>
<p class="note">상품 번호와 크기, 색은 GS1 코리아의 <a href="https://www.gs1kr.org/front/board/appl/member.asp">회원가입 안내</a>, <a href="https://www.gs1kr.org/front/std/appl/EanUpc.asp">EAN/UPC</a>, <a href="https://www.gs1kr.org/front/std/appl/Itf14.asp">ITF-14</a>, <a href="https://www.gs1kr.org/front/std/appl/BarcodePrint.asp">바코드 인쇄 방법</a>으로 2026년 12월 29일에 확인했어요. 라벨지 칸 크기는 폼텍이 적어 둔 값이에요.</p>`)}</div>`,
    'const run=()=>{};BarcodeUI.start();', '<script src="/papers.js"></script><script src="/label.js"></script><script src="/color.js"></script><script src="/barcode.js"></script><script src="/barcode-read.js"></script><script src="/barcode-ui.js"></script>');
  }
};
