// 새로 만들거나 고친 쪽을 네이버·빙 등에 알린다(IndexNow). 구글은 이 방식을 쓰지 않는다.
// 사용법: 그날 만들 것을 다 공개하고 site-check가 "문제 없음"인 뒤 `node skills/indexnow.mjs`. 하루에 한 번만, 내용이 바뀐 쪽만 보낸다.
// 보내는 것은 공개된 주소뿐이다. 보낸 기록은 records/indexnow.json
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), site = path.join(root, 'projects/02-calculator-site/site'), log = path.join(root, 'records/indexnow.json');
const HOST = 'tool.pangpang.me', key = fs.readdirSync(site).map(f => /^([0-9a-f]{32})\.txt$/.exec(f)?.[1]).find(Boolean);
// 기록할 곳이 없으면(따로 둔 작업본) 보내지 않는다. 기록이 없으면 모든 쪽을 또 보내게 된다
if (!fs.existsSync(path.dirname(log))) { console.error('records 폴더가 없어요. 본 작업 폴더에서 돌리세요.'); process.exit(1); }
const got = await fetch(`https://${HOST}/${key}.txt`); if (!got.ok || (await got.text()).trim() !== key) { console.error('확인 파일이 아직 공개되지 않았어요. 배포한 뒤 다시 하세요.'); process.exit(1); }
const before = fs.existsSync(log) ? JSON.parse(fs.readFileSync(log, 'utf8')) : { pages: {}, sent: [] };
const day = d => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }), last = before.sent.at(-1);
if (last && day(last.at) === day(Date.now()) && !process.argv.includes('--dry')) { console.log('오늘은 이미 알렸어요. 그 뒤에 바뀐 쪽은 내일 함께 보내요.'); process.exit(0); }
const urls = [...(await (await fetch(`https://${HOST}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
// 머리말·꼬리말만 바뀐 쪽은 다시 보내지 않도록 제목, 설명, 본문의 글만 비교한다
const mark = h => crypto.createHash('sha256').update((/<title>.*?<\/title>/s.exec(h)?.[0] || '') + (/<meta name="description"[^>]*>/.exec(h)?.[0] || '') + (/<main[\s\S]*<\/main>/.exec(h)?.[0] || '').replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<[^>]+>/g, ' ').replace(/\s+/g, ' ')).digest('hex').slice(0, 16);
const now = Object.fromEntries(await Promise.all(urls.map(async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return [u, mark(await r.text())]; })));
const list = urls.filter(u => before.pages[u] !== now[u]);
if (!list.length) { console.log('바뀐 쪽 없음'); process.exit(0); }
if (process.argv.includes('--dry')) { console.log(`보낼 쪽 ${list.length}개\n` + list.join('\n')); process.exit(0); }
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: list }) });
console.log(`${list.length}쪽 보냄, 응답 ${r.status} (200 접수, 202 접수·확인 중) ${(await r.text()).slice(0, 200)}`);
if (r.status !== 200 && r.status !== 202) process.exit(1);
for (const u of list) before.pages[u] = now[u]; before.sent.push({ at: new Date().toISOString(), status: r.status, count: list.length });
fs.writeFileSync(log, JSON.stringify(before, null, 1));
