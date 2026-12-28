// 영문주소 변환 자료를 접고 편다. 만드는 쪽(scripts/make-address.js)과 읽는 쪽(브라우저)이 같은 파일을 쓴다
const AddressData = (() => {
  const BUCKETS = 64, bucket = name => name.charCodeAt(0) % BUCKETS, b36 = n => n.toString(36), p36 = s => parseInt(s, 36);
  // 건물번호: 첫 줄은 '우편번호 읍면동' 짝, 다음 줄부터 '도로번호 칸 칸 …'
  // 칸: =3 세 번째 짝으로, _1 지하, ~ 홀수 번호로, 5 앞 번호보다 10 큼, 5.2 거기의 -2, .3 같은 번호의 -3, 끝의 !는 공동주택
  function packHomes(H) {
    const by = new Map(), pairs = [], at = new Map(); let out = [];
    for (const [k, v] of H) { const [road, u, m, s] = k.split('|'); if (!by.has(road)) by.set(road, []); by.get(road).push([+u, m % 2, +m, +s, v]); }
    for (const road of [...by.keys()].sort()) {
      const L = by.get(road).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]), o = [b36(+road)]; let u = 0, odd = 0, main = 0, on = -1;
      for (const [uu, par, m, s, [zip, emd, apt]] of L) {
        if (uu !== u) { o.push('_' + uu); u = uu; odd = 0; main = 0; } if (par !== odd) { o.push('~'); odd = par; main = 1; }
        const key = zip + ' ' + emd; let i = at.get(key); if (i === undefined) { i = pairs.push(key) - 1; at.set(key, i); } if (i !== on) { o.push('=' + b36(i)); on = i; }
        o.push((m === main && s ? '' : b36((m - main) / 2)) + (s ? '.' + b36(s) : '') + (apt ? '!' : '')); main = m;
      }
      out.push(o.join(' '));
    }
    return pairs.join(',') + '\n' + out.join('\n');
  }
  // 한 도로의 건물을 모두 편다: [지하, 본번, 부번, 우편번호, 읍면동, 공동주택]
  function unpack(line, pairs) {
    const T = line.split(' '), out = []; let u = 0, main = 0, pair = null;
    for (let i = 1; i < T.length; i++) { const t = T[i], c = t[0]; if (c === '=') { pair = pairs[p36(t.slice(1))]; continue; } if (c === '_') { u = +t[1]; main = 0; continue; } if (c === '~') { main = 1; continue; }
      const apt = t.endsWith('!'), [a, b] = (apt ? t.slice(0, -1) : t).split('.'); if (a) main += p36(a) * 2; out.push([u, main, b ? p36(b) : 0, pair[0], pair[1], apt]); }
    return out;
  }
  function homes(text) {
    const L = text.split('\n'), pairs = L[0].split(',').map(p => p.split(' ')), at = new Map(L.slice(1).map(l => [l.slice(0, l.indexOf(' ')), l])), open = new Map();
    const all = road => { if (!open.has(road)) open.set(road, new Map((at.has(road) ? unpack(at.get(road), pairs) : []).map(h => [h[0] + '|' + h[1] + '|' + h[2], { under: h[0], main: h[1], sub: h[2], zip: h[3], emd: h[4], apt: h[5] }]))); return open.get(road); };
    const one = (road, u, m, s) => all(road).get(u + '|' + m + '|' + s) || null; one.road = road => [...all(road).values()]; return one;
  }
  // 지번: 첫 줄은 우편번호들, 다음 줄부터 '읍면동3 리2 리의 영문|칸 칸'. 칸은 '몇 번째 우편번호:처음~끝', 산은 앞에 s
  function packLots(J, ri) {
    const by = new Map(), zips = [], at = new Map(), out = []; for (const [k, zip] of J) { const [dong, san, m, s] = k.split('|'); if (!by.has(dong)) by.set(dong, []); by.get(dong).push([+san, +m, +s, zip]); }
    const say = ([san, m, s]) => (san ? 's' : '') + m + (s ? '.' + s : '');
    for (const dong of [...by.keys()].sort()) {
      const L = by.get(dong).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]), runs = [];
      for (const x of L) { const r = runs.at(-1); if (r && r.zip === x[3] && r.from[0] === x[0]) r.to = x; else runs.push({ zip: x[3], from: x, to: x }); }
      out.push(`${dong.slice(5)}${ri.get(dong) || ''}|` + runs.map(r => { let i = at.get(r.zip); if (i === undefined) { i = zips.push(r.zip) - 1; at.set(r.zip, i); } const a = say(r.from), b = say(r.to); return b36(i) + ':' + a + (a === b ? '' : '~' + b); }).join(' '));
    }
    return [...by.keys()][0].slice(0, 5) + ' ' + zips.join(',') + '\n' + out.join('\n');
  }
  function lots(text) {
    const L = text.split('\n'), sig = L[0].slice(0, 5), zips = L[0].slice(6).split(','), read = t => { const san = t[0] === 's' ? 1 : 0, [m, s] = (san ? t.slice(1) : t).split('.'); return san * 1e9 + m * 1e4 + +(s || 0); }, D = new Map();
    for (const l of L.slice(1)) { const c = l.indexOf('|'); D.set(sig + l.slice(0, 5), { ri: l.slice(5, c), text: l.slice(c + 1) }); }
    const one = (dong, san, m, s) => { const d = D.get(dong); if (!d) return ''; d.runs ??= d.text.split(' ').map(t => { const [i, r] = t.split(':'), [a, b] = r.split('~'); return [read(a), read(b || a), zips[p36(i)]]; }); const n = san * 1e9 + m * 1e4 + s; return d.runs.find(r => r[0] <= n && n <= r[1])?.[2] || ''; };
    one.ri = emd => [...D].filter(([k]) => k.startsWith(emd)).map(([k, v]) => [k, v.ri]); return one;
  }
  const roads = text => { const m = new Map(); for (const l of text.split('\n')) { const [ko, en, codes] = l.split('\t'); if (!m.has(ko)) m.set(ko, []); m.get(ko).push(...codes.split(',').map(c => ({ ko, en, sig: c.slice(0, 5), road: c.slice(5) }))); } return m; };
  return { BUCKETS, bucket, packHomes, homes, packLots, lots, roads };
})();
if (typeof module !== 'undefined') module.exports = AddressData;
