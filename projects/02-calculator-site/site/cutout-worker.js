// 사진 배경 지우기. 사진은 이 기기 안에서만 처리한다. 화면이 멈추지 않게 따로 돈다
// 모델: ormbg(Apache-2.0), 실행: onnxruntime-web(MIT)
import '/matte.js';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/', MODEL = 'https://huggingface.co/onnx-community/ormbg-ONNX/resolve/034e2d884afbab897e10e78fc5bb566b29533fd6/onnx/';
const KEEP = 'toolpang-cutout-1', N = 1024, M = globalThis.Matte, small = new Map();
const PLAN = { webgpu: ['ort.webgpu.min.mjs', 'model_fp16.onnx', 88.1e6], wasm: ['ort.wasm.min.mjs', 'model_int8.onnx', 44.3e6] };
const tell = (type, more) => postMessage({ type, ...more });

// 모델을 받는다. 한 번 받으면 브라우저 보관함에 두고 다시 받지 않는다
async function bytes(name, about) {
  const url = MODEL + name; let box = null, res = null;
  try { box = await caches.open(KEEP); res = await box.match(url); } catch (e) {}
  if (res) return new Uint8Array(await res.arrayBuffer());
  res = await fetch(url); if (!res.ok) throw Error('model ' + res.status);
  const all = Number(res.headers.get('content-length')) || about, parts = [], read = res.body.getReader(); let got = 0;
  for (;;) { const { done, value } = await read.read(); if (done) break; parts.push(value); got += value.length; tell('load', { p: Math.min(99, Math.round(got / all * 100)), mb: Math.round(all / 1e6) }); }
  const blob = new Blob(parts); try { await box?.put(url, new Response(blob)); } catch (e) {}
  return new Uint8Array(await blob.arrayBuffer());
}
async function start(how) {
  const [lib, name, about] = PLAN[how], ort = await import(ORT + lib);
  ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
  const model = await bytes(name, about); tell('load', { p: 100 });
  return { ort, how, run: await ort.InferenceSession.create(model, { executionProviders: [how] }) };
}
let engine;
const ready = () => engine ||= (async () => {
  let gpu = null; try { gpu = await navigator.gpu?.requestAdapter(); } catch (e) {}
  if (gpu?.features.has('shader-f16') && !/Android|iPhone|iPad/.test(navigator.userAgent)) try { const e = await start('webgpu'); await look(e, new OffscreenCanvas(8, 8), { x: 0, y: 0, w: 1, h: 1 }); return e; } catch (e) {}
  return start('wasm');
})().catch(e => { engine = null; throw e; });

// 그림의 한 부분을 모델에 보여 주고 작은 마스크를 받는다
async function look(e, pic, at) {
  const c = new OffscreenCanvas(N, N), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, N, N);
  if (pic.width > 8) x.drawImage(pic, at.x * pic.width, at.y * pic.height, at.w * pic.width, at.h * pic.height, 0, 0, N, N); else x.getImageData(0, 0, 1, 1);
  const d = x.getImageData(0, 0, N, N).data, rgb = new Float32Array(N * N * 3), chw = new Float32Array(N * N * 3), n = N * N;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = chw[k * n + i] = d[i * 4 + k] / 255;
  const out = await e.run.run({ [e.run.inputNames[0]]: new e.ort.Tensor('float32', chw, [1, 3, N, N]) }), t = out[e.run.outputNames[0]], raw = Float32Array.from(await t.getData());
  t.dispose?.(); return { rgb, raw };
}
async function find(id, pic) {
  const e = await ready(); tell('work', { slow: e.how === 'wasm' });
  let at = { x: 0, y: 0, w: 1, h: 1 }, r = await look(e, pic, at), s = M.small(r.rgb, r.raw, N, N); const b = M.bounds(s.alpha, N, N);
  if (!b) { small.delete(id); return { empty: true }; }
  // 찾은 것이 사진에서 작으면 그 둘레만 크게 다시 본다. 머리카락 같은 선이 또렷해진다
  const near = M.grow(b, .08), area = near.w * near.h;
  if (area < (e.how === 'webgpu' ? .72 : .25) && Math.min(near.w * pic.width, near.h * pic.height) > 80) { r = await look(e, pic, near); const again = M.small(r.rgb, r.raw, N, N), c = M.bounds(again.alpha, N, N); if (c && c.w * c.h > b.w * b.h / area * .5) { s = again; at = near; } }
  small.set(id, { s, at }); return { how: e.how };
}
// 원본 크기의 색 그림과 마스크 그림
function make(id, pic) {
  const { s, at } = small.get(id), W = pic.width, H = pic.height, c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0);
  const img = x.getImageData(0, 0, W, H), had = img.data, m = M.full(had, W, H, s, at), mask = new ImageData(W, H), box = M.bounds(m, W, H, 128);
  for (let i = 0; i < m.length; i++) { mask.data[i * 4 + 3] = Math.min(m[i], had[i * 4 + 3]); had[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); const rgb = c.transferToImageBitmap(), k = new OffscreenCanvas(W, H); k.getContext('2d').putImageData(mask, 0, 0);
  return { rgb, mask: k.transferToImageBitmap(), box };
}
let turn = Promise.resolve();
addEventListener('message', ({ data: q }) => {
  if (q.type === 'drop') { small.delete(q.id); return; }
  turn = turn.then(async () => {
    try {
      const r = q.type === 'find' ? await find(q.id, q.pic) : make(q.id, q.pic); q.pic.close();
      postMessage({ type: 'done', no: q.no, ...r }, [r.rgb, r.mask].filter(Boolean));
    } catch (e) { postMessage({ type: 'fail', no: q.no, why: String(e && e.message || e) }); }
  });
});
