// 영문주소 변환이 쓰는 자료(site/juso/*.gz)를 만든다. 행정안전부 '도로명'과 '영문도로명주소DB' 월 전체분을 푼 폴더 둘을 준다.
// node scripts/make-address.js 도로명폴더 영문주소폴더 202611        (30초쯤. 만든 뒤 처음 자료와 하나하나 맞춰 본다)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), Roman = require('../site/roman.js'), Pack = require('../site/address-data.js');
const [, , roadDir, engDir, month] = process.argv; if (!/^\d{6}$/.test(month || '')) throw Error('쓰는 법: node scripts/make-address.js 도로명폴더 영문주소폴더 202611');
const OUT = path.join(__dirname, '../site/juso'); fs.mkdirSync(OUT, { recursive: true });
const save = (name, text) => { const z = zlib.gzipSync(text, { level: 9 }); z[9] = 255; fs.writeFileSync(path.join(OUT, name + '.gz'), z); return z.length; };
const lines = (file, enc) => new TextDecoder(enc).decode(fs.readFileSync(file)).split(/\r?\n/).filter(Boolean).map(l => l.split('|'));

// 1. 도로 이름, 시도·시군구·읍면동 이름
const R = lines(path.join(roadDir, 'TN_SPRD_RDNM.txt'), 'euc-kr'), sido = [], gu = {}, emd = {}, names = new Map(), pick = new Map();
for (const r of R) {
  if (r.length !== 21) throw Error('칸 수가 달라졌어요: ' + r.join('|')); if (r[10] !== '0') continue;
  let s = sido.findIndex(x => x[0] === r[5]); if (s < 0) s = sido.push([r[5], r[14]]) - 1;
  gu[r[0]] = [s, r[6], r[15]]; if (r[8]) emd[r[0] + r[8]] = [r[9], r[16]]; pick.set(r[0] + r[1], [r[3], r[4]]);
}
// 2. 건물번호와 지번의 우편번호
let homes = 0, lots = 0, roadSize = 0, lotSize = 0, big = 0, noRoad = 0; const done = new Set(), live = new Set();
const files = fs.readdirSync(engDir).filter(f => f.endsWith('.txt')).sort(), across = r => r[0].slice(0, 2) !== r[8].slice(0, 2), guest = files.flatMap(f => lines(path.join(engDir, f), 'euc-kr').filter(across)); // 대전과 세종처럼 시도 경계에 걸친 지번은 다른 파일에 있다
for (const f of files) {
  const by = new Map(), land = new Map(); // 길이 속한 시군구와 땅이 속한 시군구가 다른 딸린 지번이 6백 개쯤 있어서 따로 나눈다
  const lay = r => { const g = r[0].slice(0, 5); if (!land.has(g)) land.set(g, []); land.get(g).push(r); };
  for (const r of lines(path.join(engDir, f), 'euc-kr')) { if (r.length !== 18) throw Error('칸 수가 달라졌어요: ' + r.join('|')); const s = r[8].slice(0, 5); if (!by.has(s)) by.set(s, []); by.get(s).push(r); if (!across(r)) lay(r); }
  for (const r of guest) if (land.has(r[0].slice(0, 5))) lay(r);
  for (const [sig, rows] of by) {
    const H = new Map();
    for (const r of rows) {
      const e = r[0].slice(0, 8); emd[e] ??= ['', r[3]]; if (!pick.has(r[8])) noRoad++;
      const h = `${r[8].slice(5)}|${r[10]}|${+r[11]}|${+r[12]}`, was = H.get(h); if (!was || r[17] === '1') H.set(h, [r[14], e, r[16] === '1' || was?.[2] || false]);
    }
    const a = Pack.packHomes(H), read = Pack.homes(a); homes += H.size;
    // 풀어서 처음 자료와 하나하나 맞춰 본다
    for (const [k, [zip, e, apt]] of H) { const [road, u, m, s] = k.split('|'), g = read((+road).toString(36), +u, +m, +s); if (!g || g.zip !== zip || g.emd !== e || g.apt !== apt) throw Error('건물번호가 달라요: ' + sig + k + JSON.stringify(g)); }
    live.add(sig); const n = save('r' + sig, a); big = Math.max(big, n); roadSize += n;
  }
  for (const [sig, rows] of land) {
    if (done.has(sig)) throw Error('시군구가 두 파일에 있어요: ' + sig); done.add(sig); const J = new Map(), ri = new Map();
    for (const r of rows) { if (r[4]) ri.set(r[0], r[4]); const j = `${r[0]}|${r[5]}|${+r[6]}|${+r[7]}`; if (!J.has(j) || r[17] === '1') J.set(j, r[14]); }
    const b = Pack.packLots(J, ri), lot = Pack.lots(b); lots += J.size;
    for (const [k, zip] of J) { const [dong, san, m, s] = k.split('|'), g = lot(dong, +san, +m, +s); if (g !== zip) throw Error('지번이 달라요: ' + k + ' ' + zip + ' ' + g); }
    lotSize += save('j' + sig, b);
  }
}
// 3. 길 이름. 구가 생기기 전의 시처럼 건물이 하나도 없는 시군구 번호는 뺀다
const gone = Object.keys(gu).filter(k => !live.has(k)); for (const k of gone) delete gu[k]; for (const k of Object.keys(emd)) if (!live.has(k.slice(0, 5))) delete emd[k]; for (const k of live) if (!done.has(k) || !gu[k]) throw Error('지번이나 이름이 없는 시군구: ' + k); console.log('건물이 없어 뺀 시군구', gone.join(' '));
for (const [code, [ko, en]] of pick) { if (!live.has(code.slice(0, 5))) continue; if (!names.has(ko)) names.set(ko, new Map()); const m = names.get(ko); if (!m.has(en)) m.set(en, []); m.get(en).push(code); }
const buckets = Array.from({ length: Pack.BUCKETS }, () => []);
for (const [ko, m] of [...names].sort((a, b) => a[0] < b[0] ? -1 : 1)) for (const [en, codes] of m) buckets[Pack.bucket(ko)].push([ko, en === Roman.road(ko) ? '' : en, codes.sort().map(c => c.slice(0, 5) + (+c.slice(5)).toString(36)).join(',')].join('\t'));
let size = 0; buckets.forEach((b, i) => size += save('n' + i, b.join('\n'))); console.log('도로 이름', names.size, Math.round(size / 1024) + 'KB');

save('area', JSON.stringify({ month, sido, gu, emd }));
console.log(`건물 ${homes.toLocaleString()}개 ${Math.round(roadSize / 1024)}KB(가장 큰 것 ${Math.round(big / 1024)}KB), 지번 ${lots.toLocaleString()}개 ${Math.round(lotSize / 1024)}KB, 도로 이름 없는 건물 ${noRoad}, 파일 ${fs.readdirSync(OUT).length}개`);
