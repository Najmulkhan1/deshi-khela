/* The city map, the minimap, landmarks and the junction pictures. */
(function () {
  'use strict';
  const { C, rr, dot, hash, flower } = Art, F = '"Noto Sans Bengali","Nirmala UI",sans-serif';
  const PAPER = '#F3E6C6', WATER = '#5DB4CF', PARK = '#A9CB86';
  // kilometres east and south of the north-west corner; the empty north is drawn at half height
  const kx = lon => (lon - 90.332) * 101.6, ky = lat => lat > 23.83 ? (23.883 - lat) * 111 * .5 : (23.883 - 23.83) * 55.5 + (23.83 - lat) * 111;
  const XY = {}; for (const id in City.P) XY[id] = [kx(City.P[id][2]), ky(City.P[id][1])];
  const SIZE = [11.2, ky(23.692)];
  const line = a => a.map(([la, lo]) => [kx(lo), ky(la)]);
  const RIVER = line([[23.883, 90.336], [23.84, 90.340], [23.80, 90.336], [23.775, 90.337], [23.745, 90.343], [23.722, 90.360], [23.711, 90.382], [23.7065, 90.398], [23.703, 90.412], [23.694, 90.428], [23.688, 90.445]]);
  const LAKES = [line([[23.7500, 90.3990], [23.7560, 90.4080], [23.7650, 90.4140], [23.7690, 90.4180]]), line([[23.7650, 90.4140], [23.7625, 90.4200]]), line([[23.7800, 90.4205], [23.7950, 90.4190], [23.8050, 90.4180]]), line([[23.7800, 90.4110], [23.7950, 90.4090]]), line([[23.7560, 90.3765], [23.7480, 90.3765], [23.7420, 90.3790]])];
  const PARKS = [[23.7365, 90.4005, .33, .5], [23.7625, 90.3785, .42, .36], [23.8130, 90.3455, .6, .4], [23.7330, 90.3920, .3, .4], [23.8250, 90.3900, .9, .9], [23.7250, 90.3990, .2, .2]];

  function path(c, a) { c.beginPath(); a.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
  function ground(c) { // in kilometres
    c.lineCap = c.lineJoin = 'round';
    c.fillStyle = PARK; for (const [la, lo, w, h] of PARKS) { c.beginPath(); c.ellipse(kx(lo), ky(la), w, h, .2, 0, 7); c.fill(); }
    c.strokeStyle = WATER; c.lineWidth = .62; path(c, RIVER); c.lineWidth = .17; for (const l of LAKES) path(c, l);
  }
  function roads(c, w) {
    for (const pass of [0, 1]) for (const [a, b, , look] of City.R) { c.strokeStyle = pass ? (look === 'old' ? '#E8B98B' : '#FFFFFF') : '#7C6A4A'; c.lineWidth = pass ? w : w * 1.6; path(c, [XY[a], XY[b]]); }
  }
  const metro = (c, w) => { c.strokeStyle = C.pink; c.lineWidth = w; c.setLineDash([w * 2.2, w * 2.2]); for (const [a, b, , , m] of City.R) if (m) path(c, [XY[a], XY[b]]); c.setLineDash([]); };
  const where = g => { const a = XY[g.from], b = XY[g.to], k = Math.max(0, Math.min(1, g.y / g.J)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], a[1] - b[1])]; };
  function trail(c, g, w) { if (!g || !g.ride) return; const p = where(g); c.strokeStyle = C.green; c.lineWidth = w; path(c, [p, XY[g.to], ...g.ride.path.map(n => XY[n])]); }
  function pin(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - r * 1.5, y - r * 1.5, x - r, y - r * 3, x, y - r * 3); c.bezierCurveTo(x + r, y - r * 3, x + r * 1.5, y - r * 1.5, x, y); c.fillStyle = col; c.fill(); c.strokeStyle = C.ink; c.lineWidth = r * .22; c.stroke(); dot(c, x, y - r * 1.95, r * .42, '#fff'); }
  function arrow(c, x, y, a, r) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(r, r); c.lineTo(0, r * .5); c.lineTo(-r, r); c.closePath(); c.fillStyle = C.pink; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = r * .28; c.stroke(); c.restore(); }

  const MAJOR = 'bashgate uttara airport mirpur10 gabtoli farmgate mohakhali gulshan2 shahbag motijheel sadarghat mohammadpur rampura jatrabari lalbagh dhan32'.split(' ');
  /* view: {x,y in km at the screen centre, s = pixels per km} */
  function city(c, W, H, view, o) {
    const { x, y, s } = view, sx = p => W / 2 + (p[0] - x) * s, sy = p => H / 2 + (p[1] - y) * s, big = s > 55;
    c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2 - x * s, H / 2 - y * s); c.scale(s, s); ground(c); roads(c, big ? .09 : .1); metro(c, big ? .035 : .045); trail(c, o.g, big ? .1 : .16); c.restore();
    c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.save(); const m = RIVER[5]; c.translate(sx(m), sy(m)); c.rotate(.62); c.font = `italic 700 ${big ? 17 : 11}px ${F}`; c.textAlign = 'center'; c.fillStyle = '#1D6480'; c.fillText('বুড়িগঙ্গা', 0, 1); c.restore();
    if (big) { c.font = `700 11px ${F}`; c.textAlign = 'center'; for (const [a, b, name] of City.R) { const p = XY[a], q = XY[b], len = Math.hypot(q[0] - p[0], q[1] - p[1]) * s; if (c.measureText(name).width > len - 18) continue; c.save(); c.translate((sx(p) + sx(q)) / 2, (sy(p) + sy(q)) / 2); let r = Math.atan2(q[1] - p[1], q[0] - p[0]); if (r > Math.PI / 2) r -= Math.PI; if (r <= -Math.PI / 2) r += Math.PI; c.rotate(r); c.strokeStyle = PAPER; c.lineWidth = 3; c.strokeText(name, 0, -11); c.fillStyle = '#6B5836'; c.fillText(name, 0, -11); c.restore(); } }
    if (big) for (const id in City.P) { const k = City.P[id][4]; if (k) { const side = City.P[id][3]; c.save(); c.translate(sx(XY[id]) + (side === 'l' || side === 'b' ? 27 : -27), sy(XY[id]) + (side === 'b' ? 1 : 13)); c.scale(.72, .72); landmark(c, k); c.restore(); } }
    for (const id in City.P) {
      const [name, , , side] = City.P[id], px = sx(XY[id]), py = sy(XY[id]), seen = o.seen.includes(id), sel = o.sel === id;
      dot(c, px, py, sel ? 8 : big ? 6 : 4, sel ? C.pink : seen ? C.yellow : '#fff', C.ink, big ? 2 : 1.5);
      if (!big && !sel && !MAJOR.includes(id) && !(o.g && o.g.ride && o.g.ride.to === id)) continue;
      const f = big ? 15 : 11.5, d = big ? 11 : 7; c.font = `700 ${f}px ${F}`; c.textAlign = side === 'l' ? 'right' : side === 'r' ? 'left' : 'center';
      const tx = px + (side === 'l' ? -d : side === 'r' ? d : 0), ty = py + (side === 'b' ? d + 6 : side === 't' ? -d - 5 : 1);
      c.strokeStyle = PAPER; c.lineWidth = 4; c.strokeText(name, tx, ty); c.fillStyle = sel ? C.red : C.ink; c.fillText(name, tx, ty);
    }
    if (o.g) { if (o.g.ride) pin(c, sx(XY[o.g.ride.to]), sy(XY[o.g.ride.to]) - 3, big ? 9 : 6, C.red); const p = where(o.g); arrow(c, sx(p), sy(p), p[2], big ? 11 : 8); }
  }
  let facing = null;
  function mini(c, x, y, r, g) {
    const p = where(g), s = 62; if (facing === null) facing = p[2]; facing += Math.atan2(Math.sin(p[2] - facing), Math.cos(p[2] - facing)) * .07; p[2] = facing; c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = PAPER; c.fill(); c.clip();
    c.translate(x, y); c.rotate(-p[2]); c.scale(s, s); c.translate(-p[0], -p[1]); ground(c); roads(c, .1); trail(c, g, .14);
    for (const id in XY) dot(c, XY[id][0], XY[id][1], .06, '#fff', C.ink, .025); c.restore();
    if (g.ride) { const q = XY[g.ride.to], dx = (q[0] - p[0]) * s, dy = (q[1] - p[1]) * s, co = Math.cos(-p[2]), si = Math.sin(-p[2]); let u = dx * co - dy * si, v = dx * si + dy * co; const L = Math.hypot(u, v), m = r - 7; if (L > m) { u *= m / L; v *= m / L; dot(c, x + u, y + v, 6, C.red, '#fff', 2); } else pin(c, x + u, y + v, 6, C.red); }
    arrow(c, x, y, 0, 7); dot(c, x, y, r, null, C.ink, 5); dot(c, x, y, r, null, C.yellow, 2);
  }

  /* Landmarks: about 50 px wide, standing on y = 0. */
  function landmark(c, k) {
    const R = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.strokeRect(x, y, w, h); };
    const T = (pts, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); };
    c.lineJoin = c.lineCap = 'round';
    ({
      sangsad() { R(-24, -20, 48, 20, '#C9C6BC'); R(-12, -27, 24, 27, '#D9D6CB'); for (const x of [-18, 18]) { c.beginPath(); c.arc(x, -10, 4.5, 0, 7); c.fillStyle = C.ink; c.fill(); } T([[-6, -4], [0, -19], [6, -4]], C.ink); c.fillStyle = WATER; c.fillRect(-26, 0, 52, 4); },
      minar() { dot(c, 0, -21, 8, C.red); for (const [x, h] of [[-17, 18], [-9, 23], [9, 23], [17, 18]]) { c.strokeStyle = C.ink; c.lineWidth = 6; path(c, [[x, 0], [x, -h]]); c.strokeStyle = '#fff'; c.lineWidth = 3.4; path(c, [[x, 0], [x, -h]]); } for (const [w, q] of [[7, C.ink], [4, '#fff']]) { c.strokeStyle = q; c.lineWidth = w; path(c, [[-5, 0], [-5, -26], [-3, -34]]); path(c, [[5, 0], [5, -26], [3, -34]]); path(c, [[-3, -34], [3, -34]]); } R(-24, 0, 48, 4, '#B4472F'); },
      fort() { R(-22, -20, 44, 20, '#C46A3F'); R(-6, -13, 12, 13, C.ink); for (const x of [-22, 22]) { R(x - 4, -27, 8, 27, '#B4572F'); c.beginPath(); c.arc(x, -27, 5, Math.PI, 0); c.fillStyle = C.cream; c.fill(); c.stroke(); } c.beginPath(); c.arc(0, -20, 9, Math.PI, 0); c.fillStyle = C.cream; c.fill(); c.stroke(); },
      launch() { T([[-26, -9], [26, -9], [21, 0], [-22, 0]], C.red); R(-20, -17, 38, 8, '#fff'); R(-17, -25, 30, 8, '#fff'); R(6, -32, 7, 7, C.yellow); c.fillStyle = C.sky; for (let i = 0; i < 6; i++) { c.fillRect(-17 + i * 6, -15, 3, 4); if (i < 5) c.fillRect(-14 + i * 5.5, -23, 3, 4); } c.fillStyle = WATER; c.fillRect(-28, 0, 56, 4); },
      shapla() { c.fillStyle = WATER; c.beginPath(); c.ellipse(0, -2, 25, 6, 0, 0, 7); c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); for (const a of [-1.1, 1.1, -.55, .55, 0]) { c.save(); c.translate(0, -4); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-9, -14, 0, -27); c.quadraticCurveTo(9, -14, 0, 0); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.restore(); } },
      mosque() { R(-16, -26, 32, 26, '#F4F1E6'); R(-22, -12, 44, 12, '#F4F1E6'); c.fillStyle = C.green; for (let i = -1; i < 2; i++) { c.beginPath(); c.roundRect(i * 12 - 3.5, -10, 7, 10, [4, 4, 0, 0]); c.fill(); } c.beginPath(); c.arc(0, -31, 3.5, .9, 5.4); c.strokeStyle = C.yellow; c.lineWidth = 2; c.stroke(); },
      raju() { R(-13, -7, 26, 7, '#C9C6BC'); for (let i = 0; i < 6; i++) { const a = -2.5 + i * .37; c.strokeStyle = '#8A8F8C'; c.lineWidth = 4; path(c, [[Math.cos(a) * 5, -9], [Math.cos(a) * 17, -13 + Math.sin(a) * 10]]); dot(c, Math.cos(a) * 18, -15 + Math.sin(a) * 11, 3, '#8A8F8C', C.ink, 1); } },
      flower() { R(-22, -10, 44, 10, '#A4713F'); [C.pink, C.yellow, C.red, '#fff', C.orange].forEach((q, i) => { flower(c, -17 + i * 8.5, -14 - (i & 1) * 5, 6, q, C.yellow); }); },
      books() { [C.pink, C.sky, C.yellow, C.green, C.red].forEach((q, i) => R(-20 + (i % 2) * 5, -6 - i * 6, 34, 6, q)); },
      metro() { R(-3, -16, 6, 16, '#B9BDBB'); R(-26, -20, 52, 5, '#D2D5D3'); c.beginPath(); c.roundRect(-24, -34, 48, 14, 5); c.fillStyle = '#F2F4F4'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); c.fillStyle = C.green; c.fillRect(-23, -25, 46, 3); c.fillStyle = C.ink; for (let i = 0; i < 5; i++) c.fillRect(-20 + i * 8.6, -31, 6, 5); },
      train() { for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-18 + i * 12, -15, 6.5, Math.PI, 0); c.lineTo(-12 + i * 12, -13); c.lineTo(-24 + i * 12, -13); c.closePath(); c.fillStyle = '#F4F1E6'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); } R(-22, -12, 44, 9, C.green); c.fillStyle = C.yellow; c.fillRect(-21, -7, 42, 2); for (const x of [-15, -5, 5, 15]) dot(c, x, -2, 2.6, C.ink); },
      plane() { c.save(); c.translate(0, -14); c.rotate(-.22); c.beginPath(); c.roundRect(-24, -4.5, 48, 9, 5); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); T([[-3, 1], [8, 1], [-9, 14], [-14, 14]], C.green); T([[-22, -3], [-15, -3], [-22, -15], [-27, -15]], C.red); c.restore(); },
      zoo() { c.fillStyle = C.orange; c.beginPath(); c.ellipse(0, -13, 17, 9, 0, 0, 7); c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); for (const x of [-11, -5, 6, 12]) R(x - 2, -8, 4, 8, C.orange); dot(c, 17, -19, 7, C.orange, C.ink, 1.4); c.lineWidth = 2.2; for (const x of [-9, -2, 5]) path(c, [[x, -21], [x + 1, -11]]); dot(c, 19, -20, 1.2, C.ink); },
      tower() { R(-20, -26, 13, 26, C.sky); R(-5, -36, 14, 36, '#2B6C8F'); R(11, -21, 11, 21, C.sky); c.fillStyle = '#E8F6FA'; for (let y = 0; y < 5; y++) { c.fillRect(-2, -32 + y * 6.5, 8, 2); if (y < 3) c.fillRect(-17, -22 + y * 6.5, 7, 2); } },
      mall() { R(-25, -22, 50, 22, '#D9D6CB'); c.beginPath(); c.arc(0, -20, 13, Math.PI, 0); c.closePath(); c.fillStyle = C.sky; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); c.fillStyle = C.pink; c.fillRect(-21, -18, 9, 12); c.fillStyle = C.yellow; c.fillRect(12, -18, 9, 12); R(-7, -11, 14, 11, C.ink); },
      hospital() { R(-20, -30, 40, 30, '#fff'); c.fillStyle = C.sky; for (const x of [-16, 9]) for (let y = 0; y < 3; y++) c.fillRect(x, -26 + y * 8, 7, 4); c.fillStyle = C.red; c.fillRect(-2, -26, 4, 13); c.fillRect(-6.5, -21.5, 13, 4); R(-5, -9, 10, 9, C.green); },
      hall() { c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -10); c.quadraticCurveTo(0, -38, 26, -10); c.lineTo(26, 0); c.closePath(); c.fillStyle = '#E9EBE8'; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#2B6C8F'; for (let i = 0; i < 6; i++) c.fillRect(-20 + i * 7, -10, 5, 10); },
      bridge() { c.fillStyle = WATER; c.fillRect(-27, -4, 54, 7); c.strokeStyle = C.ink; c.lineWidth = 5; path(c, [[-26, -6], [26, -6]]); c.lineWidth = 3; c.beginPath(); c.arc(0, -2, 22, Math.PI * 1.06, Math.PI * 1.94); c.strokeStyle = '#fff'; c.stroke(); c.lineWidth = 1.4; for (let x = -16; x < 17; x += 8) path(c, [[x, -7], [x, -2 - Math.sqrt(484 - x * x)]]); },
      busstand() { c.beginPath(); c.roundRect(-24, -23, 48, 20, 4); c.fillStyle = C.red; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#CDE7EE'; for (let i = 0; i < 5; i++) c.fillRect(-20 + i * 8.6, -20, 6.5, 7); for (const x of [-13, 13]) dot(c, x, -3, 4.5, C.ink, '#ccc', 1.5); },
      veg() { [[C.red, -14], ['#6BA539', 0], [C.orange, 14]].forEach(([q, x]) => { for (let i = 0; i < 6; i++) dot(c, x - 4 + i % 3 * 4, -12 - (i / 3 | 0) * 5, 3.4, q, C.ink, .8); R(x - 7, -10, 14, 10, '#A4713F'); }); },
      lake() { c.fillStyle = WATER; c.beginPath(); c.ellipse(0, -5, 25, 9, 0, 0, 7); c.fill(); c.strokeStyle = '#3F7F45'; c.lineWidth = 3; c.stroke(); T([[-10, -9], [12, -9], [8, -3], [-7, -3]], C.pink); T([[1, -10], [1, -26], [11, -11]], '#fff'); },
      kebab() { c.strokeStyle = '#9AA5A5'; c.lineWidth = 2; for (const y of [-20, -11]) { path(c, [[-24, y], [24, y]]); for (let i = 0; i < 5; i++) dot(c, -14 + i * 7, y, 4, i % 2 ? '#8A3F20' : C.orange, C.ink, 1); } R(-20, -5, 40, 5, C.ink); c.fillStyle = C.red; for (let i = 0; i < 6; i++) c.fillRect(-17 + i * 6, -4, 3, 2); },
    })[k]();
  }

  /* Every road meeting around the player, each drawn in its own frame; then the junction tarmac.
     sy maps the current road's y to the screen; `wide` is set while the view may be turned. */
  function roadsAround(c, H, sy, g, wide) {
    const R = Logic.JR, list = [], top = wide ? -420 : -10, bot = wide ? H + 420 : H + 10, near = g.J - g.y < 760, back = !!g.prev;
    const bay = g.ride && isFinite(g.ride.y) ? g.ride.y : 0;
    list.push({ cy: 0, a: 0, o: { sy, a: back ? 0 : -700, b: g.J, top, bot, look: g.look, seed: g.roadSeed, bay }, metro: g.metro, end: 1, start: back });
    if (near) for (const e of g.exits) { const r = City.road(g.to, e.to), cy = sy(g.J + R); list.push({ cy, a: e.a, o: { sy: v => cy - R - v, a: 0, b: 900, top: -900, bot: H + 420, look: r.look, seed: r.i }, metro: r.metro, start: 1 }); }
    if (back) { const p = g.prev, cy = sy(-R);
      list.push({ cy, a: -p.a, o: { sy: v => cy + R - (v - p.J), a: Math.max(0, p.J - 700), b: p.J, top: -420, bot: H + 700, look: p.look, seed: p.seed }, metro: p.metro, end: 1 });
      p.exits.forEach((e, i) => { if (i === p.k) return; const r = City.road(p.at, e.to); list.push({ cy, a: e.a - p.a, o: { sy: v => cy - R - v, a: 0, b: 700, top: -900, bot: H + 420, look: r.look, seed: r.i }, metro: r.metro, start: 1 }); }); }
    const each = f => { for (const q of list) { c.save(); if (q.a) { c.translate(180, q.cy); c.rotate(q.a); c.translate(-180, -q.cy); } f(q); c.restore(); } };
    const hubs = []; if (near) hubs.push(sy(g.J + R)); if (back) hubs.push(sy(-R));
    if (wide || near || back) { c.fillStyle = Art.GROUND[g.look]; c.fillRect(-450, -450, 1260, H + 900); each(q => Art.street(c, 'land', q.o)); }
    for (const y of hubs) { dot(c, 180, y, 168, '#B7A58A'); dot(c, 180, y, 134, '#22282B'); c.setLineDash([20, 20]); dot(c, 180, y, 131, null, C.yellow, 6); c.setLineDash([]); }
    each(q => Art.street(c, 'side', q.o)); each(q => Art.street(c, 'tar', q.o));
    c.fillStyle = C.road; each(q => { if (q.end) c.fillRect(52, q.o.sy(q.o.b + R), 256, R + 2); if (q.start) c.fillRect(52, q.o.sy(0) - 2, 256, R + 2); }); for (const y of hubs) dot(c, 180, y, 128, C.road);
    each(q => { Art.street(c, 'paint', { ...q.o, a: q.start ? 42 : q.o.a, b: q.end ? q.o.b - 42 : q.o.b }); c.fillStyle = '#F4F1E6'; for (const y of [q.end && q.o.sy(q.o.b - 14), q.start && q.o.sy(36)]) if (typeof y === 'number') for (let i = 0; i < 9; i++) c.fillRect(77 + i * 24, y, 13, 22); });
    for (const y of hubs) { dot(c, 180, y, 15, null, C.yellow, 3); dot(c, 180, y, 4, C.yellow); }
    return { over() { each(q => { if (q.metro) viaduct(c, q.o, g); }); each(q => Art.street(c, 'over', q.o)); } };
  }
  function police(c, x, y) {
    dot(c, x, y, 19, C.cream, C.ink, 2); for (let i = 0; i < 12; i += 2) { c.beginPath(); c.arc(x, y, 18, i * .5236, i * .5236 + .5236); c.arc(x, y, 13, i * .5236 + .5236, i * .5236, true); c.fillStyle = C.red; c.fill(); }
    rr(c, x - 9, y - 5, 18, 10, 5, '#E9EBE8', C.ink, 1.3); dot(c, x, y, 5, C.sky, C.ink, 1.3); c.strokeStyle = '#7A4A2B'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 7, y - 1); c.lineTo(x + 12, y - 12); c.moveTo(x - 7, y); c.lineTo(x - 17, y); c.stroke();
  }
  function turnArrow(c, x, y, rel, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round';
    if (Math.abs(rel) > 2.7) { c.beginPath(); c.moveTo(6, 10); c.lineTo(6, -3); c.arc(0, -3, 6, 0, Math.PI, true); c.lineTo(-6, 3); c.stroke(); c.beginPath(); c.moveTo(-12, 2); c.lineTo(0, 2); c.lineTo(-6, 10); c.fill(); }
    else { const u = Math.sin(rel), v = -Math.cos(rel); c.beginPath(); c.moveTo(0, 11); c.lineTo(0, 1); c.lineTo(u * 6, 1 + v * 6); c.stroke(); c.translate(u * 8, 1 + v * 8); c.rotate(rel); c.beginPath(); c.moveTo(-6, 1); c.lineTo(6, 1); c.lineTo(0, -7); c.closePath(); c.fill(); }
    c.restore();
  }
  function viaduct(c, o, g) { // metro line 6 above the median, see-through so nothing hides below
    const z = o.sy(0), lo = Math.max(o.a, z - o.bot), hi = Math.min(o.b, z - o.top); if (hi <= lo) return; const Y = o.sy(hi), H = hi - lo;
    c.save(); c.globalAlpha = .62 - .4 * Math.max(0, Math.min(1, (75 - Math.abs(g.x - 180)) / 35));
    c.fillStyle = 'rgba(15,25,30,.22)'; c.fillRect(170, Y, 34, H); c.fillStyle = 'rgba(200,205,203,.93)'; c.fillRect(165, Y, 30, H); c.fillStyle = '#8E9694'; c.fillRect(165, Y, 2.5, H); c.fillRect(192.5, Y, 2.5, H); c.fillRect(173, Y, 1.5, H); c.fillRect(185, Y, 1.5, H);
    c.fillStyle = 'rgba(20,49,58,.25)'; for (let i = Math.ceil(lo / 90); i * 90 < hi; i++) c.fillRect(165, o.sy(i * 90), 30, 2);
    const t = (g.t * 280) % 3400; for (let i = 0; i < 4; i++) { const v = t - i * 98; if (v - 94 < lo || v > hi) continue; const y = o.sy(v); rr(c, 168, y, 24, 94, i === 0 ? 8 : 3, '#EEF1F1', C.ink, 1.5); c.fillStyle = C.green; c.fillRect(170, y + 4, 3, 86); c.fillRect(187, y + 4, 3, 86); rr(c, 175, y + 18, 10, 18, 2, '#AEB8B8'); rr(c, 175, y + 56, 10, 18, 2, '#AEB8B8'); }
    c.restore();
  }
  window.CityMap = { XY, SIZE, city, mini, landmark, roadsAround, police, turnArrow, where };
})();
