(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), cv = $('c'), c = cv.getContext('2d'), C = Art.C, DECK = 92;
  const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]), tk = (n) => (n < 0 ? '−' : '') + '৳' + bn(Math.abs(n));
  const KEY = 'khyapla1', N = L.LEVELS.length;
  const save = { best: [], sound: true }; // best: most money made at each ghat
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    if (Array.isArray(s.best)) save.best = s.best.slice(0, N).map((x) => (x > 0 && x < 1e6 ? Math.round(x) : 0));
    if (s.sound === false) save.sound = false;
  } catch (e) { /* first run or damaged save */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };

  let H = 600, scale = 1, dpr = 1, base = null, g = null, mode = 'menu', pick = 0, clock = 0, prev = 0, endT = 0, shake = 0, shown = 0;
  let rope = null, fx = [], pile = [], rings = [];
  function resize() {
    const w = innerWidth, h = innerHeight; dpr = Math.min(2.5, devicePixelRatio || 1);
    const all = Math.max(600, Math.min(820, 360 * h / w)); scale = Math.min(w / 360, h / all);
    // A round in progress keeps the water it was laid out for.
    if (!g || mode === 'menu') { H = all - DECK; if (g) g = L.create(pick, 7, H); } else scale = Math.min(w / 360, h / (H + DECK));
    const st = $('stage').style; st.width = 360 * scale + 'px'; st.height = (H + DECK) * scale + 'px';
    cv.width = Math.round(360 * scale * dpr); cv.height = Math.round((H + DECK) * scale * dpr); paint();
  }
  const paint = () => { if (g) base = Art.water(g.index, H, scale * dpr, g.posts); };

  /* ---------- screens ---------- */
  const starsOf = (i) => L.marks(L.LEVELS[i]).filter((m) => (save.best[i] || 0) >= m).length;
  const unlocked = () => { let i = 0; while (i < N && starsOf(i)) i++; return Math.min(i, N - 1); };
  const STAR = (on) => `<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7.5.6-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5L9 9z" fill="${on ? '#E9A820' : 'none'}" stroke="#E9A820" stroke-width="1.5"/></svg>`;
  const putStars = (el, n) => { el.innerHTML = [1, 2, 3].map((k) => STAR(k <= n)).join(''); el.setAttribute('role', 'img'); el.setAttribute('aria-label', `${bn(n)} তারা`); };
  function show(m) { mode = m; rope = null; $('menu').hidden = m !== 'menu'; $('paused').hidden = m !== 'paused'; $('result').hidden = m !== 'result'; $('pauseBtn').hidden = m !== 'play'; }
  function choose(i) {
    pick = Math.max(0, Math.min(N - 1, i)); const v = L.LEVELS[pick], open = pick <= unlocked();
    $('pName').textContent = v.name; putStars($('pStars'), starsOf(pick)); $('pNote').textContent = open ? v.note : 'আগের ঘাটে একটা তারা পেলে খুলবে।';
    $('prevBtn').disabled = pick === 0; $('fwdBtn').disabled = pick === N - 1; $('playBtn').disabled = !open; $('playBtn').textContent = open ? 'জাল নিয়ে নামুন' : 'বন্ধ আছে';
    g = L.create(pick, 7, H); paint();
  }
  function clear() { fx = []; rings = []; pile = []; rope = null; endT = 0; shake = 0; shown = 0; }
  function menu() { clear(); show('menu'); resize(); choose(g ? g.index : unlocked()); }
  function start(i) { clear(); pick = i; g = L.create(i, (Date.now() % 1e6) + 1, H); show('play'); resize(); }
  function finish() {
    const i = g.index, won = g.state === 'won', s = L.stars(g), last = i === N - 1, old = save.best[i] || 0, rec = g.money > old;
    if (rec) { save.best[i] = g.money; store(); }
    $('resTitle').textContent = won ? (last ? 'সব ঘাট জয়!' : 'হাট জমেছে!') : 'আজ মাছ কম পড়ল'; putStars($('resStars'), s);
    const rows = Object.keys(L.KINDS).filter((k) => g.tally[k] && L.KINDS[k].price).map((k) => [L.KINDS[k].name, `${bn(g.tally[k])}টা`, tk(g.tally[k] * L.KINDS[k].price)]);
    const plain = Object.keys(g.tally).reduce((a, k) => a + g.tally[k] * L.KINDS[k].price, 0), extra = g.money - plain;
    if (extra > 0) rows.push(['ঝাঁক ধরার বাড়তি', '', tk(extra)]); rows.push(['মোট', '', tk(g.money)]);
    $('slip').innerHTML = rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('');
    const next = L.marks(g.level)[s];
    $('resText').textContent = !won ? `তারা পেতে ${tk(g.level.target)} লাগবে।` : rec && old ? 'এই ঘাটে আপনার নতুন রেকর্ড।' : next ? `আরেক তারার জন্য ${tk(next)} লাগবে।` : '';
    $('nextBtn').hidden = !won || last; $('againBtn').className = won && !last ? 'btn' : 'btn main'; show('result');
  }
  const pause = () => { if (mode === 'play') show('paused'); };
  function soundLabel() { document.querySelectorAll('[data-sound]').forEach((b) => { b.textContent = save.sound ? 'শব্দ চালু' : 'শব্দ বন্ধ'; }); }
  document.querySelectorAll('[data-sound]').forEach((b) => { b.onclick = () => { save.sound = !save.sound; Sound.set(save.sound); store(); soundLabel(); }; });
  $('playBtn').onclick = () => { Sound.unlock(); start(pick); };
  $('prevBtn').onclick = () => choose(pick - 1); $('fwdBtn').onclick = () => choose(pick + 1);
  $('pauseBtn').onclick = pause; $('resumeBtn').onclick = () => show('play');
  $('quitBtn').onclick = $('homeBtn').onclick = menu; $('retryBtn').onclick = $('againBtn').onclick = () => start(g.index); $('nextBtn').onclick = () => start(g.index + 1);
  window.onAndroidBack = () => { if (mode === 'play') pause(); else if (mode === 'paused') show('play'); else if (mode === 'result') menu(); else return false; return true; };
  window.onAndroidPause = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') window.onAndroidBack(); });

  /* ---------- drawing the net with a finger ---------- */
  const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const spot = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(3, Math.min(357, (e.clientX - r.left) / scale)), Math.max(3, Math.min(H - 14, (e.clientY - r.top) / scale))]; };
  cv.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || rope || g.state !== 'play' || g.left <= 0) return; Sound.unlock();
    if (g.net && g.net.phase === 'torn') return;
    rope = { id: e.pointerId, pts: [spot(e)], used: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!rope || rope.id !== e.pointerId || rope.used >= L.ROPE) return;
    for (const ev of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) {
      let p = spot(ev); const q = rope.pts[rope.pts.length - 1]; let d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 4) continue;
      const left = L.ROPE - rope.used; if (d >= left) { p = [q[0] + (p[0] - q[0]) * left / d, q[1] + (p[1] - q[1]) * left / d]; d = left; buzz(20); }
      rope.pts.push(p); rope.used += d; if (rope.used >= L.ROPE) break;
    }
  });
  cv.addEventListener('pointerup', (e) => { if (!rope || rope.id !== e.pointerId) return; const why = L.cast(g, rope.pts); if (why === 'small' && rope.used > 20) say(rope.pts[0][0], rope.pts[0][1], 'আরও বড় গোল', C.net, 20); rope = null; });
  cv.addEventListener('pointercancel', (e) => { if (rope && rope.id === e.pointerId) rope = null; });

  /* ---------- effects ---------- */
  const say = (x, y, s, col, size = 26) => fx.push({ x: Math.max(80, Math.min(280, x)), y: Math.max(76, y), s, col, size, t: 0, d: 1.2 });
  const ring = (x, y, r) => rings.push({ x, y, r, t: 0 });
  function handle(e) {
    if (e.type === 'throw') Sound.throw();
    else if (e.type === 'splash') { Sound.splash(Math.min(1, L.area(g.net.hull) / 28000)); buzz(15); ring(e.x, e.y, Math.sqrt(L.area(g.net.hull) / 3.14)); }
    else if (e.type === 'torn') { Sound.torn(); buzz(140); shake = 9; say(g.net.c[0], g.net.c[1], e.why === 'post' ? 'খুঁটিতে জাল ছিঁড়ল!' : 'শুশুক জাল ছিঁড়ল!', C.net, 26); }
    else if (e.type === 'empty') { Sound.empty(); say(e.x, e.y, 'খালি', C.net, 24); }
    else if (e.type === 'catch') {
      if (e.good) { Sound.caught(e.good); buzz(35); say(e.x, e.y - (e.bonus > 1 ? 16 : 0), '+' + tk(e.pay), C.turmeric, 26 + Math.min(16, e.pay / 18)); if (e.bonus > 1) say(e.x, e.y + 18, e.bonus === 2 ? 'এক খ্যাপে দ্বিগুণ!' : 'ঝাঁক! দেড় গুণ', C.net, 21); }
      if (e.fine) { if (!e.good) Sound.fine(); else setTimeout(() => Sound.fine(), 350); buzz(90); say(e.x, e.y + (e.good ? 44 : 0), `জাটকা! জরিমানা ${tk(e.fine)}`, '#FFB59E', 21); }
    } else if (e.type === 'tick') Sound.tick(); else if (e.type === 'won') Sound.won(); else if (e.type === 'lost') Sound.lost();
  }
  function text(s, x, y, size, col, align = 'left', edge = '') {
    c.font = `700 ${size}px "Noto Sans Bengali","Nirmala UI",sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
    if (edge) { c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = edge; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y);
  }

  /* ---------- drawing ---------- */
  const ease = (k) => 1 - (1 - k) * (1 - k);
  const swimmer = (f, x = f.x, y = f.y) => Art.fish(c, f.kind, x, y, f.h, L.KINDS[f.kind].len, clock * (f.scare > 0 ? 26 : 9) + f.ph);
  function drawNet() {
    const n = g.net; if (!n) return; n.sp = n.sp || Art.spokes(n.hull, n.c); const [x, y] = n.c, bx = 180, by = H + 4;
    if (n.phase === 'fly') { const k = ease(Math.min(1, n.t / L.FLY)); Art.net(c, n.sp, bx + (x - bx) * k, by + (y - by) * k - Math.sin(k * 3.14) * 22, 0.12 + 0.88 * k, 1); }
    else if (n.phase === 'sink') { const k = n.t / n.sink; Art.net(c, n.sp, x, y, 1, 1 - k * 0.35); }
    else if (n.phase === 'haul') {
      const k = Math.min(1, n.t / L.HAUL), q = Math.min(1, k * 2.4), m = Math.max(0, (k - 0.35) / 0.65), s = 1 - 0.75 * ease(q), nx = x + (bx - x) * m * m, ny = y + (by - y) * m * m;
      c.strokeStyle = C.net; c.lineWidth = 1.5; c.beginPath(); c.moveTo(nx, ny); c.lineTo(bx, by); c.stroke();
      for (const f of n.got) swimmer(f, nx + (f.x - x) * s, ny + (f.y - y) * s); Art.net(c, n.sp, nx, ny, s, 0.9);
    } else if (n.t < 0.7) { c.save(); c.translate(x, y); c.rotate(n.t * 0.4); Art.net(c, n.sp, 0, 0, 1 - n.t * 0.5, 1 - n.t / 0.7, '#FFB59E'); c.restore(); }
  }
  function drawRope() {
    const p = rope.pts, h = L.hull(p), out = rope.used >= L.ROPE, bad = h.length > 2 && L.snag(g, h);
    if (h.length > 2) { c.fillStyle = bad ? 'rgba(217,71,43,.35)' : 'rgba(244,246,238,.16)'; c.beginPath(); h.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.fill(); c.setLineDash([3, 6]); c.strokeStyle = bad ? '#FFB59E' : C.net; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); }
    c.strokeStyle = out ? C.turmeric : C.net; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.stroke();
    const e = p[p.length - 1]; Art.dot(c, e[0], e[1], 6, out ? C.turmeric : C.net); if (out) text('দড়ি শেষ, আঙুল তুলুন', 180, 74, 19, C.net, 'center', '#1C2E2A');
  }
  /* Before the first throw ever, a dotted ring shows the gesture on a real shoal. */
  function lesson() {
    const s = g.shoals.filter((q) => q.x > 80 && q.x < 280 && q.y > 90 && q.y < H - 90)[0]; text('মাছ ঘিরে গোল আঁকুন', 180, 46, 22, C.net, 'center', '#1C2E2A'); if (!s) return;
    const k = (clock * 0.6) % 1.25, a = Math.min(1, k) * 6.28 - 1.57; c.strokeStyle = C.net; c.lineWidth = 3; c.setLineDash([2, 8]); c.lineCap = 'round'; c.beginPath(); c.arc(s.x, s.y, 62, -1.57, a); c.stroke(); c.setLineDash([]); Art.dot(c, s.x + Math.cos(a) * 62, s.y + Math.sin(a) * 62, 11, 'rgba(244,246,238,.85)');
  }
  function drawDeck() {
    Art.deck(c, H, DECK); Art.basket(c, 46, H + 48, pile); const won = L.stars(g), marks = L.marks(g.level), goal = marks[Math.min(2, won)];
    text(tk(Math.round(shown)), 94, H + 36, 28, C.cream); text(won > 2 ? 'তিন তারা হয়ে গেছে' : `${'★'.repeat(won + 1)} ${tk(goal)}`, 94, H + 64, 15, C.turmeric);
    const low = g.left < 10; text(bn(Math.ceil(g.left)), 344, H + 36, 30, low ? '#FF8A6B' : C.cream, 'right'); text('সেকেন্ড', 344, H + 64, 15, C.cream, 'right');
    c.fillStyle = '#4A4136'; c.fillRect(0, H + DECK - 7, 360, 7); c.fillStyle = low ? C.stop : C.turmeric; c.fillRect(0, H + DECK - 7, 360 * g.left / g.level.time, 7);
  }
  function draw() {
    const s0 = scale * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = C.tar; c.fillRect(0, 0, cv.width, cv.height); if (base) c.drawImage(base[0], 0, 0);
    c.setTransform(s0, 0, 0, s0, 0, 0); c.save(); if (shake) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    // big fish swim deepest
    const all = g.shoals.flatMap((s) => s.fish).sort((a, b) => L.KINDS[b.kind].len - L.KINDS[a.kind].len); for (const f of all) swimmer(f);
    if (base) c.drawImage(base[1], 0, 0, 360, H);
    Art.ripples(c, H, clock, g.level.flow || 0); for (const p of g.posts) Art.post(c, p[0], p[1]);
    for (const r of rings) { c.globalAlpha = 0.6 * (1 - r.t / 0.9); c.strokeStyle = C.net; c.lineWidth = 2.5; for (const q of [0, 14]) { c.beginPath(); c.arc(r.x, r.y, r.r + r.t * 46 - q * r.t, 0, 7); c.stroke(); } c.globalAlpha = 1; }
    if (g.level.night) Art.night(c, H, g.lamps);
    drawNet(); if (rope) drawRope(); c.restore();
    if (mode === 'menu') return;
    if (g.index === 0 && !g.casts && !rope && !save.best[0] && mode === 'play') lesson();
    if (g.net && g.net.phase === 'torn' && g.net.t > 0.7) { text('জাল সেলাই হচ্ছে', 180, H - 62, 21, C.net, 'center', '#1C2E2A'); c.fillStyle = '#1C2E2A'; c.fillRect(108, H - 42, 144, 10); c.fillStyle = C.net; c.fillRect(110, H - 40, 140 * Math.min(1, g.net.t / L.MEND), 6); }
    for (const f of fx) { const k = f.t / f.d; c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; text(f.s, f.x, f.y - ease(k) * 26, f.size, f.col, 'center', '#1C2E2A'); c.globalAlpha = 1; }
    drawDeck();
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    if (mode === 'menu') { clock += dt; g.left = g.level.time; L.step(g, dt); g.events.length = 0; }
    if (mode === 'play') {
      clock += dt; const had = g.net; L.step(g, dt); g.events.forEach(handle); g.events.length = 0;
      if (had && had.phase === 'haul' && g.net !== had) for (const f of had.got) { const i = pile.length; pile.push({ kind: f.kind, x: Math.sin(i * 2.4) * 15, y: Math.cos(i * 1.7) * 9, h: i * 2.1 }); if (pile.length > 16) pile.shift(); }
      shown += (g.money - shown) * Math.min(1, dt * 8); shake = shake < 0.2 ? 0 : shake * Math.exp(-7 * dt);
      for (const f of fx) f.t += dt; fx = fx.filter((f) => f.t < f.d); for (const r of rings) r.t += dt; rings = rings.filter((r) => r.t < 0.9);
      if (g.state !== 'play') { rope = null; endT += dt; if (endT > 1.2) finish(); } else if (g.left <= 0) rope = null;
    }
    draw(); requestAnimationFrame(frame);
  }
  Sound.set(save.sound); soundLabel(); addEventListener('resize', resize); resize(); show('menu'); choose(unlocked()); requestAnimationFrame(frame);
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') window.__game = { get g() { return g; }, get mode() { return mode; }, start, draw, step(s) { for (let t = 0; t < s; t += 1 / 60) L.step(g, 1 / 60); } };
})();
