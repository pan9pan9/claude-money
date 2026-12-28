// 단위 변환기의 셈과 글 알아듣기. k는 그 갈래의 기본 단위로 바꾸는 수(정의 값), 온도와 연비처럼 곱하기로 안 되는 것은 to·from
(root => {
  const FT = .3048, IN = .0254, MI = 1609.344, LB = 453.59237, GAL = 3.785411784, UKGAL = 4.54609, G0 = 9.80665, PY = 400 / 121, JA = 10 / 33, HOP = 2401 / 13310;
  // [이름표, 기호, 바꾸는 수, 알아듣는 말들]. 앞의 것이 먼저 보인다
  const GROUPS = {
    area: { name: '넓이', from: 'py', units: {
      m2: ['제곱미터', '㎡', 1, '㎡ m2 m² m^2 제곱미터 제곱m 평방미터 헤베 sqm sq.m'], py: ['평', '평', PY, '평 평수 평형 py pyeong'], ft2: ['제곱피트', 'ft²', FT ** 2, 'ft² ft2 ft^2 제곱피트 평방피트 sqft sq.ft'], ac: ['에이커', 'ac', 43560 * FT ** 2, 'ac acre acres 에이커'], ha: ['헥타르', 'ha', 1e4, 'ha 헥타르 hectare hectares'], a: ['아르', 'a', 100, 'a 아르'],
      km2: ['제곱킬로미터', 'km²', 1e6, 'km² ㎢ km2 km^2 제곱킬로미터 평방킬로미터'], cm2: ['제곱센티미터', 'cm²', 1e-4, 'cm² ㎠ cm2 cm^2 제곱센티미터 제곱센티'], in2: ['제곱인치', 'in²', IN ** 2, 'in² in2 in^2 제곱인치 sqin'], yd2: ['제곱야드', 'yd²', (3 * FT) ** 2, 'yd² yd2 yd^2 제곱야드 sqyd'], mi2: ['제곱마일', 'mi²', MI ** 2, 'mi² mi2 mi^2 제곱마일 sqmi'], danbo: ['단보 (300평)', '단보', 300 * PY, '단보'], jeongbo: ['정보 (3,000평)', '정보', 3000 * PY, '정보 정보면적'] } },
    length: { name: '길이', from: 'inch', units: {
      cm: ['센티미터', 'cm', .01, 'cm ㎝ 센티미터 센치미터 센티 센치 centimeter centimeters'], m: ['미터', 'm', 1, 'm 미터 meter meters metre'], inch: ['인치', 'in', IN, 'in inch inches 인치 " ″ ”'], ft: ['피트', 'ft', FT, "ft feet foot 피트 ' ′ ’"], mm: ['밀리미터', 'mm', .001, 'mm ㎜ 밀리미터 밀리'], km: ['킬로미터', 'km', 1000, 'km ㎞ 킬로미터 kilometer kilometers'], yd: ['야드', 'yd', 3 * FT, 'yd yard yards 야드'], mi: ['마일', 'mi', MI, 'mi mile miles 마일'], nmi: ['해리', 'nmi', 1852, 'nmi 해리'], ja: ['자', '자', JA, '자 척'], chi: ['치', '치', JA / 10, '치 촌'], um: ['마이크로미터', 'µm', 1e-6, 'um µm μm ㎛ 마이크로미터 미크론'], nm: ['나노미터', 'nm', 1e-9, 'nm 나노미터 나노'] } },
    weight: { name: '무게', from: 'lb', units: {
      kg: ['킬로그램', 'kg', 1000, 'kg ㎏ 킬로그램 킬로 키로 키로그램 kilogram kilograms'], g: ['그램', 'g', 1, 'g 그램 그람 gram grams'], lb: ['파운드', 'lb', LB, 'lb lbs pound pounds 파운드'], oz: ['온스', 'oz', LB / 16, 'oz ounce ounces 온스'], geun: ['근 (600g)', '근', 600, '근'], don: ['돈', '돈', 3.75, '돈'], nyang: ['냥 (10돈)', '냥', 37.5, '냥'], gwan: ['관', '관', 3750, '관'], t: ['톤', 't', 1e6, 't 톤 ton tons tonne tonnes'], mg: ['밀리그램', 'mg', .001, 'mg ㎎ 밀리그램'], ozt: ['트로이온스 (금·은)', 'oz t', 31.1034768, 'ozt 트로이온스'], ct: ['캐럿', 'ct', .2, 'ct carat 캐럿 캐럴'], st: ['스톤', 'st', LB * 14, 'st stone 스톤'], uston: ['미국 톤', 'US ton', LB * 2000, 'uston 미국톤'] } },
    volume: { name: '부피', from: 'gal', units: {
      l: ['리터', 'L', 1, 'l ℓ 리터 liter liters litre'], ml: ['밀리리터', 'mL', .001, 'ml ㎖ cc 씨씨 밀리리터 cm³ cm3 ㎤ 시시'], gal: ['갤런 (미국)', 'gal', GAL, 'gal gallon gallons 갤런'], cup: ['컵 (200mL)', '컵', .2, '컵'], doe: ['되', '되', HOP * 10, '되 됫박'], mal: ['말', '말', HOP * 100, '말'], hop: ['홉', '홉', HOP, '홉'], floz: ['액량 온스 (미국)', 'fl oz', GAL / 128, 'floz 액량온스 fl.oz'], uscup: ['컵 (미국)', 'cup', GAL / 16, 'cup cups 미국컵'], tbsp: ['큰술 (15mL)', '큰술', .015, 'tbsp 큰술 테이블스푼 T 밥숟가락'], tsp: ['작은술 (5mL)', '작은술', .005, 'tsp 작은술 티스푼'], m3: ['세제곱미터', 'm³', 1000, 'm³ ㎥ m3 m^3 세제곱미터 입방미터 루베'], dl: ['데시리터', 'dL', .1, 'dl 데시리터'], ukgal: ['갤런 (영국)', 'UK gal', UKGAL, 'ukgal 영국갤런'], qt: ['쿼트 (미국)', 'qt', GAL / 4, 'qt quart quarts 쿼트'], pt: ['파인트 (미국)', 'pt', GAL / 8, 'pt pint pints 파인트'], bbl: ['배럴 (석유)', 'bbl', GAL * 42, 'bbl barrel barrels 배럴'], seom: ['섬', '섬', HOP * 1000, '섬'], ft3: ['세제곱피트', 'ft³', (FT * 10) ** 3, 'ft³ ft3 ft^3 세제곱피트 입방피트'] } },
    temp: { name: '온도', from: 'f', signed: true, units: { c: ['섭씨', '°C', [v => v, v => v], '°c ℃ c 도 섭씨 celsius'], f: ['화씨', '°F', [v => (v - 32) / 1.8, v => v * 1.8 + 32], '°f ℉ f 화씨 fahrenheit'], k: ['켈빈', 'K', [v => v - 273.15, v => v + 273.15], 'k 켈빈 kelvin'] } },
    speed: { name: '속도', from: 'mph', units: { kmh: ['시속 킬로미터', 'km/h', 1 / 3.6, 'km/h ㎞/h kmh kph 시속킬로미터'], ms: ['초속 미터', 'm/s', 1, 'm/s ㎧ mps 초속미터'], mph: ['시속 마일', 'mph', MI / 3600, 'mph mi/h 시속마일'], kn: ['노트', 'kn', 1852 / 3600, 'kn kt knot knots 노트'], fts: ['초속 피트', 'ft/s', FT, 'ft/s fps'] } },
    data: { name: '데이터', from: 'gb', units: { mb: ['메가바이트', 'MB', 1e6, 'MB 메가바이트 메가'], gb: ['기가바이트', 'GB', 1e9, 'GB 기가바이트 기가'], tb: ['테라바이트', 'TB', 1e12, 'TB 테라바이트 테라'], kb: ['킬로바이트', 'KB', 1e3, 'KB kB 킬로바이트'], b: ['바이트', 'B', 1, 'B byte bytes 바이트'], mib: ['메비바이트', 'MiB', 2 ** 20, 'MiB 메비바이트'], gib: ['기비바이트', 'GiB', 2 ** 30, 'GiB 기비바이트'], tib: ['테비바이트', 'TiB', 2 ** 40, 'TiB 테비바이트'], kib: ['키비바이트', 'KiB', 2 ** 10, 'KiB 키비바이트'], pb: ['페타바이트', 'PB', 1e15, 'PB 페타바이트'], bit: ['비트', 'bit', 1 / 8, 'bit bits 비트'], mbit: ['메가비트', 'Mb', 1e6 / 8, 'Mb Mbit 메가비트'], gbit: ['기가비트', 'Gb', 1e9 / 8, 'Gb Gbit 기가비트'] } },
    press: { name: '압력', from: 'psi', units: { bar: ['바', 'bar', 1e5, 'bar 바'], psi: ['프사이', 'psi', LB / 1000 * G0 / IN ** 2, 'psi 프사이'], kpa: ['킬로파스칼', 'kPa', 1e3, 'kpa 킬로파스칼'], kgf: ['제곱센티미터당 킬로그램힘', 'kgf/cm²', G0 * 1e4, 'kgf/cm² kgf/cm2 kg/cm² kg/cm2'], atm: ['표준 기압', 'atm', 101325, 'atm 기압'], mmhg: ['수은주 밀리미터', 'mmHg', 101325 / 760, 'mmhg torr 토르'], mpa: ['메가파스칼', 'MPa', 1e6, 'mpa 메가파스칼'], hpa: ['헥토파스칼', 'hPa', 100, 'hpa mbar 헥토파스칼 밀리바'], pa: ['파스칼', 'Pa', 1, 'pa 파스칼'] } },
    fuel: { name: '연비', from: 'mpg', units: { kml: ['리터당 킬로미터', 'km/L', [v => v, v => v], 'km/l ㎞/l ㎞/ℓ km/ℓ kmpl'], l100: ['100km당 리터', 'L/100km', [v => 100 / v, v => 100 / v], 'l/100km ℓ/100km'], mpg: ['갤런당 마일 (미국)', 'mpg', [v => v * MI / 1000 / GAL, v => v * GAL / MI * 1000], 'mpg'], ukmpg: ['갤런당 마일 (영국)', 'UK mpg', [v => v * MI / 1000 / UKGAL, v => v * UKGAL / MI * 1000], 'ukmpg'] } },
    time: { name: '시간', from: 'h', units: { min: ['분', '분', 60, '분 min mins minute minutes'], h: ['시간', '시간', 3600, '시간 h hr hrs hour hours'], day: ['일', '일', 86400, '일 day days 하루'], s: ['초', '초', 1, '초 s sec secs second seconds'], week: ['주', '주', 604800, '주 주일 week weeks'], year: ['년 (365일)', '년', 31536000, '년 year years'], ms2: ['밀리초', 'ms', .001, 'ms 밀리초'] } },
    energy: { name: '에너지', from: 'kcal', units: { kcal: ['킬로칼로리', 'kcal', 4184, 'kcal 킬로칼로리 칼로리'], kj: ['킬로줄', 'kJ', 1e3, 'kj 킬로줄'], j: ['줄', 'J', 1, 'j 줄 joule'], kwh: ['킬로와트시', 'kWh', 3.6e6, 'kwh 킬로와트시'], wh: ['와트시', 'Wh', 3600, 'wh 와트시'], btu: ['영국 열량 단위', 'BTU', 1055.05585262, 'btu'], cal: ['칼로리', 'cal', 4.184, 'cal'] } },
    power: { name: '일률', from: 'ps', units: { kw: ['킬로와트', 'kW', 1e3, 'kw 킬로와트'], ps: ['마력 (PS)', 'PS', 75 * G0, 'ps 마력'], hp: ['마력 (hp)', 'hp', 550 * FT * LB / 1000 * G0, 'hp'], w: ['와트', 'W', 1, 'w 와트 watt'] } }
  };
  // 답으로 크게 보일 짝. 없으면 갈래의 첫 단위(그것이 바꿀 단위면 둘째)
  const PAIR = { m2: 'py', py: 'm2', ft2: 'py', ac: 'py', ha: 'py', cm: 'inch', inch: 'cm', ft: 'cm', m: 'ft', km: 'mi', mi: 'km', yd: 'm', ja: 'cm', chi: 'cm', mm: 'inch', kg: 'lb', lb: 'kg', g: 'oz', oz: 'g', geun: 'g', don: 'g', nyang: 'g', gwan: 'kg', ozt: 'g', ct: 'g', l: 'gal', gal: 'l', ml: 'floz', floz: 'ml', cup: 'ml', uscup: 'ml', tbsp: 'ml', tsp: 'ml', hop: 'ml', c: 'f', f: 'c', kmh: 'mph', mph: 'kmh', ms: 'kmh', kn: 'kmh', gb: 'gib', gib: 'gb', mb: 'mib', mib: 'mb', tb: 'gib', psi: 'bar', bar: 'psi', kml: 'mpg', mpg: 'kml', l100: 'kml', h: 'min', min: 'h', s: 'min', day: 'h', week: 'day', year: 'day', kcal: 'kj', kj: 'kcal', kwh: 'kcal', ps: 'kw', hp: 'kw', kw: 'ps' };
  const U = {}, WORD = new Map(), LOW = new Map();
  for (const g in GROUPS) for (const id in GROUPS[g].units) { const [name, sign, k, words] = GROUPS[g].units[id], f = Array.isArray(k) ? k : null; U[id] = { id, group: g, name, sign, to: f ? f[0] : v => v * k, from: f ? f[1] : v => v / k, k: f ? null : k }; for (const w of words.split(' ')) { WORD.set(w, id); if (!LOW.has(w.toLowerCase())) LOW.set(w.toLowerCase(), id); } }
  const pair = id => PAIR[id] || Object.keys(GROUPS[U[id].group].units).find(x => x !== id);
  const convert = (v, a, b) => a === b ? v : U[b].from(U[a].to(v));

  // 1000 이상은 소수 둘째 자리, 그 아래는 유효 숫자 n개. 아주 크거나 작으면 10의 거듭제곱
  function show(v, n = 7) {
    if (!Number.isFinite(v)) return ''; const a = Math.abs(v); if (!a) return '0'; if (a >= 1e15 || a < 1e-6) { const [m, e] = v.toExponential(4).split('e'); return `${Number(m)}e${Number(e)}`; }
    const d = a >= 1000 ? 2 : Math.min(12, Math.max(0, n - 1 - Math.floor(Math.log10(a)))); return Number(v.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d });
  }
  const number = t => { const s = String(t).replace(/[,\s]/g, '').replace(/[−–]/g, '-'); return /^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : null; };

  // 말을 단위 이름과 수로 쪼갠다. 긴 이름부터 찾고, 영어 단위는 뒤에 글자가 이어지면 아니다
  const NAMES = [...LOW.keys()].sort((a, b) => b.length - a.length);
  const NUM = /^(\d+(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)(?:\s+(\d+)\/(\d+)|\/(\d+)(?![\d]))?\s*(천만|백만|십만|억|만|천|백)?/;
  function tokens(text) {
    let s = text.trim().replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4').replace(/[−–]/g, '-')
      .replace(/(sq|cu)[\s.]*(ft|in|yd|mi|m)\b\.?/gi, (_, a, b) => b + (a.toLowerCase() === 'sq' ? '2' : '3')).replace(/square (feet|foot)/gi, 'ft2').replace(/square meters?/gi, 'm2').replace(/fl\.?\s*oz/gi, 'floz').replace(/oz\s*t\b/gi, 'ozt').replace(/(uk|us)\s+(gal|mpg|ton)/gi, (_, a, b) => (a.toLowerCase() === 'uk' ? 'uk' : /ton/i.test(b) ? 'us' : '') + b).replace(/트로이\s+온스/g, '트로이온스').replace(/영국\s+갤런/g, '영국갤런')
      .replace(/(화씨|섭씨)\s*(영하\s*)?(-?[\d.,]+)\s*도?/g, (_, a, m, n) => (m ? '-' : '') + n + (a === '화씨' ? '°F' : '°C')).replace(/영하\s*([\d.]+)/g, '-$1').replace(/(시속|초속)\s*([\d.,]+)\s*(킬로미터|킬로|키로|km|㎞|마일|미터|m)(?![/a-z])/gi, (_, a, n, u) => n + (a === '시속' ? /마일/.test(u) ? 'mph' : 'km/h' : 'm/s'));
    const out = [];
    while (s) {
      const c = s[0]; if (/\s/.test(c)) { s = s.trimStart(); continue; }
      const minus = /^[-+]\s*[\d.]/.test(s) && (!out.length || out.at(-1).x), m = NUM.exec(minus ? s.replace(/^[-+]\s*/, '') : s);
      if (m) { let v = Number(m[1].replace(/,/g, '')); if (m[2]) v += m[2] / m[3]; if (m[4]) v /= m[4]; v *= { 억: 1e8, 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3, 백: 100 }[m[5]] || 1; if (minus && c === '-') v = -v; s = (minus ? s.replace(/^[-+]\s*/, '') : s).slice(m[0].length); const last = out.at(-1); if (last?.big && m[5] === undefined || last?.n !== undefined && last.big) { last.n += v; last.big = !!m[5]; } else out.push({ n: v, big: !!m[5] }); continue; }
      const low = s.toLowerCase(), w = NAMES.find(w => low.startsWith(w) && !(/[a-z]$/.test(w) && /^[a-z]/.test(low.slice(w.length))) && !(w.length === 1 && /^[a-z]$/.test(w) && /^[²³^\d/]/.test(low.slice(1))));
      if (w && !(w === '도' && !out.some(o => o.n !== undefined))) { const raw = s.slice(0, w.length); out.push({ u: WORD.get(raw) || LOW.get(w), word: raw }); s = s.slice(w.length); continue; }
      const x = /^(x|×|\*|곱하기)(?=[\s\d.])/i.exec(s); if (x) { out.push({ x: true }); s = s.slice(x[0].length); continue; }
      if (/^반(?![가-힣])/.test(s) && out.at(-1)?.u) { out.push({ half: true }); s = s.slice(1); continue; }
      const skip = /^([a-z]+|[가-힣]+?(?=[\d\s]|$)|.)/i.exec(s); s = s.slice(skip[0].length); // to, 는, 몇, → 같은 말은 버린다
    }
    return out;
  }
  // 글 → { value, unit, target, size: [가로, 세로] }. 모르면 null
  function read(text) {
    const t = tokens(text), cross = t.findIndex(x => x.x);
    if (cross > 0) {
      const l = t.slice(0, cross), r = t.slice(cross + 1), n1 = l.find(x => x.n !== undefined), n2 = r.find(x => x.n !== undefined), at = r.indexOf(n2), u2 = r[at + 1]?.u, u1 = l[l.indexOf(n1) + 1]?.u || u2;
      if (n1 && n2) { const a = u1 || 'm', b = u2 || a; if (U[a].group !== 'length' || U[b].group !== 'length') return null; const goal = r.slice(at + 2).filter(x => x.u && U[x.u].group === 'area').at(-1)?.u, w = convert(n1.n, a, 'm'), h = convert(n2.n, b, 'm'); return { value: w * h, unit: 'm2', target: goal && goal !== 'm2' ? goal : 'py', size: [n1.n, a, n2.n, b] }; }
    }
    const parts = [], rest = []; let half = false;
    for (let i = 0; i < t.length; i++) { if (t[i].n !== undefined && t[i + 1]?.u) { parts.push([t[i].n, t[i + 1].u]); i++; } else if (t[i].u) rest.push(t[i].u); else if (t[i].half && parts.length) half = true; else if (t[i].n !== undefined) parts.push([t[i].n, null]); }
    // 5'7처럼 뒤에 단위가 빠진 것은 인치
    if (parts.length === 2 && parts[0][1] === 'ft' && !parts[1][1]) parts[1][1] = 'inch';
    if (!parts.length) { if (!rest.length) return null; parts.push([1, rest.shift()]); }
    if (!parts[0][1]) { if (!rest.length) return parts.length === 1 ? { value: parts[0][0], unit: null, target: null } : null; parts[0][1] = rest.shift(); }
    // '2 oz'가 갤런이나 리터와 함께 쓰이면 액량 온스
    const near = rest.at(-1); if (parts[0][1] === 'oz' && near && U[near].group === 'volume') parts[0][1] = 'floz'; const first = parts[0][1], g = U[first].group;
    let v = parts[0][0]; if (half) v += .5; for (const [n, u] of parts.slice(1)) if (u && U[u].group === g && !['temp', 'fuel'].includes(g)) v += (parts[0][0] < 0 ? -1 : 1) * convert(n, u, first);
    let goal = rest.filter(x => U[x].group === g && x !== first).at(-1); if (!goal && near === 'oz' && g === 'volume') goal = 'floz';
    return { value: v, unit: first, target: goal || null, sum: parts.length > 1 ? parts : null };
  }
  const api = { GROUPS, U, pair, convert, show, number, read };
  if (typeof module === 'object') module.exports = api; else root.Unit = api;
})(globalThis);
