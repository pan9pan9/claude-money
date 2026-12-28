// 내 IP 확인: 접속 정보 읽기, 주소 종류, 기기 이름, IP 대역 계산. 화면은 pages/my-ip.js
const MyIP = (() => {
  // Cloudflare가 우리 주소에 붙여 주는 /cdn-cgi/trace의 글(이름=값). 우리 서버에 남는 것은 없다
  const trace = text => Object.fromEntries(String(text).split('\n').map(l => l.split(/=(.*)/s)).filter(p => p.length > 1).map(([k, v]) => [k, v.trim()]));
  const v4 = s => { const p = String(s).trim().split('.'); return p.length === 4 && p.every(x => /^\d{1,3}$/.test(x) && +x < 256) ? p.reduce((a, x) => a * 256 + +x, 0) : null; };
  const dot = n => [24, 16, 8, 0].map(b => Math.floor(n / 2 ** b) % 256).join('.');
  // IPv6를 여덟 묶음으로
  const v6 = s => { s = String(s).trim().toLowerCase(); if (!/^[0-9a-f:]+$/.test(s) || !s.includes(':') || s.split('::').length > 2 || /:::/.test(s)) return null; const [a, b] = s.split('::'), A = a ? a.split(':') : [], B = b ? b.split(':') : [], gap = 8 - A.length - B.length; if (s.includes('::') ? gap < 1 : gap !== 0) return null; const p = [...A, ...Array(gap).fill('0'), ...B]; return p.length === 8 && p.every(x => /^[0-9a-f]{1,4}$/.test(x)) ? p.map(x => parseInt(x, 16)) : null; };
  const kind = s => v4(s) !== null ? 'IPv4' : v6(s) ? 'IPv6' : '';
  // 특별한 쓰임이 정해진 IPv4 (RFC 1918, 6598, 3927, 1122)
  const RANGE = [['10.0.0.0', 8, '집·회사 안에서 쓰는 주소'], ['172.16.0.0', 12, '집·회사 안에서 쓰는 주소'], ['192.168.0.0', 16, '집·회사 안에서 쓰는 주소'], ['100.64.0.0', 10, '통신사가 여러 집에 나눠 쓰는 주소'], ['169.254.0.0', 16, '공유기에서 주소를 못 받았을 때 붙는 주소'], ['127.0.0.0', 8, '이 컴퓨터 자신을 가리키는 주소']];
  const use = s => { const n = v4(s); return n === null ? '' : RANGE.find(([b, len]) => Math.floor(n / 2 ** (32 - len)) === Math.floor(v4(b) / 2 ** (32 - len)))?.[2] || '인터넷에서 쓰는 주소'; };
  // '192.168.0.10/24', '192.168.0.10 255.255.255.0'
  function range(text) {
    const m = /^\s*([\d.]+)\s*(?:\/\s*(\d{1,2})|[\s/]+([\d.]+))?\s*$/.exec(text), ip = m && v4(m[1]); if (!m || ip === null) return null;
    let len = m[2] === undefined ? 24 : +m[2]; if (m[3]) { const mask = v4(m[3]); if (mask === null) return null; len = [...Array(33).keys()].find(l => 2 ** 32 - 2 ** (32 - l) === mask); if (len === undefined) return null; } if (len > 32) return null;
    const size = 2 ** (32 - len), net = Math.floor(ip / size) * size, last = net + size - 1, plain = len < 31;
    return { ip: dot(ip), len, net: dot(net), last: dot(last), mask: dot(2 ** 32 - size), wild: dot(size - 1), from: dot(plain ? net + 1 : net), to: dot(plain ? last - 1 : last), hosts: plain ? size - 2 : size, use: use(m[1]), given: !!(m[2] || m[3]) };
  }
  // 브라우저와 운영체제 이름. 큰 버전만
  function device(ua, touch = 0) {
    const v = re => ua.match(re)?.[1]?.split('.')[0], B = [['네이버 앱', /NAVER\(inapp; [^;]*; \d+; ([\d.]+)/], ['카카오톡 안 브라우저', /KAKAOTALK[ /]([\d.]+)/], ['인스타그램 안 브라우저', /Instagram ([\d.]+)/], ['네이버 웨일', /Whale\/([\d.]+)/], ['삼성 인터넷', /SamsungBrowser\/([\d.]+)/], ['엣지', /Edg(?:A|iOS)?\/([\d.]+)/], ['오페라', /OPR\/([\d.]+)/], ['파이어폭스', /(?:Firefox|FxiOS)\/([\d.]+)/], ['크롬', /(?:Chrome|CriOS)\/([\d.]+)/], ['사파리', /Version\/([\d.]+).*Safari/]].find(([, re]) => re.test(ua));
    const os = /iPhone/.test(ua) ? '아이폰' : /iPad/.test(ua) || /Macintosh/.test(ua) && touch > 1 ? '아이패드' : /Android/.test(ua) ? '안드로이드' : /Windows/.test(ua) ? '윈도우' : /CrOS/.test(ua) ? '크롬북' : /Macintosh/.test(ua) ? '맥' : /Linux/.test(ua) ? '리눅스' : '';
    return { browser: B ? `${B[0]} ${v(B[1])}` : '', os };
  }
  const country = code => { if (!/^[A-Z]{2}$/.test(code || '') || code === 'XX' || code === 'T1') return ''; try { return new Intl.DisplayNames(['ko'], { type: 'region' }).of(code); } catch (e) { return code; } };
  return { trace, v4, v6, kind, use, range, device, country };
})();
if (typeof module !== 'undefined') module.exports = MyIP;
