/* Game rules only: no drawing, no sound. Runs in the page and in Node tests. */
(function (root) {
  const ITEMS = { rong: { price: 5, tea: true }, dudh: { price: 10, tea: true }, biscuit: { price: 5, tea: false } };
  const CFG = {
    day: 120, lives: 3, spots: 3, traySize: 4,
    kettleCups: 4, pour: 1.1, boil: 3.5, coldAfter: 16,
    patience: [22, 11], spawnGap: [4.5, 1.9],
    tipAbove: 0.6, tip: 5, partialBonus: 0.12,
    enter: 0.6, leave: 0.8,
  };
  const lerp = (a, b, k) => a + (b - a) * k;

  function create(opts) {
    opts = opts || {};
    return {
      t: 0, over: null, money: 0, tips: 0, served: 0, lost: 0, lives: CFG.lives,
      spots: Array(CFG.spots).fill(null), tray: Array(CFG.traySize).fill(null),
      kettles: { rong: { cups: CFG.kettleCups, pour: 0, boil: 0 }, dudh: { cups: CFG.kettleCups, pour: 0, boil: 0 } },
      spawnIn: 0.4, nextId: 1, lastLook: -1, events: [],
      tutorial: !!opts.tutorial, rng: opts.rng || Math.random,
    };
  }

  const progress = (g) => Math.min(1, g.t / CFG.day);

  function makeOrder(g) {
    if (g.tutorial) return ['dudh', 'biscuit'];
    const p = progress(g), r = g.rng();
    const count = p < 0.15 ? 1 : p < 0.5 ? (r < 0.5 ? 1 : 2) : (r < 0.25 ? 1 : r < 0.75 ? 2 : 3);
    const tea = () => (g.rng() < 0.5 ? 'rong' : 'dudh');
    // Nearly everyone comes for tea; biscuits go with it.
    if (count === 1) return [g.rng() < 0.8 ? tea() : 'biscuit'];
    if (count === 2) return [tea(), g.rng() < 0.7 ? 'biscuit' : tea()];
    return [tea(), g.rng() < 0.5 ? tea() : 'biscuit', 'biscuit'];
  }

  function spawn(g) {
    const free = g.spots.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
    if (!free.length) return false;
    const i = g.tutorial ? 1 : free[Math.floor(g.rng() * free.length)];
    let look = Math.floor(g.rng() * 6);
    if (look === g.lastLook) look = (look + 1) % 6;
    g.lastLook = look;
    const max = lerp(CFG.patience[0], CFG.patience[1], progress(g));
    g.spots[i] = {
      id: g.nextId++, look, state: 'enter', st: 0, max, patience: max,
      order: makeOrder(g).map((item) => ({ item, done: false })),
    };
    g.events.push({ type: 'arrive', spot: i });
    return true;
  }

  function finish(g, why) { g.over = why; g.events.push({ type: 'over', why }); }

  function step(g, dt) {
    if (g.over) return;
    if (!g.tutorial) g.t += dt;

    for (const k of ['rong', 'dudh']) {
      const ket = g.kettles[k];
      if (ket.pour > 0) {
        ket.pour = Math.max(0, ket.pour - dt);
        if (!ket.pour && !ket.cups) ket.boil = CFG.boil;
      } else if (ket.boil > 0) {
        ket.boil -= dt;
        if (ket.boil <= 0) { ket.boil = 0; ket.cups = CFG.kettleCups; g.events.push({ type: 'boiled', item: k }); }
      }
    }

    g.tray.forEach((s, i) => {
      if (!s) return;
      s.t += dt;
      if (s.state === 'pour' && s.t >= CFG.pour) { s.state = 'ready'; s.t = 0; g.events.push({ type: 'ready', slot: i }); }
      else if (s.state === 'ready' && ITEMS[s.item].tea && !g.tutorial && s.t >= CFG.coldAfter) { s.state = 'cold'; g.events.push({ type: 'cold', slot: i }); }
    });

    for (let i = 0; i < g.spots.length; i++) {
      const c = g.spots[i];
      if (!c) continue;
      c.st += dt;
      if (c.state === 'enter') { if (c.st >= CFG.enter) { c.state = 'wait'; c.st = 0; } }
      else if (c.state === 'wait') {
        if (!g.tutorial) c.patience -= dt;
        if (c.patience <= 0) {
          c.patience = 0; c.state = 'angry'; c.st = 0;
          g.lost++; g.lives--;
          g.events.push({ type: 'angry', spot: i });
          if (g.lives <= 0) return finish(g, 'angry');
        }
      } else if (c.st >= CFG.leave) g.spots[i] = null;
    }

    if (g.t < CFG.day) {
      if (!(g.tutorial && g.nextId > 1)) {
        g.spawnIn -= dt;
        if (g.spawnIn <= 0) g.spawnIn = spawn(g) ? lerp(CFG.spawnGap[0], CFG.spawnGap[1], progress(g)) : 0.3;
      }
    } else if (g.spots.every((c) => !c)) finish(g, 'day');
  }

  /* Kettle or biscuit jar tapped. Returns null when it worked, else the reason. */
  function take(g, item) {
    if (g.over) return 'over';
    const ket = g.kettles[item];
    if (ket && ket.boil > 0) return 'boiling';
    if (ket && ket.pour > 0) return 'busy';
    const slot = g.tray.indexOf(null);
    if (slot < 0) return 'full';
    if (ket) { ket.cups--; ket.pour = CFG.pour; }
    g.tray[slot] = { item, state: ket ? 'pour' : 'ready', t: 0 };
    g.events.push({ type: ket ? 'pour' : 'biscuit', slot });
    return null;
  }

  /* Gives the customer every ready thing on the tray that they still want. */
  function serve(g, spot) {
    const c = g.spots[spot];
    if (g.over || !c || (c.state !== 'wait' && c.state !== 'enter')) return 0;
    let given = 0;
    for (const want of c.order) {
      if (want.done) continue;
      let best = -1; // oldest cup first, so fewer go cold
      g.tray.forEach((s, i) => { if (s && s.state === 'ready' && s.item === want.item && (best < 0 || s.t > g.tray[best].t)) best = i; });
      if (best < 0) continue;
      want.done = true; given++;
      g.events.push({ type: 'give', item: want.item, slot: best, spot });
      g.tray[best] = null;
    }
    if (!given) { g.events.push({ type: 'nothing', spot }); return 0; }
    if (c.order.every((o) => o.done)) {
      const tip = c.patience / c.max > CFG.tipAbove ? CFG.tip : 0;
      const pay = c.order.reduce((n, o) => n + ITEMS[o.item].price, 0) + tip;
      g.money += pay; g.tips += tip; g.served++;
      c.state = 'happy'; c.st = 0;
      g.events.push({ type: 'paid', spot, pay, tip });
      if (g.tutorial) { g.tutorial = false; g.spawnIn = 1.2; }
    } else c.patience = Math.min(c.max, c.patience + c.max * CFG.partialBonus);
    return given;
  }

  function discard(g, slot) {
    const s = g.tray[slot];
    if (g.over || !s || s.state === 'pour') return false;
    g.tray[slot] = null;
    g.events.push({ type: 'discard', slot, item: s.item });
    return true;
  }

  const api = { ITEMS, CFG, create, step, take, serve, discard, progress };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
