/* নকশি কাঁথা: rules only, no drawing.
   A thread's path is a list of holes. Its stitches alternate: the 1st, 3rd, 5th... lie on the front and must
   cover a drawn line; the ones between run under the cloth to any other hole and only cost thread. */
(function (root) {
  // Lines are written as runs of "xy" holes on a 9 by 9 grid.
  const LEVELS = [
    { name: 'পাতা', art: { g: ['40 62 64 46 24 22 40', '46 48'] } },
    { name: 'মাছ', art: { b: ['04 22 42 64 46 26 04', '64 82 86 64'], r: ['22 34 26', '42 54 46'] } },
    { name: 'নৌকা', art: { k: ['05 17 67 85 65 25 05'], r: ['40 45', '40 74 44'], b: ['08 28', '38 58', '68 88'] } },
    { name: 'তারা', art: { r: ['40 53 84 55 48 35 04 33 40'], b: ['42 64 46 24 42', '11 22', '71 62', '77 66', '17 26'] } },
    { name: 'পদ্ম', art: { r: ['41 53 46 33 41', '33 22 13 46', '53 62 73 46'], y: ['13 04 26 46', '73 84 66 46'], g: ['46 48', '17 28 48 68 77'] } },
    { name: 'কলকা', art: { r: ['81 60 40 22 14 26 47 66 74 63 62 81'], y: ['41 33 35 46 55 53 41'], b: ['31 20', '22 11', '14 04', '26 17', '47 48', '66 77'] } },
    { name: 'পাখি', art: { b: ['13 22 32 43 64 82 84 66 36 14 13'], r: ['34 44 65 46 34', '44 46'], y: ['13 03 14', '36 38 28', '56 58 48'] } },
    { name: 'চাকা', art: { r: ['20 60 82 86 68 28 06 02 20'], b: ['20 42 60', '82 64 86', '68 46 28', '06 24 02'], y: ['42 64 46 24 42', '43 45', '34 54'] } },
    { name: 'রথ', art: { r: ['40 62 22 40', '22 26 66 62'], b: ['36 34 43 54 56'], y: ['26 37 28 17 26', '66 77 68 57 66'], g: ['11 22 33 42 53 62 71'] } },
    { name: 'হাতি', art: { k: ['31 71 82 87 67 65 45 47 27 24 15 17 07 04 12 31'], r: ['41 44 64 61', '42 53 62'], y: ['41 40 60 61'], b: ['22 33 24', '82 84'] } },
    { name: 'ময়ূর', art: { b: ['47 35 43 55 47', '43 41'], g: ['47 07', '35 05', '35 02', '43 20', '43 60', '55 82', '55 85', '47 87'], r: ['07 05 02 20 40 60 82 85 87'], y: ['47 48', '38 48 58', '31 41 51'] } },
    { name: 'জীবনবৃক্ষ', art: { k: ['48 46 44 42', '24 46 64', '22 44 62', '28 48 68'], g: ['24 13 04 15 24', '64 73 84 75 64', '42 31 40 51 42'], r: ['22 11 20 22', '62 60 71 62'], y: ['06 17 26', '66 77 86'] } },
  ];
  const xy = (h) => [+h[0], +h[1]];
  const dist = (a, b) => { const [p, q] = xy(a), [r, s] = xy(b); return Math.round(Math.hypot(p - r, q - s) * 10); };
  const same = (e, a, b) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a);

  /* Least thread needed under the cloth to finish `edges`.
     at = null: free start; front = true: the next stitch lies on the front. Returns { cost, next } (next hole). */
  function solve(edges, at = null, front = true) {
    const n = edges.length;
    if (!n) return { cost: 0, next: null };
    const S = n * 2, full = (1 << n) - 1, f = new Int32Array((full + 1) * S);
    const hole = (s) => edges[s >> 1][s & 1], D = new Int32Array(S * S);
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) D[a * S + b] = hole(a) === hole(b) ? 1e8 : dist(hole(a), hole(b));
    for (let m = full - 1; m > 0; m--) for (let s = 0; s < S; s++) {
      if (!(m >> (s >> 1) & 1)) continue;
      let best = 1e9;
      for (let t = 0; t < S; t++) if (!(m >> (t >> 1) & 1)) { const c = D[s * S + t] + f[(m | 1 << (t >> 1)) * S + (t ^ 1)]; if (c < best) best = c; }
      f[m * S + s] = best;
    }
    let cost = 1e9, next = null;
    for (let t = 0; t < S; t++) {
      const from = hole(t), rest = f[(1 << (t >> 1)) * S + (t ^ 1)];
      let c = rest, go = at === null ? from : hole(t ^ 1);
      if (at !== null && front && from !== at) continue;
      if (at !== null && !front) { if (from === at) continue; c += dist(at, from); go = from; }
      if (c < cost) { cost = c; next = go; }
    }
    return { cost, next };
  }

  function create(i) {
    const threads = Object.entries(LEVELS[i].art).map(([color, runs]) => {
      const edges = runs.flatMap((r) => { const p = r.split(' '); return p.slice(1).map((h, k) => [p[k], h]); });
      const par = solve(edges).cost, top = edges.reduce((n, e) => n + dist(...e), 0);
      return { color, edges, par, total: top + Math.ceil(par * 1.4), path: [] };
    });
    return { i, name: LEVELS[i].name, threads, on: 0, hinted: false };
  }
  const front = (t) => t.path.length % 2 === 1;
  const sewn = (t, e) => { for (let k = 1; k < t.path.length; k += 2) if (same(e, t.path[k - 1], t.path[k])) return true; return false; };
  const left = (t) => t.edges.filter((e) => !sewn(t, e));
  const used = (t) => t.path.reduce((n, h, k) => (k ? n + dist(t.path[k - 1], h) : 0), 0);
  const under = (t) => t.path.reduce((n, h, k) => (k && k % 2 === 0 ? n + dist(t.path[k - 1], h) : n), 0);
  const end = (t) => (t.path.length ? t.path[t.path.length - 1] : null);
  const cur = (g) => g.threads[g.on];

  /* Holes the needle may go to next (thread length aside). */
  function targets(t) {
    const at = end(t), rest = left(t);
    if (at !== null && front(t)) return rest.filter((e) => e.includes(at)).map((e) => (e[0] === at ? e[1] : e[0]));
    return [...new Set(rest.flat())].filter((h) => h !== at);
  }
  /* '' when sewn, else why not: 'no' (not a legal stitch) or 'short' (not enough thread). */
  function sew(g, h) {
    const t = cur(g);
    if (!targets(t).includes(h)) return 'no';
    if (t.path.length && used(t) + dist(end(t), h) > t.total) return 'short';
    t.path.push(h);
    return '';
  }
  function undo(g) { return cur(g).path.pop() !== undefined; }
  const threadDone = (t) => left(t).length === 0;
  const done = (g) => g.threads.every(threadDone);
  const back = (g) => g.threads.reduce((n, t) => n + under(t), 0);
  const par = (g) => g.threads.reduce((n, t) => n + t.par, 0);
  /* The best next hole from here, or null when the thread left cannot finish and stitches must come out. */
  function hint(g) {
    const t = cur(g), s = solve(left(t), end(t), front(t));
    if (s.next === null) return null;
    const need = left(t).reduce((n, e) => n + dist(...e), 0) + s.cost;
    return used(t) + need > t.total ? null : s.next;
  }
  function stars(g) {
    const b = back(g), p = par(g);
    return b <= p && !g.hinted ? 3 : b <= p * 1.15 ? 2 : 1;
  }
  const api = { LEVELS, xy, dist, solve, create, front, sewn, left, used, under, end, cur, targets, sew, undo, threadDone, done, back, par, hint, stars };
  if (typeof module !== 'undefined') module.exports = api; else root.L = api;
})(this);
