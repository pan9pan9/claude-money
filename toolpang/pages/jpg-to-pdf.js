// 사진 PDF 변환. 셈과 PDF 쓰기는 site/photo-pdf.js, 화면은 site/photo-pdf-ui.js, 사진 판은 pages.js
module.exports = {
  tool: ['/jpg-to-pdf', '사진 PDF 변환', '여러 장을 묶어 PDF 하나로', 'PDF·한글파일', 'photopdf', 'jpg pdf 변환 jpg pdf 합치기 사진 pdf로 묶기 이미지 pdf 변환 png heic 아이폰 사진 jpeg webp tiff bmp 스캔 영수증 서류 신분증 묶기 만들기 피디에프 그림 A4 여러 장'],
  art: 'news', changed: '2026-12-29', order: 2,
  check: [
    ['사진 넣음', `T.put([await T.photo('증명사진 원본 파일 이름이 아주 길어요.png'),await T.photo('b.png'),await T.photo('c.png'),await T.photo('d.png'),await T.photo('e.png')]);await T.until(()=>Papers.photosNow.list.length===5&&T.see('look')&&document.getElementById('at').textContent==='1 / 5쪽',30000)`],
    ['한 쪽에 네 장', `document.querySelector('.opts').open=true;document.querySelector('[data-seg=per] [data-v="4"]').click();document.querySelectorAll('.page-pick')[4].click();document.querySelector('.page-tools [data-do=turn]').click();await T.until(()=>document.getElementById('at').textContent==='2 / 2쪽')`],
    ['저장', `T.click('go');await T.until(()=>SAVED.length===1&&T.see('done')&&/2쪽/.test(document.getElementById('detail').textContent),30000);if(SAVED[0]!=='사진 5장.pdf')throw Error('이름이 다름: '+SAVED[0])`],
    ['용량 정하기', `document.querySelector('[data-seg=level] [data-v=limit]').click();T.type('mb','0.3');T.click('go');await T.until(()=>T.see('done')&&/KB/.test(document.getElementById('out').textContent),60000);if(Papers.photosNow.made[0].blob.size>3e5)throw Error('용량을 넘음')`],
    ['따로 저장', `document.querySelector('[data-seg=per] [data-v="1"]').click();document.querySelector('[data-seg=level] [data-v=keep]').click();T.click('each');T.click('go');await T.until(()=>T.see('done')&&/PDF 5개/.test(document.getElementById('detail').textContent),30000)`],
    ['못 여는 파일', `T.put([T.pdf('계약서.pdf',1),new File(['x'],'망가진 사진.jpg')]);await T.until(()=>document.querySelectorAll('#errs .ds-banner').length===2)`]
  ],
  build(k) {
    const { page, dropzone, fold, opts, select, number, field, check, saved, act, icon } = k, opt = (v, t, on) => `<option value="${v}"${on ? ' selected' : ''}>${t}</option>`;
    const tools = [['all', '모두 고르기', 'all'], ['up', '앞으로', 'left'], ['down', '뒤로', 'forward'], ['turn', '돌리기', 'turn'], ['drop', '빼기', 'close'], ['undo', '되돌리기', 'undo']].map(([d, t, i]) => act(d, t, i).replace(`<span>${t}`, d === 'all' ? `<span id="all-t">${t}` : `<span>${t}`)).join('');
    const step = (id, t, i) => `<button type="button" class="ds-button ds-button--medium ds-button--secondary" id="${id}" aria-label="${t}">${icon(i, 'small')}</button>`;
    page('jpg-to-pdf.html', '사진 PDF 변환 무료 - JPG 여러 장 PDF로 묶기, 합치기, 변환기', '사진 여러 장을 PDF 하나로 묶어요. JPG, PNG, 아이폰 HEIC를 화질 그대로 넣고, 순서와 방향을 바꾸고, 한 쪽에 2장이나 4장씩 담아요. 5MB, 10MB처럼 용량도 맞춰요. 사진을 서버에 올리지 않아요.', `<form class="calc is-wide pdfpic-app"><div class="panel stack">${dropzone('사진을', 'image/*,.heic,.heif,.avif,.tif,.tiff,.bmp', true, 'photopdf')}<div id="errs"></div><div id="tools" hidden><div class="page-tools" role="toolbar" aria-label="사진 정리">${tools}</div><div class="pdfpic-top"><p class="page-say" id="grid-say"></p><div class="pdfpic-sorts" id="sorts" hidden><button type="button" class="ds-button ds-button--small ds-button--secondary" data-sort="byName">이름순</button><button type="button" class="ds-button ds-button--small ds-button--secondary" data-sort="byDate">찍은 날짜순</button></div></div><ul class="pages" id="grid"></ul></div></div>
<section class="panel result stack is-sticky" aria-label="PDF 만들기"><div id="look" hidden><div class="pdfpic-view"><canvas id="view" role="img" aria-label="PDF 미리보기"></canvas></div><div class="pdfpic-pager" id="pager" hidden>${step('prev', '앞 쪽 보기', 'left')}<span id="at" aria-live="polite"></span>${step('next', '다음 쪽 보기', 'forward')}</div></div>
<div class="stack" id="make" hidden>${select('paper', '종이 크기', opt('a4', 'A4', true) + opt('letter', '레터') + opt('own', '사진 모양대로'))}<div><p class="panel-title" id="sum"></p><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="go" disabled>PDF로 저장</button><p id="status" role="status"></p></div>${saved().replace(/<\/div>$/, `<button type="button" class="ds-button ds-button--large ds-button--ghost wide" id="send" hidden>${icon('send', 'small')}카톡·메일로 보내기</button></div>`)}
${opts('용량·여러 장·여백', `${select('level', '화질과 용량', opt('keep', '원본 화질', true) + opt('mid', '보통') + opt('small', '작게') + opt('limit', '용량 정하기'))}<div id="want" hidden>${number('mb', '이 용량 아래로 (MB)', 'inputmode="decimal" min="0.1" max="500" step="any" value="5"', [[2, '2MB'], [5, '5MB'], [10, '10MB'], [20, '20MB']])}</div>
<div id="per-box">${select('per', '한 쪽에 사진', opt(1, '1장', true) + opt(2, '2장') + opt(4, '4장'))}</div>${select('gap', '여백', opt('none', '없음') + opt('thin', '좁게', true) + opt('wide', '넓게'))}<div id="turn-box">${select('turn', '종이 방향', opt('auto', '사진에 맞게', true) + opt('tall', '세로') + opt('wide', '가로'))}</div>
${check('each', '한 쪽마다 PDF 따로 만들기')}${field('name', '파일 이름', '<input class="ds-input ds-input--large" id="name" type="text" maxlength="80" autocomplete="off">')}`)}</div></section></form>
<div class="page-go" id="page-go" hidden><span></span><button type="button" class="ds-button ds-button--large ds-button--primary"></button></div>
<div class="prose">${fold(`<h2>화질이 떨어지나요?</h2><p>아니요. '원본 화질'이면 JPG와 PNG를 다시 저장하지 않고 그대로 넣어요. 아이폰 HEIC, WebP, TIFF처럼 PDF에 바로 넣을 수 없는 사진은 선명한 JPG로 바꿔 넣어요.</p>
<h2>제출 용량이 정해져 있으면요?</h2><p>'용량 정하기'에 5MB처럼 넣으세요. 그 아래로 들어가는 가장 선명한 화질을 찾아 만들어요. 종이에 놓인 크기에 맞춰 줄이기 때문에 글자가 덜 흐려져요.</p>
<h2>순서와 방향은 어떻게 바꾸나요?</h2><p>사진을 끌어서 옮겨요. 휴대폰에서는 잠깐 누르고 있으면 끌려요. 이름순이나 찍은 날짜순으로 한 번에 놓을 수도 있어요. 사진을 누르고 '돌리기'를 누르면 90도씩 돌아가요.</p>
<h2>신분증 앞뒤나 영수증을 한 장에 담을 수 있나요?</h2><p>네. '한 쪽에 사진'에서 2장이나 4장을 고르세요. 사진 모양을 보고 세로 종이와 가로 종이 중에 더 크게 들어가는 쪽으로 놓아요.</p>
<h2>찍은 곳 같은 정보도 PDF에 들어가나요?</h2><p>아니요. 사진에 붙은 위치, 찍은 날짜, 휴대폰 이름은 빼고 그림만 넣어요. 사진은 내 기기 밖으로 나가지 않아요.</p>
<h2>한글 파일이나 PDF와 함께 묶으려면요?</h2><p><a href="/pdf-merge">PDF 합치기</a>에 사진과 함께 넣으세요. PDF를 다시 사진으로 바꾸려면 <a href="/pdf-to-jpg">PDF JPG 변환</a>을 쓰세요.</p>`)}</div>`, `const run=()=>{};Papers.photos();`, ['papers', 'pages', 'photo-pdf', 'photo-pdf-ui'].map(f => `<script src="/${f}.js"></script>`).join(''));
  }
};
