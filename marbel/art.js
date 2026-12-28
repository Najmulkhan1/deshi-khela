/* Everything is drawn in code, in world units (400 wide). */
const Art = (() => {
  const C = { ink: '#12332E', milk: '#F7F0E0', line: '#F3E3C4' };
  // [body, dark edge, swirl, second swirl]
  const GLASS = [
    ['#2F7FC4', '#123A68', '#F7F0E0', '#F2C24B'], ['#D2473B', '#6B1B1B', '#F7F0E0', '#F2A65A'],
    ['#7FB347', '#33561B', '#F7F0E0', '#1E6B5C'], ['#E8B23A', '#8A5A10', '#B53A2B', '#F7F0E0'],
    ['#9C6BB3', '#472A5C', '#F7F0E0', '#7FC6D6'],
  ];
  const TAW = ['#1B8F7B', '#0B423A', '#F7F0E0', '#E8B23A'];
  const palette = (b) => (b.kind === 'taw' ? TAW : GLASS[b.i % GLASS.length]);

  function marble(c, x, y, r, pal, roll = 0, dir = 0) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.arc(0, 0, r, 0, 7);
    let g = c.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.2, 0, 0, r);
    g.addColorStop(0, pal[0]); g.addColorStop(0.7, pal[0]); g.addColorStop(1, pal[1]);
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    // The ribbon slides across the ball in the rolling direction and comes round again.
    c.rotate(dir);
    for (const [col, ph, w] of [[pal[2], 0, 0.34], [pal[3], 1.1, 0.2], [pal[2], Math.PI, 0.3]]) {
      const a = roll + ph, k = Math.cos(a);
      if (k < -0.15) continue;
      const px = Math.sin(a) * r * 0.95, w2 = r * w * Math.max(0.15, k);
      c.fillStyle = col; c.globalAlpha = Math.min(1, 0.35 + k);
      c.beginPath(); c.moveTo(px * 0.4, -r); c.bezierCurveTo(px + w2 * 2, -r * 0.4, px - w2, r * 0.3, px * 0.4, r);
      c.bezierCurveTo(px + w2, r * 0.4, px + w2 * 3.4, -r * 0.2, px * 0.4, -r); c.fill();
    }
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.ellipse(-r * 0.36, -r * 0.42, r * 0.24, r * 0.15, -0.7, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = r * 0.1; c.beginPath(); c.arc(0, 0, r * 0.78, 0.5, 1.5); c.stroke();
    c.restore();
  }
  function steel(c, x, y, r) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#C9CFD1'); g.addColorStop(0.62, '#5E686C'); g.addColorStop(0.85, '#2A3236'); g.addColorStop(1, '#7C878B');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function ball(c, b, x = b.x, y = b.y, r = b.r) {
    if (b.kind === 'iron') steel(c, x, y, r); else marble(c, x, y, r, palette(b), b.roll, b.dir);
  }
  function shadow(c, x, y, r) {
    c.fillStyle = 'rgba(62,30,12,.38)'; c.beginPath(); c.ellipse(x + r * 0.45, y + r * 0.5, r * 1.05, r * 0.92, 0.6, 0, 7); c.fill();
  }
  const rand = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };

  function leaf(c, x, y, s, a) {
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(s * 0.5, -s * 0.3, s, 0); c.quadraticCurveTo(s * 0.5, s * 0.3, 0, 0); c.fill(); c.restore();
  }
  /* Swept clay yard. yardY is where the yard's own coordinates begin, or null for the menu. */
  function ground(c, H, yardY, g) {
    const r = rand(77);
    c.fillStyle = '#C58A5A'; c.fillRect(0, 0, 400, H);
    // broom marks
    c.lineWidth = 1; c.lineCap = 'round';
    for (let i = 0; i < 80; i++) {
      const x = r() * 440 - 20, y = r() * H, a = 40 + r() * 50, t = r() * 0.6 - 0.2;
      c.strokeStyle = r() < 0.5 ? 'rgba(255,226,180,.17)' : 'rgba(110,62,30,.13)';
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x, y + a, a + k * 3.5, -Math.PI / 2 + t, -Math.PI / 2 + t + 0.75); c.stroke(); }
    }
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? 'rgba(90,48,22,.3)' : 'rgba(255,232,196,.4)'; c.beginPath(); c.arc(r() * 400, r() * H, 0.5 + r() * 1.1, 0, 7); c.fill(); }
    // mango-branch shade falling across a corner
    c.fillStyle = 'rgba(74,36,16,.2)';
    for (let i = 0; i < 46; i++) { const t = r(); leaf(c, 420 - t * 210 + r() * 40, -10 + t * 70 + r() * 90, 34 + r() * 26, 1.6 + r() * 1.5); }
    if (yardY === null) return;
    c.save(); c.translate(0, yardY);
    fence(c);
    c.lineCap = 'round';
    // ring scratched with a stick: a dark groove with raised pale edge
    for (const [col, w, o] of [['rgba(92,46,20,.55)', 6, 0], ['#F3E3C4', 3, -1.5]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (let i = 0; i <= 180; i++) { const a = i * Math.PI / 90, q = L.R + o + Math.sin(a * 9) * 0.5; c.lineTo(L.CX + q * Math.cos(a), L.CY + q * Math.sin(a)); }
      c.stroke();
    }
    c.strokeStyle = 'rgba(243,227,196,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(120, L.START.y + 1); c.lineTo(280, L.START.y - 1); c.stroke();
    for (const m of g.mud) puddle(c, m);
    for (const h of g.holes) hole(c, h);
    for (const b of g.bricks) brick(c, b);
    c.restore();
  }
  function fence(c) {
    const pole = (x, y, len, ang) => {
      c.save(); c.translate(x, y); c.rotate(ang);
      c.fillStyle = 'rgba(62,30,12,.3)'; c.fillRect(0, -2, len, 11);
      const g = c.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, '#E3CC83'); g.addColorStop(0.5, '#BFA257'); g.addColorStop(1, '#7D6630');
      c.fillStyle = g; c.fillRect(0, -5, len, 10);
      c.fillStyle = '#6E5828'; for (let i = 42; i < len; i += 74) c.fillRect(i, -5.5, 2.5, 11);
      c.restore();
    };
    const e = L.EDGE - 5, b = L.YH - e;
    pole(e, 0, L.YH, Math.PI / 2); pole(400 - e, 0, L.YH, Math.PI / 2); pole(0, e, 400, 0); pole(0, b, 400, 0);
    c.strokeStyle = '#5C3A1C'; c.lineWidth = 2.5;
    for (const [x, y] of [[e, e], [400 - e, e], [e, b], [400 - e, b]]) for (const k of [-3, 1, 5]) { c.beginPath(); c.moveTo(x - 7, y + k + 5); c.lineTo(x + 7, y + k - 7); c.stroke(); }
  }
  function puddle(c, m) {
    const blob = (r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * Math.PI / 20, q = r * (1 + 0.035 * Math.sin(a * 3 + m.x) + 0.025 * Math.sin(a * 7)); c.lineTo(m.x + q * Math.cos(a), m.y + q * Math.sin(a)); } c.fill(); };
    blob(m.r + 2, '#9A6239'); blob(m.r - 1, '#6F4224'); blob(m.r * 0.72, '#5C3519');
    c.strokeStyle = 'rgba(236,214,184,.5)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.arc(m.x, m.y, m.r * 0.55, 3.5, 4.4); c.stroke(); c.beginPath(); c.arc(m.x, m.y, m.r * 0.35, 0.4, 1.2); c.stroke();
  }
  function hole(c, h) {
    c.fillStyle = '#DBA777'; c.beginPath(); c.arc(h.x + 1, h.y + 1.5, h.r + 4, 0, 7); c.fill();
    const g = c.createRadialGradient(h.x + 3, h.y + 5, 2, h.x, h.y, h.r); g.addColorStop(0, '#4A2712'); g.addColorStop(1, '#1F0E06');
    c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, h.r, 0, 7); c.fill();
  }
  function brick(c, b) {
    c.fillStyle = 'rgba(62,30,12,.4)'; c.fillRect(b.x + 5, b.y + 6, b.w, b.h);
    c.fillStyle = '#7E2C1C'; c.fillRect(b.x, b.y, b.w, b.h);
    c.fillStyle = '#B34A30'; c.fillRect(b.x, b.y, b.w, b.h - 4);
    c.fillStyle = '#C86247'; c.fillRect(b.x, b.y, b.w, 3);
    c.fillStyle = '#E2B79A';
    const tall = b.h > b.w, len = tall ? b.h : b.w;
    for (let i = 30; i < len - 10; i += 30) tall ? c.fillRect(b.x, b.y + i, b.w, 2) : c.fillRect(b.x + i, b.y, 2, b.h);
    if (!tall && b.h > 30) for (let i = 20; i < b.h - 8; i += 20) c.fillRect(b.x, b.y + i, b.w, 2);
  }
  function hen(c, h, t) {
    const up = h.scare > 0 ? Math.abs(Math.sin(h.scare * 26)) * 5 : 0, walk = Math.sin(t * 14) * 3;
    shadow(c, h.x, h.y + 4, h.r * 0.95);
    c.save(); c.translate(h.x, h.y - up); c.scale(h.face, 1);
    c.strokeStyle = '#D98A1F'; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-3, 9); c.lineTo(-3 + walk, 17); c.moveTo(3, 9); c.lineTo(3 - walk, 17); c.stroke();
    c.fillStyle = '#3B2A22'; c.beginPath(); c.moveTo(-9, -2); c.quadraticCurveTo(-23, -20, -25, -8); c.quadraticCurveTo(-26, 2, -9, 7); c.fill();
    c.fillStyle = '#A8481F'; c.beginPath(); c.moveTo(-14, -3); c.bezierCurveTo(-14, 16, 13, 16, 13, -2); c.lineTo(15, -14); c.bezierCurveTo(10, -20, 5, -16, 5, -9); c.bezierCurveTo(0, -5, -8, -7, -14, -3); c.fill();
    c.fillStyle = '#7C3014'; c.beginPath(); c.ellipse(-2, 2 - up, 8.5, 5.5, 0.25, 0, 7); c.fill();
    c.fillStyle = '#D5281F'; for (const [x, y] of [[7, -18], [10.5, -19.5], [14, -17.5]]) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
    c.beginPath(); c.ellipse(14, -8, 2, 3.2, 0, 0, 7); c.fill();
    c.fillStyle = '#EBA62B'; c.beginPath(); c.moveTo(14.5, -14); c.lineTo(21, -11.5); c.lineTo(14.5, -10); c.fill();
    c.fillStyle = '#1D120C'; c.beginPath(); c.arc(11.5, -13.5, 1.5, 0, 7); c.fill();
    c.restore();
  }
  function icon(i, size) { // marble picture for the HTML buttons
    const k = document.createElement('canvas'); k.width = k.height = size; const c = k.getContext('2d');
    marble(c, size / 2, size / 2, size / 2 - 1, i < 0 ? TAW : GLASS[i % GLASS.length], 0.25, 0.5);
    return `url(${k.toDataURL()})`;
  }
  return { C, TAW, ground, ball, marble, shadow, hen, icon };
})();
