// 첫 화면에 놓은 파일을 고른 도구로 넘긴다. 이 기기의 브라우저 안(IndexedDB)에만 잠깐 두고, 도구가 꺼내면 바로 지운다
(root => {
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('toolpang', 1); r.onupgradeneeded = () => r.result.createObjectStore('hand'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function run(mode, f) { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction('hand', mode), q = f(t.objectStore('hand')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }
  const clear = () => run('readwrite', s => s.clear()).catch(() => {});
  root.Hand = {
    clear, put: files => run('readwrite', s => s.put(files, 'now')),
    take: async () => { try { const f = await run('readonly', s => s.get('now')); await clear(); return f || []; } catch (e) { return []; } }
  };
})(window);
