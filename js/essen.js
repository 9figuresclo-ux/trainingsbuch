/* Triple 4 – Ernährungs-Tab (Tagebuch, Suche, Barcode, Wasser, Gewicht) */
(function (root) {
  'use strict';
  const N = root.TBNutrition, F = root.TBFoods;

  root.TBEssen = { init(X) {
    const { esc, fmt, $ } = X;
    const E = { date: null, meal: null, q: '', online: null, onBusy: false, onErr: null, onQ: '', sel: null, editId: null, scan: null, view: 'list', showWeights: false };
    const today = () => N.iso(new Date());
    const nut = () => { const S = X.S(); if (!S.nutrition) S.nutrition = { setup: null, goals: null, goalsUpdated: 0, days: {}, weights: [], custom: [], recent: [] }; return S.nutrition; };
    const day = d => { const n = nut(); return n.days[d] || (n.days[d] = { e: [] }); };
    const cleanDay = d => { const n = nut(); const x = n.days[d]; if (x && !x.e.length && !x.w) delete n.days[d]; };
    const nid = () => 'n-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const r1 = x => Math.round(x * 10) / 10;
    const kc = n => fmt(Math.round(n));
    const dayLabel = d => d === today() ? 'Heute' : d === N.addDays(today(), -1) ? 'Gestern' : d === N.addDays(today(), 1) ? 'Morgen' : X.short(d);
    const lastWeight = () => { const W = N.weights(nut()); return W.length ? W[W.length - 1].kg : null; };
    const mealName = m => (N.MEALS.find(x => x[0] === m) || [0, 'Snacks'])[1];
    const unit = f => (f && f.u) || 'g';

    // =================== EINRICHTUNG ===================
    function setupForm(first) {
      const n = nut(), s = n.setup || { sex: 'm', age: 30, height: 178, weight: (lastWeight() || 80), activity: 1.55, goal: 'keep' };
      const g = n.goals || N.calcGoals(s);
      const seg = (k, v, l) => `<button type="button" aria-pressed="${String(s[k]) === String(v)}" data-eseg="${k}" data-val="${v}">${l}</button>`;
      return `${first ? '<h2>Ernährung</h2><p class="lead">Einmal kurz einrichten – dann berechnet die App dein Kalorien- und Eiweißziel und passt es später an deinen echten Gewichtsverlauf an.</p>' : '<h3>Ziele einstellen</h3>'}
        <div class="card" id="eSetup"><div class="row" style="margin-bottom:10px"><div class="seg" role="group" aria-label="Geschlecht">${seg('sex', 'm', 'Mann')}${seg('sex', 'w', 'Frau')}</div></div>
        <div class="cgrid"><label class="f">Alter<input id="esAge" inputmode="numeric" value="${esc(s.age)}"></label><label class="f">Größe (cm)<input id="esH" inputmode="numeric" value="${esc(s.height)}"></label><label class="f">Gewicht (kg)<input id="esW" inputmode="decimal" value="${esc(String(s.weight).replace('.', ','))}"></label></div>
        <label class="f" style="margin-top:8px">Alltag & Sport<select id="esAct">${Object.keys(N.ACT).map(a => `<option value="${a}" ${+a === +s.activity ? 'selected' : ''}>${esc(N.ACT[a])}</option>`).join('')}</select></label>
        <label class="f" style="margin-top:8px">Ziel<select id="esGoal">${Object.keys(N.GOALS).map(k => `<option value="${k}" ${k === s.goal ? 'selected' : ''}>${esc(N.GOALS[k].n)}${N.GOALS[k].rate ? ' (' + N.fmtRate(N.GOALS[k].rate) + ')' : ''}</option>`).join('')}</select></label>
        <button type="button" class="btn g s" style="margin-top:10px" data-e="calc">Ziele berechnen</button>
        <div class="card flat" style="margin-top:12px"><b>Deine Tagesziele</b> <span class="note">(anpassbar)</span>
        <div class="cgrid" style="margin-top:6px"><label class="f">Kalorien<input id="egK" inputmode="numeric" value="${g.kcal}"></label><label class="f">Eiweiß (g)<input id="egP" inputmode="numeric" value="${g.p}"></label><label class="f">Wasser (ml)<input id="egW" inputmode="numeric" value="${g.water}"></label></div>
        <div class="cgrid" style="margin-top:6px"><label class="f">Kohlenhydrate (g)<input id="egC" inputmode="numeric" value="${g.c}"></label><label class="f">Fett (g)<input id="egF" inputmode="numeric" value="${g.f}"></label><span></span></div>
        <p class="note" id="eTdee">${g.tdee ? 'Geschätzter Verbrauch: ' + kc(g.tdee) + ' kcal/Tag (Mifflin-St-Jeor-Formel × Aktivität).' : ''}</p></div>
        <button type="button" class="btn w" data-e="saveSetup">Speichern</button>${first ? '' : ' <button type="button" class="btn o w" style="margin-top:8px" data-e="closeSetup">Abbrechen</button>'}</div>`;
    }
    function readSetup() {
      const S = nut().setup || {};
      const sex = (document.querySelector('[data-eseg="sex"][aria-pressed="true"]') || {}).dataset;
      return { sex: sex ? sex.val : (S.sex || 'm'), age: Math.max(14, Math.min(99, Math.round(X.num($('#esAge').value) || 30))), height: Math.max(120, Math.min(230, Math.round(X.num($('#esH').value) || 175))), weight: Math.max(35, Math.min(300, X.num($('#esW').value) || 75)), activity: +$('#esAct').value, goal: $('#esGoal').value };
    }

    // =================== HAUPTANSICHT ===================
    function render() {
      const n = nut();
      if (!n.setup || !n.goals || E.view === 'setup') return setupForm(!n.setup);
      const d = E.date = E.date || today();
      const dy = n.days[d] || { e: [] }, g = n.goals, t = N.dayTotals(dy);
      const left = g.kcal - t.kcal;
      const bar = (lbl, v, goal, cls) => { const p = goal ? Math.min(100, Math.round(v / goal * 100)) : 0; return `<div class="mac"><div class="row sb"><span>${lbl}</span><span><b>${fmt(Math.round(v))}</b> / ${fmt(goal)} g</span></div><div class="track"><i class="${cls}" style="width:${p}%"></i></div></div>`; };
      const meals = N.MEALS.map(([m, name]) => {
        const es = dy.e.filter(e => e.m === m), mt = N.mealTotals(dy, m);
        const y = (n.days[N.addDays(d, -1)] || { e: [] }).e.filter(e => e.m === m);
        return `<div class="card meal"><div class="row sb"><h3>${name}</h3><span class="note"><b>${kc(mt.kcal)}</b> kcal</span></div>
          ${es.map(e => `<button class="entry" data-e="edit" data-id="${esc(e.id)}"><span class="grow"><b>${esc(e.n)}</b><small>${e.b ? esc(e.b) + ' · ' : ''}${e.g ? fmt(e.g) + ' ' + esc(e.u || 'g') : 'Schnelleintrag'} · E ${fmt(e.p)} · K ${fmt(e.c)} · F ${fmt(e.f)}</small></span><span class="kc">${kc(e.kcal)}</span></button>`).join('')}
          <div class="row" style="margin-top:6px"><button class="btn g s" data-e="add" data-m="${m}">+ Hinzufügen</button>${!es.length && y.length ? `<button class="btn o s" data-e="copyY" data-m="${m}">Wie gestern (${y.length})</button>` : ''}</div></div>`;
      }).join('');
      const wGoal = g.water || 2500, w = dy.w || 0;
      const tr = N.trend(n, today()), wToday = (n.weights || []).find(x => x.date === d && x.kg > 0);
      const wk = N.week(n, today());
      const wmax = Math.max(g.kcal * 1.25, ...wk.days.map(x => x.t.kcal));
      return `<div class="row sb datenav"><button class="mini" aria-label="Vorheriger Tag" data-e="prev">‹</button><button class="btn o s" data-e="today">${esc(dayLabel(d))}</button><button class="mini" aria-label="Nächster Tag" data-e="next">›</button></div>
        <div class="card sum"><div class="row sb"><div><small class="note">${left >= 0 ? 'Übrig' : 'Über dem Ziel'}</small><span class="big ${left >= 0 ? '' : 'bad'}">${kc(Math.abs(left))}</span> <span class="note">kcal</span></div>
        <div class="ring" style="--p:${Math.min(100, Math.round(t.kcal / g.kcal * 100))}"><span>${Math.round(t.kcal / g.kcal * 100)}%</span></div></div>
        <p class="note">Ziel ${kc(g.kcal)} − Gegessen ${kc(t.kcal)} = ${left >= 0 ? 'Übrig ' + kc(left) : kc(left)}</p>
        ${bar('Eiweiß', t.p, g.p, 'pp')}${bar('Kohlenhydrate', t.c, g.c, 'cc')}${bar('Fett', t.f, g.f, 'ff')}
        ${hint(d, t, g)}</div>
        ${meals}
        <div class="card"><div class="row sb"><h3>Wasser</h3><span class="note"><b>${fmt(r1(w / 1000))}</b> / ${fmt(r1(wGoal / 1000))} l</span></div>
        <div class="track big"><i class="ww" style="width:${Math.min(100, Math.round(w / wGoal * 100))}%"></i></div>
        <div class="row" style="margin-top:8px"><button class="btn g s" data-e="water" data-v="-250" ${w <= 0 ? 'disabled' : ''}>− 250 ml</button><button class="btn g s" data-e="water" data-v="250">+ Glas (250 ml)</button><button class="btn g s" data-e="water" data-v="500">+ Flasche (500 ml)</button></div></div>
        <div class="card"><div class="row sb"><h3>Körpergewicht</h3>${tr ? `<span class="note">Trend ${esc(String(tr.avg).replace('.', ','))} kg${tr.rate != null ? ' · ' + esc(N.fmtRate(tr.rate)) : ''}</span>` : ''}</div>
        <div class="row" style="margin-top:6px"><input id="eWeight" class="grow" style="flex:1 1 120px" inputmode="decimal" placeholder="${tr ? esc(String(tr.last.kg).replace('.', ',')) : 'kg'}" value="${wToday ? esc(String(wToday.kg).replace('.', ',')) : ''}" aria-label="Gewicht in kg"><button class="btn s" data-e="saveWeight">${wToday ? 'Ändern' : 'Eintragen'}</button>${wToday ? '<button class="btn o s" data-e="delWeight">Löschen</button>' : ''}</div>
        <p class="note">Am besten morgens nüchtern, 3–4× pro Woche. Verlauf siehst du unter Fortschritt.</p></div>
        <div class="card"><div class="row sb"><h3>Letzte 7 Tage</h3><span class="note">Ø ${kc(wk.kcal)} kcal · Ø ${fmt(wk.p)} g Eiweiß</span></div>
        <div class="bars kc7">${wk.days.map(x => `<div class="${x.date === d ? 'cur' : ''}" title="${esc(X.short(x.date))}: ${kc(x.t.kcal)} kcal"><span>${x.t.kcal ? fmt(r1(x.t.kcal / 1000)) + 'k' : ''}</span><span class="col"><i style="height:${Math.round(x.t.kcal / wmax * 100)}%"></i><b class="goal" style="bottom:${Math.round(g.kcal / wmax * 100)}%"></b></span><span>${esc(X.short(x.date).slice(0, 2))}</span></div>`).join('')}</div>
        <p class="note">Linie = Kalorienziel. Nicht der einzelne Tag zählt, sondern der Wochenschnitt.</p></div>
        <div class="row"><button class="btn o s" data-e="setup">Ziele anpassen</button></div>
        <p class="note" style="margin-top:12px">Nährwerte: eingebaute Richtwerte und <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (Daten unter ODbL-Lizenz).</p>`;
    }
    function hint(d, t, g) {
      if (d !== today()) return '';
      const S = X.S(), h = new Date().getHours(), out = [];
      const trained = (S.sessions || []).some(s => s.date === d);
      const planned = S.plan && S.plan.days.some(x => x.wd === (new Date().getDay() + 6) % 7);
      const pLeft = Math.round(g.p - t.p), kLeft = g.kcal - t.kcal;
      if (t.kcal > g.kcal * 1.05) out.push('Heute ' + kc(t.kcal - g.kcal) + ' kcal über dem Ziel – kein Drama, der Wochenschnitt zählt.');
      else if (pLeft > 25 && h >= 15) {
        const opts = [['Magerquark', 250], ['Skyr natur', 250], ['Hähnchenbrust, roh', 150], ['Whey-Proteinpulver', 30]].map(([nm, gr]) => { const f = F.FOODS.find(x => x.n === nm); return f ? Object.assign({ gr }, N.scale(f, gr), { n: nm }) : null; }).filter(x => x && x.kcal <= Math.max(150, kLeft));
        out.push('Noch ' + pLeft + ' g Eiweiß offen' + (opts[0] ? ' – z. B. ' + opts[0].gr + ' g ' + opts[0].n + ' (' + Math.round(opts[0].p) + ' g Eiweiß, ' + opts[0].kcal + ' kcal).' : '.'));
      } else if (pLeft <= 0) out.push('Eiweißziel erreicht.');
      if (trained || planned) out.push((trained ? 'Trainingstag' : 'Laut Plan Trainingstag') + ': Kohlenhydrate und Eiweiß rund ums Training einplanen.');
      return out.length ? `<p class="pill info" style="margin-top:10px;display:block;font-weight:600">${esc(out.join(' '))}</p>` : '';
    }

    // =================== HINZUFÜGEN ===================
    function addModal() {
      const n = nut();
      return `<h3>${esc(mealName(E.meal))} · ${esc(dayLabel(E.date))}</h3>
        <div class="seg" role="group" style="margin:6px 0 10px">${N.MEALS.map(([m, nm]) => `<button aria-pressed="${m === E.meal}" data-e="meal" data-m="${m}">${nm}</button>`).join('')}</div>
        <input id="eQ" type="search" placeholder="Lebensmittel suchen, z. B. Skyr, Döner, Haferflocken" value="${esc(E.q)}" autocomplete="off" aria-label="Lebensmittel suchen">
        <div class="row" style="margin:10px 0"><button class="btn s" data-e="scan">Barcode scannen</button><button class="btn g s" data-e="quick">Schnelleintrag</button><button class="btn g s" data-e="custom">Eigenes Lebensmittel</button></div>
        <div id="eRes">${results()}</div>`;
    }
    const foodRow = f => `<button class="entry" data-e="pick" data-fid="${esc(f.id)}"><span class="grow"><b>${esc(f.n)}</b><small>${f.b ? esc(f.b) + ' · ' : ''}${kc(f.kcal)} kcal / 100 ${esc(unit(f))}${f.sg ? ' · ' + esc(f.sl || 'Portion') + ' ' + fmt(f.sg) + ' ' + esc(unit(f)) : ''}</small></span><span class="kc">${f.src === 'off' ? 'OFF' : f.src === 'eigen' ? 'Eigen' : ''}</span></button>`;
    function pool() { const n = nut(); return [n.custom || [], n.recent || [], F.FOODS]; }
    function results() {
      const n = nut(), q = E.q.trim();
      if (!q) {
        const rec = (n.recent || []).slice(0, 15), cus = n.custom || [];
        return (rec.length ? '<p class="note"><b>Zuletzt verwendet</b></p>' + rec.map(foodRow).join('') : '<p class="note">Tippe einen Namen ein oder scanne einen Barcode. Über 130 Grundnahrungsmittel sind eingebaut, Markenprodukte kommen aus Open Food Facts.</p>')
          + (cus.length ? '<p class="note" style="margin-top:12px"><b>Eigene Lebensmittel</b></p>' + cus.map(foodRow).join('') : '');
      }
      const loc = N.search(q, pool(), 25);
      let html = loc.length ? loc.map(foodRow).join('') : '<p class="note">Nichts in der eingebauten Liste.</p>';
      html += '<p class="note" style="margin-top:12px"><b>Markenprodukte (Open Food Facts)</b></p>';
      if (E.onBusy) html += '<p class="note">Suche online …</p>';
      else if (E.onErr && E.onQ === q) html += `<p class="note bad">${esc(E.onErr)}</p><button class="btn o s" data-e="online">Erneut versuchen</button>`;
      else if (E.online && E.onQ === q) html += E.online.length ? E.online.map(foodRow).join('') : '<p class="note">Keine Treffer. Tipp: Barcode scannen oder als eigenes Lebensmittel anlegen.</p>';
      else html += `<button class="btn o s" data-e="online">Online nach „${esc(q)}“ suchen</button>`;
      return html;
    }
    let qT = null;
    function onQuery(v) {
      E.q = v; clearTimeout(qT);
      const box = $('#eRes'); if (box) box.innerHTML = results();
      const q = v.trim();
      if (q.length >= 3 && navigator.onLine !== false) qT = setTimeout(() => { if (E.q.trim() === q && N.search(q, pool(), 25).length < 6) onlineSearch(); }, 900);
    }
    async function onlineSearch() {
      const q = E.q.trim(); if (!q) return;
      E.onBusy = true; E.onErr = null; E.onQ = q; const box = $('#eRes'); if (box) box.innerHTML = results();
      try { E.online = await N.offSearch(q); } catch (e) { E.online = null; E.onErr = e.message; }
      E.onBusy = false; if (E.q.trim() === q && $('#eRes')) $('#eRes').innerHTML = results();
    }
    function findFood(fid) { const n = nut(); return [...(n.custom || []), ...(n.recent || []), ...(E.online || []), ...F.FOODS].find(f => f.id === fid); }
    function remember(f) {
      const n = nut(); const small = { id: f.id, n: f.n, b: f.b || '', kcal: f.kcal, p: f.p, c: f.c, f: f.f, sg: f.sg || null, sl: f.sl || null, u: f.u || 'g', src: f.src, code: f.code || '' };
      n.recent = [small, ...(n.recent || []).filter(x => x.id !== f.id)].slice(0, 50);
    }

    // =================== MENGE WÄHLEN ===================
    function amountModal(f, entry) {
      E.sel = f; const u = unit(f);
      const g0 = entry ? entry.g : (f.sg || 100);
      const chips = [[f.sg, (f.sl || 'Portion') + ' (' + fmt(f.sg) + ' ' + u + ')'], [100, '100 ' + u], [f.sg ? f.sg * 2 : 200, f.sg ? '2× ' + (f.sl || 'Portion') : '200 ' + u], [f.sg ? f.sg / 2 : 50, f.sg ? '½ ' + (f.sl || 'Portion') : '50 ' + u]].filter(c => c[0]);
      return `<h3>${esc(f.n)}</h3><p class="note">${f.b ? esc(f.b) + ' · ' : ''}pro 100 ${esc(u)}: ${kc(f.kcal)} kcal · E ${fmt(f.p)} g · K ${fmt(f.c)} g · F ${fmt(f.f)} g</p>
        <label class="f" style="margin-top:8px">Menge (${esc(u)})<input id="eAmt" inputmode="decimal" value="${esc(String(r1(g0)).replace('.', ','))}"></label>
        <div class="row" style="margin-top:8px">${chips.map(c => `<button class="btn o s" data-e="amt" data-v="${c[0]}">${esc(c[1])}</button>`).join('')}</div>
        <div class="card flat" style="margin-top:12px" id="eLive">${live(f, g0)}</div>
        <div class="seg" role="group" style="margin:4px 0 12px">${N.MEALS.map(([m, nm]) => `<button aria-pressed="${m === E.meal}" data-e="meal2" data-m="${m}">${nm}</button>`).join('')}</div>
        ${entry ? `<div class="row"><button class="btn grow" data-e="saveEntry">Speichern</button><button class="btn o" data-e="delEntry">Löschen</button></div>` : `<button class="btn w" data-e="addEntry">Hinzufügen</button>`}
        <button class="btn g w" style="margin-top:8px" data-e="back">Zurück</button>`;
    }
    const live = (f, g) => { const v = N.scale(f, g); return `<div class="row sb"><span class="big">${kc(v.kcal)}</span><span class="note">kcal</span></div><p class="note">Eiweiß ${fmt(v.p)} g · Kohlenhydrate ${fmt(v.c)} g · Fett ${fmt(v.f)} g</p>`; };
    function addEntry(f, g, editId) {
      if (!(g > 0) || g > 5000) { X.toast('Bitte eine Menge eingeben.'); return false; }
      const dy = day(E.date), v = N.scale(f, g);
      const e = Object.assign({ id: editId || nid(), m: E.meal, n: f.n, b: f.b || '', g: r1(g), u: unit(f), fid: f.id, per: { kcal: f.kcal, p: f.p, c: f.c, f: f.f }, ts: Date.now() }, v);
      dy.e = dy.e.filter(x => x.id !== e.id).concat([e]);
      if (f.src !== 'entry') remember(f);
      X.save(); return true;
    }

    // =================== SCHNELLEINTRAG & EIGENES ===================
    function quickModal(e) {
      return `<h3>Schnelleintrag</h3><p class="note">Für Restaurant, Kantine oder wenn du die Werte schon kennst.</p>
        <label class="f">Bezeichnung<input id="eqN" maxlength="60" value="${esc(e ? e.n : '')}" placeholder="z. B. Mittag Kantine"></label>
        <div class="cgrid" style="margin-top:8px"><label class="f">Kalorien<input id="eqK" inputmode="numeric" value="${e ? e.kcal : ''}"></label><label class="f">Eiweiß g<input id="eqP" inputmode="decimal" value="${e ? e.p : ''}" placeholder="optional"></label><label class="f">Kohlenhydr. g<input id="eqC" inputmode="decimal" value="${e ? e.c : ''}" placeholder="optional"></label></div>
        <div class="cgrid" style="margin-top:8px"><label class="f">Fett g<input id="eqF" inputmode="decimal" value="${e ? e.f : ''}" placeholder="optional"></label></div>
        <div class="seg" role="group" style="margin:12px 0">${N.MEALS.map(([m, nm]) => `<button aria-pressed="${m === E.meal}" data-e="meal2" data-m="${m}">${nm}</button>`).join('')}</div>
        ${e ? `<div class="row"><button class="btn grow" data-e="quickSave">Speichern</button><button class="btn o" data-e="delEntry">Löschen</button></div>` : '<button class="btn w" data-e="quickSave">Hinzufügen</button>'}`;
    }
    function customModal(pre) {
      pre = pre || {};
      return `<h3>Eigenes Lebensmittel</h3><p class="note">Werte von der Verpackung (pro 100 g bzw. 100 ml) abschreiben. Danach findest du es in der Suche.</p>
        <label class="f">Name<input id="ecN" maxlength="60" value="${esc(pre.n || '')}"></label>
        <label class="f" style="margin-top:8px">Marke (optional)<input id="ecB" maxlength="40" value="${esc(pre.b || '')}"></label>
        <div class="cgrid" style="margin-top:8px"><label class="f">kcal / 100<input id="ecK" inputmode="decimal" value="${pre.kcal != null ? pre.kcal : ''}"></label><label class="f">Eiweiß g<input id="ecP" inputmode="decimal" value="${pre.p != null ? pre.p : ''}"></label><label class="f">Kohlenhydr. g<input id="ecC" inputmode="decimal" value="${pre.c != null ? pre.c : ''}"></label></div>
        <div class="cgrid" style="margin-top:8px"><label class="f">Fett g<input id="ecF" inputmode="decimal" value="${pre.f != null ? pre.f : ''}"></label><label class="f">Portion (g/ml)<input id="ecS" inputmode="decimal" value="${pre.sg || ''}" placeholder="optional"></label><label class="f">Einheit<select id="ecU"><option value="g">g</option><option value="ml" ${pre.u === 'ml' ? 'selected' : ''}>ml</option></select></label></div>
        <label class="f" style="margin-top:8px">Barcode (optional)<input id="ecCode" inputmode="numeric" value="${esc(pre.code || '')}"></label>
        <button class="btn w" style="margin-top:12px" data-e="customSave">Speichern & Menge wählen</button>`;
    }

    // =================== BARCODE ===================
    function scanModal(msg) {
      return `<h3>Barcode scannen</h3>
        <div class="scanbox"><video id="eVid" playsinline muted autoplay></video><i class="aim"></i></div>
        <p class="note" id="eScanMsg">${esc(msg || 'Kamera wird gestartet … Barcode in den Rahmen halten.')}</p>
        <div class="row"><label class="btn g s" style="cursor:pointer">Foto aufnehmen<input id="eShot" type="file" accept="image/*" capture="environment" class="sr"></label></div>
        <div class="row" style="margin-top:10px"><input id="eCode" class="grow" style="flex:1 1 140px" inputmode="numeric" placeholder="Barcode-Nummer eintippen" aria-label="Barcode-Nummer"><button class="btn s" data-e="codeGo">Suchen</button></div>
        <button class="btn g w" style="margin-top:10px" data-e="back">Zurück</button>`;
    }
    function loadZX() {
      if (root.ZXing) return Promise.resolve(root.ZXing);
      return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/zxing.min.js'; s.onload = () => res(root.ZXing); s.onerror = () => rej(new Error('Scanner konnte nicht geladen werden.')); document.head.appendChild(s); });
    }
    function scanMsg(t) { const el = $('#eScanMsg'); if (el) el.textContent = t; }
    async function startScan() {
      stopScan();
      const st = E.scan = { stop: false };
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { scanMsg('Live-Kamera wird hier nicht unterstützt – nutze „Foto aufnehmen“ oder tippe die Nummer ein.'); return; }
      try {
        // 1) eingebauter Barcode-Erkenner (Android/Chrome), 2) ZXing (iPhone & Rest)
        if (root.BarcodeDetector) {
          const det = new root.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
          st.stream = stream; const v = $('#eVid'); if (!v || st.stop) { stopScan(); return; } v.srcObject = stream; await v.play().catch(() => {});
          scanMsg('Barcode in den Rahmen halten …');
          const tick = async () => { if (st.stop) return; try { const r = await det.detect(v); if (r && r[0]) { onCode(r[0].rawValue); return; } } catch (e) { /* weiter */ } st.raf = setTimeout(tick, 250); };
          tick(); return;
        }
        const ZX = await loadZX(); if (st.stop) return;
        const hints = new Map(); hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [ZX.BarcodeFormat.EAN_13, ZX.BarcodeFormat.EAN_8, ZX.BarcodeFormat.UPC_A, ZX.BarcodeFormat.UPC_E, ZX.BarcodeFormat.CODE_128]);
        const reader = st.reader = new ZX.BrowserMultiFormatReader(hints, 300);
        scanMsg('Barcode in den Rahmen halten …');
        await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, 'eVid', (res) => { if (res && !st.stop) onCode(res.getText()); });
      } catch (e) {
        scanMsg(/Permission|NotAllowed/i.test(e && (e.name + e.message)) ? 'Kein Kamerazugriff erlaubt. Erlaube die Kamera in den Einstellungen – oder nutze „Foto aufnehmen“.' : 'Kamera nicht verfügbar – nutze „Foto aufnehmen“ oder tippe die Nummer ein.');
      }
    }
    function stopScan() {
      const st = E.scan; if (!st) return; st.stop = true; clearTimeout(st.raf);
      try { if (st.reader) st.reader.reset(); } catch (e) { /* egal */ }
      try { if (st.stream) st.stream.getTracks().forEach(t => t.stop()); } catch (e) { /* egal */ }
      const v = $('#eVid'); if (v && v.srcObject) { try { v.srcObject.getTracks().forEach(t => t.stop()); } catch (e) { /* egal */ } v.srcObject = null; }
      E.scan = null;
    }
    async function decodePhoto(file) {
      scanMsg('Lese Foto …');
      try {
        const url = URL.createObjectURL(file);
        let code = null;
        if (root.BarcodeDetector) { try { const img = await createImageBitmap(file); const r = await new root.BarcodeDetector().detect(img); code = r && r[0] && r[0].rawValue; } catch (e) { /* ZXing versuchen */ } }
        if (!code) { const ZX = await loadZX(); const rd = new ZX.BrowserMultiFormatReader(); const res = await rd.decodeFromImageUrl(url); code = res.getText(); }
        URL.revokeObjectURL(url); onCode(code);
      } catch (e) { scanMsg('Kein Barcode erkannt. Foto näher und scharf aufnehmen – oder Nummer eintippen.'); }
    }
    let busyCode = null;
    async function onCode(code) {
      code = String(code || '').replace(/\D/g, '');
      if (!code || busyCode === code) return; busyCode = code;
      stopScan(); if (navigator.vibrate) navigator.vibrate(60);
      const n = nut();
      const mine = [...(n.custom || []), ...(n.recent || [])].find(f => f.code === code);
      if (mine) { busyCode = null; X.modal(amountModal(mine)); return; }
      scanMsg('Barcode ' + code + ' gefunden – suche Produkt …');
      try {
        const f = await N.offProduct(code);
        busyCode = null;
        if (f && !f.incomplete) { X.modal(amountModal(f)); return; }
        X.modal(customModal({ code, n: f && f.n ? f.n : '' }));
        X.toast(f ? 'Produkt ohne Nährwerte – bitte von der Verpackung abschreiben.' : 'Produkt nicht gefunden – einmal anlegen, dann kennt die App es.');
      } catch (e) { busyCode = null; scanMsg(e.message + ' Du kannst das Produkt auch als eigenes Lebensmittel anlegen.'); }
    }

    // =================== FORTSCHRITT-KARTE ===================
    function progressCard() {
      const n = nut(); const W = N.weights(n);
      if (!W.length) return '';
      const tr = N.trend(n, today());
      return `<div class="card"><div class="row sb"><b>Körpergewicht</b><span class="note">${esc(String(tr.avg).replace('.', ','))} kg${tr.rate != null ? ' · ' + esc(N.fmtRate(tr.rate)) : ''}</span></div>
        <div class="legend"><span><i></i>Trend (Ø 7 Messungen)</span><span><i class="k"></i>Messwerte</span></div>
        <div class="fig" style="min-height:200px"><svg id="wchart" role="img" aria-label="Gewichtsverlauf"></svg></div>
        <p class="note">Seit Start: ${(tr.last.kg - tr.first.kg >= 0 ? '+' : '') + esc(String(r1(tr.last.kg - tr.first.kg)).replace('.', ','))} kg (${esc(X.short(tr.first.date))} → ${esc(X.short(tr.last.date))}).</p></div>`;
    }
    function drawWeight() {
      const s = $('#wchart'); if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
      const tr = N.trend(nut(), today()); if (!tr) return; const sm = tr.smooth.slice(-60);
      const vals = sm.flatMap(x => [x.kg, x.avg]); let lo = Math.min(...vals), hi = Math.max(...vals); if (hi - lo < 2) { lo -= 1; hi += 1; }
      const L = 40, R = 10, T = 10, B = 24;
      const t0 = N.pdate(sm[0].date).getTime(), t1 = N.pdate(sm[sm.length - 1].date).getTime(), span = Math.max(1, t1 - t0);
      const Xp = x => sm.length < 2 ? (L + W - R) / 2 : L + (N.pdate(x.date).getTime() - t0) / span * (W - L - R);
      const Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
      const ink = getComputedStyle(document.body).color;
      const ticks = [lo, (lo + hi) / 2, hi].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${ink}" opacity=".12"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="${ink}" opacity=".6">${fmt(r1(v))}</text>`).join('');
      const dots = sm.map(x => `<circle cx="${Xp(x)}" cy="${Y(x.kg)}" r="3" fill="${ink}" opacity=".45"><title>${esc(X.short(x.date))}: ${fmt(x.kg)} kg</title></circle>`).join('');
      const line = `<polyline fill="none" style="stroke:var(--red)" stroke-width="2.5" points="${sm.map(x => Xp(x) + ',' + Y(x.avg)).join(' ')}"/>`;
      const xl = `<text x="${L}" y="${H - 6}" font-size="12" fill="${ink}" opacity=".6">${esc(X.short(sm[0].date))}</text><text x="${W - R}" y="${H - 6}" font-size="12" fill="${ink}" opacity=".6" text-anchor="end">${esc(X.short(sm[sm.length - 1].date))}</text>`;
      s.innerHTML = ticks + xl + dots + line;
    }

    // =================== COACH-ZEILEN ===================
    function coachItems() {
      const n = nut(); if (!n.setup || !n.goals) return [{ t: 'info', x: 'Ernährung noch nicht eingerichtet – unter „Essen“ in 1 Minute erledigt.' }];
      const wk = N.week(n, today()), out = [];
      if (wk.logged) out.push({ t: Math.abs(wk.kcal - n.goals.kcal) <= n.goals.kcal * 0.1 ? 'good' : 'info', x: 'Ernährung (' + wk.logged + ' Tage eingetragen): Ø ' + kc(wk.kcal) + ' von ' + kc(n.goals.kcal) + ' kcal, Ø ' + fmt(wk.p) + ' von ' + n.goals.p + ' g Eiweiß. Eiweißziel an ' + wk.pHit + ' Tagen erreicht.' });
      const a = N.advice(n, today()); if (a) out.push({ t: a.kind, x: a.text, adjust: a.newKcal || null });
      return out;
    }

    // =================== EREIGNISSE ===================
    async function onClick(b) {
      const a = b.dataset.e, n = nut();
      switch (a) {
        case 'calc': { const s = readSetup(); const g = N.calcGoals(s); $('#egK').value = g.kcal; $('#egP').value = g.p; $('#egC').value = g.c; $('#egF').value = g.f; $('#egW').value = g.water; $('#eTdee').textContent = 'Geschätzter Verbrauch: ' + kc(g.tdee) + ' kcal/Tag (Mifflin-St-Jeor-Formel × Aktivität).'; break; }
        case 'saveSetup': {
          const s = readSetup(); const calc = N.calcGoals(s);
          const gv = id => Math.round(X.num($(id).value) || 0);
          n.setup = s; n.goals = { kcal: gv('#egK') || calc.kcal, p: gv('#egP') || calc.p, c: gv('#egC') || calc.c, f: gv('#egF') || calc.f, water: gv('#egW') || calc.water, tdee: calc.tdee };
          n.goalsUpdated = Date.now();
          if (!(n.weights || []).some(w => w.date === today() && w.kg > 0)) { n.weights = (n.weights || []).filter(w => w.date !== today()).concat([{ date: today(), kg: s.weight, ts: Date.now() }]); }
          E.view = 'list'; X.save(); X.render(); X.toast('Ziele gespeichert.'); break;
        }
        case 'setup': E.view = 'setup'; X.render(); window.scrollTo(0, 0); break;
        case 'closeSetup': E.view = 'list'; X.render(); break;
        case 'prev': E.date = N.addDays(E.date, -1); X.render(); break;
        case 'next': E.date = N.addDays(E.date, 1); X.render(); break;
        case 'today': E.date = today(); X.render(); break;
        case 'add': E.meal = b.dataset.m; E.q = ''; E.online = null; E.onErr = null; X.modal(addModal()); break;
        case 'meal': E.meal = b.dataset.m; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); document.querySelector('#mbody h3').textContent = mealName(E.meal) + ' · ' + dayLabel(E.date); break;
        case 'meal2': E.meal = b.dataset.m; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); break;
        case 'online': onlineSearch(); break;
        case 'pick': { const f = findFood(b.dataset.fid); if (f) { E.editId = null; X.modal(amountModal(f)); } break; }
        case 'amt': { const v = +b.dataset.v; $('#eAmt').value = String(r1(v)).replace('.', ','); $('#eLive').innerHTML = live(E.sel, v); break; }
        case 'addEntry': if (addEntry(E.sel, X.num($('#eAmt').value))) { X.closeModal(); X.render(); X.toast(E.sel.n + ' eingetragen.'); } break;
        case 'saveEntry': if (addEntry(E.sel, X.num($('#eAmt').value), E.editId)) { E.editId = null; X.closeModal(); X.render(); } break;
        case 'delEntry': { const dy = day(E.date); dy.e = dy.e.filter(x => x.id !== E.editId); X.S().deleted = (X.S().deleted || []).concat([E.editId]).slice(-3000); cleanDay(E.date); E.editId = null; X.save(); X.closeModal(); X.render(); X.toast('Eintrag gelöscht.'); break; }
        case 'edit': {
          const e = (n.days[E.date] || { e: [] }).e.find(x => x.id === b.dataset.id); if (!e) return;
          E.editId = e.id; E.meal = e.m;
          if (!e.per || !e.g) { X.modal(quickModal(e)); return; }
          X.modal(amountModal({ id: e.fid, n: e.n, b: e.b, kcal: e.per.kcal, p: e.per.p, c: e.per.c, f: e.per.f, u: e.u, src: 'entry', sg: null }, e)); break;
        }
        case 'back': stopScan(); X.modal(addModal()); break;
        case 'copyY': { const y = (n.days[N.addDays(E.date, -1)] || { e: [] }).e.filter(e => e.m === b.dataset.m); const dy = day(E.date); y.forEach((e, i) => dy.e.push(Object.assign({}, e, { id: nid() + i, ts: Date.now() + i }))); X.save(); X.render(); X.toast(y.length + ' Einträge von gestern übernommen.'); break; }
        case 'water': { const dy = day(E.date); dy.w = Math.max(0, (dy.w || 0) + (+b.dataset.v)); dy.wts = Date.now(); cleanDay(E.date); X.save(); X.render(); break; }
        case 'saveWeight': { const kg = X.num($('#eWeight').value); if (!(kg >= 30 && kg <= 350)) { X.toast('Bitte ein Gewicht in kg eingeben.'); return; } n.weights = (n.weights || []).filter(w => w.date !== E.date).concat([{ date: E.date, kg: r1(kg), ts: Date.now() }]); X.save(); X.render(); X.toast('Gewicht eingetragen.'); break; }
        case 'delWeight': { n.weights = (n.weights || []).filter(w => w.date !== E.date).concat([{ date: E.date, kg: 0, ts: Date.now() }]); X.save(); X.render(); break; }
        case 'quick': E.editId = null; X.modal(quickModal()); break;
        case 'quickSave': {
          const k = Math.round(X.num($('#eqK').value) || 0); if (!(k > 0 && k < 10000)) { X.toast('Bitte Kalorien eingeben.'); return; }
          const dy = day(E.date), e = { id: E.editId || nid(), m: E.meal, n: ($('#eqN').value.trim() || 'Schnelleintrag').slice(0, 60), b: '', g: null, kcal: k, p: r1(X.num($('#eqP').value) || 0), c: r1(X.num($('#eqC').value) || 0), f: r1(X.num($('#eqF').value) || 0), ts: Date.now() };
          dy.e = dy.e.filter(x => x.id !== e.id).concat([e]); E.editId = null; X.save(); X.closeModal(); X.render(); X.toast('Eingetragen.'); break;
        }
        case 'custom': X.modal(customModal({ n: E.q })); break;
        case 'customSave': {
          const nm = $('#ecN').value.trim().slice(0, 60), k = X.num($('#ecK').value);
          if (!nm || !(k >= 0) || $('#ecK').value === '') { X.toast('Name und Kalorien sind Pflicht.'); return; }
          const code = $('#ecCode').value.replace(/\D/g, '').slice(0, 20);
          const f = { id: 'c:' + Date.now().toString(36), n: nm, b: $('#ecB').value.trim().slice(0, 40), kcal: Math.round(k), p: r1(X.num($('#ecP').value) || 0), c: r1(X.num($('#ecC').value) || 0), f: r1(X.num($('#ecF').value) || 0), sg: X.num($('#ecS').value) || null, sl: X.num($('#ecS').value) ? 'Portion' : null, u: $('#ecU').value, src: 'eigen', code };
          n.custom = [f, ...(n.custom || []).filter(x => !(code && x.code === code))]; X.save(); X.modal(amountModal(f)); break;
        }
        case 'scan': X.modal(scanModal()); startScan(); break;
        case 'codeGo': onCode($('#eCode').value); break;
        case 'applyKcal': { const k = +b.dataset.v; n.goals = N.applyKcal(n.goals, k, n.setup && n.setup.weight); n.goalsUpdated = Date.now(); X.save(); X.render(); X.toast('Kalorienziel auf ' + kc(k) + ' kcal angepasst.'); break; }
      }
    }
    function onInput(t) {
      if (t.id === 'eQ') onQuery(t.value);
      else if (t.id === 'eAmt' && E.sel) { const g = X.num(t.value) || 0; $('#eLive').innerHTML = live(E.sel, g); }
    }
    function onChange(t) { if (t.id === 'eShot' && t.files && t.files[0]) { stopScan(); decodePhoto(t.files[0]); } }
    function onSeg(b) { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }
    function status() { const n = nut(); if (!n.goals) return ''; const t = N.dayTotals(n.days[today()]); const l = n.goals.kcal - t.kcal; return (l >= 0 ? kc(l) + ' kcal übrig' : kc(-l) + ' kcal drüber'); }

    return { render, onClick, onInput, onChange, onSeg, stopScan, progressCard, drawWeight, coachItems, status, nut, onCode, _E: E };
  } };
})(window);
