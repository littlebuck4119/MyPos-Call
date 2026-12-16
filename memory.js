// ความจำของน้องพริก เก็บในเครื่องนี้เท่านั้น บรรทัดละหนึ่งเรื่อง
const KEY = 'prik_memory';
const MAX_NOTES = 30; // คุมโทเคน: ทั้งหมดถูกส่งให้ AI ทุกสาย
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

// แยกความจำเป็นของร่วม / ของพริก / ของเยลลี่ บรรทัดส่วนตัวจะมีป้าย [พริก] หรือ [เยลลี่] ต่อจากวันที่
export const TAGS = { prik: '[พริก]', jelly: '[เยลลี่]' };
export function splitMemory(text) {
  const out = { shared: [], prik: [], jelly: [] };
  for (const line of String(text).split('\n').filter(Boolean)) {
    const who = Object.keys(TAGS).find(k => line.replace(/^\d{4}-\d{2}-\d{2} /, '').startsWith(TAGS[k] + ' '));
    out[who || 'shared'].push(line);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join('\n')]));
}

// อ่านตัวนับโดยไม่บวก (ใช้บอกเอเจนต์ว่าสายนี้จะเป็นสายที่เท่าไร)
export function peekCalls(who = 'prik', store = globalThis.localStorage) {
  try { return Number(store.getItem(who === 'jelly' ? 'prik_calls_jelly' : 'prik_calls')) || 0; } catch { return 0; }
}

// นับสายที่คุยกัน ใช้ปรับความสนิท นับแยกตามคน (พริกใช้ตัวนับเดิม)
export function countCall(store = globalThis.localStorage, who = 'prik') {
  const key = who === 'jelly' ? 'prik_calls_jelly' : 'prik_calls';
  try {
    const n = (Number(store.getItem(key)) || 0) + 1;
    store.setItem(key, String(n));
    return n;
  } catch { return 1; }
}

// งานที่พริก/เยลลี่รายงานไปแล้ว (เก็บรหัสงาน เช่น เวลาสั่ง) ไว้ไม่ให้รายงานซ้ำทุกสาย
export function readReported(store = globalThis.localStorage) {
  try { return JSON.parse(store.getItem('prik_reported') || '[]').filter(x => typeof x === 'string').slice(-40); } catch { return []; }
}
export function addReported(ids, store = globalThis.localStorage) {
  const add = String(ids ?? '').split(/[,\n;、]+/).map(s => s.trim()).filter(Boolean);
  if (!add.length) return;
  try { store.setItem('prik_reported', JSON.stringify([...new Set([...readReported(store), ...add])].slice(-40))); } catch {}
}
