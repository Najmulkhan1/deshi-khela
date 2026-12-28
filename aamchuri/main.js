(function () {
  'use strict';
  const A = Aam, $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d'), stage = $('stage');
  const NIGHTS = 20, bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  let save = { stars: {}, best: 1 };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem('aam.save') || '{}')); } catch (e) { /* start fresh */ }
  const store = () => localStorage.setItem('aam.save', JSON.stringify(save));

  let G, L, v, mode = 'menu', t = 0, last = 0, acc = 0, endAt = 0;
  const fx = { list: [], down: 0 }, joy = { id: null, x0: 0, y0: 0, x: 0, y: 0 }, keys = new Set();

  function layout() {
    const W = innerWidth, H = innerHeight, s = Math.min(W / A.W, H / 696), dpr = Math.min(2, devicePixelRatio || 1);
    const h = H / s, extra = h - 696;
    v = { s, k: s * dpr, w: A.W, h, oy: 52 + Math.min(44, extra * .6) };
    stage.style.width = A.W * s + 'px'; stage.style.height = H + 'px';
    cv.width = Math.round(A.W * v.k); cv.height = Math.round(h * v.k);
    L = Art.build(G, v);
  }
  function show(name) {
    mode = name;
    for (const s of ['menu', 'pick', 'paused', 'end']) $(s).hidden = s !== name;
    $('hud').hidden = !(name === 'play' || name === 'paused');
    for (const b of document.querySelectorAll('.mute')) b.textContent = Sound.muted ? 'শব্দ চালু করো' : 'শব্দ বন্ধ করো';
    if (name === 'menu') $('play').textContent = save.best > 1 ? `রাত ${bn(save.best)} শুরু করো` : 'বাগানে ঢোকো';
    release();
  }
  function start(n) {
    G = A.newGame(n); fx.list = []; fx.down = 0; endAt = 0; acc = 0; told = {}; layout(); show('play'); hud();
  }
  function menu() { G = A.newGame(5); G.p.y = 900; fx.list = []; layout(); show('menu'); }

  let told = {}, hudKey = '';
  function hint() {
    const p = G.p, inside = !A.outside(p);
    if (G.n === 1) {
      if (!told.in) { if (p.y < 540) told.in = 1; return 'যেকোনো জায়গায় আঙুল টেনে বেড়ার ফাঁক দিয়ে ঢোকো'; }
      if (!told.pick) { if (p.carry.length) told.pick = 1; return 'আম গাছের নিচে গিয়ে থেমে থাকো'; }
      if (!told.bank) { if (G.banked) told.bank = 1; return 'টর্চের আলো এড়িয়ে আম নিয়ে রাস্তায় ফেরো'; }
      if (G.banked < G.target) return inside ? 'ঝোপে ঢুকলে মালি তোমাকে দেখতে পায় না' : 'অল্প টানলে পা টিপে হাঁটবে, শব্দ হবে না';
    }
    if (G.n === 2 && !told.stone) { if (G.stones < 3) told.stone = 1; return 'ঢিল ছুড়লে মালি সেই শব্দের দিকে যায়'; }
    if (G.n === 4 && G.t < 12) return 'কালু ঘুমাচ্ছে। ওর পাশে দৌড়ালে জেগে উঠবে';
    if (A.canLeave(G)) return 'এখন বাড়ি যেতে পারো, নয়তো বাকি আমও আনো';
    return '';
  }
  function hud() {
    const h = hint(), leave = A.canLeave(G), key = [G.banked, G.lives, G.stones, h, leave, G.n].join('|');
    if (key === hudKey) return; hudKey = key;
    $('lv').textContent = 'রাত ' + bn(G.n);
    $('num').textContent = `${bn(G.banked)}/${bn(G.banked >= G.target ? G.total : G.target)}`;
    $('lives').innerHTML = Array.from({ length: A.LIVES }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < G.lives ? '' : 'gone'}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`).join('');
    $('lives').setAttribute('aria-label', `আর ${bn(G.lives)} বার সুযোগ`);
    $('sn').textContent = bn(G.stones); $('stone').classList.toggle('none', !G.stones);
    $('home').hidden = !leave; $('hint').hidden = !h; $('hint').textContent = h;
  }

  const text = (x, y, s, col, d) => fx.list.push({ type: 'text', x, y, s, col: col || '#F4EBD3', t: 0, d: d || 1.3 });
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* not available */ } };
  function events() {
    for (const e of G.events) {
      if (e.type === 'noise') {
        fx.list.push({ type: 'ring', x: e.x, y: e.y, r: Math.min(e.r, 170), col: e.kind === 'run' ? '#A9C3DE' : '#FFD982', t: 0, d: e.kind === 'run' ? .4 : .7 });
        if (e.kind !== 'pick') Sound.play(e.kind);
        if (e.kind === 'bark') text(e.x, e.y - 14, 'ঘেউ!', '#FFD982', .8);
      } else if (e.type === 'pick') {
        Sound.play('pick'); buzz(15);
        for (let i = 0; i < 7; i++) fx.list.push({ type: 'leaf', x: e.t.x, y: e.t.y, vx: Math.random() * 90 - 45, vy: Math.random() * 90 - 45, a: i, t: 0, d: .8 });
        if (G.p.carry.length >= A.CAP) text(G.p.x, G.p.y - 22, 'গামছা ভরে গেছে', '#FFD982', 1.6);
      } else if (e.type === 'bank') { Sound.play('bank'); text(G.p.x, G.p.y - 18, `+${bn(e.n)} আম`, '#FFC15A'); }
      else if (e.type === 'spotted') { Sound.play('spotted'); buzz([30, 40, 30]); text(e.g.x, e.g.y - 46, 'কে রে ওখানে!', '#FF8C6B'); }
      else if (e.type === 'caught') { Sound.play('caught'); buzz(180); fx.down = 1.5; text(G.p.x, G.p.y - 24, e.lost ? 'ধরা পড়েছ! আম গেল' : 'ধরা পড়েছ!', '#FF8C6B', 1.5); }
      else if (e.type === 'over') { endAt = t + (e.won ? .7 : 1.4); }
      else if (e.type === 'heard' || e.type === 'throw' || e.type === 'hide') Sound.play(e.type);
    }
    G.events.length = 0;
  }
  function ended() {
    const o = G.over; Sound.play(o.won ? 'win' : 'lose');
    if (o.won) { save.stars[G.n] = Math.max(save.stars[G.n] || 0, o.stars); if (G.n < NIGHTS) save.best = Math.max(save.best, G.n + 1); store(); }
    $('et').textContent = o.won ? `রাত ${bn(G.n)} পার!` : 'মালি তিনবার ধরে ফেলেছে';
    $('ep').textContent = o.won ? '' : `আম এনেছিলে ${bn(G.banked)}টা, লাগত ${bn(G.target)}টা।`; $('ep').hidden = o.won;
    const ul = $('marks'); ul.innerHTML = ''; ul.hidden = !o.won;
    if (o.won) for (const [ok, s] of [[true, `${bn(G.target)}টা আম আনা`], [G.banked >= G.total, `বাগানের সব আম আনা (${bn(G.banked)}/${bn(G.total)})`], [!G.spotted, 'একবারও মালির চোখে না পড়া']]) {
      const li = document.createElement('li'), m = document.createElement('canvas'); m.width = m.height = 60; icon(m); li.className = ok ? '' : 'no'; li.append(m, s); ul.append(li);
    }
    const more = o.won && G.n < NIGHTS; $('next').textContent = more ? 'পরের রাত' : o.won ? 'সব রাত দেখো' : 'আবার চেষ্টা করো';
    $('redo').hidden = !o.won; $('next').onclick = tap(() => more ? start(G.n + 1) : o.won ? levels() : start(G.n));
    show('end');
  }
  function levels() {
    const g = $('grid'); g.innerHTML = '';
    for (let n = 1; n <= NIGHTS; n++) {
      const b = document.createElement('button'), s = save.stars[n] || 0; b.disabled = n > save.best; if (n === save.best) b.className = 'now';
      b.innerHTML = bn(n) + (s ? `<small>${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</small>` : '');
      b.setAttribute('aria-label', `রাত ${bn(n)}` + (s ? `, ৩টার মধ্যে ${bn(s)}টা আম` : '')); b.onclick = tap(() => start(n)); g.append(b);
    }
    show('pick');
  }
  function icon(m) { const q = m.getContext('2d'); Art.mango(q, 30, 28, 4, .2); }
  const tap = f => () => { Sound.wake(); Sound.play('tap'); f(); };

  // Joystick: appears where the thumb lands.
  const R = 48;
  function release() { joy.id = null; joy.x = joy.y = 0; keys.clear(); }
  cv.addEventListener('pointerdown', e => { Sound.wake(); if (mode !== 'play' || joy.id !== null) return; joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.x = joy.y = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== joy.id) return;
    let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const d = Math.hypot(dx, dy);
    if (d > R) { joy.x0 += dx * (1 - R / d); joy.y0 += dy * (1 - R / d); dx *= R / d; dy *= R / d; } // base follows the thumb
    joy.x = dx / R; joy.y = dy / R;
  });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; } });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') return void window.onAndroidBack();
    if (mode !== 'play') return;
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) A.throwStone(G); return; }
    if (/^Arrow|^Key[WASD]$|^Shift/.test(e.code)) { e.preventDefault(); Sound.wake(); keys.add(e.code); }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', release);
  function input() {
    if (joy.id !== null) return joy;
    const k = (...a) => a.some(q => keys.has(q)) ? 1 : 0, x = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), y = k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW'), s = (k('ShiftLeft', 'ShiftRight') ? .5 : 1) / (Math.hypot(x, y) || 1);
    return { x: x * s, y: y * s };
  }

  $('stone').addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); if (mode === 'play') A.throwStone(G); });
  $('home').onclick = tap(() => { A.goHome(G); events(); }); $('pause').onclick = tap(() => show('paused')); $('resume').onclick = tap(() => show('play'));
  $('again').onclick = $('redo').onclick = tap(() => start(G.n)); $('quit').onclick = $('out').onclick = $('back').onclick = tap(menu);
  $('play').onclick = tap(() => start(save.best)); $('levels').onclick = tap(levels);
  for (const b of document.querySelectorAll('.mute')) b.onclick = () => { Sound.wake(); Sound.toggle(); show(mode); };
  window.onAndroidBack = () => { if (mode === 'play') show('paused'); else if (mode === 'paused') show('play'); else if (mode === 'menu') return false; else menu(); return true; };
  window.onAndroidPause = () => { if (mode === 'play' && !G.over) show('paused'); Sound.sleep(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.onAndroidPause(); });
  addEventListener('resize', layout);

  function stick() {
    if (joy.id === null || mode !== 'play') return;
    const b = stage.getBoundingClientRect(), k = v.k / v.s; c.setTransform(k, 0, 0, k, -b.left * k, 0);
    const m = Math.hypot(joy.x, joy.y); c.lineWidth = 2; c.strokeStyle = 'rgba(244,235,211,.55)';
    c.beginPath(); c.arc(joy.x0, joy.y0, R, 0, 7); c.stroke(); c.setLineDash([4, 5]); c.beginPath(); c.arc(joy.x0, joy.y0, R * .6, 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = m >= .6 ? '#F2A12E' : '#F4EBD3'; c.beginPath(); c.arc(joy.x0 + joy.x * R, joy.y0 + joy.y * R, 17, 0, 7); c.fill();
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (mode !== 'paused') {
      t += dt; acc += dt;
      while (acc >= 1 / 60) {
        acc -= 1 / 60;
        if (mode === 'play' && !G.over) { A.step(G, input(), 1 / 60); events(); }
        else if (mode === 'menu') { A.step(G, { x: 0, y: 0 }, 1 / 60); G.events.length = 0; }
      }
      fx.down = Math.max(0, fx.down - dt); for (const e of fx.list) e.t += dt; fx.list = fx.list.filter(e => e.t < e.d);
      if (mode === 'play') { hud(); if (G.over && endAt && t > endAt) { endAt = 0; ended(); } }
    }
    Art.draw(c, G, L, v, fx, t, mode !== 'menu'); stick();
    requestAnimationFrame(frame);
  }
  icon($('mi')); menu(); requestAnimationFrame(frame);
  window.__aam = { get G() { return G; }, start, joy };
})();
