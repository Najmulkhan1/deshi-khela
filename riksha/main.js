(function () {
  'use strict';
  const $ = id => document.getElementById(id), { C, bn, rr, dot } = Art, W = 360;
  const cv = $('c'), c = cv.getContext('2d'), F = '"Noto Sans Bengali","Nirmala UI",sans-serif';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let H = 720, K = 1, mode = 'menu', g = null, time = 0, pops = [], legs = 0, tick = 0, honk = 4, saidFor = 0, evt = null;
  const inp = { pedal: false, x: 84 }, keys = {};
  let finger = null, learned = {}, cam = 0, sign = null;
  const say = road => { sign = { road, t: 0 }; };

  // ---- saved progress
  const fresh = { day: 1, cash: 0, up: { pedal: 0, brake: 0, bell: 0, seat: 0 }, best: 0, rides: 0, mute: false, start: 'nilkhet', seen: [], hand: 'stick' };
  let S = Object.assign({}, fresh);
  try { const o = JSON.parse(localStorage.getItem('riksha1')); if (o && o.day) S = Object.assign({}, fresh, o, { up: Object.assign({}, fresh.up, o.up) }); } catch (e) { /* start fresh */ }
  const save = () => { try { localStorage.setItem('riksha1', JSON.stringify(S)); } catch (e) { /* storage off */ } };
  Sound.set(!S.mute);

  function size() {
    const w = innerWidth, h = innerHeight; H = Math.max(560, Math.min(820, W * h / w)); K = Math.min(w / W, h / H);
    const st = $('stage').style; st.width = W * K + 'px'; st.height = H * K + 'px';
    const d = Math.min(2.5, devicePixelRatio || 1); cv.width = Math.round(W * K * d); cv.height = Math.round(H * K * d);
    for (const id of ['menu', 'panel', 'play', 'mapUi']) { const s = $(id).style; s.position = 'absolute'; s.inset = 'auto'; s.left = s.top = 0; s.width = W + 'px'; s.height = H + 'px'; s.transformOrigin = '0 0'; s.transform = `scale(${K})`; }
    $('play').style.pointerEvents = 'none'; for (const b of ['pauseBtn', 'bellBtn', 'miniBtn', 'brakeBtn', 'leftBtn', 'rightBtn', 'stick']) $(b).style.pointerEvents = 'auto';
  }
  addEventListener('resize', () => { size(); layout(); }); size();

  // ---- screens
  function show(m) {
    mode = m; $('menu').hidden = m !== 'menu'; $('panel').hidden = m === 'menu' || m === 'play' || m === 'map'; $('mapUi').hidden = m !== 'map'; $('play').hidden = m !== 'play'; letGo();
    if (m === 'menu') { $('menuInfo').textContent = `দিন ${bn(S.day)} · আজকের জমা ৳${bn(Logic.joma(S.day))} · হাতে ৳${bn(S.cash)}`; $('muteBtn').textContent = S.mute ? 'শব্দ বন্ধ' : 'শব্দ চালু'; }
  }
  function panel(m, html, acts) { $('tin').innerHTML = html; show(m); for (const id in acts) $(id).onclick = () => { Sound.wake(); Sound.play('tap'); acts[id](); }; }
  function start() { g = Logic.newDay(S.day, S.up, Date.now(), S.start); pops = []; saidFor = 0; evt = null; inp.x = g.x; cam = 0; running = false; show('play'); say(g.road); }
  const places = Object.keys(City.P).length;
  function visit() { for (const id of g.seen) if (!S.seen.includes(id)) S.seen.push(id); }

  // ---- the city map: from the menu it picks where the day starts, during a day it shows the way
  const view = { x: 5, y: 8, s: 34 }; let inDay = false, sel = null, drag = null;
  const mapH = () => H - 158;
  function openMap(day) {
    inDay = day; sel = day ? (g.ride ? g.ride.to : g.to) : S.start; if (day) visit(); show('map'); zoom(!day ? false : true);
    $('mapGo').textContent = day ? 'চালাও' : 'চলো মামা'; $('mapBack').hidden = day; mapText();
  }
  function zoom(near) { const p = near ? (inDay ? CityMap.where(g) : CityMap.XY[sel]) : [CityMap.SIZE[0] / 2, CityMap.SIZE[1] / 2]; view.s = near ? 100 : Math.min(W / CityMap.SIZE[0], mapH() / CityMap.SIZE[1]); view.x = p[0]; view.y = p[1]; hold(); $('zoomBtn').textContent = near ? 'দূরে' : 'কাছে'; view.near = near; }
  function hold() { const hw = Math.min(W / 2 / view.s, CityMap.SIZE[0] / 2), hh = Math.min(mapH() / 2 / view.s, CityMap.SIZE[1] / 2); view.x = Math.max(hw, Math.min(CityMap.SIZE[0] - hw, view.x)); view.y = Math.max(hh, Math.min(CityMap.SIZE[1] - hh, view.y)); }
  function mapText() {
    $('mapName').textContent = City.P[sel][0]; const seen = `ঘোরা হয়েছে ${bn(S.seen.length)}/${bn(places)} জায়গা`;
    $('mapInfo').textContent = inDay && g.ride && sel === g.ride.to ? `যাত্রী এখানে যাবে, আর ${km(Logic.leftKm(g))}। পথ: ${[g.to, ...g.ride.path].map(n => City.P[n][0]).join(', ')}` : `${[...new Set(City.adj[sel].map(n => City.road(sel, n).name))].join(', ')}। ${seen}`;
  }
  const km = v => v.toFixed(1).replace(/\d/g, d => bn(d)) + ' কিমি';
  $('mapBtn').onclick = () => { Sound.wake(); openMap(false); }; $('miniBtn').onclick = () => { if (mode === 'play') openMap(true); };
  $('zoomBtn').onclick = () => zoom(!view.near); $('mapBack').onclick = () => show('menu'); $('mapGo').onclick = () => { Sound.wake(); if (inDay) show('play'); else start(); };
  cv.addEventListener('pointerdown', e => { if (mode === 'map') drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, far: 0 }; });
  cv.addEventListener('pointermove', e => { if (mode !== 'map' || !drag) return; const dx = (e.clientX - drag.x) / K, dy = (e.clientY - drag.y) / K; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); view.x = drag.vx - dx / view.s; view.y = drag.vy - dy / view.s; hold(); });
  cv.addEventListener('pointerup', e => {
    if (mode !== 'map' || !drag) return; const tap = drag.far < 8; drag = null; if (!tap) return;
    const b = cv.getBoundingClientRect(), x = view.x + ((e.clientX - b.left) / K - W / 2) / view.s, y = view.y + ((e.clientY - b.top) / K - mapH() / 2) / view.s;
    let best = null, d = 34 / view.s; for (const id in CityMap.XY) { const q = CityMap.XY[id], v = Math.hypot(q[0] - x, q[1] - y); if (v < d) { d = v; best = id; } }
    if (best) { sel = best; Sound.play('tap'); if (!inDay) { S.start = best; save(); } mapText(); }
  });

  const pauseAgain = () => { mode = 'play'; pause(); };
  function pause() {
    if (mode !== 'play') return;
    panel('pause', `<h2>একটু জিরিয়ে নাও</h2><p>আজ আয় ৳${bn(g.money)}, জমা ৳${bn(g.joma)}।</p><div class="row"><button class="btn" id="quit">ছাড়ো</button><button class="btn" id="ctl2">কন্ট্রোল</button><button class="btn go" id="resume">চালাও</button></div>`,
      { quit: () => show('menu'), ctl2: () => controls(pauseAgain), resume: () => show('play') });
  }
  function layout() { const b = S.hand !== 'drag'; $('leftBtn').hidden = $('rightBtn').hidden = S.hand !== 'buttons'; $('stick').hidden = S.hand !== 'stick'; const low = S.hand === 'stick'; $('miniBtn').style.left = low ? '276px' : '4px'; $('miniBtn').style.bottom = low ? '212px' : b ? '124px' : '14px'; $('miniBtn').style.width = $('miniBtn').style.height = b ? '84px' : '112px'; }
  function controls(back) {
    const one = (id, t, d) => `<button class="choice ${S.hand === id ? 'on' : ''}" id="c_${id}"><b>${t}</b><span>${d}</span></button>`;
    const set = id => () => { S.hand = id; save(); layout(); controls(back); };
    panel('controls', `<h2>কন্ট্রোল</h2><p>ব্লুটুথ গেমপ্যাড লাগালে সেটাও চলবে।</p>${one('stick', 'কন্ট্রোলার (জয়স্টিক)', 'একবার ট্যাপ দিলে চলে, আবার দিলে থামে। ঠেলে ঘোরাও, উপরে জোরে')}${one('buttons', 'তীর বোতাম', 'একবার ট্যাপ দিলে চলে, আবার দিলে থামে। তীরের এক চাপে এক লেন')}${one('drag', 'শুধু আঙুল', 'একবার ট্যাপ দিলে চলে, আবার দিলে থামে। আঙুল টেনে ঘোরাও')}<div class="row"><button class="btn go" id="ctlOk">ঠিক আছে</button></div>`,
      { c_stick: set('stick'), c_drag: set('drag'), c_buttons: set('buttons'), ctlOk: back });
  }
  function garage() {
    const U = Logic.UPGRADES;
    panel('garage', `<h2>গ্যারেজ</h2><p>হাতে ৳${bn(S.cash)}</p>` + Object.keys(U).map(k => {
      const lv = S.up[k], cost = Logic.upgradeCost(lv);
      return `<div class="item"><div><b>${U[k].name}</b><p>${U[k].info}</p>${[0, 1, 2, 3].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div><button id="u_${k}" ${!cost || cost > S.cash ? 'disabled' : ''}>${cost ? '৳' + bn(cost) : 'সেরা'}</button></div>`;
    }).join('') + '<div class="row"><button class="btn" id="back">ফিরে যাও</button><button class="btn go" id="next">চলো মামা</button></div>',
    Object.assign({ back: () => show('menu'), next: start }, ...Object.keys(U).map(k => ({ ['u_' + k]: () => {
      const cost = Logic.upgradeCost(S.up[k]); if (!cost || cost > S.cash) return; S.cash -= cost; S.up[k]++; save(); Sound.play('paid'); garage(); } }))));
  }
  function dayOver() {
    const o = g.over, day = S.day; S.rides += g.rides; visit(); S.best = Math.max(S.best, g.money);
    if (o.ok) { S.day++; S.cash += o.left; } save(); Sound.play(o.ok ? 'win' : 'lose');
    const head = o.ok ? (o.why === 'broken' ? 'চাকা গেছে, তবু জমা উঠেছে' : 'জমা উঠে গেছে, মামা!') : (o.why === 'broken' ? 'রিকশা আর চলে না' : 'আজ জমা উঠল না');
    const note = o.ok ? '' : `<p>আর ৳${bn(g.joma - g.money)} লাগত। মহাজন কাল আবার সুযোগ দেবে।</p>`;
    panel('result', `<h2>${head}</h2>${note}<div class="sum"><span>দিন ${bn(day)}, খ্যাপ</span><b>${bn(g.rides)}টি</b><span>ফাঁক গলে পার</span><b>${bn(g.squeezes)} বার</b><span>ঢাকা ঘোরা</span><b>${bn(S.seen.length)}/${bn(places)} জায়গা</b><span>মোট আয়</span><b>৳${bn(g.money)}</b><span>মহাজনের জমা</span><b>৳${bn(g.joma)}</b>${o.ok ? `<span class="line">নিজের রইল</span><b class="line">৳${bn(o.left)}</b>` : ''}</div>
      <div class="row"><button class="btn" id="shop2">গ্যারেজ</button><button class="btn go" id="again">${o.ok ? 'পরের দিন' : 'আবার চেষ্টা'}</button></div>`, { shop2: garage, again: start });
  }

  // ---- input: the rickshaw pedals by itself; slide (or press the arrows) to steer, hold the brake to stop
  // one tap sets it going, the next tap stops it; nothing has to be held
  let running = false, shown = false;
  function ride(on) { if (running === on) return; running = on; if (on) learned.go = 1; else learned.brake = 1; Sound.play(on ? 'squeeze' : 'chain'); }
  const held = { brake: 0, left: 0, right: 0 };
  function letGo() { finger = null; dropStick(); for (const k in held) { held[k] = 0; $(k + 'Btn').classList.remove('down'); } for (const k in keys) keys[k] = false; }
  const px = e => (e.clientX - cv.getBoundingClientRect().left) / K;
  cv.addEventListener('pointerdown', e => { Sound.wake(); if (mode !== 'play' || finger) return; if (tapBoard(px(e), (e.clientY - cv.getBoundingClientRect().top) / K)) return; finger = { id: e.pointerId, from: px(e), at: inp.x, now: px(e), first: px(e), time, far: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } });
  cv.addEventListener('pointermove', e => { if (!finger || e.pointerId !== finger.id) return; const p = finger.now = px(e); finger.far = Math.max(finger.far, Math.abs(p - finger.first)); if (finger.far < 7) return; ride(true); let x = finger.at + (p - finger.from) * 1.45;
    const lo = Logic.ROAD_L + 14, hi = Logic.ROAD_R - 14; if (x < lo || x > hi) { x = Math.max(lo, Math.min(hi, x)); finger.at = x; finger.from = p; } inp.x = x; if (Math.abs(p - finger.from) > 25) learned.steer = 1; });
  const up = e => { if (!finger || e.pointerId !== finger.id) return; if (e.type === 'pointerup' && finger.far < 7 && time - finger.time < .35) ride(!running); finger = null; };
  // one press, one lane; holding keeps going
  let side = 0, again = 0;
  function lane(d) { const L = Logic.LANES, n = d > 0 ? L.find(x => x > inp.x + 8) : [...L].reverse().find(x => x < inp.x - 8); if (n !== undefined) { inp.x = n; Sound.play('chain'); } }
  function press(d) { if (mode !== 'play') return; side = d; again = .32; learned.steer = 1; ride(true); lane(d); }
  // tapping a board at a junction rides over to the lanes that lead there
  function tapBoard(x, y) {
    const top = g.ride ? 101 : 57; if (g.J - g.y >= 640 || y < top || y > top + 64 || x < 48 || x > 312) return false;
    const n = g.exits.length, i = Logic.band(g, x); inp.x = 52 + 256 / n * (i + .5); learned.board = 1; ride(true); Sound.play('tap'); return true;
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  for (const k in held) {
    const b = $(k + 'Btn'), off = () => { held[k] = 0; b.classList.remove('down'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); held[k] = 1; b.classList.add('down'); if (k === 'brake') ride(!running); else press(k === 'left' ? -1 : 1); try { b.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off);
  }
  // on-screen stick: x steers, up is faster, down brakes. Values run from -1 to 1.
  const stick = { id: null, x: 0, y: 0, most: 0, at: 0 }, base = $('stick');
  function moveStick(e) {
    const b = base.querySelector('svg').getBoundingClientRect(), r = b.width * .33; let x = (e.clientX - b.left - b.width / 2) / r, y = (e.clientY - b.top - b.height / 2) / r; const L = Math.hypot(x, y);
    if (L > 1) { x /= L; y /= L; } stick.x = x; stick.y = y; stick.most = Math.max(stick.most, Math.hypot(x, y)); $('knob').setAttribute('transform', `translate(${(x * 38).toFixed(1)} ${(y * 38).toFixed(1)})`); if (Math.abs(x) > .3) learned.steer = 1; if (y > .5) learned.brake = 1;
  }
  function dropStick() { stick.id = null; stick.x = stick.y = 0; $('knob').removeAttribute('transform'); }
  base.addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); if (stick.id !== null) return; stick.id = e.pointerId; stick.most = 0; stick.at = time; try { base.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } moveStick(e); });
  base.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(n, e => { if (e.pointerId !== stick.id) return; if (n === 'pointerup' && stick.most < .25 && time - stick.at < .4) ride(!running); dropStick(); });

  // a real gamepad: left stick or d-pad, A or R2 to go, B or L2 to brake, X or Y for the bell, Start to pause
  const pad = { on: false, x: 0, y: 0, was: {} };
  function readPad() {
    let p = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected) { p = q; break; } } catch (e) { /* not allowed here */ }
    pad.on = !!p; if (!p) { pad.x = pad.y = 0; pad.was = {}; return; }
    const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .4)), ax = i => Math.abs(p.axes[i] || 0) > .16 ? p.axes[i] : 0;
    pad.x = b(14) ? -1 : b(15) ? 1 : ax(0); pad.y = b(1) || b(6) || b(13) ? 1 : b(0) || b(7) || b(12) ? -1 : ax(1);
    const now = { go: b(0), bell: b(2) || b(3), start: b(9) }, hit = k => now[k] && !pad.was[k];
    if (hit('bell')) { Sound.wake(); bell(); }
    if (hit('start') || (hit('go') && mode !== 'play')) { Sound.wake(); if (mode === 'play') pause(); else { const go = [...document.querySelectorAll('.screen:not([hidden]) .btn.go')].pop(); if (go) go.click(); } }
    pad.was = now;
  }
  let steering = false;
  function analog() { // whichever stick is in use
    const x = Math.abs(pad.x) > Math.abs(stick.x) ? pad.x : stick.x, y = Math.abs(pad.y) > Math.abs(stick.y) ? pad.y : stick.y, dead = y < -.6 ? .28 : .14, push = Math.max(0, Math.abs(x) - dead) / (1 - dead); // riding straight up forgives a crooked thumb
    if (push > 0) { inp.x = g.x + Math.sign(x) * (3 + 21 * Math.pow(push, 1.3)); steering = true; } else if (steering) { steering = false; inp.x = g.x; }
    const own = S.hand === 'stick' || pad.on; inp.limit = own && !keys.ArrowUp && !keys.w && y > -.5 ? .85 : 1;
    if (y > .5) ride(false); else if (Math.hypot(x, y) > .25) ride(true); // pushing also starts it, pulling down stops it
  }
  $('ctlBtn').onclick = () => { Sound.wake(); controls(() => show('menu')); };
  const bell = () => { if (mode === 'play' && Logic.ring(g)) learned.bell = 1; };
  $('bellBtn').addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); bell(); });
  $('pauseBtn').onclick = pause; $('goBtn').onclick = () => { Sound.wake(); start(); }; $('shopBtn').onclick = () => { Sound.wake(); garage(); };
  $('muteBtn').onclick = () => { S.mute = !S.mute; Sound.set(!S.mute); Sound.wake(); save(); show('menu'); };
  addEventListener('keydown', e => { if (e.repeat) return; keys[e.key] = true; Sound.wake(); if (e.key === 'ArrowLeft' || e.key === 'a') press(-1); if (e.key === 'ArrowRight' || e.key === 'd') press(1); if (mode === 'play' && e.key === 'Enter' && document.activeElement === document.body) ride(!running); if (mode === 'play' && e.key === ' ') { e.preventDefault(); bell(); } if (e.key === 'Escape') window.onAndroidBack(); });
  addEventListener('keyup', e => { keys[e.key] = false; });
  addEventListener('contextmenu', e => e.preventDefault());
  window.onAndroidBack = () => { if (mode === 'play') { pause(); return true; } if (mode === 'menu') return false; if (mode === 'map' && inDay) { show('play'); return true; } show('menu'); return true; };
  window.onAndroidPause = () => { pause(); Sound.sleep(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.onAndroidPause(); });

  // ---- events from the rules
  const pop = (text, x, y, col, big) => pops.push({ text, x, y, col, big, t: 0 });
  function events() {
    for (const e of g.ev) {
      if (e.t === 'over') { evt = 0.9; continue; }
      if (e.t === 'hit') { Sound.play('hit'); pop(e.what === 'goat' ? 'ছাগল!' : e.what === 'dig' ? 'গর্ত!' : 'ধাক্কা!', g.x, g.y + 40, '#FFF', 1); if (navigator.vibrate) navigator.vibrate(120); }
      else if (e.t === 'paid') { Sound.play('paid'); learned.drop = 1; pop('৳' + bn(e.fare), g.x + 30, g.y + 34, C.yellow, 1); if (e.tip) pop('বকশিশ ৳' + bn(e.tip), g.x + 44, g.y + 8, '#FFF'); }
      else if (e.t === 'missed') { Sound.play('missed'); pop('স্টপ পার! অর্ধেক ভাড়া', 180, g.y + 60, '#FFF', 1); }
      else if (e.t === 'on') { Sound.play('on'); learned.pick = 1; pop(City.P[e.to][0] + ' চলেন', 190, g.y + 50, C.yellow, 1); }
      else if (e.t === 'turn') { learned.turn = 1; pops = []; cam -= e.a; inp.x = e.x; if (finger) { finger.at = e.x; finger.from = finger.now; } say(g.road); Sound.play(e.wrong ? 'missed' : 'tap'); if (e.wrong) pop('ভুল মোড়! নতুন পথ দেখো', 180, g.y + 60, '#FFF', 1); }
      else if (e.t === 'squeeze') { Sound.play('squeeze'); pop('ফাঁক গলে ৳২', e.x, e.y + 20, C.yellow); }
      else { Sound.play(e.t); if (e.t === 'hole' && navigator.vibrate) navigator.vibrate(35); }
    }
    g.ev.length = 0;
  }

  function update(dt) {
    if (evt !== null) { evt -= dt; if (evt <= 0) { evt = null; dayOver(); } return; }
    const kl = keys.ArrowLeft || keys.a || held.left, kr = keys.ArrowRight || keys.d || held.right;
    if (side && !(side < 0 ? kl : kr)) side = 0; else if (side && (again -= dt) < 0) { again = .2; lane(side); }
    analog(); if (keys.ArrowUp || keys.w) ride(true); if (keys.ArrowDown || keys.s) ride(false); inp.pedal = running;
    Logic.step(g, dt, inp); legs += g.v * dt * .07; if (g.v > 20 && (tick -= g.v * dt) < 0) { tick = 46; Sound.play('chain'); }
    if ((honk -= dt) < 0) { honk = 2 + Math.random() * 5; if (g.cars.some(q => Math.abs(q.y - g.y) < 220 && q.k !== 'riksha' && q.k !== 'van')) Sound.play('horn'); }
    events(); // a turn changes the frame of reference, so the view follows only after it
    cam += (Logic.pose(g, g.x, g.y).a - cam) * (1 - Math.exp(-dt * 7)); if (Math.abs(cam) < .002) cam = 0;
  }

  // ---- drawing
  function text(s, x, y, size, col, align, line) { c.font = `700 ${size}px ${F}`; c.textAlign = align || 'left'; c.textBaseline = 'middle'; if (line) { c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = line; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); }
  function bubble(s, x, y) { c.font = `700 15px ${F}`; const w = c.measureText(s).width + 18; rr(c, x, y - 15, w, 30, 8, '#FFF', C.ink, 2); c.beginPath(); c.moveTo(x + 10, y + 14); c.lineTo(x + 3, y + 23); c.lineTo(x + 20, y + 14); c.fillStyle = '#FFF'; c.fill(); text(s, x + 9, y + 1, 15, C.ink); }
  function world() {
    const base = H * .7, sy = y => base - (y - g.y), jolt = calm ? 0 : g.shake * 6, P = Logic.pose(g, g.x, g.y);
    const wide = Math.abs(cam) > .002 || jolt > 0, off = Math.abs(P.x - g.x) + Math.abs(P.y - g.y) > .01 || wide;
    c.save(); if (jolt) c.translate(Math.sin(time * 70) * jolt, Math.cos(time * 57) * jolt);
    if (off) { c.translate(g.x, base); c.rotate(-cam); c.translate(-P.x, -sy(P.y)); } // the view turns with the rickshaw, around it
    const land = CityMap.roadsAround(c, H, sy, g, off), pad = off ? 420 : 90;
    const at = (o, f, y = o.y) => { const q = Logic.pose(g, o.x, y, o.ex), Y = sy(q.y); if (Y < -pad || Y > H + pad) return; c.save(); c.translate(q.x, Y); if (q.a) c.rotate(q.a); f(); c.restore(); };
    const car = v => { const turn = Math.max(-.2, Math.min(.2, (Logic.LANES[v.lane] - v.x) / 90)); if (v.dir < 0) c.rotate(Math.PI); c.rotate(turn * v.dir); Art.vehicle(c, v, time); };
    const beam = v => { if (v.dir < 0) c.rotate(Math.PI); const y = -v.l / 2; c.beginPath(); c.moveTo(-v.w * .35, y); c.lineTo(-v.w * .75, y - 74); c.lineTo(v.w * .75, y - 74); c.lineTo(v.w * .35, y); c.fill(); };
    if (g.prev) { // the road behind us, in its own frame
      const p = g.prev, R = Logic.JR, cy = sy(-R), oy = y => cy + R - (y - p.J); c.save(); c.translate(180, cy); c.rotate(-p.a); c.translate(-180, -cy);
      for (const h of p.holes) { c.save(); c.translate(h.x, oy(h.y)); Art.hole(c, h); c.restore(); }
      for (const v of p.cars) { const q = v.y > p.J ? Logic.path(p.exits[v.ex % p.exits.length].a, v.x, v.y - p.J) : { x: v.x, y: v.y - p.J, a: 0 }, Y = oy(q.y + p.J); if (Y < -500 || Y > H + 600) continue; c.save(); c.translate(q.x, Y); c.rotate(q.a); car(v); c.restore(); }
      CityMap.police(c, 26, oy(p.J - 6)); c.restore();
    }
    for (const h of g.holes) at(h, () => Art.hole(c, h));
    if (g.wait) Art.bay(c, sy(g.wait.y), null, time); if (g.ride && isFinite(g.ride.y)) { Art.bay(c, sy(g.ride.y), City.P[g.ride.to][0], time); const k = City.P[g.ride.to][4]; if (k) { c.save(); c.translate(31, sy(g.ride.y) - 92); c.scale(1.08, 1.08); CityMap.landmark(c, k); c.restore(); } }
    { // arrows painted in the lanes before the junction
      const n = g.exits.length, w = 256 / n; for (const back of [120, 250]) { const y = sy(g.J - back); if (y > -pad && y < H + 30) g.exits.forEach((e, i) => CityMap.turnArrow(c, 52 + w * (i + .5), y, e.a, 1.5, g.ride && g.ride.next === e.to ? C.yellow : 'rgba(244,241,230,.55)')); }
    }
    for (const d of g.digs) at(d, () => Art.dig(c, d));
    if (g.wait) Art.person(c, 39, sy(g.wait.y), g.wait.who, time * 9);
    if (sy(g.J) > -60) CityMap.police(c, 26, sy(g.J - 6));
    for (const v of g.cars) at(v, () => car(v));
    for (const a of g.goats) at(a, () => Art.goat(c, a, time));
    c.save(); c.translate(P.x, sy(P.y)); c.rotate(P.a);
    if (!(g.inv > 0 && Math.sin(time * 28) > .5)) { c.fillStyle = 'rgba(15,25,30,.3)'; c.fillRect(-11, -17, 27, 42); c.save(); c.rotate(g.lean * .3); Art.riksha(c, { tone: C.pink, lean: g.lean + (g.y < 0 && g.prev ? g.prev.a * .5 : 0), wheels: g.wheels, turn: legs, who: g.ride && g.ride.who }); c.restore(); }
    if (g.bell > g.bellWait - .5) { const k = (g.bellWait - g.bell) * 2; c.strokeStyle = C.yellow; c.globalAlpha = 1 - k; c.lineWidth = 3; for (const r of [40, 75, 110]) { c.beginPath(); c.arc(0, -20, r * (.6 + k * .7), -2.1, -1.04); c.stroke(); } c.globalAlpha = 1; }
    c.restore(); land.over();
    const e = Math.max(0, Math.min(1, (g.t / Logic.DAY - .55) / .45)); // evening: lamps, then the dusk over everything
    if (e > .4) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,214,130,${(.2 * e).toFixed(3)})`; for (const v of g.cars) if (v.k !== 'riksha' && v.k !== 'van') at(v, () => beam(v)); c.globalCompositeOperation = 'source-over'; }
    c.restore();
    if (e) { c.fillStyle = `rgba(226,96,28,${(.2 * Math.sin(e * Math.PI * .8)).toFixed(3)})`; c.fillRect(-9, -9, 380, H + 20); c.fillStyle = `rgba(12,20,58,${(.5 * e * e).toFixed(3)})`; c.fillRect(-9, -9, 380, H + 20); }
    // words stay upright however the road turns
    const seen = (x, y) => { const q = Logic.pose(g, x, y); if (!off) return [q.x, sy(q.y)]; const dx = q.x - P.x, dy = P.y - q.y, s = Math.sin(cam), k = Math.cos(cam); return [g.x + dx * k + dy * s, base + dy * k - dx * s]; };
    if (g.wait) { const q = seen(54, g.wait.y); if (q[1] > 90 && q[0] > 0 && q[0] < 250) bubble(Logic.PEOPLE[g.wait.who].say, q[0], q[1] - 32); }
    for (const p of pops) { const k = p.t / 1.3, q = seen(p.x, p.y); c.globalAlpha = Math.min(1, (1 - k) * 3); c.font = `700 ${p.big ? 24 : 17}px ${F}`; const half = c.measureText(p.text).width / 2 + 6; text(p.text, Math.max(half, Math.min(W - half, q[0])), q[1] - 20 - k * 34, p.big ? 24 : 17, p.col, 'center', 5); } c.globalAlpha = 1;
  }
  function bar(x, y, w, k, col) { c.fillStyle = 'rgba(248,233,200,.22)'; c.fillRect(x, y, w, 7); c.fillStyle = col; c.fillRect(x, y, w * Math.max(0, Math.min(1, k)), 7); }
  function hud() {
    c.fillStyle = C.ink; c.fillRect(0, 0, W, 54); c.fillStyle = C.yellow; c.fillRect(0, 54, W, 3);
    const done = g.money >= g.joma; text('৳' + bn(g.money), 12, 20, 24, done ? C.yellow : C.cream); c.font = `700 24px ${F}`; const w = c.measureText('৳' + bn(g.money)).width;
    text(done ? 'জমা শেষ' : 'জমা ৳' + bn(g.joma), 20 + w, 22, 14, C.cream); bar(12, 39, 132, g.money / g.joma, done ? C.yellow : C.pink);
    const k = Math.min(1, g.t / Logic.DAY), a = Math.PI * (1 - k); c.strokeStyle = 'rgba(248,233,200,.4)'; c.lineWidth = 2; c.beginPath(); c.arc(196, 44, 30, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(160, 45); c.lineTo(232, 45); c.stroke(); dot(c, 196 + Math.cos(a) * 30, 44 - Math.sin(a) * 30, 7, k > .8 ? C.orange : C.yellow);
    for (let i = 0; i < 3; i++) Art.wheel(c, 252 + i * 23, 27, 8.5, i < g.wheels);
    if (g.ride) { const q = g.ride, m = Math.max(0, Logic.left(g) / 10); c.fillStyle = 'rgba(20,49,58,.94)'; c.fillRect(0, 57, W, 44);
      text(City.P[q.to][0], 12, 79, 18, '#FFF'); text(m > 5 ? km(Logic.leftKm(g)) : 'থামো!', 208, 79, 16, C.yellow, 'right');
      text('সময়', 222, 71, 13, C.cream); bar(268, 68, 80, q.time, q.time < .3 ? C.pink : C.yellow); text('আরাম', 222, 89, 13, C.cream); bar(268, 86, 80, q.comfort / 100, q.comfort < 30 ? C.pink : '#3FC19B'); }
    const top = g.ride ? 101 : 57, toJ = g.J - g.y;
    if (toJ < 640) { // the gantry: each board sits over the lanes that lead there
      const n = g.exits.length, w = 256 / n, now = Logic.band(g, g.x); c.fillStyle = C.ink; c.fillRect(48, top, 264, 60);
      g.exits.forEach((e, i) => { const x = 52 + i * w, good = g.ride && g.ride.next === e.to, name = City.P[e.to][0]; rr(c, x + 1.5, top + 3, w - 3, 54, 4, good ? C.green : '#2C5661', i === now ? C.yellow : null, 3); CityMap.turnArrow(c, x + w / 2, top + 21, e.a, 1, '#FFF');
        let f = 14; c.font = `700 ${f}px ${F}`; const tw = c.measureText(name).width; if (tw > w - 10) f *= (w - 10) / tw; text(name, x + w / 2, top + 46, f, '#FFF', 'center'); });
    } else if (sign && sign.t < 3) { c.font = `700 16px ${F}`; const tw = c.measureText(g.road).width + 26; c.globalAlpha = Math.min(1, (3 - sign.t) * 2); rr(c, 180 - tw / 2, top + 8, tw, 32, 4, C.green, C.cream, 2); text(g.road, 180, top + 25, 16, '#FFF', 'center'); c.globalAlpha = 1; }
    if (S.hand === 'stick') CityMap.mini(c, 318, H - 254, 34, g); else if (S.hand === 'buttons') CityMap.mini(c, 46, H - 166, 36, g); else CityMap.mini(c, 60, H - 70, 50, g);
    // first-day coaching: one line at a time, only until it has been done
    let s = ''; if (S.day <= 1) { const goal = g.ride || g.wait, d = goal ? goal.y - g.y : 999, near = d < 190 && d > -48;
      if (near && !(g.ride ? learned.drop : learned.pick)) s = g.x > 114 ? 'বাঁ দিকের হলুদ ঘরে যাও' : g.v < 20 && Math.abs(d) < 54 ? 'দাঁড়াও, উঠতে-নামতে দাও' : d < 150 ? 'এবার ট্যাপ দাও, থামবে' : 'সামনে হলুদ ঘরে থামতে হবে';
      else if (g.ride && g.ride.next && toJ < 600 && !learned.board) s = 'মোড় আসছে: সবুজ বোর্ডে চাপ দাও';
      else if (!learned.steer && !kd()) s = S.hand === 'stick' ? 'কন্ট্রোলার ডানে-বাঁয়ে ঠেলো' : S.hand === 'buttons' ? 'পাশে যেতে নিচের ◀ ▶ চাপো' : 'আঙুল টেনে ডানে-বাঁয়ে যাও'; else if (!learned.bell && g.t > 14) s = 'সামনে গাড়ি? বেল বাজাও'; }
    if (!running && g.v < 5 && !g.board) s = 'একটা ট্যাপ দাও, চলবে';
    if (s) { c.font = `700 18px ${F}`; const tw = c.measureText(s).width + 28, y = top + (toJ < 640 ? 84 : 66); rr(c, 180 - tw / 2, y - 19, tw, 38, 6, C.cream, C.ink, 2); text(s, 180, y + 1, 18, C.ink, 'center'); }
    if (shown !== running) { shown = running; $('goText').textContent = running ? 'থামো' : 'চলো'; $('goDisc').setAttribute('fill', running ? C.red : C.green); }
    const ready = 100 * (1 - g.bell / g.bellWait); $('ringArc').setAttribute('stroke-dasharray', ready.toFixed(0) + ' 100'); $('bellBtn').classList.toggle('wait', g.bell > 0);
  }
  const kd = () => keys.ArrowLeft || keys.ArrowRight;

  let last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame); readPad(); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; time += dt;
    if (mode === 'play') { acc += dt; while (acc >= 1 / 60 && mode === 'play') { acc -= 1 / 60; update(1 / 60); } for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < 1.3); if (sign) sign.t += dt; }
    draw();
  }
  function draw() {
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    if (mode === 'map') { c.save(); c.beginPath(); c.rect(0, 0, W, mapH() + 6); c.clip(); CityMap.city(c, W, mapH(), view, { g: inDay ? g : null, seen: S.seen, sel }); c.restore(); return; }
    if (!g || mode === 'menu' || (mode === 'garage')) Art.plate(c, H, calm ? 0 : time); else { world(); hud(); }
  }
  layout(); show('menu'); requestAnimationFrame(frame);
  window.Game = { stick, pad, get running() { return running; }, get cam() { return cam; }, get state() { return g; }, get mode() { return mode; }, inp, start, draw, update, get finger() { return finger; } };
})();
