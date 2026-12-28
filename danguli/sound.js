/* All sound is made here; there are no audio files. */
(function () {
  'use strict';
  let ac, out, nb, muted = localStorage.getItem('dang.mute') === '1';
  function wake() {
    if (!ac) {
      const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
      ac = new K(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
      nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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
  const play = {
    flick: () => tone(900, 1300, .06, .3, "triangle"), juggle: () => { tone(1100, 1500, .06, .35, "triangle"); hiss(2600, .04, .3); },
    hit: () => { tone(760, 420, .09, .7, "triangle"); hiss(2100, .07, .7); hiss(900, .5, .12, .06); }, weak: () => { tone(330, 200, .1, .5, "triangle"); hiss(900, .06, .3); },
    whiff: () => hiss(1100, .16, .25), land: () => { tone(170, 80, .09, .35); hiss(600, .1, .25); }, tree: () => { tone(260, 140, .1, .5, "triangle"); hiss(3000, .3, .2); },
    pot: () => { for (let i = 0; i < 5; i++) tone(1500 + i * 340, 900, .1, .16, "square", i * .03); hiss(3800, .25, .5); }, pond: () => { tone(300, 900, .16, .3); hiss(800, .4, .45); },
    cow: () => { tone(150, 118, .8, .35, "sawtooth"); }, field: () => tone(260, 180, .1, .35, "triangle"), count: () => tone(720, 760, .04, .14, "triangle"),
    catch: () => { hiss(1300, .7, .3); [660, 520, 390].forEach((f, i) => tone(f, f * .96, .2, .2, "sawtooth", i * .13)); }, drop: () => tone(280, 130, .35, .3, "triangle"), miss: () => tone(240, 190, .14, .25, "triangle"),
    cheer: () => { hiss(1500, .9, .28); hiss(2300, .7, .2, .08); [523, 659, 784].forEach((f, i) => tone(f, f, .2, .16, "triangle", i * .07)); },
    win: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, .32, .2, 'triangle', i * .1)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .97, .34, .2, 'triangle', i * .2)), tap: () => tone(500, 620, .05, .12, 'triangle'),
  };
  window.Sound = { wake, play: n => play[n] && play[n](), get muted() { return muted; }, toggle() { muted = !muted; localStorage.setItem('dang.mute', muted ? '1' : '0'); if (out) out.gain.value = muted ? 0 : .5; }, sleep() { if (ac) ac.suspend(); } };
})();
