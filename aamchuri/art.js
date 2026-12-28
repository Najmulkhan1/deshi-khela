/* Drawing. The orchard is painted once in daylight, then again tinted for night;
   the torch beams cut the daylight version back in. */
(function () {
  'use strict';
  const A = Aam, TAU = Math.PI * 2;
  const NIGHT = '#6A8DBA';
  const el = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, rx, ry, a || 0, 0, TAU); c.fill(); };
  const dot = (c, x, y, r) => el(c, x, y, r, r);

  function leaf(c, x, y, a, l, w) {
    const dx = Math.cos(a), dy = Math.sin(a);
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + dx * l * .5 - dy * w, y + dy * l * .5 + dx * w, x + dx * l, y + dy * l);
    c.quadraticCurveTo(x + dx * l * .5 + dy * w, y + dy * l * .5 - dx * w, x, y); c.fill();
  }

  function ground(c, G, v) {
    const r = A.rng(G.n + 400);
    c.fillStyle = '#8FA35A'; c.fillRect(-20, -v.oy - 5, A.W + 40, v.h + 10);
    // Worn earth along the lanes the gardener walks.
    c.fillStyle = 'rgba(196,164,106,.34)';
    for (let i = 0; i < 260; i++) {
      const lane = r() < .5, x = lane ? [18, 126, 234, 342][Math.floor(r() * 4)] + (r() - .5) * 26 : r() * A.W;
      const y = lane ? r() * A.FENCE : [30, 130, 230, 330, 430, 530][Math.floor(r() * 6)] + (r() - .5) * 26;
      el(c, x, y, 9 + r() * 15, 5 + r() * 8, lane ? Math.PI / 2 : 0);
    }
    c.lineWidth = 1.2; c.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const x = r() * A.W, y = -v.oy + r() * (A.FENCE + v.oy); c.strokeStyle = r() < .5 ? '#6F8A42' : '#B3BF74';
      c.beginPath(); c.moveTo(x - 2, y - 4); c.lineTo(x, y); c.lineTo(x + 2.5, y - 5); c.stroke();
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? '#B98A4A' : '#8D6B3A'; leaf(c, r() * A.W, r() * A.FENCE, r() * TAU, 8, 2); }

    // Road, wheel ruts and the field beyond.
    c.fillStyle = '#C9A877'; c.fillRect(-20, A.FENCE + 4, A.W + 40, 74);
    c.strokeStyle = '#A98757'; c.lineWidth = 5;
    for (const y of [600, 632]) { c.beginPath(); c.moveTo(-10, y); for (let x = 0; x <= 380; x += 30) c.lineTo(x, y + Math.sin(x * .05 + y) * 2); c.stroke(); }
    c.fillStyle = '#7C9A45'; c.fillRect(-20, 656, A.W + 40, v.h);
    c.strokeStyle = '#A9BF5C'; c.lineWidth = 1.6;
    for (let y = 668; y < v.h; y += 13) for (let x = 4 + (y % 2) * 6; x < A.W; x += 13) { c.beginPath(); c.moveTo(x - 3, y - 7); c.lineTo(x, y); c.lineTo(x + 3, y - 7); c.moveTo(x, y); c.lineTo(x, y - 9); c.stroke(); }

    // The gardener's tin-roofed room, above the orchard.
    if (v.oy > 30) {
      c.fillStyle = '#5E7440'; c.fillRect(-20, -v.oy - 5, A.W + 40, v.oy - 4);
      c.fillStyle = '#A9B2AE'; c.fillRect(214, -v.oy - 5, 118, v.oy - 16);
      c.strokeStyle = '#828D8B'; c.lineWidth = 2; for (let x = 220; x < 332; x += 8) { c.beginPath(); c.moveTo(x, -v.oy); c.lineTo(x, -23); c.stroke(); }
      c.fillStyle = '#7A5738'; c.fillRect(210, -24, 126, 5);
    }
    fence(c, 4, 6, A.W - 4, 6); fence(c, 4, 6, 4, A.FENCE); fence(c, A.W - 4, 6, A.W - 4, A.FENCE);
    fence(c, 4, A.FENCE, A.GAP.x - A.GAP.half - 3, A.FENCE); fence(c, A.GAP.x + A.GAP.half + 3, A.FENCE, A.W - 4, A.FENCE);

    for (const p of G.ponds) {
      c.fillStyle = '#9A7D4C'; el(c, p.x, p.y, p.r + 4, p.r + 3);
      c.fillStyle = '#4F8E94'; el(c, p.x, p.y, p.r - 1, p.r - 3);
      c.fillStyle = '#7DB4B0'; el(c, p.x - 6, p.y - 9, 15, 5, -.2);
      c.fillStyle = '#5B8A3C'; for (const [x, y, s] of [[12, 8, 7], [2, 15, 5], [17, -4, 5]]) { c.beginPath(); c.moveTo(p.x + x, p.y + y); c.arc(p.x + x, p.y + y, s, .5, TAU); c.fill(); }
      c.fillStyle = '#F3C9D3'; dot(c, p.x + 3, p.y + 14, 2.4);
    }
    for (const h of G.hay) {
      c.fillStyle = 'rgba(50,42,20,.35)'; el(c, h.x + 4, h.y + 5, h.r + 2, h.r);
      c.fillStyle = '#D2A951'; dot(c, h.x, h.y, h.r);
      for (let i = 0; i < 70; i++) { const a = r() * TAU, d = r() * h.r * .85; c.strokeStyle = r() < .5 ? '#F0CF7C' : '#A97F35'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d); c.lineTo(h.x + Math.cos(a) * (d + 7), h.y + Math.sin(a) * (d + 7)); c.stroke(); }
      c.fillStyle = '#7A5738'; dot(c, h.x, h.y, 3);
    }
    for (const t of G.trees) {
      c.fillStyle = 'rgba(30,44,24,.30)'; el(c, t.x + 3, t.y + 5, t.canopy, t.canopy - 2);
      c.fillStyle = '#5B4129'; for (let i = 0; i < 5; i++) leaf(c, t.x, t.y, i * 1.26 + t.seed, 17, 5);
      c.fillStyle = '#7A5A39'; dot(c, t.x, t.y, t.r);
      c.fillStyle = '#5B4129'; dot(c, t.x, t.y, 4);
    }
  }
  function fence(c, x0, y0, x1, y1) {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 11), hor = y0 === y1;
    c.strokeStyle = '#8B6236'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      c.fillStyle = i % 4 ? '#C99A5B' : '#A67640';
      if (hor) c.fillRect(x - 2, y - 7, 4, 13); else c.fillRect(x - 3, y - 4, 6, 8);
    }
  }

  const crown = (c, t) => { // a mango tree from above: long leaves in whorls
    const r = A.rng(t.seed), tones = ['#2F5A2C', '#3E7336', '#528A3E', '#70A34B'];
    c.fillStyle = tones[0]; for (let i = 0; i < 9; i++) dot(c, Math.cos(i * .7) * 21, Math.sin(i * .7) * 21, 15);
    dot(c, 0, 0, 24);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 17 - k * 3; i++) {
      const a = r() * TAU, d = (34 - k * 7) * Math.sqrt(r()), x = Math.cos(a) * d - k, y = Math.sin(a) * d - k;
      c.fillStyle = tones[Math.min(3, k + (r() < .3 ? 1 : 0))]; const o = r() * TAU;
      for (let l = 0; l < 6; l++) leaf(c, x, y, o + l * 1.05, 11, 2.6);
    }
  };
  const thicket = (c, b) => {
    const r = A.rng(b.seed + 3), tones = ['#4C6B2B', '#658538', '#86A248'];
    c.fillStyle = 'rgba(30,44,24,.4)'; el(c, 3, 4, b.r + 3, b.r + 1);
    c.fillStyle = tones[0]; for (let i = 0; i < 8; i++) dot(c, Math.cos(i * .785) * 14, Math.sin(i * .785) * 14, 10);
    dot(c, 0, 0, 14);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 34 - k * 9; i++) { const a = r() * TAU, d = (21 - k * 5) * Math.sqrt(r()); c.fillStyle = tones[k]; el(c, Math.cos(a) * d - k, Math.sin(a) * d - k, 3.6, 2.6, r() * 3); }
    c.fillStyle = '#F1E3EE'; for (let i = 0; i < 6; i++) { const a = r() * TAU, d = r() * 17; dot(c, Math.cos(a) * d, Math.sin(a) * d, 1.6); }
  };

  function tint(cv) { const c = cv.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 1; const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const k = o.getContext('2d'); k.drawImage(cv, 0, 0); k.globalCompositeOperation = 'multiply'; k.fillStyle = NIGHT; k.fillRect(0, 0, o.width, o.height); c.drawImage(o, 0, 0); c.restore(); return cv; }
  function canvas(w, h) { const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); return cv; }
  function sprite(k, r, fn, arg) { const cv = canvas(r * 2 * k, r * 2 * k), c = cv.getContext('2d'); c.scale(k, k); c.translate(r, r); fn(c, arg); return { cv: tint(cv), r }; }

  function build(G, v) { // v: {k: pixels per unit, w, h: view size in units, oy: world offset}
    const mk = () => { const cv = canvas(v.w * v.k, v.h * v.k), c = cv.getContext('2d'); c.setTransform(v.k, 0, 0, v.k, 0, v.oy * v.k); ground(c, G, v); return cv; };
    return { day: mk(), night: tint(mk()), beam: canvas(v.w * v.k, v.h * v.k), crowns: G.trees.map(t => sprite(v.k, 50, crown, t)), bushes: G.bushes.map(b => sprite(v.k, 30, thicket, b)) };
  }

  function beamPath(c, G, g) {
    const n = 44; c.beginPath(); c.moveTo(g.x, g.y);
    for (let i = 0; i <= n; i++) {
      const a = g.a - g.half + 2 * g.half * i / n, dx = Math.cos(a), dy = Math.sin(a); let d = g.range;
      for (const l of [G.trees, G.hay]) for (const o of l) {
        const px = o.x - g.x, py = o.y - g.y, along = px * dx + py * dy, off = Math.abs(px * dy - py * dx), R = o.r - 1;
        if (along > 0 && off < R) d = Math.min(d, Math.max(0, along - Math.sqrt(R * R - off * off) + 3));
      }
      if (dy > 0) d = Math.min(d, (A.FENCE - g.y) / dy); else if (dy < 0) d = Math.min(d, (8 - g.y) / dy);
      c.lineTo(g.x + dx * d, g.y + dy * d);
    }
    c.closePath();
  }

  function mango(c, x, y, s, a) {
    c.save(); c.translate(x, y); c.rotate(a || 0); c.scale(s, s);
    c.fillStyle = '#F2A12E'; c.beginPath(); c.moveTo(-1, -5); c.bezierCurveTo(5, -6, 7, 1, 4, 5); c.bezierCurveTo(1, 8, -5, 6, -5, 1); c.bezierCurveTo(-5, -2, -4, -5, -1, -5); c.fill();
    c.fillStyle = '#DD5A32'; c.beginPath(); c.moveTo(-1, -5); c.bezierCurveTo(5, -6, 7, 1, 4, 5); c.bezierCurveTo(4.5, 0, 3, -4, -1, -5); c.fill();
    c.fillStyle = '#FFD982'; el(c, -2, 1, 1.1, 2, .2);
    c.restore();
  }

  function body(c, o, look, t) { // seen from above, facing +x
    c.save(); c.translate(o.x, o.y);
    c.fillStyle = 'rgba(8,16,30,.45)'; el(c, 2, 3, 11, 9);
    c.rotate(o.a); c.scale(look.s, look.s);
    const w = Math.sin(o.step * .22) * 4.5;
    c.fillStyle = look.skin; el(c, w, -4, 4, 2.4); el(c, -w, 4, 4, 2.4);
    c.fillStyle = look.cloth; el(c, -1, 0, 6.5, 8.5);
    if (look.check) { c.strokeStyle = look.check; c.lineWidth = 1; for (const y of [-5, -1.5, 2, 5.5]) { c.beginPath(); c.moveTo(-6, y); c.lineTo(4, y); c.stroke(); } }
    c.strokeStyle = look.skin; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(1, -8); c.lineTo(look.arm ? 9 : 5 + w * .6, look.arm ? -5 : -9); c.moveTo(1, 8); c.lineTo(look.arm ? 8 : 5 - w * .6, 9); c.stroke();
    c.fillStyle = look.top; el(c, 0, 0, 5, 8.6);
    c.fillStyle = look.scarf; c.fillRect(-4.5, 2.5, 8, 3.6); leaf(c, -3, 4, 2.6 + w * .05, 12, 3);
    look.extra && look.extra(c, t);
    c.fillStyle = look.skin; dot(c, 1.6, 0, 5.4); c.fillStyle = look.hair; el(c, -.4, 0, 5.4, 5.6);
    c.fillStyle = look.skin; el(c, 5.2, 0, 2.2, 3.6); if (look.bald) el(c, -.5, 0, 3, 3);
    if (look.beard) { c.fillStyle = look.hair; el(c, 7, 0, 1.4, 2.6); }
    c.restore();
  }
  const boy = { s: 1.38, skin: '#A9714A', cloth: '#2F6FA8', top: '#F0E6CF', scarf: '#D8402F', hair: '#17131A' };
  const mali = { s: 1.42, skin: '#8E5C3B', cloth: '#5F7F9E', check: '#E8E2CF', top: '#EDE8DC', scarf: '#C98B2B', hair: '#E9E6DF', bald: true, beard: true, arm: true,
    extra: c => { c.strokeStyle = '#B98A4A'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, 11); c.lineTo(17, 8); c.stroke(); c.fillStyle = '#3B4148'; c.fillRect(7, -7, 8, 4); c.fillStyle = '#FFF3C4'; c.fillRect(15, -8, 2, 6); } };

  function dog(c, d, t) {
    c.save(); c.translate(d.x, d.y); const up = d.wake > 0;
    c.fillStyle = 'rgba(8,16,30,.4)'; el(c, 2, 3, 12, 9);
    c.fillStyle = '#A9743F'; c.strokeStyle = '#A9743F'; c.lineCap = 'round'; c.lineWidth = 3;
    if (up) {
      c.rotate(-Math.PI / 2 + Math.sin(t * 9) * .12); el(c, -2, 0, 11, 5.5);
      c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-17, Math.sin(t * 20) * 5, -18, Math.sin(t * 20) * 8); c.stroke();
      dot(c, 10, 0, 5.4); c.fillStyle = '#6B4526'; el(c, 8, -5, 3.4, 2); el(c, 8, 5, 3.4, 2); c.fillStyle = '#E3C39A'; el(c, 14.5, 0, 3.6, 2.6); c.fillStyle = '#17131A'; dot(c, 17, 0, 1.4);
    } else { // curled up
      const b = 1 + Math.sin(t * 2) * .03; c.scale(b, b); el(c, 0, 0, 11, 9); c.strokeStyle = '#8A5B2F'; c.lineWidth = 2; c.beginPath(); c.arc(0, 1, 6, 2.6, 5.6); c.stroke();
      c.fillStyle = '#BC8650'; dot(c, 5, 4, 5); c.fillStyle = '#6B4526'; el(c, 7, 0, 3.4, 2, .6); c.fillStyle = '#17131A'; dot(c, 2, 7.5, 1.2);
    }
    c.restore();
    if (!up) { c.fillStyle = '#DCE6F2'; c.font = '700 11px sans-serif'; for (let i = 0; i < 2; i++) { const q = (t * .5 + i * .5) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillText('z', d.x + 10 + q * 7, d.y - 7 - q * 14); } c.globalAlpha = 1; }
  }

  function draw(c, G, L, v, fx, t, showPlayer) {
    const { k } = v, world = q => q.setTransform(k, 0, 0, k, 0, v.oy * k), raw = q => q.setTransform(1, 0, 0, 1, 0, 0), p = G.p;
    raw(c); c.globalAlpha = 1; c.drawImage(L.night, 0, 0);
    const b = L.beam.getContext('2d'); raw(b); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, L.beam.width, L.beam.height); world(b);
    for (const g of G.guards) {
      const gr = b.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.range); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.7, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,.45)');
      b.fillStyle = gr; beamPath(b, G, g); b.fill();
    }
    raw(b); b.globalCompositeOperation = 'source-in'; b.drawImage(L.day, 0, 0); c.drawImage(L.beam, 0, 0);
    world(c);
    if (v.oy > 30) { c.fillStyle = '#FFD97A'; c.fillRect(262, -19, 22, 9); }

    for (const d of G.dogs) dog(c, d, t);
    G.bushes.forEach((o, i) => { const s = L.bushes[i], on = p.hidden && A.hyp(o.x - p.x, o.y - p.y) < o.r; o.in = on; if (!on) c.drawImage(s.cv, o.x - s.r, o.y - s.r, s.r * 2, s.r * 2); });
    if (showPlayer) {
      if (fx.down > 0) { c.save(); c.translate(Math.sin(t * 40) * 1.5, 0); body(c, p, boy); c.restore(); } else body(c, p, boy);
      p.carry.forEach((m, i) => mango(c, p.x - Math.cos(p.a) * 9 + ((i % 3) - 1) * 6, p.y - Math.sin(p.a) * 9 + (i > 2 ? -5 : 1), .72, i));
    }
    G.bushes.forEach((o, i) => { if (o.in) { const s = L.bushes[i]; c.globalAlpha = .72; c.drawImage(s.cv, o.x - s.r + Math.sin(t * 5) * .6, o.y - s.r, s.r * 2, s.r * 2); c.globalAlpha = 1; } });
    for (const g of G.guards) body(c, g, mali);

    G.trees.forEach((o, i) => {
      const s = L.crowns[i], near = showPlayer && A.hyp(o.x - p.x, o.y - p.y) < 48, close = near || G.guards.some(g => A.hyp(o.x - g.x, o.y - g.y) < 44);
      o.fade = (o.fade === undefined ? .95 : o.fade) + ((close ? .38 : .95) - (o.fade === undefined ? .95 : o.fade)) * .15;
      const sh = o.pick > 0 ? Math.sin(t * 38) * 1.6 : 0;
      c.globalAlpha = o.fade; c.drawImage(s.cv, o.x - s.r + sh, o.y - s.r, s.r * 2, s.r * 2); c.globalAlpha = 1;
      const r = A.rng(o.seed + 9);
      for (let m = 0; m < o.max; m++) { const a = m * TAU / o.max + r() * 1.2, d = 19 + r() * 8; if (m < o.left) mango(c, o.x + Math.cos(a) * d + sh, o.y + Math.sin(a) * d, 1.12, r() - .5); }
      if (o.pick > 0) { c.strokeStyle = '#FFD982'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(o.x, o.y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * o.pick); c.stroke(); }
    });
    // Beam edges stay visible over the leaves, so the danger is always readable.
    for (const g of G.guards) {
      const hot = g.state === 'chase'; beamPath(c, G, g);
      c.fillStyle = hot ? 'rgba(255,92,60,.20)' : 'rgba(255,226,140,.10)'; c.fill();
      c.strokeStyle = hot ? 'rgba(255,120,84,.75)' : 'rgba(255,236,178,.38)'; c.lineWidth = 1; c.stroke();
      if (hot || g.state === 'search' || g.seen > 0) {
        const y = g.y - 27; c.textAlign = 'center'; c.font = '800 22px sans-serif'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#101C2C';
        const s = hot ? '!' : '?'; c.strokeText(s, g.x, y + 8); c.fillStyle = hot ? '#FF6B47' : '#FFD982'; c.fillText(s, g.x, y + 8);
        if (!hot && g.seen > 0) { c.lineWidth = 3.5; c.strokeStyle = '#101C2C'; c.beginPath(); c.arc(g.x, y, 13, 0, TAU); c.stroke(); c.strokeStyle = '#FF6B47'; c.beginPath(); c.arc(g.x, y, 13, -Math.PI / 2, -Math.PI / 2 + TAU * g.seen); c.stroke(); }
      }
    }
    if (G.stone) { const s = G.stone, q = s.t, x = s.x0 + (s.x1 - s.x0) * q, y = s.y0 + (s.y1 - s.y0) * q; c.fillStyle = 'rgba(8,16,30,.4)'; el(c, x, y, 4, 3); c.fillStyle = '#D9D2C4'; dot(c, x, y - Math.sin(q * Math.PI) * 26, 4); }
    for (const e of fx.list) {
      const q = e.t / e.d; if (q < 0) continue;
      if (e.type === 'ring') { c.globalAlpha = (1 - q) * .7; c.strokeStyle = e.col; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, e.r * (.25 + .75 * q), 0, TAU); c.stroke(); }
      else if (e.type === 'leaf') { c.globalAlpha = 1 - q; c.fillStyle = '#5E8F5A'; leaf(c, e.x + e.vx * e.t, e.y + e.vy * e.t, e.a + e.t * 4, 8, 2); }
      else if (e.type === 'text') { c.globalAlpha = q < .7 ? 1 : (1 - q) / .3; c.textAlign = 'center'; c.font = '700 17px "Noto Sans Bengali","Nirmala UI",sans-serif'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#101C2C'; const x = A.clamp(e.x, 60, 300), y = e.y - 22 * q; c.strokeText(e.s, x, y); c.fillStyle = e.col; c.fillText(e.s, x, y); }
      c.globalAlpha = 1;
    }
    for (let i = 0; i < 9; i++) { // fireflies
      const x = 180 + Math.sin(t * .13 * (1 + i % 3) + i * 2.4) * 165, y = 290 + Math.cos(t * .1 * (1 + i % 2) + i * 1.7) * 270, g = Math.max(0, Math.sin(t * 1.7 + i * 2));
      c.fillStyle = `rgba(214,240,120,${g * .22})`; dot(c, x, y, 5); c.fillStyle = `rgba(236,252,170,${g})`; dot(c, x, y, 1.4);
    }
  }
  window.Art = { build, draw, mango };
})();
