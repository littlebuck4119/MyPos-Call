import vm from 'node:vm'; import fs from 'node:fs'; import assert from 'node:assert/strict';
const files = new Map([['2026-12-10_1942_a.md', '# a\nสถานะ: รอทำ\n'], ['2026-12-11_0900_b.md', '# b\n'], ['note.txt', 'x']]);
const mkFile = n => ({ getName: () => n, getBlob: () => ({ getDataAsString: () => files.get(n) }), setContent: t => files.set(n, t) });
const store = new Map();
const ctx = { JSON, Number, String, Math, RegExp,
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => ({ PIN: '12345678', FOLDER_ID: 'F' })[k] }) },
  CacheService: { getScriptCache: () => ({ get: k => store.get(k) ?? null, put: (k, v) => store.set(k, v), remove: k => store.delete(k) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: { formatDate: () => '2026-12-16 15:20' },
  DriveApp: { getFolderById: () => ({ getFiles: () => { const a = [...files.keys()].map(mkFile); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
    getFilesByName: n => { const a = files.has(n) ? [mkFile(n)] : []; let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; } }) } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(new URL('../apps-script/files/Code.gs', import.meta.url), 'utf8'), ctx);
const call = o => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(o) } }).s);
const P = '12345678';
assert.deepEqual(call({ pin: P, action: 'list' }).files, ['2026-12-11_0900_b.md', '2026-12-10_1942_a.md']);
assert.match(call({ pin: P, action: 'read', name: '2026-12-10_1942_a.md' }).content, /รอทำ/);
assert.equal(call({ pin: P, action: 'read', name: '../x.md' }).error, 'notfound');
assert.equal(call({ pin: P, action: 'read', name: 'note.txt' }).error, 'notfound');
assert.equal(call({ pin: P, action: 'append', name: '2026-12-11_0900_b.md', text: 'เพิ่มหน้ารายงาน' }).ok, true);
assert.match(files.get('2026-12-11_0900_b.md'), /^# b\n\n> เติมเมื่อ 2026-12-16 15:20.*\nเพิ่มหน้ารายงาน\n$/s);
assert.equal(call({ pin: P, action: 'append', name: 'nope.md', text: 'x' }).error, 'notfound');
assert.equal(call({ pin: P, action: 'append', name: '2026-12-11_0900_b.md', text: '  ' }).error, 'invalid');
assert.equal(call({ pin: P, action: 'delete', name: 'x.md' }).error, 'invalid');
assert.equal(call({ pin: P, check: true }).ok, true);
for (let i = 0; i < 4; i++) assert.equal(call({ pin: 'bad', action: 'list' }).error, 'pin');
assert.equal(call({ pin: 'bad', action: 'list' }).error, 'pin');
assert.equal(call({ pin: P, action: 'list' }).error, 'locked'); // ผิด 5 ครั้งล็อกแม้ PIN ถูก
console.log('files-gas OK');
