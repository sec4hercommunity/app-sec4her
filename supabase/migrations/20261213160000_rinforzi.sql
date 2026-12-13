-- ============================================================================
-- Sec4Her · Rinforzi alle migrazioni B3/B4/B5
-- ============================================================================
-- Tre correzioni trovate rileggendo le migrazioni appena applicate. Stanno in un
-- file nuovo invece che dentro i precedenti: una migrazione già applicata non si
-- modifica mai, altrimenti i database che l'hanno eseguita e quelli nuovi
-- divergono in silenzio.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. pgcrypto esplicito
-- ----------------------------------------------------------------------------
-- verifica_flag() e hash_flag() usano extensions.crypt per confrontare l'hash
-- bcrypt della flag. Su Supabase pgcrypto c'è quasi sempre, ma "quasi sempre"
-- non è una garanzia: il corpo di una funzione plpgsql non viene controllato
-- alla creazione, quindi senza l'estensione l'errore salterebbe fuori solo al
-- primo tentativo di una lezione con flag, in faccia a un'utente.
create extension if not exists pgcrypto with schema extensions;


-- ----------------------------------------------------------------------------
-- 2. Il forziere non si scrive dal browser
-- ----------------------------------------------------------------------------
-- Nella migrazione B3 lesson_secrets era nell'elenco dei grant di scrittura
-- insieme a modules, lessons e quiz_questions. La lettura era (ed è) negata a
-- tutti, e la policy lascia scrivere solo alle admin, quindi il buco non era
-- sfruttabile. Ma lasciare a OGNI utente loggata il permesso di scrivere sulla
-- tabella delle soluzioni significa che l'unica cosa che la protegge è una
-- policy: se un giorno quella policy venisse riscritta male, non resterebbe
-- nessuna seconda difesa.
--
-- Le soluzioni si gestiscono da una migrazione o dal pannello Supabase, come
-- dice il commento della tabella. Dal browser: niente.
revoke insert, update, delete on public.lesson_secrets from authenticated;


-- ----------------------------------------------------------------------------
-- 3. Il conteggio delle iscritte: funzione, non vista
-- ----------------------------------------------------------------------------
-- event_counts era una vista normale, che gira con i permessi di chi la possiede.
-- Ma su event_registrations è attivo "force row level security", che applica
-- l'RLS **anche al proprietario della tabella**: a seconda di come il ruolo è
-- configurato, la vista poteva restituire zero per tutti gli eventi, facendo
-- sembrare vuoto un evento pieno.
--
-- Una funzione security definer non lascia spazio a quel dubbio: dichiara in
-- modo esplicito con quali permessi gira. Resta sicura perché l'unica cosa che
-- esce è un numero — i nomi delle iscritte non compaiono in nessuna colonna.
drop view if exists public.event_counts;

create or replace function public.conteggi_iscrizioni()
returns table (event_id uuid, iscritte int)
language sql
stable
security definer
set search_path = ''
as $$
  select r.event_id, count(*)::int
  from public.event_registrations r
  group by r.event_id;
$$;

-- Quante iscritte ha UN evento (0 se nessuna).
create or replace function public.iscritte_evento(p_event_id uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select count(*)::int from public.event_registrations where event_id = p_event_id
  ), 0);
$$;

revoke all on function public.conteggi_iscrizioni()   from public, anon;
revoke all on function public.iscritte_evento(uuid)   from public, anon;
grant execute on function public.conteggi_iscrizioni() to authenticated;
grant execute on function public.iscritte_evento(uuid) to authenticated;


-- ============================================================================
-- Come verificare
-- ============================================================================
--   -- pgcrypto c'è?
--   select extname from pg_extension where extname = 'pgcrypto';   -- → una riga
--
--   -- Il forziere è chiuso anche in scrittura? (da loggata, console del browser)
--   await supabase.from('lesson_secrets').update({ soglia: 0 }).eq('lesson_id','<id>')
--   -- atteso: permission denied
--
--   -- I conteggi funzionano?
--   await supabase.rpc('conteggi_iscrizioni')
--   -- atteso: un elenco di { event_id, iscritte }, senza nessun nome
-- ============================================================================
