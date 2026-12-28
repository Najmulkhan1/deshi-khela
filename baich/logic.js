/* Race rules only: no drawing, no sound. Runs in the page and in Node tests.
   s is distance along the river, x is across it (0..400). */
(function (root) {
  'use strict';
  const HALF = 150, HULL = 13, OAR = 27, LEN = 160, STEP = 1 / 120, COUNT = 4;
  const PERFECT = 0.12, GOOD = 0.22, DRAG = 0.9, SIDE = 230, SIDEDRAG = 5;
  const METER = 14, SURGE = 4, SURGEV = 1.3, NOSE = [-55, 0, 55];
  const LANES = [-112, 38, 112], ME = -38;

  /* beat: seconds per drum beat. v: speed of steady perfect rowing. pace: rivals, as a share of v. bend: how far the river winds. */
  const LEVELS = [
    { name: 'তুরাগ', beat: 0.66, v: 200, len: 7000, pace: [0.82, 0.70, 0.56], bend: 0, gap: 640, has: ['pana'], note: 'শান্ত জল, হাত পাকানোর জায়গা' },
    { name: 'বংশী', beat: 0.64, v: 205, len: 7600, pace: [0.84, 0.72, 0.58], bend: 12, gap: 540, has: ['pana'], note: 'কচুরিপানায় নৌকা আটকে যায়' },
    { name: 'ধলেশ্বরী', beat: 0.63, v: 210, len: 8000, pace: [0.86, 0.74, 0.61], bend: 14, gap: 520, has: ['pana', 'srot'], note: 'সাদা স্রোতে পড়লে গতি বাড়ে' },
    { name: 'কালীগঙ্গা', beat: 0.62, v: 215, len: 8400, pace: [0.88, 0.77, 0.63], bend: 16, gap: 520, has: ['char', 'pana'], note: 'মাঝনদীতে বালুচর' },
    { name: 'গড়াই', beat: 0.60, v: 220, len: 8800, pace: [0.90, 0.79, 0.66], bend: 22, gap: 500, has: ['char', 'srot', 'pana'], note: 'বাঁক বেশি, স্রোতও আছে' },
    { name: 'মধুমতী', beat: 0.59, v: 225, len: 9200, pace: [0.92, 0.81, 0.68], bend: 18, gap: 500, has: ['bera', 'pana'], note: 'পাড় থেকে মাছের বেড়া নেমেছে' },
    { name: 'চিত্রা', beat: 0.58, v: 230, len: 9600, pace: [0.93, 0.83, 0.71], bend: 24, gap: 480, has: ['bera', 'srot', 'char'], note: 'বেড়ার ফাঁক গলে বেরোন' },
    { name: 'কুশিয়ারা', beat: 0.57, v: 235, len: 10000, pace: [0.95, 0.85, 0.73], bend: 20, gap: 500, has: ['ghurni', 'pana', 'srot'], note: 'ঘূর্ণি নৌকাকে টেনে নেয়' },
    { name: 'সুরমা', beat: 0.56, v: 240, len: 10400, pace: [0.97, 0.87, 0.76], bend: 26, gap: 480, has: ['ghurni', 'bera', 'pana'], note: 'ঘূর্ণি আর বেড়া একসাথে' },
    { name: 'তিতাস', beat: 0.55, v: 245, len: 10800, pace: [0.99, 0.90, 0.78], bend: 22, gap: 500, has: ['trawler', 'srot', 'pana'], note: 'উল্টো দিক থেকে ট্রলার আসে' },
    { name: 'যমুনা', beat: 0.53, v: 250, len: 11400, pace: [1.01, 0.92, 0.81], bend: 28, gap: 470, has: ['trawler', 'char', 'srot', 'bera'], note: 'বড় নদী, বড় দল' },
    { name: 'পদ্মা', beat: 0.51, v: 258, len: 12400, pace: [1.03, 0.94, 0.83], bend: 28, gap: 450, has: ['trawler', 'ghurni', 'char', 'srot', 'bera', 'pana'], note: 'শেষ বাইচ, সব বাধা একসাথে' },
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  /* Middle of the river; straight at the start line. */
  const mid = (g, s) => 200 + g.level.bend * Math.sin(s / 520) * clamp(s / 500, 0, 1);

  /* Things in the water. Every row leaves a way through on at least one side. */
  function course(g, seed) {
    const r = rand(seed), v = g.level, obs = [], strips = []; let id = 0, last = '', side = 1;
    const put = (kind, s, x, rad, o) => obs.push(Object.assign({ id, kind, s, x, r: rad, vs: 0, push: 0 }, o));
    for (let s = 900, row = 0; s < v.len - 450; s += v.gap * (0.88 + r() * 0.24), row++) {
      let kind = row < v.has.length ? v.has[row] : v.has[Math.floor(r() * v.has.length)];
      if (kind === last && v.has.length > 1) kind = v.has[(v.has.indexOf(kind) + 1) % v.has.length];
      last = kind; id++; side = r() < 0.65 ? -side : side;
      const c = mid(g, s);
      if (kind === 'pana') {
        const x = side * (15 + r() * 90);
        put('pana', s, c + x, 34); put('pana', s + 34, c + x + (r() - 0.5) * 36, 27); put('pana', s - 30, c + x + (r() - 0.5) * 36, 23);
      } else if (kind === 'char') {
        const x = side * r() * 55;
        for (const d of [-34, 0, 34]) put('char', s + d, c + x, d ? 20 : 29);
      } else if (kind === 'bera') {
        const n = 6 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) put('bera', s + i * 5, c + side * (HALF - 6 - i * 20), 8, { push: -side });
      } else if (kind === 'ghurni') put('ghurni', s, c + side * (20 + r() * 60), 78);
      else if (kind === 'trawler') { const x = side * (25 + r() * 60); for (const d of [-40, 0, 40]) put('trawler', s + d, c + x, 25, { vs: -70, off: x }); }
      else strips.push({ s, len: 420, off: side * (30 + r() * 65), w: 36 });
    }
    g.obs = obs; g.strips = strips;
  }

  const boat = (i, x) => ({ i, s: 0, x, vx: 0, v: 0, done: 0, hits: {}, slow: 0, home: x - 200, inSrot: false, inPana: false });
  function create(index) {
    const level = LEVELS[index];
    const g = { index, level, t: 0, state: 'count', me: boat(0, 200 + ME), rivals: LANES.map((x, i) => boat(i + 1, 200 + x)),
      beat: 0, hitBeat: 0, meter: 0, surge: 0, perfect: 0, strokes: 0, bumps: 0, raceT: 0, place: 0, acc: 0, events: [] };
    // The fastest rival does not always sit in the same lane.
    g.rivals.forEach((b, i) => { b.pace = level.pace[(i + index) % 3]; b.ph = i * 2.1 + index; });
    course(g, 101 + index * 37);
    return g;
  }

  /* One tap: side is -1 (left) or 1 (right). late: seconds between the last step and the tap. */
  function tap(g, side, late) {
    if (g.state !== 'race' && !(g.state === 'count' && g.t > (COUNT - 0.5) * g.level.beat)) return null;
    const P = g.level.beat, t = g.t + (late || 0), n = Math.round(t / P), err = t - n * P, a = Math.abs(err);
    const fresh = n > g.hitBeat && n >= COUNT, grade = !fresh || a > GOOD ? 'off' : a <= PERFECT ? 'perfect' : 'good';
    const power = grade === 'perfect' ? 1 : grade === 'good' ? 0.78 : fresh ? 0.3 : 0;
    if (fresh) g.hitBeat = n;
    const J = g.level.v * DRAG * P;
    g.me.v += J * power * (g.surge > 0 ? SURGEV : 1) * (g.strokes === 0 ? 2.2 : 1);
    g.me.vx += side * SIDE * (fresh ? 1 : 0.45);
    g.strokes++; if (grade === 'perfect') g.perfect++;
    if (g.surge <= 0) {
      g.meter = clamp(g.meter + (grade === 'perfect' ? 1 : grade === 'good' ? 0.5 : -1), 0, METER);
      if (g.meter >= METER) { g.meter = 0; g.surge = SURGE; g.events.push({ type: 'surge' }); }
    }
    g.events.push({ type: 'stroke', grade, side, err });
    return { grade, err };
  }

  function move(g, b, dt, mine) {
    b.x += b.vx * dt; b.s += b.v * dt;
    const c = mid(g, b.s);
    if (Math.abs(b.x - c) > HALF - HULL - 6) {
      const sgn = Math.sign(b.x - c); b.x = c + sgn * (HALF - HULL - 6);
      if (b.vx * sgn > 0) { if (mine && Math.abs(b.vx) > 110) g.events.push({ type: 'bank' }); b.vx = 0; }
      b.v *= Math.exp(-0.5 * dt);
    }
    b.inPana = false; b.inSrot = false;
    for (const o of g.obs) {
      if (Math.abs(o.s - b.s) > 190) continue;
      if (o.kind === 'ghurni') {
        const d = Math.hypot(o.s - b.s, o.x - b.x);
        if (d < o.r) { b.vx += Math.sign(o.x - b.x) * 260 * (1 - d / o.r * 0.5) * dt * (mine ? 1 : 0.4); b.v *= Math.exp(-(d < 34 ? 1.5 : 0.35) * dt); if (mine && !b.hits[o.id]) { b.hits[o.id] = 1; g.events.push({ type: 'ghurni' }); } }
        continue;
      }
      for (const n of NOSE) {
        const ds = b.s + n - o.s, dx = b.x - o.x, min = o.r + HULL;
        if (ds * ds + dx * dx >= min * min) continue;
        if (o.kind === 'pana') { b.inPana = true; if (mine && !b.hits[o.id]) { b.hits[o.id] = 1; g.events.push({ type: 'pana' }); } continue; }
        const dir = o.push || Math.sign(dx) || 1, need = Math.sqrt(min * min - ds * ds);
        // Slide off sideways rather than stopping dead.
        const gapx = need - dir * dx; if (gapx > 0) { b.x += dir * Math.min(gapx, 170 * dt); if (b.vx * dir < 0) b.vx = 0; }
        if (!b.hits[o.id]) { b.hits[o.id] = 1; b.v *= mine ? 0.45 : 0.7; if (mine) { g.bumps++; g.meter = Math.max(0, g.meter - 4); g.events.push({ type: 'bump', kind: o.kind }); } }
      }
    }
    if (b.inPana) b.v *= Math.exp(-0.9 * dt);
    for (const q of g.strips) if (b.s > q.s && b.s < q.s + q.len && Math.abs(b.x - mid(g, b.s) - q.off) < q.w) {
      b.inSrot = true; b.v += g.level.v * 0.3 * DRAG * dt;
      if (mine && !q.used) { q.used = true; g.events.push({ type: 'srot' }); }
    }
  }

  /* A rival keeps its lane, and leaves it only for something ahead. */
  function steer(g, b, dt) {
    let want = mid(g, b.s + 60) + b.home;
    const c = mid(g, b.s + 120), lo = c - HALF + 24, hi = c + HALF - 24, block = [];
    for (const o of g.obs) if (o.s > b.s - 70 && o.s < b.s + 270) { const m = (o.kind === 'ghurni' ? 40 : o.r) + HULL + 9; block.push([o.x - m, o.x + m]); }
    const free = (x) => x >= lo && x <= hi && !block.some(([p, q]) => x > p && x < q);
    if (!free(want)) { let best = null; for (let x = lo; x <= hi; x += 6) if (free(x) && (best === null || Math.abs(x - b.x) < Math.abs(best - b.x))) best = x; if (best !== null) want = best; }
    b.vx += (clamp((want - b.x) * 2.5, -85, 85) - b.vx) * Math.min(1, 6 * dt);
    const goal = g.level.v * b.pace * (1 + 0.05 * Math.sin(g.raceT * 0.45 + b.ph));
    b.v += (goal - b.v) * DRAG * dt * 1.3;
  }

  function tick(g, dt) {
    const P = g.level.beat, me = g.me; g.t += dt;
    const n = Math.floor(g.t / P + 1e-9);
    if (n > g.beat) { g.beat = n; g.events.push({ type: 'beat', n }); if (n === COUNT) { g.state = 'race'; g.events.push({ type: 'go' }); } }
    if (g.state === 'count') return;
    g.raceT += dt;
    // A beat that went by without a stroke.
    const passed = Math.floor((g.t - GOOD) / P);
    if (g.state === 'race' && passed >= COUNT && passed > g.hitBeat) { g.hitBeat = passed; if (g.surge <= 0) g.meter = Math.max(0, g.meter - 1.5); g.events.push({ type: 'skip' }); }
    g.surge = Math.max(0, g.surge - dt);
    for (const o of g.obs) if (o.vs && o.s - me.s < 900 && o.s > me.s - 700) { o.s += o.vs * dt; o.x = mid(g, o.s) + o.off; }
    me.v *= Math.exp(-DRAG * dt); me.vx *= Math.exp(-SIDEDRAG * dt);
    if (g.state === 'done') me.v += g.level.v * 0.6 * DRAG * dt;
    move(g, me, dt, true);
    for (const b of g.rivals) { steer(g, b, dt); move(g, b, dt, false); }
    const all = [me, ...g.rivals];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = all[i], b = all[j], ds = Math.abs(a.s - b.s), over = 2 * OAR - 14 - Math.abs(a.x - b.x);
      if (ds < LEN - 10 && over > 0) { const k = (a.x < b.x ? -1 : 1) * Math.min(over, 90 * dt) / 2; a.x += k; b.x -= k; if (!i && over > 8 && !b.touch) { b.touch = 1; g.events.push({ type: 'touch' }); } }
      else if (!i && ds > LEN + 40) b.touch = 0;
    }
    for (const b of all) if (!b.done && b.s >= g.level.len) {
      b.done = g.raceT;
      if (b === me) { g.place = 1 + g.rivals.filter((r) => r.done).length; g.state = 'done'; g.events.push({ type: 'finish', place: g.place }); }
    }
  }
  /* Fixed small steps, so the frame rate never changes a race. */
  function step(g, dt) { g.acc += dt; while (g.acc >= STEP - 1e-9) { g.acc -= STEP; tick(g, STEP); } }
  const place = (g) => g.place || 1 + g.rivals.filter((b) => b.s > g.me.s).length;
  const stars = (p) => Math.max(0, 4 - p);

  const L = { LEVELS, HALF, HULL, LEN, PERFECT, GOOD, METER, SURGE, COUNT, create, tap, step, mid, place, stars };
  if (typeof module !== 'undefined') module.exports = L; else root.L = L;
})(this);
