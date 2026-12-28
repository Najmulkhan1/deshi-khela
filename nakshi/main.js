/* Screens, touch and drawing. */
(() => {
  const $ = (id) => document.getElementById(id), cv = $('c'), c = cv.getContext('2d');
  const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const NAMES = { r: 'লাল', b: 'নীল', k: 'কালো', g: 'সবুজ', y: 'হলুদ' };
  const KEY = 'nakshi1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let save = { stars: [], sound: true };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first run */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* no storage */ } };

  let W = 0, H = 0, S = 40, ox = 0, oy = 0, g = null, screen = 'menu';
  let anim = null, drag = null, tip = null, shake = 0, win = null, rip = [], note = '', raf = 0, timer = 0, recent = null;
  const at = (h) => [ox + +h[0] * S, oy + +h[1] * S];
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };

  function layout() {
    const h = innerHeight, w = Math.min(innerWidth, h * 0.66), r = Math.min(3, devicePixelRatio || 1);
    $('stage').style.width = w + 'px'; W = w; H = h; cv.width = Math.round(w * r); cv.height = Math.round(h * r); c.setTransform(r, 0, 0, r, 0, 0);
    if (screen === 'menu') menu(); else place();
    wake();
  }
  function place() {
    const top = 56, bottom = H - $('desk').offsetHeight, m = 26;
    S = Math.min((W - m * 2) / 8, (bottom - top - m * 1.5) / 8);
    ox = (W - S * 8) / 2; oy = top + (bottom - top - S * 8) / 2;
    if (win) spread();
  }
  function show(name) {
    screen = name; $('menu').hidden = name !== 'menu'; $('play').hidden = name === 'menu'; $('result').hidden = name !== 'result';
    $('desk').style.visibility = name === 'play' ? '' : 'hidden';
  }
  const open = (i) => i <= save.stars.filter(Boolean).length + 1;

  function menu() {
    clearTimeout(timer); g = null; win = null; show('menu');
    const grid = $('grid'), keep = grid.scrollTop; grid.textContent = '';
    L.LEVELS.forEach((v, i) => {
      const n = save.stars[i] || 0, b = document.createElement('button'), k = document.createElement('canvas'), t = document.createElement('b'), s = document.createElement('span');
      b.className = 'patch'; b.disabled = !open(i); b.setAttribute('aria-label', `${v.name}, ${!open(i) ? 'এখনও বন্ধ' : n ? bn(n) + ' তারা' : 'সেলাই বাকি'}`);
      t.textContent = v.name; s.className = 'stars'; if (open(i)) s.innerHTML = [1, 2, 3].map((q) => Art.star(q <= n)).join('');
      b.append(k, t, s); b.onclick = () => start(i); grid.append(b);
      Art.patch(k, v, k.clientWidth || (W - 40) / 3, n ? 'done' : open(i) ? 'open' : 'shut');
    });
    grid.scrollTop = keep; wake();
  }
  function start(i) {
    clearTimeout(timer); g = L.create(i); win = anim = drag = tip = null; note = ''; $('title').textContent = g.name;
    show('play'); hud(); place(); wake();
  }

  function hud() {
    const box = $('spools');
    if (box.children.length !== g.threads.length || box.dataset.i !== String(g.i)) {
      box.dataset.i = g.i; box.textContent = '';
      g.threads.forEach((t, k) => { const b = document.createElement('button'); b.className = 'spool'; b.style.color = Art.THREAD[t.color]; b.innerHTML = '<i><u></u></i><span></span>'; b.onclick = () => { g.on = k; tip = null; note = ''; hud(); wake(); }; box.append(b); });
    }
    g.threads.forEach((t, k) => {
      const b = box.children[k], rest = t.total - L.used(t);
      b.setAttribute('aria-pressed', k === g.on); b.querySelector('u').style.width = rest / t.total * 100 + '%';
      b.querySelector('span').textContent = L.threadDone(t) ? `${NAMES[t.color]}: শেষ` : `${NAMES[t.color]} ${bn(rest)}`;
    });
    $('under').textContent = `নিচ দিয়ে গেছে ${bn(L.back(g))}, সেরা হাত ${bn(L.par(g))}`;
    const t = L.cur(g);
    $('undoBtn').disabled = !t.path.length; $('resetBtn').disabled = g.threads.every((q) => !q.path.length); $('hintBtn').disabled = L.threadDone(t);
    $('msg').textContent = note || (L.threadDone(t) ? 'এই সুতা শেষ। অন্য রঙের সুতা বাছুন।' : !t.path.length ? 'যেকোনো গোল বিন্দু ছুঁয়ে সুই তুলুন।'
      : L.front(t) ? 'উপরের ফোঁড়: আঁকা দাগ ধরে পাশের বিন্দুতে যান।' : 'নিচের ফোঁড়: কাছের কোনো বিন্দুতে সুই তুলুন।');
  }

  function sew(h) {
    const t = L.cur(g), from = L.end(t), top = L.front(t), r = L.sew(g, h);
    recent = t; tip = null; note = '';
    if (r) {
      shake = performance.now(); Sound.no();
      note = r === 'short' ? 'এত সুতা বাকি নেই। কয়েকটা ফোঁড় খুলে অন্য পথে যান।' : top ? 'উপরের ফোঁড় শুধু আঁকা দাগ ধরেই যায়।' : 'ওই বিন্দুতে আর সেলাই বাকি নেই।';
      hud(); wake(); return;
    }
    if (from) { anim = { t0: performance.now(), len: calm ? 1 : top ? 170 : 210 }; top ? Sound.front(t.path.length >> 1) : Sound.under(); } else Sound.undo();
    if (L.done(g)) finish();
    else if (L.threadDone(t)) { Sound.thread(); g.on = g.threads.findIndex((q) => !L.threadDone(q)); note = `${NAMES[t.color]} সুতা শেষ। এবার ${NAMES[L.cur(g).color]}।`; }
    hud(); wake();
  }
  function spread() {
    const edges = g.threads.flatMap((t) => t.edges.map((e) => e.map(at)));
    rip = Art.ripples(edges, [0, 62, W, H], 8, 13);
  }
  function finish() {
    const n = L.stars(g), old = save.stars[g.i] || 0; save.stars[g.i] = Math.max(old, n); store();
    screen = 'won'; $('desk').style.visibility = 'hidden'; spread(); win = performance.now() + 250; Sound.win();
    timer = setTimeout(() => {
      $('resTitle').textContent = n === 3 ? 'একদম পাকা হাত!' : n === 2 ? 'সুন্দর সেলাই' : 'নকশা উঠেছে';
      $('resStars').innerHTML = [1, 2, 3].map((q) => Art.star(q <= n).replace(Art.THREAD.r, '#F3C65B').replace('rgba(60,50,40,.24)', 'rgba(255,240,220,.35)')).join('');
      $('resText').textContent = n === 3 ? `নিচ দিয়ে মাত্র ${bn(L.back(g))} সুতা, এর কমে হয় না।` : g.hinted && L.back(g) <= L.par(g) ? 'না দেখে করতে পারলে তিন তারা।' : `নিচ দিয়ে গেছে ${bn(L.back(g))}, সেরা হাতে লাগে ${bn(L.par(g))}।`;
      $('nextBtn').hidden = g.i === L.LEVELS.length - 1; show('result');
    }, calm ? 500 : 1900);
  }

  /* Touch: tap a hole, or pull the thread from the needle and let go over one. */
  const pos = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  function near(p, list, reach) { let best = null, m = reach; for (const h of list) { const q = at(h), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; best = h; } } return best; }
  cv.addEventListener('pointerdown', (e) => { if (screen !== 'play' || drag) return; drag = { id: e.pointerId, p: pos(e), from: pos(e) }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } wake(); });
  cv.addEventListener('pointermove', (e) => { if (drag && drag.id === e.pointerId) { drag.p = pos(e); wake(); } });
  cv.addEventListener('pointercancel', () => { drag = null; wake(); });
  cv.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return; const p = pos(e); drag = null; wake();
    if (screen !== 'play') return;
    const t = L.cur(g), h = near(p, L.targets(t), S * 0.75) || near(p, t.edges.flat().filter((q) => q !== L.end(t)), S * 0.5);
    if (h && !L.threadDone(t)) sew(h);
  });

  function draw(now) {
    raf = 0; let more = false; Art.cloth(c, W, H); if (!g) return;
    const t = L.cur(g), w = Math.max(5, S * 0.17), dx = now - shake < 260 && !calm ? Math.sin((now - shake) / 18) * 4 : 0;
    if (now - shake < 260) more = true;
    if (win) { const reach = calm ? 1e9 : Math.max(0, now - win) * 0.3; Art.drawRipples(c, rip, reach, 1.5); if (reach < H) more = true; }
    g.threads.forEach((q, k) => { if (!win) L.left(q).forEach((e) => Art.trace(c, at(e[0]), at(e[1]), q.color, k === g.on, 2.4)); });
    // The newest stitch may be growing; it can belong to a thread that was just finished.
    const f = anim ? Math.min(1, (now - anim.t0) / anim.len) : 1;
    if (f < 1) more = true; else anim = null;
    for (const top of [false, true]) g.threads.forEach((q) => {
      for (let i = 1; i < q.path.length; i++) {
        if ((i % 2 === 1) !== top) continue;
        const a = at(q.path[i - 1]); let b = at(q.path[i]);
        if (q === recent && i === q.path.length - 1 && f < 1) b = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        if (top) Art.stitch(c, a, b, q.color, w); else if (!win) Art.under(c, a, b, q.color, w);
      }
    });
    if (!win) {
      new Set(g.threads.flatMap((q) => q.edges.flat())).forEach((h) => { const p = at(h); c.fillStyle = 'rgba(50,40,34,.55)'; c.beginPath(); c.arc(p[0], p[1], 2.2, 0, 7); c.fill(); });
      const col = Art.THREAD[t.color], end = L.end(t);
      L.targets(t).forEach((h) => { const p = at(h); c.fillStyle = '#F8F7F2'; c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.arc(p[0], p[1], S * 0.17, 0, 7); c.fill(); c.stroke(); });
      if (tip) { const p = at(tip); c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], S * 0.2, 0, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], S * 0.36, 0, 7); c.stroke(); }
      if (end && !L.threadDone(t)) {
        let p = at(end); const pulled = drag && Math.hypot(drag.p[0] - drag.from[0], drag.p[1] - drag.from[1]) > 8;
        if (pulled) { const h = near(drag.p, L.targets(t), S * 0.75), q = h ? at(h) : drag.p; if (L.front(t)) Art.stitch(c, p, q, t.color, w * 0.8); else { Art.under(c, p, q, t.color, w); Art.under(c, p, q, t.color, w * 0.6); } p = q; }
        else { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], S * 0.13, 0, 7); c.fill(); }
        Art.needle(c, p[0] + dx, p[1], -0.9, S * 1.15);
      }
    }
    if (more) wake();
  }

  const press = (id, fn) => { $(id).onclick = fn; };
  press('homeBtn', menu); press('quiltBtn', menu);
  press('undoBtn', () => { if (screen !== 'play') return; L.undo(g); anim = tip = null; note = ''; Sound.undo(); hud(); wake(); });
  press('resetBtn', () => { if (screen === 'play') { Sound.undo(); start(g.i); } });
  press('hintBtn', () => {
    if (screen !== 'play') return; const h = L.hint(g);
    if (h) { tip = h; g.hinted = true; note = 'ভরা বিন্দুটায় যান। দেখে নিলে তিন তারা হয় না।'; } else note = 'এই পথে সুতা কুলাবে না। কয়েকটা ফোঁড় খুলুন।';
    hud(); wake();
  });
  press('againBtn', () => start(g.i)); press('nextBtn', () => start(g.i + 1));
  function sound() {
    Sound.set(save.sound);
    document.querySelectorAll('[data-sound]').forEach((b) => {
      const col = b.closest('.par') ? '#F7EFE2' : '#2B2529'; b.setAttribute('aria-label', save.sound ? 'শব্দ বন্ধ করুন' : 'শব্দ চালু করুন');
      b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="${col}"/><path d="${save.sound ? 'M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11' : 'M16 9.500l5 5M21 9.500l-5 5'}"/></svg>`;
    });
  }
  document.querySelectorAll('[data-sound]').forEach((b) => { b.onclick = () => { save.sound = !save.sound; store(); sound(); }; });

  window.onAndroidBack = () => { if (screen === 'menu') return false; menu(); return true; };
  window.onAndroidPause = () => Sound.sleep();
  addEventListener('resize', layout);
  sound(); layout();
})();
