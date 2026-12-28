// 파일에서 글만 꺼낸다: txt·csv, 워드(docx), 한글(hwpx, hwp), PDF. 큰 부품은 그 파일을 넣었을 때만 받는다. 파일은 기기 밖으로 나가지 않는다
(root => {
  class Say extends Error {}
  // ---- 글 파일 ----
  /** UTF-8이 아니면 예전 윈도우 한글(EUC-KR, CP949)로 읽는다 */
  function plain(b) {
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('euc-kr').decode(b); }
  }
  // ---- 압축 묶음 ----
  /** ZIP에서 want에 맞는 파일만 꺼낸다. 답: {이름: 바이트} */
  async function unzip(b, want) {
    const v = new DataView(b.buffer, b.byteOffset, b.length), out = {}; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Say('파일이 깨져서 열 수 없어요.');
    let at = v.getUint32(e + 16, true); for (let n = v.getUint16(e + 10, true); n--;) {
      const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), len = v.getUint16(at + 28, true), name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + len)), from = v.getUint32(at + 42, true);
      if (want.test(name)) { const s = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), body = b.subarray(s, s + size); out[name] = how ? new Uint8Array(await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : body; }
      at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    } return out;
  }
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }, raw = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : ENT[n] ?? m);
  /** 워드와 한글(hwpx)의 XML에서 글. 문단 하나가 한 줄, 표는 한 줄이 한 줄이고 칸은 탭으로 나눈다 */
  function fromXml(xml) {
    const top = { k: 'top', lines: [] }, stack = [top], now = () => stack.at(-1); let inText = 0, skip = 0;
    
    for (const [, close, name, self, text] of xml.matchAll(/<(\/?)(?:[\w-]+:)?([\w-]+)(?:"[^"]*"|'[^']*'|[^>"'])*?(\/?)>|([^<]+)/g)) {
      if (text !== undefined) { if (inText && !skip && now().k === 'p') now().text += raw(text); continue; }
      // 옛 워드를 위해 한 번 더 적어 둔 글은 건너뛴다
      if (name === 'Fallback') { if (!self) skip += close ? -1 : 1; continue; } if (skip) continue;
      if (name === 't') { if (!self) inText += close ? -1 : 1; continue; }
      if (name === 'tab' && !close && now().k === 'p' && (inText || now().runs)) { now().text += '\t'; continue; }
      if (/^(br|cr|lineBreak)$/.test(name) && !close && now().k === 'p') { now().text += '\n'; continue; }
      if ((name === 'r' || name === 'run') && now().k === 'p') { now().runs = !close && !self; continue; }
      if (!/^(p|tc|tr)$/.test(name)) continue;
      if (!close) { if (self) { if (name === 'p') now().lines.push(''); } else stack.push({ k: name, lines: [], cells: [], text: '' }); continue; }
      if (stack.length < 2 || now().k !== name) continue; const f = stack.pop(), up = now();
      if (name === 'p') { if (f.text || !f.lines.length) up.lines.push(...f.text.split('\n')); up.lines.push(...f.lines); }
      else if (name === 'tc') up.cells ? up.cells.push(f.lines.filter(l => l.trim()).join(' ')) : up.lines.push(...f.lines);
      else up.lines.push(f.cells.join('\t'));
    }
    return top.lines.join('\n');
  }
  const decode = b => new TextDecoder().decode(b);
  async function docx(b) { const f = (await unzip(b, /^word\/document\.xml$/))['word/document.xml']; if (!f) throw new Say('워드 파일이 아니거나 깨진 파일이에요.'); return fromXml(decode(f)); }
  async function hwpx(b) {
    const f = await unzip(b, /^(Contents\/section\d+\.xml|META-INF\/manifest\.xml)$/), names = Object.keys(f).filter(n => n.startsWith('C')).sort((a, c) => parseInt(a.slice(16)) - parseInt(c.slice(16)));
    if (f['META-INF/manifest.xml'] && /encryption-data/.test(decode(f['META-INF/manifest.xml']))) throw new Say('비밀번호가 걸린 한글 파일이에요. 비밀번호를 푼 뒤 넣어 주세요.'); if (!names.length) throw new Say('한글 파일이 아니거나 깨진 파일이에요.');
    return names.map(n => fromXml(decode(f[n]))).join('\n');
  }
  const api = { plain, unzip, fromXml, docx, hwpx, Say };
  if (typeof module !== 'undefined') { module.exports = api; return; }

  const add = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Say('읽는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.')); }; document.head.append(s); });
  async function hwp(b, tell) {
    let Doc; try { Doc = await (await import('/hwp.js')).load(p => tell(`한글 여는 기능 받는 중 ${p}%`)); } catch (e) { throw new Say('한글 여는 기능을 받지 못했어요. 인터넷 연결을 확인하고 다시 넣어 주세요.'); }
    let d; try { d = new Doc(b); const t = d.getTextFileText(); return /^"[\s\S]*"$/.test(t) ? JSON.parse(t).replace(/\r\n?/g, '\n') : t; } catch (e) { throw new Say(/비밀번호|암호/.test(String(e?.message || e)) ? '비밀번호가 걸린 한글 파일이에요. 비밀번호를 푼 뒤 넣어 주세요.' : '이 한글 파일은 열지 못했어요. 파일이 깨졌거나 오래된 형식일 수 있어요.'); } finally { d?.free(); }
  }
  async function pdf(file, tell) {
    for (const s of ['papers', 'pdf-gap', 'pdf-word', 'pdf-docx', 'pdf-to-word']) await add(`/${s}.js`); const P = root.Papers; let it;
    try { it = await P.inside.open(file, tell, true); const r = await P.toWord.read(it, (n, all) => tell(`PDF 읽는 중 ${n}/${all}쪽`)), x = root.PdfDocx.make(r.doc, 'a').find(f => f.name === 'word/document.xml'); return fromXml(decode(x.bytes)); }
    catch (e) { throw e instanceof P.inside.Say ? new Say(e.message.replace('바꿀 수 없어요', '비교할 수 없어요').replace('바꾸면 글자가', '글자가')) : e; } finally { it?.doc?.destroy(); }
  }
  /** 파일 하나를 글로. tell은 기다리는 동안 보일 말을 받는다 */
  api.read = async (file, tell) => {
    if (file.size > 60e6) throw new Say('60MB보다 큰 파일은 넣을 수 없어요.'); const b = new Uint8Array(await file.arrayBuffer()), s = String.fromCharCode(...b.slice(0, 5)), ext = file.name.toLowerCase().split('.').pop(); let t;
    if (s === '%PDF-') t = await pdf(file, tell); else if (s.startsWith('PK')) { if (ext === 'docx') t = await docx(b); else if (ext === 'hwpx') t = await hwpx(b); else throw new Say('txt, csv, 워드, 한글, PDF 파일만 넣을 수 있어요.'); }
    else if (s.startsWith('\xd0\xcf\x11\xe0')) { if (ext !== 'hwp') throw new Say('예전 워드(doc) 파일이에요. 워드에서 docx로 저장한 뒤 넣어 주세요.'); t = await hwp(b, tell); }
    else { if (b.subarray(0, 4000).includes(0) && !(b[0] >= 0xfe)) throw new Say('글이 든 파일이 아니에요. txt, csv, 워드, 한글, PDF 파일을 넣어 주세요.'); t = plain(b); }
    if (!t.trim()) throw new Say('글자가 없는 파일이에요.'); return t.replace(/\r\n?/g, '\n').replace(/^\ufeff/, '');
  };
  root.TextFile = api;
})(globalThis);
