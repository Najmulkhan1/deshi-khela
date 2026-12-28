/* Everything is drawn in code, in world units (400 wide). A village court at night under pressure lamps. */
const Art = (() => {
  const C = { night: '#141A33', dusk: '#222B52', clay: '#C98A4B', clay2: '#B97A3E', chalk: '#FFF3DA', ink: '#1B2A78', pink: '#F2A9B8', lamp: '#FFE2A0', stop: '#E23B2E', ok: '#7ED08A' };
  const OURS = { shirt: '#FFF3DA', cloth: '#2C6FBF' }, SKIN = ['#7A4A2B', '#8D5A36', '#6A3E24', '#9A6640'];
  const THEIR = { kona: '#8E2C4C', chita: '#D9581E', palo: '#3E2A5C', bera: '#1F7A5C' };
  const hash = (n) => { n = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32; };
  const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const oval = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };

  const SHIRTS = ['#D9581E', '#2C6FBF', '#E8D9B0', '#8E2C4C', '#1F7A5C', '#C9A13B', '#6C7BA8'];
  function fan(c, i, x, y) { dot(c, x, y + 5, 7.5, SHIRTS[Math.floor(hash(i + 40) * 7)]); dot(c, x, y, 5.2, SKIN[i % 4]); c.fillStyle = '#17121A'; c.beginPath(); c.arc(x, y - 1, 5.2, 3, 6.4); c.fill(); }

  /* The ground never changes, so it is painted once per screen size. */
  function ground(H, mid, px) {
    const k = document.createElement('canvas'); k.width = 400 * px; k.height = H * px; const c = k.getContext('2d'); c.scale(px, px);
    c.fillStyle = C.night; c.fillRect(0, 0, 400, H);
    const top = mid - L.DEEP, bot = mid - L.BACK;
    c.fillStyle = '#3A3550'; c.fillRect(0, top - 34, 400, bot - top + 68);
    // back rows of the crowd, fading into the dark; the front rows move and are drawn live
    let n = 500;
    for (let r = Math.floor((top - 90) / 11); r >= 0; r--) for (let x = r % 2 * 7 - 1; x < 406; x += 14.2) fan(c, n++, x + hash(n) * 3, top - 38 - r * 11);
    for (let y = bot + 38; y < H - 62; y += 11) for (let x = (n % 2) * 7 - 1; x < 406; x += 14.2) fan(c, n++, x + hash(n) * 3, y);
    const shade = (y0, y1) => { const q = c.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(20,26,51,.12)'); q.addColorStop(1, 'rgba(20,26,51,.88)'); c.fillStyle = q; c.fillRect(0, Math.min(y0, y1), 400, Math.abs(y1 - y0)); };
    shade(top - 28, 50); shade(bot + 28, H - 50);
    c.fillStyle = C.clay2; c.fillRect(L.X0 - 9, top - 9, L.X1 - L.X0 + 18, bot - top + 18);
    c.fillStyle = C.clay; c.fillRect(L.X0, top, L.X1 - L.X0, bot - top);
    c.save(); c.beginPath(); c.rect(L.X0, top, L.X1 - L.X0, bot - top); c.clip();
    for (let i = 0; i < 150; i++) { const x = hash(i) * 400, y = top + hash(i + 500) * (bot - top); c.fillStyle = hash(i + 900) < 0.5 ? 'rgba(255,226,160,.13)' : 'rgba(80,40,20,.12)'; c.beginPath(); c.ellipse(x, y, 4 + hash(i + 70) * 16, 2 + hash(i + 80) * 5, hash(i) * 3, 0, 7); c.fill(); }
    // pools of lamp light, and shade towards the corners
    for (const [x, y] of [[L.X0, top + 40], [L.X1, top + 40], [L.X0, mid + 20], [L.X1, mid + 20]]) { const q = c.createRadialGradient(x, y, 10, x, y, 210); q.addColorStop(0, 'rgba(255,232,170,.55)'); q.addColorStop(1, 'rgba(255,232,170,0)'); c.fillStyle = q; c.fillRect(0, top, 400, bot - top); }
    c.fillStyle = 'rgba(44,111,191,.17)'; c.fillRect(0, mid, 400, bot - mid); c.restore();
    c.strokeStyle = C.chalk; c.lineWidth = 3; c.globalAlpha = 0.85; c.strokeRect(L.X0, top, L.X1 - L.X0, bot - top); c.globalAlpha = 1;
    return k;
  }
  /* The middle line is what the raider runs for, so it brightens when it matters. */
  function line(c, mid, hot) {
    c.fillStyle = C.chalk; c.fillRect(L.X0, mid - 3 - hot * 2, L.X1 - L.X0, 6 + hot * 4);
  }
  function crowd(c, H, mid, t, noise) {
    const top = mid - L.DEEP, bot = mid - L.BACK;
    const head = (i, x, y) => fan(c, i, x, y - Math.abs(Math.sin(t * (4 + noise * 6) + i * 1.9)) * (0.8 + noise * 4));
    let i = 0;
    for (let x = 6; x < 400; x += 14.2) { head(i++, x, top - 27); head(i++, x + 7, top - 17); }
    for (let y = top; y < bot + 6; y += 15) { head(i++, 7 + hash(i) * 3, y); head(i++, 390 + hash(i) * 3, y + 6); }
    for (let x = 6; x < 400; x += 14.2) { head(i++, x + 7, bot + 17); head(i++, x, bot + 27); }
    for (const [x, y] of [[13, top + 40], [387, top + 40], [13, mid + 20], [387, mid + 20]]) { dot(c, x, y, 15, 'rgba(255,226,160,.3)'); dot(c, x, y, 8, '#6B6F7A'); dot(c, x, y, 5.5 + Math.sin(t * 17 + x) * 0.3, '#FFF6D8'); }
  }

  /* One player from above. pose: 'run', 'crouch', 'fly', 'down'. */
  function player(c, x, y, face, walk, o) {
    const s = o.big ? 1.5 : 1.2, st = Math.sin(walk * 0.14), sk = SKIN[(o.id || 0) % 4];
    c.save(); c.translate(x, y); oval(c, 3, 5, 14 * s, 11 * s, 'rgba(50,20,15,.32)'); c.rotate(face); c.scale(s, s); c.globalAlpha = o.fade === undefined ? 1 : o.fade;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const limb = (w, col, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    if (o.pose === 'fly' || o.pose === 'down') {
      limb(5, sk, -10, -5, -26, -8); limb(5, sk, -10, 5, -26, 7); c.fillStyle = o.cloth; c.fillRect(-15, -8, 13, 16);
      limb(4.5, sk, 5, -8, 20, -7); limb(4.5, sk, 5, 8, 20, 7); oval(c, 0, 0, 9, 10, o.shirt); dot(c, 11, 0, 6, sk); dot(c, 9.5, 0, 5.6, '#17121A');
    } else {
      const low = o.pose === 'crouch';
      limb(5, sk, 0, -5, st * 11, -7); limb(5, sk, 0, 5, -st * 11, 7);
      oval(c, -2, 0, low ? 10 : 8, 10, o.cloth);
      if (low) { limb(4.5, sk, 0, -11, 5, -19, 14, -15); limb(4.5, sk, 0, 11, 5, 19, 14, 15); }
      else if (o.reach) { limb(4.5, sk, 0, -11, 9, -17, 22, -13); limb(4.5, sk, 0, 11, 9, 17, 22, 13); }
      else { limb(4.5, sk, 0, -11, 8 - st * 5, -16); limb(4.5, sk, 0, 11, 8 + st * 5, 16); }
      oval(c, 0, 0, 7, 13, o.shirt); dot(c, 2.5, 0, 6.4, sk); dot(c, 1.2, 0, 6, '#17121A');
    }
    c.restore();
  }
  /* Shows where a crouching defender will jump. k: 0..1 through the crouch. */
  function aim(c, x, y, face, reach, k) {
    c.save(); c.translate(x, y); c.rotate(face); c.beginPath(); c.moveTo(6, -17); c.lineTo(reach, -21); c.arc(reach, 0, 21, -Math.PI / 2, Math.PI / 2); c.lineTo(6, 17); c.closePath();
    c.fillStyle = `rgba(226,59,46,${0.2 + k * 0.12})`; c.fill(); c.clip(); c.fillStyle = `rgba(226,59,46,.5)`; c.fillRect(0, -24, (reach + 24) * k, 48); c.restore();
  }
  return { C, OURS, THEIR, SKIN, dot, oval, hash, ground, line, crowd, player, aim };
})();
