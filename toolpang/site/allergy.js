// 근거: 식품표시광고법 시행규칙 별표 2. 현재 22종, 2028-01-01부터 참깨·들깨·아몬드·캐슈너트 추가.
(root => {
  // [이름, 찾는 말, 먼저 빼는 말(이름만 비슷한 것)]
  const NOW = [
    ['알류', /계란|달걀|메추리알|오리알|난백|난황|전란|액란|흰자|노른자|알류|마요네즈|머랭|에그/, /에그플랜트/g],
    ['우유', /우유|원유|분유|유청|유당|유단백|유지방|탈지유|유크림|유고형|웨이|WPC|WPI|카제인|카세인|버터|치즈|생크림|휘핑크림|사워크림|연유|요거트|요구르트|요플레|발효유|밀크|라떼|모[차짜][렐럴]라|체다|파마산|파르메산|파르미지아노|고르곤졸라|[카까]망베르|^브리$|리코타|마스카포네/i, /(땅콩|피넛|코코아|카카오|시어|아몬드|캐슈넛?|호두|잣)버터|버터(넛|헤드)|(코코넛|아몬드|귀리|오트|캐슈넛?|두유|소이)(밀크|우유|요거트|요구르트|치즈|생크림|휘핑크림)|밀크시슬|웨이퍼|탈지유채|(대두|콩|두)유(단백|지방)|식물성유지방/g],
    ['메밀', /메밀|모밀/], ['땅콩', /땅콩|피넛/],
    ['대두', /대두|두부|두유|유부|비지|메주|된장|간장|고추장|쌈장|춘장|청국장|^미소$|미소(국|페이스트|분말|소스)|낫토|템페|서리태|백태|콩/, /(땅|완두|강낭|병아리|렌틸|렌즈|작두|동부|까치|커피|카카오|코코아|녹두)콩|콩(팥|피)/g],
    ['밀', /밀$|밀가루|밀쌀|밀전분|밀단백|밀기울|밀배아|통밀|우리밀|소맥|맥분|글루텐|세몰리나|듀럼|빵가루|[중박강]력분/, /[메모호]밀|오트밀|카밀|글루텐(프리|무첨가|free)/gi],
    ['고등어', /고등어/], ['게', /^게$|게장|참게|게살|꽃게|대게|홍게|게엑기스|게추출|게분말|크랩/, /성게(장|살)?/g], ['새우', /새우|[쉬슈]림프|^대하(살|구이|찜)?$/, /닭새우/g],
    ['돼지고기', /돼지|돈육|돈지|돈피|돈골|돈사골|라드|삼겹|족발|제육|항정살|가브리살|갈매기살|돈[까가]스|돈카츠|포크/, /돼지감자|우삼겹/g], ['복숭아', /복숭아|황도|백도|피치/], ['토마토', /토마토|케[첩찹챱]/], ['아황산류', /아황산|이산화황/],
    ['호두', /호두|월넛/], ['닭고기', /닭|계육|치킨|삼계/, /닭새우/g], ['쇠고기', /쇠고기|소고기|우육|우지|우골|한우|사골|우삼겹|차돌|^양지|소갈비|LA갈비|소불고기|비프/i, /(돼지|돈)사골|돼지LA갈비|채소(갈비|불고기)/gi], ['오징어', /오징어/],
    ['조개류', /조개|바지락|홍합|담치|전복|가리비|꼬막|재첩|^관자|굴$|굴(소스|농축|추출|엑기스|분말|젓)/, /동굴/g], ['잣', /^잣|잣$|잣가루/]
  ];
  const LATER = [['참깨', /참깨|참깻|참기름|깨소금|통깨|볶[음은]깨|타히니/], ['들깨', /들깨|들깻|들기름/], ['아몬드', /아몬드/], ['캐슈너트', /캐슈/]];
  // [찾는 말, 물을 것, 이미 이 이름으로 찾았으면 묻지 않는다]
  const ASK = [[/젤라틴/, '젤라틴: 돼지인지 소인지'], [/레시틴/, '레시틴: 대두나 달걀에서 나왔는지'], [/간장|된장|고추장|쌈장|춘장|^미소/, '장류: 밀이 들어 있는지'], [/두반장/, '두반장: 대두와 밀이 들어 있는지'], [/목살|목심|앞다리|뒷다리|사태|안심|등심|갈비|불고기|다짐육|분쇄육|^고기$/, '고기: 돼지·소·닭 가운데 무엇인지', ['돼지고기', '쇠고기', '닭고기']], [/국수|소면|우동|라면|파스타|스파게티|만두|식빵|빵$|과자|쿠키|크래커|튀김가루|부침가루|믹스|면$/, '면·빵·가루류: 밀, 달걀, 우유, 대두가 들어 있는지'], [/식물성유지|식용유|쇼트닝|마아?가린/, '기름류: 대두나 우유가 들어 있는지'], [/어묵|맛살|크래미|햄|소시지|베이컨|육포/, '가공육·어묵: 어떤 고기와 부재료를 썼는지'], [/시즈닝|복합조미|소스|육수|엑기스|추출물|농축액/, '소스·조미료: 세부 원재료'], [/크림|초콜릿|초코/, '크림·초콜릿: 우유나 대두가 들어 있는지'], [/흑임자|검은깨|흑깨/, '검은깨: 참깨로 보고 표시할지'], [/말린|건조|건포도|와인/, '말린 과일·와인: 아황산류를 썼는지']];
  const hit = (p, [, re, not]) => re.test(not ? p.replace(not, '') : p);
  // 물어볼 것이 없는 흔한 재료와 원산지. 이 밖에 아무 데도 걸리지 않은 재료는 '이름으로 못 알아본 재료'로 보여 준다
  const PLAIN = /^(물|정제수|(천일|정제|구운|꽃)?소금|천일염|정제염|(백|황|흑|갈색|유기농)?설탕|멥?쌀|찹쌀|쌀가루|멥쌀가루|찹쌀가루|국산|국내산|원양산|수입산?|외국산|(미국|호주|뉴질랜드|중국|캐나다|베트남|태국|러시아|브라질|독일|프랑스|스페인|이탈리아|덴마크|네덜란드|칠레|인도|일본|말레이시아|노르웨이)산?)$/;
  const SHELL = [['굴', /굴$|굴(소스|농축|추출|엑기스|분말|젓)/], ['전복', /전복/], ['홍합', /홍합|담치/]];
  const scan = text => {
    const parts = text.split(/[,，·ㆍ;:/()\[\]{}<>+&\n]+/).map(s => s.replace(/[\d.]+\s*%?/g, '').replace(/\s+/g, '')).filter(Boolean), why = {};
    const find = list => list.filter(x => { const got = [...new Set(parts.filter(p => hit(p, x)))]; if (got.length) why[x[0]] = got; return got.length; }).map(x => x[0]), asks = (p, [re, , not]) => re.test(p) && !(not || []).some(n => why[n]?.includes(p));
    const names = find(NOW), later = find(LATER), shell = SHELL.filter(x => (why.조개류 || []).some(p => x[1].test(p))).map(x => x[0]);
    return { empty: !parts.length, names, now: names.map(n => n === '조개류' && shell.length ? `조개류(${shell.join(', ')})` : n), later, why, ask: ASK.filter(x => parts.some(p => asks(p, x))).map(x => x[1]), left: [...new Set(parts)].filter(p => !PLAIN.test(p) && ![...NOW, ...LATER].some(x => hit(p, x)) && !ASK.some(x => asks(p, x))) };
  };
  /** 표시 문구. on: 손으로 더하거나 뺀 것 {이름: true|false}, soon: 2028년 4종도 넣을지, mixed: 섞일 수 있는 것 */
  function phrase(a, { on = {}, soon = false, mixed = [] } = {}) {
    const all = [...NOW, ...LATER].map(x => x[0]), has = n => on[n] ?? (a.names.includes(n) || (soon && a.later.includes(n))), list = all.filter(has).map(n => a.now[a.names.indexOf(n)] || n);
    const maybe = all.filter(n => mixed.includes(n) && !has(n));
    return { list, main: list.length ? list.join(', ') + ' 함유' : '', maybe: maybe.length ? maybe.join(', ') + ' 혼입 가능성 있음' : '' };
  }
  const api = { NOW, LATER, scan, phrase };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), L = root.Label, on = {}, mixed = new Set(), ALL = [...NOW, ...LATER].map(x => x[0]), FACE = '"Pretendard Variable", Pretendard, sans-serif', PT = 25.4 / 72, D = 23.622; // D: 600dpi에서 1mm의 점 수
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const chips = (box, act) => { box.append(...ALL.map(n => { const b = el('button', 'ds-button ds-button--small ds-button--secondary', n); b.type = 'button'; b.dataset.n = n; b.addEventListener('click', () => { act(n, b); run(); }); return b; })); return n => box.querySelector(`[data-n="${n}"]`); };
    let a, p;
    const pick = chips($('pick'), (n, b) => { on[n] = b.getAttribute('aria-pressed') !== 'true'; }), mix = chips($('mix'), n => mixed.has(n) ? mixed.delete(n) : mixed.add(n));
    const TONES = { black: ['#111111', '#ffffff'], white: ['#ffffff', '#111111'], yellow: ['#ffe27a', '#111111'] }, wide = () => Number($('w').value);
    function draw() {
      const c = $('cv'), x = c.getContext('2d'), W = wide() * D, px = 10 * PT * D, pad = px * .7, F = b => `${b} ${px}px ${FACE}`, [back, ink] = TONES[$('look').value], step = px * 1.4; x.font = F(700);
      const top = L.wrap(x, p.main, W - pad * 2); x.font = F(500); const low = p.maybe ? L.wrap(x, p.maybe, W - pad * 2) : [], h1 = top.length ? top.length * step + pad * 1.4 : 0, h2 = low.length ? low.length * step + pad * (h1 ? 1 : 1.4) : 0; c.width = Math.round(W); c.height = Math.round(h1 + h2);
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = back; x.fillRect(0, 0, c.width, h1); x.textBaseline = 'middle'; x.fillStyle = ink; x.font = F(700); top.forEach((t, i) => x.fillText(t, pad, pad * .7 + step * (i + .52)));
      x.fillStyle = '#111111'; x.font = F(500); low.forEach((t, i) => x.fillText(t, pad, h1 + pad * (h1 ? .5 : .7) + step * (i + .52))); x.strokeStyle = '#111111'; x.lineWidth = D * .25; x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, c.width - x.lineWidth, c.height - x.lineWidth);
      c.style.width = wide() * 5 + 'px'; c.setAttribute('aria-label', [p.main, p.maybe].filter(Boolean).join(' '));
    }
    async function run() {
      a = scan($('ig').value); p = phrase(a, { on, soon: $('soon').checked, mixed: [...mixed] }); const any = p.main || p.maybe, picked = ALL.filter(n => p.list.some(t => t.split('(')[0] === n));
      for (const n of ALL) { pick(n).setAttribute('aria-pressed', picked.includes(n)); mix(n).setAttribute('aria-pressed', mixed.has(n) && !picked.includes(n)); mix(n).disabled = picked.includes(n); }
      $('mix-say').textContent = p.maybe ? p.maybe.split(', ').length + '가지' : ''; $('pick-say').textContent = picked.length + '가지'; $('soon-box').hidden = !a.later.length;
      $('none').hidden = !!any; $('none').textContent = a.empty ? '원재료를 넣어 주세요' : '이름으로 찾은 표시 대상이 없어요'; $('acts').hidden = $('cv').hidden = !any; $('main').textContent = p.main; $('maybe').textContent = p.maybe; $('main').hidden = !p.main; $('maybe').hidden = !p.maybe;
      $('why').replaceChildren(...picked.map(n => { const r = el('div'); r.append(el('dt', '', n), el('dd', '', (a.why[n] || ['직접 고름']).join(', '))); return r; }));
      const late = a.later.filter(n => !picked.includes(n)); $('later').hidden = !late.length; $('later').lastElementChild.textContent = late.join(', ');
      const ask = [...a.ask, ...(picked.includes('아황산류') ? ['아황산류: 최종 제품 1kg당 10mg 이상일 때만 표시해요'] : [])]; $('ask').hidden = !ask.length; $('ask').lastElementChild.replaceChildren(...ask.map(t => el('li', '', t)));
      $('left').hidden = !a.left.length; $('left-say').textContent = a.left.join(', ');
      if (!any) return; try { await document.fonts.load(`700 20px ${FACE}`, p.main + p.maybe); } catch (e) {} draw();
    }
    document.querySelector('form').addEventListener('input', run);
    const act = (id, go) => $(id).addEventListener('click', async () => { $('status').textContent = ''; try { await go($(id)); } catch (e) { console.error(e); $('status').textContent = '만들지 못했어요. 다시 눌러 주세요.'; } }), png = () => L.png($('cv'), wide());
    act('cp', async b => { let ok = true; try { await navigator.clipboard.writeText([p.main, p.maybe].filter(Boolean).join('\n')); } catch (e) { ok = false; } L.say(b, ok ? '복사했어요' : '복사 안 됨'); });
    act('keep', async () => L.save(await png(), '알레르기 표시.png')); act('pic', async b => L.say(b, await L.copy(png) ? '복사했어요' : '복사 안 됨')); act('print', () => L.print([$('cv')], wide(), wide() * $('cv').height / $('cv').width));
    addEventListener('pageshow', run); run();
  };
  root.Allergy = api;
})(globalThis);
