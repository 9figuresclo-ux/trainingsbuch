/* Trainingsbuch – Smart-Coach: Steigerung, Cardio, Plateau, Deload, PRs, Serien, Abzeichen, Report */
(function (root) {
  'use strict';
  const D = root.TBData || (typeof require !== 'undefined' ? require('./data.js') : null);
  const C = {};

  C.range = r => { const m = String(r).replace(/\s/g, '').match(/(\d+)-(\d+)/); return m ? [+m[1], +m[2]] : null; };
  C.rlabel = r => { const g = C.range(r); if (!g) return 'max'; return g[0] + '–' + g[1] + (/RP/.test(r) ? ' RP' : /DROP/.test(r) ? ' Drop' : ''); };
  C.e1 = (kg, r) => (kg > 0 && r > 0 ? kg * (1 + Math.min(r, 30) / 30) : 0);
  const pad = n => String(n).padStart(2, '0');
  C.iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  C.pdate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  C.weekStart = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  C.addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  C.weekKey = s => C.iso(C.weekStart(typeof s === 'string' ? C.pdate(s) : s));
  const q = (x, inc) => { const st = inc < 2 ? 0.25 : 0.5; return Math.round(x / st) * st; };
  const byDateAsc = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.ts || 0) - (b.ts || 0));

  // Alle Einträge einer Übung, chronologisch
  C.history = (sessions, k, skipId) => sessions.filter(s => s.id !== skipId).slice().sort(byDateAsc)
    .map(s => { const e = (s.ex || []).find(x => x.k === k); return e ? { date: s.date, sid: s.id, e, deload: !!s.deload } : null; })
    .filter(Boolean);
  const entE1 = e => Math.max(0, ...(e.s || []).map(x => C.e1(x.kg || 0, x.r || 0)));
  const entTop = e => Math.max(0, ...(e.s || []).map(x => x.kg || 0));
  const entReps = e => (e.s || []).reduce((a, x) => a + (x.r || 0), 0);
  const entVol = e => (e.s || []).reduce((a, x) => a + (x.kg || 0) * (x.r || 0), 0);
  C.entE1 = entE1; C.entTop = entTop; C.entReps = entReps; C.entVol = entVol;
  C.isBw = e => !(e.s || []).some(x => x.kg > 0);

  // ---------- Kraft: Vorschlag fürs nächste Training ----------
  C.suggestStrength = (ex, sessions, opt) => {
    opt = opt || {};
    const H = C.history(sessions, ex.k, opt.skipId).filter(h => !h.deload);
    const L = H[H.length - 1], P = H[H.length - 2];
    const inc = ex.inc || 2.5;
    const sets = opt.deload ? Math.max(1, Math.ceil(ex.s * 0.6)) : ex.s;
    const res = { kg: [], reps: [], sets, cls: '', last: L || null, plateau: C.plateau(sessions, ex.k) };
    if (!L) {
      res.txt = ex.type === 'bw' ? 'Erstes Mal: so viele saubere Wdh wie möglich.' : 'Erstes Mal: Gewicht wählen, bei dem du 1–2 Wdh vor dem Versagen im Bereich landest.';
      return res;
    }
    const ls = L.e.s, feel = L.e.feel;
    let up = 0, down = 0;
    for (let i = 0; i < sets; i++) {
      const p = ls[i] || ls[ls.length - 1]; const g = C.range(ex.r[i] || ex.r[ex.r.length - 1]);
      if (!p) { res.kg.push(null); res.reps.push(null); continue; }
      if (!g || !p.kg) { res.kg.push(p.kg || null); res.reps.push(g ? g[0] : (p.r || 0) + 1); continue; }
      let kg = p.kg;
      if (ls[i] && p.r >= g[1]) { kg = p.kg + inc * (feel === 'leicht' ? 2 : 1); up++; res.reps.push(g[0]); }
      else if (ls[i] && p.r < g[0]) {
        const pp = P && (P.e.s[i] || null);
        if (pp && pp.r < g[0] && pp.kg >= p.kg) { kg = q(p.kg * 0.9, inc); down++; }
        res.reps.push(g[0]);
      } else res.reps.push(Math.min(g[1], p.r + 1));
      if (opt.deload) kg = q(kg * 0.9, inc);
      res.kg.push(kg);
    }
    if (opt.deload) { res.txt = 'Deload: ' + sets + ' Sätze, ~10 % leichter, 3 Wdh vor dem Versagen aufhören.'; res.cls = 'info'; return res; }
    if (ex.type === 'bw' || !ls.some(x => x.kg > 0)) {
      res.txt = 'Ziel: ' + (entReps(L.e) + 1) + '+ Wdh gesamt (letztes Mal ' + entReps(L.e) + ')' ;
      return res;
    }
    if (down) { res.txt = 'Zweimal unter dem Bereich – Gewicht in ' + down + ' Satz/Sätzen ~10 % runter.'; res.cls = 'warn'; }
    else if (up === sets) { res.txt = '+' + fmt(inc * (feel === 'leicht' ? 2 : 1)) + ' kg – alle Sätze am oberen Ende' + (feel === 'leicht' ? ' und es war leicht' : ''); res.cls = 'up'; }
    else if (up) { res.txt = 'Steigern in ' + up + ' von ' + sets + ' Sätzen'; res.cls = 'up'; }
    else if (feel === 'hart') res.txt = 'Gewicht halten – war hart. Saubere Technik, +1 Wdh wenn möglich.';
    else res.txt = 'Gleiches Gewicht, +1 Wdh pro Satz anpeilen';
    if (res.plateau && !down) { res.txt += ' · Plateau erkannt'; res.cls = res.cls || 'warn'; }
    return res;
  };
  const fmt = n => (+n).toLocaleString('de-DE', { maximumFractionDigits: 2 });
  C.fmt = fmt;

  // ---------- Cardio ----------
  // Eintrag: { cardio: {min, km, lvl}, feel }
  C.suggestCardio = (ex, sessions, opt) => {
    opt = opt || {};
    const H = C.history(sessions, ex.k, opt.skipId).filter(h => h.e.cardio && h.e.cardio.min > 0);
    const L = H[H.length - 1];
    const t = ex.target || { min: 20, max: 45 };
    const res = { min: t.min, lvl: null, last: L || null, cls: '' };
    if (!L) { res.txt = 'Start: ' + t.min + ' min in Zone 2 – du kannst noch in ganzen Sätzen sprechen.'; return res; }
    const c = L.e.cardio, feel = L.e.feel || 'ok', lv = num(c.lvl);
    if (opt.deload) { res.min = Math.max(10, Math.round(c.min * 0.7)); res.lvl = c.lvl || null; res.txt = 'Deload: ~30 % kürzer, locker bleiben.'; res.cls = 'info'; return res; }
    if (feel === 'hart') { res.min = c.min; res.lvl = c.lvl || null; res.txt = 'Gleiche Dauer & Stufe, bis es sich leichter anfühlt.'; return res; }
    if (c.min < t.max) {
      const step = Math.max(2, Math.round(c.min * (feel === 'leicht' ? 0.2 : 0.1)));
      res.min = Math.min(t.max, c.min + step); res.lvl = c.lvl || null;
      res.txt = '+' + (res.min - c.min) + ' min (' + res.min + ' min)' + (c.lvl ? ' auf ' + c.lvl + ' ' + (ex.lvl || '') : ''); res.cls = 'up';
    } else {
      res.min = c.min;
      if (lv != null) { const nl = /min\/km/.test(ex.lvl || '') ? +(lv - 0.1).toFixed(2) : +(lv + (lv >= 20 ? 5 : lv >= 5 ? 0.5 : 1)).toFixed(1); res.lvl = String(nl).replace('.', ','); res.txt = 'Zieldauer erreicht – Intensität hoch: ' + res.lvl + ' ' + (ex.lvl || ''); }
      else res.txt = 'Zieldauer erreicht – jetzt Tempo/Stufe leicht erhöhen.';
      res.cls = 'up';
    }
    return res;
  };
  const num = v => { if (v == null || v === '') return null; const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
  C.num = num;

  // ---------- Plateau ----------
  C.plateau = (sessions, k) => {
    const H = C.history(sessions, k).filter(h => !h.deload);
    if (H.length < 4) return false;
    const bw = H.every(h => C.isBw(h.e));
    const v = h => (bw ? entReps(h.e) : entE1(h.e));
    const before = Math.max(...H.slice(0, -3).map(v));
    const recent = Math.max(...H.slice(-3).map(v));
    return before > 0 && recent <= before * 1.005;
  };

  // ---------- PRs ----------
  C.findPRs = (session, sessions) => {
    const out = [];
    const prev = sessions.filter(s => s.id !== session.id && (s.date < session.date || (s.date === session.date && (s.ts || 0) < (session.ts || 0))));
    (session.ex || []).forEach(e => {
      const H = C.history(prev, e.k);
      if (!H.length) return;
      if (e.cardio) {
        const bm = Math.max(...H.map(h => (h.e.cardio && h.e.cardio.min) || 0)), bk = Math.max(...H.map(h => num(h.e.cardio && h.e.cardio.km) || 0));
        if (e.cardio.min > bm) out.push({ k: e.k, n: e.n, kind: 'Längste Einheit', val: e.cardio.min + ' min' });
        else if (num(e.cardio.km) > bk && bk > 0) out.push({ k: e.k, n: e.n, kind: 'Weiteste Distanz', val: fmt(num(e.cardio.km)) + ' km' });
        return;
      }
      if (C.isBw(e)) { const b = Math.max(...H.map(h => Math.max(0, ...h.e.s.map(x => x.r || 0)))), m = Math.max(0, ...e.s.map(x => x.r || 0)); if (m > b) out.push({ k: e.k, n: e.n, kind: 'Wdh-Rekord', val: m + ' Wdh' }); return; }
      const be = Math.max(...H.map(h => entE1(h.e))), bt = Math.max(...H.map(h => entTop(h.e)));
      const ne = entE1(e), nt = entTop(e);
      if (nt > bt) out.push({ k: e.k, n: e.n, kind: 'Gewichts-Rekord', val: fmt(nt) + ' kg' });
      else if (ne > be * 1.001) out.push({ k: e.k, n: e.n, kind: 'Kraft-Rekord (1RM geschätzt)', val: fmt(Math.round(ne * 10) / 10) + ' kg' });
    });
    return out;
  };

  // ---------- Wochen, Serie, Volumen ----------
  C.byWeek = sessions => { const m = {}; sessions.forEach(s => { const w = C.weekKey(s.date); (m[w] = m[w] || []).push(s); }); return m; };
  C.sessVol = s => (s.ex || []).reduce((a, e) => a + (e.cardio ? 0 : entVol(e)), 0);
  C.sessCardio = s => (s.ex || []).reduce((a, e) => a + ((e.cardio && e.cardio.min) || 0), 0);
  C.streak = (sessions, target, today) => {
    target = Math.max(1, target || 1); const bw = C.byWeek(sessions); today = today || new Date();
    let d = C.weekStart(today), n = 0;
    const cur = (bw[C.iso(d)] || []).length;
    if (cur >= target) n++;
    d.setDate(d.getDate() - 7);
    for (let i = 0; i < 520; i++) { if ((bw[C.iso(d)] || []).length >= target) { n++; d.setDate(d.getDate() - 7); } else break; }
    return n;
  };
  // Wochen am Stück mit Training seit letztem Deload
  C.weeksSinceDeload = (sessions, today) => {
    const bw = C.byWeek(sessions); let d = C.weekStart(today || new Date()), n = 0;
    if (!(bw[C.iso(d)] || []).length) d.setDate(d.getDate() - 7); // laufende Woche noch leer → ab Vorwoche zählen
    for (let i = 0; i < 104; i++) { const w = bw[C.iso(d)] || []; if (!w.length || w.some(s => s.deload)) break; n++; d.setDate(d.getDate() - 7); }
    return n;
  };

  // ---------- Muskel-Frequenz eines Plans ----------
  C.muscleStats = (plan, sessions, today) => {
    const st = {}; Object.keys(D.MUSCLES).forEach(m => { st[m] = { days: new Set(), sets: 0, by: {}, done: new Set() }; });
    (plan ? plan.days : []).forEach(d => d.ex.forEach(e => e.m.forEach(m => { if (!st[m]) return; st[m].days.add(d.id); st[m].sets += e.type === 'cardio' ? 0 : e.s; st[m].by[d.id] = (st[m].by[d.id] || 0) + (e.type === 'cardio' ? (e.target ? e.target.min : 0) : e.s); })));
    const wk = C.weekKey(today || new Date());
    const ex2m = {}; (plan ? plan.days : []).forEach(d => d.ex.forEach(e => { ex2m[e.k] = e.m; }));
    (sessions || []).filter(s => C.weekKey(s.date) === wk).forEach(s => (s.ex || []).forEach(x => (ex2m[x.k] || (D.LIBM[x.k] && D.LIBM[x.k].m) || []).forEach(m => st[m] && st[m].done.add(s.id))));
    return st;
  };
  C.gaps = plan => { const st = C.muscleStats(plan, []); return Object.keys(D.MUSCLES).filter(m => D.MUSCLES[m].core && st[m].days.size < 2); };

  // ---------- Deload-Empfehlung ----------
  C.deloadAdvice = (state, today) => {
    const S = state.sessions || [];
    const w = C.weeksSinceDeload(S, today);
    const keys = [...new Set(S.flatMap(s => (s.ex || []).filter(e => !e.cardio).map(e => e.k)))];
    const plats = keys.filter(k => C.plateau(S, k));
    const since = C.iso(C.addDays(today || new Date(), -14));
    const recent = S.filter(s => s.date >= since).flatMap(s => s.ex || []).filter(e => e.feel);
    const hard = recent.length ? recent.filter(e => e.feel === 'hart').length / recent.length : 0;
    let due = false, why = [];
    if (w >= 8) { due = true; why.push(w + ' Wochen am Stück trainiert'); }
    if (w >= 5 && plats.length >= 2) { due = true; why.push(plats.length + ' Übungen stagnieren'); }
    if (w >= 4 && hard >= 0.5 && recent.length >= 6) { due = true; why.push('über die Hälfte der Übungen fühlte sich hart an'); }
    return { due, weeks: w, plateaus: plats, hard, why };
  };

  // ---------- Abzeichen ----------
  C.BADGES = [
    ['first', 'Erster Schritt', 'Erstes Training gespeichert', s => s.n >= 1],
    ['t10', 'Dranbleiber', '10 Trainings', s => s.n >= 10],
    ['t50', 'Stammgast', '50 Trainings', s => s.n >= 50],
    ['t100', 'Eisern', '100 Trainings', s => s.n >= 100],
    ['pr1', 'Rekordjäger', 'Erster persönlicher Rekord', s => s.prs >= 1],
    ['pr25', 'Rekordmaschine', '25 Rekorde', s => s.prs >= 25],
    ['s4', 'Monat geschafft', '4 Wochen in Folge Wochenziel erreicht', s => s.streak >= 4],
    ['s12', 'Quartal-Biest', '12 Wochen in Folge Wochenziel erreicht', s => s.streak >= 12],
    ['v10', '10 Tonnen', '10.000 kg Gesamtvolumen bewegt', s => s.vol >= 1e4],
    ['v100', '100 Tonnen', '100.000 kg Gesamtvolumen bewegt', s => s.vol >= 1e5],
    ['c300', 'Ausdauer an', '300 Cardio-Minuten', s => s.cardio >= 300],
    ['c1500', 'Herz aus Stahl', '1.500 Cardio-Minuten', s => s.cardio >= 1500],
    ['deload', 'Schlau erholt', 'Eine Deload-Woche durchgezogen', s => s.deloads >= 1]
  ];
  C.badgeStats = state => {
    const S = state.sessions || [];
    const target = state.plan ? state.plan.days.length : 3;
    return { n: S.length, prs: (state.prLog || []).length, streak: C.streak(S, target), vol: S.reduce((a, s) => a + C.sessVol(s), 0), cardio: S.reduce((a, s) => a + C.sessCardio(s), 0), deloads: S.filter(s => s.deload).length };
  };
  C.newBadges = state => { const st = C.badgeStats(state); const have = state.badges || {}; return C.BADGES.filter(b => !have[b[0]] && b[3](st)).map(b => ({ id: b[0], n: b[1], d: b[2] })); };

  // ---------- Nächstes Training ----------
  C.nextDay = (state, today) => {
    if (!state.plan) return null;
    today = today || new Date(); const wk = C.weekKey(today);
    const done = new Set((state.sessions || []).filter(s => C.weekKey(s.date) === wk).map(s => s.day));
    const wd = (today.getDay() + 6) % 7;
    const days = state.plan.days.slice().sort((a, b) => a.wd - b.wd);
    return days.find(d => d.wd === wd && !done.has(d.id)) || days.find(d => d.wd >= wd && !done.has(d.id)) || days.find(d => !done.has(d.id)) || null;
  };

  // ---------- Wochenreport ----------
  C.report = (state, today) => {
    today = today || new Date();
    const S = state.sessions || [], out = [];
    const wk = C.weekKey(today); const lw = C.iso(C.addDays(C.weekStart(today), -7));
    const bw = C.byWeek(S); const cur = bw[wk] || [], last = bw[lw] || [];
    const target = state.plan ? state.plan.days.length : 0;
    out.push({ t: cur.length >= target && target ? 'good' : 'info', x: 'Diese Woche: ' + cur.length + ' von ' + target + ' Einheiten.' });
    const vc = cur.reduce((a, s) => a + C.sessVol(s), 0), vl = last.reduce((a, s) => a + C.sessVol(s), 0);
    if (vl > 0) out.push({ t: vc >= vl ? 'good' : 'info', x: 'Volumen diese Woche: ' + fmt(Math.round(vc)) + ' kg (Vorwoche: ' + fmt(Math.round(vl)) + ' kg).' });
    const prw = (state.prLog || []).filter(p => C.weekKey(p.date) === wk);
    if (prw.length) out.push({ t: 'good', x: prw.length + ' neue Rekorde diese Woche: ' + prw.slice(0, 4).map(p => p.n).join(', ') + (prw.length > 4 ? ' …' : '') });
    const dl = C.deloadAdvice(state, today);
    if (state.settings && state.settings.deload) out.push({ t: 'info', x: 'Deload-Woche aktiv: weniger Sätze, leichtere Gewichte. Danach wieder normal.' });
    else if (dl.due) out.push({ t: 'warn', x: 'Deload empfohlen: ' + dl.why.join(', ') + '. Eine leichtere Woche bringt dich danach stärker zurück.' });
    if (dl.plateaus.length) out.push({ t: 'warn', x: 'Plateau bei: ' + dl.plateaus.map(k => nameOf(state, k)).join(', ') + '. Tipp: Wdh-Bereich wechseln, Variante tauschen oder 1 Satz mehr.' });
    const gaps = C.gaps(state.plan);
    if (gaps.length) out.push({ t: 'warn', x: 'Dein Plan trainiert nicht 2×/Woche: ' + gaps.map(m => D.MUSCLES[m].n).join(', ') + '.' });
    const cg = (state.settings && state.settings.cardioGoal) || 0;
    if (cg) { const cm = cur.reduce((a, s) => a + C.sessCardio(s), 0); out.push({ t: cm >= cg ? 'good' : 'info', x: 'Cardio: ' + cm + ' von ' + cg + ' min diese Woche.' }); }
    const nd = C.nextDay(state, today);
    if (nd) out.push({ t: 'info', x: 'Nächstes Training: ' + nd.name + '.' });
    return out;
  };
  const nameOf = (state, k) => { for (const d of (state.plan ? state.plan.days : [])) for (const e of d.ex) if (e.k === k) return e.n; return (D.LIBM[k] && D.LIBM[k].n) || k; };
  C.nameOf = nameOf;

  // ---------- Text für KI-Coach ----------
  C.aiPrompt = (state, today) => {
    today = today || new Date();
    const S = (state.sessions || []).slice().sort(byDateAsc);
    const since = C.iso(C.addDays(today, -42));
    const recent = S.filter(s => s.date >= since);
    const lines = [];
    lines.push('Du bist mein Fitness-Coach. Analysiere mein Training der letzten 6 Wochen und gib mir konkrete, ehrliche Empfehlungen auf Deutsch: Gewichte/Wdh fürs nächste Training, Cardio-Dauer/Intensität, Plateaus, Erholung/Deload und Lücken im Plan. Kurz und umsetzbar, als Liste.');
    lines.push('');
    lines.push('Profil: ' + ((state.profile && state.profile.goal) ? 'Ziel ' + state.profile.goal : 'Ziel Muskelaufbau') + (state.profile && state.profile.level ? ', Level ' + state.profile.level : ''));
    if (state.plan) {
      lines.push('Plan „' + state.plan.name + '“:');
      state.plan.days.slice().sort((a, b) => a.wd - b.wd).forEach(d => lines.push('- ' + ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][d.wd] + ' ' + d.name + ': ' + d.ex.map(e => e.n + (e.type === 'cardio' ? ' (' + (e.target ? e.target.min : 20) + ' min)' : ' ' + e.s + '×' + e.r.map(C.rlabel).join('/'))).join('; ')));
    }
    lines.push('');
    lines.push('Verlauf (Datum: Übung kg×Wdh, Gefühl):');
    const keys = [...new Set(recent.flatMap(s => (s.ex || []).map(e => e.k)))];
    keys.forEach(k => {
      const H = C.history(recent, k).slice(-6);
      lines.push('* ' + nameOf(state, k) + ': ' + H.map(h => h.date.slice(5) + ' ' + (h.e.cardio ? h.e.cardio.min + 'min' + (h.e.cardio.km ? ' ' + h.e.cardio.km + 'km' : '') + (h.e.cardio.lvl ? ' St.' + h.e.cardio.lvl : '') : h.e.s.map(x => (x.kg ? x.kg + '×' : '') + x.r).join(',')) + (h.e.feel ? ' (' + h.e.feel + ')' : '') + (h.deload ? ' [Deload]' : '')).join(' | '));
    });
    const dl = C.deloadAdvice(state, today);
    lines.push('');
    lines.push('Automatische Analyse: ' + dl.weeks + ' Wochen am Stück trainiert; Plateaus: ' + (dl.plateaus.map(k => nameOf(state, k)).join(', ') || 'keine') + '; Lücken im Plan: ' + (C.gaps(state.plan).map(m => D.MUSCLES[m].n).join(', ') || 'keine') + '.');
    return lines.join('\n');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.TBCoach = C;
})(typeof window !== 'undefined' ? window : globalThis);
