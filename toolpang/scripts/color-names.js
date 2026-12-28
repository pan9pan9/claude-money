// 색 이름 자료(site/color-names.js)를 만든다. 사용법: node scripts/color-names.js real.dat all.dat
// 한국 표준색 이름: 기술표준원 '기술표준' 2005년 6월호(KS A 0011 관용색이름 개정)에 실린 대표색 먼셀 값 131개. 금색·은색은 값이 없어 뺐다.
// 먼셀 → 화면 색: 먼셀 재측정 자료(rit-mcsl.org/MunsellRenotation의 real.dat, 없는 칸은 all.dat)의 xy, 채도 1은 2와 무채색의 가운데, 밝기는 ASTM D1535 식, C광원 → D65는 브래드퍼드
const fs = require('fs'), path = require('path'), C = require('../site/color-code.js');
const KS = `카네이션 핑크|2.5R 8/6;루비색|2.5R 3/10;크림슨|2.5R 3/10;자두색|5R 3/10;선홍|7.5R 5/16;다홍|7.5R 5/14;토마토색|7.5R 4/12;사과색|7.5R 3/12;석류색|7.5R 3/10;홍차색|7.5R 3/8;대추색|10R 3/10;적황|2.5YR 5/12;구리색|2.5YR 4/8;캐러멜색|7.5YR 5/8;진주색|10YR 9/1;호박색(채소)|10YR 7/14;호두색|10YR 5/6;점토색|10YR 4/4;연미색|5Y 9/2;노른자색|2.5Y 8/12;베이지그레이|2.5Y 7/1;모카색|2.5Y 3/4;병아리색|5Y 8.5/10;국방색|2.5GY 3/4;청포도색|5GY 7/10;참다래(키위)색|5GY 5/8;잔디색|7.5GY 5/8;대나무색|7.5GY 4/6;멜론색|10GY 8/6;백옥색|2.5G 9/2;수박색|7.5G 3/8;파스텔 블루|10B 8/6;파우더 블루|10B 8/4;박하색|2.5PB 9/2;프러시안 블루|2.5PB 2/6;인디고 블루|2.5PB 2/4;사파이어색|5PB 3/6;남청|5PB 2/8;남보라|10PB 2/6;꽃분홍|7.5RP 5/14;시멘트색|N6;쥐색|N4.25;
베이비핑크|5R 8/4;홍색|5R 5/14;연지색|5R 5/12;딸기색|5R 4/14;장미색|5R 3/10;팥색|5R 3/6;와인레드|5R 2/8;복숭아색|7.5R 8/6;카민|5R 4/12;진홍|7.5R 3/12;산호색|7.5R 7/8;새먼핑크|10R 7/8;주색|10R 5/16;벽돌색|10R 3/6;감색(과일)|2.5YR 5/14;갈색|2.5YR 3/8;코코아색|2.5YR 3/4;살구색|5YR 8/8;가죽색|7.5YR 6/6;밤색|5YR 3/6;고동색|2.5YR 2/4;호박색(광물)|7.5YR 6/10;흑갈|7.5YR 2/2;계란색|7.5YR 8/4;세피아|10YR 2/2;크림색|2.5Y 9/2;해바라기색|2.5Y 8/14;금발색|2.5Y 7/6;모래색|2.5Y 7/2;청동색|2.5Y 4/4;바나나색|5Y 8/12;겨자색|5Y 7/10;레몬색|7.5Y 8.5/12;황록|10Y 6/10;올리브색|10Y 4/6;카키색|2.5Y 5/4;쑥색|5GY 4/4;올리브 그린|5GY 3/4;옥색|7.5G 8/6;에메랄드 그린|5G 5/8;상록수색|10G 3/8;피콕 그린|7.5BG 3/8;물색|5B 7/6;하늘색|7.5B 7/8;세룰리안 블루|7.5B 4/10;스카이 그레이|10B 8/2;비둘기색|5PB 6/2;코발트 블루|5PB 3/10;남색|5PB 2/6;라벤더색|7.5PB 7/6;라일락색|5P 8/4;포도색|5P 3/6;진달래색|7.5RP 5/12;벚꽃색|2.5R 9/2;포도주색|10RP 2/8;흰눈색|N9.25;은회색|N8.5;목탄색|N2;먹색|N1.25;
주홍|10R 5/14;적갈|10R 3/10;주황|2.5YR 6/14;당근색|2.5YR 6/12;초콜릿색|5YR 2/2;귤색|7.5YR 7/14;커피색|7.5YR 3/4;황토색|10YR 6/10;황갈|10YR 5/10;베이지|2.5Y 8.5/4;상아색|5Y 9/2;우유색|5Y 9/1;개나리색|5Y 8.5/14;풀색|5GY 5/8;연두색|7.5GY 7/10;청록|10BG 3/8;시안|7.5B 6/10;바다색|10B 4/8;감색(紺色)|5PB 2/4;군청|7.5PB 2/8;보라|5P 3/10;진보라|5P 2/8;마젠타|5RP 5/14;자주|7.5RP 3/10;연분홍|10RP 8/6;분홍|10RP 7/8;로즈핑크|10RP 7/8;흰색|N9.5;회색|N5;검은색|N0.5`.split(/;\n?/).map(s => s.split('|'));
// CSS Color 4의 이름 있는 색. 뒤는 우리말로 읽거나 부르는 이름
const WEB = `red 빨강 ff0000;crimson 크림슨 dc143c;firebrick 파이어브릭 b22222;darkred 진한 빨강 8b0000;maroon 마룬 800000;indianred 인디언레드 cd5c5c;lightcoral 연한 산호색 f08080;salmon 연어색 fa8072;darksalmon 진한 연어색 e9967a;lightsalmon 연한 연어색 ffa07a;tomato 토마토 ff6347;orangered 주홍 ff4500;coral 코랄 ff7f50;pink 분홍(핑크) ffc0cb;lightpink 연분홍 ffb6c1;hotpink 핫핑크 ff69b4;deeppink 진한 분홍 ff1493;palevioletred 페일바이올렛레드 db7093;mediumvioletred 미디엄바이올렛레드 c71585;
orange 주황(오렌지) ffa500;darkorange 진한 주황 ff8c00;brown 갈색(브라운) a52a2a;saddlebrown 새들브라운 8b4513;sienna 시에나 a0522d;chocolate 초콜릿 d2691e;peru 페루 cd853f;sandybrown 샌디브라운 f4a460;burlywood 벌리우드 deb887;tan 탄 d2b48c;rosybrown 로지브라운 bc8f8f;
gold 골드(금색) ffd700;goldenrod 골든로드 daa520;darkgoldenrod 다크골든로드 b8860b;yellow 노랑 ffff00;lightyellow 연한 노랑 ffffe0;lemonchiffon 레몬시폰 fffacd;lightgoldenrodyellow 라이트골든로드옐로 fafad2;palegoldenrod 페일골든로드 eee8aa;khaki 카키(웹) f0e68c;darkkhaki 다크카키 bdb76b;moccasin 모카신 ffe4b5;peachpuff 피치퍼프 ffdab9;papayawhip 파파야휩 ffefd5;bisque 비스크 ffe4c4;navajowhite 나바호화이트 ffdead;wheat 밀색 f5deb3;blanchedalmond 블랜치드아몬드 ffebcd;cornsilk 콘실크 fff8dc;beige 베이지 f5f5dc;antiquewhite 앤티크화이트 faebd7;linen 리넨 faf0e6;oldlace 올드레이스 fdf5e6;
greenyellow 연두(그린옐로) adff2f;chartreuse 샤르트뢰즈 7fff00;lawngreen 론그린 7cfc00;lime 라임 00ff00;limegreen 라임그린 32cd32;green 초록 008000;darkgreen 진한 초록 006400;forestgreen 포레스트그린 228b22;seagreen 시그린 2e8b57;mediumseagreen 미디엄시그린 3cb371;lightgreen 연한 초록 90ee90;palegreen 민트그린(페일그린) 98fb98;springgreen 스프링그린 00ff7f;mediumspringgreen 미디엄스프링그린 00fa9a;darkseagreen 다크시그린 8fbc8f;yellowgreen 옐로그린 9acd32;olivedrab 올리브드래브 6b8e23;olive 올리브 808000;darkolivegreen 다크올리브그린 556b2f;mediumaquamarine 미디엄아쿠아마린 66cdaa;aquamarine 아쿠아마린 7fffd4;
teal 청록(틸) 008080;darkcyan 다크시안 008b8b;aqua 아쿠아 00ffff;cyan 시안 00ffff;lightcyan 라이트시안 e0ffff;turquoise 터키석색(터콰이즈) 40e0d0;mediumturquoise 미디엄터콰이즈 48d1cc;darkturquoise 다크터콰이즈 00ced1;paleturquoise 페일터콰이즈 afeeee;lightseagreen 라이트시그린 20b2aa;cadetblue 카데트블루 5f9ea0;powderblue 파우더블루 b0e0e6;lightblue 연한 파랑 add8e6;skyblue 하늘색(스카이블루) 87ceeb;lightskyblue 연한 하늘색 87cefa;deepskyblue 진한 하늘색 00bfff;
blue 파랑 0000ff;mediumblue 미디엄블루 0000cd;darkblue 진한 파랑 00008b;navy 남색(네이비) 000080;midnightblue 미드나이트블루 191970;royalblue 로열블루 4169e1;cornflowerblue 콘플라워블루 6495ed;dodgerblue 다저블루 1e90ff;steelblue 스틸블루 4682b4;lightsteelblue 라이트스틸블루 b0c4de;slateblue 슬레이트블루 6a5acd;mediumslateblue 미디엄슬레이트블루 7b68ee;darkslateblue 다크슬레이트블루 483d8b;
purple 보라(퍼플) 800080;indigo 인디고 4b0082;rebeccapurple 레베카퍼플 663399;blueviolet 블루바이올렛 8a2be2;darkviolet 다크바이올렛 9400d3;darkorchid 다크오키드 9932cc;mediumorchid 미디엄오키드 ba55d3;mediumpurple 미디엄퍼플 9370db;darkmagenta 다크마젠타 8b008b;magenta 마젠타 ff00ff;fuchsia 푸크시아 ff00ff;orchid 오키드 da70d6;violet 바이올렛 ee82ee;plum 플럼 dda0dd;thistle 엉겅퀴색 d8bfd8;lavender 라벤더 e6e6fa;
white 흰색 ffffff;snow 스노 fffafa;ivory 아이보리 fffff0;floralwhite 플로럴화이트 fffaf0;seashell 시셸 fff5ee;lavenderblush 라벤더블러시 fff0f5;mistyrose 미스티로즈 ffe4e1;honeydew 허니듀 f0fff0;mintcream 민트크림 f5fffa;azure 애저 f0ffff;aliceblue 앨리스블루 f0f8ff;ghostwhite 고스트화이트 f8f8ff;whitesmoke 화이트스모크 f5f5f5;gainsboro 게인즈버러 dcdcdc;lightgray 연한 회색 d3d3d3;silver 실버(은색) c0c0c0;darkgray 다크그레이 a9a9a9;gray 회색 808080;dimgray 딤그레이 696969;lightslategray 라이트슬레이트그레이 778899;slategray 슬레이트그레이 708090;darkslategray 다크슬레이트그레이 2f4f4f;black 검정 000000`.split(/;\n?/).map(s => { const p = s.split(' '); return [p[0], p.slice(1, -1).join(' '), '#' + p.at(-1)]; });

