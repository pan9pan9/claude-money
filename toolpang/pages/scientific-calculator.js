// 공학용 계산기. 셈은 site/sci.js, 화면은 site/sci-ui.js
module.exports = {
  tool: ['/scientific-calculator', '공학용 계산기', '식 그대로 쓰고, 분수 답과 그래프까지', '계산기', 'sci', '공학용 계산기 공학계산기 과학용 계산기 온라인 계산기 분수 계산기 루트 계산기 제곱근 로그 계산기 ln log 삼각함수 sin cos tan 라디안 팩토리얼 순열 조합 ncr npr 거듭제곱 최대공약수 최소공배수 함수 그래프 그리기 수학 시험 카시오 scientific calculator'],
  art: 'calculator', changed: '2026-12-28', before: '대진표', order: 3, app: true,
  check: [
    ['긴 식', `T.type('sci-q','(1+2×3)÷(4−5÷6)+√(3²+4²)×sin(30)^2+log(1000)−10C3÷5!+2π');document.querySelector('[data-do=equal]').click()`],
    ['큰 정수', `T.type('sci-q','100!');document.querySelector('[data-do=equal]').click();document.querySelector('.sci-digits').open=true`],
    ['분수와 다른 기능', `document.querySelector('[data-do=shift]').click();T.type('sci-q','√3÷2+√3');document.querySelector('[data-do=equal]').click();document.querySelector('[data-do=flip]').click()`],
    ['틀린 식', `T.type('sci-q','5÷0');document.querySelector('[data-do=equal]').click()`],
    ['그래프', `document.querySelector('[data-m=graph]').click()`],
    ['사인 그래프', `document.querySelector('[data-m=graph]').click();T.type('g-q','2sin(3x)+cos(x)')`]
  ],
  build({ page, field, fold, icon }) {
    // [글쇠에 보일 글, 넣을 글, 읽어 줄 이름] 둘째 줄은 '다른 기능'을 켰을 때
    const K = [
      [['sin', 'sin('], ['sin⁻¹', 'sin⁻¹(', '아크사인']], [['cos', 'cos('], ['cos⁻¹', 'cos⁻¹(', '아크코사인']], [['tan', 'tan('], ['tan⁻¹', 'tan⁻¹(', '아크탄젠트']], [['π', 'π', '파이'], ['e', 'e', '자연상수 e']], [['n!', '!', '팩토리얼'], ['|x|', '|', '절댓값']],
      [['x²', '²', '제곱'], ['x³', '³', '세제곱']], [['xʸ', '^', '거듭제곱'], ['ʸ√x', 'root(', 'y제곱근. root(3, 27)처럼 써요']], [['√', '√(', '제곱근'], ['³√', '³√(', '세제곱근']], [['ln', 'ln('], ['eˣ', 'e^(', 'e의 거듭제곱']], [['log', 'log('], ['10ˣ', '10^(', '10의 거듭제곱']],
      [['(', '(', '여는 괄호'], ['sinh', 'sinh(']], [[')', ')', '닫는 괄호'], ['cosh', 'cosh(']], [[',', ',', '쉼표'], ['x⁻¹', '⁻¹', '역수']], [['nCr', 'C', '조합'], ['nPr', 'P', '순열']], [['%', '%', '퍼센트'], ['x°', '°', '도']]
    ];
    const key = ([a, b]) => `<button type="button" class="sci-key" data-k="${a[1]}" data-k2="${b[1]}" aria-label="${a[2] || a[0]}" data-n="${a[2] || a[0]}" data-n2="${b[2] || b[0]}"><span>${a[0]}</span><span hidden>${b[0]}</span></button>`;
    const one = (t, k, cls = '', name = '') => `<button type="button" class="sci-key${cls}" data-k="${k}"${name ? ` aria-label="${name}"` : ''}>${t}</button>`, act = (t, d, cls = '', name = '') => `<button type="button" class="sci-key${cls}" data-do="${d}"${name ? ` aria-label="${name}"` : ''}>${t}</button>`;
    const n = d => one(d, d, ' is-num'), op = (t, name) => one(t, t, ' is-op', name);
    const pad = `<div class="sci-pad" role="group" aria-label="계산기 단추"><button type="button" class="sci-key" data-do="shift" aria-pressed="false" aria-label="다른 기능">2nd</button>${act('←', 'left', '', '왼쪽으로')}${act('→', 'right', '', '오른쪽으로')}<button type="button" class="sci-key" data-do="mplus" data-n="기억에 더하기" data-n2="기억에서 빼기" aria-label="기억에 더하기"><span>M+</span><span hidden>M−</span></button><button type="button" class="sci-key" data-do="mem" data-n="기억한 값 넣기" data-n2="기억 지우기" aria-label="기억한 값 넣기"><span>M</span><span hidden>MC</span></button>
${K.map(key).join('')}
${n(7)}${n(8)}${n(9)}${act(icon('erase', 'small'), 'back', ' is-op', '한 글자 지우기')}${act('AC', 'clear', ' is-op', '모두 지우기')}
${n(4)}${n(5)}${n(6)}${op('×', '곱하기')}${op('÷', '나누기')}
${n(1)}${n(2)}${n(3)}${op('+', '더하기')}${op('−', '빼기')}
${n(0)}${one('.', '.', ' is-num', '소수점')}${one('EXP', 'E', ' is-num', '10의 거듭제곱 곱하기')}${one('Ans', 'Ans', ' is-num', '앞의 답')}${act('=', 'equal', ' is-equal', '계산')}</div>`;
    const TRY = [['√(3²+4²)', '직각삼각형의 빗변'], ['1/3+1/6', '분수 더하기'], ['1000000×(1+3.5%)^10', '100만원, 연 3.5% 복리 10년'], ['10C3', '10명 중 3명 뽑기'], ['gcd(84,126)', '최대공약수'], ['log(8,2)', '밑이 2인 로그']];
    const ways = [['곱하기, 나누기', '* 또는 x, /'], ['거듭제곱', '2^10'], ['제곱근, 세제곱근', 'sqrt(2), cbrt(27)'], ['n제곱근', 'root(4, 16)'], ['밑이 2인 로그', 'log(8, 2)'], ['역삼각함수', 'asin(0.5), acos, atan'], ['순열, 조합', '5P2, 10C3'], ['최대공약수, 최소공배수', 'gcd(12, 18), lcm(4, 6)'], ['나머지', '17 mod 5'], ['반올림', 'round(2.345, 2)'], ['올림, 내림', 'ceil(2.1), floor(2.9)'], ['절댓값', '|−3|'], ['파이, 앞의 답, 기억', 'pi, Ans, M']].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    const G = ['x^2-2x-3', 'x^3-3x', 'sin(x)', '1/x', '√(x+3)', 'e^x', '|x|-2', 'tan(x)'], GK = [['x', 'x'], ['x²', '²'], ['^', '^'], ['√', '√('], ['π', 'π'], ['|', '|'], ['sin', 'sin('], ['ln', 'ln(']];
    const small = (attrs, t) => `<button type="button" class="ds-button ds-button--small ds-button--secondary" ${attrs}>${t}</button>`;
    page('scientific-calculator.html', '공학용 계산기 온라인 - 분수 답, 삼각함수, 로그, 함수 그래프', '식을 쓰는 대로 답이 나오는 무료 공학용 계산기예요. 1/3+1/6은 1/2로, sin 60은 √3/2로 답해요. 로그, 순열·조합, 라디안, 지난 계산 다시 쓰기, 함수 그래프 그리기까지 설치 없이 돼요.', `<form class="calc sci-tool"><div class="panel stack">
<div class="seg" style="--n:2" id="sci-mode" role="group" aria-label="할 일"><button type="button" data-m="calc" aria-pressed="true">계산</button><button type="button" data-m="graph" aria-pressed="false">그래프</button></div>
<div id="sci-calc" class="sci-calc"><div class="sci-screen"><textarea id="sci-q" rows="1" maxlength="400" aria-label="식" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">1÷3+√2×sin(45)</textarea><div id="sci-a" class="sci-answer" aria-live="polite"></div><div class="sci-tools"><span id="sci-m" class="sci-mem"></span><button type="button" class="ds-button ds-button--small ds-button--ghost" data-do="flip" hidden></button><button type="button" class="ds-button ds-button--small ds-button--ghost" data-do="copy" id="sci-copy">복사</button></div></div>
<div class="seg" style="--n:3" id="sci-angle" role="group" aria-label="각도 단위"><button type="button" data-a="deg" aria-pressed="true">도</button><button type="button" data-a="rad" aria-pressed="false">라디안</button><button type="button" data-a="grad" aria-pressed="false">그라드</button></div>
${pad}</div>
<div id="sci-graph" class="stack" hidden>${field('g-q', '그릴 함수', `<span class="sci-fx"><span aria-hidden="true">y =</span><input class="ds-input ds-input--large" id="g-q" type="text" value="x^2-2x-3" maxlength="120" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></span>`, `<div class="chips">${GK.map(([a, b]) => small(`data-put="${b}"`, a)).join('')}</div>`)}
<div><p class="ds-field-label sci-label">예시</p><div class="chips">${G.map(t => small(`data-fn="${t}"`, t.replace('^2', '²').replace('^3', '³').replace('^x', 'ˣ').replace(/-/g, '−'))).join('')}</div></div></div></div>
<section class="panel result" aria-label="지난 계산과 그래프"><div id="r" hidden></div><div id="sci-side"><div id="sci-past" hidden><div class="sci-top"><h2 class="panel-title">지난 계산</h2><button type="button" class="ds-button ds-button--small ds-button--ghost" data-do="forget">모두 지우기</button></div><ol class="sci-list" id="sci-list"></ol></div><h2 class="panel-title">눌러서 해 보기</h2><ul class="sci-try">${TRY.map(([a, b]) => `<li><button type="button" data-try="${a}"><strong>${a}</strong><span>${b}</span></button></li>`).join('')}</ul></div>
<div id="g-side" hidden><canvas id="g-c" class="sci-canvas" tabindex="0" role="img" aria-label="함수 그래프"></canvas><p class="sci-read" id="g-read"></p><div class="chips sci-zoom">${small('data-g="in" aria-label="크게 보기"', icon('plus', 'small'))}${small('data-g="out" aria-label="넓게 보기"', icon('minus', 'small'))}${small('data-g="fit"', '세로 맞추기')}${small('data-g="home"', '처음으로')}${small('data-g="save"', '그림 저장')}</div><div id="g-points"></div></div></section></form>
<div class="prose is-num"><h2>키보드로 이렇게 써요</h2><table><tbody>${ways}</tbody></table></div>
<div class="prose">${fold(`<h2>답을 분수로 볼 수 있나요?</h2><p>네. 답 아래의 '분수로'를 누르세요. 1÷3+1÷6은 1/2, √8은 2√2, sin 60도는 √3/2로 나와요. 한 번 고르면 다음 계산에도 그대로예요.</p>
<h2>sin 30이 왜 0.5가 아니라 −0.988로 나오나요?</h2><p>각도 단위가 라디안이라서 그래요. '도'로 바꾸면 0.5예요. 라디안일 때도 sin(30°)처럼 도 기호를 붙이면 30도로 계산해요.</p>
<h2>200+10%는 얼마로 계산하나요?</h2><p>220이에요. 더하기와 빼기 뒤의 %는 앞 수의 몇 %로 봐요. 200−10%는 180, 30×10%는 3이에요.</p>
<h2>6÷2(1+2)는 1인가요, 9인가요?</h2><p>이 계산기는 9로 답해요. 생략한 곱하기도 나누기와 같은 순서로, 왼쪽부터 계산해요. 1로 답하는 계산기도 있으니 헷갈리면 6÷(2(1+2))처럼 괄호를 쓰세요.</p>
<h2>0.1+0.2가 0.30000000000000004로 나오지 않나요?</h2><p>0.3으로 나와요. 소수를 분수로 바꿔 계산해서 끝자리가 어긋나지 않아요. 100!처럼 158자리인 수도 끝자리까지 볼 수 있어요.</p>
<h2>그래프에서 근과 꼭짓점도 알 수 있나요?</h2><p>네. y = x²−2x−3을 그리면 x축과 만나는 점 −1과 3, 가장 낮은 점 (1, −4)가 함께 나와요. 화면에 보이는 범위에서 찾고, 그래프의 x는 라디안이에요.</p>
<p class="note">지난 계산과 기억한 값은 이 브라우저에만 남아요. 소수 답은 12자리까지 보여요.</p>`)}</div>`,
    `const run=SciUI.app();`, '<script src="/sci.js"></script><script src="/sci-ui.js"></script>');
  }
};
