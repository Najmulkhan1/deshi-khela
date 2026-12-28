/* Drawing only. World is 400 units wide; height follows the screen. */
const Art = (() => {
  const INK = '#2B1D16', PAPER = '#FFF4DC', RED = '#C8402F', TEAL = '#1F6F64', YELLOW = '#F2B632', WOOD = '#A9693A';
  const FONT = '"Noto Sans Bengali","Nirmala UI",sans-serif';
  const TAU = Math.PI * 2;
  let x; // current 2d context

  const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const ramp = (cs, p) => { const n = cs.length - 1, i = Math.min(n - 1, Math.floor(p * n)); return mix(cs[i], cs[i + 1], p * n - i); };
  function paint(fill, w) { if (fill) { x.fillStyle = fill; x.fill(); } if (w !== 0) { x.lineWidth = w || 2.5; x.strokeStyle = INK; x.stroke(); } }
  function rr(a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function box(a, b, w, h, r, fill, lw) { rr(a, b, w, h, r); paint(fill, lw); }
  function oval(a, b, rx, ry, fill, lw) { x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, TAU); paint(fill, lw); }
  function poly(pts, fill, lw) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); paint(fill, lw); }
  function line(pts, col, w) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
  function text(s, a, b, size, col, align, outline) {
    x.font = '700 ' + size + 'px ' + FONT; x.textAlign = align || 'center'; x.textBaseline = 'middle';
    if (outline) { x.lineWidth = 5; x.strokeStyle = outline; x.strokeText(s, a, b); }
    x.fillStyle = col || INK; x.fillText(s, a, b);
  }
  const at = (a, b, s, fn) => { x.save(); x.translate(a, b); x.scale(s, s); fn(); x.restore(); };

  /* Items: drawn about their centre, roughly 40 units tall at scale 1. */
  const TEA = { rong: ['#A63E17', '#C9622E'], dudh: ['#C58B52', '#E5BD88'], cold: ['#8A8178', '#A79E94'] };
  function glass(kind, level) {
    const top = -18, bot = 18, wt = 14, wb = 10;
    poly([[-wt, top], [wt, top], [wb, bot], [-wb, bot]], '#F3FAF7', 0);
    if (level > 0) {
      const y = bot - 3 - 25 * level, w = wb + (wt - wb) * ((bot - y) / 36) - 1.5;
      poly([[-w, y], [w, y], [wb - 1, bot - 2.5], [-wb + 1, bot - 2.5]], TEA[kind][0], 0);
      x.fillStyle = TEA[kind][1]; x.fillRect(-w, y, w * 2, 3.5);
    }
    line([[-7, -10], [-5.5, 10]], 'rgba(255,255,255,.55)', 2.5);
    poly([[-wt, top], [wt, top], [wb, bot], [-wb, bot]], null, 2.5);
  }
  function biscuit() {
    x.save(); x.rotate(-0.18);
    box(-17, -9, 30, 22, 5, '#C98A3C'); box(-14, -14, 30, 22, 5, '#EBB765');
    x.fillStyle = '#A86A28';
    for (const [a, b] of [[-6, -8], [1, -8], [8, -8], [-6, 1], [1, 1], [8, 1]]) { x.beginPath(); x.arc(a, b, 1.6, 0, TAU); x.fill(); }
    x.restore();
  }
  function item(kind, a, b, s, level, cold) { at(a, b, s, () => (kind === 'biscuit' ? biscuit() : glass(cold ? 'cold' : kind, level === undefined ? 1 : level))); }
  function steam(a, b, t, s) {
    x.lineCap = 'round';
    for (let i = -1; i <= 1; i += 2) {
      const k = (t * 0.7 + (i > 0 ? 0.5 : 0)) % 1;
      x.globalAlpha = Math.sin(k * Math.PI) * 0.75; x.strokeStyle = '#FFFFFF'; x.lineWidth = 2.5 * s; x.beginPath();
      const y = b - k * 14 * s, c = a + i * 5 * s;
      x.moveTo(c, y); x.quadraticCurveTo(c + 5 * s, y - 5 * s, c, y - 10 * s); x.stroke();
    }
    x.globalAlpha = 1;
  }

  function street(W, H, floor, p, t) {
    const g = x.createLinearGradient(0, 0, 0, floor);
    g.addColorStop(0, ramp(['#8CCBD6', '#6FBFD6', '#E58B52', '#2E3358'], p));
    g.addColorStop(1, ramp(['#FBE3B0', '#DDF0E4', '#FBC777', '#A8615C'], p));
    x.fillStyle = g; x.fillRect(0, 0, W, floor);
    const a = Math.PI * (1.08 - p * 1.16), hy = floor - 90;
    if (p < 0.97) oval(200 + Math.cos(a) * 170, hy - Math.sin(a) * (hy - 90), 20, 20, ramp(['#FFE08A', '#FFF3B8', '#FF9A4A', '#E2553A'], p), 0);
    // Houses and trees across the road.
    const far = ramp(['#A9C2A6', '#9CC0A8', '#B3775A', '#3E3A57'], p), near = ramp(['#5E9468', '#4F9264', '#7A5A44', '#2A2F45'], p);
    x.fillStyle = far;
    for (const [bx, bw, bh] of [[-5, 62, 150], [66, 48, 105], [122, 70, 178], [204, 46, 122], [258, 74, 160], [340, 70, 118]]) x.fillRect(bx, floor - bh, bw, bh);
    x.fillStyle = p > 0.72 ? '#FFD36B' : 'rgba(255,255,255,.28)';
    for (const [wx, wy] of [[10, 135], [34, 135], [10, 108], [134, 160], [158, 160], [158, 132], [134, 105], [272, 142], [298, 142], [298, 114], [352, 100]]) x.fillRect(wx, floor - wy, 12, 14);
    x.fillStyle = near;
    for (const [tx, r] of [[20, 34], [98, 27], [196, 31], [250, 24], [330, 36], [388, 28]]) { x.beginPath(); x.arc(tx, floor - 62, r, 0, TAU); x.arc(tx + r * 0.8, floor - 50, r * 0.75, 0, TAU); x.fill(); }
    x.fillStyle = ramp(['#C9A77C', '#C2A583', '#9A6A4E', '#40384C'], p); x.fillRect(0, floor - 46, W, 46);
    rickshaw(((t * 34) % 760) - 130, floor - 18);
  }
  function rickshaw(a, b) {
    if (a > 480) return;
    at(a, b, 0.95, () => {
      const wheel = (cx) => { oval(cx, 0, 15, 15, null, 3); line([[cx - 14, 0], [cx + 14, 0]], INK, 1); line([[cx, -14], [cx, 14]], INK, 1); };
      wheel(-28); wheel(46);
      line([[-20, -8], [18, -8], [46, 0], [40, -34], [32, -36]], INK, 3); line([[18, -8], [40, -28]], INK, 3);
      poly([[-48, -14], [-4, -14], [-4, -28], [-48, -34]], RED, 2);
      x.beginPath(); x.moveTo(-50, -30); x.quadraticCurveTo(-52, -70, -14, -64); x.lineTo(-6, -58); x.quadraticCurveTo(-34, -56, -34, -30); x.closePath(); paint(YELLOW, 2);
      poly([[8, -28], [20, -30], [28, -56], [16, -58]], '#3F6FA8', 2); oval(24, -66, 8, 8, '#8C5A38', 2);
      line([[24, -50], [36, -38]], '#8C5A38', 4); line([[16, -28], [26, -10]], '#8C5A38', 5);
    });
  }

  function shopFrame(W, H, floor, p, t) {
    // Bamboo posts
    for (const px of [-7, W - 9]) {
      box(px, 40, 16, floor - 40, 3, '#C79A4B', 2.5);
      for (let y = 100; y < floor; y += 74) line([[px, y], [px + 16, y]], INK, 2);
    }
    // Hanging stock, between the customers
    const sway = Math.sin(t * 1.3) * 2;
    line([[136, 60], [136 + sway, 92]], INK, 2);
    for (let i = 0; i < 5; i++) { x.beginPath(); const bx = 136 + sway + (i - 2) * 7; x.moveTo(136 + sway, 88); x.quadraticCurveTo(bx - 3 + (i - 2) * 3, 104, bx, 122); x.lineWidth = 11; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke(); x.lineWidth = 6.5; x.strokeStyle = YELLOW; x.stroke(); }
    for (let i = 0; i < 3; i++) { box(252 - sway * 0.6 * i * 0.5, 66 + i * 23, 22, 21, 2, [RED, '#3F8F5B', '#3F6FA8'][i], 2); oval(263 - sway * 0.3 * i, 76 + i * 23, 5, 5, YELLOW, 0); }
    // Bulb
    line([[200, 58], [200, 84]], INK, 2.5);
    if (p > 0.6) { x.globalAlpha = Math.min(1, (p - 0.6) * 4) * 0.28; oval(200, 95, 62, 62, '#FFE08A', 0); oval(200, 95, 34, 34, '#FFE08A', 0); x.globalAlpha = 1; }
    box(194, 80, 12, 9, 2, '#5B4636', 2); oval(200, 97, 9, 10, p > 0.6 ? '#FFE98F' : '#EFF5EF', 2);
    // Corrugated tin roof, carries the status bar
    x.fillStyle = '#8E9A98'; x.fillRect(0, 0, W, 56);
    for (let i = 0; i < W; i += 16) { x.fillStyle = '#A9B5B2'; x.fillRect(i, 0, 7, 56); }
    x.fillStyle = '#B5653A'; x.globalAlpha = 0.45; x.fillRect(32, 34, 23, 22); x.fillRect(224, 40, 39, 16); x.fillRect(336, 30, 16, 26); x.globalAlpha = 1;
    x.beginPath(); x.moveTo(0, 56); for (let i = 0; i < W; i += 16) x.quadraticCurveTo(i + 8, 66, i + 16, 56);
    x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
  }

  function sign(cy) {
    for (const a of [110, 290]) line([[a, 58], [a, cy - 30]], INK, 2.5);
    box(78, cy - 32, 244, 64, 6, TEAL, 3); rr(84, cy - 26, 232, 52, 4); x.lineWidth = 2; x.strokeStyle = YELLOW; x.stroke();
    text('টং দোকান', 200, cy - 6, 27, PAPER); text('গরম চা, মচমচে বিস্কুট', 200, cy + 16, 12.5, YELLOW);
  }

  const LOOKS = [
    { skin: '#9A6440', shirt: '#EDE6D6', hair: '#2B1D16', cap: true, beard: '#E8E3DA' },
    { skin: '#B57A50', shirt: '#C8402F', hair: '#3A2418', orna: '#F2B632', long: true },
    { skin: '#8A5636', shirt: '#4B7FB3', hair: '#2B1D16', tache: true, gamcha: true },
    { skin: '#C08A5E', shirt: '#F2B632', hair: '#2B1D16', glasses: true },
    { skin: '#A56D46', shirt: '#7C4B86', hair: '#2B1D16', hijab: '#2F8577' },
    { skin: '#94603C', shirt: '#5E8F4E', hair: '#C9C2B8', tache: true, grey: true },
  ];
  /* Origin: where the customer meets the counter. mood 1 calm .. 0 furious */
  function person(look, mood, happy, t) {
    const L = LOOKS[look], breathe = Math.sin(t * 2.2 + look) * 1.2;
    if (L.long) { x.beginPath(); x.moveTo(-31, -118); x.quadraticCurveTo(-36, -158, 0, -158); x.quadraticCurveTo(36, -158, 31, -118); x.lineTo(33, -66); x.lineTo(-33, -66); x.closePath(); paint(L.hair); }
    x.beginPath(); x.moveTo(-50, 4); x.quadraticCurveTo(-52, -66 + breathe, -22, -74 + breathe); x.lineTo(22, -74 + breathe); x.quadraticCurveTo(52, -66 + breathe, 50, 4); x.closePath(); paint(L.shirt);
    line([[-33, -36], [-31, 4]], INK, 2); line([[33, -36], [31, 4]], INK, 2);
    if (!L.orna && !L.hijab) { poly([[-13, -75 + breathe], [13, -75 + breathe], [0, -54 + breathe]], L.skin, 2); line([[0, -54], [0, 0]], 'rgba(43,29,22,.4)', 2); }
    x.translate(0, breathe * 0.6);
    box(-9, -92, 18, 20, 5, L.skin, 0);
    if (L.orna) { x.beginPath(); x.moveTo(-30, -72); x.quadraticCurveTo(0, -46, 30, -72); x.lineTo(24, -34); x.quadraticCurveTo(0, -22, -26, -46); x.closePath(); paint(L.orna, 2.5); }
    if (L.gamcha) { for (const s of [-1, 1]) { poly([[s * 10, -78], [s * 27, -74], [s * 28, -18], [s * 13, -18]], RED, 2.5); for (let y = -62; y < -20; y += 12) line([[s * 12, y], [s * 27, y]], PAPER, 2); } }
    if (L.hijab) { x.beginPath(); x.moveTo(-34, -62); x.quadraticCurveTo(-42, -154, 0, -155); x.quadraticCurveTo(42, -154, 34, -62); x.quadraticCurveTo(0, -44, -34, -62); x.closePath(); paint(L.hijab); }
    else { oval(-28, -112, 6, 8, L.skin); oval(28, -112, 6, 8, L.skin); }
    const face = happy ? L.skin : mix(L.skin, '#C8402F', Math.max(0, 0.5 - mood) * 0.9);
    oval(0, -114, L.hijab ? 24 : 28, L.hijab ? 27 : 31, face);
    if (L.beard) { x.beginPath(); x.moveTo(-26, -108); x.quadraticCurveTo(-24, -72, 0, -70); x.quadraticCurveTo(24, -72, 26, -108); x.quadraticCurveTo(12, -98, 0, -100); x.quadraticCurveTo(-12, -98, -26, -108); x.closePath(); paint(L.beard, 2.5); }
    if (L.cap) { x.beginPath(); x.moveTo(-28, -126); x.quadraticCurveTo(-26, -153, 0, -153); x.quadraticCurveTo(26, -153, 28, -126); x.quadraticCurveTo(0, -136, -28, -126); x.closePath(); paint('#FFFDF5'); }
    else if (!L.hijab) { x.beginPath(); x.moveTo(-29, -114); x.quadraticCurveTo(-34, -152, 2, -151); x.quadraticCurveTo(34, -148, 29, -114); x.quadraticCurveTo(22, -132, 6, -132); x.quadraticCurveTo(-18, -130, -29, -114); x.closePath(); paint(L.hair); }
    // Face
    const angry = !happy && mood < 0.35, blink = (t * 0.6 + look * 0.37) % 1 > 0.96;
    x.lineCap = 'round';
    if (happy) for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 10, -112, 4.5, Math.PI, 0); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
    else for (const s of [-1, 1]) { if (blink) line([[s * 10 - 4, -114], [s * 10 + 4, -114]], INK, 2.5); else oval(s * 10, -114, 3.2, 4.2, INK, 0); }
    for (const s of [-1, 1]) line([[s * 5, angry ? -120 : -124], [s * 16, angry ? -127 : -124]], L.grey ? '#8F877C' : INK, 3);
    if (L.glasses) { oval(-10, -114, 8.5, 8.5, null, 2.5); oval(10, -114, 8.5, 8.5, null, 2.5); }
    line([[0, -110], [3, -103], [-1, -102]], 'rgba(43,29,22,.55)', 2);
    if (L.tache) { x.beginPath(); x.moveTo(-12, -96); x.quadraticCurveTo(0, -105, 12, -96); x.quadraticCurveTo(0, -98, -12, -96); x.closePath(); paint(L.grey ? '#C9C2B8' : INK, 1.5); }
    x.beginPath();
    if (happy) { x.arc(0, -96, 8, 0, Math.PI); x.closePath(); paint('#7A2418', 2.5); }
    else { const c = angry ? -7 : mood > 0.65 ? 5 : 0; x.moveTo(-8, -91 - c * 0.3); x.quadraticCurveTo(0, -91 + c, 8, -91 - c * 0.3); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
  }

  function bubble(cx, top, order, mood) {
    const w = order.length * 37 + 14, h = 62, a = cx - w / 2;
    poly([[cx - 8, top + h - 2], [cx + 8, top + h - 2], [cx, top + h + 10]], '#FFFDF5');
    box(a, top, w, h, 10, '#FFFDF5');
    x.fillStyle = '#FFFDF5'; x.fillRect(cx - 6.5, top + h - 4, 13, 4);
    order.forEach((o, i) => {
      const ix = a + 7 + 37 * i + 18.5;
      x.globalAlpha = o.done ? 0.28 : 1; item(o.item, ix, top + 25, 0.9); x.globalAlpha = 1;
      if (o.done) { x.lineCap = 'round'; x.lineJoin = 'round'; line([[ix - 9, top + 25], [ix - 3, top + 32], [ix + 10, top + 16]], '#2E8B4F', 5); }
    });
    box(a + 9, top + 48, w - 18, 7, 3.5, '#E3D5BA', 0);
    if (mood > 0.03) box(a + 9, top + 48, Math.max(7, (w - 18) * mood), 7, 3.5, mood > 0.6 ? '#3F9C5A' : mood > 0.35 ? '#E8A62A' : RED, 0);
  }

  function counter(W, H, y) {
    x.fillStyle = '#C98B54'; x.fillRect(0, y, W, H - y);
    x.strokeStyle = 'rgba(94,52,24,.35)'; x.lineWidth = 2;
    for (let i = y + 48; i < H; i += 46) line([[0, i], [W, i]], 'rgba(94,52,24,.4)', 2);
    for (const [a, b, l] of [[30, 24, 70], [250, 34, 90], [120, 118, 60], [300, 162, 60], [16, 210, 80], [210, 252, 90]]) line([[a, y + b], [a + l, y + b + 1]], 'rgba(94,52,24,.22)', 2);
    x.fillStyle = WOOD; x.fillRect(0, y, W, 13); line([[0, y], [W, y]], INK, 3); line([[0, y + 13], [W, y + 13]], INK, 2.5);
  }
  function tray(r, slots, t, pourLen) {
    box(r.x, r.y, r.w, r.h, 16, '#D9DEDA', 3); box(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 11, '#BFC8C4', 2);
    const sw = r.w / slots.length;
    slots.forEach((s, i) => {
      const cx = r.x + sw * (i + 0.5), cy = r.y + r.h / 2;
      if (!s) { x.setLineDash([5, 5]); x.beginPath(); x.ellipse(cx, cy + 12, 20, 9, 0, 0, TAU); x.lineWidth = 2; x.strokeStyle = 'rgba(43,29,22,.3)'; x.stroke(); x.setLineDash([]); return; }
      const cold = s.state === 'cold', pop = s.state === 'ready' ? 1 + Math.max(0, 0.16 - s.t) : 1;
      item(s.item, cx, cy, 1.32 * pop, s.state === 'pour' ? Math.min(1, s.t / pourLen) : 1, cold);
      if (cold) text('ঠান্ডা', cx, cy + 1, 14, PAPER, 'center', INK);
      else if (s.item !== 'biscuit' && s.state === 'ready') steam(cx, cy - 26, t + i, 0.9);
    });
  }
  function kettle(cx, cy, colour, st, cfg, t, down) {
    const boiling = st.boil > 0;
    at(cx, cy + (down ? 3 : 0), 1, () => {
      // Clay stove and fire
      poly([[-46, 58], [-38, 24], [38, 24], [46, 58]], '#A5583A', 3);
      x.beginPath(); x.arc(0, 58, 19, Math.PI, 0); x.closePath(); paint('#3A1A12', 2.5);
      const f = 1 + Math.sin(t * 11 + cx) * 0.14, big = boiling ? 1.35 : 0.95;
      x.beginPath(); x.moveTo(-10, 57); x.quadraticCurveTo(-9, 48, 0, 57 - 17 * f * big); x.quadraticCurveTo(9, 48, 10, 57); x.closePath(); paint('#F0822E', 0);
      x.beginPath(); x.moveTo(-5, 57); x.quadraticCurveTo(-4, 52, 0, 57 - 9 * f * big); x.quadraticCurveTo(4, 52, 5, 57); x.closePath(); paint('#FFD95A', 0);
      x.save();
      if (boiling) x.translate(Math.sin(t * 40) * 0.9, 0);
      if (st.pour > 0) { x.translate(-6, -8); x.rotate(-0.2); }
      x.beginPath(); x.arc(0, -8, 32, Math.PI * 1.12, Math.PI * 1.88); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#6B4A34'; x.stroke();
      poly([[-28, 6], [-50, -14], [-44, -19], [-22, -8]], colour, 3);
      x.beginPath(); x.moveTo(-34, 22); x.quadraticCurveTo(-38, -14, -14, -18); x.lineTo(14, -18); x.quadraticCurveTo(38, -14, 34, 22); x.closePath(); paint(colour, 3);
      x.globalAlpha = 0.4; line([[-22, 14], [-20, -4]], '#fff', 5); x.globalAlpha = 1;
      box(-16, -24, 32, 8, 4, mix(colour, '#2B1D16', 0.18), 2.5); oval(0, -27, 5, 4, INK, 0);
      // Cups left
      for (let i = 0; i < cfg.kettleCups; i++) oval(-13.5 + i * 9, 11, 3.2, 3.2, i < st.cups ? YELLOW : 'rgba(43,29,22,.45)', 0);
      x.restore();
      if (boiling) { steam(-46, -22, t, 1.3); box(-34, 28, 68, 9, 4, PAPER, 2); box(-32, 30, Math.max(5, 64 * (1 - st.boil / cfg.boil)), 5, 2.5, YELLOW, 0); }
    });
  }
  function jar(cx, cy, down) {
    at(cx, cy + (down ? 3 : 0), 1, () => {
      box(-38, -20, 76, 78, 13, '#E9F3EE', 3);
      x.save(); rr(-36, -18, 72, 74, 11); x.clip();
      for (const [a, b] of [[-20, 46], [4, 48], [26, 44], [-24, 27], [0, 29], [22, 25], [-12, 10], [14, 9]]) at(a, b, 0.78, biscuit);
      x.restore();
      line([[-28, -8], [-28, 38]], 'rgba(255,255,255,.7)', 5);
      box(-34, -36, 68, 17, 5, RED, 3);
    });
  }
  function label(cx, y, name, price) { text(name, cx, y, 17, INK); text(price, cx, y + 20, 15, '#6A2E17'); }

  function heart(cx, cy, full) { at(cx, cy, 1, () => { x.beginPath(); x.moveTo(0, 8); x.bezierCurveTo(-15, -3, -8, -13, 0, -5); x.bezierCurveTo(8, -13, 15, -3, 0, 8); x.closePath(); paint(full ? '#E0452F' : '#6E6660', 2.5); }); }
  function hud(moneyText, lives, maxLives, p) {
    box(10, 14, 92, 34, 8, PAPER); text(moneyText, 56, 32, 19, INK);
    box(114, 25, 120, 12, 6, PAPER); if (p > 0.05) box(116, 27, 116 * p, 8, 4, YELLOW, 0);
    oval(114 + 120 * p, 31, 10, 10, p < 0.8 ? '#FFD34F' : '#F07B3A');
    for (let i = 0; i < maxLives; i++) heart(262 + i * 28, 33, i < lives);
  }
  function pointer(cx, cy, t) {
    const y = cy + Math.sin(t * 6) * 5;
    poly([[cx - 8, y - 32], [cx + 8, y - 32], [cx + 8, y - 16], [cx + 18, y - 16], [cx, y + 4], [cx - 18, y - 16], [cx - 8, y - 16]], YELLOW, 3);
  }
  function note(s, cy, alpha) {
    x.globalAlpha = alpha; x.font = '700 17px ' + FONT;
    const w = Math.min(384, x.measureText(s).width + 32);
    box(200 - w / 2, cy - 19, w, 38, 9, INK, 0); text(s, 200, cy + 1, 17, PAPER); x.globalAlpha = 1;
  }

  return { use: (c) => { x = c; x.lineJoin = 'round'; }, at, street, shopFrame, sign, person, bubble, counter, tray, kettle, jar, label, hud, pointer, note, item, text, INK, PAPER, RED, YELLOW, TEAL };
})();
