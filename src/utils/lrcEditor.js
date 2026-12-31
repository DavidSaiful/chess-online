// Pure helpers shared by the editing UI and its tests. Time values are seconds.
export function formatStamp(seconds) {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '';
  const centis = Math.round(seconds * 100);
  return `${String(Math.floor(centis / 6000)).padStart(2, '0')}:${String(Math.floor(centis / 100) % 60).padStart(2, '0')}.${String(centis % 100).padStart(2, '0')}`;
}

export function parseStamp(value) {
  const match = /^\s*(\d+):(\d{2})(?:[.:](\d{1,3}))?\s*$/.exec(value);
  if (!match || Number(match[2]) > 59) return null;
  const seconds = Number(match[1]) * 60 + Number(match[2]) + Number('0.' + (match[3] || '0'));
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

export function parseEditorLyrics(raw = '') {
  const rows = [];
  const offset = Number(raw.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1] || 0) / 1000;
  for (const line of raw.split(/\r?\n/)) {
    const stamps = [...line.matchAll(/\[(\d+:\d{2}(?:[.:]\d{1,3})?)\]/g)];
    const text = line.replace(/\[\d+:\d{2}(?:[.:]\d{1,3})?\]/g, '').trim();
    if (!text || /^(?:\[[a-z]+:.*?\]\s*)+$/i.test(text)) continue;
    if (!stamps.length) rows.push({ text, stamp: '' });
    else for (const [, stamp] of stamps) {
      const time = parseStamp(stamp);
      rows.push({ text, stamp: time === null ? stamp : formatStamp(Math.max(0, time + offset)) });
    }
  }
  const allValid = rows.every(row => parseStamp(row.stamp) !== null);
  return allValid ? sortRows(rows) : rows;
}

export function sortRows(rows) {
  return [...rows].sort((a, b) => (parseStamp(a.stamp) ?? Infinity) - (parseStamp(b.stamp) ?? Infinity));
}

export function inspectRows(rows, duration = 0) {
  const nonEmpty = rows.filter(row => row.text.trim());
  const valid = nonEmpty.filter(row => parseStamp(row.stamp) !== null);
  const invalid = nonEmpty.findIndex(row => row.stamp.trim() && parseStamp(row.stamp) === null);
  if (invalid !== -1) return { count: nonEmpty.length, timed: valid.length, error: `Timestamp baris ${invalid + 1} tidak valid. Gunakan mm:ss.xx.`, canLrc: false, canText: !!nonEmpty.length };
  const times = valid.map(row => parseStamp(row.stamp));
  const outOfRange = duration > 0 && times.some(t => t > duration + 0.015);
  const unsorted = times.some((t, i) => i > 0 && t < times[i - 1]);
  const error = outOfRange ? 'Ada timestamp melebihi durasi lagu.' : unsorted ? 'Urutan timestamp belum berurutan. Gunakan Urutkan.' : '';
  return { count: nonEmpty.length, timed: valid.length, error, canLrc: !!nonEmpty.length && valid.length === nonEmpty.length && !error, canText: !!nonEmpty.length };
}

export const exportText = rows => rows.map(row => row.text.trim()).filter(Boolean).join('\n');

export function exportLrc(rows, duration = 0) {
  if (!inspectRows(rows, duration).canLrc) throw new Error('Lengkapi dan periksa seluruh timestamp.');
  return rows.filter(row => row.text.trim()).map(row => `[${formatStamp(parseStamp(row.stamp))}]${row.text.trim()}`).join('\n');
}

export function previewIndex(rows, position) {
  let index = -1, latest = -1;
  for (let i = 0; i < rows.length; i++) {
    const time = parseStamp(rows[i].stamp);
    if (rows[i].text.trim() && time !== null && time <= position && time >= latest) {
      latest = time;
      index = i;
    }
  }
  return index;
}
