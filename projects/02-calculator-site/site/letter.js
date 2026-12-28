// 편지처럼 쓰는 서식(사직서, 위임장)이 함께 쓰는 부품: 손으로 적을 줄, 서명 자리, 고르는 단추, 글꼴 빈칸. 모양은 resign.css
(root => {
  const { el, button, icon, toggle } = root.Sheet, $ = id => document.getElementById(id), rule = (cls = '') => el('i', 'cv-rule ' + cls);
  // 비었을 때 손으로 적을 줄. w는 mm
  const line = w => { const b = el('span', 'rs-line', rule()); b.style.setProperty('--w', w); return b; };
  // 서명 자리. 서명이 없으면 쓰는 화면에는 단추, 저장할 종이에는 (인)
  function mark(s, edit, act, name = '서명') {
    const m = el('span', 'rs-mark'); if (!s.sign) { m.append(edit ? button('rs-sign', [icon('pen'), name === '서명' ? '서명하기' : name + ' 넣기'], act.sign) : el('span', 'rs-in', '(인)')); return m; }
    const i = el('img', 'cv-img'); i.src = s.sign; i.alt = name; m.classList.add('is-on'); m.append(i); if (edit) m.append(el('span', 'cv-acts rs-acts', button('', [icon('pen'), '바꾸기'], act.sign, name + ' 바꾸기'), button('', icon('trash'), act.unsign, name + ' 지우기'))); return m;
  }
  let signer; const signing = (ui, name = '서명') => ({
    sign: () => { signer ||= root.Sign.mount(c => { const k = Math.min(1, 720 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); ui.s.sign = o.toDataURL('image/png'); ui.draw(); ui.store(); }); signer.open(); },
    unsign: () => { const was = JSON.stringify(ui.s); ui.s.sign = ''; ui.draw(); ui.store(); ui.back(name + '을 지웠어요', was); },
  });
  // 오른쪽의 고르는 단추 묶음. list: [[값, 이름]], again은 고른 뒤 다시 그릴 함수
  const pick = (ui, again) => (id, list, on, go) => $(id).replaceChildren(...list.map(([k, name, label]) => { const press = () => { go(k); ui.draw(); again(ui); ui.store(); }; if (!$(id).classList.contains('is-pick')) return toggle(name, on(k), press, label); const b = button('', name, press); b.setAttribute('aria-pressed', on(k)); return b; }));
  const flip = (list, k) => list.includes(k) ? list.filter(x => x !== k) : [...list, k];
  // 이 기기에 쓴 이력서가 있으면 이름과 지금 다니는 회사를 추천한다. 저절로 넣지는 않는다
  const known = () => { try { const s = JSON.parse(localStorage.getItem('toolpang-resume')), now = s.career?.find(x => /^(현재|재직)/.test(x.to)); return { name: s.name, birth: s.birth, phone: s.phone, addr: s.addr, co: now?.a }; } catch (e) { return {}; } };
  // 나눠 받는 나눔명조는 빈칸이 글자만큼 넓다(본래 0.3배). 받은 글꼴을 재서 넘치는 만큼 줄인다
  const space = async () => { const x = document.createElement('canvas').getContext('2d'); await Promise.all([400, 700].map(w => document.fonts.load(`${w} 100px "Nanum Myeongjo"`, '가 1'))); x.font = '400 100px "Nanum Myeongjo", serif'; const w = x.measureText(' ').width; if (w > 40) document.documentElement.style.setProperty('--gap-word', `${(32 - w) / 100}em`); };
  space().catch(() => {}); root.Letter = { rule, line, mark, signing, pick, flip, known };
})(globalThis);
