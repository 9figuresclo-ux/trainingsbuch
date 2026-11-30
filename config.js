/* Trainingsbuch – Konfiguration
   Ohne Einträge läuft die App komplett lokal auf jedem Handy (kein Login, keine Freunde-Funktion).
   Für Konten, Freunde & Sync: Supabase-Projekt anlegen (siehe README) und hier eintragen.
   Der "anon public" Key ist dafür gedacht, im Browser zu stehen – die Daten schützt die Datenbank (Row Level Security). */
window.TB_CONFIG = {
  SUPABASE_URL: 'https://kpfvsuazzesiqldhsznq.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_crDdGwbsjg3HgbTEO0jZ6w_P0pR6Svl',   // Publishable Key (öffentlich, geschützt durch RLS)
  AI_COACH: false          // true, sobald die Edge Function "coach" mit GEMINI_API_KEY eingerichtet ist
};
