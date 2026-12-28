(() => {
  const $ = (id) => document.getElementById(id);
  const L = Logic, C = L.CFG, W = 400;
  const canvas = $('c'), ctx = canvas.getContext('2d'), stage = $('stage');
  const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const taka = (n) => '৳' + bn(n);
  const NAMES = { rong: 'রং চা', dudh: 'দুধ চা', biscuit: 'বিস্কুট' };
  const STATIONS = ['rong', 'dudh', 'biscuit'], SX = [70, 200, 330];

  const store = {
    get: (k, d) => { try { const v = localStorage.getItem('tong.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('tong.' + k, JSON.stringify(v)); } catch (e) { /* play on without saving */ } },
  };

  let H = 800, scale = 1, mode = 'menu', g = L.create(), clock = 0, last = 0;
  let floats = [], flies = [], toast = null, pressed = null, overIn = 0;
  let sound = store.get('sound', true);

  // Layout, from the bottom up.
  const y = {};
  function resize() {
    const vw = innerWidth, vh = innerHeight;
    H = Math.max(640, Math.min(900, (W * vh) / vw));
    scale = Math.min(vw / W, vh / H);
    stage.style.width = W * scale + 'px'; stage.style.height = H * scale + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    y.counter = H - 300; y.station = H - 118; y.label = H - 42;
    y.person = Math.min(1.12, Math.max(0.9, (y.counter - 150) / 190));
    y.bubble = y.counter - 158 * y.person - 76;
    draw();
  }
  const tray = () => ({ x: 14, y: y.counter + 22, w: 372, h: 84 });

  function show(next) {
    mode = next;
    $('menu').hidden = next !== 'menu'; $('paused').hidden = next !== 'pause';
    $('result').hidden = next !== 'over'; $('pauseBtn').hidden = next !== 'play';
    if (next === 'menu') {
      g = L.create(); floats = []; flies = []; toast = null;
      const best = store.get('best', 0);
      $('bestLine').hidden = !best; $('bestLine').textContent = 'সবচেয়ে বেশি আয়: ' + taka(best);
    }
  }
  function start() {
    g = L.create({ tutorial: !store.get('taught', false) });
    floats = []; flies = []; toast = null; overIn = 0;
    show('play'); Sound.play('arrive');
  }
  function finish() {
    const best = store.get('best', 0), record = g.money > best;
    if (record) store.set('best', g.money);
    const day = g.over === 'day';
    $('resTitle').textContent = day ? 'দিন শেষ, দোকান জমেছে!' : 'আজকের মতো দোকান বন্ধ';
    $('resText').textContent = record ? 'নতুন রেকর্ড! এটাই আপনার সবচেয়ে বেশি আয়।'
      : (day ? '' : 'তিনজন খদ্দের রাগ করে ফিরে গেছে। ') + 'সেরা আয় ' + taka(best) + '।';
    $('rServed').textContent = bn(g.served) + ' জন'; $('rLost').textContent = bn(g.lost) + ' জন';
    $('rTips').textContent = taka(g.tips); $('rMoney').textContent = taka(g.money);
    show('over');
  }
  const pause = () => { if (mode === 'play') show('pause'); Sound.sleep(); };
  const buzz = (ms) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* optional */ } };
  const say = (s) => { toast = { s, t: 1.8 }; };

  const slotX = (i) => { const r = tray(); return r.x + (r.w / C.traySize) * (i + 0.5); };
  function handle(e) {
    const headY = y.counter - 100;
    switch (e.type) {
      case 'arrive': case 'pour': case 'ready': case 'biscuit': case 'boiled': Sound.play(e.type); break;
      case 'give': Sound.play('give'); flies.push({ item: e.item, x0: slotX(e.slot), y0: tray().y + 42, x1: SX[e.spot], y1: headY + 30, t: 0 }); break;
      case 'paid':
        Sound.play('paid'); buzz(20);
        floats.push({ s: '+' + taka(e.pay), x: SX[e.spot], y: y.bubble + 40, t: 0, good: true });
        if (e.tip) floats.push({ s: 'বকশিশসহ!', x: SX[e.spot], y: y.bubble + 66, t: 0, good: true, small: true });
        if (!store.get('taught', false)) { store.set('taught', true); say('দারুণ! এবার দোকান সামলান'); }
        break;
      case 'angry': Sound.play('angry'); buzz(120); floats.push({ s: 'ধুর, চললাম!', x: SX[e.spot], y: y.bubble + 40, t: 0 }); break;
      case 'nothing': Sound.play('no'); say('আগে চা-বিস্কুট ট্রেতে তুলুন'); break;
      case 'cold': say('চা ঠান্ডা! ট্যাপ করে ফেলে দিন'); break;
      case 'discard': Sound.play('no'); break;
      case 'over': overIn = 1.1; if (e.why === 'day') Sound.play('day'); break;
    }
  }

  function tap(px, py) {
    const col = Math.max(0, Math.min(2, Math.floor(px / (W / 3))));
    const r = tray();
    if (py < 60) return;
    if (py < y.counter + 13) { if (g.spots[col]) L.serve(g, col); return; }
    if (py < r.y + r.h + 4) {
      const i = Math.max(0, Math.min(C.traySize - 1, Math.floor((px - r.x) / (r.w / C.traySize))));
      if (!g.tutorial) L.discard(g, i);
      return;
    }
    const kind = STATIONS[col];
    if (g.tutorial && tutorialStep().station !== kind) return;
    pressed = { kind, t: 0.14 };
    const no = L.take(g, kind);
    if (no === 'full') { Sound.play('no'); say('ট্রে ভরা! যা লাগবে না, ট্যাপ করে ফেলুন'); }
    else if (no === 'boiling') { Sound.play('no'); say('কেটলি ফুটছে, একটু সবুর'); }
  }

  function tutorialStep() {
    const c = g.spots[1];
    if (!c || c.state !== 'wait') return {};
    const left = c.order.filter((o) => !o.done).map((o) => o.item);
    const has = (k) => g.tray.some((s) => s && s.item === k);
    for (const k of left) if (!has(k)) return { station: k, s: k === 'biscuit' ? 'এবার বয়াম থেকে বিস্কুট নিন' : 'খদ্দের দুধ চা চায়, কেটলিতে ট্যাপ করুন' };
    if (g.tray.some((s) => s && s.state === 'pour')) return { s: 'চা ঢালা হচ্ছে…' };
    return { customer: true, s: 'এবার খদ্দেরকে ট্যাপ করে দিয়ে দিন' };
  }

  function update(dt) {
    clock += dt;
    if (mode === 'play') {
      L.step(g, dt);
      for (const e of g.events.splice(0)) handle(e);
      if (g.over) { overIn -= dt; if (overIn <= 0) finish(); }
    }
    if (mode !== 'pause') {
      floats.forEach((f) => { f.t += dt; }); floats = floats.filter((f) => f.t < 1.3);
      flies.forEach((f) => { f.t += dt * 3.6; }); flies = flies.filter((f) => f.t < 1);
      if (toast && (toast.t -= dt) <= 0) toast = null;
      if (pressed && (pressed.t -= dt) <= 0) pressed = null;
    }
  }

  function customer(c, i) {
    let dy = 0, dx = 0;
    if (c.state === 'enter') { const k = 1 - Math.min(1, c.st / C.enter); dy = k * k * 190; }
    if (c.state === 'happy' || c.state === 'angry') { const k = Math.max(0, (c.st - 0.35) / (C.leave - 0.35)); dy = k * k * 200; }
    const mood = c.patience / c.max;
    if (c.state === 'wait' && mood < 0.25) dx = Math.sin(clock * 30) * 1.5;
    Art.at(SX[i] + dx, y.counter + 4 + dy, y.person, () => Art.person(c.look, mood, c.state === 'happy', clock));
  }

  function draw() {
    Art.use(ctx);
    const p = mode === 'menu' ? 0.12 : L.progress(g);
    Art.street(W, H, y.counter, p, clock);
    Art.shopFrame(W, H, y.counter, p, clock);
    if (y.bubble > 215) Art.sign((132 + y.bubble) / 2);
    if (mode === 'menu') [0, 1, 2].forEach((n) => Art.at(SX[n], y.counter + 4, y.person, () => Art.person([3, 0, 1][n], 1, n === 1, clock)));
    g.spots.forEach((c, i) => { if (c) customer(c, i); });
    g.spots.forEach((c, i) => { if (c && c.state === 'wait') Art.bubble(SX[i], y.bubble, c.order, c.patience / c.max); });
    Art.counter(W, H, y.counter);
    Art.tray(tray(), g.tray, clock, C.pour);
    const down = (k) => !!pressed && pressed.kind === k;
    Art.kettle(SX[0], y.station, '#8E9AA0', g.kettles.rong, C, clock, down('rong'));
    Art.kettle(SX[1], y.station, '#D9A24E', g.kettles.dudh, C, clock + 2, down('dudh'));
    Art.jar(SX[2], y.station, down('biscuit'));
    STATIONS.forEach((k, i) => Art.label(SX[i], y.label, NAMES[k], taka(L.ITEMS[k].price)));
    if (mode !== 'menu') Art.hud(taka(g.money), g.lives, C.lives, p);

    for (const f of flies) Art.item(f.item, f.x0 + (f.x1 - f.x0) * f.t, f.y0 + (f.y1 - f.y0) * f.t - Math.sin(f.t * Math.PI) * 40, 1.2);
    for (const f of floats) { ctx.globalAlpha = Math.min(1, (1.3 - f.t) * 3); Art.text(f.s, f.x, f.y - f.t * 34, f.small ? 16 : 23, f.good ? '#FFE27A' : '#FFD9CF', 'center', Art.INK); ctx.globalAlpha = 1; }
    if (mode === 'play' && g.tutorial) {
      const s = tutorialStep();
      if (s.s) Art.note(s.s, 84, 1);
      if (s.station) Art.pointer(SX[STATIONS.indexOf(s.station)], y.station - 34, clock);
      if (s.customer) Art.pointer(SX[1], y.counter - 48, clock);
    } else if (toast) Art.note(toast.s, 84, Math.min(1, toast.t * 4));
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    update(dt); draw(); requestAnimationFrame(frame);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    tap(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
  });
  const soundLabels = () => document.querySelectorAll('[data-sound]').forEach((b) => { b.textContent = sound ? 'শব্দ চালু' : 'শব্দ বন্ধ'; b.setAttribute('aria-pressed', sound); });
  document.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => { sound = !sound; store.set('sound', sound); Sound.set(sound); soundLabels(); Sound.play('ready'); }));
  $('playBtn').onclick = $('againBtn').onclick = start;
  $('pauseBtn').onclick = pause;
  $('resumeBtn').onclick = () => show('play');
  $('quitBtn').onclick = $('homeBtn').onclick = () => show('menu');
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.onAndroidPause = pause;
  window.onAndroidBack = () => {
    if (mode === 'play') { pause(); return true; }
    if (mode === 'pause') { show('play'); return true; }
    if (mode === 'over') { show('menu'); return true; }
    return false;
  };
  addEventListener('resize', resize);

  Sound.set(sound); soundLabels(); show('menu'); resize(); requestAnimationFrame(frame);
  // Read-only view of the running game, for debugging from the console.
  window.tongDebug = () => ({ mode, H, y: { ...y }, game: JSON.parse(JSON.stringify(g)) });
})();
