// PDF를 고칠 수 있는 한글 파일(hwp, hwpx)로. 읽는 일은 pdf-to-word.js, 쓰는 일은 pdf-hwpx.js
module.exports = {
  tool: ['/pdf-to-hwp', 'PDF 한글 변환', '표와 문단을 살려 hwp로', 'PDF·한글파일', 'pdfhwp', 'pdf hwp hwpx 한글파일 한컴 아래아 한글로 바꾸기 문서 변환기 편집 수정 공문 피디에프'],
  art: 'book_open', changed: '2026-12-28', order: 1,
  check: [['한글 형식 바꾸기', "document.querySelector('.opts').open=true;document.getElementById('type').value='hwpx';document.getElementById('type').dispatchEvent(new Event('change',{bubbles:true}))"]],
  build({ page, dropzone, fold, opts, select, act, done }) {
    page('pdf-to-hwp.html', 'PDF 한글 변환 무료 - 표와 문단을 살려 hwp·hwpx로', 'PDF를 한컴오피스에서 고칠 수 있는 한글파일(hwp, hwpx)로 무료로 바꿔요. 표는 진짜 표로, 문단은 줄마다 끊기지 않게 넣어요. 여러 파일을 한 번에 바꾸고, 파일을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('PDF를', '.pdf,application/pdf', true, 'pdfhwp')}<ul class="files" id="list"></ul><div id="errs"></div></div>
<section class="panel result stack is-sticky" aria-label="한글 변환"><p class="panel-title" id="hint">PDF를 넣으면 바로 바꿔요</p><p id="status" role="status"></p>${done('바꾼 파일')}${opts('파일 형식 바꾸기', select('type', '파일 형식', '<option value="hwp">hwp (잘 모르겠으면 이것)</option><option value="hwpx">hwpx (새 형식)</option>'))}</section></form>
<template id="row"><li class="file"><span class="file-pic"></span><span class="file-body"><strong></strong><span class="file-info"></span></span><span class="file-acts">${act('get', '저장', 'save')}${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(`<h2>표와 그림도 그대로 들어가나요?</h2><p>줄이 그어진 표는 칸을 고칠 수 있는 표로, 사진과 그래프는 그림으로 들어가요. 문단, 두 단, 머리글, 쪽 번호도 옮겨요. 모양이 복잡한 PDF는 줄이나 간격이 조금 달라질 수 있으니 저장한 뒤 원본과 비교해 보세요.</p>
<h2>hwp와 hwpx 가운데 무엇으로 저장하나요?</h2><p>잘 모르겠으면 hwp로 저장하세요. 오래된 한글 프로그램에서도 열려요. 제출할 곳에서 hwpx를 달라고 했으면 ‘파일 형식 바꾸기’에서 hwpx를 고르세요.</p>
<h2>한컴오피스가 있어야 하나요?</h2><p>바꿀 때는 없어도 돼요. 바꾼 파일은 <a href="/hwp-edit">한글파일 편집</a>에서 바로 열어 고칠 수도 있어요.</p>
<h2>스캔한 PDF도 되나요?</h2><p>아니요. 종이를 스캔했거나 사진으로 만든 PDF에는 글자 정보가 없어서 바꿀 수 없어요. PDF에서 글자를 마우스로 끌어 골라지면 바꿀 수 있는 파일이에요. 여러 쪽 가운데 몇 쪽만 스캔이면 그 쪽은 그림으로 넣어요.</p>
<h2>글꼴이 왜 달라졌나요?</h2><p>고딕은 함초롬돋움, 명조는 함초롬바탕으로 바꿔 넣어요. 둘 다 한컴오피스에 들어 있는 글꼴이에요. 글자 크기, 굵기, 색은 원본을 따라요.</p>
<h2>띄어쓰기가 틀릴 수도 있나요?</h2><p>네. PDF에는 줄 끝에서 띄어 썼는지가 남지 않아요. 앞뒤 글자를 보고 맞춰 이어 붙이기 때문에 가끔 틀릴 수 있어요. 중요한 서류는 한 번 읽어 보세요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요. 처음 한 번은 한글 파일을 만드는 기능(약 30MB)을 받느라 조금 걸려요.</p>
<h2>비밀번호가 걸린 PDF는요?</h2><p>비밀번호를 알면 <a href="/pdf-password">PDF 비밀번호 해제·설정</a>에서 풀고 넣으세요. 복사를 막아 둔 PDF는 바꾸지 않아요.</p>
<h2>한글파일을 PDF로 바꾸려면요?</h2><p><a href="/hwp-to-pdf">한글파일 PDF 변환</a>을 쓰세요. 워드 파일이 필요하면 <a href="/pdf-to-word">PDF 워드 변환</a>이 있어요.</p>`)}
<p class="note">PDF를 읽는 데 오픈소스 pdf.js(Apache-2.0), 한글 파일을 쓰는 데 rhwp(MIT)를 써요. 한글, HWP, HWPX는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>`, `const run=()=>{};Papers.hangulFrom();`, '<script src="/papers.js"></script><script src="/pdf-gap.js"></script><script src="/pdf-word.js"></script><script src="/pdf-docx.js"></script><script src="/pdf-hwpx.js"></script><script src="/pdf-to-word.js"></script>');
  },
};
