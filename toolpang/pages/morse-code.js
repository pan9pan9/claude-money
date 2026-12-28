// 모스부호 번역기. 셈은 site/morse.js, 화면은 site/morse-ui.js. 표는 「무선국의 운용 등에 관한 규정」(중앙전파관리소고시 제2025-1호, 2025-08-12) 별표 1
const M = require('../site/morse.js');
const sig = c => `<span class="mo-sig">${[...c].map(s => s === '-' ? '<i class="is-long">-</i>' : '<i>.</i>').join('')}</span>`;
module.exports = {
  tool: ['/morse-code', '모스부호 번역기', '한글·영어를 부호로, 부호를 글로', '달력·글·QR', 'morse', '모스부호 변환기 해석기 해석 번역 모스 부호 모르스 부호 한글 영어 숫자 알파벳 sos 표 연습 연습기 소리 듣기 뜻 신호 불빛 morse code translator'],
  art: 'lightbulb_filament', changed: '2026-12-29', app: true, near: ['/special-characters', '/typing', '/character-count', '/text-compare', '/metronome'],
  check: [
    ['부호를 글로', `T.type('txt','${M.encode('학교 앞에서 만나자 SOS').code}');await T.until(()=>document.getElementById('out').textContent.includes('학교'));document.querySelector('.opts').open=true`],
    ['긴 글과 없는 글자', `T.type('txt','오늘 저녁 7시에 漢字 카페 앞에서 만나자! 늦으면 먼저 들어가 있을게. '.repeat(6))`],
    ['눌러서 치기', `document.querySelector('[data-seg=mode] [data-v=key]').click();await T.until(()=>T.see('pad'))`],
    ['연습', `document.querySelector('[data-seg=mode] [data-v=drill]').click();await T.until(()=>T.see('goal'))`],
    ['번쩍임', `document.querySelector('[data-seg=mode] [data-v=text]').click();document.getElementById('flash').hidden=false;document.getElementById('flash-ch').textContent='학'`]
  ],
  build(k) {
    const btn = (id, label, i, kind = 'secondary', size = 'large') => `<button type="button" class="ds-button ds-button--${size} ds-button--${kind}" id="${id}">${i ? k.icon(i, 'small') : ''}<span data-t>${label}</span></button>`;
    const options = (list, on) => list.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join('');
    const seg = (id, label, list, on) => `<select id="${id}" hidden>${options(list, on)}</select><div class="seg" role="group" aria-label="${label}" data-seg="${id}" style="--n:${list.length}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
    const range = (id, label, min, max, step, value) => `<div class="ds-field"><div class="ds-field-label-row mo-row"><label class="ds-field-label" for="${id}">${label}</label><output id="${id}-o" for="${id}"></output></div><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
    const board = (title, set, cls = '') => `<section class="mo-set${cls}"><h3>${title}</h3><div class="mo-grid">${Object.entries(set).map(([c, code]) => `<button type="button" class="mo-key" data-c="${c === '"' ? '&quot;' : c}"><b>${c === '"' ? '&quot;' : c}</b>${sig(code)}</button>`).join('')}</div></section>`;
    const code = c => `<code class="mo-code">${c.split(' ').map(t => `<span class="mo-one">${t}</span>`).join(' ')}</code>`, say = s => `<b>${s}</b>는 ${code(M.encode(s).code)}`;
    k.page('morse-code.html', '모스부호 번역기 - 한글·영어·숫자 변환기와 해석기, 부호표', '글을 쓰면 바로 모스부호로, 모스부호를 붙여 넣으면 바로 한글이나 영어로 바꿔요. 소리로 듣고, 소리 파일로 저장하고, 눌러서 직접 쳐 볼 수 있어요. 공식 고시로 확인한 한글·영어·숫자 모스부호 표도 있어요.', `<form class="calc mo" id="mo"><div class="panel stack">${seg('mode', '쓰는 방법', [['text', '글로 쓰기'], ['key', '눌러서 치기'], ['drill', '연습하기']], 'text')}
<div id="write">${k.field('txt', '글이나 모스부호를 쓰세요', '<textarea class="ds-input mo-txt" id="txt" rows="5" maxlength="5000" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="예: 사랑해, SOS, ... --- ...">SOS</textarea>', `<div class="chips">${['안녕하세요', '사랑해', 'LOVE', '.... ..'].map(t => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-try="${t}">${t}</button>`).join('')}<button type="button" class="ds-button ds-button--small ds-button--ghost" id="wipe">지우기</button></div>`)}</div>
<div id="tap" hidden><button type="button" class="mo-pad" id="pad"><strong>짧게 누르면 점, 길게 누르면 줄</strong><span class="by-mouse">여기를 누르거나 스페이스를 누르세요</span><span class="mo-live" id="live" aria-hidden="true"></span></button>
<div class="mo-acts" id="tap-acts">${btn('back', '한 글자 지우기', 'undo', 'secondary', 'medium')}${btn('space', '띄어쓰기', '', 'secondary', 'medium')}${btn('clear', '모두 지우기', '', 'ghost', 'medium')}</div>
<div class="mo-hand"><span class="ds-field-label">손 빠르기</span>${seg('hand', '손 빠르기', [['180', '천천히'], ['120', '보통'], ['75', '빠르게']], '180')}</div>
<div class="mo-drill" id="drill-set" hidden><div class="mo-hand"><span class="ds-field-label">연습할 글자</span>${seg('kind', '연습할 글자', [['ko', '한글'], ['en', '영어'], ['num', '숫자']], 'ko')}</div>${k.check('blind', '부호 가리고 외워서 치기')}</div></div></div>
<section class="panel result" aria-label="결과"><div id="read"><div class="mo-head"><p class="result-label" id="what"></p><div id="lang-box" hidden>${seg('lang', '어느 말로 읽을지', [['auto', '저절로'], ['ko', '한글'], ['en', '영어']], 'auto')}</div></div>
<p class="mo-out" id="out" aria-live="polite"></p><p class="hint" id="tip"></p>
<div class="mo-acts">${btn('copy', '복사', 'copy', 'primary')}${btn('play', '소리로 듣기', 'sound')}</div>
<ol class="mo-cells" id="cells"></ol><p class="hint" id="more"></p>
${k.opts('소리 파일, 화면 번쩍임, 빠르기', `<div class="mo-acts">${btn('wav', '소리 파일 저장', 'save', 'secondary', 'medium')}${btn('light', '화면 번쩍임으로 보기', 'bulb', 'secondary', 'medium')}</div><p class="hint" id="note" role="status"></p>${range('wpm', '빠르기', 5, 30, 1, 12)}${range('hz', '소리 높이', 300, 1000, 50, 600)}`)}</div>
<div id="goal" hidden><div class="mo-head"><p class="result-label">이 글자를 쳐 보세요</p><p class="mo-score" id="score"></p></div><p class="mo-big" id="big"></p><p class="mo-hint" id="hint"></p><p class="mo-say" id="said" role="status"></p>
<div class="mo-acts mo-mid">${btn('hear', '소리로 듣기', 'sound', 'secondary', 'medium')}${btn('pass', '다른 글자', 'turn', 'ghost', 'medium')}</div></div></section></form>
<section class="mo-table" id="table" aria-labelledby="t-table"><h2 id="t-table">모스부호 표</h2><p class="hint">글자를 누르면 소리가 나요.</p><div class="mo-sets">${board('한글 자음', M.CONS)}${board('한글 모음', M.VOWS)}${board('영어', M.ALPHA)}${board('숫자', M.DIGIT)}${board('문장부호', M.SIGN)}</div></section>
<div class="mo-flash" id="flash" role="dialog" aria-modal="true" aria-label="화면 번쩍임" hidden><div class="mo-flash-bar"><b id="flash-ch"></b><span>1초에 세 번을 넘지 않게 천천히 번쩍여요</span>${btn('flash-x', '멈춤', '', 'primary')}</div></div>
<div class="prose">${k.fold(`<h2>SOS는 모스부호로 어떻게 쓰나요?</h2><p>${say('SOS')}예요. 짧게 세 번, 길게 세 번, 짧게 세 번이에요. 진짜 구조 신호로 보낼 때는 글자 사이를 띄우지 않고 이어서 보내요. 위에서 '소리로 듣기'를 누르면 들을 수 있어요.</p>
<h2>한글은 어떻게 모스부호로 바꾸나요?</h2><p>글자를 자음과 모음으로 풀어 차례대로 보내요. '사랑'은 ㅅ ㅏ ㄹ ㅏ ㅇ, 그래서 ${code(M.encode('사랑').code)}예요. 표에 없는 글자는 나누어 보내요. ㄲ은 ㄱ을 두 번, ㅘ는 ㅗ와 ㅏ, ㅄ은 ㅂ과 ㅅ이에요.</p>
<h2>'학교'가 '하꾜'로 읽힐 수도 있나요?</h2><p>네. 둘 다 ㅎㅏㄱㄱㅛ라서 부호가 똑같아요. 흔한 말에 맞춰 읽지만 틀릴 수 있어요. 밑줄 친 글자를 누르면 다르게 읽은 글자로 바뀌어요.</p>
<h2>한글인지 영어인지 어떻게 아나요?</h2><p>같은 부호를 함께 써서 부호만으로는 알 수 없어요. ${code('.-.. .')}은 한글로 '가', 영어로 'LE'예요. 자음과 모음이 글자로 잘 모이면 한글로, 아니면 영어로 읽어요. 다르게 나왔으면 결과 위에서 '한글'이나 '영어'를 고르세요.</p>
<h2>부호 사이는 얼마나 띄우나요?</h2><p>줄은 점 세 개 길이예요. 한 글자 안의 점과 줄 사이는 점 하나, 글자 사이는 점 세 개, 낱말 사이는 점 일곱 개만큼 쉬어요. 글로 쓸 때는 글자 사이에 빈칸 하나, 낱말 사이에 빗금(/)을 넣으세요.</p>
<h2>화면 번쩍임은 안전한가요?</h2><p>단추를 눌렀을 때만 번쩍이고, 1초에 세 번을 넘지 않게 느리게 보내요. 그래도 빛에 예민하거나 발작을 겪은 적이 있으면 쓰지 말고 소리로 들으세요.</p>
<h2>부호표는 어디에서 가져왔나요?</h2><p>한글, 영어, 숫자, 문장부호는 「무선국의 운용 등에 관한 규정」(중앙전파관리소고시 제2025-1호) 별표 1이에요. @는 국제전기통신연합 권고(ITU-R M.1677-1)를 따랐어요. 느낌표(!)는 두 곳에 모두 없어서 흔히 쓰는 부호를 넣었어요.</p>`)}</div>`, `const run=()=>{};MorseUI.start();`, '<script src="/morse.js"></script><script src="/morse-ui.js"></script>');
  }
};
