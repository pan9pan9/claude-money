// 달마다 달력 그림(site/img/2027-01.png … 2027-12.png)을 만든다. 달력을 그리는 코드나 공휴일을 고치면 `node build.js && node scripts/month-shots.js && node build.js`.
// 쪽을 그대로 크롬에 띄우고 가로·한 달로 맞춘 뒤 '이미지'를 눌러, 저장될 그림을 받아 온다
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process'), S = __dirname + '/../site/', YEAR = 2027;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'months-')), f = path.join(dir, 'calendar.html');
const html = fs.readFileSync(S + 'calendar.html', 'utf8').replace(/<script src="\/([\w-]+\.js)"><\/script>/g, (_, x) => `<script>${fs.readFileSync(S + x, 'utf8').replace(/<\/script/g, '<\\/script')}</script>`).replace(/(href|src)="\/(style\.css|img\/|i\/)/g, `$1="file://${S}$2`);
fs.writeFileSync(f, html + `<script>addEventListener('load', async () => { const $ = id => document.getElementById(id), out = document.createElement('div'); let ok; Papers.inside.save = b => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); };
  for (const [k, v] of [['span', 'month'], ['way', 'wide']]) { $(k).value = v; $(k).dispatchEvent(new Event('input', { bubbles: true })); } while (!$('prev').disabled) $('prev').click();
  for (let m = 1; m <= 12; m++) { const got = new Promise(r => { ok = r; }); $('image').click(); const p = document.createElement('p'); p.id = 'shot' + m; p.textContent = await got; out.append(p); while ($('image').disabled) await new Promise(r => setTimeout(r, 20)); $('next').click(); } document.body.replaceChildren(out); });</script>`);
execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1200,900', '--allow-file-access-from-files', `--user-data-dir=${path.join(dir, 'p')}`, '--virtual-time-budget=30000', '--dump-dom', 'file://' + f], { timeout: 60000, maxBuffer: 1 << 28 }, (e, out) => {
  const got = [...String(out).matchAll(/<p id="shot(\d+)">data:image\/png;base64,([^<]+)<\/p>/g)]; let sum = 0;
  if (got.length !== 12) { console.error(`${got.length}/12장뿐`, e?.message.slice(0, 200) || ''); process.exitCode = 1; }
  for (const [, m, b] of got) { const x = Buffer.from(b, 'base64'); sum += x.length; fs.writeFileSync(`${S}img/${YEAR}-${m.padStart(2, '0')}.png`, x); }
  console.log(`달력 그림 ${got.length}장, ${Math.round(sum / 1024)}KB`); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});
