// 한글 주소를 알아듣고 영문주소로 쓴다. 자료는 site/juso(행정안전부), 접고 펴는 법은 address-data.js, 자료에 없는 이름은 roman.js.
// 표기는 주소정보누리집의 영문주소와 같다: 46-2 Hwayang-ro 24beon-gil, Paldal-gu, Suwon-si, Gyeonggi-do. 지하 175는 B175
if (typeof module !== 'undefined') { globalThis.Roman = require('./roman.js'); globalThis.AddressData = require('./address-data.js'); }
const Address = (() => {
  // 짧게 쓰거나 옛 이름으로 쓰는 시도. 광주와 전남은 하나가 됐고, 인천의 중구·동구·서구는 이름이 바뀌었다(2026년 11월 자료)
  const SIDO = { 서울특별시: '서울 서울시', 부산광역시: '부산 부산시', 대구광역시: '대구 대구시', 인천광역시: '인천 인천시', 대전광역시: '대전 대전시', 울산광역시: '울산 울산시', 세종특별자치시: '세종 세종시', 경기도: '경기', 강원특별자치도: '강원 강원도', 충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북 전라북도', 전남광주통합특별시: '전남 전라남도 광주 광주시 광주광역시 전남광주', 경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주 제주도' };
  const OLD = { 제물포구: ['중구', '동구'], 영종구: ['중구'], 서해구: ['서구'], 검단구: ['서구'] };
  const ROAD = /(로|길|거리)$/, LOT = /(읍|면|동|리|가|로)$/, PLACE = /(특별시|광역시|특별자치시|특별자치도|도|시|군|구|읍|면|동|리|가)$/;
  const number = t => { const m = t.match(/^(\d{1,5})(?:-(\d{1,5}))?$/); return m && +m[1] ? [+m[1], +(m[2] || 0)] : null; };

  // 글을 낱말로: 우편번호와 괄호를 떼고 쉼표는 빈칸으로
  function clean(text) {
    const notes = []; let zip = '', s = text.normalize('NFC').replace(/[\u00a0\u3000\t]/g, ' ').replace(/[－–—]/g, '-').replace(/[（]/g, '(').replace(/[）]/g, ')');
    s = s.replace(/^\s*(?:우편번호|우\s*\))?\s*[[(]?\s*(\d{5}|\d{3}-\d{3})\s*[\])]?[\s,]+(?=[가-힣])/, (_, z) => (zip = z, '')).replace(/\(([^()]*)\)/g, (_, n) => (notes.push(n.trim()), ' ')).replace(/[()]/g, ' ');
    s = s.replace(/^\s*(대한민국|한국)\s+/, '').replace(/(\d)\s*-\s*(\d)/g, '$1-$2').replace(/(\d)\s*번지(?=\s|,|$)/g, '$1');
    return { zip, notes, words: s.split(/[\s,]+/).filter(Boolean) };
  }

  // 시도·시군구·읍면동 낱말이 이 시군구와 얼마나 맞는지. miss는 맞지 않은 낱말
  function fit(area, sig, words) {
    const [si, name] = area.gu[sig], sido = area.sido[si][0], parts = name.split(' '), alias = SIDO[sido]?.split(' ') || [], emds = area.names(sig); let score = 0; const miss = [];
    for (const w of words) {
      const gwangju = /^광주/.test(w), old = si === area.merged && (gwangju ? parts[0].endsWith('구') : /^전/.test(w) ? !parts[0].endsWith('구') : true);
      if ((w === sido || alias.includes(w)) && (si !== area.merged || old)) score += 3;
      else if (parts.includes(w) || w === parts.join('') || w.length > 1 && parts.some(p => p.slice(0, -1) === w)) score += 4;
      else if (OLD[parts[0]]?.includes(w)) score += 3; else if (emds.has(w)) score += 2; else { miss.push(w); if (PLACE.test(w) || Object.values(SIDO).some(a => a.split(' ').includes(w))) score -= 2; }
    }
    return { score, miss };
  }

  // 붙여 쓴 '서울강남구테헤란로'에서 지역 이름을 떼어 낸다
  function unglue(area, word) { const out = []; let rest = word; for (let i = 0; i < 5; i++) { const p = area.heads.find(h => rest.length > h.length + 1 && rest.startsWith(h)); if (!p) break; out.push(p); rest = rest.slice(p.length); } return out.length ? [...out, rest] : [word]; }

  async function find(text, db) {
    const area = await db.area(), c = clean(text); if (!c.words.length) return { kind: 'empty' };
    for (const words of [c.words, c.words.flatMap(w => unglue(area, w))]) { const r = await road(words, c, area, db), l = !r || r.weak ? await lot(words, c, area, db) : null; if (r && !(r.weak && l)) return r; if (l) return l; }
    return typing(c.words, area, db);
  }

  async function road(W, c, area, db) {
    for (let i = 0; i < W.length; i++) for (let n = Math.min(3, W.length - i); n; n--) {
      const T = W.slice(i, i + n); if (n > 1 && /[시도군구읍면]$|^..$/.test(T[0]) && area.region(T[0]) || T.some((t, k) => k && /\d$/.test(T[k - 1]) && !/^(번|[가-하]?길)/.test(t))) continue;
      const m = T.join('').match(/^(.*?[^\d-])(\d{1,5}(?:-\d{1,5})?)?$/); if (!m) continue; let name = m[1], under = 0; if (m[2] && /.지하$/.test(name)) { under = 1; name = name.slice(0, -2); }
      if (!ROAD.test(name) && !(m[2] && name.length > 3)) continue; const all = (await db.roads(name)).get(name); if (!all) continue;
      const num = m[2] ? number(m[2]) : null; if (m[2] && !num || !num && /^\d가$/.test(W[i + n] || '')) continue; // '을지로 6가'는 길이 아니라 동
      const before = W.slice(0, i), marks = all.map(r => ({ ...r, ...fit(area, r.sig, before) })), top = Math.max(...marks.map(r => r.score)); let best = marks.filter(r => r.score === top);
      const weak = before.length > 0 && best[0].miss.length > 0; let homes = new Map(); // 적은 지역과 맞는 길이 없다
      if (num && best.length <= 24) { await Promise.all(best.map(async r => homes.set(r, (await db.homes(r.sig))(r.road, under, ...num)))); const here = best.filter(r => homes.get(r)); if (here.length) best = here; const dong = best.filter(r => homes.get(r) && [...before, ...c.notes].includes(area.emd[homes.get(r).emd]?.[0])); if (dong.length) best = dong; }
      const rest = W.slice(i + n).join(' '), base = { zip0: c.zip, notes: c.notes, rest, num, under, weak, miss: best[0].miss };
      if (!num) return { kind: 'number', name, list: best.map(r => ({ ko: place(area, r.sig), name, sig: r.sig })), ...base };
      if (new Set(best.map(r => r.sig + r.road)).size > 1) return { kind: 'pick', name, list: best.map(r => ({ ko: `${place(area, r.sig)}${homes.get(r) ? eup(area, homes.get(r).emd) : ''} ${name} ${under ? '지하' : ''}${num[0]}${num[1] ? '-' + num[1] : ''}`, sig: r.sig })).sort((a, b) => a.ko < b.ko ? -1 : 1), ...base };
      return whole(best[0], homes.get(best[0]), base, area, db);
    }
    return null;
  }
  const place = (area, sig) => [area.sido[area.gu[sig][0]][0], area.gu[sig][1]].filter(Boolean).join(' '), eup = (area, emd) => /(읍|면)$/.test(area.emd[emd]?.[0] || '') ? ' ' + area.emd[emd][0] : '';

  // 길과 번호가 정해졌다. 자료에 없는 번호면 길 전체의 우편번호와 읍면이 하나일 때만 쓴다
  async function whole(r, home, base, area, db) {
    let zip = home?.zip || '', emd = home?.emd || ''; if (!home) { const L = (await db.homes(r.sig)).road(r.road), one = k => new Set(L.map(h => h[k])).size === 1 ? L[0][k] : ''; zip = one('zip'); emd = one('emd'); }
    const no = `${base.num[0]}${base.num[1] ? '-' + base.num[1] : ''}`;
    return { ...base, kind: 'road', known: !!home, apt: !!home?.apt, zip, sig: r.sig, no: (base.under ? 'B' : '') + no, street: r.en || Roman.road(r.ko), emd, ...where(area, r.sig, emd), ko: `${place(area, r.sig)}${eup(area, emd)} ${r.ko} ${base.under ? '지하' : ''}${no}${emd && !eup(area, emd) && area.emd[emd][0] ? ` (${area.emd[emd][0]})` : ''}` };
  }
  function where(area, sig, emd) { const [si, , en] = area.gu[sig], town = eup(area, emd) ? area.emd[emd][1] : '', G = en.split(', ').filter(Boolean); return { town, gu: G.length > 1 ? G[0] : '', city: G.at(-1) || area.sido[si][1], state: area.sido[si][1], sejong: !G.length, merged: si === area.merged ? (/^(동|서|남|북|광산)구$/.test(area.gu[sig][1]) ? 'Gwangju' : 'Jeollanam-do') : '' }; }

  // 지번 주소: 역삼동 737, 남면 신산리 산 42-1
  async function lot(W, c, area, db) {
    for (let i = 0; i < W.length; i++) {
      const m = W[i].match(/^(.*?[^\d-]?)(산)?(\d{1,4}(?:-\d{1,4})?)?$/); let name = m?.[1], num = m?.[3], san = m?.[2] ? 1 : 0, used = 1; if (!name || !LOT.test(name) && !(LOT.test(W[i]) && (name = W[i], num = '', san = 0, true))) continue;
      if (!num && /^\d가$/.test(W[i + 1] || '')) { name += W[i + 1]; used++; } // 을지로 6가
      const n2 = W[i + used]; if (!num && n2) { const k = n2.match(/^(산)?(\d{1,4}(?:-\d{1,4})?)$/); if (k) { san = k[1] ? 1 : 0; num = k[2]; used++; } else if (n2 === '산' && number(W[i + used + 1] || '')) { san = 1; num = W[i + used + 1]; used += 2; } }
      const ri = name.endsWith('리') && name.length > 1; let found = [];
      if (ri) { const t = W[i - 1]; if (!t || !area.byName.has(t)) continue; for (const e of area.byName.get(t)) { const L = (await db.lots(e.slice(0, 5))).ri(e), want = Roman.place(name).toLowerCase(), hit = L.find(([, en]) => en.toLowerCase() === want); if (hit) found.push([hit[0], hit[1], e]); } if (!found.length && num) found = area.byName.get(t).map(e => [e + '00', Roman.place(name), e]); }
      else { const real = area.byName.has(name) ? name : area.byName.has(name.replace(/\d+동$/, '동')) ? name.replace(/\d+동$/, '동') : ''; if (!real || /(읍|면)$/.test(real) && !num) continue; name = real; found = area.byName.get(real).map(e => [e + '00', '', e]); }
      const before = W.slice(0, ri ? i - 1 : i), marks = found.map(f => ({ f, sig: f[2].slice(0, 5), ...fit(area, f[2].slice(0, 5), before) })); if (!marks.length) continue; const top = Math.max(...marks.map(r => r.score)); let best = marks.filter(r => r.score === top), N = num && number(num), zips = new Map();
      if (N && best.length <= 24) { await Promise.all(best.map(async b => zips.set(b, (await db.lots(b.sig))(b.f[0], san, ...N)))); const here = best.filter(b => zips.get(b)); if (here.length) best = here; }
      const full = b => `${place(area, b.sig)}${ri ? ' ' + area.emd[b.f[2]][0] : ''} ${name}`, base = { zip0: c.zip, notes: c.notes, rest: W.slice(i + used).join(' '), num: N, miss: best[0].miss, weak: before.length > 0 && best[0].miss.length > 0 }, no = `${san ? '산' : ''}${num}`;
      if (!N) return { kind: 'number', lot: true, name, list: best.map(b => ({ ko: full(b).slice(0, -name.length - 1), name, sig: b.sig })), ...base };
      if (best.length > 1) return { kind: 'pick', lot: true, name, list: best.map(b => ({ ko: `${full(b)} ${no}`, sig: b.sig })).sort((a, b) => a.ko < b.ko ? -1 : 1), ...base };
      const b = best[0], w = where(area, b.sig, b.f[2]);
      return { ...base, kind: 'lot', known: !!zips.get(b), zip: zips.get(b) || '', sig: b.sig, no: (san ? 'San ' : '') + num, street: ri ? b.f[1] : area.emd[b.f[2]][1] || Roman.place(name), emd: b.f[2], ...w, town: ri ? area.emd[b.f[2]][1] : '', ko: `${full(b)} ${no}` };
    }
    return null;
  }

  // 쓰는 중: 첫 글자가 같은 길 가운데 앞이 맞는 것
  async function typing(W, area, db) {
    for (let i = W.length - 1; i >= 0; i--) {
      const w = W[i].replace(/\d+$/, m => i === W.length - 1 && W[i].length > m.length ? m : ''); if (!/^[가-힣]{2}/.test(w) || area.region(w)) continue; const m = await db.roads(w), before = W.slice(0, i), out = [];
      for (const [name, L] of m) if (name.startsWith(w)) { const marks = L.map(r => ({ r, ...fit(area, r.sig, before) })), top = Math.max(...marks.map(x => x.score)); out.push({ name, top, n: L.length, at: marks.filter(x => x.score === top) }); }
      if (!out.length) continue; const top = Math.max(...out.map(o => o.top)); return { kind: 'typing', word: w, list: out.filter(o => o.top === top).sort((a, b) => a.name.length - b.name.length || b.n - a.n).slice(0, 6).map(o => ({ name: o.name, ko: o.at.length === 1 ? place(area, o.at[0].r.sig) : '', before: before.join(' ') })) };
    }
    return { kind: 'none', region: W.every(w => area.region(w)) };
  }

  // 동, 층, 호, 건물 이름
  const LETTER = { 에이: 'A', 비: 'B', 씨: 'C', 디: 'D', 에프: 'F', 엔: 'N', 에스: 'S' };
  const WORDS = { 아파트: 'Apt.', 빌딩: 'Bldg.', 타워: 'Tower', 오피스텔: 'Officetel', 빌라: 'Villa', 센터: 'Center', 맨션: 'Mansion', 하우스: 'House', 빌리지: 'Village', 캐슬: 'Castle', 팰리스: 'Palace', 파크: 'Park', 플라자: 'Plaza', 호텔: 'Hotel', 기숙사: 'Dormitory', 래미안: 'Raemian', 자이: 'Xi', 푸르지오: 'Prugio', 힐스테이트: 'Hillstate', 아이파크: 'IPARK', 더샵: 'The Sharp', 롯데: 'Lotte', 현대: 'Hyundai', 삼성: 'Samsung' };
  const KEYS = Object.keys(WORDS).sort((a, b) => b.length - a.length);
  function building(ko) { return ko.trim().split(/\s+/).flatMap(w => { const out = []; let buf = ''; const flush = () => { if (buf) { out.push(/[가-힣]/.test(buf) ? Roman.cap(Roman.low(buf)) : buf); buf = ''; } }; const d = w.match(/^(\d+)(단지|차)$/); if (d) return [d[1] + (d[2] === '단지' ? '-danji' : '-cha')]; for (let i = 0; i < w.length;) { const k = KEYS.find(k => w.startsWith(k, i)); if (k) { flush(); out.push(WORDS[k]); i += k.length; } else buf += w[i++]; } flush(); return out; }).join(' '); }
  function detail(text, notes = [], area = null) {
    let s = ` ${text.normalize('NFC').replace(/[,#()]/g, ' ').replace(/\s+/g, ' ')} `, dong = '', floor = '', ho = '';
    s = s.replace(/ (?:제)?\s?(\d{1,4}|[A-Za-z]\d{0,2}|에이|비|씨|디|에프|엔|에스|[가나다라마바사아자차카타파하]) ?동(?=[\s\d제A-Za-z])/, (_, d) => (dong = LETTER[d] || (/[가-힣]/.test(d) ? Roman.cap(Roman.low(d)) : d.toUpperCase()), ' '));
    s = s.replace(/ (지하|B)? ?(\d{1,3}) ?층/i, (_, b, n) => (floor = (b ? 'B' + n : n + 'F'), ' '));
    s = s.replace(/ (?:제)?\s?((?:지하|[A-Za-z])?-?\d{1,5}(?:-\d{1,4})?) ?호(?=\s)/, (_, n) => (ho = n.replace('지하', 'B').toUpperCase(), ' '));
    if (!dong && !ho) s = s.replace(/ (\d{2,4})-(\d{2,5}) /, (_, d, h) => (dong = d, ho = h, ' ')); if (!ho) s = s.replace(/ ([A-Za-z]?\d{1,5}) (?=\s*$)/, (_, h) => (ho = h.toUpperCase(), ' '));
    const extra = notes.flatMap(n => n.split(',')).map(n => n.trim()).filter(n => n && !(area ? area.byName.has(n) : /(동|리|가|로)$/.test(n))); let ko = s.trim().replace(/\s+/g, ' '); if (extra.length && !ko) ko = extra.join(' ');
    return { dong, floor, ho, building: ko ? building(ko) : '', buildingKo: ko };
  }

  // 영문으로. how: dong(101-dong 1205-ho), unit(Bldg. 101, Unit 1205), num(101-1205)
  function write(r, d = {}, how = 'dong') {
    const unit = how === 'num' ? [[d.dong, d.ho].filter(Boolean).join('-'), d.floor] : how === 'unit' ? [d.dong && 'Bldg. ' + d.dong, d.floor, d.ho && 'Unit ' + d.ho] : [[d.dong && d.dong + '-dong', d.ho && d.ho + '-ho'].filter(Boolean).join(' '), d.floor], line2 = [...unit, d.building].filter(Boolean).join(', ');
    const line1 = [`${r.no} ${r.street}`, r.town, r.gu].filter(Boolean).join(', '), official = [line1, ...new Set([r.city, r.state])].join(', ');
    return { line1, line2, city: r.city, state: r.state, zip: r.zip, official, full: [line2, official].filter(Boolean).join(', ') + (r.zip ? ' ' + r.zip : '') + ', Republic of Korea' };
  }

  // 시군구와 동 이름을 찾기 쉽게 펴 둔다
  function openArea(json) {
    const a = typeof json === 'string' ? JSON.parse(json) : json, own = new Map(); a.byName = new Map(); a.merged = a.sido.findIndex(s => s[0].startsWith('전남광주'));
    for (const [code, [ko]] of Object.entries(a.emd)) { if (!ko) continue; if (!a.byName.has(ko)) a.byName.set(ko, []); a.byName.get(ko).push(code); const s = code.slice(0, 5); if (!own.has(s)) own.set(s, new Set()); own.get(s).add(ko); }
    const none = new Set(); a.names = sig => own.get(sig) || none; const parts = new Set(Object.values(a.gu).flatMap(g => g[1].split(' ')).filter(Boolean)), sido = new Set(a.sido.flatMap(s => [s[0], ...(SIDO[s[0]] || '').split(' ')]).filter(Boolean));
    a.region = w => parts.has(w) || sido.has(w) || a.byName.has(w); a.heads = [...sido, ...parts].sort((x, y) => y.length - x.length); return a;
  }
  // get(이름)이 푼 글을 준다. 한 번 받은 것은 다시 받지 않는다
  function store(get) {
    const kept = new Map(), once = (key, open) => { if (!kept.has(key)) kept.set(key, get(key).then(open).catch(e => { kept.delete(key); throw e; })); return kept.get(key); };
    return { area: () => once('area', openArea), roads: name => once('n' + AddressData.bucket(name), AddressData.roads), homes: sig => once('r' + sig, AddressData.homes), lots: sig => once('j' + sig, AddressData.lots) };
  }
  return { clean, find, detail, building, write, store };
})();
if (typeof module !== 'undefined') module.exports = Address;
