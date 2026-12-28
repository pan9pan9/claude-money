// 사용법: node skills/site-check.mjs  (조회만 한다. 문제가 있으면 끝에 "문제 n개", 종료 코드 1)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const BASE = 'https://tool.pangpang.me', SITE = fileURLToPath(new URL('../toolpang/site/', import.meta.url));
const bad = [], sleep = ms => new Promise(r => setTimeout(r, ms));
const get = async (url, tries = 3) => {
  for (let i = 1; ; i++) try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (r.ok || i === tries) return { status: r.status, body: Buffer.from(await r.arrayBuffer()) };
  } catch (e) { if (i === tries) return { status: e.name, body: Buffer.alloc(0) }; } finally { if (i < tries) await sleep(300); }
};
const files = fs.readdirSync(SITE, { recursive: true }).filter(f => f !== '404.html' && fs.statSync(SITE + f).isFile());
const urlOf = f => BASE + '/' + (f === 'index.html' ? '' : f.replace(/\.html$/, ''));
const titles = new Map();

// 파일이 천 개가 넘어 한꺼번에 받으면 시간이 넘는다. 24개씩 받는다
const each = async (list, n, job) => { const it = list.values(); await Promise.all(Array.from({ length: n }, async () => { for (const x of it) await job(x); })); };
await each(files, 24, async f => {
  const url = urlOf(f), local = fs.readFileSync(SITE + f), live = await get(url);
  if (live.status !== 200) return bad.push(`${url} 안 열림 (${live.status})`);
  if (!live.body.equals(local)) bad.push(`${url} 공개된 내용이 로컬과 다름`);
  if (!f.endsWith('.html')) return;
  const h = live.body.toString(), title = h.match(/<title>(.*?)<\/title>/)?.[1], desc = h.match(/name="description" content="(.*?)"/)?.[1];
  if (!title || !desc) bad.push(`${url} 제목이나 설명 없음`);
  if (titles.has(title)) bad.push(`${url} 제목이 ${titles.get(title)}와 같음`);
  titles.set(title, url);
  if (!h.includes(`rel="canonical" href="${url}"`)) bad.push(`${url} 대표 주소(canonical) 틀림`);
  if (/name="robots" content="noindex/.test(h)) bad.push(`${url} 검색 막힘(noindex)`);
  if (!h.includes('google-adsense-account')) bad.push(`${url} 애드센스 태그 없음`);
  if (f === 'index.html' && !h.includes('google-site-verification')) bad.push('첫 화면에 서치콘솔 확인 태그 없음');
  if (f === 'index.html' && !h.includes('naver-site-verification')) bad.push('첫 화면에 네이버 확인 태그 없음');
});

const map = [...fs.readFileSync(SITE + 'sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
const pages = files.filter(f => f.endsWith('.html')).map(urlOf);
for (const p of pages) if (!map.includes(p)) bad.push(`${p} 사이트맵에 없음`);
for (const p of map) if (!pages.includes(p)) bad.push(`${p} 사이트맵에만 있음`);

// 밖에서 불러오는 부품: 코드에 적힌 이름@버전을 모아 확인한다
const code = files.filter(f => /\.(js|html)$/.test(f)).map(f => fs.readFileSync(SITE + f, 'utf8')).join('\n');
const parts = [...new Set([...code.matchAll(/((?:@[\w-]+\/)?[\w-]+)@(\d+\.\d+\.\d+)/g)].map(m => m[0]))].filter(p => !p.startsWith('pretendard'));
await Promise.all(parts.map(async p => { const r = await get(`https://cdn.jsdelivr.net/npm/${p}/package.json`); if (r.status !== 200) bad.push(`부품 ${p} 안 열림 (${r.status})`); }));
await Promise.all([...new Set(code.match(/https:\/\/(?:cdn\.jsdelivr\.net\/gh|fonts\.googleapis\.com)[^'"` )]+/g))].map(async u => { const r = await get(u.replaceAll('&amp;', '&')); if (r.status !== 200) bad.push(`글꼴 ${u.slice(0, 60)} 안 열림 (${r.status})`); }));

console.log(`쪽 ${pages.length}, 파일 ${files.length}, 부품 ${parts.length} (${parts.join(', ')})`);
console.log(bad.length ? `문제 ${bad.length}개\n- ${bad.join('\n- ')}` : '문제 없음');
process.exitCode = bad.length ? 1 : 0;
