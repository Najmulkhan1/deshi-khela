(() => {
  const $ = (id) => document.getElementById(id);
  const L = Logic, A = Art, W = L.W, canvas = $('c'), ctx = canvas.getContext('2d'), stage = $('stage'), back = document.createElement('canvas');
  const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem('bhokatta.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('bhokatta.' + k, JSON.stringify(v)); } catch (e) { /* play on without saving */ } },
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const UP = {
    manja: ['কাচের মাঞ্জা', 'সুতা ২৫% বেশি ধারালো', '<path d="M8 36L36 8" stroke="#D81E5B" stroke-width="5"/><path d="M12 14l5 5M20 6l4 7M26 30l6 5M34 22l6 4" stroke="#2B1838" stroke-width="3"/>'],
    suta: ['মোটা সুতা', 'সুতার জোর ২৫ বাড়ে, সঙ্গে সঙ্গে মেরামতও', '<path d="M10 8h24M10 36h24" stroke="#2B1838" stroke-width="6"/><path d="M14 11h16v22H14z" fill="#D81E5B"/><path d="M14 17h16M14 22h16M14 27h16" stroke="#FFF6E3" stroke-width="2"/>'],
    dheel: ['পাকা হাতের ঢিল', 'প্রতিপক্ষের টানে ক্ষতি ২২% কম', '<path d="M5 12c10 0 8 18 17 18s7-18 17-18" fill="none" stroke="#D81E5B" stroke-width="4"/><path d="M5 38h34" stroke="#2B1838" stroke-width="4"/>'],
    logi: ['লম্বা লগি', 'কাটা ঘুড়ি দূর থেকে ধরা যায়, সুতাও বেশি মেলে', '<path d="M8 40L27 15" stroke="#2B1838" stroke-width="4"/><path d="M30 3l10 11-10 11-10-11z" fill="#D81E5B"/>'],
  };

  let H = 800, scale = 1, mode = 'menu', g, clock = 0, last = 0, acc = 0, endIn = 0;
  let floats = [], sparks = [], works = [], banner = null, shake = 0, toast = null, workIn = 1, sound = store.get('sound', true);
  let taught = store.get('taught', false), moved = 0;
  const p01 = () => (mode === 'menu' ? 0.3 : (g.round - 1) / (L.CFG.rounds - 1));

  function paintBack() {
    back.width = canvas.width; back.height = canvas.height;
    const b = back.getContext('2d'); b.setTransform(back.width / W, 0, 0, back.height / H, 0, 0); A.scenery(b, W, H, p01());
  }
  function resize() {
    const vw = innerWidth, vh = innerHeight; if (!vw || !vh) return;
    H = Math.max(640, Math.min(920, (W * vh) / vw)); scale = Math.min(vw / W, vh / H);
    stage.style.width = W * scale + 'px'; stage.style.height = H * scale + 'px';
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    L.setH(g, H); paintBack(); draw();
  }

  function show(next) {
    mode = next;
    for (const [id, m] of [['menu', 'menu'], ['paused', 'pause'], ['shop', 'shop'], ['result', 'over']]) $(id).hidden = next !== m;
    $('pauseBtn').hidden = next !== 'play';
    if (next !== 'play') Sound.saw(0);
    if (next === 'menu') {
      g = L.create({ H }); g.p.ty = g.p.y = H * 0.42; clear();
      const best = store.get('best', 0); $('bestLine').hidden = !best; $('bestLine').textContent = 'সেরা স্কোর: ' + bn(best);
      if (canvas.width) paintBack();
    }
  }
  function clear() { floats = []; sparks = []; works = []; banner = null; toast = null; shake = 0; endIn = 0; acc = 0; }
  function start() { g = L.create({ H }); clear(); moved = 0; show('play'); paintBack(); }
  const pause = () => { if (mode === 'play') { drag = null; show('pause'); } Sound.sleep(); };
  const buzz = (ms) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* optional */ } };

  function openShop() {
    $('shopTitle').textContent = bn(g.round) + ' নম্বর দফা জিতেছেন!';
    $('ups').replaceChildren(...L.offers(g).map((u) => {
      const b = document.createElement('button'); b.className = 'up';
      b.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true">' + UP[u][2] + '</svg><span><b>' + UP[u][0] + (g.up[u] ? ' (আছে ' + bn(g.up[u]) + 'টা)' : '') + '</b><span>' + UP[u][1] + '</span></span>';
      b.onclick = () => { if (L.choose(g, u)) { show('play'); paintBack(); } };
      return b;
    }));
    show('shop');
  }
  function finish() {
    const won = g.phase === 'won', best = store.get('best', 0), rec = g.score > best;
    if (rec) store.set('best', g.score);
    $('resTitle').textContent = won ? 'আকাশ এখন আপনার!' : 'আপনার ঘুড়ি কাটা গেছে';
    $('resText').textContent = (won ? 'সাকরাইনের দশ দফাই জিতেছেন। ' : '') + (rec ? 'নতুন সেরা স্কোর!' : 'সেরা স্কোর ' + bn(best) + '।');
    $('rRound').textContent = bn(g.round) + '/' + bn(L.CFG.rounds); $('rCuts').textContent = bn(g.cuts); $('rCatch').textContent = bn(g.catches); $('rScore').textContent = bn(g.score);
    show('over');
  }

  function burst(x, y, n, cols, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (0.3 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 0.4 + Math.random() * 0.5, c: cols[i % cols.length] }); } }
  function handle(e) {
    switch (e.type) {
      case 'round': Sound.play('round'); banner = { s: bn(e.n) + ' নম্বর দফা', sub: L.isBoss(e.n) ? 'ওস্তাদের ঘুড়ি আসছে!' : e.n === 3 ? 'কাক থেকে সাবধান' : '', t: 0, life: 1.9 }; break;
      case 'warn': if (e.crossing) Sound.play('warn'); break;
      case 'cut':
        Sound.play('cut'); buzz(45); shake = 0.25; burst(e.x, e.y, 26, [A.PAPER, A.GOLD, A.PINK], 170);
        banner = { s: 'ভোকাট্টা!', sub: e.combo > 1 ? 'পরপর ' + bn(e.combo) + 'টা!' : e.boss ? 'ওস্তাদ কুপোকাত!' : '', t: 0, life: 1.2, big: true };
        floats.push({ s: '+' + bn(e.pts), x: e.x, y: e.y, t: 0 });
        if (!taught) { taught = true; store.set('taught', true); toast = { s: 'কাটা ঘুড়িটা ধরুন, সুতা মেরামত হবে', t: 3.5 }; }
        break;
      case 'catch': Sound.play('catch'); buzz(15); floats.push({ s: 'ধরেছি! +' + bn(e.pts), x: e.x, y: e.y, t: 0 }); break;
      case 'bird': Sound.play('bird'); buzz(60); shake = 0.2; burst(e.x, e.y, 9, ['#17101F'], 90); break;
      case 'over': Sound.play('over'); buzz(200); endIn = 1.8; break;
      case 'clear': endIn = 0.6; break;
      case 'won': Sound.play('won'); endIn = 2.6; break;
    }
  }

  const keys = {};
  function update(dt) {
    clock += dt;
    if (mode === 'pause' || mode === 'shop') return;
    if (mode === 'play') {
      const k = 330 * dt, kx = (keys.ArrowRight ? k : 0) - (keys.ArrowLeft ? k : 0), ky = (keys.ArrowDown ? k : 0) - (keys.ArrowUp ? k : 0);
      if (kx || ky) { L.steer(g, kx, ky); moved += k; }
      for (acc += dt; acc >= 1 / 120; acc -= 1 / 120) L.step(g, 1 / 120);
      for (const e of g.events.splice(0)) handle(e);
      const crossing = g.rivals.filter((r) => r.cross);
      Sound.saw(crossing.length ? 0.15 + g.p.saw * 0.85 : 0);
      for (const r of crossing) if (Math.random() < dt * (12 + 50 * g.p.saw)) burst(r.cross[0], r.cross[1], 1, [A.GOLD, A.PAPER], 110);
      if (endIn > 0 && (endIn -= dt) <= 0) { if (g.phase === 'clear') openShop(); else finish(); }
    }
    for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < 1.2);
    for (const s of sparks) { s.t += dt; s.vy += 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } sparks = sparks.filter((s) => s.t < s.life);
    if (banner && (banner.t += dt) > banner.life) banner = null;
    if (toast && (toast.t -= dt) <= 0) toast = null;
    shake = Math.max(0, shake - dt);
    if (A.night(p01()) && (workIn -= dt) <= 0) {
      works.push({ x: 40 + Math.random() * 320, y: 110 + Math.random() * H * 0.3, t: 0, c: ['#F7C35F', '#EF5D7F', '#6FD0C0', '#B79BF0'][Math.floor(Math.random() * 4)], r: 34 + Math.random() * 30 });
      workIn = 1.2 + Math.random() * 2.4; if (mode === 'play') Sound.play('boom');
    }
    for (const w of works) w.t += dt; works = works.filter((w) => w.t < 1.5);
  }

  function hint() {
    if (toast) return toast.s;
    if (taught || g.round > 1 || g.phase !== 'play') return null;
    if (moved < 150) return 'আঙুল টেনে ঘুড়ি ওড়ান';
    const r = g.rivals.find((q) => q.age > 1); if (!r) return null;
    if (r.cross && (r.state === 'warn' || r.state === 'pull')) return 'লাল সুতা! টান আসছে, সরে যান';
    if (r.cross) return 'দ্রুত এপাশ-ওপাশ টেনে সুতা কাটুন';
    if (r.state === 'pull' || r.state === 'warn') return 'লাল থাকা পর্যন্ত দূরে থাকুন';
    return 'আপনার সুতা ওর সুতার ওপর নিন';
  }

  const rot = (o, i) => Math.max(-0.7, Math.min(0.7, o.vx / 420)) + Math.sin(clock * 2.3 + i) * 0.07;
  function draw() {
    const p = p01(), dark = A.night(p), ink = dark ? A.PAPER : A.NIGHT, edge = dark ? A.NIGHT : A.PAPER, me = g.p;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(back, 0, 0);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    A.use(ctx); ctx.lineCap = ctx.lineJoin = 'round'; ctx.save();
    if (shake && !calm) ctx.translate(Math.sin(clock * 90) * shake * 14, Math.cos(clock * 77) * shake * 10);

    for (const w of works) {
      const k = 1 - Math.pow(1 - w.t / 1.5, 3); ctx.globalAlpha = Math.max(0, 1 - w.t / 1.5) * 0.7;
      for (let i = 0; i < 14; i++) { const a = (i / 14) * A.TAU, c = Math.cos(a), s = Math.sin(a); A.line([[w.x + c * w.r * k * 0.65, w.y + s * w.r * k * 0.65], [w.x + c * w.r * k, w.y + s * w.r * k + w.t * 8]], w.c, 2); }
    }
    ctx.globalAlpha = 1;

    if (mode === 'menu') { // two kites meeting over the roofs
      const s = calm ? 0 : Math.sin(clock * 0.8), a = { ax: 372, ay: H - 150, x: 105 + s * 16, y: H * 0.34, vx: s * 30 };
      me.x = 268 + s * 22; me.y = H * 0.27 + (calm ? 0 : Math.sin(clock * 1.3) * 8);
      A.line(L.thread(a), ink, 1.5); A.line(L.thread(me), A.PAPER, 2.4); A.kite(a.x, a.y, { look: 1, size: 1.5, rot: -0.25 + s * 0.05 });
      A.kite(me.x, me.y, { mine: true, size: 2.1, rot: 0.2 + s * 0.08 }); A.flyer(me.ax, me.ay, p, 0); ctx.restore(); return;
    }

    g.loose.forEach((l) => {
      ctx.beginPath(); ctx.moveTo(l.x, l.y + 20); ctx.quadraticCurveTo(l.x + 18, l.y + 50, l.x - 6 + Math.sin(l.t * 3) * 12, l.y + 78); ctx.lineWidth = 1.4; ctx.strokeStyle = l.mine ? A.PAPER : ink; ctx.stroke();
      A.kite(l.x, l.y, { look: l.look, mine: l.mine, boss: l.kind === 'boss', size: l.kind === 'boss' ? 1.5 : 1, rot: Math.sin(l.t * 2.2) * 0.8, t: clock });
      if (!l.mine) { ctx.beginPath(); ctx.arc(l.x, l.y, 33, clock * 2, clock * 2 + 4.6); ctx.setLineDash([5, 6]); ctx.lineWidth = 2; ctx.strokeStyle = edge; ctx.stroke(); ctx.setLineDash([]); }
    });
    g.rivals.forEach((r) => {
      const pts = L.thread(r), hot = r.state === 'warn' || r.state === 'pull';
      if (hot) { A.line(pts, edge, r.state === 'pull' ? 8 : 6); A.line(pts, '#E3122D', r.state === 'pull' ? 5 : Math.sin(clock * 26) > 0 ? 3.5 : 1.5); }
      else if (r.state === 'tired') { ctx.setLineDash([7, 6]); A.line(pts, ink, 1.6); ctx.setLineDash([]); }
      else A.line(pts, ink, 1.6);
      A.disc(r.ax, r.ay - 4, 4.5, ink); A.rect(r.ax - 5, r.ay + 1, 10, 15, ink); A.rect(r.ax - 5, r.ay + 16, 4, 9, ink); A.rect(r.ax + 1, r.ay + 16, 4, 9, ink);
    });
    if (g.phase !== 'over') {
      const pts = L.thread(me), low = me.hp / me.max < 0.3;
      A.line(pts, A.NIGHT, 4.2); A.line(pts, low && Math.sin(clock * 12) > 0 ? A.GOLD : '#FFFFFF', 2.2);
    }
    A.flyer(me.ax, me.ay, p, Math.max(-1, Math.min(1, me.vy / 200)));
    g.rivals.forEach((r) => {
      const boss = r.kind === 'boss', s = boss ? 1.6 : r.kind === 'quick' ? 0.85 : 1;
      A.kite(r.x, r.y, { look: r.look, boss, size: s, rot: rot(r, r.id), t: clock });
      if (r.hp < r.max) { const w = boss ? 60 : 36, y = r.y - 34 * s - 4; A.rect(r.x - w / 2 - 1.5, y - 1.5, w + 3, 7, A.NIGHT); A.rect(r.x - w / 2, y, (w * r.hp) / r.max, 4, A.GOLD); }
      if (r.state === 'warn' || r.state === 'pull') A.text('টান!', r.x, r.y - 34 * s - 18, 15, '#E3122D', 'center', A.PAPER);
      if (r.state === 'tired') A.text('ঢিলা', r.x, r.y - 34 * s - 18, 14, '#0E6B45', 'center', A.PAPER);
    });
    if (g.phase !== 'over') A.kite(me.x, me.y, { mine: true, size: 1.1, rot: rot(me, 0) });
    g.birds.forEach((b) => A.crow(b.x, b.y, Math.sign(b.vx), b.t));
    sparks.forEach((s) => { ctx.globalAlpha = 1 - s.t / s.life; A.disc(s.x, s.y, 2.4, s.c); }); ctx.globalAlpha = 1;
    floats.forEach((f) => { ctx.globalAlpha = Math.min(1, (1.2 - f.t) * 3); A.text(f.s, Math.max(60, Math.min(340, f.x)), f.y - 26 - f.t * 34, 19, A.PAPER, 'center', A.NIGHT); }); ctx.globalAlpha = 1;
    ctx.restore();

    // HUD: thread left, score, kites still to cut
    A.text('সুতা', 14, 26, 15, ink, 'left', edge);
    const bw = 104 + (me.max - 100) * 0.4, hp = me.hp / me.max;
    A.rect(50, 18, bw + 4, 15, A.NIGHT); A.rect(52, 20, bw * hp, 11, hp < 0.3 ? '#FF5A3C' : A.PAPER);
    A.text(bn(g.score), 334, 27, 22, ink, 'right', edge);
    const left = g.rivals.length + g.queue.length;
    A.text('বাকি ' + bn(left) + 'টা ঘুড়ি', 14, 52, 14, ink, 'left', edge);
    if (banner) {
      const k = Math.min(1, banner.t * 7), y = H * (banner.big ? 0.55 : 0.3); ctx.save(); ctx.globalAlpha = Math.min(1, (banner.life - banner.t) * 4);
      ctx.translate(W / 2, y); if (!calm) { const z = banner.big ? 1.5 - 0.5 * k : 0.85 + 0.15 * k; ctx.scale(z, z); if (banner.big) ctx.rotate(-0.06); }
      A.text(banner.s, 0, 0, banner.big ? 50 : 38, banner.big ? A.PINK : A.NIGHT, 'center', A.PAPER, true);
      if (banner.sub) A.text(banner.sub, 0, banner.big ? 48 : 38, 19, A.NIGHT, 'center', A.PAPER);
      ctx.restore();
    }
    const h = hint();
    if (h) { ctx.font = '700 17px "Noto Sans Bengali","Nirmala UI",sans-serif'; const w = ctx.measureText(h).width + 32; A.rect(W / 2 - w / 2, H - 46, w, 36, A.PAPER); A.text(h, W / 2, H - 27, 17, A.NIGHT); }
  }

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { if (mode !== 'play' || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || mode !== 'play') return;
    const dx = ((e.clientX - drag.x) / scale) * 1.35, dy = ((e.clientY - drag.y) / scale) * 1.35;
    drag.x = e.clientX; drag.y = e.clientY; moved += Math.hypot(dx, dy); L.steer(g, dx, dy);
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (drag && e.pointerId === drag.id) drag = null; });
  addEventListener('keydown', (e) => { keys[e.key] = true; if (e.key === 'Escape') window.onAndroidBack(); });
  addEventListener('keyup', (e) => { keys[e.key] = false; });

  const label = () => document.querySelectorAll('[data-sound]').forEach((b) => { b.textContent = sound ? 'শব্দ চালু' : 'শব্দ বন্ধ'; b.setAttribute('aria-pressed', sound); });
  document.querySelectorAll('[data-sound]').forEach((b) => { b.onclick = () => { sound = !sound; store.set('sound', sound); Sound.set(sound); label(); if (sound) Sound.play('catch'); }; });
  $('playBtn').onclick = $('againBtn').onclick = start; $('pauseBtn').onclick = pause;
  $('resumeBtn').onclick = () => { show('play'); Sound.set(sound); }; $('quitBtn').onclick = $('homeBtn').onclick = () => show('menu');
  window.onAndroidPause = pause;
  window.onAndroidBack = () => { if (mode === 'play') { pause(); return true; } if (mode === 'menu') return false; show('menu'); return true; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('resize', resize);

  if (!sound) Sound.set(false);
  label(); g = L.create({ H }); show('menu'); resize();
  window.__game = { get g() { return g; }, get mode() { return mode; }, tick: (dt) => { update(dt); draw(); }, repaint: paintBack };
  requestAnimationFrame(function frame(now) { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; update(dt); draw(); requestAnimationFrame(frame); });
})();
