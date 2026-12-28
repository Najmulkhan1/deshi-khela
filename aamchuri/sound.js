/* All sound is made here; there are no audio files. */
(function () {
  'use strict';
  let ac, out, nb, muted = localStorage.getItem('aam.mute') === '1', timer;
  function wake() {
    if (!ac) {
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
      ac = new K(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
      nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(cricket, 1300);
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f0, f1, d, v, type, at) {
    if (!ac) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02);
  }
  function hiss(f, d, v, at) {
    if (!ac) return; const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5, d);
  }
  const cricket = () => { if (!document.hidden && ac.state === 'running') for (let i = 0; i < 5; i++) tone(4300, 4250, .035, .016, 'sine', i * .06 + Math.random() * .01); };
  const play = {
    run: () => hiss(420, .07, .12), pick: () => { hiss(3200, .22, .3); tone(300, 130, .13, .35, 'sine', .14); },
    bank: () => [523, 659, 784].forEach((f, i) => tone(f, f, .22, .2, 'triangle', i * .08)),
    throw: () => hiss(1500, .15, .15), stone: () => { tone(240, 90, .1, .5, 'triangle'); hiss(900, .12, .3); },
    heard: () => tone(330, 440, .16, .16, 'triangle'), spotted: () => { tone(620, 980, .16, .22, 'square'); tone(980, 700, .22, .18, 'square', .17); },
    bark: () => { for (const a of [0, .2]) { tone(420, 170, .12, .3, 'sawtooth', a); hiss(900, .09, .25, a); } },
    hide: () => hiss(2600, .16, .2), caught: () => { tone(440, 150, .45, .3, 'sawtooth'); tone(180, 70, .3, .4, 'sine', .12); },
    win: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, .32, .2, 'triangle', i * .1)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .97, .34, .2, 'triangle', i * .2)), tap: () => tone(500, 620, .05, .12, 'triangle'),
  };
  window.Sound = { wake, play: n => play[n] && play[n](), get muted() { return muted; }, toggle() { muted = !muted; localStorage.setItem('aam.mute', muted ? '1' : '0'); if (out) out.gain.value = muted ? 0 : .5; }, sleep() { if (ac) ac.suspend(); } };
})();
