// 타이머·스톱워치·뽀모도로·운동·시험·시계. 셈은 site/timer.js, 화면은 site/timer-ui.js, 소리는 site/timer-sound.js
const EXAMS = require('../site/timer.js').EXAMS, RINGS = require('../site/timer-sound.js').RINGS;
const SHAPES = { play: '<path d="M7 4.500v15l12-7.500z"/>', pause: '<path d="M8 5v14M16 5v14"/>', flag: '<path d="M5 21V4M5 4h12l-2.500 4L17 12H5"/>', bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.500 7 2.500 7h-17S6 15 6 9z"/><path d="M10 20h4"/>' };
module.exports = {
  tool: ['/timer', '타이머·스톱워치', '큰 숫자와 원판으로 남은 시간 보기', '시계·소리', 'timer', '타이머 온라인 사이트 프로그램 10분 5분 3분 1분 30분 스톱워치 초시계 랩타임 뽀모도로 공부 집중 시계 전체화면 수능 시계 시험 시계 인터벌 운동 타바타 요리 구글 타이머 시각 타이머 교실 발표 알람 카운트다운 timer stopwatch'],
  art: 'clock', changed: '2026-12-28', before: '달력·글·QR', order: 1, app: true,
  check: [
    ['타이머가 가는 화면', "document.querySelector('[data-min=\"10\"]').click();await T.until(()=>document.title.startsWith('0'))"],
    ['여러 타이머', "document.getElementById('add').click();document.querySelector('[data-min=\"3\"]').click();document.getElementById('add').click();await T.until(()=>document.querySelectorAll('.tm-item').length===3)"],
    ['끝난 화면', "const n=Date.now;Date.now=()=>n()+4e6;await T.until(()=>document.getElementById('stage').dataset.state==='done')"],
    ['스톱워치 구간', "document.querySelector('[data-mode=watch]').click();document.getElementById('go').click();for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,120+i*40));document.getElementById('lap').click()}document.getElementById('go').click();await T.until(()=>document.querySelectorAll('#laps tr').length===4)"],
    ['뽀모도로', "document.querySelector('[data-mode=pomo]').click();document.getElementById('go').click()"],
    ['운동', "document.querySelector('[data-mode=gym]').click();document.getElementById('go').click()"],
    ['수능 시계', "document.querySelector('[data-mode=exam]').click();document.querySelector('[data-seg=e-kind] [data-v=\"2028\"]').click();document.getElementById('go').click()"],
    ['시계와 설정', "document.querySelector('[data-mode=clock]').click();document.querySelector('.opts').open=true"]
  ],
  build(k) {
    const own = (n, size = 'small') => `<span class="ds-system-icon ds-system-icon--${size}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor">${SHAPES[n]}</svg></span>`;
    const btn = (id, label, i, kind = 'secondary', attrs = '', size = 'large') => `<button type="button" class="ds-button ds-button--${size} ds-button--${kind}" id="${id}" ${attrs}>${SHAPES[i] ? own(i) : k.icon(i, 'small')}<span data-t>${label}</span></button>`;
    const unit = (id, label, u, value, min, max) => k.field(id, label, `<span class="unit"><input class="ds-input ds-input--large" id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}"><span>${u}</span></span>`);
    const time = (id, label, value) => k.field(id, label, `<input class="ds-input ds-input--large" id="${id}" type="time" value="${value}">`);
    const chips = (id, list) => `<div class="seg is-wrap" id="${id}" role="group">${list.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div>`;
    const options = (list, on) => list.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join('');
    const MODES = [['timer', '타이머'], ['watch', '스톱워치'], ['pomo', '뽀모도로'], ['gym', '운동'], ['exam', '시험'], ['clock', '시계']];
    k.page('timer.html', '타이머 - 온라인 타이머, 스톱워치, 뽀모도로 (전체 화면, 무료)', '10분, 5분, 3분을 누르면 바로 시작하는 온라인 타이머예요. 큰 숫자와 원판으로 남은 시간이 멀리서도 보여요. 스톱워치, 뽀모도로, 운동 반복, 수능 시계도 한곳에 있어요. 다른 탭을 봐도 정확하고 설치가 없어요.', `<form class="tm" id="tm">
<div class="seg tm-tabs" role="group" aria-label="무엇을 잴까요?">${MODES.map(([m, t], i) => `<button type="button" data-mode="${m}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
<section class="tm-stage" id="stage" data-mode="timer" data-state="idle" data-view="both" aria-label="시간">
<div class="tm-top"><p class="tm-name" id="tm-name"></p>${btn('full', '크게 보기', 'full', 'ghost', '', 'medium')}</div>
<div class="tm-main"><svg class="tm-dial" id="dial" viewBox="-120 -120 240 240" aria-hidden="true"></svg>
<div class="tm-side"><p class="tm-say" id="say" role="status"></p><div class="tm-read"><p class="tm-digits" id="digits" role="timer">05:00</p><input id="type" type="text" inputmode="numeric" autocomplete="off" aria-label="시간 숫자로 넣기. 1030은 10분 30초" maxlength="8"></div><p class="tm-sub" id="sub"></p>
<div class="chips tm-quick" id="quick">${[1, 3, 5, 10, 15, 20, 30, 40, 50, 60].map(m => `<button type="button" class="ds-button ds-button--medium ds-button--secondary" data-min="${m}">${m === 60 ? '1시간' : m + '분'}</button>`).join('')}</div>
<div class="tm-acts">${btn('go', '시작', 'play', 'primary')}${btn('lap', '구간', 'flag', 'secondary', 'hidden')}${btn('more', '1분 더', 'plus', 'secondary', 'hidden')}${btn('skip', '넘기기', 'skip', 'secondary', 'hidden')}${btn('zero', '처음으로', 'undo', 'secondary', 'hidden')}</div></div></div>
<ul class="tm-mini" id="mini" hidden></ul></section>
<div class="ds-banner tm-mute" id="mute" hidden><p class="ds-banner__message">새로 고친 뒤에는 화면을 한 번 눌러야 소리가 나요. 아무 데나 눌러 주세요.</p></div>
<div class="tm-below" data-show="timer"><ul class="tm-list" id="list"></ul>${btn('add', '타이머 하나 더', 'plus', 'secondary', '', 'medium')}</div>
<div class="tm-below" data-show="watch" hidden><div id="lap-box" hidden><div class="tm-laps"><table><thead><tr><th scope="col">구간</th><th scope="col">구간 기록</th><th scope="col">전체 기록</th></tr></thead><tbody id="laps"></tbody></table></div><div class="tm-row">${btn('lap-copy', '기록 복사', 'copy', 'secondary', '', 'medium')}${btn('lap-csv', '엑셀(CSV) 저장', 'save', 'secondary', '', 'medium')}</div></div></div>
<div class="tm-below" data-show="pomo" hidden><div class="tm-fields">${unit('p-focus', '집중', '분', 25, 1, 180)}${unit('p-short', '쉬기', '분', 5, 1, 60)}${unit('p-long', '길게 쉬기', '분', 15, 1, 120)}${unit('p-every', '길게 쉬는 때', '번마다', 4, 2, 12)}</div>${k.check('p-auto', '다음 차례로 저절로 넘어가기')}<div class="tm-week"><p class="tm-week-say" id="p-say"></p><ul id="p-week"></ul></div></div>
<div class="tm-below" data-show="gym" hidden>${chips('g-sets', [['10,20,10,8', '타바타 20초·10초'], ['10,40,20,10', '40초·20초'], ['10,30,30,10', '30초·30초'], ['10,45,15,8', '45초·15초'], ['10,180,60,3', '3분·1분']])}<div class="tm-fields">${unit('g-ready', '준비', '초', 10, 0, 300)}${unit('g-work', '운동', '초', 20, 1, 3600)}${unit('g-rest', '쉬기', '초', 10, 0, 3600)}${unit('g-count', '세트', '번', 8, 1, 99)}</div></div>
<div class="tm-below" data-show="exam" hidden>${k.select('e-kind', '어떤 시험인가요?', options([['own', '시각 직접 넣기'], ['2028', '2028학년도 수능'], ['2027', '2027학년도 수능']], 'own'))}<div class="tm-fields" id="e-own">${time('e-from', '시작 시각', '09:00')}${time('e-to', '끝나는 시각', '10:00')}</div><div id="e-csat" hidden>${k.field('e-part', '과목', '<div class="seg is-wrap" id="e-part" role="group"></div>', '<p class="hint" id="e-note"></p>')}</div></div>
<div class="tm-below" data-show="clock" hidden>${k.check('c-12', '오전·오후로 보기')}</div>
${k.opts('소리와 화면', `<div class="tm-set"><div class="stack">${k.select('s-ring', '끝날 때 소리', options(Object.entries(RINGS).map(([v, r]) => [v, r[0]]), 'bell'))}<div class="ds-field"><div class="ds-field-label-row"><label class="ds-field-label" for="s-vol">소리 크기</label></div><input id="s-vol" type="range" min="0" max="100" step="5" value="70"></div>${k.select('s-long', '얼마나 울릴까요?', options([['0', '한 번'], ['30', '30초'], ['600', '끌 때까지']], '30'))}</div>
<div class="stack">${k.select('s-soon', '끝나기 전에 미리 알림', options([['0', '없음'], ['1', '1분 전'], ['3', '3분 전'], ['5', '5분 전'], ['10', '10분 전']], '0'))}${k.select('s-view', '보이는 모양', options([['both', '원판과 숫자'], ['digits', '숫자만'], ['dial', '원판만']], 'both'))}<div class="checks">${k.check('s-dark', '어두운 화면')}${k.check('s-awake', '재는 동안 화면이 꺼지지 않게')}${k.check('s-note', '끝나면 브라우저 알림도 받기')}</div><p class="hint" id="s-say" role="status"></p></div></div>`)}</form>
<div class="prose">${k.fold(`<h2>다른 탭을 보고 있어도 시간이 맞나요?</h2><p>네. 1초씩 세지 않고 끝나는 시각을 정해 두고 견줘요. 10분 타이머를 2시에 시작하면 다른 탭을 보다 와도 2시 10분에 끝나요. 새로 고치거나 탭을 닫았다 열어도 이어져요.</p>
<h2>휴대폰 화면이 꺼지면 소리가 나나요?</h2><p>안 날 수 있어요. 휴대폰은 화면이 꺼지면 브라우저를 멈춰요. 그래서 재는 동안 화면이 꺼지지 않게 해 두었어요. 화면을 직접 껐다면 다시 켰을 때 몇 분 지났는지 알려 드려요. 꼭 울려야 하는 알람은 휴대폰의 시계 앱을 쓰세요.</p>
<h2>숫자로 바로 넣을 수 있나요?</h2><p>네. 큰 숫자를 누르거나 자판에서 그냥 치세요. 1000은 10분, 130은 1분 30초, 13000은 1시간 30분이에요. 엔터나 스페이스를 누르면 시작해요. 스페이스는 멈춤, R은 처음으로, F는 크게 보기, 스톱워치의 L은 구간이에요.</p>
<h2>타이머를 여러 개 켤 수 있나요?</h2><p>네. '타이머 하나 더'를 누르면 12개까지 함께 가요. 면 4분, 달걀 9분처럼 이름을 적어 두면 어느 것이 끝났는지 알려 줘요. 줄을 누르면 그 타이머가 크게 보여요.</p>
<h2>수능 시계는 어떻게 쓰나요?</h2><p>'시험'에서 과목을 고르고 시작을 누르면 시계가 그 과목의 시작 시각부터 가요. 국어를 고르면 바늘이 8시 40분에서 출발하고 80분 뒤 10시에 끝나요. 2028학년도(2027년 11월 시험)는 한국교육과정평가원이 2025년 4월에 낸 시간표 안이라 확정 공고에서 바뀔 수 있어요.</p>
<h2>자주 쓰는 시간을 즐겨찾기 할 수 있나요?</h2><p>네. 주소 뒤에 <b>#10분</b>이나 <b>#1시간30분</b>을 붙이면 그 시간이 들어간 채로 열려요. <b>#스톱워치</b>, <b>#뽀모도로</b>, <b>#시계</b>도 돼요.</p>
<h2>뽀모도로는 어떻게 하는 건가요?</h2><p>25분 집중하고 5분 쉬는 것을 되풀이하는 방법이에요. 네 번 하면 15분 길게 쉬어요. 시간은 바꿀 수 있고, 끝낸 횟수는 이 브라우저에만 남아요.</p>
<p class="note">수능 시각: <a href="https://www.suneung.re.kr">한국교육과정평가원</a> 공고 제2026-91호(2027학년도), 2028학년도 예시문항 안내의 시간표(안). 컴퓨터의 시계를 기준으로 재요.</p>`)}</div>`, `const run=()=>{};TimerUI.start();`, '<script src="/timer.js"></script><script src="/timer-sound.js"></script><script src="/timer-ui.js"></script>');
  }
};
