// 사용법: node skills/ui-check.mjs [--shots 폴더] [--only salary,wheel] [--widths 360,1280]
// 모든 쪽을 여러 폭으로 열어 깨진 화면을 찾는다. 조회만 한다. 문제가 있으면 종료 코드 1.
// 맥에 있는 크롬을 새 임시 프로필로 띄운다. 광고와 방문 통계 주소는 막는다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('../projects/02-calculator-site/site/', import.meta.url));
const arg = name => { const i = process.argv.indexOf('--' + name); return i < 0 ? '' : process.argv[i + 1]; };
const SHOTS = arg('shots'), ONLY = arg('only').split(',').filter(Boolean);
const WIDTHS = (arg('widths') || '320,375,600,768,900,1024,1440').split(',').map(Number);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', png: 'image/png', ico: 'image/x-icon', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', xml: 'text/xml', txt: 'text/plain' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** 쪽을 연 뒤 눌러 볼 것: [이름, 쪽 안에서 돌릴 코드]. 파일을 넣거나 결과가 나온 화면까지 본다. 폭은 SOME만 */
const SOME = [375, 768, 1440];
const KIT = String.raw`if(!window.SAVED){window.SAVED=[];const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){this.download?SAVED.push(this.download):c.call(this)}}window.T={until:async(f,ms=6000)=>{for(let t=0;t<ms;t+=80){try{if(f())return}catch(e){}await new Promise(r=>setTimeout(r,80))}throw Error('기다려도 안 나옴: '+f)},
put:(files,id='file')=>{const d=new DataTransfer();files.forEach(f=>d.items.add(f));const e=document.getElementById(id);e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}))},
photo:async n=>new File([await(await fetch('/img/2027-calendar.png')).blob()],n,{type:'image/png'}),
pdf:(n,k)=>{const o=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids['+Array.from({length:k},(_,i)=>(i+3)+' 0 R').join(' ')+']/Count '+k+'>>',...Array.from({length:k},()=>'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>')];let s='%PDF-1.4\n';const at=o.map((x,i)=>{const p=s.length;s+=(i+1)+' 0 obj'+x+'endobj\n';return p});const x=s.length;s+='xref\n0 '+(o.length+1)+'\n0000000000 65535 f \n'+at.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')+'trailer<</Size '+(o.length+1)+'/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF';return new File([s],n,{type:'application/pdf'})},
type:(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},
see:id=>{const e=document.getElementById(id);return e&&e.checkVisibility()},
paper:()=>{for(const s of document.querySelectorAll('.sheet:not(.is-first)')){const c=s.querySelector('canvas');if(!c)continue;const a=s.getBoundingClientRect(),b=c.getBoundingClientRect(),r=b.width/b.height/(c.width/c.height);if(Math.abs(a.top-b.top)>1||Math.abs(a.left-b.left)>1||Math.abs(r-1)>.01)throw Error('종이와 그림이 어긋남: 비율 '+r.toFixed(2)+', 위 '+Math.round(b.top-a.top)+'px')}},
click:id=>document.getElementById(id).click()};`;
// 한글 편집기에 써 보고 깜빡이는 자리가 글자 끝에 있는지 잰다. 한컴 글꼴의 칸 너비로 놓고 비슷한 글꼴로 그려서, 글자 높이의 5분의 1까지는 칸 안의 빈틈이다
const CARET = `const ta=document.getElementById('typer');for(const [f,z,t] of [['함초롬바탕',10,'커서가 글자 끝에 있나 Ab 1가'],['맑은 고딕',16,'큰 글자도 맞나 Ab가']]){for(const [id,v] of [['font',f],['size',z]])T.type(id,String(v));ta.focus();document.execCommand('insertText',false,t);await new Promise(r=>setTimeout(r,500));const q=document.getElementById('caret').getBoundingClientRect(),c=[...document.querySelectorAll('.sheet canvas')][0],r=c.getBoundingClientRect(),k=c.width/r.width,top=Math.round((q.top-r.top)*k),h=Math.round(q.height*k),d=c.getContext('2d').getImageData(0,top,c.width,h).data;let end=-1;for(let i=0;i<d.length;i+=4)if(d[i+3]>60&&d[i]<140)end=Math.max(end,i/4%c.width);const off=q.left-r.left-(end+1)/k;if(end<0||off<-3||off>Math.max(3,q.height*.2))throw Error(f+' '+z+': 커서가 글자 끝에서 '+(end<0?'위아래로 벗어남':off.toFixed(1)+'px 떨어짐'))}`;
const LONG = '2027년 상반기 사업계획서 최종본 진짜최종 (수정3).pdf';
const FILES = {
  'pdf-merge': [['파일 넣음', `T.put([T.pdf('${LONG}',3),await T.photo('신분증 사진.png'),T.pdf('b.pdf',1)]);await T.until(()=>document.querySelectorAll('#list .file canvas,#list .file img').length>=3||document.querySelectorAll('#list .file').length===3)`], ['만든 뒤', `await T.until(()=>!document.getElementById('go').disabled);T.click('go');await T.until(()=>SAVED.length===1&&T.see('done'),20000);if(T.see('go'))throw Error('저장한 뒤에도 만들기 단추가 남음')`], ['고를 것 펼침', `document.querySelector('.opts').open=true;T.type('limit','5');if(!T.see('go')||T.see('done'))throw Error('고른 것을 바꿔도 앞 결과가 남음')`]],
  'hwp-to-pdf': [['따로 저장', `T.put([T.pdf('${LONG}',2),T.pdf('b.pdf',1)]);await T.until(()=>document.querySelectorAll('#list .file').length===2&&!document.getElementById('go').disabled,20000);T.click('go');await T.until(()=>SAVED.length===1&&T.see('done'),20000);if(!SAVED[0].endsWith('.zip'))throw Error(SAVED[0])`], ['한 파일로', `document.querySelector('.opts').open=true;document.getElementById('one').click();T.click('go');await T.until(()=>SAVED.length===2&&T.see('done'),20000);if(!SAVED[1].endsWith('.pdf'))throw Error(SAVED[1])`]],
  'pdf-split': [['파일 넣음', `T.put([T.pdf('${LONG}',5)]);await T.until(()=>document.querySelectorAll('.page').length===5&&!document.querySelector('[data-how=each]').disabled)`], ['쪽 고름', `document.querySelectorAll('.page-pick')[1].click();document.querySelectorAll('.page [data-do=turn]')[2].click()`], ['고른 쪽 저장', `document.querySelector('[data-how=keep]').click();await T.until(()=>SAVED.length===1&&T.see('done'),20000);document.querySelector('.opts').open=true`], ['나눠 저장', `document.querySelector('[data-how=every]').click();await T.until(()=>SAVED.length===2&&T.see('done'),20000);if(!SAVED[1].endsWith('.zip'))throw Error(SAVED[1])`]],
  'pdf-to-jpg': [['파일 넣음', `T.put([T.pdf('${LONG}',2)]);await T.until(()=>!document.getElementById('go').disabled,20000)`], ['저장', `T.click('go');await T.until(()=>SAVED.length===1&&T.see('done'),20000)`], ['PNG', `document.querySelector('.opts').open=true;document.querySelector('[data-seg=type] [data-v=png]').click();if(document.getElementById('go').textContent!=='PNG로 저장'||!T.see('go'))throw Error('단추 이름')`]],
  'pdf-compress': [['넣자마자 줄임', `T.put([T.pdf('${LONG}',2)]);await T.until(()=>T.see('done'),20000)`], ['용량 정하기', `document.querySelector('.opts').open=true;document.querySelector('[data-seg=level] [data-v=limit]').click();await T.until(()=>T.see('want'));await new Promise(r=>setTimeout(r,700));await T.until(()=>T.see('done'),20000)`]],
  'pdf-to-word': [['바꿈', `const L=await Papers.inside.pdfLib(),mk=async n=>{const d=await L.PDFDocument.create(),f=await d.embedFont('Helvetica');for(let i=0;i<2;i++)d.addPage([595,842]).drawText('Contract 2027',{x:60,y:760,size:18,font:f});return new File([await d.save()],n,{type:'application/pdf'})};T.put([await mk('${LONG}'),await mk('b.pdf'),T.pdf('scan.pdf',1)]);await T.until(()=>T.see('done'),30000)`]],
  'pdf-password': [['파일 넣음', `T.put([T.pdf('${LONG}',2),T.pdf('b.pdf',1)]);await T.until(()=>T.see('go')&&document.querySelectorAll('#list .file').length===2,20000)`], ['비밀번호 걸림', `T.type('pw','한글비밀1');T.click('go');await T.until(()=>T.see('done'),20000)`],
    ['틀린 비밀번호', `const w=new Worker('/qpdf-worker.js'),b=await new Promise(r=>{w.onmessage=e=>r(e.data.bytes);w.postMessage({id:1,file:T.pdf('a.pdf',1),steps:[['/in.pdf','--encrypt','--user-password=1','--owner-password=2','--bits=256','--print=none','--','/out.pdf']],out:true})});T.put([new File([b],'${LONG}')]);await T.until(()=>document.querySelectorAll('#list .file').length===3&&!document.getElementById('status').textContent,20000);document.querySelector('[data-seg=how] [data-v=unlock]').click();T.type('pw','틀림');T.click('go');await T.until(()=>document.querySelector('#list .is-bad'),20000)`]],
  'photo-resize': [['파일 넣음', `T.put([await T.photo('증명사진 원본 파일 이름이 아주 길어요.png')]);await T.until(()=>T.see('done'),20000)`], ['픽셀 펼침', `document.querySelector('.opts').open=true`]],
  'photo-merge': [['사진 넣음', `T.put([await T.photo('증명사진 원본 파일 이름이 아주 길어요.png'),await T.photo('b.png'),await T.photo('c.png')]);await T.until(()=>CollageUI.items.length===3)`], ['격자', `document.querySelector('[data-seg=way] [data-v=grid]').click();document.querySelectorAll('.result details').forEach(d=>d.open=true)`]],
  'video-compress': [['자르기 펼침', `document.querySelector('.calc').classList.add('is-on');document.querySelector('.opts').open=true`]],
  'video-to-mp3': [['고를 것 펼침', `document.querySelector('.calc').classList.add('is-on');document.querySelector('.opts').open=true`]],
  'pdf-edit': [['파일 넣음', `T.put([T.pdf('${LONG}',2)]);await T.until(()=>document.querySelectorAll('.sheet:not(.is-first) canvas').length===2);T.paper()`], ['글자', `document.querySelector('[data-tool=text]').click();await T.until(()=>T.see('p-text'));T.click('size')`], ['서명 창', `document.querySelector('[data-tool=sign]').click();await T.until(()=>document.getElementById('signer').open)`]],
  index: [['내 도구', `localStorage.setItem('mine',JSON.stringify({stars:['/year-end-tax','/pdf-merge'],recent:['/online-sales-report','/salary','/omok']}));dispatchEvent(new Event('pageshow'))`], ['없는 말 찾기', `T.type('find','없는도구');`]],
  'qr-code': [['명함', `T.type('type','card');document.querySelector('[data-seg=type] [data-v=card]').click();T.type('name','김도구');T.type('phone','010-0000-0000');await T.until(()=>T.see('made'))`]],
  calendar: [['생일 넣음', `T.type('name','아주아주 긴 이름의 기념일이에요');T.click('add');T.type('name','생일');T.click('add')`], ['1년', `document.querySelector('[data-seg=span] [data-v=year]').click()`]],
  ladder: [['결과', `T.click('start');await T.until(()=>T.see('acts'));T.click('all');await T.until(()=>T.see('image'),9000)`]],
  wheel: [['결과', `T.click('spin');await T.until(()=>T.see('acts'),14000);if(!T.see('win'))throw Error('결과 카드가 없음')`],
    ['칸 크기', `document.getElementById('ent-more').click();document.querySelectorAll('.ent-set button')[1].click();document.querySelectorAll('.ent-set button')[1].click();if(document.querySelector('.ent-rate').textContent!=='38%')throw Error('확률이 다름: '+document.querySelector('.ent-rate').textContent)`],
    ['여러 개 뽑기', `document.querySelectorAll('.opts').forEach(d=>d.open=true);document.querySelector('[data-ready=number]').click();T.type('till','28');T.type('title','3학년 2반 발표 순서 정하기');document.querySelector('[data-seg=time] [data-v=short]').click();for(let i=0;i<4;i++)document.querySelector('[data-step="1"][data-to=count]').click();T.click('spin');await T.until(()=>T.see('acts'),40000);const l=[...document.querySelectorAll('#win-list li')].map(e=>e.textContent);if(l.length!==5||new Set(l.map(s=>s.slice(1))).size!==5)throw Error('다섯이 아님: '+l)`],
    ['저장하고 100개', `T.click('keep');T.type('till','100');await T.until(()=>document.querySelectorAll('#ent-list li').length===100);if(document.querySelectorAll('#mine-list li').length!==1)throw Error('저장이 안 됨');document.querySelector('[data-seg=color] [data-v=soft]').click()`],
    ['둘 중 하나', `document.querySelector('[data-ready=yes]').click();for(let i=0;i<4;i++)document.querySelector('[data-step="-1"][data-to=count]').click();T.click('spin');await T.until(()=>T.see('acts'));if(document.querySelectorAll('#win-list li').length!==1)throw Error('하나가 아님')`]],
  pinball: [['결과', `T.click('roll');await T.until(()=>T.see('acts'))`], ['구슬 수', `document.getElementById('ent-more').click();document.querySelectorAll('.ent-set button')[1].click();if(document.querySelector('.ent-rate').textContent!=='22%')throw Error('확률이 다름');T.click('paste-open')`]],
  'year-end-tax': [['자녀 넣음', `document.querySelectorAll('.fold').forEach(d=>d.open=true);document.querySelector('[data-kid=school]').click();T.type('credit','30,000,000');T.type('hometown','200,000')`]],
  salary: [['월급', `document.querySelector('[data-seg=by] [data-v=month]').click();T.type('month','12,345,678')`]],
  'allergy-label': [['결과', `T.type('ig','밀가루, 설탕, 버터, 달걀, 아몬드가루, 땅콩, 새우, 호두, 소금')`]],
  'ad-disclosure': [['문구 확인', `T.type('mine','체험단으로 선물 받았고 수수료를 받을 수 있음 AD')`]],
  'tournament': [['이름 한 칸씩', `const I=()=>[...document.querySelectorAll('#names-list input')],put=(i,v)=>{I()[i].value=v;['input','change'].forEach(t=>I()[i].dispatchEvent(new Event(t,{bubbles:true})))};put(0,'서초 유나이티드 축구 동호회');put(1,'한강 FC');I()[1].focus();I()[1].dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));if(document.activeElement!==I()[2])throw Error('다음 칸으로 안 감')`], ['칸이 많을 때', `T.type('n','40')`], ['붙여넣는 창', `T.click('paste-open');T.type('names','1. 한강 FC\\n2. 남산 FC\\n3. 서초 유나이티드 축구 동호회')`], ['명단', `T.click('paste-close');T.click('paste-open');T.type('names','한강 FC\\n남산 FC\\n북악 FC\\n관악 FC\\n서초 유나이티드 축구 동호회\\n마포구청\\n송파');T.click('paste-go')`], ['대진표', `T.click('make');await T.until(()=>T.see('play'));T.type('me','4')`], ['결과 창', `T.type('me','');T.click('mine-go');await T.until(()=>document.getElementById('pad').open)`], ['끝', `T.click('pad-w0');T.click('pad-save');for(let i=0;i<20&&document.getElementById('mine-go').hidden===false;i++){T.click('mine-go');T.click('pad-w'+i%2);T.click('pad-save')}`]],
  'double-elimination': [['명단', `T.click('paste-open');T.type('names','한강 FC\\n남산 FC\\n북악 FC\\n관악 FC\\n서초 유나이티드 축구 동호회\\n마포구청\\n송파');T.click('paste-go')`], ['대진표', `T.click('make');await T.until(()=>T.see('play'));T.type('me','4')`], ['결과 창', `T.type('me','');T.click('mine-go');await T.until(()=>document.getElementById('pad').open)`], ['끝', `T.click('pad-w0');T.click('pad-save');for(let i=0;i<20&&document.getElementById('mine-go').hidden===false;i++){T.click('mine-go');T.click('pad-w'+i%2);T.click('pad-save')}`]],
  league: [['명단', `T.click('paste-open');T.type('names','한강 FC\\n남산 FC\\n북악 FC\\n관악 FC\\n서초 유나이티드 축구 동호회\\n마포구청\\n송파');T.click('paste-go')`], ['대진표', `T.click('make');await T.until(()=>T.see('play'));T.type('me','4')`], ['결과 창', `T.type('me','');T.click('mine-go');await T.until(()=>document.getElementById('pad').open)`], ['끝', `T.type('pad-s0','2');T.type('pad-s1','2');T.click('pad-save');for(let i=0;i<30&&document.getElementById('mine-go').hidden===false;i++){T.click('mine-go');T.type('pad-s0',i%4);T.type('pad-s1',(i*3)%5);T.click('pad-save')}`]],
  'group-stage': [['명단', `T.click('paste-open');T.type('names',Array.from({length:14},(_,i)=>['한강 FC','남산 FC','서초 유나이티드 축구 동호회','마포구청'][i%4]+(i+1)).join('\\n'));T.click('paste-go');T.type('g','3')`], ['대진표', `T.click('make');await T.until(()=>T.see('play'));T.type('me','4')`], ['조별 끝', `T.type('me','');for(let i=0;i<60&&!/^조별 리그 끝/.test(document.getElementById('left').textContent);i++){T.click('mine-go');T.type('pad-s0','1');T.type('pad-s1','1');T.click('pad-save')}`], ['끝', `for(let i=0;i<20&&!document.getElementById('mine-go').hidden;i++){T.click('mine-go');T.type('pad-s0','2');T.type('pad-s1','1');T.click('pad-save')}`]],
  badminton: [['명단', `T.click('paste-open');T.type('names',Array.from({length:14},(_,i)=>['김하늘','남궁바다나','이수','최강산'][i%4]+(i+1)+(i%5<3?' 남 ':' 여 ')+'ABCD'[i%4]).join('\\n'));T.click('paste-go');T.type('kind','set');T.type('level','1')`], ['대진표', `T.click('make');await T.until(()=>T.see('play'));T.type('me','4')`], ['사람 바꾸기', `T.type('me','');T.click('mine-go');T.click('pad-w0');T.click('pad-save');T.click('crew-open');T.type('crew-new','박구름 여 C');document.querySelector('#crew-list button').click()`], ['끝', `T.click('crew-go');for(let i=0;i<60&&!document.getElementById('mine-go').hidden;i++){T.click('mine-go');T.type('pad-s0',21);T.type('pad-s1',i%20);T.click('pad-save')}`]],
  sudoku: [['풀기와 힌트', `await T.until(()=>!SudokuUI.now.busy()&&SudokuUI.now.s.puzzle);const s=SudokuUI.now.s,i=s.puzzle.findIndex(d=>!d);SudokuUI.now.at(i);SudokuUI.now.put(s.answer[i],false);document.getElementById('fill').click();document.getElementById('tip').click();if(!document.querySelector('.sd-cell.is-aim,.sd-cell.is-mark'))throw Error('힌트 표시 없음')`], ['긴 힌트', `document.getElementById('say').textContent='표시한 세 칸에는 1, 2, 6만 들어갈 수 있어요. 그래서 같은 상자의 다른 칸에는 이 숫자들이 올 수 없어요.';document.getElementById('say').classList.add('is-long')`], ['인쇄', `document.querySelector('[data-set="mode:print"]').click();await T.until(()=>document.querySelector('#leaf svg'))`], ['내 문제 풀이', `document.querySelector('[data-set="mode:mine"]').click();[...'530070000600195000098000060800060003400803001700020006060000280000419005000080079'].forEach((d,i)=>{if(+d){SudokuUI.now.at(i);SudokuUI.now.put(+d,false)}});document.getElementById('solve').click();document.getElementById('all').click();if(!document.getElementById('say').textContent.startsWith('다 풀었어요'))throw Error('풀이가 안 끝남')`]],
  chess: [['컴퓨터와 두기', `ChessUI.now.put('e2e4');await T.until(()=>ChessUI.now.s.moves.length===2&&ChessUI.now.ready());ChessUI.now.hold('g1');if(document.querySelectorAll('.ch-go').length<2)throw Error('갈 곳이 안 보임')`], ['승격 고르기', `ChessUI.now.set({v:1,vs:'two',moves:['a2a4','b7b5','a4b5','a7a6','b5a6','c8b7','a6b7','h7h5']});ChessUI.now.hold('b7');const B=document.getElementById('board');B.focus();for(const k of ['ArrowUp','ArrowUp','ArrowUp','ArrowUp','ArrowUp','ArrowUp','ArrowUp','ArrowLeft','ArrowLeft','ArrowLeft','ArrowLeft','Enter'])B.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));if(document.getElementById('up').hidden)throw Error('승격 창이 안 뜸')`], ['끝난 판', `ChessUI.now.set({v:1,vs:'two',moves:['f2f3','e7e5','g2g4','d8h4']});if(ChessUI.now.end!=='mate')throw Error('메이트를 모름')`]],
  typing: [['치는 중', `TypingUI.now.type('가는');TypingUI.now.type('마마마마마마')`], ['지하철', `TypingUI.now.set({mode:'metro',line:'sb',from:'청량리',to:'인천'});TypingUI.now.type('청량리왕');if(TypingUI.now.run.at!==1)throw Error('역이 안 넘어감')`], ['긴 역 이름', `TypingUI.now.set({mode:'metro',line:'b2',from:'전포',to:'문현'});TypingUI.now.type('전포국제금융');`], ['지하철 끝', `TypingUI.now.set({mode:'metro',line:'5h',from:'왕십리',to:'동대문역사문화공원'});TypingUI.now.type(TypingUI.now.run.names.join(''));await T.until(()=>T.see('done'))`], ['떨어지는 낱말', `TypingUI.now.set({mode:'rain',start:7});TypingUI.now.type('가');await T.until(()=>document.querySelectorAll('.tp-drop').length>=2)`]],
  omok: [['컴퓨터와 두기', `OmokUI.now.put(112);await T.until(()=>OmokUI.now.s.moves.length===2&&OmokUI.now.ready())`], ['금수', `OmokUI.now.set({v:1,vs:'two',moves:[112,210,113,180,96,150,81,120]});OmokUI.now.put(111);if(!document.getElementById('say').textContent.startsWith('3-3'))throw Error('금수를 못 막음')`], ['끝난 판', `OmokUI.now.set({v:1,vs:'bot',moves:[112,0,113,2,114,4,115,6]});OmokUI.now.put(111);if(document.getElementById('say').textContent!=='이겼어요!')throw Error('이긴 것을 모름')`], ['되짚어 보기', `document.getElementById('look').click();document.getElementById('prev').click()`]],
  'cover-letter': [['목표가 잡힘', `const f=k=>SheetUI.all().filter(e=>e._f.k===k);f('q')[2].focus();getSelection().selectAllChildren(f('q')[2]);document.execCommand('insertText',false,'지원 동기 (1,000자 이내)');if(f('goal')[2].textContent!=='1,000자')throw Error('목표가 안 잡힘');f('t')[2].focus();document.execCommand('insertText',false,'창고 일을 숫자로 바꾸고 싶습니다. ');if(!document.querySelectorAll('.cl-count')[2].textContent.includes('남음'))throw Error('글자 수가 없음')`], ['목표 고르기', `SheetUI.all().filter(e=>e._f.k==='goal')[0].focus();await T.until(()=>document.querySelector('.cv-tip'))`], ['채운 것', `document.activeElement.blur();const t='창고 두 곳의 입출고를 맡으며 재고표를 직접 만들었습니다. '.repeat(18);SheetUI.set({v:1,name:'남궁바다나래별하늘',co:'주식회사 아주긴이름의물류회사 인천 제2센터 냉장냉동 사업부',part:'입출고 관리와 안전',phone:'010-2345-6789',by:'all',qs:[{q:'성장 과정',t,goal:'500자'},{q:'지원 동기와 입사 후 이루고 싶은 목표를 회사의 인재상과 이어서 구체적으로 작성해 주세요. (1,000자 이내)',t:t+'\\n\\n'+t,goal:'1,000자'},{q:'',t:'',goal:''}]});if(!document.querySelector('.is-over'))throw Error('넘침 표시가 없음')`], ['미리보기', `T.click('see');await T.until(()=>document.getElementById('look').open)`]],
  quotation: [['다른 파일', `document.activeElement.blur();const b=document.querySelector('.cv-other');if(b.checkVisibility()){b.click();if(!T.see('hwp'))throw Error('파일 고르기가 안 뜸')}else if(!T.see('hwp'))throw Error('파일 단추가 없음')`], ['줄 늘리기', `const f=SheetUI.all().filter(e=>e._f.k==='price');f[2].focus();document.execCommand('insertText',false,'5만');f[2].dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));if(SheetUI.page.querySelectorAll('.qt-row').length!==5)throw Error('줄이 안 늘어남');if(document.querySelector('.qt-spell').textContent!=='일금 오만오천 원정')throw Error('한글 금액이 다름: '+document.querySelector('.qt-spell').textContent)`], ['채운 것', `document.activeElement.blur();SheetUI.set({v:1,to:'주식회사 아주긴이름의물류회사 인천 제2센터',title:'2027년 상반기 전국 매장 간판과 홈페이지, 배달 앱 메뉴판 새 단장',no:'20261228-1',date:'2026년 12월 28일',until:'견적일부터 30일',from:{co:'주식회사 황보아주긴이름을가진디자인사무소',no:'123-45-67890',ceo:'황보아주긴이름',addr:'서울특별시 성동구 아주긴이름의구름마을로 123길 45, 도구팡아파트 101동 1203호',phone:'010-1234-5678',mail:'very.long.address@company-email.com'},items:[{name:'지하 1층부터 옥상까지 전체 매장 바깥 간판 철거와 폐기물 처리',spec:'스테인리스, 채널 LED, 야간 작업',qty:'3.5개월',price:'123,456,789'},{name:'할인',spec:'',qty:'',price:'-1,000,000'},{name:'로고',spec:'A4',qty:'1식',price:'300,000'}],vat:'in',memo:'계약금 50%\\n하늘은행 123-456-789012',sign:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='})`], ['미리보기', `T.click('see');await T.until(()=>document.getElementById('look').open)`], ['새 견적서', `T.click('look-x');T.click('clear');if(!document.querySelector('.qt-ceo').textContent.includes('황보아주긴이름')||document.getElementById('clear').textContent!=='공급자 정보까지 지우기')throw Error('공급자가 안 남음');document.getElementById('note').hidden=true`]],
  iou: [['이자를 넘김', `const f=k=>SheetUI.all().find(e=>e._f.k===k);f('amount').focus();document.execCommand('insertText',false,'1000만');f('rate').focus();document.execCommand('insertText',false,'24');f('due').focus();await T.until(()=>document.querySelector('.cv-tip'));if(!document.querySelector('#help .is-bad'))throw Error('이자 알림이 없음');document.querySelectorAll('.cv-tip button')[1].click();if(document.querySelector('[data-payrow]').hidden)throw Error('갚을 돈이 없음')`], ['나눠 갚기', `document.activeElement.blur();const a='서울특별시 성동구 아주긴이름의구름마을로 123길 45, 도구팡아파트 101동 1203호';SheetUI.set({v:1,amount:'123,456,789',rate:'4.6',lend:'2026년 12월 28일',way:'split',times:'24',first:'2027년 1월 25일',even:'all',late:'12',bank:'하늘은행 123-456-789012 황보아주긴이름을가진사람',more:'미리 갚아도 수수료는 없다. 이사하면 새 주소를 일주일 안에 알린다.',date:'2026년 12월 28일',a:{name:'황보아주긴이름을가진사람',birth:'',addr:a,phone:'010-2345-6789'},b:{name:'남궁바다나래별하늘',birth:'1998년 3월 4일',addr:a,phone:'010-1234-5678'},on:['plan','late','bank','more','rrn'],sign:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='});if(SheetUI.page.querySelectorAll('.iu-tr').length!==26)throw Error('갚는 표가 없음')`], ['미리보기', `T.click('see');await T.until(()=>document.getElementById('look').open)`]],
  'power-of-attorney': [['종이에서 일 고르기', `const f=[...document.querySelectorAll('.md-do .cv-f')];f[0].focus();await T.until(()=>document.querySelector('.cv-tip'));document.querySelectorAll('.cv-tip button')[0].click();if(document.querySelectorAll('.md-do').length!==3)throw Error('하는 일이 안 채워짐');if(!document.getElementById('help').textContent)throw Error('도움말이 없음')`], ['주민센터 서류', `document.querySelectorAll('#kinds button')[6].click();if(document.querySelectorAll('#help a').length!==3)throw Error('서식 고리가 없음')`], ['채운 것', `SheetUI.set({v:1,kind:'reg',who:'firm',what:'서울특별시 성동구 아주긴이름의구름마을로 123길 45, 도구팡아파트 101동 1203호',does:['소유권이전등기 신청','등기 신청의 취하와 보정, 등록면허세 납부와 환급금 수령에 관한 모든 일'],from:'2026년 12월 28일',until:'2027년 1월 31일',date:'2026년 12월 28일',a:{name:'남궁바다나래',addr:'서울특별시 성동구 아주긴이름의구름마을로 123길 45, 도구팡아파트 101동 1203호',phone:'010-2345-6789',rel:'직원'},b:{co:'주식회사 아주긴이름의물류회사',no:'123-45-67890',ceo:'김하늘',addr:'서울시 마포구 하늘로 12, 302호',phone:'02-123-4567'},to:'서울동부지방법원 성동등기소 귀중',sign:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',on:['term','to','rrn']})`]],
  resignation: [['사유 고르기', `const f=document.querySelectorAll('.rs-say .cv-f');f[0].focus();await T.until(()=>document.querySelector('.cv-tip'));document.querySelectorAll('.cv-tip button')[1].click();if(document.querySelector('.rs-ro').textContent!=='으로')throw Error('이직으로가 아님');await T.until(()=>document.querySelector('.cv-cal'))`], ['채운 것', `document.activeElement.blur();SheetUI.set({v:1,dept:'물류센터 입출고 관리팀',pos:'책임 매니저',name:'남궁바다나래',join:'2023년 3월 2일',birth:'1996년 8월 21일',why:'개인 사정에 따른 이사와 가족 돌봄',leave:'2027년 1월 31일',more:'남은 기간 동안 맡은 일을 빠짐없이 인계하겠습니다. '.repeat(3),date:'2026년 12월 28일',co:'주식회사 아주긴이름의물류회사',to:'대표이사 귀하',sign:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',face:'sans',on:['box','birth'],boxes:['담당','팀장','대표']})`], ['서명 창', `SheetUI.set({v:1,name:'김하늘'});document.querySelector('.rs-sign').click();await T.until(()=>document.getElementById('signer').open)`]],
  resume: [['다른 파일', `document.activeElement.blur();const b=document.querySelector('.cv-other');if(b.checkVisibility()){b.click();if(!T.see('hwp'))throw Error('파일 고르기가 안 뜸')}else if(!T.see('hwp'))throw Error('파일 단추가 없음')`], ['쓰는 중', `const f=[...document.querySelectorAll('.cv-item .cv-f')];f[0].focus();document.execCommand('insertText',false,'202303');f[1].focus();await T.until(()=>document.querySelector('.cv-tip'))`], ['채운 것', `document.activeElement.blur();const it=(a,b,does)=>({from:'2020.03',to:'2023.02',a,b,c:'졸업',does:does||['']});SheetUI.set({v:1,name:'남궁바다나래',role:'물류센터 입출고 관리와 안전 담당',birth:'1996.08.21',phone:'010-2345-6789',mail:'very.long.address.for.test@company-email.com',addr:'인천시 연수구 송도과학로 123번길 45, 6동 1203호',lead:'창고 두 곳의 입출고를 맡아 온 8년 차입니다. '.repeat(3),on:['career','edu','cert','lang','award','activity','army','skill','pr'],skill:'엑셀(피벗 테이블, 함수), 지게차',pr:'잘 부탁드립니다. '.repeat(20),career:[it('바른물류 인천 제2센터 냉장냉동 사업부','입출고팀 과장',['출고 오류를 월 40건에서 6건으로 줄였습니다','새 창고 이전을 하루 만에 마쳤습니다 '.repeat(4)]),it('한낮커피','창고 담당')],edu:[it('한빛대학교','산업공학과')],cert:[it('지게차운전기능사','한국산업인력공단')]})`], ['미리보기', `T.click('see');await T.until(()=>document.getElementById('look').open)`]],
  kdk: [['인원', `if(T.see('play'))T.click('edit');T.type('n','7');await T.until(()=>document.getElementById('sum').textContent.includes('7경기'))`], ['번호로 대진표', `T.click('make');await T.until(()=>T.see('play'));if(!document.getElementById('games').textContent.includes('7번'))throw Error('번호가 없음')`], ['명단', `T.click('edit');T.click('paste-open');T.type('names','김민수\\n박지훈\\n이수진\\n최영호\\n정미경\\n한동석\\n오세라\\n황보윤태식');T.click('paste-go');await T.until(()=>!document.getElementById('make').disabled)`], ['대진표', `T.click('make');await T.until(()=>T.see('play'));T.type('me','2')`], ['점수 창', `document.querySelector('#games [data-id]').click();await T.until(()=>document.getElementById('pad').open)`], ['순위', `document.querySelectorAll('#pad-k0 button')[6].click();document.querySelectorAll('#pad-k1 button')[3].click();T.click('pad-save');await T.until(()=>T.see('rank-box'))`]],
  'annual-leave': [['더 고르기', `document.querySelector('[data-seg=by] [data-v=year]').click();document.querySelector('details').open=true;T.type('hire','2026-05-31');T.type('used','2.5');T.type('quit','2027-05-30');T.type('pay','2,090,000')`], ['여러 명', `document.querySelector('[data-seg=who] [data-v=many]').click();T.type('list','김도구 2024-03-04\\n이연차 2025.7.1\\n황보휴가나무 20260915\\n박민수\\nChristopher Kim 1999-12-31\\n'+Array.from({length:20},(_,i)=>'직원'+i+' 2020-0'+(i%9+1)+'-11').join('\\n'))`], ['엑셀 저장', `T.click('excel');await T.until(()=>document.getElementById('made').textContent.includes('저장했어요'))`]],
  'character-count': [['글 넣음', `T.type('t','도구팡에서 글자수를 세어 보아요. '.repeat(80));T.type('m','1000')`]],
};
// 9MB 엔진을 받는 것은 --only hwp-edit로 부를 때만 본다
if (ONLY.includes('hwp-edit')) FILES['hwp-edit'] = [['새 문서', `await T.until(()=>!document.body.innerText.includes('준비하는 중'),40000);T.click('blank');await T.until(()=>!T.see('invite')&&!document.querySelector('[data-do=sign]').disabled,20000);T.paper()`], ['커서', `${CARET}`], ['찾기', `document.querySelector('[data-do=find]').click();await T.until(()=>T.see('p-find'))`], ['서명 창', `document.querySelector('[data-do=sign]').click();await T.until(()=>document.getElementById('signer').open)`]];
const STATES = { ...FILES, '*': [['접은 설명 펼침', `document.querySelectorAll('details').forEach(d=>d.open=true)`]] };

