// 현재 시간 시계. 셈은 site/clock.js, 화면은 site/clock-ui.js, 음력은 date.js
module.exports = {
  tool: ['/clock', '현재 시간 시계', '초까지 큰 글씨로 보기', '시계·소리', 'nowclock', '현재 시간 초 단위 시계 지금 몇 시 한국 시간 디지털 시계 아날로그 시계 전체화면 시계 큰 시계 온라인 시계 시험 시계 교실 수업 서버 시간 표준시 clock'],
  near: ['/world-clock', '/timer', '/metronome', '/date-calculator', '/calendar'],
  art: 'history', changed: '2027-01-01', order: 2, app: true,
  check: [
    ['0.1초와 오전·오후', `document.querySelector('[data-seg=sec] [data-v=tenth]').click();document.querySelector('.opts').open=true;T.click('half');T.type('memo','1교시 국어 오전 9:00부터 9:50까지');await T.until(()=>/^오[전후]\\d{1,2}:\\d\\d:\\d\\d\\.\\d$/.test(document.getElementById('digits').textContent)&&T.see('note'))`],
    ['바늘 시계', `document.querySelector('[data-seg=view] [data-v=dial]').click();document.querySelector('[data-seg=dark] [data-v=on]').click();await T.until(()=>T.see('dial')&&!T.see('digits'))`],
    ['둘 다', `document.querySelector('[data-seg=view] [data-v=both]').click();document.querySelector('[data-seg=sec] [data-v=off]').click();await T.until(()=>T.see('dial')&&T.see('digits')&&/^오[전후]\\d{1,2}:\\d\\d$/.test(document.getElementById('digits').textContent))`]
  ],
  build(k) {
    const { page, select, check, field, opts, fold, icon } = k, opt = (v, t) => `<option value="${v}">${t}</option>`;
    page('clock.html', '현재 시간 시계 - 초 단위로 크게, 디지털·아날로그 전체 화면', '지금 한국 시각을 초까지 큰 글씨로 보여줘요. 기기의 시계가 몇 초 틀렸는지 알려 주고 맞춰서 보여줘요. 디지털과 아날로그, 전체 화면, 어두운 배경, 음력 날짜도 돼요. 시험과 수업에 띄워 두기 좋아요.', `<form class="ck" id="ck">
<section class="ck-stage" id="stage" data-view="digits" aria-label="지금 한국 시각">
<p class="ck-note" id="note" hidden></p>
<div class="ck-main"><svg class="ck-dial" id="dial" viewBox="-120 -120 240 240" aria-hidden="true"></svg><div class="ck-side"><div class="ck-read"><p class="ck-digits" id="digits" role="timer" aria-live="off">00:00:00</p></div><p class="ck-date"><span id="date"></span><span id="moon"></span></p></div></div>
<div class="ck-foot"><p class="ck-fit" id="fit" role="status"></p><button type="button" class="ds-button ds-button--large ds-button--primary" id="full">${icon('full', 'small')}<span data-t>크게 보기</span></button></div></section>
<div class="ck-set">${select('view', '시계 모양', opt('digits', '숫자') + opt('dial', '바늘') + opt('both', '둘 다'))}${select('sec', '초', opt('on', '보기') + opt('tenth', '0.1초까지') + opt('off', '숨기기'))}${select('dark', '배경', opt('off', '밝게') + opt('on', '어둡게'))}</div>
${opts('오전·오후, 날짜, 함께 띄울 글', `<div class="ck-more"><div class="checks">${check('half', '오전·오후로 보기')}${check('day', '날짜와 요일').replace('type="checkbox"', 'type="checkbox" checked')}${check('lunar', '음력 날짜').replace('type="checkbox"', 'type="checkbox" checked')}${check('awake', '크게 볼 때 화면이 꺼지지 않게').replace('type="checkbox"', 'type="checkbox" checked')}</div>${field('memo', '시계 위에 띄울 글', '<input class="ds-input ds-input--large" id="memo" type="text" maxlength="60" autocomplete="off" placeholder="예: 1교시 국어 9:00~9:50">')}</div>`)}</form>
<div class="prose">${fold(`<h2>띄우는 곳에 맞게 고르기</h2><table><thead><tr><th scope="col">쓰는 곳</th><th scope="col">고를 것</th></tr></thead><tbody><tr><td>시험 감독</td><td>숫자, 초 보기. '시계 위에 띄울 글'에 과목과 시간을 적기</td></tr><tr><td>교실·회의실</td><td>숫자와 바늘 둘 다, 초 숨기기. 멀리서도 바늘이 보여요</td></tr><tr><td>밤에 머리맡</td><td>어두운 배경, 초 숨기기</td></tr><tr><td>방송·녹화 시각 맞추기</td><td>0.1초까지 보기</td></tr></tbody></table>
<h2>내 기기의 시계가 틀렸을 때</h2><p>화면 아래에 기기 시계가 몇 초 빠르거나 느린지 나와요. 윈도우는 설정의 '날짜 및 시간'에서 '지금 동기화'를 누르세요. 아이폰은 설정 → 일반 → 날짜 및 시간에서 '자동으로 설정'을 켜세요. 이 쪽은 기기의 시계를 바꾸지 않고 보여 주는 시각만 맞춰요.</p>
<h2>얼마나 정확한가요?</h2><p>쪽을 열면 도구팡 서버의 시계와 몇 번 견줘서, 이 기기의 시계가 느리거나 빠르면 맞춰 보여줘요. 인터넷이 빠르면 0.1초 안으로 맞아요. 인터넷이 끊기면 이 기기의 시계를 그대로 보여줘요.</p>
<h2>수강 신청이나 예매에 써도 되나요?</h2><p>참고로만 쓰세요. 예매나 신청은 그 사이트의 서버 시계로 열려서, 정확한 시각과 조금 다를 수 있어요.</p>
<h2>전체 화면으로 띄우려면요?</h2><p>'크게 보기'를 누르거나 자판의 F를 누르세요. 3초 동안 가만두면 단추가 사라져요. 크게 보는 동안에는 화면이 꺼지지 않아요. 휴대폰을 세워서 보면 시, 분, 초가 세 줄로 더 크게 나와요.</p>
<h2>시험 시간을 함께 띄울 수 있나요?</h2><p>네. '시계 위에 띄울 글'에 '1교시 국어 9:00~9:50'처럼 적으세요. 남은 시간이 필요하면 <a href="/timer">타이머</a>의 '시험'을 쓰세요. 끝나는 시각까지 남은 시간이 보여요.</p>
<h2>다른 나라에서 열어도 한국 시각인가요?</h2><p>네. 기기의 시간대와 상관없이 한국 시각이 나와요.</p>
<h2>넣은 글이나 고른 모양이 저장되나요?</h2><p>아니요. 창을 닫으면 처음 모양으로 돌아가요. 서버로 보내는 것도 없어요. 시계를 맞출 때는 이 쪽의 주소만 다시 열어 봐요.</p>`)}</div>`, `const run=()=>{};ClockUI.start();`, '<script src="/date.js"></script><script src="/clock.js"></script><script src="/clock-ui.js"></script>');
  }
};
