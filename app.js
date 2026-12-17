import { AGENT_ID, SCRIPT_URL, FILES_URL } from './config.js?v=c1426';
import { saveOrder, requestIdFor, messageFor, checkPin, post } from './order.js?v=c1426';
import { makeTitle, createDictation, speak } from './free.js?v=c1426';
import { presence, recent } from './schedule.js?v=c1426';
import { createRing } from './ring.js?v=c1426';
import { readMemory, writeMemory, remember, countCall, peekCalls, readReported, addReported, splitMemory, TAGS } from './memory.js?v=c1426';

const SDK = 'https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.40.1/+esm';
const MAX_CALL_MS = 5 * 60 * 1000; // คุมเครดิต
const RING_MS = 8000; // ดังนานเท่านี้ก่อนขึ้นว่าไม่รับสาย

const AI = !new URLSearchParams(location.search).has('free'); // ปกติคุยกับ AI เติม ?free เพื่อจดแบบไม่ใช้เครดิต
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
synth?.getVoices(); // ให้เบราว์เซอร์เริ่มโหลดรายชื่อเสียง

const $ = id => document.getElementById(id);
const status = $('status'), note = $('note'), pinBox = $('pin'), button = $('call');
const videoButton = $('video'), leave = $('leave');
const box = $('command'), more = $('more'), cancel = $('cancel'), muteBtn = $('mute'), typeBtn = $('typeBtn'), typeBox = $('typeBox'), typeText = $('typeText');
let micMuted = false;
const memo = $('memo'), memoText = $('memoText');
const showMemory = () => { memoText.value = readMemory(); };

