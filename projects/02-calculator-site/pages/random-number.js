// 랜덤 숫자 뽑기. 셈과 화면은 site/random-number.js, 뽑기 공통은 site/draw.js
module.exports = {
  tool: ['/random-number', '랜덤 숫자 뽑기', '범위를 정하고 공을 굴려 번호 뽑기', '뽑기', 'number', '랜덤 숫자 추첨기 공 뽑기 생성기 생성 룰렛 번호 추첨 번호 추첨기 프로그램 사이트 숫자 뽑기 숫자뽑기 번호 뽑기 발표 번호 출석번호 경품 행사 난수 중복 없이 제비뽑기 온라인'],
  art: 'checkbox_person', changed: '2026-12-28', app: true,
  check: [
    ['하나 뽑은 화면', "document.getElementById('go').click();await new Promise(r=>setTimeout(r,300));document.getElementById('go').click();await T.until(()=>!document.getElementById('reset').hidden&&document.querySelectorAll('.num-ball').length===1)"],
    ['이어서 여섯 개', "const n=document.getElementById('n');n.value=6;n.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('go').click();await new Promise(r=>setTimeout(r,300));document.getElementById('go').click();await T.until(()=>document.querySelectorAll('.num-ball').length===6&&!document.getElementById('reset').hidden)"],
    ['큰 숫자 서른 개', "const f=(i,v)=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};f('to',999999);f('n',30);document.getElementById('go').click();await new Promise(r=>setTimeout(r,300));document.getElementById('go').click();await T.until(()=>document.querySelectorAll('.num-ball').length===30&&!document.getElementById('reset').hidden)"]
  ],
  build(k) {
    const act = (id, label, i, kind = 'secondary', attrs = '', size = 'large') => `<button type="button" class="ds-button ds-button--${size} ds-button--${kind}" id="${id}" ${attrs}>${i ? k.icon(i, 'small') : ''}<span data-t>${label}</span></button>`;
    const box = (id, label, value) => k.field(id, label, `<input class="ds-input ds-input--large" id="${id}" type="text" inputmode="numeric" maxlength="6" autocomplete="off" value="${value}">`);
    k.page('random-number.html', '랜덤 숫자 뽑기 - 번호 추첨기, 공 뽑기, 중복 없이 무료', '1부터 30까지처럼 범위를 정하고 누르면 공이 굴러 나와요. 중복 없이 여러 개 뽑기, 하나씩 이어 뽑기, 뺄 번호 정하기를 할 수 있어요. 교실과 행사에서 크게 띄우는 무료 랜덤 숫자 추첨기예요.', `<form class="cal is-draw" id="num"><section class="panel board num-board" id="board" aria-label="번호 뽑기">
<div class="cal-top"><p class="draw-say" id="say" role="status"></p>${act('full', '크게 보기', 'full', 'ghost', '', 'medium')}</div>
<canvas class="num-drum" id="drum" aria-hidden="true"></canvas>
<div class="num-got" id="got" role="status" aria-label="뽑은 번호"></div>
<div class="draw-acts">${act('go', '뽑기', '', 'primary')}${act('reset', '처음부터', 'undo', 'secondary', 'hidden')}${act('copy', '쉼표로 복사', 'copy', 'secondary', 'hidden')}${act('rows', '한 줄씩 복사', 'copy', 'secondary', 'hidden')}${act('image', '이미지 저장', 'save', 'secondary', 'hidden')}</div>
<div class="num-old" id="box-seen" hidden><p id="seen-say"></p><ol id="seen"></ol></div></section>
<div class="panel stack num-set" id="set"><div><div class="num-range">${box('from', '처음 번호', 1)}<span aria-hidden="true">~</span>${box('to', '끝 번호', 30)}</div><div class="chips" id="chips">${[10, 20, 30, 50, 100].map(n => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-to="${n}">1~${n}</button>`).join('')}</div></div>
${k.field('n', '한 번에 몇 개?', '<span class="unit"><input class="ds-input ds-input--large" id="n" type="text" inputmode="numeric" maxlength="4" autocomplete="off" value="1"><span>개</span></span>')}
${k.field('ban', '뺄 번호', '<input class="ds-input ds-input--large" id="ban" type="text" autocomplete="off" spellcheck="false" placeholder="예: 4, 13, 20-25">', '<p class="hint" id="ban-say" role="status"></p>')}
<div class="checks">${k.check('again', '같은 번호가 또 나와도 돼요')}${k.check('sort', '작은 번호부터 보기')}</div></div></form>
<div class="prose">${k.fold(`<h2>번호마다 나올 확률이 같나요?</h2><p>네. 1부터 30까지에서 하나를 뽑으면 번호마다 3.3%예요. 브라우저의 암호용 난수로 뽑고, 나누고 남는 수 때문에 앞 번호가 유리해지지 않게 남는 수는 버리고 다시 뽑아요. 공이 구르는 모습은 결과를 보여 줄 뿐, 결과를 바꾸지 않아요.</p>
<h2>한 번 나온 번호가 또 나오나요?</h2><p>아니요. '이어서 뽑기'를 누르면 나온 번호를 빼고 남은 번호에서만 뽑아요. 30명이면 30번 눌러 모두 한 번씩 나와요. 주사위처럼 또 나와도 되면 '같은 번호가 또 나와도 돼요'를 켜세요.</p>
<h2>결석한 번호를 뺄 수 있나요?</h2><p>네. '뺄 번호'에 4, 13처럼 쓰세요. 20-25라고 쓰면 20번부터 25번까지 한꺼번에 빠져요.</p>
<h2>여러 개를 한꺼번에 뽑을 수 있나요?</h2><p>한 번에 1,000개까지, 번호는 0부터 999,999까지 돼요. '한 줄씩 복사'를 누르고 엑셀에 붙여 넣으면 칸마다 하나씩 들어가요. 기다리기 싫으면 구르는 중에 단추를 한 번 더 누르세요.</p>
<h2>이름으로 뽑고 싶으면요?</h2><p><a href="/wheel">돌림판</a>이나 <a href="/pinball">핀볼 뽑기</a>에 이름을 넣으세요. 짝을 정하거나 순서를 정할 때는 <a href="/ladder">사다리타기</a>가 편해요.</p>
<h2>새로 고치면 나온 번호가 사라지나요?</h2><p>아니요. 행사 중에 창을 닫아도 이어지게 이 브라우저에 남겨요. 처음부터 하려면 '처음부터'를 누르세요. 서버로는 보내지 않아요.</p>`)}</div>`, `const run=()=>{};RandomNumber.start();`, '<script src="/draw.js"></script><script src="/random-number.js"></script>');
  }
};
