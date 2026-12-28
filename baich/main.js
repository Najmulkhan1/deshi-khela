(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), cv = $('c'), c = cv.getContext('2d'), C = Art.C;
  const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const ORD = ['', '১ম', '২য়', '৩য়', '৪র্থ'], CREW = ['আপনার দল', 'নীল দল', 'বেগুনি দল', 'কালো দল'];
  const KEY = 'baich1', N = L.LEVELS.length;
  // best: finishing place per river. late: how late this player and phone usually tap, in seconds.
  const save = { best: [], sound: true, late: 0 };
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    if (Array.isArray(s.best)) save.best = s.best.slice(0, N).map((x) => (x >= 1 && x <= 4 ? x | 0 : 0));
    if (s.sound === false) save.sound = false;
    if (Number.isFinite(s.late)) save.late = Math.max(-0.05, Math.min(0.12, s.late));
  } catch (e) { /* first run or damaged save */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };

  let H = 800, scale = 1, dpr = 1, g = null, mode = 'menu', pick = 0, cam = 0, fx = [], word = null, endT = 0, shake = 0, lean = 0, booked = 0, clock = 0, demo = 0, sides = [0, 0], prev = 0;
  function resize() {
    const w = innerWidth, h = innerHeight; dpr = Math.min(2.5, devicePixelRatio || 1);
    H = Math.max(680, Math.min(900, 400 * h / w)); scale = Math.min(w / 400, h / H);
    const st = $('stage').style; st.width = 400 * scale + 'px'; st.height = H * scale + 'px';
    cv.width = Math.round(400 * scale * dpr); cv.height = Math.round(H * scale * dpr);
  }

  /* ---------- screens ---------- */
  const passed = (i) => save.best[i] >= 1 && save.best[i] <= 3;
  const unlocked = () => { let i = 0; while (i < N && passed(i)) i++; return Math.min(i, N - 1); };
  function show(m) { mode = m; $('menu').hidden = m !== 'menu'; $('paused').hidden = m !== 'paused'; $('result').hidden = m !== 'result'; $('pauseBtn').hidden = m !== 'play'; }
  function choose(i) {
    pick = Math.max(0, Math.min(N - 1, i)); const v = L.LEVELS[pick], u = unlocked(), open = pick <= u, b = save.best[pick];
    $('pName').textContent = `${bn(pick + 1)}. ${v.name}`;
    $('pNote').textContent = v.note;
    $('pBest').textContent = !open ? 'আগের নদীতে প্রথম তিনে থাকলে খুলবে' : b ? `সেরা ফল: ${ORD[b]}` : 'এখনো নামেননি';
    $('prevBtn').disabled = pick === 0; $('fwdBtn').disabled = pick === N - 1;
    $('playBtn').disabled = !open; $('playBtn').textContent = open ? 'বাইচ শুরু' : 'বন্ধ আছে';
    g = L.create(pick); g.obs = []; g.strips = []; demo = 0; // a clear river behind the menu
  }
  function menu(i) { fx = []; word = null; show('menu'); choose(typeof i === 'number' ? i : g ? g.index : unlocked()); }
  function start(i) { pick = i; g = L.create(i); fx = []; word = null; endT = 0; shake = 0; booked = 0; lean = 0; cam = 0; show('play'); }
  function finish() {
    const i = g.index, p = g.place, last = i === N - 1, ok = p <= 3;
    if (!save.best[i] || p < save.best[i]) save.best[i] = p; store();
    $('resTitle').textContent = p === 1 ? (last ? 'পদ্মার চ্যাম্পিয়ন!' : 'প্রথম হয়েছেন!') : ok ? `${ORD[p]} হয়েছেন` : 'এবার পারা গেল না';
    const pc = Math.round(100 * g.perfect / Math.max(1, g.strokes));
    $('resText').textContent = !ok ? 'পরের নদীতে যেতে প্রথম তিনে থাকতে হবে।' : `${bn(pc)}% বৈঠা একদম তালে পড়েছে।`;
    const v = (b) => Math.max(40, b.v), rows = [g.me, ...g.rivals].map((b) => ({ i: b.i, t: b.done || Math.max(g.raceT, g.me.done) + (g.level.len - b.s) / v(b) })).sort((a, b) => a.t - b.t);
    // The player's place is settled at the line; keep the table in step with it.
    $('table').innerHTML = rows.map((r, k) => `<li${r.i ? '' : ' class="me"'}><span>${ORD[k + 1]}</span><i style="background:${Art.TEAMS[r.i][0]}"></i>${CREW[r.i]}<em>${bn(r.t.toFixed(1))} সে.</em></li>`).join('');
    $('nextBtn').hidden = !ok || last; $('againBtn').className = ok && !last ? 'btn' : 'btn main';
    show('result');
  }
  function pause() { if (mode === 'play') show('paused'); }
  function resume() { show('play'); booked = g.beat * 2; }
  function soundLabel() { document.querySelectorAll('[data-sound]').forEach((b) => { b.textContent = save.sound ? 'শব্দ চালু' : 'শব্দ বন্ধ'; b.setAttribute('aria-pressed', save.sound); }); }
  document.querySelectorAll('[data-sound]').forEach((b) => { b.onclick = () => { save.sound = !save.sound; Sound.set(save.sound); store(); soundLabel(); }; });
  $('playBtn').onclick = () => { Sound.unlock(); start(pick); };
  $('prevBtn').onclick = () => choose(pick - 1); $('fwdBtn').onclick = () => choose(pick + 1);
  $('pauseBtn').onclick = pause; $('resumeBtn').onclick = resume;
  $('quitBtn').onclick = $('homeBtn').onclick = () => menu();
  $('retryBtn').onclick = $('againBtn').onclick = () => start(g.index);
  $('nextBtn').onclick = () => start(g.index + 1);
  window.onAndroidBack = () => { if (mode === 'play') pause(); else if (mode === 'paused') resume(); else if (mode === 'result') menu(); else return false; return true; };
  window.onAndroidPause = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* ---------- rowing ---------- */
  function row(side, stamp) {
    if (mode !== 'play') return;
    Sound.unlock();
    const since = Math.max(0, Math.min(0.05, (stamp - prev) / 1000)), q = L.tap(g, side, since - save.late);
    sides[side < 0 ? 0 : 1] = 1; if (!q) return;
    lean = side;
    // Learn a steady delay in the phone or the hand, slowly, from strokes that were near the beat.
    if (q.grade !== 'off') save.late = Math.max(-0.05, Math.min(0.12, save.late + q.err * 0.06));
  }
  cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); row(e.clientX - r.left < r.width / 2 ? -1 : 1, e.timeStamp); });
  addEventListener('keydown', (e) => { if (e.repeat) return; if (e.key === 'ArrowLeft') row(-1, e.timeStamp); else if (e.key === 'ArrowRight') row(1, e.timeStamp); else if (e.key === 'Escape') window.onAndroidBack(); });

  /* ---------- effects ---------- */
  const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const say = (s, col, size = 25, d = 0.55) => { word = { s, col, size, t: 0, d }; };
  function handle(e) {
    if (e.type === 'stroke') {
      Sound.splash(e.grade !== 'off');
      if (e.grade === 'perfect') { if (!word || word.size < 30) say('দারুণ', C.ink, 23, 0.4); } else if (e.grade === 'off' && g.state === 'race') say(e.err < 0 ? 'আগে পড়ল' : 'দেরি হলো', C.red, 23);
    } else if (e.type === 'beat' && e.n < L.COUNT) say(bn(L.COUNT - e.n), C.ink, 64, g.level.beat * 0.9);
    else if (e.type === 'go') say('টানো!', C.red, 56, 0.8);
    else if (e.type === 'surge') { Sound.heiyo(); buzz(40); say('হেইয়ো!', C.red, 54, 1.2); }
    else if (e.type === 'bump') { Sound.bump(); buzz(70); shake = 9; for (let i = 0; i < 9; i++) fx.push({ x: g.me.x, s: g.me.s + 60, vx: Math.cos(i * 0.7) * 90, vs: Math.sin(i * 0.7) * 90, t: 0, d: 0.5 }); }
    else if (e.type === 'touch' || e.type === 'bank') { Sound.weed(); buzz(15); shake = Math.max(shake, 3); }
    else if (e.type === 'pana') { Sound.weed(); buzz(25); say('কচুরিপানা!', C.ink, 25, 0.8); }
    else if (e.type === 'ghurni') { Sound.rush(); say('ঘূর্ণি!', C.ink, 25, 0.8); }
    else if (e.type === 'srot') { Sound.rush(); say('স্রোত পেয়েছেন', C.ink, 25, 0.8); }
    else if (e.type === 'finish') { (e.place <= 3 ? Sound.win : Sound.lose)(); buzz(60); say(ORD[e.place], C.red, 78, 1.8); }
  }
  /* Drum: a strong stroke on the beat, light ones between. */
  function drums() {
    const P = g.level.beat, half = P / 2;
    if (g.state === 'done') return;
    while ((booked + 1) * half < g.t + 0.18) { booked++; const wait = booked * half - g.t; if (wait > -0.03) { if (booked % 2 === 0) Sound.drum(wait, 'dha'); else if (g.beat >= L.COUNT - 1) { Sound.drum(wait, 'ti'); if (booked % 8 === 7 || g.surge > 0) Sound.drum(wait + P / 4, 'na'); } } }
  }

  /* ---------- drawing ---------- */
  function text(s, x, y, size, col, align = 'left', edge = '') {
    c.font = `700 ${size}px "Noto Sans Bengali","Nirmala UI",sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
    if (edge) { c.lineJoin = 'round'; c.lineWidth = size > 40 ? 9 : 5; c.strokeStyle = edge; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function hud() {
    // course strip: four boats on their way to the flag
    c.fillStyle = C.cream; c.fillRect(0, 0, 400, 62);
    text(ORD[L.place(g)], 14, 32, 30, C.red); text(g.level.name, 74, 18, 16, C.ink);
    const x0 = 78, w = 246; c.strokeStyle = '#A9CDBD'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, 43); c.lineTo(x0 + w, 43); c.stroke();
    c.fillStyle = C.red; c.fillRect(x0 + w + 3, 32, 11, 8); c.fillStyle = C.ink; c.fillRect(x0 + w + 1, 32, 2, 18);
    for (const b of [...g.rivals, g.me]) { const k = Math.min(1, b.s / g.level.len), me = b === g.me; c.fillStyle = Art.TEAMS[b.i][0]; c.beginPath(); c.ellipse(x0 + w * k, 43, me ? 11 : 8, me ? 6 : 4, 0, 0, 7); c.fill(); if (me) { c.strokeStyle = C.cream; c.lineWidth = 2; c.stroke(); } }
  }
  function track() {
    const y = H - 50, P = g.level.beat, ph = ((g.t - save.late) / P) % 1, near = Math.max(0, 1 - ph * 4);
    c.fillStyle = C.cream; c.fillRect(0, H - 96, 400, 96);
    // meter for the crew's shout
    const full = g.surge > 0 ? g.surge / L.SURGE : g.meter / L.METER;
    c.fillStyle = '#E3D6B4'; c.fillRect(0, H - 96, 400, 9); c.fillStyle = g.surge > 0 ? C.red : C.gold; c.fillRect(200 - 200 * full, H - 96, 400 * full, 9);
    for (const q of [0, 1]) if (sides[q] > 0) { c.fillStyle = `rgba(240,180,41,${sides[q] * 0.45})`; c.fillRect(q * 200, H - 87, 200, 87); }
    c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = 4;
    for (const q of [-1, 1]) { const x = 200 + q * 178; c.beginPath(); c.moveTo(x - q * 7, y - 11); c.lineTo(x + q * 5, y); c.lineTo(x - q * 7, y + 11); c.stroke(); }
    // marks close in on the drum and meet it on the beat
    for (let k = 1; k <= 3; k++) { const d = 29 + (k - ph) * 50; if (d > 158) continue; c.globalAlpha = Math.min(1, (158 - d) / 40); c.strokeStyle = C.red; c.lineWidth = 6; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(200 + q * d, y - 15); c.lineTo(200 + q * d, y + 15); c.stroke(); } c.globalAlpha = 1; }
    Art.dot(c, 200, y, 30 + near * 5, C.ink); Art.dot(c, 200, y, 26 + near * 5, near > 0.2 ? C.gold : '#F4E6C4'); Art.dot(c, 200, y, 11 + near * 2, C.ink);
  }
  function draw() {
    const s0 = scale * dpr, inMenu = mode === 'menu', base = inMenu ? H * 0.34 : H * 0.62;
    c.setTransform(s0, 0, 0, s0, 0, 0); c.save();
    c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const at = inMenu ? demo : cam, P = g.level.beat, ph = inMenu ? (clock / P) % 1 : (g.t / P) % 1;
    Art.river(c, H, g, L, at, base, clock);
    for (const b of [...g.rivals, g.me]) {
      const s = inMenu ? demo + [0, -40, 25, -75][b.i] : b.s, y = base - (s - at); if (y < -110 || y > H + 110) continue;
      const x = inMenu ? L.mid(g, s) + [-38, -112, 38, 112][b.i] : b.x, a = b.vx * 0.0014 + (L.mid(g, s + 40) - L.mid(g, s - 40)) / 80;
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(x + q * 8, y + 66); c.quadraticCurveTo(x + q * 15, y + 95, x + q * 24, y + 95 + Math.min(50, (inMenu ? 150 : b.v) * 0.2)); c.stroke(); }
      Art.boat(c, x, y, b.i, (ph + b.i * 0.04) % 1, a, b.i ? 0 : lean, b.i ? 0 : Math.min(1, g.surge));
    }
    for (const f of fx) { c.globalAlpha = 1 - f.t / f.d; Art.dot(c, f.x + f.vx * f.t, base - (f.s - cam) - f.vs * f.t, 5, '#fff'); c.globalAlpha = 1; }
    Art.banks(c, H, g, L, at, base, clock, ph);
    c.restore();
    if (inMenu) return;
    if (word) { const k = word.t / word.d; c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; text(word.s, 200, (word.size > 40 ? H * 0.32 : base - 112) - k * 10, word.size, word.col, 'center', C.cream); c.globalAlpha = 1; }
    if (g.index === 0 && g.t < P * 11 && g.state !== 'done') text('দাগ ঢোলে লাগলেই চাপুন', 200, H - 118, 20, C.ink, 'center', C.cream);
    hud(); track();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    if (mode === 'menu') { clock += dt; demo = (demo + dt * 90) % (g.level.len - 700); }
    if (mode === 'play') {
      clock += dt; L.step(g, dt); drums(); g.events.forEach(handle); g.events.length = 0;
      cam += (g.me.s - cam) * Math.min(1, dt * 14);
      shake = shake < 0.2 ? 0 : shake * Math.exp(-9 * dt); sides = sides.map((v) => Math.max(0, v - dt * 5));
      for (const f of fx) f.t += dt; fx = fx.filter((f) => f.t < f.d);
      if (word) { word.t += dt; if (word.t >= word.d) word = null; }
      if (g.state === 'done') { endT += dt; if (endT > 2) finish(); }
    }
    draw(); requestAnimationFrame(frame);
  }
  Sound.set(save.sound); soundLabel(); addEventListener('resize', resize); resize(); menu(unlocked()); requestAnimationFrame(frame);
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') window.__game = { get g() { return g; }, start, row };
})();
