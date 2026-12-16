// ตัดสินว่าชั่วโมงนี้ (เวลาไทย) ควรให้ใครโทรมาคุยเล่นไหม พิมพ์รายการเป็น JSON ให้ send-push ส่งต่อ
// แผนของวันสุ่มจากวันที่ (ผลเดิมทุกครั้งที่รันในวันเดียวกัน) จึงไม่ต้องมีที่เก็บสถานะ
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync(new URL('../notify/chat.json', import.meta.url), 'utf8'));
const LINES = {
  prik: [['พริกโทรมาคุยเล่น', 'พี่เติ้ลคะ พริกว่างพอดี โทรมาคุยเล่นค่ะ'], ['พริกโทรมา', 'พักสักแป๊บไหมคะ มาคุยกับพริกหน่อย'], ['พริกโทรมาคุยเล่น', 'วันนี้เป็นไงบ้างคะ พริกอยากรู้']],
  jelly: [['เยลลี่โทรมาคุยเล่น', 'พี่เติ้ลคะ ลี่ว่างพอดี โทรมาคุยเล่นค่ะ'], ['เยลลี่โทรมา', 'พักสักแป๊บไหมคะ มาคุยกับลี่หน่อย'], ['เยลลี่โทรมาคุยเล่น', 'วันนี้เป็นไงบ้างคะ ลี่อยากรู้']],
};
const rng = seed => { let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 7); return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export function plan(now = new Date()) {
  const th = new Date(now.getTime() + 7 * 3600e3); // เวลาไทย (อ่านด้วย getUTC*)
  const date = th.toISOString().slice(0, 10), hour = th.getUTCHours(), dow = th.getUTCDay();
  const holiday = dow === 0 || dow === 6 || cfg.holidays.includes(date);
  const who = Object.keys(cfg.enabled).filter(k => cfg.enabled[k]);
  if (!who.length) return [];
  const r = rng(date);
  const ok = h => !cfg.noCallHours.some(([a, b]) => h >= a && h < b);
  const hours = [...Array(24).keys()].filter(ok);
  // วันธรรมดา 0-2 สาย วันหยุด 1-3 สาย (ไม่เกิน maxPerDay รวมทั้งสองคน)
  const n = Math.min(cfg.maxPerDay, holiday ? 1 + Math.floor(r() * 3) : Math.floor(r() * 3));
  const slots = [];
  for (let i = 0; i < n; i++) {
    const free = hours.filter(h => slots.every(s => Math.abs(s.h - h) >= 2));
    if (!free.length) break;
    // วันหยุดสลับคนให้ได้โทรมาทั้งสองคน วันธรรมดาสุ่มคน
    const w = holiday ? who[i % who.length] : who[Math.floor(r() * who.length)];
    slots.push({ h: free[Math.floor(r() * free.length)], who: w, line: Math.floor(r() * 3) });
  }
  return slots.filter(s => s.h === hour).map(s => ({ who: s.who, kind: 'chat', topic: LINES[s.who][s.line][0], body: LINES[s.who][s.line][1] }));
}
if (process.argv[1] === new URL(import.meta.url).pathname) console.log(JSON.stringify(plan()));
