-- ============================================================================
-- Sec4Her · Cancellazione dell'account (GDPR art. 17, diritto all'oblio)
-- ============================================================================
-- Come si applica:  npx supabase db push --remote
--
-- PERCHÉ NON È FACOLTATIVA
-- Il Regolamento europeo dà a ogni persona il diritto di farsi cancellare, e di farlo
-- "senza ingiustificato ritardo". Un sito che raccoglie nome, cognome ed email e non ha
-- il bottone per andarsene non è in regola: non è una rifinitura da fare dopo il lancio.
-- Per un brand di cybersecurity sarebbe anche la contraddizione più facile da notare.
--
-- PERCHÉ SERVE UNA FUNZIONE E NON UNA DELETE NORMALE
-- L'account vero vive in auth.users, una tabella del sistema di autenticazione che il ruolo
-- del browser non può toccare — e deve restare così, altrimenti chiunque potrebbe cancellare
-- l'account di un'altra. Questa funzione gira con i permessi del database (security definer)
-- ma cancella UNA SOLA riga, quella di chi la chiama: non riceve nessun parametro, quindi non
-- c'è nessun id da falsificare. È l'unica forma in cui una cosa del genere è sicura.
--
-- COSA SPARISCE
-- Tutto, a cascata: il profilo, i progressi delle lezioni, i tentativi, le iscrizioni agli
-- eventi, l'appartenenza ai gruppi CTF. Restano i CTF e i gruppi che la persona aveva creato
-- per le altre, ma senza più il suo nome attaccato (created_by diventa vuoto): cancellare una
-- persona non vuol dire cancellare il lavoro comune.
-- ============================================================================

create or replace function public.cancella_il_mio_account()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;

  -- Niente parametri, niente scelta: si cancella chi sta chiamando. Da qui non si torna
  -- indietro, ed è voluto: il diritto all'oblio non è un cestino.
  delete from auth.users where id = v_user;

  return jsonb_build_object('cancellato', true);
end;
$$;

comment on function public.cancella_il_mio_account() is
  'GDPR art. 17: cancella l''account di chi chiama, e a cascata tutti i suoi dati. Non accetta parametri di proposito.';

revoke all on function public.cancella_il_mio_account() from public, anon;
grant execute on function public.cancella_il_mio_account() to authenticated;


-- ============================================================================
-- Come verificare
-- ============================================================================
--   -- 1. Con un account di PROVA (non il tuo), da loggata:
--   await supabase.rpc('cancella_il_mio_account')
--   -- atteso: { cancellato: true }. Poi il login con quelle credenziali non funziona più.
--
--   -- 2. I dati collegati sono spariti? Da un'admin, nel pannello:
--   select count(*) from public.lesson_progress where user_id = '<id cancellato>';
--   -- atteso: 0. Lo stesso per event_registrations e ctf_group_members.
--
--   -- 3. Si può cancellare un'altra persona?
--   -- La funzione non ha parametri: non c'è proprio niente da provare a passare.
-- ============================================================================
