/* Trainingsbuch – Ernährungs-Logik: Ziele, Tagebuch, Suche, Open Food Facts, Gewichtstrend, smarte Anpassung */
(function (root) {
  'use strict';
  const F = root.TBFoods || (typeof require !== 'undefined' ? require('./foods.js') : null);
  const N = {};
  const r1 = x => Math.round(x * 10) / 10;
  const pad = n => String(n).padStart(2, '0');
  N.iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  N.pdate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  N.addDays = (s, n) => { const d = N.pdate(s); d.setDate(d.getDate() + n); return N.iso(d); };
  N.MEALS = [['fr', 'Frühstück'], ['mi', 'Mittagessen'], ['ab', 'Abendessen'], ['sn', 'Snacks']];

  // ---------- Ziele ----------
  N.ACT = { 1.2: 'Kaum Bewegung (Büro, kein Sport)', 1.375: 'Leicht aktiv (1–3× Sport/Woche)', 1.55: 'Aktiv (3–5× Sport/Woche)', 1.725: 'Sehr aktiv (6–7× Sport oder körperliche Arbeit)' };
  N.GOALS = { cut: { n: 'Abnehmen', d: -500, rate: -0.5 }, slowcut: { n: 'Langsam abnehmen', d: -250, rate: -0.25 }, keep: { n: 'Gewicht halten', d: 0, rate: 0 }, bulk: { n: 'Muskelaufbau', d: 250, rate: 0.25 } };
  N.bmr = s => 10 * s.weight + 6.25 * s.height - 5 * s.age + (s.sex === 'w' ? -161 : 5); // Mifflin-St Jeor
  N.calcGoals = s => {
    const g = N.GOALS[s.goal] || N.GOALS.keep;
    const tdee = N.bmr(s) * (+s.activity || 1.55);
    const min = s.sex === 'w' ? 1200 : 1500;
    const kcal = Math.max(min, Math.round((tdee + g.d) / 10) * 10);
    const pPerKg = s.goal === 'cut' || s.goal === 'slowcut' ? 2.0 : s.goal === 'bulk' ? 1.8 : 1.8;
    const p = Math.round(s.weight * pPerKg);
    const f = Math.max(Math.round(s.weight * 0.7), Math.round(kcal * 0.27 / 9));
    const c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
    const water = Math.max(1500, Math.round(s.weight * 35 / 250) * 250);
    return { kcal, p, c, f, water, tdee: Math.round(tdee) };
  };

  // ---------- Tagebuch ----------
  N.scale = (food, g) => { const k = (+g || 0) / 100; return { kcal: Math.round(food.kcal * k), p: r1(food.p * k), c: r1(food.c * k), f: r1(food.f * k) }; };
  N.dayTotals = day => (day && day.e ? day.e : []).reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: r1(a.p + (e.p || 0)), c: r1(a.c + (e.c || 0)), f: r1(a.f + (e.f || 0)) }), { kcal: 0, p: 0, c: 0, f: 0 });
  N.mealTotals = (day, m) => N.dayTotals({ e: (day && day.e ? day.e : []).filter(e => e.m === m) });
  N.defaultMeal = date => { const h = date.getHours(); return h < 11 ? 'fr' : h < 15 ? 'mi' : h < 21 ? 'ab' : 'sn'; };

  // ---------- Suche ----------
  const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]+/g, ' ').trim();
  N.norm = norm;
  N.search = (q, lists, limit) => {
    const nq = norm(q); if (!nq) return [];
    const toks = nq.split(/\s+/);
    const seen = new Set(), out = [];
    lists.forEach((list, li) => (list || []).forEach(f => {
      if (!f || seen.has(f.id)) return;
      const hay = norm(f.n + ' ' + (f.b || '') + ' ' + (f.cat || ''));
      if (!toks.every(t => hay.includes(t))) return;
      const name = norm(f.n);
      let score = li * 10;
      if (name.split(' ')[0] === nq || name === nq) score -= 9;
      else if (name.startsWith(nq)) score -= 6; else if (name.split(' ').some(w => w.startsWith(toks[0]))) score -= 3;
      score += name.length / 40;
      seen.add(f.id); out.push({ f, score });
    }));
    return out.sort((a, b) => a.score - b.score).slice(0, limit || 30).map(x => x.f);
  };
  N.basis = () => F.FOODS;

  // ---------- Open Food Facts ----------
  const OFF_FIELDS = 'code,product_name,product_name_de,generic_name,brands,nutriments,serving_quantity,serving_size,quantity';
  N.fromOFF = p => {
    if (!p) return null;
    const nu = p.nutriments || {};
    const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : null; };
    let kcal = num(nu['energy-kcal_100g']); if (kcal == null && num(nu.energy_100g) != null) kcal = num(nu.energy_100g) / 4.184;
    if (kcal == null && num(nu['energy-kj_100g']) != null) kcal = num(nu['energy-kj_100g']) / 4.184;
    const name = (p.product_name_de || p.product_name || p.generic_name || '').trim();
    if (!name || kcal == null) return null;
    const sg = num(p.serving_quantity);
    const brand = String(p.brands || '').split(',')[0].trim();
    return { id: 'off:' + (p.code || p._id || name), n: name.slice(0, 80), b: brand.slice(0, 40), kcal: Math.round(kcal), p: r1(num(nu.proteins_100g) || 0), c: r1(num(nu.carbohydrates_100g) || 0), f: r1(num(nu.fat_100g) || 0), sg: sg && sg > 0 && sg < 2000 ? sg : null, sl: sg ? 'Portion' + (p.serving_size ? ' (' + String(p.serving_size).slice(0, 20) + ')' : '') : null, u: /ml|l\b/i.test(p.quantity || '') ? 'ml' : 'g', src: 'off', code: p.code || '' };
  };
  N.offProduct = async (code, fetchFn) => {
    fetchFn = fetchFn || root.fetch.bind(root);
    const c = String(code).replace(/\D/g, '');
    if (c.length < 6) throw new Error('Ungültiger Barcode');
    const r = await fetchFn('https://world.openfoodfacts.org/api/v2/product/' + c + '.json?fields=' + OFF_FIELDS);
    if (r.status === 404) return null;
    if (r.status === 429) throw new Error('Zu viele Anfragen – kurz warten.');
    if (!r.ok) throw new Error('Datenbank nicht erreichbar (' + r.status + ')');
    const j = await r.json();
    if (!j || j.status === 0 || !j.product) return null;
    j.product.code = j.product.code || c;
    return N.fromOFF(j.product) || { incomplete: true, code: c, n: (j.product.product_name || '').slice(0, 80) };
  };
  // Suche: erst search-a-licious (neue Such-API), sonst klassische Suche
  let searchLog = [];
  N.offSearch = async (q, fetchFn) => {
    fetchFn = fetchFn || root.fetch.bind(root);
    const now = Date.now(); searchLog = searchLog.filter(t => now - t < 60000);
    if (searchLog.length >= 8) throw new Error('Online-Suche kurz pausiert (Limit der freien Datenbank) – in einer Minute wieder.');
    searchLog.push(now);
    const enc = encodeURIComponent(q.trim());
    const tries = [
      async () => { const r = await fetchFn('https://search.openfoodfacts.org/search?q=' + enc + '&page_size=25&langs=de&fields=' + OFF_FIELDS); if (!r.ok) throw new Error(r.status); const j = await r.json(); return j.hits || []; },
      async () => { const r = await fetchFn('https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + enc + '&search_simple=1&action=process&json=1&page_size=25&lc=de&fields=' + OFF_FIELDS); if (!r.ok) throw new Error(r.status); const j = await r.json(); return j.products || []; }
    ];
    let last;
    for (const t of tries) { try { const list = await t(); return list.map(N.fromOFF).filter(Boolean); } catch (e) { last = e; } }
    throw new Error('Online-Suche nicht erreichbar' + (last && last.message ? ' (' + last.message + ')' : '') + '.');
  };

  // ---------- Gewicht ----------
  N.weights = nut => (nut && nut.weights ? nut.weights.slice() : []).filter(w => w && w.kg > 0).sort((a, b) => (a.date < b.date ? -1 : 1));
  N.trend = (nut, today) => {
    const W = N.weights(nut); if (!W.length) return null;
    // geglätteter Trend (gleitender Durchschnitt der letzten 7 Messungen)
    const sm = W.map((w, i) => ({ date: w.date, kg: w.kg, avg: r1(W.slice(Math.max(0, i - 6), i + 1).reduce((a, x) => a + x.kg, 0) / Math.min(7, i + 1)) }));
    // Steigung über die letzten 21 Tage (lineare Regression) in kg/Woche
    const t0 = N.addDays(today || N.iso(new Date()), -21);
    const R = W.filter(w => w.date >= t0);
    let rate = null;
    if (R.length >= 4) {
      const xs = R.map(w => (N.pdate(w.date) - N.pdate(R[0].date)) / 864e5), ys = R.map(w => w.kg);
      const span = xs[xs.length - 1] - xs[0];
      if (span >= 10) {
        const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
        const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
        rate = den ? r1(num / den * 7 * 10) / 10 : null;
      }
    }
    return { last: W[W.length - 1], first: W[0], smooth: sm, avg: sm[sm.length - 1].avg, rate, count: R.length };
  };

  // ---------- Wochenauswertung & smarte Anpassung ----------
  N.week = (nut, today) => {
    today = today || N.iso(new Date());
    const days = []; for (let i = 6; i >= 0; i--) { const d = N.addDays(today, -i); const day = nut && nut.days ? nut.days[d] : null; days.push({ date: d, t: N.dayTotals(day), n: day && day.e ? day.e.length : 0 }); }
    const logged = days.filter(d => d.n > 0 && d.date !== today);
    const g = (nut && nut.goals) || {};
    const avg = k => logged.length ? Math.round(logged.reduce((a, d) => a + d.t[k], 0) / logged.length) : 0;
    return { days, logged: logged.length, kcal: avg('kcal'), p: avg('p'), pHit: logged.filter(d => g.p && d.t.p >= g.p * 0.9).length, inRange: logged.filter(d => g.kcal && Math.abs(d.t.kcal - g.kcal) <= g.kcal * 0.1).length };
  };
  N.advice = (nut, today) => {
    if (!nut || !nut.setup || !nut.goals) return null;
    const tr = N.trend(nut, today), wk = N.week(nut, today), g = nut.goals, goal = N.GOALS[nut.setup.goal] || N.GOALS.keep;
    if (!tr || tr.rate == null) return { kind: 'info', text: 'Wiege dich 3–4× pro Woche morgens nüchtern. Nach ca. 2 Wochen kann der Coach dein Kalorienziel an deinen echten Verlauf anpassen.' };
    if (wk.logged < 4) return { kind: 'info', text: 'Trag an mindestens 4 Tagen pro Woche dein Essen ein, damit der Coach dein Ziel zuverlässig anpassen kann.' };
    if (wk.kcal > g.kcal * 1.1) return { kind: 'warn', text: 'Du liegst im Schnitt ' + (wk.kcal - g.kcal) + ' kcal über deinem Ziel. Erst das Ziel einhalten, bevor wir es ändern.' };
    const target = goal.rate, rate = tr.rate, kg = tr.avg;
    // Echter Verbrauch aus eigenen Daten: Ø Essen − Gewichtsveränderung (1 kg ≈ 7.700 kcal)
    const est = wk.logged >= 5 ? Math.round((wk.kcal - rate * 7700 / 7) / 10) * 10 : null;
    const minK = nut.setup.sex === 'w' ? 1200 : 1500;
    const step = d => Math.max(-200, Math.min(200, d)); // höchstens ±200 kcal pro Anpassung
    if (est) {
      const ideal = Math.max(minK, est + goal.d), diff = ideal - g.kcal;
      const tooFast = target < 0 && rate < -0.01 * kg;
      if (Math.abs(diff) < 150 && !tooFast) return { kind: 'good', text: 'Dein Verbrauch liegt laut deinen Daten bei ca. ' + est + ' kcal. Dein Gewicht entwickelt sich ' + (Math.abs(rate - target) <= 0.15 ? 'wie geplant' : 'passend') + ' (' + fmtRate(rate) + '). Ziel beibehalten.', est };
      const nk = Math.round((g.kcal + step(tooFast ? Math.max(diff, 150) : diff)) / 10) * 10;
      const under = wk.kcal < g.kcal * 0.85;
      return { kind: 'warn', est, delta: nk - g.kcal, newKcal: nk,
        text: (under ? 'Du isst im Schnitt ' + (g.kcal - wk.kcal) + ' kcal weniger als dein Ziel. Falls du nicht alles einträgst, erst vollständig tracken. ' : '') + 'Laut Essen und Gewichtsverlauf (' + fmtRate(rate) + ') liegt dein echter Verbrauch bei ca. ' + est + ' kcal. Für „' + goal.n + '“ passen eher ' + ideal + ' kcal – Vorschlag: schrittweise auf ' + nk + ' kcal.' };
    }
    let delta = 0, why = '';
    if (target < 0) {
      if (rate > target / 2) { delta = -150; why = 'Du nimmst langsamer ab als geplant (' + fmtRate(rate) + ').'; }
      else if (rate < -0.01 * kg) { delta = 150; why = 'Du nimmst sehr schnell ab (' + fmtRate(rate) + ') – das kostet Muskeln.'; }
    } else if (target > 0) {
      if (rate < 0.1) { delta = 150; why = 'Dein Gewicht steigt kaum (' + fmtRate(rate) + ') – für Muskelaufbau braucht es einen kleinen Überschuss.'; }
      else if (rate > 0.5) { delta = -150; why = 'Du nimmst schneller zu als nötig (' + fmtRate(rate) + ') – das wird eher Fett.'; }
    } else if (Math.abs(rate) > 0.3) { delta = rate > 0 ? -150 : 150; why = 'Dein Gewicht verändert sich (' + fmtRate(rate) + '), obwohl du halten willst.'; }
    if (!delta) return { kind: 'good', text: 'Dein Gewicht entwickelt sich wie geplant (' + fmtRate(rate) + '). Ziel beibehalten.' };
    return { kind: 'warn', text: why + ' Vorschlag: Kalorienziel auf ' + (g.kcal + delta) + ' kcal ' + (delta > 0 ? 'erhöhen' : 'senken') + '.', delta, newKcal: g.kcal + delta };
  };
  const fmtRate = r => (r > 0 ? '+' : '') + String(r).replace('.', ',') + ' kg/Woche';
  N.fmtRate = fmtRate;
  N.applyKcal = (goals, kcal, weight) => {
    const p = goals.p, f = Math.max(Math.round((weight || 70) * 0.7), Math.round(kcal * 0.27 / 9));
    return Object.assign({}, goals, { kcal, f, c: Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4)) });
  };

  // ---------- Sync: Ernährungsdaten zusammenführen ----------
  N.merge = (a, b, deleted) => {
    if (!b) return a; if (!a) return b;
    const del = new Set(deleted || []);
    const out = Object.assign({}, a);
    if ((b.goalsUpdated || 0) > (a.goalsUpdated || 0)) { out.setup = b.setup; out.goals = b.goals; out.goalsUpdated = b.goalsUpdated; }
    const days = {};
    new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})]).forEach(d => {
      const x = (a.days || {})[d] || {}, y = (b.days || {})[d] || {};
      const em = {}; [...(y.e || []), ...(x.e || [])].forEach(e => { if (!del.has(e.id) && (!em[e.id] || (e.ts || 0) >= (em[e.id].ts || 0))) em[e.id] = e; });
      const wx = x.wts || 0, wy = y.wts || 0;
      const day = { e: Object.values(em).sort((p, q) => (p.ts || 0) - (q.ts || 0)) };
      const ww = wy > wx ? y : x; if (ww.w != null) { day.w = ww.w; day.wts = ww.wts; }
      if (day.e.length || day.w) days[d] = day;
    });
    out.days = days;
    // Gewicht: pro Tag gewinnt der neueste Eintrag; gelöschte Werte bleiben als kg: 0 stehen, damit sie gelöscht bleiben
    const wm = {}; [...(b.weights || []), ...(a.weights || [])].forEach(w => { if (w && (!wm[w.date] || (w.ts || 0) >= (wm[w.date].ts || 0))) wm[w.date] = w; });
    out.weights = Object.values(wm).sort((p, q) => (p.date < q.date ? -1 : 1));
    const cm = {}; [...(b.custom || []), ...(a.custom || [])].forEach(f => { if (!del.has(f.id)) cm[f.id] = f; });
    out.custom = Object.values(cm);
    out.recent = (a.recent && a.recent.length ? a.recent : b.recent) || [];
    return out;
  };

  N.aiSummary = (nut, today) => {
    if (!nut || !nut.goals) return '';
    const wk = N.week(nut, today), tr = N.trend(nut, today), g = nut.goals;
    return 'Ernährung: Ziel ' + g.kcal + ' kcal, ' + g.p + ' g Eiweiß (' + ((N.GOALS[nut.setup.goal] || {}).n || '') + '). Letzte 7 Tage (' + wk.logged + ' Tage eingetragen): Ø ' + wk.kcal + ' kcal, Ø ' + wk.p + ' g Eiweiß, Eiweißziel an ' + wk.pHit + ' Tagen erreicht.' + (tr ? ' Gewicht: ' + String(tr.avg).replace('.', ',') + ' kg (Trend ' + (tr.rate == null ? 'noch unklar' : fmtRate(tr.rate)) + ').' : '');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = N; else root.TBNutrition = N;
})(typeof window !== 'undefined' ? window : globalThis);
