/* All sounds are synthesised, so the game needs no audio files. */
const Sound = (() => {
  let ac = null, on = true, noise = null;
  function ready() {
    if (!on) return false;
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume(); return true;
  }
  function tone(f, vol, len, type = 'sine', at = 0, slide = 1) {
    const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + len);
  }
  function hiss(f, vol, len, at = 0, q = 1, rise = 0.005) {
    const t = ac.currentTime + at, b = ac.createBufferSource(), l = ac.createBiquadFilter(), a = ac.createGain();
    b.buffer = noise; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q;
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(vol, t + rise); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    b.connect(l).connect(a).connect(ac.destination); b.start(t, Math.random() * 0.4); b.stop(t + len);
  }
  const play = (fn) => (...a) => { if (ready()) fn(...a); };
  return {
    set(v) { on = v; if (!v && ac) ac.suspend(); },
    unlock: play(() => {}),
    throw: play(() => hiss(1300, 0.16, 0.26, 0, 0.8, 0.09)),
    splash: play((big) => { hiss(700, 0.22 + big * 0.2, 0.3 + big * 0.25, 0, 0.6); hiss(3200, 0.12, 0.35, 0.03, 0.7, 0.04); for (let i = 0; i < 4; i++) tone(500 + Math.random() * 500, 0.05, 0.07, 'sine', 0.1 + i * 0.07, 1.6); }),
    /* Coins for the catch: more fish, more notes. */
    caught: play((n) => { hiss(900, 0.16, 0.3, 0, 0.8, 0.05); [392, 440, 523, 587, 659, 784, 880].slice(0, Math.min(7, n + 1)).forEach((f, i) => tone(f, 0.13, 0.2, 'triangle', 0.06 + i * 0.06)); }),
    empty: play(() => tone(240, 0.12, 0.2, 'triangle', 0, 0.7)),
    fine: play(() => [311, 247].forEach((f, i) => tone(f, 0.12, 0.22, 'square', i * 0.14, 0.95))),
    torn: play(() => { for (let i = 0; i < 6; i++) hiss(1800 + i * 200, 0.3, 0.05, i * 0.045, 1.5); tone(120, 0.4, 0.3, 'triangle', 0.1, 0.5); }),
    tick: play(() => tone(1050, 0.07, 0.05, 'triangle')),
    won: play(() => [392, 494, 587, 784, 659, 784].forEach((f, i) => { tone(f, 0.16, 0.34, 'triangle', i * 0.13); tone(f / 2, 0.09, 0.3, 'sine', i * 0.13); })),
    lost: play(() => [330, 277, 220].forEach((f, i) => tone(f, 0.13, 0.35, 'triangle', i * 0.18))),
  };
})();
