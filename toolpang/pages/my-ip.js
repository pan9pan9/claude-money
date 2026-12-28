// 내 아이피 확인. 셈은 site/ip.js, 접속 정보는 Cloudflare가 붙여 주는 /cdn-cgi/trace에서 읽는다(다른 곳으로 보내지 않는다)
module.exports = {
  tool: ['/my-ip', '내 아이피 확인', '내 IP 주소와 IP 대역 계산', '기기 테스트', 'myip', '내 아이피 확인 내아이피 내 ip 주소 확인 조회 아이피 주소 아이피 찾기 공인 ip 내부 ip 사설 ip ipv4 ipv6 ipconfig 서브넷 계산기 서브넷 마스크 cidr'],
  art: 'wifi', changed: '2026-12-29', near: ['/keyboard-test', '/qr-code', '/unit-converter', '/timer', '/random-number'],
  check: [
    ['긴 주소', `draw('ip=2001:0db8:85a3:0000:1319:8a2e:0370:7344\\nloc=KR');await T.until(()=>document.getElementById('ip').textContent.includes('7344')&&document.getElementById('about').textContent.includes('IPv6'))`],
    ['짧은 주소', `draw('ip=203.0.113.128\\nloc=KR');T.type('net','10.0.0.77/20');document.querySelector('details.opts').open=true;await T.until(()=>document.getElementById('net-out').textContent.includes('10.0.0.1 ~ 10.0.15.254'))`],
    ['못 받음', `draw('');T.type('net','300.1.1.1');await T.until(()=>document.getElementById('r').textContent.includes('확인하지 못했어요'))`]
  ],
  build({ page, field, fold, icon, opts }) {
    const how = [['윈도우', "시작 단추를 누르고 'cmd'를 쳐서 명령 프롬프트를 열어요. ipconfig를 쓰고 엔터를 누르면 'IPv4 주소' 줄에 나와요."], ['맥', "시스템 설정에서 Wi-Fi를 누르고, 연결된 와이파이 옆 '세부사항'을 누르면 IP 주소가 나와요."], ['아이폰·아이패드', "설정에서 Wi-Fi를 누르고, 연결된 와이파이 옆 ⓘ를 누르면 'IP 주소'가 나와요."], ['안드로이드', '설정에서 와이파이를 누르고, 연결된 와이파이의 톱니바퀴를 누르면 IP 주소가 나와요. 이름은 휴대폰마다 조금 달라요.']];
    page('my-ip.html', '내 아이피 확인 - 내 IP 주소 조회, IPv4·IPv6와 서브넷 계산', '들어오면 내 아이피 주소가 바로 보이고 한 번에 복사돼요. IPv4인지 IPv6인지, 접속한 나라와 브라우저를 함께 보여 줘요. 집 안에서 쓰는 내부 IP 보는 법과 서브넷 계산기도 있어요.', `<div class="calc ip-tool"><section class="panel result" id="r" aria-live="polite"><p class="result-label">내 IP 주소</p><p class="ip-main" id="ip">확인하는 중</p><button type="button" class="ds-button ds-button--large ds-button--primary ip-copy" id="copy" disabled>${icon('copy')}<span>복사하기</span></button><p class="hint" id="say">웹사이트에 보이는 내 주소예요.</p></section>
<form class="panel stack"><div id="about"></div>${opts('IP 대역 계산하기 (서브넷)', field('net', 'IP 주소와 서브넷', '<input class="ds-input" id="net" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="40" value="192.168.0.10/24">', '<p class="hint">192.168.0.10/24나 192.168.0.10 255.255.255.0처럼 쓰세요.</p>') + '<div id="net-out" aria-live="polite"></div>')}</form></div>
<div class="prose"><h2>내부 IP 보는 법</h2><p>192.168로 시작하는 내부 IP는 집이나 회사 안에서만 쓰는 주소라 웹사이트에서는 보이지 않아요. 기기 설정에서 볼 수 있어요.</p><table><tbody>${how.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>
<div class="prose">${fold(`<h2>공인 IP와 내부 IP는 무엇이 다른가요?</h2><p>공인 IP는 인터넷에서 우리 집을 찾는 주소이고, 내부 IP는 공유기가 집 안의 기기마다 나눠 주는 주소예요. 와이파이에 노트북과 휴대폰을 연결하면 공인 IP는 같고 내부 IP는 서로 달라요. 위에 크게 보이는 것이 공인 IP예요.</p>
<h2>왜 길고 복잡한 주소가 나오나요?</h2><p>IPv6 주소예요. IPv4 주소가 모자라 새로 만든 방식이고, 휴대폰 데이터에서 많이 써요. 숫자와 a~f가 쌍점(:)으로 이어져 있으면 IPv6예요.</p>
<h2>아이피로 내 집 주소를 알 수 있나요?</h2><p>아이피만으로는 나라나 통신사 정도만 짐작할 수 있어요. 가입한 사람의 이름이나 집 주소는 통신사가 갖고 있고, 아무나 볼 수 없어요. 여기서는 정확하지 않은 동네 이름 대신 나라만 보여 줘요.</p>
<h2>아이피를 바꾸려면 어떻게 하나요?</h2><p>휴대폰은 비행기 모드를 켰다가 끄면 바뀌는 일이 많아요. 집 인터넷은 모뎀과 공유기의 전원을 껐다 켜면 바뀔 수 있지만, 통신사가 같은 주소를 다시 주기도 해요. 와이파이에서 휴대폰 데이터로 바꾸면 다른 주소로 접속돼요.</p>
<h2>공유기 설정 화면은 어떤 주소로 들어가나요?</h2><p>공유기마다 달라요. 윈도우의 명령 프롬프트에서 ipconfig를 쓰면 나오는 '기본 게이트웨이' 주소를 브라우저 주소창에 넣으면 돼요.</p>
<h2>/24는 무슨 뜻인가요?</h2><p>앞의 24자리(이진수)가 같은 주소끼리 한 묶음이라는 뜻이에요. 192.168.0.10/24면 192.168.0.1부터 192.168.0.254까지 254개를 기기에 줄 수 있고, 서브넷 마스크로는 255.255.255.0이에요.</p>
<p class="note">도구팡은 아이피를 이 화면에 보여 주기만 하고 저장하지 않아요.</p>`)}</div>`, `
const dl=L=>rows(L.filter(x=>x[1]).map(([k,v])=>row(k,v)).join('')),esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);let mine='';
function draw(text){const wait=text===undefined,t=MyIP.trace(text||''),k=MyIP.kind(t.ip),none=wait?'확인하는 중':'확인하지 못함';mine=k?t.ip:'';if(!wait){$('ip').innerHTML=mine?mine.replace(/:/g,':<wbr>'):'확인하지 못했어요';$('ip').classList.toggle('is-long',mine.length>15);$('copy').disabled=!mine;$('say').textContent=mine?'웹사이트에 보이는 내 주소예요.':'인터넷 연결을 확인하고 새로 고쳐 주세요.'}
const d=MyIP.device(navigator.userAgent,navigator.maxTouchPoints);$('about').innerHTML=dl([['주소 종류',k||none],['접속한 나라',esc(MyIP.country(t.loc))||none],['VPN',t.warp==='on'||t.warp==='plus'?'Cloudflare WARP 켜짐':''],['운영체제',d.os],['브라우저',esc(d.browser)],['화면 크기',screen.width+' × '+screen.height],['시간대',Intl.DateTimeFormat().resolvedOptions().timeZone]])}
function net(){const x=MyIP.range($('net').value);$('net-out').innerHTML=x?dl([['쓸 수 있는 주소',x.from+(x.hosts>1?' ~ '+x.to:'')],['주소 수',x.hosts.toLocaleString('ko-KR')+'개'],['서브넷 마스크',x.mask+' (/'+x.len+')'],['네트워크 주소',x.len<31?x.net:''],['브로드캐스트 주소',x.len<31?x.last:''],['쓰임',x.use]]):'<p class="hint">주소를 다시 확인해 주세요. 네 묶음의 숫자는 0부터 255까지예요.</p>'}
const run=net;$('copy').addEventListener('click',async()=>{const s=$('copy').querySelector('span');try{await navigator.clipboard.writeText(mine);s.textContent='복사됨'}catch(e){s.textContent='복사 실패'}setTimeout(()=>{s.textContent='복사하기'},1500)});
draw();fetch('/cdn-cgi/trace',{cache:'no-store'}).then(r=>r.ok?r.text():'').catch(()=>'').then(draw);`, '<script src="/ip.js"></script>');
  }
};
