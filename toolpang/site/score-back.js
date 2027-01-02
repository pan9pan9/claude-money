// 악보 PPT 변환기의 배경. 하늘만 사진이고 나머지는 여기서 그린다. 배경 밝기를 보고 악보를 흰색으로 할지 검정으로 할지 정한다
(root => {
  const W = 1920, H = 1080;
  const LIST = [['sky', '하늘'], ['dusk', '노을'], ['night', '밤하늘'], ['forest', '숲'], ['mist', '안개 산'], ['paper', '종이'], ['solid', '단색'], ['own', '내 사진']];
  const COLORS = { '#000000': '검정', '#1c2742': '남색', '#12402f': '진초록', '#5a1f33': '자주', '#4d5563': '회색', '#ffffff': '흰색', '#00b140': '방송 합성용 초록' };
  const lin = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  /** 밝기 0(검정)~1(흰색). d는 RGBA */
  const light = d => { let t = 0; for (let i = 0; i < d.length; i += 4) t += .2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2]); return t / (d.length / 4); };
  /** 흰 악보가 보이는 배경인지. 악보는 크고 굵어서 글자 기준(4.5)보다 낮은 2.6까지 흰색을 쓴다 */
  const isDark = v => 1.05 / (v + .05) >= 2.6;
  const api = { W, H, LIST, COLORS, light, isDark };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const fill = (x, stops) => { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  // 겹친 산등성이 한 겹
  const hill = (x, base, tall, seed, color) => { x.fillStyle = color; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 8) x.lineTo(i, base - tall * (.5 * Math.sin(i / 310 + seed) + .3 * Math.sin(i / 137 + seed * 2.3) + .2 * Math.sin(i / 61 + seed * 4.1))); x.lineTo(W, H); x.fill(); };
  const DRAW = {
    dusk(x) { fill(x, [[0, '#1b1a40'], [.45, '#54305f'], [.78, '#a34a5b'], [1, '#d77c50']]); hill(x, 965, 44, 1, '#5b2b4a'); hill(x, 1012, 36, 3.2, '#33203f'); hill(x, 1052, 22, 5, '#1c1630'); },
    night(x) { fill(x, [[0, '#050a1c'], [.7, '#111f45'], [1, '#22396b']]); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 190; i++) { x.fillStyle = `rgba(255,255,255,${.12 + r() * .45})`; x.beginPath(); x.arc(r() * W, r() * H * .86, .8 + r() * 1.5, 0, 7); x.fill(); } hill(x, 1006, 40, 2, '#0a1530'); hill(x, 1050, 26, 4.4, '#050b1c'); },
    forest(x) { fill(x, [[0, '#0d3a31'], [.7, '#1f6450'], [1, '#3b8267']]); hill(x, 950, 48, .6, '#1a5745'); hill(x, 1002, 40, 2.7, '#123f34'); hill(x, 1048, 24, 5.1, '#0a2922'); },
    mist(x) { fill(x, [[0, '#f4f7f9'], [.6, '#e6edf1'], [1, '#d6e1e7']]); hill(x, 935, 50, 1.4, '#cfdce3'); hill(x, 990, 42, 3.6, '#b9cbd5'); hill(x, 1044, 26, 5.6, '#9fb6c3'); },
    paper(x) { x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, W, H); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(120,96,60,${r() * .07})`; x.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); } },
  };
  let sky; const skyPic = () => sky ||= (async () => createImageBitmap(await (await fetch('/score/sky.jpg')).blob()))().catch(e => { sky = null; throw e; });
  /** 배경 한 장을 그린다. set: { back, color, pic(내 사진), dim(내 사진을 어둡게, 0~80) } */
  api.draw = async (set, k = 1) => {
    const c = canvas(W * k, H * k), x = c.getContext('2d'); x.scale(k, k); x.imageSmoothingQuality = 'high';
    if (set.back === 'solid') { x.fillStyle = set.color; x.fillRect(0, 0, W, H); }
    else if (DRAW[set.back]) DRAW[set.back](x);
    else {
      const p = set.back === 'own' && set.pic || await skyPic(), z = Math.max(W / p.width, H / p.height), w = p.width * z, h = p.height * z; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(p, (W - w) / 2, (H - h) / 2, w, h);
      if (set.back === 'own' && set.dim) { x.fillStyle = `rgba(0,0,0,${set.dim / 100})`; x.fillRect(0, 0, W, H); }
    }
    return c;
  };
  /** 배경에 맞는 색 한 벌. ink: auto·white·black */
  api.look = (set, c) => {
    const s = canvas(32, 18), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 32, 18);
    const white = set.ink === 'white' || set.ink !== 'black' && isDark(light(x.getImageData(2, 3, 28, 13).data)), plain = ['solid', 'mist', 'paper'].includes(set.back);
    return white ? { white, ink: '#ffffff', rgb: [255, 255, 255], soft: set.back === 'sky' ? '#d6ecff' : '#eef1f6', pick: '#ffe14d', hover: '#ffe98a', shade: set.back === 'sky' ? 'rgba(0,58,128,.5)' : plain ? '' : 'rgba(0,0,0,.5)' }
      : { white, ink: '#151a23', rgb: [21, 26, 35], soft: '#373e4b', pick: '#c8400a', hover: '#a9430d', shade: plain ? '' : 'rgba(255,255,255,.6)' };
  };
  root.ScoreBack = api;
})(globalThis);
