// 학점 계산기의 셈. 화면은 gpa-ui.js. 평점은 100배, 학점은 10배 정수로 셈해서 3.495 같은 값이 어긋나지 않게 한다
(root => {
  const SCALES = {
    4.5: { max: 450, points: { 'A+': 450, A0: 400, 'B+': 350, B0: 300, 'C+': 250, C0: 200, 'D+': 150, D0: 100, F: 0 } },
    4.3: { max: 430, points: { 'A+': 430, A0: 400, 'A-': 370, 'B+': 330, B0: 300, 'B-': 270, 'C+': 230, C0: 200, 'C-': 170, 'D+': 130, D0: 100, 'D-': 70, F: 0 } },
    '4.0': { max: 400, points: { 'A+': 400, A0: 400, 'A-': 370, 'B+': 330, B0: 300, 'B-': 270, 'C+': 230, C0: 200, 'C-': 170, 'D+': 130, D0: 100, 'D-': 70, F: 0 } }
  };
  const GRADES = ['A+', 'A0', 'A-', 'B+', 'B0', 'B-', 'C+', 'C0', 'C-', 'D+', 'D0', 'D-', 'F'], PASS = ['P', 'NP'];
  // 학교마다 다른 점수(custom: { 'A-': 380 })를 덮어쓴다. null이면 그 등급이 없는 학교
  const points = (scale, custom = {}) => Object.fromEntries(GRADES.map(g => [g, custom[g] !== undefined ? custom[g] : SCALES[scale].points[g]]).filter(([, v]) => v !== undefined && v !== null));
  const round = (sum, credit, how) => credit ? how === 'cut' ? Math.floor(sum / credit) : Math.floor((2 * sum + credit) / (2 * credit)) : null;
  const key = n => n.replace(/\s/g, '').toLowerCase();
  const say = v => v === null ? '-' : (v / 100).toFixed(2);
  const c10 = v => Math.round(Number(v) * 10) || 0, p100 = v => Math.round(Number(v) * 100) || 0;

  // terms: [{ name, sum, gpa, credit, mgpa, mcredit, rows: [{ n, c, g, m, r }] }]. sum이면 과목 없이 평점과 학점만 넣은 학기
  function compute({ scale = '4.5', custom, how = 'near', skipF = false, terms }) {
    const table = points(scale, custom), gone = new Set(), lost = [], unknown = new Set(), twice = [], seen = new Map();
    terms.forEach((t, i) => { if (!t.sum) t.rows.forEach((r, j) => {
      const k = key(r.n || ''); if (!k || !r.g) return;
      const before = seen.get(k);
      if (r.r) { if (before) gone.add(before.id); else lost.push({ name: r.n.trim(), sum: terms.slice(0, i).some(x => x.sum) }); }
      else if (before) twice.push(r.n.trim());
      seen.set(k, { id: i + '.' + j });
    }); });
    const zero = () => ({ sum: 0, credit: 0, earned: 0 }), all = zero(), major = zero(), out = [];
    const add = (o, sum, credit, earned) => { o.sum += sum; o.credit += credit; o.earned += earned; };
    const end = o => ({ ...o, gpa: round(o.sum, o.credit, how) });
    terms.forEach((t, i) => {
      const mine = zero(), own = zero(); let count = 0;
      const put = (sum, credit, earned, isMajor, dropped) => { add(mine, sum, credit, earned); if (isMajor) add(own, sum, credit, earned); if (dropped) return; add(all, sum, credit, earned); if (isMajor) add(major, sum, credit, earned); };
      if (t.sum) { const c = c10(t.credit), g = p100(t.gpa); if (c) { add(mine, g * c, c, c); add(all, g * c, c, c); count = 1; } const mc = c10(t.mcredit), mg = p100(t.mgpa); if (mc) { add(own, mg * mc, mc, mc); add(major, mg * mc, mc, mc); } }
      else t.rows.forEach((r, j) => {
        const c = c10(r.c); if (!r.g || !c) return; count++;
        const dropped = gone.has(i + '.' + j);
        if (r.g === 'P') return put(0, 0, c, r.m, dropped); if (r.g === 'NP') return;
        const p = table[r.g]; if (p === undefined) { unknown.add(r.g); return; }
        if (r.g === 'F') { if (!skipF) put(0, c, 0, r.m, dropped); return; }
        put(p * c, c, c, r.m, dropped);
      });
      out.push({ name: t.name, count, major: end(own), ...end(mine) });
    });
    return { all: end(all), major: end(major), terms: out, gone, lost, twice: [...new Set(twice)], unknown: [...unknown], table };
  }

  // 목표까지: 지금 합(sum)과 학점(credit), 목표(100배), 남은 학점(10배). 올림해서 적어도 목표가 되게 한다
  function need(now, target, rest, table) {
    if (!rest) return null;
    const top = Math.max(...Object.values(table)), want = target * (now.credit + rest) - now.sum, avg = Math.max(0, Math.ceil(want / rest - 1e-9));
    const best = Math.floor((now.sum + top * rest) / (now.credit + rest) + 1e-9), low = Math.floor(now.sum / (now.credit + rest) + 1e-9);
    const o = { avg, best, low, ok: want <= top * rest, done: want <= 0, mix: null, all: [] };
    for (const g of ['A+', 'A0', 'B+', 'B0']) if (table[g] !== undefined && !o.all.some(x => x.point === table[g])) o.all.push({ grade: g, point: table[g], gpa: round(now.sum + table[g] * rest, now.credit + rest) });
    const n = Math.round(rest / 30); // 3학점 과목 몇 개
    if (o.ok && !o.done && n && rest % 30 === 0) {
      const list = GRADES.filter(g => table[g] !== undefined), hi = list.filter(g => table[g] * rest >= want - 1e-9).at(-1), low = list.find(g => table[g] < table[hi]);
      const k = low ? Math.ceil((want / 30 - table[low] * n) / (table[hi] - table[low]) - 1e-9) : n;
      o.mix = [[hi, k], [low, n - k]].filter(x => x[1] > 0);
    }
    return o;
  }

  // 백분율. 학교가 공개한 식과 표만 이름을 붙인다. 표에 없는 낮은 평점은 null
  const EWHA = '1111111111111112111111111111111111111111111111111112111111111111111111111111111111111112111111111111111111111111111111111112111111111111111111111111111111111112111111111111111111111111111111111112111111111111111111111111111111111112111111111111111111111111111111111112151111111111111111111111111111151111011111111111111111111111141011111111111111111011111111111111111016111111011111101111110111111014011110111011110111011110111011';
  const ewha = p => { let v = 558; for (let i = 0; i < p; i++) v += Number(EWHA[i]); return v / 10; };
  // 부산대 표는 0.1 간격의 칸이고, 등급의 점수에 딱 맞으면 한 칸 아래다(4.00은 94점, 4.01은 95점)
  const pusan = (plus, edge) => p => p < 101 ? null : Math.floor(p / 10) + plus - (edge.includes(p) ? 1 : 0);
  const PERCENT = {
    ratio: { name: '만점으로 나누기 (평점 ÷ 만점 × 100)', on: ['4.5', '4.3', '4.0'], f: (p, max) => Math.round(p / max * 1000) / 10 },
    ajou: { name: '아주대 기준 (평점 × 10 + 55)', on: ['4.5'], f: p => p < 100 ? null : (p + 550) / 10 },
    pusan45: { name: '부산대 표 (4.5 만점)', on: ['4.5'], f: pusan(55, [400, 350, 300, 250, 200, 150]) },
    snu: { name: '서울대 기준 (평점 × 10 + 57)', on: ['4.3'], f: p => (p + 570) / 10 },
    ewha: { name: '이화여대 표', on: ['4.3'], f: ewha },
    pusan43: { name: '부산대 표 (4.3 만점)', on: ['4.3'], f: pusan(57, [400, 370, 330, 300, 270, 230, 200, 170, 130]) }
  };
  const percent = (how, p, max) => PERCENT[how].f(p, max);

  // 성적표를 표째 붙여 넣은 글을 과목 줄로. 머리줄이 있으면 그 칸을, 없으면 생김새로 찾는다
  const GRADE = /^(?:([ABCD])\s*([+0oO○-]|플러스|제로|마이너스)?|([FPSU])|(NP|N\/P|N|PASS|FAIL))$/i;
  const grade = t => { const m = GRADE.exec(t.trim().replace(/[–—−]/g, '-').replace(/＋/g, '+')); if (!m) return null;
    if (m[1]) return m[1].toUpperCase() + (/^(\+|플러스)$/.test(m[2] || '') ? '+' : /^(-|마이너스)$/.test(m[2] || '') ? '-' : '0');
    const g = (m[3] || m[4]).toUpperCase(); return g === 'S' || g === 'PASS' ? 'P' : g === 'F' || g === 'FAIL' ? 'F' : g === 'P' ? 'P' : 'NP'; };
  const TERM = /(?:(\d{4})\s*(?:학년도|년도|년|-|\/|\.)?\s*)?(?:([1-6])\s*학년\s*)?(?:(1|2)\s*학기|(여름|겨울|하계|동계)\s*(?:계절\s*)?(?:학기|수업)?)/;
  const term = t => { const m = TERM.exec(t); if (!m || !(m[1] || m[2] || m[3] || m[4])) return null; const s = m[3] ? m[3] + '학기' : /여름|하계/.test(m[4]) ? '여름학기' : '겨울학기'; return m[2] ? `${m[2]}학년 ${s}` : m[1] ? `${m[1]}년 ${s}` : null; };
  const HEAD = { name: /^(?!.*(번호|코드|구분|영역|학점|성적|등급)).*(과목|강의명)/, credit: /^학점|이수학점|취득학점/, grade: /등급|^성적|평어|학점등급/, kind: /^이수$|구분|영역/, year: /년도|^학년도/, half: /^(이수|수강|개설)?학기/, again: /재수강/ };
  const MAJOR = /전공|전필|전선|전기|전심|주전/;
  const KIND = /^(전공(필수|선택|기초|심화|핵심)?|교양(필수|선택)?|전필|전선|전기|전심|교필|교선|일선|자선|일반선택|자유선택|(기초|균형|핵심|공통|중핵)교양|학문기초|교직)$/;
  function parse(text) {
    const terms = [], bad = []; let now = null, head = null;
    const into = name => { now = terms.find(t => t.name === name); if (!now) terms.push(now = { name, sum: false, rows: [] }); };
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.replace(/\u00a0/g, ' ').trim(); if (!line) continue;
      let cells = raw.includes('\t') ? raw.split('\t').map(s => s.trim()) : line.split(/\s{2,}|\s*[|,]\s*/).map(s => s.trim());
      const found = {}; cells.forEach((c, i) => { for (const k in HEAD) if (found[k] === undefined && c.length < 9 && HEAD[k].test(c.replace(/\s/g, ''))) { found[k] = i; break; } });
      if (found.grade !== undefined && found.credit !== undefined && !cells.some(c => grade(c))) { head = found; continue; }
      let r = null, when = null;
      if (head && cells.length > Math.max(head.grade, head.credit) && grade(cells[head.grade])) {
        const c = Number(cells[head.credit]);
        if (c > 0 && c <= 30) { r = { n: cells[head.name] || '', c: String(c), g: grade(cells[head.grade]), m: MAJOR.test(cells[head.kind] || ''), r: head.again !== undefined && /^(y|o|○|재|r|1|예)/i.test(cells[head.again] || '') };
          if (head.year !== undefined && head.half !== undefined) when = term(`${cells[head.year].replace(/\D/g, '')}년 ${/^[12]$/.test(cells[head.half]) ? cells[head.half] + '학기' : cells[head.half]}`); else if (head.half !== undefined) when = term(cells[head.half]); }
      }
      if (!r) {
        // 한 칸 띄어쓰기로만 나뉜 줄은 낱말로 쪼개 뒤에서부터 성적과 학점을 찾는다
        if (cells.length < 3) cells = line.split(/\s+/);
        const at = cells.findLastIndex(c => grade(c) && !/^[1-9]$/.test(c));
        if (at < 0) { const t = term(line); if (t) into(t); else if (/[가-힣A-Za-z]{2}/.test(line) && /\d/.test(line)) bad.push(line.slice(0, 40)); continue; }
        const nums = cells.map((c, i) => [i, /^\d{1,2}(\.\d)?0?(학점)?$/.test(c) ? parseFloat(c) : NaN]).filter(([, v]) => v > 0 && v <= 18 && v % .5 === 0), near = nums.filter(([i]) => i < at).at(-1) || nums.find(([i]) => i > at);
        if (!near) { bad.push(line.slice(0, 40)); continue; }
        const [ci, c] = near, rest = cells.map((x, i) => [x, i]).filter(([x, i]) => i !== at && i !== ci && /[가-힣A-Za-z]{2}/.test(x) && !/^[A-Z]{1,5}\d+[-\d]*$/i.test(x));
        const kind = rest.filter(([x]) => KIND.test(x) && rest.length > 1), again = rest.filter(([x]) => /^\(?재수강\)?$/.test(x)), skip = [...kind, ...again].map(x => x[1]), body = rest.filter(([x, i]) => !skip.includes(i) && !term(x));
        // 표에서 온 줄은 가장 긴 칸이 이름이고, 낱말로 쪼갠 줄은 '미적분학 2'처럼 이름 뒤의 숫자까지 이름이다
        const table = raw.includes('\t') || /\s{2,}|[|,]/.test(line), from = body[0]?.[1];
        const words = table ? [body.sort((a, b) => b[0].length - a[0].length)[0]?.[0] || ''] : from < ci ? cells.slice(from, ci).filter((x, i) => !skip.includes(from + i)) : body.map(x => x[0]);
        r = { n: words.join(' ').trim(), c: String(c), g: grade(cells[at]), m: kind.some(([x]) => MAJOR.test(x)), r: again.length > 0 };
        when = term(line);
      }
      if (when) into(when); else if (!now) into('');
      now.rows.push(r);
    }
    return { terms: terms.filter(t => t.rows.length), bad };
  }

  // 다음 학기 이름: 1학년 1학기 → 1학년 2학기 → 2학년 1학기. 2026년 1학기도 된다
  function nextName(name, n) {
    const m = /^(\d+)(학년|년)\s*(1학기|2학기|여름학기|겨울학기)$/.exec((name || '').trim()); if (!m) return `${Math.floor(n / 2) + 1}학년 ${n % 2 + 1}학기`;
    return /^(1|여름)/.test(m[3]) ? `${m[1]}${m[2]} 2학기` : `${Number(m[1]) + 1}${m[2]} 1학기`;
  }
  const short = n => { const m = /^(\d+)(학년|년)\s*(1|2|여름|겨울)/.exec(n.trim()); return m ? `${m[1].slice(-2)}-${m[3]}` : n.trim() || '학기'; };
  const api = { SCALES, GRADES, PASS, PERCENT, points, round, say, c10, p100, compute, need, percent, grade, term, parse, nextName, short };
  if (typeof module === 'object') module.exports = api; else root.Gpa = api;
})(globalThis);
