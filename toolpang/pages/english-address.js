// 영문주소 변환. 알아듣기 site/address.js, 화면 site/address-ui.js, 자료 site/juso(scripts/make-address.js가 만든다)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), A = require('../site/address.js');
const area = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../site/juso/area.gz')))), month = `${area.month.slice(0, 4)}년 ${+area.month.slice(4)}월`;
module.exports = {
  tool: ['/english-address', '영문주소 변환', '한글 주소를 영어로, 우편번호까지', '달력·글·QR', 'address', '영문주소 변환기 영어주소 영문 주소 변환 주소 영어로 도로명주소 지번 우편번호 해외직구 배송 아마존 알리 아이허브 address english zip code 상세주소 동 호수 아파트'],
  art: 'location_ripple', changed: '2026-12-28',
  // 화면에 나온 답까지 본다
  check: [
    ['긴 주소', `T.type('addr','경상남도 창원시 마산합포구 진동면 서촌바다길 18-6');T.type('addr-more','힐스테이트아파트 1101동 2304호');await T.until(()=>document.getElementById('r').textContent.includes('1101-dong 2304-ho, Hillstate Apt., 18-6 Seochonbada-gil, Jindong-myeon, Masanhappo-gu, Changwon-si'))`],
    ['여러 곳', `T.type('addr','중앙로 10');await T.until(()=>document.querySelectorAll('#addr-list li').length>8);T.type('addr','경기도 중앙로 10');await T.until(()=>document.getElementById('addr-hint').textContent.includes('하나를 골라'))`],
    ['쓰는 중', `T.type('addr','테헤란');await T.until(()=>document.querySelector('#addr-list strong')?.textContent==='테헤란로')`],
    ['지번', `T.type('addr','경기 양주시 남면 신산리 327-5');await T.until(()=>document.getElementById('r').textContent.includes('327-5 Sinsan-ri, Nam-myeon, Yangju-si, Gyeonggi-do 11404'))`],
    ['없는 번호', `T.type('addr','광주광역시 북구 용봉로 9999');await T.until(()=>document.getElementById('r').textContent.includes('Jeonnam-Gwangju')&&document.getElementById('r').textContent.includes('자료에 없'))`],
    ['여러 주소', `document.querySelector('details.opts').open=true;T.type('addr-many','서울 강남구 테헤란로 152, 101동 1205호\\n중앙로 10\\n경기도 수원시 팔달구 화양로24번길 46-2\\n안녕하세요');await T.until(()=>document.querySelectorAll('.addr-many li').length===4&&document.getElementById('r').textContent.includes('2개를 바꿨어요'))`]
  ],
  build({ page, field, fold, icon, opts, select }) {
    const sido = area.sido.map(([ko, en]) => `<tr><td>${ko}</td><td>${en}</td></tr>`).sort().join('');
    const often = [['동', '-dong', '101동 → 101-dong'], ['호', '-ho', '1205호 → 1205-ho'], ['층', 'F', '3층 → 3F'], ['지하', 'B', '지하 1층 → B1'], ['대로', '-daero', '세종대로 → Sejong-daero'], ['로', '-ro', '테헤란로 → Teheran-ro'], ['번길', 'beon-gil', '24번길 → 24beon-gil'], ['면', '-myeon', '남면 → Nam-myeon'], ['리', '-ri', '신산리 → Sinsan-ri']].map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join('');
    page('english-address.html', '영문주소 변환 - 도로명주소를 영어로, 우편번호와 상세주소까지', '한글 주소를 그대로 붙여 넣으면 정부 자료의 공식 영문 이름과 우편번호로 바꿔요. Address Line 1, City, State처럼 해외 쇼핑몰 칸에 맞춰 하나씩 복사하고, 여러 주소를 한꺼번에 엑셀로 저장할 수 있어요.', `<div class="calc addr-tool"><form class="panel stack">
${field('addr', '한글 주소', `<textarea class="ds-input" id="addr" rows="2" maxlength="200" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="예: 서울 강남구 테헤란로 152">서울특별시 종로구 세종대로 209</textarea>`, `<p class="hint" id="addr-hint" role="status"></p><ul class="addr-list" id="addr-list"></ul>`)}
${field('addr-more', '상세주소', `<input class="ds-input ds-input--large" id="addr-more" type="text" maxlength="60" autocomplete="off" spellcheck="false" placeholder="예: 101동 1205호">`)}
<div id="addr-style" hidden>${select('addr-how', '동·호수 쓰는 법', '<option value="dong" selected>101-dong 1205-ho</option><option value="unit">Bldg. 101, Unit 1205</option><option value="num">101-1205</option>')}</div>
${opts('여러 주소 한꺼번에 바꾸기', field('addr-many', '한 줄에 하나씩', `<textarea class="ds-input" id="addr-many" rows="6" autocomplete="off" spellcheck="false" placeholder="서울 강남구 테헤란로 152, 101동 1205호&#10;경기 수원시 팔달구 효원로 241"></textarea>`))}
</form><section class="panel result" id="r" aria-live="polite" aria-label="영문주소"></section></div>
<div class="prose">${fold(`<h2>영문주소는 어떤 순서로 쓰나요?</h2><p>한글과 거꾸로 작은 곳부터 써요. 서울특별시 강남구 테헤란로 152, 101동 1205호는 101-dong 1205-ho, 152 Teheran-ro, Gangnam-gu, Seoul 06236이에요.</p>
<h2>Address Line 1과 2에는 무엇을 넣나요?</h2><p>Line 1에는 건물번호와 길 이름(152 Teheran-ro), Line 2에는 동·호수와 건물 이름(101-dong 1205-ho)을 넣어요. City에는 시·군·구(Gangnam-gu), State에는 시·도(Seoul)를 넣으면 돼요.</p>
<h2>동과 호는 영어로 어떻게 쓰나요?</h2><p>정해진 규칙은 없어요. 101-dong 1205-ho라고 쓰면 한국 배송 기사가 알아보기 쉽고, Bldg. 101, Unit 1205는 외국에서 알아보기 쉬워요. 칸이 짧으면 101-1205로 쓰세요. 셋 중에 고를 수 있어요.</p>
<h2>길 이름은 소리 나는 대로 쓰면 되나요?</h2><p>나라에서 정한 영문 이름이 따로 있어요. 연세로는 Yonsei-ro, 올림픽로는 Olympic-ro예요. 여기서는 길 이름 14만 개를 모두 그 이름으로 바꿔요. 건물 이름은 자료에 없어서 소리 나는 대로 써요. 회사가 쓰는 영문 이름이 있으면 고쳐 쓰세요.</p>
<h2>지번 주소도 바꿀 수 있나요?</h2><p>네. '강남구 역삼동 737'이라고 쓰면 737 Yeoksam-dong, Gangnam-gu, Seoul로 바꾸고 우편번호도 찾아요. 도로명주소로 바꿔 주지는 않아요. 도로명주소는 <a href="https://www.juso.go.kr">주소정보누리집</a>에서 찾을 수 있어요.</p>
<h2>전화번호는 어떻게 쓰나요?</h2><p>나라 번호 82를 붙이고 맨 앞의 0을 빼요. 010-1234-5678은 +82 10-1234-5678이에요.</p>
<h2>광주와 전남은 왜 Jeonnam-Gwangju로 나오나요?</h2><p>${month} 정부 자료에서 두 곳이 전남광주통합특별시로 합쳐져 있어요. 쇼핑몰의 목록에 새 이름이 없으면 광주는 Gwangju, 전남은 Jeollanam-do를 고르세요.</p>
<h2>적은 주소가 어디로 보내지나요?</h2><p>아니요. 주소는 이 기기 안에서 바꿔요. 길 이름과 우편번호가 담긴 자료만 지역별로 나눠 받아요. 적은 주소를 저장하지도 않아요.</p>
<p class="note">길 이름, 지역 이름, 우편번호는 <a href="https://business.juso.go.kr/jst/jstAddressDetailsSearch">행정안전부 주소 자료</a>(${month}분)예요. 그 뒤에 새로 생긴 주소는 없을 수 있어요. 건물 이름은 <a href="https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0004">국어의 로마자 표기법</a>을 따랐어요.</p>`)}</div>
<div class="prose"><h2>주소에 쓰는 말</h2><table><tbody>${often}</tbody></table><h2>시·도의 영문 이름</h2><table><tbody>${sido}</tbody></table></div>`,
    `AddressUI.app(${JSON.stringify({ copy: icon('copy', 'small') })});const run=()=>{};`, '<script src="/roman.js"></script><script src="/address-data.js"></script><script src="/address.js"></script><script src="/address-ui.js"></script>');
  }
};
