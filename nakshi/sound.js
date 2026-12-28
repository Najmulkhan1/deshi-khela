/* Small synthesised sounds: needle through cloth, thread pulled, a few plucked notes. */
const Sound = (() => {
  let ac = null, on = true, noise = null;
  function wake() {
    if (!on) return null;
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); noise = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { return null; }
    return ac;
  }
  function pluck(f, at = 0, v = 0.16) {
    if (!wake()) return; const t = ac.currentTime + at, g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); g.connect(ac.destination);
    [[1, 1], [2.01, 0.35], [3.02, 0.12]].forEach(([m, k]) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * m; q.gain.value = k; o.connect(q).connect(g); o.start(t); o.stop(t + 1); });
  }
  function hiss(f, len, v) {
    if (!wake()) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.Q.value = 1.4; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 1.6, t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(ac.destination); s.start(t); s.stop(t + len);
  }
  const scale = [262, 294, 330, 392, 440, 523, 587, 659, 784];
  return {
    front: (n) => { hiss(1500, 0.16, 0.14); pluck(scale[n % scale.length], 0, 0.12); },
    under: () => hiss(520, 0.2, 0.2),
    no: () => pluck(140, 0, 0.14),
    undo: () => hiss(900, 0.12, 0.1),
    thread: () => [392, 523, 659].forEach((f, i) => pluck(f, i * 0.09)),
    win: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => pluck(f, i * 0.13)),
    set: (v) => { on = v; if (!v && ac) ac.suspend(); }, sleep: () => ac && ac.suspend(),
  };
})();
