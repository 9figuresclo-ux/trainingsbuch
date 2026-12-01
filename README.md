# Triple 4 – Smart Gym Tracker

Kostenlose Web-App (PWA) zum Installieren auf dem Handy. Damit trackst du Sätze, Gewichte und Cardio. Ein smarter Coach sagt dir, wann du steigern sollst, erkennt Plateaus und empfiehlt Deload-Wochen. Dazu kommen Rekorde, Serien, Abzeichen und optional Freunde mit Rangliste und Feed.

## Was die App kann

| Bereich | Funktionen |
|---|---|
| **Heute** | Trainingstag wählen, kg × Wdh pro Satz eintragen, Gefühl (leicht/passt/hart). Vorschläge fürs Gewicht stehen grau im Feld oder werden per Knopfdruck eingetragen. Cardio mit Minuten, km und Stufe. |
| **Coach** | Wochenreport, Plateau-Erkennung, Deload-Empfehlung und -Modus, Muskel-Check (jeder Muskel 2×/Woche?), Abzeichen. KI-Analyse kostenlos über Claude/ChatGPT oder eingebaut über Gemini. |
| **Fortschritt** | Volumen pro Woche, Verlauf pro Übung (geschätztes 1RM, Wdh oder Cardio-Minuten), Übersicht aller Übungen in %, Verlauf zum Bearbeiten und Löschen. |
| **Plan** | Bewährte Vorlagen (2–6 Tage) mit Assistent, Ugurs 5-Tage-Plan, Editor mit über 50 Übungen und eigenen Übungen, Plan als Link teilen. |
| **Essen** | Ernährungstagebuch wie MyFitnessPal: Frühstück, Mittag, Abend, Snacks. Über 130 eingebaute Grundnahrungsmittel, Markenprodukte über Open Food Facts, **Barcode-Scanner** (Live-Kamera oder Foto), eigene Lebensmittel, Schnelleintrag, „wie gestern“, Wasser, Körpergewicht. Kalorien- und Makroziele werden berechnet (Mifflin-St-Jeor) und anhand deines echten Gewichtsverlaufs angepasst. |
| **Freunde** | Konto, Sync zwischen Geräten, Freundescode bzw. Einladungslink, Wochen-Rangliste, Feed (optional, siehe Schritt 3). |

**So steigert der Coach:**
- **Kraft:** Erreichst du in einem Satz das obere Ende des Wdh-Bereichs, schlägt er dort beim nächsten Mal +2,5 kg vor (bei Kurzhanteln +1–2 kg, bei Beinpresse, Hip Thrust & Co. +5 kg; pro Übung im Plan-Editor einstellbar). Hast du „leicht“ markiert, verdoppelt sich der Schritt. Liegst du zweimal unter dem Bereich, schlägt er ~10 % weniger vor.
- **Cardio:** Die Dauer steigt um +10 % pro Einheit (bei „leicht“ +20 %), bis die Zieldauer erreicht ist. Danach steigt die Intensität (Stufe, Steigung, km/h). Bei „hart“ bleibt alles gleich.
- **Plateau:** In den letzten 3 Einheiten kein neuer Bestwert.
- **Ernährung:** Nach ca. 2 Wochen mit Gewicht (3–4× pro Woche) und Essen (mind. 5 Tage) berechnet der Coach deinen echten Verbrauch: Ø Essen minus Gewichtsveränderung (1 kg ≈ 7.700 kcal). Passt dein Ziel nicht, schlägt er eine Anpassung in Schritten von höchstens 200 kcal vor. Eiweiß bleibt fest.
- **Deload:** Wird empfohlen nach 8 Wochen am Stück, oder ab 5 Wochen mit mehreren Plateaus, oder wenn viele Übungen sich hart anfühlen. Im Deload-Modus gibt es weniger Sätze und ~10 % weniger Gewicht.

Ohne weitere Einrichtung läuft alles **offline auf dem Handy**, ohne Login. Freunde und KI sind optional.

---

## Schritt 1 – App kostenlos veröffentlichen (GitHub Pages, ca. 5 Minuten)

1. Auf github.com ein **neues öffentliches Repository** anlegen, z. B. `trainingsbuch`. Kostenloses GitHub Pages braucht ein öffentliches Repo.
2. Den Inhalt dieses Ordners hochladen: **Add file → Upload files**, alle Dateien und Ordner hineinziehen und **Commit**.
3. **Settings → Pages → Build and deployment → Source: „Deploy from a branch“**, Branch `main`, Ordner `/ (root)` wählen und **Save**.
4. Nach 1–2 Minuten ist die App erreichbar unter `https://DEIN-NAME.github.io/trainingsbuch/`.

## Schritt 2 – Auf dem Handy installieren

- **iPhone:** Den Link in **Safari** öffnen, auf **Teilen** (Quadrat mit Pfeil) tippen und **Zum Home-Bildschirm** wählen.
- **Android:** Den Link in **Chrome** öffnen und den Banner **„Installieren“** antippen. Alternativ Menü ⋮ → **App installieren**.

Danach startet die App mit eigenem Icon im Vollbild und funktioniert auch offline.
**Freunde einladen ohne Konto:** Einfach den Link schicken. Jeder trackt dann auf seinem eigenen Handy. Pläne lassen sich über **Plan → Teilen** als Link weitergeben.

---