const cells = new Map();
for (const f of process.argv.slice(2).reverse()) for (const l of fs.readFileSync(f, 'utf8').split('\n').slice(1)) { const [h, v, c, x, y] = l.trim().split(/\s+/); if (y) cells.set(`${h} ${Number(v)} ${Number(c)}`, [Number(x), Number(y)]); }
const Y = v => (1.1914 * v - .22533 * v ** 2 + .23352 * v ** 3 - .020484 * v ** 4 + .00081939 * v ** 5) / 100;
const mul = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const BR = [[.8951, .2664, -.1614], [-.7502, 1.7135, .0367], [.0389, -.0685, 1.0296]], BACK = [[.9869929, -.1470543, .1599627], [.4323053, .5183603, .0492912], [-.0085287, .0400428, .9684867]];
const xyz = (x, y, Y) => [x * Y / y, Y, (1 - x - y) * Y / y], WC = xyz(.31006, .31616, 1), WD = xyz(.3127, .329, 1);
let out = 0;
function munsell(code) {
  const g = /^N([\d.]+)$/.exec(code), [, h, v, c] = g ? [] : /^(\S+) ([\d.]+)\/(\d+)$/.exec(code); let x = .31006, y = .31616, V = Number(g ? g[1] : v);
  if (!g) { const at = n => { const k = cells.get(`${h} ${n} ${Math.max(2, c)}`); if (!k) throw Error('자료에 없는 색: ' + code); return c === '1' ? [(k[0] + x) / 2, (k[1] + y) / 2] : k; }, a = at(Math.floor(V)), b = at(Math.ceil(V)), t = V - Math.floor(V); x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t; }
  const s = mul(BR, xyz(x, y, Y(V))), wc = mul(BR, WC), wd = mul(BR, WD), d = mul(BACK, s.map((n, i) => n * wd[i] / wc[i]));
  const lin = mul([[3.2404542, -1.5371385, -.4985314], [-.969266, 1.8760108, .041556], [.0556434, -.2040259, 1.0572252]], d);
  if (lin.some(n => n < -.002 || n > 1.002)) out++;
  return C.fit(C.linLab(lin));
}
const ks = KS.map(([n, m]) => [n, m, munsell(m)]);
fs.writeFileSync(path.join(__dirname, '../site/color-names.js'), `// 색 이름 자료. scripts/color-names.js가 만든다. 직접 고치지 않는다
(root => {
  // 한국 표준색 이름: [이름, 먼셀 값, 화면 색]
  const ks = ${JSON.stringify(ks)};
  // 웹 표준(CSS) 색 이름: [영어 이름, 우리말, 화면 색]
  const web = ${JSON.stringify(WEB)};
  // 표준은 아니지만 널리 쓰는 값. 버건디: Maerz·Paul의 1930년 색 사전, 차콜: ISCC-NBS
  const etc = [['burgundy', '버건디', '#800020'], ['charcoal', '차콜', '#36454f']];
  root.ColorNames = { ks, web, etc };
  if (typeof module !== 'undefined') module.exports = root.ColorNames;
})(globalThis);
`);
console.log(`표준색 ${ks.length}개(화면 범위 밖이라 맞춘 것 ${out}개), 웹 ${WEB.length}개`);
