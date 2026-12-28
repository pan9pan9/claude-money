// 인원별 대진표 그림(site/img/kdk-4.png, cup-8.png …)을 만든다. 그림을 그리는 코드나 kdk.js의 TABLE을 고치면 `node build.js && node scripts/shots.js && node build.js`.
// 쪽을 그대로 크롬에 띄우고 인원을 바꿔 가며 '이미지 저장'을 눌러, 저장될 그림을 받아 온다
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process'), S = __dirname + '/../site/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-'));
const JOBS = [['kdk', 'kdk', range(4, 24)], ['tournament', 'cup', [...range(3, 16), 32]]];
const shoot = ([page, name, sizes]) => new Promise(done => {
  const f = path.join(dir, name + '.html'), html = fs.readFileSync(`${S}${page}.html`, 'utf8').replace(/<script src="\/([\w-]+\.js)"><\/script>/g, (_, x) => `<script>${fs.readFileSync(S + x, 'utf8').replace(/<\/script/g, '<\\/script')}</script>`).replace(/(href|src)="\/(style\.css|img\/|i\/)/g, `$1="file://${S}$2`);
  fs.writeFileSync(f, html + `<script>addEventListener('load', async () => { const out = document.createElement('div'); for (const w of [400, 600, 700]) await document.fonts.load(w + ' 20px "Pretendard Variable"', document.body.textContent.replace(/\\s/g, '') + '0123456789');
    for (const n of ${JSON.stringify(sizes)}) { const box = document.getElementById('n'); box.value = n; box.dispatchEvent(new Event('input')); const got = new Promise(ok => { Draw.image = (b, canvas) => ok(canvas.toDataURL('image/png')); }); document.getElementById('blank-image').click(); const p = document.createElement('p'); p.id = 'shot' + n; p.textContent = await got; out.append(p); } document.body.replaceChildren(out); });</script>`);
  execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1200,900', '--allow-file-access-from-files', `--user-data-dir=${path.join(dir, 'p-' + name)}`, '--virtual-time-budget=20000', '--dump-dom', 'file://' + f], { timeout: 60000, maxBuffer: 1 << 28 }, (e, out) => {
    const got = [...String(out).matchAll(/<p id="shot(\d+)">data:image\/png;base64,([^<]+)<\/p>/g)]; let sum = 0;
    if (got.length !== sizes.length) { console.error(`${name}: ${got.length}/${sizes.length}장뿐`, e?.message.slice(0, 200) || ''); process.exitCode = 1; }
    for (const [, n, b] of got) { const x = Buffer.from(b, 'base64'); sum += x.length; fs.writeFileSync(`${S}img/${name}-${n}.png`, x); } console.log(`${name} 그림 ${got.length}장, ${Math.round(sum / 1024)}KB`); done(); });
});
Promise.all(JOBS.map(shoot)).then(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
