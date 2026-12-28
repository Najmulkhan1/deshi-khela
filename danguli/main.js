(function () {
  'use strict';
  const D = Dang, $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d'), stage = $('stage'), bn = Art.bn, W = 360, MATCHES = 20;
  let save = { stars: {}, best: 1 };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem('dang.save') || '{}')); } catch (e) { /* start fresh */ }
  const store = () => localStorage.setItem('dang.save', JSON.stringify(save));

  let G, v, mode = 'menu', t = 0, last = 0, acc = 0, endAt = 0, shown = 0, fx = [], told = {}, hudKey = '', demoZ = 1, slow = 0;
  const cam = { x: 0, y: -7 };

  function layout() {
    const s = Math.min(innerWidth / W, innerHeight / 600), dpr = Math.min(2, devicePixelRatio || 1);
    v = { s, k: s * dpr, w: W, h: innerHeight / s }; stage.style.width = W * s + 'px'; stage.style.height = innerHeight + 'px';
    cv.width = Math.round(W * v.k); cv.height = Math.round(v.h * v.k);
  }
  function show(name) {
    mode = name; press = null;
    for (const s of ['menu', 'pick', 'paused', 'end']) $(s).hidden = s !== name;
    $('hud').hidden = !(name === 'play' || name === 'paused');
    for (const b of document.querySelectorAll('.mute')) b.textContent = Sound.muted ? 'শব্দ চালু করো' : 'শব্দ বন্ধ করো';
    if (name === 'menu') $('play').textContent = save.best > 1 ? `ম্যাচ ${bn(save.best)} খেলো` : 'খেলা শুরু';
  }
  function reset(n) { G = D.newGame(n); fx = []; shown = 0; endAt = 0; acc = 0; slow = 0; told = {}; hudKey = ''; cam.x = 0; cam.y = -7; }
  function start(n) { reset(n); show('play'); hud(); text(0, 10, 1, `ম্যাচ ${bn(n)}: ${bn(G.target)} ডাং লাগবে`, '#FFF6DC', 2.4, 21); }
  function menu() { reset(3); show('menu'); }

  function hint() {
    if (G.phase !== 'ready' && G.phase !== 'air') return '';
    if (G.n === 1) {
      if (!told.hit) return G.phase === 'ready' ? 'টোকা দিয়ে গুলি তোলো' : 'গুলি নামার সময় দাগের মাঝে এলে ওপরের দিকে আঙুল টানো';
      if (G.turn === 1) return 'যেদিকে আঙুল টানবে, গুলি সেদিকে যাবে। ফাঁকা জায়গা খোঁজো';
      if (G.turn === 2) return 'একটু ওপরে মারলে উঁচু যায়, নিচে মারলে নিচু থাকে';
    }
    if (G.n === 2 && !told.tap) return 'গুলি নামার সময় শুধু টোকা দিলে আবার ওঠে, আর ডাং দ্বিগুণ হয়';
    if (G.n === 2 && G.turn === 3) return 'মাটির হাঁড়ি ভাঙলে ১৫ ডাং বাড়তি';
    if (G.n === 5 && G.turn === 0) return 'পুকুরে পড়লে সেই দানে কিছুই পাবে না';
    return '';
  }
  function hud() {
    const h = hint(), key = [shown, G.turn, G.phase === 'ready' || G.phase === 'air', G.mult, h, G.phase === 'air'].join('|'); if (key === hudKey) return; hudKey = key;
    $('num').innerHTML = `${bn(shown)} <small>/ ${bn(G.target)} ডাং</small>`; $('num').className = shown >= G.target ? 'met' : ''; $('fill').style.width = Math.min(100, shown / G.target * 100) + '%';
    const left = $('left'); if (!left.children.length) for (let i = 0; i < D.TURNS; i++) { const m = document.createElement('canvas'); m.width = m.height = 48; left.append(m); }
    const rest = D.TURNS - G.turn - (G.phase === 'count' || G.phase === 'flight' ? 1 : 0); [...left.children].forEach((m, i) => Art.icon(m, i >= rest)); left.setAttribute('aria-label', `আর ${bn(Math.max(0, rest))} দান বাকি`);
    $('hint').hidden = !h; $('hint').textContent = h; $('mult').hidden = G.mult < 2 || G.phase === 'over'; $('mult').textContent = '×' + bn(G.mult);
  }

  const text = (x, y, z, s, col, d, size) => fx.push({ type: 'text', x, y, z, s, col: col || '#FFF6DC', t: 0, d: d || 1.5, size });
  const burst = (x, y, z, n, col, vel, r, g) => { for (let i = 0; i < n; i++) fx.push({ type: 'bit', x, y, z, a: Math.random() * 6.28, v: vel * (.4 + Math.random() * .6), r: r * (.6 + Math.random() * .7), g: g || 0, col: Array.isArray(col) ? col[i % col.length] : col, t: 0, d: .55 + Math.random() * .3 }); };
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* not available */ } };
  const quiet = new Set(['result', 'over', 'hit', 'stop', 'crop']);
  function events() {
    for (const e of G.events) {
      const live = mode === 'play'; if (live && !quiet.has(e.type)) Sound.play(e.type);
      if (e.type === 'flick') burst(0, 0, 0, 7, '#C9A25C', .5, .06);
      else if (e.type === 'juggle') { told.tap = 1; burst(0, 0, .95, 6, '#FFFFFF', .5, .03); if (live) buzz(12); }
      else if (e.type === 'hit') { told.hit = 1; burst(0, 0, .95, 10, '#FFFFFF', .9, .035); if (live) { Sound.play(e.q > .5 ? 'hit' : 'weak'); buzz(e.q > .85 ? 45 : 20); if (e.q > .85) { slow = .09; text(0, 0, 1.6, 'দারুণ মার!', '#FFE27A', .9, 24); } else if (e.q < .4) text(0, 0, 1.6, G.b.z > D.SWEET ? 'আগে মেরেছ' : 'দেরি হয়ে গেছে', '#FFF6DC', .9, 20); } }
      else if (e.type === 'miss' && live) text(0, 0, 1.2, `ফসকে গেল! আর ${bn(e.left)} বার`, '#FFC9A8', 1.4);
      else if (e.type === 'land') burst(e.x, e.y, 0, 8, '#C9A25C', .9, .12);
      else if (e.type === 'pot') { burst(e.x, e.y, .6, 14, ['#C2602F', '#8D3F1C', '#E39059'], 2.2, .16, 1.6); if (live) { buzz(30); text(e.x, e.y, 1, '+১৫', '#FFE27A', 1.3, 24); } }
      else if (e.type === 'tree') burst(e.x, e.y, e.z, 9, ['#4E7B3C', '#6E9A4B'], 1.4, .12, 1.4);
      else if (e.type === 'result' && live) {
        const s = { catch: 'ক্যাচ! এই দান গেল', drop: 'গুলি পড়ে গেল! এই দান শেষ', pond: 'পুকুরে পড়ে গেল!' }[e.how];
        if (e.how === 'pond') burst(e.x, e.y, 0, 14, '#C7E6E0', 2, .14, 1.8);
        if (s) { Sound.play(e.how); buzz(e.how === 'catch' ? 160 : 70); text(e.x, e.y, .8, s, '#FFB199', 1.7, 22); }
        else { Sound.play(e.how === 'field' ? 'field' : 'land'); text(e.x, e.y, .8, e.mult > 1 ? `${bn(e.dist)} × ${bn(e.mult)} ডাং` : `${bn(e.dist)} ডাং`, '#FFE27A', 1.7, 26); if (e.pts >= 50) Sound.play('cheer'); }
      } else if (e.type === 'over') endAt = t + .5;
    }
    G.events.length = 0;
  }
  function ended() {
    const o = G.over; Sound.play(o.won ? 'win' : 'lose'); shown = G.score;
    if (o.won) { save.stars[G.n] = Math.max(save.stars[G.n] || 0, o.stars); if (G.n < MATCHES) save.best = Math.max(save.best, G.n + 1); store(); }
    $('et').textContent = o.won ? `ম্যাচ ${bn(G.n)} জিতেছ!` : `আর ${bn(G.target - G.score)} ডাং হলেই হতো`;
    $('ep').textContent = `মোট ${bn(G.score)} ডাং, সেরা দান ${bn(G.best)}।`;
    const ul = $('marks'); ul.innerHTML = ''; ul.hidden = !o.won;
    if (o.won) for (const [ok, s] of [[true, `${bn(G.target)} ডাং পূরণ`], [G.score >= D.bonus(G), `${bn(D.bonus(G))} ডাং পার`], [!G.caught, 'একবারও ক্যাচ না দেওয়া']]) { const li = document.createElement('li'), m = document.createElement('canvas'); m.width = m.height = 48; Art.icon(m, !ok); li.className = ok ? '' : 'no'; li.append(m, s); ul.append(li); }
    const more = o.won && G.n < MATCHES; $('next').textContent = more ? 'পরের ম্যাচ' : o.won ? 'সব ম্যাচ দেখো' : 'আবার চেষ্টা করো';
    $('redo').hidden = !o.won; $('next').onclick = tap(() => more ? start(G.n + 1) : o.won ? levels() : start(G.n)); show('end');
  }
  function levels() {
    const g = $('grid'); g.innerHTML = '';
    for (let n = 1; n <= MATCHES; n++) {
      const b = document.createElement('button'), s = save.stars[n] || 0; b.disabled = n > save.best; if (n === save.best) b.className = 'now';
      b.innerHTML = bn(n) + (s ? `<small>${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</small>` : ''); b.setAttribute('aria-label', `ম্যাচ ${bn(n)}` + (s ? `, ৩টার মধ্যে ${bn(s)}টা গুলি` : '')); b.onclick = tap(() => start(n)); g.append(b);
    }
    show('pick');
  }
  const tap = f => () => { Sound.wake(); Sound.play('tap'); f(); };

  /* Touch flicks a resting guli at once. In the air a swipe hits and a plain tap lifts it again;
     both are judged by where the guli was when the finger came down. */
  let press = null;
  const early = () => t - press.t < .2 ? press.at : null;
  cv.addEventListener('pointerdown', e => {
    Sound.wake(); if (mode !== 'play' || press) return;
    if (G.phase === 'ready') { D.flick(G); events(); return; }
    if (G.phase === 'air') { press = { id: e.pointerId, x: e.clientX, y: e.clientY, t, at: { z: G.b.z, vz: G.b.vz } }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } }
  });
  cv.addEventListener('pointermove', e => {
    if (!press || e.pointerId !== press.id) return; const dx = e.clientX - press.x, dy = press.y - e.clientY;
    if (Math.hypot(dx, dy) < 22) return;
    D.swing(G, dy > 0 ? Math.atan2(dx, dy) : Math.sign(dx) * 1.2, early()); press = null; events();
  });
  cv.addEventListener('pointerup', e => { if (press && e.pointerId === press.id) { D.juggle(G, early()); press = null; events(); } });
  cv.addEventListener('pointercancel', e => { if (press && e.pointerId === press.id) press = null; });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') return void window.onAndroidBack(); if (mode !== 'play' || e.repeat) return;
    const a = { ArrowUp: 0, ArrowLeft: -.4, ArrowRight: .4 }[e.key];
    if (e.code === 'Space') { e.preventDefault(); Sound.wake(); if (!D.flick(G)) D.juggle(G); events(); } else if (a !== undefined) { e.preventDefault(); D.swing(G, a); events(); }
  });

  $('pause').onclick = tap(() => show('paused')); $('resume').onclick = tap(() => show('play'));
  $('again').onclick = $('redo').onclick = tap(() => start(G.n)); $('quit').onclick = $('out').onclick = $('back').onclick = tap(menu);
  $('play').onclick = tap(() => start(save.best)); $('levels').onclick = tap(levels);
  for (const b of document.querySelectorAll('.mute')) b.onclick = () => { Sound.wake(); Sound.toggle(); show(mode); };
  window.onAndroidBack = () => { if (mode === 'play') show('paused'); else if (mode === 'paused') show('play'); else if (mode === 'menu') return false; else menu(); return true; };
  window.onAndroidPause = () => { if (mode === 'play' && !G.over) show('paused'); Sound.sleep(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.onAndroidPause(); });
  addEventListener('resize', layout);

  function demo() { // the menu plays by itself
    if (G.over) return reset(3);
    if (G.phase === 'ready' && G.men.every(m => !m.run) && Math.random() < .02) { D.flick(G); demoZ = .75 + Math.random() * .5; }
    else if (G.phase === 'air' && G.b.vz < 0 && G.b.z < demoZ) D.swing(G, Math.random() - .5);
  }
  function camera(dt) {
    const fly = G.phase === 'flight' || G.phase === 'count' && G.hit, y = fly ? Math.max(-7, Math.min(62, G.b.y - 17)) : -7, x = fly ? G.b.x * .55 : 0, k = 1 - Math.exp(-dt * (fly ? 4.5 : 6));
    cam.y += (y - cam.y) * k; cam.x += (x - cam.x) * k;
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (mode !== 'paused') {
      t += dt; if (slow > 0) slow -= dt; else acc += dt;
      while (acc >= 1 / 60) { acc -= 1 / 60; if (mode === 'play' || mode === 'menu') { if (mode === 'menu') demo(); D.step(G, 1 / 60); events(); } }
      for (const e of fx) e.t += dt; fx = fx.filter(e => e.t < e.d); camera(dt);
      if (mode === 'play') { if (shown < G.score) { const a = shown; shown = Math.min(G.score, shown + Math.max(1, Math.ceil((G.score - shown) / 14))); if (Math.floor(a / 6) !== Math.floor(shown / 6)) Sound.play('count'); } hud(); if (endAt && t > endAt) { endAt = 0; ended(); } }
    }
    Art.draw(c, G, v, cam, fx, t, mode === 'menu'); requestAnimationFrame(frame);
  }
  layout(); menu(); requestAnimationFrame(frame);
  window.__dang = { get G() { return G; }, start, cam };
})();
