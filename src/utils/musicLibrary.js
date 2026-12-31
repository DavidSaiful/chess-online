const open = () => new Promise((resolve, reject) => {
  const request = indexedDB.open('grandmaster-music', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('tracks', { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function transact(mode, execute) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', mode);
      const request = execute(tx.objectStore('tracks'));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
export const loadTracks = () => transact('readonly', s => s.getAll());
export const saveTrack = track => transact('readwrite', s => s.put(track));
export const deleteTrack = id => transact('readwrite', s => s.delete(id));

export function parseLyrics(raw = '') {
  const timed = [], plain = [];
  const offset = Number(raw.match(/\[offset:([+-]?\d+)\]/i)?.[1] || 0) / 1000;
  for (const line of raw.split(/\r?\n/)) {
    const tags = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    const text = line.replace(/\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/g, '').trim();
    if (!text || /^\[[a-z]+:.*\]$/i.test(text)) continue;
    if (tags.length) for (const [, m, s, f] of tags) {
      timed.push({ time: Math.max(0, Number(m) * 60 + Number(s) + Number('0.' + (f || '0')) + offset), text });
    } else plain.push({ time: null, text });
  }
  return timed.length ? timed.sort((a,b) => a.time-b.time) : plain;
}
export const activeLyric = (rows, time) => rows.reduce((index, row, i) => row.time !== null && row.time <= time ? i : index, -1);
export function repeatAfterEnd(count, repeat) {
  const next = count + 1;
  return { count: next, replay: repeat === 'infinite' || next < Number(repeat) };
}