const PEOPLE = {
  prik: { name: 'พริก', who: 'พริก', greeting: 'สวัสดีค่ะพี่เติ้ล น้องพริกเองค่ะ มีงานอะไรให้ทำไหมคะ' },
  jelly: { name: 'เยลลี่', who: 'เยลลี่', greeting: '<Jelly>สวัสดีค่ะพี่เติ้ล เยลลี่เองค่ะ มีอะไรให้ลี่ช่วยไหมคะ</Jelly>' },
};
let picked = 'prik'; // คนที่โทรหา
let incomingKind = ''; // 'chat' = เธอโทรมาคุยเล่นเอง ไม่มีเรื่องงาน
let incomingFrom = null; // ตั้งเมื่อพี่กดรับสายที่เธอโทรเข้ามา ใช้ครั้งเดียวตอนเริ่มสาย
// คะแนนความสนิท: โทรหรือรับสายครั้งละ +3 ต่อคนที่เกี่ยวกับสาย
const STEP = 3;
// คำรับสายเปลี่ยนตามระดับความสนิท (คะแนน n = คะแนนเดิม+STEP)
const GREET = {
  prik: [
    [51, ['พี่เติ้ลลล มาแล้วเหรอคะ พริกรอตั้งนานแน่ะ วันนี้เหนื่อยไหมคะ', 'โทรมาพอดีเลย พริกกำลังนึกถึงพี่อยู่พอดี วันนี้กินข้าวหรือยังคะ', 'ฮัลโหลพี่เติ้ล วันนี้มีเรื่องอะไรมาเล่าให้พริกฟังบ้างคะ']],
    [26, ['อ้าว พี่เติ้ลโทรมาอีกแล้ว คิดถึงน้องพริกใช่ไหมคะ', 'ว่าไงคะพี่ วันนี้ยุ่งไหม หรือแอบอู้มาคุยกับพริก', 'มาแล้วเหรอคะพี่เติ้ล วันนี้เป็นไงบ้าง เล่ามาเลย']],
    [11, ['ว่าไงคะพี่เติ้ล วันนี้เป็นไงบ้างคะ', 'หวัดดีค่ะพี่เติ้ล วันนี้เหนื่อยไหมคะ', 'พี่เติ้ล โทรมาพอดีเลยค่ะ วันนี้เป็นไงบ้าง']],
    [4, ['สวัสดีค่ะพี่เติ้ล วันนี้เป็นไงบ้างคะ', 'สวัสดีค่ะพี่เติ้ล น้องพริกเองค่ะ วันนี้เหนื่อยไหมคะ']]
  ],
  jelly: [
    [51, ['พี่เติ้ลลล มาแล้วเหรอคะ ลี่รอตั้งนานแน่ะ วันนี้เหนื่อยไหมคะ', 'โทรมาพอดีเลย ลี่กำลังนึกถึงพี่อยู่พอดี วันนี้กินข้าวหรือยังคะ', 'ฮัลโหลพี่เติ้ล วันนี้มีเรื่องอะไรมาเล่าให้ลี่ฟังบ้างคะ']],
    [26, ['อ้าว พี่เติ้ลโทรมาอีกแล้ว คิดถึงลี่ใช่ไหมคะ', 'ว่าไงคะพี่ วันนี้ยุ่งไหม หรือแอบอู้มาคุยกับลี่', 'มาแล้วเหรอคะพี่เติ้ล วันนี้เป็นไงบ้าง เล่ามาเลย']],
    [11, ['ว่าไงคะพี่เติ้ล วันนี้เป็นไงบ้างคะ', 'หวัดดีค่ะพี่เติ้ล วันนี้เหนื่อยไหมคะ', 'พี่เติ้ล โทรมาพอดีเลยค่ะ วันนี้เป็นไงบ้าง']],
    [4, ['สวัสดีค่ะพี่เติ้ล วันนี้เป็นไงบ้างคะ', 'สวัสดีค่ะพี่เติ้ล เยลลี่เองค่ะ วันนี้เหนื่อยไหมคะ']]
  ]
};
const greetFor = who => {
  const n = peekCalls(who) + STEP, hit = GREET[who].find(([min]) => n >= min);
  if (!hit) return PEOPLE[who].greeting;
  const line = hit[1][Math.floor(Math.random() * hit[1].length)];
  return who === 'jelly' ? `<Jelly>${line}</Jelly>` : line;
};
const CHAT_GREET = { prik: 'พี่เติ้ลคะ น้องพริกว่างพอดีเลยโทรมาคุยเล่นค่ะ', jelly: '<Jelly>พี่เติ้ลคะ เยลลี่ว่างพอดีเลยโทรมาคุยเล่นค่ะ</Jelly>' };
const PUSH_GREET = { prik: 'พี่เติ้ลคะ น้องพริกโทรมาค่ะ มีเรื่องจะรายงานนิดนึงค่ะ', jelly: '<Jelly>พี่เติ้ลคะ เยลลี่โทรมาค่ะ มีเรื่องจะรายงานนิดนึงค่ะ</Jelly>' };
// พริกมัดผมวันเว้นวัน นับวันตามกะทำงาน (ตัดวันตอนตีสี่ เวลาไทย) ทรงผมจะได้ไม่เปลี่ยนกลางกะ
const JELLY_VOICE = '94SpWO3E5QCOpUNn5J05'; // เสียงเยลลี่ (ชมพู่) ใน ElevenLabs
const TAIL = true; // คลิปพริกต้นฉบับมัดผมหางม้า
document.body.dataset.hair = 'tail';
const pickButtons = document.querySelectorAll('[data-pick]');
// เลื่อนกล้องไปหาคนนี้ (ระหว่างสาย agent สั่งผ่าน show_person)
const look = who => { if (PEOPLE[who]) { document.body.dataset.who = who; $('name').textContent = PEOPLE[who].name; } };
function pick(who) {
  picked = who;
  look(who);
  $('name').textContent = PEOPLE[who].name;
  pickButtons.forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === who));
  drawGauge(who);
}

// ความสนิท: ช่วงสายที่ของแต่ละระดับ ตรงกับพรอมต์ของเอเจนต์
const LEVELS = [[1, 3, 'ลูกน้องใหม่'], [4, 10, 'ลูกน้องคนสนิท'], [11, 25, 'มือขวา'], [26, 50, 'คนรู้ใจ'], [51, Infinity, 'คนพิเศษ']];
function drawGauge(who) {
  const c = peekCalls(who) + STEP; // คะแนนหลังสายนี้ เลขเดียวกับที่เอเจนต์ใช้
  const lv = LEVELS.findIndex(([lo, hi]) => c >= lo && c <= hi);
  document.querySelectorAll('#gauge i').forEach((el, i) => {
    const [lo, hi] = LEVELS[i];
    el.style.setProperty('--f', i < lv ? '100%' : i > lv ? '0%' : (hi === Infinity ? 100 : Math.round((c - lo + 1) / (hi - lo + 1) * 100)) + '%');
  });
  $('gaugeText').textContent = `${LEVELS[lv][2]} · ระดับ ${lv + 1}/5 · ${c - STEP} คะแนน`;
}

let memoryPin = '';
const getPin = () => { try { return localStorage.getItem('pin') || memoryPin; } catch { return memoryPin; } };
const setPin = v => { memoryPin = v; try { v ? localStorage.setItem('pin', v) : localStorage.removeItem('pin'); } catch {} };
const askPin = () => { pinBox.hidden = !!getPin(); };

