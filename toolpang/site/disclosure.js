// 근거: 추천·보증 등에 관한 표시·광고 심사지침 (공정위 예규 제499호, 2026-06-01 시행)
(root => {
  const KINDS = {
    product: ['무료 제품·서비스', b => [`${b}제품을 무료로 협찬받아 작성한 광고입니다.`, '상품 협찬을 받았습니다.', '#협찬 #광고']],
    money: ['원고료·광고료', b => [`${b}원고료를 지급받아 작성한 광고입니다.`, '소정의 원고료를 지급받았습니다.', '#광고']],
    link: ['제휴 링크 수수료', b => [`${b}제휴 링크가 포함된 광고이며, 판매에 따른 수수료를 지급받습니다.`, '판매 수수료를 지급받는 광고입니다.', '#광고']],
    group: ['공동구매 수익', b => [`${b}공동구매 광고이며, 판매에 따른 수수료를 지급받습니다.`, '판매 수수료를 지급받는 공동구매 광고입니다.', '#광고 #공동구매']],
    discount: ['할인·포인트', b => [`${b}상품 할인(포인트)을 받는 대가로 작성한 광고입니다.`, '할인받는 대가로 작성했습니다.', '#광고']],
    staff: ['그 회사 직원이에요', b => [`${b}소속 직원이 작성한 광고입니다.`, '회사 직원이 작성한 광고입니다.', '#광고']]
  };
  const PLACES = {
    blog: ['블로그·카페', ['제목이나 글의 첫 부분에 넣어요.', '첫 부분에 넣을 때는 본문보다 글자를 크게 하거나 색을 다르게 해요.', '글 중간이나 댓글, 더보기를 눌러야 보이는 곳은 피해요.']],
    photo: ['인스타그램', ['사진 안에 넣거나, 글의 첫 부분에 넣어요.', '해시태그로 쓸 때는 첫 번째 해시태그로 넣어요.', '더보기를 눌러야 보이면 안 돼요.']],
    video: ['유튜브', ['제목이나 영상 안에 넣어요. 제목에서는 잘리지 않게 앞쪽에 짧게 써요.', '영상 전체가 추천이면 시작과 끝에 넣고, 중간에도 반복해서 보여줘요.', '일부만 추천이면 그 구간의 시작과 끝에 넣고, 추천하는 동안 반복해요.']],
    live: ['라이브', ['방송 제목이나 화면 안에 넣어요.', '자막이 어려우면 말로 알려도 돼요.', '중간에 들어온 사람도 알 수 있게 반복해요.']]
  };
  const make = ({ kind, place, brand = '', ai = false }) => {
    const b = brand.trim();
    const [full, short, tag] = KINDS[kind][1](b ? (kind === 'staff' ? b + ' ' : b + '에서 ') : '');
    const list = [['자세한 문구', kind === 'link' || kind === 'group' ? (b ? b + ' ' : '') + KINDS[kind][1]('')[0] : full], ['짧은 문구', short]];
    if (place === 'photo') list.push(['해시태그', tag]);
    if (place === 'video' || place === 'live') list.push(['제목 앞에', '[광고]']);
    if (ai) list.push(['AI 가상인물', place === 'blog' ? 'AI를 기반으로 생성된 가상인물이 포함된 게시물입니다.' : '가상인물']);
    const where = [...PLACES[place][1]];
    if (ai) where.push(place === 'blog' ? 'AI 가상인물 문구도 제목이나 첫 부분에 넣어요.' : 'AI 가상인물 문구는 가상인물이 나오는 동안 바로 가까이에 보여줘요.');
    return { list, where };
  };
  const check = text => {
    const t = text.trim(), out = [];
    if (!t) return null;
    if (/(받을|될|있을)\s*수\s*(도\s*)?있/.test(t)) out.push('"받을 수 있음" 같은 표현은 광고가 아닐 수도 있다는 뜻으로 읽혀요. "지급받습니다"처럼 확실하게 써 주세요.');
    if (/(^|[^a-z])(ad|pr|sp|spon|sponsor|sponsored|collabo|collaboration|partnership|ambassador|advertisement)(?![a-z])/i.test(t) && !/광고|협찬|(제공|지원|지급)\s*받/.test(t)) out.push('영어 표현만으로는 부족해요. "광고"나 "협찬"처럼 한국어로 써 주세요.');
    if (/(광고|협찬).{0,3}(아님|아닙|아니)/.test(t)) out.push('대가를 받았다면 광고가 아니라고 쓰면 안 돼요.');
    if (!/(광고|협찬|수수료|원고료|대가|무료|할인|포인트|현금|상품권|금전|(제공|지원|지급)\s*받)/.test(t)) out.push('무엇을 받았는지 드러나지 않아요. "체험단", "선물", "보내주셨어요"만으로는 부족하니 "광고", "협찬", "수수료를 지급받음"처럼 써 주세요.');
    return out;
  };
  const api = { KINDS, PLACES, make, check };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  api.start = () => {
    const $ = id => document.getElementById(id), C = root.Color, L = root.Label, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    let own = '', now = null, photos = [], turn = 0;
    const FACE = '"Pretendard Variable", Pretendard, sans-serif', NAVY = { back: '#1c2742', ink: '#ffffff' };
    const tone = C.mount($('tone'), {
      value: { back: '#ffffff', ink: '#171717' }, sets: { back: { '#ffffff': '흰색', '#1c2742': '남색', '#171717': '검정', '#ffe27a': '노랑', '#fff8e7': '아이보리', '#ffe4e6': '연분홍', '#e0f2fe': '하늘', '#dcfce7': '연두' }, ink: { '#171717': '검정', '#ffffff': '흰색', '#1c2742': '남색', '#1d4ed8': '파랑', '#b91c1c': '빨강', '#166534': '초록' } },
      change(c, side) { if (side === 'back' && C.contrast(c, tone.value.ink) < 4.5) tone.set(['#171717', '#ffffff'].sort((a, b) => C.contrast(c, b) - C.contrast(c, a))[0], 'ink'); draw(); }
    });
    const phrase = () => own || now.list[$('len').value === 'short' ? 1 : 0][1];
    /** 문구 그림 하나. px: 글자 크기, max: 가장 넓은 폭, full: 폭을 꽉 채울지 */
    function sticker(text, px, max, full) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), look = $('look').value, { back, ink } = tone.value, tag = look === 'tag' ? '광고' : '', clear = look === 'clear';
      const padX = px * (clear ? .3 : 1.1), padY = px * (clear ? .3 : .75), F = `600 ${px}px ${FACE}`, B = `700 ${px * .82}px ${FACE}`; x.font = B; const badge = tag ? x.measureText(tag).width + px * 1.1 : 0; x.font = F;
      const lines = L.wrap(x, text, max - padX * 2 - badge), wide = Math.max(...lines.map(l => x.measureText(l).width)), step = px * 1.45, W = Math.ceil(full ? max : wide + badge + padX * 2), H = Math.ceil(lines.length * step + padY * 2); c.width = W; c.height = H;
      const round = look === 'pill' ? Math.min(H / 2, px * 1.4) : look === 'box' ? 0 : px * .45, line = Math.max(2, px * .06);
      if (!clear) { x.beginPath(); x.roundRect(look === 'box' ? line / 2 : 0, look === 'box' ? line / 2 : 0, look === 'box' ? W - line : W, look === 'box' ? H - line : H, round); x.fillStyle = back; x.fill(); if (look === 'box') { x.strokeStyle = ink; x.lineWidth = line; x.stroke(); } }
      let left = (W - wide - badge) / 2; x.textBaseline = 'middle';
      if (tag) { const w = badge - px * .5, h = px * 1.4; x.fillStyle = ink; x.beginPath(); x.roundRect(left, padY + (step - h) / 2, w, h, px * .3); x.fill(); x.fillStyle = back; x.font = B; x.textAlign = 'center'; x.fillText(tag, left + w / 2, padY + step / 2 + px * .04); left += badge; }
      x.font = F; x.textAlign = tag ? 'left' : 'center';
      lines.forEach((t, i) => { const X = tag ? left : W / 2, Y = padY + step * (i + .5) + px * .04; if (clear) { x.lineJoin = 'round'; x.lineWidth = px * .22; x.strokeStyle = back; x.strokeText(t, X, Y); } x.fillStyle = ink; x.fillText(t, X, Y); });
      return c;
    }
    function onPhoto(p, max = 0) {
      const k = Math.min(1, (max || 4000) / Math.max(p.img.width, p.img.height)), c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = Math.round(p.img.width * k), H = c.height = Math.round(p.img.height * k); x.imageSmoothingQuality = 'high'; x.drawImage(p.img, 0, 0, W, H);
      const edge = Math.min(W, H) * .04, s = sticker(phrase(), Math.min(W, H) * .042, W - edge * 2, false), at = $('at').value; x.drawImage(s, at === 'left' ? edge : (W - s.width) / 2, at === 'down' ? H - s.height - edge : edge); return c;
    }
    async function draw() {
      const id = ++turn, text = phrase(); try { await document.fonts.load(`600 34px ${FACE}`, text + '광고'); } catch (e) {} if (id !== turn) return;
      const c = $('cv'), x = c.getContext('2d'), made = photos.length ? onPhoto(photos[0], 1200) : sticker(text, 68, 1720, $('pl').value === 'blog');
      c.width = made.width; c.height = made.height; x.drawImage(made, 0, 0); c.style.width = photos.length ? '' : made.width / 2 + 'px'; c.setAttribute('aria-label', text);
      $('low').textContent = C.contrast(tone.value.back, tone.value.ink) < 4.5 ? '글자가 잘 안 보여요. 바탕과 차이가 큰 색으로 골라 주세요.' : '';
      $('dl').lastElementChild.textContent = !photos.length ? '이미지 저장' : photos.length > 1 ? `사진 ${photos.length}장 저장 (ZIP)` : '사진 저장'; $('pic-off').hidden = $('at-box').hidden = !photos.length; $('copy').hidden = photos.length > 1;
    }
    function run() {
      own = ''; now = make({ kind: $('k').value, place: $('pl').value, brand: $('b').value, ai: $('ai').checked });
      $('list').replaceChildren(...now.list.map(([name, text]) => { const row = el('div', 'phrase'), box = el('div'), b = el('button', 'ds-button ds-button--medium ds-button--secondary', '복사'); b.type = 'button'; b.setAttribute('aria-label', `${name} 복사`); box.append(el('p', 'result-label', name), el('p', '', text)); b.addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(text); } catch (e) { ok = false; } L.say(b, ok ? '복사됨' : '복사 안 됨'); }); row.append(box, b); return row; }));
      $('where').replaceChildren(...now.where.map(t => el('li', '', t))); draw();
    }
    document.querySelector('form').addEventListener('input', e => { if (/^(len|look|at)$/.test(e.target.id)) { if (e.target.id === 'len') own = ''; draw(); } else run(); });
    // 인스타그램이나 유튜브를 고르면 사진 위에 얹기 좋은 모양으로 바꾼다. 직접 고른 뒤에는 건드리지 않는다
    let chosen = false; $('look').addEventListener('change', () => { chosen = true; }); $('pl').addEventListener('change', () => { if (chosen) return; $('look').value = $('pl').value === 'blog' ? 'box' : 'pill'; const v = $('pl').value === 'blog' ? { back: '#ffffff', ink: '#171717' } : NAVY; tone.set(v.back, 'back'); tone.set(v.ink, 'ink'); $('look').dispatchEvent(new Event('input', { bubbles: true })); });
    $('pic').addEventListener('change', async () => {
      const list = [...$('pic').files].slice(0, 30), I = root.Papers.inside; $('pic').value = ''; if (!list.length) return; let bad = 0; const got = []; $('status').textContent = '사진 여는 중';
      for (const f of list) try { got.push({ img: await I.bitmap(f, root.Papers.kind(await I.head(f), f.name)), name: f.name.replace(/\.[^.]+$/, '') }); } catch (e) { bad++; }
      if (got.length) photos = got; $('status').textContent = bad ? '열지 못한 사진이 있어요. JPG나 PNG로 넣어 주세요.' : ''; draw();
    });
    $('pic-off').addEventListener('click', () => { photos = []; draw(); });
    const jpg = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('jpg')), 'image/jpeg', .93));
    $('dl').addEventListener('click', async () => {
      $('dl').disabled = true; $('status').textContent = '';
      try {
        if (!photos.length) L.save(await L.png($('cv')), '광고표시문구.png');
        else if (photos.length === 1) L.save(await jpg(onPhoto(photos[0])), photos[0].name + '_광고표시.jpg');
        else { const files = [], name = root.Papers.unique(); for (const p of photos) files.push({ name: name(p.name + '_광고표시', '.jpg'), bytes: new Uint8Array(await (await jpg(onPhoto(p))).arrayBuffer()) }); L.save(new Blob(root.Papers.zip(files), { type: 'application/zip' }), `광고표시 사진 ${files.length}장.zip`); }
      } catch (e) { console.error(e); $('status').textContent = '저장하지 못했어요. 다시 눌러 주세요.'; } $('dl').disabled = false;
    });
    $('copy').addEventListener('click', async () => L.say($('copy'), await L.copy(() => L.png($('cv'))) ? '복사했어요' : '복사 안 됨'));
    $('own').addEventListener('input', e => {
      e.stopPropagation(); const text = $('own').value.trim().replace(/\s+/g, ' '), o = check(text);
      $('mr').replaceChildren(...(o === null ? [] : o.length ? o.map(t => { const d = el('div', 'ds-banner'); d.append(el('p', 'ds-banner__message', t)); return d; }) : [el('p', '', '문제가 될 만한 표현을 찾지 못했어요. 넣는 위치와 글자 크기도 함께 확인하세요.')])); $('use').hidden = !text || !!o.length;
    });
    $('use').addEventListener('click', () => { own = $('own').value.trim().replace(/\s+/g, ' '); draw(); $('cv').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    addEventListener('pageshow', run); run();
  };
  root.Disclosure = api;
})(globalThis);
