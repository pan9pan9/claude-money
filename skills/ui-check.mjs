// 사용법: node skills/ui-check.mjs [--shots 폴더] [--only salary,wheel] [--widths 360,1280]
// 모든 쪽을 여러 폭으로 열어 깨진 화면을 찾는다. 조회만 한다. 문제가 있으면 종료 코드 1.
// 맥에 있는 크롬을 새 임시 프로필로 띄운다. 광고와 방문 통계 주소는 막는다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('../projects/02-calculator-site/site/', import.meta.url));
const arg = name => { const i = process.argv.indexOf('--' + name); return i < 0 ? '' : process.argv[i + 1]; };
const SHOTS = arg('shots'), ONLY = arg('only').split(',').filter(Boolean);
const WIDTHS = (arg('widths') || '320,375,600,768,900,1024,1440').split(',').map(Number);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', png: 'image/png', ico: 'image/x-icon', webmanifest: 'application/manifest+json', xml: 'text/xml', txt: 'text/plain' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** 쪽을 연 뒤 한 번 더 눌러 볼 것. 결과가 나온 화면까지 본다 */
const STATES = {
  salary: [['계산', `const i=document.querySelector('form input:not([type=checkbox])');i.value='50,000,000';i.dispatchEvent(new Event('input',{bubbles:true}))`]],
  ladder: [['결과', `document.querySelector('.ladder-cover .ds-button')?.click()`]],
  '*': [['접은 설명 펼침', `document.querySelectorAll('details').forEach(d=>d.open=true)`]],
};

/** 쪽 안에서 도는 검사. 깨진 것을 [종류, 어디, 얼마] 목록으로 돌려준다 */
function inspect() {
  const out = [], W = document.documentElement.clientWidth;
  const name = e => {
    const id = e.id ? '#' + e.id : '', cls = typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${e.tagName.toLowerCase()}${id}${cls}` + (e.textContent.trim() ? ` "${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}"` : '');
  };
  const seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return e.checkVisibility() && r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('[hidden],dialog:not([open])'); };
  const scrolls = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false; };
  const all = [...document.body.querySelectorAll('*')].filter(e => !e.closest('svg') || e.tagName === 'svg').filter(seen);

  if (document.documentElement.scrollWidth > W) out.push(['가로로 넘침', 'html', `${document.documentElement.scrollWidth - W}px`]);
  for (const e of all) {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if ((r.right > W + 1 || r.left < -1) && !scrolls(e) && s.position !== 'fixed') out.push(['화면 밖으로 나감', name(e), `${Math.round(Math.max(r.right - W, -r.left))}px`]);
    const text = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
    if (/^(BUTTON|A|LABEL|SPAN|STRONG|EM|H1|H2|H3|TH|TD|DT|DD|P|SELECT|OUTPUT)$/.test(e.tagName) && text) {
      if (/hidden|clip/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) out.push(['글자가 잘림', name(e), `${e.scrollWidth - e.clientWidth}px`]);
      if (s.overflowX === 'visible' && s.display !== 'inline' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(['글자가 칸 밖으로 나감', name(e), `${e.scrollWidth - e.clientWidth}px`]);
    }
    const lines = () => { const tops = [], walk = document.createTreeWalker(e, 4); for (let n; n = walk.nextNode();) if (n.data.trim()) { const q = document.createRange(); q.selectNode(n); for (const b of q.getClientRects()) if (b.width > 1 && !tops.some(t => Math.abs(t - b.top) < 9)) tops.push(b.top); } return tops.length; };
    if (e.matches('.ds-button:not(.tool-btn),.step-set button') && lines() > 1) out.push(['단추 글자가 두 줄', name(e), '']);
    if (e.matches('.tool strong') && lines() > 2) out.push(['도구 이름이 세 줄 이상', name(e), '']);
    // 상자 밖으로: 가장 가까운 상자의 안쪽보다 튀어나온 것
    const box = e.parentElement?.closest('.panel,.tool,.hello,.drop,.unit,.signer,.toast,.bar-top,.faq,.fold,td,th');
    if (box && s.position !== 'absolute' && s.position !== 'fixed' && !box.matches('.is-app')) {
      let cut = false; for (let p = e.parentElement; p && p !== box.parentElement; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) { cut = true; break; }
      const q = box.getBoundingClientRect(); if (!cut && (r.right > q.right + 1 || r.left < q.left - 1)) out.push(['상자 밖으로 나감', `${name(e)} (상자 ${name(box).split(' ')[0]})`, `${Math.round(Math.max(r.right - q.right, q.left - r.left))}px`]);
    }
    if (e.matches('select')) {
      const c = document.createElement('canvas').getContext('2d'); c.font = s.font;
      const need = c.measureText(e.selectedOptions[0]?.text || '').width + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight);
      if (need > r.width + 1) out.push(['고른 글자가 잘림', name(e).slice(0, 40), `${Math.round(need - r.width)}px`]);
    }
    if (e.matches('input:not([type=checkbox],[type=range],[type=file],[type=color],[type=radio])')) {
      const c = document.createElement('canvas').getContext('2d'); c.font = s.font;
      const say = e.value || e.placeholder, need = c.measureText(say).width + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight);
      if (need > r.width + 1) out.push(['칸 글자가 잘림', `${name(e)} "${say.slice(0, 20)}"`, `${Math.round(need - r.width)}px`]);
    }
    if (W < 768 && e.matches('button,a.ds-button,select,summary,input:not([type=checkbox],[type=file],[type=radio],[type=color])') && (r.height < 32 || r.width < 32)) out.push(['누르기 작음', name(e), `${Math.round(r.width)}×${Math.round(r.height)}`]);
  }
  // 글자끼리 겹침: 글자를 바로 품은 것들의 실제 글자 상자를 견준다
  const texts = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('.sheet,.view,canvas')).slice(0, 700).map(e => {
    const boxes = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).flatMap(n => { const q = document.createRange(); q.selectNode(n); return [...q.getClientRects()]; });
    return { e, boxes };
  });
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < Math.min(texts.length, i + 40); j++) {
    const a = texts[i], b = texts[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    if (a.boxes.some(p => b.boxes.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 6)) && ![a.e, b.e].some(e => e.closest('.peek,.is-sticky,.bar-top,[style*=absolute]') || getComputedStyle(e).position === 'fixed')) out.push(['글자가 겹침', `${name(a.e)} ↔ ${name(b.e)}`, '']);
  }
  const once = new Set();
  return out.filter(o => { const k = o.join('|'); return !once.has(k) && once.add(k); });
}

const server = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(SITE, p === '/' ? 'index.html' : path.extname(p) ? p : p + '.html');
  if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const HOST = `http://127.0.0.1:${server.address().port}`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-check-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--hide-scrollbars', '--host-resolver-rules=MAP *.googlesyndication.com 127.0.0.1:9, MAP *.cloudflareinsights.com 127.0.0.1:9, MAP *.doubleclick.net 127.0.0.1:9', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((ok, no) => {
  let log = ''; chrome.stderr.on('data', d => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
  chrome.on('exit', () => no(new Error('크롬이 뜨지 않음: ' + log.slice(0, 300)))); setTimeout(() => no(new Error('크롬이 15초 안에 뜨지 않음')), 15000);
});
const sock = new WebSocket(ws), wait = new Map(); let id = 0;
await new Promise(r => sock.onopen = r);
sock.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { const [ok, no] = wait.get(d.id); wait.delete(d.id); d.error ? no(new Error(d.error.message)) : ok(d.result); } };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); sock.send(JSON.stringify({ id, method, params, sessionId })); });

