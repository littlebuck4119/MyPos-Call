// อ่าน notify/queue.json แล้วส่งแจ้งเตือน "พริก/เยลลี่โทรมา" ไปเครื่องพี่ (คีย์และ subscription มาจาก GitHub secrets)
import fs from 'node:fs';
const q = process.env.PUSH_ITEMS ? JSON.parse(process.env.PUSH_ITEMS) : JSON.parse(fs.readFileSync('notify/queue.json', 'utf8'));
const items = (Array.isArray(q) ? q : [q]).filter(x => x && (x.who === 'prik' || x.who === 'jelly'));
if (process.argv.includes('--dry')) { console.log(JSON.stringify(items)); process.exit(0); }
const webpush = (await import('web-push')).default;
webpush.setVapidDetails('https://littlebuck4119.github.io/MyPos-Call/', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
const sub = JSON.parse(process.env.PUSH_SUB);
for (const it of items) {
  const body = JSON.stringify({ who: it.who, topic: String(it.topic || '').slice(0, 80), body: String(it.body || '').slice(0, 120), kind: it.kind === 'chat' ? 'chat' : '' });
  await webpush.sendNotification(sub, body, { TTL: 6 * 3600, urgency: 'high' }); // แจ้งเตือนหมดอายุใน 6 ชั่วโมง
  console.log('sent', it.who);
}
