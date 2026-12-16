// ความจำของน้องพริก เก็บในเครื่องนี้เท่านั้น บรรทัดละหนึ่งเรื่อง
const KEY = 'prik_memory';
const MAX_NOTES = 20; // คุมโทเคน: ทั้งหมดถูกส่งให้ AI ทุกสาย
const MAX_CHARS = 120;
let fallback = '';

export function readMemory(store = globalThis.localStorage) {
  try { return store.getItem(KEY) || ''; } catch { return fallback; }
}

export function writeMemory(text, store = globalThis.localStorage) {
  const lines = String(text).split('\n').map(l => [...l.trim()].slice(0, MAX_CHARS).join('')).filter(Boolean);
  fallback = lines.slice(-MAX_NOTES).join('\n'); // เต็มแล้วทิ้งเรื่องเก่าสุด
  try { store.setItem(KEY, fallback); } catch {}
  return fallback;
}

export function remember(note, date = new Date(), store = globalThis.localStorage) {
  const text = String(note ?? '').replace(/\s+/g, ' ').trim();
  const old = readMemory(store);
  if (!text || old.split('\n').some(l => l.endsWith(` ${text}`))) return old;
  const day = new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10); // วันตามเวลาไทย
  return writeMemory(`${old}\n${day} ${text}`, store);
}

// นับสายที่คุยกัน ใช้ปรับความสนิท
export function countCall(store = globalThis.localStorage) {
  try {
    const n = (Number(store.getItem('prik_calls')) || 0) + 1;
    store.setItem('prik_calls', String(n));
    return n;
  } catch { return 1; }
}
