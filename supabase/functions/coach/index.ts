// Trainingsbuch – KI-Coach (Supabase Edge Function)
// Ruft Google Gemini (kostenloses Kontingent) auf. Der API-Key bleibt auf dem Server.
// Secrets setzen:  GEMINI_API_KEY (Pflicht), GEMINI_MODEL (optional), AI_DAILY_LIMIT (optional, Standard 5)
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Nur POST" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const key = Deno.env.get("GEMINI_API_KEY");
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest";
  const limit = Number(Deno.env.get("AI_DAILY_LIMIT") || 5);
  if (!key) return json({ error: "KI-Coach ist noch nicht eingerichtet (GEMINI_API_KEY fehlt)." }, 503);

  // Nutzer prüfen
  const admin = createClient(url, service);
  const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  const { data: u, error: ue } = await admin.auth.getUser(token);
  if (ue || !u?.user) return json({ error: "Bitte anmelden." }, 401);
  const uid = u.user.id;

  let prompt = "";
  try { prompt = String((await req.json()).prompt || ""); } catch { /* leer */ }
  if (prompt.length < 20) return json({ error: "Keine Trainingsdaten übergeben." }, 400);
  prompt = prompt.slice(0, 12000);

  // Tageslimit pro Nutzer
  const day = new Date().toISOString().slice(0, 10);
  const { data: row } = await admin.from("ai_usage").select("count").eq("user_id", uid).eq("day", day).maybeSingle();
  const used = row?.count || 0;
  if (used >= limit) return json({ error: `Tageslimit erreicht (${limit} Analysen). Morgen wieder.` }, 429);
  await admin.from("ai_usage").upsert({ user_id: uid, day, count: used + 1 });

  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: "Du bist ein erfahrener, ehrlicher Kraft- und Ausdauer-Coach. Antworte auf Deutsch, konkret, mit Zahlen (kg, Wdh, Minuten). Keine medizinischen Diagnosen; bei Schmerzen an Arzt/Physio verweisen." }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 1200 },
    }),
  });
  if (!r.ok) {
    const t = await r.text();
    console.error("Gemini", r.status, t.slice(0, 500));
    return json({ error: r.status === 429 ? "Das kostenlose KI-Kontingent ist gerade ausgeschöpft. Später nochmal." : "KI nicht erreichbar." }, 502);
  }
  const data = await r.json();
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("").trim();
  return json({ text: text || "Keine Antwort erhalten.", left: Math.max(0, limit - used - 1) });
});
