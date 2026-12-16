// รับแจ้งเตือน "พริก/เยลลี่โทรมา" แล้วเปิดหน้าโทรเมื่อแตะ
self.addEventListener('push', e => {
  const d = (() => { try { return e.data.json(); } catch { return {}; } })();
  const who = d.who === 'jelly' ? 'เยลลี่' : 'น้องพริก';
  e.waitUntil(self.registration.showNotification(`${who}โทรมา`, {
    body: d.body || 'มีเรื่องจะรายงานค่ะ',
    icon: 'icon-192.png',
    tag: 'call',
    data: { who: d.who === 'jelly' ? 'jelly' : 'prik', topic: d.topic || '' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const { who, topic } = e.notification.data || {};
  const url = `./?from=push&who=${who}&topic=${encodeURIComponent(topic || '')}`;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list[0];
    return c ? c.navigate(url).then(x => x.focus()) : clients.openWindow(url);
  }));
});