/** 쪽 안에서 도는 검사. 깨진 것을 [종류, 어디, 얼마] 목록으로 돌려준다 */
function inspect() {
  const out = [], W = document.documentElement.clientWidth, odd = document.body.innerText.match(/\[object \w+\]|\bundefined\b|\bNaN\b/);
  if (odd) out.push(['코드가 글자로 보임', odd[0], '']);
  const name = e => {
    const id = e.id ? '#' + e.id : '', cls = typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${e.tagName.toLowerCase()}${id}${cls}` + (e.textContent.trim() ? ` "${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}"` : '');
  };
  const seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return e.checkVisibility() && r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('[hidden],dialog:not([open])'); };
  const scrolls = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false; };
  const all = [...(document.querySelector('dialog[open]') || document.body).querySelectorAll('*')].filter(e => !e.closest('svg') || e.tagName === 'svg').filter(seen);

  if (document.documentElement.scrollWidth > W) out.push(['가로로 넘침', 'html', `${document.documentElement.scrollWidth - W}px`]);
  for (const e of all) {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if ((r.right > W + 1 || r.left < -1) && !scrolls(e) && s.position !== 'fixed') out.push(['화면 밖으로 나감', name(e), `${Math.round(Math.max(r.right - W, -r.left))}px`]);
    const text = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
    if (/^(BUTTON|A|LABEL|SPAN|STRONG|EM|H1|H2|H3|TH|TD|DT|DD|P|SELECT|OUTPUT)$/.test(e.tagName) && text) {
      if (/hidden|clip/.test(s.overflowX) && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 1) out.push(['글자가 잘림', name(e), `${e.scrollWidth - e.clientWidth}px`]);
      if (s.overflowX === 'visible' && s.display !== 'inline' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(['글자가 칸 밖으로 나감', name(e), `${e.scrollWidth - e.clientWidth}px`]);
    }
    const lines = () => { const tops = [], walk = document.createTreeWalker(e, 4); for (let n; n = walk.nextNode();) if (n.data.trim()) { const q = document.createRange(); q.selectNode(n); for (const b of q.getClientRects()) if (b.width > 1 && !tops.some(t => Math.abs(t - b.top) < 9)) tops.push(b.top); } return tops.length; };
    if (e.matches('.ds-button:not(.tool-btn),.step-set button') && lines() > 1) out.push(['단추 글자가 두 줄', name(e), '']);
    if (e.matches('.tool strong,.job') && lines() > 2) out.push(['이름이 세 줄 이상', name(e), '']);
    // 상자 밖으로: 가장 가까운 상자의 안쪽보다 튀어나온 것
    const box = e.parentElement?.closest('.result,.drop,.unit,.seg:not(.is-list,.is-wrap),.signer,.toast,.kdk-mine,.cup-game,.vs-win,.tips button,.ds-banner,td,th');
    if (box && s.position !== 'absolute' && s.position !== 'fixed' && !box.matches('.is-app')) {
      let cut = false; for (let p = e.parentElement; p && p !== box.parentElement; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) { cut = true; break; }
      const q = box.getBoundingClientRect(); if (!cut && (r.right > q.right + 1 || r.left < q.left - 1)) out.push(['상자 밖으로 나감', `${name(e)} (상자 ${name(box).split(' ')[0]})`, `${Math.round(Math.max(r.right - q.right, q.left - r.left))}px`]);
    }
    if (e.matches('select')) {
      const c = document.createElement('canvas').getContext('2d'); c.font = s.font;
      const need = c.measureText(e.selectedOptions[0]?.text || '').width + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight);
      if (need > r.width + 1) out.push(['고른 글자가 잘림', name(e).slice(0, 40), `${Math.round(need - r.width)}px`]);
    }
    if (e.matches('input:not([type=checkbox],[type=range],[type=file],[type=color],[type=radio])')) {
      const c = document.createElement('canvas').getContext('2d'); c.font = s.font;
      const say = e.value || e.placeholder, arrows = e.type === 'number' && s.appearance !== 'textfield' ? 16 : 0; // 숫자 칸은 오른쪽의 위아래 화살표 자리만큼 좁다
      const need = c.measureText(say).width + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + arrows;
      if (need > r.width + 1) out.push(['칸 글자가 잘림', `${name(e)} "${say.slice(0, 20)}"`, `${Math.round(need - r.width)}px`]);
    }
    // 도구 줄처럼 낮은 줄에 든 단추와 칸이 위아래로 잘렸는지
    if (e.matches('button,input:not([type=file]),select,.sizer')) for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowY === 'visible') continue; const q = p.getBoundingClientRect(); if (q.height > 90) break;
      const off = Math.max(q.top - r.top, r.bottom - q.bottom); if (off > .9) { out.push(['위아래가 잘림', name(e), `${off.toFixed(1)}px`]); break; }
    }
    if (W < 768 && e.matches('button,a.ds-button,select,summary,input:not([type=checkbox],[type=file],[type=radio],[type=color])') && (r.height < 32 || r.width < 32)) out.push(['누르기 작음', name(e), `${Math.round(r.width)}×${Math.round(r.height)}`]);
  }
  // 글자끼리 겹침: 글자를 바로 품은 것들의 실제 글자 상자를 견준다. …으로 줄였거나 스크롤 상자에 가린 글자는 보이는 데까지만 본다
  const texts = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('.sheet,.view,canvas')).slice(0, 700).map(e => {
    const boxes = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).flatMap(n => { const q = document.createRange(); q.selectNode(n); return [...q.getClientRects()]; });
    // 스크롤 상자 안에 가려진 글자는 보이는 만큼만 본다
    let cut = boxes.map(b => ({ left: b.left, right: b.right, top: b.top, bottom: b.bottom })); for (let p = e; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const q = p.getBoundingClientRect(); cut = cut.map(b => ({ left: Math.max(b.left, q.left), right: Math.min(b.right, q.right), top: Math.max(b.top, q.top), bottom: Math.min(b.bottom, q.bottom) })).filter(b => b.right > b.left && b.bottom > b.top); }
    return { e, boxes: cut };
  });
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < Math.min(texts.length, i + 40); j++) {
    const a = texts[i], b = texts[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    if (a.boxes.some(p => b.boxes.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 6)) && ![a.e, b.e].some(e => e.closest('.peek,.is-sticky,.bar-top,.cv-save,[style*=absolute]') || getComputedStyle(e).position === 'fixed')) out.push(['글자가 겹침', `${name(a.e)} ↔ ${name(b.e)}`, '']);
  }
  const once = new Set();
  return out.filter(o => { const k = o.join('|'); return !once.has(k) && once.add(k); });
}

const server = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(SITE, p === '/' ? 'index.html' : path.extname(p) ? p : p + '.html');
  if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const HOST = `http://127.0.0.1:${server.address().port}`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-check-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--host-resolver-rules=MAP *.googlesyndication.com 127.0.0.1:9, MAP *.cloudflareinsights.com 127.0.0.1:9, MAP *.doubleclick.net 127.0.0.1:9', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((ok, no) => {
  let log = ''; chrome.stderr.on('data', d => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
  chrome.on('exit', () => no(new Error('크롬이 뜨지 않음: ' + log.slice(0, 300)))); setTimeout(() => no(new Error('크롬이 15초 안에 뜨지 않음')), 15000);
});
const sock = new WebSocket(ws), wait = new Map(); let id = 0;
await new Promise(r => sock.onopen = r);
// 물어보는 창(confirm)이 뜨면 '확인'을 눌러 멈추지 않게 한다
sock.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true }, d.sessionId).catch(() => {}); if (d.id && wait.has(d.id)) { const [ok, no] = wait.get(d.id); wait.delete(d.id); d.error ? no(new Error(d.error.message)) : ok(d.result); } };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const me = ++id, t = setTimeout(() => { wait.delete(me); no(new Error(`25초 동안 답이 없음: ${method}`)); }, 25000); wait.set(me, [v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }]); sock.send(JSON.stringify({ id, method, params, sessionId })); });

