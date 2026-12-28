const fs = require('fs'), path = require('path');
const NAME = '도구팡', BASE = 'https://tool.pangpang.me';
// 옛 주소로 온 사람을 같은 페이지의 새 주소로 보낸다.
const MOVED = `<script>if(location.hostname==='bueopsem.pages.dev')location.replace('${BASE}'+location.pathname+location.search+location.hash)</script>`;
// 애드센스 게시자 ID(예: 'ca-pub-1234567890123456'). 넣고 다시 만들면 광고 코드, ads.txt, 개인정보처리방침 문구가 함께 바뀐다.
const ADSENSE = 'ca-pub-6716045273843042';
// 방문 수(Cloudflare Web Analytics). 공개 주소에서만 세고, 개인정보처리방침에서 '세지 않기'를 켠 브라우저는 뺀다. 토큰은 공개용이다
const COUNT = `<script>try{if(location.hostname==='${new URL(BASE).hostname}'&&!localStorage.getItem('nocount')){const s=document.createElement('script');s.type='module';s.src='https://static.cloudflareinsights.com/beacon.min.js';s.dataset.cfBeacon='{"token":"5076fffdf3044a98a0cee004a66419a9"}';document.body.append(s)}}catch(e){}</script>`;
if (ADSENSE && !/^ca-pub-\d{16}$/.test(ADSENSE)) throw new Error('애드센스 게시자 ID 형식을 확인하세요');
const TOOLS = [
  ['/resume', '이력서 만들기', '종이에 바로 쓰고 PDF·한글·워드로', '서식', 'resume', '이력서 양식 다운로드 무료 한글 hwp pdf word 워드 알바 이력서 경력 신입 자기소개서 사이트 작성 템플릿 입사지원서 cv resume'],
  ['/resignation', '사직서 만들기', '사유와 날짜만 고르고 서명까지', '서식', 'resign', '사직서 양식 다운로드 무료 한글 hwp word pdf 엑셀 퇴직원 퇴사 사유 예시 일신상의 사유 권고사직 이직 쓰는 법 문구 퇴사일 서명 도장 알바'],
  ['/power-of-attorney', '위임장 만들기', '맡길 일만 고르고 서명까지', '서식', 'mandate', '위임장 양식 다운로드 무료 한글 hwp word pdf 작성법 쓰는 법 예시 자동차 이전등록 명의이전 부동산 계약 등기 은행 법인 회사 대리인 위임인 수임인 인감 도장 서명 총회 수령'],
  ['/cover-letter', '자기소개서 쓰기', '문항마다 글자 수를 세며 쓰기', '서식', 'cover', '자기소개서 양식 다운로드 무료 한글 hwp word 워드 pdf 자소서 양식 분량 글자수 세기 알바 신입 경력 문항 지원동기 성장과정 성격의 장단점 입사 후 포부 입사지원서'],
  ['/quotation', '견적서 만들기', '합계는 저절로, 엑셀로도 저장', '서식', 'quote', '견적서 양식 다운로드 무료 엑셀 excel xlsx 한글 hwp word 워드 pdf 인테리어 공사 비교견적서 견적서 만들기 프로그램 작성법 부가세 별도 포함 한글 금액 공급자 도장 프리랜서 개인사업자 거래'],
  ['/iou', '차용증 만들기', '이자와 갚는 날을 계산해 넣기', '서식', 'iou', '차용증 양식 다운로드 무료 한글 hwp pdf word 워드 가족간 가족 부모 자녀 무이자 쓰는 법 작성법 공증 한글 금액 이자 이자율 이자 계산기 원금 분할 상환 금전소비대차계약서 돈 빌려줄 때 각서'],
  ['/hwp-edit', '한글파일 편집·서명', '열어서 고치고 서명이나 도장 넣기', 'PDF·한글파일', 'write', '한글 뷰어 편집기 사인 싸인 도장 날인 신청서 동의서 계약서 hwp hwpx 수정 한글문서 한컴 작성 뷰어 열기 보기 새 문서 만들기 표 찾아 바꾸기 온라인 에디터 아래아한글'],
  ['/hwp-to-pdf', '한글파일 PDF 변환', 'hwp와 hwpx를 PDF로', 'PDF·한글파일', 'hwp', 'hwp hwpx pdf 한글문서 한컴 변환 뷰어 열기 보기 아래아한글'],
  ['/hwpx-to-hwp', 'HWPX HWP 변환', 'hwpx와 hwp를 서로 바꾸기', 'PDF·한글파일', 'swap', 'hwpx to hwp 한글 파일 확장자 변경 바꾸기 변환기 호환 안 열림 구버전 한컴 아래아한글'],
  ['/pdf-merge', 'PDF 합치기', '한글 파일, 사진, PDF를 한 파일로', 'PDF·한글파일', 'files', '한글 hwp hwpx 사진 jpg png heic 변환 pdf로 이력서 포트폴리오 자격증 증명서 압축 병합 채용 생활기록부'],
  ['/pdf-edit', 'PDF 편집·서명', 'PDF에 글자와 서명을 넣고 고치기', 'PDF·한글파일', 'edit', 'pdf 편집기 수정 글자 넣기 텍스트 추가 고치기 서명 도장 형광펜 가리기 모자이크 체크 필기 작성 에디터'],
  ['/pdf-compress', 'PDF 용량 줄이기', '글자는 그대로 두고 사진만 줄이기', 'PDF·한글파일', 'zip', 'pdf 압축 크기 줄이기 용량 축소 10mb 5mb 메일 첨부 제출 스캔 hwp 한글'],
  ['/pdf-split', 'PDF 나누기·페이지 정리', '쪽을 골라 나누고 지우고 순서 바꾸기', 'PDF·한글파일', 'split', 'pdf 분할 추출 페이지 삭제 회전 순서 바꾸기 자르기 쪼개기 분리'],
  ['/pdf-password', 'PDF 비밀번호 해제·설정', '아는 비밀번호로 풀거나 새로 걸기', 'PDF·한글파일', 'locked', 'pdf 비밀번호 풀기 없애기 제거 삭제 암호 잠금 해제 설정 걸기 암호화 보안 모바일 아이폰 명세서 급여명세서'],
  ['/pdf-to-word', 'PDF 워드 변환', '표와 문단을 살려 고칠 수 있는 파일로', 'PDF·한글파일', 'word', 'pdf word docx doc 문서 변환기 워드로 바꾸기 편집 수정 텍스트 추출 글자 표 피디에프'],
  ['/pdf-to-jpg', 'PDF JPG 변환', 'PDF와 한글 파일을 그림으로', 'PDF·한글파일', 'image', 'pdf 이미지 png 사진 그림 변환 고화질 캡처 hwp hwpx 한글'],
  ['/salary', '2027 연봉 실수령액 계산기', '연봉이나 월급을 넣으면 통장에 들어오는 돈', '급여·세금', 'pay', '실수령액 계산기 연봉 월급 세후 세전 실수령 급여 4대보험 국민연금 건강보험 장기요양 고용보험 소득세 간이세액표 공제 연봉표 최저임금'],
  ['/year-end-tax', '연말정산 계산기 2026년 귀속', '카드·월세·의료비를 넣으면 돌려받을 돈', '급여·세금', 'back', '2027 연말정산 환급금 미리보기 모의계산 홈택스 국세청 간소화 13월의 월급 소득공제 세액공제 신용카드 체크카드 의료비 교육비 월세 연금저축 irp 부양가족 인적공제 기부금 고향사랑 결정세액 총급여 엑셀 양식 자동계산'],
  ['/annual-leave', '연차 계산기', '입사일을 넣으면 남은 연차와 다음 연차', '급여·세금', 'leave', '연차 발생 기준 연차 개수 회계연도 입사일 기준 월차 1년 미만 연차수당 퇴사 연차 정산 휴가 관리대장 엑셀 양식 직원 근태 annual leave 2027'],
  ['/weekly-holiday-pay', '주휴수당 계산기 2027', '알바 주휴수당과 예상 월급', '급여·세금', 'clock', '주휴수당 포함 시급 알바 월급 계산기 최저시급 최저임금 급여 야간수당 연장수당 15시간 미만 결근 단시간 근로자 요일별 근무시간 4대보험 3.3 실수령액 2026'],
  ['/freelancer-tax', '프리랜서 3.3% 계산기', '입금액, 거꾸로 계약 금액, 5월 환급까지', '급여·세금', 'wallet', '2.2 세금 원천징수 사업소득 종합소득세 외주 환급 역산 세전 세후 단순경비율 알바 강사 3.3 떼기 전'],
  ['/other-income-tax', '기타소득 8.8% 계산기', '원고료, 강연료, 상금에서 떼는 세금', '급여·세금', 'receipt', '세금 원고료 강연료 인세 자문료 원천징수 필요경비 상금 경품 제세공과금 22 4.4 역산 환급 종합소득세'],
  ['/tournament', '토너먼트 대진표 만들기', '부전승 자동, 한글·엑셀 양식까지', '대진표', 'cup', '토너먼트 대진표 양식 생성기 프로그램 엑셀 한글 hwp 4강 8강 16강 32강 부전승 시드 랜덤 뽑기 대진표 짜기 사이트 체육대회 대회 결승 준결승 풋살 탁구 배드민턴 게임'],
  ['/league', '리그전 대진표 만들기', '라운드 순서와 순위표, 엑셀 자동 계산', '대진표', 'grid', '리그전 대진표 양식 풀리그 대진표 만들기 엑셀 한글 hwp 4팀 5팀 6팀 7팀 8팀 10팀 짜기 작성법 프로그램 탁구 축구 풋살 족구 승점 득실 순위표 계산'],
  ['/group-stage', '조별리그 대진표 만들기', '조 추첨부터 결선 토너먼트까지', '대진표', 'pools', '조별리그 대진표 프로그램 양식 엑셀 한글 랜덤 조 편성 조 추첨 조편성 예선 본선 결선 토너먼트 16강 8강 와일드카드 축구 풋살 족구 배드민턴 탁구 대회'],
  ['/double-elimination', '더블 엘리미네이션 대진표', '두 번 지면 탈락, 패자조 자동 연결', '대진표', 'twocup', '더블 엘리미네이션 대진표 만들기 더블엘리 패자조 승자조 4팀 8팀 16팀 패자부활전 브래킷 게임 대회 스타 롤 철권 당구 팔씨름 이중 토너먼트 엑셀 양식'],
  ['/badminton', '배드민턴 대진표 만들기', '남복·여복·혼복, 급수, 늦참까지', '대진표', 'shuttle', '배드민턴 대진표 프로그램 어플 양식 복식 남복 여복 혼복 급수 코트 배정 자동 매칭 월례대회 정모 동호회 클럽 민턴 게임판'],
  ['/kdk', 'KDK 대진표', '명단을 넣으면 복식 대진과 순위까지', '대진표', 'court', 'kdk 대진표 만들기 테니스 대진표 복식 대진표 배드민턴 탁구 피클볼 3게임 4게임 월례대회 동호회 클럽 정모 순위 점수 매니저 프로그램 어플'],
  ['/ladder', '사다리타기', '이름을 넣고 당첨, 순서, 팀을 뽑기', '뽑기', 'ladder', '사다리게임 사다리 게임 만들기 온라인 사이트 링크 공유 랜덤 뽑기 제비뽑기 추첨기 당첨 순서 정하기 팀 나누기 조 짜기 당번 자리 뽑기 복불복 이름 뽑기'],
  ['/omok', '오목', '컴퓨터와 두기, 한 화면에서 둘이 두기', '게임', 'omok', '오목 게임 하기 무료 온라인 ai 컴퓨터 대전 2인용 1인용 렌주룰 33 금지 바둑 보드게임 사이트'],
  ['/chess', '체스', '컴퓨터와 두기, 한 화면에서 둘이 두기', '게임', 'chess', '체스 게임 하기 무료 온라인 ai 컴퓨터 대결 혼자 두기 2인용 연습 사이트 규칙 두는 법 체스판'],
  ['/sudoku', '스도쿠', '바로 풀기, 문제 인쇄, 내 문제 풀이', '게임', 'sudoku', '스도쿠 프린트 인쇄 pdf 초급 중급 고급 최고급 문제 문제집 풀이 사이트 답 게임 하기 무료 온라인 퍼즐 숫자'],
  ['/typing', '타자연습', '타수 재기, 자리 연습, 긴 글, 지하철 노선', '게임', 'type', '타자연습 게임 사이트 무료 한글 영어 타자 속도 측정 타수 분당 지하철 타자연습 지하철역 노선도 타이핑 산성비 낱말 단어 자판 키보드 핸드폰 휴대폰'],
  ['/pinball', '핀볼 뽑기', '이름을 넣고 구슬을 굴려 1등, 꼴찌, 순서 정하기', '뽑기', 'pinball', '핀볼 룰렛 핀볼뽑기 핀볼 추첨기 제비뽑기 구슬 뽑기 구슬 굴리기 레이스 마블 내기 순서 정하기 랜덤 뽑기 경품 추첨 이름 뽑기 녹화 온라인 링크'],
  ['/wheel', '돌림판 돌리기', '항목을 넣고 돌려서 하나 뽑기', '뽑기', 'wheel', '룰렛 돌리기 만들기 돌림판 만들기 랜덤 뽑기 추첨기 경품 추첨 이름 뽑기 점심 메뉴 추천 제비뽑기 발표자 벌칙 온라인 링크'],
  ['/audio-converter', '음원 파일 변환기', 'WAV, M4A, WMA를 MP3로. 형식을 골라 바꾸기', '파일 변환', 'sound', 'wav mp3 변환 m4a mp3 변환 wma flac ogg aac opus aiff amr m4r 벨소리 음악 오디오 녹음 확장자 변환 프로그램 사이트 무료 wav mp4'],
  ['/video-converter', '동영상 파일 변환기', 'MOV, AVI, WMV를 MP4로, 영상을 GIF로', '파일 변환', 'clip', 'mov mp4 변환 avi mp4 변환 wmv mkv webm ts flv 3gp gif 움짤 만들기 mp4 gif 변환 비디오 인코딩 인코더 확장자 변환 프로그램 사이트 무료'],
  ['/image-converter', '사진 파일 변환기', 'HEIC, WEBP, PNG를 JPG로. 여러 장 한꺼번에', '파일 변환', 'pictures', 'heic jpg 변환 webp jpg 변환 png jpg 변환 이미지 변환 그림 avif tiff tif psd svg bmp gif ico 아이콘 파비콘 jfif 확장자 변환 일괄 아이폰 사이트 무료'],
  ['/document-converter', '문서 파일 변환기', '한글파일, PDF, 워드, 사진을 서로', '파일 변환', 'folder', '문서 변환 hwp pdf 변환 hwpx hwp pdf 워드 word docx pdf jpg png 사진 pdf 변환 한글 확장자 변환 사이트 무료'],
  ['/video-compress', '동영상 용량 줄이기', '원하는 MB에 맞춰 mp4로', '사진·동영상', 'video', '동영상 압축 비디오 영상 용량 축소 크기 mp4 mov 아이폰 갤럭시 카톡 메일 첨부 mb 맞추기 자르기 소리 없애기 사이트 무료 대용량 워터마크 없이'],
  ['/video-to-mp3', '동영상 MP3 변환', '영상에서 소리만 꺼내 MP3로', '사진·동영상', 'mp3', 'mp4 mp3 변환 음원 추출 소리 추출 m4a mp3 변환 녹음 파일 변환 wav 벨소리 자르기 변환기 사이트 무료 대용량 mov webm'],
  ['/calendar', '2027 달력 만들기', '공휴일이 든 달력을 PDF·엑셀·한글파일로', '달력·글·QR', 'cal', '2027년 달력 무료 다운로드 공휴일 대체공휴일 음력 절기 인쇄 출력 a4 a3 pdf 엑셀 한글파일 hwp 이미지 사진 달력 제작 탁상 벽걸이 월별 연간 일정표 플래너'],
  ['/remove-background', '사진 배경 지우기', '원본 크기 그대로, 여러 장도 한꺼번에', '사진·동영상', 'cut', '배경 제거 누끼 따기 배경 없애기 투명 png 흰 배경 증명사진 배경색 바꾸기 상품 사진 사이트 무료 고화질 remove bg'],
  ['/photo-merge', '사진 합치기', '이어 붙이거나 격자로, 캡처는 겹친 곳을 빼고', '사진·동영상', 'join', '사진 이어붙이기 이어 붙이기 여러장 한장으로 콜라주 분할 격자 카톡 캡처 스크린샷 이어붙이기 세로 가로 긴 이미지 사이트 무료 어플'],
  ['/photo-resize', '사진 용량 줄이기', '원하는 KB에 맞춘 JPG', '사진·동영상', 'photo', '증명사진 여권사진 크기 조절 자르기 압축 원서접수 heic jpg png webp 변환 픽셀 200kb 100kb 50kb'],
  ['/character-count', '글자수 세기', '공백 포함·제외와 나이스 바이트', '달력·글·QR', 'count', '글자수 바이트 byte 자소서 자기소개서 생기부 세특 나이스 neis 공백'],
  ['/qr-code', 'QR코드 만들기', '링크·와이파이·명함 QR, 유효기간 없음', '달력·글·QR', 'qr', 'qr 큐알코드 생성기 링크 url 와이파이 wifi 명함 연락처 로고 메뉴판 인쇄 svg'],
  ['/ad-disclosure', '공정위 문구 생성기', '협찬·제휴 글에 넣을 문구와 이미지 만들기', '가게·부업', 'mega', '협찬 광고 표시 제휴 쿠팡파트너스 인스타 블로그 유튜브 대가성 체험단'],
  ['/price-margin', '판매가·마진율 계산기', '할인해도 남는지, 여러 상품은 엑셀로', '가게·부업', 'tag', '마진 원가 이익 수수료 가격 스마트스토어 쿠팡 마진율 계산기 엑셀 마진표 양식 손익분기 할인율 부가세 네이버 수수료'],
  ['/kmong-fee', '크몽 수수료 계산기', '남는 돈과 팔아야 할 금액', '가게·부업', 'store', '수익금 재능 외주 수수료율 계산 역산 패키지 시급'],
  ['/online-sales-report', '통신판매업 신고 면제 확인', '온라인 판매 신고 대상인지 확인', '가게·부업', 'shield', '통신판매 사업자 간이과세자 스마트스토어 쇼핑몰 온라인'],
  ['/nutrition-label-check', '영양성분표시 의무대상 확인', '내 식품이 대상인지, 언제부터인지 확인', '가게·부업', 'nutrition', '영양표시 식품 표시사항 칼로리 떡 소스 김치'],
  ['/allergy-label', '알레르기 표시 문구 만들기', '원재료에서 알레르기 표시 대상 찾기', '가게·부업', 'alert', '알러지 알레르겐 식품 표시사항 원재료 함유'],
];
const ICONS = {
  see: '<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.500 8.500a5 5 0 0 1 0 7"/><path d="M18.500 5.500a9 9 0 0 1 0 13"/>', mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/>',
  next: '<path d="m12 5 7 7-7 7"/><path d="M5 12h14"/>',
  star: '<path d="m12 3 2.800 5.700 6.200.900-4.500 4.400 1.100 6.200L12 17.300l-5.600 2.900 1.100-6.200L3 9.600l6.200-.900z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', page: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/><path d="M12.500 12v6M9.500 15h6"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  bold: '<path d="M7 5h6a3.500 3.500 0 0 1 0 7H7z"/><path d="M7 12h7a3.500 3.500 0 0 1 0 7H7z"/>', italic: '<path d="M19 4h-9M14 20H5M15 4 9 20"/>', underline: '<path d="M6 4v6a6 6 0 0 0 12 0V4"/><path d="M4 20h16"/>',
  aleft: '<path d="M4 6h16M4 12h10M4 18h14"/>', acenter: '<path d="M4 6h16M7 12h10M5 18h14"/>', aright: '<path d="M4 6h16M10 12h10M6 18h14"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M12 4v16"/>', find: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  drop: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.400-3.400a2.100 2.100 0 1 1 3 3L18 9l.400.400a2.100 2.100 0 1 1-3 3l-3.800-3.800a2.100 2.100 0 1 1 3-3z"/>',
  move: '<path d="m4 4 7 17 2.500-7.500L21 11z"/>', text: '<path d="M5 7V5h14v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
  fix: '<path d="M4 7V5h10v2"/><path d="M9 5v12"/><path d="M7 17h4"/><path d="m14 19 6-6"/><path d="M13 20.500 14 19l1 1z"/>',
  mark: '<path d="m9 11-5 5v3h5l3-3"/><path d="m9 11 8-8 4 4-9 9z"/><path d="M14 21h7"/>', hide: '<rect x="3" y="7" width="18" height="10" rx="1" fill="currentColor"/>',
  pen: '<path d="M17 3a2.800 2.800 0 1 1 4 4L7.500 20.500 2 22l1.500-5.500z"/><path d="m15 5 4 4"/>', sign: '<path d="M3 16c3-8 6-12 7-9s-4 9-2 9 3-5 5-5 0 4 2 4 2-1 5-1"/><path d="M3 21h18"/>',
  picture: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.500" cy="9.500" r="1.500"/><path d="m21 16-5-5L6 20"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', minus: '<path d="M5 12h14"/>', trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="m6 7 1 13h10l1-13"/>',
  clock: '<path d="M16 14v2.2l1.6 1"/><path d="M16 2v4"/><path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M3 10h5"/><path d="M8 2v4"/><circle cx="16" cy="16" r="6"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  turn: '<path d="M21 12a9 9 0 1 1-9-9c2.520 0 4.930 1 6.740 2.740L21 8"/><path d="M21 3v5h-5"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  erase: '<path d="M21 5H9l-6 7 6 7h12z"/><path d="m12 9 6 6M18 9l-6 6"/>', bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  save: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  forward: '<path d="m12 5 7 7-7 7"/><path d="M5 12h14"/>',
  right: '<path d="m9 18 6-6-6-6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  play: '<path d="m7 5 12 7-12 7z"/>', fast: '<path d="m5 6 7 6-7 6zM13 6l7 6-7 6z"/>', skip: '<path d="m5 5 10 7-10 7z"/><path d="M19 5v14"/>', film: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 11 6-4v10l-6-4"/>', roll: '<path d="M21 12a9 9 0 1 1-3-6.700L21 8"/><path d="M21 3v5h-5"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>', send: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>', full: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>', mix: '<path d="M3 7h3.500a4 4 0 0 1 3.300 1.700l4.400 6.600a4 4 0 0 0 3.300 1.700H21M3 17h3.500a4 4 0 0 0 3.300-1.700M14.200 8.700A4 4 0 0 1 17.500 7H21"/><path d="m18 4 3 3-3 3M18 14l3 3-3 3"/>',
  yes: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>', no: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/>', alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
};
const icon = (n, size = 'medium', cls = '') => `<span class="ds-system-icon ds-system-icon--${size} ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor">${ICONS[n]}</svg></span>`;
// 도구 그림: 마이크로소프트 Fluent UI System Icons의 컬러 아이콘(MIT). 파일은 site/i/. 직접 그린 그림을 쓰지 않는다
const ART = {
  pay: 'coin_multiple',
  back: 'receipt',
  leave: 'beach',
  cal: 'calendar',
  hwp: 'document_text',
  cover: 'person_feedback',
  quote: 'text_bullet_list_square',
  iou: 'savings',
  swap: 'arrow_sync',
  write: 'document_edit',
  resume: 'contact_card',
  resign: 'mail',
  mandate: 'shield_checkmark',
  files: 'document_add',
  zip: 'arrow_square_down',
  split: 'content_view',
  edit: 'clipboard_text_edit',
  image: 'image',
  locked: 'document_lock',
  word: 'document',
  count: 'text_edit_style',
  photo: 'camera',
  cut: 'scan_person',
  video: 'video',
  mp3: 'headphones',
  join: 'board',
  sound: 'data_bar_vertical_ascending',
  clip: 'fast_forward_circle',
  pictures: 'paint_brush',
  folder: 'document_folder',
  cup: 'trophy',
  grid: 'table',
  pools: 'people_team',
  twocup: 'reward',
  shuttle: 'people_interwoven',
  court: 'people_community',
  ladder: 'org',
  pinball: 'circle_multiple_hint_checkmark',
  omok: 'puzzle_piece',
  sudoku: 'number_symbol_square',
  chess: 'apps',
  type: 'text_edit_style',
  wheel: 'data_pie',
  mega: 'megaphone_loud',
  qr: 'search_visual',
  nutrition: 'food',
  alert: 'error_circle',
  tag: 'chart_multiple',
  shield: 'shield_checkmark',
  store: 'building_store',
  wallet: 'briefcase',
  receipt: 'mic',
  clock: 'clock_alarm',
};
// 도구 한 칸. find는 첫 화면에서 찾을 때 쓰는 말을 붙인다
const art = (n, cls = '', size = 32) => { if (!ART[n]) throw new Error('도구 그림 없음: ' + n); return `<img class="tool-icon${cls}" src="/i/${ART[n]}.svg" width="${size}" height="${size}" alt="">`; };
const link = (t, find = false) => `<li${find ? ` data-s="${[t[1], t[2], t[3].includes('·') ? '' : t[3], t[5]].join(' ').replace(/\s/g, '').toLowerCase()}"` : ''}><a class="tool" href="${t[0]}">${art(t[4])}<span class="tool-body"><strong>${t[1].replaceAll('·', '\u2060·<wbr>')}</strong></span></a></li>`;
const GROUPS = [...new Set(TOOLS.map(t => t[3]))];
const field = (id, label, control, hint = '') => `<div class="ds-field ds-field--full"><div class="ds-field-label-row"><label class="ds-field-label" for="${id}">${label}</label></div>${control}${hint}</div>`;
// 이름 끝의 (원), (KB) 같은 단위는 칸 안 오른쪽에 보인다. 원은 1,000처럼 쉼표를 찍는다
const number = (id, label, attrs, chips = [], after = '') => {
  const [, name, unit] = /^(.*?)(?: \((원|%|KB|MB|시간|일)\))?$/.exec(label), won = unit === '원';
  const box = won ? `<input class="ds-input ds-input--large" id="${id}" type="text" autocomplete="off" data-money ${attrs.replace(/\b(min|max)=/g, 'data-$1=').replace(/value="(\d+)"/, (_, v) => `value="${Number(v).toLocaleString('ko-KR')}"`)}>` : `<input class="ds-input ds-input--large" id="${id}" type="number" ${attrs}>`;
  return field(id, name, unit ? `<span class="unit">${box}<span>${unit}</span></span>` : box, (chips.length ? `<div class="chips">${chips.map(c => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-for="${id}" data-value="${c[0]}">${c[1]}</button>`).join('')}</div>` : '') + after);
};
// 고를 것이 6개까지면 펼쳐서 단추로 보인다. 값은 숨긴 select가 가진다. 짧으면 나란히, 길면 한 줄에 하나씩
const select = (id, label, options) => {
  const list = [...options.matchAll(/<option value="([^"]*)"( selected)?>([^<]*)<\/option>/g)], long = Math.max(0, ...list.map(o => o[3].length));
  if (!list.length || list.length > 6) return field(id, label, `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select ds-select--large" id="${id}">${options}</select>${icon('down', 'small', 'ds-select-icon')}</span>`);
  const on = list.find(o => o[2]) || list[0];
  return `<div class="ds-field ds-field--full"><div class="ds-field-label-row"><span class="ds-field-label" id="l-${id}">${label}</span></div><select id="${id}" hidden>${options}</select><div class="seg${long > 8 ? ' is-list' : list.length > 4 || list.reduce((n, o) => n + o[3].length, 0) > 14 ? ' is-wrap' : ''}" role="group" aria-labelledby="l-${id}" data-seg="${id}" style="--n:${list.length}">${list.map(o => `<button type="button" data-v="${o[1]}" aria-pressed="${o === on}">${o[3]}</button>`).join('')}</div></div>`;
};
// 수 세기. 누르면 숨긴 칸의 값이 바뀌고 form에 input이 간다(쪽 공통 스크립트의 step)
const count = (id, label, max = 9, value = 0, min = 0) => `<div class="step"><span id="l-${id}">${label}</span><span class="step-set" role="group" aria-labelledby="l-${id}"><button type="button" data-step="-1" data-to="${id}" aria-label="줄이기">${icon('minus', 'small')}</button><output id="o-${id}">${value}</output><button type="button" data-step="1" data-to="${id}" aria-label="늘리기">${icon('plus', 'small')}</button></span><input type="hidden" id="${id}" value="${value}" data-min="${min}" data-max="${max}"></div>`;
const check = (id, label) => `<div class="ds-checkbox ds-checkbox--large"><input class="ds-checkbox__input" id="${id}" type="checkbox"><label class="ds-checkbox__label" for="${id}"><span class="ds-checkbox__control">${icon('check')}</span>${label}</label></div>`;
// 물음표로 끝나는 제목은 접힌 질문으로 바꾼다. 화면은 짧게, 내용은 그대로 둔다.
const fold = h => {
  const out = h.replace(/<h2>([^<]*\?)<\/h2>([\s\S]*?)(?=<h2>|<p class="note">|$)/g, (_, q, a) => `<details class="faq"><summary>${q}${icon('down', 'small')}</summary>${a.trim()}</details>`), all = [...out.matchAll(/<details class="faq">[\s\S]*?<\/details>/g)]; if (!all.length) return out;
  const from = all[0].index, to = all.at(-1).index + all.at(-1)[0].length, list = all.map(m => m[0]); if (out.slice(from, to).replace(/\s/g, '').length !== list.join('').replace(/\s/g, '').length) return out;
  return `${out.slice(0, from)}<h2 class="qna">자주 묻는 질문</h2>${list.slice(0, 5).join('')}${list.length > 6 ? `<details class="faq-more"><summary>질문 ${list.length - 5}개 더 보기</summary>${list.slice(5).join('')}</details>` : list.slice(5).join('')}${out.slice(to)}`;
};
const calc = (fields, text, cls = '') => `<div class="calc${cls}"><form class="panel stack">${fields}</form><section class="panel result" id="r" aria-live="polite" aria-label="결과"></section></div><div class="prose">${fold(text)}</div>`;
// 소리 켜고 끄기(party.js의 Party.button). 쪽에는 party.js도 넣는다
const soundBtn = `<button type="button" class="ds-button ds-button--medium ds-button--ghost sound-btn" id="sound" aria-pressed="true" aria-label="소리 끄기">${icon('sound', 'small')}${icon('mute', 'small')}</button>`;
const LOGO = '<svg viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="6" fill="#1c2742"/><path d="M8 11h12M8 17h7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="19.5" cy="17" r="2" fill="#ff7a2e"/></svg>';
// 구글 검색은 SVG 아이콘을 받지 않아서 파일로 둔다. 다시 만드는 방법은 README
const ICON_LINKS = '<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" href="/icon-192.png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#ffffff">';
// 앱으로 설치하면 hwp와 PDF 파일을 두 번 눌러 바로 연다(컴퓨터의 크롬·엣지)
fs.writeFileSync(path.join(__dirname, 'site', 'app.webmanifest'), JSON.stringify({
  name: NAME, short_name: NAME, description: '한글 파일과 PDF를 열고 고치는 무료 도구', id: '/', start_url: '/', scope: '/', lang: 'ko', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
  icons: [192, 512].map(n => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  file_handlers: [{ action: '/hwp-edit', accept: { 'application/x-hwp': ['.hwp'], 'application/hwp+zip': ['.hwpx'] } }, { action: '/pdf-edit', accept: { 'application/pdf': ['.pdf'] } }],
  shortcuts: [['한글파일 편집·서명', '/hwp-edit'], ['PDF 편집', '/pdf-edit'], ['PDF 합치기', '/pdf-merge']].map(([name, url]) => ({ name, url }))
}));
const FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
const DS = path.join(__dirname, '../../design-system');
const css = [...['palette', 'type', 'space', 'role'].map(n => `tokens/${n}.css`), 'components.css', 'layout.css', 'parts.css', ...fs.readdirSync(path.join(DS, 'tools')).filter(f => f.endsWith('.css')).sort().map(f => `tools/${f}`)].map(f => fs.readFileSync(path.join(DS, f), 'utf8')).join('\n').replace('"Pretendard",', '"Pretendard Variable", "Pretendard",');
fs.writeFileSync(path.join(__dirname, 'site', 'style.css'), css);
const esc = o => JSON.stringify(o).replace(/</g, '\\u003c');
// 링크로 받은 이름은 광고·통계 코드가 주소를 읽기 전에 주소창에서 지운다. 새로 고쳐도 남게 history에 둔다
const GIVEN = `<script>if(location.hash.startsWith('#s='))history.replaceState({made:location.hash.slice(3)},'',location.pathname)</script>`, SHARED = ['/kdk', '/tournament', '/league', '/group-stage', '/badminton', '/double-elimination', '/ladder', '/wheel', '/pinball', '/typing', '/sudoku'];
const page = (file, title, desc, body, script = '', lib = '<script src="/calc.js"></script>') => {
  const url = file === 'index.html' ? '/' : '/' + file.replace('.html', '');
  const tool = TOOLS.find(t => t[0] === url), home = url === '/';
  const seo = file === '404.html' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${BASE}${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${BASE}${url}"><meta property="og:image" content="${BASE}/og/${tool ? url.slice(1) : 'home'}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` + (tool ? `
<script type="application/ld+json">${esc({ '@context': 'https://schema.org', '@type': 'WebApplication', name: title, description: desc, url: BASE + url, applicationCategory: 'BusinessApplication', operatingSystem: 'Any', inLanguage: 'ko', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } })}</script>` : '') + (home ? `
<script type="application/ld+json">${esc({ '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, alternateName: ['도구팡 무료 도구'], url: BASE + '/', inLanguage: 'ko' })}</script>` : '');
  // 도구는 위, 설명글은 아래 왼쪽, 다른 도구는 아래 오른쪽. 설명글은 첫 .prose부터다
  const at = tool ? body.indexOf('<div class="prose') : -1; if (tool && at < 0) throw new Error(file + ': 설명글(.prose)이 없어요');
  const far = t => Math.abs(GROUPS.indexOf(t[3]) - GROUPS.indexOf(tool[3])); // 같은 묶음 먼저, 그다음 옆 묶음
  const side = () => `<aside class="side"><h2>다른 도구</h2><ul class="tools">${TOOLS.filter(t => t !== tool).sort((a, b) => far(a) - far(b)).slice(0, 5).map(t => link(t)).join('')}</ul></aside>`;
  const head = `<h1>${tool ? tool[1] : title}</h1>${tool ? `<button type="button" class="ds-button ds-button--ghost star" id="star" data-url="${url}" aria-pressed="false" title="즐겨찾기" aria-label="즐겨찾기">${icon('star', 'medium')}</button>` : ''}`;
  const main = home ? body : tool ? `<div class="wrap"><div class="page-head${/-edit$|^\/(resume|resignation|power-of-attorney|cover-letter|quotation|iou|omok|sudoku|chess)$/.test(url) || SHARED.includes(url) ? ' is-app' : ''}">${head}</div>${body.slice(0, at)}<div class="below"><div>${body.slice(at)}</div>${side()}</div></div>`
    : `<div class="wrap"><div class="page-head is-read-head">${head}</div><div class="prose is-read">${body}</div></div>`;
  fs.writeFileSync(path.join(__dirname, 'site', file), `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">${MOVED}${SHARED.includes(url) ? GIVEN : ''}<meta name="viewport" content="width=device-width,initial-scale=1">${home ? '\n<meta name="google-site-verification" content="a7QVqE_ehbyUNJhFDichtT2tL5zk9As3MV9b3iSi0ps">\n<meta name="google-site-verification" content="_gDxZUg4k4iXl9OYR-gLVED8PVmUqQBIxtKONZ79Osc">\n<meta name="naver-site-verification" content="e8317d4afae44a7d8b4a10418da02138140e1a2c" />' : ''}
<title>${title} | ${NAME}</title><meta name="description" content="${desc}">${seo}${ICON_LINKS}<link rel="stylesheet" href="${FONT}"><link rel="stylesheet" href="/style.css">${ADSENSE && file !== '404.html' ? `<meta name="google-adsense-account" content="${ADSENSE}"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script>` : ''}</head>
<body><header class="site-header"><div class="wrap"><a class="logo" href="/">${LOGO}${NAME}</a><nav class="site-nav" aria-label="주 메뉴"><a href="/">전체 도구</a><a href="/about">소개</a></nav></div></header>
<main>${main}</main>
<footer class="site-footer"><div class="wrap"><p>참고용이며 세무·노무·법률 자문이 아닙니다. 기준 확인일 2026년 12월 22일</p><nav aria-label="사이트 정보"><a href="/">전체 도구</a><a href="/about">소개</a><a href="/privacy">개인정보처리방침</a></nav></div></footer>
${tool || home ? '<script src="/mine.js"></script>' : ''}${script ? `${lib}<script>
const $=id=>document.getElementById(id),won=n=>n.toLocaleString('ko-KR')+'원';
const row=(k,v)=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>',rows=h=>'<dl class="rows">'+h+'</dl>';
const main=(k,v)=>'<p class="result-label">'+k+'</p><p class="result-value">'+v+'</p>';
const warn=t=>'<div class="ds-banner"><p class="ds-banner__message">'+t+'</p></div>';
const num=id=>{const e=$(id);if(e.dataset.money===undefined)return e.value!==''&&e.checkValidity()?Number(e.value):null;const s=e.value.replace(/[,\\s]/g,''),n=Number(s);return /^\\d+$/.test(s)&&n>=e.dataset.min&&n<=e.dataset.max?n:null};
const tidy=()=>{document.querySelectorAll('[data-money]').forEach(e=>{const d=e.value.replace(/\\D/g,'').replace(/^0+(?=\\d)/,''),v=d?Number(d).toLocaleString('ko-KR'):'';if(v===e.value)return;const left=e.value.slice(0,e.selectionStart).replace(/\\D/g,'').length;e.value=v;if(e===document.activeElement){let i=0,n=0;while(i<v.length&&n<left)if(v[i++]!==',')n++;e.setSelectionRange(i,i)}});
document.querySelectorAll('[data-for]').forEach(b=>b.setAttribute('aria-pressed',$(b.dataset.for).value.replace(/,/g,'')===b.dataset.value));
document.querySelectorAll('[data-seg]').forEach(g=>g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===$(g.dataset.seg).value)))};
document.querySelectorAll('[data-seg] button').forEach(b=>b.addEventListener('click',()=>{const e=$(b.parentNode.dataset.seg);e.value=b.dataset.v;['input','change'].forEach(t=>e.dispatchEvent(new Event(t,{bubbles:true})))}));
const step=(id,d)=>{const e=$(id);e.value=Math.max(e.dataset.min,Math.min(e.dataset.max,Number(e.value)+d));$('o-'+id).textContent=e.value};
document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>{step(b.dataset.to,Number(b.dataset.step));$(b.dataset.to).dispatchEvent(new Event('input',{bubbles:true}))}));
document.querySelectorAll('[data-long]').forEach(b=>b.addEventListener('click',()=>{b.previousElementSibling.classList.add('is-open');b.remove()}));
const RATE=new Date().getFullYear()>=2027?2:3;
const copyBtn=(b,t)=>b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(t);b.textContent='복사됨'}catch(e){b.textContent='복사 실패'}setTimeout(()=>b.textContent='복사',1500)});
const bad=t=>{$('r').innerHTML='<p>'+t+'</p>'};
${script}
document.querySelector('form')?.addEventListener('input',()=>{tidy();run()});addEventListener('pageshow',tidy);document.querySelector('form')?.addEventListener('submit',e=>e.preventDefault());
document.querySelectorAll('[data-for]').forEach(b=>b.addEventListener('click',()=>{$(b.dataset.for).value=b.dataset.value;tidy();run()}));tidy();run();
</script>` : ''}${COUNT}</body></html>
`);
};
const MONEY = [[50000, '5만'], [300000, '30만'], [1000000, '100만'], [3500000, '350만']];

// 파일 올리는 곳. what은 '사진을'처럼 토씨까지. 파일을 넣으면 '파일 더 넣기' 한 줄로 줄어든다(papers.js의 drop)
const lead = (what, n) => `${art(n, ' is-big', 56)}<span class="lead"><span class="by-mouse">${what} 여기로 끌어다 놓으세요</span><span class="by-touch">${what} 골라 주세요</span></span>`;
const safe = `<span class="safe">${icon('lock', 'small')}파일은 내 기기 밖으로 나가지 않아요</span>`;
const dropzone = (what, accept, many, n) => `<label class="drop" id="drop"><input id="file" type="file" accept="${accept}"${many ? ' multiple' : ''}><span class="ask">${lead(what, n)}<span class="ds-button ds-button--large ds-button--primary">${icon('folder')}파일 찾기</span>${safe}</span><strong class="more">${icon('plus')}${many ? '파일 더 넣기' : '다른 파일 열기'}</strong></label>`;
page('index.html', '한글파일·PDF·사진·동영상·서식 무료 도구 모음', '한글파일과 PDF를 고치고 바꾸고, 사진 배경을 지우고, 동영상 용량을 줄이고, 이력서와 견적서를 만들어요. 연봉 계산기, 대진표, 사다리타기도 있어요. 설치와 가입 없이 무료이고 파일은 기기 밖으로 나가지 않아요.',
  `<div class="wrap home"><section class="hello"><h1>무엇을 도와드릴까요?</h1><form role="search"><span class="search">${icon('find')}<input class="ds-input ds-input--large" id="find" type="search" aria-label="도구 검색" placeholder="예: 합치기, 3.3, 알레르기" autocomplete="off"></span></form></section>
<section class="group" id="mine" hidden><div><h2>내 도구</h2><button type="button" class="ds-button ds-button--ghost ds-button--small" id="mine-clear">최근 기록 지우기</button></div><ul class="tools"></ul></section><template id="mine-star"><span class="starred" role="img" aria-label="즐겨찾기">${icon('star', 'small')}</span></template>
<p id="none" role="status"></p>${GROUPS.map(g => `<section class="group"><h2>${g}</h2><ul class="tools">${TOOLS.filter(t => t[3] === g).map(t => link(t, true)).join('')}</ul></section>`).join('')}</div>`, `
function run(){const w=$('find').value.toLowerCase().replace(/[ㄱ-ㅎㅏ-ㅣ]+$/,'').split(' ').filter(Boolean);let n=0;
$('mine').hidden=w.length>0||!!$('mine').dataset.none;
document.querySelectorAll('.group:not(#mine)').forEach(g=>{let k=0;g.querySelectorAll('li').forEach(li=>{li.hidden=!w.every(x=>li.dataset.s.includes(x));if(!li.hidden)k++});g.hidden=!k;n+=k});
$('none').textContent=n?'':'맞는 도구가 없어요. 다른 말로 찾아보세요.'}
addEventListener('pageshow',run);
// 전에 첫 화면에서 파일을 넘기던 보관함. 남아 있는 파일이 없게 지운다
try{indexedDB.deleteDatabase('toolpang')}catch(e){}`);

// 편집기 머리줄: 파일 열기, 파일 이름, 되돌리기, 저장
const small = (id, label, i, attrs = '') => `<button type="button" class="ds-button ds-button--ghost file-act" id="${id}" title="${label}" aria-label="${label}" ${attrs}>${icon(i, 'medium')}</button>`;
const fileBar = (accept, extra, name, end) => `<div class="bar-file"><label class="ds-button ds-button--medium ds-button--secondary opener" id="drop"><input id="file" type="file" accept="${accept}">${icon('folder')}파일 열기</label>${extra}<strong class="doc-name" id="doc-name">${name}</strong>${small('undo', '되돌리기', 'undo', 'disabled')}${small('redo', '다시 하기', 'redo', 'disabled')}${end}</div>`;
const zoomer = `<span class="zoomer">${small('zoom-out', '작게 보기', 'minus')}<span id="zoom-n">100%</span>${small('zoom-in', '크게 보기', 'plus')}</span>`;
// 글꼴 고르기와 글자 크기(줄이기, 숫자, 늘리기). 단추 동작은 papers.js의 sizer
const fontBox = (options = '') => `<span class="ds-select-wrap is-font"><select class="ds-input ds-select" id="font" aria-label="글꼴">${options}</select>${icon('down', 'small', 'ds-select-icon')}</span>`;
const sizer = (min, max, value = '') => `<span class="sizer" role="group" aria-label="글자 크기"><button type="button" data-size="-1" title="글자 작게" aria-label="글자 작게">${icon('minus', 'small')}</button><input class="ds-input" id="size" type="number" inputmode="decimal" min="${min}" max="${max}" step="0.5" value="${value}" aria-label="글자 크기"><button type="button" data-size="1" title="글자 크게" aria-label="글자 크게">${icon('plus', 'small')}</button></span>`;
// 그림만으로 알 수 있는 것(굵게, 기울임, 밑줄, 정렬)은 이름을 마우스 말풍선으로 옮긴다
const bare = (attrs, label, inner) => `<button type="button" class="ds-button ds-button--ghost tool-btn is-bare" ${attrs} title="${label}" aria-label="${label}">${inner}</button>`;
// 편집기에 처음 보이는 빈 종이와 안내
const paper = (what, n, more = '') => `<div class="sheet is-first" id="first"></div><div class="invite" id="invite">${lead(what, n)}<button type="button" class="ds-button ds-button--large ds-button--primary" id="pick">${icon('folder')}파일 찾기</button>${more}${safe}</div>`;
const toast = `<div class="toast" id="done" role="status" hidden>${icon('yes')}<div><strong id="out"></strong><p id="detail"></p><div class="ds-banner" id="note" hidden><p class="ds-banner__message"></p></div><div class="acts"><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="get">다시 저장하기</button><button type="button" class="ds-button ds-button--medium ds-button--primary" id="install" hidden>앱으로 설치</button></div></div><button type="button" class="ds-button ds-button--ghost file-act" id="done-x" aria-label="닫기">${icon('close', 'small')}</button></div>`;
// 색 고르기 공통 부품. sides: [자리, 이름]. compact는 도구 줄에 넣는 한 줄 모양. 움직임은 site/color.js의 Color.mount
const colorPicker = (id, sides, compact = false) => `<div class="colors${compact ? ' is-compact' : ''}" id="${id}" role="group" aria-label="색 고르기">${sides.length > 1 ? `<div class="sides">${sides.map(([k, t]) => `<button type="button" data-side="${k}"><i></i>${t}</button>`).join('')}</div>` : ''}<div class="dots"><div class="dots" data-dots></div><label class="dot dot-any" title="직접 고르기"><input type="color" data-wheel aria-label="색 직접 고르기"></label></div>
${compact ? '' : '<details class="color-more"><summary>색 값으로 넣기</summary>'}<div class="rgb">${compact ? '' : ['R', 'G', 'B'].map(c => `<label>${c}<input class="ds-input" data-rgb type="number" inputmode="numeric" min="0" max="255"></label>`).join('')}<label>${compact ? '' : 'HEX'}<input class="ds-input" data-hex autocomplete="off" spellcheck="false" maxlength="22"${compact ? ' aria-label="색 값 (HEX나 RGB)"' : ''}></label><button type="button" class="ds-button ds-button--medium ds-button--secondary" data-drop>${icon('drop', 'small')}스포이드</button></div>${compact ? '' : '</details>'}</div>`;
// 서명 넣기 창. 그리기와 바탕 지우기는 site/sign.js의 Sign.mount
const signer = (extra = '') => `<dialog class="signer" id="signer" aria-label="서명 넣기"><p class="panel-title">서명 넣기</p><div class="seg" role="group" aria-label="서명 방법" style="--n:2"><button type="button" data-sign="draw" aria-pressed="true">직접 그리기</button><button type="button" data-sign="photo" aria-pressed="false">사진·도장</button></div>
<div class="sign-area" id="sign-draw"><canvas id="pad" aria-label="서명을 그리는 곳"></canvas></div>
<div id="sign-photo" hidden><input id="sign-file" type="file" accept="image/*,.heic" aria-label="서명이나 도장 사진" hidden><label class="sign-area is-pick" id="sign-pick" for="sign-file">${icon('picture', 'medium')}종이에 쓴 서명이나 도장 사진 고르기</label><div id="sign-seen" hidden><div class="sign-area is-proof"><canvas id="proof"></canvas></div><div class="sign-set">${`<div class="ds-checkbox ds-checkbox--large"><input class="ds-checkbox__input" id="sign-lift" type="checkbox" checked><label class="ds-checkbox__label" for="sign-lift"><span class="ds-checkbox__control">${icon('check')}</span>종이 바탕 지우기</label></div>`}<label class="sign-cut">지우는 정도<input id="sign-cut" type="range" min="4" max="50" value="16"></label></div></div><p id="sign-bad" role="alert" hidden></p></div>${extra}
<div class="signer-acts"><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="sign-redo" hidden>다시 그리기</button><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="sign-no">닫기</button><button type="button" class="ds-button ds-button--medium ds-button--primary" id="sign-ok" disabled>넣기</button></div></dialog>`;
const act = (d, t, i) => `<button type="button" class="ds-button ds-button--ghost file-act" data-do="${d}" title="${t}">${icon(i, 'small')}<span>${t}</span></button>`;
const done = (label, hide = ' hidden') => `<div id="done"${hide}><p class="result-label">${label}</p><p class="result-value" id="out"></p><p id="detail"></p><div class="ds-banner" id="note" hidden><p class="ds-banner__message"></p></div><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="get">저장하기</button></div>`;
// 추천값으로 정해 두고 접어 둔 고를 것. 이름에는 안에 든 것을 쓴다
const opts = (label, body) => `<details class="fold opts"><summary><span id="opt-say">${label}</span>${icon('down', 'small')}</summary><div class="stack">${body}</div></details>`;
// 단추 하나로 만들고 저장까지 하는 도구. 내려받기를 막은 브라우저를 위해 다시 저장하기를 둔다
const saved = () => done('저장했어요').replace('ds-button--primary', 'ds-button--secondary').replace('저장하기<', '다시 저장하기<');
const DOCS = '.hwp,.hwpx,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,image/*';
const papers = (what, art, limit, name, acts, faq, one = '') => `<form class="calc is-wide"><div class="panel stack">${dropzone(what, DOCS, true, art)}<ul class="files" id="list"></ul><div id="errs"></div></div>
<section class="panel result stack is-sticky" aria-label="PDF 만들기"><p class="panel-title" id="sum"></p><div><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="go" disabled>PDF로 저장</button><p id="status" role="status"></p></div>${saved()}${opts('용량 제한·파일 이름', `${one}${select('limit', '제출 용량 제한', [[0, '제한 없음'], [3, '3MB'], [5, '5MB'], [10, '10MB'], [20, '20MB'], ['own', '직접 입력']].map(([v, t]) => `<option value="${v}"${v === limit ? ' selected' : ''}>${t}</option>`).join(''))}<div id="own" hidden>${number('mb', '용량 (MB)', 'inputmode="decimal" min="0.1" max="500" step="any" value="2"')}</div>
${field('name', '파일 이름', `<input class="ds-input ds-input--large" id="name" type="text" maxlength="80" autocomplete="off" ${name}>`)}`)}</section></form>
<template id="row"><li class="file"><span class="file-pic"></span><span class="file-body"><strong></strong><span class="file-info"></span></span><span class="file-acts">${acts}${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(faq)}</div>`;
page('hwp-to-pdf.html', '한글파일 PDF 변환 무료 - 한글 PDF로 바꾸기 (hwp to pdf)', '한글파일을 PDF로 무료로 변환해요. 한컴오피스 설치나 가입 없이 hwp, hwpx를 바로 넣으세요. 파일을 서버에 올리지 않고, 글자 복사와 검색도 돼요.', papers('한글 파일을', 'hwp', 0, 'placeholder="비워 두면 원래 이름"', act('save', '이 파일만 PDF로 저장', 'save') + act('up', '위로', 'up') + act('down', '아래로', 'down'), `<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요. 처음 한 번은 한글 파일을 여는 기능(약 9MB)을 내려받아요.</p>
<h2>한글에서 저장한 PDF와 똑같나요?</h2><p>쪽과 표는 거의 같아요. 한컴 글꼴은 비슷한 무료 글꼴로 바꿔 그려서 글자 모양이 조금 달라요. 제출하기 전에 한 번 열어 확인하세요.</p>
<h2>여러 파일을 넣으면 어떻게 되나요?</h2><p>파일마다 PDF를 하나씩 만들어 압축 파일(ZIP) 하나로 저장해요. 한 파일로 합치려면 '한 파일로 합치기'를 켜세요. 사진과 PDF도 같이 넣을 수 있어요.</p>
<h2>맥북이나 휴대폰에서도 한글파일을 PDF로 바꿀 수 있나요?</h2><p>네. 앱을 설치하지 않고 인터넷 브라우저에서 바로 쓸 수 있어요. 쪽이 많은 문서는 시간이 더 걸려요.</p>
<h2>변환한 PDF에서 글자나 이미지가 깨지면요?</h2><p>그림이 쪽 밖으로 잘린 것 같으면 화면에 알려 드려요. 깨져 보이면 한글에서 PDF로 저장한 파일을 쓰세요.</p>
<h2>열리지 않는 파일도 있나요?</h2><p>비밀번호가 걸린 파일은 <a href="/hwp-edit">한글파일 편집·서명</a>에서 비밀번호를 넣고 열어 PDF로 저장하세요. 아주 오래된 한글 파일은 안 열릴 수 있어요.</p>
<h2>서명을 넣어서 PDF로 만들 수 있나요?</h2><p>네. <a href="/hwp-edit">한글파일 편집·서명</a>에서 서명란에 서명이나 도장을 넣고 바로 PDF로 저장하세요.</p>
<h2>hwpx를 hwp로 바꿀 수도 있나요?</h2><p><a href="/hwpx-to-hwp">HWPX HWP 변환</a>에서 두 형식을 서로 바꿀 수 있어요.</p>
<h2>쪽수가 달라질 수도 있나요?</h2><p>글과 그림이 많은 문서는 한 쪽쯤 다를 수 있어요. 쪽수가 정해진 서류라면 꼭 확인하세요.</p>
<p class="note">한글 파일을 여는 데 오픈소스 rhwp(MIT)를 써요. 한글, HWP, HWPX는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p>`, check('one', '한 파일로 합치기')), `const run=()=>{};Papers.merge();`, '<script src="/papers.js"></script>');
page('pdf-merge.html', 'PDF 합치기 무료 - 사진 JPG·한글파일 병합, 용량 줄이기', 'PDF, 사진(JPG), 한글파일을 한 번에 넣어 하나의 PDF로 합쳐요. 5MB, 10MB처럼 제출 용량에 맞춰 줄이고, 파일을 서버에 올리지 않아요.', papers('한글 파일, PDF, 사진을', 'files', 10, 'value="제출서류"', act('up', '위로', 'up') + act('down', '아래로', 'down') + act('turn', '돌리기', 'turn'), `<h2>파일이 서버에 올라가나요?</h2><p>아니요. 합치기와 줄이기는 지금 쓰는 기기 안에서만 해요. 이력서나 신분증 사본도 밖으로 보내지 않아요.</p>
<h2>용량은 어떻게 줄이나요?</h2><p>먼저 사진의 화질만 낮추고 PDF는 그대로 둬요. 그래도 크면 PDF 쪽을 그림으로 바꿔 줄여요. 이때는 글자를 선택할 수 없어서 알려드려요.</p>
<h2>한글 파일도 되나요?</h2><p>네. hwp와 hwpx를 그대로 넣으면 PDF로 바꿔서 합쳐요. 글꼴이 조금 달라 보일 수 있으니 완성된 파일을 확인하세요.</p>
<h2>아이폰 사진도 되나요?</h2><p>네. HEIC 사진도 바로 넣으면 돼요.</p>
<h2>온라인에서 발급받은 증명서도 합쳐도 되나요?</h2><p>합치면 전자서명이나 위조 방지 확인이 안 될 수 있어요. 원본 파일을 따로 내라고 하면 합치지 말고 그대로 내세요.</p>
<p class="note">한글, HWP, HWPX는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p>`), `const run=()=>{};Papers.merge();`, '<script src="/papers.js"></script>');

page('pdf-compress.html', 'PDF 용량 줄이기 무료 - 글자는 선명하게, 10MB·5MB 맞추기', 'PDF 용량을 무료로 줄여요. 글자는 그대로 두고 안에 든 사진만 줄여서 선명해요. 5MB, 10MB처럼 제출 용량에 맞출 수 있고 파일을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('PDF나 한글 파일을', '.pdf,.hwp,.hwpx,application/pdf', true, 'zip')}<ul class="files" id="list"></ul><div id="errs"></div></div>
<section class="panel result stack is-sticky" aria-label="용량 줄이기"><p class="panel-title" id="sum"></p><p id="status" role="status"></p>${done('줄인 뒤 용량')}${opts('더 작게·용량 정하기', `${select('level', '얼마나 줄일까요?', '<option value="good">선명하게 (추천)</option><option value="small">더 작게</option><option value="limit">정한 용량 아래로</option>')}<div id="want" hidden>${number('mb', '용량 제한 (MB)', 'inputmode="decimal" min="0.1" step="0.1" value="10"', [[2, '2MB'], [5, '5MB'], [10, '10MB'], [20, '20MB']])}</div>`)}</section></form>
<template id="row"><li class="file"><span class="file-pic"></span><span class="file-body"><strong></strong><span class="file-info"></span></span><span class="file-acts">${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(`<h2>줄이면 글자가 흐려지나요?</h2><p>아니요. 글자는 그대로 두고 안에 든 사진만 줄여요. '정한 용량 아래로'를 골랐는데 사진만 줄여서 안 되면 쪽을 그림으로 바꾸고, 그때는 알려 드려요.</p>
<h2>왜 용량이 안 줄어드나요?</h2><p>사진이 없고 글자만 있는 PDF는 이미 작아서 거의 줄지 않아요.</p>
<h2>전자서명이 있는 PDF도 줄여도 되나요?</h2><p>줄이면 서명 확인이 깨져요. 계약서나 증명서 원본을 내야 하는 곳에는 원본을 내세요.</p>
<h2>파일 개수나 횟수 제한이 있나요?</h2><p>없어요. 여러 파일을 한 번에 넣어도 돼요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 줄여요.</p>`)}</div>`, `const run=()=>{};Papers.compress();`, '<script src="/papers.js"></script><script src="/compress.js"></script>');
page('pdf-password.html', 'PDF 비밀번호 해제·설정 무료 - 휴대폰에서도, 여러 파일 한 번에', 'PDF 비밀번호를 무료로 풀거나 걸어요. 아는 비밀번호를 한 번만 넣으면 비밀번호 없이 열리는 파일로 저장돼요. 여러 파일을 한 번에 하고, 파일과 비밀번호를 서버에 보내지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('PDF를', '.pdf,application/pdf', true, 'locked')}<ul class="files" id="list"></ul><div id="errs"></div></div>
<section class="panel result stack is-sticky" aria-label="비밀번호 해제와 설정"><p class="panel-title" id="sum"></p>${select('how', '무엇을 할까요?', '<option value="unlock">비밀번호 풀기</option><option value="lock">비밀번호 걸기</option>')}
<div class="ds-field ds-field--full"><div class="ds-field-label-row"><label class="ds-field-label" for="pw" id="l-pw">비밀번호</label></div><input class="ds-input ds-input--large" id="pw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="127">${check('see', '비밀번호 보이기')}</div>
<div class="ds-banner" id="limit" hidden><p class="ds-banner__message">인쇄나 복사만 막은 파일은 그 제한을 건 사람의 비밀번호가 있어야 풀려요.</p></div>
<div><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="go" disabled>비밀번호 풀기</button><p id="status" role="status"></p></div>${done('다 됐어요')}</section></form>
<template id="row"><li class="file"><span class="file-pic">${icon('lock')}</span><span class="file-body"><strong></strong><span class="file-info"></span></span><span class="file-acts">${act('get', '저장', 'save')}${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(`<h2>비밀번호를 모르는 PDF도 풀 수 있나요?</h2><p>아니요. 비밀번호를 찾거나 맞혀 보는 기능은 없어요. 파일을 보낸 곳에 물어보세요. 명세서라면 함께 온 메일에 비밀번호 안내가 있는지 보세요.</p>
<h2>열리기는 하는데 인쇄나 복사가 안 돼요. 풀 수 있나요?</h2><p>인쇄·복사 제한은 만든 사람이 일부러 건 거예요. 제한을 건 비밀번호를 넣으면 풀리고, 모르면 풀지 않아요.</p>
<h2>파일과 비밀번호가 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 처리하고 비밀번호도 저장하지 않아요. 처음 한 번은 필요한 기능(약 0.5MB)을 내려받아요.</p>
<h2>휴대폰에서도 되나요?</h2><p>네. 앱을 설치하지 않고 아이폰과 갤럭시의 인터넷 브라우저에서 바로 쓸 수 있어요.</p>
<h2>파일마다 비밀번호가 다르면요?</h2><p>모두 넣고 비밀번호를 하나 넣으면 맞는 파일부터 풀려요. 남은 파일은 다른 비밀번호를 넣고 다시 누르세요.</p>
<h2>비밀번호를 걸면 얼마나 안전한가요?</h2><p>AES-256으로 잠가요. 다만 1234처럼 짧은 비밀번호는 남이 맞히기 쉬워요. 잊어버리면 도구팡도 풀 수 없으니 원본을 따로 보관하세요.</p>
<h2>비밀번호를 건 파일이 안 열리는 곳도 있나요?</h2><p>오래된 PDF 프로그램은 AES-256을 못 열 수 있어요. 한글 비밀번호는 휴대폰에서 넣기 어려울 수 있어 영어와 숫자를 권해요.</p>
<h2>전자서명이 있는 PDF는요?</h2><p>비밀번호를 걸거나 풀면 서명 확인이 깨질 수 있어요. 원본을 내야 하는 곳에는 원본을 내세요.</p>
<h2>한글 파일 비밀번호도 풀 수 있나요?</h2><p>네. <a href="/hwp-edit">한글파일 편집·서명</a>에서 비밀번호를 넣고 열어 저장하세요.</p>`)}
<p class="note">비밀번호를 걸고 푸는 데 오픈소스 qpdf(Apache-2.0)를 써요.</p></div>`, `const run=()=>{};Papers.password();`, '<script src="/papers.js"></script><script src="/password.js"></script>');
page('pdf-to-word.html', 'PDF 워드 변환 무료 - 표와 문단을 살려 word(docx)로', 'PDF를 고칠 수 있는 워드 파일로 무료로 바꿔요. 표는 진짜 표로, 문단은 한 줄씩 끊기지 않게 넣어요. 여러 파일을 한 번에 바꾸고, 파일을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('PDF를', '.pdf,application/pdf', true, 'word')}<ul class="files" id="list"></ul><div id="errs"></div></div>
<section class="panel result stack is-sticky" aria-label="워드 변환"><p class="panel-title" id="hint">PDF를 넣으면 바로 바꿔요</p><p id="status" role="status"></p>${done('바꾼 파일')}</section></form>
<template id="row"><li class="file"><span class="file-pic"></span><span class="file-body"><strong></strong><span class="file-info"></span></span><span class="file-acts">${act('get', '저장', 'save')}${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(`<h2>표와 그림도 그대로 들어가나요?</h2><p>줄이 그어진 표는 칸을 고칠 수 있는 표로, 사진과 그래프는 그림으로 들어가요. 문단, 두 단, 머리글, 쪽 번호도 옮겨요. 모양이 복잡한 PDF는 줄이나 간격이 조금 달라질 수 있으니 저장한 뒤 원본과 비교해 보세요.</p>
<h2>스캔한 PDF도 되나요?</h2><p>아니요. 종이를 스캔했거나 사진으로 만든 PDF에는 글자 정보가 없어서 바꿀 수 없어요. PDF에서 글자를 마우스로 끌어 골라지면 바꿀 수 있는 파일이에요. 여러 쪽 가운데 몇 쪽만 스캔이면 그 쪽은 그림으로 넣어요.</p>
<h2>글꼴이 왜 달라졌나요?</h2><p>고딕은 맑은 고딕, 명조는 바탕으로 바꿔 넣어요. 글자 크기, 굵기, 색은 원본을 따라요.</p>
<h2>띄어쓰기가 틀릴 수도 있나요?</h2><p>네. PDF에는 줄 끝에서 띄어 썼는지가 남지 않아요. 앞뒤 글자를 보고 맞춰 이어 붙이기 때문에 가끔 틀릴 수 있어요. 중요한 서류는 한 번 읽어 보세요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요.</p>
<h2>휴대폰에서도 되나요?</h2><p>네. 아이폰과 갤럭시의 인터넷 브라우저에서 바로 바꿀 수 있어요.</p>
<h2>비밀번호가 걸린 PDF는요?</h2><p>비밀번호를 알면 <a href="/pdf-password">PDF 비밀번호 해제·설정</a>에서 풀고 넣으세요. 복사를 막아 둔 PDF는 바꾸지 않아요.</p>
<h2>글자 몇 개만 고치려면 어떻게 하나요?</h2><p>워드로 바꾸지 않고 <a href="/pdf-edit">PDF 편집·서명</a>에서 바로 고칠 수 있어요.</p>`)}
<p class="note">PDF를 읽는 데 오픈소스 pdf.js(Apache-2.0)를 써요. Word는 Microsoft의 등록 상표이고, 도구팡은 Microsoft와 관계가 없어요.</p></div>`, `const run=()=>{};Papers.word();`, '<script src="/papers.js"></script><script src="/pdf-gap.js"></script><script src="/pdf-word.js"></script><script src="/pdf-docx.js"></script><script src="/pdf-to-word.js"></script>');
page('hwpx-to-hwp.html', 'HWPX HWP 변환 무료 - 한글파일 hwpx to hwp, 여러 개 한 번에', '열리지 않는 한글파일 hwpx를 hwp로, hwp를 hwpx로 무료로 바꿔요. 한컴오피스 설치나 가입 없이 여러 파일을 한 번에 넣으세요. 파일을 서버에 올리지 않고, 바꾼 뒤 글과 쪽수가 같은지도 확인해요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('한글 파일을', '.hwp,.hwpx', true, 'swap')}<ul class="files" id="list"></ul><div id="errs"></div></div>
<section class="panel result stack is-sticky" aria-label="변환">${select('to', '어떤 파일로 바꿀까요?', '<option value="hwp">hwp</option><option value="hwpx">hwpx</option>')}<p id="status" role="status"></p>${done('바꾼 파일')}</section></form>
<template id="row"><li class="file"><span class="file-pic"></span><span class="file-body"><strong></strong><span class="file-info"></span></span><span class="file-acts">${act('get', '저장', 'save')}${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(`<h2>HWPX와 HWP는 무엇이 다른가요?</h2><p>둘 다 한글 문서예요. hwp는 예전부터 쓰던 형식이고, hwpx는 다른 프로그램도 읽기 쉬운 새 형식이에요. 예전 한글 프로그램에서 hwpx가 안 열리면 hwp로 바꾸고, 내는 곳에서 hwpx를 요구하면 hwpx로 바꾸세요.</p>
<h2>파일 이름의 확장자만 바꾸면 안 되나요?</h2><p>안 돼요. 안에 든 내용의 구조가 달라서 이름만 바꾸면 안 열릴 수 있어요.</p>
<h2>표나 그림이 깨지지 않나요?</h2><p>바꾼 파일을 다시 열어 글과 쪽수가 원본과 같은지 확인하고, 다르면 파일 옆에 알려 드려요. 표와 그림의 모양까지 확인하지는 못하니 중요한 서류는 <a href="/hwp-edit">한글 뷰어·편집기</a>로 열어 보세요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요. 처음 한 번은 한글 파일을 여는 기능(약 9MB)을 내려받아요.</p>
<h2>바꿀 수 없는 파일도 있나요?</h2><p>고칠 수 없게 만든 배포용 문서는 바꾸지 않아요. 비밀번호가 걸린 파일은 <a href="/hwp-edit">한글파일 편집·서명</a>에서 비밀번호를 넣고 열어 저장하세요.</p>
<h2>PDF로도 바꿀 수 있나요?</h2><p><a href="/hwp-to-pdf">한글파일 PDF 변환</a>에서 hwp와 hwpx를 PDF로 바꿀 수 있어요.</p>`)}
<p class="note">한글 파일을 읽고 쓰는 데 오픈소스 rhwp(MIT)를 써요. 한글, HWP, HWPX는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>`, `const run=()=>{};Papers.swap();`, '<script src="/papers.js"></script><script src="/swap.js"></script>');
const input = (id, label, attrs = '') => field(id, label, `<input class="ds-input ds-input--large" id="${id}" autocomplete="off" ${attrs}>`);
page('qr-code.html', 'QR코드 만들기 무료 - 유효기간 없이, 로고·와이파이·명함', '링크, 와이파이, 명함 QR코드를 무료로 만들어요. 유효기간과 가입이 없고 로고와 색을 넣을 수 있어요. 인쇄용 큰 PNG와 SVG로 저장해요.', `<form class="calc"><div class="panel stack">${select('type', '무엇을 담을까요?', '<option value="link">링크</option><option value="wifi">와이파이</option><option value="card">명함·연락처</option><option value="tel">전화 걸기</option><option value="text">글</option>')}
<div data-kind="link">${input('link', '주소', 'type="text" inputmode="url" placeholder="예: tool.pangpang.me"')}</div>
<div class="stack" data-kind="wifi" hidden>${input('ssid', '와이파이 이름')}${input('pass', '비밀번호 (없으면 비워 두기)')}</div>
<div class="stack" data-kind="card" hidden>${input('name', '이름')}${input('phone', '휴대폰', 'inputmode="tel"')}${input('mail', '이메일 (선택)', 'inputmode="email"')}${input('org', '회사 (선택)')}${input('job', '직책 (선택)')}</div>
<div data-kind="tel" hidden>${input('tel', '전화번호', 'inputmode="tel"')}</div>
<div data-kind="text" hidden>${field('text', '글', '<textarea class="ds-input ds-input--large" id="text" rows="4"></textarea>')}</div>
${colorPicker('tone', [['ink', 'QR 색'], ['back', '바탕색']])}
<div><div class="ds-field"><div class="ds-field-label-row"><span class="ds-field-label">가운데 로고</span></div><div class="logo-acts"><label class="ds-button ds-button--medium ds-button--secondary logo-pick">사진 찾기<input id="logo" type="file" accept="image/*"></label><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="logo-off" hidden>빼기</button></div></div></div></div>
<section class="panel result stack" aria-label="QR코드"><div id="empty">${art('qr', ' is-big', 56)}<p>내용을 쓰면 QR코드가 여기에 바로 나와요</p></div><div class="stack" id="made" hidden><canvas id="qr" role="img" aria-label="만든 QR코드"></canvas>${select('px', 'PNG 크기', '<option value="600">화면용</option><option value="1200" selected>인쇄용</option><option value="2400">크게 인쇄</option>')}<div class="two"><button type="button" class="ds-button ds-button--large ds-button--primary" id="png">PNG 저장</button><button type="button" class="ds-button ds-button--large ds-button--secondary" id="svg">SVG 저장</button></div></div><p id="status" role="status"></p></section></form>
<div class="prose">${fold(`<h2>QR코드에 유효기간이 있나요?</h2><p>없어요. 내용이 QR 그림 안에 바로 담겨서 도구팡이 없어져도 계속 읽혀요. 다만 연결한 주소가 사라지면 그 페이지는 열리지 않아요.</p>
<h2>만든 뒤에 주소를 바꿀 수 있나요?</h2><p>아니요. 내용이 바뀌면 QR을 새로 만들어야 해요. 인쇄하기 전에 휴대폰으로 읽어 보세요.</p>
<h2>얼마나 크게 인쇄해야 하나요?</h2><p>담은 내용이 길수록 칸이 작아져서 더 크게 인쇄해야 해요. 실제 크기로 한 장 뽑아 읽어 본 뒤에 여러 장 인쇄하세요.</p>
<h2>와이파이 QR은 어떻게 쓰나요?</h2><p>휴대폰 카메라로 비추면 비밀번호를 치지 않고 연결할 수 있어요. 비밀번호가 QR 안에 들어 있으니 손님용 와이파이로 만드세요.</p>
<h2>넣은 내용이 저장되나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 만들고 서버로 보내지 않아요.</p>
<p class="note">QR코드는 덴소웨이브의 등록 상표예요.</p>`)}</div>`, `const run=()=>{};QR.start();`, '<script src="/color.js"></script><script src="/qr.js"></script>');
// 달력. 공휴일 표는 calendar.js의 자료로 만든다
{ const C = require('./site/calendar.js'), Y = 2027, d = c => `${c.m}월 ${c.d}일(${C.DOW[c.w]})`, span = (a, b) => a.m === b.m && a.d === b.d ? d(a) : `${d(a)} ~ ${a.m === b.m ? `${b.d}일(${C.DOW[b.w]})` : d(b)}`;
  const nums = (n, on, unit) => Array.from({ length: n }, (_, i) => `<option value="${i + 1}"${i + 1 === on ? ' selected' : ''}>${i + 1}${unit}</option>`).join(''), pick = (id, label, options) => `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select ds-select--large" id="${id}" aria-label="${label}">${options}</select>${icon('down', 'small', 'ds-select-icon')}</span>`;
  const label = t => `<div class="ds-field-label-row"><span class="ds-field-label">${t}</span></div>`;
  page('calendar.html', `${Y}년 달력 무료 다운로드 - 공휴일 포함 PDF·엑셀·한글파일·이미지`, `${Y}년 달력을 무료로 받으세요. 공휴일과 대체공휴일, 음력, 절기가 들어 있어요. A4 PDF, 엑셀, 한글파일(hwp), 이미지로 저장하고 사진과 생일도 넣을 수 있어요.`, `<form class="cal"><section class="panel result stack" aria-label="달력">
<div class="cal-top"><strong id="when">${Y}년 1월</strong><span id="turn">${`<button type="button" class="ds-button ds-button--medium ds-button--secondary" id="prev" aria-label="이전 달">${icon('left', 'small')}</button><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="next" aria-label="다음 달">${icon('forward', 'small')}</button>`}</span></div>
<div class="cal-view"><canvas id="view" width="842" height="595" role="img" aria-label="${Y}년 1월"></canvas><p id="drag" hidden>사진을 끌면 보이는 곳을 바꿀 수 있어요</p></div>
<div class="saves"><button type="button" class="ds-button ds-button--large ds-button--primary" id="pdf">${icon('save')}PDF 저장</button><button type="button" class="ds-button ds-button--large ds-button--secondary" id="image">이미지</button><button type="button" class="ds-button ds-button--large ds-button--secondary" id="excel">엑셀</button><button type="button" class="ds-button ds-button--large ds-button--secondary" id="hwp">한글파일</button><button type="button" class="ds-button ds-button--large ds-button--secondary" id="print">인쇄</button></div>
<div class="cal-say"><p id="status" role="status"></p><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="rest" hidden>12달 모두 받기 (ZIP)</button></div></section>
<div class="panel stack"><div class="two">${select('span', '한 장에', '<option value="month">한 달</option><option value="year">1년</option>')}${select('way', '방향', '<option value="wide">가로</option><option value="tall">세로</option>')}</div>${select('look', '디자인', '<option value="line">깔끔한</option><option value="band">색 띠</option><option value="huge">큰 글씨</option>')}
<div class="folds"><details class="fold"><summary><span>색과 사진</span>${icon('down', 'small')}</summary><div class="stack"><div>${label('색')}${colorPicker('tone', [['ink', '색']], true)}</div>
<div>${label('사진')}<div class="pics"><label class="ds-button ds-button--medium ds-button--secondary logo-pick">${icon('picture', 'small')}사진 넣기<input id="photo" type="file" accept="image/*,.heic" multiple></label><span id="pics"></span></div><p class="hint" id="pic-say" hidden></p></div>
</div></details><details class="fold"><summary><span>생일·기념일</span>${icon('down', 'small')}</summary><div class="stack"><div><div class="mine-add">${pick('kind', '양력이나 음력', '<option value="sun">양력</option><option value="moon">음력</option>')}${pick('mm', '월', nums(12, 1, '월'))}${pick('dd', '일', nums(31, 1, '일'))}<input class="ds-input ds-input--large" id="name" maxlength="20" autocomplete="off" placeholder="예: 엄마 생신" aria-label="이름"><button type="button" class="ds-button ds-button--large ds-button--secondary" id="add">넣기</button></div><p class="hint" id="mine-say" role="status"></p><div class="chips" id="mine"></div></div>
</div></details><details class="fold"><summary><span>음력·시작 요일·종이</span>${icon('down', 'small')}</summary><div class="stack"><div class="checks">${check('moon', '음력').replace('type="checkbox"', 'type="checkbox" checked')}${check('days', '절기·기념일').replace('type="checkbox"', 'type="checkbox" checked')}</div>
<div class="two">${select('start', '한 주의 시작', '<option value="0">일요일</option><option value="1">월요일</option>')}${select('paper', '종이', '<option value="a4">A4</option><option value="a3">A3</option>')}</div></div></details></div></div></form>
<div class="prose is-table"><h2>${Y}년 공휴일과 대체공휴일</h2><table><thead><tr><th scope="col">날짜</th><th scope="col">이름</th></tr></thead><tbody>${C.holidays(Y).map(h => `<tr><td>${span(h.from, h.to)}</td><td>${h.name}</td></tr>`).join('')}</tbody></table>
<h2>${Y}년에 3일 넘게 쉬는 연휴</h2><table><thead><tr><th scope="col">날짜</th><th scope="col">며칠</th></tr></thead><tbody>${C.breaks(Y).map(r => `<tr><td>${span(r[0], r.at(-1))}</td><td>${r.length}일</td></tr>`).join('')}</tbody></table>
<h2>${Y}년 달력 한 장</h2><a href="/img/2027-calendar.png" download="2027년 달력.png"><img src="/img/2027-calendar.png" width="1786" height="2526" loading="lazy" alt="${Y}년 달력, 공휴일과 대체공휴일이 표시된 A4 한 장"></a></div>
<div class="prose">${fold(`<h2>${Y}년 달력을 엑셀로 받으면 일정을 쓸 수 있나요?</h2><p>네. 1월부터 12월까지 시트가 하나씩 있고, 날짜 아래 빈 칸에 일정을 쓰면 돼요. 오늘 날짜 칸에는 색이 들어와요.</p>
<h2>한글파일 달력도 고칠 수 있나요?</h2><p>네. 달마다 표로 되어 있어서 칸을 눌러 바로 쓸 수 있어요. 한글 프로그램이 없으면 <a href="/hwp-edit">한글파일 편집·서명</a>에서 열어 고치세요.</p>
<h2>음력 생일은 어떻게 넣나요?</h2><p>'생일·기념일'에서 음력을 고르고 날짜와 이름을 넣으면 ${Y}년 양력 날짜로 바꿔서 달력에 넣어요. 음력 30일이 없는 달이면 29일에 들어가요.</p>
<h2>사진 달력도 만들 수 있나요?</h2><p>네. 사진을 1장 넣으면 모든 달에, 12장 넣으면 1월부터 차례로 들어가요. 사진을 끌어서 보이는 곳을 맞출 수 있어요. 선명하게 인쇄하려면 휴대폰 원본 사진을 넣으세요.</p>
<h2>사진과 생일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 만들어요. 생일과 고른 모양은 다음에 다시 쓰도록 이 브라우저에만 남고, 사진은 남기지 않아요.</p>
<h2>노동절과 제헌절도 빨간 날인가요?</h2><p>네. 두 날 모두 공휴일이에요. ${Y}년에는 둘 다 토요일이라 5월 3일(월)과 7월 19일(월)이 대체공휴일이에요. 현충일(6월 6일)은 일요일이지만 대체공휴일이 없어요.</p>
<h2>가게나 회사에서 나눠 줘도 되나요?</h2><p>네. 만든 달력은 자유롭게 인쇄하고 나눠 줄 수 있어요. 직접 넣은 사진은 써도 되는 사진인지 확인하세요.</p>
<p class="note">공휴일·음력·절기는 한국천문연구원 ${Y}년 달력자료(2026년 12월 26일 확인) 기준이에요. 임시공휴일이 새로 정해지면 달라질 수 있어요. 글꼴은 Pretendard(OFL)예요.</p>`)}</div>`, `const run=()=>{};Calendar.start();`, '<script src="/color.js"></script><script src="/papers.js"></script><script src="/xlsx.js"></script><script src="/calendar.js"></script>');
}
// 사다리타기, 돌림판, 핀볼 뽑기. 계산은 ladder.js, wheel.js, pinball.js, 함께 쓰는 것은 draw.js
{ const act = (id, label, i, kind = 'secondary', attrs = '') => `<button type="button" class="ds-button ds-button--large ds-button--${kind}" id="${id}" ${attrs}>${icon(i, 'small')}<span data-t>${label}</span></button>`;
  const names = (label, hint, rows) => field('names', label, `<textarea class="ds-input ds-input--large" id="names" rows="${rows}" autocomplete="off" spellcheck="false"></textarea>`, `<p class="hint">${hint}</p>`);
  // 뽑을 것을 적는 칸. 움직임은 draw.js의 Draw.entries. more를 주면 몇 배로 할지 고르는 칸을 켤 수 있다
  const entries = (unit, holder, more = '') => `<div class="ent"><div class="names-top"><span class="ds-field-label" id="ent-title" data-unit="${unit}">${unit} <b id="ent-n"></b></span><button type="button" class="ds-button ds-button--small ds-button--ghost" id="ent-mix" hidden>섞기</button><button type="button" class="ds-button ds-button--small ds-button--secondary" id="paste-open">한꺼번에 넣기</button></div><ol class="ent-list" id="ent-list" aria-labelledby="ent-title"></ol><button type="button" class="ds-button ds-button--medium ds-button--secondary ds-button--block" id="ent-add">${icon('plus', 'small')}${unit} 더하기</button>${more ? check('ent-more', more) : ''}<p class="hint" id="ent-say" role="status"></p></div>
<dialog class="signer" id="paste" aria-labelledby="paste-title"><p class="panel-title" id="paste-title">${unit} 한꺼번에 넣기</p><p class="hint">카톡이나 엑셀에서 복사한 명단을 그대로 넣으세요. 줄이나 쉼표로 나눠요.</p><textarea class="ds-input ds-input--large" id="names" rows="8" autocomplete="off" spellcheck="false" aria-label="${unit}" placeholder="${holder}"></textarea><p class="paste-say" id="paste-say" role="status"></p><div class="kdk-save"><button type="button" class="ds-button ds-button--large ds-button--primary" id="paste-go">넣기</button><button type="button" class="ds-button ds-button--large ds-button--ghost" id="paste-close">닫기</button></div></dialog>`;
  const full = `<button type="button" class="ds-button ds-button--medium ds-button--ghost" id="full" hidden>${icon('full', 'small')}<span data-t>크게 보기</span></button>`;
  // 가로줄을 아무 데나 그은 사다리에서 맨 왼쪽 사람이 자리마다 도착할 확률. 가로줄 하나를 지날 때마다 옆으로 옮길 확률을 곱해 간다
  const plain = (n, lines) => { let p = Array.from({ length: n }, (_, i) => i ? 0 : 1); while (lines--) p = p.map((v, i) => v * (1 - ((i > 0) + (i < n - 1)) / (n - 1)) + ((p[i - 1] || 0) + (p[i + 1] || 0)) / (n - 1)); return p; };
  // 대진표 쪽들. 짜는 셈은 match.js, 화면 공통은 match-ui.js, 엑셀·한글 저장은 forms.js, 쪽마다 다른 것은 cup.js·league.js
  // shots.js가 만든 인원별 그림을 옆으로 밀어 본다. 아직 없는 그림은 건너뛴다
  const shots = (label, name, sizes, say) => `<div class="shots" tabindex="0" role="group" aria-label="${label}, 옆으로 밀어서 보기">${sizes.map(n => { const f = `/img/${name}-${n}.png`; if (!fs.existsSync(__dirname + '/site' + f)) return ''; const b = fs.readFileSync(__dirname + '/site' + f).subarray(16, 24), [head, file, what] = say(n); return `<a href="${f}" download="${file}.png"><span>${head}</span><img src="${f}" width="${b.readUInt32BE(0)}" height="${b.readUInt32BE(4)}" loading="lazy" alt="${file}. ${what}"></a>`; }).join('')}</div>`;
  // 인원 고르기: 하나씩 바꾸거나(길게 누르면 빠르게) 숫자를 바로 쓴다. 움직임은 draw.js의 Draw.roster
  const many = (label, unit, min, max, on) => `<div class="ds-field"><div class="ds-field-label-row"><label class="ds-field-label" for="n">${label}</label></div><div class="many-set"><button type="button" id="n-less" aria-label="한 ${unit} 줄이기">${icon('minus')}</button><span class="unit"><input class="ds-input" id="n" type="text" inputmode="numeric" maxlength="2" autocomplete="off" value="${on}" aria-describedby="n-say"><span>${unit}</span></span><button type="button" id="n-more" aria-label="한 ${unit} 늘리기">${icon('plus')}</button></div><p class="hint" id="n-say">${min}${unit}부터 ${max}${unit}까지 돼요. 숫자를 눌러 바로 써도 돼요.</p></div>`;
  // 이름 칸은 인원만큼 나온다(Draw.roster). 움직임이 켜지기 전에도 자리가 흔들리지 않게 처음 인원만큼 미리 그려 둔다
  const nameBox = (unit, on, holder, { say = '', more = '' } = {}) => `<div class="names"><div class="names-top"><span class="ds-field-label" id="names-title">${unit === '팀' ? '팀 이름' : '이름'}</span>${more}<button type="button" class="ds-button ds-button--small ds-button--secondary" id="paste-open">명단 붙여넣기</button></div><ol class="names-list" id="names-list" aria-labelledby="names-title">${Array.from({ length: on }, (_, i) => `<li><label><span>${i + 1}</span><input type="text" placeholder="${unit === '팀' ? '팀 이름' : '이름'}" disabled></label></li>`).join('')}</ol><button type="button" class="ds-button ds-button--medium ds-button--secondary ds-button--block" id="names-rest" hidden></button><p class="hint" id="names-say" role="status"></p></div>
<dialog class="signer" id="paste" aria-labelledby="paste-title"><p class="panel-title" id="paste-title">명단 붙여넣기</p><p class="hint">카톡이나 엑셀에서 복사한 명단을 그대로 넣으세요. 번호와 쉼표는 알아서 떼요.${say}</p><textarea class="ds-input ds-input--large" id="names" rows="8" autocomplete="off" spellcheck="false" aria-label="명단" placeholder="${holder.join('&#10;')}"></textarea><p class="paste-say" id="paste-say" role="status"></p><div class="kdk-save"><button type="button" class="ds-button ds-button--large ds-button--primary" id="paste-go">넣기</button><button type="button" class="ds-button ds-button--large ds-button--ghost" id="paste-close">닫기</button></div></dialog>`;
  const teams = (label, holder, [min, max, on], unit = '팀', say = '') => `<div class="panel stack">${many(label, unit, min, max, on)}${nameBox(unit, on, holder, { say })}</div>`;
  const blanks = (say, image) => `<details class="fold cups-blank"><summary><span>손으로 적을 빈 양식</span>${icon('down', 'small')}</summary><div class="stack"><p class="hint">${say}</p><div class="draw-acts cups-acts">${act('blank-hwp', '한글 저장', 'page')}${act('blank-excel', '엑셀 저장', 'table')}${image ? act('blank-image', '이미지 저장', 'save') : ''}</div></div></details>`;
  const make = '<div class="kdk-make"><p id="sum"></p><button type="button" class="ds-button ds-button--large ds-button--primary" id="make">대진표 만들기</button></div>';
  const side = k => `<div class="vs-side"><button type="button" class="vs-win" id="pad-w${k}" aria-pressed="false"><b id="pad-n${k}"></b><span>이겼어요</span></button><input class="ds-input ds-input--large" id="pad-s${k}" inputmode="numeric" autocomplete="off" placeholder="점수"></div>`;
  const vsPad = `<dialog class="signer" id="pad" aria-labelledby="pad-title"><p class="panel-title" id="pad-title" tabindex="-1"></p><div class="vs">${side(0)}${side(1)}</div><button type="button" class="vs-win vs-draw" id="pad-draw" aria-pressed="false" hidden>비겼어요</button><p class="hint">점수는 적지 않아도 돼요.</p><div class="kdk-save"><button type="button" class="ds-button ds-button--large ds-button--primary" id="pad-save"></button><button type="button" class="ds-button ds-button--large ds-button--ghost" id="pad-clear">결과 지우기</button><button type="button" class="ds-button ds-button--large ds-button--ghost" id="pad-close">닫기</button></div></dialog>`;
  // 대진표 위: 얼마나 했는지, 우리 팀 고르기, 링크, 라운드별 진행 막대, 다음 경기 한 줄
  const linker = act('link', '링크 보내기', 'send', 'primary'), picker = (label) => `<span class="ds-select-wrap"><select class="ds-input ds-select" id="me" aria-label="${label}"></select>${icon('down', 'small', 'ds-select-icon')}</span>`;
  const mineCard = '<div class="next" id="mine" aria-live="polite"><div class="next-say"><p class="next-when"><span id="mine-when"></span><b id="mine-where"></b></p><p class="next-vs" id="mine-team"><b id="mine-a"></b><span id="mine-v"></span><b id="mine-b"></b></p></div><button type="button" class="ds-button ds-button--large ds-button--secondary" id="mine-go">결과 넣기</button></div>';
  const playTop = (label, card = mineCard, champ = '') => `<section class="panel play-top" aria-label="진행"><div class="play-bar"><h2 class="panel-title" id="left"></h2><div class="play-tools">${picker(label)}${linker}</div></div><div class="steps" id="steps" role="group" aria-label="라운드로 가기"></div>${card}${champ}<p class="hint" id="say" role="status"></p></section>`;
  // 사람마다 언제 치는지 보는 표
  const strip = (title, say) => `<section class="panel" aria-labelledby="strip-title"><h2 class="panel-title" id="strip-title">사람마다 ${title}</h2><p class="hint">${say}</p><div class="strip" tabindex="0" role="group" aria-label="사람마다 ${title}, 옆으로 밀어서 보기"><table id="strip"></table></div></section>`;
  const files = `${act('image', '이미지 저장', 'save')}${act('excel', '엑셀 저장', 'table')}${act('hwp', '한글 저장', 'page')}${act('copy', '글로 복사', 'copy')}`;
  const CHAMP = '<p class="champ" id="champ" hidden></p>', cupPlay = `<div class="cups is-draw" id="play" hidden>${playTop('우리 팀 고르기', mineCard, CHAMP)}
<section class="panel" aria-label="대진표"><div id="cup"></div></section>
<div class="draw-acts cups-acts">${files}${act('again-draw', '다시 뽑기', 'mix')}${act('edit', '명단 고치기', 'pen')}</div></div>${vsPad}`;
  const MATCH = '<script src="/draw.js"></script><script src="/match.js"></script><script src="/match-ui.js"></script><script src="/forms.js"></script>', seg4 = s => s.replace('--n:2', '--n:4');
  const M = require('./site/match.js'), PRIVATE = '<h2>넣은 이름이 서버에 저장되나요?</h2><p>아니요. 명단과 결과는 지금 쓰는 브라우저에만 남아요. 링크에는 이름과 결과가 들어 있으니 함께하는 사람에게만 보내세요.</p>', RESEND = '<h2>링크를 보낸 뒤에 결과를 넣으면 어떻게 되나요?</h2><p>이미 보낸 링크는 그대로예요. 링크 안에 그때까지의 결과가 들어 있어서, 바뀐 대진표를 보여 주려면 링크를 다시 보내야 해요.</p>';
  { const rows = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20, 24, 32].map(n => `<tr><td>${n}팀</td><td>${M.full(n) === 4 ? '4강' : M.full(n) + '강'}</td><td>${M.full(n) - n ? M.full(n) - n + '팀' : '없음'}</td><td>${n - 1}경기</td></tr>`).join('');
  page('tournament.html', '토너먼트 대진표 만들기 - 8강·16강·32강 한글·엑셀 양식 무료', '팀 이름을 붙여 넣으면 부전승까지 맞춘 토너먼트 대진표가 바로 나와요. 2팀부터 64팀까지 무작위 뽑기나 시드로 짜고, 이긴 팀을 누르면 다음 경기로 올라가요. 한글, 엑셀, 이미지로 저장하고 빈 양식도 받을 수 있어요. 가입 없이 무료예요.', `<form class="cal is-draw" id="setup">${teams('몇 팀이 나오나요?', ['한강 FC', '남산 FC', '북악 FC', '관악 FC'], [2, 64, 8])}
<div class="panel stack">${make}${opts('자리 정하기·3·4위전', `<div>${select('mode', '자리 정하기', '<option value="mix">무작위</option><option value="order">적은 순서</option><option value="seed">시드 순서</option>')}<p class="hint" id="mode-hint"></p></div>
${select('third', '3·4위전', '<option value="0">안 해요</option><option value="1">해요</option>')}`)}</div>
${blanks('위에서 고른 팀 수대로 저장해요. 팀 수가 8이나 16이 아니면 부전승 자리를 비워 둬요.', true)}</form>
${cupPlay}
<div class="prose"><h2>팀 수별 토너먼트 대진표</h2><p>이름을 적어 쓰는 빈 대진표예요. 그림을 누르면 저장돼요.</p>${shots('팀 수별 토너먼트 대진표', 'cup', [...Array.from({ length: 14 }, (_, i) => i + 3), 32], n => [n === 4 || n === 8 || n === 16 || n === 32 ? `${n}강` : `${n}팀`, n === 4 || n === 8 || n === 16 || n === 32 ? `${n}강 대진표` : `${n}팀 토너먼트 대진표`, `빈 양식, 모두 ${n - 1}경기`])}</div>
<div class="prose">${fold(`<h2>팀 수가 8이나 16이 아니면 어떻게 하나요?</h2><p>빈자리만큼 부전승을 줘요. 6팀이면 8강 대진표에 두 자리가 비어서, 2팀은 첫 경기 없이 준결승으로 올라가요. 부전승은 한쪽에 몰리지 않게 위아래로 나눠 놓고, 시드 순서로 짜면 앞 번호 팀이 부전승을 받아요.</p><div class="kdk-table"><table><thead><tr><th scope="col">참가</th><th scope="col">대진표</th><th scope="col">부전승</th><th scope="col">경기 수</th></tr></thead><tbody>${rows}</tbody></table></div><p>한 경기에 한 팀씩 떨어지니까 경기 수는 언제나 참가 팀보다 하나 적어요. 3·4위전을 하면 한 경기가 늘어요.</p>
<h2>시드 순서로 짜면 무엇이 다른가요?</h2><p>잘하는 팀끼리 일찍 만나지 않게 자리를 정해요. 8팀이면 첫 경기가 1번 대 8번, 4번 대 5번, 2번 대 7번, 3번 대 6번이에요. 앞 번호 팀이 계속 이기면 1번과 2번은 결승에서 만나요.</p>
<h2>한글이나 엑셀로 저장한 대진표를 고칠 수 있나요?</h2><p>네. 그림이 아니라 표로 저장해서 이름과 글씨 크기를 바꿀 수 있어요. 한글 저장은 처음 한 번 한글 파일을 만드는 프로그램(약 30MB)을 받아서 조금 걸려요. 33팀이 넘으면 위쪽, 아래쪽, 결승 세 장으로 나눠요.</p>
<h2>이긴 팀을 잘못 눌렀어요. 고칠 수 있나요?</h2><p>그 경기를 다시 누르면 고칠 수 있어요. 이긴 팀이 바뀌면 그 뒤 경기의 결과는 맞지 않게 되니까, 몇 경기가 지워지는지 먼저 물어봐요.</p>
<h2>8팀 토너먼트 대진표는 경우의 수가 몇 가지인가요?</h2><p>315가지예요. 8팀을 줄 세우는 방법 40,320가지를, 자리를 맞바꿔도 같은 대진이 되는 128가지로 나눈 값이에요. 같은 방법으로 4팀은 3가지, 16팀은 638,512,875가지예요.</p>
${RESEND}
${PRIVATE}`)}</div>`, `const run=()=>{};Cup.start('single');`, MATCH + '<script src="/cup.js"></script>'); }
  { const rows = [4, 5, 6, 7, 8, 10, 12, 16, 24, 32].map(n => `<tr><td>${n}팀</td><td>${n - 1}경기</td><td>${n * 2 - 2}경기 또는 ${n * 2 - 1}경기</td></tr>`).join('');
  page('double-elimination.html', '더블 엘리미네이션 대진표 만들기 - 4팀·8팀·16팀 패자조 자동', '팀 이름을 넣으면 승자조와 패자조가 이어진 더블 엘리미네이션 대진표가 나와요. 3팀부터 32팀까지, 진 팀은 패자조로 알아서 내려가고 결승 2차전도 정할 수 있어요. 한글, 엑셀, 이미지로 저장하고 링크로 보내세요. 가입 없이 무료예요.', `<form class="cal is-draw" id="setup">${teams('몇 팀이 나오나요?', ['블루', '레드', '그린', '옐로'], [3, 32, 8])}
<div class="panel stack">${make}${opts('자리 정하기·결승 방식', `<div>${select('mode', '자리 정하기', '<option value="mix">무작위</option><option value="order">적은 순서</option><option value="seed">시드 순서</option>')}<p class="hint" id="mode-hint"></p></div>
<div>${select('again', '패자조 팀이 결승을 이기면', '<option value="1">한 번 더 해요</option><option value="0">바로 우승</option>')}</div>`)}</div>
${blanks('위에서 고른 팀 수대로 승자조와 패자조를 저장해요.', true)}</form>
${cupPlay}
<div class="prose">${fold(`<h2>더블 엘리미네이션은 어떤 방식인가요?</h2><p>두 번 져야 떨어지는 토너먼트예요. 모두 승자조에서 시작하고, 한 번 지면 패자조로 내려가요. 패자조에서 또 지면 탈락이에요. 마지막에 승자조에서 끝까지 이긴 팀과 패자조에서 살아남은 팀이 결승을 해요. 첫 경기에서 강한 팀을 만나 져도 우승할 기회가 남아서 게임 대회와 당구, 팔씨름 대회에서 많이 써요.</p>
<h2>8팀 더블 엘리미네이션은 어떤 순서로 하나요?</h2><p>모두 14경기예요. 승자조 1라운드 4경기를 하고, 진 4팀이 패자조 1라운드 2경기를 해요. 승자조 2라운드에서 진 2팀은 패자조 2라운드로 내려가서 먼저 이긴 팀과 만나요. 승자조 결승에서 진 팀은 패자조 결승으로 가요. 마지막이 결승이고, 패자조 팀이 이기면 한 경기를 더 할 수 있어요.</p>
<h2>결승 2차전은 왜 하나요?</h2><p>승자조에서 올라온 팀은 결승 전까지 한 번도 지지 않았어요. 결승에서 처음 졌는데 바로 준우승이 되면 혼자만 한 번 지고 떨어지는 셈이라, 똑같이 두 번 져야 떨어지게 한 경기를 더 해요. 시간이 없으면 ‘바로 우승’을 골라 결승 한 번으로 끝내세요.</p>
<h2>일반 토너먼트보다 경기가 얼마나 많은가요?</h2><p>두 배쯤이에요. 8팀이면 토너먼트는 7경기, 더블 엘리미네이션은 14경기예요. 한 경기에 20분이고 한 곳에서 한다면 2시간 20분과 4시간 40분이에요.</p><div class="kdk-table"><table><thead><tr><th scope="col">참가</th><th scope="col">토너먼트</th><th scope="col">더블 엘리미네이션</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>팀 수가 8이나 16이 아니면 어떻게 하나요?</h2><p>모자라는 자리는 부전승으로 채워요. 승자조에서 부전승이 있으면 내려올 팀도 없으니, 패자조에서 만날 상대가 없는 팀은 다음 라운드로 바로 올라가게 이어 놓았어요.</p>
<h2>첫 경기에서 만난 팀을 패자조에서 바로 또 만나나요?</h2><p>아니요. 승자조에서 내려오는 팀을 반대쪽 자리로 보내서, 이미 만난 상대와 늦게 다시 붙게 했어요. 8팀이면 패자조 2라운드까지, 16팀이면 패자조 3라운드까지는 같은 상대를 다시 만나지 않아요.</p>
${RESEND}
${PRIVATE}`)}</div>`, `const run=()=>{};Cup.start('double');`, MATCH + '<script src="/cup.js"></script>'); }
  // 리그전. 경기 목록과 순위표는 KDK와 같은 모양을 쓴다
  const leaguePlay = (more = '') => `<div class="cups is-draw" id="play" hidden><div class="kdk">${playTop('우리 팀 고르기')}
<section class="panel kdk-list" aria-label="경기"><div id="games"></div></section>
<section class="panel kdk-rank" id="rank-box" aria-labelledby="rank-title"><h2 class="panel-title" id="rank-title"></h2><table id="rank"></table></section>
<div class="draw-acts kdk-acts">${files}${act('edit', '명단 고치기', 'pen')}</div></div>
<section class="panel" aria-labelledby="cross-title"><h2 class="panel-title" id="cross-title">리그표</h2><div class="cross" tabindex="0" role="group" aria-label="리그표, 옆으로 밀어서 보기"><table id="cross"></table></div></section>${more}</div>${vsPad}`;
  { const order = [4, 5, 6, 7, 8, 10].map(n => `<tr><td>${n}팀</td><td>${M.league(n).map((r, i) => `<span>${i + 1}라운드 ${r.games.map(([a, b]) => `${a + 1}-${b + 1}`).join(', ')}${r.rest === null ? '' : ` (${r.rest + 1} 쉼)`}</span>`).join(' ')}</td></tr>`).join(''), count = [3, 4, 5, 6, 7, 8, 9, 10, 12, 16, 20].map(n => `<tr><td>${n}팀</td><td>${n - 1 + n % 2}라운드</td><td>${n * (n - 1) / 2}경기</td><td>${n - 1}경기</td></tr>`).join('');
  page('league.html', '리그전 대진표 만들기 - 순위 자동 계산, 한글·엑셀 양식 무료', '팀 이름을 넣으면 모든 팀이 한 번씩 만나는 리그전 대진표가 라운드별로 나와요. 3팀부터 20팀까지, 점수를 넣으면 승점과 득실로 순위가 바로 바뀌어요. 점수만 넣으면 순위가 나오는 엑셀과 한글 양식도 받을 수 있어요. 가입 없이 무료예요.', `<form class="cal is-draw" id="setup">${teams('몇 팀이 나오나요?', ['한강 FC', '남산 FC', '북악 FC', '관악 FC', '인왕 FC'], [3, 20, 6])}
<div class="panel stack">${make}${opts('두 번씩 만나기·순위 방식', `${select('twice', '같은 팀과', '<option value="0">한 번씩</option><option value="1">두 번씩</option>')}
<div>${select('rule', '순위 정하기', '<option value="point">승점</option><option value="wins">이긴 경기 수</option>')}<p class="hint" id="rule-hint"></p></div>`)}</div>
${blanks('위에서 고른 팀 수대로 저장해요. 엑셀은 점수를 넣으면 순위가 나와요.', false)}</form>
${leaguePlay()}
<div class="prose">${fold(`<h2>5팀, 6팀 리그전 대진 순서는 어떻게 되나요?</h2><p>모든 팀이 한 번씩 만나는 풀리그 순서예요. 1-4는 1번 팀과 4번 팀의 경기라는 뜻이에요. 홀수 팀이면 라운드마다 한 팀씩 돌아가며 쉬어요.</p><div class="kdk-table"><table><thead><tr><th scope="col">참가</th><th scope="col">대진</th></tr></thead><tbody>${order}</tbody></table></div>
<h2>팀 수에 따라 몇 경기를 하나요?</h2><p>팀 수에 하나 적은 수를 곱하고 2로 나눠요. 6팀이면 6 × 5 ÷ 2 = 15경기예요. 두 번씩 만나면 두 배인 30경기예요.</p><div class="kdk-table"><table><thead><tr><th scope="col">참가</th><th scope="col">라운드</th><th scope="col">모든 경기</th><th scope="col">한 팀이 하는 경기</th></tr></thead><tbody>${count}</tbody></table></div>
<h2>승점이 같으면 순위를 어떻게 정하나요?</h2><p>승점으로 정할 때는 득실차, 넣은 점수, 맞대결 순서로 봐요. 이긴 경기 수로 정할 때는 맞대결을 먼저 보고 그다음이 득실차예요. 끝까지 같으면 같은 순위로 보여요. 대회마다 정하는 순서가 다르니 시작하기 전에 참가 팀과 맞춰 두세요.</p>
<h2>축구 말고 탁구나 배드민턴 리그전에도 쓸 수 있나요?</h2><p>네. ‘이긴 경기 수’를 고르면 무승부 없이 이긴 횟수로 순위를 매겨요. 탁구라면 점수 칸에 3 대 1처럼 이긴 세트 수를 넣으세요.</p>
<h2>엑셀 양식은 어떻게 쓰나요?</h2><p>경기 시트의 노란 칸에 점수를 넣으면 순위 시트의 승, 무, 패, 득실, 승점, 순위가 저절로 바뀌어요. 팀 이름을 넣고 저장하면 이름이 들어간 채로 나와요. 이긴 경기 수로 정한 엑셀은 맞대결을 계산하지 않아서, 이긴 경기가 같은 팀은 직접 확인해야 해요.</p>
${RESEND}
${PRIVATE}`)}</div>`, `const run=()=>{};League.start();`, MATCH + '<script src="/league.js"></script>'); }
  // 조별리그: 조 나누기, 조별 순위, 결선 토너먼트
  const poolPlay = `<div class="cups is-draw" id="play" hidden>${playTop('우리 팀 고르기', mineCard, CHAMP)}
<div class="pools" id="pools"></div>
<section class="panel" aria-labelledby="final-title"><h2 class="panel-title" id="final-title">결선 토너먼트</h2><div class="pool-wild" id="wild-box" hidden><b id="wild-title"></b><p class="hint" id="wild-say"></p><div class="pool-tie" id="wild-tie" hidden></div></div><div id="cup"></div></section>
<div class="draw-acts cups-acts">${files}${act('again-draw', '조 다시 뽑기', 'mix')}${act('edit', '명단 고치기', 'pen')}</div></div>${vsPad}`;
  { const P = require('./site/pools.js'), rows = [[8, 2], [9, 3], [12, 3], [12, 4], [16, 4], [20, 4], [24, 6], [32, 8]].map(([n, g]) => { const wild = P.spare(g, 2) > 0, c = P.count(n, g, 2, wild); return `<tr><td>${n}팀</td><td>${n / g}팀씩 ${g}조</td><td>${c.league}경기</td><td>${M.called(M.full(c.q) / 2)}${wild ? ` (3위 ${P.spare(g, 2)}팀 포함)` : ''}</td><td>${c.league + c.cup}경기</td></tr>`; }).join('');
  page('group-stage.html', '조별리그 대진표 만들기 - 랜덤 조 편성부터 결선 토너먼트까지', '팀 이름을 넣으면 조를 무작위로 나누고 조별리그 대진표와 결선 토너먼트를 한 번에 만들어요. 6팀부터 32팀까지, 점수를 넣으면 조 순위가 정해지고 올라간 팀이 결선 자리에 들어가요. 한글, 엑셀로 저장할 수 있어요. 가입 없이 무료예요.', `<form class="cal is-draw" id="setup">${teams('몇 팀이 나오나요?', ['한강 FC', '남산 FC', '북악 FC', '관악 FC', '인왕 FC', '서초 FC', '마포 FC', '송파 FC'], [6, 32, 12])}
<div class="panel stack">${make}${opts('조 수·결선·순위 방식', `<div>${select('mode', '조 정하기', '<option value="mix">무작위</option><option value="seed">시드 나누기</option><option value="order">적은 순서</option>')}<p class="hint" id="mode-hint"></p></div>
${select('g', '조 수', '<option value="0">알아서</option>' + [2, 3, 4, 5, 6, 7, 8].map(g => `<option value="${g}">${g}조</option>`).join(''))}
<div>${select('up', '결선에 올라가는 팀', '<option value="2">조 2위까지</option><option value="1">조 1위만</option>')}<p class="hint" id="up-hint"></p></div>
<div id="wild-pick" hidden>${select('wild', '결선에 남는 자리', '<option value="1">다음 순위 팀</option><option value="0">부전승</option>')}<p class="hint" id="wild-hint"></p></div>
${select('rule', '조별 순위 정하기', '<option value="point">승점</option><option value="wins">이긴 경기 수</option>')}
${select('third', '3·4위전', '<option value="0">안 해요</option><option value="1">해요</option>')}`)}</div>
${blanks('위에서 고른 팀 수와 조 수대로 저장해요.', false)}</form>
${poolPlay}
<div class="prose">${fold(`<h2>조는 몇 개로 나누는 게 좋나요?</h2><p>한 조에 4팀이면 한 팀이 세 경기씩 해요. 2조, 4조, 8조로 나누면 조 2위까지 올라갔을 때 4강, 8강, 16강에 딱 맞아요. 아래는 조 2위까지 올라가고 3·4위전이 없을 때예요.</p><div class="kdk-table"><table><thead><tr><th scope="col">참가</th><th scope="col">조</th><th scope="col">조별 경기</th><th scope="col">결선</th><th scope="col">모두</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>조가 3개나 6개면 결선 자리가 비는데 어떻게 하나요?</h2><p>두 가지 가운데 골라요. ‘다음 순위 팀’은 3위 중 성적이 좋은 팀으로 자리를 채워요. 3조에서 2위까지 6팀이 올라가면 3위 2팀을 더해 8강을 해요. ‘부전승’은 빈자리만큼 조 1위가 첫 경기를 쉬어요. 5조에서 2위까지 올라가면 10팀이라 남는 6자리를 3위 5팀으로 채울 수 없어서, 부전승으로만 해요.</p>
<h2>3위끼리는 어떻게 견주나요?</h2><p>한 경기 평균 승점, 한 경기 평균 득실차, 한 경기 평균 득점 순서로 봐요. 조마다 팀 수가 다르면 경기 수도 달라서 평균으로 견줘요. 예를 들어 3경기에 승점 4점이면 평균 1.33점, 2경기에 승점 3점이면 평균 1.5점이라 뒤 팀이 앞서요.</p>
<h2>같은 조 팀을 결선에서 바로 또 만나나요?</h2><p>아니요. 조 1위와 2위는 대진표의 반대쪽에 놓아서 둘 다 계속 이기면 결승에서 만나요. 4조라면 8강은 A조 1위 대 B조 2위, C조 1위 대 D조 2위, B조 1위 대 A조 2위, D조 1위 대 C조 2위예요. 3위로 올라온 팀도 첫 경기에서는 같은 조 팀을 만나지 않아요.</p>
<h2>승점도 득실차도 같으면 누가 올라가나요?</h2><p>넣은 점수와 맞대결까지 봐요. 그래도 같으면 추첨으로 정하고, 추첨으로 정했다고 그 조 아래에 적어요. 직접 추첨했다면 이긴 팀을 눌러 맨 앞으로 옮기세요. 대회 규칙이 다르면 시작하기 전에 참가 팀과 맞춰 두세요.</p>
<h2>조 추첨만 할 수도 있나요?</h2><p>네. 팀 이름을 넣고 ‘무작위’로 만들면 조가 나와요. 마음에 들지 않으면 ‘조 다시 뽑기’를 눌러요. ‘시드 나누기’를 고르면 잘하는 팀이 한 조에 몰리지 않아요. 4조라면 위에 적은 네 팀이 서로 다른 조에 들어가요.</p>
<h2>엑셀로 저장하면 순위도 계산되나요?</h2><p>네. 경기 시트의 노란 칸에 점수를 넣으면 순위 시트에서 조마다 순위가 바뀌어요. 다만 엑셀 안에서는 맞대결과 추첨을 계산하지 않고, 결선 시트의 팀 이름은 직접 적어야 해요. 자동으로 올라가게 하려면 이 화면에서 결과를 넣으세요.</p>
${RESEND}
${PRIVATE}`)}</div>`, `const run=()=>{};Pools.start();`, MATCH + '<script src="/cup.js"></script><script src="/pools.js"></script>'); }
  // 배드민턴 복식: 성별과 급수를 맞춰 짜고, 사람이 바뀌면 남은 경기를 다시 짠다
  { const B = require('./site/badminton.js'), crew = `<dialog class="signer" id="crew" aria-labelledby="crew-title"><p class="panel-title" id="crew-title" tabindex="-1">사람이 바뀌었나요?</p><div class="stack crew"><div><p class="hint">간 사람은 눌러서 빼세요. 다시 누르면 돌아와요.</p><div class="chips" id="crew-list"></div></div>${field('crew-new', '늦게 온 사람', '<textarea class="ds-input ds-input--large" id="crew-new" rows="2" autocomplete="off" spellcheck="false" placeholder="박구름 여 C"></textarea>')}${field('crew-from', '다시 짤 곳', `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select ds-select--large" id="crew-from"></select>${icon('down', 'small', 'ds-select-icon')}</span>`, '<p class="hint">지금 치고 있는 라운드가 있으면 그다음 라운드를 고르세요.</p>')}<p id="crew-sum" role="status"></p></div><div class="kdk-save"><button type="button" class="ds-button ds-button--large ds-button--primary" id="crew-go">남은 경기 다시 짜기</button><button type="button" class="ds-button ds-button--large ds-button--ghost" id="crew-close">닫기</button></div></dialog>`;
  const rows = [[8, 2], [10, 2], [12, 2], [12, 3], [16, 3], [16, 4], [20, 4], [24, 4]].map(([n, c]) => { const t = B.total(n, 4), r = Math.ceil(t / c); return `<tr><td>${n}명</td><td>${c}개</td><td>${t}경기</td><td>${r}라운드</td><td>${[Math.floor(r * 15 / 60) + '시간', r * 15 % 60 ? r * 15 % 60 + '분' : ''].filter(Boolean).join(' ')}</td></tr>`; }).join('');
  page('badminton.html', '배드민턴 대진표 만들기 - 남복·여복·혼복, 급수 맞춰 자동 복식', '이름을 붙여 넣으면 배드민턴 복식 대진표를 코트마다 짜요. 4명부터 40명까지 남복, 여복, 혼복과 급수를 맞추고 같은 짝과 상대를 되도록 피해요. 늦게 온 사람이 있으면 남은 경기만 다시 짜요. 한글, 엑셀로 저장할 수 있어요. 가입 없이 무료예요.', `<form class="cal is-draw" id="setup">${teams('몇 명이 치나요?', ['1. 김하늘 남 B', '2. 이바다 여 C', '3. 박나무 남 A', '4. 최강산 남 초심'], [4, 40, 8], '명', ' ‘김하늘 남 B’처럼 성별과 급수를 함께 적어도 돼요.')}
<div class="panel stack"><div class="two">${select('courts', '코트 수', M.range(10).map(i => `<option value="${i + 1}"${i === 1 ? ' selected' : ''}>${i + 1}개</option>`).join(''))}${select('per', '한 사람 경기 수', [2, 3, 4, 5, 6, 7, 8].map(i => `<option value="${i}"${i === 4 ? ' selected' : ''}>${i}경기</option>`).join(''))}</div>${make}
${opts('남녀·급수 맞추기', `<div>${select('kind', '남녀', '<option value="any">섞어서</option><option value="set">성별 맞춰서</option><option value="mixed">혼복만</option>')}<p class="hint" id="kind-hint"></p></div>
<div>${select('level', '급수', '<option value="0">안 봐요</option><option value="1">비슷하게</option>')}<p class="hint" id="level-hint"></p></div>`)}</div>
${blanks('위에서 고른 인원과 코트 수대로 번호로 짜서 저장해요. 번호 옆에 이름을 적어 쓰세요.', false)}</form>
<div class="cups is-draw" id="play" hidden><div class="kdk">${playTop('내 이름 고르기')}
<section class="panel kdk-list" aria-label="경기"><div id="games"></div></section>
<section class="panel kdk-rank" id="rank-box" aria-labelledby="rank-title"><h2 class="panel-title" id="rank-title"></h2><table id="rank"></table></section>
<div class="draw-acts kdk-acts"><div class="crew-open">${act('crew-open', '늦게 온 사람·간 사람', 'mix')}</div>${files}${act('again-draw', '다시 짜기', 'mix')}${act('edit', '명단 고치기', 'pen')}</div></div>${strip('몇 라운드에 치는지', '숫자는 코트 번호예요. 빈 칸은 쉬는 라운드예요.')}</div>${vsPad}${crew}
<div class="prose">${fold(`<h2>배드민턴 복식 대진표는 어떤 순서로 짜나요?</h2><p>경기를 적게 친 사람과 오래 쉰 사람을 먼저 넣어요. 그다음 같은 사람과 다시 짝이 되거나 같은 상대를 또 만나는 일이 적게 자리를 바꿔요. 예를 들어 12명이 코트 2개에서 4경기씩 치면 12경기를 6라운드로 하고, 라운드마다 4명이 쉬어요.</p>
<h2>몇 명이 코트 몇 개면 얼마나 걸리나요?</h2><p>한 사람이 4경기씩 치고 한 경기에 15분 걸릴 때예요. 경기 시간은 점수와 쉬는 시간에 따라 달라요.</p><div class="kdk-table"><table><thead><tr><th scope="col">사람</th><th scope="col">코트</th><th scope="col">모든 경기</th><th scope="col">라운드</th><th scope="col">걸리는 시간</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>남복, 여복, 혼복을 나눠서 짤 수 있나요?</h2><p>네. ‘성별 맞춰서’를 고르면 남자 4명, 여자 4명, 남녀 한 명씩 짝인 경기만 나와요. ‘혼복만’을 고르면 모든 경기가 남녀 짝이에요. 남자 8명, 여자 4명이 혼복만 치면 여자가 두 배로 많이 쳐요. 이럴 때는 ‘성별 맞춰서’가 고르게 돌아가요.</p>
<h2>급수는 어떻게 맞추나요?</h2><p>A는 1, B는 2, C는 3, D는 4, 초심은 5로 보고 두 편의 합이 비슷하게 짜요. A와 D가 한 편이면 5라서, B와 C가 짝인 편과 맞아요. 급수를 적지 않은 사람은 C로 봐요.</p>
<h2>늦게 온 사람이나 먼저 간 사람이 있으면 어떻게 하나요?</h2><p>‘늦게 온 사람·간 사람’을 눌러 고치고 몇 라운드부터 다시 짤지 골라요. 그 앞 경기와 결과는 그대로 남아요. 늦게 온 사람은 그때까지 가장 적게 친 사람만큼 친 것으로 보고, 몰아서 치지 않고 다른 사람과 번갈아 들어가요.</p>
<h2>KDK 대진표와 무엇이 다른가요?</h2><p><a href="/kdk">KDK 대진표</a>는 4명부터 24명까지 처음부터 정해진 번호표대로 쳐요. 이 대진표는 40명까지 할 수 있고, 성별과 급수를 보고, 중간에 사람이 바뀌어도 이어서 짤 수 있어요. 대신 짤 때마다 대진이 달라져요.</p>
${RESEND}
${PRIVATE}`)}</div>`, `const run=()=>{};Badminton.start();`, MATCH + '<script src="/badminton.js"></script>'); }
  // KDK 대진표. 대진 계산과 화면은 kdk.js
  { const K = require('./site/kdk.js'), no = t => t.map(x => x + 1).join('·'), pad = k => `<div class="kdk-pad"><p><b id="pad-n${k}"></b><em id="pad-w${k}" hidden>이김</em></p><div class="kdk-keys" id="pad-k${k}" role="group" aria-labelledby="pad-n${k}"></div></div>`;
  const crowd = Array.from({ length: K.MAX - K.MIN + 1 }, (_, i) => K.MIN + i), rows = crowd.map(n => `<tr><td>${n}명</td><td>${K.plan(n, 1).map(g => `<span>${no(g.a)} : ${no(g.b)}</span>`).join(' ')}</td></tr>`).join('');
  page('kdk.html', 'KDK 대진표 4명부터 24명까지 - 인원 골라 바로, 점수와 순위 무료', '5명, 6명, 7명처럼 온 사람 수를 고르면 KDK 방식 복식 대진표가 바로 나와요. 4명부터 24명까지, 짝을 바꿔 가며 한 사람이 4경기를 쳐요. 점수를 넣으면 순위가 나오고 링크로 보낼 수 있어요. 인원별 빈 대진표 그림도 받으세요. 가입 없이 무료예요.', `<form class="cal is-draw" id="setup"><div class="panel stack">${many('몇 명이 치나요?', '명', K.MIN, K.MAX, 8)}${nameBox('명', 8, ['1. 김민수', '2. 박지훈', '3. 이수진', '4. 최영호'], { more: `<button type="button" class="ds-button ds-button--small ds-button--ghost" id="mix" hidden>${icon('mix', 'small')}번호 섞기</button>` })}</div>
<div class="panel stack">${select('courts', '코트', '<option value="1">1면</option><option value="2">2면</option><option value="3">3면</option><option value="4">4면</option>').replace('--n:2', '--n:4')}
<div class="kdk-make"><p id="sum"></p><p class="hint" id="few"></p><button type="button" class="ds-button ds-button--large ds-button--primary" id="make">대진표 만들기</button></div>${opts('게임 수·경기 수', `${select('game', '한 경기', '<option value="6">6게임</option><option value="4">4게임</option>')}
<div id="box-per" hidden>${select('per', '한 사람이 치는 경기', '<option value="4">4경기</option><option value="3">3경기</option>')}</div>`)}</div><details class="fold cups-blank"><summary><span>손으로 적을 빈 양식</span>${icon('down', 'small')}</summary><div class="stack"><p class="hint">위에서 고른 인원과 코트 수대로 저장해요.</p><div class="draw-acts cups-acts">${act('blank-image', '이미지 저장', 'save')}</div></div></details></form>
<div class="cups is-draw" id="play" hidden><div class="kdk">${playTop('내 이름 고르기', '<div class="next" id="mine" aria-live="polite"><div class="next-say"><p class="next-when"><span id="mine-when"></span><b id="mine-where"></b></p><p id="mine-sum" hidden></p><dl class="next-with" id="mine-team"><div><dt>내 짝</dt><dd id="mine-mate"></dd></div><div><dt>상대</dt><dd id="mine-foes"></dd></div></dl></div></div>')}
<section class="panel kdk-list" aria-label="대진"><div id="games"></div></section>
<section class="panel kdk-rank" id="rank-box" aria-labelledby="rank-title" hidden><h2 class="panel-title" id="rank-title"></h2><table><thead><tr><th scope="col">순위</th><th scope="col">이름</th><th scope="col">승</th><th scope="col" id="draw-col">무</th><th scope="col">패</th><th scope="col">게임차</th></tr></thead><tbody id="rank"></tbody></table></section>
<div class="draw-acts kdk-acts">${act('image', '이미지 저장', 'save')}${act('copy', '글로 복사', 'copy')}${act('edit', '명단 고치기', 'pen')}</div></div>${strip('언제 치는지', '색칠한 칸이 치는 경기, 빈 칸이 쉬는 경기예요.')}</div>
<dialog class="signer" id="pad" aria-labelledby="pad-title"><p class="panel-title" id="pad-title" tabindex="-1"></p>${pad(0)}${pad(1)}<div class="kdk-save"><button type="button" class="ds-button ds-button--large ds-button--primary" id="pad-save"></button><button type="button" class="ds-button ds-button--large ds-button--ghost" id="pad-clear">점수 지우기</button><button type="button" class="ds-button ds-button--large ds-button--ghost" id="pad-close">닫기</button></div></dialog>
<div class="prose"><h2>인원별 KDK 대진표</h2><p>코트 1면에서 한 사람이 4경기씩 치는 순서예요. 그림을 누르면 저장돼요.</p>${shots('인원별 KDK 대진표', 'kdk', crowd, n => { const g = K.plan(n, 1); return [`${n}명`, `${n}명 KDK 대진표`, `${no(g[0].a)} 대 ${no(g[0].b)}부터 모두 ${g.length}경기`]; })}</div>
<div class="prose">${fold(`<h2>KDK 방식이 뭔가요?</h2><p>팀을 정하지 않고, 경기마다 짝을 바꿔 가며 치는 복식 방식이에요. 한 사람이 똑같이 4경기를 치고, 이긴 횟수로 개인 순위를 매겨요. 9명이나 11명처럼 홀수로 모여도 할 수 있어서 테니스 동호회 월례대회에서 많이 써요.</p>
<h2>경기는 모두 몇 번 하나요?</h2><p>한 사람이 4경기를 치면 경기 수는 사람 수와 같아요. 8명이면 8경기, 11명이면 11경기예요. 한 사람 3경기는 8명, 12명, 16명처럼 4로 나누어떨어질 때 고를 수 있고, 8명이면 6경기예요.</p>
<h2>인원별 대진 순서는 어떻게 되나요?</h2><p>코트 1면일 때의 순서예요. 1·8 : 2·7은 1번과 8번이 한 편, 2번과 7번이 한 편이라는 뜻이에요.</p><div class="kdk-table"><table><thead><tr><th scope="col">인원</th><th scope="col">대진</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>다른 KDK 대진표와 순서가 다른데 괜찮나요?</h2><p>네. 도구팡 대진은 같은 짝을 두 번 만나지 않고, 같은 상대는 두 번까지만 만나게 직접 계산한 순서예요. 클럽에서 쓰던 표와 경기 순서는 다를 수 있지만, 한 사람이 치는 경기 수는 같아요.</p>
<h2>번호는 어떻게 정하나요?</h2><p>보통 추첨으로 정해요. '번호 섞기'를 누르면 새로 뽑아요. 실력 차이가 크면 잘 치는 사람부터 1번으로 명단을 적으세요. 두 편의 번호 합이 되도록 비슷하게 짜 두었어요.</p>
<h2>순위는 어떻게 매기나요?</h2><p>이긴 횟수가 많은 사람이 위예요. 같으면 게임차(얻은 게임에서 내준 게임을 뺀 수)로 정해요. 6 대 3으로 이기면 +3, 지면 −3이에요. 둘 다 같으면 같은 순위로 보여 드리니, 클럽 규칙에 따라 정하세요.</p>
<h2>링크를 받은 사람도 점수가 바로 보이나요?</h2><p>링크에는 보낸 때까지의 점수가 들어 있어요. 그 뒤에 넣은 점수는 저절로 바뀌지 않으니, 링크를 다시 보내 주세요. 받은 사람은 자기 이름을 골라 다음 경기를 볼 수 있어요.</p>
<h2>배드민턴이나 탁구에도 쓸 수 있나요?</h2><p>대진은 어떤 복식 경기에도 쓸 수 있어요. 점수는 7까지 넣을 수 있어서, 21점 경기는 이긴 세트 수를 넣으세요.</p>
<h2>넣은 이름이 서버에 저장되나요?</h2><p>아니요. 명단과 점수는 지금 쓰는 브라우저에만 남아요. 링크에는 이름과 점수가 들어 있으니 함께하는 사람에게만 보내세요.</p>`)}</div>`, `const run=()=>{};Kdk.start();`, '<script src="/draw.js"></script><script src="/match.js"></script><script src="/match-ui.js"></script><script src="/kdk.js"></script>'); }
  page('ladder.html', '사다리타기 - 이름 넣고 바로 시작, 링크 공유 무료', '이름을 붙여 넣으면 사다리가 바로 나와요. 당첨 뽑기, 순서 정하기, 팀 나누기를 30명까지 할 수 있어요. 어느 자리에 서도 확률이 같고, 같은 사다리를 링크로 친구에게 보낼 수 있어요. 설치와 가입 없이 무료예요.', `<form class="cal is-draw"><section class="panel board" id="board" aria-label="사다리">
<div class="cal-top">${count('people', '인원', 30, 4, 2)}<span class="cal-end">${soundBtn}${full}</span></div>
<div class="ladder-box"><div class="ladder" id="ladder" style="--n:4"><div class="ladder-row" id="tops"></div><svg class="ladder-lines" id="lines" aria-hidden="true"></svg><div class="ladder-row" id="ends"></div></div>
<div class="ladder-cover"><button type="button" class="ds-button ds-button--large ds-button--primary" id="start">사다리 타기</button></div></div>
<p class="draw-say" id="say" role="status"></p><dl class="rows" id="list" hidden></dl>
<div class="draw-acts" id="acts" hidden>${act('all', '모두 보기', 'down', 'primary')}${act('image', '이미지 저장', 'save', 'primary', 'hidden')}${act('copy', '결과 복사', 'copy', 'secondary', 'hidden')}${act('link', '링크 보내기', 'send')}${act('again', '다시 섞기', 'mix')}${act('edit', '고치기', 'pen')}</div></section>
<div class="panel stack" id="settings">${names('이름', '줄을 바꾸거나 쉼표로 나눠요. 명단을 그대로 붙여 넣어도 돼요.', 6)}
${select('mode', '무엇을 할까요?', '<option value="win">당첨 뽑기</option><option value="order">순서 정하기</option><option value="team">팀 나누기</option><option value="own">직접 쓰기</option>')}
<div id="box-wins">${count('wins', '당첨 인원', 3, 1, 1)}</div><div id="box-teams" hidden>${count('teams', '팀 수', 4, 2, 2)}</div>
<div id="box-own" hidden>${field('own', '결과', '<textarea class="ds-input ds-input--large" id="own" rows="6" autocomplete="off" spellcheck="false" placeholder="청소&#10;설거지&#10;통과"></textarea>')}</div></div></form>
<div class="prose is-table is-num"><h2>사다리타기 확률은 정말 같을까요?</h2><p>가로줄을 아무 데나 그은 사다리는 가까운 자리로 갈 확률이 훨씬 높아요. 도구팡은 누가 어디로 갈지를 먼저 똑같은 확률로 뽑고, 그 결과가 나오게 가로줄을 그어요.</p>
<table><thead><tr><th scope="col">8명 중 맨 왼쪽 사람</th><th scope="col">보통 사다리</th><th scope="col">도구팡</th></tr></thead><tbody>${plain(8, 21).map((v, i) => `<tr><td>${i ? i === 7 ? '맨 오른쪽 자리' : `${i}칸 옆 자리` : '바로 아래 자리'}</td><td>${(v * 100).toFixed(1)}%</td><td>12.5%</td></tr>`).join('')}</tbody></table><p class="hint">보통 사다리는 세로줄 8개 사이에 가로줄 21개를 아무 데나 그었을 때예요. 가로줄을 많이 그을수록 차이가 줄어요.</p></div>
<div class="prose">${fold(`<h2>친구와 같은 사다리를 볼 수 있나요?</h2><p>네. '링크 보내기'를 누르면 지금 사다리가 담긴 주소가 나와요. 카톡으로 보내면 친구 화면에도 똑같은 사다리가 열리고, 이름을 누르면 결과가 나와요. 다시 섞으면 새 링크를 보내야 해요.</p>
<h2>몇 명까지 할 수 있나요?</h2><p>2명부터 30명까지예요. 이름이 많으면 사다리를 옆으로 밀어서 볼 수 있고, 다 내려가면 결과가 표로 나와요.</p>
<h2>팀은 어떻게 나누나요?</h2><p>'팀 나누기'를 고르고 팀 수를 정하세요. 7명을 2팀으로 나누면 4명과 3명이 돼요.</p>
<h2>결과를 내 마음대로 쓸 수 있나요?</h2><p>네. 사다리 아래 칸을 눌러 바로 쓰거나 '직접 쓰기'에 여러 줄을 붙여 넣으세요. 예: 청소, 설거지, 통과.</p>
<h2>넣은 이름이 서버에 저장되나요?</h2><p>아니요. 사다리는 지금 쓰는 기기 안에서 만들어요. 마지막에 쓴 이름은 다음에 다시 쓰도록 이 브라우저에만 남아요. 링크에는 이름과 결과가 들어 있으니 함께하는 사람에게만 보내세요.</p>`)}</div>`, `const run=()=>{};Ladder.start();`, '<script src="/party.js"></script><script src="/draw.js"></script><script src="/ladder.js"></script>');
  page('wheel.html', '돌림판 돌리기 - 룰렛 만들기, 랜덤 뽑기 무료', '항목을 넣고 돌리면 하나가 뽑혀요. 점심 메뉴, 발표자, 경품 추첨에 쓰세요. 100개까지 넣고 칸 크기도 바꿀 수 있어요. 나온 항목을 빼고 이어서 돌리거나, 만든 돌림판을 링크로 보낼 수 있어요. 가입 없이 무료예요.', `<form class="cal is-draw"><section class="panel board" id="board" aria-label="돌림판">
<div class="cal-top"><input class="wheel-title" id="title" type="text" maxlength="40" autocomplete="off" spellcheck="false" placeholder="제목 쓰기" aria-label="돌림판 제목">${soundBtn}${full}</div>
<div class="wheel-box"><div class="wheel-disc"><canvas id="face" aria-hidden="true"></canvas></div><svg class="wheel-pin" id="pin" viewBox="-3 -1 46 58" aria-hidden="true"><path d="M20 2C30 2 37 9 37 18.500 37 29 26 38 20 54 14 38 3 29 3 18.500 3 9 10 2 20 2Z"/><circle cx="20" cy="18.500" r="6"/></svg><button type="button" class="wheel-go" id="spin">돌리기</button>
<button type="button" class="wheel-win" id="win" aria-label="결과 닫기" hidden><span class="wheel-tag" id="win-tag"></span><ol id="win-list"></ol></button></div>
<p class="draw-say" id="say" role="status"></p>
<div class="draw-acts" id="acts" hidden>${act('again', '다시 돌리기', 'turn', 'primary')}${act('minus', '빼고 돌리기', 'minus')}${act('image', '이미지 저장', 'save')}${act('link', '링크 보내기', 'send')}</div></section>
<div class="panel stack" id="settings"><div><div class="chips is-first">${[['lunch', '점심 메뉴'], ['number', '번호 뽑기'], ['yes', '한다·안 한다'], ['dare', '벌칙']].map(([k, t]) => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-ready="${k}">${t}</button>`).join('')}</div>
<div class="wheel-till" id="box-till" hidden><label class="ds-field-label" for="till">몇 번까지 있나요?</label><span class="unit"><input class="ds-input" id="till" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="30"><span>번</span></span></div></div>
${entries('항목', '김치찌개&#10;돈가스&#10;초밥', '칸 크기를 다르게')}
<div class="folds"><details class="fold opts"><summary><span>돌리는 시간·여러 개 뽑기·색</span>${icon('down', 'small')}</summary><div class="stack">${select('time', '돌리는 시간', '<option value="short">짧게</option><option value="mid" selected>보통</option><option value="long">길게</option><option value="free">내가 멈추기</option>')}
<div>${count('count', '한 번에 뽑을 개수', 30, 1, 1)}${check('out', '나온 것은 빼고 다음 돌리기')}</div>${select('color', '색', '<option value="vivid" selected>선명한 색</option><option value="soft">부드러운 색</option><option value="navy">남색</option><option value="sunset">노을</option>')}</div></details>
<details class="fold opts"><summary><span>내 돌림판</span>${icon('down', 'small')}</summary><div class="stack"><div class="wheel-keep">${act('keep', '지금 돌림판 저장', 'save')}${act('share', '링크 보내기', 'send')}</div><ul class="wheel-mine" id="mine-list"></ul><p class="hint" id="mine-none">저장한 돌림판이 여기에 모여요. 이 브라우저에만 남아요.</p></div></details></div>
<div id="box-seen" hidden><div class="ds-field-label-row"><span class="ds-field-label">나온 순서</span></div><ol class="seen" id="seen"></ol><div class="wheel-keep"><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="reset">${icon('undo', 'small')}<span data-t>기록 지우기</span></button><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="copy">${icon('copy', 'small')}<span data-t>복사</span></button></div></div></div></form>
<div class="prose">${fold(`<h2>돌림판 확률은 모두 같나요?</h2><p>네. 칸 크기가 같으면 확률도 같아요. 6개면 하나에 16.7%예요. 무엇이 나올지는 브라우저의 암호용 난수로 뽑고, 돌림판은 그 칸에 서도록 돌아요. 손으로 세게 던지거나 직접 멈춰도 확률은 바뀌지 않아요.</p>
<h2>한 항목이 더 잘 나오게 할 수 있나요?</h2><p>네. '칸 크기를 다르게'를 켜고 숫자를 올리세요. 2로 올린 항목은 칸이 두 배라서 두 배 잘 나와요. 응모권을 3장 낸 사람은 3으로 하면 돼요. 옆에 나올 확률이 함께 보여요.</p>
<h2>경품 추첨에서 여러 명을 뽑으려면 어떻게 하나요?</h2><p>'한 번에 뽑을 개수'를 정하고 돌리면 한 명씩 차례로 뽑아요. 뽑힌 사람은 빠지기 때문에 두 번 나오지 않아요. 100명까지 넣고 한 번에 30명까지 뽑을 수 있어요.</p>
<h2>번호로 발표자를 뽑을 수 있나요?</h2><p>네. '번호 뽑기'를 누르고 몇 번까지 있는지 쓰세요. 28명이면 28이라고 쓰면 1번부터 28번까지 들어가요. 100번까지 돼요.</p>
<h2>만든 돌림판을 친구에게 보낼 수 있나요?</h2><p>네. '링크 보내기'를 누르면 제목과 항목, 색이 담긴 주소가 나와요. 받은 사람도 같은 돌림판을 돌릴 수 있지만 결과는 돌릴 때마다 새로 나와요. 나온 결과를 보내려면 '이미지 저장'을 쓰세요.</p>
<h2>수업이나 방송에서 크게 띄울 수 있나요?</h2><p>네. 컴퓨터에서 '크게 보기'를 누르면 돌림판이 화면에 가득 차요. 소리는 스피커 그림을 눌러 끌 수 있어요.</p>
<h2>넣은 항목이 서버에 저장되나요?</h2><p>아니요. 항목과 저장한 돌림판은 이 브라우저에만 남아요. 링크에는 항목이 들어 있으니 이름을 넣었다면 함께하는 사람에게만 보내세요.</p>`)}</div>`, `const run=()=>{};Wheel.start();`, '<script src="/party.js"></script><script src="/draw.js"></script><script src="/wheel.js"></script>');
  page('pinball.html', '핀볼 뽑기 - 이름 넣고 구슬 굴리기, 핀볼 룰렛 추첨 무료', '이름을 넣고 굴리면 구슬이 핀볼 코스를 내려가요. 1등 뽑기, 꼴찌 뽑기, 순서 정하기를 구슬 300개까지 할 수 있어요. 출발 자리를 고르게 섞어 확률이 같고, 같은 경기를 링크나 영상으로 남길 수 있어요. 설치와 가입 없이 무료예요.', `<form class="cal is-draw"><section class="panel board" id="board" aria-label="핀볼">
<div class="cal-top"><p class="draw-say" id="say" role="status"></p>${soundBtn}${full}</div>
<div class="pin-box"><canvas id="view" aria-hidden="true"></canvas><button type="button" class="ds-button ds-button--large ds-button--primary" id="roll">굴리기</button></div>
<ol class="seen" id="list" hidden></ol>
<div class="draw-acts" id="run" hidden>${act('fast', '빨리 감기', 'fast', 'secondary', 'aria-pressed="false"')}${act('skip', '결과 바로 보기', 'skip')}</div>
<div class="draw-acts" id="acts" hidden>${act('again', '다시 굴리기', 'roll', 'primary')}${act('minus', '당첨자 빼고 굴리기', 'minus')}${act('film', '영상 만들기', 'film')}${act('image', '이미지 저장', 'save')}${act('copy', '결과 복사', 'copy')}${act('link', '링크 보내기', 'send')}${act('edit', '새로 뽑기', 'pen', 'secondary', 'hidden')}</div></section>
<div class="panel stack" id="settings">${entries('이름', '지민&#10;서준&#10;하은', '구슬 수를 다르게')}
${select('mode', '무엇을 뽑을까요?', '<option value="win">1등 뽑기</option><option value="last">꼴찌 뽑기</option><option value="order">순서 정하기</option><option value="nth">등수 고르기</option>')}
<div id="box-count">${count('count', '당첨 인원', 7, 1, 1)}</div>
<div id="box-seen" hidden><div class="ds-field-label-row"><span class="ds-field-label">뽑힌 순서</span></div><ol class="seen" id="seen"></ol><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="reset">${icon('undo', 'small')}<span data-t>기록 지우기</span></button></div></div></form>
<div class="prose">${fold(`<h2>핀볼 뽑기 확률은 모두 같나요?</h2><p>네. 구슬은 크기와 무게가 모두 같고, 출발 자리는 이름을 넣은 차례와 상관없이 매번 새로 섞어요. 8명이 구슬을 하나씩 가지면 1등이 될 확률은 모두 12.5%예요.</p>
<h2>결과를 조작할 수 있나요?</h2><p>누가 이길지 미리 정하는 기능은 없어요. 자리와 코스를 브라우저의 암호용 난수로 정하고, 그 뒤로는 구슬이 부딪히는 대로 굴러가요. 다만 링크나 영상만 보고는 몇 번 굴렸는지 알 수 없어요. 중요한 추첨은 함께 보면서 굴리세요.</p>
<h2>영상으로 녹화할 수 있나요?</h2><p>네. 다 굴러간 뒤 '영상 만들기'를 누르면 같은 경기가 한 번 더 굴러가면서 세로 영상으로 녹화돼요. 끝나면 '영상 저장'을 누르세요. 녹화는 지금 쓰는 기기 안에서만 해요.</p>
<h2>친구도 같은 경기를 볼 수 있나요?</h2><p>네. '링크 보내기'로 받은 주소를 열고 굴리면 구슬이 똑같이 움직이고 결과도 같아요. 아이폰과 갤럭시처럼 기기가 달라도 같아요.</p>
<h2>경품 추첨에서 여러 명을 뽑으려면 어떻게 하나요?</h2><p>한꺼번에 뽑으려면 '당첨 인원'을 늘리세요. 한 명씩 뽑으려면 '당첨자 빼고 굴리기'를 누르세요. 뽑힌 사람은 빠지고 '뽑힌 순서'에 차례로 적혀요.</p>
<h2>한 사람에게 구슬을 여러 개 줄 수 있나요?</h2><p>네. '구슬 수를 다르게'를 켜고 숫자를 올리세요. 지민을 3으로 올리면 구슬이 3개가 돼서 1등이 될 확률이 3배예요. 구슬이 여러 개여도 등수는 사람마다 하나예요. 1등 뽑기는 가장 먼저 들어온 구슬, 꼴찌 뽑기는 가장 늦게 들어온 구슬로 정해요.</p>
<h2>넣은 이름이 서버에 저장되나요?</h2><p>아니요. 마지막에 쓴 이름은 이 브라우저에만 남아요. 링크와 영상에는 이름이 들어 있으니 함께하는 사람에게만 보내세요.</p>`)}</div>`, `const run=()=>{};Pinball.start();`, '<script src="/party.js"></script><script src="/draw.js"></script><script src="/pinball.js"></script>');
}
const range = after => field('pages', '쪽 번호' + after, '<input class="ds-input ds-input--large" id="pages" type="text" inputmode="text" autocomplete="off" placeholder="예: 1-3, 5">');
page('pdf-split.html', 'PDF 나누기 무료 - 분할, 페이지 삭제, 순서 바꾸기, 회전', 'PDF에서 필요한 쪽만 빼내고 필요 없는 쪽은 지워요. 순서 바꾸기, 회전, 한 쪽씩 나누기도 횟수 제한 없이 무료예요. 파일을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('PDF나 한글 파일을', '.pdf,.hwp,.hwpx,application/pdf', false, 'split')}<div id="errs"></div><div><p class="crop-info" id="name"></p><ul class="pages" id="grid"></ul></div></div>
<section class="panel result stack is-sticky" aria-label="PDF 만들기"><p class="panel-title" id="sum"></p><div class="split-acts">${[['keep', '고른 쪽만 저장'], ['drop', '고른 쪽 지우고 저장'], ['all', '바꾼 순서·방향대로 저장'], ['each', '한 쪽씩 모두 나눠 저장']].map(([k, t]) => `<button type="button" class="ds-button ds-button--large ds-button--secondary wide" data-how="${k}" disabled>${t}</button>`).join('')}<p id="status" role="status"></p></div>${saved()}${opts('쪽 번호로 고르기·몇 쪽마다 나누기', `${range('')}<div>${number('n', '몇 쪽마다 나눌까요?', 'inputmode="numeric" min="1" step="1" value="2"')}<button type="button" class="ds-button ds-button--medium ds-button--secondary split-every" data-how="every" disabled>나눠 저장</button></div>`)}</section></form>
<template id="cell"><li class="page" draggable="true"><button type="button" class="page-pick" aria-pressed="false"><span class="page-pic"></span><span class="page-no"></span></button><span class="page-acts">${act('up', '앞으로', 'left')}${act('turn', '돌리기', 'turn')}${act('down', '뒤로', 'forward')}</span></li></template>
<div class="prose">${fold(`<h2>PDF 페이지를 지우려면 어떻게 하나요?</h2><p>지울 쪽을 누르고 '고른 쪽 지우고 저장'을 누르세요. 쪽이 많으면 번호로도 고를 수 있어요.</p>
<h2>돌린 방향 그대로 저장되나요?</h2><p>네. 쪽 아래의 돌리기를 누르고 저장하면 다음에 열어도 그 방향으로 보여요.</p>
<h2>화질이 나빠지나요?</h2><p>아니요. 원래 쪽을 그대로 옮겨서 글자와 그림이 똑같아요. 일부 보호된 PDF만 그림으로 바뀌고, 그때는 알려 드려요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 처리해요.</p>
<h2>나눈 PDF를 다시 합칠 수 있나요?</h2><p>네. <a href="/pdf-merge">PDF 합치기</a>에 넣으면 돼요.</p>`)}</div>`, `const run=()=>{};Papers.split();`, '<script src="/papers.js"></script>');
const tool = (t, label, i) => `<button type="button" class="ds-button ds-button--ghost tool-btn" data-tool="${t}" aria-pressed="false">${icon(i, 'medium')}<span>${label}</span></button>`;
page('pdf-edit.html', 'PDF 편집 무료 - 글자 넣기, 수정, 서명, 형광펜, 가리기', 'PDF에 글자와 서명, 도장, 체크 표시를 넣고 이미 있는 글자도 고쳐요. 가입과 횟수 제한 없이 무료이고 한글파일도 열려요. 파일을 서버에 올리지 않아요.', `<div class="editor"><div id="desk"><div class="bar-top" id="bar">${fileBar('.pdf,.hwp,.hwpx,application/pdf', '', '', `<button type="button" class="ds-button ds-button--medium ds-button--primary" id="save">${icon('save')}저장하기</button>`)}<div class="tool-row" role="toolbar" aria-label="편집 도구"><div class="tool-set">${tool('move', '선택', 'move')}${tool('text', '글자', 'text')}${tool('fix', '글자 고치기', 'fix')}${tool('sign', '서명', 'sign')}${tool('image', '도장·사진', 'picture')}${tool('check', '체크', 'check')}${tool('mark', '형광펜', 'mark')}${tool('hide', '가리기', 'hide')}${tool('pen', '펜', 'pen')}</div>${zoomer}</div>
<div class="props" id="props"><p id="hint" role="status"></p><div id="p-text">${fontBox('<option value="sans">고딕</option><option value="serif">명조</option>')}${sizer(4, 200)}${bare('id="bold" aria-pressed="false"', '굵게', icon('bold'))}</div>${colorPicker('p-color', [['color', '색']], true)}<div id="p-clean">${check('clean', '흰 바탕 지우기')}</div><div id="p-one"><button type="button" class="ds-button ds-button--small ds-button--secondary" id="p-all">모든 쪽에 넣기</button>${small('p-del', '지우기', 'trash')}</div></div><div id="errs"></div></div>
<div class="view" id="view" data-tool="move">${paper('PDF나 한글 파일을', 'edit')}</div></div>${toast}
<input id="pic" type="file" accept="image/*,.heic" hidden></div>
${signer()}
<div class="prose">${fold(`<h2>PDF에 있는 글자를 고칠 수 있나요?</h2><p>네. '글자 고치기'를 누르고 고칠 글자를 누르세요. 원래 글자를 바탕색으로 덮고 새 글자를 써요. 글꼴은 고딕이나 명조로 바뀌어요. 스캔한 PDF는 글자를 읽을 수 없어서 덮고 새로 써야 해요.</p>
<h2>고치기 전 글자가 파일에 남나요?</h2><p>'글자 고치기'로 덮은 글자는 보이지 않지만 파일 안에는 남아요. 주민등록번호처럼 남으면 안 되는 글자는 '가리기'를 쓰세요. 가린 쪽은 통째로 그림으로 바꿔서 뒤에 있던 글자까지 지워요.</p>
<h2>도장 사진도 넣을 수 있나요?</h2><p>네. 흰 종이에 찍은 도장 사진을 넣고 '흰 바탕 지우기'를 켜면 도장만 남아요.</p>
<h2>한글파일도 편집할 수 있나요?</h2><p>hwp와 hwpx를 넣으면 PDF로 바꿔서 열어요. 저장도 PDF로 해요. 한글파일로 저장하거나 서명란에 서명을 넣으려면 <a href="/hwp-edit">한글파일 편집·서명</a>을 쓰세요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 고치고 저장해요.</p>
<h2>여기서 넣은 서명도 효력이 있나요?</h2><p>서명 그림을 넣는 기능이에요. 누가 언제 서명했는지 증명하는 전자계약 서비스와는 달라요. 받는 곳에서 어떤 서명을 인정하는지 먼저 확인하세요.</p>`)}</div>`, `const run=()=>{};Papers.edit();`, '<script src="/papers.js"></script><script src="/color.js"></script><script src="/sign.js"></script><script src="/edit.js"></script>');
const press = (k, label, i) => `<button type="button" class="ds-button ds-button--ghost tool-btn" data-do="${k}">${icon(i, 'medium')}<span>${label}</span></button>`;
const mini = (attrs, label) => `<button type="button" class="ds-button ds-button--small ds-button--secondary" ${attrs}>${label}</button>`;
// 종이에 바로 쓰는 서식: 왼쪽에 종이, 오른쪽에 저장과 고를 것. 동작은 sheet.js, 한글파일 부품은 sheet-hwp.js
// 파일로 저장하는 줄: 색 있는 이름표, 파일 이름, 받기 그림
const fileBtn = (id, mark, label) => `<button type="button" class="cv-file" id="${id}" aria-label="${label}로 저장"><span class="cv-badge is-${id}" aria-hidden="true">${mark}</span><span data-t>${label}</span>${icon('save', 'small')}</button>`;
const desk = (more, fit, xlsx) => `<div class="cv-desk"><div class="cv cv-main" id="sheet"></div>
<div class="cv-side"><div class="cv-save"><button type="button" class="ds-button ds-button--large ds-button--primary is-main" id="pdf">${icon('save', 'small')}<span data-t>PDF로 저장</span></button><button type="button" class="ds-button ds-button--large ds-button--secondary" id="see">${icon('see', 'small')}<span>미리보기</span></button><button type="button" class="ds-button ds-button--large ds-button--secondary cv-other" popovertarget="files">다른 파일</button><div class="cv-files" id="files" popover role="group" aria-label="다른 파일로 저장">${fileBtn('hwp', '한', '한글파일')}${fileBtn('docx', 'W', '워드')}${xlsx ? fileBtn('xlsx', 'X', '엑셀') : ''}</div></div>
<div class="cv-state"><p class="cv-say" id="say" role="status"></p>${fit ? '<button type="button" class="ds-button ds-button--medium ds-button--secondary" id="fit" hidden></button>' : ''}</div>${more}<button type="button" class="cv-clear" id="clear">${icon('page', 'small')}<span data-t>모두 지우고 새로 쓰기</span></button></div></div>
<div class="cv cv-hide" id="real" aria-hidden="true"></div><div class="cv-note" id="note" role="status" hidden></div>
<dialog class="cv-look" id="look" aria-label="미리보기"><div class="cv-look-bar"><strong>미리보기</strong><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="look-x">닫기</button><button type="button" class="ds-button ds-button--medium ds-button--primary" id="look-pdf"><span data-t>PDF로 저장</span></button></div><div class="cv" id="look-page" tabindex="-1"></div></dialog>
`, deskLib = '<script src="/papers.js"></script><script src="/sheet.js"></script><script src="/sheet-hwp.js"></script><script src="/sheet-docx.js"></script>';
// 이력서: 종이 위 글자를 눌러 바로 쓴다. 종이는 resume.js, 동작과 저장은 resume-ui.js, 한글파일은 resume-hwp.js
page('resume.html', '이력서 양식 무료 - 바로 써서 한글(hwp)·워드(word)·PDF로 저장', '이력서를 종이 위에 바로 쓰고 PDF, 한글파일, 워드로 저장하세요. 가입 없이 무료예요. 날짜와 전화번호는 저절로 정리되고, 경력 기간도 계산해 줘요. 쓴 내용은 내 기기에만 남아요.', desk(`<div><p class="cv-label">색</p><div class="cv-tones" id="tones" role="group" aria-label="색"></div></div><div><p class="cv-label">넣을 항목</p><div class="cv-parts" id="parts" role="group" aria-label="넣을 항목"></div></div>`, true) + `<div class="prose">${fold(`<h2>쓴 내용은 어디에 저장되나요?</h2><p>지금 쓰는 기기의 브라우저에만 저장돼요. 서버로 보내지 않아요. 다음에 같은 브라우저로 열면 이어서 쓸 수 있어요. 여럿이 쓰는 컴퓨터라면 다 쓴 뒤 '모두 지우고 새로 쓰기'를 누르세요.</p><h2>한글이나 워드로 저장하면 고칠 수 있나요?</h2><p>네. 글자와 표가 그대로 들어 있어 이어서 고칠 수 있어요. 글꼴은 한글파일은 함초롬돋움, 워드는 맑은 고딕이에요. 글꼴이 달라서 줄이 바뀌는 자리는 PDF와 조금 다를 수 있어요. 낼 때는 PDF가 가장 안전해요.</p><h2>빈 이력서 양식만 받을 수 있나요?</h2><p>네. 아무것도 쓰지 않고 저장을 누르면 예시가 든 양식이 저장돼요. 한글이나 워드에서 예시를 지우고 쓰세요.</p><h2>사진은 꼭 넣어야 하나요?</h2><p>아니요. 넣지 않으면 사진 자리도 빠져요. 회사가 사진을 요구하지 않으면 비워 두세요.</p><h2>두 쪽이 넘으면 어떻게 하나요?</h2><p>'한 장에 맞추기'가 나와요. 누르면 여백과 글씨를 조금 줄여요. 너무 작아질 만큼 많으면 두 쪽으로 두는 편이 읽기 좋아요.</p>`)}<p class="note">한글, HWP는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>` + '' + deskLib + '<script src="/resume.js"></script><script src="/resume-hwp.js"></script><script src="/resume-ui.js"></script>');
// 자기소개서: 문항마다 글자 수와 목표. 종이는 cover.js
page('cover-letter.html', '자기소개서 양식 무료 - 글자 수 세며 쓰고 한글(hwp)·워드(word)·PDF로 저장', '자기소개서를 문항마다 글자 수를 보며 쓰세요. 공고의 문항을 붙여 넣으면 목표 글자 수가 저절로 잡히고, 공백 포함과 제외를 함께 세요. PDF, 한글파일, 워드로 저장하고 빈 양식도 받을 수 있어요. 가입 없이 무료예요.', desk(`<div><p class="cv-label">목표를 세는 방법</p><div class="cv-parts is-pick" id="by" role="group" aria-label="목표를 세는 방법"></div></div><div><p class="cv-label">색</p><div class="cv-tones" id="tones" role="group" aria-label="색"></div></div>`, true) + `<div class="prose">${fold(`<h2>목표 글자 수는 어떻게 정하나요?</h2><p>문항 아래의 '목표'를 누르고 500자, 1,000자처럼 고르거나 숫자를 쓰세요. '지원 동기 (1,000자 이내)'처럼 글자 수가 적힌 문항을 붙여 넣으면 저절로 1,000자로 잡혀요. 넘으면 몇 자를 줄여야 하는지 빨갛게 보여 줘요.</p><h2>글자 수는 어떻게 세나요?</h2><p>공백 포함은 띄어쓰기와 줄바꿈도 한 글자로 세고, 공백 제외는 둘 다 빼요. 공고에 따로 말이 없으면 공백 포함으로 맞추는 편이 넘칠 걱정이 없어요. 지원 사이트에 나오는 숫자와 다르면 그쪽 숫자를 따르세요. 바이트로 세야 하면 <a href="/character-count">글자수 세기</a>를 쓰세요.</p><h2>지원 사이트에 옮기려면요?</h2><p>문항마다 있는 '글 복사'를 누르고 사이트 칸에 붙여 넣으세요. 쓴 내용은 여기에 남아 있어서, 사이트에서 로그인이 풀려도 다시 쓰지 않아도 돼요.</p><h2>문항을 바꾸거나 더할 수 있나요?</h2><p>네. 문항을 눌러 바로 고치고, 맨 아래 '문항 더하기'로 늘리세요. 문항에 마우스를 올리면 순서를 바꾸거나 지울 수 있어요. 휴대폰에서는 문항을 누르면 나와요.</p><h2>예시 문장은 없나요?</h2><p>넣지 않았어요. 같은 문장을 여러 사람이 내게 되니까요. 대신 무엇을 쓰면 좋을지 옅은 글씨로 알려 줘요.</p><h2>빈 양식만 받을 수 있나요?</h2><p>네. 아무것도 쓰지 않고 저장하면 문항 네 개와 빈자리가 있는 양식이 나와요. 이력서에서 가져온 이름이 들어 있으면 '모두 지우고 새로 쓰기'를 먼저 누르세요.</p><h2>쓴 내용은 어디에 저장되나요?</h2><p>지금 쓰는 기기의 브라우저에만 남아요. 서버로 보내지 않아요. 같은 브라우저에서 <a href="/resume">이력서</a>를 썼다면 이름과 연락처를 가져와요. 여럿이 쓰는 컴퓨터라면 다 쓴 뒤 '모두 지우고 새로 쓰기'를 누르세요.</p>`)}<p class="note">한글, HWP는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>` + deskLib + '<script src="/calc.js"></script><script src="/letter.js"></script><script src="/resume.js"></script><script src="/cover.js"></script><script src="/cover-hwp.js"></script><script src="/cover-ui.js"></script>');

// 견적서: 품목을 쓰면 합계와 한글 금액이 따라온다. 종이는 quote.js, 엑셀은 quote-xlsx.js
page('quotation.html', '견적서 양식 무료 - 바로 써서 엑셀·한글(hwp)·워드·PDF로 저장', '견적서를 종이 위에 바로 쓰세요. 수량과 단가만 쓰면 부가세와 합계, 한글 금액이 저절로 나와요. 도장도 넣고 PDF, 엑셀(수식 포함), 한글파일, 워드로 저장해요. 공급자 정보는 다음에도 남아 있어요. 가입 없이 무료예요.', desk(`<div><p class="cv-label">부가세</p><div class="cv-parts is-pick" id="vat" role="group" aria-label="부가세"></div></div>`, true, true) + signer() + `<div class="prose">${fold(`<h2>부가세 별도와 포함은 어떻게 달라요?</h2><p>별도는 쓴 금액에 10%를 더해요. 1,000,000원을 쓰면 부가세 100,000원을 더해 합계가 1,100,000원이에요. 포함은 쓴 금액이 곧 합계예요. 1,100,000원을 쓰면 공급가액 1,000,000원과 부가세 100,000원으로 나눠 보여 줘요. 부가세를 받지 않으면 '없음'을 고르세요. 별도로 더할 때 원 아래는 버려요.</p><h2>엑셀 파일은 고쳐도 계산되나요?</h2><p>네. 금액, 부가세, 합계에 수식이 들어 있어요. 노란 칸에서 별도와 포함도 바꿀 수 있어요. 도장 그림은 엑셀에는 들어가지 않으니, 도장이 필요하면 PDF로 보내세요.</p><h2>엑셀에 있는 품목을 옮길 수 있나요?</h2><p>엑셀에서 품목, 수량, 단가 칸을 함께 복사해 품목 칸에 붙여 넣으면 줄마다 나뉘어 들어가요. 규격이 있으면 품목, 규격, 수량, 단가 순서로 복사하세요.</p><h2>도장은 어떻게 넣나요?</h2><p>대표자 옆의 '도장 넣기'를 누르세요. 흰 종이에 찍은 도장 사진을 넣고 '흰 바탕 지우기'를 켜면 도장만 남아요. 손가락이나 마우스로 서명을 그려도 돼요.</p><h2>할인은 어떻게 쓰나요?</h2><p>품목에 '할인'이라고 쓰고 단가에 -50,000처럼 빼기를 붙이세요. 합계에서 빠져요.</p><h2>사업자등록번호가 없으면요?</h2><p>비워 두면 그 줄이 저장할 때 빠져요. 다른 칸도 모두 같아요.</p><h2>견적서가 세금계산서를 대신하나요?</h2><p>아니요. 견적서는 값을 미리 알려 주는 종이예요. 부가세를 내는 사업자가 물건이나 일을 넘기고 돈을 받을 때는 세금계산서를 따로 끊어야 해요(부가가치세법 제32조).</p><h2>빈 양식만 받을 수 있나요?</h2><p>네. 아무것도 쓰지 않고 저장하면 손으로 적을 수 있는 빈 견적서가 나와요. 공급자 정보만 쓰고 저장하면 우리 회사 이름이 든 빈 견적서가 돼요.</p><h2>쓴 내용은 어디에 저장되나요?</h2><p>지금 쓰는 기기의 브라우저에만 남아요. 서버로 보내지 않아요. '새 견적서 쓰기'를 누르면 공급자 정보와 도장은 남고 나머지만 비워져요. 여럿이 쓰는 컴퓨터라면 한 번 더 눌러 공급자 정보까지 지우세요.</p>`)}<p class="note">기준: 부가가치세법 제30조·제32조(2026년 12월 28일 확인). 한글, HWP는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>` + deskLib + '<script src="/xlsx.js"></script><script src="/sign.js"></script><script src="/letter.js"></script><script src="/quote.js"></script><script src="/quote-hwp.js"></script><script src="/quote-xlsx.js"></script><script src="/quote-ui.js"></script>');

// 차용증: 금액과 갚는 날을 쓰면 갚을 돈과 갚는 표가 나온다. 종이와 셈은 iou.js. 법의 근거는 README
page('iou.html', '차용증 양식 무료 - 이자와 갚는 표까지, 한글(hwp)·워드(word)·PDF로 저장', '차용증을 종이 위에 바로 쓰세요. 금액, 이자, 갚는 날을 쓰면 한글 금액과 날짜마다 갚을 돈을 셈해 줘요. 가족끼리 쓰는 무이자 차용증도 돼요. 서명을 넣고 PDF, 한글파일, 워드로 저장해요. 가입 없이 무료예요.', desk(`<div class="md-ask iu-ask"><div><p class="cv-label">이자</p><div class="cv-parts is-pick" id="free" role="group" aria-label="이자"></div></div><div><p class="cv-label">갚는 방법</p><div class="cv-parts is-pick" id="way" role="group" aria-label="갚는 방법"></div></div><div><p class="cv-label">이자 내는 때</p><div class="cv-parts is-pick" id="pay" role="group" aria-label="이자 내는 때"></div></div><div><p class="cv-label">달마다 낼 돈</p><div class="cv-parts is-pick" id="even" role="group" aria-label="달마다 낼 돈"></div></div><div class="cv-help" id="help" role="status"></div></div><div><p class="cv-label">넣을 항목</p><div class="cv-parts" id="parts" role="group" aria-label="넣을 항목"></div></div><div><p class="cv-label">글꼴</p><div class="cv-parts is-pick" id="faces" role="group" aria-label="글꼴"></div></div>`, true) + signer() + `<div class="prose">${fold(`<h2>이자는 얼마까지 받을 수 있나요?</h2><p>개인끼리는 연 20%까지예요(이자제한법 제2조, 최고이자율 규정). 넘는 만큼은 효력이 없고, 이미 받았다면 원금을 갚은 것으로 쳐요. 1,000만 원을 연 20%로 1년 빌려주면 이자는 200만 원까지예요. 수수료나 사례금처럼 다른 이름으로 받아도 이자로 봐요(제4조). 원금이 10만 원보다 적으면 이 제한이 없어요.</p><h2>이자를 적지 않으면요?</h2><p>이자를 받지 않기로 했으면 '없음'을 고르세요. 이자를 받기로만 하고 이자율을 적지 않으면 연 5%로 봐요(민법 제379조).</p><h2>가족끼리 무이자로 빌려도 되나요?</h2><p>돼요. 다만 세금은 따로 봐야 해요. 가족처럼 가까운 사이에서 이자 없이 빌리면 덜 낸 이자를 증여로 볼 수 있어요. 세법이 보는 이자는 연 4.6%이고, 한 해에 덜 낸 이자가 1,000만 원보다 적으면 빼 줘요. 2억 원을 이자 없이 빌리면 한 해 920만 원이라 빠지고, 3억 원이면 1,380만 원이라 들어가요(상속세 및 증여세법 제41조의4). 정말 빌린 돈인지도 볼 수 있으니 갚은 기록을 계좌로 남기세요. 금액이 크면 세무서나 세무사에게 물어보세요.</p><h2>달마다 갚는 돈은 어떻게 셈하나요?</h2><p>'원금을 똑같이'는 갈수록 내는 돈이 줄고, '낼 돈을 똑같이'는 달마다 거의 같아요. 이자는 한 달을 1년의 12분의 1로 셈해요. 한 달이 안 되는 날은 1년을 365일로 나눠요. 원 아래는 버리고, 남은 돈은 마지막에 더해요.</p><h2>한 번 밀리면 바로 다 갚으라고 할 수 있나요?</h2><p>그렇게 하기로 적어 두어야 해요. 나눠 갚는 차용증에는 '두 번 이어서 밀리면 남은 돈을 한꺼번에 갚는다'가 들어가요. 빼려면 '늦게 갚으면'을 끄고, 다르게 정했다면 '그 밖의 약속'에 적으세요.</p><h2>보증인도 넣을 수 있나요?</h2><p>넣지 않았어요. 보증은 보증인이 종이에 직접 이름을 쓰고 서명하거나 도장을 찍어야 효력이 있고, 화면으로 한 보증은 효력이 없어요(민법 제428조의2). 보증인이 필요하면 저장한 종이를 뽑아 직접 쓰게 하세요.</p><h2>언제까지 돌려달라고 할 수 있나요?</h2><p>빌려준 돈은 보통 10년, 달마다 받는 이자는 3년 동안 청구하지 않으면 받지 못할 수 있어요(민법 제162조, 제163조). 갚는 날을 정하지 않았다면 넉넉한 기간을 주고 갚으라고 알리면 돼요(제603조).</p><h2>공증을 받아야 하나요?</h2><p>꼭 받아야 효력이 생기는 것은 아니에요. 이 차용증은 빌린 사실과 약속을 적은 종이예요. 돈은 계좌로 보내고 이체 기록을 함께 두세요.</p><h2>주민등록번호는 어디에 적나요?</h2><p>'주민등록번호 칸'을 켜면 빈칸이 생겨요. 이 기기에 남지 않도록 화면에서는 받지 않으니, 저장한 뒤 손으로 적으세요.</p><h2>빈 양식만 받을 수 있나요?</h2><p>네. 아무것도 쓰지 않고 저장하면 손으로 적을 수 있는 빈 차용증이 나와요. 이자와 갚는 방법을 고르고 저장하면 거기에 맞는 빈 양식이 나와요.</p><h2>쓴 내용은 어디에 저장되나요?</h2><p>지금 쓰는 기기의 브라우저에만 남아요. 서버로 보내지 않아요. 여럿이 쓰는 컴퓨터라면 저장한 뒤 '모두 지우고 새로 쓰기'를 누르세요.</p>`)}<p class="note">기준: 이자제한법 제2조·제4조·제8조, 이자제한법 제2조제1항의 최고이자율에 관한 규정, 민법 제162조·제163조·제379조·제428조의2·제603조, 상속세 및 증여세법 제41조의4와 시행령 제31조의4, 법인세법 시행규칙 제43조(<a href="https://www.law.go.kr" target="_blank" rel="noopener">국가법령정보센터</a>, 2026년 12월 28일 확인). 참고용이며 법률이나 세무 자문이 아니에요. 한글, HWP는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>` + '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo@5.2.6/400.css"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo@5.2.6/700.css">' + deskLib + '<script src="/sign.js"></script><script src="/letter.js"></script><script src="/iou.js"></script><script src="/iou-hwp.js"></script><script src="/iou-ui.js"></script>');

// 사직서: 문장 속 사유와 날짜를 눌러 바꾼다. 종이는 resign.js. 도움말과 질문의 근거는 README
page('resignation.html', '사직서 양식 무료 - 바로 써서 한글(hwp)·워드(word)·PDF로 저장', '사직서를 종이 위에 바로 쓰세요. 사유와 퇴사일은 눌러서 고르고, 서명은 손가락으로 그려 넣어요. PDF, 한글파일, 워드로 저장하고 빈 양식도 받을 수 있어요. 가입 없이 무료이고 쓴 내용은 내 기기에만 남아요.', desk(`<div class="cv-help" id="help" role="status"></div><div><p class="cv-label">글꼴</p><div class="cv-parts is-pick" id="faces" role="group" aria-label="글꼴"></div></div><div><p class="cv-label">넣을 항목</p><div class="cv-parts" id="parts" role="group" aria-label="넣을 항목"></div></div>`) + signer() + `<div class="prose">${fold(`<h2>사직 사유는 어떻게 쓰나요?</h2><p>스스로 그만둔다면 '일신상의 사유'처럼 짧게 써도 돼요. 회사가 권해서 그만두거나 계약 기간이 끝나서 그만둔다면 사실대로 쓰세요. 그만둔 까닭에 따라 실업급여를 받을 수 있는지가 달라져요.</p><h2>사직서를 쓰면 실업급여를 못 받나요?</h2><p>스스로 그만두면 받기 어려워요. 다만 정해진 사유가 있으면 받을 수 있어요(고용보험법 시행규칙 별표 2). 많이 찾는 것만 옮기면 이래요.</p><ul><li>임금 체불이나 최저임금보다 적은 임금이 그만두기 전 1년 안에 2개월 이상 있었을 때</li><li>직장 내 괴롭힘이나 성희롱을 당했을 때</li><li>회사가 옮기거나 전근을 가서 출퇴근이 왕복 3시간 이상 걸릴 때</li><li>가족을 30일 이상 간호해야 하는데 회사가 휴가나 휴직을 허락하지 않았을 때</li><li>경영이 어려워지거나 조직이 줄어 회사가 퇴직을 권했을 때</li><li>계약 기간이 끝났을 때</li></ul><p>일한 기간 같은 다른 조건도 맞아야 해요. 받을 수 있는지는 고용센터가 정하니 그만두기 전에 1350에 물어보세요.</p><h2>퇴사일은 언제로 쓰나요?</h2><p>회사와 먼저 정한 날짜를 쓰세요. 취업규칙이나 근로계약서에 '30일 전에 알린다' 같은 말이 있는지도 보세요. 회사가 받아들이면 그 날짜에 그만둘 수 있어요. 받아들이지 않으면 알린 날부터 한 달이 지나야 효력이 생겨요(민법 제660조). 월급제는 다음 달 급여 기간이 끝날 때까지로 더 길어질 수 있어요.</p><h2>마지막 급여와 퇴직금은 언제 받나요?</h2><p>그만둔 날부터 14일 안에 받아야 해요(근로기준법 제36조). 회사와 합의하면 늦출 수 있어요. 1년 이상, 한 주에 15시간 이상 일했다면 퇴직금도 있어요. 남은 연차는 <a href="/annual-leave">연차 계산기</a>로 볼 수 있어요.</p><h2>빈 양식만 받을 수 있나요?</h2><p>네. 아무것도 쓰지 않고 저장하면 손으로 적을 수 있는 빈 사직서가 나와요. PDF, 한글파일, 워드 모두 돼요.</p><h2>쓴 내용은 어디에 저장되나요?</h2><p>지금 쓰는 기기의 브라우저에만 남아요. 서버로 보내지 않아요. 회사 컴퓨터로 썼다면 저장한 뒤 '모두 지우고 새로 쓰기'를 누르세요.</p>`)}<p class="note">기준: 민법 제660조, 근로기준법 제36조, 고용보험법 제58조와 시행규칙 별표 2(2026년 12월 28일 확인). 참고용이며 법률 자문이 아니에요. 한글, HWP는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>` + '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo@5.2.6/400.css"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo@5.2.6/700.css">' + deskLib + '<script src="/sign.js"></script><script src="/letter.js"></script><script src="/resign.js"></script><script src="/resign-hwp.js"></script><script src="/resign-ui.js"></script>');

// 위임장: 맡길 일을 고르면 하는 일이 채워진다. 종이는 mandate.js. 도움말과 질문의 근거는 README
page('power-of-attorney.html', '위임장 양식 무료 - 바로 써서 한글(hwp)·워드(word)·PDF로 저장', '위임장을 종이 위에 바로 쓰세요. 자동차 등록, 부동산 계약, 등기, 은행 업무처럼 맡길 일을 고르면 내용이 채워지고 서명도 넣을 수 있어요. 개인과 회사 모두 되고 PDF, 한글파일, 워드로 저장해요. 가입 없이 무료예요.', desk(`<div class="md-ask"><p class="cv-label">무엇을 맡기나요?</p><div class="cv-parts is-pick is-grid" id="kinds" role="group" aria-label="무엇을 맡기나요?"></div><div class="cv-help" id="help" role="status"></div></div><div><p class="cv-label">누가 맡기나요?</p><div class="cv-parts is-pick" id="who" role="group" aria-label="누가 맡기나요?"></div></div><div><p class="cv-label">넣을 항목</p><div class="cv-parts" id="parts" role="group" aria-label="넣을 항목"></div></div><div><p class="cv-label">글꼴</p><div class="cv-parts is-pick" id="faces" role="group" aria-label="글꼴"></div></div>`, true) + signer() + `<div class="prose">${fold(`<h2>위임장에 꼭 적어야 하는 것은 무엇인가요?</h2><p>누가, 누구에게, 무슨 일을 맡기는지와 날짜, 맡기는 사람의 서명이나 도장이에요. 무슨 일인지는 '차량번호 12가 3456의 이전등록 신청'처럼 자세히 쓰세요. 무엇을 할 수 있는지 적지 않으면 대리인은 관리하는 일 정도만 할 수 있어요(민법 제118조).</p><h2>이 위임장으로 인감증명서나 등본을 뗄 수 있나요?</h2><p>아니요. 정해진 서식을 써야 해요. 아래 법령 쪽 맨 아래의 '별지 서식'에서 받거나 주민센터에서 쓰세요.</p><ul><li>인감증명서: <a href="https://www.law.go.kr/법령/인감증명법시행령" target="_blank" rel="noopener">인감증명법 시행령</a> 별지 제13호서식. 쓴 날부터 6개월 동안 쓸 수 있어요.</li><li>주민등록 등본·초본: <a href="https://www.law.go.kr/법령/주민등록법시행규칙" target="_blank" rel="noopener">주민등록법 시행규칙</a> 별지 제9호서식(위임용)</li><li>그 밖의 민원: <a href="https://www.law.go.kr/법령/민원처리에관한법률시행규칙" target="_blank" rel="noopener">민원 처리에 관한 법률 시행규칙</a> 별지 제3호서식</li></ul><p>가족관계증명서도 정해진 위임장이 있고, 맡기는 사람의 신분증 사본을 함께 내야 해요.</p><h2>도장은 꼭 인감도장이어야 하나요?</h2><p>내는 곳에 따라 달라요. 부동산 등기를 넘겨주는 사람은 인감도장을 찍고 인감증명서를 내야 해요. 인감증명서는 발행한 지 3개월이 안 된 것이어야 해요. 자동차 등록은 위임장과 신분증 사본을 내고, 회사 차라면 법인인감증명서를 내요. 인감도장을 찍어야 하면 서명을 비워 두고 저장한 뒤 종이에 찍으세요.</p><h2>주민등록번호를 적어야 하나요?</h2><p>내는 곳에서 달라고 할 때만 적으세요. '주민등록번호 칸'을 켜면 빈칸이 생겨요. 이 기기에 남지 않도록 화면에서는 받지 않으니, 저장한 뒤 손으로 적으세요.</p><h2>맡긴 일을 취소할 수 있나요?</h2><p>네. 일이 끝나기 전에도 거둬들일 수 있어요(민법 제128조). 다만 거둬들인 것을 모르는 상대방에게는 주장하지 못할 수 있어요(민법 제129조). 상대방에게 바로 알리고 위임장을 돌려받으세요.</p><h2>대리인이 다른 사람에게 다시 맡길 수 있나요?</h2><p>맡긴 사람이 허락했거나 어쩔 수 없는 사정이 있을 때만 돼요(민법 제120조). 다시 맡겨도 된다면 '하는 일'에 그렇게 적어 두세요.</p><h2>빈 양식만 받을 수 있나요?</h2><p>네. 아무것도 쓰지 않고 저장하면 손으로 적을 수 있는 빈 위임장이 나와요. PDF, 한글파일, 워드 모두 돼요. 맡길 일만 고르고 저장하면 하는 일이 채워진 양식이 나와요.</p><h2>쓴 내용은 어디에 저장되나요?</h2><p>지금 쓰는 기기의 브라우저에만 남아요. 서버로 보내지 않아요. 여럿이 쓰는 컴퓨터라면 저장한 뒤 '모두 지우고 새로 쓰기'를 누르세요.</p>`)}<p class="note">기준: 민법 제118조·제120조·제128조·제129조, 인감증명법 시행령 제13조, 주민등록법 시행규칙 제13조, 민원 처리에 관한 법률 시행규칙 제4조, 가족관계의 등록 등에 관한 규칙 제19조, 부동산등기규칙 제60조·제62조, 자동차등록규칙(2026년 12월 28일 확인). 참고용이며 법률 자문이 아니에요. 한글, HWP는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p></div>` + '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo@5.2.6/400.css"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nanum-myeongjo@5.2.6/700.css">' + deskLib + '<script src="/sign.js"></script><script src="/letter.js"></script><script src="/mandate.js"></script><script src="/mandate-hwp.js"></script><script src="/mandate-ui.js"></script>');


// 판에서 두는 놀이가 함께 쓰는 것: 고르는 줄(data-set), 판 아래 단추. 움직임은 game.js, 모양은 tools/game.css
const pickRow = (name, key, items) => `<p class="game-label">${name}</p><div class="seg" style="--n:${items.length}" role="group" aria-label="${name}">${items.map(([v, t]) => `<button type="button" data-set="${key}:${v}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const playBtn = (id, label, i, more = '', kind = 'secondary') => `<button type="button" class="ds-button ds-button--large ds-button--${kind}" id="${id}"${more}>${icon(i, 'small')}<span data-t>${label}</span></button>`;
const boardBox = label => `<div class="game-board" id="board" tabindex="0" role="application" aria-label="${label}" aria-describedby="spot"></div><p class="game-read" id="spot" aria-live="polite"></p>`, playNote = '<div class="cv-note" id="note" role="status" hidden></div>', recBox = '<div class="gm-rec" hidden><p class="game-label">내 기록</p><dl id="rec"></dl></div>', lookBtns = () => `${playBtn('look', '되짚어 보기', 'left', ' hidden')}${playBtn('prev', '이전', 'left', ' hidden')}${playBtn('play', '재생', 'play', ' hidden')}${playBtn('next', '다음', 'forward', ' hidden')}`, LEVELS4 = [['easy', '쉬움'], ['normal', '보통'], ['hard', '어려움'], ['best', '최강']];
// 오목. 규칙과 컴퓨터 상대는 omok.js, 화면은 omok-ui.js
page('omok.html', '오목 게임 - 컴퓨터와 두기, 친구와 2인용 (설치 없이 무료)', '설치와 가입 없이 바로 두는 오목이에요. 컴퓨터 실력은 쉬움부터 최강까지 네 단계이고, 한 화면에서 둘이 둘 수도 있어요. 3-3, 4-4 금수를 판에 표시해 주고 무르기, 힌트, 되짚어 보기가 돼요.', `<div class="game">${soundBtn}<div class="game-main"><div class="game-now"><i class="gm-dot" id="dot"></i><p class="draw-say" id="say" role="status"></p></div>${boardBox('오목판. 화살표로 자리를 옮기고 엔터로 두세요')}<div class="game-acts" id="acts">${playBtn('undo', '무르기', 'undo')}${playBtn('up', '도전', 'fast', ' hidden data-up', 'primary')}${playBtn('again', '새로 두기', 'mix')}${lookBtns()}${playBtn('tip', '힌트', 'bulb')}${playBtn('back', '닫기', 'close', ' hidden')}</div></div>
<div class="game-side"><div>${pickRow('누구와 둘까요?', 'vs', [['bot', '컴퓨터'], ['two', '둘이서']])}</div><div id="for-bot" class="game-bot"><div>${pickRow('컴퓨터 실력', 'level', LEVELS4)}</div><div>${pickRow('내 돌', 'me', [[1, '흑 먼저'], [2, '백 나중']])}</div></div><div>${pickRow('규칙', 'rule', [['renju', '렌주룰'], ['free', '금수 없음']])}<p class="hint" id="rule-say"></p></div>${recBox}</div></div>${playNote}
<div class="prose">${fold(`<h2>오목은 어떻게 이기나요?</h2><p>흑과 백이 번갈아 한 개씩 두고, 가로, 세로, 대각선 가운데 한 줄로 다섯 개를 먼저 이으면 이겨요. 흑이 먼저 둬요. 한 번 둔 돌은 옮기지 않아요.</p><h2>3-3은 왜 안 되나요?</h2><p>오목은 먼저 두는 흑이 유리해요. 그래서 렌주룰에서는 흑만 세 가지를 못 둬요.</p><ul><li>3-3: 한 번 두어서 양쪽이 열린 셋이 두 개 생기는 자리</li><li>4-4: 한 번 두어서 넷이 두 개 생기는 자리</li><li>6목: 한 줄이 여섯 개 이상 되는 자리</li></ul><p>백은 어디든 둘 수 있고 여섯 개를 이어도 이겨요. 흑도 다섯 개가 바로 되는 자리라면 3-3이나 4-4여도 둘 수 있어요. 못 두는 자리는 판에 ×로 보여 줘요.</p><h2>컴퓨터 실력은 어떻게 다른가요?</h2><p>쉬움은 가끔 열린 셋을 놓쳐요. 보통은 2수, 어려움은 4수 앞까지 봐요. 최강은 1.5초 동안 볼 수 있는 데까지 보고, 넷을 이어서 이기는 길을 열두 번 앞까지 찾아요.</p><h2>친구와 둘 수 있나요?</h2><p>네. '둘이서'를 고르면 한 화면에서 번갈아 둘 수 있어요. 떨어져 있는 친구와 인터넷으로 두는 것은 아직 없어요.</p><h2>오목을 잘 두려면 어떻게 하나요?</h2><p>상대가 양쪽이 열린 셋을 만들면 바로 막으세요. 그대로 두면 양쪽이 열린 넷이 되어 막을 수 없어요. 이기려면 셋과 넷을 한 번에 만드는 4-3을 노리세요. 상대가 넷을 막는 동안 셋을 늘릴 수 있어요. 막힐 때는 '힌트'를 누르면 좋은 자리를 알려 줘요. 쉬움과 보통에서는 컴퓨터가 넷을 이으면 막을 곳을 알려 줘요. 판이 끝나면 '되짚어 보기'로 둔 순서를 다시 보고, 그 자리에서 힌트를 누르면 컴퓨터라면 어디에 뒀을지 볼 수 있어요.</p><h2>두던 판이 남나요?</h2><p>네. 두던 판과 이긴 횟수, 연승 기록은 지금 쓰는 브라우저에만 남아요. 서버로 보내지 않아요. 가입도 설치도 필요 없어요.</p>`)}</div>`, 'const run=()=>{};OmokUI.start();', '<script src="/party.js"></script><script src="/game.js"></script><script src="/omok.js"></script><script src="/omok-ui.js"></script>');
// 체스. 규칙과 컴퓨터 상대는 chess.js, 화면은 chess-ui.js
page('chess.html', '체스 게임 - 컴퓨터와 두기, 2인용 (설치 없이 무료)', '설치와 가입 없이 바로 두는 체스예요. 말을 누르면 갈 수 있는 곳이 보이고, 컴퓨터 실력은 쉬움부터 최강까지 네 단계예요. 한 화면에서 둘이 둘 수도 있고 무르기, 힌트, 되짚어 보기가 돼요.', `<div class="game is-chess">${soundBtn}<div class="game-main"><div class="game-now"><i class="gm-dot" id="dot"></i><p class="draw-say" id="say" role="status"></p></div>
<div class="ch-board">${boardBox('체스판. 화살표로 칸을 옮기고 엔터로 고르고 놓으세요')}<div class="ch-up" id="up" role="group" aria-label="바꿀 말 고르기" hidden></div></div><div class="ch-took" aria-hidden="true"><span id="took-w"></span><span id="took-b"></span></div>
<div class="game-acts" id="acts">${playBtn('undo', '무르기', 'undo')}${playBtn('level-up', '도전', 'fast', ' hidden data-up', 'primary')}${playBtn('again', '새로 두기', 'mix')}${lookBtns()}${playBtn('tip', '힌트', 'bulb')}${playBtn('back', '닫기', 'close', ' hidden')}</div></div>
<div class="game-side"><div>${pickRow('누구와 둘까요?', 'vs', [['bot', '컴퓨터'], ['two', '둘이서']])}</div><div id="for-bot" class="game-bot"><div>${pickRow('컴퓨터 실력', 'level', LEVELS4)}</div><div>${pickRow('내 말', 'me', [[1, '백 먼저'], [2, '흑 나중']])}</div></div><div id="for-two" hidden>${pickRow('판 방향', 'turn', [['stay', '그대로'], ['flip', '차례마다 돌리기']])}</div>${recBox}<div class="ch-notes" id="notes" hidden><p class="game-label">기보</p><div class="ch-list" id="list"></div><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="copy">기보 복사</button></div></div></div>${playNote}
<div class="prose">${fold(`<h2>체스는 어떻게 이기나요?</h2><p>상대의 킹을 잡을 수 있게 만들고(체크), 상대가 어떻게 해도 피할 수 없으면 이겨요(체크메이트). 백이 먼저 둬요. 말을 누르면 갈 수 있는 곳이 점으로 보여요.</p><h2>말은 어떻게 움직이나요?</h2><ul><li>폰: 앞으로 한 칸. 처음에는 두 칸도 돼요. 잡을 때는 대각선 앞으로 가요.</li><li>나이트: 한 방향으로 두 칸, 옆으로 한 칸. 다른 말을 뛰어넘어요.</li><li>비숍: 대각선으로 얼마든지</li><li>룩: 가로와 세로로 얼마든지</li><li>퀸: 가로, 세로, 대각선으로 얼마든지</li><li>킹: 모든 방향으로 한 칸</li></ul><h2>캐슬링, 앙파상, 승격은 무엇인가요?</h2><p>캐슬링은 킹이 룩 쪽으로 두 칸 가고 룩이 킹을 넘어오는 수예요. 둘 다 움직인 적이 없고, 사이가 비어 있고, 킹이 공격받는 칸을 지나지 않아야 해요. 앙파상은 상대 폰이 두 칸 나와 내 폰 옆에 섰을 때, 바로 다음 차례에만 한 칸 나온 것처럼 잡는 수예요. 폰이 끝줄에 닿으면 퀸, 룩, 비숍, 나이트 가운데 하나로 바꿔요. 모두 여기서 할 수 있어요.</p><h2>언제 비기나요?</h2><p>체크가 아닌데 움직일 수 있는 말이 없을 때(스테일메이트), 같은 모양이 세 번 나왔을 때, 50수 동안 폰을 움직이거나 말을 잡지 않았을 때, 남은 말로는 이길 수 없을 때 비겨요.</p><h2>컴퓨터 실력은 어떻게 다른가요?</h2><p>쉬움은 가끔 아무 수나 둬서 처음 배우는 사람에게 맞아요. 보통은 2수, 어려움은 3수 앞을 봐요. 최강은 1.5초 동안 볼 수 있는 데까지 봐요.</p><h2>친구와 둘 수 있나요?</h2><p>네. '둘이서'를 고르면 한 화면에서 번갈아 둬요. 마주 앉았다면 '차례마다 돌리기'를 켜세요. 떨어져 있는 친구와 인터넷으로 두는 것은 아직 없어요.</p><h2>기보를 볼 수 있나요?</h2><p>네. 둔 수가 '기보'에 차례로 적히고, 누르면 그때의 판이 보여요. 그 자리에서 힌트를 누르면 컴퓨터라면 어떻게 뒀을지 알려 줘요. '기보 복사'는 PGN으로 복사해서 다른 체스 사이트나 프로그램에 붙여 넣을 수 있어요.</p><h2>두던 판이 남나요?</h2><p>네. 두던 판과 이긴 횟수, 연승 기록은 지금 쓰는 브라우저에만 남아요. 서버로 보내지 않아요.</p>`)}</div>`, 'const run=()=>{};ChessUI.start();', '<script src="/party.js"></script><script src="/game.js"></script><script src="/chess.js"></script><script src="/chess-ui.js"></script>');
// 스도쿠: 풀기, 인쇄, 내 문제 풀이. 셈은 sudoku.js, 화면은 sudoku-ui.js, 인쇄는 sudoku-print.js
page('sudoku.html', '스도쿠 - 온라인으로 풀기, 초급·중급·고급 문제 프린트(PDF)', '스도쿠를 바로 풀거나 A4 PDF로 인쇄하세요. 초급, 중급, 고급, 최고급 문제가 끝없이 나오고 답도 함께 인쇄돼요. 가지고 있는 문제를 넣으면 풀이를 한 단계씩 말로 알려 줘요. 가입 없이 무료예요.', `<div class="game is-sudoku">${soundBtn}<div class="game-main"><div class="game-now"><p class="draw-say" id="say" role="status"></p><p class="sd-extra" id="extra"></p></div>
<div data-on="play mine walk">${boardBox('스도쿠판. 화살표로 칸을 옮기고 숫자로 넣으세요')}</div><div class="sd-leaf" id="leaf" data-on="print" hidden></div>
<div class="sd-pad" id="pad" role="group" aria-label="숫자 넣기" data-on="play mine">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}<small></small></button>`).join('')}</div>
<div class="game-acts" id="acts" data-on="play mine">${playBtn('undo', '무르기', 'undo')}${playBtn('erase', '지우기', 'erase')}${playBtn('pen', '메모', 'pen', ' data-on="play" aria-pressed="false"')}${playBtn('tip', '힌트', 'bulb', ' data-on="play"')}${playBtn('solve', '풀이 보기', 'bulb', ' data-on="mine" hidden', 'primary')}</div>
<div class="game-acts" id="done" hidden>${playBtn('onward', '새 문제', 'forward', '', 'primary')}${playBtn('share', '친구에게 보내기', 'send')}</div>
<div class="game-acts" data-on="walk" hidden>${playBtn('prev', '이전', 'left')}${playBtn('next', '다음', 'forward', '', 'primary')}${playBtn('all', '답 보기', 'check')}${playBtn('edit', '고치기', 'pen')}</div></div>
<div class="game-side"><div>${pickRow('무엇을 할까요?', 'mode', [['play', '풀기'], ['print', '인쇄'], ['mine', '내 문제']])}</div>
<div data-on="play">${pickRow('문제', 'from', [['day', '오늘의 문제'], ['free', '연습 문제']])}<div class="sd-week" id="week" hidden><div class="sd-dots" id="dots" aria-hidden="true"></div><p class="hint" id="streak"></p></div><p class="hint" id="gift" hidden></p></div>
<div data-on="play print">${pickRow('난이도', 'level', [['easy', '초급'], ['normal', '중급'], ['hard', '고급'], ['best', '최고급']])}</div>
<div data-on="play">${pickRow('틀린 숫자', 'warn', [['on', '알려 주기'], ['off', '숨기기']])}</div><div class="sd-more" data-on="play">${playBtn('new', '새 문제', 'mix')}<button type="button" class="ds-button ds-button--medium ds-button--ghost" id="fill">메모 모두 채우기</button></div>
<div data-on="print" hidden>${pickRow('한 장에 몇 문제', 'per', [[1, '1'], [2, '2'], [4, '4'], [6, '6']])}</div><div data-on="print" hidden><p class="game-label" id="l-pages">몇 장</p><div class="sd-count" role="group" aria-labelledby="l-pages"><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="less" aria-label="한 장 줄이기">${icon('minus', 'small')}</button><output id="o-pages">3</output><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="more" aria-label="한 장 늘리기">${icon('plus', 'small')}</button></div></div>
<div data-on="print" hidden>${pickRow('답', 'answers', [['on', '맨 뒤에 넣기'], ['off', '빼기']])}</div><div data-on="print" hidden>${playBtn('pdf', 'PDF 저장', 'save', '', 'primary')}<p class="hint" id="sum"></p></div>
<div data-on="mine" hidden><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="wipe">모두 지우기</button></div>${recBox}</div></div>${playNote}
<div class="prose">${fold(`<h2>스도쿠는 어떻게 푸나요?</h2><p>빈칸에 1부터 9까지 숫자를 넣어요. 가로줄, 세로줄, 굵은 선으로 나눈 3×3 상자 안에 같은 숫자가 두 번 들어가면 안 돼요. 답은 언제나 하나예요.</p><h2>초급, 중급, 고급, 최고급은 어떻게 다른가요?</h2><p>주어진 숫자 수만이 아니라 풀 때 필요한 생각으로 나눴어요.</p><ul><li>초급: 숫자 37개 이상. '여기뿐인 자리'만 찾으면 풀려요.</li><li>중급: 숫자 29~34개. 한 칸에 남은 숫자가 하나인지도 봐야 해요.</li><li>고급: 두 칸에 두 숫자만 들어가는 것처럼, 못 들어가는 숫자를 지워 가야 풀려요.</li><li>최고급: 세 칸을 묶어 보거나 두 줄을 함께 봐야 하는 곳이 있어요.</li></ul><p>네 단계 모두 찍지 않고 풀 수 있는 문제만 나와요.</p><h2>오늘의 문제는 무엇인가요?</h2><p>날마다 난이도별로 하나씩 새로 나오고, 누구에게나 같은 문제예요. 푼 날은 표시되고 며칠째 이어서 풀었는지 보여요. 하나만 풀어도 그날은 푼 것으로 쳐요.</p><h2>인쇄해서 풀 수 있나요?</h2><p>네. '인쇄'를 고르면 A4 한 장에 1, 2, 4, 6문제씩, 20장까지 PDF로 저장돼요. 답은 맨 뒤에 붙고 뺄 수도 있어요. 저장할 때마다 새 문제로 만들어요.</p><h2>책이나 신문의 문제를 넣어 풀이를 볼 수 있나요?</h2><p>네. '내 문제'에 숫자를 넣고 '풀이 보기'를 누르세요. 왜 그 숫자인지 한 단계씩 말로 알려 줘요. 답이 없거나 여러 개인 문제도 알려 줘요. 아주 어려운 문제는 끝까지 말로 풀지 못해서, 그때부터는 답을 바로 보여 줘요.</p><h2>메모는 어떻게 하나요?</h2><p>'메모'를 켜고 숫자를 누르면 작은 글씨로 적혀요. 숫자를 길게 눌러도 메모가 돼요. 숫자를 정하면 같은 줄의 메모는 저절로 지워져요. 컴퓨터에서는 숫자 글쇠로 넣고, Shift를 누른 채 넣으면 메모가 돼요.</p><h2>푸는 문제가 남나요?</h2><p>네. 풀던 문제는 난이도마다 따로 남아서 다른 문제에 갔다 와도 이어서 풀 수 있어요. 푼 횟수와 가장 빠른 기록도 지금 쓰는 브라우저에만 남아요. 힌트를 쓴 문제는 가장 빠른 기록에 넣지 않아요.</p>`)}</div>`, 'const run=()=>{};SudokuUI.start();', '<script src="/draw.js"></script><script src="/party.js"></script><script src="/game.js"></script><script src="/sudoku.js"></script><script src="/sudoku-print.js"></script><script src="/sudoku-ui.js"></script>');

// 타자연습. 셈은 typing.js, 화면은 typing-ui.js, 노선은 metro.js(make-metro.py가 만든다), 모양은 tools/typing.css
{
  const picks = (key, label, list) => `<div><p class="game-label">${label}</p><div class="seg" style="--n:${list.length}" role="group" aria-label="${label}">${list.map(([v, t]) => `<button type="button" data-set="${key}:${v}" aria-pressed="false">${t}</button>`).join('')}</div></div>`;
  const pull = (id, label) => field(id, label, `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select ds-select--large" id="${id}"></select>${icon('down', 'small', 'ds-select-icon')}</span>`);
  const act = (id, ic, t, kind = 'secondary') => `<button type="button" class="ds-button ds-button--large ds-button--${kind}" id="${id}">${icon(ic, 'small')}<span data-t>${t}</span></button>`;
  page('typing.html', '타자연습 - 타자 속도 측정, 지하철 노선 타자 게임 (설치 없이 무료)', '설치와 가입 없이 바로 하는 한글·영어 타자연습이에요. 1분 타수와 정확도를 재고, 지하철 39개 노선의 역 이름을 치며 달리고, 떨어지는 낱말을 막아 보세요. 휴대폰에서도 돼요.', `<div class="game tp">${soundBtn}<div class="game-main"><div class="seg tp-modes" style="--n:5" role="group" aria-label="무엇을 할까요?"><button type="button" data-set="mode:speed" aria-pressed="true">타수 재기</button><button type="button" data-set="mode:keys" aria-pressed="false">자리 연습</button><button type="button" data-set="mode:long" aria-pressed="false">긴 글</button><button type="button" data-set="mode:metro" aria-pressed="false">지하철 노선</button><button type="button" data-set="mode:rain" aria-pressed="false">떨어지는 낱말</button></div>
<div class="tp-stage" id="stage"><dl class="tp-stats" id="stats"></dl><div class="tp-bar" id="bar" aria-hidden="true"><i></i></div><div class="tp-view tp-speed" id="v-speed"><p class="tp-letters" id="line"></p><p class="tp-next" id="next"></p></div><div class="tp-view tp-long" id="v-long" hidden><div class="tp-page tp-letters" id="page"></div></div><div class="tp-view tp-drill" id="v-keys" hidden><p class="tp-letters" id="drill"></p></div><div class="tp-view tp-metro" id="v-metro" hidden><svg class="tp-map" id="map" role="img" aria-label="고른 노선"></svg><div class="tp-sign" id="sign"><span id="was"></span><div class="tp-stop"><span class="tp-mark" id="mark"></span><p class="tp-letters" id="stop"></p></div><span id="will"></span></div></div><div class="tp-view tp-rain" id="v-rain" hidden><div class="tp-sky" id="sky" aria-live="off"></div><p class="tp-now" id="drop-now"></p></div><div class="tp-done" id="done" hidden><p id="d-head"></p><p class="tp-big" id="d-big"></p><p class="tp-beat" id="d-say"></p><dl class="tp-stats" id="d-rows"></dl><div class="tp-trail" id="trail" hidden><svg viewBox="0 0 320 64" role="img" aria-labelledby="trail-say"></svg><p id="trail-say"></p></div><p class="tp-missed" id="missed"></p><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="then" hidden></button></div><div class="tp-keys" id="keys" aria-hidden="true" hidden></div><p class="tp-say" id="say" role="status"></p><textarea class="tp-type" id="type" aria-label="여기에 보이는 글을 따라 치세요" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea></div>
<div class="game-acts"><button type="button" class="ds-button ds-button--large ds-button--secondary" id="again" hidden>${icon('undo', 'small')}<span>처음부터</span></button></div><div class="game-acts" id="after" hidden>${act('retry', 'undo', '다시 하기', 'primary')}${act('save', 'save', '그림 저장')}${act('link', 'send', '친구에게 보내기')}</div></div>
<div class="game-side"><div class="tp-opts" id="o-keys" hidden><div><p class="game-label">어느 자리</p><div class="seg tp-stages" style="--n:3" role="group" aria-label="어느 자리">${[['base', '기본'], ['up', '윗줄'], ['down', '아랫줄'], ['all', '섞어서'], ['shift', '시프트'], ['weak', '약한 글자']].map(([v, n]) => `<button type="button" data-set="stage:${v}" aria-pressed="false">${n}</button>`).join('')}</div><p class="hint" id="weak"></p></div></div><div class="tp-opts" id="o-long" hidden><div>${pull('book', '어떤 글')}<p class="hint" id="by"></p></div><div id="o-mine" hidden>${field('own', '내 글', '<textarea class="ds-input ds-input--large" id="own" rows="5" maxlength="5000" autocomplete="off" spellcheck="false"></textarea>')}</div></div><div class="tp-opts" id="o-speed">${picks('sec', '시간', [[30, '30초'], [60, '1분'], [180, '3분']])}</div><div class="tp-opts" id="o-lang">${picks('lang', '글자', [['ko', '한글'], ['en', '영어']])}</div><div class="tp-opts tp-board" id="o-board">${picks('board', '자판 그림', [['false', '숨기기'], ['true', '보기']])}</div><div class="tp-opts" id="o-metro" hidden>${pull('metro', '노선')}${pull('from', '타는 역')}${pull('to', '내리는 역')}<div id="way">${picks('back', '도는 방향', [['false', '내선'], ['true', '외선']])}</div><div class="tp-row"><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="flip">거꾸로</button><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="all">노선 전체</button></div><p class="hint" id="sum"></p></div><div class="tp-opts" id="o-rain" hidden>${picks('start', '빠르기', [[1, '천천히'], [4, '보통'], [7, '빠르게']])}</div><div class="tp-mine"><p id="best"></p><p id="days"></p></div></div></div>
<div class="prose">${fold(`<h2>분당 타수는 어떻게 세나요?</h2><p>맞게 친 글자를 자판을 누른 횟수로 바꿔 세고, 걸린 시간으로 나눠 1분 값으로 보여 줘요. '값'은 ㄱ, ㅏ, ㅂ, ㅅ을 누르니 4타예요. ㄲ처럼 시프트를 함께 누르는 글자는 1타, 띄어쓰기와 마침표도 1타로 세요. 다른 사이트와 세는 방법이 다르면 숫자도 조금 달라요.</p><h2>처음 배우는데 무엇부터 하나요?</h2><p>'자리 연습'의 기본 자리부터 하세요. 다음에 누를 글쇠와 어느 손가락으로 누를지 자판 그림에 보여 줘요. 90% 넘게 맞히면 다음 자리로 넘어갈 수 있어요. 한/영 키가 어느 쪽이어도 돼요.</p><h2>자주 틀리는 글자는 어떻게 연습하나요?</h2><p>무엇을 치든 틀린 글쇠를 세어 두어요. 다섯 번 넘게 쳤고 스무 번에 한 번보다 자주 틀린 글쇠가 '자리 연습'의 '약한 글자'에 모여요.</p><h2>긴 글에는 무엇이 있나요?</h2><p>이효석의 메밀꽃 필 무렵과 이상의 날개 일부, 대한민국헌법, 새로 쓴 이솝 우화, 이상한 나라의 앨리스 첫 부분이 있어요. 저작권이 끝났거나 직접 쓴 글이에요. '내 글 넣기'를 고르면 가지고 있는 글을 5,000자까지 넣어 칠 수 있고, 넣은 글은 이 기기에만 남아요.</p><h2>지하철 노선 타자는 어떻게 하나요?</h2><p>노선과 타는 역, 내리는 역을 고르고 역 이름을 차례로 치세요. 역 사이에 스페이스나 엔터를 눌러도 되고 안 눌러도 돼요. 이름 속 가운뎃점(·)과 점(.)은 치지 않아도 돼요. 틀리면 지우고 다시 쳐야 열차가 가요.</p><h2>떨어지는 낱말은 어떻게 하나요?</h2><p>옛날 산성비 게임처럼 낱말이 바닥에 닿기 전에 치고 스페이스나 엔터를 누르세요. 여덟 개를 맞힐 때마다 빨라지고, 다섯 번 놓치면 끝나요.</p><h2>친구와 기록을 겨룰 수 있나요?</h2><p>끝난 뒤 '친구에게 보내기'를 누르면 같은 노선이나 시간으로 바로 시작하는 링크가 나와요. 받은 친구에게 내 기록이 보여요. 동시에 겨루는 대전은 없어요.</p><h2>휴대폰에서도 되나요?</h2><p>네. 회색 판을 누르면 자판이 나와요. 휴대폰 자판은 천지인처럼 누르는 횟수가 다를 수 있지만, 타수는 컴퓨터 자판(두벌식)을 기준으로 세요. 자리 연습의 손가락 안내도 컴퓨터 자판에 맞춘 거예요.</p><h2>어떤 노선이 있나요?</h2><p>수도권 27개, 부산·김해 6개, 대구·경북 4개, 광주와 대전 1호선까지 39개예요. 갈라지는 1호선과 5호선은 가는 곳에 따라 나눠 두었어요. 역 이름은 국가철도공단이 2026년 6월 30일 기준으로 공개한 자료를 썼고, 그 뒤에 생기거나 이름이 바뀐 역은 다를 수 있어요.</p><h2>기록은 어디에 남나요?</h2><p>최고 기록과 지난 스무 번의 기록, 자주 틀린 글쇠는 지금 쓰는 브라우저에만 남아요. 친 글은 저장하거나 보내지 않아요.</p>`)}</div>`, 'const run=()=>{};TypingUI.start();', '<script src="/draw.js"></script><script src="/party.js"></script><script src="/typing.js"></script><script src="/typing-text.js"></script><script src="/metro.js"></script><script src="/typing-ui.js"></script>');
}

page('hwp-edit.html', '한글파일 열기·편집·서명 넣기 무료 - 한글 뷰어 (hwp, hwpx)', '한글파일을 열어 글을 고치고, 서명이나 도장을 서명란에 넣어 PDF나 한글파일로 저장하세요. 한글 프로그램 설치와 가입 없이 맥북과 휴대폰에서도 무료이고, 파일을 서버에 올리지 않아요.', `<div class="editor"><div id="desk"><div class="bar-top" id="bar">${fileBar('.hwp,.hwpx', `<button type="button" class="ds-button ds-button--medium ds-button--secondary" id="blank">${icon('page')}<span>새 문서</span></button>`, '제목 없는 문서', `<button type="button" class="ds-button ds-button--medium ds-button--primary" id="save" aria-haspopup="true" aria-expanded="false">저장하기${icon('down', 'small')}</button>`)}
<div class="tool-row" role="toolbar" aria-label="편집 도구"><div class="tool-set is-type">${fontBox()}${sizer(1, 400, 10)}</div><div class="tool-set">${[['bold', '굵게'], ['italic', '기울임'], ['underline', '밑줄']].map(([k, t]) => bare(`data-do="${k}" aria-pressed="false"`, t, icon(k))).join('')}${bare('data-do="ink" aria-haspopup="true" aria-expanded="false"', '글자색', '<span class="ink" id="ink">가</span>')}</div><div class="tool-set is-align">${[['left', '왼쪽 맞춤'], ['center', '가운데 맞춤'], ['right', '오른쪽 맞춤']].map(([k, t]) => bare(`data-do="${k}" aria-pressed="false"`, t, icon('a' + k))).join('')}</div><div class="tool-set is-more">${press('table', '표', 'table')}${press('photo', '사진', 'picture')}${press('sign', '서명', 'sign')}${press('find', '찾기', 'find')}</div></div>
<div class="bar-now"><div class="props" id="props"><p id="hint" role="status"></p><div id="p-table" hidden>${mini('data-do="row+"', '줄 추가')}${mini('data-do="row-"', '줄 지우기')}${mini('data-do="col+"', '칸 추가')}${mini('data-do="col-"', '칸 지우기')}</div><div id="p-sign" hidden>${mini('id="sign-next"', '다음 서명란에도 넣기')}${mini('data-out="pdf"', 'PDF로 저장')}${mini('id="sign-del"', '지우기')}</div></div>${zoomer}</div>
<form class="props" id="p-find" hidden><div><input class="ds-input is-find" id="q" type="search" placeholder="찾을 말" aria-label="찾을 말" autocomplete="off"><button class="ds-button ds-button--small ds-button--secondary">찾기</button><span id="q-n" role="status"></span></div><div><input class="ds-input is-find" id="w" placeholder="바꿀 말" aria-label="바꿀 말" autocomplete="off">${mini('id="q-all"', '모두 바꾸기')}</div></form><div id="errs"></div>
<div class="pop" id="p-save" hidden><p class="pop-title">어떤 파일로 저장할까요?</p>${[['hwp', '한글 파일 (hwp)', '한글에서 계속 고칠 때'], ['hwpx', '한글 파일 (hwpx)', 'hwpx로 내라고 할 때'], ['pdf', 'PDF', '제출하거나 보낼 때']].map(([v, t, d]) => `<button type="button" class="pop-item" data-out="${v}"><strong>${t}</strong><span>${d}</span></button>`).join('')}</div>
<div class="pop" id="p-ink" hidden>${colorPicker('p-color', [['color', '색']])}</div></div>
<div class="view is-doc" id="view"><div id="over"></div><i class="caret" id="caret" hidden></i><div class="ob is-on" id="grab" tabindex="0" role="group" aria-label="넣은 서명" hidden><i class="grip"></i></div><textarea id="typer" aria-label="문서에 쓰기" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>${paper('한글 파일을', 'write', '<span>또는 종이를 눌러 바로 쓰세요</span>')}</div></div>${toast}
<input id="pic" type="file" accept="image/*,.heic" hidden></div>
${signer(`<div id="sign-where" hidden><div class="seg" role="group" aria-label="넣을 곳" style="--n:2"><button type="button" data-where="spot" aria-pressed="true">서명란에 넣기</button><button type="button" data-where="caret" aria-pressed="false">커서 자리에 넣기</button></div></div>`)}
<dialog class="signer" id="tabler" aria-label="표 넣기"><form method="dialog"><p class="panel-title">표 넣기</p><div class="t-grid" id="t-grid" aria-hidden="true">${'<i></i>'.repeat(60)}</div><div class="two">${field('t-rows', '줄', '<input class="ds-input ds-input--large" id="t-rows" type="number" min="1" max="50" value="3">')}${field('t-cols', '칸', '<input class="ds-input ds-input--large" id="t-cols" type="number" min="1" max="20" value="3">')}</div><div class="signer-acts"><button class="ds-button ds-button--medium ds-button--ghost" value="" formnovalidate>닫기</button><button class="ds-button ds-button--medium ds-button--primary" value="ok">넣기</button></div></form></dialog>
<dialog class="signer" id="locker" aria-label="비밀번호"><form method="dialog"><p class="panel-title">비밀번호가 걸린 문서예요</p><div class="two is-one">${field('pw', '문서 비밀번호', '<input class="ds-input ds-input--large" id="pw" type="password" autocomplete="off">')}<p id="pw-bad" role="alert" hidden>비밀번호가 맞지 않아요.</p></div><div class="signer-acts"><button type="button" class="ds-button ds-button--medium ds-button--ghost" onclick="this.closest('dialog').close()">닫기</button><button class="ds-button ds-button--medium ds-button--primary" value="ok">열기</button></div></form></dialog>
<div class="prose">${fold(`<h2>한글파일에 서명은 어떻게 넣나요?</h2><p>파일을 열고 위에 있는 '서명'을 누르세요. 손가락이나 마우스로 그리면 '(서명)', '(인)' 같은 서명란을 찾아 넣어요. 끌어서 옮기고 크기를 맞춘 뒤 PDF나 한글파일로 저장하세요.</p>
<h2>도장도 넣을 수 있나요?</h2><p>네. 흰 종이에 찍은 도장을 사진으로 찍어 '사진·도장'에서 고르세요. 종이 바탕은 지우고 도장만 남겨요. 표 안에 넣어도 칸이 늘어나지 않아요.</p>
<h2>이렇게 넣은 서명을 받아 주나요?</h2><p>받는 곳마다 달라요. 직접 그린 서명이면 되는 곳도 있고, 인감도장이나 인증서 서명을 따로 요구하는 서류도 있어요. 내기 전에 안내문을 확인하세요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 열고 고쳐요. 그린 서명도 남기지 않아서 이 화면을 닫으면 사라져요. 처음 한 번은 한글 파일을 여는 기능(약 9MB)을 내려받아요.</p>
<h2>맥북이나 휴대폰에서도 열리나요?</h2><p>네. 한글 프로그램이 없어도 맥북, 크롬북, 휴대폰의 인터넷 브라우저에서 열고 고칠 수 있어요. hwp는 hwp로, hwpx는 hwpx로 저장하고 PDF로도 저장할 수 있어요. 여러 파일의 형식만 바꾸려면 <a href="/hwpx-to-hwp">HWPX HWP 변환</a>을 쓰세요.</p>
<h2>저장한 파일이 원본과 똑같나요?</h2><p>저장할 때마다 새 파일을 다시 열어 글과 쪽수가 그대로인지 확인하고, 다르면 알려 드려요. 복잡한 문서는 모양이 달라질 수 있으니 원본을 지우지 마세요. 원본 파일은 바뀌지 않아요.</p>
<h2>글꼴이 다르게 보이면요?</h2><p>한컴 글꼴이 없는 기기에서는 비슷한 무료 글꼴로 보여 줘요. 파일 안의 글꼴 이름은 그대로라서 한글 프로그램에서 열면 원래 글꼴로 나와요.</p>
<h2>고칠 수 없는 곳도 있나요?</h2><p>머리말, 꼬리말, 각주, 수식은 눌러서 고칠 수 없어요. 만든 사람이 잠근 배포용 문서는 보기와 PDF 저장만 돼요.</p>
<h2>비밀번호가 걸린 파일도 되나요?</h2><p>비밀번호를 알면 열 수 있어요. 한글 파일로 저장하면 같은 비밀번호가 걸리고, PDF에는 걸리지 않아요.</p>
<p class="note">한글 파일을 읽고 쓰는 데 오픈소스 rhwp(MIT)를 써요. 한글, HWP, HWPX는 한글과컴퓨터의 등록 상표이고, 도구팡은 한글과컴퓨터와 관계가 없어요.</p>`)}</div>`, `const run=()=>{};Papers.hwp();`, '<script src="/papers.js"></script><script src="/color.js"></script><script src="/sign.js"></script><script src="/hwp-edit.js"></script>');
page('pdf-to-jpg.html', 'PDF JPG 변환 무료 - 고화질 이미지로, 한글파일도 가능', 'PDF를 JPG나 PNG 이미지로 바꿔요. 한글파일(hwp·hwpx)도 바로 그림으로 저장해요. 설치와 횟수 제한 없이 무료이고 파일을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('PDF나 한글 파일을', '.pdf,.hwp,.hwpx,application/pdf', true, 'image')}<ul class="files" id="list"></ul><div id="errs"></div><ul class="pages" id="shots"></ul></div>
<section class="panel result stack is-sticky" aria-label="그림 만들기"><p class="panel-title" id="sum"></p><div><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="go" disabled>JPG로 저장</button><p id="status" role="status"></p></div>${saved()}${opts('PNG·화질·쪽 고르기', `${select('type', '그림 종류', '<option value="jpg">JPG</option><option value="png">PNG (글자가 많은 문서)</option>')}${select('dpi', '화질', '<option value="150">보통 (150dpi)</option><option value="200" selected>고화질 (200dpi)</option><option value="300">인쇄용 (300dpi)</option>')}${range(' (비워 두면 모두)')}`)}</section></form>
<template id="row"><li class="file"><span class="file-pic"></span><span class="file-body"><strong></strong><span class="file-info"></span></span><span class="file-acts">${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(`<h2>아이폰이나 갤럭시에서도 되나요?</h2><p>네. 앱을 설치하지 않고 인터넷 브라우저에서 바꿀 수 있어요. 휴대폰에서는 그림마다 있는 저장 단추를 쓰면 편해요.</p>
<h2>JPG와 PNG 중 무엇을 고르나요?</h2><p>보통은 JPG가 용량이 작아요. 글자가 많고 또렷해야 하면 PNG를 고르세요.</p>
<h2>한글 파일도 이미지로 바꿀 수 있나요?</h2><p>네. hwp와 hwpx를 그대로 넣으면 돼요. 글꼴은 비슷한 무료 글꼴로 바뀔 수 있어요.</p>
<h2>반대로 사진을 PDF로 만들 수도 있나요?</h2><p>네. <a href="/pdf-merge">PDF 합치기</a>에 사진을 넣으면 한 파일이 돼요.</p>
<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요.</p>`)}</div>`, `const run=()=>{};Papers.images();`, '<script src="/papers.js"></script>');
page('character-count.html', '글자수 세기 - 공백 포함·제외, 생기부 나이스 바이트', '자기소개서와 생기부 글자수를 바로 세요. 공백 포함, 공백 제외, 나이스(NEIS) 바이트를 한 번에 보고 500자, 1,500바이트 제한까지 남은 양을 알려드려요.', calc(
  field('t', '글 붙여넣기', '<textarea class="ds-input ds-input--large" id="t" rows="14" placeholder="여기에 글을 쓰거나 붙여넣으세요"></textarea>') +
  select('u', '세는 방법', '<option value="all">글자수 (공백 포함)</option><option value="bare">글자수 (공백 제외)</option><option value="neis">나이스 바이트 (한글 3바이트)</option><option value="euc">바이트 (한글 2바이트)</option>') +
  number('m', '제한 (선택)', 'inputmode="numeric" min="1" max="1000000" placeholder="없음"', [[500, '500'], [700, '700'], [1000, '1,000'], [1500, '1,500'], [2000, '2,000']]),
  `<h2>나이스 바이트는 어떻게 세나요?</h2><p>한글과 한자는 3바이트, 영어·숫자·띄어쓰기·줄바꿈은 1바이트로 세요. 한글로만 쓰면 1,500바이트가 500자예요.</p>
<h2>줄바꿈을 2바이트로 세는 곳도 있던데요?</h2><p>2026 학교생활기록부 기재요령에는 엔터가 1바이트라고 적혀 있어서 그대로 따랐어요. 꽉 채웠다면 나이스 입력 화면에서 마지막으로 확인하세요. <a href="https://star.moe.go.kr/web/contents/m30103.do?id=123657&schM=view">학교생활기록부 종합지원포털 답변</a></p>
<h2>줄바꿈도 글자수에 들어가나요?</h2><p>공백 포함에서는 줄바꿈 하나를 한 글자로 세요. 공백 제외에서는 세지 않아요.</p>
<h2>채용 사이트와 숫자가 달라요. 왜 그런가요?</h2><p>회사마다 공백과 줄바꿈을 세는 방법이 달라요. 지원 화면에 적힌 기준을 고르고, 제출하기 전에 그 화면의 숫자를 확인하세요.</p>
<h2>쓴 글이 저장되나요?</h2><p>아니요. 저장하거나 보내지 않아요. 창을 닫으면 사라지니 다른 곳에 따로 보관하세요.</p>`, ' is-wide'), `
function run(){const c=Calc.count($('t').value),u=$('u').value,b=u==='neis'||u==='euc',unit=b?'바이트':'자',f=n=>n.toLocaleString('ko-KR'),m=num('m'),v=c[u];
const name={all:'공백 포함',bare:'공백 제외',neis:'나이스 바이트',euc:'한글 2바이트'};
$('r').innerHTML=main(name[u],f(v)+unit)+(m?'<div class="bar"><i style="width:'+Math.min(100,v/m*100)+'%"></i></div><p class="legend"><span>'+(v>m?'<b>'+f(v-m)+unit+' 넘었어요</b>':f(m-v)+unit+' 남았어요')+'</span><span>제한 '+f(m)+unit+'</span></p>':'')+rows(row('공백 포함',f(c.all)+'자')+row('공백 제외',f(c.bare)+'자')+row('나이스 바이트',f(c.neis)+'바이트')+row('바이트 (한글 2바이트)',f(c.euc)+'바이트')+row('단어',f(c.words)+'개')+row('줄바꿈',f(c.line)+'번'))}`);

page('remove-background.html', '배경 제거 무료 - 고화질 그대로, 사진 배경 지우기 (누끼 따기)', '사진 배경을 무료로 지워요. 원본 크기 그대로 투명 PNG로 저장하고, 흰 배경이나 다른 색으로 바꿔요. 30장까지 한꺼번에 되고 덜 지워진 곳은 붓으로 고쳐요. 사진을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('사진을', '.jpg,.jpeg,.png,.webp,.heic,.heif,image/*', true, 'cut')}<div id="strip" class="cut-strip" hidden></div><div id="errs"></div>
<div id="stage" class="cut-stage" hidden><div class="cut-scroll"><canvas id="view" class="cut-view" role="img" aria-label="배경을 지운 사진"></canvas></div><span id="ring" class="cut-ring" hidden></span></div>
<div id="tools" class="cut-tools" hidden><div class="two">${select('hand', '덜 지워진 곳 고치기', '<option value="">보기</option><option value="cut">지우기</option><option value="back">되살리기</option>')}${select('zoom', '크게 보기', '<option value="1">1배</option><option value="2">2배</option><option value="4">4배</option>')}</div><div id="fat-box" hidden>${field('fat', '붓 크기', '<input id="fat" type="range" min="4" max="100" value="30">')}</div><div class="cut-acts"><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="undo" disabled>${icon('undo', 'small')}되돌리기</button><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="was" aria-pressed="false">원본 보기</button></div></div></div>
<section class="panel result stack is-sticky" aria-label="배경 고르고 저장하기">${select('back', '배경', '<option value="none">투명</option><option value="white">흰색</option><option value="color">다른 색</option><option value="photo">사진</option>')}${colorPicker('colors', [['back', '배경색']])}<div id="wall-box" hidden><label class="ds-button ds-button--medium ds-button--secondary opener"><input id="wall" type="file" accept="image/*,.heic">${icon('picture', 'small')}<span id="wall-name">배경 사진 고르기</span></label></div>${check('trim', '남는 여백 잘라 내기')}
<div class="cut-save"><p id="info" class="hint"></p><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="get" disabled>${icon('save')}<span id="kind">PNG로 저장</span></button><button type="button" class="ds-button ds-button--large ds-button--secondary wide" id="all" hidden>${icon('save')}<span></span></button><p id="status" role="status"></p></div></section></form>
<div class="prose">${fold(`<h2>저장할 때 화질이 떨어지나요?</h2><p>아니요. 넣은 사진과 같은 크기로 저장해요. 1,670만 화소가 넘는 사진만 휴대폰에서도 열리게 그 크기로 줄여요.</p>
<h2>사진이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 지워요. 처음 한 번은 배경을 찾는 기능(44~88MB)을 내려받아요. 와이파이에서 쓰는 것이 좋아요.</p>
<h2>덜 지워지거나 너무 지워진 곳은 어떻게 고치나요?</h2><p>'지우기'나 '되살리기'를 고르고 사진 위를 문지르세요. 크게 보기로 확대하면 가장자리를 다듬기 쉬워요. 바닥에 물건이 붙어 있거나 배경과 색이 비슷하면 덜 지워질 수 있어요.</p>
<h2>증명사진 배경색도 바꿀 수 있나요?</h2><p>네. 배경에서 흰색이나 다른 색을 고르면 돼요. 여권이나 신분증 사진은 고친 사진을 받지 않을 수 있으니 내는 곳의 규정을 먼저 확인하세요.</p>
<h2>상품 사진 여러 장을 한꺼번에 할 수 있나요?</h2><p>30장까지 한 번에 넣고 ZIP 하나로 받을 수 있어요. 고른 배경은 모든 사진에 똑같이 들어가요.</p>`)}</div>`, `const run=()=>{};Cutout();`, '<script src="/papers.js"></script><script src="/color.js"></script><script src="/matte.js"></script><script src="/cutout.js"></script>');

page('photo-merge.html', '사진 합치기 무료 - 여러 장을 한 장으로 이어 붙이기', '사진 여러 장을 한 장으로 합쳐요. 세로나 가로로 이어 붙이고 격자로도 모아요. 이어진 카톡 캡처는 겹친 부분을 찾아 빼 줘요. 가입 없이 무료이고 사진을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${dropzone('사진을', '.jpg,.jpeg,.png,.webp,.heic,.heif,image/*', true, 'join')}<div id="errs"></div>
<div id="work" class="stack" hidden><div id="strip" class="cut-strip" role="group" aria-label="사진 순서"></div><div class="join-acts">${[['left', '앞으로', 'left'], ['right', '뒤로', 'next'], ['turn', '돌리기', 'turn'], ['del', '빼기', 'close']].map(([d, t, i]) => `<button type="button" class="ds-button ds-button--medium ds-button--secondary" id="${d}">${icon(i, 'small')}${t}</button>`).join('')}</div>
<div class="cut-scroll"><canvas id="view" class="cut-view" role="img" aria-label="합친 사진 미리보기"></canvas></div><div id="zoom-box" hidden>${field('zoom', '고른 사진 확대', '<input id="zoom" type="range" min="1" max="4" step="0.02" value="1">')}</div></div></div>
<section class="panel result stack is-sticky" aria-label="모양 고르고 저장하기">${select('way', '합치는 모양', '<option value="col">세로로</option><option value="row">가로로</option><option value="grid">격자</option><option value="fit">안 자르고</option>')}<div id="join-box" hidden>${check('join', '캡처에서 겹친 부분 빼기').replace('type="checkbox"', 'type="checkbox" checked')}<p class="hint" id="join-say"></p></div>
<div id="grid-box" class="stack" hidden>${select('cols', '한 줄에 몇 장', '<option value="0">알아서</option>' + [1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">${n}</option>`).join(''))}<div id="ratio-box">${select('ratio', '한 칸 모양', `<option value="1">정사각</option><option value="${4 / 3}">4:3</option><option value="${3 / 4}">3:4</option><option value="${16 / 9}">16:9</option>`)}</div></div>
${field('gap', '사진 사이 간격', '<input id="gap" type="range" min="0" max="80" value="0">')}<details class="faq"><summary>테두리·모서리·배경색${icon('down', 'small')}</summary><div class="stack">${check('edge', '바깥에도 여백 넣기')}${field('round', '모서리 둥글게', '<input id="round" type="range" min="0" max="120" value="0">')}${select('ground', '배경', '<option value="color">색</option><option value="none">투명</option>')}${colorPicker('colors', [['back', '배경색']])}</div></details>
<div class="cut-save"><p id="info" class="hint"></p><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="get" disabled>${icon('save')}저장하기</button><p id="status" role="status"></p></div></section></form>
<div class="prose">${fold(`<h2>카톡 대화 캡처를 길게 이어 붙일 수 있나요?</h2><p>네. 캡처를 순서대로 넣고 '세로로'를 고르세요. 위아래로 겹친 대화와 시계 줄, 입력칸을 찾아서 빼고 이어요. 같은 기기에서 찍은 같은 크기의 캡처여야 하고, 붙은 자리는 저장하기 전에 한 번 확인하세요.</p>
<h2>몇 장까지 합칠 수 있나요?</h2><p>40장까지 넣을 수 있어요. 완성된 그림이 1,670만 화소를 넘으면 그 크기로 줄여서 저장해요.</p>
<h2>사진 순서는 어떻게 바꾸나요?</h2><p>위쪽 작은 사진을 끌어 옮기거나, 사진을 고르고 '앞으로'와 '뒤로'를 누르세요.</p>
<h2>PDF 한 파일로 만들고 싶어요. 어떻게 하나요?</h2><p>사진을 쪽마다 한 장씩 넣은 PDF는 <a href="/pdf-merge">PDF 합치기</a>에서 만들 수 있어요.</p>
<h2>사진이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 합쳐요.</p>`)}</div>`, `const run=()=>{};Collage();`, '<script src="/papers.js"></script><script src="/color.js"></script><script src="/collage.js"></script>');

// 동영상과 소리. 줄마다 진행 막대가 있다. 움직임은 site/media.js
const media = (what, accept, n, set, rest, name, press, faq, start) => [`<form class="calc is-wide"><div class="panel stack">${dropzone(what, accept, true, n)}<div id="errs"></div><video id="play" class="media-play" controls playsinline preload="metadata" hidden></video><ul class="files" id="list"></ul></div>
<section class="panel result stack is-sticky" aria-label="${name}">${set}<div class="cut-save"><p id="sum" class="hint"></p><button type="button" class="ds-button ds-button--large ds-button--secondary wide" id="get" hidden>${icon('save')}다시 저장하기</button><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="go" disabled>${press}</button><button type="button" class="ds-button ds-button--large ds-button--secondary wide" id="stop" hidden>멈추기</button><button type="button" class="ds-button ds-button--large ds-button--primary wide" id="all" hidden>${icon('save')}<span></span></button><p id="status" role="status"></p></div>${opts(rest[0], `${rest[1]}<div class="two">${field('from', '시작', '<input class="ds-input ds-input--large" id="from" inputmode="numeric" autocomplete="off" placeholder="0:00">')}${field('to', '끝', '<input class="ds-input ds-input--large" id="to" inputmode="numeric" autocomplete="off" placeholder="끝까지">')}</div>`)}</section></form>
<template id="row"><li class="file is-media"><span class="file-body"><strong></strong><span class="file-info"></span><span class="media-bar" hidden><i></i></span></span><span class="file-acts">${act('save', '저장', 'save')}${act('del', '빼기', 'close')}</span></li></template>
<div class="prose">${fold(faq)}</div>`, `const run=()=>{};Media.${start}();`, '<script type="importmap">{"imports":{"mediabunny":"https://cdn.jsdelivr.net/npm/mediabunny@1.66.8/dist/bundles/mediabunny.min.mjs"}}</script><script src="/papers.js"></script><script src="/media.js"></script>'];
page('video-compress.html', '동영상 용량 줄이기 무료 - 원하는 MB에 맞추기, 워터마크 없음', '동영상 용량을 10MB, 25MB처럼 원하는 크기에 맞춰 무료로 줄여요. 큰 파일도 올리지 않고 내 기기에서 바로 바꿔요. 워터마크와 가입이 없고 아이폰 mov도 mp4로 저장돼요.', ...media('동영상을', 'video/*,.mp4,.mov,.m4v,.webm,.mkv,.avi', 'video', `${number('mb', '목표 용량 (MB)', 'inputmode="decimal" min="1" max="1500" step="any" value="25"', [[10, '10MB'], [25, '25MB'], [50, '50MB'], [100, '100MB']])}`, ['자르기·소리 없애기', check('mute', '소리 없애기')], '용량 줄이기', '줄여서 저장', `<h2>동영상이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요. 그래서 올리고 받는 시간이 없고, 큰 파일도 넣을 수 있어요.</p>
<h2>화질은 어떻게 되나요?</h2><p>목표 용량 안에서 가장 잘 보이는 크기를 골라요. 1분짜리 풀HD 영상은 25MB면 풀HD 그대로, 10MB면 720p로 줄어요. 용량이 넉넉하면 크기를 바꾸지 않아요.</p>
<h2>얼마나 걸리나요?</h2><p>기기와 영상 길이에 따라 달라요. 바꾸는 동안 남은 시간이 보여요. 휴대폰에서는 화면을 켠 채로 두세요.</p>
<h2>어떤 파일을 넣을 수 있나요?</h2><p>mp4, mov, m4v, webm, mkv를 읽어요. 브라우저가 못 읽는 영상이면 바로 알려 드려요. 컴퓨터에서는 크롬이나 엣지가 가장 잘 돼요. 결과는 어디서나 열리는 mp4예요.</p>
<h2>필요한 부분만 남길 수 있나요?</h2><p>네. '필요한 부분만 자르기'에 시작과 끝을 1:30처럼 적으면 그 부분만 저장해요. 짧을수록 같은 용량에서 더 선명해요.</p>`, 'shrink'));
page('video-to-mp3.html', '동영상 MP3 변환 무료 - mp4·m4a를 mp3로, 용량 제한 없이', '동영상에서 소리만 꺼내 MP3로 무료로 바꿔요. mp4, mov, webm과 m4a 녹음 파일도 돼요. 큰 파일도 올리지 않고 내 기기에서 바로 바꾸고, 필요한 부분만 잘라 저장해요.', ...media('동영상이나 녹음 파일을', 'video/*,audio/*,.mp4,.mov,.m4v,.webm,.mkv,.m4a,.aac,.wav,.ogg,.flac,.mp3', 'mp3', '', ['자르기·음질·WAV', `${select('kind', '저장할 형식', '<option value="mp3">MP3</option><option value="wav">WAV</option><option value="same">원본 그대로</option>')}<div id="rate-box">${select('rate', '음질', '<option value="128">보통</option><option value="192" selected>좋게</option><option value="320">가장 좋게</option>')}</div>`], '소리 꺼내기', 'MP3로 저장', `<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요. 회의나 통화 녹음도 밖으로 나가지 않아요.</p>
<h2>용량 제한이 있나요?</h2><p>크롬과 엣지에서는 따로 정한 제한이 없어요. 소리를 직접 못 읽는 예전 사파리에서는 500MB까지 돼요.</p>
<h2>음질은 무엇을 고르면 되나요?</h2><p>말소리는 '보통'(128kbps)으로 충분해요. 음악은 '좋게'(192kbps)나 '가장 좋게'(320kbps)를 고르세요. 원본보다 좋아지지는 않아요.</p>
<h2>'원본 그대로'는 무엇인가요?</h2><p>소리를 다시 만들지 않고 그대로 꺼내요. 음질이 떨어지지 않고 가장 빨라요. 보통 m4a 파일로 저장돼요.</p>
<h2>유튜브 영상도 바꿀 수 있나요?</h2><p>아니요. 내 기기에 있는 파일만 바꿔요. 직접 찍었거나 써도 되는 파일을 넣어 주세요.</p>`, 'sound'));

// 파일 변환기 넷. 위에서 '무엇에서 무엇으로'를 고르고 파일을 넣는다. 움직임은 site/convert.js
const convName = f => ({ webm: 'WebM', webp: 'WebP', opus: 'Opus' })[f] || f.toUpperCase();
const convPick = (id, label, groups, on) => `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select ds-select--large" id="${id}" aria-label="${label}">${groups.map(([g, list]) => { const o = list.map(f => `<option value="${f}"${f === on ? ' selected' : ''}>${convName(f)}</option>`).join(''); return g ? `<optgroup label="${g}">${o}</optgroup>` : o; }).join('')}</select>${icon('down', 'small', 'ds-select-icon')}</span>`;
const convTabs = now => `<nav class="conv-tabs" aria-label="파일 종류">${[['audio', '음원'], ['video', '동영상'], ['image', '사진'], ['document', '문서']].map(([k, t]) => `<a href="/${k}-converter"${k === now ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const convTop = (now, from, to, pairs) => { const [a, b] = pairs[0]; return `${convTabs(now)}<div class="conv-line">${convPick('src', '지금 형식', from, a)}<span>에서</span>${convPick('dst', '바꿀 형식', to, b)}<span><span id="ro">로</span><span class="conv-do"> 변환하기</span></span></div><div class="chips conv-pairs" role="group" aria-label="많이 찾는 변환">${pairs.map(([f, t]) => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-pair="${f}-${t}" aria-pressed="${f === a && t === b}">${convName(f)} → ${t === 'm4r' ? '벨소리' : convName(t)}</button>`).join('')}</div>`; };
const only = (on, body) => `<div data-on="${on}">${body}</div>`;
const converter = (o) => { const [body, js, lib] = media(o.what, o.accept, o.art, o.set || '', [o.more, o.opts], '변환', '바꿔서 저장', o.faq, 'x'); let h = body.replace('<div class="panel stack">', `<div class="panel stack">${convTop(o.now, o.from, o.to, o.pairs)}`); if (o.photo) h = h.replace(/<video id="play"[^>]*><\/video>/, '<img id="play" class="media-play is-photo" alt="" hidden>').replace(/<div class="two">[\s\S]*?<\/div><\/details>/, m => { if (!m.includes('id="from"')) throw new Error('자르기 칸을 못 찾음'); return '</div></details>'; }); return [h, js.replace('Media.x()', `Convert.${o.start}()`), lib + '<script src="/convert.js"></script>']; };
const FILMS = ['mp4', 'mov', 'avi', 'wmv', 'mkv', 'webm', 'ts', 'flv', 'mpg', '3gp'], FILE_SAFE = '<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요. 그래서 올리고 받는 시간이 없어요.</p>', FFMPEG = '<p class="note">일부 형식은 오픈소스 <a href="https://github.com/ffmpegwasm/ffmpeg.wasm">ffmpeg.wasm</a>(GPL)으로 바꿔요. 처음 한 번 약 11MB를 받아요.</p>';
page('audio-converter.html', 'WAV MP3 변환 무료 - m4a·wma·flac 음원 파일 변환기', 'WAV를 MP3로, M4A를 MP3로 무료로 바꿔요. wma, flac, ogg, aac, amr도 되고 WAV를 MP4 동영상으로도 만들어요. 여러 파일을 한 번에 바꾸고, 파일을 서버에 올리지 않아요.', ...converter({ now: 'audio', start: 'sound', art: 'sound', what: '음원 파일을', accept: 'audio/*,video/*,.mp3,.wav,.m4a,.aac,.flac,.ogg,.opus,.wma,.aiff,.aif,.amr,.ac3,.caf,.m4r,.mp2,.mka,.au,.avi,.wmv,.mkv,.flv,.ts',
  from: [['음원', ['wav', 'mp3', 'm4a', 'wma', 'flac', 'aac', 'ogg', 'opus', 'aiff', 'amr', 'ac3', 'm4r', 'caf']], ['동영상에서 소리만', ['mp4', 'mov', 'avi', 'wmv', 'mkv', 'webm']]], to: [['음원', ['mp3', 'wav', 'm4a', 'flac', 'aac', 'ogg', 'opus', 'wma', 'aiff', 'ac3']], ['아이폰 벨소리', ['m4r']], ['동영상', ['mp4']]],
  pairs: [['wav', 'mp3'], ['m4a', 'mp3'], ['mp3', 'wav'], ['wma', 'mp3'], ['flac', 'mp3'], ['mp4', 'mp3'], ['wav', 'mp4'], ['mp3', 'm4r']],
  set: only('mp4', `<div class="ds-field ds-field--full"><div class="ds-field-label-row"><span class="ds-field-label">화면에 띄울 사진</span></div><label class="ds-button ds-button--large ds-button--secondary wide opener"><input id="pic" type="file" accept="image/*,.heic">${icon('picture')}<span id="pic-name">사진 고르기</span></label></div>`), more: '음질·자르기', opts: only('mp3 m4a aac ogg opus wma ac3 m4r mp4', select('rate', '음질', '<option value="128">보통</option><option value="192" selected>좋게</option><option value="320">가장 좋게</option>')),
  faq: `${FILE_SAFE}
<h2>WAV를 MP3로 바꾸면 음질이 떨어지나요?</h2><p>조금 줄지만 '좋게'(192kbps)면 귀로 구별하기 어려워요. 대신 용량이 크게 줄어요. 3분짜리 노래가 WAV로 약 32MB라면 MP3로는 약 4MB예요. 원본은 지우지 말고 보관하세요.</p>
<h2>MP3를 WAV나 FLAC으로 바꾸면 음질이 좋아지나요?</h2><p>아니요. 한 번 줄인 소리는 되살아나지 않고 용량만 커져요. WAV만 받는 프로그램에 넣을 때 쓰세요.</p>
<h2>음원을 MP4 동영상으로 만들 수 있나요?</h2><p>네. 바꿀 형식에서 MP4를 고르세요. 유튜브처럼 영상만 받는 곳에 올릴 수 있어요. 사진을 고르면 그 사진이 화면에 나오고, 고르지 않으면 까만 화면이에요.</p>
<h2>아이폰 벨소리로 쓸 수 있나요?</h2><p>M4R을 고르고 '음질·자르기'에서 쓸 부분만 자르세요. 만든 파일은 컴퓨터에서 아이폰으로 옮겨야 해요.</p>
<h2>멜론 같은 앱에서 받은 노래도 되나요?</h2><p>잠긴(DRM) 파일은 바꿀 수 없어요. 잠기지 않은 파일만 돼요.</p>
${FFMPEG}` }));
page('video-converter.html', 'MOV MP4 변환 무료 - avi·wmv·mkv 동영상 변환기, GIF', 'MOV를 MP4로, AVI와 WMV도 MP4로 무료로 바꿔요. 영상을 GIF로, GIF를 MP4로도 만들어요. 워터마크와 가입이 없고 영상을 서버에 올리지 않아요.', ...converter({ now: 'video', start: 'film', art: 'clip', what: '동영상을', accept: 'video/*,image/gif,.mp4,.mov,.m4v,.avi,.wmv,.asf,.mkv,.webm,.ts,.mts,.m2ts,.flv,.mpg,.mpeg,.3gp,.vob,.gif',
  from: [['', [...FILMS, 'gif']]], to: [['동영상', FILMS], ['움직이는 그림', ['gif', 'webp']], ['소리만', ['mp3', 'wav', 'm4a']]],
  pairs: [['mov', 'mp4'], ['avi', 'mp4'], ['mp4', 'gif'], ['wmv', 'mp4'], ['mkv', 'mp4'], ['webm', 'mp4'], ['ts', 'mp4'], ['gif', 'mp4'], ['mp4', 'mp3']],
  set: only('gif webp', select('wide', '가로 크기', '<option value="320">320</option><option value="480" selected>480</option><option value="720">720</option>')), more: '화질·자르기', opts: only(FILMS.join(' '), select('q', '화질', '<option value="0">작게</option><option value="1" selected>보통</option><option value="2">좋게</option>')) + only('gif webp', select('fps', '부드럽기', '<option value="8">낮게</option><option value="12" selected>보통</option><option value="20">높게</option>')),
  faq: `${FILE_SAFE}
<h2>MOV를 MP4로 바꾸면 화질이 떨어지나요?</h2><p>영상이 H.264로 찍혔으면 다시 만들지 않고 그대로 옮겨요. 화질이 같고 몇 초면 끝나요. 아이폰의 고효율(HEVC) 영상은 어디서나 열리게 다시 만들어서 조금 달라질 수 있어요.</p>
<h2>얼마나 걸리나요?</h2><p>MOV, MP4, MKV, WebM은 빨라요. AVI, WMV, MPG는 이 기기에서 하나하나 다시 만들어서 영상 길이만큼 걸리거나 더 걸릴 수 있어요. 바꾸는 동안 남은 시간이 보여요.</p>
<h2>GIF는 얼마나 길게 만들 수 있나요?</h2><p>60초까지예요. '화질·자르기'에 시작과 끝을 1:30처럼 적으면 그 부분만 만들어요. GIF는 용량이 커서 5초 안팎이 좋아요.</p>
<h2>용량 제한이 있나요?</h2><p>AVI, WMV, FLV, MPG, TS, GIF로 바꾸거나 그런 파일을 넣을 때는 결과가 1GB를 넘으면 기기에 따라 안 될 수 있어요. 짧게 잘라서 해 보세요. 용량을 줄이려면 <a href="/video-compress">동영상 용량 줄이기</a>를 쓰세요.</p>
<h2>유튜브 영상도 바꿀 수 있나요?</h2><p>아니요. 내 기기에 있는 파일만 바꿔요.</p>
${FFMPEG}` }));
page('image-converter.html', 'HEIC·WEBP JPG 변환 무료 - png·tiff·psd 이미지 변환기', '아이폰 HEIC 사진과 WEBP, PNG를 JPG로 무료로 바꿔요. psd, tiff, svg, avif도 되고 ico 아이콘과 PDF로도 저장해요. 100장까지 한 번에 바꾸고, 사진을 서버에 올리지 않아요.', ...converter({ now: 'image', start: 'photo', photo: true, art: 'pictures', what: '사진을', accept: 'image/*,.jpg,.jpeg,.jfif,.png,.webp,.heic,.heif,.avif,.gif,.bmp,.tif,.tiff,.svg,.ico,.psd,.tga,.jp2',
  from: [['', ['heic', 'webp', 'png', 'jpg', 'avif', 'gif', 'bmp', 'tiff', 'psd', 'svg', 'ico', 'tga', 'jp2']]], to: [['', ['jpg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'ico', 'pdf']]],
  pairs: [['heic', 'jpg'], ['webp', 'jpg'], ['png', 'jpg'], ['jpg', 'png'], ['avif', 'jpg'], ['png', 'ico'], ['svg', 'png'], ['tiff', 'jpg'], ['psd', 'jpg'], ['jpg', 'webp']], more: '화질', opts: only('jpg webp pdf', select('q', '화질', '<option value="0.8">보통</option><option value="0.92" selected>좋게</option><option value="1">가장 좋게</option>')) + only('png gif bmp tiff ico', '<p class="hint">이 형식은 화질을 고를 것이 없어요.</p>'),
  faq: `<h2>사진이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요.</p>
<h2>투명한 배경은 어떻게 되나요?</h2><p>PNG, WebP, GIF, TIFF, ICO는 투명한 곳이 그대로 남아요. JPG, BMP, PDF는 투명을 담지 못해서 흰색이 돼요.</p>
<h2>움직이는 GIF도 되나요?</h2><p>여기서는 첫 장면만 저장해요. 움직임까지 바꾸려면 <a href="/video-converter#gif-mp4">동영상 파일 변환기</a>에서 MP4로 바꾸세요.</p>
<h2>찍은 날짜와 위치 정보도 남나요?</h2><p>아니요. 사진을 새로 그려서 저장하기 때문에 빠져요. 남에게 보낼 때는 이쪽이 안전하고, 보관할 사진은 원본을 지우지 마세요.</p>
<h2>JPG를 SVG로 바꿀 수 있나요?</h2><p>아니요. SVG는 선으로 그린 그림이라 사진을 그대로 옮길 수 없어요. 반대로 SVG를 PNG나 JPG로 바꾸는 것은 돼요.</p>
<h2>여러 장을 PDF 한 파일로 묶을 수 있나요?</h2><p>여기서는 한 장씩 PDF가 돼요. 한 파일로 묶으려면 <a href="/pdf-merge">PDF 합치기</a>를 쓰세요. 용량을 맞추려면 <a href="/photo-resize">사진 용량 줄이기</a>가 좋아요.</p>
${FFMPEG}` }));
const WAYS = { hwp: { pdf: '/hwp-to-pdf', hwpx: '/hwpx-to-hwp', jpg: '/pdf-to-jpg' }, hwpx: { hwp: '/hwpx-to-hwp', pdf: '/hwp-to-pdf', jpg: '/pdf-to-jpg' }, pdf: { docx: '/pdf-to-word', jpg: '/pdf-to-jpg', png: '/pdf-to-jpg' }, jpg: { pdf: '/pdf-merge' }, png: { pdf: '/pdf-merge' }, heic: { pdf: '/pdf-merge' } };
page('document-converter.html', '문서 변환 무료 - 한글 HWP·PDF·워드·JPG 파일 변환기', '한글파일을 PDF로, HWPX를 HWP로, PDF를 워드나 JPG로 무료로 바꿔요. 형식을 고르고 파일을 넣으면 맞는 도구가 바로 열려요. 가입이 없고 파일을 서버에 올리지 않아요.', `<form class="calc is-wide"><div class="panel stack">${convTop('document', [['', Object.keys(WAYS)]], [['', Object.keys(WAYS.hwp)]], [['hwp', 'pdf'], ['hwpx', 'hwp'], ['pdf', 'docx'], ['pdf', 'jpg'], ['jpg', 'pdf'], ['hwp', 'jpg']])}${dropzone('문서를', DOCS, true, 'folder')}<div id="errs"></div><p id="status" role="status"></p></div></form>
<div class="prose">${fold(`<h2>파일이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 바꿔요.</p>
<h2>어떤 문서를 바꿀 수 있나요?</h2><p><a href="/hwp-to-pdf">한글파일을 PDF로</a>, <a href="/hwpx-to-hwp">HWPX와 HWP를 서로</a>, <a href="/pdf-to-word">PDF를 워드로</a>, <a href="/pdf-to-jpg">PDF와 한글파일을 JPG로</a>, <a href="/pdf-merge">사진을 PDF로</a> 바꿔요.</p>
<h2>워드·엑셀·파워포인트를 PDF로 바꿀 수 있나요?</h2><p>아직 안 돼요. 그 프로그램에서 '다른 이름으로 저장'을 누르고 PDF를 고르면 모양이 그대로 남아요.</p>`)}</div>`, `const run=()=>{};Convert.paper(${JSON.stringify(WAYS)});`, '<script src="/papers.js"></script><script src="/media.js"></script><script src="/convert.js"></script>');

page('photo-resize.html', '사진 용량 줄이기 - 증명사진 50KB·100KB·200KB 맞추기', '이미지 용량을 원하는 KB보다 작게 무료로 줄여요. 증명사진 크기로 자르고 픽셀도 맞춰요. 아이폰 HEIC 사진도 JPG로 바꿔요.', `<form class="calc"><div class="panel stack">${dropzone('사진을', '.jpg,.jpeg,.png,.webp,.heic,.heif,image/*', false, 'photo')}<div id="stage" hidden><canvas id="view" class="crop" role="img" aria-label="자른 사진 미리보기"></canvas><p class="crop-info" id="before"></p>${field('zoom', '확대', '<input id="zoom" type="range" min="1" max="4" step="0.02" value="1">')}</div></div>
<section class="panel result stack" aria-label="사진 만들기">${number('kb', '용량 제한 (KB)', 'inputmode="numeric" min="5" max="20000" value="200"', [[50, '50KB'], [100, '100KB'], [200, '200KB'], [500, '500KB']])}
${select('ratio', '사진 비율', '<option value="free">원본 그대로</option><option value="id">증명·여권 (3.5 × 4.5)</option><option value="half">반명함 (3 × 4)</option><option value="square">정사각형</option>')}<p id="status" role="status"></p>${done('완성된 사진')}${opts('가로 픽셀 정하기', number('px', '가로 픽셀', 'inputmode="numeric" min="50" max="6000" placeholder="비워 두면 자동"'))}</section></form>
<div class="prose">${fold(`<h2>원서접수 사진은 몇 KB로 해야 하나요?</h2><p>시험마다 달라요. 접수 화면에 적힌 용량을 위에 그대로 넣으면 그보다 작게 만들어요.</p>
<h2>얼굴 위치를 옮길 수 있나요?</h2><p>네. 비율을 고른 뒤 확대하고, 사진을 끌어서 맞추세요.</p>
<h2>사진이 서버에 올라가나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 처리해요.</p>
<h2>아이폰 사진도 JPG로 바뀌나요?</h2><p>네. HEIC, PNG, WebP 사진을 넣어도 JPG로 저장돼요.</p>`)}</div>`, `const run=()=>{};Papers.photo();`, '<script src="/papers.js"></script>');

// 2027 연봉 실수령액. 표는 salary.js로 계산해서 넣는다(가족 1명, 비과세 월 20만 원)
{ const S = require('./site/salary.js'), n = v => v.toLocaleString('ko-KR'), man = v => v >= 1e8 ? `${v / 1e8 | 0}억${v % 1e8 ? ' ' + n(v % 1e8 / 1e4) + '만' : ''}` : n(v / 1e4) + '만';
  const list = []; for (let y = 24e6; y <= 2e8; y += y < 6e7 ? 1e6 : y < 1e8 ? 2e6 : 1e7) list.push(y);
  const tr = y => { const o = { month: S.monthly(y), free: 200000 }, a = S.pay({ ...o, year: 2027 }), b = S.pay({ ...o, year: 2026 }), d = a.net - b.net; return `<tr${y % 5e6 && y !== 24e6 || y > 1e8 && y % 5e7 ? '' : ' class="is-main"'}><td><button type="button" data-pay="${y}">${man(y)}</button></td><td>${n(a.month)}</td><td>${n(a.total)}</td><td><strong>${n(a.net)}</strong></td><td>${d > 0 ? '+' : d < 0 ? '−' : ''}${n(Math.abs(d))}</td></tr>`; };
  const people = Array.from({ length: 11 }, (_, i) => `<option value="${i + 1}">${i ? `${i + 1}명` : '1명 (나만)'}</option>`).join(''), kids = Array.from({ length: 11 }, (_, i) => `<option value="${i}">${i ? i + '명' : '없음'}</option>`).join('');
  page('salary.html', '2027 연봉 실수령액 계산기·실수령액 표 - 4대보험, 세금 뗀 월급', '연봉이나 월급을 넣으면 2027년 4대보험과 세금을 뗀 월 실수령액이 바로 나와요. 연봉 2,400만 원부터 2억 원까지 실수령액 표와 2026년보다 줄어든 금액도 볼 수 있어요.', `<form class="calc"><div class="panel stack">${select('by', '무엇으로 계산할까요?', '<option value="year">연봉</option><option value="month">월급</option>')}
<div data-by="year">${number('year', '연봉 (원)', 'inputmode="numeric" min="1000000" max="10000000000" value="40000000"', [[30000000, '3,000만'], [40000000, '4,000만'], [50000000, '5,000만'], [60000000, '6,000만']])}</div>
<div data-by="month" hidden>${number('month', '세전 월급 (원)', 'inputmode="numeric" min="100000" max="1000000000" value="3000000"', [[2236300, '최저임금'], [2500000, '250만'], [3000000, '300만'], [4000000, '400만']])}</div>
<details class="faq"><summary>비과세·부양가족 바꾸기${icon('down', 'small')}</summary><div class="stack">${number('free', '비과세 금액, 한 달 (원)', 'inputmode="numeric" min="0" max="100000000" value="200000"', [[0, '없음'], [200000, '식대 20만']])}
<div class="two">${select('family', '부양가족 (나 포함)', people)}${select('kids', '그중 8~20세 자녀', kids)}</div>${select('retire', '퇴직금', '<option value="">따로 받아요</option><option value="1">연봉에 들어 있어요</option>')}${select('share', '소득세 떼는 비율', '<option value="80">80%</option><option value="100" selected>100%</option><option value="120">120%</option>')}${select('job', '고용보험', '<option value="9">지금 0.9%</option><option value="10">인상안 1.0%</option>')}</div></details>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result is-sticky" id="r" aria-live="polite" aria-label="계산 결과"></section></form>
<div class="prose is-table is-pay"><h2>2027년 연봉 실수령액 표</h2><p class="hint">혼자, 식대 20만 원 기준이에요. 연봉을 누르면 자세히 나와요.</p><table class="is-long"><thead><tr><th scope="col">연봉</th><th scope="col">세전 월급</th><th scope="col">떼는 돈</th><th scope="col">월 실수령액</th><th scope="col">2026년보다</th></tr></thead><tbody>${list.map(tr).join('')}</tbody></table><button type="button" class="ds-button ds-button--medium ds-button--secondary long-more" data-long>${list.length}줄 모두 보기</button></div>
<div class="prose">${fold(`<h2>연봉은 그대로인데 왜 실수령액이 줄었나요?</h2><p>2027년 1월부터 국민연금을 월급의 4.75%에서 5%로, 장기요양보험을 건강보험료의 13.14%에서 13.90%로 더 떼요. 세전 월급 300만 원에 식대 20만 원이면 한 달에 ${n(S.pay({ month: 3e6, free: 2e5, year: 2026 }).net - S.pay({ month: 3e6, free: 2e5 }).net)}원 줄어요.</p>
<h2>2027년 4대보험은 몇 %를 떼나요?</h2><p>국민연금 5%, 건강보험 3.595%, 장기요양보험은 건강보험료의 13.90%, 고용보험 0.9%예요. 같은 금액을 회사도 내요. 국민연금은 월급 659만 원까지만 계산해서 한 달 329,500원이 가장 많아요(2027년 6월까지).</p>
<h2>고용보험은 0.9%인가요, 1.0%인가요?</h2><p>2026년 12월 26일에 확인한 기준은 0.9%예요. 2027년부터 1.0%로 올리는 시행령 개정안이 입법예고됐지만, 확정됐다는 발표는 아직 찾지 못했어요. '더 고르기'에서 바꿔 비교할 수 있어요.</p>
<h2>2027년 최저임금 실수령액은 얼마인가요?</h2><p>시급 10,700원, 주 40시간이면 세전 월급은 2,236,300원이에요. 혼자이고 비과세가 없으면 실수령액은 약 ${n(S.pay({ month: 2236300 }).net)}원이에요.</p>
<h2>비과세 금액에는 무엇을 넣나요?</h2><p>월급 안에 들어 있는 비과세 금액이에요. 식대는 한 달 20만 원까지예요. 급여명세서의 비과세 칸을 보고 넣으세요.</p>
<h2>부양가족은 누구를 세나요?</h2><p>나와, 연 소득 100만 원 이하인 배우자와 가족이에요. 자녀는 '부양가족'에 넣고, 8~20세라면 '그중 8~20세 자녀'에도 넣으세요.</p>
<h2>실제 월급과 왜 다른가요?</h2><p>국민연금과 건강보험은 회사가 신고한 지난 소득으로 떼는 때가 많고, 4월에는 건강보험료 정산이 있어요. 상여금, 노조비, 회사 대출 같은 공제는 계산하지 않았어요. 소득세는 연말정산에서 다시 맞춰요. 돌려받을 돈은 <a href="/year-end-tax">연말정산 계산기</a>에서 볼 수 있어요.</p>
<p class="note">소득세는 소득세법 시행령 별표 2 근로소득 간이세액표(2026년 2월 27일 개정) 금액이고, 지방소득세는 소득세의 10%예요. 10원 미만은 버려요. 새 간이세액표가 나오면 1월 뒤 금액이 달라질 수 있어요.</p>`)}</div>`, `
const DOWN=${JSON.stringify(icon('down', 'small'))};
$('kids').addEventListener('input',()=>{$('family').value=Math.min(11,Math.max($('family').value,Number($('kids').value)+1))});$('family').addEventListener('input',()=>{$('kids').value=Math.min($('kids').value,$('family').value-1)});
document.querySelectorAll('[data-pay]').forEach(b=>b.addEventListener('click',()=>{$('by').value='year';$('year').value=b.dataset.pay;tidy();run();document.querySelector('.calc').scrollIntoView({behavior:'smooth'})}));
function run(){$('peek').textContent='';const by=$('by').value;document.querySelectorAll('[data-by]').forEach(e=>{e.hidden=e.dataset.by!==by});
const v=num(by),free=num('free');if(v===null)return bad(by==='year'?'연봉을 100만 원 이상으로 넣어 주세요.':'월급을 10만 원 이상으로 넣어 주세요.');if(free===null)return bad('비과세 금액을 0원 이상으로 넣어 주세요.');
const family=Number($('family').value),kids=Number($('kids').value);
const o={month:by==='year'?Salary.monthly(v,$('retire').value):v,free,family,kids,share:Number($('share').value),job:Number($('job').value)},a=Salary.pay(o),b=Salary.pay({...o,year:2026,job:9}),d=b.net-a.net;
document.querySelectorAll('[data-pay]').forEach(e=>e.closest('tr').classList.toggle('is-on',by==='year'&&Number(e.dataset.pay)===v));
const open=$('r').querySelector('details')?.open;$('peek').innerHTML='월 실수령액 <strong>'+won(a.net)+'</strong>';$('r').innerHTML=main('2027년 월 실수령액',won(a.net))+(d?'<p class="diff">2026년보다 한 달에 <strong>'+won(Math.abs(d))+(d>0?' 적어요':' 많아요')+'</strong></p>':'')+rows(row('세전 월급',won(a.month))+row('떼는 돈',won(a.total))+row('1년 실수령액',won(a.net*12)))+'<details class="faq"'+(open?' open':'')+'><summary>떼는 돈 자세히'+DOWN+'</summary>'+rows(row('국민연금 5%',won(a.pension))+row('건강보험 3.595%',won(a.health))+row('장기요양보험',won(a.care))+row('고용보험 '+(o.job/10).toFixed(1)+'%',won(a.job))+row('소득세',won(a.income))+row('지방소득세',won(a.local)))+'</details>'+(free>=o.month?warn('비과세 금액이 월급보다 많아요. 금액을 확인하세요.'):'')}`, '<script src="/salary.js"></script>');
}
// 2026년 귀속 연말정산. 계산은 settle.js, 표도 그 파일로 만든다. 해마다 할 일은 README
{ const T = require('./site/settle.js'), n = v => v.toLocaleString('ko-KR'), man = v => v >= 1e8 ? `${v / 1e8 | 0}억${v % 1e8 ? ' ' + n(v % 1e8 / 1e4) + '만' : ''}` : n(v / 1e4) + '만';
  const money = (id, label, chips, after) => number(id, `${label} (원)`, 'inputmode="numeric" min="0" max="10000000000" placeholder="0"', chips, after);
  const group = (id, title, body, open) => `<details class="fold" id="g-${id}"${open ? ' open' : ''}><summary><span>${title}</span><em class="cut" id="cut-${id}"></em>${icon('down', 'small')}</summary><div class="stack">${body}</div></details>`;
  const say = id => `<p class="hint" id="say-${id}"></p>`;
  const wages = [3e7, 4e7, 5e7, 55e6, 6e7, 7e7, 8e7, 9e7, 1e8];
  const line = w => `<tr><td>${man(w)}</td><td>${man(w / 4)}</td><td>${man(w * 3 / 100)}</td><td>${T.rentCredit(w, 1e7) ? n(T.rentCredit(w, 1e7) * 1.1 / 1e4) + '만' : '없음'}</td><td>${n(T.pensionCredit(w, 6e6, 3e6) * 1.1 / 1e4)}만</td></tr>`;
  page('year-end-tax.html', '연말정산 계산기 2026년 귀속 - 환급금 미리 계산, 엑셀 저장', '총급여와 카드, 월세, 의료비, 연금저축을 넣으면 2027년 초에 돌려받을 연말정산 환급금이 바로 나와요. 수식이 든 엑셀 파일로도 저장돼요. 2026년 귀속 기준이고, 회원가입 없이 무료예요.', `<form class="calc"><div class="panel stack">${number('wage', '2026년 총급여 (원)', 'inputmode="numeric" min="1000000" max="10000000000" value="40000000"', [[3e7, '3,000만'], [4e7, '4,000만'], [5e7, '5,000만'], [6e7, '6,000만']], '<p class="hint">연봉에서 식대 같은 비과세를 뺀 금액이에요.</p>')}
<div class="folds">${group('card', '카드·현금영수증', money('credit', '신용카드') + money('debit', '체크카드·현금영수증') + `<div class="two">${money('market', '전통시장')}${money('transit', '대중교통')}</div>` + money('culture', '책·공연·헬스장·수영장') + say('card'))}
${group('kin', '가족', `<p class="hint">한 해 소득이 100만 원 이하인 가족만 넣으세요. 월급만 받는다면 총급여 500만 원까지예요.</p>${check('spouse', '배우자')}<div>${count('older', '자녀 (2006~2016년생)')}${count('younger', '자녀 (2017년 이후생)')}${count('sixty', '부모님 (1957~1966년생)', 4)}${count('seventy', '부모님 (1956년 이전생)', 4)}${count('disabled', '장애인 (나 포함)')}</div>${select('born', '2026년에 태어났거나 입양한 자녀', '<option value="0">없음</option><option value="300000">첫째</option><option value="500000">둘째</option><option value="700000">셋째 이상</option>')}${check('wed', '2026년에 혼인신고를 했어요')}${select('lone', '한부모·부녀자 공제', '<option value="">해당 없음</option><option value="parent">한부모</option><option value="woman">부녀자</option>')}`)}
${group('old', '연금저축·IRP', money('annuity', '연금저축') + money('irp', 'IRP (퇴직연금에 내가 더 넣은 돈)') + say('old'))}
${group('home', '월세·청약·주택대출', money('rent', '1년 월세') + money('saving', '주택청약 넣은 돈') + money('lease', '전세대출 원금과 이자') + money('mortgage', '주택담보대출 이자') + `<div id="kind" hidden>${select('limit', '주택담보대출 종류', '<option value="20000000">15년 이상, 고정금리이고 나눠 갚기</option><option value="18000000">15년 이상, 고정금리이거나 나눠 갚기</option><option value="8000000">15년 이상, 그 밖</option><option value="6000000">10년 이상, 고정금리이거나 나눠 갚기</option>')}</div>` + say('home'))}
${group('care', '의료비', money('own', '나·6세 이하·65세 이상·장애인') + money('family', '그 밖의 가족') + money('baby', '난임 시술') + say('care'))}
${group('study', '교육비', money('me', '내 교육비') + `<ul class="kids" id="kids"></ul><div class="two"><button type="button" class="ds-button ds-button--large ds-button--secondary" data-kid="school">${icon('plus', 'small')}유치원·초중고</button><button type="button" class="ds-button ds-button--large ds-button--secondary" data-kid="college">${icon('plus', 'small')}대학생</button></div>` + say('study'))}
${group('give', '보험료·기부금', money('insurance', '보장성 보험료 (실손·암·자동차)') + money('hometown', '고향사랑 기부금') + money('church', '종교단체 기부금') + money('other', '그 밖의 기부금'))}
${group('small', '중소기업 취업자 감면', select('cutrate', '감면받고 있나요?', '<option value="0">아니요</option><option value="90">청년 90%</option><option value="70">그 밖 70%</option>'))}
${group('paid', '이미 낸 세금과 4대보험', money('tax', '1년 동안 뗀 소득세') + `<div class="two">${money('pension', '국민연금')}${money('health', '건강·고용보험')}</div><p class="hint">비워 두면 총급여로 어림해요. 급여명세서의 1년 합계를 넣으면 더 정확해요.</p>`)}</div>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result is-sticky" aria-label="계산 결과"><div id="r" aria-live="polite"></div><div id="more"><button type="button" class="ds-button ds-button--large ds-button--primary keep" id="excel">${icon('save')}엑셀 파일로 저장</button><p class="hint" id="made" role="status"></p><div class="tips" id="tips"></div><details class="faq"><summary>계산 과정${icon('down', 'small')}</summary><div id="flow"></div></details></div></section></form>
<div class="prose is-table is-num"><h2>총급여별 공제 기준</h2><table><thead><tr><th scope="col">총급여</th><th scope="col">카드</th><th scope="col">의료비</th><th scope="col">월세</th><th scope="col">연금</th></tr></thead><tbody>${wages.map(line).join('')}</tbody></table><p class="hint">카드와 의료비는 이 금액을 넘게 쓴 만큼 공제돼요. 월세와 연금은 월세 1,000만 원, 연금저축·IRP 900만 원을 냈을 때 가장 많이 줄어드는 세금이에요(지방소득세 포함).</p></div>
<div class="prose">${fold(`<h2>2026년 귀속 연말정산은 무엇이 바뀌었나요?</h2><ul><li>카드 공제 한도가 자녀 수에 따라 늘었어요. 총급여 7,000만 원 이하면 자녀 1명 350만 원, 2명부터 400만 원이에요.</li><li>9세 미만이거나 초등학교 2학년 이하인 자녀의 예체능 학원비도 교육비 공제를 받아요.</li><li>대학생 자녀는 소득이 있어도 교육비 공제를 받아요.</li><li>고향사랑 기부금은 10만 원을 넘어 20만 원까지 40%를 공제해요.</li><li>6세 이하 자녀 보육수당은 자녀 1명마다 월 20만 원까지 비과세예요.</li><li>월세 공제는 따로 사는 맞벌이 부부가 각각 받을 수 있어요.</li></ul>
<h2>환급금은 언제 받나요?</h2><p>회사가 2월분 월급을 줄 때 정산해요. 돌려받을 돈은 월급에 더해 주고, 더 낼 돈은 월급에서 떼요. 홈택스 간소화 서비스는 2027년 1월 15일에 열려요.</p>
<h2>총급여는 어디에서 보나요?</h2><p>회사가 주는 근로소득 원천징수영수증의 '총급여'예요. 아직 없으면 연봉과 상여금을 더한 뒤 식대(한 달 20만 원까지) 같은 비과세 금액을 빼세요.</p>
<h2>카드로 썼는데 공제되지 않는 돈은 무엇인가요?</h2><p>보험료, 세금, 전기·수도·가스·전화·인터넷 요금, 아파트 관리비, 통행료, 상품권, 새 차, 학교 등록금, 면세점에서 쓴 돈은 빼고 넣으세요.</p>
<h2>맞벌이 부부는 자녀를 둘 다 넣어도 되나요?</h2><p>안 돼요. 자녀 한 명은 부모 한 사람만 공제받아요. 한 사람씩 따로 계산해서 두 사람의 결과를 더해 보세요.</p>
<h2>홈택스 모의계산과 같나요?</h2><p>같은 숫자를 넣은 여덟 가지 경우를 2026년 귀속 홈택스 모의계산과 견줘서 결정세액이 모두 같은 것을 확인했어요. 실제 결과는 회사가 뗀 세금과 제출한 자료에 따라 달라져요.</p>
<h2>엑셀 파일로 받을 수 있나요?</h2><p>네. '엑셀 파일로 저장'을 누르면 지금 넣은 숫자가 든 파일이 나와요. 수식이 들어 있어서 엑셀에서 노란 칸의 숫자를 바꾸면 환급금이 다시 계산돼요. 계산 과정, 공제 한도, 간이세액표도 함께 들어 있어요.</p>
<h2>넣은 금액이 저장되나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 계산하고, 창을 닫으면 사라져요. 엑셀 파일도 이 기기에서 만들어요.</p>
<p class="note">소득세법(2026년 4월 21일 시행)과 조세특례제한법(2026년 9월 18일 시행), 국세청 2026년 12월 16일 안내를 2026년 12월 26일에 확인했어요. 벤처투자, 노란우산, 정치자금, 외국인 특례처럼 여기 없는 공제는 계산하지 않아요.</p>`)}</div>`, `
const v=id=>num(id)||0,man=n=>'약 '+Math.round(n/1e4).toLocaleString('ko-KR')+'만 원';
$('born').addEventListener('input',()=>{if($('born').value!=='0'&&$('younger').value==='0')step('younger',1)});
let now,last=0;document.querySelectorAll('[data-kid]').forEach(b=>b.addEventListener('click',()=>{const li=document.createElement('li'),id='kid'+(++last),name=b.textContent;li.dataset.kind=b.dataset.kid;
li.innerHTML='<label class="ds-field-label" for="'+id+'">'+name+'</label><span class="unit"><input class="ds-input ds-input--large" id="'+id+'" type="text" inputmode="numeric" autocomplete="off" placeholder="0" data-money data-min="0" data-max="10000000000"><span>원</span></span><button type="button" class="ds-button ds-button--ghost" aria-label="'+name+' 칸 지우기">${icon('close', 'small')}</button>';
li.querySelector('button').addEventListener('click',()=>{li.remove();run()});$('kids').append(li);$(id).focus();run()}));
const PARTS={card:['credit','debit','culture','market','transit'],kin:['spouse','older','younger','sixty','seventy','disabled','lone','born','wed'],old:['annuity','irp'],home:['rent','saving','lease','mortgage'],care:['own','family','baby'],study:['me','school'],give:['insurance','hometown','church','other'],small:['small']};
const LATE=Date.now()>=Date.parse('2027-01-01T00:00:00+09:00');
function run(){const wage=num('wage');$('more').hidden=wage===null;$('peek').textContent='';if(wage===null)return bad('총급여를 100만 원 이상으로 넣어 주세요.');
const o={wage,spouse:$('spouse').checked?1:0,lone:$('lone').value,wed:$('wed').checked?1:0,small:Number($('cutrate').value),paid:num('tax'),pension:num('pension'),health:num('health'),school:[...$('kids').children].map(e=>({kind:e.dataset.kind,amount:v(e.querySelector('input').id)}))};
['credit','debit','culture','market','transit','rent','saving','lease','mortgage','annuity','irp','insurance','own','family','baby','me','church','other','hometown'].forEach(k=>o[k]=v(k));['older','younger','sixty','seventy','disabled','born','limit'].forEach(k=>o[k]=Number($(k).value));
now=o;$('made').textContent='';const a=Settle.settle(o),u=a.used,rich=wage>7e7;let any=false;
for(const k in PARTS){const cut=Settle.saved(o,PARTS[k]),on=PARTS[k].some(p=>p==='school'?o.school.some(s=>s.amount):o[p]);any=any||on;$('cut-'+k).textContent=on?(cut>0?'−':'')+won(cut):'';$('cut-'+k).classList.toggle('is-none',!cut)}
$('say-card').textContent=(u.all<=u.least?(u.all?won(u.least-u.all)+' 더 쓰면 그때부터 공제돼요. (총급여의 25%)':won(u.least)+'을 넘게 쓴 금액부터 공제돼요. (총급여의 25%)'):'소득에서 '+won(u.amount)+'을 빼요.'+(u.raw>=u.cap+u.extra&&u.raw>u.cap?' 한도를 다 채웠어요.':''))+(rich&&o.culture?' 총급여가 7,000만 원을 넘으면 문화비는 신용카드로 계산해요.':'');
const back5=wage<=55e6;$('say-old').textContent='연금저축 600만 원, IRP와 합쳐 900만 원까지 '+(back5?'16.5%':'13.2%')+'만큼 세금이 줄어요. 연금으로 받지 않고 중간에 찾으면 16.5%를 떼요.';
$('say-home').textContent=o.rent&&wage>8e7?'월세 공제는 총급여 8,000만 원까지 받을 수 있어요.':o.saving&&rich?'청약 공제는 총급여 7,000만 원까지 받을 수 있어요.':'집이 없는 세대만 월세·청약·전세대출 공제를 받아요.';$('kind').hidden=!o.mortgage;
$('say-care').textContent=won(Math.floor(wage*3/100))+'을 넘은 금액부터 공제돼요. (총급여의 3%) 실손보험으로 받은 돈은 빼고 넣으세요.';
$('say-study').textContent='자녀 1명마다 유치원·초중고 300만 원, 대학교 900만 원까지예요.';
$('tax').placeholder=o.paid===null?won(a.paid).slice(0,-1):'0';$('pension').placeholder=o.pension===null?won(a.pension).slice(0,-1):'0';$('health').placeholder=o.health===null?won(a.health).slice(0,-1):'0';
const get=a.back>=0,label=get?'돌려받을 돈':'더 낼 돈',sum=won(Math.abs(a.back));$('peek').innerHTML=label+' <strong>'+sum+'</strong>';
$('r').innerHTML=main(label,sum)+(any?'':'<p class="diff">카드, 가족, 월세를 넣으면 달라져요.</p>')+rows(row('이미 낸 세금'+(o.paid===null?' (어림)':''),won(a.paid+Math.floor(a.paid/100)*10))+row('내가 낼 세금',won(a.due+a.local)));
const after=p=>{const b=Settle.settle({...o,...p});return a.due+a.local-b.due-b.local},room=Math.max(0,9e6-Math.min(o.annuity,6e6)-o.irp),tips=[];
if(room){const p={irp:o.irp+room},g=after(p);if(g>=1e4)tips.push(['IRP에 '+(room/1e4).toLocaleString('ko-KR')+'만 원 더 넣기',g,'irp',p.irp])}
if(o.hometown<1e5){const g=after({hometown:1e5});if(g>=1e4)tips.push(['고향사랑 기부 10만 원 하기',g,'hometown',1e5])}
$('tips').innerHTML=tips.length?'<h2>'+(LATE?'다음 연말정산에서 세금을 줄이려면':'12월 31일까지 하면 세금이 줄어요')+'</h2>'+tips.map(t=>'<button type="button" data-tip="'+t[2]+'" data-v="'+t[3]+'"><span>'+t[0]+'</span><strong>'+man(t[1])+'</strong></button>').join(''):a.due?'':'<p>낼 세금이 0원이라 더 줄일 세금이 없어요.</p>';
const c=a.credits,m=(k,n)=>n?row(k,'−'+won(n)):'';
$('flow').innerHTML=rows(row('총급여',won(a.wage))+m('근로소득공제',a.minus)+m('가족 공제 ('+a.heads+'명)',a.people)+m('국민연금',a.pension)+m('건강·고용보험',a.full?a.health:0)+m('주택 공제',a.house)+m('카드 공제',a.card)+(a.over?row('공제 한도를 넘은 금액','+'+won(a.over)):'')+row('세금을 매기는 금액',won(a.base))+row('산출세액',won(a.tax))+m('중소기업 감면',a.cutJob)+m('근로소득 세액공제',c.earned)+m('자녀',c.kids)+m('출산·입양',c.born)+m('혼인',c.wed)+m('연금저축·IRP',c.pension)+m('고향사랑 기부금',c.hometown)+m('보험료',c.insurance)+m('의료비',c.medical)+m('교육비',c.teach)+m('기부금',c.gift)+m('월세',c.rent)+m('표준세액공제',c.basic)+row('결정세액',won(a.due))+row('지방소득세',won(a.local)))}
$('tips').addEventListener('click',e=>{const b=e.target.closest('[data-tip]');if(!b)return;$(b.dataset.tip).value=b.dataset.v;$(b.dataset.tip==='irp'?'g-old':'g-give').open=true;tidy();run()});addEventListener('pageshow',e=>{if(e.persisted)run()});
const got={},load=src=>got[src]||=new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{delete got[src];e.remove();no(Error(src))};document.head.append(e)});
$('excel').addEventListener('click',async()=>{const b=$('excel'),say=t=>{$('made').textContent=t},name='2026년 귀속 연말정산.xlsx';b.disabled=true;say('엑셀 파일 만드는 중');
try{for(const f of ['/papers.js','/xlsx.js','/settle-xlsx.js'])await load(f);Papers.inside.save(new Blob(Papers.zip(SettleBook.files(now)),{type:Book.TYPE}),name);say("'"+name+"' 파일을 저장했어요. 노란 칸의 숫자를 바꾸면 다시 계산돼요.")}catch(e){console.error(e);say('만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')}b.disabled=false});`, '<script src="/salary.js"></script><script src="/settle.js"></script>');
}
{ const L = require('./site/leave.js'), d = (y, m, x) => L.day(y, m, x), when = (id, label, attrs = '', chips = [], after = '') => field(id, label, `<input class="ds-input ds-input--large" id="${id}" type="date" min="1970-01-01" max="2099-12-31" ${attrs}>`, (chips.length ? `<div class="chips">${chips.map(c => `<button type="button" class="ds-button ds-button--small ds-button--secondary" data-for="${id}" data-value="${c[0]}">${c[1]}</button>`).join('')}</div>` : '') + after);
  const from = Array.from({ length: 12 }, (_, i) => [i + 1, i ? 1 : 2]).map(([m, x]) => { const h = d(2026, m, x), on = d(2027, 1, 1); return `<tr><td>${m}월 ${x}일</td><td>${L.now(h, on).total}일</td><td>${L.now(h, on, { by: 'year' }).small}일</td><td>${L.fiscal(h, 1)}일</td></tr>`; }).join('');
  page('annual-leave.html', '연차 계산기 2027 - 입사일·회계연도 기준, 엑셀 관리대장', '입사일을 넣으면 쓸 수 있는 연차와 다음 연차가 생기는 날이 바로 나와요. 직원 명단을 붙여 넣으면 여러 명을 한 번에 계산하고, 수식이 든 연차 관리대장 엑셀로 저장해요. 입사일 기준과 회계연도 기준, 퇴사할 때 정산까지 무료예요.', `<form class="calc"><div class="panel stack">${select('who', '누구 연차를 볼까요?', '<option value="one">나 한 명</option><option value="many">직원 여러 명</option>')}
<div class="stack" data-who="one">${when('hire', '입사일', 'value="2024-03-04"')}</div>
<div data-who="many" hidden>${field('list', '이름과 입사일', '<textarea class="ds-input ds-input--large" id="list" rows="8" autocomplete="off" spellcheck="false" placeholder="김도구 2024-03-04&#10;이연차 2025.7.1&#10;박휴가 20260915"></textarea>', '<p class="hint">한 줄에 한 명씩이에요. 엑셀에서 두 칸을 복사해 붙여 넣어도 돼요.</p>')}</div>
${select('by', '회사 기준', '<option value="hire">입사일</option><option value="year">회계연도</option>')}
<details class="faq"><summary>쓴 날·기준일·퇴사일 넣기${icon('down', 'small')}</summary><div class="stack"><div data-who="one">${number('used', '이번 연차에서 쓴 날 (일)', 'inputmode="decimal" min="0" max="60" step="0.5" placeholder="0"')}</div>${when('on', '언제 기준으로 볼까요?', '', [['', '오늘'], ['2027-01-01', '2027년 1월 1일']])}<div class="stack" data-who="one">${when('quit', '퇴사일 (마지막으로 일한 날)')}${number('pay', '한 달 통상임금 (원)', 'inputmode="numeric" min="1" max="1000000000" placeholder="0"', [], '<p class="hint">넣으면 남은 연차를 돈으로 바꿔 보여 줘요. 주 40시간(한 달 209시간) 기준이에요.</p>')}${count('miss', '입사 첫해에 결근한 달', 11)}</div>
<div class="stack" data-year hidden>${select('month', '회계연도 시작', Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}월 1일</option>`).join(''))}${select('unit', '첫해 비례 연차의 소수점', '<option value="0.1">0.1일까지</option><option value="0.5">반일로 올림</option><option value="1">하루로 올림</option>')}</div></div></details>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result is-fit" aria-label="계산 결과"><div id="r" aria-live="polite"></div><div id="more"><button type="button" class="ds-button ds-button--large ds-button--primary keep" id="excel">${icon('save')}엑셀 관리대장으로 저장</button><p class="hint" id="made" role="status"></p></div></section></form>
<div class="prose is-table is-num"><h2>근속별 연차 일수</h2><table><thead><tr><th scope="col">채운 근속</th><th scope="col">생기는 연차</th></tr></thead><tbody><tr><td>1년 미만</td><td>한 달에 1일(11일까지)</td></tr>${[[1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20]].map(([a, b]) => `<tr><td>${a}~${b}년</td><td>${L.yearly(a)}일</td></tr>`).join('')}<tr><td>21년부터</td><td>${L.yearly(21)}일</td></tr></tbody></table>
<h2>2026년에 입사했다면 2027년 1월 1일 연차</h2><table><thead><tr><th scope="col">입사일</th><th scope="col">입사일 기준</th><th scope="col">회계연도: 월 연차</th><th scope="col">회계연도: 비례</th></tr></thead><tbody>${from}</tbody></table><p class="hint">회계연도 기준은 두 칸을 더한 만큼 쓸 수 있어요. 비례 연차는 15일 × 작년에 일한 날 ÷ 365이고, 0.1일까지 올림했어요. 회사에 따라 끝자리가 조금 다를 수 있어요.</p></div>
<div class="prose">${fold(`<h2>연차는 언제 생기나요?</h2><p>1년 동안 80% 이상 출근하면 1년을 채운 다음 날 15일이 생겨요. 3년을 채운 때부터 2년마다 하루씩 늘고, 25일이 가장 많아요. 생긴 날부터 1년 안에 써야 해요.</p>
<h2>1년 미만 신입사원의 연차는 며칠인가요?</h2><p>한 달을 개근할 때마다 하루씩, 모두 11일까지 생겨요. 이 연차는 입사 1년이 되기 전날까지 써야 해요. 1년을 채우고 계속 다니면 15일이 따로 생겨요.</p>
<h2>입사일 기준과 회계연도 기준은 무엇이 다른가요?</h2><p>법은 사람마다 입사일로 세요. 직원이 많은 회사는 관리하기 쉽게 모두 1월 1일에 연차를 주기도 해요. 이때 입사한 다음 해 1월 1일에는 일한 날만큼 비례한 연차를 줘요. 회사가 어느 쪽인지는 취업규칙이나 인사팀에서 확인하세요.</p>
<h2>퇴사할 때 연차를 더 받을 수 있나요?</h2><p>회계연도 기준으로 받은 연차가 입사일 기준보다 적으면, 모자란 날만큼 수당으로 받아요. '더 고르기'에 퇴사일을 넣으면 두 기준을 모두 더해 비교해 드려요.</p>
<h2>딱 1년만 일하고 그만두면 며칠인가요?</h2><p>11일이에요. 15일은 1년을 채운 다음 날에도 근무하고 있어야 생겨요. 2025년 1월 1일에 입사해 12월 31일에 그만두면 11일, 하루 더 다니면 26일이에요. 2021년 대법원 판결(2021다227100)에 따른 거예요.</p>
<h2>작은 가게나 아르바이트도 연차가 있나요?</h2><p>직원이 늘 5명 이상인 곳에서 일하고, 일주일에 15시간 이상 일하기로 했다면 있어요. 주 40시간보다 적게 일하면 일하는 시간에 비례해서 줄어요. 이 계산기는 주 40시간 기준이에요.</p>
<h2>연차를 시간 단위로 쓸 수 있나요?</h2><p>2027년 6월 10일부터는 법에 따라 시간 단위로 나눠 달라고 할 수 있어요. 몇 시간씩, 며칠까지 나눌 수 있는지는 대통령령으로 정해요. 2026년 12월 27일에 확인한 시행령에는 아직 그 내용이 없어요. 그 전에는 회사 규칙에 따라요.</p>
<h2>육아휴직이나 산재로 쉰 기간은 어떻게 되나요?</h2><p>출근한 것으로 봐요. 육아휴직, 출산휴가, 일하다 다쳐서 쉰 기간, 육아기 근로시간 단축으로 줄인 시간이 모두 들어가요.</p>
<h2>남은 연차는 돈으로 얼마인가요?</h2><p>하루치 통상임금에 남은 날을 곱해요. 한 달 통상임금이 209만 원이면 하루 80,000원이에요(209만 원 ÷ 209시간 × 8시간). 회사가 법에 정한 대로 연차를 쓰라고 알렸는데 쓰지 않았다면 받지 못할 수 있어요.</p>
<h2>엑셀 관리대장에는 무엇이 들어 있나요?</h2><p>직원별 근속, 생긴 연차, 쓴 연차, 남은 연차, 다음 연차 날짜가 수식으로 들어 있어요. '사용기록' 시트에 쓴 날을 적으면 저절로 빠지고, 기준일은 파일을 여는 날로 바뀌어요. 직원은 빈 줄에 이름과 입사일만 쓰면 늘어나요.</p>
<h2>넣은 이름과 날짜가 저장되나요?</h2><p>아니요. 지금 쓰는 기기 안에서만 계산하고, 창을 닫으면 사라져요. 엑셀 파일도 이 기기에서 만들어요.</p>
<p class="note">근로기준법 제11조, 제18조, 제60조(2027년 6월 10일 시행 내용까지)를 2026년 12월 27일에 확인했어요. 지난 1년 동안 80% 이상 출근했다고 보고 계산해요. 취업규칙이 더 유리하면 그 규칙을 따라요.</p>`)}</div>`, `
const TODAY=(()=>{const t=new Date();return Leave.day(t.getFullYear(),t.getMonth()+1,t.getDate())})(),at=id=>Leave.date($(id).value)?.at??null,n1=v=>String(Math.round(v*100)/100)+'일';
document.querySelector('[data-for=on]').dataset.value=Leave.iso(TODAY);if(!$('on').value)$('on').value=Leave.iso(TODAY);
const set=()=>({by:$('by').value,month:Number($('month').value),unit:Number($('unit').value)}),safe=t=>t.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const span=m=>(m>=12?Math.floor(m/12)+'년 ':'')+(m%12||m<12?m%12+'개월':'');let book=null;
function run(){const many=$('who').value==='many',o=set(),on=at('on');book=null;$('more').hidden=true;$('made').textContent='';$('peek').textContent='';
document.querySelectorAll('[data-who]').forEach(e=>{e.hidden=e.dataset.who!==$('who').value});document.querySelector('[data-year]').hidden=o.by!=='year';
if(on===null)return bad('언제 기준으로 볼지 날짜를 넣어 주세요.');
if(many){const p=Leave.people($('list').value),l=p.list.slice(0,300);if(!l.length)return bad(p.bad.length?'입사일을 찾지 못했어요. 2024-03-04처럼 써 주세요.':'직원 이름과 입사일을 붙여 넣으면 모두의 연차가 여기에 나와요.');
const late=l.filter(x=>x.hire>on).length;book={people:l};$('more').hidden=false;$('peek').innerHTML='직원 <strong>'+l.length+'명</strong>';
$('r').innerHTML=main('직원 연차','<span>'+l.length+'명</span>')+'<div class="leave-box"><table class="leave-list"><thead><tr><th scope="col">이름</th><th scope="col">입사일</th><th scope="col">연차</th><th scope="col">다음 연차</th></tr></thead><tbody>'+l.map(x=>{const a=x.hire>on?null:Leave.now(x.hire,on,o),c=Leave.coming(x.hire,Math.max(on,x.hire-1),1,o)[0];return '<tr><th scope="row">'+safe(x.name)+'</th><td>'+Leave.iso(x.hire)+'</td><td><strong>'+(a?n1(a.total):'입사 전')+'</strong></td><td>'+Leave.iso(c.at)+'</td></tr>'}).join('')+'</tbody></table></div>'
+(p.bad.length?warn(p.bad.slice(0,5).join(', ')+'번째 줄'+(p.bad.length>5?' 외 '+(p.bad.length-5)+'줄':'')+'은 입사일을 찾지 못해서 뺐어요.'):'')+(p.list.length>300?warn('300명까지만 계산했어요.'):'');return}
const hire=at('hire');if(hire===null)return bad('입사일을 넣어 주세요.');if(hire>on)return bad('입사일이 기준일보다 뒤예요. 날짜를 확인해 주세요.');
o.miss=Number($('miss').value);const used=num('used')||0,a=Leave.now(hire,on,o),left=Math.round((a.total-used)*100)/100,next=Leave.coming(hire,on,6,o),other=o.by==='hire'?'year':'hire',b=Leave.now(hire,on,{...o,by:other}),pay=num('pay'),quit=at('quit');
book={people:[{name:'나',hire,miss:o.miss}],used:used?[{at:on,name:'나',days:used,memo:'지금까지 쓴 연차'}]:[]};$('more').hidden=false;
const label=used?'남은 연차':'쓸 수 있는 연차';$('peek').innerHTML=label+' <strong>'+n1(left)+'</strong>';
const till=a.small&&a.big?n1(a.small)+'은 '+Leave.say(a.smallUntil)+'까지, '+n1(a.big)+'은 '+Leave.say(a.until)+'까지 쓸 수 있어요':a.total?Leave.say(a.until)+'까지 쓸 수 있어요':'한 달을 개근하면 하루가 생겨요';
let h=main(label,n1(left))+'<p class="diff">'+till+'</p>'+rows(row('근속',span(a.months))+(used?row('생긴 연차',n1(a.total))+row('쓴 연차',n1(used)):'')+row('다음 연차',Leave.say(next[0].at)+' (+'+n1(next.filter(g=>g.at===next[0].at).reduce((s,g)=>s+g.days,0))+')')+row((other==='hire'?'입사일':'회계연도')+' 기준이면',n1(b.total))+(pay&&left>0?row('남은 연차를 돈으로',won(Leave.pay(pay,left))):''));
if(left<0)h+=warn('생긴 연차보다 '+n1(-left)+' 더 썼어요. 미리 당겨 쓴 연차라면 다음 연차에서 빠질 수 있어요.');
if(quit!==null&&quit>=hire){const x=Leave.whole(hire,quit,{...o,by:'hire'}),y=Leave.whole(hire,quit,{...o,by:'year'}),soon=Leave.coming(hire,quit,2,{by:'hire'}).find(g=>g.kind==='year'&&g.at===quit+1);
h+='<p class="result-label why">'+Leave.say(quit)+'에 퇴사하면</p>'+rows(row('입사일 기준으로 모두',n1(x))+(o.by==='year'?row('회계연도 기준으로 모두',n1(y))+row('더 정산받을 날',x>y?n1(x-y):'없음'):''))+(soon?warn('하루만 더 다니면 연차가 '+soon.days+'일 더 생겨요.'):'')}
$('r').innerHTML=h+'<details class="faq"><summary>앞으로 생기는 연차${icon('down', 'small')}</summary>'+rows(next.map(g=>row(Leave.say(g.at),'+'+n1(g.days))).join(''))+'</details>'}
const got={},load=src=>got[src]||=new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{delete got[src];e.remove();no(Error(src))};document.head.append(e)});
$('excel').addEventListener('click',async()=>{const b=$('excel'),say=t=>{$('made').textContent=t};if(!book)return;const on=at('on'),o={...book,...set(),on:on===TODAY?null:on};b.disabled=true;say('만드는 중');
try{for(const f of ['/papers.js','/xlsx.js','/leave-xlsx.js'])await load(f);Papers.inside.save(new Blob(Papers.zip(LeaveBook.files(o)),{type:Book.TYPE}),'연차 관리대장.xlsx');say("'연차 관리대장.xlsx' 파일을 저장했어요. '사용기록' 시트에 쓴 날을 적으면 남은 연차가 저절로 바뀌어요.")}catch(e){console.error(e);say('만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')}b.disabled=false});`, '<script src="/leave.js"></script>');
}
{ const W = require('./site/wage.js'), n = v => v.toLocaleString('ko-KR'), MIN = 10700;
  const rest = (id, name, attrs = '') => `<span class="ds-select-wrap"><select class="ds-input ds-input--large ds-select ds-select--large" ${id ? `id="${id}"` : ''} aria-label="${name}" ${attrs}>${Array.from({ length: 19 }, (_, i) => `<option value="${i * 10}"${i === 3 ? ' selected' : ''}>${i ? '쉬는 시간 ' + W.say(i * 10) : '쉬는 시간 없음'}</option>`).join('')}</select>${icon('down', 'small', 'ds-select-icon')}</span>`;
  const time = (id, name, v) => field(id, name, `<input class="ds-input ds-input--large" id="${id}" type="time" value="${v}">`);
  const table = Array.from({ length: 26 }, (_, i) => i + 15).map(h => { const w = W.hours(h), p = W.pay(MIN, w); return `<tr${h % 5 ? '' : ' class="is-main"'}><td>${h}시간</td><td>${n(w.holiday / 60)}시간</td><td>${n(p.holiday)}</td><td>${n(p.week)}</td><td><strong>${n(p.month)}</strong></td></tr>`; }).join('');
page('weekly-holiday-pay.html', '주휴수당 계산기 2027 - 알바 월급 계산, 최저시급 10,700원', '시급과 일하는 요일, 시간을 넣으면 주휴수당과 알바 월급이 나와요. 달력에서 결근한 날을 누르면 그달 월급을 실제 날짜로 계산하고, 4대보험이나 3.3%를 뗀 금액도 보여요. 2027년 최저시급 10,700원 기준이에요.', `<form class="calc"><div class="panel stack">${select('md', '무엇으로 계산할까요?', '<option value="week">한 달 평균</option><option value="cal">실제 달력</option><option value="hour">시간만</option>')}
${number('w', '시급 (원)', 'inputmode="numeric" min="1" max="1000000" value="10700"', [[10700, '2027년 최저 10,700원'], [10320, '2026년 최저 10,320원']]).replace(/data-value="(10700|10320)"/g, (m, v) => `${m} data-min="${v === '10700' ? 2027 : 2026}"`)}
<div data-md="hour" hidden>${number('h', '일주일에 일하기로 한 시간 (시간)', 'inputmode="decimal" min="1" max="60" step="any" value="20"', [[15, '15시간'], [20, '20시간'], [30, '30시간'], [40, '40시간']])}</div>
<div data-md="week cal"><div class="ds-field-label-row"><span class="ds-field-label" id="l-days">일하는 요일</span></div><div class="wage-days" role="group" aria-labelledby="l-days">${W.NAMES.map((d, i) => `<button type="button" data-day="${i}" aria-pressed="${i < 5}" aria-label="${d}요일">${d}</button>`).join('')}</div></div>
<div class="wage-time" id="same" data-md="week cal">${time('from', '시작', '10:00')}${time('to', '끝', '14:30')}${rest('rest', '쉬는 시간')}</div>
<ul class="wage-each" id="each" data-md="week cal" hidden>${W.NAMES.map(d => `<li><strong>${d}</strong><input class="ds-input ds-input--large" type="time" data-t aria-label="${d}요일 시작"><input class="ds-input ds-input--large" type="time" data-t aria-label="${d}요일 끝">${rest('', d + '요일 쉬는 시간', 'data-t')}</li>`).join('')}</ul>
<div data-md="week cal">${check('vary', '요일마다 시간이 달라요')}</div>
<div data-md="cal" hidden><div class="wage-nav"><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="cal-prev" aria-label="앞 달">${icon('left', 'small')}</button><strong id="cal-name" aria-live="polite"></strong><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="cal-next" aria-label="다음 달">${icon('next', 'small')}</button></div><div class="wage-cal is-head" aria-hidden="true">${W.NAMES.map(d => `<span>${d}</span>`).join('')}</div><div class="wage-cal" id="cal" role="group" aria-label="근무 달력"></div><p class="hint">일하는 날을 누르면 결근, 가게 휴무로 바뀌어요. 쉬는 날을 누르면 더 나온 날이 돼요.</p></div>
${select('cut', '월급에서 떼는 돈', '<option value="none">안 떼요</option><option value="four">4대보험</option><option value="job">고용보험만</option><option value="free">프리랜서 3.3%</option>').replace('>프리랜서 3.3%</button>', ' id="free-name">프리랜서 3.3%</button>')}
<details class="faq"><summary>더 고르기${icon('down', 'small')}</summary><div class="stack"><div class="checks">${check('inc', '이 시급에 주휴수당이 들어 있어요')}${check('big', '직원이 늘 5명 이상이에요 (연장·야간 가산)')}${check('train', '수습 3개월이에요 (1년 이상 계약)')}</div><div data-md="week hour">${select('y', '언제 일한 돈인가요?', '<option value="2027">2027년</option><option value="2026">2026년</option>')}</div><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="fresh">처음 값으로 되돌리기</button></div></details>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result is-sticky is-fit" id="r" aria-live="polite" aria-label="계산 결과"></section></form>
<div class="prose is-table is-num"><h2>2027년 주 근무시간별 주휴수당</h2><p class="hint">최저시급 10,700원, 세전 금액이에요.</p><table class="is-long"><thead><tr><th scope="col">일주일</th><th scope="col">주휴시간</th><th scope="col">주휴수당</th><th scope="col">주급</th><th scope="col">월급</th></tr></thead><tbody>${table}</tbody></table><button type="button" class="ds-button ds-button--medium ds-button--secondary long-more" data-long>26줄 모두 보기</button></div>
<div class="prose">${fold(`<h2>주휴수당은 언제 받나요?</h2><p>일주일에 일하기로 정한 시간이 15시간 이상이고, 정해진 근무일에 모두 출근했을 때 받아요. 딱 15시간이어도 포함돼요. 직원이 5명보다 적은 가게도 줘야 해요.</p>
<h2>어떻게 계산하나요?</h2><p>주 근무시간 ÷ 40 × 8 × 시급이에요. 주 20시간, 시급 10,700원이면 20 ÷ 40 × 8 = 4시간이라 주휴수당은 42,800원이에요. 일주일 40시간을 넘게 일해도 8시간치까지예요.</p>
<h2>왜 15시간이 안 되면 0원인가요?</h2><p>근로기준법 제18조가 4주를 평균해 일주일에 15시간보다 적게 일하기로 한 사람은 유급 주휴일에서 빼기 때문이에요. 계약보다 더 나온 시간은 치지 않고, 일하기로 정한 시간으로 봐요. 14시간이면 0원, 15시간이면 3시간치가 나와요.</p>
<h2>지각하거나 조퇴하면 주휴수당이 없어지나요?</h2><p>결근이 아니라면 받아요. 하루를 통째로 빠지면 그 주의 주휴수당만 없어지고 다른 주는 그대로예요. 가게 사정으로 쉰 날은 결근이 아니에요.</p>
<h2>마지막 주나 일주일만 일해도 받나요?</h2><p>일주일을 채우고 정해진 날에 모두 나왔다면 다음 주에 일하지 않아도 받아요. 고용노동부가 2021년 8월 4일에 해석을 이렇게 바꿨어요.</p>
<h2>시급에 주휴수당이 들어 있다고 해요. 괜찮은가요?</h2><p>'더 고르기'에서 '이 시급에 주휴수당이 들어 있어요'를 켜 보세요. 주휴수당을 뺀 시급이 최저시급보다 적으면 알려 드려요. 주 15시간 이상 일하면 2027년에는 12,840원 이상이어야 최저시급을 지키는 거예요.</p>
<h2>한 달 평균과 실제 달력은 무엇이 다른가요?</h2><p>평균은 한 달을 4.345주로 보고 시간을 올림해서 계산해요. 주 40시간이면 209시간, 2,236,300원으로 고시된 2027년 월 환산액과 같아요. 실제 달력은 그달에 일하는 날과 일요일 수를 세기 때문에 달마다 조금씩 달라요. 주휴수당은 월요일부터 일요일까지를 한 주로 보고 일요일이 든 달에 넣어요.</p>
<h2>야간수당은 언제 받나요?</h2><p>직원이 늘 5명 이상인 곳에서 밤 10시부터 아침 6시 사이에 일하면 그 시간만큼 시급의 절반을 더 받아요. 하루 8시간이나 일주일 40시간을 넘겨 일한 시간, 계약보다 더 나온 날도 절반을 더 받아요. 5명보다 적은 곳은 이 가산이 없어요.</p>
<h2>3.3%를 떼는데 주휴수당을 받을 수 있나요?</h2><p>정해진 시간에 나와 시키는 일을 한다면 3.3%를 떼더라도 근로자로 볼 수 있어요. 계약서 이름이 아니라 실제로 일한 모습으로 정해요. 2027년 1월 1일부터 받는 돈은 3.3%가 아니라 2.2%를 떼요.</p>
<h2>수습 기간에는 최저시급보다 적게 줘도 되나요?</h2><p>1년 이상 계약했다면 처음 3개월은 최저시급의 90%까지 줄 수 있어요. 2027년에는 9,630원이에요. 고용노동부가 단순노무로 정한 일은 수습이어도 최저시급을 모두 줘야 해요.</p>
<h2>4대보험은 언제 떼나요?</h2><p>국민연금과 건강보험은 보통 한 달에 60시간 이상 일하면 들어요. 고용보험은 2027년부터 일한 시간 대신 받는 돈으로 정하도록 법이 바뀌는데, 2026년 12월 28일까지 기준 금액이 정해진 시행령은 찾지 못했어요.</p>
<h2>넣은 값이 저장되나요?</h2><p>시급과 근무시간, 결근 표시는 지금 쓰는 기기에만 남아요. 서버로 보내지 않아요. '더 고르기'의 '처음 값으로 되돌리기'를 누르면 지워져요.</p>
<p class="note">근로기준법 제2조·제18조·제50조·제54조~제56조와 시행령 제30조, 최저임금법 제5조를 2026년 12월 28일에 확인했어요. 하루 8시간을 넘는 시간은 주휴수당 계산에서 빼요. 공휴일 수당은 들어 있지 않고, 쉬는 시간은 밤 10시 전에 쓴 것으로 봐요.</p>`)}</div>`, `WageUI.DOWN=${JSON.stringify(icon('down', 'small'))};const run=WageUI.run;WageUI.start();`, '<script src="/calc.js"></script><script src="/salary.js"></script><script src="/wage.js"></script><script src="/wage-ui.js"></script>');
}

// 프리랜서, 기타소득, 크몽: 화면은 pay-ui.js
{ const C = require('./site/calc.js'), PEEK = '<p class="peek" id="peek" aria-hidden="true"></p>', PAY = '<script src="/calc.js"></script><script src="/pay-ui.js"></script>', CLOSE = `PayUI.CLOSE=${JSON.stringify(icon('close', 'small'))};`, n = v => v.toLocaleString('ko-KR');
  const wide = 'inputmode="numeric" min="1" max="10000000000"', more = '<ul class="pay-more" id="sums"></ul><button type="button" class="ds-button ds-button--small ds-button--ghost pay-add" id="add">+ 한 건 더 더하기</button>', calcs = (fields, text) => `<form class="calc"><div class="panel stack">${fields}${PEEK}</div><section class="panel result is-sticky is-fit" id="r" aria-live="polite" aria-label="계산 결과"></section></form>${text}`;
page('freelancer-tax.html', '프리랜서 3.3% 계산기 - 2027년 세금 2.2% 변경 반영', '계약 금액을 넣으면 세금을 떼고 입금되는 금액이, 받을 돈을 넣으면 계약할 금액이 나와요. 5월 종합소득세 신고 때 돌려받을 돈도 어림해요. 2027년부터 바뀌는 2.2%를 반영했어요.', calcs(
  select('md', '무엇을 구할까요?', '<option value="net">입금액</option><option value="gross">계약 금액</option><option value="may">5월 환급</option>')
  + `<div data-md="net">${number('g', '계약 금액 (원)', wide + ' value="1000000"', MONEY)}${more}</div>
<div data-md="gross" hidden>${number('want', '통장에 들어왔으면 하는 돈 (원)', wide + ' value="1000000"', MONEY)}</div>
<div data-md="net gross">${select('t', '돈을 받는 때', '<option value="3">2026년 12월 31일까지 (3.3%)</option><option value="2">2027년 1월 1일부터 (2.2%)</option>')}</div>
<div class="checks" data-md="net gross">${check('ex', '의료·보험모집·방문판매·음료배달 일이에요')}</div>
<div data-md="may" hidden>${select('yr', '언제 번 돈인가요?', '<option value="2026">2026년</option><option value="2027">2027년</option>')}</div>
<div data-md="may" hidden>${number('year', '1년 동안 받은 돈, 세금 떼기 전 (원)', wide + ' value="20000000"', [[10000000, '1,000만'], [20000000, '2,000만'], [30000000, '3,000만'], [50000000, '5,000만']])}</div>
<div data-md="may" hidden>${select('code', '하는 일', Object.entries(C.WORK).sort((x, y) => (y[0] === '940909') - (x[0] === '940909')).map(([k, x]) => `<option value="${k}">${x[0]}</option>`).join(''))}</div>
<div class="stack" data-md="may" hidden>${count('kin', '부양가족 (나 포함)', 11, 1, 1)}<div class="checks">${check('last', '<span id="last-say">2025년에 3,600만 원 이상 벌었어요</span>')}</div>${number('np', '그해에 낸 국민연금 (원)', 'inputmode="numeric" min="0" max="10000000" value="0"')}</div>`, `<div class="prose">${fold(`<h2>2027년부터 왜 2.2%인가요?</h2><p>프리랜서에게 돈을 줄 때 미리 떼는 소득세가 3%에서 2%로 낮아져요. 지방소득세까지 더하면 3.3%에서 2.2%가 돼요. 2026년 12월 22일에 공포된 소득세법(법률 제22151호)에 따른 거예요.</p>
<h2>12월에 일하고 1월에 받으면요?</h2><p>일한 날이 아니라 돈을 받는 날이 기준이에요. 2027년 1월에 받으면 2.2%예요.</p>
<h2>모든 프리랜서가 2.2%인가요?</h2><p>아니에요. 네 가지 일은 2027년에도 3.3%예요. 대통령령으로 정하는 의료보건 용역, 보험 모집, 방문판매, 음료품 배달이에요. 이런 일을 한다면 위의 네모 칸을 켜세요.</p>
<h2>세금이 줄어드는 건가요?</h2><p>아니에요. 미리 떼는 돈만 줄어요. 다음 해 5월 종합소득세 신고 때 실제 세금과 비교해 돌려받거나 더 내요. 미리 덜 뗀 만큼 돌려받는 돈이 줄거나 더 낼 수 있어요.</p>
<h2>100만 원을 그대로 받으려면 얼마로 계약하나요?</h2><p>3.3%를 뗄 때는 ${n(C.grossFor(1000000, 3))}원, 2.2%를 뗄 때는 ${n(C.grossFor(1000000, 2))}원이에요. 100만 원에 3.3%를 더한 1,033,000원으로 계약하면 ${n(1000000 - C.withholding(1033000, 3).net)}원이 모자라요. 떼는 돈은 계약 금액에서 계산하기 때문이에요.</p>
<h2>5월에 돌려받을 돈은 어떻게 계산하나요?</h2><p>수입에서 단순경비율만큼을 경비로 빼고, 가족 한 명에 150만 원과 낸 국민연금을 뺀 다음 세율을 곱해요. 거기서 표준세액공제 7만 원을 뺀 돈이 실제 세금이고, 미리 뗀 세금이 더 많으면 차이를 돌려받아요. 1년에 2,000만 원을 번 프리랜서는 3.3%로 ${n(660000)}원을 뗐고, 실제 세금은 ${n(660000 - C.may({ income: 2e7, code: 940909, family: 1, percent: 3 }).back)}원이에요.</p>
<h2>5월 환급 금액이 실제와 왜 다른가요?</h2><p>프리랜서 수입만 있고, 장부 없이 단순경비율로 신고할 때의 어림이에요. 월급이 함께 있으면 크게 달라져요. 자녀, 연금저축, 노란우산 같은 공제는 넣지 않았어요. 경비율은 국세청이 해마다 새로 정하는데, 여기에는 가장 최근 것인 2025년 귀속 경비율을 썼어요.</p>
<h2>단순경비율은 누가 쓸 수 있나요?</h2><p>프리랜서는 지난해 수입이 3,600만 원보다 적고 그해 수입이 7,500만 원보다 적을 때 써요. 그해 처음 시작했다면 그해 수입만 봐요. 넘으면 장부를 쓰거나 기준경비율로 신고해야 해요.</p>
<p class="note">소득세법 제50조·제55조·제59조의4·제129조, 같은 법 시행령 제143조, 국세청고시 제2026-14호를 2026년 12월 28일에 확인했어요. 10원 미만은 버리고 계산해요. 실제 신고 금액은 홈택스에서 확인하세요.</p>`)}</div>`), `${CLOSE}$('t').value=RATE;const run=PayUI.freelancer;PayUI.more();`, PAY);

page('other-income-tax.html', '기타소득세 계산기 - 원고료·강연료 8.8% 세금', '원고료나 강연료를 넣으면 기타소득 8.8%를 떼고 받는 금액이 나와요. 대회 상금과 경품, 받을 돈에서 거꾸로 구하기, 여러 건 더하기도 돼요. 12만 5천 원 이하는 세금이 없어요.', calcs(
  select('md', '무엇을 구할까요?', '<option value="net">입금액</option><option value="gross">계약 금액</option>')
  + select('kind', '무엇으로 받는 돈인가요?', '<option value="fee">원고료·강연료·인세·자문료</option><option value="prize">순위를 겨루는 대회 상금</option><option value="gift">경품·추첨 당첨</option>')
  + `<div data-md="net">${number('g', '한 번에 받는 금액 (원)', wide + ' value="300000"', [[100000, '10만'], [300000, '30만'], [500000, '50만'], [1000000, '100만']])}${more}</div>
<div data-md="gross" hidden>${number('want', '통장에 들어왔으면 하는 돈 (원)', wide + ' value="300000"', [[100000, '10만'], [300000, '30만'], [500000, '50만'], [1000000, '100만']])}</div>`, `<div class="prose">${fold(`<h2>왜 8.8%인가요?</h2><p>받은 돈의 60%를 경비로 빼고, 남은 40%에 소득세 20%와 지방소득세 2%를 매겨요. 100만 원이면 40만 원의 22%인 88,000원을 떼요.</p>
<h2>12만 5천 원은 왜 세금이 없나요?</h2><p>경비를 뺀 금액이 한 건에 5만 원 이하면 세금을 매기지 않아요. 12만 5천 원의 40%가 딱 5만 원이에요. 여러 건을 받으면 더한 금액이 아니라 한 건씩 봐요.</p>
<h2>대회 상금과 경품은 몇 %를 떼나요?</h2><p>여러 사람이 순위를 겨루는 대회의 상금은 80%를 경비로 빼 줘서 4.4%를 떼요. 25만 원까지는 세금이 없어요. 추첨으로 받은 경품은 경비로 빼 주는 비율이 없어서 22%를 떼고, 5만 원까지는 세금이 없어요. 물건으로 받으면 그 물건의 값으로 계산해요.</p>
<h2>3.3%와 무엇이 다른가요?</h2><p>어쩌다 한 번 받은 원고료나 강연료는 기타소득이에요. 같은 일을 계속해서 받으면 사업소득으로 보고 <a href="/freelancer-tax">프리랜서 세율</a>로 떼요.</p>
<h2>종합소득세 신고를 해야 하나요?</h2><p>경비를 뺀 기타소득금액이 한 해 300만 원 이하면 떼고 끝낼지, 5월 신고 때 합칠지 고를 수 있어요. 원고료·강연료만 있다면 받은 돈으로 750만 원까지예요. 넘으면 합쳐서 신고해야 해요.</p>
<h2>5월에 합쳐 신고하면 돌려받을 수 있나요?</h2><p>기타소득에서 미리 떼는 소득세는 20%인데, 다른 소득까지 더해 공제를 뺀 금액이 5,000만 원 이하면 세율이 6%나 15%예요. 이때는 합쳐서 신고하면 차이를 돌려받아요. 5,000만 원을 넘으면 세율이 24%부터라 합치지 않는 쪽이 나아요.</p>
<p class="note">소득세법 제14조·제21조·제55조·제84조·제129조와 시행령 제87조를 2026년 12월 28일에 확인했어요. 복권 당첨금과 상표권 같은 권리를 판 돈은 계산하지 않아요. 10원 미만은 버려요.</p>`)}</div>`), `${CLOSE}const run=PayUI.other;PayUI.more();`, PAY);

}
page('price-margin.html', '마진율 계산기 - 판매가 계산, 수수료 빼고 남는 돈', '원가, 배송비, 수수료율을 넣으면 원하는 마진이 남는 판매가와 마진율, 본전 판매가가 나와요. 할인하면 남는 돈과 부가세도 보고, 여러 상품을 한 번에 넣어 수식이 든 엑셀 마진표로 저장해요.', `<form class="calc"><div class="panel stack">${select('md', '무엇을 구할까요?', '<option value="price">판매가</option><option value="margin">마진율</option><option value="many">여러 상품</option>')}
<div data-md="many" hidden><div class="ds-field-label-row"><span class="ds-field-label">상품</span></div><ul class="pay-items" id="items"></ul><p class="hint pay-hint">판매가를 비우면 원하는 마진이 남는 값으로 계산해요. 엑셀에서 상품, 원가, 판매가 칸을 복사해 붙여도 돼요.</p><div class="chips"><button type="button" class="ds-button ds-button--medium ds-button--secondary" id="add">${icon('plus', 'small')}상품 더하기</button><button type="button" class="ds-button ds-button--medium ds-button--ghost" id="wipe">모두 지우기</button></div></div>
<div data-md="price margin">${number('c', '원가 (원)', 'inputmode="numeric" min="0" max="1000000000" value="10000"')}</div>
<div data-md="margin" hidden>${number('p', '판매가 (원)', 'inputmode="numeric" min="1" max="1000000000" value="20000"')}</div>
${number('e', '배송비·포장비 (원)', 'inputmode="numeric" min="0" max="1000000000" value="3000"')}
${number('f', '판매 수수료 (%)', 'inputmode="decimal" min="0" max="99" step="any" value="10"', [[0, '없음'], [4.947, '스마트스토어 영세 4.947%'], [6.63, '스마트스토어 일반 6.63%']])}
<div data-md="price many">${number('mg', '원하는 마진율 (%)', 'inputmode="decimal" min="0" max="99" step="any" value="20"', [[10, '10%'], [20, '20%'], [30, '30%'], [40, '40%']])}</div>
<details class="faq"><summary>더 고르기${icon('down', 'small')}</summary><div class="stack"><div class="checks">${check('vat', '일반과세자예요 (낼 부가세까지 빼기)')}</div><div data-md="price margin">${number('fix', '한 달에 나가는 돈: 월세, 광고비 (원)', 'inputmode="numeric" min="0" max="10000000000" placeholder="0"')}</div>${select('size', '스마트스토어 수수료 등급', '<option value="">안 골라요</option><option value="small">영세</option><option value="mid1">중소1</option><option value="mid2">중소2</option><option value="mid3">중소3</option><option value="big">일반</option>')}<div id="way-box" hidden>${select('way', '손님이 들어온 길', '<option value="store">네이버 안에서</option><option value="link">내 마케팅 링크로</option>')}<p class="hint">위의 판매 수수료를 바꿨어요. 내 등급은 스마트스토어센터 정산관리에서 볼 수 있어요.</p></div></div></details>
<p class="peek" id="peek" aria-hidden="true"></p></div>
<section class="panel result is-fit" aria-label="계산 결과"><div id="r" aria-live="polite"></div><div id="more" hidden><button type="button" class="ds-button ds-button--large ds-button--primary keep" id="excel">${icon('save')}엑셀 마진표로 저장</button><p class="hint" id="made" role="status"></p></div></section></form>
<div class="prose">${fold(`<h2>마진율은 무엇으로 나누나요?</h2><p>판매가로 나눠요. 20,000원에 팔아서 5,000원이 남으면 마진율은 25%예요. 들인 돈으로 나눈 값은 따로 보여 드려요. 원가 10,000원에 30%를 더해 13,000원에 팔면 마진율은 30%가 아니라 23.1%예요.</p>
<h2>판매가는 어떻게 계산하나요?</h2><p>들어간 돈을 '100% - 수수료 - 원하는 마진율'로 나눠요. 원가와 배송비가 13,000원, 수수료 10%, 마진 20%면 13,000 ÷ 70% = 18,580원이에요. 10원 단위로 올려요.</p>
<h2>본전 판매가는 무엇인가요?</h2><p>남지도 손해 보지도 않는 가격이에요. 할인 행사를 할 때 이보다 낮게 내리면 팔수록 손해예요. 결과 아래 표에서 5%부터 50%까지 할인했을 때 남는 돈을 볼 수 있어요.</p>
<h2>스마트스토어 수수료는 얼마인가요?</h2><p>판매수수료 3%와 Npay 수수료를 더해요. Npay 수수료는 매출 등급에 따라 영세 1.947%, 중소1 2.563%, 중소2 2.728%, 중소3 3.003%, 일반 3.63%예요. 내가 만든 마케팅 링크로 들어온 손님은 판매수수료가 1%예요. 모두 부가세를 넣은 값이고 2025년 10월 1일 결제부터의 기준이에요. 손님이 낸 배송비에도 Npay 수수료가 붙는데 그 돈은 계산에 없어요.</p>
<h2>쿠팡 수수료는 어디에서 보나요?</h2><p>상품 종류마다 달라서 쿠팡 윙의 수수료 안내를 보고 직접 넣어 주세요. 부가세가 따로 붙는 곳은 수수료에 1.1을 곱해서 넣으세요. 10.8%면 11.88%예요.</p>
<h2>부가세는 언제 켜나요?</h2><p>일반과세자라면 켜세요. 판매가와 원가, 배송비, 수수료에 모두 부가세 10%가 들어 있고 세금계산서나 카드 영수증을 받았다고 보고, 낼 부가세를 뺀 돈을 보여 드려요. 간이과세자와 면세 상품은 계산이 달라요.</p>
<h2>엑셀 마진표에는 무엇이 들어 있나요?</h2><p>상품마다 수수료, 낼 부가세, 남는 돈, 마진율, 본전 판매가, 목표 마진 판매가, 할인하면 남는 돈이 수식으로 들어 있어요. 원가나 판매가를 고치면 다시 계산되고, 빈 줄에 상품을 더 넣을 수 있어요.</p>
<h2>넣은 상품이 저장되나요?</h2><p>지금 쓰는 기기에만 남아요. 서버로 보내지 않아요. '모두 지우기'를 누르면 지워져요.</p>
<p class="note">스마트스토어 수수료는 <a href="https://help.sell.smartstore.naver.com/faq/content.help?faqId=5004">판매자 도움말</a>을 2026년 12월 28일에 확인했어요. 소득세, 반품 비용은 빠져 있어요.</p>`)}</div>`, `MarginUI.CLOSE=${JSON.stringify(icon('close', 'small'))};const run=MarginUI.run;MarginUI.start();`, '<script src="/margin.js"></script><script src="/margin-ui.js"></script>');

page('online-sales-report.html', '통신판매업 신고 면제 기준과 대상 확인 - 간이과세자·50회', '과세 유형과 작년 거래 횟수를 고르면 통신판매업 신고를 하지 않아도 되는지 알려드려요.', calc(
  select('tx', '사업자 유형', '<option value="simple">간이과세자</option><option value="general">일반과세자 (개인)</option><option value="corp">법인</option>')
  + select('n', '작년 온라인 판매 횟수 (취소·반품 빼고)', '<option value="under">50회 미만</option><option value="over">50회 이상</option><option value="new">올해 시작해서 작년 판매가 없어요</option>'), `<h2>면제 기준은 무엇인가요?</h2><p>작년 온라인 판매가 50회 미만이거나, 간이과세자면 신고하지 않아도 돼요. 둘 중 하나만 맞으면 돼요.</p>
<h2>면제인데 신고번호를 달라고 하면요?</h2><p>오픈마켓이나 결제 회사가 입점 조건으로 요구하는 경우가 있어요. 면제 대상이어도 신고할 수 있으니 입점할 곳에 먼저 물어보세요.</p>
<h2>면제면 사업자등록도 안 해도 되나요?</h2><p>아니에요. 사업자등록은 따로예요. 상호, 대표자, 주소, 전화번호, 이메일을 알리는 의무도 그대로예요.</p>
<h2>일반과세자로 바뀌면요?</h2><p>간이과세자라서 면제받았다면 다시 확인해야 해요. 작년 판매가 50회 이상이면 신고 대상이에요.</p>
<p class="note">기준: <a href="https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%ED%86%B5%EC%8B%A0%ED%8C%90%EB%A7%A4%EC%97%85%EC%8B%A0%EA%B3%A0%EB%A9%B4%EC%A0%9C%EA%B8%B0%EC%A4%80%EC%97%90%EB%8C%80%ED%95%9C%EA%B3%A0%EC%8B%9C">통신판매업 신고 면제 기준에 대한 고시</a> (제2022-4호). 최종 판단은 관할 시·군·구청에 확인하세요.</p>`), `
const IC=${JSON.stringify({ no: icon('yes'), yes: icon('alert') })};
function run(){const s=$('tx').value==='simple',n=$('n').value,free=s||n!=='over';
$('r').innerHTML='<p class="verdict is-'+(free?'yes':'ask')+'">'+(free?IC.no+'신고하지 않아도 돼요':IC.yes+'신고해야 해요')+'</p><p class="why">'+(s?'간이과세자는 판매 횟수와 관계없이 면제예요.':n==='under'?'작년 온라인 판매가 50회 미만이라 면제예요.':n==='new'?'작년 판매가 없어 50회 미만에 들어가요. 새로 시작한 경우는 고시에 따로 적혀 있지 않으니 구청에 한 번 확인하세요.':'간이과세자가 아니고 작년 온라인 판매가 50회 이상이에요. 사업장이 있는 시·군·구청에 신고하세요.')+'</p>'+(!s&&n!=='over'?warn('올해 판매가 50회 이상이면 내년에는 신고 대상이 될 수 있어요.'):'')}`);

page('allergy-label.html', '알레르기 표시 대상 22종 확인, 표시 문구 만들기', '원재료를 붙여넣으면 알레르기 표시 대상을 찾아 문구로 만들어 드려요. 2028년에 추가되는 4종도 확인해요.', calc(
  field('ig', '원재료를 쉼표로 나눠 넣으세요', '<textarea class="ds-input ds-input--large" id="ig" rows="5" maxlength="3000">밀가루, 설탕, 버터, 달걀, 아몬드가루, 소금</textarea>'), `<h2>표시 대상은 무엇인가요?</h2><p>알류(가금류), 우유, 메밀, 땅콩, 대두, 밀, 고등어, 게, 새우, 돼지고기, 복숭아, 토마토, 아황산류, 호두, 닭고기, 쇠고기, 오징어, 조개류(굴, 전복, 홍합 포함), 잣이에요. 아황산류는 최종 제품에 이산화황이 1kg당 10mg 이상일 때만 표시해요.</p>
<h2>2028년에 무엇이 추가되나요?</h2><p>참깨, 들깨, 아몬드, 캐슈너트가 2028년 1월 1일부터 추가돼요. 원하면 지금부터 표시해도 돼요.</p>
<h2>조금만 넣어도 표시하나요?</h2><p>네. 양과 관계없이 표시해요. 그 재료에서 뽑은 성분이나, 그 재료가 들어간 소스를 써도 표시해요.</p>
<h2>어디에 표시하나요?</h2><p>원재료명 표시란 가까이에 바탕색과 구분되는 칸을 따로 만들어 적어요.</p>
<h2>안 넣었지만 섞일 수 있으면요?</h2><p>같은 곳에서 만들다 어쩔 수 없이 섞일 수 있으면 "땅콩 혼입 가능성 있음"처럼 주의 문구를 따로 적어요.</p>
<p class="note">기준: 식품표시광고법 시행규칙 별표 2. 이름으로만 찾아서 빠뜨릴 수 있어요. 납품처의 원재료 정보와 관할 위생 부서에 꼭 확인하세요.</p>`), `
function run(){const a=Allergy.scan($('ig').value);if(a.empty)return bad('원재료를 넣어 주세요.');const t=a.now.join(', ')+' 함유';
$('r').innerHTML=(a.now.length?'<div class="phrase"><div><p class="result-label">표시 문구</p><p class="verdict">'+t+'</p></div><button type="button" class="ds-button ds-button--medium ds-button--primary" id="cp">복사</button></div>':'<p class="verdict is-no">이름으로 찾은 표시 대상이 없어요</p>')
+(a.later.length?'<p class="result-label" style="margin-top:16px">2028년 1월 1일부터 추가</p><p>'+a.later.join(', ')+'</p>':'')+(a.now.includes('아황산류')?warn('아황산류는 최종 제품 1kg당 10mg 이상일 때만 표시해요.'):'')
+(a.ask.length?'<p class="result-label" style="margin-top:16px">납품처에 확인할 것</p><ul class="where">'+a.ask.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'');if($('cp'))copyBtn($('cp'),t)}`, '<script src="/allergy.js"></script>');

{ const C = require('./site/calc.js'), PEEK = '<p class="peek" id="peek" aria-hidden="true"></p>', PAY = '<script src="/calc.js"></script><script src="/pay-ui.js"></script>', CLOSE = `PayUI.CLOSE=${JSON.stringify(icon('close', 'small'))};`, n = v => v.toLocaleString('ko-KR');
  const wide = 'inputmode="numeric" min="1" max="10000000000"', calcs = (fields, text) => `<form class="calc"><div class="panel stack">${fields}${PEEK}</div><section class="panel result is-sticky is-fit" id="r" aria-live="polite" aria-label="계산 결과"></section></form>${text}`;
page('kmong-fee.html', '크몽 수수료 계산기 - 수수료율과 실제 수익금', '판매 금액을 넣으면 수수료를 빼고 남는 수익금이, 남기고 싶은 돈을 넣으면 팔아야 할 금액이 나와요. 패키지 세 가지를 한 번에 보고 한 시간에 얼마가 남는지도 계산해요.', calcs(
  select('md', '무엇을 구할까요?', '<option value="net">수익금</option><option value="sell">팔 금액</option><option value="three">패키지 셋</option>')
  + `<div data-md="net">${number('p', '판매 금액 (원)', wide + ' value="50000"', MONEY)}</div>
<div data-md="sell" hidden>${number('want', '남기고 싶은 돈 (원)', wide + ' value="100000"', MONEY)}</div>
<div class="stack" data-md="three" hidden>${number('p1', '스탠다드 (원)', wide + ' value="50000"')}${number('p2', '디럭스 (원)', wide + ' value="100000"')}${number('p3', '프리미엄 (원)', wide + ' value="200000"')}</div>
<details class="faq" data-md="net sell"><summary>걸리는 시간·들어가는 돈 넣기${icon('down', 'small')}</summary><div class="stack">${number('hr', '걸리는 시간 (시간)', 'inputmode="decimal" min="0.1" max="10000" step="any" placeholder="0"')}${number('co', '들어가는 돈: 재료, 외주 (원)', 'inputmode="numeric" min="0" max="10000000000" placeholder="0"')}</div></details>`, `<div class="prose is-table is-num"><h2>판매 금액별 수익금</h2><table><thead><tr><th scope="col">판매 금액</th><th scope="col">떼는 돈</th><th scope="col">비율</th><th scope="col">수익금</th></tr></thead><tbody>${[5e4, 1e5, 2e5, 3e5, 5e5, 7e5, 1e6, 2e6, 3e6, 5e6].map(p => { const k = C.kmong(p); return `<tr><td>${n(p / 1e4)}만 원</td><td>${n(k.total)}</td><td>${(k.total / p * 100).toFixed(1)}%</td><td><strong>${n(k.net)}</strong></td></tr>`; }).join('')}</tbody></table></div>
<div class="prose">${fold(`<h2>수수료는 어떻게 정해지나요?</h2><p>서비스 이용료는 금액을 구간별로 나눠 계산해요. 70만 원까지 16.4%, 70만 원 초과 200만 원까지 9.4%, 200만 원 초과분은 4.4%예요.</p>
<p>여기에 결제망 이용료 3.3%를 더하고, 두 금액을 합친 값의 10%가 부가세로 붙어요. 350만 원을 팔면 460,350원을 떼고 3,039,650원이 남아요.</p>
<h2>10만 원을 남기려면 얼마에 팔아야 하나요?</h2><p>${n(C.kmongFor(100000))}원이에요. 70만 원까지는 판매 금액의 21.67%를 떼기 때문에, 남기고 싶은 돈을 78.33%로 나누면 돼요. 위에서 '팔 금액'을 고르면 바로 나와요.</p>
<h2>한 번에 크게 파는 게 나은가요?</h2><p>수수료만 보면 그래요. 100만 원짜리 하나를 팔면 ${n(C.kmong(1000000).net)}원이 남고, 50만 원짜리 두 개를 팔면 ${n(C.kmong(500000).net * 2)}원이 남아요.</p>
<h2>세금도 빠진 금액인가요?</h2><p>아니에요. 수수료만 뺀 금액이에요. 판매로 번 돈은 다음 해 5월에 종합소득세로 신고해야 해요.</p>
<p class="note">기준: <a href="https://kmong.com/support/expert-center/posts/751">크몽 판매 수수료 정책</a>(2026년 12월 28일 확인). 카테고리마다 다를 수 있어요. 크몽과 관련 없는 사이트예요.</p>`)}</div>`), `${CLOSE}const run=PayUI.kmong;`, PAY);
}

page('nutrition-label-check.html', '영양성분표시 의무대상 확인 - 품목·매출별 시행일', '품목과 업종, 매출을 고르면 우리 제품이 영양표시 대상인지와 시작일을 알려드려요.', calc(select('i', '어떤 식품인가요?', '')
  + select('m', '어떤 업종으로 등록·신고했나요?', '<option value="maker">식품제조·가공업, 수입업 등</option><option value="instant">즉석판매제조·가공업 (떡집, 반찬가게 등)</option><option value="meat">식육즉석판매가공업 (정육점 등)</option>')
  + select('s', '2022년 업종별 매출액', '<option value="under">120억 원 이하</option><option value="over">120억 원 초과</option><option value="none">2022년 이후에 시작했어요 / 모르겠어요</option>')
  + '<div class="checks">' + check('sm', '포장의 주표시면이 30㎠ 이하예요') + check('mt', '다른 식품의 원료로만 납품해요') + '</div>', `<h2>2026년과 2028년에 무엇이 바뀌나요?</h2><p>떡류, 소스류, 배추김치, 두부류 같은 61개 품목은 2026년 1월 1일부터 매출과 관계없이 의무예요. 버터, 벌꿀, 고춧가루, 밀키트 같은 77개 품목은 2022년 업종별 매출액이 120억 원을 넘으면 2026년, 그 이하면 2028년 1월 1일부터예요.</p>
<h2>떡집이나 반찬가게도 해야 하나요?</h2><p>즉석판매제조·가공업으로 만들거나 덜어서 파는 식품은 영양표시 대상에서 빠져요. 같은 떡이라도 식품제조·가공업으로 만들어 유통하면 대상이에요.</p>
<h2>대상이 아니면 아무것도 안 적어도 되나요?</h2><p>아니에요. 영양성분표만 빠지는 거예요. 제품명, 원재료명, 알레르기 유발물질, 소비기한 같은 다른 표시 의무는 따로 확인해야 해요. 대상이 아닌데 스스로 영양표시를 하면 표시 기준을 지켜야 해요.</p>
<p class="note">기준: 식품표시광고법 시행규칙 별표 4, <a href="https://www.yeonsu.go.kr/UpFiles/board_1/2026%EB%85%84_%EC%98%81%EC%96%91%ED%91%9C%EC%8B%9C_%EC%A0%9C%EB%8F%84_%EC%A3%BC%EC%9A%94_%EB%B3%80%EA%B2%BD_%EC%82%AC%ED%95%AD_%EC%95%8C%EB%A6%BC.pdf">2026년 안내문</a>. 최종 판단은 관할 시·군·구 위생 부서에 확인하세요.</p>`), `
const ICON=${JSON.stringify({ yes: icon('yes'), later: icon('clock'), no: icon('no'), ask: icon('alert') })};
$('i').innerHTML=Nutrition.ITEMS.map(g=>'<optgroup label="'+g[0]+'">'+g[1].map(x=>'<option>'+x[0]+'</option>').join('')+'</optgroup>').join('');
function run(){const x=Nutrition.check({item:$('i').value,maker:$('m').value,sales:$('s').value,small:$('sm').checked,material:$('mt').checked});
const t={yes:'영양표시 의무 대상이에요',later:'2028년부터 의무 대상이에요',no:'영양표시 대상이 아니에요',ask:'시작일을 확인해야 해요'}[x.need];
$('r').innerHTML='<p class="verdict is-'+x.need+'">'+ICON[x.need]+t+'</p><p class="why">'+x.why+'</p>'+(x.since?rows(row('시작일',x.since)):'')}`, '<script src="/nutrition.js"></script>');

const Disclosure = require('./site/disclosure.js'), kinds = o => Object.entries(o).map(([v, x]) => `<option value="${v}">${x[0]}</option>`).join('');
page('ad-disclosure.html', '공정위 문구 예시와 이미지 만들기 - 블로그·인스타 협찬', '블로그, 인스타, 유튜브 협찬에 맞는 공정위 문구를 고르고 이미지로 저장해요. 무엇을 받았는지에 따라 문구와 넣을 위치를 알려드려요.', calc(
  select('k', '무엇을 받았나요?', kinds(Disclosure.KINDS)) + select('pl', '어디에 올리나요?', kinds(Disclosure.PLACES))
  + field('b', '브랜드 이름 (선택)', '<input class="ds-input ds-input--large" id="b" type="text" maxlength="20" autocomplete="off" placeholder="예: 도구팡">')
  + '<div class="checks">' + check('ai', 'AI로 만든 가상인물이 나와요') + '</div>', `<h2>이미지로 저장하기</h2><div class="panel stack" style="margin-top:var(--ds-space-12)"><canvas id="cv" style="width:100%;height:auto;display:block" role="img" aria-label="광고 표시 문구 이미지"></canvas>
${colorPicker('tone', [['back', '바탕색'], ['ink', '글자색']])}<p id="low" role="status"></p>
<div><button type="button" id="dl" class="ds-button ds-button--large ds-button--primary">PNG로 저장</button></div></div>
<h2>내가 쓴 문구 확인하기</h2><div class="panel stack" style="margin-top:var(--ds-space-12)">${field('mine', '내 문구', '<textarea class="ds-input ds-input--large" id="mine" rows="2" maxlength="300" placeholder="예: 소정의 수수료를 받을 수 있음"></textarea>')}<div id="mr" aria-live="polite"></div></div>
<h2>공정위 문구는 어디에 넣어야 하나요?</h2><p>블로그는 제목이나 글의 첫 부분이에요. 예전처럼 글 끝에만 넣으면 안 돼요. 인스타그램은 사진 안이나 글의 첫 부분, 유튜브는 제목이나 영상 안에 넣어요.</p>
<h2>이런 문구는 왜 안 되나요?</h2><ul><li>"수수료를 받을 수 있음": 광고가 아닐 수도 있다는 뜻으로 읽혀요.</li><li>"체험단", "선물", "보내주셨어요": 무엇을 대가로 받았는지 분명하지 않아요.</li><li>"AD", "Sponsored", "Collabo": 한국 소비자에게는 한국어로 알려야 해요.</li></ul>
<h2>이미지로만 넣어도 되나요?</h2><p>이미지만으로 충분한지는 지침에 따로 적혀 있지 않아요. 블로그라면 같은 문구를 글자로도 첫 부분에 함께 넣으세요.</p>
<h2>쿠팡 파트너스도 이 문구를 쓰면 되나요?</h2><p>운영사가 정한 문구가 따로 있을 수 있어요. 쿠팡 파트너스 안내도 함께 확인하세요.</p>
<h2>제품만 받고 돈은 안 받았어도 써야 하나요?</h2><p>네. 추천 글을 쓰는 대가로 무료 제품이나 할인을 받았다면 표시해야 해요. 돈을 받고 솔직하게 쓴 후기도 마찬가지예요.</p>
<h2>AI로 만든 사람이 나오면요?</h2><p>2026년 6월 1일부터는 실제 사람과 구분하기 어려운 AI 가상인물이 제품을 추천하면 가상인물이라고 알려야 해요.</p>
<p class="note">기준: <a href="https://www.law.go.kr/LSW/admRulInfoR.do?admRulSeq=2100000280130">추천·보증 심사지침</a> (2026년 6월 1일 시행). 공정거래위원회와 관련 없는 사이트예요.</p>`), `
const safe=t=>t.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');let cur='';
const tone=Color.mount($('tone'),{value:{back:'#ffffff',ink:'#171717'},sets:{back:{'#ffffff':'흰색','#1c2742':'남색','#171717':'검정','#ffe27a':'노랑','#fff8e7':'아이보리','#ffe4e6':'연분홍','#e0f2fe':'하늘','#dcfce7':'연두'},ink:{'#171717':'검정','#ffffff':'흰색','#1c2742':'남색','#1d4ed8':'파랑','#b91c1c':'빨강','#166534':'초록'}},
change(c,side){if(side==='back'&&Color.contrast(c,tone.value.ink)<4.5)tone.set(['#171717','#ffffff'].sort((a,b)=>Color.contrast(c,b)-Color.contrast(c,a))[0],'ink');$('low').textContent=Color.contrast(tone.value.back,tone.value.ink)<4.5?'글자가 잘 안 보여요. 바탕과 차이가 큰 색으로 골라 주세요.':'';draw()}});
async function draw(){const text=cur,F='600 34px "Pretendard Variable", sans-serif';try{await document.fonts.load(F,text)}catch(e){}if(text!==cur)return;
const c=$('cv'),x=c.getContext('2d'),W=860,{back:bg,ink:fg}=tone.value;x.font=F;
const lines=[];let l='';for(const w of text.split(' ')){const n=l?l+' '+w:w;if(l&&x.measureText(n).width>W-96){lines.push(l);l=w}else l=n}lines.push(l);
c.width=W;c.height=72+lines.length*50;x.fillStyle=bg;x.fillRect(0,0,W,c.height);x.strokeStyle=fg;x.lineWidth=2;x.strokeRect(1,1,W-2,c.height-2);x.fillStyle=fg;x.font=F;x.textAlign='center';x.textBaseline='middle';lines.forEach((t,i)=>x.fillText(t,W/2,36+25+i*50));c.setAttribute('aria-label',text)}
function run(){const d=Disclosure.make({kind:$('k').value,place:$('pl').value,brand:$('b').value,ai:$('ai').checked});cur=d.list[0][1];
$('r').innerHTML=d.list.map((x,i)=>'<div class="phrase"><div><p class="result-label">'+x[0]+'</p><p>'+safe(x[1])+'</p></div><button type="button" class="ds-button ds-button--medium ds-button--secondary" data-copy="'+i+'">복사</button></div>').join('')+'<p class="result-label" style="margin-top:16px">넣는 곳</p><ul class="where">'+d.where.map(w=>'<li>'+w+'</li>').join('')+'</ul>';
$('r').querySelectorAll('[data-copy]').forEach(b=>copyBtn(b,d.list[b.dataset.copy][1]));draw()}
$('dl').addEventListener('click',()=>$('cv').toBlob(f=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download='광고표시문구.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}));
$('mine').addEventListener('input',()=>{const o=Disclosure.check($('mine').value);$('mr').innerHTML=o===null?'':o.length?o.map(warn).join(''):'<p>문제가 될 만한 표현을 찾지 못했어요. 넣는 위치와 글자 크기도 함께 확인하세요.</p>'});`, '<script src="/color.js"></script><script src="/disclosure.js"></script>');

page('about.html', '도구팡 소개', '서류 정리부터 세금 계산까지, 자주 필요한 일을 바로 끝내는 무료 도구 모음이에요.', `<h2>어떻게 만드나요?</h2><p>AI를 활용해 만들고, 결과가 공개된 기준과 맞는지 검사해요.</p>
<h2>어떤 기준을 쓰나요?</h2><ul><li>최저임금: 2027년 10,700원, 2026년 10,320원</li><li>연봉 실수령액: 2027년 4대보험 요율과 소득세법 시행령 별표 2 근로소득 간이세액표</li><li>연말정산: 2026년 귀속 소득세법과 조세특례제한법</li><li>연차: 근로기준법 제60조</li><li>영양표시: 식품 등의 표시·광고에 관한 법률 시행규칙 별표 4</li><li>프리랜서 원천징수: 2026년 3.3%, 2027년 1월 1일 지급분부터 2.2% (국회 통과 기준)</li><li>통신판매업 신고: 공정거래위원회고시 제2022-4호</li><li>알레르기 표시: 식품표시광고법 시행규칙 별표 2</li><li>협찬·광고 표시: <a href="https://www.law.go.kr/LSW/admRulInfoR.do?admRulSeq=2100000280130">추천·보증 등에 관한 표시·광고 심사지침</a> (2026년 6월 1일 시행)</li><li>크몽 수수료: <a href="https://kmong.com/support/expert-center/posts/751">크몽 판매 수수료 정책</a></li></ul>
<p>기준이 바뀌면 실제와 다를 수 있어요.</p>
<h2>꼭 알아두세요</h2><p>여기서 보여드리는 결과는 일반적인 참고 정보이며, 세무·노무·법률 자문이 아니에요. 신고, 계약, 제품 표시처럼 중요한 결정을 하기 전에는 관할 기관이나 전문가에게 확인하세요.</p>
<p>도구팡은 크몽, 공정거래위원회, 식품의약품안전처, 고용노동부를 비롯한 기관·회사와 관련이 없는 개인 운영 사이트예요. 상표와 서비스 이름은 각 소유자의 것이에요.</p>`);
page('privacy.html', '개인정보처리방침', '도구팡이 다루는 정보와 다루지 않는 정보를 알려드려요.', `<h2>입력한 금액과 시간</h2><p>계산은 사용 중인 기기 안에서만 이뤄져요. 입력한 값을 저장하거나 전송하지 않아요.</p>
<h2>이어서 쓰려고 남기는 내용</h2><p>이력서, 자기소개서, 사직서, 위임장, 견적서, 차용증에 쓴 내용과 사진·서명·도장, 대진표와 뽑기에 넣은 이름, 달력에 넣은 생일, 풀던 스도쿠와 두던 오목·체스 판, 타자연습에서 고른 것, 기록은 다음에 이어서 쓰도록 이 브라우저에만 남겨요. 즐겨찾기와 최근 쓴 도구의 이름도 이 브라우저에만 남아요. 도구팡 서버로 보내지 않아요. 최근 쓴 도구는 첫 화면의 '최근 기록 지우기'로 지울 수 있어요. 서식은 '모두 지우고 새로 쓰기'를 누르면 지워져요. 견적서는 '새 견적서 쓰기'를 눌러도 공급자 정보와 도장이 남고, 한 번 더 '공급자 정보까지 지우기'를 누르면 지워져요. 차용증의 주민등록번호는 손으로 적는 빈칸이라 남기지 않아요. 나머지는 브라우저에서 이 사이트의 데이터를 지우면 없어져요. 여럿이 쓰는 컴퓨터라면 다 쓴 뒤 지워 주세요.</p>
<h2>넣은 파일</h2><p>한글 파일, PDF, 사진도 사용 중인 기기 안에서만 처리해요. 도구팡 서버로 보내거나 저장하지 않아요. 처리에 필요한 프로그램만 jsDelivr에서 불러와요. 사진 배경 지우기는 배경을 찾는 프로그램을 Hugging Face에서 한 번 받아 이 브라우저에 남겨 둬요. 이때 IP 주소 같은 접속 정보가 Hugging Face에 전달될 수 있어요. 한글 파일을 넣거나 PDF 편집에서 명조 글꼴을 쓰면 필요한 글꼴을 Google Fonts에서 불러와요. 이때 IP 주소 같은 접속 정보가 Google에 전달될 수 있고, 파일 내용은 보내지 않아요.</p>
<h2>접속 정보</h2><p>사이트를 제공하는 Cloudflare가 보안과 서비스 운영을 위해 IP 주소 같은 접속 정보를 처리할 수 있어요. 자세한 내용은 <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare 개인정보처리방침</a>에서 볼 수 있어요.</p>
<p>글꼴은 jsDelivr에서 불러와요. 이때 IP 주소 같은 접속 정보가 jsDelivr에 전달될 수 있고, 입력한 값은 전달되지 않아요. 자세한 내용은 <a href="https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net">jsDelivr 개인정보처리방침</a>에서 볼 수 있어요.</p>
<h2 id="count">방문 통계</h2><p>어떤 도구가 많이 쓰이는지 알려고 <a href="https://www.cloudflare.com/web-analytics/">Cloudflare Web Analytics</a>로 방문 수를 세요. 열어 본 페이지 주소, 들어온 사이트, 나라, 기기와 브라우저 종류, 페이지가 열리는 데 걸린 시간을 봐요. 통계에 쿠키를 쓰지 않고, 누구인지 알아보지 않아요. 넣은 파일과 입력한 값은 보내지 않아요.</p>
<div class="checks">${check('nocount', '이 브라우저는 방문 수에서 빼기')}</div><p id="counted" role="status"></p>
<h2>쿠키와 광고</h2><p>${ADSENSE ? '도구팡은 직접 쿠키를 만들지 않지만, Google 애드센스 광고를 위해 아래처럼 쿠키가 쓰일 수 있어요.' : '도구팡은 직접 쿠키를 만들지 않으며, 현재 광고를 싣고 있지 않아요. 앞으로 Google 애드센스 광고를 실을 계획이고, 광고가 실리면 아래 내용이 적용돼요.'}</p>
<ul><li>Google을 포함한 제3자 광고 사업자가 쿠키를 사용해, 이용자가 이 사이트나 다른 사이트를 방문한 기록을 바탕으로 광고를 보여줄 수 있어요.</li>
<li>Google과 파트너는 광고 쿠키를 사용해 이 사이트와 인터넷의 다른 사이트 방문 기록을 바탕으로 광고를 보여줄 수 있어요.</li>
<li><a href="https://www.google.com/settings/ads">Google 광고 설정</a>에서 맞춤 광고를 끌 수 있어요. 다른 사업자의 맞춤 광고는 <a href="https://www.aboutads.info">aboutads.info</a>에서 거부할 수 있어요.</li>
<li>브라우저 설정에서 쿠키를 지우거나 막을 수 있어요. 막아도 계산 기능은 그대로 쓸 수 있어요.</li></ul>
<p>Google이 정보를 사용하는 방법은 <a href="https://policies.google.com/technologies/partner-sites">Google 안내</a>에서 볼 수 있어요.</p>
<h2>내용이 바뀔 때</h2><p>처리하는 정보나 광고 방식이 바뀌면 이 페이지에 먼저 알릴게요.</p>
<p class="note">시행일 2026년 12월 28일 (즐겨찾기와 최근 쓴 도구, 배경 지우기 추가)</p>`, `const run=()=>{},box=$('nocount'),say=()=>{$('counted').textContent=box.checked?'빼고 있어요. 이 브라우저로 들어온 방문은 세지 않아요.':''};
try{if(new URLSearchParams(location.search).get('count')==='off'){localStorage.setItem('nocount','1');history.replaceState(null,'','/privacy#count');$('count').scrollIntoView()}box.checked=!!localStorage.getItem('nocount')}catch(e){}
say();box.addEventListener('change',()=>{try{box.checked?localStorage.setItem('nocount','1'):localStorage.removeItem('nocount')}catch(e){box.checked=false}say()});`, '');
page('404.html', '페이지를 찾을 수 없어요', '주소가 바뀌었거나 없는 페이지예요.', '<p><a href="/">전체 도구 보기</a></p>');
const urls = ['/', ...TOOLS.map(t => t[0]), '/about', '/privacy'];
// 쪽의 내용이 바뀐 날. 새 쪽을 만들거나 본문·제목을 크게 고치면 적는다
const CHANGED = { '/wheel': '2026-12-28', '/ladder': '2026-12-28', '/pinball': '2026-12-28', '/cover-letter': '2026-12-28', '/quotation': '2026-12-28', '/iou': '2026-12-28', '/typing': '2026-12-28', '/chess': '2026-12-28', '/sudoku': '2026-12-28', '/pdf-to-word': '2026-12-28', '/pdf-password': '2026-12-28', '/video-to-mp3': '2026-12-28', '/video-compress': '2026-12-28', '/photo-merge': '2026-12-28', '/remove-background': '2026-12-28', '/omok': '2026-12-28', '/power-of-attorney': '2026-12-28', '/resume': '2026-12-28', '/resignation': '2026-12-28', '/': '2026-12-28', '/annual-leave': '2026-12-27', '/tournament': '2026-12-28', '/double-elimination': '2026-12-28', '/league': '2026-12-28', '/group-stage': '2026-12-28', '/badminton': '2026-12-28', '/kdk': '2026-12-28', '/year-end-tax': '2026-12-28', '/calendar': '2026-12-26', '/salary': '2026-12-28', '/hwp-edit': '2026-12-26', '/hwp-to-pdf': '2026-12-28', '/pdf-merge': '2026-12-28', '/pdf-compress': '2026-12-28', '/pdf-split': '2026-12-28', '/pdf-to-jpg': '2026-12-28', '/photo-resize': '2026-12-28', '/about': '2026-12-26', '/privacy': '2026-12-28', '/kmong-fee': '2026-12-28', '/price-margin': '2026-12-28', '/other-income-tax': '2026-12-28', '/freelancer-tax': '2026-12-28', '/weekly-holiday-pay': '2026-12-28', '/audio-converter': '2026-12-28', '/video-converter': '2026-12-28', '/image-converter': '2026-12-28', '/document-converter': '2026-12-28' };
fs.writeFileSync(path.join(__dirname, 'site', 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `<url><loc>${BASE}${u}</loc><lastmod>${CHANGED[u] || '2026-12-23'}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(__dirname, 'site', 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);
const ads = path.join(__dirname, 'site', 'ads.txt');
if (ADSENSE) fs.writeFileSync(ads, `google.com, ${ADSENSE.slice(3)}, DIRECT, f08c47fec0942fa0\n`); else fs.rmSync(ads, { force: true });
