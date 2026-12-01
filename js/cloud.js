/* Trainingsbuch – Konten, Sync & Freunde über Supabase (optional) */
(function (root) {
  'use strict';
  const cfg = root.TB_CONFIG || {};
  const Cloud = { enabled: !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY), ai: !!cfg.AI_COACH, sb: null, user: null, profile: null, listeners: [] };

  Cloud.init = async function () {
    if (!Cloud.enabled) return;
    if (!root.supabase) { Cloud.enabled = false; return; }
    Cloud.sb = root.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await Cloud.sb.auth.getSession();
    Cloud.user = data.session ? data.session.user : null;
    if (Cloud.user) await Cloud.loadProfile();
    Cloud.sb.auth.onAuthStateChange(async (_e, s) => {
      const was = Cloud.user && Cloud.user.id;
      Cloud.user = s ? s.user : null;
      if (Cloud.user && Cloud.user.id !== was) await Cloud.loadProfile();
      if (!Cloud.user) Cloud.profile = null;
      Cloud.listeners.forEach(f => f());
    });
  };
  Cloud.onChange = f => Cloud.listeners.push(f);

  const err = e => { const m = (e && (e.message || e.error_description)) || String(e); return m
    .replace('Invalid login credentials', 'E-Mail oder Passwort falsch.')
    .replace('User already registered', 'Diese E-Mail ist schon registriert – bitte anmelden.')
    .replace('Email not confirmed', 'Bitte zuerst den Bestätigungslink in deiner E-Mail öffnen.')
    .replace(/Password should be at least (\d+) characters.*/, 'Passwort muss mindestens $1 Zeichen haben.'); };
  Cloud.err = err;

  Cloud.signUp = async (email, password, name) => {
    const { data, error } = await Cloud.sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw new Error(err(error));
    return { needsConfirm: !data.session };
  };
  Cloud.signIn = async (email, password) => { const { error } = await Cloud.sb.auth.signInWithPassword({ email, password }); if (error) throw new Error(err(error)); };
  Cloud.signOut = async () => { await Cloud.sb.auth.signOut(); };
  Cloud.resetPw = async email => { const { error } = await Cloud.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw new Error(err(error)); };

  Cloud.loadProfile = async () => {
    for (let i = 0; i < 3; i++) {
      const { data } = await Cloud.sb.from('profiles').select('*').eq('id', Cloud.user.id).maybeSingle();
      if (data) { Cloud.profile = data; return data; }
      await new Promise(r => setTimeout(r, 600));
    }
    return null;
  };
  Cloud.setName = async name => { const { error } = await Cloud.sb.from('profiles').update({ display_name: name.slice(0, 40) }).eq('id', Cloud.user.id); if (error) throw new Error(err(error)); Cloud.profile.display_name = name; };

  // ---------- Sync: Zusammenführen ohne Datenverlust ----------
  Cloud.merge = (local, remote) => {
    if (!remote) return local;
    const out = Object.assign({}, local);
    const del = new Set([...(local.deleted || []), ...(remote.deleted || [])]);
    const sm = {};
    [...(remote.sessions || []), ...(local.sessions || [])].forEach(s => { if (del.has(s.id)) return; const o = sm[s.id]; if (!o || (s.ts || 0) >= (o.ts || 0)) sm[s.id] = s; });
    out.sessions = Object.values(sm);
    out.deleted = [...del].slice(-3000);
    if (remote.plan && (!local.plan || (remote.plan.updated || 0) > (local.plan.updated || 0))) out.plan = remote.plan;
    if ((remote.settingsUpdated || 0) > (local.settingsUpdated || 0)) { out.settings = remote.settings; out.settingsUpdated = remote.settingsUpdated; }
    if ((remote.profileUpdated || 0) > (local.profileUpdated || 0)) { out.profile = remote.profile; out.profileUpdated = remote.profileUpdated; }
    out.badges = Object.assign({}, remote.badges || {}, local.badges || {});
    if (root.TBNutrition) out.nutrition = root.TBNutrition.merge(local.nutrition, remote.nutrition, [...del]);
    const pm = {}; [...(remote.prLog || []), ...(local.prLog || [])].forEach(p => { pm[p.id] = p; });
    out.prLog = Object.values(pm).filter(p => !del.has(p.sid));
    return out;
  };
  Cloud.pull = async () => {
    const { data, error } = await Cloud.sb.from('user_state').select('data').eq('user_id', Cloud.user.id).maybeSingle();
    if (error) throw new Error(err(error));
    return data ? data.data : null;
  };
  Cloud.push = async state => {
    const body = Object.assign({}, state); delete body.cloudQueue;
    const { error } = await Cloud.sb.from('user_state').upsert({ user_id: Cloud.user.id, data: body, updated_at: new Date().toISOString() });
    if (error) throw new Error(err(error));
  };

  // ---------- Feed & Rangliste ----------
  Cloud.post = async (kind, payload) => { const { error } = await Cloud.sb.from('feed').insert({ kind, payload }); if (error) throw new Error(err(error)); };
  Cloud.week = async row => { const { error } = await Cloud.sb.from('weekly_stats').upsert(Object.assign({ user_id: Cloud.user.id, updated_at: new Date().toISOString() }, row)); if (error) throw new Error(err(error)); };
  Cloud.friends = async () => {
    const { data: fr, error } = await Cloud.sb.from('friendships').select('friend_id');
    if (error) throw new Error(err(error));
    const ids = (fr || []).map(f => f.friend_id);
    if (!ids.length) return [];
    const { data: pr } = await Cloud.sb.from('profiles').select('id,display_name').in('id', ids);
    return pr || [];
  };
  Cloud.addFriend = async code => { const { data, error } = await Cloud.sb.rpc('add_friend', { code }); if (error) throw new Error(err(error).replace(/^.*?(Code nicht gefunden|Das ist dein eigener Code).*$/, '$1')); return data; };
  Cloud.removeFriend = async id => { const { error } = await Cloud.sb.rpc('remove_friend', { other: id }); if (error) throw new Error(err(error)); };
  Cloud.board = async week => { const { data, error } = await Cloud.sb.from('weekly_stats').select('*').eq('week', week); if (error) throw new Error(err(error)); return data || []; };
  Cloud.feed = async () => { const { data, error } = await Cloud.sb.from('feed').select('*').order('created_at', { ascending: false }).limit(40); if (error) throw new Error(err(error)); return data || []; };

  // ---------- KI-Coach ----------
  Cloud.askAI = async prompt => {
    const { data, error } = await Cloud.sb.functions.invoke('coach', { body: { prompt } });
    if (error) {
      let msg = 'KI nicht erreichbar.';
      try { const b = await error.context.json(); if (b && b.error) msg = b.error; } catch (_) { /* egal */ }
      throw new Error(msg);
    }
    return data;
  };

  root.TBCloud = Cloud;
})(window);
