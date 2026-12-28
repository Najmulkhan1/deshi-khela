/* Dhaka as a small road network. Places sit at their real latitude and longitude; roads are drawn as single lines. */
(function (root) {
  'use strict';
  // id: [name, lat, lon, label side, landmark]
  const P = {
    uttara: ['উত্তরা', 23.8740, 90.4003, 'r'], airport: ['বিমানবন্দর', 23.8516, 90.4080, 'r', 'plane'],
    mirpur10: ['মিরপুর ১০', 23.8069, 90.3687, 'r', 'metro'], mirpur1: ['মিরপুর ১', 23.7956, 90.3537, 'l', 'zoo'],
    gabtoli: ['গাবতলী', 23.7837, 90.3442, 'r', 'busstand'], shyamoli: ['শ্যামলী', 23.7747, 90.3655, 'l'],
    agargaon: ['আগারগাঁও', 23.7785, 90.3797, 'r'], asadgate: ['আসাদ গেট', 23.7600, 90.3727, 'l', 'sangsad'],
    mohammadpur: ['মোহাম্মদপুর', 23.7580, 90.3617, 't'], bijoy: ['বিজয় সরণি', 23.7648, 90.3853, 'r'],
    farmgate: ['ফার্মগেট', 23.7581, 90.3897, 'r'], mohakhali: ['মহাখালী', 23.7780, 90.3980, 'l'],
    banani: ['বনানী', 23.7937, 90.4043, 'l'], gulshan2: ['গুলশান ২', 23.7947, 90.4143, 'r', 'tower'], gulshan1: ['গুলশান ১', 23.7806, 90.4163, 'r', 'tower'],
    bashgate: ['বসুন্ধরা গেট', 23.8130, 90.4214, 'l', 'mall'], bashundhara: ['বসুন্ধরা আ/এ', 23.8128, 90.4297, 'r'],
    evercare: ['এভারকেয়ার', 23.8101, 90.4338, 'b', 'hospital'], iccb: ['আইসিসিবি', 23.8272, 90.4270, 'r', 'hall'],
    hatirjheel: ['হাতিরঝিল', 23.7655, 90.4110, 'l', 'bridge'], rampura: ['রামপুরা', 23.7613, 90.4205, 'r'],
    moghbazar: ['মগবাজার', 23.7488, 90.4035, 't'], malibagh: ['মালিবাগ', 23.7500, 90.4130, 'r'],
    karwan: ['কারওয়ান বাজার', 23.7505, 90.3933, 'r', 'veg'], banglamotor: ['বাংলামোটর', 23.7460, 90.3947, 'r'],
    dhan32: ['ধানমন্ডি ৩২', 23.7515, 90.3785, 'l', 'lake'], sciencelab: ['সায়েন্স ল্যাব', 23.7388, 90.3834, 'l'],
    shahbag: ['শাহবাগ', 23.7381, 90.3958, 'l', 'flower'], nilkhet: ['নীলক্ষেত', 23.7325, 90.3866, 'l', 'books'],
    tsc: ['টিএসসি', 23.7327, 90.3957, 'r', 'raju'], minar: ['শহীদ মিনার', 23.7272, 90.3967, 'r', 'minar'],
    azimpur: ['আজিমপুর', 23.7272, 90.3850, 'l'], kakrail: ['কাকরাইল', 23.7377, 90.4090, 'r'],
    paltan: ['পল্টন', 23.7300, 90.4115, 'l', 'mosque'], motijheel: ['মতিঝিল', 23.7265, 90.4215, 'r', 'shapla'],
    kamalapur: ['কমলাপুর', 23.7320, 90.4262, 'r', 'train'], gulistan: ['গুলিস্তান', 23.7237, 90.4130, 'b'],
    jatrabari: ['যাত্রাবাড়ী', 23.7104, 90.4345, 'l'], lalbagh: ['লালবাগ', 23.7190, 90.3882, 'l', 'fort'],
    chawk: ['চকবাজার', 23.7165, 90.3955, 'b', 'kebab'], sadarghat: ['সদরঘাট', 23.7085, 90.4070, 'b', 'launch'],
  };
  // from, to, road, look of the street, metro overhead
  const R = [
    ['uttara', 'airport', 'ঢাকা-ময়মনসিংহ সড়ক', 'posh'], ['airport', 'banani', 'নতুন বিমানবন্দর সড়ক', 'green'], ['banani', 'mohakhali', 'নতুন বিমানবন্দর সড়ক', 'posh'],
    ['banani', 'gulshan2', 'কামাল আতাতুর্ক এভিনিউ', 'posh'], ['gulshan2', 'gulshan1', 'গুলশান এভিনিউ', 'posh'], ['gulshan1', 'mohakhali', 'বীর উত্তম এ কে খন্দকার সড়ক', 'posh'],
    ['airport', 'bashgate', 'নতুন বিমানবন্দর সড়ক', 'posh'], ['bashgate', 'gulshan2', 'প্রগতি সরণি', 'shop'], ['airport', 'iccb', 'পূর্বাচল লিংক রোড', 'green'],
    ['bashgate', 'bashundhara', 'আলহাজ্ব আবদুস সোবহান সড়ক', 'shop'], ['bashundhara', 'iccb', 'সায়েম সোবহান আনভীর রোড', 'posh'], ['bashundhara', 'evercare', 'সায়েম সোবহান আনভীর রোড', 'posh'], ['evercare', 'iccb', 'আহমেদ আকবর সোবহান এভিনিউ', 'posh'],
    ['mohakhali', 'bijoy', 'পুরাতন বিমানবন্দর সড়ক', 'green'], ['mohakhali', 'moghbazar', 'শহীদ তাজউদ্দীন আহমদ সরণি', 'shop'],
    ['mirpur10', 'agargaon', 'বেগম রোকেয়া সরণি', 'shop', 1], ['agargaon', 'bijoy', 'বেগম রোকেয়া সরণি', 'green', 1], ['bijoy', 'farmgate', 'বিমানবন্দর সড়ক', 'shop', 1],
    ['mirpur10', 'mirpur1', 'মিরপুর ১০ রোড', 'shop'], ['mirpur1', 'shyamoli', 'দারুস সালাম রোড', 'shop'], ['mirpur1', 'gabtoli', 'মাজার রোড', 'shop'], ['gabtoli', 'shyamoli', 'মিরপুর রোড', 'shop'],
    ['shyamoli', 'agargaon', 'সৈয়দ মাহবুব মোর্শেদ সরণি', 'green'], ['shyamoli', 'asadgate', 'মিরপুর রোড', 'shop'], ['mohammadpur', 'asadgate', 'আসাদ এভিনিউ', 'shop'],
    ['asadgate', 'farmgate', 'মানিক মিয়া এভিনিউ', 'green'], ['asadgate', 'dhan32', 'মিরপুর রোড', 'shop'], ['dhan32', 'karwan', 'পান্থপথ', 'shop'], ['dhan32', 'sciencelab', 'মিরপুর রোড', 'lake'],
    ['farmgate', 'karwan', 'কাজী নজরুল ইসলাম এভিনিউ', 'shop', 1], ['karwan', 'banglamotor', 'কাজী নজরুল ইসলাম এভিনিউ', 'shop', 1], ['banglamotor', 'shahbag', 'কাজী নজরুল ইসলাম এভিনিউ', 'shop', 1],
    ['banglamotor', 'moghbazar', 'নিউ ইস্কাটন রোড', 'shop'], ['moghbazar', 'malibagh', 'আউটার সার্কুলার রোড', 'shop'], ['malibagh', 'rampura', 'ডিআইটি রোড', 'shop'], ['rampura', 'gulshan1', 'প্রগতি সরণি', 'shop'],
    ['hatirjheel', 'moghbazar', 'হাতিরঝিল লিংক রোড', 'lake'], ['hatirjheel', 'rampura', 'হাতিরঝিল লিংক রোড', 'lake'], ['hatirjheel', 'gulshan1', 'হাতিরঝিল লিংক রোড', 'lake'],
    ['malibagh', 'kakrail', 'কাকরাইল রোড', 'shop'], ['malibagh', 'kamalapur', 'আউটার সার্কুলার রোড', 'shop'], ['kakrail', 'paltan', 'সৈয়দ নজরুল ইসলাম সরণি', 'shop'],
    ['shahbag', 'sciencelab', 'নিউ এলিফ্যান্ট রোড', 'shop'], ['shahbag', 'paltan', 'মাওলানা ভাসানী সড়ক', 'green'], ['shahbag', 'tsc', 'কাজী নজরুল ইসলাম এভিনিউ', 'green', 1],
    ['sciencelab', 'nilkhet', 'মিরপুর রোড', 'shop'], ['nilkhet', 'tsc', 'নীলক্ষেত রোড', 'green'], ['nilkhet', 'azimpur', 'মিরপুর রোড', 'shop'], ['tsc', 'minar', 'শহীদ মিনার রোড', 'green'],
    ['minar', 'azimpur', 'জহির রায়হান সরণি', 'green'], ['minar', 'gulistan', 'পুরাতন সেক্রেটারিয়েট রোড', 'shop'], ['minar', 'chawk', 'নাজিমুদ্দিন রোড', 'old'],
    ['paltan', 'gulistan', 'শহীদ আবরার ফাহাদ এভিনিউ', 'shop'], ['paltan', 'motijheel', 'মতিঝিল রোড', 'posh', 1], ['motijheel', 'kamalapur', 'আউটার সার্কুলার রোড', 'shop'],
    ['motijheel', 'gulistan', 'দিলকুশা রোড', 'posh'], ['motijheel', 'jatrabari', 'অতীশ দীপঙ্কর সড়ক', 'old'], ['gulistan', 'sadarghat', 'নবাবপুর রোড', 'old'],
    ['sadarghat', 'chawk', 'মিটফোর্ড রোড', 'old'], ['chawk', 'lalbagh', 'শায়েস্তা খান রোড', 'old'], ['lalbagh', 'azimpur', 'আজিমপুর-লালবাগ রোড', 'old'], ['sadarghat', 'jatrabari', 'ধোলাইখাল রোড', 'old'],
  ];
  // network: each road becomes two directed links
  const link = {}, adj = {};
  for (const id in P) adj[id] = [];
  R.forEach(([a, b, name, look, metro], i) => {
    const km = Math.hypot((P[a][1] - P[b][1]) * 111, (P[a][2] - P[b][2]) * 101.6), px = Math.max(760, Math.min(1500, km * 420));
    for (const [f, t] of [[a, b], [b, a]]) { adj[f].push(t); link[f + '>' + t] = { name, look, metro: !!metro, km, px, i, dir: Math.atan2((P[t][2] - P[f][2]) * 101.6, (P[t][1] - P[f][1]) * 111) }; }
  });
  const road = (f, t) => link[f + '>' + t];
  // ways out of a junction when arriving from `f`, sorted from left to right; no U-turn unless it is a dead end
  function exits(f, t) {
    let list = adj[t].filter(n => n !== f); if (!list.length) list = [f];
    return list.map(n => { let r = road(t, n).dir - road(f, t).dir; r = Math.atan2(Math.sin(r), Math.cos(r)); return { to: n, rel: r }; }).sort((a, b) => a.rel - b.rel).map((e, i, all) => {
      // `a` is the angle the road is drawn at: the real one, eased apart so neighbouring roads never sit on top of each other
      const m = 1.98, gap = Math.min(1.15, 2 * m / Math.max(1, all.length - 1)); e.a = e.rel;
      if (all.length === 1 && Math.abs(e.rel) > 2.7) { e.a = Math.PI; return e; }
      e.a = Math.max(-m + i * gap, Math.min(m - (all.length - 1 - i) * gap, e.a)); if (i) e.a = Math.min(m - (all.length - 1 - i) * gap, Math.max(e.a, all[i - 1].a + gap)); return e;
    });
  }
  // shortest legal way from junction `t` (arriving from `f`) to `goal`: the junctions after t
  function route(f, t, goal) {
    const best = { [f + '>' + t]: 0 }, prev = {}, open = [[0, f, t]], shut = {};
    while (open.length) {
      open.sort((a, b) => b[0] - a[0]); const [d, a, b] = open.pop(), key = a + '>' + b; if (shut[key]) continue; shut[key] = 1;
      if (b === goal && d) { const path = []; let k = key; while (k !== f + '>' + t || !path.length) { path.unshift(k.split('>')[1]); k = prev[k]; if (k === undefined || k === f + '>' + t) break; } return { path, px: d, km: path.reduce((s, n, i) => s + road(i ? path[i - 1] : t, n).km, 0) }; }
      for (const e of exits(a, b)) { const k = b + '>' + e.to, nd = d + road(b, e.to).px; if (best[k] === undefined || nd < best[k]) { best[k] = nd; prev[k] = key; open.push([nd, b, e.to]); } }
    }
    return null;
  }
  root.City = { P, R, adj, road, exits, route };
  if (typeof module !== 'undefined') module.exports = root.City;
})(typeof window !== 'undefined' ? window : globalThis);
