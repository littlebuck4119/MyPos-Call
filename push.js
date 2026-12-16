// ลงทะเบียนตัวรับแจ้งเตือน และหน้าตั้งค่าแจ้งเตือน (โผล่เฉพาะเมื่อเปิดด้วย ?setup=push หน้าปกติไม่เปลี่ยน)
const VAPID_PUBLIC = 'BF8XQg9f7EWPGS6wVxQtvi8Arc6esG72VJXQLG7HTL8I4xVk1IWM3K2YqC9SrKZHsOYSUgvsCci8o3K9Iz1P6Fo';
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

if (new URLSearchParams(location.search).get('setup') === 'push') {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:auto 8px 8px 8px;z-index:99;background:#222a;backdrop-filter:blur(8px);color:#fff;padding:12px;border-radius:12px;font:14px system-ui';
  box.innerHTML = '<button id="pbtn" style="font-size:16px;padding:8px 12px">🔔 เปิดแจ้งเตือน</button><div id="pmsg" style="margin:8px 0"></div><textarea id="psub" readonly rows="4" style="width:100%;display:none"></textarea><button id="pcopy" style="display:none;margin-top:6px;padding:6px 10px">คัดลอก</button>';
  document.body.append(box);
  const msg = t => { box.querySelector('#pmsg').textContent = t; };
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
  box.querySelector('#pbtn').onclick = async () => {
    try {
      if (!('PushManager' in window)) return msg('เครื่องนี้ยังไม่รองรับ ถ้าใช้ iPhone ให้เพิ่มไปหน้าจอโฮมแล้วเปิดจากไอคอนก่อน');
      if (await Notification.requestPermission() !== 'granted') return msg('ยังไม่ได้อนุญาตแจ้งเตือน');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC) });
      const ta = box.querySelector('#psub'); ta.value = JSON.stringify(sub); ta.style.display = 'block';
      const cp = box.querySelector('#pcopy'); cp.style.display = 'inline-block';
      cp.onclick = () => navigator.clipboard.writeText(ta.value).then(() => msg('คัดลอกแล้ว นำไปใส่ secret PUSH_SUB ใน GitHub'));
      msg('พร้อมแล้ว กดคัดลอกข้อความด้านล่าง');
    } catch (e) { msg('ไม่สำเร็จ: ' + (e.message || e)); }
  };
}
