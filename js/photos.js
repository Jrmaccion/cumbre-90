// Diario de fotos: reducidas y guardadas solo en este dispositivo (IndexedDB). No entran en copias ni informes.
const run = (mode, f) => new Promise((ok, no) => {
  const o = indexedDB.open('cumbre-fotos', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onerror = () => no(o.error);
  o.onsuccess = () => {
    const db = o.result, t = db.transaction('f', mode), r = f(t.objectStore('f'));
    t.oncomplete = () => { db.close(); ok(r?.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); };
  };
});
// Se guardan los bytes, no el Blob: es lo más fiable en Safari.
export const putPhoto = async (id, blob) => { const b = await blob.arrayBuffer(); return run('readwrite', (s) => s.put(b, id)); };
export const getPhoto = async (id) => { const b = await run('readonly', (s) => s.get(id)); return b ? new Blob([b], { type: 'image/jpeg' }) : null; };
export const dropPhoto = (id) => run('readwrite', (s) => s.delete(id));
export const clearPhotos = () => run('readwrite', (s) => s.clear());
export const photoStats = async () => { const all = await run('readonly', (s) => s.getAll()); return { n: all.length, bytes: all.reduce((a, b) => a + b.byteLength, 0) }; };

// Reduce la imagen. Al redibujarla se pierde la ubicación que llevaba la foto.
export async function scaled(file, max) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
export const toJpeg = async (file) => { const c = await scaled(file, 720); return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('foto'))), 'image/jpeg', 0.72)); };
