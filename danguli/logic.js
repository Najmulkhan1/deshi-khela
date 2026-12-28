/* Rules of the game, in metres and seconds. No drawing here, so tests can run it. */
(function (root) {
  'use strict';
  const TURNS = 5, SWEET = 0.95, GRAV = 6, LOW = 0.2, HIGH = 1.75, MAXMULT = 3, FAR = 92, DT = 1 / 60;
  const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), half = y => 4 + 0.33 * y;
  function rng(s) { s = (s * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  const LEVELS = Array.from({ length: 20 }, (_, i) => {
    const n = i + 1;
    return { n, fielders: Math.min(8, 2 + Math.ceil(n * 0.32)), speed: 2.3 + n * 0.07, react: 0.62 - n * 0.01, pace: 1 + n * 0.011,
      trees: n < 3 ? 0 : Math.min(4, 1 + Math.floor(n / 5)), pond: n >= 5 && n % 3 !== 1, cows: n < 7 ? 0 : 1 + (n > 13), pots: n < 2 ? 0 : 1 + (n % 4 === 0) + (n > 10) };
  });
  const TARGET = [90, 110, 125, 140, 150, 165, 180, 195, 210, 225, 235, 245, 255, 260, 265, 270, 275, 280, 290, 300];

  // Random spots that keep their distance from everything already placed.
  function spot(G, y0, y1, gap, list, edge) {
    let q; for (let k = 0; k < 60; k++) { const y = y0 + G.r() * (y1 - y0), w = half(y) - edge; q = { x: (G.r() * 2 - 1) * w, y }; if (list.every(o => hyp(o.x - q.x, o.y - q.y) > gap + (o.r || 0))) break; }
    return q;
  }
  function newGame(n) {
    const L = LEVELS[n - 1], G = { n, L, r: rng(n * 97 + 5), target: TARGET[n - 1], turn: 0, score: 0, caught: 0, best: 0, misses: 0, mult: 1, phase: 'ready', t: 0, wait: 0, swing: 0, cool: 0, b: null, path: null, i: 0, hit: null, over: null, events: [], log: [], trees: [], ponds: [], pots: [], cows: [], men: [] };
    const all = () => [...G.trees, ...G.ponds, ...G.pots, ...G.cows];
    if (L.pond) { const q = spot(G, 30, 52, 0, [], 5); G.ponds.push(Object.assign(q, { r: 4.5 })); }
    for (let i = 0; i < L.trees; i++) G.trees.push(Object.assign(spot(G, 20, 66, 7, all(), 2), { r: 0.5 }));
    for (let i = 0; i < L.pots; i++) G.pots.push(Object.assign(spot(G, 16, 44, 4, all(), 3), { r: 0.6, broken: false }));
    for (let i = 0; i < L.fielders; i++) G.men.push({ id: i, x: 0, y: 40, hx: 0, hy: 0, run: 0 });
    for (let i = 0; i < L.cows; i++) G.cows.push({ x: 0, y: 40, r: 1.2, hx: 0, hy: 0 });
    place(G); for (const m of [...G.men, ...G.cows]) { m.x = m.hx; m.y = m.hy; }
    ready(G); return G;
  }
  // The other side changes its field before every turn.
  function place(G) {
    const still = [...G.trees, ...G.ponds, ...G.pots], put = [];
    G.men.forEach((m, i) => { const a = 15 + 48 * i / G.men.length, q = spot(G, a, a + 48 / G.men.length + 4, 7, [...still.map(o => ({ x: o.x, y: o.y, r: o.r - 4 })), ...put], 2); m.hx = q.x; m.hy = q.y; put.push(q); });
    for (const w of G.cows) { const q = spot(G, 22, 58, 6, [...still, ...put], 3); w.hx = q.x; w.hy = q.y; put.push(q); }
  }
  function ready(G) { G.phase = 'ready'; G.mult = 1; G.b = { x: 0, y: 0, z: 0, vz: 0, spin: 0 }; G.path = G.hit = null; G.cool = 0; }

  const quality = z => Math.exp(-(((z - SWEET) / 0.36) ** 2));
  const inReach = s => s.vz < 0 && s.z > LOW && s.z < HIGH;
  const pace = G => G.L.pace * (1 + (G.mult - 1) * 0.3);
  function whiff(G) { G.cool = 0.3; G.swing = 0.3; G.events.push({ type: 'whiff' }); return false; }

  function flick(G) { if (G.phase !== 'ready' || G.over) return false; G.phase = 'air'; G.b.z = 0.05; G.b.vz = 4.9; G.swing = 0.2; G.events.push({ type: 'flick' }); return true; }
  // `at` is the guli's state when the finger touched the screen.
  function juggle(G, at) {
    if (G.phase !== 'air' || G.cool > 0) return false; const s = at || G.b; if (!inReach(s)) return whiff(G);
    const q = quality(s.z); G.b.vz = Math.sqrt(2 * GRAV * Math.max(0.15, 1.35 + 0.7 * q - G.b.z)); G.mult = Math.min(MAXMULT, G.mult + 1); G.swing = 0.2;
    G.events.push({ type: 'juggle', mult: G.mult, q }); return true;
  }
  function swing(G, ang, at) {
    if (G.phase !== 'air' || G.cool > 0) return false; const s = at || G.b; if (!inReach(s)) return whiff(G);
    const q = quality(s.z), h = clamp(ang * 0.7, -0.38, 0.38);
    G.path = fly(G, h, q, s.z); G.hit = resolve(G, G.path); G.hit.q = q; G.i = 0; G.phase = 'flight'; G.swing = 0.3;
    G.men.forEach(m => { m.sx = m.x; m.sy = m.y; });
    G.events.push({ type: 'hit', q }); return true;
  }

  // The whole flight, worked out at the moment of contact.
  function fly(G, h, q, z) {
    const loft = clamp(0.56 + (z - SWEET) * 0.55, 0.16, 0.95), v = 13 + 19 * q;
    const b = { x: 0, y: 0, z, vx: Math.sin(h) * Math.cos(loft) * v, vy: Math.cos(h) * Math.cos(loft) * v, vz: Math.sin(loft) * v };
    const out = { pts: [], marks: [], end: 'stop' }, hitPots = new Set(), done = new Set(); let ground = false;
    for (let i = 0; i < 900; i++) {
      const sp = hyp(b.vx, b.vy, b.vz), k = 0.0105 * sp * DT;
      b.vx -= b.vx * k; b.vy -= b.vy * k; b.vz -= b.vz * k + 9.8 * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
      for (const p of G.ponds) if (b.z <= 0 && hyp(b.x - p.x, b.y - p.y) < p.r) out.end = 'pond';
      if (b.z <= 0) { if (!ground) out.marks.push({ i, type: 'land' }); ground = true; b.z = 0; b.vz = b.vz < -1.2 ? -b.vz * 0.32 : 0; const f = b.vz ? 0.62 : 1 - 2.4 * DT; b.vx *= f; b.vy *= f; }
      G.pots.forEach((p, j) => { if (!p.broken && !hitPots.has(j) && b.z < 1.3 && hyp(b.x - p.x, b.y - p.y) < 1) { hitPots.add(j); out.marks.push({ i, type: 'pot', j }); b.vx *= 0.6; b.vy *= 0.6; } });
      for (const t of G.trees) if (!done.has(t)) { const d = hyp(b.x - t.x, b.y - t.y); if ((b.z < 3.4 && d < 0.6) || (b.z >= 3.4 && b.z < 6 && d < 1.9)) { done.add(t); out.marks.push({ i, type: 'tree' }); b.vx *= b.z < 3.4 ? -0.2 : 0.12; b.vy *= b.z < 3.4 ? -0.2 : 0.12; b.vz = Math.min(b.vz, 0); } }
      for (const w of G.cows) if (!done.has(w) && b.z < 1.6 && hyp(b.x - w.x, b.y - w.y) < 1.3) { done.add(w); out.marks.push({ i, type: 'cow' }); b.vx *= -0.2; b.vy *= -0.2; }
      if (Math.abs(b.x) > half(b.y) || b.y > FAR) out.end = 'crop';
      out.pts.push({ x: b.x, y: b.y, z: b.z, ground, sp });
      if (out.end !== 'stop' || (ground && b.z === 0 && hyp(b.vx, b.vy) < 0.7)) break;
    }
    return out;
  }
  // First fielder who can get a hand to the guli, and where.
  function resolve(G, path) {
    const R = G.L, plan = [];
    for (let i = 21; i < path.pts.length; i++) {
      const p = path.pts[i]; if (p.z > 2.1) continue;
      const reach = !p.ground && p.sp > 19 ? 0.45 : 1, t = Math.max(0, i * DT - R.react);
      for (const m of G.men) if (hyp(m.x - p.x, m.y - p.y) <= reach + R.speed * t) return { i, by: m, type: p.ground ? 'field' : 'catch' };
    }
    return { i: path.pts.length - 1, by: null, type: path.end };
  }
  const value = (G, path, hit) => {
    if (hit.type === 'catch' || hit.type === 'pond') return 0;
    const p = path.pts[hit.i]; let pots = 0; for (const m of path.marks) if (m.type === 'pot' && m.i <= hit.i) pots++;
    return Math.max(0, Math.round(hyp(p.x, p.y))) * G.mult + pots * 15;
  };

  function finish(G, type, pts) {
    G.phase = 'count'; G.wait = type === 'drop' ? 1 : 1.7; G.score += pts; G.best = Math.max(G.best, pts); if (type === 'catch') G.caught++;
    G.log.push({ type, pts }); G.events.push({ type: 'result', how: type, pts, mult: G.mult, dist: G.hit ? Math.round(hyp(G.b.x, G.b.y)) : 0, x: G.b.x, y: G.b.y });
  }
  function next(G) {
    G.turn++; G.misses = 0;
    if (G.turn >= TURNS) { const won = G.score >= G.target; G.over = { won, stars: won ? 1 + (G.score >= bonus(G)) + (G.caught === 0) : 0 }; G.phase = 'over'; G.events.push({ type: 'over', won }); return; }
    place(G); ready(G);
  }
  const bonus = G => Math.round(G.target * 1.35 / 5) * 5;

  function walk(o, x, y, d) { const l = hyp(x - o.x, y - o.y); if (l < 0.05) { o.run = 0; return; } const k = Math.min(1, d / l); o.dir = x < o.x ? -1 : 1; o.x += (x - o.x) * k; o.y += (y - o.y) * k; o.run = 1; }
  function step(G, dt) {
    if (G.over) return; G.t += dt; G.swing = Math.max(0, G.swing - dt); G.cool = Math.max(0, G.cool - dt);
    if (G.phase === 'ready' || G.phase === 'air') { for (const m of G.men) walk(m, m.hx, m.hy, 7 * dt); for (const w of G.cows) walk(w, w.hx, w.hy, 3 * dt); }
    if (G.phase === 'air') {
      const b = G.b, d = dt * pace(G); b.vz -= GRAV * d; b.z += b.vz * d; b.spin += d * 13;
      if (b.z <= 0) {
        b.z = 0; const lost = G.mult > 1 || ++G.misses >= 3;
        if (lost) finish(G, 'drop', 0); else { G.events.push({ type: 'miss', left: 3 - G.misses }); ready(G); }
      }
    } else if (G.phase === 'flight') {
      G.i = Math.min(G.hit.i, G.i + 1); const p = G.path.pts[G.i], e = G.path.pts[G.hit.i], b = G.b; b.x = p.x; b.y = p.y; b.z = p.z; b.spin += dt * 20;
      for (const m of G.path.marks) if (m.i === G.i) { if (m.type === 'pot') G.pots[m.j].broken = true; G.events.push({ type: m.type, x: p.x, y: p.y, z: p.z }); }
      if (G.i * DT > G.L.react) for (const m of G.men) if (m === G.hit.by || hyp(m.x - e.x, m.y - e.y) > 3) walk(m, e.x, e.y, G.L.speed * dt); else m.run = 0;
      if (G.i >= G.hit.i) { if (G.hit.by) G.hit.by.has = true; for (const m of G.men) m.run = 0; finish(G, G.hit.type, value(G, G.path, G.hit)); }
    } else if (G.phase === 'count') { G.wait -= dt; if (G.wait <= 0) { for (const m of G.men) m.has = false; next(G); } }
  }
  const api = { TURNS, SWEET, LEVELS, TARGET, FAR, MAXMULT, half, hyp, rng, clamp, quality, pace, bonus, newGame, flick, juggle, swing, step, fly, resolve, value, inReach };
  if (typeof module !== 'undefined') module.exports = api; else root.Dang = api;
})(typeof window !== 'undefined' ? window : globalThis);
