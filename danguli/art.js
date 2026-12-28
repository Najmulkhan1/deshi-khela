/* A harvested paddy field on a winter afternoon, seen from behind the batter.
   World is in metres: x across, y away, z up. */
(function () {
  'use strict';
  const D = Dang, F = 420, TAU = Math.PI * 2;
  const SKIN = ['#8A5432', '#744326', '#9C643C', '#6A3C22'], SHIRT = ['#C8412F', '#2D6E8E', '#F6EFD9', '#7A3B69', '#E07B2A', '#3C7D53', '#4A5BA0', '#D9B13A'];
  const el = (c, x, y, a, b, r) => { c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, TAU); c.fill(); };
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  const r0 = D.rng(77), tufts = [], blooms = [];
  for (let y = -3; y < D.FAR; y += 1.5) { const w = D.half(y) + .5; for (let x = -w; x < w; x += y < 14 ? 1.1 : y < 40 ? 1.8 : 3.4) tufts.push([x + r0() * .8, y + r0() * .8, .16 + r0() * .16]); }
  for (let i = 0; i < 1100; i++) { const y = -2 + r0() ** 1.5 * 96, s = r0() < .5 ? -1 : 1; blooms.push([s * (D.half(y) + .5 + r0() * (3 + y * .25)), y, .5 + r0() * .5]); }
  blooms.sort((a, b) => b[1] - a[1]);

  function draw(c, G, v, cam, fx, t, demo) {
    const { w, h } = v, hz = h * .285, cz = h * .515 * 7 / F;
    const P = (x, y, z) => { const d = y - cam.y; if (d < 1.4) return null; const s = F / d; return [w / 2 + (x - cam.x) * s, hz + (cz - (z || 0)) * s, s]; };
    c.setTransform(v.k, 0, 0, v.k, 0, 0); c.lineCap = c.lineJoin = 'round';
    sky(c, w, hz, cam, t);
    // Mustard on both sides, stubble in the middle.
    c.fillStyle = '#C6A92C'; c.fillRect(0, hz, w, h - hz);
    const near = cam.y + 1.5, a = P(-D.half(near), near), b = P(-D.half(D.FAR), D.FAR), e = P(D.half(D.FAR), D.FAR), f = P(D.half(near), near);
    c.fillStyle = '#D9BC78'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.lineTo(f[0], f[1]); c.fill();
    for (let y = 88; y > near; y -= 8) { const p = P(0, y), q = P(0, Math.max(near, y - 4)), l = D.half(y) * p[2], m = D.half(Math.max(near, y - 4)) * q[2]; c.fillStyle = 'rgba(174,134,70,.20)'; c.beginPath(); c.moveTo(p[0] - l, p[1]); c.lineTo(p[0] + l, p[1]); c.lineTo(q[0] + m, q[1]); c.lineTo(q[0] - m, q[1]); c.fill(); }
    line(c, '#9C7B42', 5, a[0], a[1], b[0], b[1]); line(c, '#9C7B42', 5, f[0], f[1], e[0], e[1]);
    marks(c, P);
    for (const [lo, hi, col, lw] of [[14, 200, '#A88443', 1], [-9, 14, '#96713A', 2]]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      for (const [x, y, z] of tufts) { const d = y - cam.y; if (d < lo || d >= hi || d < 1.4) continue; const p = P(x, y), s = p[2] * z; if (p[0] < -9 || p[0] > w + 9) continue; c.moveTo(p[0] - s * .4, p[1] - s); c.lineTo(p[0], p[1]); c.lineTo(p[0] + s * .45, p[1] - s * .9); }
      c.stroke();
    }
    for (const q of G.ponds) pond(c, P, q, t);

    const list = [];
    for (const q of G.trees) list.push([q.y, () => palm(c, P(q.x, q.y), q.x, t)]);
    for (const q of G.pots) list.push([q.y, () => pot(c, P(q.x, q.y), q.broken)]);
    for (const q of G.cows) list.push([q.y, () => cow(c, P(q.x, q.y), q, t)]);
    for (const q of G.men) list.push([q.y, () => man(c, P(q.x, q.y), q, G, t)]);
    for (const [x, y, z] of blooms) list.push([y, () => { const p = P(x, y); if (!p || p[0] < -20 || p[0] > w + 20) return; const s = p[2] * z; c.fillStyle = '#6E8A34'; c.fillRect(p[0] - s * .05, p[1] - s, s * .1, s); c.fillStyle = z > .75 ? '#FFD93B' : '#F2C522'; el(c, p[0], p[1] - s, s * .34, s * .24); }]);
    list.push([0.05, () => batter(c, P(-.62, 0), G, t)]);
    if (G.phase !== 'count' || !G.hit || !G.hit.by) list.push([G.b.y, () => guli(c, P, G)]);
    list.sort((p, q) => q[0] - p[0]); for (const [y, fn] of list) if (y - cam.y > 1.4) fn();

    if (!demo && G.phase === 'air') zone(c, P, G);
    for (const q of fx) effect(c, P, q);
  }

  function sky(c, w, hz, cam, t) {
    const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#8FC1C4'); g.addColorStop(.65, '#D8E0C6'); g.addColorStop(1, '#F7E3B2'); c.fillStyle = g; c.fillRect(0, 0, w, hz + 1);
    const x = w * .74 - cam.x * 1.5; c.fillStyle = 'rgba(255,246,214,.55)'; el(c, x, hz * .58, 34, 34); c.fillStyle = '#FFF6D6'; el(c, x, hz * .58, 23, 23);
    // Far village: two misty tree lines, tin roofs, a few palms.
    for (const [col, k, hgt, step] of [['#A9BE9F', 1.5, 25, 21], ['#6F9470', 2.6, 15, 16]]) {
      c.fillStyle = col; c.fillRect(0, hz - hgt * .5, w, hgt * .5 + 1);
      for (let i = -4; i < 28; i++) el(c, i * step - cam.x * k, hz - hgt * .5, step * .72, hgt * (.42 + .3 * Math.abs(Math.sin(i * 2.3))));
    }
    for (const [x0, s] of [[58, 1], [112, .8], [262, 1.1]]) { const X = x0 - cam.x * 2.6; c.fillStyle = '#8A5E3B'; c.fillRect(X - 11 * s, hz - 9 * s, 22 * s, 9 * s); c.fillStyle = '#C9CFC6'; c.beginPath(); c.moveTo(X - 15 * s, hz - 8 * s); c.lineTo(X - 8 * s, hz - 17 * s); c.lineTo(X + 8 * s, hz - 17 * s); c.lineTo(X + 15 * s, hz - 8 * s); c.fill(); }
    for (const x0 of [30, 176, 318]) { const X = x0 - cam.x * 2.6; line(c, '#5E6F4B', 2, X, hz, X + 2, hz - 34); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.02 + i * .16); line(c, '#4F7550', 2, X + 2, hz - 34, X + 2 + Math.cos(a) * 11, hz - 34 + Math.sin(a) * 9, X + 2 + Math.cos(a) * 15, hz - 31 + Math.sin(a) * 6); } }
    c.strokeStyle = '#5B6F6A'; c.lineWidth = 1.3; for (let i = 0; i < 4; i++) { const X = (t * 9 + i * 23) % (w + 80) - 40, Y = hz * .42 + Math.sin(i * 3) * 11, q = Math.sin(t * 6 + i) * 2.5; c.beginPath(); c.moveTo(X - 5, Y - q); c.quadraticCurveTo(X - 2, Y - 2, X, Y); c.quadraticCurveTo(X + 2, Y - 2, X + 5, Y - q); c.stroke(); }
  }
  function marks(c, P) { // lime lines every 20 dang
    let used = -99; for (const y of [20, 40, 60, 80]) {
      c.strokeStyle = 'rgba(255,250,232,.85)'; c.beginPath(); let on = false, lab = null, s = 1;
      for (let a = -.42; a <= .421; a += .06) { const x = Math.sin(a) * y, Y = Math.cos(a) * y; if (Math.abs(x) > D.half(Y)) continue; const p = P(x, Y); if (!p) { on = false; continue; } s = p[2]; if (!lab) lab = p; if (on) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); on = true; }
      c.lineWidth = Math.max(1.2, s * .1); c.stroke();
      if (lab && Math.abs(lab[1] - used) > 17) { used = lab[1]; c.fillStyle = '#FFFAE8'; c.strokeStyle = '#7A5A2B'; c.lineWidth = 3; c.font = `700 ${Math.round(Math.max(12, Math.min(30, s * 1.4)))}px "Noto Sans Bengali","Nirmala UI",sans-serif`; c.textAlign = 'left'; const X = Math.max(6, lab[0] + 4); c.strokeText(bn(y), X, lab[1] - 4); c.fillText(bn(y), X, lab[1] - 4); }
    }
  }
  function pond(c, P, q, t) {
    const p = P(q.x, q.y); if (!p) return; const n = P(q.x, q.y - q.r), f = P(q.x, q.y + q.r); if (!n) return; const ry = (n[1] - f[1]) / 2, y = (n[1] + f[1]) / 2, rx = q.r * p[2];
    c.fillStyle = '#8B6D3A'; el(c, p[0], y, rx * 1.1, ry * 1.25); c.fillStyle = '#4C8C90'; el(c, p[0], y, rx, ry);
    c.fillStyle = '#A5D0C6'; el(c, p[0] - rx * .25, y - ry * .3, rx * .45, ry * .16); el(c, p[0] + rx * .3, y + ry * .25 + Math.sin(t * 2) * ry * .05, rx * .3, ry * .1);
    c.fillStyle = '#4F8A3F'; el(c, p[0] + rx * .55, y - ry * .25, rx * .16, ry * .18); el(c, p[0] - rx * .6, y + ry * .35, rx * .13, ry * .15); c.fillStyle = '#E88BA6'; el(c, p[0] + rx * .55, y - ry * .45, rx * .07, ry * .14);
  }
  const shade = (c, p, r) => { c.fillStyle = 'rgba(84,56,20,.32)'; el(c, p[0] + r * .3, p[1], r, r * .28); };
  function palm(c, p, seed, t) { // date palm with a pot for its sap
    if (!p) return; const s = p[2], [x, y] = p; shade(c, p, s * 1.3);
    line(c, '#6A4B2E', s * .5, x, y, x + s * .1, y - s * 3.9); for (let i = 1; i < 9; i++) line(c, '#94704A', Math.max(1, s * .07), x - s * .2, y - s * i * .42, x + s * .22, y - s * (i * .42 + .12));
    const X = x + s * .1, Y = y - s * 4; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + seed, l = s * 2.1, dx = Math.cos(a) * l, dy = Math.sin(a) * l * .6 - s * .35 + Math.sin(t * 1.4 + i) * s * .06; c.strokeStyle = i % 2 ? '#4E7B3C' : '#6E9A4B'; c.lineWidth = Math.max(1.5, s * .2); c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + dx * .6, Y + dy - s * .5, X + dx, Y + dy + s * .35); c.stroke(); }
    c.fillStyle = '#B5562F'; el(c, X + s * .34, Y + s * .55, s * .26, s * .28); c.fillStyle = '#7E3719'; el(c, X + s * .34, Y + s * .32, s * .15, s * .06);
  }
  function pot(c, p, broken) {
    if (!p) return; const s = Math.max(p[2], 9), [x, y] = p; shade(c, p, s * .8);
    if (broken) { c.fillStyle = '#A84E2A'; for (const [a, b, r] of [[-.5, 0, .3], [.1, .1, .36], [.6, -.02, .24]]) { c.beginPath(); c.moveTo(x + (a - r) * s, y + b * s); c.lineTo(x + a * s, y + (b - r) * s); c.lineTo(x + (a + r) * s, y + b * s); c.fill(); } return; }
    c.fillStyle = '#C2602F'; el(c, x, y - s * .62, s * .74, s * .64); c.fillStyle = '#8D3F1C'; el(c, x, y - s * 1.22, s * .42, s * .13); c.fillStyle = '#E39059'; el(c, x - s * .26, y - s * .78, s * .14, s * .26, .3);
    line(c, '#FFF3D6', Math.max(1, s * .1), x - s * .68, y - s * .55, x - s * .34, y - s * .42, x, y - s * .55, x + s * .34, y - s * .42, x + s * .68, y - s * .55);
  }
  function cow(c, p, q, t) {
    if (!p) return; const s = Math.max(p[2], 8) * 1.15, [x, y] = p, d = q.dir || 1, l = q.run ? Math.sin(t * 9) * .15 : 0; shade(c, p, s * 1.3); c.save(); c.translate(x, y); c.scale(d * s, s);
    for (const [a, b] of [[-.7, l], [-.45, -l], [.5, l], [.75, -l]]) line(c, '#D8CDB8', .16, a, -.7, a + b, 0);
    c.fillStyle = '#F2EADA'; el(c, 0, -1, 1, .46); el(c, .55, -1.42, .3, .2); c.fillStyle = '#7C4A2C'; el(c, -.3, -1.08, .36, .27); el(c, .4, -.85, .2, .16);
    line(c, '#F2EADA', .3, .85, -1.1, 1.2, q.run ? -1.3 : -.6); const hy = q.run ? -1.35 : -.45; c.fillStyle = '#F2EADA'; el(c, 1.32, hy, .27, .17, .4); c.fillStyle = '#C98F7C'; el(c, 1.5, hy + .08, .1, .09); line(c, '#5C4A3A', .07, 1.2, hy - .14, 1.3, hy - .4);
    line(c, '#D8CDB8', .07, -.98, -1.1, -1.16, -.7, -1.1 + Math.sin(t * 3) * .1, -.35); c.restore();
  }
  // Fielders are drawn a little larger than life so they read at a distance.
  function man(c, p, m, G, t) {
    if (!p) return; const s = Math.max(p[2] * 1.5, 17), run = m.run ? Math.sin(t * 15 + m.id) : 0, sk = SKIN[m.id % 4], sh = SHIRT[m.id % 8], idle = m.run ? 0 : Math.sin(t * 2.4 + m.id * 2) * .02; shade(c, p, s * .42);
    c.save(); c.translate(p[0], p[1]); c.scale(s * (m.dir || 1), s);
    line(c, sk, .12, -.08, -.5, -.1 + run * .24, -.02 - Math.max(0, run) * .1); line(c, sk, .12, .08, -.5, .1 - run * .24, -.02 - Math.max(0, -run) * .1);
    c.fillStyle = m.id % 2 ? '#2F4858' : '#5A3A2A'; c.beginPath(); c.moveTo(-.2, -.72); c.lineTo(.2, -.72); c.lineTo(.23, -.38); c.lineTo(-.23, -.38); c.fill();
    c.fillStyle = sh; c.beginPath(); c.moveTo(-.2, -1.12 + idle); c.lineTo(.2, -1.12 + idle); c.lineTo(.2, -.64); c.lineTo(-.2, -.64); c.fill();
    if (m.has) { line(c, sk, .1, -.18, -1.05, -.26, -1.5); line(c, sk, .1, .18, -1.05, .26, -1.5); line(c, '#FFF6DC', .1, .18, -1.56, .36, -1.56); }
    else if (m.run) { line(c, sk, .1, -.18, -1.02, -.3 - run * .1, -.75); line(c, sk, .1, .18, -1.02, .36 + run * .1, -.92); }
    else { line(c, sk, .1, -.18, -1.02, -.33, -.76, -.2, -.6); line(c, sk, .1, .18, -1.02, .33, -.76, .2, -.6); }
    c.fillStyle = sk; el(c, 0, -1.29 + idle, .165, .18); c.fillStyle = '#1E1712'; c.beginPath(); c.arc(0, -1.33 + idle, .18, Math.PI * .95, TAU * 1.02); c.fill(); c.restore();
  }
  function batter(c, p, G, t) {
    if (!p) return; const s = p[2] * 1.18, sk = SKIN[0], g = G.phase, k = G.swing > 0 ? 1 - G.swing / .3 : 0, br = Math.sin(t * 2.2) * .008; shade(c, p, s * .4);
    c.save(); c.translate(p[0], p[1]); c.scale(s, s); const crouch = g === 'ready' ? .16 : 0;
    line(c, sk, .115, -.09, -.52 + crouch, -.17, -.24 + crouch * .4, -.15, -.03); line(c, sk, .115, .09, -.52 + crouch, .2, -.26 + crouch * .4, .17, -.03);
    c.fillStyle = sk; el(c, -.17, -.02, .09, .04); el(c, .19, -.02, .09, .04);
    c.translate(crouch * .4, crouch + br); // tucked-up checked lungi
    c.fillStyle = '#2C6B73'; c.beginPath(); c.moveTo(-.19, -.8); c.lineTo(.19, -.8); c.quadraticCurveTo(.27, -.55, .23, -.4); c.lineTo(-.23, -.4); c.quadraticCurveTo(-.27, -.55, -.19, -.8); c.fill();
    for (const x of [-.12, 0, .12]) line(c, '#8FC7BF', .014, x, -.79, x * 1.25, -.41); for (const y of [-.7, -.58, -.47]) line(c, '#8FC7BF', .014, -.21, y, .21, y); line(c, '#1C4C53', .05, -.18, -.8, .18, -.8);
    c.fillStyle = '#FBF4E2'; c.beginPath(); c.moveTo(-.2, -1.16); c.quadraticCurveTo(0, -1.12, .2, -1.16); c.lineTo(.19, -.79); c.lineTo(-.19, -.79); c.fill(); line(c, '#E3D6B8', .015, 0, -1.1, .01, -.82);
    c.fillStyle = sk; c.fillRect(-.06, -1.22, .12, .1); el(c, 0, -1.34, .155, .17); el(c, -.155, -1.33, .035, .05); el(c, .155, -1.33, .035, .05); c.fillStyle = '#1B1410'; el(c, 0, -1.375, .168, .155);
    // Arm and stick: low when ready, cocked in the air, sweeping through on a swing.
    let a = g === 'ready' ? 1.12 : -.95; if (G.swing > 0) a = g === 'air' ? .9 - k * 1.8 : 1.5 - k * 3.3; else if (g === 'flight' || g === 'count') a = -1.8;
    const hx = .2 + Math.cos(a) * .24, hy = -1.03 + Math.sin(a) * .26 + (g === 'ready' ? .14 : 0), tx = hx + Math.cos(a) * .52, ty = hy + Math.sin(a) * .52;
    line(c, sk, .095, -.18, -1.08, -.02, -.92, hx - .03, hy + .02); line(c, '#5B351B', .075, hx - Math.cos(a) * .1, hy - Math.sin(a) * .1, tx, ty); line(c, '#A8703F', .025, hx, hy - .015, tx, ty - .015); line(c, sk, .1, .18, -1.08, hx, hy);
    if (G.swing > 0 && g !== 'ready') { c.strokeStyle = 'rgba(255,250,230,.55)'; c.lineWidth = .05; c.beginPath(); c.arc(.2, -1.03, .74, a, a + Math.min(1.3, k * 2)); c.stroke(); }
    c.restore();
  }
  function guli(c, P, G) {
    const b = G.b, p = P(b.x, b.y, b.z), g = P(b.x, b.y, 0); if (!p) return;
    if (G.phase === 'flight') { c.lineCap = 'butt'; for (let k = 1; k < 14; k++) { const q = G.path.pts[G.i - k], o = G.path.pts[G.i - k + 1]; if (!q) break; const m = P(q.x, q.y, q.z), n = P(o.x, o.y, o.z); if (m && n) line(c, `rgba(255,255,244,${.75 - k * .05})`, Math.max(1.2, 5 - k * .3), m[0], m[1], n[0], n[1]); } c.lineCap = 'round'; }
    const L = Math.max(5.5, p[2] * .17), lit = G.phase === 'air' && D.inReach(b) && D.quality(b.z) > .6;
    c.fillStyle = 'rgba(84,56,20,.4)'; el(c, g[0], g[1] + 1, L, L * .3);
    if (G.phase === 'ready') { c.fillStyle = '#8B6836'; el(c, g[0], g[1] + 2, L * 1.5, L * .45); }
    c.save(); c.translate(p[0], p[1] - (b.z ? 0 : L * .3)); c.rotate(b.spin); c.fillStyle = '#4A2D17'; spindle(c, L + 1.7, L * .36 + 1.7); c.fillStyle = lit ? '#FFFFFF' : '#F4DCA6'; spindle(c, L, L * .36); c.restore();
  }
  const spindle = (c, l, w) => { c.beginPath(); c.moveTo(-l, 0); c.lineTo(-l * .5, -w); c.lineTo(l * .5, -w); c.lineTo(l, 0); c.lineTo(l * .5, w); c.lineTo(-l * .5, w); c.fill(); };
  function zone(c, P, G) { // the height to aim for
    const p = P(0, 0, D.SWEET), s = p[2], q = D.inReach(G.b) ? D.quality(G.b.z) : 0; c.strokeStyle = q > .6 ? '#FFFFFF' : 'rgba(18,48,42,.75)'; c.lineWidth = q > .6 ? 5 : 3;
    for (const d of [-1, 1]) { c.beginPath(); c.arc(p[0], p[1], s * .36, (d < 0 ? Math.PI : 0) - .55, (d < 0 ? Math.PI : 0) + .55); c.stroke(); }
  }
  function effect(c, P, q) {
    const p = P(q.x, q.y, q.z || 0); if (!p) return; const k = q.t / q.d, s = Math.max(p[2], 10); c.globalAlpha = Math.max(0, 1 - k * k);
    if (q.type === 'text') { c.font = `700 ${q.size || 20}px "Noto Sans Bengali","Nirmala UI",sans-serif`; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#12302A'; c.fillStyle = q.col; const half = c.measureText(q.s).width / 2 + 8, X = Math.max(half, Math.min(360 - half, p[0])), Y = Math.max(130, p[1] - 28 - k * 22); c.strokeText(q.s, X, Y); c.fillText(q.s, X, Y); }
    else { const a = q.a, d = k * q.v * s, X = p[0] + Math.cos(a) * d, Y = p[1] + Math.sin(a) * d * .7 + k * k * s * q.g; c.fillStyle = q.col; el(c, X, Y, q.r * s * (q.g ? 1 : 1 + k), q.r * s * (q.g ? 1 : 1 + k) * .8); }
    c.globalAlpha = 1;
  }
  function icon(m, spent) { const c = m.getContext('2d'); c.clearRect(0, 0, 48, 48); c.translate(24, 24); c.rotate(-.7); c.fillStyle = spent ? 'rgba(255,246,220,.3)' : '#FFF6DC'; spindle(c, 20, 7); c.setTransform(1, 0, 0, 1, 0, 0); }
  window.Art = { draw, icon, bn };
})();