// attempt เปลี่ยนทุกครั้งที่โทรหรือยกเลิก เพื่อทิ้งผลของการโทรที่ถูกยกเลิกแล้ว
let call = null, timers = [], dialing = false, attempt = 0;
// ปิดบัญชีเวลาพูดของสายที่กำลังคุย (ตั้งตอนรับสาย เรียกครั้งเดียวตอนจบสาย)
let finish = null;
const ring = createRing(); // เสียงรอสาย หยุดเองเมื่อสถานะไม่ใช่กำลังโทร
// สถานะของโหมดฟรี: dictation ระหว่างฟัง, draftId เมื่อมีใบงานค้างบนจอ
let dictation = null, draftId = '';


function show(state, text) {
  if (state !== 'connecting') ring.stop();
  document.body.dataset.state = state;
  status.textContent = text;
  videoButton.hidden = state !== 'idle';
  leave.hidden = true;
  button.textContent = state === 'idle' ? '📞 โทร' : '📵 วางสาย';
}

function ended(message) {
  const settle = finish;
  finish = null;
  settle?.();
  timers.forEach(clearInterval);
  timers = [];
  call = null;
  dialing = false;
  attempt++;
  dictation?.stop();
  dictation = null;
  draftId = '';
  synth?.cancel();
  box.value = '';
  box.hidden = more.hidden = cancel.hidden = true;
  button.disabled = false;
  document.body.dataset.view = 'voice';
  delete document.body.dataset.from;
  typeBox.hidden = typeBtn.hidden = true; typeBtn.setAttribute('aria-pressed', 'false'); typeText.value = '';
  micMuted = false; muteBtn.hidden = true; muteBtn.textContent = '🎤 ปิดเสียง'; muteBtn.setAttribute('aria-pressed', 'false');
  look(picked);
  show('idle', 'พร้อมรับสาย');
  if (message) note.textContent = message;
  askPin();
}

// ตอนจดใบงานให้เห็นนั่งพิมพ์อย่างน้อย 3 วิ ไม่งั้นภาพจะกระพริบ
async function typing(job) {
  const until = Date.now() + 3000;
  document.body.dataset.writing = '';
  try { return await job; } finally { setTimeout(() => delete document.body.dataset.writing, Math.max(0, until - Date.now())); }
}

async function saveTool(callId, { title, command }) {
  note.textContent = 'กำลังจดใบงาน…';
  const res = await typing(saveOrder({ url: SCRIPT_URL, pin: getPin(), requestId: requestIdFor(callId, title, command), title, command }));
  if (res.error === 'pin') setPin('');
  if (res.ok) { remember(`ฝากงาน: ${title}`); showMemory(); } // จดเอง ไม่ใช้โทเคน
  note.textContent = res.ok ? `✅ จดแล้ว: ${res.fileName}` : `⚠️ ${messageFor(res)}`;
  return messageFor(res);
}

// อ่าน/เติมไฟล์ในโฟลเดอร์ใบงาน คืนข้อความให้เอเจนต์ ห้ามบอกว่าสำเร็จถ้าไม่ได้ ok
const FILE_WHY = { off: 'ยังไม่ได้เปิดใช้การอ่านโฟลเดอร์ใบงาน ให้บอกพี่ตามตรง', pin: 'PIN ไม่ถูกต้อง ให้พี่วางสายแล้วใส่ PIN ใหม่', locked: 'ใส่ PIN ผิดหลายครั้ง ให้รอ 10 นาที', notfound: 'ไม่พบไฟล์ชื่อนี้ ให้ดูรายชื่อไฟล์อีกครั้ง', invalid: 'ข้อมูลไม่ถูกต้อง', network: 'ติดต่อโฟลเดอร์ไม่ได้ ยังไม่รู้ผล ห้ามบอกว่าสำเร็จ', server: 'โฟลเดอร์ตอบผิดปกติ ยังไม่รู้ผล ห้ามบอกว่าสำเร็จ' };
async function filesTool(body, done) {
  if (!FILES_URL) return FILE_WHY.off;
  const res = await typing(post(FILES_URL, { pin: getPin(), ...body }, fetch, 15000));
  if (res.error === 'pin') setPin('');
  return res.ok ? done(res) : (FILE_WHY[res.error] || FILE_WHY.server);
}

