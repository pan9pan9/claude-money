// 세계 시간·시차 계산. 셈은 site/world.js, 화면은 site/world-ui.js. 시차 표는 여기서 만들 때 셈해 넣는다
const W = require('../site/world.js');
module.exports = {
  tool: ['/world-clock', '세계 시간·시차 계산기', '도시마다 지금 몇 시인지 보고 한국 시간으로 바꾸기', '시계·소리', 'world', '세계 시간 세계시간 세계시계 세계 시계 시차 계산기 시차 계산 시간대 변환기 세계 시간 변환 표시 차이 전세계 시간 뉴욕 시간 미국 시간 la 시간 현재 영국 런던 파리 독일 베트남 호주 시드니 캐나다 밴쿠버 토론토 태국 괌 하와이 일본 시차 est pst pdt edt et pt cst utc gmt cet jst kst 한국시간 변환 서머타임 회의 시간 world clock time zone converter'],
  art: 'world', changed: '2026-12-29', before: '달력·글·QR', order: 3, app: true,
  near: ['/date-calculator', '/timer', '/calendar', '/unit-converter', '/english-address'],
  check: [
    ['PST를 한국 시간으로', "T.type('wc-q','3pm PST');await T.until(()=>/한국|서울/.test(document.getElementById('wc-ans').textContent)&&document.getElementById('wc-ans').textContent.includes('오전 8:00'))"],
    ['알림이 여럿', "T.type('wc-q','미국 7월 15일 3시');await T.until(()=>document.querySelectorAll('#wc-notes .ds-banner').length===2);T.type('wc-q','7월 15일 3pm EST');await T.until(()=>document.getElementById('wc-notes').textContent.includes('EDT'))"],
    ['서머타임이 끝나는 날', "document.querySelector('.wc .opts').open=true;T.type('wc-q','LA 2027년 11월 7일 오전 1:30');await T.until(()=>document.getElementById('wc-notes').textContent.includes('두 번'))"],
    ['도시 열둘과 고치기', "T.type('wc-q','');for(const c of ['우즈베키스탄','남아프리카공화국','부에노스아이레스','뉴델리','카트만두','상트페테르부르크']){const e=document.getElementById('wc-find');e.value=c;e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#wc-found button').click()}document.getElementById('wc-edit').click();await T.until(()=>document.querySelectorAll('#wc-list>li').length===12)"],
    ['찾는 중과 못 알아들은 말', "document.getElementById('wc-edit').click();[...document.querySelectorAll('.wc-acts button')].slice(-1).forEach(b=>b.click());localStorage.removeItem('world-clock');T.type('wc-q','안녕하세요');document.getElementById('wc-edit').click();document.querySelector('#wc-list li:last-child .wc-acts button:nth-child(3)').click();const e=document.getElementById('wc-find');e.value='ㄱ';e.value='미국';e.dispatchEvent(new Event('input',{bubbles:true}));await T.until(()=>document.querySelectorAll('#wc-found button').length>4&&document.getElementById('wc-bad').textContent)"]
  ],
  build(k) {
    const btn = (id, label, i, kind = 'secondary', attrs = '') => `<button type="button" class="ds-button ds-button--medium ds-button--${kind}" id="${id}" ${attrs}>${i ? k.icon(i, 'small') : ''}<span data-t>${label}</span></button>`;
    const sky = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const ICON = { sun: sky('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>'), moon: sky('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'), up: k.icon('up', 'small'), down: k.icon('down', 'small'), close: k.icon('close', 'small') };
    const pickOne = (id, label) => k.field(id, label, `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select" id="${id}"></select>${k.icon('down', 'small', 'ds-select-icon')}</span>`);
    // 시차 표: 1월과 7월의 한국과의 차이
    const jan = Date.UTC(2027, 0, 15), jul = Date.UTC(2027, 6, 15), kr = W.CITIES.seoul, sign = (c, t) => { const v = W.at(c, t) - W.at(kr, t); return v ? `${v > 0 ? '+' : '−'}${W.span(v)}` : '같아요'; };
    const table = ['newyork', 'chicago', 'losangeles', 'honolulu', 'toronto', 'vancouver', 'london', 'paris', 'berlin', 'istanbul', 'dubai', 'newdelhi', 'bangkok', 'hanoi', 'singapore', 'beijing', 'tokyo', 'guam', 'sydney', 'auckland'].map(i => W.CITIES[i]).map(c => `<tr><td>${c.name}</td><td>${sign(c, jan)}</td><td>${sign(c, jul)}</td></tr>`).join('');
    const codes = ['utc', 'pst', 'pdt', 'est', 'edt', 'cst', 'cdt', 'cet', 'cest', 'bst', 'aest', 'aedt'].map(i => { const p = W.place(i), t = Date.UTC(2027, 0, 15, 15) - p.off * W.MIN, l = W.local(kr, t); return `<tr><td>${p.label}</td><td>${p.name}</td><td>${l.d > 15 ? '다음 날 ' : ''}${W.clock(l.h, l.i)}</td></tr>`; }).join('');
    k.page('world-clock.html', '세계 시간 - 세계시계, 시차 계산기 (뉴욕·PST·EST·UTC 한국시간 변환)', '뉴욕, LA, 런던, 하노이가 지금 몇 시인지 한눈에 보여요. 3pm PST, 뉴욕 12월 30일 오후 3시처럼 쓰면 한국 시간으로 바로 바꿔요. 서머타임은 저절로 맞추고, 막대를 끌어 모두 깨어 있는 회의 시간을 찾아 링크로 보내세요.', `<form class="calc wc"><div class="panel stack wc-ask"><div>
${k.field('wc-q', '바꿀 시각을 그대로 써 보세요', '<input class="ds-input ds-input--large" id="wc-q" type="text" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="예: 뉴욕 오후 3시">', `<p class="hint" id="wc-bad" role="status"></p><div class="chips">${['3pm PST', '14 UTC', '런던 내일 오전 9시'].map(t => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-try="${t}">${t}</button>`).join('')}</div>`)}</div>
${k.opts('도시와 시각을 골라서 바꾸기', `${pickOne('wc-from', '어디 시각인가요?')}<div class="wc-pair">${k.field('wc-d', '날짜', '<input class="ds-input ds-input--large" id="wc-d" type="date" min="1970-01-01" max="2099-12-31">')}${k.field('wc-t', '시각', '<input class="ds-input ds-input--large" id="wc-t" type="time">')}</div>${pickOne('wc-to', '어디 시각으로 볼까요?')}`)}</div>
<section class="panel result" aria-label="도시마다의 시각"><div id="wc-ans" aria-live="polite" hidden></div><div id="wc-notes"></div>
<div class="wc-day"><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="wc-prev" aria-label="전날" title="전날">${k.icon('left', 'small')}</button><p id="wc-date"></p><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="wc-next" aria-label="다음 날" title="다음 날">${k.icon('next', 'small')}</button>${btn('wc-now', '지금', '', 'secondary', 'hidden title="지금 시각으로 돌아가기"')}</div>
<p class="hint" id="wc-hint" hidden>맨 위 도시를 기준으로 시차를 보여 줘요.</p>
<ul class="wc-list" id="wc-list"></ul>
<ul class="wc-key"><li class="is-2">일하는 시간 9~18시</li><li class="is-1">깨어 있는 시간 7~23시</li><li class="is-0">자는 시간</li></ul>
<p class="wc-week" id="wc-week"></p>
<div class="wc-add">${k.field('wc-find', '도시 더하기', '<input class="ds-input" id="wc-find" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="도시나 나라 이름">')}<ul class="wc-found" id="wc-found" hidden></ul></div>
<div class="wc-do">${btn('wc-copy', '글로 복사', 'copy')}${btn('wc-link', '링크 복사', 'send')}${btn('wc-edit', '순서·빼기', '', 'secondary', 'aria-pressed="false"')}</div>
<div class="wc-guest" id="wc-guest" hidden><p>링크로 받은 도시 목록이에요.</p>${btn('wc-mine', '내 도시로 돌아가기', '')}</div>
<div class="wc-meet" id="wc-meet"></div>
<details class="fold wc-fold"><summary><span>서머타임이 바뀌는 날</span>${k.icon('down', 'small')}</summary><dl class="wc-dst" id="wc-dst"></dl></details></section></form>
<div class="prose is-num"><h2>한국과 시차가 몇 시간인가요</h2><table><thead><tr><th scope="col">도시</th><th scope="col">1월</th><th scope="col">7월</th></tr></thead><tbody>${table}</tbody></table><p class="hint">−14시간이면 한국보다 14시간 느려요. 한국이 오후 10시일 때 그곳은 같은 날 오전 8시예요. 2027년 기준이에요.</p></div>
<div class="prose"><h2>PST, EST, UTC를 한국 시간으로</h2><table><thead><tr><th scope="col">줄임말</th><th scope="col">뜻</th><th scope="col">그곳이 오후 3:00이면 한국은</th></tr></thead><tbody>${codes}</tbody></table></div>
<div class="prose">${k.fold(`<h2>서머타임도 저절로 맞나요?</h2><p>네. 도시를 고르면 그 날짜의 시각으로 셈해요. 뉴욕 오후 3시는 1월에는 한국의 다음 날 오전 5시이고, 7월에는 오전 4시예요. '서머타임이 바뀌는 날'을 열면 다음에 언제 바뀌는지 나와요.</p>
<h2>EST와 ET는 어떻게 다른가요?</h2><p>EST는 겨울에 쓰는 표준시이고 EDT는 여름에 쓰는 서머타임이에요. ET는 둘을 함께 부르는 말이라 날짜에 맞춰 바뀌어요. 7월 약속에 'EST'라고 적혀 있으면 실제로는 EDT일 때가 많아요. 그런 날짜를 넣으면 알려 드리고, 단추를 누르면 뉴욕 시각으로 바꿔요.</p>
<h2>밴쿠버 시차가 왜 17시간이 아니라 16시간인가요?</h2><p>캐나다의 밴쿠버(브리티시컬럼비아), 캘거리(앨버타), 위니펙(매니토바)은 2026년부터 서머타임 시각을 1년 내내 써요. 그래서 밴쿠버는 겨울에도 한국보다 16시간 느려요. 업데이트하지 않은 휴대폰과 시계는 17시간으로 나올 수 있어요. 여기서는 새 규칙으로 셈해요.</p>
<h2>모두 모일 수 있는 시간은 어떻게 찾나요?</h2><p>도시를 넣고 막대를 옆으로 끄세요. 모든 도시의 시각이 함께 움직여요. 진한 곳이 겹치면 모두 일하는 시간이에요. '글로 복사'는 도시마다의 날짜와 시각을 메신저에 붙일 글로 만들고, 링크를 열면 같은 도시와 시각이 그대로 보여요.</p>
<h2>시계가 정확한가요?</h2><p>쓰고 있는 기기의 시계로 보여 드려요. 기기 시계가 3분 빠르면 여기 시각도 3분 빨라요. 휴대폰이나 컴퓨터 설정에서 '시간 자동 설정'을 켜 두면 맞아요.</p>
<h2>고른 도시가 남아 있나요?</h2><p>네. 고른 도시와 순서는 이 브라우저에만 남고 서버로 보내지 않아요. 주소 뒤에 <b>#뉴욕 오후 3시</b>나 <b>#14 UTC</b>를 붙여 즐겨찾기 하면 바꾼 채로 열려요.</p>
<p class="note">시간대 규칙은 브라우저에 든 <a href="https://www.iana.org/time-zones">IANA 시간대 자료</a>를 쓰고, 2026년에 바뀐 곳은 2026f판(2026년 10월)으로 맞췄어요. 캐나다: <a href="https://www2.gov.bc.ca/gov/content/governments/celebrating-british-columbia/daylight-saving-time">브리티시컬럼비아</a>, <a href="https://www.alberta.ca/albertas-new-time-system-abt">앨버타</a>, <a href="https://www.gov.mb.ca/timechange/">매니토바</a> 정부 안내. 나라가 규칙을 갑자기 바꾸면 늦게 반영될 수 있어요.</p>`)}</div>`, `const run=()=>{};window.WC=WorldUI.start(${JSON.stringify(ICON)});`, '<script src="/draw.js"></script><script src="/world.js"></script><script src="/world-ui.js"></script>');
  }
};
