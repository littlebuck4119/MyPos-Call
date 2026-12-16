// อ่านและเติมไฟล์ในโฟลเดอร์ใบงาน ให้พริก/เยลลี่เรียกผ่านหน้าโทร (ไม่ลบ ไม่เขียนทับ)
// Script Properties: PIN (ชุดเดียวกับสคริปต์รับใบงาน), FOLDER_ID (โฟลเดอร์ใบงานเดียวกัน)
var MAX_READ = 6000, MAX_APPEND = 2000, MAX_FAILS = 5, LOCK_SEC = 600;

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var props = PropertiesService.getScriptProperties();
    var cache = CacheService.getScriptCache();
    if (cache.get('locked')) return out_({ ok: false, error: 'locked' });
    if (!b.pin || String(b.pin) !== props.getProperty('PIN')) {
      var n = Number(cache.get('fails') || 0) + 1;
      cache.put('fails', String(n), LOCK_SEC);
      if (n >= MAX_FAILS) cache.put('locked', '1', LOCK_SEC);
      return out_({ ok: false, error: 'pin' });
    }
    cache.remove('fails');
    var folder = DriveApp.getFolderById(props.getProperty('FOLDER_ID'));
    if (b.check) return out_({ ok: true });
    if (b.action === 'list') return list_(folder, b);
    if (b.action === 'read') return read_(folder, b);
    if (b.action === 'append') return append_(folder, b);
    return out_({ ok: false, error: 'invalid' });
  } catch (err) {
    return out_({ ok: false, error: 'server' });
  }
}

function find_(folder, name) {
  if (!/^[^\/\\]{1,120}\.md$/.test(String(name || ''))) return null;
  var it = folder.getFilesByName(String(name));
  return it.hasNext() ? it.next() : null;
}

function list_(folder, b) {
  var limit = Math.min(Math.max(Number(b.limit) || 15, 1), 40), names = [];
  var it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(), nm = f.getName(); if (/\.md$/.test(nm)) names.push(nm); }
  names.sort().reverse(); // ชื่อขึ้นต้นด้วยวันที่ ใหม่สุดก่อน
  return out_({ ok: true, files: names.slice(0, limit), total: names.length });
}

function read_(folder, b) {
  var f = find_(folder, b.name);
  if (!f) return out_({ ok: false, error: 'notfound' });
  var text = f.getBlob().getDataAsString('UTF-8');
  return out_({ ok: true, name: f.getName(), content: text.slice(0, MAX_READ), truncated: text.length > MAX_READ });
}

function append_(folder, b) {
  var f = find_(folder, b.name), text = String(b.text || '').trim().slice(0, MAX_APPEND);
  if (!f) return out_({ ok: false, error: 'notfound' });
  if (!text) return out_({ ok: false, error: 'invalid' });
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ts = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm');
    var cur = f.getBlob().getDataAsString('UTF-8').replace(/\s*$/, '');
    f.setContent(cur + '\n\n> เติมเมื่อ ' + ts + ' (ผ่านสายโทร)\n' + text + '\n');
  } finally { lock.releaseLock(); }
  return out_({ ok: true, name: f.getName() });
}