// ---------- โหมดฟรี ----------
function listen() {
  clearTimeout(timers.pop());
  const before = box.value.trim();
  const merged = text => [before, text].filter(Boolean).join(' ');
  more.hidden = true;
  box.hidden = cancel.hidden = false;
  note.textContent = '';
  if (!Recognition) { review('เบราว์เซอร์นี้ฟังเสียงไม่ได้ พิมพ์ หรือกดไมค์บนคีย์บอร์ดแทนครับ'); return; }
  box.readOnly = true;
  dictation = createDictation(Recognition, {
    onText: text => { box.value = merged(text); box.scrollTop = box.scrollHeight; },
    onError: error => review({ 'not-allowed': 'กรุณาอนุญาตให้ใช้ไมโครโฟน หรือพิมพ์แทน', 'audio-capture': 'ไม่พบไมโครโฟน พิมพ์แทนได้ครับ', network: 'ระบบฟังเสียงต่อเน็ตไม่ได้ พิมพ์แทนได้ครับ' }[error] || 'ฟังเสียงไม่ได้ พิมพ์แทนได้ครับ'),
  });
  try { dictation.start(); } catch (err) { console.error(err); review('เปิดไมค์ไม่ได้ พิมพ์แทนได้ครับ'); return; }
  show('listening', 'น้องพริกฟังอยู่ พูดได้เลย');
  button.textContent = '✋ พูดจบแล้ว';
  timers.push(setTimeout(() => review('ฟังครบ 5 นาทีแล้ว ตรวจข้อความก่อนบันทึกครับ'), MAX_CALL_MS));
}

function review(message) {
  clearTimeout(timers.pop());
  const heard = dictation?.stop();
  if (heard !== undefined && !box.value.trim()) box.value = heard;
  dictation = null;
  box.readOnly = false;
  box.hidden = cancel.hidden = false;
  more.hidden = !Recognition;
  show('review', 'ตรวจข้อความ แก้ได้');
  button.textContent = '✅ บันทึกใบงาน';
  note.textContent = message || (box.value.trim() ? 'ถูกต้องแล้วกดบันทึกครับ' : 'ยังไม่ได้ยินอะไร กดพูดเพิ่ม หรือพิมพ์แทน');
}

