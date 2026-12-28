// 링크를 카톡·블로그에 붙였을 때 보이는 미리보기 그림을 만든다. 도구를 더하거나 이름을 바꾸면 `node build.js` 뒤에 `node og.js`
// 만들어진 쪽에서 이름과 도구 그림을 읽고, 크롬을 따로 띄워 화면을 찍는다(쓰던 크롬 창은 건드리지 않는다)
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process'), S = __dirname + '/site/', OUT = S + 'og/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', only = process.argv.slice(2);
const home = fs.readFileSync(S + 'index.html', 'utf8'), css = fs.readFileSync(S + 'style.css', 'utf8'), logo = /<a class="logo" href="\/">([\s\S]*?)<\/a>/.exec(home)[1];
const cards = [...home.matchAll(/<a class="tool" href="\/([a-z0-9-]+)"><img class="tool-icon" src="\/i\/([a-z_]+)\.svg"[^>]*><span class="tool-body"><strong>(.*?)<\/strong>/g)].map(m => ({ id: m[1], art: `<img src="data:image/svg+xml;base64,${fs.readFileSync(S + 'i/' + m[2] + '.svg').toString('base64')}">`, name: m[3].replace(/\u2060|<wbr>/g, '') }));
cards.push({ id: 'home', name: '한글·PDF·사진<br>무료 도구 모음', art: cards.find(c => c.id === 'pdf-merge').art });
const FILES = /^(hwp|pdf|photo)/, html = c => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><style>${css}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#f4f6fa}.og{box-sizing:border-box;width:1200px;height:630px;padding:72px 80px;display:grid;grid-template-columns:1fr 300px;align-items:center;column-gap:56px;grid-template-rows:1fr auto;color:#1c2742;font-family:'Pretendard Variable',sans-serif}
.og b{font-size:${c.name.replace('<br>', '').length > 11 ? 84 : 100}px;line-height:1.18;font-weight:600;letter-spacing:-.03em;word-break:keep-all;text-wrap:balance}.og .tool-icon{width:300px;height:300px;border-radius:64px;background:#fff;border:2px solid #cfd6e4;display:grid;place-items:center}.og .tool-icon img{width:188px;height:188px}
.og p{grid-column:1/-1;margin:0;display:flex;align-items:center;justify-content:space-between;font-size:36px;color:#3b4660}.og .logo{display:flex;align-items:center;gap:16px;font-size:40px;font-weight:600;color:#1c2742}.og .logo svg{width:56px;height:56px}</style>
<div class="og"><b>${c.name.replaceAll('·', '\u2060·<wbr>')}</b><span class="tool-icon">${c.art}</span><p><span class="logo">${logo}</span><span>${FILES.test(c.id) || c.id === 'home' ? '무료 · 설치 없음 · 파일은 내 기기 안에서만' : '무료 · 가입 없음'}</span></p></div>`;
const shot = (c, dir) => new Promise((ok, no) => { const f = path.join(dir, c.id + '.html'); fs.writeFileSync(f, html(c)); execFile(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${path.join(dir, 'p-' + c.id)}`, '--window-size=1200,630', '--virtual-time-budget=6000', `--screenshot=${OUT}${c.id}.png`, 'file://' + f], { timeout: 40000 }, e => fs.existsSync(OUT + c.id + '.png') ? ok() : no(e)); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'og-')), wait = cards.filter(c => !only.length || only.includes(c.id)); const n = wait.length;
  try { await Promise.all([0, 1, 2, 3].map(async () => { while (wait.length) await shot(wait.shift(), dir); })); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(`미리보기 그림 ${n}장`);
})().catch(e => { console.error(e); process.exit(1); });
