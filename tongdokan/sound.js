/* All sounds are synthesised, so there are no audio files to license. */
const Sound = (() => {
  let ac = null, on = true, noise = null;
  function ready() {
    if (!on) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      noise = ac.createBuffer(1, ac.sampleRate * 1.2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, at, len, vol, type, to) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  }
  function hiss(len, f0, f1, vol) {
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = 2.5;
    f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.linearRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + len);
  }
  const fx = {
    pour: () => hiss(1.05, 500, 1500, 0.22),
    ready: () => tone(1320, 0, 0.18, 0.09),
    biscuit: () => { hiss(0.09, 2600, 1800, 0.35); tone(420, 0, 0.06, 0.08, 'triangle'); },
    give: () => tone(660, 0, 0.1, 0.1, 'triangle', 880),
    paid: () => { tone(988, 0, 0.12, 0.13, 'triangle'); tone(1319, 0.09, 0.3, 0.13, 'triangle'); },
    arrive: () => tone(392, 0, 0.12, 0.06, 'triangle', 494),
    angry: () => { tone(196, 0, 0.22, 0.12, 'sawtooth', 130); tone(147, 0.2, 0.3, 0.12, 'sawtooth', 92); },
    no: () => tone(180, 0, 0.12, 0.13, 'triangle', 140),
    boiled: () => tone(1500, 0, 0.35, 0.05, 'sine', 2100),
    day: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35, 0.12, 'triangle')),
  };
  return { play: (n) => { if (fx[n] && ready()) fx[n](); }, set: (v) => { on = v; if (!v && ac) ac.suspend(); }, sleep: () => ac && ac.suspend() };
})();
