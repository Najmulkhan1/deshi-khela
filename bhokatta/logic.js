/* Game rules only: no drawing, no sound. Runs in the page and in Node tests. */
(function (root) {
  const W = 400;
  const CFG = {
    rounds: 10, hp: 100, segs: 12,
    cut: [8, 42], tiredBonus: 2, pullGuard: 0.1,
    hurt: { drift: 4, warn: 4, pull: 62, tired: 1 },
    warn: 0.75, pull: 0.9, tired: 1.3,
    catchR: 34, catchHeal: 10, catchScore: 50, cutScore: 100, comboTime: 5,
    birdHit: 10, roundHeal: 20, maxUp: 4,
  };
  const UPS = ['manja', 'suta', 'dheel', 'logi'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* Thread from hand (ax, ay) to kite (x, y), as points. The same points are drawn and tested for crossing. */
  function thread(o) {
    const pts = [], dx = o.x - o.ax, dy = o.y - o.ay, sag = Math.hypot(dx, dy) * 0.09;
    const cx = o.ax + dx * 0.55, cy = o.ay + dy * 0.45 + sag;
    for (let i = 0; i <= CFG.segs; i++) {
      const t = i / CFG.segs, u = 1 - t;
      pts.push([u * u * o.ax + 2 * u * t * cx + t * t * o.x, u * u * o.ay + 2 * u * t * cy + t * t * o.y]);
    }
    return pts;
  }
  function meet(p, q) {
    for (let i = p.length - 1; i > 0; i--) for (let j = q.length - 1; j > 0; j--) {
      const [x1, y1] = p[i], [x2, y2] = p[i - 1], [x3, y3] = q[j], [x4, y4] = q[j - 1];
      const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
      if (Math.abs(d) < 1e-9) continue;
      const s = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
      if (s >= 0 && s <= 1 && u >= 0 && u <= 1) return [x1 + s * (x2 - x1), y1 + s * (y2 - y1)];
    }
    return null;
  }

  const sky = (g) => ({ l: 24, r: W - 24, t: 100, b: g.H - 250 });

  function create(opts) {
    opts = opts || {};
    const H = opts.H || 800;
    const g = {
      H, t: 0, round: 0, phase: 'play', score: 0, cuts: 0, catches: 0, combo: 0, comboT: 0,
      up: { manja: 0, suta: 0, dheel: 0, logi: 0 },
      p: { ax: 204, ay: H - 104, x: 200, y: H * 0.45, tx: 200, ty: H * 0.45, vx: 0, vy: 0, hp: CFG.hp, max: CFG.hp, saw: 0 },
      rivals: [], loose: [], birds: [], queue: [], spawnIn: 1, birdIn: 6, nextId: 1, events: [],
      rng: opts.rng || Math.random,
    };
    nextRound(g);
    return g;
  }

  function setH(g, H) {
    const d = H - g.H; g.H = H; g.p.ay += d;
    g.rivals.forEach((r) => { r.ay += d; });
    const s = sky(g); g.p.ty = clamp(g.p.ty, s.t, s.b);
  }

  const isBoss = (n) => n === 5 || n === 10;
  function nextRound(g) {
    g.round++; g.phase = 'play'; g.spawnIn = 1.2; g.birdIn = 5; g.birds = [];
    const n = isBoss(g.round) ? 3 : Math.min(9, 1 + g.round);
    g.queue = Array(n).fill('normal').map((k) => (g.round > 2 && g.rng() < 0.3 ? 'quick' : k));
    if (isBoss(g.round)) g.queue.splice(1, 0, 'boss');
    g.p.hp = Math.min(g.p.max, g.p.hp + (g.round > 1 ? CFG.roundHeal : 0));
    g.events.push({ type: 'round', n: g.round });
  }

  function spawn(g) {
    const kind = g.queue.shift(), free = [30, 90, 146, 262, 318, 372].filter((a) => !g.rivals.some((r) => r.ax === a));
    const ax = free[Math.floor(g.rng() * free.length)], n = g.round, boss = kind === 'boss';
    const hp = boss ? 110 + n * 14 : (kind === 'quick' ? 28 : 38) + n * 7;
    g.rivals.push({
      id: g.nextId++, kind, look: Math.floor(g.rng() * 6), ax, ay: g.H - 150, x: ax, y: g.H - 190, vx: 0, vy: 0,
      tx: ax, ty: 200, think: 0, hp, max: hp, power: 1 + n * 0.05 + (boss ? 0.25 : 0),
      speed: kind === 'quick' ? 150 : boss ? 85 : 85 + n * 5, state: 'drift', st: 1.5 + g.rng() * 2, age: 0, cross: null,
    });
  }

  function think(g, r) {
    const s = sky(g), p = g.p;
    if (g.rng() < 0.15 + g.round * 0.06) { // hunt: put our thread across the player's
      const mx = p.ax + (p.x - p.ax) * 0.75, my = p.ay + (p.y - p.ay) * 0.75, k = 1.35 + g.rng() * 0.35;
      r.tx = r.ax + (mx - r.ax) * k; r.ty = r.ay + (my - r.ay) * k;
    } else { r.tx = s.l + g.rng() * (s.r - s.l); r.ty = s.t + g.rng() * (s.b - s.t); }
    r.tx = clamp(r.tx, s.l, s.r); r.ty = clamp(r.ty, s.t, s.b);
    r.think = 1.2 + g.rng() * 1.8;
  }

  function chase(o, dt, gain, max, ease) {
    let vx = (o.tx - o.x) * gain, vy = (o.ty - o.y) * gain;
    const v = Math.hypot(vx, vy); if (v > max) { vx *= max / v; vy *= max / v; }
    const k = Math.min(1, dt * ease);
    o.vx += (vx - o.vx) * k; o.vy += (vy - o.vy) * k; o.x += o.vx * dt; o.y += o.vy * dt;
  }

  function letGo(g, o, mine) {
    g.loose.push({ x: o.x, y: o.y, vx: (g.rng() < 0.5 ? -1 : 1) * (18 + g.rng() * 16), vy: -30, t: 0, look: o.look, kind: o.kind, mine });
  }

  function hurt(g, n) {
    if (g.phase !== 'play') return;
    g.p.hp -= n;
    if (g.p.hp <= 0) { g.p.hp = 0; g.phase = 'over'; letGo(g, g.p, true); g.events.push({ type: 'over' }); }
  }

  function step(g, dt) {
    g.t += dt;
    const p = g.p, s = sky(g), playing = g.phase === 'play';
    chase(p, dt, 11, 680, 16);
    p.saw += (Math.min(1, Math.hypot(p.vx, p.vy) / 260) - p.saw) * Math.min(1, dt * 7);
    if (g.comboT > 0 && (g.comboT -= dt) <= 0) g.combo = 0;

    if (playing) {
      const room = isBoss(g.round) ? 3 : Math.min(4, 1 + Math.floor(g.round / 2));
      g.spawnIn -= dt;
      if (g.spawnIn <= 0 && g.queue.length && g.rivals.length < room) { spawn(g); g.spawnIn = 1.6; }
      if (g.round >= 3 && (g.birdIn -= dt) <= 0) {
        const d = g.rng() < 0.5 ? 1 : -1;
        g.birds.push({ x: d > 0 ? -30 : W + 30, y0: s.t + g.rng() * (s.b - s.t), y: -99, vx: d * (80 + g.round * 5), t: 0, hit: false });
        g.birdIn = 9 - g.round * 0.45;
      }
    }

    const mine = thread(p);
    for (const r of g.rivals) {
      r.age += dt; r.think -= dt; r.st -= dt;
      if (r.think <= 0) think(g, r);
      if (r.st <= 0) {
        const next = { drift: 'warn', warn: 'pull', pull: 'tired', tired: 'drift' }[r.state];
        r.state = next;
        r.st = next === 'drift' ? Math.max(1, 2.6 - g.round * 0.1) + g.rng() * 1.6 : CFG[next];
        g.events.push({ type: next, id: r.id, crossing: !!r.cross });
      }
      chase(r, dt, 2.2, r.speed * (r.state === 'pull' ? 1.5 : r.state === 'tired' ? 0.4 : 1), 4);
      r.cross = playing && r.age > 1 ? meet(mine, thread(r)) : null;
      if (!r.cross || g.phase !== 'play') continue;
      let d = (CFG.cut[0] + CFG.cut[1] * p.saw) * (1 + g.up.manja * 0.25);
      if (r.state === 'tired') d *= CFG.tiredBonus; else if (r.state === 'pull') d *= CFG.pullGuard;
      r.hp -= d * dt;
      if (r.hp > 0) hurt(g, CFG.hurt[r.state] * r.power * (r.state === 'pull' ? Math.pow(0.78, g.up.dheel) : 1) * dt);
      else {
        g.combo++; g.comboT = CFG.comboTime; g.cuts++;
        const pts = CFG.cutScore * (r.kind === 'boss' ? 5 : 1) * Math.min(5, g.combo);
        g.score += pts; letGo(g, r, false);
        g.events.push({ type: 'cut', x: r.cross[0], y: r.cross[1], pts, combo: g.combo, boss: r.kind === 'boss' });
      }
    }
    g.rivals = g.rivals.filter((r) => r.hp > 0);

    for (const l of g.loose) {
      l.t += dt; l.vy = Math.min(34, l.vy + 22 * dt);
      l.x += (l.vx + Math.sin(l.t * 2.2) * 26) * dt; l.y += l.vy * dt;
      if (!l.mine && g.phase === 'play' && l.t > 0.5 && Math.hypot(l.x - p.x, l.y - p.y) < CFG.catchR * (1 + g.up.logi * 0.4)) {
        l.gone = true; g.catches++; g.score += CFG.catchScore;
        p.hp = Math.min(p.max, p.hp + CFG.catchHeal + g.up.logi * 5);
        g.events.push({ type: 'catch', x: l.x, y: l.y, pts: CFG.catchScore });
      }
      if (l.x < -40 || l.x > W + 40 || l.y > g.H - 150) l.gone = true;
    }
    g.loose = g.loose.filter((l) => !l.gone);

    for (const b of g.birds) {
      b.t += dt; b.x += b.vx * dt; b.y = b.y0 + Math.sin(b.t * 2) * 16;
      if (!b.hit && g.phase === 'play' && Math.hypot(b.x - p.x, b.y - p.y) < 26) {
        b.hit = true; g.events.push({ type: 'bird', x: b.x, y: b.y }); hurt(g, CFG.birdHit);
      }
    }
    g.birds = g.birds.filter((b) => b.x > -50 && b.x < W + 50);

    // Leave time to catch the last kite before the round closes.
    if (g.phase === 'play' && !g.queue.length && !g.rivals.length && !g.loose.length) {
      g.phase = g.round >= CFG.rounds ? 'won' : 'clear';
      g.events.push({ type: g.phase });
    }
  }

  function steer(g, dx, dy) {
    const s = sky(g);
    g.p.tx = clamp(g.p.tx + dx, s.l, s.r); g.p.ty = clamp(g.p.ty + dy, s.t, s.b);
  }

  function offers(g) {
    const a = UPS.filter((u) => g.up[u] < CFG.maxUp);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(g.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, 3);
  }
  function choose(g, u) {
    if (g.phase !== 'clear' || !(g.up[u] < CFG.maxUp)) return false;
    g.up[u]++;
    if (u === 'suta') { g.p.max += 25; g.p.hp += 25; }
    nextRound(g);
    return true;
  }

  const api = { W, CFG, UPS, create, setH, step, steer, offers, choose, thread, meet, sky, isBoss };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
