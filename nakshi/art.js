/* Cloth, thread, needle and the quilting ripples. Everything is drawn in code. */
const Art = (() => {
  const THREAD = { r: '#B3202E', b: '#23407F', k: '#26242B', g: '#1F6B4A', y: '#C98A12' };
  const LIGHT = { r: '#DE6A6F', b: '#6D88C2', k: '#6B6874', g: '#62A585', y: '#EBC05F' };
  const CLOTH = '#ECEBE4';
  const line = (c, a, b) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };

  let weave = null;
  function cloth(c, w, h) {
    if (!weave) {
      weave = document.createElement('canvas'); weave.width = weave.height = 96;
      const q = weave.getContext('2d'); q.fillStyle = CLOTH; q.fillRect(0, 0, 96, 96);
      for (let i = 0; i < 96; i += 2) {
        q.fillStyle = `rgba(90,84,70,${0.03 + Math.random() * 0.05})`; q.fillRect(i, 0, 1, 96);
        q.fillStyle = `rgba(90,84,70,${0.03 + Math.random() * 0.05})`; q.fillRect(0, i, 96, 1);
      }
    }
    c.fillStyle = c.createPattern(weave, 'repeat'); c.fillRect(0, 0, w, h);
  }
  /* One raised stitch: shadow, body, then the twist of the thread. */
  function stitch(c, a, b, color, w) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(40,30,20,.28)'; c.lineWidth = w; line(c, [a[0] + w * 0.15, a[1] + w * 0.4], [b[0] + w * 0.15, b[1] + w * 0.4]);
    c.strokeStyle = THREAD[color]; line(c, a, b);
    c.strokeStyle = LIGHT[color]; c.lineWidth = Math.max(0.6, w * 0.17); c.lineCap = 'butt';
    c.beginPath();
    for (let d = w * 0.5; d < L - w * 0.2; d += w * 0.62) {
      const x = a[0] + u[0] * d, y = a[1] + u[1] * d, k = w * 0.3;
      c.moveTo(x - u[0] * k - u[1] * k, y - u[1] * k + u[0] * k); c.lineTo(x + u[0] * k + u[1] * k, y + u[1] * k - u[0] * k);
    }
    c.stroke();
  }
  function under(c, a, b, color, w) {
    c.save(); c.globalAlpha *= 0.2; c.strokeStyle = THREAD[color]; c.lineWidth = w; c.lineCap = 'round'; line(c, a, b); c.restore();
  }
  function trace(c, a, b, color, on, w) {
    c.save(); c.globalAlpha *= on ? 0.8 : 0.3; c.strokeStyle = THREAD[color]; c.lineWidth = w; c.lineCap = 'butt'; c.setLineDash([w * 2.6, w * 2.2]); line(c, a, b); c.restore();
  }
  function needle(c, x, y, ang, len) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = 'rgba(40,30,20,.25)'; c.beginPath(); c.ellipse(len / 2 + 2, 5, len / 2, 2.4, 0, 0, 7); c.fill();
    c.fillStyle = '#8D939C'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -3.4, len, -3); c.arc(len, 0, 3, -1.57, 1.57); c.quadraticCurveTo(len * 0.5, 3.4, 0, 0); c.fill();
    c.fillStyle = '#E9EDF1'; c.beginPath(); c.moveTo(4, -0.4); c.quadraticCurveTo(len * 0.5, -2.4, len, -2); c.lineTo(len, -0.6); c.closePath(); c.fill();
    c.strokeStyle = '#3C4048'; c.lineWidth = 1.6; c.lineCap = 'round'; line(c, [len - 8, 0], [len - 1, 0]);
    c.restore();
  }
  /* Kantha quilting: rings of running stitch that echo the motif. Each dash is { a, b, d }, d = distance from it. */
  function ripples(edges, box, cell, gap) {
    const [x0, y0, x1, y1] = box, nx = Math.ceil((x1 - x0) / cell), ny = Math.ceil((y1 - y0) / cell), out = [];
    const far = (x, y) => {
      let m = 1e9;
      for (const [a, b] of edges) {
        const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
        m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
      }
      return m;
    };
    const F = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) F.push(far(x0 + i * cell, y0 + j * cell));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = [F[j * (nx + 1) + i], F[j * (nx + 1) + i + 1], F[(j + 1) * (nx + 1) + i + 1], F[(j + 1) * (nx + 1) + i]];
      const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      for (let d = gap * Math.max(1, Math.ceil(Math.min(...v) / gap)); d < Math.max(...v); d += gap) {
        const hit = [];
        for (let k = 0; k < 4; k++) { const p = v[k], q = v[(k + 1) % 4]; if ((p < d) !== (q < d)) { const t = (d - p) / (q - p), A = P[k], B = P[(k + 1) % 4]; hit.push([x0 + (A[0] + (B[0] - A[0]) * t) * cell, y0 + (A[1] + (B[1] - A[1]) * t) * cell]); } }
        if (hit.length === 2) {
          const [a, b] = hit, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (l > cell * 0.45) { const k = 0.32; out.push({ a: [mx + (a[0] - mx) * 2 * k, my + (a[1] - my) * 2 * k], b: [mx + (b[0] - mx) * 2 * k, my + (b[1] - my) * 2 * k], d }); }
        }
      }
    }
    return out;
  }
  function drawRipples(c, list, reach, w) {
    c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = 'rgba(70,64,56,.42)'; c.beginPath();
    for (const q of list) if (q.d < reach) { c.moveTo(q.a[0], q.a[1]); c.lineTo(q.b[0], q.b[1]); }
    c.stroke();
  }
  /* A small square of the quilt for the menu. */
  function patch(cv, level, size, state) {
    const r = Math.min(3, window.devicePixelRatio || 1); cv.width = cv.height = Math.round(size * r);
    const c = cv.getContext('2d'); c.scale(r, r);
    const s = size * 0.84 / 8, o = size * 0.08, at = (h) => [o + +h[0] * s, o + +h[1] * s], all = [];
    for (const [col, runs] of Object.entries(level.art)) for (const run of runs) { const p = run.split(' ').map(at); for (let i = 1; i < p.length; i++) all.push([p[i - 1], p[i], col]); }
    if (state === 'done') drawRipples(c, ripples(all, [0, 0, size, size], 5, 6.5), 1e9, 0.9);
    for (const [a, b, col] of all) if (state === 'done') stitch(c, a, b, col, 3.4); else trace(c, a, b, col, state === 'open', 1.5);
  }
  const star = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M12 4v16M6.500 6.500l11 11M17.500 6.500l-11 11" stroke="${on ? THREAD.r : 'rgba(60,50,40,.24)'}" stroke-width="${on ? 3 : 2}" stroke-linecap="round"/></svg>`;
  return { THREAD, LIGHT, cloth, stitch, under, trace, needle, ripples, drawRipples, patch, star };
})();
