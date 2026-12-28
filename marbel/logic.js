/* Marble rules and physics. No drawing here, so Node can test it. */
(function (root) {
  'use strict';
  const W = 400, YH = 620, CX = 200, CY = 235, R = 150, START = { x: 200, y: 520 };
  const EDGE = 12, STEP = 1 / 240, FRICTION = 300, MUD = 5, VMAX = 820, RT = 11, RS = 13;
  const MASS = { glass: 1, iron: 3 };

  /* Level coordinates are relative to the centre of the ring. */
  const ring = (n, r, rot = 0, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => {
    const a = rot + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const line = (x1, y1, x2, y2, n) => Array.from({ length: n }, (_, i) => [x1 + (x2 - x1) * i / (n - 1), y1 + (y2 - y1) * i / (n - 1)]);
  const iron = (list) => list.map(([x, y]) => [x, y, 'iron']);
  const UP = -Math.PI / 2;
  /* shots: allowed turns. par: turns needed for three stars. */
  const LEVELS = [
    { m: [[0, 60], [-65, 0], [65, 0]], shots: 5, par: 3, hint: 'আঙুল পেছনে টানুন, তারপর ছেড়ে দিন' },
    { m: line(-75, 20, 75, 20, 4), shots: 5, par: 2, hint: 'গুলি যেখানে থামে, পরের দান সেখান থেকেই' },
    { m: ring(3, 14, UP).concat([[-80, -50], [80, -50]]), shots: 5, par: 2 },
    { m: ring(6, 75), shots: 6, par: 3 },
    { m: line(0, -80, 0, 60, 5), shots: 5, par: 2 },
    { m: ring(5, 60, UP).concat([[0, 0]]), shots: 6, par: 3 },
    { m: ring(5, 95, UP), bricks: [[-35, 30, 70, 20]], shots: 7, par: 4, hint: 'ইটে লাগলে গুলি ফিরে আসে' },
    { m: line(-60, -60, 60, -60, 4), bricks: [[-90, 40, 60, 20], [30, 40, 60, 20]], shots: 6, par: 3 },
    { m: [[-90, 0], [-90, -26], [90, 0], [90, -26], [0, -90]], bricks: [[-10, -50, 20, 100]], shots: 6, par: 3 },
    { m: ring(4, 90, Math.PI / 4).concat([[0, 0]]), mud: [[0, 0, 52]], shots: 7, par: 4, hint: 'কাদায় গুলি আটকে যায়, জোরে মারুন' },
    { m: ring(6, 48), mud: [[-85, 60, 34], [85, 60, 34]], shots: 5, par: 3 },
    { m: line(-80, -40, 80, -40, 5), mud: [[0, 30, 45]], shots: 5, par: 3 },
    { m: [[-60, 0], [60, 0], [0, -70], [0, 70]], holes: [[0, 0]], shots: 5, par: 3, hint: 'মার্বেল গর্তে পড়লে আপনার, নিজের গুলি পড়লে দান নষ্ট' },
    { m: ring(6, 70), holes: [[-110, -70], [110, -70]], shots: 6, par: 4 },
    { m: line(-70, -50, 70, 50, 5), holes: [[60, -60], [-60, 60]], shots: 5, par: 3 },
    { m: [[-60, -20], [60, -20], [0, 60, 'iron']], shots: 5, par: 3, hint: 'লোহার গুলি ভারী, নড়াতে জোর লাগে' },
    { m: iron(ring(3, 70, UP)).concat([[0, 0]]), shots: 6, par: 3 },
    { m: iron([[0, 85]]).concat(line(-70, -30, 70, -30, 4)), bricks: [[-120, 40, 55, 20], [65, 40, 55, 20]], shots: 6, par: 3 },
    { m: ring(4, 85, 0), hens: [[-100, 40, 100, 40, 0.9]], shots: 6, par: 3, hint: 'মুরগি সরে গেলে তবেই মারুন' },
    { m: line(-75, -70, 75, -70, 5), hens: [[-110, 0, 110, 0, 1.2]], shots: 5, par: 3 },
    { m: ring(6, 60, UP), hens: [[0, -110, 0, 110, 0.9]], mud: [[-95, 0, 30], [95, 0, 30]], shots: 7, par: 4 },
    { m: ring(5, 85, UP).concat(iron([[0, 0]])), holes: [[-55, 25], [55, 25]], shots: 7, par: 4 },
    { m: ring(6, 90), bricks: [[-30, -30, 60, 60]], hens: [[-110, 115, 110, 115, 1.1]], shots: 8, par: 5 },
    { m: ring(7, 90, UP).concat(iron([[0, 0]])), holes: [[0, 55]], mud: [[-60, -45, 28], [60, -45, 28]], hens: [[-120, 110, 120, 110, 1]], shots: 8, par: 5 },
  ];

  function create(index) {
    const L = LEVELS[index];
    const ball = (x, y, kind, r, i) => ({ x, y, vx: 0, vy: 0, r, kind, mass: kind === 'taw' ? 1.6 : MASS[kind], roll: 0, dir: 0, i, gone: 0 });
    const g = {
      index, level: L, shots: L.shots, used: 0, state: 'aim', t: 0, acc: 0, rollT: 0, shotOut: 0,
      taw: ball(START.x, START.y, 'taw', RS, -1),
      balls: L.m.map(([x, y, k], i) => ball(CX + x, CY + y, k || 'glass', RT, i)),
      out: [], events: [],
      bricks: (L.bricks || []).map(([x, y, w, h]) => ({ x: CX + x, y: CY + y, w, h })),
      mud: (L.mud || []).map(([x, y, r]) => ({ x: CX + x, y: CY + y, r })),
      holes: (L.holes || []).map(([x, y]) => ({ x: CX + x, y: CY + y, r: 17 })),
      hens: (L.hens || []).map(([x1, y1, x2, y2, w]) => ({ x1: CX + x1, y1: CY + y1, x2: CX + x2, y2: CY + y2, w, r: 17, x: 0, y: 0, face: 1, scare: 0 })),
    };
    moveHens(g);
    return g;
  }
  function moveHens(g) {
    for (const h of g.hens) {
      const k = (1 - Math.cos(g.t * h.w)) / 2;
      h.x = h.x1 + (h.x2 - h.x1) * k; h.y = h.y1 + (h.y2 - h.y1) * k;
      h.face = Math.sin(g.t * h.w) * (h.x2 - h.x1 || 1) >= 0 ? 1 : -1;
      if (h.scare > 0) h.scare -= STEP;
    }
  }
  /* Independent copy for look-ahead by tests. */
  function clone(g) {
    return { ...g, taw: { ...g.taw }, balls: g.balls.map((b) => ({ ...b })), hens: g.hens.map((h) => ({ ...h })), out: g.out.slice(), events: [] };
  }
  function shoot(g, angle, power) {
    if (g.state !== 'aim') return false;
    const v = VMAX * (0.18 + 0.82 * Math.max(0, Math.min(1, power)));
    g.taw.vx = Math.cos(angle) * v; g.taw.vy = Math.sin(angle) * v;
    g.shots--; g.used++; g.state = 'roll'; g.rollT = 0; g.shotOut = 0;
    g.events.push({ type: 'shoot', power });
    return true;
  }
  /* Stationary obstacle along normal (nx,ny) pointing at the ball. */
  function bounce(g, b, nx, ny, e, type) {
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return false;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    if (vn < -30) g.events.push({ type, v: -vn, x: b.x - nx * b.r, y: b.y - ny * b.r });
    return true;
  }
  function hit(g, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
    if (d >= min || d === 0) return;
    const nx = dx / d, ny = dy / d, m = a.mass + b.mass, push = min - d;
    a.x -= nx * push * b.mass / m; a.y -= ny * push * b.mass / m;
    b.x += nx * push * a.mass / m; b.y += ny * push * a.mass / m;
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (vn <= 0) return;
    const j = 1.94 * vn / m;
    a.vx -= j * b.mass * nx; a.vy -= j * b.mass * ny;
    b.vx += j * a.mass * nx; b.vy += j * a.mass * ny;
    if (vn > 8) g.events.push({ type: 'click', v: vn, iron: a.kind === 'iron' || b.kind === 'iron', x: a.x + nx * a.r, y: a.y + ny * a.r });
  }
  function moveBall(g, b) {
    const v = Math.hypot(b.vx, b.vy);
    if (v === 0) return true;
    let drag = FRICTION;
    for (const m of g.mud) if (Math.hypot(b.x - m.x, b.y - m.y) < m.r) { drag *= MUD; break; }
    const nv = Math.max(0, v - drag * STEP);
    b.vx *= nv / v; b.vy *= nv / v;
    b.x += b.vx * STEP; b.y += b.vy * STEP; b.roll += nv * STEP / b.r;
    if (nv > 4) b.dir = Math.atan2(b.vy, b.vx);
    if (b.x < EDGE + b.r) { b.x = EDGE + b.r; bounce(g, b, 1, 0, 0.55, 'wood'); }
    if (b.x > W - EDGE - b.r) { b.x = W - EDGE - b.r; bounce(g, b, -1, 0, 0.55, 'wood'); }
    if (b.y < EDGE + b.r) { b.y = EDGE + b.r; bounce(g, b, 0, 1, 0.55, 'wood'); }
    if (b.y > YH - EDGE - b.r) { b.y = YH - EDGE - b.r; bounce(g, b, 0, -1, 0.55, 'wood'); }
    for (const q of g.bricks) {
      const px = Math.max(q.x, Math.min(q.x + q.w, b.x)), py = Math.max(q.y, Math.min(q.y + q.h, b.y));
      const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
      if (d > 0 && d < b.r) { b.x = px + dx / d * b.r; b.y = py + dy / d * b.r; bounce(g, b, dx / d, dy / d, 0.7, 'brick'); }
    }
    for (const h of g.hens) {
      const dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < b.r + h.r && bounce(g, b, dx / d, dy / d, 0.5, 'hen')) h.scare = 0.6;
    }
    // A fast marble skips over a hole.
    for (const h of g.holes) if (nv < 430 && Math.hypot(b.x - h.x, b.y - h.y) < h.r - 3) { b.hole = h; return false; }
    return true;
  }
  function take(g, b, how) {
    g.balls.splice(g.balls.indexOf(b), 1); g.out.push(b); g.shotOut++;
    g.events.push({ type: 'out', how, ball: b, n: g.shotOut, x: b.x, y: b.y });
  }
  function tick(g) {
    g.t += STEP; moveHens(g);
    if (g.state !== 'roll') return;
    g.rollT += STEP;
    const all = [g.taw, ...g.balls];
    for (const b of all) {
      if (moveBall(g, b)) continue;
      if (b === g.taw) { // back to the start line; the turn is spent
        g.events.push({ type: 'sink', x: b.hole.x, y: b.hole.y });
        Object.assign(b, START, { vx: 0, vy: 0, hole: null });
      } else take(g, b, 'hole');
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      if (g.balls.includes(all[j]) && (i === 0 || g.balls.includes(all[i]))) hit(g, all[i], all[j]);
    }
    for (const b of g.balls.slice()) if (Math.hypot(b.x - CX, b.y - CY) > R) take(g, b, 'ring');
    if (!g.balls.length) { g.state = 'won'; g.events.push({ type: 'won' }); return; }
    if ([g.taw, ...g.balls].every((b) => b.vx === 0 && b.vy === 0)) {
      g.state = g.shots > 0 ? 'aim' : 'lost';
      g.events.push({ type: g.state === 'aim' ? 'settle' : 'lost' });
    }
  }
  function step(g, dt) { g.acc += dt; while (g.acc >= STEP) { g.acc -= STEP; tick(g); } }
  const stars = (g) => g.state !== 'won' ? 0 : g.used <= g.level.par ? 3 : g.used === g.level.par + 1 ? 2 : 1;

  /* Where a straight shot first touches something. */
  function sight(g, angle) {
    const dx = Math.cos(angle), dy = Math.sin(angle), r = g.taw.r;
    let { x, y } = g.taw;
    for (let i = 0; i < 700; i++) {
      x += dx; y += dy;
      const ball = g.balls.find((b) => Math.hypot(b.x - x, b.y - y) <= b.r + r);
      if (ball) return { x, y, ball };
      if (x < EDGE + r || x > W - EDGE - r || y < EDGE + r || y > YH - EDGE - r) break;
      if (g.bricks.some((q) => Math.hypot(x - Math.max(q.x, Math.min(q.x + q.w, x)), y - Math.max(q.y, Math.min(q.y + q.h, y))) < r)) break;
    }
    return { x, y, ball: null };
  }
  const api = { W, YH, CX, CY, R, EDGE, START, LEVELS, create, clone, shoot, step, stars, sight };
  if (typeof module !== 'undefined') module.exports = api; else root.L = api;
})(this);
