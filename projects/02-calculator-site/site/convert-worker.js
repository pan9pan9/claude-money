// 흔하지 않은 형식을 바꾸는 일꾼. ffmpeg(GPL-2.0 이상, @ffmpeg/core)를 이 기기 안에서 돌린다. 파일은 복사하지 않고 필요한 곳만 읽는다
let ff, log = [];
onmessage = async ({ data: d }) => {
  try {
    if (d.js) {
      importScripts(d.js); ff = await createFFmpegCore({ mainScriptUrlOrBlob: d.js + '#' + btoa(JSON.stringify({ wasmURL: d.wasm })) });
      ff.setLogger(({ message }) => { log.push(message); if (log.length > 400) log.splice(40, 200); }); ff.setProgress(({ time }) => { if (time > 0) postMessage({ time: time / 1e6 }); });
      postMessage({ ready: true }); return;
    }
    log = []; try { ff.FS.mkdir('/in'); } catch (e) { /* 이미 있다 */ }
    ff.FS.mount(ff.FS.filesystems.WORKERFS, { blobs: d.files }, '/in'); let code, bytes = null;
    try { ff.setTimeout(-1); await ff.exec('-nostdin', '-y', ...d.args); code = ff.ret; } finally { ff.reset(); ff.FS.unmount('/in'); }
    if (d.out) { try { bytes = ff.FS.readFile(d.out); } catch (e) { /* 만들지 못했다 */ } try { ff.FS.unlink(d.out); } catch (e) { /* 없다 */ } }
    postMessage({ code, log: log.join('\n'), bytes }, bytes ? [bytes.buffer] : []);
  } catch (e) { postMessage({ fail: String(e && e.message || e), log: log.join('\n') }); }
};
