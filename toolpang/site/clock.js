// 현재 시간 시계의 셈: 한국 시각, 바늘 각도, 우리 서버의 시계와 견줘 이 기기가 몇 초 다른지. 화면은 clock-ui.js
(root => {
  const KST = 324e5, two = n => String(n).padStart(2, '0');
  // 한국은 늘 세계시보다 9시간 빠르다. 기기의 시간대가 달라도 한국 시각이 나온다
  const parts = t => { const d = new Date(t + KST); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay(), h: d.getUTCHours(), i: d.getUTCMinutes(), s: d.getUTCSeconds(), ms: d.getUTCMilliseconds() }; };
  // sec: 'on' 초, 'tenth' 0.1초, 'off' 분까지
  function face(t, { half = false, sec = 'on' } = {}) {
    const p = parts(t), list = [half ? String(p.h % 12 || 12) : two(p.h), two(p.i)]; if (sec !== 'off') list.push(two(p.s));
    return { half: half ? p.h < 12 ? '오전' : '오후' : '', list, tenth: sec === 'tenth' ? String(Math.floor(p.ms / 100)) : '' };
  }
  const hands = t => { const p = parts(t), s = p.s, m = p.i + s / 60; return { h: (p.h % 12 + m / 60) * 30, m: m * 6, s: s * 6 }; };
  // 다음에 화면이 바뀔 때까지 몇 밀리초인지
  const next = (t, sec) => { const u = sec === 'tenth' ? 100 : 1000; return u - ((t % u) + u) % u; };

  // ---- 서버의 시계와 견주기 ----
  // 서버는 초까지만 알려 준다. 응답 하나로는 1초 안에서만 알 수 있어서, 초가 넘어가는 때에 맞춰 몇 번 물어 범위를 좁힌다.
  // 범위 [lo, hi]: 이 기기의 시각에 더할 값(밀리초). sent와 got은 이 기기의 시각, date는 서버가 알려 준 초
  function meet(range, { sent, got, date }) { const lo = date - got, hi = date + 1000 - sent; if (!(got >= sent) || !Number.isFinite(date)) return range; if (!range) return { lo, hi }; const a = Math.max(range.lo, lo), b = Math.min(range.hi, hi); return a <= b ? { lo: a, hi: b } : null; }
  // 지금부터 얼마 뒤에 물으면 서버의 초가 바뀌는 때에 닿는지. trip: 오가는 데 걸린 시간
  const wait = (range, now, trip) => { const at = now + trip / 2 + (range.lo + range.hi) / 2; return (1000 - ((at % 1000) + 1000) % 1000) % 1000; };
  // 이 기기의 시계가 범위 안에 있으면 고치지 않는다
  const shift = range => !range || range.lo <= 0 && range.hi >= 0 ? 0 : Math.round((range.lo + range.hi) / 2);
  // ask(): { sent, got, date }, nap(ms), now(). 열 번을 넘기지 않는다
  async function sync({ ask, nap, now, most = 8, on = () => {} }) {
    let range = null, trip = Infinity, bad = 0;
    for (let n = 0; n < most; n++) {
      if (range) await nap(wait(range, now(), trip));
      let r; try { r = await ask(); } catch (e) { if (++bad > 1) return range; continue; }
      if (!Number.isFinite(r.date)) return null; trip = Math.min(trip, r.got - r.sent); const got = meet(range, r); if (!got) { range = null; trip = Infinity; if (++bad > 1) return null; continue; }
      range = got; on(range); if (range.hi - range.lo <= Math.max(40, trip * 1.3)) break;
    }
    return range;
  }
  // '2.3초', '3분 12초', '1시간 2분'
  function gap(ms) { const a = Math.abs(ms); if (a < 9950) return `${(a / 1000).toFixed(1).replace(/\.0$/, '')}초`; const s = Math.round(a / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); if (s < 60) return `${s}초`; if (h >= 48) return `${Math.floor(h / 24)}일 ${h % 24}시간`; return h ? `${h}시간 ${m}분` : `${m}분 ${s % 60}초`; }
  const say = ms => Math.abs(ms) < 450 ? '이 기기의 시계는 잘 맞아요' : `이 기기의 시계가 ${gap(ms)} ${ms > 0 ? '느려서' : '빨라서'} 맞춰 보여드려요`;
  const api = { KST, parts, face, hands, next, meet, wait, shift, sync, gap, say, two };
  if (typeof module === 'object') module.exports = api; else root.Clock = api;
})(typeof window === 'object' ? window : globalThis);
