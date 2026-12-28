/* Drawing only. Flat cut-paper shapes, no outlines. World is 400 units wide. */
const Art = (() => {
  const NIGHT = '#2B1838', PAPER = '#FFF6E3', PINK = '#D81E5B', GOLD = '#F2A93B', TAU = Math.PI * 2;
  const FONT = '"Noto Sans Bengali","Nirmala UI",sans-serif', SERIF = '"Noto Serif Bengali","Nirmala UI",serif';
  let x;
  const hex = (c, i) => parseInt(c.substr(i, 2), 16);
  const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(hex(a, i) * (1 - k) + hex(b, i) * k).toString(16).padStart(2, '0')).join('');
  const ramp = (cs, p) => { const n = cs.length - 1, i = Math.min(n - 1, Math.floor(p * n)); return mix(cs[i], cs[i + 1], p * n - i); };
  const poly = (pts, fill) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fillStyle = fill; x.fill(); };
  const disc = (a, b, r, fill) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fillStyle = fill; x.fill(); };
  const rect = (a, b, w, h, fill) => { x.fillStyle = fill; x.fillRect(a, b, w, h); };
  const line = (pts, col, w) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
  function text(s, a, b, size, col, align, edge, serif) {
    x.font = '700 ' + size + 'px ' + (serif ? SERIF : FONT); x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (edge) { x.lineWidth = size * 0.28; x.strokeStyle = edge; x.strokeText(s, a, b); }
    x.fillStyle = col; x.fillText(s, a, b);
  }
  const night = (p) => p > 0.6;

  /* Old Dhaka rooftops: tanks, stair rooms, wires, domes. */
  function roofs(W, base, H, fill, lit, seed, tall) {
    let s = seed, a = -10; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    while (a < W) {
      const w = 48 + rnd() * 44, h = tall * (0.45 + rnd() * 0.55), y = base - h, k = Math.floor(rnd() * 5);
      rect(a, y, w + 1, H - y, fill); rect(a - 2, y, w + 4, 5, fill);
      if (k === 0) { rect(a + 8, y - 20, 20, 16, fill); rect(a + 10, y - 5, 3, 6, fill); rect(a + 23, y - 5, 3, 6, fill); rect(a + 13, y - 23, 10, 3, fill); }
      if (k === 1) { rect(a + w - 30, y - 26, 26, 28, fill); rect(a + w - 33, y - 28, 32, 4, fill); }
      if (k === 2) { x.beginPath(); x.arc(a + w / 2, y, 17, Math.PI, 0); x.fillStyle = fill; x.fill(); rect(a + w / 2 - 1.2, y - 30, 2.4, 14, fill); }
      if (k === 3) { rect(a + 14, y - 34, 2, 36, fill); for (let i = 0; i < 4; i++) rect(a + 5 + i * 1.5, y - 32 + i * 6, 20 - i * 3, 1.6, fill); }
      if (k === 4) { rect(a + 6, y - 18, 2, 18, fill); rect(a + w - 8, y - 18, 2, 18, fill); rect(a + 6, y - 17, w - 14, 1.2, fill); for (let i = 0; i < 3; i++) rect(a + 11 + i * 11, y - 17, 8, 9 + (i % 2) * 4, fill); }
      if (lit) for (let r = 0; r < 4; r++) for (let c = 0; c < Math.floor(w / 15); c++) if (rnd() < 0.55) rect(a + 7 + c * 14, y + 16 + r * 22, 6, 9, lit);
      a += w + (rnd() < 0.3 ? 5 : 0);
    }
  }

  /* Everything that stays still during a round; painted once to its own canvas. */
  function scenery(ctx, W, H, p) {
    x = ctx;
    const g = x.createLinearGradient(0, 0, 0, H - 110);
    g.addColorStop(0, ramp(['#5FB7B5', '#4C8FA6', '#5A4C8C', '#241B4A', '#150F33'], p));
    g.addColorStop(0.6, ramp(['#CFE3C2', '#F6C777', '#EE7B51', '#6B3470', '#2C1F55'], p));
    g.addColorStop(1, ramp(['#F9E3AC', '#F9A65A', '#D9476A', '#A23C74', '#4A2C6B'], p));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (p < 0.62) disc(300, 190 + p * (H - 420), 34, ramp(['#FFF3C9', '#FFE39A', '#FFC56B'], p / 0.62));
    if (night(p)) { let s = 7; for (let i = 0; i < 46; i++) { s = (s * 9301 + 49297) % 233280; const a = (s / 233280) * W; s = (s * 9301 + 49297) % 233280; disc(a, (s / 233280) * H * 0.55, 0.6 + (i % 3) * 0.4, '#E9DDF5'); } }
    const lit = night(p) ? '#F7C35F' : null;
    roofs(W, H - 150, H, ramp(['#B9BE9C', '#D98A5E', '#A5446B', '#4B2A63', '#2E1D50'], p), null, 11, 95);
    roofs(W, H - 108, H, ramp(['#7E8C80', '#A85A54', '#6F2F5E', '#341E4E', '#211540'], p), lit, 47, 62);
    // Our own roof
    const roof = ramp(['#7A2E3F', '#6E2540', '#4F1C40', '#2B1838', '#22122F'], p);
    rect(0, H - 52, W, 52, roof); rect(0, H - 58, W, 8, mix(roof, '#FFFFFF', 0.12));
    for (let i = 0; i < 21; i++) rect(i * 20 + 3, H - 48, 11, 22, mix(roof, '#000000', 0.22));
    if (night(p)) { // strings of party lights
      const cs = [GOLD, '#EF5D7F', '#6FD0C0'];
      for (let i = 0; i <= 24; i++) { const a = (i / 24) * W, k = (a % 200) / 200; disc(a, H - 70 + Math.sin(k * Math.PI) * 16, 2.6, cs[i % 3]); }
    }
  }

  function flyer(a, b, p, lean) {
    const c = night(p) ? '#120A1D' : NIGHT;
    x.save(); x.translate(a, b); x.lineCap = 'round';
    line([[-22, 46], [-15, 22]], c, 8); line([[-6, 46], [-12, 22]], c, 8);
    poly([[-23, 26], [-5, 26], [-6, -4], [-21, -4]], PINK); disc(-14, -14, 9, c);
    x.beginPath(); x.arc(-14, -17, 9, Math.PI * 0.95, Math.PI * 2.05); x.fillStyle = GOLD; x.fill();
    line([[-20, 2], [-6, 10], [0, 1]], c, 5); line([[-8, 2], [2, 6 - lean * 3], [5, -2]], c, 5);
    line([[-5, 5], [12, -3]], '#C98B4B', 3.5); line([[-1, 3], [8, -1]], PAPER, 9); // spool
    x.restore();
  }

  const COLS = [['#E8452C', '#FFF1D0'], ['#1C5FB0', '#FFD34D'], ['#1E8C5A', '#FFF1D0'], ['#6B3FA0', '#FF9DB5'], ['#F5B21F', '#A5243D'], ['#FFF1D0', '#1D2A5B']];
  function kite(a, b, o) {
    const s = o.size || 1, [c1, c2] = o.mine ? [PINK, PAPER] : COLS[o.look];
    x.save(); x.translate(a, b); x.rotate(o.rot || 0); x.scale(s, s);
    if (o.boss) for (let i = 0; i < 6; i++) poly([[-5 + Math.sin(o.t * 4 - i * 0.7) * (3 + i), 24 + i * 11], [5 + Math.sin(o.t * 4 - i * 0.7) * (3 + i), 24 + i * 11], [Math.sin(o.t * 4 - i * 0.7) * (3 + i), 34 + i * 11]], i % 2 ? c1 : c2);
    poly([[0, 14], [8, 30], [-8, 30]], c2);
    const shape = [[0, -24], [22, 0], [0, 23], [-22, 0]];
    poly(shape, c1); x.save(); x.clip();
    if (o.mine) { poly([[0, -24], [22, 0], [0, 0]], NIGHT); poly([[0, 23], [-22, 0], [0, 0]], NIGHT); disc(0, 0, 6.5, c2); }
    else if (o.boss) { disc(-8, -1, 6, c2); disc(8, -1, 6, c2); disc(-7, 0, 2.6, NIGHT); disc(7, 0, 2.6, NIGHT); poly([[-7, 9], [7, 9], [0, 16]], c2); }
    else if (o.look % 6 === 0) { disc(0, -1, 10, c2); disc(4, -4, 9, c1); }
    else if (o.look === 1) rect(-24, 0, 48, 30, c2);
    else if (o.look === 2) { rect(-24, -4, 48, 7, c2); rect(-3.5, -26, 7, 50, c2); }
    else if (o.look === 3) poly([[-22, 0], [0, -24], [0, 23]], c2);
    else if (o.look === 4) { disc(-8, 0, 5, c2); disc(8, 0, 5, c2); }
    else { rect(-24, -9, 48, 5, c2); rect(-24, 2, 48, 5, c2); }
    x.restore();
    line([[0, -24], [0, 23]], 'rgba(43,24,56,.45)', 1.2);
    x.beginPath(); x.moveTo(-22, 0); x.quadraticCurveTo(0, -17, 22, 0); x.lineWidth = 1.2; x.stroke();
    x.restore();
  }

  function crow(a, b, dir, t) {
    x.save(); x.translate(a, b); x.scale(dir, 1); const f = Math.sin(t * 13) * 13;
    x.beginPath(); x.ellipse(0, 0, 13, 5.5, 0, 0, TAU); x.fillStyle = '#17101F'; x.fill();
    disc(12, -3, 5, '#17101F'); poly([[16, -5], [24, -2], [16, 0]], '#4A4352'); poly([[-10, -2], [-23, -4], [-21, 4]], '#17101F');
    poly([[-6, -2], [7, -2], [-6, -f - 4]], '#33283F'); x.restore();
  }
  function use(ctx) { x = ctx; }
  return { use, scenery, flyer, kite, crow, text, line, disc, rect, poly, night, NIGHT, PAPER, PINK, GOLD, TAU };
})();
