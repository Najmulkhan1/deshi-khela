/* All sounds are synthesised, so the game needs no audio files. */
const Sound = (() => {
  let ac = null, on = true, last = 0;
  function ready() { if (!on) return false; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return true; }
  function tone(f, vol, len, type = 'sine', at = 0, slide = 1) {
    const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + len);
  }
  const play = (fn) => (...a) => { if (ready()) fn(...a); };
  return {
    set(v) { on = v; if (!v && ac) ac.suspend(); },
    unlock: play(() => {}),
    click: play((v, iron) => {
      if (ac.currentTime - last < 0.012) return; last = ac.currentTime;
      const k = Math.min(1, v / 500), f = (iron ? 1500 : 2900) * (0.95 + Math.random() * 0.1);
      tone(f, 0.04 + 0.2 * k, iron ? 0.22 : 0.07); tone(f * 1.83, 0.02 + 0.1 * k, iron ? 0.14 : 0.04);
    }),
    thud: play((v, f = 170) => tone(f, Math.min(0.3, v / 1400), 0.09, 'triangle', 0, 0.6)),
    shoot: play((p) => tone(300 + p * 160, 0.12, 0.07, 'triangle', 0, 0.5)),
    out: play((n) => { const f = 520 * Math.pow(1.19, Math.min(n, 8)); tone(f, 0.13, 0.16); tone(f * 1.5, 0.09, 0.22, 'sine', 0.07); }),
    sink: play(() => tone(420, 0.22, 0.3, 'sine', 0, 0.25)),
    hen: play(() => [0, 0.09, 0.2].forEach((t, i) => tone(i === 2 ? 900 : 640, 0.06, i === 2 ? 0.18 : 0.06, 'sawtooth', t, i === 2 ? 0.7 : 1.2))),
    win: play(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.13, 0.35, 'sine', i * 0.1))),
    lose: play(() => [392, 330, 262].forEach((f, i) => tone(f, 0.12, 0.3, 'triangle', i * 0.16))),
  };
})();
