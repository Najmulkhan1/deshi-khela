/* All sounds are synthesised, so the game needs no audio files. */
const Sound = (() => {
  let ac = null, on = true, noise = null;
  function ready() {
    if (!on) return false;
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume(); return true;
  }
  const lag = () => Math.min(0.2, ac.outputLatency || ac.baseLatency || 0);
  function tone(f, vol, len, type = 'sine', at = 0, slide = 1) {
    const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + len);
  }
  function hiss(f, vol, len, at = 0, q = 1) {
    const t = ac.currentTime + at, b = ac.createBufferSource(), l = ac.createBiquadFilter(), a = ac.createGain();
    b.buffer = noise; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q;
    a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    b.connect(l).connect(a).connect(ac.destination); b.start(t, Math.random() * 0.5); b.stop(t + len);
  }
  /* A crew shouting together: a few detuned voices through a vowel filter. */
  function shout(f, at, len, vowel) {
    const t = ac.currentTime + at, a = ac.createGain(), l = ac.createBiquadFilter();
    l.type = 'bandpass'; l.Q.value = 1.6; l.frequency.setValueAtTime(vowel[0], t); l.frequency.linearRampToValueAtTime(vowel[1], t + len);
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(0.22, t + 0.04); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    for (const k of [0.985, 1, 1.02, 1.5]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * k; o.connect(l); o.start(t); o.stop(t + len); }
    l.connect(a).connect(ac.destination);
  }
  const play = (fn) => (...a) => { if (ready()) fn(...a); };
  return {
    set(v) { on = v; if (!v && ac) ac.suspend(); },
    unlock: play(() => {}),
    /* Drum strokes are booked ahead, and early by the phone's own audio delay, so they land on the beat. */
    drum: play((wait, kind) => {
      const at = Math.max(0, wait - lag());
      if (kind === 'dha') { tone(118, 0.55, 0.24, 'sine', at, 0.5); hiss(900, 0.16, 0.04, at); }
      else if (kind === 'ti') { tone(430, 0.07, 0.05, 'triangle', at, 0.8); hiss(2600, 0.06, 0.03, at); }
      else { tone(205, 0.2, 0.1, 'triangle', at, 0.8); hiss(1700, 0.08, 0.04, at); }
    }),
    splash: play((good) => hiss(good ? 1100 : 480, good ? 0.13 : 0.2, good ? 0.13 : 0.22)),
    heiyo: play(() => { shout(190, 0, 0.26, [700, 1500]); shout(250, 0.26, 0.5, [1500, 650]); }),
    bump: play(() => { tone(90, 0.5, 0.2, 'triangle', 0, 0.5); hiss(320, 0.4, 0.2); }),
    weed: play(() => hiss(650, 0.22, 0.4)),
    rush: play(() => hiss(1500, 0.12, 0.8, 0, 0.6)),
    win: play(() => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 0.35, 'triangle', i * 0.1)); hiss(1300, 0.16, 1.6, 0, 0.5); }),
    lose: play(() => [392, 330, 262].forEach((f, i) => tone(f, 0.12, 0.3, 'triangle', i * 0.16))),
  };
})();