const pages = fs.readdirSync(SITE).filter(f => f.endsWith('.html') && f !== '404.html').map(f => f.replace('.html', '')).filter(p => !ONLY.length || ONLY.includes(p));
const bad = [], queue = pages.flatMap(p => WIDTHS.map(w => [p, w]));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

async function worker() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cmd = (m, p) => send(m, p, sessionId), run = async (code) => { const r = await cmd('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await cmd('Page.enable');
  while (queue.length) {
    const [p, w] = queue.shift();
    await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: w < 768 ? 780 : 900, deviceScaleFactor: 1, mobile: w < 768 });
    await cmd('Page.navigate', { url: `${HOST}/${p === 'index' ? '' : p}` });
    for (let i = 0; i < 100; i++) { await sleep(40); if (await run(`location.href!=='about:blank'&&document.readyState==='complete'`).catch(() => false)) break; }
    await run(`Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,4000))]).then(()=>1)`); await sleep(150);
    for (const [say, code] of [['', ''], ...(STATES[p] || []), ...STATES['*']]) {
      if (code) { await run(`{${code}};1`).catch(e => bad.push([p, w, say, '누르다 오류', e.message.slice(0, 80), ''])); await sleep(200); }
      for (const o of await run(`(${inspect})()`)) bad.push([p, w, say, ...o]);
      if (SHOTS && say !== '접은 설명 펼침') {
        const h = Math.min(4000, await run('document.documentElement.scrollHeight'));
        const { data } = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
        fs.writeFileSync(path.join(SHOTS, `${p}-${w}${say ? '-' + say : ''}.jpg`), Buffer.from(data, 'base64'));
      }
    }
  }
}
try { await Promise.all(Array.from({ length: 8 }, worker)); }
finally { chrome.kill(); server.close(); sock.close(); await sleep(300); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }

// 같은 문제는 폭을 묶어 한 줄로
const lines = new Map();
for (const [p, w, say, kind, where, much] of bad) { const k = `${p}|${kind}|${where.replace(/"[^"]*"/g, '')}`; const l = lines.get(k) || { p, kind, where, w: new Set(), much }; l.w.add(w); l.n = (l.n || new Set()).add(where); if (say) l.say ??= say; lines.set(k, l); }
const list = [...lines.values()].sort((a, b) => a.p.localeCompare(b.p) || a.kind.localeCompare(b.kind));
console.log(`쪽 ${pages.length} × 폭 ${WIDTHS.join('·')}`);
for (const l of list) console.log(`- /${l.p === 'index' ? '' : l.p} [${[...l.w].join(',')}] ${l.kind}: ${l.where} ${l.much}${l.n.size > 1 ? ` 외 ${l.n.size - 1}곳` : ''}${l.say ? ` (${l.say})` : ''}`);
console.log(list.length ? `문제 ${list.length}개` : '문제 없음');
process.exitCode = list.length ? 1 : 0;
