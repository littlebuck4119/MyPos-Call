// รับแจ้งเตือน "พริก/เยลลี่โทรมา" แล้วเปิดหน้าโทรเมื่อแตะ
self.addEventListener('push', e => {
  const d = (() => { try { return e.data.json(); } catch { return {}; } })();
  const who = d.who === 'jelly' ? 'เยลลี่' : 'พริก';
  e.waitUntil(self.registration.showNotification(`${who}โทรมา`, {
    body: d.body || 'มีเรื่องจะรายงานค่ะ',
    icon: d.who === 'jelly' ? 'icon-jelly-192.png' : 'icon-192.png',
    tag: 'call',
    requireInteraction: true, // ค้างไว้จนกว่าจะแตะ ไม่หายเอง
    renotify: true,
    vibrate: [400, 200, 400, 200, 400, 200, 400],
    actions: [{ action: 'answer', title: '📞 รับสาย' }, { action: 'decline', title: 'ไว้ก่อน' }],
    data: { who: d.who === 'jelly' ? 'jelly' : 'prik', topic: d.topic || '', kind: d.kind || '' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'decline') return;
  const { who, topic, kind } = e.notification.data || {};
  const url = `./?from=push&who=${who}&topic=${encodeURIComponent(topic || '')}${kind === 'chat' ? '&kind=chat' : ''}&t=${Date.now()}`; // t กันหน้าเก่าค้างแคช
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list[0];
    return c ? c.navigate(url).then(x => x.focus()) : clients.openWindow(url);
  }));
});
