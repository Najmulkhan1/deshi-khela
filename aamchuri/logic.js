/* Rules of আম চুরি. No drawing here, so Node can test it. */
(function (root) {
  'use strict';
  const W = 360, H = 640, FENCE = 580, GAP = { x: 180, half: 26 };
  const COLS = [72, 180, 288], ROWS = [80, 180, 280, 380, 480];
  const LX = [18, 126, 234, 342], LY = [30, 130, 230, 330, 430, 530];
  const CAP = 5, LIVES = 3, PR = 8;
  const RUN = 94, TIPTOE = 44, PICK_TIME = 0.75, PICK_R = 30;
  const RUN_NOISE = 62, PICK_NOISE = 58, STONE_NOISE = 140, STONE_THROW = 120, BARK_NOISE = 420;
  const PATROL = 36, SEARCH = 56, CHASE = 91, CATCH = 15;

  const hyp = Math.hypot;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  function rng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function plan(n) { // what each level contains
    return {
      trees: n === 1 ? 4 : n < 4 ? 5 : n < 10 ? 6 : 7,
      guards: n < 3 ? 1 : n < 8 ? 2 : 3,
      dogs: n < 4 ? 0 : n < 11 ? 1 : 2,
      range: Math.min(142, 104 + n * 3),
      stones: 3,
    };
  }

  function makeLevel(n) {
    const r = rng(n * 97 + 5), p = plan(n);
    const cells = [];
    ROWS.forEach((y, j) => COLS.forEach((x, i) => cells.push({ x, y, i, j })));
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    // Two trees near the bottom would make a level trivial; keep the first in the upper half.
    const top = cells.findIndex(c => c.j < 2); [cells[0], cells[top]] = [cells[top], cells[0]];
    const trees = [], bushes = [], hay = [], ponds = [], dogs = [];
    const jit = a => (r() - 0.5) * 2 * a;
    for (let i = 0; i < p.trees; i++) {
      const c = cells.pop(), left = 2 + (r() < 0.5 ? 1 : 0);
      trees.push({ x: c.x + jit(12), y: c.y + jit(12), r: 9, canopy: 38, left, max: left, pick: 0, seed: Math.floor(r() * 1e6) });
    }
    if (!trees.some(t => t.y < 230)) { const c = cells.shift(); trees.push({ x: c.x, y: c.y, r: 9, canopy: 38, left: 3, max: 3, pick: 0, seed: 7 }); }
    const nb = Math.min(4, cells.length - 1);
    for (let i = 0; i < nb; i++) { const c = cells.pop(); bushes.push({ x: c.x + jit(14), y: c.y + jit(14), r: 21, seed: Math.floor(r() * 1e6) }); }
    if (cells.length > 1 && n > 1) { const c = cells.pop(); ponds.push({ x: c.x, y: c.y, r: 32 }); }
    while (cells.length) {
      const c = cells.pop();
      hay.push({ x: c.x + jit(8), y: c.y + jit(8), r: 21 });
    }
    // Dogs sleep on lane crossings above the entrance.
    while (dogs.length < p.dogs) {
      const d = { x: LX[1 + Math.floor(r() * 2)], y: LY[1 + Math.floor(r() * 3)], wake: 0, bark: 0 };
      if (!dogs.some(o => hyp(o.x - d.x, o.y - d.y) < 60)) dogs.push(d);
    }
    const guards = [];
    for (let g = 0; g < p.guards; g++) {
      // Every guard owns a band of the orchard, so they do not bunch up.
      const span = p.guards === 1 ? 3 : 2;
      const r0 = p.guards === 1 ? 1 : p.guards === 2 ? g * 2 + (r() < 0.5 ? 0 : 1) * (g ? 0 : 1) : g + (g === 2 ? 1 : 0);
      const r1 = Math.min(r0 + span, n < 3 ? 4 : 5);
      const wide = r() < 0.6 || p.guards === 1, c0 = wide ? 0 : Math.floor(r() * 2), c1 = wide ? 3 : c0 + 2;
      let route = [[c0, r0], [c1, r0], [c1, r1], [c0, r1]].map(([c, q]) => ({ x: LX[c], y: LY[q] }));
      if (r() < 0.5) route.reverse();
      const at = g % 4, s = route[at];
      guards.push({ x: s.x, y: s.y, route, next: (at + 1) % 4, a: 0, state: 'patrol', wait: 0.6, seen: 0, tx: s.x, ty: s.y, lost: 0, look: 0, base: 0, range: p.range, half: 0.46, step: 0 });
      const gd = guards[g], q = route[gd.next]; gd.a = Math.atan2(q.y - gd.y, q.x - gd.x);
    }
    const total = trees.reduce((s, t) => s + t.left, 0);
    return { n, trees, bushes, hay, ponds, dogs, guards, total, target: Math.ceil(total * 0.6), stones: p.stones };
  }

  function newGame(n) {
    const L = makeLevel(n);
    return Object.assign(L, {
      p: { x: 180, y: 612, a: -Math.PI / 2, vx: 0, vy: 0, carry: [], hidden: false, noiseT: 0, step: 0, moving: 0 },
      banked: 0, lives: LIVES, spotted: false, t: 0, freeze: 0, stone: null, over: null, events: [],
    });
  }

  const outside = p => p.y > FENCE - 2;
  function sight(G, x0, y0, x1, y1) { // trunks and haystacks block light; ponds and bushes do not
    const dx = x1 - x0, dy = y1 - y0, d2 = dx * dx + dy * dy || 1;
    for (const list of [G.trees, G.hay]) for (const o of list) {
      const t = clamp(((o.x - x0) * dx + (o.y - y0) * dy) / d2, 0, 1);
      if (hyp(x0 + dx * t - o.x, y0 + dy * t - o.y) < o.r - 1) return false;
    }
    return true;
  }
  function inLight(G, g, x, y) {
    const dx = x - g.x, dy = y - g.y, d = hyp(dx, dy);
    if (d > g.range || y > FENCE - 2) return false;
    if (d > 20 && Math.abs(wrap(Math.atan2(dy, dx) - g.a)) > g.half) return false;
    return sight(G, g.x, g.y, x, y);
  }
  const sees = (G, g) => !G.p.hidden && !outside(G.p) && inLight(G, g, G.p.x, G.p.y);

  function collide(G, o, r) {
    for (const list of [G.trees, G.hay, G.ponds]) for (const c of list) {
      const dx = o.x - c.x, dy = o.y - c.y, d = hyp(dx, dy) || 0.01, m = c.r + r;
      if (d < m) { // push out, plus a small sideways slide so nobody sticks head-on
        o.x = c.x + dx / d * m; o.y = c.y + dy / d * m;
        o.x += -dy / d * 0.35; o.y += dx / d * 0.35;
      }
    }
    o.x = clamp(o.x, 6 + r, W - 6 - r);
  }

  function noise(G, x, y, radius, kind) {
    G.events.push({ type: 'noise', x, y, r: radius, kind });
    for (const g of G.guards) {
      if (g.state === 'chase' || hyp(g.x - x, g.y - y) > radius) continue;
      g.state = 'search'; g.tx = x; g.ty = Math.min(y, FENCE - 16); g.look = 0;
      G.events.push({ type: 'heard', g });
    }
    if (kind !== 'bark') for (const d of G.dogs) {
      if (d.wake > 0 || hyp(d.x - x, d.y - y) > radius) continue;
      d.wake = 5; d.bark = 0.35;
      G.events.push({ type: 'wake', d });
    }
  }

  function walk(G, g, tx, ty, speed, dt) {
    const dx = tx - g.x, dy = ty - g.y, d = hyp(dx, dy);
    if (d < 3) return true;
    const s = Math.min(d, speed * dt);
    g.x += dx / d * s; g.y += dy / d * s; g.step += s;
    turn(g, Math.atan2(dy, dx), dt * (speed > 60 ? 9 : 4.5));
    collide(G, g, 8);
    g.y = clamp(g.y, 14, FENCE - 14);
    return false;
  }
  function turn(g, a, max) { g.a = wrap(g.a + clamp(wrap(a - g.a), -max, max)); }

  function stepGuard(G, g, dt) {
    const p = G.p, vis = sees(G, g), d = hyp(p.x - g.x, p.y - g.y);
    if (g.state !== 'chase') {
      if (vis) {
        // Close up you are noticed at once; at the edge of the beam you have a moment.
        g.seen += dt / (0.22 + 0.75 * d / g.range);
        turn(g, Math.atan2(p.y - g.y, p.x - g.x), dt * 2.2);
        if (g.seen >= 1) {
          g.seen = 1; g.state = 'chase'; g.lost = 0; g.tx = p.x; g.ty = p.y; G.spotted = true;
          G.events.push({ type: 'spotted', g });
        }
        return;
      }
      g.seen = Math.max(0, g.seen - dt * 0.7);
    }
    if (g.state === 'chase') {
      if (outside(p)) { g.state = 'search'; g.look = 0; g.seen = 0.4; g.tx = clamp(p.x, 20, W - 20); g.ty = FENCE - 18; return; }
      g.lost = vis ? 0 : g.lost + dt;
      if (g.lost < 0.45) { g.tx = p.x; g.ty = p.y; }
      const there = walk(G, g, g.tx, g.ty, CHASE, dt);
      if (hyp(p.x - g.x, p.y - g.y) < CATCH) return caught(G, g);
      if (there || g.lost > 3) { g.state = 'search'; g.look = 0; g.seen = 0.5; g.tx = g.x; g.ty = g.y; }
      return;
    }
    if (g.state === 'search') {
      g.stuck = (g.stuck || 0) + dt;
      if (g.look > 0) {
        g.look -= dt; g.a = wrap(g.base + Math.sin((2.4 - g.look) * 2.6) * 1.3);
        if (g.look <= 0) { g.state = 'patrol'; g.wait = 0; g.stuck = 0; }
      } else if (walk(G, g, g.tx, g.ty, SEARCH, dt) || hyp(g.tx - g.x, g.ty - g.y) < 20 || g.stuck > 9) { g.look = 2.4; g.base = g.a; g.stuck = 0; }
      return;
    }
    const q = g.route[g.next];
    if (g.wait > 0) { g.wait -= dt; turn(g, Math.atan2(q.y - g.y, q.x - g.x), dt * 2.4); return; }
    if (walk(G, g, q.x, q.y, PATROL, dt)) { g.next = (g.next + 1) % g.route.length; g.wait = 0.9; }
  }

  function caught(G, g) {
    const p = G.p;
    G.lives--; G.freeze = 1.5;
    G.events.push({ type: 'caught', g, lost: p.carry.length });
    for (const t of p.carry) G.trees[t].left++; // the fruit goes back, so the level stays winnable
    p.carry = [];
    if (G.lives <= 0) finish(G, false);
  }
  function afterCaught(G) {
    Object.assign(G.p, { x: 180, y: 612, a: -Math.PI / 2, hidden: false });
    for (const g of G.guards) { g.state = 'patrol'; g.seen = 0; g.wait = 0.5; g.x = g.route[g.next].x; g.y = g.route[g.next].y; g.next = (g.next + 1) % 4; }
    for (const d of G.dogs) d.wake = 0;
  }
  function finish(G, won) {
    G.over = { won, stars: won ? 1 + (G.banked >= G.total ? 1 : 0) + (G.spotted ? 0 : 1) : 0 };
    G.events.push({ type: 'over', won });
  }
  function goHome(G) { if (!G.over && canLeave(G)) finish(G, true); }
  const canLeave = G => G.banked >= G.target && outside(G.p) && !G.freeze;

  function throwStone(G) {
    if (G.over || G.freeze || G.stones <= 0 || G.stone) return false;
    const p = G.p;
    const x1 = clamp(p.x + Math.cos(p.a) * STONE_THROW, 12, W - 12), y1 = clamp(p.y + Math.sin(p.a) * STONE_THROW, 14, FENCE - 14);
    G.stones--; G.stone = { x0: p.x, y0: p.y, x1, y1, t: 0 };
    G.events.push({ type: 'throw' });
    return true;
  }

  /** input: {x, y} joystick vector of length 0..1. Below 0.6 is tiptoe: slow and silent. */
  function step(G, input, dt) {
    if (G.over) return;
    G.t += dt;
    if (G.freeze > 0) { G.freeze -= dt; if (G.freeze <= 0) { G.freeze = 0; afterCaught(G); } return; }
    const p = G.p, m = Math.min(1, hyp(input.x, input.y)), run = m >= 0.6;
    p.moving = m < 0.12 ? 0 : run ? 2 : 1;
    if (p.moving) {
      const sp = (run ? RUN * (1 - 0.045 * p.carry.length) : TIPTOE) * dt, l = hyp(input.x, input.y), oy = p.y;
      p.x += input.x / l * sp; p.y += input.y / l * sp; p.step += sp;
      p.a = Math.atan2(input.y, input.x);
      collide(G, p, PR);
      p.y = clamp(p.y, 14, H - 12);
      const inGap = Math.abs(p.x - GAP.x) < GAP.half - PR + 2;
      if (!inGap && Math.abs(p.y - FENCE) < 9) { // the fence is solid except at the gap
        if (Math.abs(oy - FENCE) >= 9) p.y = oy < FENCE ? FENCE - 9 : FENCE + 9;
        else p.x = clamp(p.x, GAP.x - GAP.half + PR - 1.9, GAP.x + GAP.half - PR + 1.9);
      }
      if (run && !outside(p)) { p.noiseT -= dt; if (p.noiseT <= 0) { p.noiseT = 0.4; noise(G, p.x, p.y, RUN_NOISE, 'run'); } }
    } else p.noiseT = 0;
    const was = p.hidden;
    p.hidden = G.bushes.some(b => hyp(b.x - p.x, b.y - p.y) < b.r - 3);
    if (p.hidden && !was) G.events.push({ type: 'hide' });

    G.trees.forEach((t, i) => {
      const near = hyp(t.x - p.x, t.y - p.y) < PICK_R;
      if (near && !p.moving && t.left > 0 && p.carry.length < CAP) {
        t.pick += dt / PICK_TIME;
        if (t.pick >= 1) { t.pick = 0; t.left--; p.carry.push(i); G.events.push({ type: 'pick', t }); noise(G, t.x, t.y, PICK_NOISE, 'pick'); }
      } else t.pick = 0;
    });
    if (outside(p) && p.carry.length) {
      G.banked += p.carry.length; G.events.push({ type: 'bank', n: p.carry.length }); p.carry = [];
      if (G.banked >= G.total) return finish(G, true);
    }
    if (G.stone) { G.stone.t += dt / 0.55; if (G.stone.t >= 1) { const s = G.stone; G.stone = null; noise(G, s.x1, s.y1, STONE_NOISE, 'stone'); } }
    for (const d of G.dogs) if (d.wake > 0) {
      d.wake -= dt; d.bark -= dt;
      if (d.bark <= 0 && d.wake > 1) { d.bark = 1.3; noise(G, d.x, d.y, BARK_NOISE, 'bark'); }
    }
    for (const g of G.guards) { stepGuard(G, g, dt); if (G.freeze || G.over) return; }
  }

  root.Aam = { W, H, FENCE, GAP, CAP, LIVES, PICK_R, RUN_NOISE, STONE_THROW, makeLevel, newGame, step, throwStone, goHome, canLeave, inLight, sight, sees, outside, hyp, clamp, wrap, rng };
  if (typeof module !== 'undefined') module.exports = root.Aam;
})(typeof window !== 'undefined' ? window : globalThis);
