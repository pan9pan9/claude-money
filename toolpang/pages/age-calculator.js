// 나이 계산기. 셈은 site/age.js(날짜와 음력은 date.js), 화면은 site/age-ui.js. 해가 바뀌면 YEAR를 올리고 다시 build한다
const A = require('../site/age.js'), D = require('../site/date.js'), YEAR = 2027, FROM = 1930;
module.exports = {
  tool: ['/age-calculator', '나이 계산기', '태어난 해만 넣어도 만 나이, 띠, 학년까지', '계산기', 'age', '나이 계산기 만나이 계산기 만 나이 한국 나이 세는나이 연나이 년도 기준일 출생연도 년생 몇살 나이표 2027년 나이 띠 학년 음주 가능 나이 술 담배 성인 환갑 칠순 팔순 고희 개월수 생후 나이 차이 태어난 지 며칠 생일'],
  art: 'person', changed: '2026-12-29', before: '대진표', order: 3,
  check: [
    ['해만', `T.type('on','2026-12-29');for(const k of ['a-m','a-d'])T.type(k,'');T.type('a-y','2008');await T.until(()=>/만 18세[^]*만 17세[^]*19세/.test(document.getElementById('r').textContent)&&/술·담배2027년 1월 1일부터/.test(document.getElementById('r').textContent))`],
    ['설날 전 생일', `T.type('a-y','1990');T.type('a-m','1');T.type('a-d','10');await T.until(()=>/뱀띠/.test(document.getElementById('r').textContent)&&/만 36세/.test(document.getElementById('r').textContent));document.querySelectorAll('.result details').forEach(d=>d.open=true)`],
    ['새해 단추와 아기', `T.type('a-y','2026');T.type('a-m','11');T.type('a-d','30');document.querySelector('[data-on="2027-01-01"]').click();await T.until(()=>/1개월/.test(document.querySelector('.result-value').textContent))`],
    ['나이 차이', `document.querySelector('.panel details').open=true;T.type('b-y','1958');T.type('b-m','2');T.type('b-d','28');await T.until(()=>/68년 9개월 2일 차이/.test(document.getElementById('gap').textContent))`],
    ['음력 윤달', `T.type('on','2026-12-29');T.type('a-y','2025');T.type('a-m','6');T.type('a-d','1');T.click('moon');T.click('leap');await T.until(()=>/2025년 7월 25일생/.test(document.getElementById('r').textContent))`],
    ['100세와 나이표', `T.type('a-y','1926');T.type('a-m','2');T.type('a-d','30');if(!/28일까지|29일까지|만/.test(document.getElementById('r').textContent))throw Error('없는 날');T.type('a-m','');T.type('a-d','');document.querySelector('[data-ten="2010"]').click();if([...document.querySelectorAll('#age-table tbody tr')].filter(e=>!e.hidden).length!==10)throw Error('나이표');await T.until(()=>/만 100세[^]*만 99세/.test(document.getElementById('r').textContent))`],
    ['틀린 값', `T.click('moon');T.type('a-y','1990');T.type('a-m','2');T.type('a-d','30');await T.until(()=>/2월은 28일까지/.test(document.getElementById('r').textContent))`]
  ],
  build({ page, field, check, fold, icon, opts }) {
    const born = (k, v = ['', '', '']) => `<div class="age-born">${[['y', '년', 4, '태어난 해'], ['m', '월', 2, '태어난 달'], ['d', '일', 2, '태어난 날']].map(([p, u, n, label], i) => `<span class="unit"><input class="ds-input ds-input--large" id="${k}-${p}" type="text" inputmode="numeric" autocomplete="off" maxlength="${n}" aria-label="${k === 'b' ? '상대가 ' : ''}${label}" value="${v[i]}"><span>${u}</span></span>`).join('')}</div>`;
    const list = A.table(YEAR, FROM, YEAR), tens = [...new Set(list.map(r => Math.floor(r.y / 10) * 10))], one = n => list.find(r => r.old === n)?.y ?? YEAR + 1 - n;
    const table = list.map(r => `<tr data-y="${r.y}"${r.y >= 1990 && r.y < 2000 ? '' : ' hidden'}><td><button type="button" data-born="${r.y}" aria-label="${r.y}년생 나이 보기">${r.y}</button></td><td>${r.before < 0 ? '-' : r.before + '세'}</td><td>${r.after}세</td><td>${r.old}세</td><td>${r.animal}띠</td><td>${r.note}</td></tr>`).join('');
    const life = [['초등학교 입학', YEAR - 7, '3월'], ['중학교 입학', YEAR - 13, '3월'], ['고등학교 입학', YEAR - 16, '3월'], ['고등학교 3학년', YEAR - 18, '3월부터'], ['운전면허(보통), 투표', YEAR - 18, '생일부터'], ['술·담배 구입', YEAR - 19, '1월 1일부터'], ['성년', YEAR - 19, '생일부터'], ['환갑', YEAR - 60, ''], ['기초연금 신청 나이', YEAR - 65, '생일부터'], ['칠순', YEAR - 69, ''], ['팔순', YEAR - 79, ''], ['구순', YEAR - 89, '']].map(([t, y, w]) => `<tr><td>${t}</td><td>${y}년생</td><td>${w}</td></tr>`).join('');
    const seol = D.solar(YEAR, 1, 1);
    page('age-calculator.html', `나이 계산기 - 만나이, 한국 나이, 띠, 학년과 ${YEAR}년 나이표`, `태어난 해만 넣어도 만 나이와 세는나이가 바로 나와요. 생일까지 넣으면 태어난 지 며칠인지, 다음 생일, 띠, 학년, 술·담배를 살 수 있는 날, 환갑과 칠순까지 알려 줘요. 기준일을 바꿀 수 있고 ${YEAR}년 나이표도 있어요.`, `<form class="calc age-tool"><div class="panel stack">
<div class="ds-field"><p class="ds-field-label age-label">언제 태어났나요?</p>${born('a', [1990, 5, 20])}<p class="hint">월과 일은 비워도 돼요.</p><p class="hint" id="half"></p><div id="moon-box">${check('moon', '음력 생일이에요')}</div><div id="leap-box" hidden>${check('leap', '윤달이에요')}</div></div>
${field('on', '언제 기준으로 볼까요?', `<input class="ds-input ds-input--large" id="on" type="date" min="${A.Y0}-01-01" max="2150-12-31" value="2026-12-29">`, `<div class="chips"><button type="button" class="ds-button ds-button--small ds-button--secondary" data-on="">오늘</button><button type="button" class="ds-button ds-button--small ds-button--secondary" data-on="${YEAR}-01-01">${YEAR}년 1월 1일</button></div>`)}
${opts('두 사람 나이 차이', `<div class="ds-field"><p class="ds-field-label age-label">상대가 태어난 날</p>${born('b')}</div><p class="age-gap" id="gap" role="status"></p>`)}
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result" aria-label="나이"><div id="r" aria-live="polite"></div></section></form>
<div class="prose is-num age-prose"><h2>${YEAR}년 나이표</h2><div class="seg is-wrap age-tens" role="group" aria-label="태어난 연대">${tens.map(t => `<button type="button" data-ten="${t}" aria-pressed="${t === 1990}">${t}년대</button>`).join('')}</div><table id="age-table" data-table="${YEAR}"><thead><tr><th scope="col">태어난 해</th><th scope="col">만 나이<br>생일 전</th><th scope="col">만 나이<br>생일 뒤</th><th scope="col">세는나이</th><th scope="col">띠</th><th scope="col">${YEAR}년에는</th></tr></thead><tbody>${table}</tbody></table><p class="hint">태어난 해를 누르면 위에서 자세히 볼 수 있어요. 띠는 설날이 지나 태어난 사람 기준이에요.</p>
<h2>${YEAR}년에는 몇 년생이 무엇을 하나요</h2><table><thead><tr><th scope="col">${YEAR}년에</th><th scope="col">태어난 해</th><th scope="col">언제부터</th></tr></thead><tbody>${life}</tbody></table></div>
<div class="prose">${fold(`<h2>만 나이는 어떻게 계산하나요?</h2><p>기준이 되는 해에서 태어난 해를 빼고, 생일이 아직 안 지났으면 1을 더 빼요. 1990년 5월 20일생은 ${YEAR}년 5월 19일까지 만 36세, 20일부터 만 37세예요. 한 살이 안 된 아기는 개월 수로 말해요.</p>
<h2>한국 나이(세는나이)와 연 나이는 무엇이 다른가요?</h2><p>세는나이는 태어나자마자 1살이고 1월 1일마다 한 살씩 늘어요. 1990년생은 ${YEAR}년에 38세예요. 연 나이는 해끼리만 빼서 37세예요. 만 나이는 생일에 따라 36세나 37세고요. 법과 행정에서 따로 정하지 않았으면 만 나이를 써요.</p>
<h2>${YEAR}년에 술과 담배를 살 수 있는 사람은 몇 년생인가요?</h2><p>${YEAR - 19}년생까지예요. 만 19세가 되는 해의 1월 1일부터라서, ${YEAR - 19}년생은 생일이 안 지났어도 ${YEAR}년 1월 1일부터 살 수 있어요. ${YEAR - 18}년생은 ${YEAR + 1}년 1월 1일부터예요.</p>
<h2>${YEAR}년 환갑, 칠순, 팔순은 몇 년생인가요?</h2><p>환갑은 태어난 지 60돌이 되는 해라 ${YEAR - 60}년생이에요. 칠순은 일흔 살, 팔순은 여든 살이라는 뜻이고 보통 세는나이로 챙겨서 ${YEAR - 69}년생과 ${YEAR - 79}년생이에요. 만 나이로 챙기는 집은 한 해 뒤예요.</p>
<h2>띠는 언제 바뀌나요?</h2><p>이 계산기는 음력 새해인 설날에 바뀐다고 봐요. ${YEAR}년 설날은 ${A.md(seol)}이라, 1월 1일부터 ${A.md(seol - 1)}까지 태어난 아기는 ${D.animal(YEAR - 1)}띠, 그 뒤는 ${D.animal(YEAR)}띠예요. 사주에서는 입춘을 기준으로 보기도 해요.</p>
<h2>초등학교는 몇 년생이 들어가나요?</h2><p>만 6세가 된 해의 다음 해 3월에 들어가요. ${YEAR}년 3월에는 ${YEAR - 7}년 1월 1일부터 12월 31일까지 태어난 아이가 입학해요. 1년 일찍 들어가거나 늦춘 아이는 학년이 달라요.</p>
<h2>2월 29일생은 언제 한 살을 더 먹나요?</h2><p>2월 29일이 없는 해에는 2월 28일이 끝나야 한 해가 차서 3월 1일부터예요.</p>
<h2>국민연금은 몇 살부터 받나요?</h2><p>10년 넘게 냈으면 태어난 해에 따라 1961~1964년생은 만 63세, 1965~1968년생은 만 64세, 1969년생부터는 만 65세에 받기 시작해요. 일찍 받거나 늦추는 방법은 빼고 셈했어요.</p>
<h2>넣은 생일이 저장되나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 셈하고, 창을 닫으면 사라져요.</p>
<p class="note">나이 세는 법은 <a href="https://www.law.go.kr/법령/민법">민법 제4조·제158조·제160조</a>, 술·담배는 <a href="https://www.law.go.kr/법령/청소년보호법">청소년 보호법 제2조</a>, 입학은 <a href="https://www.law.go.kr/법령/초ㆍ중등교육법">초·중등교육법 제13조</a>, 연금은 <a href="https://www.law.go.kr/법령/국민연금법">국민연금법 제61조와 부칙</a>, 투표·운전면허·주민등록증·병역·기초연금은 <a href="https://www.law.go.kr">국가법령정보센터</a>의 각 법, 환갑과 칠순의 뜻은 <a href="https://stdict.korean.go.kr">표준국어대사전</a>으로 2026년 12월 29일에 확인했어요. 음력은 1912년부터 2050년까지 있어요.</p>`)}</div>`,
    `const run=AgeUI.app({row,rows,bad});`, '<script src="/date.js"></script><script src="/age.js"></script><script src="/age-ui.js"></script>');
  }
};
