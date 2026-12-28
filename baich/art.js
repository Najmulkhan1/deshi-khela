/* Everything is drawn in code, in world units (400 wide). */
const Art = (() => {
  const C = { ink: '#14292D', cream: '#FFF8E8', water: '#86B8A4', deep: '#6BA08F', foam: '#E4F1E6', grass: '#9DBB4B', dark: '#5E8433', mud: '#C9AD7C', red: '#B8262E', gold: '#F0B429' };
  // [hull, stripe, shirt]
  const TEAMS = [['#B8262E', '#FFF8E8', '#F0B429'], ['#28528F', '#F0B429', '#E9EEF2'], ['#6B3F86', '#F3C9D8', '#EE8A3C'], ['#23252B', '#7FCB9B', '#4FA36F']];
  const SKIN = ['#7A4A2B', '#8D5A36', '#6A3E24'];
  const hash = (n) => { n = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32; };
  const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

  /* The nearest curve of the hull at height y; bow is at -84. */
  const wide = (y) => 13 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / 84, 2.6)), 0.8);
  function hullPath(c, k) {
    c.beginPath();
    for (let y = -84; y <= 84; y += 4) c.lineTo(wide(y) * k, y);
    for (let y = 84; y >= -84; y -= 4) c.lineTo(-wide(y) * k, y);
    c.closePath();
  }
  /* phase: 0..1 through the beat; blades bite at 0. lean: which side pulls harder. */
  function boat(c, x, y, team, phase, angle, lean = 0, glow = 0) {
    const [hull, stripe, shirt] = TEAMS[team];
    c.save(); c.translate(x, y); c.rotate(angle);
    c.save(); c.translate(4, 6); hullPath(c, 1.1); c.fillStyle = 'rgba(20,60,60,.28)'; c.fill(); c.restore();
    if (glow) { hullPath(c, 1.55); c.fillStyle = `rgba(240,180,41,${0.55 * glow})`; c.fill(); }
    const pull = Math.cos(phase * Math.PI * 2), wet = phase < 0.42;
    c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const py = -48 + i * 14 + (i > 3 ? 8 : 0);
      for (const q of [-1, 1]) {
        const w = wide(py), tx = q * (w + 15 + (q === -lean ? 3 : 0)), ty = py - pull * 9;
        c.strokeStyle = '#5B3A20'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(q * (w - 6), py + 1); c.lineTo(tx, ty); c.stroke();
        c.strokeStyle = wet ? C.foam : stripe; c.lineWidth = 4; c.beginPath(); c.moveTo(tx - q * 3, ty + pull * 1.4); c.lineTo(tx + q * 2, ty - pull); c.stroke();
        if (wet) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.3; c.beginPath(); c.arc(tx, ty + 7, 3 + phase * 9, 0.4, 2.7); c.stroke(); }
      }
    }
    hullPath(c, 1); c.fillStyle = hull; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.6; c.stroke();
    c.save(); hullPath(c, 1); c.clip(); c.fillStyle = stripe;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const yy = s * (60 + k * 8); c.beginPath(); c.moveTo(-14, yy + s * 5); c.lineTo(0, yy); c.lineTo(14, yy + s * 5); c.lineTo(14, yy + s * 8.5); c.lineTo(0, yy + s * 3.5); c.lineTo(-14, yy + s * 8.5); c.fill(); }
    c.restore();
    hullPath(c, 0.7); c.save(); c.clip(); c.fillStyle = '#D8B27A'; c.fillRect(-14, -56, 28, 112); c.restore();
    for (let i = 0; i < 7; i++) {
      const py = -48 + i * 14 + (i > 3 ? 8 : 0) - pull * 2.4;
      for (const q of [-1, 1]) {
        const px = q * wide(py) * 0.5;
        c.fillStyle = shirt; c.beginPath(); c.ellipse(px, py, 5, 3.6, 0, 0, 7); c.fill();
        dot(c, px, py - 1.6, 2.7, '#1D1713');
      }
    }
    // drummer in the middle, steersman at the stern
    const hit = Math.max(0, 1 - phase * 5);
    dot(c, 0, 4, 5.6 + hit * 2, C.cream); c.strokeStyle = C.red; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 4, 5.6 + hit * 2, 0, 7); c.stroke();
    c.fillStyle = C.cream; c.beginPath(); c.ellipse(0, 12, 5.5, 3.4, 0, 0, 7); c.fill(); dot(c, 0, 11, 2.8, C.red);
    c.fillStyle = C.cream; c.beginPath(); c.ellipse(0, 60, 5, 3.4, 0, 0, 7); c.fill(); dot(c, 0, 59, 2.7, '#1D1713');
    c.strokeStyle = '#5B3A20'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(3, 62); c.lineTo(8 - lean * 5, 92); c.stroke();
    c.restore();
  }

  function sprite(w, h, draw) { const k = document.createElement('canvas'); k.width = w * 3; k.height = h * 3; const c = k.getContext('2d'); c.scale(3, 3); c.translate(w / 2, h / 2); draw(c); return { k, w, h }; }
  const stamp = (c, s, x, y) => c.drawImage(s.k, x - s.w / 2, y - s.h / 2, s.w, s.h);
  const palm = sprite(76, 76, (c) => {
    for (const [ox, oy, col] of [[4, 5, 'rgba(30,60,30,.3)'], [0, 0, '#3F6B2C']]) for (let i = 0; i < 9; i++) {
      c.save(); c.translate(ox, oy); c.rotate(i * 0.7 + 0.2); c.fillStyle = i % 2 && !ox ? '#527F34' : col;
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(16, -9, 32, 2); c.quadraticCurveTo(16, 1, 0, 0); c.fill(); c.restore();
    }
    dot(c, 2, 2, 3, '#8A6A2F'); dot(c, -2, 1, 3, '#A57F38');
  });
  const mango = sprite(64, 64, (c) => {
    dot(c, 4, 6, 24, 'rgba(30,60,30,.3)');
    for (let i = 0; i < 8; i++) dot(c, Math.cos(i * 0.785) * 14, Math.sin(i * 0.785) * 14, 11, '#3F6B2C');
    for (let i = 0; i < 7; i++) dot(c, Math.cos(i * 0.9 + 4) * 9 - 3, Math.sin(i * 0.9 + 4) * 9 - 4, 6.5, '#5E8A3A');
  });
  const hut = sprite(74, 60, (c) => {
    c.fillStyle = 'rgba(30,60,30,.3)'; c.fillRect(-26, -16, 58, 42);
    c.fillStyle = '#9FA9A6'; c.fillRect(-30, -22, 58, 22); c.fillStyle = '#7F8B89'; c.fillRect(-30, 0, 58, 20);
    c.strokeStyle = 'rgba(20,41,45,.22)'; c.lineWidth = 1; for (let x = -26; x < 28; x += 5) { c.beginPath(); c.moveTo(x, -22); c.lineTo(x, 20); c.stroke(); }
    c.fillStyle = '#A9593A'; c.fillRect(8, -18, 10, 15); c.fillRect(-20, 5, 8, 12);
  });
  const weed = [0, 1, 2].map((v) => sprite(90, 90, (c) => {
    const R = [34, 27, 23][v];
    for (let i = 0; i < 26; i++) {
      const a = hash(i * 7 + v * 99) * 6.28, d = Math.sqrt(hash(i * 13 + v * 31)) * (R - 5), x = Math.cos(a) * d, y = Math.sin(a) * d;
      dot(c, x + 1.5, y + 2, 6.5, 'rgba(20,60,50,.3)'); dot(c, x, y, 6.5, i % 3 ? '#4C8A3B' : '#6BA64A');
      c.strokeStyle = 'rgba(220,240,180,.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); c.stroke();
    }
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + v, x = Math.cos(a) * R * 0.5, y = Math.sin(a) * R * 0.5; for (let k = 0; k < 5; k++) dot(c, x + Math.cos(k * 1.26) * 2.6, y + Math.sin(k * 1.26) * 2.6, 2, '#C3A3DC'); dot(c, x, y, 1.4, C.gold); }
  }));
  const shoal = sprite(100, 150, (c) => {
    const p = (k) => { c.beginPath(); c.ellipse(0, 0, 30 * k, 56 * k, 0, 0, 7); };
    p(1.16); c.fillStyle = 'rgba(228,241,230,.6)'; c.fill(); p(1); c.fillStyle = '#D9BF8B'; c.fill(); p(0.78); c.fillStyle = '#EBD7A8'; c.fill();
    c.strokeStyle = '#6E8E3B'; c.lineWidth = 1.6; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = (hash(i + 5) - 0.5) * 28, y = (hash(i + 50) - 0.5) * 66; for (const k of [-3, 0, 3]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + k, y - 7); c.stroke(); } }
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(4, 14, 3, 5, 0.4, 0, 7); c.fill(); dot(c, 6, 9, 1.8, '#fff');
  });
  const trawler = sprite(80, 160, (c) => {
    const p = () => { c.beginPath(); c.moveTo(-20, -58); c.lineTo(20, -58); c.quadraticCurveTo(28, 10, 0, 66); c.quadraticCurveTo(-28, 10, -20, -58); };
    c.save(); c.translate(5, 6); p(); c.fillStyle = 'rgba(20,60,60,.3)'; c.fill(); c.restore();
    p(); c.fillStyle = '#4A3325'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke();
    c.save(); c.scale(0.8, 0.86); p(); c.fillStyle = '#A9764A'; c.fill(); c.restore();
    c.fillStyle = '#D9C59A'; for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(-7 + (i % 2) * 14, -4 + Math.floor(i / 2) * 11, 7.5, 5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(74,51,37,.5)'; c.lineWidth = 1; c.stroke(); }
    c.fillStyle = '#2F7A6B'; c.fillRect(-15, -52, 30, 34); c.fillStyle = '#E8E1CC'; c.fillRect(-11, -48, 22, 26); dot(c, 8, -30, 4, C.ink);
  });

  /* One screenful of river. cam: distance shown at screen height base. */
  function river(c, H, g, L, cam, base, t) {
    const Y = (s) => base - (s - cam), bottom = cam - (H - base), top = cam + base, len = g.level.len, half = L.HALF;
    c.fillStyle = C.grass; c.fillRect(0, 0, 400, H);
    const edge = (extra, sgn) => { for (let i = 0; i <= 26; i++) { const s = bottom - 20 + (H + 40) * i / 26; c.lineTo(L.mid(g, s) + sgn * (half + extra + Math.sin(s / 37) * 3), Y(s)); } };
    const edgeBack = (extra, sgn) => { for (let i = 26; i >= 0; i--) { const s = bottom - 20 + (H + 40) * i / 26; c.lineTo(L.mid(g, s) + sgn * (half + extra + Math.sin(s / 37) * 3), Y(s)); } };
    c.fillStyle = C.mud; c.beginPath(); edge(13, -1); edgeBack(13, 1); c.fill();
    c.fillStyle = C.foam; c.beginPath(); edge(3, -1); edgeBack(3, 1); c.fill();
    c.fillStyle = C.water; c.beginPath(); edge(0, -1); edgeBack(0, 1); c.fill();
    c.lineCap = 'round';
    for (let k = Math.floor(bottom / 26); k * 26 < top + 20; k++) {
      const s = k * 26 + Math.sin(t * 0.7 + k) * 4, x = L.mid(g, s) + (hash(k) - 0.5) * 260, w = 9 + hash(k + 900) * 16, y = Y(s);
      c.strokeStyle = hash(k + 77) < 0.5 ? C.deep : 'rgba(228,241,230,.55)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w / 2, y - 5, x, y); c.quadraticCurveTo(x + w / 2, y + 5, x + w, y); c.stroke();
    }
    for (const q of g.strips) if (q.s < top && q.s + q.len > bottom) {
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3;
      for (let i = 0; i < 21; i++) {
        const s = q.s + ((i * 20 + t * 130) % q.len), f = Math.min(1, (s - q.s) / 50, (q.s + q.len - s) / 50), x = L.mid(g, s) + q.off + ((i % 3) - 1) * 21;
        c.globalAlpha = Math.max(0, f); c.beginPath(); c.moveTo(x - 7, Y(s) + 7); c.lineTo(x, Y(s)); c.lineTo(x + 7, Y(s) + 7); c.stroke();
      }
      c.globalAlpha = 1;
    }
    rope(c, g, L, 82, Y, H, false); rope(c, g, L, len, Y, H, true);
    for (const o of g.obs) if (o.s > bottom - 100 && o.s < top + 100) thing(c, o, Y(o.s), t);
  }
  function rope(c, g, L, s, Y, H, end) {
    const y = Y(s); if (y < -40 || y > H + 40) return;
    const m = L.mid(g, s), a = m - L.HALF - 8, b = m + L.HALF + 8;
    if (end) for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? C.red : C.cream; c.fillRect(a + i * (b - a) / 20, y + j * 9, (b - a) / 20 + 0.5, 9); }
    else { c.strokeStyle = C.cream; c.lineWidth = 3; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); c.setLineDash([]); }
    for (const x of [a, b]) { dot(c, x, y + 4, 6, '#5B3A20'); c.fillStyle = C.red; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x === a ? 1 : -1) * 24, y - 9); c.lineTo(x, y - 18); c.fill(); }
  }
  let lastTrawl = -1;
  function thing(c, o, y, t) {
    if (o.kind === 'pana') stamp(c, weed[o.r === 34 ? 0 : o.r === 27 ? 1 : 2], o.x + Math.sin(t + o.id) * 1.5, y);
    else if (o.kind === 'char') { if (o.r === 29) stamp(c, shoal, o.x, y); }
    else if (o.kind === 'trawler') {
      // three bodies, one boat: draw it at the middle one
      if (lastTrawl === o.id) { lastTrawl = -2 - o.id; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.5; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(o.x, y + 72); c.quadraticCurveTo(o.x + q * 30, y + 40, o.x + q * 40, y - 30); c.stroke(); } stamp(c, trawler, o.x, y); }
      else if (lastTrawl === -2 - o.id) lastTrawl = -1; else lastTrawl = o.id;
    } else if (o.kind === 'bera') {
      c.strokeStyle = '#8A6A2F'; c.lineWidth = 2; c.beginPath(); c.moveTo(o.x - 11, y - o.push * 2.5); c.lineTo(o.x + 11, y + o.push * 2.5); c.stroke();
      dot(c, o.x + 2, y + 3, 7, 'rgba(20,60,60,.3)'); dot(c, o.x, y, 6.5, '#C79A45'); dot(c, o.x, y, 3.4, '#6B4A1E');
    } else if (o.kind === 'ghurni') {
      const q = c.createRadialGradient(o.x, y, 4, o.x, y, o.r); q.addColorStop(0, '#1F4E50'); q.addColorStop(0.45, 'rgba(60,120,112,.75)'); q.addColorStop(1, 'rgba(107,160,143,0)');
      dot(c, o.x, y, o.r, q); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i <= 18; i++) { const a = k * 2.09 + i * 0.2 + t * 3, r = 8 + i * 3.1; c.lineTo(o.x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); }
    }
  }
  /* Drawn over the boats' level so that crowns overhang the water. */
  function banks(c, H, g, L, cam, base, t, beat) {
    const Y = (s) => base - (s - cam), bottom = cam - (H - base), top = cam + base;
    for (let k = Math.floor(bottom / 46) - 1; k * 46 < top + 60; k++) for (const q of [-1, 1]) {
      const s = k * 46 + (q > 0 ? 20 : 0), n = k * 2 + (q > 0 ? 1 : 0), e = L.mid(g, s) + q * (L.HALF + 14), y = Y(s), room = q > 0 ? 400 - e : e, h = hash(n);
      const party = Math.abs(s - 60) < 330 || Math.abs(s - g.level.len) < 420;
      c.strokeStyle = C.dark; c.lineWidth = 1.6; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const x = e + q * (6 + hash(n * 9 + i) * Math.max(8, room)), yy = y + hash(n * 5 + i) * 40; for (const d of [-3, 0, 3]) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + d, yy - 6); c.stroke(); } }
      if (party || h < 0.3) for (let i = 0; i < 4; i++) {
        const jump = Math.max(0, 1 - beat * 3) * 3 * (hash(n + i * 3) < 0.6 ? 1 : 0), x = e + q * (2 + hash(n * 3 + i) * 12), yy = y + i * 11 - jump;
        c.fillStyle = 'rgba(30,60,30,.3)'; c.beginPath(); c.ellipse(x + 2, yy + 4 + jump, 5, 3, 0, 0, 7); c.fill();
        c.fillStyle = [C.red, '#28528F', C.cream, C.gold, '#C9557F', '#2F7A6B'][Math.floor(hash(n * 7 + i) * 6)]; c.beginPath(); c.ellipse(x, yy, 5, 3.6, 0, 0, 7); c.fill(); dot(c, x, yy - 1.5, 2.8, '#1D1713');
      } else if (h < 0.52) stamp(c, palm, e + q * 24, y);
      else if (h < 0.72) stamp(c, mango, e + q * 28, y);
      else if (h < 0.78 && !party) stamp(c, hut, e + q * 36, y);
    }
  }
  return { C, TEAMS, boat, river, banks, dot };
})();
