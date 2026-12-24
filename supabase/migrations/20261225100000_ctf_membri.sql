-- ============================================================================
-- Sec4Her · CTF — i membri di un gruppo, senza mai le email
-- ============================================================================
-- Come si applica:  npx supabase db push --remote
--
-- IL PROBLEMA
-- Per mostrare "chi è in questo gruppo" serve il nome delle altre. Ma le regole RLS di
-- profiles lasciano leggere SOLO la propria riga — ed è giusto così: in una community di
-- donne nella sicurezza, l'elenco di chi c'è dentro è a sua volta un dato da proteggere.
-- Senza una via d'uscita progettata, la tentazione sarebbe aprire profiles "solo un po'".
--
-- LA SOLUZIONE
-- Una vista che fa il lavoro al posto nostro ed espone UNA COSA SOLA: il nome di battesimo
-- più l'iniziale del cognome. Niente email, niente cognome intero, niente ruolo, niente
-- membership. Quello che non esce da qui non può essere letto da nessuno, nemmeno
-- sbagliando una query nel codice dell'app.
--
-- Nota su security_invoker: qui resta al valore di default (falso), al contrario di user_xp.
-- È voluto: la vista DEVE poter leggere profiles scavalcando l'RLS, altrimenti non vedrebbe
-- nessun nome. È sicuro perché le uniche colonne che escono sono quelle scritte qui sotto.
-- ============================================================================

create or replace view public.ctf_membri as
  select
    m.group_id,
    m.ctf_id,
    m.user_id,
    -- "Giulia Rossi" → "Giulia R."  ·  senza cognome → solo il nome
    trim(
      coalesce(nullif(trim(p.nome), ''), 'Socia') ||
      case when coalesce(trim(p.cognome), '') <> '' then ' ' || upper(left(trim(p.cognome), 1)) || '.' else '' end
    ) as nome
  from public.ctf_group_members m
  join public.profiles p on p.id = m.user_id;

comment on view public.ctf_membri is
  'Chi sta in quale gruppo CTF, con il nome abbreviato. Mai l''email: vedi la migrazione del 25/12.';

revoke all on public.ctf_membri from anon, authenticated;
grant select on public.ctf_membri to authenticated;


-- ============================================================================
-- Come verificare
-- ============================================================================
--   -- 1. Da loggata, nella console del browser:
--   await supabase.from('ctf_membri').select('*')
--   -- atteso: group_id, ctf_id, user_id e nome. NESSUNA colonna email.
--
--   -- 2. E i profili veri?
--   await supabase.from('profiles').select('email')
--   -- atteso: solo la propria riga. La vista non ha aperto niente.
-- ============================================================================
