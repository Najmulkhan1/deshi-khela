/* All pictures are drawn in code. Vehicles are drawn facing up, centred on 0,0. */
(function () {
  'use strict';
  const C = { ink: '#14313A', pink: '#D81E5B', green: '#0E8A6D', yellow: '#F2B51D', sky: '#2C9FC4', cream: '#F8E9C8', red: '#C8321F', road: '#5B6063', orange: '#EE7A22' };
  const TONES = [C.pink, C.sky, C.green, C.orange];
  const bn = n => String(Math.round(n)).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const hash = (a, b) => { let t = Math.imul(a * 374761393 + b * 668265263 | 0, 1274126177); t ^= t >>> 13; return ((Math.imul(t, 1103515245) ^ t >>> 16) >>> 0) / 4294967296; };
  function rr(c, x, y, w, h, r, fill, line, lw) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 2; c.stroke(); }
  }
  function dot(c, x, y, r, fill, line, lw) { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 2; c.stroke(); } }
  function flower(c, x, y, r, col, mid) {
    c.fillStyle = col; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.ellipse(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .55, r * .36, a, 0, 7); c.fill(); }
    dot(c, x, y, r * .32, mid);
  }

  function riksha(c, o) { // o: tone, lean, wheels, turn, who
    const tone = o.tone || C.pink, t = o.turn || 0;
    c.lineJoin = 'round'; c.lineCap = 'round';
    // rear wheels, then the front one on its fork
    const n = o.wheels === undefined ? 3 : o.wheels;
    for (const s of [-1, 1]) { rr(c, s * 12 - 1.8, 1, 3.6, 21, 2, C.ink); if (n < 2 + (s > 0 ? 1 : 0)) { c.strokeStyle = C.yellow; c.lineWidth = 1.5; c.beginPath(); c.moveTo(s * 12 - 3, 8); c.lineTo(s * 12 + 3, 13); c.stroke(); } }
    c.save(); c.translate(0, -13); c.rotate((o.lean || 0) * .5); rr(c, -1.7, -11, 3.4, 17, 2, C.ink);
    c.strokeStyle = '#C9D2D0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, 1); c.lineTo(0, -2); c.lineTo(8, 1); c.stroke(); c.restore();
    c.strokeStyle = C.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 6); c.stroke();
    // footboard and seat
    rr(c, -9, 1, 18, 9, 2, C.green, C.ink, 1.5);
    if (o.who) { person(c, 0, 8, o.who, 0); }
    // hood with painted ribs
    c.beginPath(); c.moveTo(-11, 22); c.lineTo(-11, 13); c.quadraticCurveTo(-10, o.who ? 11 : 6, 0, o.who ? 11 : 5); c.quadraticCurveTo(10, o.who ? 11 : 6, 11, 13); c.lineTo(11, 22); c.closePath();
    c.fillStyle = tone; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.6; c.stroke();
    c.strokeStyle = C.cream; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-5, 21); c.lineTo(-4.5, 12); c.moveTo(5, 21); c.lineTo(4.5, 12); c.stroke();
    flower(c, 0, 17, 4, C.yellow, C.red);
    // the puller: legs pump, checked gamcha on the shoulder
    c.strokeStyle = '#7A4A2B'; c.lineWidth = 3; const k = Math.sin(t) * 3;
    c.beginPath(); c.moveTo(-3, -2); c.lineTo(-4, -5 + k); c.moveTo(3, -2); c.lineTo(4, -5 - k); c.stroke();
    c.lineWidth = 2.6; c.beginPath(); c.moveTo(-5, -5); c.lineTo(-7, -12); c.moveTo(5, -5); c.lineTo(7, -12); c.stroke();
    rr(c, -6.5, -8, 13, 8, 4, o.shirt || C.cream, C.ink, 1.2); rr(c, 1.5, -8, 3.5, 8, 1, C.red);
    dot(c, 0, -6, 4, '#2A1B14');
  }
  const LOOK = { student: ['#FFFFFF', '#23180F', C.sky], office: ['#8FB6D8', '#23180F', '#3A2A20'], khala: [C.green, C.green, C.orange], dada: ['#F6F4EA', '#F6F4EA', '#8A6A3C'], bride: [C.red, C.red, C.yellow] };
  function person(c, x, y, who, wave) {
    const L = LOOK[who]; c.save(); c.translate(x, y);
    if (wave) { c.strokeStyle = '#7A4A2B'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(6, 0); c.lineTo(13, -5 + Math.sin(wave) * 4); c.stroke(); }
    rr(c, -8, -4, 16, 9, 4.5, L[0], C.ink, 1.3); dot(c, 0, -1, 4.6, L[1], C.ink, 1.1);
    if (wave) rr(c, -12, 1, 6, 7, 1.5, L[2], C.ink, 1.1); if (who === 'bride') dot(c, 0, -4, 1.5, C.yellow);
    c.restore();
  }
  function vehicle(c, v, time) {
    const w = v.w, l = v.l, x = -w / 2, y = -l / 2, T = TONES[v.tone];
    c.fillStyle = 'rgba(15,25,30,.28)'; c.fillRect(x + 3, y + 4, w, l);
    if (v.k === 'riksha') return riksha(c, { tone: T === C.pink ? C.yellow : T, turn: time * 7 + v.id, shirt: ['#D9DDC8', '#8FB6D8', '#E3C08B', '#C9A0A0'][v.tone], who: v.id % 3 ? 'student' : null });
    if (v.k === 'bus') { // dented city bus, scraped sides and luggage rails
      rr(c, x, y, w, l, 6, ['#B8412F', '#2F7F86', '#E0D6B4', '#4D6FA3'][v.tone], C.ink, 2);
      rr(c, x + 3, y + 3, w - 6, 13, 4, '#1E2B33'); rr(c, x + 6, y + 24, w - 12, l - 34, 3, 'rgba(255,255,255,.2)');
      c.strokeStyle = 'rgba(20,49,58,.55)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(x + 6, y + 36 + i * 15); c.lineTo(x + w - 6, y + 36 + i * 15); } c.stroke();
      c.strokeStyle = '#D9CDB0'; c.beginPath(); c.moveTo(x + 2, y + 50); c.lineTo(x + 2, y + 82); c.moveTo(-x - 2, y + 30); c.lineTo(-x - 2, y + 56); c.stroke();
    } else if (v.k === 'car') {
      rr(c, x, y, w, l, 9, ['#E9EBE8', '#2B3A45', '#8E1F2B', '#A9B2B5'][v.tone], C.ink, 1.8); rr(c, x + 4, y + 15, w - 8, 11, 4, '#20313A'); rr(c, x + 4, y + l - 16, w - 8, 8, 3, '#20313A'); rr(c, x + 5, y + 27, w - 10, 17, 3, 'rgba(255,255,255,.22)');
    } else if (v.k === 'cng') { // green auto with a cage
      c.beginPath(); c.moveTo(-6, y); c.quadraticCurveTo(0, y - 3, 6, y); c.lineTo(w / 2, y + 15); c.lineTo(w / 2, -y - 3); c.quadraticCurveTo(0, -y + 2, x, -y - 3); c.lineTo(x, y + 15); c.closePath();
      c.fillStyle = '#1F8A3E'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.8; c.stroke(); rr(c, -7, y + 5, 14, 6, 2, '#20313A'); rr(c, x + 4, y + 17, w - 8, 19, 4, '#17702F'); c.fillStyle = C.yellow; c.fillRect(x + 1, -y - 8, w - 2, 3);
    } else if (v.k === 'bike') {
      rr(c, -2.4, y, 4.8, l, 2.4, C.ink); c.strokeStyle = '#C9D2D0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-7, y + 9); c.lineTo(7, y + 9); c.stroke();
      rr(c, -6.5, -4, 13, 13, 5, T, C.ink, 1.3); dot(c, 0, 0, 5, v.tone % 2 ? '#F0F0EA' : '#1E2B33', C.ink, 1.2);
    } else { // pushed cargo van with sacks
      rr(c, -5, y, 10, 10, 5, '#E3C08B', C.ink, 1.3); dot(c, 0, y + 4, 4, '#2A1B14'); rr(c, x, y + 13, w, l - 13, 2, '#A4713F', C.ink, 1.8);
      for (let i = 0; i < 6; i++) rr(c, x + 3 + (i % 2) * 12.5, y + 16 + (i >> 1) * 12, 11, 11, 4, i % 3 ? '#DCC79A' : '#C9AE78', '#7D6238', 1);
    }
    if (v.v < 12 && v.dir > 0 && v.k !== 'van' && v.k !== 'bike') { c.fillStyle = '#FF4B2E'; c.fillRect(x + 3, -y - 4, 7, 3); c.fillRect(-x - 10, -y - 4, 7, 3); }
  }
  function goat(c, a, time) {
    c.save(); c.scale(a.dir, 1); const k = Math.sin(time * 12) * 2;
    c.strokeStyle = '#2A1B14'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, 5); c.lineTo(-6 + k, 9); c.moveTo(5, 5); c.lineTo(5 - k, 9); c.stroke();
    rr(c, -10, -5, 19, 11, 5, '#F3ECDD', C.ink, 1.5); rr(c, -6, -5, 7, 7, 3, '#6B4327'); c.beginPath(); c.ellipse(12, -2, 5, 3.6, .2, 0, 7); c.fillStyle = '#6B4327'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.moveTo(10, -5); c.lineTo(6, -9); c.moveTo(12, -5); c.lineTo(10, -10); c.stroke(); c.restore();
  }
  function hole(c, h) {
    c.save(); c.scale(1, .8); c.beginPath();
    for (let i = 0; i <= 9; i++) { const a = i / 9 * 6.283, r = h.r * (.85 + .28 * hash(Math.floor(h.s * 999), i % 9)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.fillStyle = '#34393B'; c.fill(); c.strokeStyle = '#767B7C'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.ellipse(1, 2, h.r * .55, h.r * .42, 0, 0, 7); c.fillStyle = '#8A7350'; c.fill(); c.restore();
  }
  function dig(c, d) {
    const x = -d.w / 2, y = -d.l / 2; rr(c, x, y, d.w, d.l, 6, '#7A5A36', '#4E391F', 2); rr(c, x + 8, y + 10, d.w - 16, d.l - 26, 8, '#3A2B1A');
    for (const s of [y - 1, -y - 8]) { rr(c, x - 2, s, d.w + 4, 9, 2, C.cream, C.ink, 1.3); c.fillStyle = C.red; for (let i = 0; i < 4; i++) c.fillRect(x + 1 + i * 14, s + 1, 7, 7); }
  }

  /* One road, drawn in layers so that several can meet at a junction.
     o: {sy: road y to screen y, a, b: stretch of road to draw, top, bot: visible screen range, look, seed} */
  const GROUND = { green: '#86A862', lake: '#8FB6A0', posh: '#B9B5A6', old: '#A98A63', shop: '#A89B84' };
  function street(c, layer, o) {
    const { sy, look, seed } = o, z = sy(0), lo = Math.max(o.a, z - o.bot), hi = Math.min(o.b, z - o.top); if (hi <= lo) return;
    const Y = sy(hi), h = hi - lo, from = d => Math.ceil(lo / d - 1), each = (d, f) => { for (let i = from(d); i * d < hi; i++) if (i * d >= o.a - 1 && (i + 1) * d <= o.b + 1) f(i, sy(i * d)); };
    if (layer === 'land') { // roofs and gardens behind the shops, seen when the view swings round
      for (const s of [0, 1]) each(130, (i, y) => { const k = hash(i + seed * 57, 90 + s), x = s ? 362 : -152;
        if (look === 'green') { c.fillStyle = '#7A9F56'; c.fillRect(x, y - 126, 150, 122); for (let n = 0; n < 3; n++) dot(c, x + 30 + n * 44, y - 95 + hash(i, n + s * 9) * 60, 17, n & 1 ? '#2E6B3C' : '#3A7F45'); }
        else if (look === 'lake' && !s) { c.fillStyle = '#5DB4CF'; c.fillRect(x, y - 131, 152, 132); }
        else { c.fillStyle = (look === 'old' ? ['#A5533A', '#B8754A', '#C49A6C'] : look === 'posh' ? ['#5E7F8C', '#8FA3A6', '#C9C6BC'] : ['#8C9AA0', '#A35A3C', '#7F8F7C'])[Math.floor(k * 90) % 3]; c.fillRect(x, y - 126, 72 + k * 20, 122); c.fillRect(x + 80 + k * 20, y - 126, 70 - k * 20, 122); c.fillStyle = 'rgba(20,30,34,.16)'; c.fillRect(x + 6, y - 120, 60 + k * 20, 6); c.fillRect(x + 6, y - 16, 60 + k * 20, 6); dot(c, x + 24 + k * 30, y - 70, 8, '#22282B'); }
      });
    } else if (layer === 'side') {
      for (const s of [0, 1]) {
        c.save(); if (s) { c.translate(360, 0); c.scale(-1, 1); }
        c.fillStyle = '#B7A58A'; c.fillRect(0, Y, 47, h); c.fillStyle = 'rgba(90,70,45,.35)'; each(22, (i, y) => c.fillRect(28, y, 19, 1.5));
        c.fillStyle = '#22282B'; c.fillRect(46, Y, 6, h); c.fillStyle = C.yellow; each(20, (i, y) => { if (i & 1) c.fillRect(46, y - 20, 6, 20); });
        each(104, (i, y) => roadside(c, y - 104, i + seed * 991, s, look)); c.restore();
      }
    } else if (layer === 'tar') { c.fillStyle = C.road; c.fillRect(52, Y - 1, 256, h + 2); }
    else if (layer === 'paint') {
      each(90, (i, y) => { const q = hash(i + seed * 13, 5); if (q < .5) { c.fillStyle = q < .25 ? '#535859' : '#64696B'; c.fillRect(60 + hash(i, 6) * 190, y - 60, 30 + q * 70, 26 + q * 40); } });
      c.fillStyle = '#E9E3CF'; each(60, (i, y) => { c.fillRect(114.5, y - 43, 3, 26); c.fillRect(242.5, y - 43, 3, 26); }); c.fillStyle = C.yellow; c.fillRect(177, Y, 2, h); c.fillRect(181, Y, 2, h);
    } else if (layer === 'over') {
      const d = look === 'green' ? 150 : look === 'old' ? 700 : 330;
      each(d, (i, y) => { const k = hash(i + seed * 31, 77), v = i * d + k * d * .6; if (k < .8 && v > o.a + 45 && v < o.b - 45 && !(o.bay && v > o.bay - 10 && v < o.bay + 175)) canopy(c, k < .4 ? 350 : 4, sy(v), i + 50); });
      if (look === 'old') { c.strokeStyle = 'rgba(20,25,28,.55)'; c.lineWidth = 1; each(104, (i, y) => { if (hash(i + seed * 991, 21) > .6) for (const k of [0, 5, 11]) { c.beginPath(); c.moveTo(30, y - 56 + k); c.quadraticCurveTo(180, y - 30 + k * 2, 330, y - 60 + k * 2); c.stroke(); } }); }
    }
  }
  function roadside(c, y, i, s, look) {
    const h = hash(i, 21 + s);
    if (look === 'green' && h < .85) { // lawn behind a low wall
      c.fillStyle = '#7FA65A'; c.fillRect(0, y, 30, 104); c.fillStyle = '#6E9650'; for (let k = 0; k < 9; k++) c.fillRect(3 + hash(i, k) * 22, y + hash(k, i) * 100, 3, 5);
      c.fillStyle = '#C9C6BC'; c.fillRect(29, y, 4, 104); for (let k = 0; k < 3; k++) flower(c, 9 + hash(i, k + 60) * 14, y + 16 + k * 34, 5, [C.red, C.yellow, C.cream][k], C.orange);
    } else if (look === 'lake' && (s === 0 || h < .5)) {
      c.fillStyle = '#5DB4CF'; c.fillRect(0, y, 29, 104); c.fillStyle = '#A8DCE8'; for (let k = 0; k < 4; k++) c.fillRect(3 + hash(i, k) * 14, y + 10 + k * 26, 11, 2);
      if (h < .4) { c.beginPath(); c.ellipse(12, y + 60, 8, 6, 0, .4, 6); c.lineTo(12, y + 60); c.fillStyle = '#3F8F4F'; c.fill(); flower(c, 16, y + 54, 5, '#F7A8C4', C.yellow); }
      c.fillStyle = '#E8E4D6'; c.fillRect(28, y, 3, 104); for (let k = 0; k < 5; k++) c.fillRect(26, y + k * 21, 7, 5);
    } else if (look === 'posh' && h < .75) { // glass towers and planters
      c.fillStyle = ['#3F7D99', '#4A6B78', '#2F6F7A'][Math.floor(h * 90) % 3]; c.fillRect(0, y + 2, 27, 100); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.2; c.beginPath(); for (let k = 1; k < 8; k++) { c.moveTo(0, y + 2 + k * 12.5); c.lineTo(27, y + 2 + k * 12.5); } c.moveTo(14, y + 2); c.lineTo(14, y + 102); c.stroke();
      rr(c, 6, y + 38, 14, 24, 2, '#C9D2D0', C.ink, 1); for (const k of [20, 76]) dot(c, 36, y + k, 6, '#3A7F45', '#C9C6BC', 2);
    } else if (look === 'old') { // tight brick houses with tanks and washing on the roofs
      c.fillStyle = ['#A5533A', '#B8754A', '#C49A6C', '#8E4A3A'][Math.floor(h * 90) % 4]; c.fillRect(0, y + 1, 33, 50); c.fillStyle = ['#C9A36B', '#97503B', '#7E8E86'][Math.floor(h * 50) % 3]; c.fillRect(0, y + 53, 33, 50);
      c.strokeStyle = 'rgba(40,20,12,.5)'; c.lineWidth = 1.5; c.strokeRect(-2, y + 4, 32, 44); c.strokeRect(-2, y + 56, 32, 44); dot(c, 13, y + 18, 6, '#22282B', '#555', 1.5);
      c.beginPath(); c.moveTo(2, y + 72); c.lineTo(30, y + 80); c.strokeStyle = C.cream; c.lineWidth = 1; c.stroke(); [C.pink, C.sky, C.yellow].forEach((q, k) => { c.fillStyle = q; c.fillRect(5 + k * 8, y + 73 + k * 2.3, 6, 10); });
    } else shop(c, y, i, s);
  }
  function shop(c, y, i, s) {
    const h = hash(i, 11 + s), a = TONES[Math.floor(h * 97) % 4], b = h * 31 % 1 < .5 ? C.cream : C.yellow;
    c.fillStyle = ['#8C9AA0', '#A35A3C', '#7F8F7C'][Math.floor(h * 50) % 3]; c.fillRect(0, y, 14, 100);
    c.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k < 10; k++) c.fillRect(0, y + k * 10, 14, 2);
    c.fillStyle = 'rgba(20,30,34,.3)'; c.fillRect(14, y + 4, 19, 92);
    for (let k = 0; k < 8; k++) { c.fillStyle = k & 1 ? b : a; c.beginPath(); c.moveTo(12, y + 2 + k * 12); c.lineTo(26, y + 2 + k * 12); c.arc(26, y + 8 + k * 12, 6, -Math.PI / 2, Math.PI / 2); c.lineTo(12, y + 14 + k * 12); c.fill(); }
    const q = h * 13 % 1;
    if (q < .3) { for (let k = 0; k < 3; k++) { rr(c, 32, y + 20 + k * 15, 11, 12, 2, '#A4713F', '#5D3E20', 1); for (let m = 0; m < 4; m++) dot(c, 35 + m % 2 * 5, y + 23 + k * 15 + (m >> 1) * 5, 2.2, [C.orange, '#6BA539', C.red][k]); } }
    else if (q < .5) { dot(c, 38, y + 52, 3, C.ink); for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(38, y + 52); c.arc(38, y + 52, 17, k * .785, k * .785 + .785); c.fillStyle = k & 1 ? C.cream : a; c.fill(); } }
  }
  function canopy(c, x, y, i) { // roadside trees, drawn over traffic edges
    c.fillStyle = 'rgba(15,25,30,.25)'; c.beginPath(); c.arc(x + 4, y + 5, 25, 0, 7); c.fill();
    for (let k = 0; k < 7; k++) { const a = k * .9 + i; dot(c, x + Math.cos(a) * 13, y + Math.sin(a) * 13, 12, k & 1 ? '#2E6B3C' : '#3A7F45'); }
    if (hash(i, 40) < .4) for (let k = 0; k < 9; k++) dot(c, x + Math.cos(k * 2.4) * k * 2.3, y + Math.sin(k * 2.4) * k * 2.3, 2.4, C.red);
  }
  function bay(c, y, label, time, side) { // painted stopping place with its signboard
    c.save(); c.globalAlpha = .28 + .1 * Math.sin(time * 5); c.fillStyle = C.yellow; c.fillRect(55, y - 48, 57, 96); c.restore();
    c.strokeStyle = C.yellow; c.lineWidth = 3; c.setLineDash([11, 6]); c.strokeRect(56, y - 47, 55, 94); c.setLineDash([]);
    if (label) { c.font = '700 17px "Noto Sans Bengali","Nirmala UI",sans-serif'; const w = c.measureText(label).width + 20; rr(c, 4, y - 84, w, 29, 3, C.green, C.cream, 2); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, 14, y - 68.5); }
  }
  function wheel(c, x, y, r, whole) {
    c.globalAlpha = whole ? 1 : .35; dot(c, x, y, r, null, whole ? C.cream : '#90A3A5', 2.6); c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * .785; c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
    if (!whole) { c.globalAlpha = 1; c.strokeStyle = C.pink; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - r, y + r); c.lineTo(x + r, y - r); c.stroke(); } c.globalAlpha = 1;
  }

  /* The painted tin plate from the back of a rickshaw: river at sunset, two peacocks, roses. */
  function peacock(c, x, y, s, f) {
    c.save(); c.translate(x, y); c.scale(s * f, s); c.lineJoin = c.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const a = 2.05 + k * .135, r = 62 + (k % 2) * 15, ex = Math.cos(a) * r, ey = Math.sin(a) * r + 6;
      c.strokeStyle = k & 1 ? '#0E8A6D' : '#0A6E63'; c.lineWidth = 9; c.beginPath(); c.moveTo(-8, 4); c.quadraticCurveTo(ex * .35, ey * .75, ex, ey); c.stroke();
      dot(c, ex, ey, 9.5, C.yellow, C.ink, 1.6); dot(c, ex, ey, 5.6, C.sky); dot(c, ex, ey, 2.6, '#1B2E7A'); }
    c.beginPath(); c.moveTo(-20, 6); c.quadraticCurveTo(-4, 26, 16, 8); c.quadraticCurveTo(25, -8, 16, -30); c.quadraticCurveTo(14, -48, 26, -48); c.quadraticCurveTo(14, -62, 6, -46); c.quadraticCurveTo(2, -26, -4, -14); c.quadraticCurveTo(-14, -6, -20, 6);
    c.fillStyle = '#1D55B5'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(24, -52); c.lineTo(35, -47); c.lineTo(24, -45); c.fillStyle = C.yellow; c.fill(); dot(c, 17, -50, 2.4, '#fff'); dot(c, 17.6, -50, 1.2, C.ink);
    c.lineWidth = 1.6; for (const k of [-6, 0, 6]) { c.beginPath(); c.moveTo(14, -56); c.lineTo(12 + k, -69); c.stroke(); dot(c, 12 + k, -70, 2.2, C.yellow); }
    c.strokeStyle = C.yellow; c.lineWidth = 2; c.beginPath(); c.arc(0, -2, 9, .2, 2.4); c.moveTo(12, -4); c.arc(2, -4, 10, 0, 1.6); c.stroke();
    c.strokeStyle = C.orange; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 17); c.lineTo(0, 32); c.moveTo(9, 13); c.lineTo(9, 30); c.stroke(); c.restore();
  }
  function rose(c, x, y, r) {
    for (const a of [.4, 2.5, 4.2]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(r * .7, 0); c.quadraticCurveTo(r * 1.3, -r * .5, r * 1.75, 0); c.quadraticCurveTo(r * 1.3, r * .5, r * .7, 0); c.fillStyle = C.green; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.2; c.stroke(); c.restore(); }
    dot(c, x, y, r, C.pink, C.ink, 1.6); c.strokeStyle = '#FFB3C9'; c.lineWidth = r * .13; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x, y, r * (.82 - k * .21), k * 1.5, k * 1.5 + 3.4); c.stroke(); }
  }
  function plate(c, H, time) {
    c.fillStyle = C.ink; c.fillRect(0, 0, 360, H);
    const T = 158, B = H - 182, h = B - T, mid = T + h * .55; // the picture sits between title and buttons
    c.save(); c.beginPath(); c.roundRect(20, T, 320, h, 8); c.clip();
    [['#F6C642', 0], ['#F39A2B', .2], ['#EC6A35', .34], ['#DB3C57', .46]].forEach(([k, f]) => { c.fillStyle = k; c.fillRect(20, T + h * f, 320, h); });
    dot(c, 180, mid - 8, h * .17, '#FFF0B8'); dot(c, 180, mid - 8, h * .13, '#F8432E');
    c.fillStyle = '#0B5C56'; c.beginPath(); c.moveTo(20, mid); for (let i = 0; i <= 16; i++) c.lineTo(20 + i * 20, mid - 9 - hash(i, 3) * 15); c.lineTo(340, mid); c.fill();
    c.fillStyle = '#1F86B5'; c.fillRect(20, mid, 320, h); c.lineCap = 'round';
    for (let i = 0; i < 16; i++) { c.strokeStyle = i % 3 ? '#7FD0DF' : '#FFD36B'; c.lineWidth = 2.5; const x = 90 + hash(i, 8) * 180 + Math.sin(time + i) * 5, y = mid + 9 + i * h * .02, w = 9 + hash(i, 9) * 20; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 3, x + w, y); c.stroke(); }
    c.save(); c.translate(180 + Math.sin(time * .5) * 14, mid + h * .13); c.fillStyle = C.ink; c.beginPath(); c.moveTo(-42, -9); c.quadraticCurveTo(0, 17, 42, -11); c.quadraticCurveTo(0, 3, -42, -9); c.fill(); c.beginPath(); c.moveTo(-2, -2); c.lineTo(-2, -62); c.lineTo(28, -14); c.closePath(); c.fillStyle = C.yellow; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke(); c.restore();
    c.fillStyle = '#12805A'; c.beginPath(); c.moveTo(20, B); c.lineTo(20, B - h * .2); c.quadraticCurveTo(100, B - h * .17, 180, B - 12); c.quadraticCurveTo(260, B - h * .17, 340, B - h * .2); c.lineTo(340, B); c.fill();
    const s = clampN(h / 330, .7, 1.15); peacock(c, 100, B - h * .29, s, 1); peacock(c, 260, B - h * .29, s, -1);
    rose(c, 180, B - 25, 19); rose(c, 140, B - 16, 13); rose(c, 220, B - 16, 13); c.restore();
    c.strokeStyle = C.yellow; c.lineWidth = 4; c.beginPath(); c.roundRect(20, T, 320, h, 8); c.stroke();
    const n = Math.round(h / 21); // petal border
    for (let i = 0; i < n; i++) for (const x of [9, 351]) flower(c, x, T + (i + .5) * h / n, 7.5, i & 1 ? C.pink : C.cream, i & 1 ? C.yellow : C.red);
  }
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  window.Art = { C, bn, rr, dot, hash, GROUND, flower, riksha, person, vehicle, goat, hole, dig, street, canopy, bay, wheel, plate };
})();