const pages = fs.readdirSync(SITE).filter(f => f.endsWith('.html') && f !== '404.html').map(f => f.replace('.html', '')).filter(p => !ONLY.length || ONLY.includes(p));
const bad = [], queue = pages.flatMap(p => WIDTHS.map(w => [p, w]));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

async function worker() {
  // 동시에 도는 창끼리, 앞뒤 쪽끼리 저장한 내용을 이어받지 않게 창마다 따로 열고 쪽마다 비운다
  const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true, browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cmd = (m, p) => send(m, p, sessionId), run = async (code) => { const r = await cmd('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await cmd('Page.enable'); await cmd('Emulation.setFocusEmulationEnabled', { enabled: true }); await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  while (queue.length) {
    const [p, w] = queue.shift();
    await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: w < 768 ? 780 : 900, deviceScaleFactor: 1, mobile: w < 768 });
    await cmd('Page.navigate', { url: 'about:blank' }); // 떠날 때 저장하는 쪽이 있어 먼저 비운 쪽으로 옮긴다
    await cmd('Storage.clearDataForOrigin', { origin: HOST, storageTypes: 'local_storage,indexeddb' }); await cmd('Page.navigate', { url: `${HOST}/${p === 'index' ? '' : p}` });
    for (let i = 0; i < 100; i++) { await sleep(40); if (await run(`location.href!=='about:blank'&&document.readyState==='complete'`).catch(() => false)) break; }
    await run(`Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,4000))]).then(()=>1)`); await sleep(150);
    for (const [say, code] of [['', ''], ...(SOME.includes(w) ? STATES[p] || [] : []), ...STATES['*']]) {
      if (code) { await run(`(async()=>{${KIT}${code}})()`).catch(e => bad.push([p, w, say, '누르다 오류', e.message.slice(0, 140).replace(/\s+/g, ' '), ''])); await sleep(200); }
      for (const o of await run(`(${inspect})()`)) bad.push([p, w, say, ...o]);
      if (SHOTS && say !== '접은 설명 펼침') {
        const h = Math.min(4000, await run('document.documentElement.scrollHeight'));
        const { data } = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
        fs.writeFileSync(path.join(SHOTS, `${p}-${w}${say ? '-' + say : ''}.jpg`), Buffer.from(data, 'base64'));
      }
    }
  }
}
try { await Promise.all(Array.from({ length: 8 }, worker)); }
finally { chrome.kill(); server.close(); sock.close(); await sleep(300); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }

// 같은 문제는 폭을 묶어 한 줄로
const lines = new Map();
for (const [p, w, say, kind, where, much] of bad) { const k = `${p}|${kind}|${where.replace(/"[^"]*"/g, '')}`; const l = lines.get(k) || { p, kind, where, w: new Set(), much }; l.w.add(w); l.n = (l.n || new Set()).add(where); if (say) l.say ??= say; lines.set(k, l); }
const list = [...lines.values()].sort((a, b) => a.p.localeCompare(b.p) || a.kind.localeCompare(b.kind));
console.log(`쪽 ${pages.length} × 폭 ${WIDTHS.join('·')}`);
for (const l of list) console.log(`- /${l.p === 'index' ? '' : l.p} [${[...l.w].join(',')}] ${l.kind}: ${l.where} ${l.much}${l.n.size > 1 ? ` 외 ${l.n.size - 1}곳` : ''}${l.say ? ` (${l.say})` : ''}`);
console.log(list.length ? `문제 ${list.length}개` : '문제 없음');
// 크롬이 늦게 닫혀도 기다리지 않고 끝낸다
process.exit(list.length ? 1 : 0);