## Schritt 3 – Freunde-Funktion aktivieren (optional, kostenlos, ca. 10 Minuten)

Dafür brauchst du ein kostenloses Konto bei [supabase.com](https://supabase.com). Supabase stellt die Datenbank und die Logins bereit.

1. **New project** anlegen, Region **Central EU (Frankfurt)** wählen und ein Datenbank-Passwort vergeben (gut aufbewahren).
2. Links **SQL Editor → New query** öffnen, den kompletten Inhalt von `supabase/schema.sql` einfügen und **Run** klicken.
3. **Authentication → URL Configuration:** Als **Site URL** deine App-Adresse eintragen, z. B. `https://DEIN-NAME.github.io/trainingsbuch/`.
4. Optional, für einfacheren Start: **Authentication → Sign In / Providers → Email**, dort **„Confirm email“** ausschalten. Sonst muss jeder zuerst einen Bestätigungslink anklicken. Der kostenlose E-Mail-Versand von Supabase ist stark begrenzt.
5. **Project Settings → API:** `Project URL` und den **`anon` `public`** Key kopieren.
6. Beide Werte in `config.js` eintragen und die Datei auf GitHub aktualisieren:
   ```js
   SUPABASE_URL: 'https://xxxx.supabase.co',
   SUPABASE_ANON_KEY: 'eyJ...',
   ```
   Der anon-Key darf öffentlich sein. Die Daten schützen die Regeln in der Datenbank (Row Level Security): Jeder sieht nur seine eigenen Daten. Freunde sehen nur Feed und Rangliste, nie deine kompletten Trainingsdaten.
7. In der App unter **Freunde** registrieren. Mit **Freunde einladen** verschickst du einen Link, über den Freunde nach dem Anmelden automatisch mit dir verbunden werden.

**Limits des kostenlosen Plans:** 500 MB Datenbank und 50.000 aktive Nutzer pro Monat. Das reicht locker. Ein kostenloses Projekt **pausiert nach einer Woche ohne Aktivität**. Supabase warnt vorher per E-Mail, und reaktivieren geht mit einem Klick im Dashboard. Solange ihr regelmäßig trainiert, passiert das nicht. Pro Konto gibt es maximal **2 aktive kostenlose Projekte**.

---

## Schritt 4 – Eingebauten KI-Coach aktivieren (optional)

Ohne diesen Schritt gibt es den KI-Coach trotzdem kostenlos: Im Coach-Tab kopiert **„Mit Claude/ChatGPT besprechen“** eine fertige Analyse in den Chat.

Für die eingebaute Analyse direkt in der App:
1. Unter [aistudio.google.com](https://aistudio.google.com) einen **Gemini-API-Key** erstellen. Das kostenlose Kontingent reicht, eine Kreditkarte ist nicht nötig.
2. Supabase → **Edge Functions → Deploy a new function → Via Editor**, Name `coach`, den Inhalt von `supabase/functions/coach/index.ts` einfügen und **Deploy** klicken.
3. **Edge Functions → Secrets:** `GEMINI_API_KEY` = dein Key. Optional `AI_DAILY_LIMIT` (Standard 5 Analysen pro Person und Tag) und `GEMINI_MODEL` (Standard `gemini-flash-latest`).
4. In `config.js` `AI_COACH: true` setzen und die Datei hochladen.

Hinweis: Im kostenlosen Gemini-Kontingent darf Google die Anfragen zur Verbesserung seiner Produkte nutzen. Die App schickt nur Trainingsdaten (Übungen, kg, Wdh, Cardio), keine Namen oder E-Mails. Der API-Key bleibt auf dem Server und ist nie im Browser sichtbar.

---

## Updates veröffentlichen
Dateien auf GitHub ersetzen und in `sw.js` die `VERSION` hochzählen, z. B. `tb-1.0.1`. Die App zeigt dann „Update verfügbar“.

## Lebensmittel-Daten
Markenprodukte und Barcodes kommen aus [Open Food Facts](https://world.openfoodfacts.org), einer freien Datenbank (Lizenz ODbL). Die Daten werden direkt vom Handy abgefragt. Die Limits gelten pro Nutzer: 100 Produktabrufe und 10 Suchen pro Minute, die App drosselt die Online-Suche selbst. Die eingebauten Grundnahrungsmittel sind Durchschnitts-Richtwerte. Für genaue Werte das Etikett scannen oder abschreiben.

## Datenschutz
- Ohne Konto bleiben alle Daten nur auf dem Handy. Mach ab und zu ein Backup (Zahnrad → Backup herunterladen).
- Mit Konto liegen die Daten in deinem Supabase-Projekt in Frankfurt.
- Für einen privaten Freundeskreis ist das unkompliziert. Wenn du die App öffentlich bewirbst, brauchst du ein Impressum und eine Datenschutzerklärung (DSGVO).
- Die App ersetzt keine ärztliche Beratung. Bei Schmerzen bitte zum Arzt oder Physio.

## Technik
Reines HTML/CSS/JavaScript ohne Build-Schritt. Design „Midnight“; die Schriften Inter und Space Grotesk liegen lokal in `fonts/` (OFL-Lizenz), es werden keine Google-Server angefragt. Daten liegen in `localStorage`, Sync und Freunde laufen über Supabase (supabase-js 2.118.0 liegt in `vendor/`, MIT-Lizenz). Der Service Worker sorgt für den Offline-Betrieb.
