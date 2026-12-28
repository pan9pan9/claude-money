// 텍스트 비교. 셈은 site/textdiff.js, 파일에서 글 꺼내기는 site/textdiff-file.js, 화면은 site/textdiff-ui.js
module.exports = {
  tool: ['/text-compare', '텍스트 비교', '두 글에서 달라진 곳을 색으로', '달력·글·QR', 'compare', '텍스트 비교 사이트 글 비교 문서 비교 프로그램 비교기 두 글 차이 찾기 틀린 곳 다른 부분 달라진 곳 바뀐 글자 계약서 수정본 원본 워드 한글파일 hwp pdf csv 코드 diff 디프 text compare'],
  art: 'list_bar', changed: '2026-12-29', app: true, near: ['/character-count', '/document-converter', '/pdf-to-word', '/special-characters', '/hwp-edit'],
  check: [
    ['보기 글', `T.click('demo');await T.until(()=>document.querySelectorAll('.tc-row').length>5);document.querySelector('.opts').open=true;T.click('down');T.click('down')`],
    ['위아래로 보기', `document.querySelector('[data-seg=view-kind] [data-v=stack]').click();document.querySelector('[data-seg=show] [data-v=all]').click()`],
    ['긴 줄과 띄어쓰기만 다른 글', `T.type('a','https://tool.pangpang.me/text-compare?아주긴주소'+'가나다라마바사'.repeat(30)+'\\n할 수 있다');T.type('b','https://tool.pangpang.me/text-compare?아주긴주소'+'가나다라마바사'.repeat(30)+'\\n할수 있다');await T.until(()=>T.see('hint'))`],
    ['1만 줄', `const l=Array.from({length:10000},(_,i)=>i+'번째 줄이에요. 오늘 할 일과 내일 할 일');T.type('a',l.join('\\n'));T.type('b',l.map((s,i)=>i%500?s:s+' 고침').join('\\n'));await T.until(()=>document.getElementById('sum').textContent.includes('20곳'),15000)`],
    ['같은 글', `T.type('b',document.getElementById('a').value);await T.until(()=>document.getElementById('sum').textContent.includes('같아요'),15000);T.type('a','가');T.type('b','가')`]
  ],
  build(k) {
    const btn = (id, label, i, kind = 'secondary', size = 'medium') => `<button type="button" class="ds-button ds-button--${size} ds-button--${kind}" id="${id}">${i ? k.icon(i, 'small') : ''}<span data-t>${label}</span></button>`;
    const seg = (id, label, list) => `<select id="${id}" hidden>${list.map(([v, t], i) => `<option value="${v}"${i ? '' : ' selected'}>${t}</option>`).join('')}</select><div class="seg tc-seg is-${id}" role="group" aria-label="${label}" data-seg="${id}" style="--n:${list.length}">${list.map(([v, t], i) => `<button type="button" data-v="${v}" aria-pressed="${!i}">${t}</button>`).join('')}</div>`;
    const side = (id, name, hold) => `<div class="tc-side" data-side="${id}"><div class="tc-top"><label class="ds-field-label" for="${id}" id="${id}-name">${name}</label><label class="ds-button ds-button--small ds-button--secondary tc-file">${k.icon('folder', 'small')}파일 넣기<input type="file" id="${id}-file" accept=".txt,.csv,.tsv,.md,.json,.srt,.log,.xml,.html,.css,.js,.py,.java,.sql,.docx,.hwp,.hwpx,.pdf,text/*" multiple aria-label="${name} 파일 넣기"></label></div><textarea class="ds-input tc-text" id="${id}" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" placeholder="${hold}"></textarea><p class="hint" id="${id}-say" role="status"></p></div>`;
    k.page('text-compare.html', '텍스트 비교 사이트 - 두 글의 다른 곳을 색으로 찾기, 무료', '두 글을 붙여 넣으면 달라진 곳이 글자 단위로 바로 보여요. 조사 하나, 띄어쓰기 하나까지 찾아요. 텍스트, 워드, 한글파일, PDF도 넣을 수 있고, 글은 서버로 보내지 않아요. 설치와 가입 없이 무료예요.', `<form class="tc" id="tc"><div class="tc-in">${side('a', '처음 글', '고치기 전의 글을 붙여 넣으세요')}${side('b', '고친 글', '고친 뒤의 글을 붙여 넣으세요')}</div>
<div class="tc-set"><div class="tc-acts">${btn('demo', '보기 글 넣기', '')}${btn('swap', '서로 바꾸기', 'flip')}${btn('wipe', '모두 지우기', '', 'ghost')}</div>
${k.opts('무시할 것 고르기', `<div class="tc-checks">${k.check('space', '띄어쓰기')}${k.check('letter', '대소문자')}${k.check('blank', '빈 줄')}${k.check('flow', '줄바꿈 (문장마다 비교)')}</div>`)}</div>
<section class="tc-out" id="result" aria-label="비교한 결과" hidden><div class="tc-head"><div><h2 id="sum" aria-live="polite"></h2><p id="count"></p></div><div class="tc-acts">${btn('copy', '다른 곳 복사', 'copy')}${btn('save', '결과 저장', 'save')}${btn('print', '인쇄·PDF', 'page')}</div></div>
<p class="tc-hint" id="hint" hidden><span id="hint-t"></span>${btn('ignore', '무시하고 비교', '', 'secondary', 'small')}</p>
<div class="tc-bar" id="bar">${btn('up', '이전', 'up')}${btn('down', '다음 다른 곳', 'down', 'primary')}<output id="at"></output>${seg('show', '보여 줄 줄', [['near', '다른 곳만'], ['all', '모두 보기']])}${seg('view-kind', '놓는 방법', [['side', '나란히'], ['stack', '위아래']])}</div>
<div class="tc-key" id="key" aria-hidden="true"><span><del>빠진 글자</del> 처음 글에만</span><span><ins>더해진 글자</ins> 고친 글에만</span></div>
<div class="tc-view" id="view"></div></section></form>
<div class="prose">${k.fold(`<h2>조사만 바뀐 것도 찾나요?</h2><p>네. '학교에 갔다'와 '학교로 갔다'를 넣으면 '에'와 '로'만 색이 칠해져요. 숫자는 한 자리만 달라도 숫자 전체를 보여 줘요. 1,200원과 1,300원처럼요.</p>
<h2>워드나 한글파일도 비교할 수 있나요?</h2><p>네. 칸마다 '파일 넣기'로 txt, csv, docx, hwp, hwpx, PDF를 넣으세요. 두 파일을 한꺼번에 골라도 돼요. 글만 꺼내서 비교하므로 글씨 모양과 그림은 보지 않아요. 워드가 저절로 붙인 번호(1., 2.)도 글에 들어오지 않아요. 스캔한 PDF는 글자가 없어서 안 돼요.</p>
<h2>줄바꿈이 달라서 전부 다르다고 나와요. 어떻게 하나요?</h2><p>'무시할 것 고르기'에서 '줄바꿈'을 켜세요. 줄이 아니라 문장마다 맞춰서 비교해요. PDF에서 복사한 글처럼 줄이 아무 데서나 끊긴 글에 좋아요.</p>
<h2>글이 아주 길어도 되나요?</h2><p>네. 1만 줄짜리 두 글도 비교해요. 같은 줄이 길게 이어지면 접어 두고 다른 곳 둘레만 보여 주니, '다음 다른 곳'을 눌러 차례로 보세요.</p>
<h2>비교한 결과를 보낼 수 있나요?</h2><p>'다른 곳 복사'는 메신저나 메일에 붙일 수 있게 달라진 줄만 글로 복사해요. '결과 저장'은 색이 칠해진 웹 문서(html)로 저장해서, 받은 사람이 누르면 바로 열려요. PDF가 필요하면 '인쇄·PDF'를 누르고 프린터 대신 PDF로 저장을 고르세요.</p>
<h2>넣은 글이 어디로 보내지나요?</h2><p>아니요. 비교는 지금 쓰는 기기 안에서만 하고, 글을 서버로 보내거나 남겨 두지 않아요. 창을 닫으면 사라져요.</p>`)}
<p class="note">PDF를 읽는 데 오픈소스 pdf.js(Apache-2.0), hwp 파일을 여는 데 rhwp(MIT, 처음 한 번 약 30MB)를 써요. 한글, HWP는 한글과컴퓨터, Word는 Microsoft의 등록 상표이고, 도구팡은 두 회사와 관계가 없어요.</p></div>`, `const run=()=>{};DiffUI.start();`, '<script src="/textdiff.js"></script><script src="/textdiff-file.js"></script><script src="/textdiff-ui.js"></script>');
  }
};
