// 키보드·마우스 테스트의 셈. 자판 그림의 자리와, 눌린 것을 세는 규칙. 화면은 keys-ui.js, 검사는 test-keys.js
(root => {
  // [누른 자리 이름(KeyboardEvent.code), 보일 글자, 너비(없으면 1), 좁은 화면에서 보일 글자]
  const letters = (s, jamo) => [...s].map((c, i) => ['Key' + c, c, 1, '', [...jamo][i]]), gap = w => [null, '', w];
  const digits = [...'1234567890'].map(d => ['Digit' + d, d]), fs = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => ['F' + (a + i), 'F' + (a + i), 1, a + i > 9 ? String(a + i) : '']);
  const common = (back, enter, caps, tab = 'Tab', shift = 'Shift') => [
    [['Backquote', '`'], ...digits, ['Minus', '-'], ['Equal', '='], ['Backspace', back, 2]],
    [['Tab', tab, 1.5], ...letters('QWERTYUIOP', 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ'), ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
    [['CapsLock', caps, 1.75], ...letters('ASDFGHJKL', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ'), ['Semicolon', ';'], ['Quote', "'"], ['Enter', enter, 2.25]],
    [['ShiftLeft', shift, 2.25], ...letters('ZXCVBNM', 'ㅋㅌㅊㅍㅠㅜㅡ'), ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', shift, 2.75]]
  ];
  const arrows = [[gap(1), ['ArrowUp', '↑']], [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']]];
  const pad = n => [...n].map(d => ['Numpad' + d, d]);
  /** 자판 그림. os: win·mac, full: 텐키 있음, both: 한/영·한자 키가 오른쪽 Alt·Ctrl과 따로 있는 자판 */
  function board(os, full, both = false) {
    const blocks = [], put = (name, wide, rows) => { const keys = []; rows.forEach((row, r) => { let x = 0; for (const [code, label, w = 1, tight = '', jamo = '', h = 1, dy = 0] of row || []) { if (code) keys.push({ code, label, tight, jamo, x, y: (r ? r + .25 : 0) + dy, w, h, blind: code === 'Fn' }); if (!(h < 1 && !dy)) x += w; } }); blocks.push({ name, wide, keys }); };
    if (os === 'mac') {
      const mod = (side, w1, w2, w3) => { const l = [['Control' + side, 'ctrl', w1, '⌃'], ['Alt' + side, 'opt', w2, '⌥'], ['Meta' + side, 'cmd', w3, '⌘']]; return side === 'Left' ? l : l.reverse(); };
      put('main', 15, [[['Escape', 'esc', 1.5], ...fs(1, 12)], ...common('delete', 'return', 'caps', 'tab', 'shift'), full
        ? [...mod('Left', 1.5, 1.25, 1.5), ['Space', 'space', 6.5], ...mod('Right', 1.5, 1.25, 1.5)]
        : [['Fn', 'fn'], ...mod('Left', 1, 1, 1.25), ['Space', 'space', 5.5], ['MetaRight', 'cmd', 1.25, '⌘'], ['AltRight', 'opt', 1, '⌥'], ['ArrowLeft', '←'], ['ArrowUp', '↑', 1, '', '', .5], ['ArrowDown', '↓', 1, '', '', .5, .5], ['ArrowRight', '→']]]);
      if (full) { put('nav', 3, [fs(13, 15), [['Fn', 'fn'], ['Home', 'Home'], ['PageUp', 'PgUp']], [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']], null, ...arrows]);
        put('num', 4, [fs(16, 19), [['NumLock', 'Clr'], ['NumpadEqual', '='], ['NumpadDivide', '/'], ['NumpadMultiply', '*']], [...pad('789'), ['NumpadSubtract', '-']], [...pad('456'), ['NumpadAdd', '+']], [...pad('123'), ['NumpadEnter', 'Ent', 1, '', '', 2]], [['Numpad0', '0', 2], ['NumpadDecimal', '.']]]); }
      return blocks;
    }
    const last = both ? [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', 'Win', 1.25], ['AltLeft', 'Alt', 1.25], ['Lang2', '한자', 1, '한'], ['Space', 'Space', 4.25], ['Lang1', '한/영', 1, '영'], ['AltRight', 'Alt', 1.25], ['MetaRight', 'Win', 1.25], ['ContextMenu', '메뉴', 1.25], ['ControlRight', 'Ctrl', 1.25]]
      : [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', 'Win', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', 'Space', 6.25], ['AltRight', '한/영', 1.25, '한영'], ['MetaRight', 'Win', 1.25], ['ContextMenu', '메뉴', 1.25], ['ControlRight', '한자', 1.25]];
    put('main', 15, [[['Escape', 'Esc'], gap(1), ...fs(1, 4), gap(.5), ...fs(5, 8), gap(.5), ...fs(9, 12)], ...common('Back', 'Enter', 'Caps'), last]);
    put('nav', 3, [[['PrintScreen', 'Prt', 1], ['ScrollLock', 'Scr'], ['Pause', 'Pau']], [['Insert', 'Ins'], ['Home', 'Home'], ['PageUp', 'PgUp']], [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']], null, ...arrows]);
    if (full) put('num', 4, [null, [['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '-']], [...pad('789'), ['NumpadAdd', '+', 1, '', '', 2]], pad('456'), [...pad('123'), ['NumpadEnter', 'Ent', 1, '', '', 2]], [['Numpad0', '0', 2], ['NumpadDecimal', '.']]]);
    return blocks;
  }

  // 말로 부르는 이름. 결과 글과 순서 기록에 쓴다
  const SAY = { Space: '스페이스', Enter: '엔터', Escape: 'Esc', Backspace: '백스페이스', Tab: 'Tab', CapsLock: 'Caps Lock', ShiftLeft: '왼쪽 Shift', ShiftRight: '오른쪽 Shift', ControlLeft: '왼쪽 Ctrl', ControlRight: '오른쪽 Ctrl(한자)', AltLeft: '왼쪽 Alt', AltRight: '오른쪽 Alt(한/영)', MetaLeft: '왼쪽 Win', MetaRight: '오른쪽 Win', ContextMenu: '메뉴', Lang1: '한/영', Lang2: '한자', PrintScreen: 'Print Screen', ScrollLock: 'Scroll Lock', Pause: 'Pause', Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'Page Up', PageDown: 'Page Down', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumLock: 'Num Lock', NumpadEnter: '텐키 엔터', NumpadAdd: '텐키 +', NumpadSubtract: '텐키 -', NumpadMultiply: '텐키 *', NumpadDivide: '텐키 /', NumpadDecimal: '텐키 .', NumpadEqual: '텐키 =', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
    AudioVolumeUp: '소리 크게', AudioVolumeDown: '소리 작게', AudioVolumeMute: '음소거', MediaPlayPause: '재생·멈춤', MediaTrackNext: '다음 곡', MediaTrackPrevious: '이전 곡', LaunchApp2: '계산기', LaunchMail: '메일', IntlBackslash: '왼쪽 Shift 옆 키', IntlYen: '¥', IntlRo: 'ろ' };
  const MAC = { ControlRight: '오른쪽 control', ControlLeft: '왼쪽 control', AltRight: '오른쪽 option', AltLeft: '왼쪽 option', MetaLeft: '왼쪽 command', MetaRight: '오른쪽 command', Backspace: 'delete', Enter: 'return', NumLock: 'clear', Delete: '앞으로 지우기' };
  const name = (code, os = 'win') => (os === 'mac' && MAC[code]) || SAY[code] || (/^Key[A-Z]$|^Digit\d$/.test(code) ? code.at(-1) : /^Numpad\d$/.test(code) ? '텐키 ' + code.at(-1) : code);

  /** 눌린 것을 센다. 뗀 지 limit(밀리초)보다 빨리 같은 것이 다시 눌리면 손으로는 하기 어려운 빠르기라 '두 번 눌림'으로 센다 */
  function tester(limit = 40) {
    const t = { limit, count: new Map(), held: new Map(), twice: new Map(), log: [], most: [], up: new Map() };
    t.down = (code, at) => {
      if (t.held.has(code)) return null; // 누르고 있어서 되풀이되는 신호
      const off = t.up.get(code), gap = off === undefined ? Infinity : at - off, bad = gap >= 0 && gap < t.limit; t.held.set(code, at); t.count.set(code, (t.count.get(code) || 0) + 1);
      if (bad) { const b = t.twice.get(code) || { n: 0, gap: Infinity }; t.twice.set(code, { n: b.n + 1, gap: Math.min(b.gap, Math.max(1, Math.round(gap))) }); }
      if (t.held.size > t.most.length) t.most = [...t.held.keys()]; t.log.push({ code, bad }); if (t.log.length > 200) t.log.shift(); return { bad, gap };
    };
    t.lift = (code, at) => { if (!t.held.has(code)) return false; t.held.delete(code); t.up.set(code, at); return true; };
    /** 창을 벗어나 뗀 신호를 못 받았을 때. 두 번 눌림을 재는 시각은 남기지 않는다 */
    t.drop = keep => { for (const c of [...t.held.keys()]) if (!keep?.(c)) { t.held.delete(c); t.up.delete(c); } };
    t.clear = () => { for (const m of [t.count, t.held, t.twice, t.up]) m.clear(); t.log.length = 0; t.most = []; };
    return t;
  }
  /** 자판에서 아직 안 눌린 자리. 브라우저가 볼 수 없는 키와 사람이 뺀 키는 세지 않는다 */
  const left = (blocks, t, skip = new Set()) => [...new Map(blocks.flatMap(b => b.keys).map(k => [k.code, k])).values()].filter(k => !k.blind && !skip.has(k.code) && !t.count.has(k.code)).map(k => k.code);
  const total = (blocks, skip = new Set()) => new Set(blocks.flatMap(b => b.keys).filter(k => !k.blind && !skip.has(k.code)).map(k => k.code)).size;
  function report(blocks, t, skip, os) {
    const all = total(blocks, skip), no = left(blocks, t, skip), say = c => name(c, os), twice = [...t.twice].map(([c, b]) => `${say(c)} ${b.n}번(${b.gap}ms)`);
    return [`키보드 테스트 결과`, `눌린 키: ${all}개 중 ${all - no.length}개`, `안 눌린 키: ${no.length ? no.length > 40 ? no.length + '개' : no.map(say).join(', ') : '없음'}`, `두 번 눌린 키: ${twice.join(', ') || '없음'}`, `함께 눌린 키: 가장 많을 때 ${t.most.length}개${t.most.length > 1 ? ` (${t.most.map(say).join(', ')})` : ''}`].join('\n');
  }

  /** 휠이 거꾸로 튄 것. 한쪽으로 굴리는 가운데 한 번만 반대로 갔다가 곧 돌아오면 센다 */
  function wheel(span = 150) { let a = null, b = null; const w = { up: 0, down: 0, bounce: 0, side: 0 }; w.roll = (dir, at) => { w[dir < 0 ? 'up' : 'down']++; const c = { dir, at }; if (a && b && a.dir === dir && b.dir !== dir && b.at - a.at < span && at - b.at < span) { w.bounce++; a = null; b = c; return true; } a = b; b = c; return false; }; w.clear = () => { a = b = null; w.up = w.down = w.bounce = 0; }; return w; }

  const api = { board, name, tester, left, total, report, wheel };
  if (typeof module !== 'undefined') module.exports = api; else root.Keys = api;
})(typeof window === 'undefined' ? globalThis : window);
