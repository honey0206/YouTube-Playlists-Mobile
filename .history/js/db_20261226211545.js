let db; const ST = ['playlists', 'items', 'archive', 'meta'];
export const open = () => new Promise((ok, no) => { const r = indexedDB.open('ytpl', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('playlists', { keyPath: 'id' }); d.createObjectStore('items', { keyPath: 'k' }).createIndex('p', 'pid'); d.createObjectStore('archive', { keyPath: 'k' }).createIndex('p', 'pid'); d.createObjectStore('meta', { keyPath: 'key' }) }; r.onsuccess = () => { db = r.result; ok() }; r.onerror = () => no(r.error) });
const tx = (s, m, f) => new Promise((ok, no) => { const t = db.transaction(s, m); const o = f(t); t.oncomplete = () => ok(o && o.result); t.onerror = () => no(t.error) });
export const all = (s, i, q) => tx(s, 'readonly', t => i ? t.objectStore(s).index(i).getAll(q) : t.objectStore(s).getAll());
export const put = (s, v) => tx(s, 'readwrite', t => t.objectStore(s).put(v));
export const putMany = (s, a) => tx(s, 'readwrite', t => { a.forEach(v => t.objectStore(s).put(v)) });
export const del = (s, k) => tx(s, 'readwrite', t => t.objectStore(s).delete(k));
export const delPlaylist = async id => { const k = [...await all('items', 'p', id), ...await all('archive', 'p', id)]; await tx(ST, 'readwrite', t => { t.objectStore('playlists').delete(id); k.forEach(i => { t.objectStore('items').delete(i.k); t.objectStore('archive').delete(i.k) }) }) };
export const replaceAll = d => tx(ST, 'readwrite', t => { ST.forEach(s => { t.objectStore(s).clear(); (d[s] || []).forEach(v => t.objectStore(s).put(v)) }) });
