/* All sounds are synthesised, so there are no audio files to license. */
const Sound = (() => {
  let ac = null, on = true, buf = null, sawGain = null;
  function ready() {
    if (!on) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC(); buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); sawGain = ac.createGain();
      s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = 5; sawGain.gain.value = 0;
      s.connect(f).connect(sawGain).connect(ac.destination); s.start();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, at, len, vol, type, to) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  }
  function hiss(at, len, freq, vol, q) {
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + len);
  }
  const dhol = (at, hi) => { tone(hi ? 260 : 120, at, 0.16, 0.35, 'sine', hi ? 180 : 60); hiss(at, 0.05, hi ? 1800 : 700, 0.12); };
  const fx = {
    round: () => [0, 0.18, 0.27, 0.45, 0.63, 0.72, 0.9].forEach((t, i) => dhol(t, i % 3)),
    cut: () => { tone(1500, 0, 0.12, 0.2, 'triangle', 300); hiss(0.05, 0.9, 900, 0.3, 0.8); hiss(0.12, 0.8, 1500, 0.18, 1.5); dhol(0.02); dhol(0.16, 1); },
    catch: () => { tone(620, 0, 0.12, 0.14, 'triangle'); tone(930, 0.09, 0.2, 0.14, 'triangle'); },
    warn: () => { tone(740, 0, 0.09, 0.13, 'square'); tone(740, 0.14, 0.09, 0.13, 'square'); },
    bird: () => { tone(620, 0, 0.18, 0.14, 'sawtooth', 380); tone(580, 0.2, 0.2, 0.12, 'sawtooth', 350); },
    over: () => { tone(420, 0, 0.9, 0.18, 'triangle', 110); },
    won: () => [0, 0.15, 0.3, 0.45, 0.6].forEach((t, i) => { tone([392, 494, 587, 784, 988][i], t, 0.4, 0.14, 'triangle'); dhol(t, i % 2); }),
    boom: () => { tone(90, 0, 0.5, 0.16, 'sine', 40); hiss(0.05, 0.7, 2600, 0.04); },
  };
  return {
    play: (n) => { if (ready()) fx[n](); },
    saw: (v) => { if (sawGain) sawGain.gain.setTargetAtTime(on ? v * 0.35 : 0, ac.currentTime, 0.04); },
    set: (v) => { on = v; if (!v) { if (ac) ac.suspend(); } else ready(); },
    sleep: () => { if (ac) ac.suspend(); },
  };
})();
