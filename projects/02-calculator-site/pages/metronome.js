// 메트로놈. 셈과 소리는 site/metronome.js, 화면은 site/metronome-ui.js
const M = require('../site/metronome.js');
module.exports = {
  tool: ['/metronome', '메트로놈', '박자를 고르고 두드려서 빠르기 맞추기', '시계·소리', 'metronome', '메트로놈 온라인 사이트 무료 어플 앱 없이 다운로드 없이 bpm 박자 박자기 템포 탭 템포 bpm 측정 재기 피아노 기타 드럼 바이올린 연습 3/4 4/4 6/8 셋잇단 16분음표 빠르기말 안단테 알레그로 모데라토 라르고 metronome'],
  art: 'data_bar_vertical_ascending', changed: '2026-12-28', before: '달력·글·QR', order: 2, app: true,
  check: [
    ['열두 박으로 가는 화면', "document.querySelector('[data-v=\"12/8\"]').click();document.getElementById('go').click();await T.until(()=>document.querySelector('.mt-beat.is-now')||document.getElementById('say').textContent)"],
    ['연습과 저장', "document.querySelectorAll('.mt .fold').forEach(d=>d.open=true);['ramp','gap'].forEach(i=>document.getElementById(i).click());document.getElementById('keep').click();await T.until(()=>document.querySelector('#songs li'))"]
  ],
  build(k) {
    const play = '<span class="ds-system-icon ds-system-icon--small" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M7 4.500v15l12-7.500z"/></svg></span>';
    const btn = (id, label, i, kind = 'secondary', size = 'large') => `<button type="button" class="ds-button ds-button--${size} ds-button--${kind}" id="${id}">${i === 'play' ? play : i ? k.icon(i, 'small') : ''}<span data-t>${label}</span></button>`;
    const unit = (id, label, u, value, min, max) => k.field(id, label, `<span class="unit"><input class="ds-input ds-input--large" id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}"><span>${u}</span></span>`);
    const options = (list, on) => list.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join(''), more = (label, body) => `<details class="fold"><summary><span>${label}</span>${k.icon('down', 'small')}</summary><div class="stack">${body}</div></details>`;
    k.page('metronome.html', '메트로놈 - 온라인 메트로놈 사이트, 다운로드 없이 무료', '설치 없이 바로 쓰는 온라인 메트로놈이에요. 빠르기 20부터 300까지, 2/4부터 12/8까지 박자와 강박, 8분음표와 셋잇단음표를 고르세요. 두드려서 빠르기를 재고, 몇 마디마다 저절로 빨라지게 연습할 수 있어요.', `<form class="mt" id="mt"><section class="mt-stage" id="stage" aria-label="메트로놈">
<div class="mt-top"><p class="mt-word"><strong id="word"></strong><span id="mean"></span></p>${btn('full', '크게 보기', 'full', 'ghost', 'medium')}</div>
<div class="mt-beats" id="beats" role="group" aria-label="박마다의 세기. 누르면 바뀌어요"></div>
<div class="mt-num"><button type="button" class="mt-step" data-by="-1" aria-label="1 느리게">${k.icon('minus', 'medium')}</button><label class="mt-bpm"><input id="bpm" type="number" inputmode="numeric" min="${M.MIN}" max="${M.MAX}" step="1" value="100" aria-label="빠르기. 1분에 몇 박"><span>BPM</span></label><button type="button" class="mt-step" data-by="1" aria-label="1 빠르게">${k.icon('plus', 'medium')}</button></div>
<input id="slide" type="range" min="${M.MIN}" max="${M.MAX}" step="1" value="100" aria-label="빠르기">
<div class="mt-acts">${btn('go', '시작', 'play', 'primary')}${btn('tap', '두드려서 맞추기', '')}</div><p class="mt-say" id="say" role="status"></p></section>
<div class="panel stack">${k.field('sign', '박자', `<select id="sign" hidden>${options(Object.keys(M.SIGNS).map(s => [s, s]), '4/4')}</select><div class="seg mt-signs" role="group" aria-label="박자" data-seg="sign">${Object.keys(M.SIGNS).map(s => `<button type="button" data-v="${s}" aria-pressed="${s === '4/4'}">${s}</button>`).join('')}</div>`, '<p class="hint">막대를 눌러 박마다 세기를 바꾸세요.</p>')}
${k.select('sub', '한 박 나누기', options([['1', '안 나누기'], ['2', '8분음표'], ['3', '셋잇단'], ['4', '16분음표'], ['swing', '스윙']], '1'))}
${k.select('sound', '소리', options(Object.entries(M.SOUNDS).map(([v, s]) => [v, s[0]]), 'click'))}
<div class="ds-field"><div class="ds-field-label-row"><label class="ds-field-label" for="vol">소리 크기</label></div><input id="vol" type="range" min="0" max="100" step="5" value="80"></div>
<div class="folds">${more('점점 빠르게, 쉬는 마디', `${k.check('ramp', '저절로 빨라지게')}<div class="mt-three" id="ramp-box" hidden>${unit('r-every', '몇 마디마다', '마디', 4, 1, 64)}${unit('r-by', '얼마나', 'BPM', 5, 1, 50)}${unit('r-goal', '어디까지', 'BPM', 120, M.MIN, M.MAX)}</div>${k.check('gap', '소리 없는 마디 넣기')}<div class="two" id="gap-box" hidden>${unit('g-play', '소리 나는 마디', '마디', 3, 1, 32)}${unit('g-mute', '소리 없는 마디', '마디', 1, 1, 32)}</div>`)}
${more('곡마다 빠르기 저장', `<ul class="mt-songs" id="songs"></ul>${btn('keep', '지금 빠르기 저장', 'plus', 'secondary', 'medium')}`)}</div></div></form>
<div class="prose">${k.fold(`<h2>박자가 밀리지 않나요?</h2><p>네. 소리를 그때그때 내지 않고, 소리 카드의 시계에 맞춰 미리 예약해 둬요. 그래서 화면이 바쁘거나 다른 탭을 봐도 간격이 그대로예요. 100 BPM이면 0.6초마다 한 번이고, 30분을 켜 두어도 오차가 쌓이지 않아요.</p>
<h2>빠르기를 모르는 곡은 어떻게 맞추나요?</h2><p>곡을 들으며 '두드려서 맞추기'를 네 번 넘게 누르세요. 0.5초 간격으로 누르면 120이 돼요. 마지막 여덟 번의 평균을 쓰고, 2.5초 쉬면 새로 재요. 자판의 T를 눌러도 돼요.</p>
<h2>안단테나 알레그로는 몇인가요?</h2><p>흔히 라르고 40~60, 라르게토 60~66, 아다지오 66~76, 안단테 76~108, 모데라토 108~120, 알레그로 120~168, 프레스토 168~200이에요. 책마다 조금씩 달라서 악보에 숫자가 있으면 그 숫자를 따르세요.</p>
<h2>어려운 부분을 점점 빠르게 연습하려면요?</h2><p>'점점 빠르게, 쉬는 마디'를 펼쳐 '저절로 빨라지게'를 켜세요. 80에서 시작해 4마디마다 5씩 120까지로 정하면 32마디 뒤에 120이 돼요. 소리 없는 마디를 넣으면 혼자서도 박을 지키는지 알 수 있어요.</p>
<h2>6/8박자는 어떻게 세나요?</h2><p>8분음표 하나를 한 박으로 세서 한 마디에 여섯 번 울려요. 점4분음표가 60인 곡이면 빠르기를 180으로 맞추세요.</p>
<h2>자판으로 쓸 수 있나요?</h2><p>스페이스는 시작과 멈춤, 위아래 화살표는 1씩, 왼쪽 오른쪽 화살표는 5씩, T는 두드리기, F는 크게 보기예요. 주소 뒤에 <b>#90</b>을 붙여 즐겨찾기 하면 90으로 열려요.</p>
<p class="note">블루투스 이어폰은 소리가 조금 늦게 들려서 화면과 어긋나 보일 수 있어요. 간격은 그대로예요.</p>`)}</div>`, `const run=()=>{};MetronomeUI.start();`, '<script src="/metronome.js"></script><script src="/metronome-ui.js"></script>');
  }
};
