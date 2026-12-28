(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), cv = $('c'), c = cv.getContext('2d');
  const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const KEY = 'marbel1', N = L.LEVELS.length, PULL = 150, MINPULL = 14;
  const save = { stars: [], sound: true };
  try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; if (Array.isArray(s.stars)) save.stars = s.stars.slice(0, N).map((x) => Math.max(0, Math.min(3, x | 0))); if (s.sound === false) save.sound = false; } catch (e) { /* first run or damaged save */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };

  let H = 800, yardY = 90, scale = 1, dpr = 1, g = null, mode = 'menu', aim = null, fx = [], flying = [], endT = 0, shake = 0, tries = 0;
  const back = document.createElement('canvas');

  function paintGround() {
    back.width = cv.width; back.height = cv.height;
    const b = back.getContext('2d'); b.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    Art.ground(b, H, g ? yardY : null, g);
  }
  function resize() {
    const w = innerWidth, h = innerHeight; dpr = Math.min(3, devicePixelRatio || 1);
    H = Math.max(700, Math.min(900, 400 * h / w)); scale = Math.min(w / 400, h / H);
    const st = $('stage').style; st.width = 400 * scale + 'px'; st.height = H * scale + 'px';
    cv.width = Math.round(400 * scale * dpr); cv.height = Math.round(H * scale * dpr);
    yardY = 66 + (H - 66 - L.YH) * 0.4; aim = null;
    paintGround();
  }

  /* ---------- screens ---------- */
  const unlocked = () => { let i = 0; while (i < N && save.stars[i]) i++; return Math.min(i, N - 1); };
  function show(m) {
    mode = m; aim = null;
    $('menu').hidden = m !== 'menu'; $('paused').hidden = m !== 'paused'; $('result').hidden = m !== 'result'; $('pauseBtn').hidden = m !== 'play';
  }
  function dots(n) { return [0, 1, 2].map((i) => `<b${i < n ? ' class="on"' : ''}></b>`).join(''); }
  function menu() {
    g = null; fx = []; flying = []; const u = unlocked();
    $('levels').innerHTML = '';
    for (let i = 0; i < N; i++) {
      const b = document.createElement('button'), s = save.stars[i] || 0; b.className = 'lv'; b.disabled = i > u;
      b.setAttribute('aria-label', `লেভেল ${bn(i + 1)}` + (i > u ? ', এখনো খোলেনি' : s ? `, তিনে ${bn(s)}` : ''));
      b.innerHTML = `<i><u>${bn(i + 1)}</u></i><span class="dots">${s ? dots(s) : ''}</span>`;
      if (i <= u) b.firstChild.style.backgroundImage = icons[i % 5];
      b.onclick = () => { Sound.unlock(); start(i); };
      $('levels').append(b);
    }
    $('playBtn').textContent = save.stars[0] ? `লেভেল ${bn(u + 1)} খেলুন` : 'খেলা শুরু';
    show('menu'); paintGround();
  }
  function start(i) { tries = g && g.index === i ? tries + 1 : 0; g = L.create(i); fx = []; flying = []; endT = 0; shake = 0; show('play'); paintGround(); }
  function finish() {
    const won = g.state === 'won', s = L.stars(g), last = g.index === N - 1;
    if (won) { save.stars[g.index] = Math.max(save.stars[g.index] || 0, s); store(); Sound.win(); } else Sound.lose();
    $('resTitle').textContent = !won ? 'দান শেষ' : last ? 'সব লেভেল শেষ!' : s === 3 ? 'দারুণ হাত!' : 'সব মার্বেল আপনার';
    $('rStars').hidden = !won;
    $('rStars').innerHTML = [0, 1, 2].map((k) => `<span${k < s ? '' : ' class="off"'}></span>`).join('');
    [...$('rStars').children].forEach((e, k) => { if (k < s) e.style.backgroundImage = icons[k]; });
    $('resText').textContent = !won ? `আর ${bn(g.balls.length)}টা মার্বেল বাকি ছিল।`
      : s === 3 ? `${bn(g.used)} দানেই শেষ করেছেন।` : `${bn(g.used)} দান লেগেছে। ${bn(g.level.par)} দানে পারলে তিনটাই পাবেন।`;
    $('nextBtn').hidden = !won || last; $('againBtn').className = won && !last ? 'btn' : 'btn main';
    $('againBtn').textContent = won ? 'আবার' : 'আবার চেষ্টা';
    show('result');
  }
  function pause() { if (mode === 'play') show('paused'); }
  function soundLabel() { document.querySelectorAll('[data-sound]').forEach((b) => { b.textContent = save.sound ? 'শব্দ চালু' : 'শব্দ বন্ধ'; b.setAttribute('aria-pressed', save.sound); }); }
  document.querySelectorAll('[data-sound]').forEach((b) => { b.onclick = () => { save.sound = !save.sound; Sound.set(save.sound); store(); soundLabel(); }; });
  $('playBtn').onclick = () => { Sound.unlock(); start(unlocked()); };
  $('pauseBtn').onclick = pause; $('resumeBtn').onclick = () => show('play');
  $('quitBtn').onclick = $('homeBtn').onclick = menu;
  $('retryBtn').onclick = $('againBtn').onclick = () => start(g.index);
  $('nextBtn').onclick = () => start(g.index + 1);
  window.onAndroidBack = () => { if (mode === 'play') pause(); else if (mode === 'paused') show('play'); else if (mode === 'result') menu(); else return false; return true; };
  window.onAndroidPause = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* ---------- aiming: pull back anywhere, let go to shoot ---------- */
  const at = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
  function read(e) {
    const p = at(e), dx = aim.x0 - p.x, dy = aim.y0 - p.y, d = Math.hypot(dx, dy);
    aim.on = d >= MINPULL; aim.a = Math.atan2(dy, dx); aim.p = Math.min(1, (d - MINPULL) / (PULL - MINPULL));
  }
  cv.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || g.state !== 'aim' || aim) return;
    const p = at(e); aim = { id: e.pointerId, x0: p.x, y0: p.y, on: false, a: 0, p: 0 }; Sound.unlock();
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ }
  });
  cv.addEventListener('pointermove', (e) => { if (aim && e.pointerId === aim.id) read(e); });
  cv.addEventListener('pointerup', (e) => {
    if (!aim || e.pointerId !== aim.id) return;
    read(e); const a = aim; aim = null;
    if (a.on && mode === 'play') L.shoot(g, a.a, a.p);
  });
  cv.addEventListener('pointercancel', () => { aim = null; });

  /* ---------- effects ---------- */
  const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };
  function handle(e) {
    if (e.type === 'shoot') Sound.shoot(e.power);
    else if (e.type === 'click') { Sound.click(e.v, e.iron); if (e.v > 90) { fx.push({ k: 'spark', x: e.x, y: e.y, t: 0, d: 0.22, s: Math.min(1, e.v / 500) }); if (e.v > 260) { buzz(10); shake = Math.min(4, e.v / 160); } } }
    else if (e.type === 'wood' || e.type === 'brick') { Sound.thud(e.v, e.type === 'brick' ? 260 : 160); if (e.v > 120) fx.push({ k: 'dust', x: e.x, y: e.y, t: 0, d: 0.45 }); }
    else if (e.type === 'hen') Sound.hen();
    else if (e.type === 'sink') { Sound.sink(); buzz(40); fx.push({ k: 'text', x: e.x, y: e.y - 24, t: 0, d: 1.2, s: 'গর্তে গেল!' }); }
    else if (e.type === 'out') {
      Sound.out(e.n); buzz(18);
      flying.push({ b: e.ball, t: 0, x: e.x, y: e.y, vx: e.ball.vx, vy: e.ball.vy, slot: g.out.length - 1 });
      if (e.n > 1) { fx = fx.filter((f) => f.k !== 'combo'); fx.push({ k: 'combo', x: L.CX, y: L.CY, t: 0, d: 1, s: 'এক দানে ' + bn(e.n) }); }
    }
  }
  const slotX = (i) => 26 + i * 21, SLOTY = 48;
  function text(s, x, y, size, col, align = 'left', edge = '') {
    c.font = `700 ${size}px "Noto Sans Bengali","Nirmala UI",sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
    if (edge) { c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = edge; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function drawAim() {
    const t = g.taw, s = L.sight(g, aim.a), dx = Math.cos(aim.a), dy = Math.sin(aim.a), len = Math.hypot(s.x - t.x, s.y - t.y);
    c.fillStyle = Art.C.milk;
    for (let d = 22; d < len - 6; d += 11) { c.beginPath(); c.arc(t.x + dx * d, t.y + dy * d, 2.1, 0, 7); c.fill(); }
    c.strokeStyle = Art.C.milk; c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, t.r, 0, 7); c.stroke();
    if (s.ball) { const q = Math.atan2(s.ball.y - s.y, s.ball.x - s.x); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.ball.x + Math.cos(q) * 15, s.ball.y + Math.sin(q) * 15); c.lineTo(s.ball.x + Math.cos(q) * 40, s.ball.y + Math.sin(q) * 40); c.stroke(); }
    // power: a ring that fills round the marble
    c.lineCap = 'butt'; c.lineWidth = 5; c.strokeStyle = 'rgba(18,51,46,.35)'; c.beginPath(); c.arc(t.x, t.y, 23, 0, 7); c.stroke();
    c.strokeStyle = aim.p > 0.97 ? '#D2473B' : Art.C.ink; c.beginPath(); c.arc(t.x, t.y, 23, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, aim.p) * Math.PI * 2); c.stroke();
  }
  function draw(now) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0);
    if (!g) return;
    c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    c.save(); c.translate((Math.random() - 0.5) * shake, yardY + (Math.random() - 0.5) * shake);
    for (const b of [...g.balls, g.taw]) Art.shadow(c, b.x, b.y, b.r);
    for (const b of g.balls) Art.ball(c, b);
    if (aim && aim.on) drawAim();
    if (g.state === 'aim' && !aim) { c.strokeStyle = Art.C.milk; c.lineWidth = 2; c.beginPath(); c.arc(g.taw.x, g.taw.y, 19, 0, 7); c.stroke(); }
    Art.ball(c, g.taw);
    for (const h of g.hens) Art.hen(c, h, g.t);
    for (const f of fx) {
      const k = f.t / f.d; c.globalAlpha = 1 - k * k;
      if (f.k === 'spark') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.x, r = 5 + k * 20 * f.s; c.beginPath(); c.moveTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); c.lineTo(f.x + Math.cos(a) * (r + 5), f.y + Math.sin(a) * (r + 5)); c.stroke(); } }
      else if (f.k === 'dust') { c.fillStyle = 'rgba(243,220,184,.6)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(f.x + Math.cos(i * 1.3) * k * 16, f.y + Math.sin(i * 1.3) * k * 16, 2 + k * 5, 0, 7); c.fill(); } }
      else if (f.k === 'combo') text(f.s, f.x, f.y - k * 24, 38, Art.C.milk, 'center', Art.C.ink);
      else text(f.s, Math.max(70, Math.min(330, f.x)), f.y - k * 18, 20, Art.C.milk, 'center', Art.C.ink);
      c.globalAlpha = 1;
    }
    c.restore();
    // top row: level, then won marbles filling their places; turns left on the right
    text(`লেভেল ${bn(g.index + 1)}`, 16, 20, 18, Art.C.ink);

    for (let i = 0; i < g.level.m.length; i++) { c.fillStyle = 'rgba(74,36,16,.35)'; c.beginPath(); c.arc(slotX(i), SLOTY, 8, 0, 7); c.fill(); }
    g.out.forEach((b, i) => { if (!flying.some((f) => f.b === b)) Art.ball(c, b, slotX(i), SLOTY, 8.5); });
    text(`${bn(g.shots)} দান বাকি`, 340, 20, 18, g.shots <= 1 ? '#7A1712' : Art.C.ink, 'right');
    for (let i = 0; i < g.shots; i++) Art.marble(c, 332 - i * 17, SLOTY, 7, Art.TAW, 0.25, 0.5);
    for (const f of flying) {
      const k = Math.max(0, (f.t - 0.25) / 0.45), e = k * k * (3 - 2 * k), tx = slotX(f.slot), px = f.x, py = f.y + yardY;
      Art.ball(c, f.b, px + (tx - px) * e, py + (SLOTY - py) * e - Math.sin(e * Math.PI) * 30, f.b.r + (8.5 - f.b.r) * e + Math.sin(e * Math.PI) * 5);
    }
    if (g.level.hint && g.used === 0 && !(aim && aim.on)) text(g.level.hint, 200, yardY + 420, 16, Art.C.milk, 'center', Art.C.ink);
    if (g.index === 0 && g.used === 0 && !aim && tries < 2) { // finger showing the pull
      const k = (now / 1800) % 1, y = L.START.y + yardY + 8 + Math.min(1, k * 1.6) * 62; c.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1;
      c.fillStyle = Art.C.milk; c.strokeStyle = Art.C.ink; c.lineWidth = 2.5; c.beginPath(); c.roundRect(193, y, 15, 46, 7.5); c.fill(); c.stroke();
      c.beginPath(); c.roundRect(196.5, y + 3, 8, 9, 4); c.stroke(); c.globalAlpha = 1;
    }
  }

  let prev = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    if (mode === 'play' && g) {
      L.step(g, dt); g.events.forEach(handle); g.events.length = 0;
      shake = shake < 0.2 ? 0 : shake * Math.exp(-14 * dt);
      for (const f of fx) f.t += dt; fx = fx.filter((f) => f.t < f.d);
      for (const f of flying) { f.t += dt; if (f.t < 0.25) { f.x += f.vx * dt * 0.5; f.y += f.vy * dt * 0.5; } } flying = flying.filter((f) => f.t < 0.7);
      if (g.state === 'won' || g.state === 'lost') { endT += dt; if (endT > (g.state === 'won' ? 1 : 0.5)) finish(); }
    }
    draw(now); requestAnimationFrame(frame);
  }
  const icons = [0, 1, 2, 3, 4].map((i) => Art.icon(i, 140));
  Sound.set(save.sound); soundLabel(); addEventListener('resize', resize); resize(); menu(); requestAnimationFrame(frame);
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') window.__game = { get g() { return g; }, start };
})();
