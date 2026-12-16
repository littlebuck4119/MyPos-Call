// ตารางชีวิตน้องพริกและเยลลี่ (เวลาไทย) แก้วันและเวลาได้ที่นี่
const WORK_DAYS = [1, 2, 3, 4, 5]; // 0 = อาทิตย์ … 6 = เสาร์

// ทำงานที่บ้าน ลุกไปทำอย่างอื่นระหว่างกะได้ ช่วงที่มีหลายอย่างจะสลับกันไปในแต่ละวัน
// away มีค่า = ไม่รับสาย ช่วงที่อยู่บนกว่าชนะ
const PRIK = { start: '08:30', end: '03:00', slots: [
  { from: '08:30', to: '09:00', activity: ['กินข้าวเช้าไป เปิดโน้ตบุ๊กไป', 'กินโจ๊กอยู่', 'กินขนมปังปิ้งกับนม'] },
  { from: '10:30', to: '10:45', activity: ['แกะขนมกรุบกรอบกินอยู่', 'ปอกผลไม้กิน', 'กินคุกกี้กับชา'] },
  { from: '12:00', to: '13:00', activity: ['กินกะเพราไข่ดาวอยู่', 'กินส้มตำอยู่', 'กินก๋วยเตี๋ยวอยู่', 'กินข้าวมันไก่อยู่'] },
  { from: '14:00', to: '14:15', activity: ['ยืดเส้นยืดสายแก้เมื่อย', 'รดน้ำต้นไม้อยู่', 'ตากผ้าอยู่'] },
  { from: '15:30', to: '15:45', activity: ['ลุกไปชงกาแฟ', 'ดูดชานมไข่มุกอยู่', 'ชงโกโก้เย็นอยู่'] },
  { from: '17:00', to: '17:10', activity: ['ลงไปรับพัสดุ'], away: 'ลงไปรับพัสดุค่ะ เดี๋ยวกลับมานะคะ' },
  { from: '18:30', to: '18:40', activity: ['อาบน้ำ'], away: 'อาบน้ำอยู่ค่ะ เดี๋ยวโทรมาใหม่นะคะ' },
  { from: '19:00', to: '19:45', activity: ['กินข้าวเย็นอยู่', 'กินสุกี้อยู่', 'กินข้าวผัดอยู่'] },
  { from: '21:00', to: '21:15', activity: ['กินไอติมอยู่', 'กินป๊อปคอร์นอยู่', 'กินมะม่วงน้ำปลาหวาน'] },
  { from: '22:00', to: '22:30', activity: ['พักดูซีรีส์แป๊บนึง', 'ไถติ๊กต็อกพักสายตา', 'ฟังเพลงไปทำงานไป'] },
  { from: '23:15', to: '23:30', activity: ['มาส์กหน้าไปทำงานไป', 'ทาครีมก่อนลุยงานต่อ'] },
  { from: '01:00', to: '01:15', activity: ['ต้มมาม่ารอบดึก เริ่มง่วงแล้ว', 'หาขนมกินแก้ง่วง'] },
  { from: '00:00', to: '03:00', activity: ['ทำงานดึกอยู่ เริ่มง่วงแล้ว'] },
] };