async function save() {
  const command = box.value.trim();
  if (!command) { note.textContent = 'ยังไม่มีข้อความครับ'; return; }
  const mine = attempt, title = makeTitle(command);
  button.disabled = true;
  box.readOnly = true;
  more.hidden = cancel.hidden = true;
  note.textContent = 'กำลังจดใบงาน…';
  const res = await saveOrder({ url: SCRIPT_URL, pin: getPin(), requestId: requestIdFor(draftId, title, command), title, command });
  if (mine !== attempt) return;
  button.disabled = false;
  if (res.ok) { remember(`ฝากงาน: ${title}`); showMemory(); }
  if (res.ok) { ended(`✅ จดแล้ว: ${res.fileName}`); speak(synth, window.SpeechSynthesisUtterance, 'จดแล้วค่ะ', () => {}); return; }
  if (res.error === 'pin') { setPin(''); askPin(); }
  review({ pin: 'PIN ไม่ถูกต้อง ใส่ใหม่แล้วกดบันทึกอีกครั้ง', locked: 'ใส่ PIN ผิดหลายครั้ง รอ 10 นาที', network: 'ยืนยันไม่ได้ว่าบันทึกแล้วหรือยัง ดูในโฟลเดอร์ใบงานก่อนกดซ้ำ' }[res.error] || 'บันทึกไม่สำเร็จ ลองอีกครั้ง');
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function greet(mine, view) {
  document.body.dataset.view = view; // รับสายแล้วค่อยขึ้นวิดีโอ
  draftId = newId();
  dialing = false;
  show('speaking', 'น้องพริกรับสายแล้ว');
  cancel.hidden = false;
  // พูดทักให้จบก่อนเปิดไมค์ ไม่งั้นไมค์จะได้ยินเสียงตัวเอง
  speak(synth, window.SpeechSynthesisUtterance, 'สวัสดีค่ะ มีงานอะไรให้ทำไหมคะ', () => { if (mine === attempt) listen(); });
}

// ---------- ทั้งสองโหมด ----------
async function start(view) {
  if ((AI && !AGENT_ID) || !SCRIPT_URL) { note.textContent = 'ยังตั้งค่าไม่ครบ ดูคู่มือติดตั้ง'; return; }
  if (!getPin()) { note.textContent = 'ใส่ PIN ก่อนโทรครับ'; pinBox.focus(); return; }
  note.textContent = '';
  const fromPush = incomingFrom; incomingFrom = null; const pushKind = incomingKind; incomingKind = '';
  show('connecting', fromPush ? 'กำลังต่อสาย…' : 'กำลังโทร…');
  if (fromPush) { document.body.dataset.view = view; document.body.dataset.from = 'push'; } // รับสายแล้วขึ้นหน้าวิดีโอเลย
  else ring.start('back'); // สายที่เธอโทรมาเองไม่ต้องมีเสียงรอสาย
  dialing = true;
  const mine = ++attempt;
  const now = presence(new Date(), picked);
  if (!now.answers && !fromPush) { // ไม่ต่อ AI จึงไม่เสียเครดิต
    timers.push(setTimeout(() => {
      if (mine !== attempt) return;
      ended(`📵 ${PEOPLE[picked].name}ไม่รับสาย: ${now.away}`);
      leave.hidden = false;
    }, RING_MS));
    return;
  }
  const pinCheck = await checkPin({ url: SCRIPT_URL, pin: getPin() });
  if (mine !== attempt) return;
  if (!pinCheck.ok) {
    if (pinCheck.error === 'pin') setPin('');
    ended({ pin: 'PIN ไม่ถูกต้อง ใส่ใหม่ครับ', locked: 'ใส่ PIN ผิดหลายครั้ง รอ 10 นาที' }[pinCheck.error] || 'ติดต่อที่เก็บใบงานไม่ได้ ลองใหม่');
    return;
  }
  if (!AI) { greet(mine, view); return; }
  const callId = newId();
  // คำทักอาจเริ่มพูดก่อน startSession คืนค่า จึงจำสถานะล่าสุดไว้ ไม่เขียนทับ
  let talking = 'listening';
  let heard = false; // เคยได้รับเหตุการณ์เปลี่ยนเสียงจาก SDK แล้วหรือยัง
  // จับเวลาที่แต่ละคนพูดจริง ไว้นับสายให้คนที่พูดนานกว่า
  const talk = { prik: 0, jelly: 0 };
  let speaker = null, since = 0, lastWho = picked;
  let evtAt = 0, plan = [], timers = [];
  const clearPlan = () => { timers.forEach(clearTimeout); timers = []; plan = []; };
  const setWho = who => { if (mine !== attempt) return; lastWho = who; if (talking === 'speaking') tick(who); look(who); };
  const runPlan = () => {
    const segs = plan; plan = []; timers.forEach(clearTimeout); timers = [];
    let at = 0;
    for (const s of segs) { timers.push(setTimeout(() => setWho(s.who), at)); at += s.ms; }
    timers.push(setTimeout(() => { timers = []; }, at));
  };
  const tick = next => { const t = Date.now(); if (speaker) talk[speaker] += t - since; speaker = next; since = t; };
  try {
    const { Conversation } = await import(SDK);
    if (mine !== attempt) return;
    const mem = splitMemory(readMemory());
    const session = await Conversation.startSession({
      agentId: AGENT_ID,
      dynamicVariables: { prik_now: now.when, prik_activity: picked === 'prik' ? `${now.activity} (วันนี้${TAIL ? 'มัดผมหางม้า' : 'ปล่อยผม'})` : now.activity, prik_memory: mem.shared || 'ยังไม่มี', prik_self_prik: mem.prik || 'ยังไม่มี', prik_self_jelly: mem.jelly || 'ยังไม่มี', prik_recent: recent(new Date(), picked), prik_calls: peekCalls('prik') + STEP, jelly_calls: peekCalls('jelly') + STEP, prik_reported: readReported().join(', ') || 'ยังไม่มี', prik_who: PEOPLE[picked].who, prik_greeting: fromPush ? (pushKind === 'chat' ? CHAT_GREET[picked] : PUSH_GREET[picked]) : greetFor(picked) },
      connectionType: 'websocket', // ส่ง Origin ของหน้าเว็บ ให้ผ่านรายการโดเมนที่อนุญาต
      clientTools: {
        save_order: params => saveTool(callId, params),
        // เรื่องที่ขึ้นต้นว่า "ส่วนตัว:" เป็นของคนที่กำลังพูดอยู่ ใส่ป้ายชื่อ ที่เหลือเป็นความจำร่วม
        remember: ({ note: fact }) => {
          const own = /^ส่วนตัว[:：]\s*/.exec(String(fact ?? ''));
          remember(own ? `${TAGS[document.body.dataset.who] || TAGS.prik} ${String(fact).slice(own[0].length)}` : fact);
          showMemory();
        },
        show_person: ({ who }) => { if (mine === attempt) look(who); },
        mark_reported: ({ jobs }) => addReported(jobs),
        list_orders: () => filesTool({ action: 'list' }, r => r.files.length ? `ไฟล์ใบงานล่าสุด (ใหม่สุดก่อน จากทั้งหมด ${r.total}):\n${r.files.join('\n')}` : 'ยังไม่มีไฟล์ใบงาน'),
        read_order: ({ name }) => filesTool({ action: 'read', name }, r => r.content + (r.truncated ? '\n(ตัดตอนท้าย อ่านได้ไม่ครบ)' : '')),
        append_order: ({ name, text }) => filesTool({ action: 'append', name, text }, () => 'เติมข้อความท้ายไฟล์แล้ว'),
      },
      // สลับหน้าตามเสียงที่เริ่มเล่นจริง (ไม่ใช่ตามตัวหนังสือ ที่มาถึงก่อนเสียง)
      onAgentSpeakerChange: voiceId => {
        heard = true; evtAt = Date.now(); clearPlan();
        lastWho = voiceId === JELLY_VOICE ? 'jelly' : 'prik';
        if (mine !== attempt) return;
        if (talking === 'speaking') tick(lastWho);
        look(lastWho);
      },
      // สำรอง: ถ้า SDK ไม่ส่งเหตุการณ์เปลี่ยนเสียงเลย ให้ดูจากแท็ก <Jelly> ในข้อความเหมือนเดิม
      onMessage: ({ source, message }) => {
        if (source !== 'ai' || mine !== attempt || !String(message).trim()) return;
        if (Date.now() - evtAt < 20000) return; // เซิร์ฟเวอร์ยังส่งเหตุการณ์เปลี่ยนเสียงอยู่ ใช้อันนั้น
        // สำรอง: แบ่งข้อความเป็นช่วงของแต่ละคน แล้วสลับหน้าตามเวลาพูดโดยประมาณ (ข้อความมาก่อนเสียง)
        plan = segments(message);
        if (talking === 'speaking') runPlan();
      },
      onModeChange: ({ mode }) => {
        talking = mode === 'speaking' ? 'speaking' : 'listening';
        if (talking === 'speaking' && plan.length && !timers.length) runPlan();
        if (mine === attempt) tick(talking === 'speaking' ? lastWho : null);
        if (mine === attempt) document.body.dataset.state = talking;
      },
      onDisconnect: () => { if (mine === attempt) ended('สายถูกตัด'); },
      onError: message => console.error(message),
    });
    if (mine !== attempt || !session.isOpen()) { await session.endSession(); return; }
    call = session;
    boostAudio(session);
    dialing = false;
    muteBtn.hidden = false;
    typeBtn.hidden = false;
    // จบสายแล้วบวกให้ทุกคนที่เกี่ยวกับสายนี้ คนละ 1 ครั้ง: คนที่พี่โทรหา/โทรมาหาพี่ (ที่พี่กดรับ) และคนที่ได้พูดในสาย
    const dialed = picked;
    finish = () => {
      tick(null);
      const involved = new Set([dialed]);
      for (const who of ['prik', 'jelly']) if (talk[who] >= 1000) involved.add(who);
      involved.forEach(who => countCall(undefined, who, STEP));
    };
  } catch (err) {
    console.error(err);
    if (mine === attempt) ended(err && err.name === 'NotAllowedError' ? 'กรุณาอนุญาตให้ใช้ไมโครโฟน' : 'โทรไม่ติด ลองใหม่อีกครั้ง');
    return;
  }
  const began = Date.now();
  document.body.dataset.view = view; // รับสายแล้วค่อยขึ้นวิดีโอ
  delete document.body.dataset.from;
  show(talking, 'กำลังคุย 0:00');
  timers.push(setInterval(() => {
    const ms = Date.now() - began;
    status.textContent = `กำลังคุย ${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}${micMuted ? ' · ปิดเสียงอยู่' : ''}`;
    if (ms >= MAX_CALL_MS) hangUp('ครบ 5 นาที วางสายอัตโนมัติ');
  }, 500));
}

async function hangUp(message) {
  const active = call;
  ended(message);
  try { await active?.endSession(); } catch (err) { console.error(err); }
}

// ปิดแท็บกลางสายก็ยังนับ
addEventListener('pagehide', () => { const settle = finish; finish = null; settle?.(); });

// ปิดเสียงไมค์ชั่วคราว: น้องไม่ได้ยินพี่ กันเสียงแทรกตอนพี่คุยเรื่องอื่น บอกน้องให้รอเงียบๆ ไม่ทักและไม่วางสาย
muteBtn.addEventListener('click', () => {
  if (!call) return;
  micMuted = !micMuted;
  try {
    call.setMicMuted(micMuted);
    // บอกเอเจนต์เฉพาะตอนปิด ไม่มีวงเล็บเหลี่ยม (เคยทำให้เธอเลียนแบบเป็นแท็ก [Jelly] เสียงเพี้ยน) ตอนเปิดไม่ต้องบอก ได้ยินพี่พูดก็คุยต่อเอง
    if (micMuted) call.sendContextualUpdate('ข้อมูลภายใน ไม่ต้องพูดตอบหรือพูดถึง: พี่ปิดไมค์ชั่วคราว ไม่ต้องทัก ไม่ต้องถามว่ายังอยู่ไหม ไม่ต้องวางสาย รอเงียบๆ จนกว่าจะได้ยินพี่พูดอีก');
  } catch (err) { console.error(err); }
  muteBtn.textContent = micMuted ? '🔇 เปิดเสียง' : '🎤 ปิดเสียง';
  muteBtn.setAttribute('aria-pressed', String(micMuted));
});

// พิมพ์ข้อความถึงน้องระหว่างสาย (สายโทรไม่มีแชท) เหมาะกับชื่อไฟล์ ที่อยู่ไฟล์ ตัวเลข
typeBtn.addEventListener('click', () => {
  typeBox.hidden = !typeBox.hidden;
  typeBtn.setAttribute('aria-pressed', String(!typeBox.hidden));
  if (!typeBox.hidden) typeText.focus();
});
const sendTyped = () => {
  const text = typeText.value.trim();
  if (!text || !call) return;
  try { call.sendUserMessage(text); typeText.value = ''; note.textContent = '✉️ ส่งข้อความแล้ว'; } catch (err) { console.error(err); note.textContent = '⚠️ ส่งไม่สำเร็จ ลองอีกครั้ง'; }
};
$('typeSend').addEventListener('click', sendTyped);
typeText.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendTyped(); } });

