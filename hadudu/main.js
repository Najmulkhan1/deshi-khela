(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), cv = $('c'), c = cv.getContext('2d'), C = Art.C;
  const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const KEY = 'hadudu1', N = L.LEVELS.length;
  const save = { best: [], sound: true }; // best: stars per opponent
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    if (Array.isArray(s.best)) save.best = s.best.slice(0, N).map((x) => (x >= 1 && x <= 3 ? x | 0 : 0));
    if (s.sound === false) save.sound = false;
  } catch (e) { /* first run or damaged save */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };

  let H = 800, scale = 1, dpr = 1, mid = 500, base = null, g = null, mode = 'menu', pick = 0, fx = [], word = null, shake = 0, noise = 0, clock = 0, prev = 0, endT = 0, duT = 0, duN = 0, seedN = 1;
  let stick = null; const keys = {};
  function resize() {
    const w = innerWidth, h = innerHeight; dpr = Math.min(2.5, devicePixelRatio || 1);
    H = Math.max(690, Math.min(900, 400 * h / w)); scale = Math.min(w / 400, h / H);
    mid = 58 + 34 + L.DEEP + (H - 690) * 0.5;
    const st = $('stage').style; st.width = 400 * scale + 'px'; st.height = H * scale + 'px';
    cv.width = Math.round(400 * scale * dpr); cv.height = Math.round(H * scale * dpr);
    base = Art.ground(H, mid, scale * dpr);
  }

  /* ---------- screens ---------- */
  const unlocked = () => { let i = 0; while (i < N && save.best[i]) i++; return Math.min(i, N - 1); };
  function show(m) { mode = m; stick = null; for (const k in keys) delete keys[k]; $('menu').hidden = m !== 'menu'; $('paused').hidden = m !== 'paused'; $('result').hidden = m !== 'result'; $('pauseBtn').hidden = m !== 'play'; }
  function choose(i) {
    pick = Math.max(0, Math.min(N - 1, i)); const v = L.LEVELS[pick], open = pick <= unlocked(), b = save.best[pick];
    $('pName').textContent = `${bn(pick + 1)}. ${v.name}`; $('pNote').textContent = v.note;
    $('pBest').textContent = !open ? 'আগের দলকে হারালে খুলবে' : b ? `সেরা ফল: ${bn(b)} তারা` : 'এখনো খেলা হয়নি';
    $('prevBtn').disabled = pick === 0; $('fwdBtn').disabled = pick === N - 1;
    $('playBtn').disabled = !open; $('playBtn').textContent = open ? 'খেলা শুরু' : 'বন্ধ আছে'; g = L.create(pick);
  }
  function menu() { fx = []; word = null; shake = 0; show('menu'); choose(g ? g.index : unlocked()); }
  function start(i) { pick = i; g = L.create(i, seedN = (Date.now() % 1e6) + 1); fx = []; word = null; endT = 0; shake = 0; noise = 0.3; show('play'); Sound.whistle(); }
  const STAR = (on) => `<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7.5.6-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5L9 9z" fill="${on ? '#1B2A78' : 'none'}" stroke="#1B2A78" stroke-width="1.5"/></svg>`;
  function finish() {
    const i = g.index, won = g.state === 'won', s = L.stars(g), last = i === N - 1;
    if (won && s > (save.best[i] || 0)) { save.best[i] = s; store(); }
    $('resTitle').textContent = won ? (last ? 'জেলার চ্যাম্পিয়ন!' : `${g.level.name} হেরে গেছে!`) : `${g.level.name} জিতে গেছে`;
    $('resStars').innerHTML = won ? [1, 2, 3].map((k) => STAR(k <= s)).join('') : ''; $('resStars').setAttribute('aria-label', `${bn(s)} তারা`);
    $('resText').textContent = !won ? 'লাল দাগ দেখলে পাশে সরুন। যে পড়ে গেছে, তাকে ছোঁয়া সহজ।' : g.lost ? `${bn(g.raids)} দানে জিত, ${bn(g.lost)} বার ধরা পড়েছেন।` : `${bn(g.raids)} দানে জিত, একবারও ধরা পড়েননি।`;
    $('nextBtn').hidden = !won || last; $('againBtn').className = won && !last ? 'btn' : 'btn main'; show('result');
  }
  const pause = () => { if (mode === 'play') show('paused'); };
  function soundLabel() { document.querySelectorAll('[data-sound]').forEach((b) => { b.textContent = save.sound ? 'শব্দ চালু' : 'শব্দ বন্ধ'; b.setAttribute('aria-pressed', save.sound); }); }
  document.querySelectorAll('[data-sound]').forEach((b) => { b.onclick = () => { save.sound = !save.sound; Sound.set(save.sound); store(); soundLabel(); }; });
  $('playBtn').onclick = () => { Sound.unlock(); start(pick); };
  $('prevBtn').onclick = () => choose(pick - 1); $('fwdBtn').onclick = () => choose(pick + 1);
  $('pauseBtn').onclick = pause; $('resumeBtn').onclick = () => show('play');
  $('quitBtn').onclick = $('homeBtn').onclick = menu; $('retryBtn').onclick = $('againBtn').onclick = () => start(g.index); $('nextBtn').onclick = () => start(g.index + 1);
  window.onAndroidBack = () => { if (mode === 'play') pause(); else if (mode === 'paused') show('play'); else if (mode === 'result') menu(); else return false; return true; };
  window.onAndroidPause = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* ---------- control: drag anywhere to run, tap fast when held ---------- */
  const spot = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };
  function pull() { if (L.tap(g)) { Sound.pull(); shake = Math.max(shake, 3); } }
  cv.addEventListener('pointerdown', (e) => { if (mode !== 'play') return; Sound.unlock(); pull(); const [x, y] = spot(e); stick = { id: e.pointerId, ox: x, oy: y, x, y }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } });
  cv.addEventListener('pointermove', (e) => {
    if (!stick || stick.id !== e.pointerId) return; [stick.x, stick.y] = spot(e);
    // The centre trails the finger, so turning back is always quick.
    const dx = stick.x - stick.ox, dy = stick.y - stick.oy, q = Math.hypot(dx, dy); if (q > 44) { stick.ox += dx / q * (q - 44); stick.oy += dy / q * (q - 44); }
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, (e) => { if (stick && stick.id === e.pointerId) stick = null; });
  const ARROW = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  addEventListener('keydown', (e) => { if (e.repeat) return; if (e.key === 'Escape') window.onAndroidBack(); else if (mode === 'play' && (ARROW[e.key] || e.key === ' ')) { e.preventDefault(); pull(); if (ARROW[e.key]) keys[e.key] = 1; } });
  addEventListener('keyup', (e) => { delete keys[e.key]; });
  function heading() {
    let x = 0, y = 0; for (const k in keys) { x += ARROW[k][0]; y += ARROW[k][1]; }
    if (stick) { const dx = stick.x - stick.ox, dy = stick.y - stick.oy, q = Math.hypot(dx, dy); if (q > 7) { const v = Math.min(1, q / 26) / q; x = dx * v; y = -dy * v; } }
    return [x, y];
  }

  /* ---------- effects ---------- */
  const buzz = (ms) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const say = (s, col, size = 40, d = 1.1) => { word = { s, col, size, t: 0, d }; };
  const dust = (x, y, n, col) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 30 + Math.random() * 70; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 0.35 + Math.random() * 0.25, r: 3 + Math.random() * 4, col }); } };
  const WHY = { dom: 'দম শেষ!', caught: 'ধরা পড়ল!', empty: 'তিনবার খালি, আউট!' };
  function handle(e) {
    if (e.type === 'cross') { duT = 0; duN = 0; } else if (e.type === 'wind') Sound.wind(); else if (e.type === 'lunge') Sound.lunge();
    else if (e.type === 'touch') { const d = g.defs[e.id]; Sound.touch(); buzz(25); noise = 1; dust(d.x, d.y, 8, C.chalk); say(e.n > 1 ? `${bn(e.n)} জন!` : 'ছুঁয়েছেন!', C.chalk, 38, 0.8); }
    else if (e.type === 'grab') { Sound.grab(); buzz(70); shake = 9; dust(g.r.x, g.r.y, 10, '#E2B27A'); }
    else if (e.type === 'raid') Sound.whistle();
    else if (e.type === 'end') {
      if (e.ok) { Sound.home(e.n); noise = e.n ? 1 : 0.2; if (e.n) { buzz(40); say(`${bn(e.n)} জন আউট!`, C.chalk, 46, 1.5); } else say(`খালি হাতে ${bn(g.empty)}/${bn(L.EMPTY)}`, C.chalk, 34, 1.4); }
      else { Sound.out(); buzz(120); shake = 8; say(WHY[e.why], C.chalk, 42, 1.5); }
    } else if (e.type === 'won') { Sound.won(); noise = 1; say('জিত!', C.chalk, 76, 2); } else if (e.type === 'lost') { Sound.lost(); say('হার', C.chalk, 70, 2); }
  }

  /* ---------- drawing ---------- */
  const Y = (y) => mid - y;
  function text(s, x, y, size, col, align = 'left', edge = '') {
    c.font = `700 ${size}px "Noto Sans Bengali","Nirmala UI",sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
    if (edge) { c.lineJoin = 'round'; c.lineWidth = size > 34 ? 10 : 6; c.strokeStyle = edge; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y);
  }
  function hud() {
    c.fillStyle = C.night; c.fillRect(0, 0, 400, 56);
    const icon = (x, y, col, on) => { c.globalAlpha = on ? 1 : 0.28; Art.dot(c, x, y - 5, 4.6, on ? '#D9A066' : '#8A93B8'); c.fillStyle = on ? col : '#8A93B8'; c.beginPath(); c.arc(x, y + 9, 8, Math.PI, 0); c.fill(); c.globalAlpha = 1; };
    text('আপনার দল', 12, 17, 14, C.chalk); for (let i = 0; i < g.level.mates; i++) icon(20 + i * 20, 39, Art.OURS.cloth, i < g.mates);
    text(g.level.name, 344, 17, 14, C.chalk, 'right'); const on = g.defs.slice().sort((a, b) => b.out - a.out); on.forEach((d, i) => icon(336 - (on.length - 1 - i) * 20, 39, Art.THEIR[d.kind], !d.out));
  }
  function breath() {
    const y = H - 30, k = g.r.dom / g.level.dom, low = k < 0.3 && g.r.over;
    c.fillStyle = C.night; c.fillRect(0, H - 56, 400, 56); text('দম', 14, y, 20, C.chalk); c.fillStyle = '#3A4577'; c.fillRect(52, y - 9, 334, 18); c.fillStyle = low ? C.stop : C.lamp; c.fillRect(52, y - 9, 334 * k, 18);
  }
  function hint() {
    const r = g.r; if (g.state !== 'raid') return '';
    if (r.by.length) return 'বারবার চাপুন!';
    if (g.index > 0) return '';
    if (L.hits(g)) return 'এবার ঘরে ফিরুন!';
    if (!r.over) return g.raids === 1 ? 'আঙুল টেনে ওপারে দৌড়ান' : '';
    if (g.defs.some((d) => d.st === 'wind')) return 'লাল দাগ থেকে সরুন';
    return g.defs.some((d) => d.st === 'down') ? 'পড়ে গেছে, ছুঁয়ে দিন!' : 'কাউকে ছুঁয়ে দিন';
  }
  function draw() {
    const s0 = scale * dpr, r = g.r, play = mode !== 'menu';
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = C.night; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(base, 0, 0); c.setTransform(s0, 0, 0, s0, 0, 0); c.save();
    c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const run = g.state === 'raid' && L.hits(g) > 0; Art.line(c, mid, run ? 0.5 + 0.5 * Math.sin(clock * 9) : 0);
    Art.crowd(c, H, mid, clock, noise);
    const K = L.KINDS, on = L.live(g);
    for (const d of on) if (d.st === 'wind' && !d.hit && g.state === 'raid') Art.aim(c, d.x, Y(d.y), -d.face, K[d.kind].dash * K[d.kind].dashT, Math.min(1, d.t / (g.level.wind * K[d.kind].wind * d.quick)));
    for (const d of on) { const p = L.mate(g, d); if (p && d.id < p.id && !d.hit && Math.hypot(d.x - p.x, d.y - p.y) < 75) { c.strokeStyle = Art.SKIN[d.id % 4]; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(d.x, Y(d.y)); c.lineTo(p.x, Y(p.y)); c.stroke(); } }
    // waiting teammates sit along the back of our half
    if (play) for (let i = 0; i < g.mates - 1; i++) Art.player(c, 60 + i * 34, Y(L.BACK + 20), -Math.PI / 2, 0, { id: i + 1, ...Art.OURS, pose: 'run' });
    for (const d of g.defs) {
      const off = d.out; if (off && !(g.state === 'rest' && d.hit)) continue;
      const pose = d.hit ? 'run' : d.st === 'wind' ? 'crouch' : d.st === 'lunge' ? 'fly' : d.st === 'down' ? 'down' : 'run', col = Art.THEIR[d.kind];
      Art.player(c, d.x, Y(d.y), -d.face, d.walk, { id: d.id, shirt: col, cloth: '#E8D9B0', pose, big: d.kind === 'palo', reach: d.st === 'hold', fade: d.hit ? 0.45 : 1 });
      if (d.hit) { c.strokeStyle = C.chalk; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(d.x - 8, Y(d.y) - 8); c.lineTo(d.x + 8, Y(d.y) + 8); c.moveTo(d.x + 8, Y(d.y) - 8); c.lineTo(d.x - 8, Y(d.y) + 8); c.stroke(); }
    }
    if (play) {
      const near = r.over && g.state === 'raid' && on.some((d) => !d.hit && Math.hypot(d.x - r.x, d.y - r.y) < 60);
      Art.player(c, r.x, Y(r.y), -r.face, r.walk, { id: 0, ...Art.OURS, pose: g.state === 'rest' && !g.last.ok ? 'down' : 'run', reach: near });
      if (r.over && g.state === 'raid') {
        const k = r.by.length ? 1 - r.held / L.HOLD : r.dom / g.level.dom; c.lineWidth = 5; c.lineCap = 'butt'; c.strokeStyle = 'rgba(20,26,51,.4)'; c.beginPath(); c.arc(r.x, Y(r.y), 29, 0, 7); c.stroke();
        c.strokeStyle = r.by.length || k < 0.3 ? C.stop : C.chalk; c.beginPath(); c.arc(r.x, Y(r.y), 29, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, k)); c.stroke();
      }
    }
    for (const f of fx) { c.globalAlpha = 0.8 * (1 - f.t / f.d); Art.dot(c, f.x + f.vx * f.t, Y(f.y + f.vy * f.t), f.r, f.col); c.globalAlpha = 1; }
    c.restore(); if (!play) return;
    if (stick && Math.hypot(stick.x - stick.ox, stick.y - stick.oy) > 7) { c.globalAlpha = 0.35; c.strokeStyle = C.chalk; c.lineWidth = 3; c.beginPath(); c.arc(stick.ox, stick.oy, 40, 0, 7); c.stroke(); Art.dot(c, stick.x, stick.y, 15, C.chalk); c.globalAlpha = 1; }
    const tip = hint(); if (tip) text(tip, 200, mid + 64, r.by.length ? 34 + Math.sin(clock * 20) * 2 : 23, C.chalk, 'center', C.night);
    if (word) { const k = word.t / word.d; c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; text(word.s, 200, mid - 215 - k * 12, word.size * (1 + Math.max(0, 0.12 - word.t) * 2), word.col, 'center', C.night); c.globalAlpha = 1; }
    hud(); breath();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    if (mode === 'menu') { clock += dt; noise = 0; L.step(g, dt); g.events.length = 0; }
    if (mode === 'play') {
      clock += dt; g.dir = heading(); L.step(g, dt); g.events.forEach(handle); g.events.length = 0;
      noise = Math.max(L.hits(g) && g.state === 'raid' ? 0.5 : 0.08, noise - dt * 0.7); shake = shake < 0.2 ? 0 : shake * Math.exp(-9 * dt);
      // The chant goes on for as long as the raider is across the line.
      if (g.state === 'raid' && g.r.over) { duT -= dt; if (duT <= 0) { const k = g.r.dom / g.level.dom; Sound.du(k, duN++ % 3 === 0); duT += 0.15 + k * 0.06; } }
      for (const f of fx) f.t += dt; fx = fx.filter((f) => f.t < f.d); if (word && (word.t += dt) >= word.d) word = null;
      if (g.state === 'won' || g.state === 'lost') { endT += dt; if (endT > 1.9) finish(); }
    }
    draw(); requestAnimationFrame(frame);
  }
  Sound.set(save.sound); soundLabel(); addEventListener('resize', resize); resize(); pick = unlocked(); show('menu'); choose(pick); requestAnimationFrame(frame);
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') window.__game = { get g() { return g; }, start, draw, step(s) { for (let t = 0; t < s; t += 1 / 60) L.step(g, 1 / 60); } };
})();
