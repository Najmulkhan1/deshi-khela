/* Rules of the cast net. No drawing here, so the tests can run it in Node. */
const L = (() => {
  'use strict';
  const W = 360, ROPE = 600, SMALL = 900, FLY = 0.28, HAUL = 0.75, MEND = 4;
  /* v: cruising speed, dash: speed when startled, n: shoal size, gap: space between fish in a shoal */
  const KINDS = {
    puti:    { name: 'পুঁটি', price: 10, len: 17, v: 26, dash: 48, n: [5, 8], gap: 17 },
    tilapia: { name: 'তেলাপিয়া', price: 25, len: 30, v: 20, dash: 55, n: [2, 3], gap: 30 },
    koi:     { name: 'কই', price: 45, len: 26, v: 34, dash: 72, n: [2, 3], gap: 26, darts: true },
    rui:     { name: 'রুই', price: 90, len: 54, v: 25, dash: 78, n: [1, 1], gap: 0 },
    ilish:   { name: 'ইলিশ', price: 130, len: 42, v: 62, dash: 85, n: [2, 3], gap: 32 },
    boal:    { name: 'বোয়াল', price: 220, len: 74, v: 30, dash: 108, n: [1, 1], gap: 0 },
    jatka:   { name: 'জাটকা', price: -60, len: 20, v: 40, dash: 50, n: [4, 6], gap: 19, bad: true },
    shushuk: { name: 'শুশুক', price: 0, len: 98, v: 36, dash: 40, n: [1, 1], gap: 0, bad: true },
  };
  /* target: money for one star. Two and three stars need more; see stars(). */
  const LEVELS = [
    { name: 'বাড়ির পুকুর', note: 'মাছ ঘিরে গোল আঁকুন, আঙুল তুললেই জাল পড়বে।', time: 50, target: 500, every: 2.6, max: 5, mix: { puti: 3, tilapia: 3 } },
    { name: 'গ্রামের খাল', note: 'স্রোত আছে। মাছ যেদিকে যাচ্ছে, জাল একটু সেদিকে।', time: 55, target: 500, every: 2.4, max: 5, flow: 16, mix: { puti: 3, tilapia: 2, rui: 2 } },
    { name: 'শাপলার বিল', note: 'বাঁশের খুঁটি জালে পড়লে জাল ছিঁড়ে যায়।', time: 60, target: 600, every: 2.2, max: 6, posts: 4, mix: { puti: 3, koi: 3, rui: 2 } },
    { name: 'হাকালুকি হাওর', note: 'বোয়াল খুব চটপটে। বড় গোল লাগবে, আর সে থাকবে মাঝখানে।', time: 60, target: 650, every: 2.1, max: 6, posts: 2, mix: { puti: 3, koi: 2, rui: 2, boal: 2 } },
    { name: 'মেঘনার মোহনা', note: 'ছোট রুপালি মাছ জাটকা। ধরলে জরিমানা।', time: 60, target: 600, every: 2, max: 6, flow: 14, mix: { ilish: 3, jatka: 3, puti: 2 } },
    { name: 'সুন্দরবনের খাড়ি', note: 'শুশুক জালে পড়লে জাল ছিঁড়ে বেরিয়ে যায়।', time: 65, target: 650, every: 2, max: 7, posts: 3, mix: { shushuk: 2, rui: 2, koi: 2, boal: 2, puti: 2 } },
    { name: 'রাতের পদ্মা', note: 'হারিকেনের আলো যেখানে, মাছ সেখানেই ভালো দেখা যায়।', time: 65, target: 700, every: 1.8, max: 7, night: true, mix: { ilish: 3, jatka: 2, rui: 2, boal: 1 } },
    { name: 'ভরা বর্ষা', note: 'জোর স্রোত, সব মাছ একসঙ্গে। দেখে শুনে জাল ফেলুন।', time: 75, target: 600, every: 1.4, max: 8, flow: 20, posts: 2, mix: { ilish: 3, jatka: 1, boal: 2, rui: 2, shushuk: 1, puti: 2 } },
  ];

  const rnd = (g) => { g.seed = (g.seed * 48271) % 2147483647; return g.seed / 2147483647; };
  const between = (g, a, b) => a + rnd(g) * (b - a);

  /* ---------- geometry ---------- */
  /* A net opens outwards, so whatever shape is drawn, the net is its convex hull. */
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
    const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return half(p).concat(half(p.reverse()));
  }
  function area(h) { let s = 0; h.forEach((a, i) => { const b = h[(i + 1) % h.length]; s += a[0] * b[1] - b[0] * a[1]; }); return Math.abs(s) / 2; }
  function centre(h) {
    let s = 0, x = 0, y = 0; h.forEach((a, i) => { const b = h[(i + 1) % h.length], k = a[0] * b[1] - b[0] * a[1]; s += k; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k; });
    return s ? [x / (3 * s), y / (3 * s)] : h[0];
  }
  function inside(h, x, y) {
    let sign = 0; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], k = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (k) { if (sign && Math.sign(k) !== sign) return false; sign = Math.sign(k); } }
    return h.length > 2;
  }
  /* A bigger net takes longer to reach the bottom, which gives fish longer to get out. */
  const sinkTime = (a) => 0.3 + 0.55 * a / 30000;

  /* ---------- setup ---------- */
  function create(index, seed = 7, H = 600) {
    const v = LEVELS[index], g = { index, level: v, H, seed: (seed * 7919) % 2147483646 + 1, t: 0, left: v.time, money: 0, state: 'play', shoals: [], net: null, next: null, posts: [], lamps: [], tally: {}, fine: 0, casts: 0, best: 0, wait: 0, events: [] };
    for (let i = 0, tries = 0; i < (v.posts || 0) && tries < 200; tries++) {
      const p = [between(g, 50, W - 50), between(g, 90, H - 110)];
      if (g.posts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 105)) { g.posts.push(p); i++; }
    }
    if (v.night) g.lamps = [0, 1].map((i) => ({ x: 0, y: 0, a: i * Math.PI + 0.7, r: 105 }));
    moveLamps(g); for (let i = 0; i < 3; i++) spawn(g, true); return g;
  }
  function moveLamps(g) { for (const [i, l] of g.lamps.entries()) { l.x = W / 2 + 95 * Math.cos(l.a + g.t * 0.16); l.y = g.H / 2 + (g.H / 2 - 110) * Math.sin(l.a + g.t * (0.16 + i * 0.03)); } }
  function spawn(g, already) {
    const m = Object.entries(g.level.mix); let k = rnd(g) * m.reduce((s, e) => s + e[1], 0), kind = m[0][0];
    for (const [n, w] of m) { kind = n; if ((k -= w) < 0) break; }
    const K = KINDS[kind], right = rnd(g) < 0.5, n = Math.floor(between(g, K.n[0], K.n[1] + 1)), base = (right ? Math.PI : 0) + between(g, -0.4, 0.4);
    const s = { kind, x: already ? between(g, 70, W - 70) : right ? W + 60 : -60, y: between(g, 100, g.H - 100), base, h: base, ph: between(g, 0, 6.28), was: already, fish: [] };
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + s.ph, r = i ? K.gap * Math.sqrt(i) : 0, ox = Math.cos(a) * r, oy = Math.sin(a) * r * 0.8;
      s.fish.push({ kind, x: s.x + ox, y: s.y + oy, ox, oy, h: base, scare: 0, dx: 0, dy: 0, ph: between(g, 0, 6.28) });
    }
    g.shoals.push(s);
  }

  /* ---------- casting ---------- */
  /* '' when the net is thrown (or waits for the haul to end), otherwise why not. */
  function cast(g, pts) {
    if (g.state !== 'play' || g.left <= 0) return 'over';
    const h = hull(pts); if (h.length < 3 || area(h) < SMALL) return 'small';
    if (g.net) { if (g.net.phase !== 'haul') return 'busy'; g.next = h; return ''; }
    throwNet(g, h); return '';
  }
  function throwNet(g, h) { g.net = { hull: h, c: centre(h), sink: sinkTime(area(h)), phase: 'fly', t: 0, got: [] }; g.casts++; g.events.push({ type: 'throw' }); }
  const snag = (g, h) => g.posts.find((p) => inside(h, p[0], p[1]));
  function tear(g, why) { g.net.phase = 'torn'; g.net.t = 0; g.net.got = []; g.events.push({ type: 'torn', why }); }
  function land(g) {
    const n = g.net; n.phase = 'sink'; n.t = 0; g.events.push({ type: 'splash', x: n.c[0], y: n.c[1] });
    if (snag(g, n.hull)) return tear(g, 'post');
    for (const s of g.shoals) for (const f of s.fish) {
      const dx = f.x - n.c[0], dy = f.y - n.c[1], q = Math.hypot(dx, dy) || 1;
      if (!inside(n.hull, f.x, f.y) && q > 150) continue;
      // Startled fish bolt away from the middle of the net, partly the way they were already going.
      let x = dx / q + Math.cos(f.h) * 0.7, y = dy / q + Math.sin(f.h) * 0.7; const m = Math.hypot(x, y) || 1;
      f.dx = x / m; f.dy = y / m; f.scare = 0.95;
    }
  }
  const bonus = (n) => (n >= 7 ? 2 : n >= 4 ? 1.5 : 1);
  function settle(g) {
    const n = g.net, all = g.shoals.flatMap((s) => s.fish).filter((f) => inside(n.hull, f.x, f.y));
    if (all.some((f) => f.kind === 'shushuk')) return tear(g, 'shushuk');
    n.phase = 'haul'; n.t = 0; n.got = all; for (const s of g.shoals) s.fish = s.fish.filter((f) => !all.includes(f));
    let sum = 0, fine = 0, good = 0; for (const f of all) { const K = KINDS[f.kind]; g.tally[f.kind] = (g.tally[f.kind] || 0) + 1; if (K.bad) fine -= K.price; else { sum += K.price; good++; } }
    const pay = Math.round(sum * bonus(good)); g.fine += fine; g.best = Math.max(g.best, pay); g.money = Math.max(0, g.money + pay - fine);
    g.events.push({ type: all.length ? 'catch' : 'empty', pay, fine, good, bonus: bonus(good), x: n.c[0], y: n.c[1] });
  }

  /* ---------- one tick ---------- */
  function swim(g, dt) {
    const flow = g.level.flow || 0;
    for (const s of g.shoals) {
      const K = KINDS[s.kind]; s.h = s.base + 0.45 * Math.sin(g.t * 0.7 + s.ph);
      if (s.y < 80) s.base += Math.sign(Math.cos(s.base)) * dt * 0.8; if (s.y > g.H - 90) s.base -= Math.sign(Math.cos(s.base)) * dt * 0.8;
      const v = K.v * (K.darts ? (Math.sin(g.t * 2.2 + s.ph) > 0.25 ? 2.1 : 0.35) : 1), vx = Math.cos(s.h) * v + flow, vy = Math.sin(s.h) * v;
      s.x += vx * dt; s.y += vy * dt; if (s.x > 0 && s.x < W) s.was = true;
      for (const f of s.fish) {
        let x, y;
        if (f.scare > 0) { f.scare -= dt; x = f.dx * K.dash; y = f.dy * K.dash; f.h = Math.atan2(y, x); } else {
          const ex = s.x + f.ox - f.x, ey = s.y + f.oy + 3 * Math.sin(g.t * 2 + f.ph) - f.y; x = vx + ex * 0.9; y = vy + ey * 0.9;
          let d = Math.atan2(y, x - flow) - f.h; d = Math.atan2(Math.sin(d), Math.cos(d)); f.h += d * Math.min(1, dt * 6);
        }
        f.x += x * dt; f.y += y * dt;
      }
    }
    g.shoals = g.shoals.filter((s) => s.fish.length && !(s.was && (s.x < -80 || s.x > W + 80)));
    if ((g.wait -= dt) <= 0 && g.shoals.length < g.level.max) { spawn(g); g.wait = g.level.every * between(g, 0.7, 1.3); }
  }
  function step(g, dt) {
    if (g.state !== 'play') return; g.t += dt; moveLamps(g); swim(g, dt);
    const was = Math.ceil(g.left); g.left = Math.max(0, g.left - dt); if (g.left > 0 && g.left < 10 && Math.ceil(g.left) < was) g.events.push({ type: 'tick' });
    const n = g.net;
    if (n) {
      n.t += dt;
      if (n.phase === 'fly' && n.t >= FLY) land(g);
      else if (n.phase === 'sink' && n.t >= n.sink) settle(g);
      else if ((n.phase === 'haul' && n.t >= HAUL) || (n.phase === 'torn' && n.t >= MEND)) { g.net = null; if (g.next && g.left > 0) throwNet(g, g.next); g.next = null; }
    }
    // A net already in the air when time runs out still counts.
    if (g.left <= 0 && (!g.net || g.net.phase === 'torn')) { g.state = g.money >= g.level.target ? 'won' : 'lost'; g.events.push({ type: g.state }); }
  }
  const marks = (v) => [v.target, v.target * 1.5, v.target * 2];
  const stars = (g) => marks(g.level).filter((m) => g.money >= m).length;
  return { W, ROPE, FLY, HAUL, MEND, KINDS, LEVELS, hull, area, centre, inside, sinkTime, snag, bonus, create, cast, step, marks, stars };
})();
if (typeof module !== 'undefined') module.exports = L;