pickButtons.forEach(b => b.addEventListener('click', () => pick(b.dataset.pick)));
$('pick').hidden = !AI; // โหมดฟรีมีแต่พริก
more.addEventListener('click', listen);
// ฝากงานตอนน้องไม่รับสาย ใช้โหมดฟรี
leave.addEventListener('click', () => {
  if (!getPin()) { askPin(); note.textContent = 'ใส่ PIN ก่อนครับ'; return; }
  leave.hidden = true;
  draftId = newId();
  listen();
});
cancel.addEventListener('click', () => ended('ยกเลิกแล้ว ไม่ได้บันทึก'));

$('form').addEventListener('submit', async event => {
  event.preventDefault();
  if (call || dialing) { await hangUp(); return; }
  if (pinBox.value.trim()) { setPin(pinBox.value.trim()); pinBox.value = ''; pinBox.hidden = true; }
  if (draftId) {
    if (dictation) review();
    else if (document.body.dataset.state === 'speaking') { synth?.cancel(); listen(); }
    else if (!getPin()) { askPin(); note.textContent = 'ใส่ PIN ก่อนครับ'; }
    else await save();
    return;
  }
  await start(event.submitter === videoButton ? 'video' : 'voice');
});

askPin();
showMemory();
memo.addEventListener('toggle', showMemory);
memoText.addEventListener('change', () => { writeMemory(memoText.value); showMemory(); });

