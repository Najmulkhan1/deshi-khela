/* Rules of the game. No drawing or DOM here, so the tests can run it in Node.
   Distances are logical pixels; y grows forward along the road. */
(function (root) {
  'use strict';
  const City = root.City || require('./city.js');
  const ROAD_L = 52, ROAD_R = 308, LANES = [84, 148, 212, 276]; // left-hand traffic: 0,1 ours, 2,3 oncoming
  const JR = 130, RW = 26, RL = 46, DAY = 95;
  const KINDS = {
    bus:   { w: 44, l: 118, v: [70, 95] },
    car:   { w: 33, l: 62, v: [90, 125] },
    cng:   { w: 27, l: 44, v: [95, 135] },
    bike:  { w: 13, l: 36, v: [110, 150] },
    riksha:{ w: 26, l: 46, v: [60, 85] },
    van:   { w: 30, l: 54, v: [45, 65] },
  };
  const PEOPLE = {
    student: { name: 'ছাত্র', say: 'মামা, যাবেন?', fare: 1, rush: 1, soft: 1, from: 1 },
    office:  { name: 'অফিসের স্যার', say: 'জলদি চলেন!', fare: 1.35, rush: 1.6, soft: .7, from: 1 },
    khala:   { name: 'খালা', say: 'ঝাঁকি দিও না বাবা', fare: 1.25, rush: .7, soft: 1.8, from: 2 },
    dada:    { name: 'দাদু', say: 'আস্তে ধীরে চলো', fare: .9, rush: .45, soft: 1.3, from: 2 },
    bride:   { name: 'নতুন বউ', say: 'সাবধানে, ডিম আছে!', fare: 1.8, rush: 1.1, soft: 2.2, from: 4 },
  };
  const UPGRADES = {
    pedal: { name: 'চেইন ও প্যাডেল', info: 'রিকশা জোরে চলে' },
    brake: { name: 'ব্রেক', info: 'অল্প জায়গায় থামে' },
    bell:  { name: 'বেল', info: 'তাড়াতাড়ি আবার বাজানো যায়' },
    seat:  { name: 'গদি', info: 'ঝাঁকি কম লাগে, বকশিশ বাড়ে' },
  };
  const COSTS = [60, 130, 240, 400];

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, s | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const joma = day => Math.round(Math.min(170, 45 + 14 * (day - 1)) / 5) * 5;
  const upgradeCost = lv => COSTS[lv]; // undefined when full

  function newDay(day, up, seed, start) {
    up = Object.assign({ pedal: 0, brake: 0, bell: 0, seat: 0 }, up);
    const g = {
      day, up, r: rng(seed), t: 0, x: LANES[0], y: 0, v: 0, lean: 0, wheels: 3, inv: 0, bell: 0, shake: 0,
      vmax: 165 + 13 * up.pedal, acc: 115 + 18 * up.pedal, brk: 230 + 50 * up.brake, bellWait: 6 - up.bell,
      soft: 1 - .16 * up.seat, joma: joma(day), money: 0, rides: 0, squeezes: 0,
      cars: [], holes: [], goats: [], digs: [], wait: null, ride: null, board: 0,
      nextHole: 420, nextGoat: 1500, nextDig: 2300, behind: 3, over: null, ev: [], id: 1,
    };
    g.gap = Math.max(150, 222 - 9 * day);
    start = City.P[start] ? start : 'nilkhet'; g.seen = [start];
    enter(g, start, pick(g, City.adj[start]));
    callPassenger(g, 330);
    return g;
  }
  /* Junction geometry. A road ends at y = 0; its centre is JR further on; a road leaving at angle `a` starts JR beyond that.
     path() bends the straight lane coordinates (x, s) round that corner on a true arc. Angles are clockwise from "ahead". */
  const spin = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
  function path(a, x, s) {
    if (s <= 0) return { x, y: s, a: 0 };
    if (s >= 2 * JR) { const p = spin(x - 180, s - JR, a); return { x: 180 + p[0], y: JR + p[1], a }; }
    if (Math.abs(a) < .02) return { x, y: s, a: 0 };
    const o = 180 + Math.sign(a) * JR / Math.tan(Math.abs(a) / 2), t = a * s / (2 * JR), p = spin(x - o, 0, t);
    return { x: o + p[0], y: p[1], a: t };
  }
  // where something at lane coordinates (x, y) really is, in the frame of the current road
  function pose(g, x, y, exit) {
    if (y < 0 && g.prev) { const a = g.prev.a, q = path(a, x, y + 2 * JR), p = spin(q.x - 180, q.y - JR, -a); return { x: 180 + p[0], y: p[1] - JR, a: q.a - a }; }
    if (y > g.J) { const q = path(g.exits[(exit || 0) % g.exits.length].a, x, y - g.J); q.y += g.J; return q; }
    return { x, y, a: 0 };
  }
  // the inside of a bend is shorter than the outside; keep the speed over the ground steady
  function bend(g) {
    if (g.y >= 0 || !g.prev || Math.abs(g.prev.a) < .1) return 1;
    const a = Math.abs(g.prev.a), r = JR / Math.tan(a / 2) + (g.prev.a > 0 ? 180 - g.x : g.x - 180);
    return clamp(2 * JR / (a * Math.max(20, r)), .75, 1.7);
  }
  // start along the road from one junction to the next
  function enter(g, from, to, prev, cars) {
    const e = City.road(from, to);
    Object.assign(g, { from, to, road: e.name, look: e.look, metro: e.metro, km: e.km, J: Math.round(e.px), roadSeed: e.i, exits: City.exits(from, to),
      prev: prev || null, y: prev ? g.y - prev.J - 2 * JR : 0, cars: cars || [], holes: [], goats: [], digs: [], nextHole: 420, nextGoat: 380 + g.r() * 1100, nextDig: 480 + g.r() * 900, wait: null, board: 0 });
    for (let i = 0; i < 4; i++) fillLane(g, i, 260 + g.r() * 160);
    if (g.ride) aim(g); else if (g.t > 0 && g.t < DAY) g.wait = { who: newFace(g), y: between(g, 300, g.J - 360) };
  }
  // place the stop, or find which way to go at the next junction
  function aim(g) {
    const q = g.ride;
    if (q.to === g.to) { q.y = g.J - 200; q.next = null; q.path = []; q.px = 0; q.km = 0; }
    else { const w = City.route(g.from, g.to, q.to); q.y = Infinity; q.next = w.path[0]; q.path = w.path; q.px = w.px; q.km = w.km; }
  }
  const left = g => !g.ride ? 0 : isFinite(g.ride.y) ? g.ride.y - g.y : g.J - g.y + g.ride.px - 200;
  const leftKm = g => !g.ride ? 0 : Math.max(0, (isFinite(g.ride.y) ? g.ride.y - g.y : g.J - g.y) / g.J * g.km + g.ride.km);
  function chooseGoal(g) {
    const near = [], lim = g.day < 3 ? 2300 : 3300;
    for (const id in City.P) if (id !== g.to && id !== g.from) { const w = City.route(g.from, g.to, id); if (w) { const d = g.J - g.y + w.px; near.push([d, id]); } }
    near.sort((a, b) => a[0] - b[0]); const ok = near.filter(n => n[0] < lim);
    return pick(g, ok.length ? ok : near.slice(0, 1))[1];
  }
  const band = (g, x) => clamp(Math.floor((x - ROAD_L) / ((ROAD_R - ROAD_L) / g.exits.length)), 0, g.exits.length - 1);
  function turn(g) {
    const e = g.exits[band(g, g.x)], at = g.to; if (!g.seen.includes(at)) g.seen.push(at);
    const wrong = !!(g.ride && g.ride.next && g.ride.next !== e.to);
    const n = g.exits.length, k = g.exits.indexOf(e), off = g.J + 2 * JR, come = [], stay = [];
    for (const c of g.cars) if (c.ex % n === k && c.y > (c.dir > 0 ? g.J : off)) { c.y -= off; come.push(c); } else stay.push(c); // vehicles going our way stay with us
    enter(g, at, e.to, { a: e.a, J: g.J, look: g.look, metro: g.metro, seed: g.roadSeed, exits: g.exits, k, at, cars: stay, holes: g.holes }, come); g.turns = (g.turns || 0) + 1;
    g.ev.push({ t: 'turn', a: e.a, x: LANES[1], at, road: g.road, wrong });
  }
  const pick = (g, a) => a[Math.floor(g.r() * a.length)];
  const between = (g, a, b) => a + g.r() * (b - a);

  function addCar(g, lane, y, kind) {
    const k = kind || pick(g, g.look === 'old' ? ['riksha', 'riksha', 'riksha', 'van', 'van', 'bike', 'cng'] : g.day < 2 ? ['car', 'cng', 'riksha', 'van', 'bike'] : g.look === 'posh' ? ['bus', 'car', 'car', 'car', 'cng', 'bike', 'riksha'] : g.day < 10 ? ['bus', 'car', 'cng', 'cng', 'riksha', 'riksha', 'van', 'bike', 'bike'] : ['bus', 'bus', 'car', 'cng', 'cng', 'riksha', 'riksha', 'van', 'bike']);
    const K = KINDS[k], tv = between(g, K.v[0], K.v[1]);
    const c = { id: g.id++, ex: Math.floor(g.r() * 60), k, lane, x: LANES[lane], y, w: K.w, l: K.l, dir: lane < 2 ? 1 : -1, tv, v: tv,
      stop: between(g, 4, 10), halt: 0, hurry: 0, tone: Math.floor(g.r() * 4), stuck: 0 };
    g.cars.push(c); return c;
  }
  function fillLane(g, lane, start) {
    let far = start === undefined ? g.y + 640 : start;
    for (const c of g.cars) if (c.lane === lane) far = Math.max(far, c.y + c.l / 2 + 20);
    while (far < g.y + 900) {
      far += between(g, .5, 1.7) * g.gap * (lane > 1 ? 1.8 : 1);
      const c = addCar(g, lane, far); c.y += c.l / 2; far = c.y + c.l / 2 + 20;
    }
  }
  const newFace = g => pick(g, Object.keys(PEOPLE).filter(k => PEOPLE[k].from <= g.day));
  function callPassenger(g, ahead) { // nobody waits right at a junction; the next road will have someone
    const y = g.y + (ahead || between(g, 520, 900)); g.wait = y < g.J - 340 ? { who: newFace(g), y } : null;
  }
  const latGap = (a, b) => Math.abs(a.x - b.x) - (a.w + b.w) / 2;
  const lonGap = (a, b) => Math.abs(a.y - b.y) - (a.l + b.l) / 2;
  const me = g => ({ x: g.x, y: g.y, w: RW, l: RL, v: g.v });

  function laneFree(g, c, lane) {
    const box = { x: LANES[lane], y: c.y, w: c.w, l: c.l };
    for (const o of g.cars) if (o !== c && latGap(box, o) < 3 && lonGap(box, o) < 26) return false;
    for (const d of g.digs) if (latGap(box, d) < 3 && lonGap(box, d) < 150) return false;
    const p = me(g); return !(latGap(box, p) < 3 && lonGap(box, p) < 30);
  }
  const otherLane = l => l ^ 1;

  function moveCars(g, dt) {
    const p = me(g);
    for (const c of g.cars) {
      let want = c.tv * (c.hurry > 0 ? 1.7 : 1), blockStatic = false;
      c.hurry -= dt;
      if (c.k === 'bus' && c.dir > 0) { // buses stop wherever they like
        c.stop -= dt;
        if (c.stop < 0 && c.hurry <= 0 && c.y > 60 && c.y < g.J - 260) { c.halt = 2.4; c.stop = between(g, 6, 12); }
        c.halt -= dt; if (c.y > g.J - 150 || c.y < 0) c.halt = 0; if (c.halt > 0 && c.hurry <= 0) want = 0;
      }
      const see = (o, ov, still) => {
        const d = (o.y - c.y) * c.dir;
        if (d <= 0 || latGap(c, o) > 1) return;
        const gap = d - (c.l + o.l) / 2;
        if (gap > 220) return;
        want = Math.min(want, Math.max(0, ov * c.dir + (gap - 16) * 1.3));
        if (still && gap < 170) blockStatic = true;
      };
      for (const o of g.cars) if (o !== c && o.dir === c.dir) see(o, o.v * o.dir, false);
      for (const o of g.digs) see(o, 0, true);
      for (const o of g.goats) see(o, 0, false);
      if (c.dir < 0 && g.J - g.y < 600 && c.y - c.l / 2 > g.J + 2 * JR + 8) see({ x: c.x, y: g.J + 2 * JR + 8, w: 40, l: 0 }, 0, false);
      if (c.dir < 0 && g.y < 0 && c.y - c.l / 2 > 8) see({ x: c.x, y: 8, w: 40, l: 0 }, 0, false); // the traffic police hold the other side
      if (g.inv <= 0) see(p, g.v, g.v < 25);
      if (blockStatic && Math.abs(c.x - LANES[c.lane]) < 2 && laneFree(g, c, otherLane(c.lane))) c.lane = otherLane(c.lane);
      c.v += clamp(want - c.v, -300 * dt, 85 * dt);
      const dx = LANES[c.lane] - c.x;
      c.x += clamp(dx, -70 * dt, 70 * dt);
      c.y += c.v * c.dir * dt;
    }
    g.cars = g.cars.filter(c => c.y > g.y - 520 && c.y < g.y + 1500);
    for (let i = 0; i < 4; i++) fillLane(g, i);
    g.behind -= dt;
    if (g.behind < 0) { // traffic catches up from behind while we wait
      g.behind = between(g, 2, 4.5);
      const lane = g.r() < .5 ? 0 : 1, probe = { x: LANES[lane], y: g.y - 460, w: 44, l: 118 };
      if (g.v < 70 && !g.cars.some(o => latGap(o, probe) < 3 && lonGap(o, probe) < 40)) addCar(g, lane, g.y - 460, pick(g, ['car', 'cng', 'bike']));
    }
  }

  function hurt(g, what) {
    g.wheels--; g.inv = 1.7; g.v = 0; g.shake = 1;
    if (g.ride) g.ride.comfort = Math.max(0, g.ride.comfort - 40 * g.soft);
    g.ev.push({ t: 'hit', what });
    if (g.wheels <= 0) finish(g, 'broken');
  }
  function finish(g, why) {
    if (g.over) return;
    g.over = { why, ok: g.money >= g.joma, left: Math.max(0, g.money - g.joma) };
    g.ev.push({ t: 'over' });
  }

  function ring(g) {
    if (g.bell > 0 || g.over) return false;
    g.bell = g.bellWait; g.ev.push({ t: 'bell' });
    const p = me(g);
    for (const c of g.cars) {
      const d = c.y - g.y;
      if (d < 0 || d > 260 || latGap(c, p) > 14) continue;
      if (laneFree(g, c, otherLane(c.lane))) c.lane = otherLane(c.lane); else if (c.dir > 0) c.hurry = 2.5;
      c.halt = 0; c.heard = 1;
    }
    for (const a of g.goats) if (Math.abs(a.y - g.y) < 300) a.run = 2.6;
    return true;
  }

  const inBay = (g, y) => Math.abs(g.y - y) < 54 && g.x < 114;
  // braking near a stop rolls gently into the yellow box, unless something is in the way
  function easeInto(g) {
    const stop = g.ride ? g.ride.y : g.wait ? g.wait.y : Infinity, d = stop - g.y;
    if (!(d > 4 && d < 170) || g.x > 114 || g.v < 60) return g.brk;
    const p = me(g); for (const o of [...g.cars, ...g.digs, ...g.goats]) if (o.y > g.y && latGap(o, p) < 6 && lonGap(o, p) < d + 30) return g.brk;
    return g.v > Math.min(110, Math.sqrt(1.3 * g.brk * d)) ? g.brk : 0; // slow at once, then roll the last bit
  }

  function step(g, dt, inp) {
    if (g.over) return;
    g.t += dt; g.bell = Math.max(0, g.bell - dt); g.shake = Math.max(0, g.shake - dt * 2.5);
    // riding
    const go = inp.pedal && !g.board; // stay put while someone climbs on or off
    const top = g.vmax * (inp.limit || 1); // a half-pushed stick rides slower
    if (go) g.v = g.v < top ? Math.min(top, g.v + g.acc * dt) : Math.max(top, g.v - 110 * dt); else g.v = Math.max(0, g.v - easeInto(g) * dt);
    const tx = clamp(inp.x === undefined ? g.x : inp.x, ROAD_L + RW / 2 + 1, ROAD_R - RW / 2 - 1);
    const side = go ? 80 + g.v * 1.25 : g.v * 1.6, dx = clamp((tx - g.x) * 13, -side, side);
    g.x += dx * dt; g.lean += (dx / 200 - g.lean) * Math.min(1, dt * 10);
    const oldY = g.y; g.y += g.v * bend(g) * dt;
    if (g.prev) { // what we left behind at the junction carries on for a moment
      for (const c of g.prev.cars) { if (c.dir > 0 && c.y < g.prev.J && c.y > g.prev.J - 90) c.v = Math.max(0, c.v - 200 * dt); c.y += c.v * c.dir * dt; }
      if (g.y > 560) g.prev = null;
    }

    const before = g.cars.map(c => c.y - oldY);
    const list = g.cars; moveCars(g, dt);
    const p = me(g);

    // squeezing past traffic at speed earns a little
    list.forEach((c, i) => {
      const lg = latGap(c, p);
      if (!c.sq && before[i] > 0 && c.y - g.y <= 0 && lg >= 0 && lg < 11 && g.v > 100 && g.inv <= 0) {
        c.sq = true; g.money += 2; g.squeezes++; g.ev.push({ t: 'squeeze', x: (c.x + g.x) / 2, y: g.y });
      }
    });

    // collisions
    let touching = false; if (g.y < 0) g.safe = true; // nobody is knocked over in the middle of a turn
    const open = () => g.inv <= 0 && !g.safe;
    for (const c of g.cars) {
      if (latGap(c, p) < -3 && lonGap(c, p) < -3) {
        if (c.dir > 0 && c.y < g.y && lonGap(c, p) > -14) { c.v = 0; c.y = g.y - (c.l + RL) / 2; continue; } // it stops behind us
        touching = true; if (open()) { hurt(g, c.k); c.v *= .3; }
      }
    }
    for (const d of g.digs) if (latGap(d, p) < -3 && lonGap(d, p) < -3) { touching = true; if (open()) hurt(g, 'dig'); }
    for (const a of g.goats) {
      const nx = a.x + a.dir * 42 * (a.run || 1) * dt, box = { x: nx + a.dir * 14, y: a.y, w: a.w, l: a.l + 70 };
      if (!g.cars.some(c => latGap(c, box) < 0 && lonGap(c, box) < 0)) a.x = nx;
      if (!a.hit && latGap(a, p) < -2 && lonGap(a, p) < -2 && open()) { a.hit = true; a.run = 3.5; hurt(g, 'goat'); }
    }
    if (g.over) return;
    if (g.y >= 0 && !touching) g.safe = false;
    g.inv -= dt; if (touching && g.inv < .25) g.inv = .25;
    for (const h of g.holes) if (!h.done && Math.hypot((h.x - g.x), (h.y - g.y - 8) * .8) < h.r + 7) {
      h.done = true; const k = g.v / 170;
      if (k > .3) { g.shake = Math.max(g.shake, .6); g.v *= .6; g.ev.push({ t: 'hole' });
        if (g.ride) g.ride.comfort = Math.max(0, g.ride.comfort - 20 * k * g.soft * PEOPLE[g.ride.who].soft); }
    }

    // road furniture ahead
    const keepClear = y => (g.wait && Math.abs(g.wait.y - y) < 170) || (g.ride && Math.abs(g.ride.y - y) < 170);
    if (g.y + 900 > g.nextHole && g.nextHole < g.J - 30) { g.holes.push({ x: between(g, 70, 290), y: g.nextHole + 0, r: between(g, 9, 15), s: g.r() }); g.nextHole += between(g, 130, 420) * Math.max(.5, 1.1 - g.day * .05); }
    if (g.y + 700 > g.nextGoat && g.nextGoat < g.J - 200) { const dir = g.r() < .5 ? 1 : -1; g.goats.push({ x: dir > 0 ? 40 : 320, y: g.nextGoat, w: 14, l: 16, dir, run: 0 }); g.nextGoat += between(g, 900, 1900); }
    if (g.y + 900 > g.nextDig && g.nextDig < g.J - 420) {
      if (g.day >= 3) { const lane = g.r() < .4 ? 0 : 1, d = { x: LANES[lane], y: g.nextDig, w: 52, l: 74 };
        if (!keepClear(d.y) && !g.cars.some(c => latGap(c, d) < 2 && lonGap(c, d) < 20)) g.digs.push(d); }
      g.nextDig += between(g, 1300, 2600);
    }
    for (const k of ['holes', 'goats', 'digs']) g[k] = g[k].filter(o => o.y > g.y - 420 && o.x > 10 && o.x < 350);

    // passengers
    if (g.ride) {
      const q = g.ride, P = PEOPLE[q.who];
      q.time = Math.max(0, q.time - dt * P.rush / q.par);
      if (g.v < 20 && inBay(g, q.y)) {
        g.board += dt;
        if (g.board > .45) {
          const mood = (q.time + q.comfort / 100) / 2, tip = Math.round(q.fare * .6 * mood);
          g.money += q.fare + tip; g.rides++; g.ride = null; g.board = 0; if (!g.seen.includes(q.to)) g.seen.push(q.to);
          g.ev.push({ t: 'paid', at: q.to, fare: q.fare, tip, mood }); if (g.t < DAY) callPassenger(g);
        }
      } else g.board = 0;
      if (g.ride && g.y > q.y + 150) { // rode past the stop
        const half = Math.round(q.fare / 2); g.money += half; g.ride = null; g.board = 0;
        g.ev.push({ t: 'missed', fare: half }); if (g.t < DAY) callPassenger(g);
      }
    } else if (g.wait) {
      if (g.v < 20 && inBay(g, g.wait.y)) {
        g.board += dt;
        if (g.board > .45) {
          const P = PEOPLE[g.wait.who];
          g.ride = { who: g.wait.who, comfort: 100, time: 1, to: chooseGoal(g) }; aim(g);
          const dist = left(g); Object.assign(g.ride, { dist, fare: Math.round((9 + dist / 75) * P.fare), par: dist / 60 + 2 * (g.ride.path.length + 1) });
          g.digs = g.digs.filter(d => Math.abs(d.y - g.ride.y) > 170);
          g.wait = null; g.board = 0; g.ev.push({ t: 'on', who: g.ride.who, to: g.ride.to });
        }
      } else g.board = 0;
      if (g.wait && g.y > g.wait.y + 170) callPassenger(g);
    }
    if (g.y > g.J) turn(g);
    if (g.t >= DAY && !g.ride) finish(g, 'evening'); // the last ride may be completed
    if (g.t >= DAY + 40) finish(g, 'evening');
  }

  root.Logic = { newDay, JR, path, pose, bend, left, leftKm, band, enter, aim, step, ring, joma, upgradeCost, latGap, lonGap, KINDS, PEOPLE, UPGRADES, LANES, ROAD_L, ROAD_R, RW, RL, DAY };
  if (typeof module !== 'undefined') module.exports = root.Logic;
})(typeof window !== 'undefined' ? window : globalThis);
