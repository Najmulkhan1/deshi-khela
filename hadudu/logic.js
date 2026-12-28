/* Match rules only: no drawing, no sound. Runs in the page and in Node tests.
   y is distance past the middle line into the other team's half; the player's own half is y < 0. */
(function (root) {
  'use strict';
  const STEP = 1 / 120, X0 = 24, X1 = 376, DEEP = 366, BACK = -120, BODY = 13;
  const RUN = 165, TOUCH = 31, GRAB = 24, HOLD = 2.6, TAP = 11, DRAGBACK = 22, EMPTY = 3, LINK = 48, REST = 1.7;

  /* sp: walking speed. range: how near the raider must be. wind: crouch time factor. w: grip. */
  const KINDS = {
    kona: { sp: 88, range: 104, wind: 1, dash: 330, dashT: 0.28, down: 0.95, w: 1 },
    chita: { sp: 114, range: 122, wind: 0.75, dash: 390, dashT: 0.28, down: 0.8, w: 0.8 },
    palo: { sp: 62, range: 92, wind: 1.2, dash: 270, dashT: 0.32, down: 1.25, w: 1.8 },
    bera: { sp: 104, range: 100, wind: 0.95, dash: 320, dashT: 0.27, down: 0.9, w: 1 },
  };
  /* team: letters for kona, chita, palo, bera; S is a pair holding hands. wind: seconds of crouch before a lunge.
     most: how many may lunge at once. mates: players on our side. */
  const LEVELS = [
    { name: 'পুবপাড়া', team: 'kkk', dom: 14, wind: 0.86, most: 1, mates: 4, note: 'নতুন দল, ধীরে ঝাঁপায়' },
    { name: 'পশ্চিমপাড়া', team: 'kkkk', dom: 13.5, wind: 0.80, most: 1, mates: 4, note: 'চারজন, সবাই সাবধানী' },
    { name: 'বাজারপাড়া', team: 'kpkk', dom: 13, wind: 0.76, most: 1, mates: 4, note: 'মাঝে এক পালোয়ান, ধরলে ছাড়ানো কঠিন' },
    { name: 'ঘাটপাড়া', team: 'kSkk', dom: 13, wind: 0.74, most: 1, mates: 4, note: 'দুজন হাত ধরে শিকল বানায়' },
    { name: 'স্কুলপাড়া', team: 'ckkkc', dom: 12.5, wind: 0.70, most: 2, mates: 4, note: 'দুই কোনায় চটপটে দুজন' },
    { name: 'চরপাড়া', team: 'bkkkb', dom: 12.5, wind: 0.68, most: 2, mates: 4, note: 'ফেরার পথ আটকে দেয়' },
    { name: 'মিলপাড়া', team: 'kpkkpk', dom: 12, wind: 0.66, most: 2, mates: 4, note: 'দুই পালোয়ান একসাথে' },
    { name: 'বটতলা', team: 'cSkkc', dom: 12, wind: 0.63, most: 2, mates: 4, note: 'শিকলের পাশে চটপটে দুজন' },
    { name: 'হাটখোলা', team: 'bkSkb', dom: 11.5, wind: 0.61, most: 2, mates: 4, note: 'শিকল সামনে, পেছনে পথ বন্ধ' },
    { name: 'নদীপার', team: 'cpkkpcb', dom: 11.5, wind: 0.58, most: 2, mates: 5, note: 'সাতজন, সব রকম খেলোয়াড়' },
    { name: 'উপজেলা দল', team: 'cbSpbc', dom: 11, wind: 0.56, most: 3, mates: 5, note: 'পাকা দল, তিনজন একসাথে ঝাঁপায়' },
    { name: 'জেলা দল', team: 'cSpSbc', dom: 11, wind: 0.53, most: 3, mates: 5, note: 'শেষ খেলা, দুই শিকল একসাথে' },
  ];
  const NAME = { k: 'kona', c: 'chita', p: 'palo', b: 'bera', S: 'kona' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (s) => (s = Math.imul(s ^ 0x5bd1e995, 0x27d4eb2d), s ^= s >>> 15, () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; });

  function create(index, seed = 1) {
    const level = LEVELS[index], defs = [];
    for (const ch of level.team) for (let k = 0; k < (ch === 'S' ? 2 : 1); k++) defs.push({ id: defs.length, kind: NAME[ch], pair: ch === 'S' ? defs.length + (k ? -1 : 1) : -1, out: false });
    const g = { index, level, defs, t: 0, acc: 0, mates: level.mates, lost: 0, empty: 0, raids: 0, state: 'raid', wait: 0, best: 0, events: [], rnd: rand(seed * 7919 + index * 31 + 5), dir: [0, 0], r: null, last: null };
    line(g); return g;
  }
  /* Everyone back to their places for the next raid. */
  function line(g) {
    const on = g.defs.filter((d) => !d.out), n = on.length;
    g.defs.forEach((d) => { d.hit = false; });
    on.forEach((d, i) => {
      const u = n === 1 ? 0.5 : i / (n - 1);
      d.hx = X0 + 40 + u * (X1 - X0 - 80) + (g.rnd() - 0.5) * 36; d.hy = 205 + g.rnd() * 30 + Math.sin(u * Math.PI) * 75 + (n > 4 && i % 2 ? 30 : 0);
      Object.assign(d, { x: d.hx, y: d.hy, st: 'guard', t: 0, cool: 0.5 + g.rnd() * 0.9, ax: 0, ay: -1, face: -Math.PI / 2, hit: false, side: i % 2 ? 1 : -1, walk: 0 });
    });
    g.r = { x: 200, y: -62, face: Math.PI / 2, vx: 0, vy: 0, dom: g.level.dom, over: false, held: 0, by: [], walk: 0, deep: 0 };
    g.alarm = false; g.state = 'raid'; g.wait = 0; g.raids++; g.last = null;
  }

  const live = (g) => g.defs.filter((d) => !d.out);
  const mate = (g, d) => { const p = d.pair < 0 ? null : g.defs[d.pair]; return p && !p.out && !p.hit ? p : null; };
  const hits = (g) => g.defs.filter((d) => d.hit).length;

  /* Struggle while held: one tap, one pull towards home. */
  function tap(g) {
    if (g.state !== 'raid' || !g.r.by.length) return false;
    g.r.y -= TAP / Math.pow(grip(g), 0.85); g.events.push({ type: 'pull' }); return true;
  }
  const grip = (g) => g.r.by.reduce((n, d) => n + KINDS[d.kind].w, 0);

  function grab(g, d) {
    const r = g.r; if (r.by.includes(d)) return;
    d.st = 'hold'; d.t = 0; const a = Math.atan2(d.y - r.y, d.x - r.x); d.ox = Math.cos(a) * 27; d.oy = Math.sin(a) * 27;
    r.by.push(d); g.events.push({ type: 'grab', n: r.by.length });
  }
  function end(g, ok, why) {
    const n = hits(g); let back = false, revived = false;
    if (ok) {
      if (n) { g.empty = 0; g.best = Math.max(g.best, n); g.defs.forEach((d) => { if (d.hit) d.out = true; }); if (n >= 2 && g.mates < g.level.mates) { g.mates++; back = true; } }
      else if (++g.empty >= EMPTY) { ok = false; why = 'empty'; }
    }
    if (!ok) {
      g.mates--; g.lost++; g.empty = 0; g.defs.forEach((d) => { d.hit = false; });
      const o = g.defs.find((d) => d.out); if (o && g.mates > 0) { revived = true; g.revive = o; }
    }
    g.r.by = []; g.last = { ok, why, n, back, revived }; g.state = 'rest'; g.wait = REST;
    g.events.push(Object.assign({ type: 'end' }, g.last));
  }

  function walk(d, tx, ty, sp, dt) {
    const dx = tx - d.x, dy = ty - d.y, q = Math.hypot(dx, dy), m = Math.min(q, sp * dt);
    if (q > 1) { d.x += dx / q * m; d.y += dy / q * m; d.walk += m; }
    d.x = clamp(d.x, X0 + BODY, X1 - BODY); d.y = clamp(d.y, 16, DEEP - BODY);
  }
  function toSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, k = clamp(((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return [Math.hypot(px - a.x - dx * k, py - a.y - dy * k), k];
  }

  function guard(g, d, on, dt) {
    const r = g.r, K = KINDS[d.kind], dx = r.x - d.x, dy = r.y - d.y, q = Math.hypot(dx, dy) || 1, p = mate(g, d);
    d.face = Math.atan2(dy, dx); d.cool -= dt;
    let tx = d.hx + clamp(r.x - 200, -70, 70) * 0.35, ty = d.hy, sp = K.sp * 0.8;
    if (r.over) {
      if (g.alarm || (d.kind === 'bera' && r.y > 125)) {
        // Cut off the way home, each from a different side.
        tx = r.x + (d.kind === 'bera' ? 26 : 52) * d.side; ty = r.y - (d.kind === 'bera' ? 62 : 30); sp = K.sp * 1.12;
        if (q < 60) { tx = d.x; ty = d.y; }
      } else if (q < 100) { tx = d.x - dx / q * 60; ty = d.y - dy / q * 60; sp = K.sp * 0.75; }
    }
    if (p && d.id > p.id) { const s = d.x >= p.x ? 1 : -1; tx = p.x + s * LINK; ty = p.y; sp = 170; }
    walk(d, tx, ty, sp, dt);
    const busy = on.filter((o) => (o.st === 'wind' || o.st === 'lunge') && !(p && o === p)).length;
    if (r.over && r.y > 8 && d.cool <= 0 && q < K.range && busy < g.level.most) {
      const quick = 0.88 + g.rnd() * 0.3;
      for (const o of p && p.st === 'guard' ? [d, p] : [d]) { o.st = 'wind'; o.t = 0; o.quick = quick; o.ax = dx / q; o.ay = dy / q; }
      g.events.push({ type: 'wind' });
    }
  }

  function tick(g, dt) {
    g.t += dt; const r = g.r;
    if (g.state === 'won' || g.state === 'lost') return;
    if (g.state === 'rest') {
      g.wait -= dt;
      if (g.last.ok) { const y = Math.max(-62, r.y - 110 * dt); r.walk += r.y - y; r.y = y; r.face = -Math.PI / 2; }
      if (g.wait > 0) return;
      if (g.last.revived) { g.revive.out = false; g.revive = null; }
      if (!live(g).length) { g.state = 'won'; g.events.push({ type: 'won' }); } else if (g.mates <= 0) { g.state = 'lost'; g.events.push({ type: 'lost' }); } else { line(g); g.events.push({ type: 'raid' }); }
      return;
    }
    const on = live(g).filter((d) => !d.hit);
    if (r.by.length) {
      r.held += dt; r.y += DRAGBACK * grip(g) * dt; r.y = Math.min(r.y, DEEP - BODY); r.vx = r.vy = 0;
      for (const d of r.by) { d.x = clamp(r.x + d.ox, X0, X1); d.y = r.y + d.oy; d.face = Math.atan2(r.y - d.y, r.x - d.x); }
    } else {
      const m = Math.hypot(g.dir[0], g.dir[1]), k = m > 1 ? 1 / m : 1, ease = Math.min(1, 16 * dt);
      r.vx += (g.dir[0] * k * RUN - r.vx) * ease; r.vy += (g.dir[1] * k * RUN - r.vy) * ease;
      r.x = clamp(r.x + r.vx * dt, X0 + BODY, X1 - BODY); r.y = clamp(r.y + r.vy * dt, BACK + BODY, DEEP - BODY);
      const v = Math.hypot(r.vx, r.vy); r.walk += v * dt; if (v > 20) r.face = Math.atan2(r.vy, r.vx);
    }
    r.deep = Math.max(r.deep, r.y);
    if (!r.over && r.y > 0) { r.over = true; g.events.push({ type: 'cross' }); }
    if (r.over && r.y <= 0) {
      // Holders who are pulled over the line are out as well.
      for (const d of r.by) { d.hit = true; d.st = 'guard'; }
      if (!hits(g) && r.deep < 40) { r.over = false; r.dom = g.level.dom; r.deep = 0; } else { end(g, true, 'home'); return; }
    }
    if (r.over) { r.dom -= dt; if (r.dom <= 0) { r.dom = 0; end(g, false, 'dom'); return; } }
    if (r.held >= HOLD) { end(g, false, 'caught'); return; }

    for (const d of on) {
      const K = KINDS[d.kind], p = mate(g, d); d.t += dt;
      if (d.st === 'guard') guard(g, d, on, dt);
      else if (d.st === 'wind') {
        const T = g.level.wind * K.wind * d.quick, dx = r.x - d.x, dy = r.y - d.y, q = Math.hypot(dx, dy) || 1;
        // The aim follows the raider at first, then is fixed.
        if (d.t < T * 0.55 && !(p && d.id > p.id && p.st === 'wind')) { d.ax = dx / q; d.ay = dy / q; }
        else if (p && d.id > p.id && p.st === 'wind') { d.ax = p.ax; d.ay = p.ay; }
        d.face = Math.atan2(d.ay, d.ax);
        if (d.t >= T || (q < 21 && r.over)) { d.st = 'lunge'; d.t = 0; g.events.push({ type: 'lunge' }); }
      } else if (d.st === 'lunge') {
        d.x = clamp(d.x + d.ax * K.dash * dt, X0 + 6, X1 - 6); d.y = clamp(d.y + d.ay * K.dash * dt, 8, DEEP - 6);
        if (d.t >= K.dashT) { d.st = 'down'; d.t = 0; }
      } else if (d.st === 'down' && d.t >= K.down) { d.st = 'guard'; d.cool = 0.7 + g.rnd() * 0.8; }
    }
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
      const a = on[i], b = on[j]; if (a.st !== 'guard' || b.st !== 'guard' || a.pair === b.id) continue;
      const dx = b.x - a.x, dy = b.y - a.y, q = Math.hypot(dx, dy) || 1; if (q < 38) { const m = Math.min(38 - q, 80 * dt) / 2; a.x -= dx / q * m; a.y -= dy / q * m; b.x += dx / q * m; b.y += dy / q * m; }
    }
    if (!r.over) return;
    for (const d of on) {
      const q = Math.hypot(r.x - d.x, r.y - d.y), p = mate(g, d);
      if (d.st === 'lunge' && q < GRAB) grab(g, d);
      else if (p && d.id < p.id && d.st !== 'down' && d.st !== 'hold' && p.st !== 'down' && p.st !== 'hold') { const [s, k] = toSeg(r.x, r.y, d, p); if (s < 15 && k > 0.2 && k < 0.8) { grab(g, d); grab(g, p); } }
      if (!r.by.length && (d.st === 'guard' || d.st === 'down') && q < TOUCH) { d.hit = true; g.alarm = true; g.events.push({ type: 'touch', id: d.id, n: hits(g) }); }
    }
  }
  /* Fixed small steps, so the frame rate never changes a match. */
  function step(g, dt) { g.acc += dt; while (g.acc >= STEP - 1e-9) { g.acc -= STEP; tick(g, STEP); } }
  const stars = (g) => (g.state !== 'won' ? 0 : g.lost === 0 ? 3 : g.lost === 1 ? 2 : 1);

  const L = { LEVELS, KINDS, X0, X1, DEEP, BACK, HOLD, TOUCH, EMPTY, create, step, tap, live, hits, mate, stars };
  if (typeof module !== 'undefined') module.exports = L; else root.L = L;
})(this);