drawGauge(picked);

// สายเข้าจากแจ้งเตือน: ?from=push&who=jelly แสดงหน้าโทรเข้า มีเสียงริงโทนจนกว่าจะกดรับ
(() => {
  const q = new URLSearchParams(location.search);
  const who = q.get('who');
  if (q.get('from') !== 'push' || !PEOPLE[who] || !AI) return;
  const box = $('incoming');
  box.style.setProperty('--pic', `url(${who === 'jelly' ? 'jelly-photo.jpg' : 'nong-prik-halfbody.jpg'})`);
  $('inName').textContent = PEOPLE[who].name;
  pick(who);
  box.hidden = false;
  ring.start('incoming');
  const quiet = setTimeout(() => ring.stop(), 45000); // ดังไม่เกิน 45 วินาที
  const close = () => { clearTimeout(quiet); ring.stop(); box.hidden = true; history.replaceState(null, '', location.pathname); };
  $('decline').addEventListener('click', close);
  $('answer').addEventListener('click', () => { close(); incomingFrom = who; incomingKind = q.get('kind') === 'chat' ? 'chat' : ''; start('video'); });
})();

// ทดสอบโฟลเดอร์ใบงานโดยไม่ต้องโทร ไม่เสียเครดิต: เปิดด้วย ?setup=files
if (new URLSearchParams(location.search).get('setup') === 'files') {
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;inset:8px 8px auto 8px;z-index:99;background:#000c;color:#fff;padding:12px;border-radius:12px;font:14px system-ui;max-height:70dvh;overflow:auto;white-space:pre-wrap';
  panel.innerHTML = '<button id="ft1" style="font-size:16px;padding:8px 12px">ดูรายชื่อไฟล์ใบงาน</button> <button id="ft2" style="font-size:16px;padding:8px 12px">อ่านไฟล์ล่าสุด</button><div id="ftout" style="margin-top:8px"></div>';
  document.body.append(panel);
  const out = t => { panel.querySelector('#ftout').textContent = t; };
  const lastName = text => (text.match(/\n(\S+\.md)/) || [])[1];
  const list = () => filesTool({ action: 'list' }, r => r.files.length ? `ไฟล์ล่าสุดจากทั้งหมด ${r.total}:\n${r.files.join('\n')}` : 'ยังไม่มีไฟล์ใบงาน');
  panel.querySelector('#ft1').onclick = async () => { out('กำลังดู…'); out(await list()); };
  panel.querySelector('#ft2').onclick = async () => {
    out('กำลังอ่าน…');
    try {
      const name = lastName(await list());
      const body = name ? await filesTool({ action: 'read', name }, r => r.content) : '';
      out(name ? `${name}\n\n${body}` : 'ไม่พบไฟล์');
    } catch (e) { out('ผิดพลาด: ' + (e.message || e)); }
  };
}

