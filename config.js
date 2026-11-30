/* Trainingsbuch – Konfiguration
   Ohne Einträge läuft die App komplett lokal auf jedem Handy (kein Login, keine Freunde-Funktion).
   Für Konten, Freunde & Sync: Supabase-Projekt anlegen (siehe README) und hier eintragen.
   Der "anon public" Key ist dafür gedacht, im Browser zu stehen – die Daten schützt die Datenbank (Row Level Security). */
window.TB_CONFIG = {
  SUPABASE_URL: '',        // z. B. 'https://abcdefgh.supabase.co'
  SUPABASE_ANON_KEY: '',   // Supabase → Project Settings → API → anon public
  AI_COACH: false          // true, sobald die Edge Function "coach" mit GEMINI_API_KEY eingerichtet ist
};
