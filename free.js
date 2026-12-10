// โหมดฟรี: ใช้ระบบฟังเสียงและอ่านออกเสียงของเบราว์เซอร์ ไม่ใช้เครดิตใดๆ

export function makeTitle(text) {
  const line = String(text).trim().split('\n')[0].replace(/\s+/g, ' ');
  return [...line].slice(0, 40).join('').trim() || 'ใบงาน';
}

const FATAL = ['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported'];
const join = (...parts) => parts.map(p => p.trim()).filter(Boolean).join(' ');

export function createDictation(Recognition, { onText, onError }) {
  const rec = new Recognition();
  rec.lang = 'th-TH';
  rec.continuous = true;
  rec.interimResults = true;
  let active = false, committed = '', current = '';

  rec.onresult = ({ results }) => {
    if (!active) return;
    current = join(...Array.from(results, r => r[0].transcript));
    onText(join(committed, current));
  };
  rec.onerror = ({ error }) => {
    if (!active || !FATAL.includes(error)) return;
    active = false;
    onError(error);
  };
  rec.onend = () => {
    if (!active) return;
    committed = join(committed, current);
    current = '';
    rec.start(); // Chrome หยุดฟังเองเมื่อเงียบ ให้ฟังต่อจนกว่าจะกดพูดจบ
  };

  return {
    start() { active = true; committed = current = ''; rec.start(); },
    stop() { active = false; rec.abort(); return join(committed, current); },
  };
}

export function speak(synth, Utterance, text, done) {
  const voice = synth?.getVoices().find(v => v.lang.toLowerCase().startsWith('th'));
  if (!voice) { done(); return; }
  let finished = false;
  const finish = () => { if (!finished) { finished = true; clearTimeout(timer); done(); } };
  const timer = setTimeout(finish, 6000); // บางเครื่องไม่ส่ง onend
  const utterance = new Utterance(text);
  Object.assign(utterance, { voice, lang: voice.lang, onend: finish, onerror: finish });
  synth.cancel();
  synth.speak(utterance);
}
