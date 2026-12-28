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
  const cheer = (vol, len) => { hiss(900, vol, len, 0, 0.7, 0.15); hiss(1700, vol * 0.6, len * 0.8, 0.05, 0.9, 0.2); };
  const play = (fn) => (...a) => { if (ready()) fn(...a); };
  return {
    set(v) { on = v; if (!v && ac) ac.suspend(); },
    unlock: play(() => {}),
    /* One "du" of the chant. left: share of breath left; the voice climbs and thins as it runs out. */
    du: play((left, strong) => {
      const t = ac.currentTime, f = 138 + (1 - left) * 62, a = ac.createGain(), len = 0.13;
      a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime((strong ? 0.3 : 0.2) * (0.6 + left * 0.4), t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.linearRampToValueAtTime(f, t + len);
      for (const [q, w] of [[340, 5], [820, 7]]) { const l = ac.createBiquadFilter(); l.type = 'bandpass'; l.frequency.setValueAtTime(q * 1.4, t); l.frequency.linearRampToValueAtTime(q, t + 0.04); l.Q.value = w; o.connect(l).connect(a); }
      a.connect(ac.destination); o.start(t); o.stop(t + len);
    }),
    wind: play(() => hiss(420, 0.1, 0.16)),
    lunge: play(() => hiss(700, 0.2, 0.2)),
    touch: play(() => { hiss(2300, 0.5, 0.07); tone(210, 0.3, 0.09, 'triangle', 0, 0.6); cheer(0.12, 0.8); }),
    grab: play(() => { tone(85, 0.6, 0.24, 'triangle', 0, 0.5); hiss(300, 0.4, 0.2); }),
    pull: play(() => hiss(520, 0.16, 0.09)),
    home: play((n) => { cheer(0.16 + n * 0.06, 1.3); [392, 523, 659].slice(0, n ? 3 : 1).forEach((f, i) => tone(f, 0.11, 0.2, 'triangle', i * 0.08)); }),
    whistle: play(() => { for (const f of [2350, 2480]) tone(f, 0.05, 0.35, 'square', 0, 0.98); }),
    out: play(() => [294, 233].forEach((f, i) => tone(f, 0.16, 0.3, 'triangle', i * 0.16))),
    won: play(() => { cheer(0.32, 2.6); [0, 0.2, 0.4, 0.5, 0.6, 0.9].forEach((t, i) => { tone(i % 2 ? 200 : 115, 0.45, 0.2, 'sine', t, 0.55); hiss(1000, 0.12, 0.04, t); }); }),
    lost: play(() => [330, 277, 220].forEach((f, i) => tone(f, 0.13, 0.35, 'triangle', i * 0.18))),
  };
})();
