// 엑셀, CSV, JSON을 서로 바꾸고 여러 표를 합친다. 셈은 site/excel-csv.js(Worker), 옛 xls는 site/excel-xls.js, 화면은 site/excel-csv-ui.js
const name = '2027년 상반기 지점별 매출과 재고 현황 최종본 (수정3).csv';
// 화면 검사가 넣어 보는 파일
const FILE = `const T1='이름,전화번호,우편번호,주문일,금액,메모\\n'+Array.from({length:40},(_,i)=>'김하늘,0101234'+(1000+i)+',0'+(4500+i)+',2026-12-28,"1,234,000","문 앞에 놓아 주세요. 벨은 누르지 말아 주세요"').join('\\n'),f=(t,n)=>new File([t],n);`;
module.exports = {
  tool: ['/excel-csv', '엑셀 CSV 변환', '한글 안 깨지게, 여러 파일 합치기까지', '파일 변환', 'excelcsv', '엑셀 csv 변환 csv 엑셀 변환 csv 한글 깨짐 utf-8 cp949 euc-kr 저장 json 엑셀 변환 엑셀 합치기 여러 엑셀 파일 합치기 시트 합치기 시트 나누기 xlsx xls tsv excel'],
  art: 'table', changed: '2026-12-29',
  check: [
    ['csv 하나', `${FILE}T.put([f(T1,${JSON.stringify(name)})]);await T.until(()=>!document.getElementById('done').hidden&&document.querySelectorAll('#view tr').length>20);if(document.getElementById('to').value!=='xlsx')throw Error('엑셀이 안 골라짐')`],
    ['합치기', `${FILE}T.put([f('이름,금액,비고\\n이바다,3000,없음','2월.csv'),f('[{"이름":"박별","금액":12.5}]','3월.json')]);await T.until(()=>document.querySelectorAll('#list li').length===3);document.querySelector('[data-seg=join] [data-v=one]').click();await T.until(()=>document.getElementById('out').textContent==='43줄')`],
    ['csv로, 고를 것', `document.querySelector('[data-seg=to] [data-v=csv]').click();document.querySelector('.opts').open=true;await T.until(()=>document.getElementById('note').textContent.includes('앞자리 0'));document.getElementById('get').click();await T.until(()=>SAVED.some(n=>n==='합친 표.csv'))`],
    ['못 여는 파일', `T.put([new File(['%PDF-1.7'],'계약서.pdf')]);await T.until(()=>document.getElementById('errs').textContent.includes('PDF는'))`]
  ],
  build({ page, dropzone, fold, opts, select, check, act, done }) {
    const box = (id, h) => `<div id="${id}">${h}</div>`;
    page('excel-csv.html', '엑셀 CSV 변환 무료 - CSV 한글 깨짐 없이 엑셀로, 여러 엑셀 합치기', '엑셀을 CSV로, CSV를 엑셀로 바꿔요. 한글이 깨지던 CSV도 글자 방식을 알아내 바르게 읽고, 앞자리 0과 긴 숫자를 그대로 남겨요. JSON도 바꾸고 여러 엑셀을 한 파일로 합쳐요. 파일을 서버에 올리지 않아요.', `<form class="calc is-wide xc" onsubmit="return false"><div class="panel stack">${dropzone('엑셀이나 CSV를', '.xlsx,.xlsm,.xls,.csv,.tsv,.txt,.json,.jsonl,text/csv,application/json', true, 'excelcsv')}<ul class="files xc-list" id="list"></ul><div id="errs"></div>
<div id="seen" hidden><p class="panel-title" id="seen-name"></p><div class="xc-view" tabindex="0" role="region" aria-label="저장할 표 미리보기"><table id="view"></table></div><p class="hint" id="seen-say"></p></div></div>
<section class="panel result stack is-sticky" aria-label="바꾸기">${select('to', '바꿀 형식', '<option value="xlsx">엑셀</option><option value="csv">CSV</option><option value="json">JSON</option>')}
<div id="join-box" class="stack" hidden>${select('join', '표가 여러 개라서', '<option value="apart">따로 저장</option><option value="sheets">시트로 모으기</option><option value="one">한 표로 합치기</option>')}${box('mark-box', check('mark', '파일 이름 칸 넣기'))}</div>
<p id="status" role="status"></p>${done('저장할 표')}${opts('글자 방식·구분 글자·숫자 모양', [
      box('enc-box', select('enc', '저장할 글자 방식', '<option value="bom">UTF-8 (잘 모르겠으면 이것)</option><option value="cp949">CP949 (옛 프로그램)</option><option value="utf8">UTF-8, BOM 없이 (개발)</option>')),
      box('sep-box', select('sep', '칸을 나누는 글자', '<option value="comma">쉼표</option><option value="tab">탭</option><option value="semi">세미콜론</option>')),
      box('raw-box', select('raw', '금액과 퍼센트', '<option value="">엑셀에 보이는 대로</option><option value="1">쉼표와 단위 빼고 숫자만</option>')),
      box('word-box', select('word', '숫자와 날짜', '<option value="">셈할 수 있게 숫자로</option><option value="1">모두 글자 그대로</option>')),
      box('from-box', select('from', '넣은 파일의 글자 방식', '<option value="">저절로 알아내기</option><option value="utf-8">UTF-8</option><option value="euc-kr">CP949</option><option value="utf-16le">UTF-16</option>')),
      box('cut-box', select('cut', '넣은 파일의 칸을 나눈 글자', '<option value="">저절로</option><option value="comma">쉼표</option><option value="tab">탭</option><option value="semi">세미콜론</option><option value="bar">막대 |</option>'))
    ].join(''))}</section></form>
<template id="row"><li class="file"><button type="button" class="xc-pick" data-do="see" aria-pressed="false"><span class="file-pic xc-ext"></span><span class="file-body"><strong></strong><span class="file-info"></span></span></button><span class="file-acts">${act('get', '저장', 'save')}${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(`<h2>CSV를 엑셀로 열면 한글이 왜 깨지나요?</h2><p>CSV에는 어떤 글자 방식(UTF-8, CP949)으로 썼는지가 적혀 있지 않아서 엑셀이 잘못 짐작할 때가 있어요. 여기에 넣으면 글자 방식을 알아내서 바르게 읽어요. 엑셀로 저장하면 다시 깨지지 않고, CSV로 저장할 때도 엑셀이 알아보는 표식(BOM)을 넣어요.</p>
<h2>전화번호 앞의 0이 사라지지 않나요?</h2><p>엑셀로 바꾸면 01012345678, 00123, 16자리가 넘는 카드·송장 번호, 1-2 같은 동·호수를 글자로 넣어서 그대로 보여요. CSV 파일에도 그대로 들어 있어요. 다만 엑셀은 CSV를 바로 열 때 01012345678의 0을 떼고 1-2를 날짜로 바꿔 보여 줘요. 이런 칸이 있으면 CSV보다 엑셀로 저장하세요.</p>
<h2>여러 엑셀 파일을 하나로 합칠 수 있나요?</h2><p>파일을 모두 넣고 ‘한 표로 합치기’를 누르세요. 첫 줄 제목이 같은 칸끼리 맞춰 이어 붙여서, 파일마다 칸 순서가 달라도 돼요. 시트를 그대로 두고 한 파일에 모으려면 ‘시트로 모으기’를 누르세요.</p>
<h2>시트가 여러 개면 어떻게 저장되나요?</h2><p>시트마다 한 줄씩 나와요. 필요 없는 시트는 ‘빼기’를 누르고, 하나만 필요하면 그 줄의 ‘저장’을 누르세요. 한꺼번에 저장하면 시트마다 CSV를 하나씩 만들어 ZIP으로 묶어요. 숨긴 시트도 나오니 남에게 보내기 전에 확인하세요.</p>
<h2>날짜와 금액은 어떤 모양으로 저장되나요?</h2><p>엑셀에 보이던 모양대로예요. 2026-12-28이 46384로, 12.5%가 0.125로 바뀌지 않아요. 다른 프로그램에 넣을 숫자만 필요하면 접힌 곳의 ‘금액과 퍼센트’에서 ‘숫자만’을 고르세요.</p>
<h2>수식과 색도 남나요?</h2><p>수식은 마지막으로 저장된 결과 값만 옮겨요. 색, 테두리, 그림, 차트, 합친 칸은 옮기지 않아요. CSV와 JSON에는 원래 값만 담을 수 있어요.</p>
<h2>JSON을 엑셀로 바꿀 수 있나요?</h2><p>네. [{"이름": "김하늘"}] 같은 목록을 넣으면 이름표가 첫 줄 제목이 돼요. 안에 들어 있는 값은 ‘주소.우편번호’처럼 점으로 이어 칸을 나눠요. 엑셀이나 CSV를 JSON으로 바꿀 때도 첫 줄 제목이 이름표가 돼요.</p>
<h2>옛날 xls 파일도 열리나요?</h2><p>엑셀 97 이후에 만든 xls와, 홈페이지에서 내려받은 표 모양 xls는 열려요. 비밀번호가 걸린 엑셀, xlsb, ods는 아직 못 열어요. 엑셀에서 xlsx로 저장한 뒤 넣어 주세요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꾸고, 쪽을 닫으면 사라져요.</p>`)}</div>`, `const run=()=>{};ExcelCsv.start();`, '<script src="/papers.js"></script><script src="/excel-csv-ui.js"></script>');
  },
};
