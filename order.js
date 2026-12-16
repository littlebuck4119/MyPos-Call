export async function saveOrder({ url, pin, requestId, title, command }, fetchImpl = fetch, timeoutMs = 12000) {
  // ลองซ้ำหนึ่งครั้งด้วย requestId เดิม ฝั่ง Apps Script จะไม่สร้างไฟล์ซ้ำ
  const body = { pin, requestId, title, command };
  const first = await post(url, body, fetchImpl, timeoutMs);
  return first.error === 'network' ? post(url, body, fetchImpl, timeoutMs) : first;
}

export const checkPin = ({ url, pin }, fetchImpl = fetch) => post(url, { pin, check: true }, fetchImpl, 15000);

export async function post(url, body, fetchImpl, timeoutMs) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    // text/plain เลี่ยง CORS preflight ที่ Apps Script ไม่รองรับ
    const res = await fetchImpl(url, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, error: 'server' };
    try { return await res.json(); } catch { return { ok: false, error: ctl.signal.aborted ? 'network' : 'server' }; }
  } catch {
    return { ok: false, error: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

export function requestIdFor(callId, title, command) {
  let h = 5381;
  for (const ch of `${String(title).trim()}\u0000${String(command).trim()}`) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0;
  return `${callId}-${h.toString(36)}`;
}

export function messageFor(res) {
  if (res.ok) return `บันทึกแล้ว ชื่อไฟล์ ${res.fileName}`;
  const why = { pin: 'รหัส PIN ไม่ถูกต้อง ให้ผู้ใช้วางสายแล้วใส่ PIN ใหม่', network: 'ยืนยันไม่ได้ว่าไฟล์ถูกสร้างหรือยัง ให้ผู้ใช้ดูในโฟลเดอร์ใบงานก่อนสั่งซ้ำ', locked: 'ใส่ PIN ผิดหลายครั้ง ให้รอ 10 นาที' };
  return `บันทึกไม่สำเร็จ: ${why[res.error] || 'ระบบเก็บใบงานมีปัญหา'}`;
}
