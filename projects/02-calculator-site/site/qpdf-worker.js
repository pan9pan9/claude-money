// PDF 비밀번호를 걸고 푸는 일꾼. qpdf 12.2(Apache-2.0)를 화면과 따로 돌려서 큰 파일도 화면이 멈추지 않는다.
// 비밀번호와 파일은 이 안에서만 쓰고 어디에도 남기거나 보내지 않는다. 받은 부품이 바뀌지 않았는지 지문(integrity)으로 확인한다.
const AT = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/';
const PARTS = { 'qpdf.js': 'sha384-viHHfnvZlwDzjAQCrTUX3UR1zDr3OW9ItyLOqwH2wTHYHXWK8NdKi5LFp++BT8NL', 'qpdf.wasm': 'sha384-ix8iOr07C10ow8gRhqDLFMpIfIluYI8/EIGHNX2MFr3BYfY2dfX3WSNbFlggIO2Y' };
let said = [], mod;
console.log = console.error = (...a) => { said.push(a.join(' ')); };
const get = async n => { const r = await fetch(AT + n, { integrity: PARTS[n] }); if (!r.ok) throw Error('get'); return r.blob(); };
async function load() {
  const [js, wasm] = (await Promise.all(Object.keys(PARTS).map(get))).map(b => URL.createObjectURL(b));
  importScripts(js); mod = await Module({ locateFile: () => wasm }); [js, wasm].forEach(u => URL.revokeObjectURL(u));
}
const run = args => { said = []; let code; try { code = mod.callMain(args); } catch (e) { code = e && e.status !== undefined ? e.status : 99; } const text = said.join('\n'); said = []; return { code, text }; };
const drop = f => { try { mod.FS.unlink(f); } catch (e) { /* 없으면 그만 */ } };
onmessage = async ({ data: { id, file, steps, out } }) => {
  try {
    mod || await (load.p = load.p || load().catch(e => { load.p = null; throw e; }));
    mod.FS.writeFile('/in.pdf', new Uint8Array(await file.arrayBuffer()));
    const got = []; for (const s of steps) { got.push(run(s)); }
    let bytes = null; if (out) { try { bytes = mod.FS.readFile('/out.pdf'); } catch (e) { /* 못 만들었다 */ } }
    drop('/in.pdf'); drop('/out.pdf');
    postMessage({ id, got, bytes }, bytes ? [bytes.buffer] : []);
  } catch (e) { postMessage({ id, fail: mod ? 'work' : 'load' }); }
};
