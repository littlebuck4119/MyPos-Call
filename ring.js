// เสียงรอสาย (ตอนโทรออก) และเสียงโทรเข้า สร้างด้วย WebAudio ไม่ใช้ไฟล์เสียง
export function createRing() {
  let ctx = null, timers = [], live = [];
  const ensure = () => {
    if (!ctx) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  const burst = (freqs, dur, vol) => {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime, g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + dur - 0.05);
    g.gain.linearRampToValueAtTime(0, t + dur);
    g.connect(c.destination);
    for (const f of freqs) { const o = c.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + dur + 0.02); live.push(o); }
    if (live.length > 12) live = live.slice(-12);
  };
  const stop = () => { timers.forEach(clearTimeout); timers = []; for (const o of live) { try { o.stop(); } catch {} } live = []; };
  // 'back' = เสียงรอสายตอนเราโทรออก, 'incoming' = เสียงโทรเข้า
  const start = mode => {
    stop();
    const loop = () => {
      if (mode === 'incoming') { burst([880, 660], 0.35, 0.2); timers.push(setTimeout(() => burst([880, 660], 0.35, 0.2), 500)); timers.push(setTimeout(loop, 2500)); }
      else { burst([425], 1, 0.12); timers.push(setTimeout(loop, 3000)); }
    };
    loop();
  };
  return { start, stop };
}