// เยลลี่เข้างานและเลิกงานหลังพริก 1 ชม. พักคนละเวลา แต่กินข้าวเที่ยงและข้าวเย็นพร้อมพริก
const JELLY = { start: '09:30', end: '04:00', slots: [
  { from: '09:30', to: '10:00', activity: ['กินแซนด์วิชไป เปิดเครื่องไป', 'กินซีเรียลอยู่', 'จิบกาแฟเย็นตอนเช้า'] },
  { from: '11:00', to: '11:15', activity: ['แกะเยลลี่กินอยู่', 'กินโยเกิร์ตอยู่', 'เคี้ยวขนมขบเคี้ยว'] },
  { from: '12:00', to: '13:00', activity: ['กินข้าวเที่ยงกับพริกอยู่', 'กินส้มตำกับพริกอยู่', 'กินก๋วยเตี๋ยวกับพริกอยู่'] },
  { from: '14:45', to: '15:00', activity: ['ลุกไปเติมน้ำ ยืดเส้นนิดนึง', 'เดินรอบห้องแก้เมื่อย'] },
  { from: '16:00', to: '16:15', activity: ['ชงชาเขียวอยู่', 'ดูดชาไทยอยู่', 'กินขนมปังกรอบ'] },
  { from: '17:30', to: '17:40', activity: ['ลงไปทิ้งขยะ'], away: 'ลงไปทิ้งขยะค่ะ เดี๋ยวขึ้นมานะคะ' },
  { from: '19:00', to: '19:45', activity: ['กินข้าวเย็นกับพริกอยู่', 'กินหมูกระทะกับพริก', 'กินข้าวผัดกะเพรากับพริก'] },
  { from: '20:15', to: '20:25', activity: ['อาบน้ำ'], away: 'อาบน้ำอยู่ค่ะ เดี๋ยวโทรมาใหม่นะคะ' },
  { from: '21:30', to: '21:45', activity: ['กินบิงซูอยู่', 'กินผลไม้อยู่', 'กินช็อกโกแลต'] },
  { from: '23:00', to: '23:30', activity: ['พักดูคลิปตลก', 'ฟังพอดแคสต์ไปทำงานไป', 'คุยแชทกับเพื่อนแป๊บนึง'] },
  { from: '00:30', to: '00:45', activity: ['ทาครีมบำรุงก่อนลุยต่อ', 'ชงโกโก้ร้อน'] },
  { from: '02:00', to: '02:15', activity: ['ต้มบะหมี่รอบดึก', 'หาขนมกินแก้ง่วง'] },
  { from: '00:00', to: '04:00', activity: ['ทำงานดึกอยู่ ตายังสดใส', 'ทำงานดึกอยู่ เริ่มง่วงแล้ว'] },
] };
const PEOPLE = { prik: PRIK, jelly: JELLY };

const DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const minutes = hm => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));

export function presence(date = new Date(), who = 'prik') {
  const { start: START, end: END, slots: SLOTS } = PEOPLE[who] || PRIK;
  const thai = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const day = thai.getUTCDay();
  const now = thai.toISOString().slice(11, 16);
  const min = minutes(now);
  const when = `วัน${DAYS[day]} เวลา ${now}`;

  // หลังเที่ยงคืนยังนับเป็นกะของเมื่อวาน
  const afterMidnight = min < minutes(END);
  const shiftDay = afterMidnight ? (day + 6) % 7 : day;
  if (WORK_DAYS.includes(shiftDay) && (afterMidnight || min >= minutes(START))) {
    const slot = SLOTS.find(s => min >= minutes(s.from) && min < minutes(s.to));
    return { when, answers: !slot?.away, activity: slot ? slot.activity[thai.getUTCDate() % slot.activity.length] : 'นั่งทำงาน พิมพ์โน้ตบุ๊กอยู่ที่บ้าน', away: slot?.away || '' };
  }
  const away = WORK_DAYS.includes(day)
    ? `นอนอยู่ค่ะ ยังไม่เข้างาน เจอกัน ${START} นะคะ`
    : 'วันนี้วันหยุดค่ะ ฝากงานไว้ได้นะคะ';
  return { when, answers: false, activity: 'ไม่ได้อยู่ในเวลางาน', away };
}

// กิจกรรมที่ทำไปแล้วใน 8 ชม.ล่าสุด คิดย้อนจากตารางเดียวกัน จึงตรงกับที่เคยบอกตอนรับ/ไม่รับสาย
export function recent(date = new Date(), who = 'prik') {
  const SLOTS = (PEOPLE[who] || PRIK).slots;
  const seen = new Map();
  const current = presence(date, who).activity;
  for (let back = 8 * 60; back > 0; back -= 5) {
    const p = presence(new Date(date.getTime() - back * 60 * 1000), who);
    if (SLOTS.some(s => s.activity.includes(p.activity)) && p.activity !== current && !seen.has(p.activity)) seen.set(p.activity, p.when.split(' ').pop());
  }
  return [...seen].map(([activity, at]) => `ราว ${at} ${activity}`).join(', ') || 'นั่งทำงานอยู่ ยังไม่ได้ลุกไปไหน';
}