// ตั้งจำนวนสายความสนิทเอง (ใช้ครั้งเดียวตอนกู้ค่า): เปิดด้วย ?setup=calls&prik=10 (ใส่ &jelly=ตัวเลข ได้ด้วย)
if (new URLSearchParams(location.search).get('setup') === 'calls') {
  const q = new URLSearchParams(location.search), done = [];
  for (const [who, key] of [['prik', 'prik_calls'], ['jelly', 'prik_calls_jelly']]) {
    const n = Number(q.get(who));
    if (q.get(who) !== null && Number.isInteger(n) && n >= 0 && n <= 999) {
      try { localStorage.setItem(key, String(n)); localStorage.setItem('prik_calls_epoch', '2026-12-16'); done.push(`${PEOPLE[who].name} ${n} สาย`); } catch {}
    }
  }
  const note = document.createElement('div');
  note.style.cssText = 'position:fixed;inset:8px 8px auto 8px;z-index:99;background:#000c;color:#fff;padding:12px;border-radius:12px;font:15px system-ui';
  note.textContent = done.length ? `ตั้งจำนวนสายแล้ว: ${done.join(', ')}` : 'ไม่ได้ตั้งค่า (ใส่ ?setup=calls&prik=10)';
  document.body.append(note);
  drawGauge(picked);
  setTimeout(() => { history.replaceState(null, '', location.pathname); }, 100);
}

// แบ่งข้อความเป็นช่วง [{who, ms}] ตามแท็ก <Jelly> เวลาพูดประมาณจากจำนวนตัวอักษร (ไทยราว 14 ตัว/วินาที)
export function segments(msg) {
  const out = [], re = /<Jelly>([\s\S]*?)(?:<\/Jelly>|$)/gi;
  let last = 0, m;
  const push = (who, text) => { const n = [...String(text).replace(/\[[a-z ]+\]/gi, '').replace(/\s+/g, '')].length; if (n) out.push({ who, ms: Math.max(600, n / 14 * 1000) }); };
  while ((m = re.exec(msg))) { push('prik', msg.slice(last, m.index)); push('jelly', m[1]); last = re.lastIndex; }
  push('prik', msg.slice(last));
  return out.filter((s, i) => !(i && out[i - 1].who === s.who && (out[i - 1].ms += s.ms)));
}

// เสียงไมค์ของพี่เติ้ลค่อย ระบบเลยฟังไม่ทันและเดาคำ: ขยายเสียงไมค์ก่อนส่ง และขยายเสียงพูดเกินเพดาน 1.0 ของ SDK
// shortcut: เข้าไปต่อโหนดใน SDK 1.40.1 (ใช้ได้เฉพาะ websocket) ถ้าอัปเดต SDK ต้องเช็กชื่อ input.mediaStreamSource / output.setVolume ใหม่
const MIC_GAIN = 2, VOICE_GAIN = 1.6;
function boostAudio(session) {
  try {
    const inp = session.input;
    if (inp?.context && inp.mediaStreamSource && inp.analyser) {
      const g = inp.context.createGain();
      g.gain.value = MIC_GAIN;
      inp.mediaStreamSource.disconnect();
      inp.mediaStreamSource.connect(g);
      g.connect(inp.analyser);
    }
    session.output?.setVolume?.(VOICE_GAIN); // ข้าม clamp ของ session.setVolume
  } catch (e) { console.warn('boostAudio', e); }
}
