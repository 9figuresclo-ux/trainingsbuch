/* Triple 4 – App */
(function () {
  'use strict';
  const D = window.TBData, C = window.TBCoach, Cl = window.TBCloud, NU = window.TBNutrition;
  const VERSION = '1.2.0';
  const KEY = 'trainingsbuch.v1';
  const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const WDL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const $ = s => document.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = C.fmt, num = C.num;
  const de = v => (v == null || v === '' ? '' : String(v).replace('.', ','));
  const short = s => { const d = C.pdate(s); return WD[(d.getDay() + 6) % 7] + ', ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.'; };
  const today = () => C.iso(new Date());
  const ago = t => { const m = Math.round((Date.now() - new Date(t).getTime()) / 6e4); if (m < 1) return 'gerade eben'; if (m < 60) return 'vor ' + m + ' min'; const h = Math.round(m / 60); if (h < 24) return 'vor ' + h + ' h'; const d = Math.round(h / 24); return d === 1 ? 'gestern' : 'vor ' + d + ' Tagen'; };

  // ---------- Zustand ----------
  const fresh = () => ({ v: 1, profile: null, plan: null, sessions: [], deleted: [], prLog: [], badges: {}, settings: { deload: false, cardioGoal: 0 }, settingsUpdated: 0, profileUpdated: 0, draft: null, nutrition: { setup: null, goals: null, goalsUpdated: 0, days: {}, weights: [], custom: [], recent: [] } });
  let S = fresh();
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(fresh(), JSON.parse(raw)); } catch (e) { /* leer */ }
  let storageOk = true;
  let Es = null;
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch (e) { storageOk = false; toast('Speichern auf dem Gerät fehlgeschlagen – Speicher voll?'); } }
  function save(opts) { persist(); if (!(opts && opts.local)) schedulePush(); }

  // UI-Zustand (nicht gespeichert)
  const U = { view: 'heute', progEx: null, histN: 15, wiz: null, start: 0, authMode: 'login', board: null, feed: null, friends: null, aiText: null, aiBusy: false, syncAt: null, syncErr: null, installEvt: null, pendingPlan: null, editPlan: false };

  // ---------- Hilfen ----------
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }
  function modal(html) { $('#mbody').innerHTML = html; $('#modal').hidden = false; const f = $('#mbody').querySelector('input,select,textarea,button'); if (f && !('ontouchstart' in window)) f.focus(); }
  function closeModal() { if (Es) Es.stopScan(); $('#modal').hidden = true; $('#mbody').innerHTML = ''; }
  const dayById = id => S.plan && S.plan.days.find(d => d.id === id);
  const sortedDays = () => S.plan ? S.plan.days.slice().sort((a, b) => a.wd - b.wd) : [];
  const sessDesc = () => S.sessions.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0)));
  const thisWeek = () => { const w = C.weekKey(new Date()); return S.sessions.filter(s => C.weekKey(s.date) === w); };
  const planUpdated = () => { S.plan.updated = Date.now(); save(); };
  const nid = () => 's-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; } }
  async function share(title, text, url) {
    if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (await copy(text + ' ' + url)) toast('Link kopiert – jetzt in WhatsApp & Co. einfügen.');
    else modal('<h3>Link teilen</h3><p class="note">Kopiere diesen Link:</p><textarea rows="3" readonly>' + esc(url) + '</textarea>');
  }

  // ---------- Icons ----------
  const I = {
    heute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8v8M3.5 10v4M18 8v8M20.5 10v4M6 12h12"/></svg>',
    fortschritt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 16l4-5 4 3 6-8"/></svg>',
    coach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z"/></svg>',
    essen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.2 1.2-3.5 3.8-3.5 7v4H17"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    freunde: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.6c2.6.1 4.4 1.7 5 4.4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>'
  };
  const TABS = [['heute', 'Training'], ['essen', 'Essen'], ['fortschritt', 'Fortschritt'], ['coach', 'Coach'], ['plan', 'Plan'], ['freunde', 'Freunde']];

  // =====================================================================
  // ONBOARDING & PLAN-ASSISTENT
  // =====================================================================
  function wizDefaults() { return { days: 5, level: 'fort', goal: 'muskel', cardio: '0', cardioType: 'incline-walk', step: 0, pick: null }; }
  function renderStart() {
    if (U.start === 0 && !(S.profile && S.profile.name)) {
      return `<section class="hero"><div class="brand">Triple 4</div><h2>Training &amp; Ernährung.<br>Smart getrackt.</h2>
      ${heroSvg()}
      <p class="lead">Plan wählen, Sätze eintragen, und der Coach sagt dir, wann du steigern kannst – für Kraft und Cardio.</p>
      <label class="f">Wie heißt du?<input id="stName" autocomplete="given-name" maxlength="40" placeholder="Vorname"></label>
      <div class="row" style="margin-top:12px"><button class="btn" data-act="startName">Los geht's</button>
      ${Cl.enabled ? '<button class="btn o" data-act="goLogin">Ich habe schon ein Konto</button>' : ''}</div></section>`;
    }
    return renderWizard(true);
  }
  function heroSvg() {
    return `<svg viewBox="0 0 420 120" aria-hidden="true"><rect x="0" y="54" width="420" height="12" rx="6" fill="currentColor" opacity=".9"/>
      ${[30, 64, 316, 350].map((x, i) => `<rect x="${x}" y="${i % 3 === 0 ? 10 : 22}" width="${i % 3 === 0 ? 30 : 24}" height="${i % 3 === 0 ? 100 : 76}" rx="6" fill="${i % 3 === 0 ? 'var(--red)' : 'currentColor'}" style="fill:${i % 3 === 0 ? 'var(--red)' : 'currentColor'}"/>`).join('')}
      <rect x="100" y="48" width="14" height="24" rx="3" fill="currentColor"/><rect x="306" y="48" width="14" height="24" rx="3" fill="currentColor"/>
      <text x="210" y="40" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="24" fill="currentColor">+2,5 KG</text></svg>`;
  }
  function renderWizard(onboarding) {
    const w = U.wiz = U.wiz || wizDefaults();
    const pb = (k, v, label, sub) => `<button aria-pressed="${String(w[k]) === String(v)}" data-wiz="${k}" data-val="${esc(v)}">${label}${sub ? '<small>' + sub + '</small>' : ''}</button>`;
    const recs = D.recommend(w);
    const shared = U.pendingPlan ? `<div class="card"><h3>Geteilter Plan</h3><p>${esc(U.pendingPlan.name)} · ${U.pendingPlan.days.length} Tage</p><button class="btn" data-act="takeShared">Diesen Plan übernehmen</button></div>` : '';
    const card = (t, i) => {
      const p = D.buildPlan(t, w); const gaps = C.gaps(p);
      return `<div class="card"><div class="row sb"><h3>${esc(t.name)}</h3>${i === 0 ? '<span class="pill up">Empfohlen</span>' : ''}</div>
        <p class="note">${esc(t.desc)}</p>
        <p class="note">${p.days.slice().sort((a, b) => a.wd - b.wd).map(d => WD[d.wd] + ' ' + esc(d.name)).join(' · ')}</p>
        <p class="note ${gaps.length ? 'bad' : 'good'}">${gaps.length ? 'Nicht 2×: ' + gaps.map(m => D.MUSCLES[m].n).join(', ') : '✓ Jeder Hauptmuskel 2× pro Woche'}</p>
        <div class="row"><button class="btn" data-act="pickTpl" data-id="${t.id}">Plan übernehmen</button><button class="btn g s" data-act="previewTpl" data-id="${t.id}">Übungen ansehen</button></div></div>`;
    };
    return `${onboarding ? '<h2>Dein Plan</h2><p class="lead">Ein paar Fragen, dann schlage ich dir bewährte Pläne vor. Alles lässt sich danach anpassen.</p>' : '<div class="row sb"><h2>Neuen Plan wählen</h2><button class="btn g s" data-act="wizClose">Abbrechen</button></div><p class="lead">Dein Trainingsverlauf bleibt erhalten.</p>'}
      ${shared}
      <div class="card"><b>Wie oft pro Woche?</b><div class="opts">${[2, 3, 4, 5, 6].map(n => pb('days', n, n + '× pro Woche')).join('')}</div>
      <b>Erfahrung</b><div class="opts">${pb('level', 'anf', 'Einsteiger', 'unter 1 Jahr')}${pb('level', 'fort', 'Fortgeschritten', '1+ Jahre')}</div>
      <b>Ziel</b><div class="opts">${pb('goal', 'muskel', 'Muskelaufbau')}${pb('goal', 'kraft', 'Kraft')}${pb('goal', 'fit', 'Fitness & Abnehmen')}</div>
      <b>Cardio dazu?</b><div class="opts">${pb('cardio', '0', 'Kein Cardio')}${pb('cardio', '2x20', '2× 20 min')}${pb('cardio', '3x30', '3× 30 min')}</div>
      ${w.cardio !== '0' ? `<label class="f">Cardio-Gerät<select data-wizsel="cardioType">${D.LIB.filter(e => e.type === 'cardio').map(e => `<option value="${e.k}" ${e.k === w.cardioType ? 'selected' : ''}>${esc(e.n)}</option>`).join('')}</select></label>` : ''}
      </div>
      <h3 style="margin:18px 0 8px">Vorschläge für dich</h3>
      ${recs.slice(0, 3).map(card).join('')}
      <details><summary>Weitere Vorlagen</summary>${recs.slice(3).map((t) => card(t, 9)).join('')}</details>
      <div class="card flat"><b>Lieber selbst bauen?</b><p class="note">Starte mit einem leeren Plan und füge Tage und Übungen aus der Bibliothek hinzu.</p><button class="btn g" data-act="emptyPlan">Leeren Plan anlegen</button></div>`;
  }
  function applyPlan(plan, src) {
    const fromNothing = !S.plan;
    S.plan = plan; S.plan.updated = Date.now();
    if (U.wiz) { S.profile = Object.assign({}, S.profile, { goal: U.wiz.goal, level: U.wiz.level }); S.profileUpdated = Date.now(); }
    if (U.wiz && U.wiz.cardio !== '0' && !S.settings.cardioGoal) { S.settings.cardioGoal = U.wiz.cardio === '3x30' ? 90 : 40; S.settingsUpdated = Date.now(); }
    S.draft = null; U.wiz = null; U.pendingPlan = src === 'shared' ? null : U.pendingPlan;
    save(); closeModal();
    toast(fromNothing ? 'Plan steht – los geht\'s!' : 'Neuer Plan aktiv.');
    go('heute');
  }

  // =====================================================================
  // HEUTE
  // =====================================================================
  function ensureDraft() {
    const ok = S.draft && dayById(S.draft.day);
    if (!ok) { const nd = C.nextDay(S) || sortedDays()[0]; S.draft = { day: nd ? nd.id : null, date: today(), note: '', vals: {}, editId: null }; persist(); }
    return S.draft;
  }
  function renderHeute() {
    if (!S.plan || !S.plan.days.length) return '<div class="empty">Dein Plan hat noch keine Tage. <a href="#plan">Plan bearbeiten</a></div>';
    const dr = ensureDraft(); const d = dayById(dr.day);
    const done = new Set(thisWeek().map(s => s.day));
    const dl = C.deloadAdvice(S);
    const deload = !!S.settings.deload;
    let banner = '';
    if (U.installEvt && !S.installHint) banner += `<div class="banner"><h3>Als App installieren</h3><p>Triple 4 auf den Home-Bildschirm – startet wie eine echte App, auch offline.</p><div class="row"><button class="btn" data-act="install">Installieren</button><button class="btn g s" data-act="hideInstall">Später</button></div></div>`;
    if (deload) banner += `<div class="banner warn"><h3>Deload-Woche aktiv</h3><p>Weniger Sätze, ~10 % leichter. Die Vorschläge sind schon angepasst.</p><button class="btn g s" data-act="deloadOff">Deload beenden</button></div>`;
    else if (dl.due) banner += `<div class="banner warn"><h3>Zeit für eine Deload-Woche</h3><p>${esc(dl.why.join(', '))}.</p><div class="row"><button class="btn" data-act="deloadOn">Deload starten</button><a class="btn g s" href="#coach">Mehr im Coach</a></div></div>`;
    if (S.pendingInvite && Cl.enabled && !Cl.user) banner += `<div class="banner"><h3>Einladung erhalten</h3><p>Melde dich an, um deinen Freund hinzuzufügen.</p><a class="btn" href="#freunde">Zu Freunde</a></div>`;
    const cards = d.ex.map((ex, i) => ex.type === 'cardio' ? cardioCard(ex, i, dr, deload) : strengthCard(ex, i, dr, deload)).join('');
    return `${banner}
      <div class="chips" role="group" aria-label="Trainingstag">${sortedDays().map(x => `<button aria-pressed="${x.id === d.id}" data-day="${x.id}"><b>${esc(x.name)}</b><small class="${done.has(x.id) ? 'good' : ''}">${WD[x.wd]}${done.has(x.id) ? ' · erledigt ✓' : ''}</small></button>`).join('')}</div>
      <div class="row" style="margin-bottom:12px"><label class="f" style="max-width:200px">Datum<input type="date" id="dDate" value="${esc(dr.date)}"></label>
      ${dr.editId ? '<span class="pill info">Bearbeitest ein gespeichertes Training</span><button class="btn g s" data-act="cancelEdit">Abbrechen</button>' : ''}</div>
      ${d.ex.length ? cards : '<div class="empty">Dieser Tag hat noch keine Übungen. <a href="#plan">Übungen hinzufügen</a></div>'}
      <label class="f">Notiz (optional)<textarea id="dNote" rows="2" maxlength="500" placeholder="z. B. schlecht geschlafen, Schulter gezwickt …">${esc(dr.note)}</textarea></label>
      <div class="save"><button class="btn" data-act="saveWorkout">${dr.editId ? 'Änderungen speichern' : 'Training speichern'}</button><span class="note">Leere Sätze werden ignoriert · grauer Wert = Vorschlag</span></div>`;
  }
  function feelSeg(ex, v) {
    return `<div class="feel">Wie war's?<div class="seg" role="group">${['leicht', 'ok', 'hart'].map(f => `<button aria-pressed="${v.feel === f}" data-feel="${ex.id}" data-val="${f}">${f === 'leicht' ? 'Leicht' : f === 'ok' ? 'Passt' : 'Hart'}</button>`).join('')}</div></div>`;
  }
  const tempoTxt = t => { const p = []; if (t.n) p.push(t.n + ' s ablassen'); if (t.hn) p.push(t.hn + ' s halten in der Dehnung'); if (t.p) p.push(t.p + ' s hochdrücken'); if (t.hp) p.push(t.hp + ' s halten oben'); return p.join(' · '); };
  function head(ex, i) {
    return `<header><span class="num">${i + 1}</span><div class="grow"><h3>${esc(ex.n)}</h3><p class="meta">${ex.v ? esc(ex.v) + ' · ' : ''}${ex.type === 'cardio' ? 'Ziel ' + (ex.target ? ex.target.min + '–' + ex.target.max : 20) + ' min' : ex.s + ' ' + (ex.s > 1 ? 'Sätze' : 'Satz')}</p>
      <div>${ex.m.map(m => `<span class="tag">${esc(D.MUSCLES[m] ? D.MUSCLES[m].n : m)}</span>`).join('')}${ex.a ? '<span class="tag a">Ergänzung</span>' : ''}</div></div></header>`;
  }
  function info(ex) { const tt = tempoTxt(ex.t || {}); return ex.d || tt ? `<details><summary>Technik${tt ? ' & Tempo' : ''}</summary>${tt ? '<p><b>Tempo:</b> ' + esc(tt) + '</p>' : ''}<p>${esc(ex.d)}</p></details>` : ''; }
  function strengthCard(ex, i, dr, deload) {
    const sg = C.suggestStrength(ex, S.sessions, { deload, skipId: dr.editId });
    const v = dr.vals[ex.id] || {}; const vs = v.s || [];
    const last = sg.last ? 'Letztes Mal (' + short(sg.last.date) + '): ' + sg.last.e.s.map(x => (x.kg ? fmt(x.kg) + ' kg × ' : '') + x.r).join(' · ') : 'Noch keine Einträge.';
    const rows = Array.from({ length: sg.sets }, (_, j) => {
      const r = ex.r[j] || ex.r[ex.r.length - 1]; const sv = vs[j] || {};
      const ph = sg.kg[j] != null ? fmt(sg.kg[j]) : (ex.type === 'bw' ? '—' : 'kg');
      const rp = sg.reps[j] != null ? String(sg.reps[j]) : 'Wdh';
      return `<div class="set"><span class="sl">S${j + 1}<small>${esc(C.rlabel(r))}</small></span>
        <input aria-label="Satz ${j + 1} Gewicht kg" inputmode="decimal" placeholder="${esc(ph)}" data-ex="${ex.id}" data-i="${j}" data-f="kg" value="${esc(sv.kg || '')}">
        <span class="x">×</span>
        <input aria-label="Satz ${j + 1} Wiederholungen" inputmode="numeric" placeholder="${esc(rp)}" data-ex="${ex.id}" data-i="${j}" data-f="r" value="${esc(sv.r || '')}"></div>`;
    }).join('');
    return `<article class="ex${ex.a ? ' add' : ''}">${head(ex, i)}
      <div class="tip"><span class="pill ${sg.cls}">${esc(sg.txt)}</span>${sg.kg.some(x => x != null) ? `<button class="btn g s" data-act="fill" data-ex="${ex.id}">Vorschlag eintragen</button>` : ''}</div>
      <p class="last">${esc(last)}</p><div class="sets">${rows}</div>${feelSeg(ex, v)}${info(ex)}</article>`;
  }
  function cardioCard(ex, i, dr, deload) {
    const sg = C.suggestCardio(ex, S.sessions, { deload, skipId: dr.editId });
    const v = dr.vals[ex.id] || {}; const c = v.cardio || {};
    const last = sg.last ? 'Letztes Mal (' + short(sg.last.date) + '): ' + sg.last.e.cardio.min + ' min' + (sg.last.e.cardio.km ? ' · ' + de(sg.last.e.cardio.km) + ' km' : '') + (sg.last.e.cardio.lvl ? ' · ' + de(sg.last.e.cardio.lvl) + ' ' + (ex.lvl || '') : '') : 'Noch keine Einträge.';
    return `<article class="ex cardio">${head(ex, i)}
      <div class="tip"><span class="pill ${sg.cls}">${esc(sg.txt)}</span><button class="btn g s" data-act="fillC" data-ex="${ex.id}">Vorschlag eintragen</button></div>
      <p class="last">${esc(last)}</p>
      <div class="cgrid"><label class="f">Minuten<input inputmode="numeric" placeholder="${esc(sg.min)}" data-ex="${ex.id}" data-c="min" value="${esc(c.min || '')}"></label>
      <label class="f">Distanz km<input inputmode="decimal" placeholder="optional" data-ex="${ex.id}" data-c="km" value="${esc(c.km || '')}"></label>
      <label class="f">${esc(ex.lvl || 'Stufe')}<input inputmode="decimal" placeholder="${esc(sg.lvl || 'optional')}" data-ex="${ex.id}" data-c="lvl" value="${esc(c.lvl || '')}"></label></div>
      ${feelSeg(ex, v)}${info(ex)}</article>`;
  }

  async function saveWorkout() {
    const dr = S.draft, d = dayById(dr.day);
    if (!d) return;
    const ex = [];
    d.ex.forEach(e => {
      const v = dr.vals[e.id] || {};
      if (e.type === 'cardio') {
        const min = Math.round(num(v.cardio && v.cardio.min) || 0);
        if (min > 0 && min < 1000) ex.push({ k: e.k, n: e.n, s: [], cardio: { min, km: num(v.cardio.km) || 0, lvl: v.cardio.lvl ? String(v.cardio.lvl).slice(0, 10) : '' }, feel: v.feel || null });
        return;
      }
      const s = (v.s || []).map(x => ({ kg: Math.max(0, Math.min(1000, num(x && x.kg) || 0)), r: Math.max(0, Math.min(500, Math.round(num(x && x.r) || 0))) })).filter(x => x.r > 0);
      if (s.length) ex.push({ k: e.k, n: e.n, s, feel: v.feel || null });
    });
    if (!ex.length) { toast('Trag mindestens einen Satz (Wdh) oder Cardio-Minuten ein.'); return; }
    const isEdit = !!dr.editId;
    const old = isEdit ? S.sessions.find(s => s.id === dr.editId) : null;
    const sess = { id: dr.editId || nid(), date: dr.date || today(), day: d.id, dayName: d.name, ts: old ? old.ts : Date.now(), note: (dr.note || '').slice(0, 500), deload: !!S.settings.deload, ex };
    S.sessions = S.sessions.filter(s => s.id !== sess.id).concat([sess]);
    S.prLog = (S.prLog || []).filter(p => p.sid !== sess.id);
    const prs = C.findPRs(sess, S.sessions);
    prs.forEach(p => S.prLog.push(Object.assign({ id: sess.id + ':' + p.k + ':' + p.kind, sid: sess.id, date: sess.date }, p)));
    const nb = C.newBadges(S); nb.forEach(b => { S.badges[b.id] = sess.date; });
    S.draft = null; ensureDraft();
    save();
    const vol = C.sessVol(sess), cmin = C.sessCardio(sess), sets = ex.reduce((a, e) => a + e.s.length, 0);
    if (Cl.user && !isEdit) {
      cloudSafe(() => Cl.post('workout', { day: d.name, sets, vol: Math.round(vol), cardio: cmin, prs: prs.slice(0, 5).map(p => p.n + ': ' + p.val) }));
      nb.forEach(b => cloudSafe(() => Cl.post('badge', { n: b.n, d: b.d })));
    }
    if (Cl.user) cloudSafe(pushWeek);
    const nd = C.nextDay(S);
    modal(`<div class="celebrate"><span class="big">${prs.length ? 'Neuer Rekord!' : 'Stark!'}</span>
      <p>${esc(d.name)} gespeichert · ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}${vol ? ' · ' + fmt(Math.round(vol)) + ' kg Volumen' : ''}${cmin ? ' · ' + cmin + ' min Cardio' : ''}</p></div>
      ${prs.length ? '<div class="card"><h3>Persönliche Rekorde</h3>' + prs.map(p => `<p><b>${esc(p.n)}</b> – ${esc(p.kind)}: ${esc(p.val)}</p>`).join('') + '</div>' : ''}
      ${nb.length ? '<div class="card"><h3>Neue Abzeichen</h3>' + nb.map(b => `<p><b>${esc(b.n)}</b> – ${esc(b.d)}</p>`).join('') + '</div>' : ''}
      <p class="note">${nd ? 'Nächstes Training laut Plan: <b>' + esc(nd.name) + '</b>. Die Gewichtsvorschläge dafür sind schon berechnet.' : 'Alle Einheiten dieser Woche erledigt. Erholung ist Teil des Trainings.'}</p>
      <button class="btn w" data-act="closeModal">Weiter</button>`);
    render();
  }

  // =====================================================================
  // FORTSCHRITT
  // =====================================================================
  function series(k) {
    return C.history(S.sessions, k).map(h => ({ date: h.date, top: C.entTop(h.e), e1: C.entE1(h.e), reps: C.entReps(h.e), min: h.e.cardio ? h.e.cardio.min : 0, cardio: !!h.e.cardio, s: h.e }));
  }
  function metricOf(sr) { return sr.some(x => x.cardio) ? 'min' : sr.every(x => !x.top) ? 'reps' : 'e1'; }
  function renderFortschritt() {
    const target = S.plan ? S.plan.days.length : 3;
    const streak = C.streak(S.sessions, target);
    const bw = C.byWeek(S.sessions);
    const weeks = []; let d = C.weekStart(new Date()); for (let i = 0; i < 8; i++) { weeks.unshift(C.iso(d)); d = C.addDays(d, -7); }
    const wv = weeks.map(w => ({ w, n: (bw[w] || []).length, v: (bw[w] || []).reduce((a, s) => a + C.sessVol(s), 0) }));
    const mx = Math.max(1, ...wv.map(x => x.v));
    const wvol = wv[wv.length - 1].v;
    let html = `<h2>Fortschritt</h2>
      <div class="kpis"><div class="kpi"><small>Trainings</small><span class="big">${S.sessions.length}</span></div>
      <div class="kpi"><small>Wochen-Serie</small><span class="big">${streak}</span></div>
      <div class="kpi"><small>Rekorde</small><span class="big">${(S.prLog || []).length}</span></div>
      <div class="kpi"><small>Volumen diese Woche</small><span class="big">${fmt(Math.round(wvol / 100) / 10)} t</span></div></div>
      <div class="card"><b>Volumen pro Woche</b> <span class="note">(kg × Wdh, letzte 8 Wochen)</span>
      <div class="bars">${wv.map((x, i) => `<div class="${i === 7 ? 'cur' : ''}" title="${fmt(Math.round(x.v))} kg · ${x.n} Einheiten"><span>${x.n || ''}</span><span class="col"><i style="height:${Math.round(x.v / mx * 100)}%"></i></span><span>${x.w.slice(8, 10)}.${x.w.slice(5, 7)}.</span></div>`).join('')}</div>
      <p class="note">Zahl über dem Balken = Einheiten. Grüner Balken = diese Woche.</p></div>` + Es.progressCard();
    const keys = [...new Set(S.sessions.flatMap(s => (s.ex || []).map(x => x.k)))];
    if (!keys.length) return html + '<div class="empty">Sobald du dein erstes Training speicherst, siehst du hier deine Steigerungen.</div>';
    const ov = keys.map(k => { const sr = series(k), m = metricOf(sr), a = sr[0][m], b = sr[sr.length - 1][m]; return { k, n: sr.length, a, b, m, p: a ? (b - a) / a * 100 : 0, last: sr[sr.length - 1].date }; })
      .sort((x, y) => (y.last > x.last ? 1 : y.last < x.last ? -1 : y.p - x.p));
    if (!U.progEx || !keys.includes(U.progEx)) U.progEx = ov.slice().sort((a, b) => b.n - a.n)[0].k;
    const sr = series(U.progEx), m = metricOf(sr), f = sr[0], l = sr[sr.length - 1];
    const ch = f[m] ? (l[m] - f[m]) / f[m] * 100 : 0, best = Math.max(...sr.map(x => x[m]));
    const unit = m === 'min' ? ' min' : m === 'reps' ? ' Wdh' : ' kg';
    U.chart = { sr, m };
    html += `<div class="card"><label class="f">Übung<select id="exSel">${ov.map(o => `<option value="${esc(o.k)}" ${o.k === U.progEx ? 'selected' : ''}>${esc(C.nameOf(S, o.k))}</option>`).join('')}</select></label>
      <div class="kpis"><div class="kpi"><small>Seit Start</small><span class="big ${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? '+' : ''}${fmt(Math.round(ch))} %</span></div>
      <div class="kpi"><small>${m === 'e1' ? 'Bestes 1RM (geschätzt)' : 'Bestwert'}</small><span class="big">${fmt(Math.round(best * 10) / 10)}${unit}</span></div>
      <div class="kpi"><small>${m === 'e1' ? 'Letzter schwerster Satz' : 'Zuletzt'}</small><span class="big">${m === 'e1' ? fmt(l.top) + ' kg' : fmt(l[m]) + unit}</span></div>
      <div class="kpi"><small>Einheiten</small><span class="big">${sr.length}</span></div></div>
      <div class="legend"><span><i></i>${m === 'e1' ? 'Geschätztes 1RM' : m === 'min' ? 'Minuten' : 'Wdh gesamt'}</span>${m === 'e1' ? '<span><i class="k"></i>Schwerster Satz</span>' : ''}</div>
      <div class="fig"><svg id="chart" role="img" aria-label="Verlauf"></svg></div>
      ${C.plateau(S.sessions, U.progEx) ? '<p class="pill warn">Plateau: seit 3 Einheiten kein neuer Bestwert. Tipp: Wdh-Bereich wechseln oder Variante tauschen.</p>' : ''}</div>
      <div class="card scroll"><b>Alle Übungen</b><table><thead><tr><th>Übung</th><th class="r">Einh.</th><th class="r">Start</th><th class="r">Jetzt</th><th class="r">Δ</th></tr></thead><tbody>
      ${ov.map(o => `<tr><td class="wrap"><a href="#fortschritt" data-act="pickEx" data-k="${esc(o.k)}">${esc(C.nameOf(S, o.k))}</a></td><td class="r">${o.n}</td><td class="r">${fmt(Math.round(o.a))}</td><td class="r">${fmt(Math.round(o.b))}</td><td class="r ${o.p > 0 ? 'good' : o.p < 0 ? 'bad' : ''}">${o.p > 0 ? '+' : ''}${fmt(Math.round(o.p))} %</td></tr>`).join('')}
      </tbody></table><p class="note">Kraft: geschätztes 1RM (Epley). Ohne Gewicht: Wdh. Cardio: Minuten.</p></div>`;
    const L = sessDesc();
    html += `<h3 style="margin:18px 0 8px">Verlauf</h3>` + L.slice(0, U.histN).map(s => {
      const sets = (s.ex || []).reduce((a, x) => a + x.s.length, 0), v = C.sessVol(s), cm = C.sessCardio(s);
      return `<div class="card"><div class="row sb"><div><h3>${esc(s.dayName || (dayById(s.day) || {}).name || 'Training')}${s.deload ? ' <span class="tag">Deload</span>' : ''}</h3><p class="meta">${esc(short(s.date))} · ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}${v ? ' · ' + fmt(Math.round(v)) + ' kg' : ''}${cm ? ' · ' + cm + ' min Cardio' : ''}</p></div>
        <div class="row"><button class="btn g s" data-act="editS" data-id="${esc(s.id)}">Bearbeiten</button><button class="btn g s" data-act="delS" data-id="${esc(s.id)}">Löschen</button></div></div>
        ${s.note ? '<p class="note">' + esc(s.note) + '</p>' : ''}
        <details><summary>Details</summary>${(s.ex || []).map(x => `<p><b>${esc(C.nameOf(S, x.k))}:</b> ${x.cardio ? esc(x.cardio.min + ' min' + (x.cardio.km ? ' · ' + de(x.cardio.km) + ' km' : '') + (x.cardio.lvl ? ' · Stufe ' + de(x.cardio.lvl) : '')) : x.s.map(y => esc((y.kg ? fmt(y.kg) + ' kg × ' : '') + y.r)).join(' · ')}${x.feel ? ' <span class="tag">' + esc(x.feel) + '</span>' : ''}</p>`).join('')}</details></div>`;
    }).join('') + (L.length > U.histN ? '<button class="btn g w" data-act="more">Mehr anzeigen</button>' : '');
    return html;
  }
  let ro = null;
  const acc = () => getComputedStyle(document.documentElement).getPropertyValue('--red').trim() || '#C6F432';
  function drawChart() {
    const s = $('#chart'); if (!s || !U.chart) return; const W = s.clientWidth, H = s.clientHeight; if (!W) return;
    const { sr, m } = U.chart; const vals = sr.flatMap(x => m === 'e1' ? [x.e1, x.top] : [x[m]]);
    let lo = Math.min(...vals), hi = Math.max(...vals); if (lo === hi) { lo -= 5; hi += 5; } const p = (hi - lo) * 0.12; lo = Math.max(0, lo - p); hi += p;
    const L = 42, R = 12, T = 12, B = 26;
    const X = i => sr.length < 2 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (sr.length - 1);
    const Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const ink = getComputedStyle(document.body).color;
    const line = (f, c, dash) => `<polyline fill="none" stroke="${c}" stroke-width="2.5" ${dash ? 'stroke-dasharray="5 5" opacity=".5"' : ''} points="${sr.map((x, i) => X(i) + ',' + Y(x[f])).join(' ')}"/>` + sr.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x[f])}" r="${dash ? 3 : 4}" fill="${c}" ${dash ? 'opacity=".5"' : ''}><title>${esc(short(x.date))}: ${fmt(Math.round(x[f] * 10) / 10)}</title></circle>`).join('');
    const ticks = [lo, (lo + hi) / 2, hi].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${ink}" opacity=".12"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="${ink}" opacity=".6">${fmt(Math.round(v))}</text>`).join('');
    const xl = `<text x="${X(0)}" y="${H - 6}" font-size="12" fill="${ink}" opacity=".6" text-anchor="${sr.length < 2 ? 'middle' : 'start'}">${esc(short(sr[0].date))}</text>` + (sr.length > 1 ? `<text x="${X(sr.length - 1)}" y="${H - 6}" font-size="12" fill="${ink}" opacity=".6" text-anchor="end">${esc(short(sr[sr.length - 1].date))}</text>` : '');
    s.innerHTML = ticks + xl + (m === 'e1' ? line('top', ink, 1) + line('e1', acc()) : line(m, acc()));
  }

  // =====================================================================
  // COACH
  // =====================================================================
  function renderCoach() {
    const rep = C.report(S); const dl = C.deloadAdvice(S);
    const st = C.muscleStats(S.plan, S.sessions); const days = sortedDays();
    const have = S.badges || {};
    const aiAvail = Cl.enabled && Cl.ai;
    return `<h2>Coach</h2><p class="lead">Dein Wochenreport – automatisch aus deinen Einträgen berechnet.</p>
      <ul class="rep">${rep.concat(Es.coachItems()).map(r => `<li class="${r.t}">${esc(r.x)}${r.adjust ? ` <button class="btn s" style="margin-top:6px" data-e="applyKcal" data-v="${r.adjust}">Auf ${fmt(r.adjust)} kcal anpassen</button>` : ''}</li>`).join('')}</ul>
      <div class="card" style="margin-top:14px"><h3>Erholung & Deload</h3>
      <p class="note">${dl.weeks} Woche(n) am Stück trainiert. Eine Deload-Woche (weniger Sätze, ~10 % leichter) alle 6–8 Wochen hilft, Ermüdung abzubauen.</p>
      ${S.settings.deload ? '<button class="btn" data-act="deloadOff">Deload-Woche beenden</button>' : `<button class="btn ${dl.due ? '' : 'g'}" data-act="deloadOn">Deload-Woche starten</button>`}</div>
      <div class="card"><h3>KI-Coach</h3><p class="note">Lass deinen Verlauf von einer KI analysieren: Gewichte, Cardio, Plateaus, Erholung.</p>
      ${aiAvail ? (Cl.user ? `<button class="btn" data-act="askAI" ${U.aiBusy ? 'disabled' : ''}>${U.aiBusy ? 'Analysiere …' : 'KI-Analyse starten'}</button>` : '<p class="note">Für die eingebaute KI-Analyse bitte unter <a href="#freunde">Freunde</a> anmelden.</p>') : ''}
      ${U.aiText ? `<div class="ai">${esc(U.aiText)}</div>` : ''}
      <p class="note" style="margin-top:10px">${aiAvail ? 'Oder kostenlos' : 'Kostenlos'} mit deinem eigenen KI-Konto: Analyse-Text kopieren und im Chat einfügen.</p>
      <div class="row"><button class="btn g" data-act="aiExt" data-to="claude">Mit Claude besprechen</button><button class="btn g" data-act="aiExt" data-to="chatgpt">Mit ChatGPT besprechen</button><button class="btn o s" data-act="aiCopy">Nur kopieren</button></div></div>
      <div class="card scroll"><h3>Muskeln pro Woche</h3><table><thead><tr><th>Muskel</th>${days.map(d => `<th class="c">${WD[d.wd]}</th>`).join('')}<th class="r">Sätze</th><th class="c">Plan</th><th class="c">Diese Woche</th></tr></thead><tbody>
      ${Object.keys(D.MUSCLES).filter(m => m !== 'cardio' && (D.MUSCLES[m].core || st[m].days.size)).map(m => { const x = st[m], f = x.days.size; const ok = f >= 2 || !D.MUSCLES[m].core; return `<tr><td>${esc(D.MUSCLES[m].n)}</td>${days.map(d => `<td class="c">${x.by[d.id] ? `<span class="dot">${x.by[d.id]}</span>` : ''}</td>`).join('')}<td class="r">${x.sets}</td><td class="c ${ok ? 'good' : 'bad'}"><b>${f}×</b></td><td class="c">${x.done.size}×</td></tr>`; }).join('')}
      </tbody></table><p class="note">Zahl = direkte Sätze am Tag. Ziel: jeder Hauptmuskel 2× pro Woche, ca. 10–20 Sätze.</p></div>
      <div class="card"><h3>Abzeichen</h3><div class="badges">${C.BADGES.map(b => `<div class="badge ${have[b[0]] ? 'on' : ''}"><b>${esc(b[1])}</b><small>${esc(b[2])}${have[b[0]] ? ' · ' + esc(short(have[b[0]])) : ''}</small></div>`).join('')}</div></div>`;
  }
  function aiText() { const t = C.aiPrompt(S); const n = NU.aiSummary(S.nutrition); return n ? t + '\n\n' + n : t; }
  async function askAI() {
    U.aiBusy = true; render();
    try { const r = await Cl.askAI(aiText()); U.aiText = r.text + (r.left != null ? '\n\n(Heute noch ' + r.left + ' Analysen frei.)' : ''); }
    catch (e) { U.aiText = null; toast(e.message); }
    U.aiBusy = false; render();
  }

  // =====================================================================
  // PLAN
  // =====================================================================
  function renderPlan() {
    if (U.wiz) return renderWizard(false);
    if (!S.plan) return renderWizard(true);
    const gaps = C.gaps(S.plan);
    const days = sortedDays();
    return `<div class="row sb"><h2>Plan</h2><div class="row"><button class="btn g s" data-act="sharePlan">Teilen</button><button class="btn g s" data-act="newPlan">Neuer Plan</button></div></div>
      ${U.pendingPlan ? `<div class="banner"><h3>Plan von einem Freund</h3><p>${esc(U.pendingPlan.name)} · ${U.pendingPlan.days.length} Tage</p><div class="row"><button class="btn" data-act="takeShared">Übernehmen</button><button class="btn g s" data-act="dropShared">Ignorieren</button></div></div>` : ''}
      <label class="f">Name des Plans<input id="planName" maxlength="60" value="${esc(S.plan.name)}"></label>
      <p class="note ${gaps.length ? 'bad' : 'good'}">${gaps.length ? 'Noch nicht 2× pro Woche: ' + gaps.map(m => D.MUSCLES[m].n).join(', ') : '✓ Jeder Hauptmuskel wird 2× pro Woche trainiert.'}</p>
      ${days.map(d => `<div class="plday"><div class="row">
        <input class="grow" style="flex:1 1 140px" aria-label="Name des Tags" data-dayname="${d.id}" maxlength="30" value="${esc(d.name)}">
        <select style="width:auto" aria-label="Wochentag" data-daywd="${d.id}">${WDL.map((w, i) => `<option value="${i}" ${i === d.wd ? 'selected' : ''}>${w}</option>`).join('')}</select>
        <button class="mini del" aria-label="Tag löschen" data-act="delDay" data-id="${d.id}">✕</button></div>
        ${d.ex.map((e, i) => `<div class="plex"><div class="grow"><b>${esc(e.n)}</b><span class="note">${e.type === 'cardio' ? (e.target ? e.target.min + '–' + e.target.max : 20) + ' min Cardio' : e.s + ' × ' + e.r.map(C.rlabel).join(' / ')}${e.a ? ' · Ergänzung' : ''}</span></div>
          <button class="mini" aria-label="nach oben" data-act="mvEx" data-d="${d.id}" data-i="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="mini" aria-label="nach unten" data-act="mvEx" data-d="${d.id}" data-i="${i}" data-dir="1" ${i === d.ex.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="mini" aria-label="bearbeiten" data-act="editEx" data-d="${d.id}" data-i="${i}">✎</button>
          <button class="mini del" aria-label="entfernen" data-act="delEx" data-d="${d.id}" data-i="${i}">✕</button></div>`).join('')}
        <button class="btn g s" style="margin-top:8px" data-act="addEx" data-d="${d.id}">+ Übung</button></div>`).join('')}
      <button class="btn o w" data-act="addDay">+ Trainingstag hinzufügen</button>
      <p class="note" style="margin-top:12px">Änderungen werden sofort gespeichert. Dein Verlauf bleibt erhalten, auch wenn du Übungen entfernst.</p>`;
  }
  function libModal(dayId, q) {
    q = (q || '').toLowerCase();
    const groups = {};
    D.LIB.filter(e => !q || e.n.toLowerCase().includes(q) || e.m.some(m => D.MUSCLES[m].n.toLowerCase().includes(q))).forEach(e => { const g = e.type === 'cardio' ? 'Cardio' : D.MUSCLES[e.m[0]].n; (groups[g] = groups[g] || []).push(e); });
    const body = Object.keys(groups).map(g => `<h3 style="margin-top:12px">${esc(g)}</h3>` + groups[g].map(e => `<div class="libitem"><div><b>${esc(e.n)}</b><div class="note">${e.m.map(m => esc(D.MUSCLES[m].n)).join(', ')}</div></div><button class="btn g s" data-act="libAdd" data-d="${dayId}" data-k="${e.k}">Hinzufügen</button></div>`).join('')).join('') || '<p class="note">Nichts gefunden.</p>';
    return `<h3>Übung hinzufügen</h3><label class="f">Suchen<input id="libQ" data-d="${dayId}" value="${esc(q)}" placeholder="z. B. Rudern, Brust, Laufband"></label>
      <div class="card flat" style="margin-top:10px"><b>Eigene Übung</b><div class="row" style="margin-top:6px"><input id="customN" class="grow" maxlength="50" placeholder="Name der Übung"><button class="btn s" data-act="customAdd" data-d="${dayId}">Anlegen</button></div></div>
      <div id="libList">${body}</div>`;
  }
  function exEditModal(dayId, i) {
    const e = dayById(dayId).ex[i];
    if (e.type === 'cardio') {
      return `<h3>${esc(e.n)}</h3><label class="f">Name<input id="eeN" maxlength="50" value="${esc(e.n)}"></label>
        <div class="cgrid" style="margin-top:8px"><label class="f">Start-Minuten<input id="eeMin" inputmode="numeric" value="${e.target ? e.target.min : 20}"></label><label class="f">Ziel-Minuten<input id="eeMax" inputmode="numeric" value="${e.target ? e.target.max : 45}"></label><label class="f">Intensität (Einheit)<input id="eeLvl" maxlength="14" value="${esc(e.lvl || '')}"></label></div>
        <label class="f" style="margin-top:8px">Hinweis<textarea id="eeD" rows="3" maxlength="600">${esc(e.d)}</textarea></label>
        <p class="note">Der Coach steigert die Dauer bis zum Ziel und erhöht danach die Intensität.</p>
        <button class="btn w" data-act="eeSave" data-d="${dayId}" data-i="${i}">Speichern</button>`;
    }
    return `<h3>${esc(e.n)}</h3><label class="f">Name<input id="eeN" maxlength="50" value="${esc(e.n)}"></label>
      <label class="f" style="margin-top:8px">Variante / Info<input id="eeV" maxlength="60" value="${esc(e.v)}"></label>
      <div class="row" style="margin-top:8px"><label class="f" style="width:110px">Sätze<select id="eeS">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === e.s ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="f" style="width:150px">Steigerung (kg)<input id="eeInc" inputmode="decimal" value="${de(e.inc || 2.5)}"></label>
      <label class="f" style="width:150px">Art<select id="eeT"><option value="kraft" ${e.type === 'kraft' ? 'selected' : ''}>mit Gewicht</option><option value="bw" ${e.type === 'bw' ? 'selected' : ''}>Körpergewicht/max</option></select></label></div>
      <label class="f" style="margin-top:8px">Wdh-Bereiche pro Satz (z. B. „8 - 12“, „10 - 15 RP“ oder „max“)<input id="eeR" value="${esc(e.r.join(', '))}"></label>
      <b style="display:block;margin-top:10px">Muskeln</b><div class="checks">${Object.keys(D.MUSCLES).filter(m => m !== 'cardio').map(m => `<label><input type="checkbox" data-mus="${m}" ${e.m.includes(m) ? 'checked' : ''}>${esc(D.MUSCLES[m].n)}</label>`).join('')}</div>
      <label class="f" style="margin-top:8px">Technik-Hinweis<textarea id="eeD" rows="3" maxlength="600">${esc(e.d)}</textarea></label>
      <button class="btn w" style="margin-top:10px" data-act="eeSave" data-d="${dayId}" data-i="${i}">Speichern</button>`;
  }
  function saveExEdit(dayId, i) {
    const e = dayById(dayId).ex[i];
    e.n = ($('#eeN').value.trim() || e.n).slice(0, 50);
    e.d = $('#eeD').value.slice(0, 600);
    if (e.type === 'cardio') {
      const mn = Math.max(1, Math.round(num($('#eeMin').value) || 20)), mx = Math.max(mn, Math.round(num($('#eeMax').value) || mn));
      e.target = { min: mn, max: mx }; e.lvl = $('#eeLvl').value.slice(0, 14);
    } else {
      e.v = $('#eeV').value.slice(0, 60);
      e.type = $('#eeT').value; e.inc = Math.max(0.25, Math.min(20, num($('#eeInc').value) || 2.5));
      const s = +$('#eeS').value; let r = $('#eeR').value.split(/[,;\n]/).map(x => x.trim()).filter(Boolean).map(x => /max/i.test(x) ? 'max' : (C.range(x) ? x.replace(/\s*-\s*/, ' - ') : null)).filter(Boolean);
      if (!r.length) r = D.defRanges(e, s);
      while (r.length < s) r.push(r[r.length - 1]);
      e.s = s; e.r = r.slice(0, s);
      const ms = [...document.querySelectorAll('[data-mus]')].filter(x => x.checked).map(x => x.dataset.mus);
      if (ms.length) e.m = ms;
    }
    planUpdated(); closeModal(); render();
  }

  // Plan als Link teilen (komprimiert)
  async function encodePlan(plan) {
    const p = { n: plan.name, d: plan.days.map(d => ({ n: d.name, w: d.wd, e: d.ex.map(e => { const o = { k: e.k, n: e.n, m: e.m, t: e.type, s: e.s, r: e.r }; if (e.v) o.v = e.v; if (e.d && !(D.LIBM[e.k] && D.LIBM[e.k].d === e.d)) o.d = e.d; if (e.t && Object.keys(e.t).length) o.tp = e.t; if (e.inc) o.i = e.inc; if (e.a) o.a = 1; if (e.target) o.g = e.target; if (e.lvl) o.l = e.lvl; return o; }) })) };
    const raw = new TextEncoder().encode(JSON.stringify(p));
    let bytes = raw, pre = 'p';
    if (window.CompressionStream) { try { bytes = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); pre = 'g'; } catch (e) { bytes = raw; } }
    let b = ''; bytes.forEach(x => { b += String.fromCharCode(x); });
    return pre + btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function decodePlan(code) {
    const pre = code[0]; const b = atob(code.slice(1).replace(/-/g, '+').replace(/_/g, '/'));
    let bytes = Uint8Array.from(b, c => c.charCodeAt(0));
    if (pre === 'g') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const p = JSON.parse(new TextDecoder().decode(bytes));
    const str = (v, n) => String(v == null ? '' : v).slice(0, n);
    const plan = { id: 'shared-' + Date.now().toString(36), name: str(p.n, 60) || 'Geteilter Plan', src: 'shared', updated: Date.now(), days: [] };
    (p.d || []).slice(0, 7).forEach((d, di) => {
      plan.days.push({ id: D.key(str(d.n, 30) || 'tag') + '-' + di, name: str(d.n, 30) || 'Tag ' + (di + 1), wd: Math.max(0, Math.min(6, +d.w || 0)), ex: (d.e || []).slice(0, 20).map(e => {
        const lib = D.LIBM[e.k] || {}; const type = ['kraft', 'bw', 'cardio'].includes(e.t) ? e.t : 'kraft';
        const o = { id: D.nid(), k: D.key(str(e.k, 60)) || D.key(str(e.n, 50)), n: str(e.n, 50) || 'Übung', v: str(e.v, 60), m: (Array.isArray(e.m) ? e.m : []).filter(m => D.MUSCLES[m]).slice(0, 6), type, s: Math.max(1, Math.min(6, +e.s || 3)), r: (Array.isArray(e.r) ? e.r : []).map(x => str(x, 16)).slice(0, 6), t: {}, d: str(e.d || lib.d, 600), inc: Math.max(0.25, Math.min(20, +e.i || 2.5)), a: !!e.a };
        if (e.tp && typeof e.tp === 'object') ['n', 'hn', 'p', 'hp'].forEach(k => { if (+e.tp[k] > 0) o.t[k] = Math.min(10, +e.tp[k]); });
        if (type === 'cardio') { o.target = { min: Math.max(1, +(e.g && e.g.min) || 20), max: Math.max(1, +(e.g && e.g.max) || 45) }; o.lvl = str(e.l || lib.lvl, 14); o.s = 1; o.r = []; }
        else { if (!o.r.length) o.r = D.defRanges(o, o.s); while (o.r.length < o.s) o.r.push(o.r[o.r.length - 1]); }
        if (!o.m.length) o.m = type === 'cardio' ? ['cardio'] : (lib.m || ['abs']).slice();
        return o;
      }) });
    });
    if (!plan.days.length) throw new Error('leer');
    return plan;
  }
  async function sharePlan() {
    const code = await encodePlan(S.plan);
    const url = location.origin + location.pathname + '?plan=' + code;
    share('Trainingsplan: ' + S.plan.name, 'Mein Trainingsplan „' + S.plan.name + '“ für Triple 4:', url);
  }

  // =====================================================================
  // FREUNDE
  // =====================================================================
  function appUrl() { return location.origin + location.pathname; }
  function renderFreunde() {
    if (!Cl.enabled) {
      return `<h2>Freunde</h2><div class="card"><h3>Mit Freunden trainieren</h3>
        <p>Die Freunde-Funktion (Rangliste, Feed, Sync zwischen Geräten) ist für diese App-Installation noch nicht aktiviert. Der Betreiber muss dafür einmal ein kostenloses Supabase-Projekt verbinden (siehe Anleitung im README).</p>
        <p class="note">Bis dahin kannst du die App und deinen Plan trotzdem teilen – jeder trackt dann auf seinem eigenen Handy.</p>
        <div class="row"><button class="btn" data-act="shareApp">App teilen</button>${S.plan ? '<button class="btn g" data-act="sharePlan">Plan teilen</button>' : ''}</div></div>`;
    }
    if (!Cl.user) {
      const reg = U.authMode === 'reg';
      return `<h2>Freunde</h2><p class="lead">Konto anlegen, um Fortschritte mit Freunden zu teilen und deine Daten auf allen Geräten zu haben. Kostenlos.</p>
        ${S.pendingInvite ? '<div class="banner"><p>Du wurdest eingeladen. Nach dem Anmelden seid ihr automatisch befreundet.</p></div>' : ''}
        <div class="card"><div class="seg" role="group" style="margin-bottom:12px"><button aria-pressed="${!reg}" data-act="authMode" data-val="login">Anmelden</button><button aria-pressed="${reg}" data-act="authMode" data-val="reg">Registrieren</button></div>
        <form id="authForm">${reg ? `<label class="f">Anzeigename<input id="auName" maxlength="40" autocomplete="nickname" value="${esc((S.profile && S.profile.name) || '')}" required></label>` : ''}
        <label class="f" style="margin-top:8px">E-Mail<input id="auMail" type="email" autocomplete="email" required></label>
        <label class="f" style="margin-top:8px">Passwort<input id="auPw" type="password" minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}" required></label>
        <button class="btn w" style="margin-top:12px" type="submit">${reg ? 'Konto erstellen' : 'Anmelden'}</button></form>
        ${reg ? '' : '<button class="btn o s" style="margin-top:10px" data-act="resetPw">Passwort vergessen?</button>'}</div>
        <p class="note">Deine Trainings sehen nur Personen, die du als Freund hinzufügst.</p>`;
    }
    const p = Cl.profile || {};
    const wk = C.weekKey(new Date());
    const names = { [Cl.user.id]: (p.display_name || 'Du') + ' (du)' }; (U.friends || []).forEach(f => { names[f.id] = f.display_name; });
    const board = (U.board || []).slice().sort((a, b) => b.sessions - a.sessions || b.volume - a.volume);
    const feedTxt = f => { const x = f.payload || {}; if (f.kind === 'workout') return 'hat ' + (x.day || 'trainiert') + ' trainiert · ' + (x.sets || 0) + (x.sets === 1 ? ' Satz' : ' Sätze') + (x.vol ? ' · ' + fmt(x.vol) + ' kg' : '') + (x.cardio ? ' · ' + x.cardio + ' min Cardio' : '') + (x.prs && x.prs.length ? ' · Rekorde: ' + x.prs.join(', ') : ''); if (f.kind === 'badge') return 'hat das Abzeichen „' + (x.n || '') + '“ geholt'; return 'neuer Rekord: ' + (x.n || ''); };
    return `<h2>Freunde</h2>
      <div class="card"><div class="row sb"><div><h3>${esc(p.display_name || 'Profil')}</h3><p class="note">${esc(Cl.user.email || '')}</p></div><button class="btn o s" data-act="logout">Abmelden</button></div>
      <p>Dein Freundescode: <b style="font-size:22px;letter-spacing:.08em">${esc(p.friend_code || '…')}</b></p>
      <div class="row"><button class="btn" data-act="invite">Freunde einladen</button><button class="btn g s" data-act="rename">Namen ändern</button></div>
      <p class="note">${U.syncErr ? '<span class="bad">Sync-Fehler: ' + esc(U.syncErr) + '</span>' : U.syncAt ? 'Synchronisiert ' + esc(ago(U.syncAt)) : 'Synchronisiere …'}</p></div>
      <div class="card"><b>Freund hinzufügen</b><div class="row" style="margin-top:6px"><input id="frCode" class="grow" maxlength="8" placeholder="Code, z. B. A1B2C3" autocapitalize="characters"><button class="btn" data-act="addFriend">Hinzufügen</button></div></div>
      <div class="card scroll"><div class="row sb"><h3>Rangliste diese Woche</h3><button class="btn g s" data-act="refreshFr">Aktualisieren</button></div>
      ${U.board == null ? '<p class="note">Lade …</p>' : board.length ? `<table><thead><tr><th>#</th><th>Name</th><th class="r">Einh.</th><th class="r">Volumen</th><th class="r">Rekorde</th><th class="r">Serie</th></tr></thead><tbody>${board.map((b, i) => `<tr class="${b.user_id === Cl.user.id ? 'me' : ''}"><td>${i + 1}</td><td class="wrap">${esc(names[b.user_id] || 'Freund')}</td><td class="r">${b.sessions}</td><td class="r">${fmt(Math.round(b.volume))}</td><td class="r">${b.prs}</td><td class="r">${b.streak}</td></tr>`).join('')}</tbody></table>` : '<p class="note">Noch keine Einträge diese Woche.</p>'}
      <p class="note">Woche ab ${esc(short(wk))}. Volumen = kg × Wdh.</p></div>
      <div class="card"><h3>Feed</h3>${U.feed == null ? '<p class="note">Lade …</p>' : U.feed.length ? U.feed.map(f => `<div class="li"><div class="grow"><p><b>${esc(names[f.user_id] || 'Freund')}</b> ${esc(feedTxt(f))}</p><p class="note">${esc(ago(f.created_at))}</p></div></div>`).join('') : '<p class="note">Noch nichts los. Lade Freunde ein!</p>'}</div>
      <div class="card"><h3>Deine Freunde</h3>${U.friends == null ? '<p class="note">Lade …</p>' : U.friends.length ? U.friends.map(f => `<div class="li"><div class="grow"><b>${esc(f.display_name)}</b></div><button class="btn o s" data-act="rmFriend" data-id="${esc(f.id)}">Entfernen</button></div>`).join('') : '<p class="note">Noch keine Freunde. Teile deinen Code oder den Einladungslink.</p>'}</div>`;
  }
  async function loadFriends() {
    if (!Cl.user) return;
    try { const [fr, bd, fd] = await Promise.all([Cl.friends(), Cl.board(C.weekKey(new Date())), Cl.feed()]); U.friends = fr; U.board = bd; U.feed = fd; }
    catch (e) { U.friends = U.friends || []; U.board = U.board || []; U.feed = U.feed || []; toast(e.message); }
    if (U.view === 'freunde') render();
  }

  // ---------- Sync ----------
  let pushT = null, pushing = false;
  function schedulePush() { if (!Cl.user) return; clearTimeout(pushT); pushT = setTimeout(pushNow, 1500); }
  async function pushNow() {
    if (!Cl.user || pushing) return; pushing = true;
    try { const body = Object.assign({}, S); delete body.draft; await Cl.push(body); U.syncAt = Date.now(); U.syncErr = null; }
    catch (e) { U.syncErr = navigator.onLine ? e.message : 'offline – wird nachgeholt'; }
    pushing = false;
  }
  async function syncNow() {
    if (!Cl.user) return;
    try {
      const remote = await Cl.pull();
      const draft = S.draft;
      S = Object.assign(fresh(), Cl.merge(S, remote)); S.draft = draft;
      if (!S.profile || !S.profile.name) { S.profile = Object.assign({}, S.profile, { name: (Cl.profile && Cl.profile.display_name) || '' }); }
      persist(); await pushNow(); await pushWeek();
    } catch (e) { U.syncErr = e.message; }
    if (S.pendingInvite) {
      const code = S.pendingInvite; S.pendingInvite = null; persist();
      try { const n = await Cl.addFriend(code); toast('Du bist jetzt mit ' + n + ' befreundet!'); } catch (e) { if (!/eigener/.test(e.message)) toast(e.message); }
    }
    loadFriends(); render();
  }
  async function pushWeek() {
    const w = C.weekKey(new Date()); const ss = S.sessions.filter(s => C.weekKey(s.date) === w);
    await Cl.week({ week: w, sessions: ss.length, volume: Math.round(ss.reduce((a, s) => a + C.sessVol(s), 0)), prs: (S.prLog || []).filter(p => C.weekKey(p.date) === w).length, cardio_min: ss.reduce((a, s) => a + C.sessCardio(s), 0), streak: C.streak(S.sessions, S.plan ? S.plan.days.length : 3) });
  }
  function cloudSafe(fn) { Promise.resolve().then(fn).catch(e => { U.syncErr = e.message; }); }

  // =====================================================================
  // EINSTELLUNGEN
  // =====================================================================
  function settingsModal() {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    return `<h3>Einstellungen</h3>
      <label class="f" style="margin-top:8px">Dein Name<input id="setName" maxlength="40" value="${esc((S.profile && S.profile.name) || '')}"></label>
      <label class="f" style="margin-top:8px">Cardio-Wochenziel<select id="setCardio">${[0, 40, 60, 90, 120, 150, 200, 300].map(n => `<option value="${n}" ${n === (S.settings.cardioGoal || 0) ? 'selected' : ''}>${n ? n + ' Minuten' : 'Kein Ziel'}</option>`).join('')}</select></label>
      <p class="note">Die WHO empfiehlt Erwachsenen mindestens 150 Minuten moderate Ausdauer pro Woche.</p>
      <div class="card flat" style="margin-top:12px"><b>App installieren</b>
      ${standalone ? '<p class="note good">✓ Läuft bereits als App.</p>' : U.installEvt ? '<p class="note">Direkt installieren:</p><button class="btn" data-act="install">Installieren</button>' : ios ? '<p class="note">iPhone: In Safari unten auf <b>Teilen</b> (Quadrat mit Pfeil) → <b>Zum Home-Bildschirm</b>.</p>' : '<p class="note">Android/Chrome: Menü ⋮ → <b>App installieren</b> bzw. <b>Zum Startbildschirm hinzufügen</b>.</p>'}</div>
      <div class="card flat"><b>Backup</b><p class="note">${Cl.user ? 'Deine Daten werden automatisch in deinem Konto gesichert. ' : 'Ohne Konto liegen deine Daten nur auf diesem Gerät – mach ab und zu ein Backup. '}</p>
      <div class="row"><button class="btn g s" data-act="export">Backup herunterladen</button><label class="btn g s" style="cursor:pointer">Backup laden<input id="impFile" type="file" accept=".json,application/json" class="sr"></label></div></div>
      <div class="card flat"><b>Daten löschen</b><p class="note">Löscht alle Trainings und den Plan auf diesem Gerät${Cl.user ? ' (dein Konto bleibt bestehen)' : ''}.</p><button class="btn o s" data-act="wipe">Alles löschen</button></div>
      <button class="btn w" data-act="setSave">Speichern</button>
      <p class="note" style="text-align:center;margin-top:10px">Triple 4 ${VERSION}</p>`;
  }
  function importData(obj) {
    let sessions = [], full = null;
    if (Array.isArray(obj)) sessions = obj; else if (obj && Array.isArray(obj.sessions)) { full = obj; sessions = obj.sessions; } else throw new Error('Unbekanntes Format');
    const clean = sessions.filter(s => s && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && Array.isArray(s.ex)).map(s => ({
      id: /^s-[a-z0-9]+$/.test(s.id || '') ? s.id : nid(), date: s.date, day: String(s.day || '').slice(0, 40), dayName: String(s.dayName || '').slice(0, 40), ts: +s.ts || Date.now(), note: String(s.note || '').slice(0, 500), deload: !!s.deload,
      ex: s.ex.filter(x => x && typeof x.k === 'string').map(x => { const o = { k: x.k.slice(0, 60), n: String(x.n || '').slice(0, 50), s: (Array.isArray(x.s) ? x.s : []).map(y => ({ kg: +y.kg || 0, r: +y.r || 0 })).filter(y => y.r > 0), feel: ['leicht', 'ok', 'hart'].includes(x.feel) ? x.feel : null }; if (x.cardio) o.cardio = { min: +x.cardio.min || 0, km: +x.cardio.km || 0, lvl: String(x.cardio.lvl || '').slice(0, 10) }; return o; })
    }));
    const ids = new Set(S.sessions.map(s => s.id)); let n = 0;
    clean.forEach(s => { if (!ids.has(s.id)) { S.sessions.push(s); n++; } });
    if (full && full.plan && full.plan.days && !S.plan) S.plan = full.plan;
    if (full && full.nutrition) S.nutrition = NU.merge(S.nutrition, full.nutrition, S.deleted || []);
    if (full && full.badges) S.badges = Object.assign({}, full.badges, S.badges);
    if (full && Array.isArray(full.prLog)) { const pm = {}; [...full.prLog, ...(S.prLog || [])].forEach(p => { if (p && p.id) pm[p.id] = p; }); S.prLog = Object.values(pm); }
    save(); return n;
  }

  // =====================================================================
  // RENDER & ROUTING
  // =====================================================================
  function go(v) { if (location.hash !== '#' + v) location.hash = v; else route(); }
  function route() {
    const h = location.hash.slice(1);
    U.view = TABS.some(t => t[0] === h) ? h : 'heute';
    if (U.view === 'freunde' && Cl.user && U.board == null) loadFriends();
    render(); window.scrollTo(0, 0);
  }
  function render() {
    const needStart = !S.plan && !(U.view === 'freunde' && Cl.enabled);
    const view = needStart ? 'start' : U.view;
    $('#tabbar').hidden = needStart;
    document.body.style.paddingBottom = needStart ? '24px' : '';
    document.querySelectorAll('#tabbar a').forEach(a => a.setAttribute('aria-current', a.dataset.v === view ? 'page' : 'false'));
    const titles = { start: 'Triple 4', heute: 'Training', essen: 'Ernährung', fortschritt: 'Fortschritt', coach: 'Coach', plan: 'Plan', freunde: 'Freunde' };
    $('#title').textContent = titles[view];
    const tw = thisWeek().length, tgt = S.plan ? S.plan.days.length : 0, st = S.plan ? C.streak(S.sessions, tgt) : 0;
    $('#hstat').textContent = view === 'essen' ? Es.status() : S.plan ? tw + '/' + tgt + ' diese Woche' + (st ? ' · Serie ' + st : '') : '';
    const app = $('#app');
    app.innerHTML = ({ start: renderStart, heute: renderHeute, essen: Es.render, fortschritt: renderFortschritt, coach: renderCoach, plan: renderPlan, freunde: renderFreunde })[view]();
    if (ro) { ro.disconnect(); ro = null; }
    if (view === 'fortschritt') {
      const both = () => { drawChart(); Es.drawWeight(); };
      if (window.ResizeObserver) { ro = new ResizeObserver(both); ['#chart', '#wchart'].forEach(s => { if ($(s)) ro.observe($(s)); }); } else both();
    }
  }

  // ---------- Eingaben ----------
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.ex && t.dataset.f) { const dr = S.draft; const v = dr.vals[t.dataset.ex] = dr.vals[t.dataset.ex] || {}; v.s = v.s || []; const i = +t.dataset.i; v.s[i] = v.s[i] || {}; v.s[i][t.dataset.f] = t.value; persist(); }
    else if (t.dataset.ex && t.dataset.c) { const dr = S.draft; const v = dr.vals[t.dataset.ex] = dr.vals[t.dataset.ex] || {}; v.cardio = v.cardio || {}; v.cardio[t.dataset.c] = t.value; persist(); }
    else if (t.id === 'dNote') { S.draft.note = t.value; persist(); }
    else if (t.id === 'dDate') { S.draft.date = t.value; persist(); }
    else if (t.id === 'eQ' || t.id === 'eAmt') Es.onInput(t);
    else if (t.id === 'libQ') { const q = t.value; clearTimeout(t._t); t._t = setTimeout(() => { const pos = t.selectionStart; $('#mbody').innerHTML = libModal(t.dataset.d, q); const n = $('#libQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) { /* egal */ } }, 200); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'eShot') Es.onChange(t);
    else if (t.id === 'exSel') { U.progEx = t.value; render(); }
    else if (t.dataset.wizsel) { U.wiz[t.dataset.wizsel] = t.value; render(); }
    else if (t.id === 'planName') { S.plan.name = t.value.trim().slice(0, 60) || S.plan.name; planUpdated(); }
    else if (t.dataset.dayname) { const d = dayById(t.dataset.dayname); d.name = t.value.trim().slice(0, 30) || d.name; planUpdated(); }
    else if (t.dataset.daywd) { dayById(t.dataset.daywd).wd = +t.value; planUpdated(); render(); }
    else if (t.id === 'impFile' && t.files[0]) {
      const fr = new FileReader(); fr.onload = () => { try { const n = importData(JSON.parse(fr.result)); closeModal(); render(); toast(n + ' Trainings importiert.'); } catch (err) { toast('Das ist kein gültiges Backup.'); } }; fr.readAsText(t.files[0]);
    }
  });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'authForm') return;
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
    const mail = $('#auMail').value.trim(), pw = $('#auPw').value;
    try {
      if (U.authMode === 'reg') {
        const name = $('#auName').value.trim().slice(0, 40) || 'Athlet';
        const r = await Cl.signUp(mail, pw, name);
        if (r.needsConfirm) { modal('<h3>Fast geschafft</h3><p>Wir haben dir eine E-Mail geschickt. Öffne den Bestätigungslink und melde dich dann hier mit E-Mail und Passwort an.</p><button class="btn w" data-act="closeModal">OK</button>'); U.authMode = 'login'; render(); return; }
      } else await Cl.signIn(mail, pw);
      toast('Angemeldet.');
    } catch (err) { toast(err.message); btn.disabled = false; }
  });

  document.addEventListener('click', async e => {
    const b = e.target.closest('button,[data-act]'); if (!b) return;
    if (b.closest('#modal') && e.target === $('#modal')) { closeModal(); return; }
    if (b.dataset.e) { Es.onClick(b); return; }
    if (b.dataset.eseg) { Es.onSeg(b); return; }
    const a = b.dataset.act;
    // Tag wählen
    if (b.dataset.day) { const dr = S.draft; if (b.dataset.day !== dr.day) { const had = Object.keys(dr.vals).length && !dr.editId; S.draft = { day: b.dataset.day, date: dr.date, note: '', vals: {}, editId: null }; persist(); if (had) toast('Anderer Tag gewählt – Eingaben verworfen.'); } render(); return; }
    if (b.dataset.feel) { const v = S.draft.vals[b.dataset.feel] = S.draft.vals[b.dataset.feel] || {}; v.feel = v.feel === b.dataset.val ? null : b.dataset.val; persist(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b && v.feel === b.dataset.val))); return; }
    if (b.dataset.wiz) { U.wiz[b.dataset.wiz] = b.dataset.val; render(); return; }
    switch (a) {
      case 'closeModal': closeModal(); break;
      case 'startName': { const n = $('#stName').value.trim(); if (!n) { toast('Wie heißt du?'); return; } S.profile = Object.assign({}, S.profile, { name: n.slice(0, 40) }); S.profileUpdated = Date.now(); persist(); U.start = 1; render(); break; }
      case 'goLogin': U.authMode = 'login'; go('freunde'); break;
      case 'pickTpl': { const t = D.TEMPLATES.find(x => x.id === b.dataset.id); applyPlan(D.buildPlan(t, U.wiz), 'tpl'); break; }
      case 'previewTpl': { const t = D.TEMPLATES.find(x => x.id === b.dataset.id); const p = D.buildPlan(t, U.wiz); modal(`<h3>${esc(t.name)}</h3>${p.days.slice().sort((x, y) => x.wd - y.wd).map(d => `<div class="card"><b>${WDL[d.wd]} · ${esc(d.name)}</b>${d.ex.map(x => `<p class="note">${esc(x.n)} – ${x.type === 'cardio' ? x.target.min + ' min' : x.s + ' × ' + x.r.map(C.rlabel).join(' / ')}</p>`).join('')}</div>`).join('')}<button class="btn w" data-act="pickTpl" data-id="${t.id}">Plan übernehmen</button>`); break; }
      case 'emptyPlan': applyPlan({ id: 'eigen-' + Date.now().toString(36), name: 'Mein Plan', src: 'custom', days: [{ id: 'tag-1', name: 'Tag 1', wd: 0, ex: [] }] }, 'custom'); go('plan'); break;
      case 'takeShared': if (U.pendingPlan) { const p = U.pendingPlan; U.pendingPlan = null; applyPlan(p, 'shared'); } break;
      case 'dropShared': U.pendingPlan = null; render(); break;
      case 'newPlan': U.wiz = wizDefaults(); render(); window.scrollTo(0, 0); break;
      case 'wizClose': U.wiz = null; render(); break;
      case 'fill': { const d = dayById(S.draft.day), ex = d.ex.find(x => x.id === b.dataset.ex); const sg = C.suggestStrength(ex, S.sessions, { deload: S.settings.deload, skipId: S.draft.editId }); const v = S.draft.vals[ex.id] = S.draft.vals[ex.id] || {}; v.s = v.s || []; sg.kg.forEach((k, i) => { v.s[i] = v.s[i] || {}; if (k != null) v.s[i].kg = de(k); }); persist(); render(); break; }
      case 'fillC': { const d = dayById(S.draft.day), ex = d.ex.find(x => x.id === b.dataset.ex); const sg = C.suggestCardio(ex, S.sessions, { deload: S.settings.deload, skipId: S.draft.editId }); const v = S.draft.vals[ex.id] = S.draft.vals[ex.id] || {}; v.cardio = Object.assign({}, v.cardio, { min: String(sg.min) }); if (sg.lvl) v.cardio.lvl = de(sg.lvl); persist(); render(); break; }
      case 'saveWorkout': saveWorkout(); break;
      case 'cancelEdit': S.draft = null; ensureDraft(); render(); break;
      case 'deloadOn': S.settings.deload = true; S.settingsUpdated = Date.now(); save(); toast('Deload-Woche gestartet.'); render(); break;
      case 'deloadOff': S.settings.deload = false; S.settingsUpdated = Date.now(); save(); toast('Deload beendet – zurück zu normalem Training.'); render(); break;
      case 'install': if (U.installEvt) { U.installEvt.prompt(); const r = await U.installEvt.userChoice; U.installEvt = null; if (r.outcome === 'accepted') toast('Installiert!'); closeModal(); render(); } break;
      case 'hideInstall': S.installHint = 1; persist(); render(); break;
      // Fortschritt
      case 'pickEx': e.preventDefault(); U.progEx = b.dataset.k; render(); window.scrollTo(0, 0); break;
      case 'more': U.histN += 20; render(); break;
      case 'editS': { const s = S.sessions.find(x => x.id === b.dataset.id); if (!s) return; const d = dayById(s.day); if (!d) { toast('Dieser Trainingstag existiert im Plan nicht mehr – nur Löschen möglich.'); return; }
        const vals = {}; (s.ex || []).forEach(x => { const pe = d.ex.find(y => y.k === x.k); if (!pe) return; vals[pe.id] = x.cardio ? { cardio: { min: String(x.cardio.min), km: x.cardio.km ? de(x.cardio.km) : '', lvl: de(x.cardio.lvl) }, feel: x.feel } : { s: x.s.map(y => ({ kg: y.kg ? de(y.kg) : '', r: String(y.r) })), feel: x.feel }; });
        S.draft = { day: s.day, date: s.date, note: s.note || '', vals, editId: s.id }; persist(); go('heute'); break; }
      case 'delS': if (b.dataset.armed) { S.sessions = S.sessions.filter(s => s.id !== b.dataset.id); S.prLog = (S.prLog || []).filter(p => p.sid !== b.dataset.id); S.deleted = (S.deleted || []).concat([b.dataset.id]).slice(-3000); save(); if (Cl.user) cloudSafe(pushWeek); toast('Gelöscht.'); render(); }
        else { b.dataset.armed = 1; b.textContent = 'Wirklich löschen?'; b.classList.remove('g'); b.classList.add('danger'); setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Löschen'; b.classList.add('g'); b.classList.remove('danger'); } }, 3500); } break;
      // Coach
      case 'askAI': askAI(); break;
      case 'aiCopy': toast((await copy(aiText())) ? 'Analyse-Text kopiert.' : 'Kopieren nicht möglich.'); break;
      case 'aiExt': { const txt = aiText(); const okc = await copy(txt); const enc = encodeURIComponent(txt); const base = b.dataset.to === 'claude' ? 'https://claude.ai/new' : 'https://chatgpt.com/'; const url = enc.length < 6000 ? base + '?q=' + enc : base;
        window.open(url, '_blank', 'noopener'); toast(okc ? 'Text kopiert – falls er nicht im Chat steht, einfach einfügen.' : 'Chat geöffnet.'); break; }
      // Plan
      case 'sharePlan': sharePlan(); break;
      case 'addDay': { const used = new Set(S.plan.days.map(d => d.wd)); const wd = [0, 1, 2, 3, 4, 5, 6].find(i => !used.has(i)); S.plan.days.push({ id: 'tag-' + Date.now().toString(36), name: 'Tag ' + (S.plan.days.length + 1), wd: wd == null ? 6 : wd, ex: [] }); planUpdated(); render(); break; }
      case 'delDay': if (S.plan.days.length < 2) { toast('Ein Plan braucht mindestens einen Tag.'); return; } if (b.dataset.armed) { S.plan.days = S.plan.days.filter(d => d.id !== b.dataset.id); planUpdated(); render(); } else { b.dataset.armed = 1; b.textContent = '?'; toast('Nochmal tippen, um den Tag zu löschen.'); setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = '✕'; } }, 3000); } break;
      case 'mvEx': { const d = dayById(b.dataset.d), i = +b.dataset.i, j = i + (+b.dataset.dir); if (j < 0 || j >= d.ex.length) return; [d.ex[i], d.ex[j]] = [d.ex[j], d.ex[i]]; planUpdated(); render(); break; }
      case 'delEx': { const d = dayById(b.dataset.d); d.ex.splice(+b.dataset.i, 1); planUpdated(); render(); toast('Übung entfernt (Verlauf bleibt).'); break; }
      case 'editEx': modal(exEditModal(b.dataset.d, +b.dataset.i)); break;
      case 'eeSave': saveExEdit(b.dataset.d, +b.dataset.i); break;
      case 'addEx': modal(libModal(b.dataset.d, '')); break;
      case 'libAdd': { const d = dayById(b.dataset.d); d.ex.push(D.fromLib(b.dataset.k, 3)); planUpdated(); closeModal(); render(); toast('Hinzugefügt – mit ✎ anpassen.'); break; }
      case 'customAdd': { const n = $('#customN').value.trim().slice(0, 50); if (!n) { toast('Name eingeben.'); return; } const d = dayById(b.dataset.d); let k = D.key(n); if (D.LIBM[k]) k += '-eigen'; const ex = { id: D.nid(), k, n, v: '', m: ['abs'], type: 'kraft', s: 3, r: ['8 - 12', '10 - 15', '10 - 15'], t: {}, d: '', inc: 2.5 }; d.ex.push(ex); planUpdated(); modal(exEditModal(d.id, d.ex.length - 1)); render(); break; }
      // Freunde
      case 'authMode': U.authMode = b.dataset.val; render(); break;
      case 'resetPw': { const m = $('#auMail').value.trim(); if (!m) { toast('Erst E-Mail eingeben.'); return; } try { await Cl.resetPw(m); toast('E-Mail zum Zurücksetzen gesendet.'); } catch (err) { toast(err.message); } break; }
      case 'logout': await Cl.signOut(); U.board = U.feed = U.friends = null; toast('Abgemeldet. Deine Daten bleiben auf dem Gerät.'); render(); break;
      case 'invite': { const c = Cl.profile && Cl.profile.friend_code; share('Triple 4', 'Trainier mit mir bei Triple 4! Mein Code: ' + c, appUrl() + '?invite=' + encodeURIComponent(c)); break; }
      case 'shareApp': share('Triple 4', 'Kostenlose Trainings-App mit Coach:', appUrl()); break;
      case 'rename': modal(`<h3>Anzeigename</h3><input id="rnName" maxlength="40" value="${esc((Cl.profile && Cl.profile.display_name) || '')}"><button class="btn w" style="margin-top:10px" data-act="rnSave">Speichern</button>`); break;
      case 'rnSave': { const n = $('#rnName').value.trim(); if (!n) return; try { await Cl.setName(n); closeModal(); render(); } catch (err) { toast(err.message); } break; }
      case 'addFriend': { const c = $('#frCode').value.trim(); if (c.length < 4) { toast('Code eingeben.'); return; } try { const n = await Cl.addFriend(c); toast('Du bist jetzt mit ' + n + ' befreundet!'); loadFriends(); } catch (err) { toast(err.message); } break; }
      case 'rmFriend': if (b.dataset.armed) { try { await Cl.removeFriend(b.dataset.id); loadFriends(); } catch (err) { toast(err.message); } } else { b.dataset.armed = 1; b.textContent = 'Sicher?'; } break;
      case 'refreshFr': U.board = U.feed = U.friends = null; render(); loadFriends(); break;
      // Einstellungen
      case 'settings': modal(settingsModal()); break;
      case 'setSave': { S.profile = Object.assign({}, S.profile, { name: $('#setName').value.trim().slice(0, 40) }); S.profileUpdated = Date.now(); S.settings.cardioGoal = +$('#setCardio').value; S.settingsUpdated = Date.now(); save(); closeModal(); render(); toast('Gespeichert.'); break; }
      case 'export': { const blob = new Blob([JSON.stringify(Object.assign({}, S, { draft: null }), null, 1)], { type: 'application/json' }); const u = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = u; l.download = 'triple4-backup-' + today() + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); break; }
      case 'wipe': if (b.dataset.armed) { const keepInvite = S.pendingInvite; S = fresh(); S.pendingInvite = keepInvite; persist(); closeModal(); U.start = 0; go('heute'); toast('Alle Daten auf diesem Gerät gelöscht.'); } else { b.dataset.armed = 1; b.textContent = 'Wirklich alles löschen?'; b.classList.remove('o'); b.classList.add('danger'); } break;
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  Es = window.TBEssen.init({ S: () => S, save, persist, modal, closeModal, toast, render: () => render(), esc, fmt, num, short, $ });

  // =====================================================================
  // START
  // =====================================================================
  async function boot() {
    $('#gear').innerHTML = I.gear;
    $('#tabbar').innerHTML = TABS.map(t => `<a href="#${t[0]}" data-v="${t[0]}">${I[t[0]]}<span>${t[1]}</span></a>`).join('');
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
    // URL-Parameter: geteilter Plan / Einladung
    const qs = new URLSearchParams(location.search);
    if (qs.get('invite')) { S.pendingInvite = qs.get('invite').slice(0, 10).toUpperCase(); persist(); }
    if (qs.get('plan')) { try { U.pendingPlan = await decodePlan(qs.get('plan')); toast('Geteilter Plan erhalten.'); if (S.plan) location.hash = 'plan'; } catch (err) { toast('Der Plan-Link ist ungültig.'); } }
    if (qs.has('invite') || qs.has('plan')) history.replaceState(null, '', location.pathname + location.hash);
    window.addEventListener('hashchange', route);
    route();
    // Cloud
    if (Cl.enabled) {
      await new Promise(res => { const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); });
      try { await Cl.init(); } catch (err) { Cl.enabled = false; }
      Cl.onChange(() => { if (Cl.user) syncNow(); else render(); });
      if (Cl.user) syncNow(); else render();
    }
    window.addEventListener('online', () => { if (Cl.user) pushNow(); });
    window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); U.installEvt = ev; if (U.view === 'heute') render(); });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').then(reg => {
        reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { modal('<h3>Update verfügbar</h3><p>Eine neue Version von Triple 4 ist da.</p><button class="btn w" data-act="reload">Jetzt aktualisieren</button>'); } }); });
      }).catch(() => {});
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
    }
    document.addEventListener('click', e => { const b = e.target.closest('[data-act="reload"]'); if (b) navigator.serviceWorker.getRegistration().then(r => { if (r && r.waiting) r.waiting.postMessage('skip'); else location.reload(); }); });
    if (!storageOk) toast('Hinweis: Dieses Gerät erlaubt kein dauerhaftes Speichern.');
  }
  window.TBApp = { get state() { return S; }, render, importData, decodePlan, encodePlan, get essen() { return Es; } };
  boot();
})();
