/* Small synthesised sounds; nothing is loaded from files. */
(function () {
  'use strict';
  let ac, out, on = true, noise;
  function wake() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, at, len, vol, type, to) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  function hiss(at, len, vol, freq) {
    const t = ac.currentTime + at, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
  }
  const P = {
    bell() { for (let i = 0; i < 9; i++) { tone(2350, i * .055, .16, .16); tone(3720, i * .055, .1, .08); } },
    hit() { tone(150, 0, .3, .6, 'triangle', 45); hiss(0, .3, .6, 700); tone(880, .05, .25, .1, 'square', 400); },
    hole() { tone(110, 0, .14, .5, 'triangle', 60); tone(95, .1, .14, .35, 'triangle', 50); },
    on() { tone(523, 0, .12, .2, 'triangle'); tone(784, .09, .2, .2, 'triangle'); },
    paid() { [1320, 1760, 2100].forEach((f, i) => tone(f, i * .07, .22, .16)); hiss(0, .08, .15, 5000); },
    missed() { tone(330, 0, .2, .2, 'triangle', 240); tone(220, .18, .3, .2, 'triangle', 160); },
    squeeze() { tone(990, 0, .09, .14, 'triangle', 1400); },
    horn() { tone(415, 0, .22, .05, 'sawtooth'); tone(523, 0, .22, .05, 'sawtooth'); },
    chain() { hiss(0, .025, .1, 3200); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .32, .2, 'triangle')); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, i * .2, .4, .2, 'triangle')); },
    tap() { tone(600, 0, .06, .12, 'triangle'); },
  };
  window.Sound = { wake, play(n) { if (on && ac && ac.state === 'running') P[n](); }, set(v) { on = v; }, sleep() { if (ac) ac.suspend(); } };
})();
