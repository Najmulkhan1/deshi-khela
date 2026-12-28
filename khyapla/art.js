/* Everything is drawn in code: water, fish seen from above, the net and the boat deck. */
const Art = (() => {
  'use strict';
  const C = { tar: '#1D1A17', plank: '#2B2621', seam: '#110F0D', cream: '#F3EAD3', turmeric: '#E9A820', stop: '#D9472B', net: '#F4F6EE' };
  const WATER = ['#4F7A66', '#5D7F62', '#46756B', '#4A7683', '#6F8271', '#55725A', '#33505F', '#647A74'];
  const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const seeded = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

  /* Still parts of the water, as two layers: the depths, and the weeds that fish swim under. */
  function water(i, H, px, posts) {
    const layer = () => { const o = document.createElement('canvas'); o.width = Math.round(360 * px); o.height = Math.round(H * px); const q = o.getContext('2d'); q.scale(px, px); return q; };
    const deep = layer(), top = layer(), base = WATER[i], r = seeded(i * 977 + 31); let c = deep;
    c.fillStyle = base; c.fillRect(0, 0, 360, H);
    for (let k = 0; k < 9; k++) { c.fillStyle = mix(base, k % 2 ? '#16302C' : '#D8D9A8', 0.09); c.beginPath(); c.ellipse(r() * 360, r() * H, 70 + r() * 90, 30 + r() * 45, r() - 0.5, 0, 7); c.fill(); }
    const pad = (x, y, q, col) => { c.fillStyle = 'rgba(12,32,28,.25)'; c.beginPath(); c.arc(x + 3, y + 5, q, 0, 7); c.fill(); const a = r() * 6.28; c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.arc(x, y, q, a, a + 5.8); c.fill(); c.strokeStyle = mix(col, '#FFFFFF', 0.2); c.lineWidth = 1; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + k * 0.97) * q * 0.85, y + Math.sin(a + k * 0.97) * q * 0.85); c.stroke(); } };
    for (const [x, y] of posts) { c.strokeStyle = 'rgba(12,32,28,.3)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y + 30); c.stroke(); }
    c = top;
    // Weeds stay along the edges, where they never hide a fish worth catching.
    for (const side of [0, 360]) for (let k = 0; k < 5; k++) { const y = 70 + r() * (H - 130), n = 2 + r() * 3; for (let j = 0; j < n; j++) pad(side + (side ? -1 : 1) * r() * 16, y + j * 15, 8 + r() * 7, j % 2 ? '#3E6B3A' : '#4F7D3F'); }
    if (i === 2) for (const [x, y] of [[14, H * 0.3], [348, H * 0.55], [10, H * 0.74]]) for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#F6E9EE' : '#E7B3C6'; c.beginPath(); c.ellipse(x + Math.cos(k * 0.785) * 6, y + Math.sin(k * 0.785) * 6, 6, 2.6, k * 0.785, 0, 7); c.fill(); if (k === 7) dot(c, x, y, 2.6, C.turmeric); }
    return [deep.canvas, top.canvas];
  }
  function ripples(c, H, t, flow) {
    c.strokeStyle = 'rgba(240,246,226,.2)'; c.lineWidth = 1.5; c.lineCap = 'round';
    for (let k = 0; k < 22; k++) {
      const y = (k * 71.3) % H, w = 14 + (k * 7) % 22, x = ((k * 97 + t * (6 + flow * 1.1)) % 440) - 40, a = Math.sin(t * 0.8 + k * 1.7);
      if (a < -0.2) continue; c.globalAlpha = Math.min(1, a + 0.2); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 4, x + w, y); c.stroke();
    } c.globalAlpha = 1;
  }
  function post(c, x, y) { dot(c, x, y, 13, 'rgba(240,246,226,.18)'); dot(c, x, y, 8, '#5A4A22'); dot(c, x, y, 7, '#C2A45A'); dot(c, x, y, 4.2, '#4A3B1C'); }

  /* w: width against length; tail: how deep the fork is */
  const LOOK = {
    puti:    { w: 0.4, back: '#C9C48E', side: '#E9E5BE', tail: 0.5 },
    tilapia: { w: 0.42, back: '#3E4A48', side: '#7D8A80', tail: 0.1, bars: '#28302F' },
    koi:     { w: 0.33, back: '#6B4A22', side: '#A97B35', tail: 0, bars: '#4A3216' },
    rui:     { w: 0.31, back: '#8A3B2A', side: '#C9705A', tail: 0.5, scales: true },
    ilish:   { w: 0.29, back: '#7FA0B4', side: '#F0F4F2', tail: 0.8 },
    jatka:   { w: 0.25, back: '#7FA0B4', side: '#F0F4F2', tail: 0.8 },
    boal:    { w: 0.2, back: '#2C2F2B', side: '#6C6A54', tail: 0.2, whisk: true },
    shushuk: { w: 0.24, back: '#4B4F58', side: '#7C808A', tail: 0.4, beak: true },
  };
  /* A fish from above, nose along +x. wag moves the tail. */
  function fish(c, kind, x, y, h, len, wag, still) {
    const k = LOOK[kind], n = len / 2, w = len * k.w / 2, s = Math.sin(wag) * len * 0.09;
    const body = () => { c.beginPath(); c.moveTo(n, 0); c.bezierCurveTo(n * 0.7, -w * 1.25, -n * 0.1, -w * 1.2, -n * 0.62, -w * 0.22 + s); c.lineTo(-n * 0.62, w * 0.22 + s); c.bezierCurveTo(-n * 0.1, w * 1.2, n * 0.7, w * 1.25, n, 0); c.fill(); };
    const tail = () => { const e = s * 2.1; c.beginPath(); c.moveTo(-n * 0.55, s); c.lineTo(-n, -w * 0.9 + e); c.lineTo(-n + n * 0.32 * k.tail, e); c.lineTo(-n, w * 0.9 + e); c.fill(); };
    c.save(); c.translate(x, y);
    if (!still) { c.save(); c.translate(5, 9); c.rotate(h); c.fillStyle = 'rgba(12,32,28,.26)'; body(); tail(); c.restore(); }
    c.rotate(h); c.fillStyle = k.back; tail();
    // side fins
    c.beginPath(); c.moveTo(n * 0.4, -w * 0.7); c.lineTo(n * 0.02, -w * 1.75); c.lineTo(n * 0.1, -w * 0.7); c.moveTo(n * 0.4, w * 0.7); c.lineTo(n * 0.02, w * 1.75); c.lineTo(n * 0.1, w * 0.7); c.fill();
    if (k.beak) { c.lineWidth = w * 0.42; c.strokeStyle = k.side; c.lineCap = 'round'; c.beginPath(); c.moveTo(n * 0.85, 0); c.lineTo(n * 1.3, 0); c.stroke(); }
    c.fillStyle = k.side; body(); c.save(); c.scale(0.96, 0.55); c.fillStyle = k.back; body(); c.restore();
    if (k.bars) { c.strokeStyle = k.bars; c.lineWidth = Math.max(1.2, len * 0.045); for (const q of [0.3, 0.02, -0.26]) { c.beginPath(); c.moveTo(n * q, -w * 0.72); c.lineTo(n * q, w * 0.72); c.stroke(); } }
    if (k.scales) { c.fillStyle = '#E39A84'; for (let i = 0; i < 6; i++) for (const j of [-1, 1]) { c.beginPath(); c.arc(n * (0.42 - i * 0.16), j * w * 0.55, 1.3, 0, 7); c.fill(); } }
    if (k.whisk) { c.strokeStyle = k.back; c.lineWidth = 1.2; c.beginPath(); c.moveTo(n * 0.9, -w * 0.4); c.quadraticCurveTo(n * 1.2, -w * 1.6, n * 0.8, -w * 2.4); c.moveTo(n * 0.9, w * 0.4); c.quadraticCurveTo(n * 1.2, w * 1.6, n * 0.8, w * 2.4); c.stroke(); }
    const e = Math.max(1, len * 0.026); for (const j of [-1, 1]) dot(c, n * 0.7, j * w * 0.55, e, '#141210');
    c.restore();
  }

  /* 24 spokes from the middle of a net out to its rim. */
  function spokes(h, m) {
    const out = []; for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
      h.forEach((p, j) => { const q = h[(j + 1) % h.length], ex = q[0] - p[0], ey = q[1] - p[1], d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) return; const px = p[0] - m[0], py = p[1] - m[1], t = (px * ey - py * ex) / d, u = (px * dy - py * dx) / d; if (t > 0 && u >= -0.001 && u <= 1.001) best = Math.max(best, t); });
      out.push([dx * best, dy * best]);
    } return out;
  }
  function net(c, sp, x, y, k, alpha, col = C.net) {
    const ring = (q) => { c.beginPath(); sp.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * k * q, y + b * k * q)); c.closePath(); };
    c.globalAlpha = alpha * 0.16; c.fillStyle = col; ring(1); c.fill(); c.strokeStyle = col; c.lineWidth = 1; c.globalAlpha = alpha * 0.6;
    for (const q of [0.2, 0.4, 0.6, 0.8]) { ring(q); c.stroke(); }
    c.beginPath(); for (const [a, b] of sp) { c.moveTo(x, y); c.lineTo(x + a * k, y + b * k); } c.stroke();
    c.globalAlpha = alpha; c.lineWidth = 2; ring(1); c.stroke(); for (const [a, b] of sp) dot(c, x + a * k, y + b * k, 2.6, C.turmeric); c.globalAlpha = 1;
  }

  /* The front of the boat, black with alkatra, runs along the bottom of the screen. */
  function deck(c, y, h) {
    c.fillStyle = 'rgba(12,32,28,.3)'; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(180, y - 26, 360, y); c.lineTo(360, y + 9); c.lineTo(0, y + 9); c.fill();
    c.fillStyle = C.tar; c.beginPath(); c.moveTo(0, y + 7); c.quadraticCurveTo(180, y - 17, 360, y + 7); c.lineTo(360, y + h); c.lineTo(0, y + h); c.fill();
    c.strokeStyle = C.turmeric; c.lineWidth = 3; c.beginPath(); c.moveTo(0, y + 12); c.quadraticCurveTo(180, y - 12, 360, y + 12); c.stroke();
    c.strokeStyle = C.seam; c.lineWidth = 1.5; for (let q = y + 38; q < y + h; q += 26) { c.beginPath(); c.moveTo(0, q); c.lineTo(360, q); c.stroke(); }
  }
  /* A khaloi, the bamboo fish basket. pile: the latest catch lying in it. */
  function basket(c, x, y, pile) {
    c.fillStyle = '#5C431F'; c.beginPath(); c.ellipse(x, y, 34, 25, 0, 0, 7); c.fill(); c.save(); c.beginPath(); c.ellipse(x, y, 30, 21, 0, 0, 7); c.clip(); c.fillStyle = '#2A1D0D'; c.fillRect(x - 34, y - 25, 68, 50);
    pile.forEach((p) => fish(c, p.kind, x + p.x, y + p.y, p.h, Math.min(38, L.KINDS[p.kind].len), 0, true)); c.restore();
    c.strokeStyle = '#C79A4E'; c.lineWidth = 5; c.setLineDash([7, 2.5]); c.beginPath(); c.ellipse(x, y, 32, 23, 0, 0, 7); c.stroke(); c.setLineDash([]);
  }
  /* Darkness with holes where the lamps shine. */
  let dark = null;
  function night(c, H, lamps, px) {
    if (!dark) dark = document.createElement('canvas'); const w = 180, h = Math.round(H / 2); if (dark.width !== w || dark.height !== h) { dark.width = w; dark.height = h; }
    const d = dark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h); d.fillStyle = 'rgba(8,14,26,.86)'; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out';
    for (const l of lamps) { const g = d.createRadialGradient(l.x / 2, l.y / 2, 8, l.x / 2, l.y / 2, l.r / 2); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(0, 0, w, h); }
    c.drawImage(dark, 0, 0, 360, H);
    for (const l of lamps) { dot(c, l.x, l.y, 9, 'rgba(255,214,120,.45)'); dot(c, l.x, l.y, 6, '#6B2D1C'); dot(c, l.x, l.y, 3.6, '#FFE3A0'); }
  }
  return { C, dot, water, ripples, post, fish, spokes, net, deck, basket, night };
})();
