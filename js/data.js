/* Trainingsbuch – Muskeln, Übungsbibliothek, Plan-Vorlagen */
(function (root) {
  'use strict';

  // core: muss 2×/Woche vorkommen. Optional: wird angezeigt, aber nicht als Lücke gewertet.
  const MUSCLES = {
    brust: { n: 'Brust', core: true },
    lat: { n: 'Latissimus', core: true },
    trap: { n: 'Trapez / ob. Rücken', core: false },
    sv: { n: 'Schulter vorne', core: false },
    ss: { n: 'Schulter seitlich', core: true },
    sh: { n: 'Schulter hinten', core: true },
    bi: { n: 'Bizeps', core: true },
    tri: { n: 'Trizeps', core: true },
    quad: { n: 'Quadrizeps', core: true },
    ham: { n: 'Beinbeuger', core: true },
    glute: { n: 'Gluteus', core: true },
    gmed: { n: 'Glute Medius / Abduktoren', core: false },
    add: { n: 'Adduktoren', core: false },
    wade: { n: 'Waden', core: true },
    abs: { n: 'Bauch', core: true },
    cardio: { n: 'Ausdauer', core: false }
  };

  const key = n => String(n).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // L(key, Name, Muskeln, Optionen) – c: Grundübung, inc: Steigerung in kg, type: kraft|bw|cardio
  const LIB = [];
  const L = (k, n, m, o) => LIB.push(Object.assign({ k, n, m, type: 'kraft', inc: 2.5, c: false, d: '' }, o || {}));

  // Brust
  L('bankdruecken-lh', 'Bankdrücken Langhantel', ['brust', 'tri', 'sv'], { c: true, d: 'Schulterblätter zusammen und runter, Füße fest am Boden. Stange kontrolliert zur unteren Brust, Ellenbogen ca. 45° vom Körper.' });
  L('schraegbank-kh', 'Schrägbankdrücken KH', ['brust', 'sv'], { c: true, inc: 2, d: 'Bank 30°. Schulterblätter zurück und runter. KH tief in die Dehnung, Ellenbogen ca. 45° vom Körper.' });
  L('brustpresse', 'Brustpresse Maschine', ['brust', 'tri'], { c: true, d: 'Griffe auf Brustwarzenhöhe, Brust raus. Kontrolliert in die Dehnung.' });
  L('kabel-fliegende', 'Kabel-Fliegende', ['brust'], { inc: 1.25, d: 'Leicht gebeugte Arme, Bewegung wie eine große Umarmung. Hände treffen sich vor der Brust.' });
  L('butterfly', 'Butterfly Maschine', ['brust'], { d: 'Schultern bleiben hinten, Brust raus. Vorne kurz anspannen.' });
  L('dips', 'Dips', ['brust', 'tri'], { type: 'bw', d: 'Leicht nach vorne lehnen für Brust, aufrecht für Trizeps. Nur so tief, wie die Schulter es zulässt.' });
  L('liegestuetze', 'Liegestütze', ['brust', 'tri'], { type: 'bw', d: 'Körper bildet eine Linie, Brust bis knapp über den Boden.' });
  // Rücken
  L('klimmzuege', 'Klimmzüge', ['lat', 'bi'], { type: 'bw', c: true, d: 'Aus dem toten Hang, Brust zur Stange, Ellenbogen nach unten ziehen.' });
  L('latzug', 'Latzug breit', ['lat'], { c: true, d: 'Leicht zurücklehnen, Stange zur oberen Brust, Ellenbogen nach unten-hinten führen.' });
  L('latzug-eng', 'Latzug eng / neutral', ['lat', 'bi'], { c: true, d: 'Ellenbogen eng am Körper nach unten ziehen, Brust bleibt oben.' });
  L('kabelrudern', 'Kabelrudern eng', ['lat', 'trap'], { c: true, d: 'Oberkörper ruhig, Ellenbogen nah am Körper nach hinten, vorne volle Dehnung.' });
  L('rudern-lh', 'Langhantelrudern', ['lat', 'trap', 'sh'], { c: true, d: 'Oberkörper ca. 45°, neutraler Rücken. Stange zum Bauchnabel ziehen.' });
  L('rudern-kh', 'Einarmiges KH-Rudern', ['lat'], { inc: 2, d: 'Abstützen auf der Bank, KH Richtung Hüfte ziehen, unten volle Dehnung.' });
  L('t-bar', 'T-Bar Rudern (Brust abgelegt)', ['trap', 'lat'], { c: true, d: 'Brust bleibt am Polster, Schulterblätter am Ende zusammenziehen.' });
  L('ueberzuege-kabel', 'Überzüge am Kabel', ['lat'], { inc: 1.25, d: 'Arme fast gestreckt, Bewegung nur aus dem Schultergelenk Richtung Hüfte.' });
  L('face-pulls', 'Face Pulls', ['sh', 'trap'], { inc: 1.25, d: 'Seil auf Augenhöhe, zum Gesicht ziehen und Hände nach außen drehen.' });
  L('shrugs', 'Shrugs KH', ['trap'], { inc: 2, d: 'Schultern gerade hoch zu den Ohren, oben 1 s halten.' });
  // Schultern
  L('schulterdruecken-kh', 'Schulterdrücken KH', ['sv', 'tri'], { c: true, inc: 2, d: 'Sitzend, KH auf Kinnhöhe starten, nach oben leicht zusammen drücken.' });
  L('schulterdruecken-masch', 'Schulterdrücken Maschine', ['sv', 'tri'], { c: true, d: 'Rücken am Polster, Griffe auf Kinnhöhe, kontrolliert hoch.' });
  L('seitheben-kh', 'Seitheben KH', ['ss'], { inc: 1, d: 'Arme leicht vor dem Körper seitlich bis Schulterhöhe, kein Schwung.' });
  L('seitheben-kabel', 'Seitheben am Kabel', ['ss'], { inc: 1.25, d: 'Seil vor dem Körper starten, Arm ca. 30° vor dem Körper hochführen. Schulterblatt flach.' });
  L('seitheben-masch', 'Seitheben Maschine', ['ss'], { d: 'Arme ca. 45° vor dem Körper hochführen, Schulter bleibt unten.' });
  L('reverse-butterfly', 'Reverse Butterfly', ['sh'], { d: 'Ellenbogen oben, Bewegung zur Seite denken, Schultern bleiben vorne.' });
  L('rear-delt-kabel', 'Rear Delts am Kabel', ['sh'], { inc: 1.25, d: 'Mit leicht angewinkelten Armen zur Seite ziehen, nicht nach hinten.' });
  // Arme
  L('curls-lh', 'Bizeps Curls SZ/Langhantel', ['bi'], { d: 'Ellenbogen bleiben neben dem Körper, kein Schwung aus dem Rücken.' });
  L('curls-schraeg', 'Bizeps Curls Schrägbank KH', ['bi'], { inc: 2, d: 'Arme hängen hinter dem Körper (Dehnung), Ellenbogen ruhig, oben supinieren.' });
  L('hammer-curls', 'Hammer Curls', ['bi'], { inc: 2, d: 'Neutraler Griff, Daumen oben, langsam ablassen.' });
  L('curls-kabel', 'Bizeps Curls am Kabel', ['bi'], { inc: 1.25, d: 'Ellenbogen fixiert, oben 1 s anspannen.' });
  L('preacher-curls', 'Scott-Curls Maschine', ['bi'], { d: 'Oberarm ganz auf dem Polster, unten fast strecken.' });
  L('pushdown', 'Trizeps Pushdown Seil', ['tri'], { inc: 1.25, d: 'Ellenbogen fest an der Seite, unten Seil auseinanderziehen.' });
  L('trizeps-ueberkopf', 'Trizeps Überkopf am Kabel', ['tri'], { inc: 1.25, d: 'Ellenbogen zeigen nach vorne-oben, tief in die Dehnung hinter dem Kopf.' });
  L('skullcrusher', 'Skullcrusher SZ', ['tri'], { d: 'Stange hinter die Stirn absenken, Ellenbogen bleiben eng.' });
  L('dips-masch', 'Dips Maschine', ['tri', 'brust'], { d: 'Oberkörper aufrecht, oben strecken ohne Schultern hochzuziehen.' });
  // Beine & Po
  L('kniebeuge', 'Kniebeuge Langhantel', ['quad', 'glute', 'add'], { c: true, inc: 5, d: 'Bauch fest, Knie folgen den Zehen, so tief wie der Rücken neutral bleibt.' });
  L('hackenschmidt', 'Hackenschmidt', ['quad', 'glute'], { c: true, inc: 5, d: 'Knie dürfen deutlich über die Zehen, Fersen bleiben am Boden.' });
  L('beinpresse', 'Beinpresse', ['quad', 'glute'], { c: true, inc: 5, d: 'Po und unterer Rücken bleiben am Polster, nur so tief wie kontrollierbar.' });
  L('bulgarian', 'Bulgarian Split Squats', ['quad', 'glute'], { c: true, inc: 2, d: 'Hinteres Bein auf der Bank, vorderes Knie stabil, aufrecht oder leicht vorgelehnt (mehr Po).' });
  L('ausfallschritte', 'Ausfallschritte gehend', ['quad', 'glute'], { inc: 2, d: 'Große Schritte, hinteres Knie Richtung Boden, Oberkörper stabil.' });
  L('beinstrecker', 'Beinstrecker', ['quad'], { d: 'Oben 1 s halten, langsam ablassen.' });
  L('rdl', 'Rumänisches Kreuzheben', ['ham', 'glute'], { c: true, inc: 5, d: 'Hüfte nach hinten schieben, Rücken neutral, nur so tief wie die Hüfte nach hinten geht.' });
  L('beinbeuger-sitzend', 'Beinbeuger sitzend', ['ham'], { d: 'Oberschenkel fest fixiert, volle Streckung oben, langsam zurück.' });
  L('beinbeuger-liegend', 'Beinbeuger liegend', ['ham'], { d: 'Hüfte bleibt am Polster, kein Hohlkreuz.' });
  L('hip-thrust', 'Hip Thrust', ['glute'], { c: true, inc: 5, d: 'Füße nah ran, Druck über die Ferse, Kinn zur Brust, oben 1 s Po anspannen.' });
  L('abduktor', 'Abduktor Maschine', ['gmed'], { d: 'Oberkörper leicht nach vorne, Gewicht langsam nach außen, außen kurz halten.' });
  L('adduktor', 'Adduktor Maschine', ['add'], { d: 'Brust raus, Hüftgelenk über dem Maschinengelenk, kontrolliert schließen.' });
  L('hyperextensions', 'Hyperextensions (Po-Fokus)', ['glute', 'ham'], { type: 'bw', d: 'Rücken leicht rund, Bauch fest, Bewegung aus der Hüfte.' });
  L('kickbacks-kabel', 'Kickbacks am Kabel', ['gmed', 'glute'], { inc: 1.25, d: 'Aufrecht, Kniewinkel bleibt gleich, Bein nach hinten-außen.' });
  L('waden-stehend', 'Wadenheben stehend', ['wade'], { d: 'Volle Dehnung unten (1–2 s halten), ganz hoch auf die Zehen.' });
  L('waden-sitzend', 'Wadenheben sitzend', ['wade'], { d: 'Vom vollen Stretch in die volle Kontraktion, kein Wippen.' });
  // Bauch
  L('plank', 'Plank (Sekunden)', ['abs'], { type: 'bw', d: 'Unterarme und Zehen, Körper gerade, Po weder durchhängen noch hoch.' });
  L('crunches-kabel', 'Kabel-Crunches', ['abs'], { inc: 2.5, d: 'Kniend, Rumpf einrollen, Hüfte bleibt ruhig.' });
  L('beinheben', 'Beinheben hängend/liegend', ['abs'], { type: 'bw', d: 'Becken einrollen, unterer Rücken bleibt flach.' });
  // Cardio
  const CD = (k, n, d, lvl) => L(k, n, ['cardio'], { type: 'cardio', d, lvl });
  CD('laufband', 'Laufband', 'Zone 2: Du kannst noch in ganzen Sätzen sprechen.', 'km/h');
  CD('incline-walk', 'Incline Walk (Laufband bergauf)', '10–15 % Steigung, 4,5–6 km/h, nicht am Geländer festhalten.', 'Steigung %');
  CD('crosstrainer', 'Crosstrainer', 'Gleichmäßige Kadenz, Widerstand so, dass du leicht schwitzt.', 'Stufe');
  CD('ergometer', 'Fahrrad-Ergometer', 'Sattel so hoch, dass das Knie unten leicht gebeugt ist.', 'Watt');
  CD('rudergeraet', 'Rudergerät', 'Beine – Rücken – Arme, zurück in umgekehrter Reihenfolge.', 'Stufe');
  CD('stairmaster', 'Stairmaster', 'Aufrecht, nicht am Geländer abstützen.', 'Stufe');
  CD('laufen', 'Laufen draußen', 'Locker beginnen, das Tempo soll sich nachhaltig anfühlen.', 'min/km');

  const LIBM = {};
  LIB.forEach(e => { LIBM[e.k] = e; });

  const R1 = '8 - 12', R2 = '10 - 15';
  const defRanges = (e, s) => {
    if (e.type === 'bw') return Array(s).fill('max');
    const base = e.c ? ['6 - 9', R1, R1, R1] : [R1, R2, R2, R2];
    return base.slice(0, s);
  };
  let uid = 0;
  const nid = () => 'e' + (Date.now() % 1e7).toString(36) + (uid++).toString(36);

  // Übung aus Bibliothek erzeugen
  function fromLib(k, s, r, extra) {
    const e = LIBM[k];
    if (!e) throw new Error('Unbekannte Übung ' + k);
    if (e.type === 'cardio') {
      return Object.assign({ id: nid(), k, n: e.n, v: '', m: e.m.slice(), type: 'cardio', s: 1, r: [], t: {}, d: e.d, lvl: e.lvl,
        target: { min: (extra && extra.min) || 20, max: (extra && extra.max) || 45 } }, extra || {});
    }
    s = s || 3;
    return Object.assign({ id: nid(), k, n: e.n, v: '', m: e.m.slice(), type: e.type, s, r: r || defRanges(e, s), t: {}, d: e.d, inc: e.inc }, extra || {});
  }
  // Tag aus Kurzschreibweise: [key, Sätze, Bereiche?]
  const day = (name, wd, list) => ({ id: key(name) + '-' + wd, name, wd, ex: list.map(x => fromLib(x[0], x[1], x[2], x[3])) });

  // ---------- Ugurs Plan (5 Tage, Mo Beine) ----------
  const E = (n, v, m, s, r, t, d, a, inc) => ({ id: nid(), k: key(n), n, v, m, type: r.every(x => x === 'max') ? 'bw' : 'kraft', s, r, t: t || {}, d, a: !!a, inc: inc || (/KH|Hammer/.test(n) ? 2 : 2.5) });
  const T_ABD = 'Versuche so viel Hüftflexion zu kreieren wie möglich. Gewicht langsam nach außen führen und dort länger zur Ruhe kommen.';
  const T_BB = 'Bewegung der Maschine nachahmen! Erst nach unten drücken, dann ab der Hälfte nach hinten drücken!';
  const T_HT = 'Füße so nah ranziehen wie möglich, Druck lagert auf Ferse. Kopf bleibt in der Luft mit Blick nach unten, damit kein Hohlkreuz entsteht. Po bleibt dauerhaft unter Spannung.';
  const T_WA = 'Vom vollen Stretch in die volle Kontraktion! Kein Rumgewippe. Wenn die Ferse nicht mehr „hoch“ kommt, mit der Ferse „nach vorne“ denken!';
  const T_SH = 'Schulterblatt bleibt flach. Start: Seil vor dem Körper, nah am Schenkel. Ende: Arm kommt mit ca. 30° vor dem Körper hoch.';
  const T_RU = 'Oberkörper bewegt sich kein Stück. Stabilität durch Fersen, Bauch eincrunchen. Schulter drückt nach unten, Ellenbogen passiert den Torso NICHT! Keine Retraktion – Schultern bleiben vorne!';
  const T_PD = 'Ca. 45° zurücklehnen. Stange zwischen Nase und Kinn, nicht tiefer. Ellenbogen hinter den Körper. BWS aufrichten.';
  const T_UZ = 'Bauch fest und eingecruncht. Ein einziger Druck des ganzen Arms aus dem Schultergelenk Richtung Hüfte.';
  const T_HY = 'Füße breiter in V-Formation. Tief in die Dehnung. Vor dem Hochgehen Bauch maximal anspannen (Rücken bleibt bewusst rund). Nur so weit hoch, wie Bauchspannung und runder Rücken bleiben.';
  const T_ADD = 'Brustkorb aufrichten und Po rausstrecken. Hüftgelenke über dem Maschinengelenk.';
  const UGUR = {
    id: 'ugur-5', name: '5-Tage Glute-Fokus (Ugurs Plan)', days: [
      { id: 'legs1', name: 'Legs 1', wd: 0, ex: [
        E('Abduktor', '', ['gmed'], 3, [R1, R2, R2], { hp: 2 }, T_ABD),
        E('RDL Multipresse/Station', '', ['ham', 'glute'], 2, ['6 - 9', '10 - 12'], {}, 'Hüfte nach hinten, Gewicht auf die Fersen. Nur so tief, wie die Hüfte nach hinten kommt! Kein Hohlkreuz! Schultern runter, Bauchdecke fest.', 0, 5),
        E('Kickbacks aufrecht 1/4', 'am Kabel', ['gmed'], 3, [R1, R2, R2], { hp: 2 }, 'Aufrecht, Kniewinkel bleibt gleich, Hüfte gerade. Bein nach hinten-außen. 1/4 = eine ganze Wdh, dann eine Viertel-Wdh oben.'),
        E('Hip Thrusts', 'Multipresse', ['glute'], 3, [R1, R2, '15 - 17'], { hp: 2 }, T_HT, 0, 5),
        E('Beinbeuger sitzend', '', ['ham'], 2, ['6 - 9', '10 - 12'], {}, T_BB),
        E('Bulgarian Split Squats', '', ['glute', 'quad'], 2, ['6 - 9', '10 - 12'], { hn: 2 }, 'Für Stabilität breiter stehen. Knie zum Boden bildet eine Linie hinter der Ferse des aktiven Beins.'),
        E('Beinstrecker', '', ['quad'], 2, [R1, '10 - 15 DROP'], {}, 'Erst nach vorne drücken, dann ab der Hälfte nach oben drücken!'),
        E('Waden sitzend', '', ['wade'], 2, [R1, '10 - 15 RP'], { hn: 3, p: 1 }, T_WA)] },
      { id: 'ok', name: 'Oberkörper', wd: 1, ex: [
        E('Y-Raises am Seil', 'enger Turm, verstellbar', ['ss', 'sv'], 3, [R1, R2, R2], {}, 'Schulterblatt flach. Start: Seile überkreuz hinter dem Körper oder durch die Beine. Ende: Arm ca. 45° vor dem Körper hoch.'),
        E('Seitheben Seil von Hüfthoch', 'mit Cuff', ['ss'], 2, [R1, '10 - 15 RP'], {}, T_SH),
        E('Abgelegtes T-Bar Rudern', 'hoher, enger Griff', ['trap'], 3, [R1, R2, R2], { p: 1, hp: 2 }, 'Po und Sternum raus. Gedanklich eine Nuss zwischen den Traps knacken. Brust bleibt am Polster.'),
        E('Rudermaschine', 'horizontaler Zug', ['lat'], 2, [R1, R2], { p: 1, hp: 2 }, T_RU),
        E('Pulldown breiter Griff Maschine', 'Gym80 · Teres Major', ['lat'], 3, [R1, R2, R2], { p: 1, hp: 2 }, T_PD),
        E('Überzüge Seil', '', ['lat'], 3, [R1, R2, '15 - 17'], {}, T_UZ),
        E('Butterfly Reverse', '', ['sh'], 3, [R1, R2, '15 - 17 RP'], {}, 'Schulterblatt flach, Ellenbogen oben, Schultern vorne. Bewegung zur Seite denken.'),
        E('Bauch-Supersatz', 'Plank → Crunches → Beinheben', ['abs'], 2, ['max', 'max'], {}, 'Plank 1 min → direkt Crunches → direkt Beinheben liegend → 20 s Pause.'),
        E('Brustpresse Maschine', 'Ergänzung', ['brust', 'tri'], 2, [R1, R2], { hn: 1 }, 'Schulterblätter zusammen und runter, Brust raus. Kontrolliert in die Dehnung.', 1),
        E('Hammer Curls', 'Ergänzung', ['bi'], 2, [R1, R2], {}, 'Neutraler Griff, kein Schwung, langsam ablassen.', 1)] },
      { id: 'legs2', name: 'Legs 2', wd: 2, ex: [
        E('Adduktor', '', ['add'], 2, [R2, '15 - 17'], { hp: 2 }, T_ADD),
        E('Beinbeuger sitzend', '', ['ham'], 3, [R1, R2, R2], {}, T_BB),
        E('Hackenschmidt/Multipresse', 'banded', ['quad', 'glute'], 2, ['6 - 9', '10 - 12'], { p: 1 }, 'Bewegung größtenteils über das Kniegelenk. Knie deutlich über die Zehen, Fersen bleiben am Boden.', 0, 5),
        E('Abduktor', '', ['gmed'], 3, [R2, '15 - 17', R1], { hp: 2 }, T_ABD),
        E('Hyperextensions Glute Fokus', 'ohne Gewicht', ['glute', 'ham'], 3, ['max', 'max', 'max'], { p: 3 }, T_HY),
        E('Hip Thrusts', 'HP 2 s bei Satz 3', ['glute'], 3, ['6 - 9', '10 - 12', R2], {}, T_HT, 0, 5),
        E('Beinpresse, hoher Stand', '45 Grad', ['glute', 'quad'], 2, ['15 - 18', R1], {}, 'Gedanklich mit dem Po hochziehen. Po und LWS bleiben am Polster.', 0, 5),
        E('Waden Beinpresse', '', ['wade'], 2, [R1, R2], { hn: 3, p: 1 }, T_WA)] },
      { id: 'pull', name: 'Pull', wd: 3, ex: [
        E('Iliac Row', '', ['lat'], 2, [R1, R2], { p: 1, hp: 2 }, 'Seil in einer Linie mit Schulter, Ellenbogen, Handgelenk. Arm nach unten ziehen, nicht nach hinten.'),
        E('Pulldown breiter Griff', 'Teres Major', ['lat'], 3, [R1, R2, R2], { p: 1, hp: 2 }, T_PD),
        E('Kabelrudern, tiefer enger Griff', '', ['lat'], 2, [R1, R2], { p: 1, hp: 2 }, T_RU),
        E('HS Low Row', '', ['trap'], 3, [R1, R2, R2], { p: 1, hp: 2 }, 'Retraktion und hochziehen wie bei einer Shrug-Bewegung.'),
        E('Überzüge Seil', '', ['lat'], 3, [R1, R2, R2], {}, T_UZ),
        E('Rear Delts am Kabel', '', ['sh'], 3, [R1, R2, '10 - 15 RP'], {}, 'Schulterblatt flach, mit angewinkelten Ellenbogen zur Seite ziehen.'),
        E('Planks', '', ['abs'], 2, ['max', 'max'], {}, 'Körper gerade, Spannung halten bis du zusammenklappst.'),
        E('Schrägbankdrücken KH', '30° · Ergänzung', ['brust', 'sv'], 3, ['6 - 9', R1, R2], { hn: 1 }, 'Schulterblätter zurück und runter, KH tief in die Dehnung.', 1),
        E('Bizeps Curls am Kabel', 'Ergänzung · Supersatz', ['bi'], 2, [R1, R2], { hp: 1 }, 'Ellenbogen neben dem Körper, oben 1 s anspannen.', 1),
        E('Trizeps Pushdown Seil', 'Ergänzung · Supersatz', ['tri'], 2, [R1, R2], { hp: 1 }, 'Ellenbogen fest an der Seite, unten Seil auseinanderziehen.', 1)] },
      { id: 'delts', name: 'Delts & Glute', wd: 4, ex: [
        E('Seitheben Maschine', '', ['ss'], 3, [R1, R2, R2], {}, 'Schulterblatt flach, Arme ca. 45° vor dem Körper hoch.'),
        E('Seitheben Seil von Hüfthoch', 'mit Cuff', ['ss'], 2, [R1, '10 - 15 RP'], {}, T_SH),
        E('Schulterdrücken KH', '', ['sv', 'tri'], 3, [R1, R2, R2], { p: 1 }, 'Bizepse über Kreuz zu den Ohren denken. Nicht tiefer als Kinnhöhe!'),
        E('Kickbacks aufrecht überkreuz', '', ['gmed'], 2, [R2, '15 - 17'], {}, 'Kniewinkel gleich, Hüfte gerade, Bein überkreuz nach hinten-außen.'),
        E('RDL einbeinig', 'am Kabel im B-Stance', ['glute', 'ham'], 2, ['15 - 17', '20 - 25'], { hn: 2 }, 'Gewicht auf einem Bein, Hüfte nach hinten, nur so tief wie die Hüfte nach hinten kommt.'),
        E('Hyperextensions Glute Fokus', 'ohne Gewicht', ['glute', 'ham'], 2, ['max', 'max'], {}, T_HY),
        E('Abduktor', '', ['gmed'], 3, [R2, '15 - 17', '20 - 25'], { hp: 2 }, T_ABD),
        E('Legraises', '', ['abs'], 1, ['max'], {}, 'Unterer Rücken bleibt am Boden.'),
        E('Trizeps Überkopf am Kabel', 'Ergänzung', ['tri'], 2, [R1, R2], { hn: 1 }, 'Ellenbogen zeigen nach vorne-oben, tief in die Dehnung.', 1),
        E('Adduktor', 'Ergänzung', ['add'], 2, [R2, '15 - 17'], { hp: 2 }, T_ADD, 1)] }
    ]
  };

  // ---------- Vorlagen ----------
  const TEMPLATES = [
    { id: 'gk-2', name: 'Ganzkörper 2×', days: 2, level: ['anf', 'fort'], goal: ['muskel', 'fit', 'kraft'],
      desc: 'Für wenig Zeit: 2 Ganzkörper-Einheiten. Jeder große Muskel 2× pro Woche.',
      build: () => [
        day('Ganzkörper A', 0, [['kniebeuge', 3], ['bankdruecken-lh', 3], ['latzug', 3], ['rdl', 2], ['seitheben-kh', 2], ['face-pulls', 2], ['curls-kabel', 2], ['pushdown', 2], ['waden-stehend', 2], ['plank', 2]]),
        day('Ganzkörper B', 3, [['beinpresse', 3], ['schraegbank-kh', 3], ['rudern-lh', 3], ['hip-thrust', 2], ['beinbeuger-sitzend', 2], ['seitheben-kabel', 2], ['hammer-curls', 2], ['trizeps-ueberkopf', 2], ['waden-sitzend', 2], ['crunches-kabel', 2]])] },
    { id: 'gk-3', name: 'Ganzkörper 3×', days: 3, level: ['anf'], goal: ['muskel', 'fit', 'kraft'],
      desc: 'Der Klassiker für Einsteiger: Mo/Mi/Fr, jede Einheit Ganzkörper. Viel Übung in den Grundbewegungen.',
      build: () => [
        day('Ganzkörper A', 0, [['kniebeuge', 3], ['bankdruecken-lh', 3], ['latzug', 3], ['beinbeuger-sitzend', 2], ['seitheben-kh', 2], ['curls-kabel', 2], ['plank', 2]]),
        day('Ganzkörper B', 2, [['rdl', 3], ['schulterdruecken-kh', 3], ['rudern-lh', 3], ['beinpresse', 2], ['kabel-fliegende', 2], ['pushdown', 2], ['waden-stehend', 2]]),
        day('Ganzkörper C', 4, [['hip-thrust', 3], ['schraegbank-kh', 3], ['latzug-eng', 3], ['beinstrecker', 2], ['reverse-butterfly', 2], ['seitheben-kabel', 2], ['hammer-curls', 2], ['trizeps-ueberkopf', 2], ['waden-sitzend', 2], ['crunches-kabel', 2]])] },
    { id: 'ou-4', name: 'Oberkörper / Unterkörper 4×', days: 4, level: ['anf', 'fort'], goal: ['muskel', 'kraft', 'fit'],
      desc: 'Mo Beine, Di Oberkörper, Do Beine, Fr Oberkörper. Sehr ausgewogen, gut erholbar.',
      build: () => [
        day('Unterkörper A', 0, [['kniebeuge', 3], ['rdl', 3], ['beinpresse', 2], ['beinbeuger-sitzend', 3], ['waden-stehend', 3], ['plank', 2]]),
        day('Oberkörper A', 1, [['bankdruecken-lh', 3], ['rudern-lh', 3], ['schulterdruecken-kh', 2], ['latzug', 3], ['seitheben-kh', 3], ['curls-kabel', 2], ['pushdown', 2]]),
        day('Unterkörper B', 3, [['hip-thrust', 3], ['hackenschmidt', 3], ['bulgarian', 2], ['beinbeuger-liegend', 3], ['waden-sitzend', 3], ['crunches-kabel', 2]]),
        day('Oberkörper B', 4, [['schraegbank-kh', 3], ['latzug-eng', 3], ['rudern-kh', 2], ['kabel-fliegende', 2], ['seitheben-kabel', 3], ['reverse-butterfly', 2], ['hammer-curls', 2], ['trizeps-ueberkopf', 2]])] },
    { id: 'ppl-ou-5', name: 'Push/Pull/Legs + OK/UK 5×', days: 5, level: ['fort'], goal: ['muskel', 'kraft'],
      desc: 'Mo Beine, Di Push, Mi Pull, Do Oberkörper, Fr Unterkörper. Viel Volumen, jeder Muskel 2×.',
      build: () => [
        day('Legs', 0, [['kniebeuge', 3], ['rdl', 3], ['beinpresse', 2], ['beinbeuger-sitzend', 3], ['waden-stehend', 3], ['beinheben', 2]]),
        day('Push', 1, [['bankdruecken-lh', 3], ['schulterdruecken-kh', 3], ['kabel-fliegende', 2], ['seitheben-kh', 3], ['pushdown', 3]]),
        day('Pull', 2, [['latzug', 3], ['kabelrudern', 3], ['rudern-kh', 2], ['face-pulls', 3], ['curls-schraeg', 3]]),
        day('Oberkörper', 3, [['schraegbank-kh', 3], ['latzug-eng', 3], ['seitheben-kabel', 3], ['reverse-butterfly', 2], ['hammer-curls', 2], ['trizeps-ueberkopf', 2]]),
        day('Unterkörper', 4, [['hip-thrust', 3], ['hackenschmidt', 3], ['beinbeuger-liegend', 3], ['beinstrecker', 2], ['waden-sitzend', 3], ['crunches-kabel', 2]])] },
    { id: 'ugur-5', name: UGUR.name, days: 5, level: ['fort'], goal: ['muskel'],
      desc: 'Ugurs Coach-Plan: Mo Legs 1, Di Oberkörper, Mi Legs 2, Do Pull, Fr Delts & Glute. Starker Po-/Bein-Fokus, Brust & Arme als Ergänzung.',
      build: () => JSON.parse(JSON.stringify(UGUR.days)).map(d => (d.ex.forEach(e => { e.id = nid(); }), d)) },
    { id: 'ppl-6', name: 'Push/Pull/Legs 6×', days: 6, level: ['fort'], goal: ['muskel', 'kraft'],
      desc: 'Mo–Sa: Legs, Push, Pull, Legs, Push, Pull. Für Fortgeschrittene mit guter Erholung.',
      build: () => [
        day('Legs A', 0, [['kniebeuge', 3], ['rdl', 3], ['beinstrecker', 2], ['beinbeuger-sitzend', 3], ['waden-stehend', 3]]),
        day('Push A', 1, [['bankdruecken-lh', 3], ['schulterdruecken-kh', 3], ['kabel-fliegende', 2], ['seitheben-kh', 3], ['pushdown', 3]]),
        day('Pull A', 2, [['latzug', 3], ['kabelrudern', 3], ['face-pulls', 3], ['curls-schraeg', 3], ['plank', 2]]),
        day('Legs B', 3, [['hip-thrust', 3], ['hackenschmidt', 3], ['bulgarian', 2], ['beinbeuger-liegend', 3], ['waden-sitzend', 3]]),
        day('Push B', 4, [['schraegbank-kh', 3], ['brustpresse', 2], ['seitheben-kabel', 3], ['dips-masch', 2], ['trizeps-ueberkopf', 3]]),
        day('Pull B', 5, [['latzug-eng', 3], ['rudern-kh', 3], ['reverse-butterfly', 3], ['hammer-curls', 3], ['crunches-kabel', 2]])] }
  ];

  // Cardio an Plan anhängen: count × min Minuten
  function addCardio(days, count, min, k) {
    const order = days.slice().sort((a, b) => a.wd - b.wd);
    for (let i = 0; i < count && i < order.length; i++) {
      const d = order[Math.floor(i * order.length / count)];
      d.ex.push(fromLib(k || 'incline-walk', 1, null, { min, max: Math.max(min + 15, 30) }));
    }
    return days;
  }

  // Assistent: Antworten -> sortierte Vorschläge
  function recommend(a) {
    const days = +a.days || 3;
    return TEMPLATES.map(t => {
      let score = 0;
      score -= Math.abs(t.days - days) * 10;
      if (t.level.includes(a.level)) score += 4;
      if (t.goal.includes(a.goal)) score += 2;
      if (t.id === 'ugur-5' && !a.ugur) score -= 3;
      return { t, score };
    }).sort((x, y) => y.score - x.score).map(x => x.t);
  }
  function buildPlan(t, a) {
    const days = t.build();
    // Kraft-Ziel: erster Satz der Grundübungen schwerer
    if (a && a.goal === 'kraft') days.forEach(d => d.ex.forEach(e => {
      const lib = LIBM[e.k]; if (lib && lib.c && e.type === 'kraft') e.r = e.r.map((r, i) => i === 0 ? '4 - 6' : r === '6 - 9' ? '6 - 8' : r);
    }));
    if (a && a.cardio && a.cardio !== '0') {
      const [n, min] = a.cardio.split('x').map(Number);
      addCardio(days, n, min, a.cardioType);
    }
    return { id: t.id + '-' + Date.now().toString(36), name: t.name, src: t.id, updated: Date.now(), days };
  }

  const api = { MUSCLES, LIB, LIBM, TEMPLATES, key, fromLib, recommend, buildPlan, addCardio, defRanges, nid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TBData = api;
})(typeof window !== 'undefined' ? window : globalThis);
