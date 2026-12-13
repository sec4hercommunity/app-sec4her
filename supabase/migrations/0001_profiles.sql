-- ============================================================================
-- Sec4Her · Fase B2 — Profili delle utenti
-- ============================================================================
-- Come si applica: Supabase → SQL Editor → incolla tutto questo file → Run.
-- È scritto per poter essere rieseguito senza danni (if not exists / or replace).
--
-- Cosa fa:
--   1. la tabella "profiles": i dati di profilo collegati a ogni account
--   2. il trigger che crea il profilo da sola alla registrazione
--   3. la funzione is_admin()
--   4. Row Level Security: ogni utente vede e modifica SOLO il proprio profilo
--   5. i permessi per colonna: ruolo e membership NON sono modificabili dall'utente
--
-- Principio guida (docs/PIANO-BACKEND.md): il browser MOSTRA, il server DECIDE.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. La tabella
-- ----------------------------------------------------------------------------
-- L'id è lo stesso di auth.users: un profilo per account, senza possibilità di sbagliare.
-- "on delete cascade": se l'account viene eliminato, sparisce anche il profilo (GDPR).
create table if not exists public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,

  -- Dati che l'utente può cambiare da sola
  nome               text not null default '' check (char_length(nome) <= 60),
  cognome            text not null default '' check (char_length(cognome) <= 60),
  discord_id         text check (discord_id is null or discord_id ~ '^[0-9]{5,25}$'),

  -- Dati che SOLO il server può cambiare (vedi punto 5: permessi per colonna)
  ruolo              text not null default 'member' check (ruolo in ('member', 'admin')),
  membership_status  text not null default 'none'
                       check (membership_status in ('none', 'active', 'past_due', 'canceled')),
  stripe_customer_id text,

  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

comment on table public.profiles is
  'Dati di profilo di ogni utente. ruolo, membership_status e stripe_customer_id si cambiano solo dal server.';

-- Tiene aggiornato updated_at a ogni modifica.
create or replace function public.tocca_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.tocca_updated_at();


-- ----------------------------------------------------------------------------
-- 2. Il profilo nasce da solo alla registrazione
-- ----------------------------------------------------------------------------
-- Nome e cognome arrivano dai "user metadata" scritti da auth/azioni.ts (registrati).
-- Sono dati che l'utente ha scritto lei: si tagliano a 60 caratteri, come nel resto dell'app.
--
-- "security definer" = la funzione gira con i permessi di chi l'ha creata, quindi può scrivere nella
-- tabella anche se l'RLS non lo permetterebbe all'utente. "set search_path = ''" è obbligatorio per
-- sicurezza: impedisce che qualcuno rediriga i nomi delle tabelle a oggetti suoi (search_path hijacking),
-- perciò qui sotto ogni nome è scritto per esteso (public.profiles).
create or replace function public.gestisci_nuovo_utente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome, cognome)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nome', ''), 60),
    left(coalesce(new.raw_user_meta_data ->> 'cognome', ''), 60)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.gestisci_nuovo_utente();

-- Profili per gli account registrati PRIMA di questa migrazione (in fase B1 non c'era la tabella).
insert into public.profiles (id, nome, cognome)
select
  u.id,
  left(coalesce(u.raw_user_meta_data ->> 'nome', ''), 60),
  left(coalesce(u.raw_user_meta_data ->> 'cognome', ''), 60)
from auth.users u
on conflict (id) do nothing;


-- ----------------------------------------------------------------------------
-- 3. is_admin()
-- ----------------------------------------------------------------------------
-- Dice se l'utente della richiesta è un'admin. Serve nelle regole RLS di questa e delle prossime tabelle.
--
-- ⚠️ Perché "security definer": se questa funzione leggesse profiles con i permessi normali, per rispondere
-- dovrebbe applicare le regole RLS di profiles, che a loro volta chiamano questa funzione → ricorsione
-- infinita. Girando con i permessi del creatore salta l'RLS e il giro si chiude.
-- Il ruolo si legge SEMPRE dal database, mai da un valore mandato dal browser.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and ruolo = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;


-- ----------------------------------------------------------------------------
-- 4. Row Level Security
-- ----------------------------------------------------------------------------
-- La chiave pubblica di Supabase finisce nel browser: senza RLS chiunque leggerebbe tutti i profili.
-- Attiva SEMPRE, su tutte le tabelle, senza eccezioni.
alter table public.profiles enable row level security;

-- "force" vale anche per chi possiede la tabella: nessuna scorciatoia.
alter table public.profiles force row level security;

drop policy if exists "profili: leggo solo il mio" on public.profiles;
create policy "profili: leggo solo il mio"
  on public.profiles for select
  to authenticated
  using ( (select auth.uid()) = id or public.is_admin() );

-- Nessuna policy di INSERT: i profili li crea solo il trigger del punto 2.
-- Nessuna policy di DELETE: l'account si elimina da Auth e il profilo lo segue in cascata.

drop policy if exists "profili: modifico solo il mio" on public.profiles;
create policy "profili: modifico solo il mio"
  on public.profiles for update
  to authenticated
  using ( (select auth.uid()) = id )
  with check ( (select auth.uid()) = id );


-- ----------------------------------------------------------------------------
-- 5. Permessi per colonna — la difesa che conta davvero
-- ----------------------------------------------------------------------------
-- Le regole RLS dicono QUALI RIGHE si possono toccare, non QUALI COLONNE. Senza questo blocco, l'utente
-- potrebbe modificare la propria riga e scriversi ruolo = 'admin' o membership_status = 'active'.
-- Si toglie quindi il permesso di UPDATE su tutta la tabella e lo si ridà solo sulle tre colonne sue.
revoke update on public.profiles from authenticated;
grant update (nome, cognome, discord_id) on public.profiles to authenticated;

-- Lettura: le righe le filtra comunque l'RLS del punto 4.
grant select on public.profiles to authenticated;

-- Chi non ha fatto il login non tocca i profili, in nessun modo.
revoke all on public.profiles from anon;


-- ============================================================================
-- Come verificare che funzioni (docs/PIANO-BACKEND.md, fase B2)
-- ============================================================================
-- Servono due account di prova, A e B. Dalla console del browser, da loggate:
--
--   // 1. Leggo il mio profilo → funziona
--   await supabase.from('profiles').select('*')
--
--   // 2. A prova a leggere il profilo di B → nessuna riga (non un errore: proprio zero righe)
--   await supabase.from('profiles').select('*').eq('id', '<id di B>')
--
--   // 3. A prova a farsi admin → errore sui permessi della colonna "ruolo"
--   await supabase.from('profiles').update({ ruolo: 'admin' }).eq('id', '<id di A>')
--
--   // 4. A prova ad attivarsi la membership gratis → stesso errore
--   await supabase.from('profiles').update({ membership_status: 'active' }).eq('id', '<id di A>')
--
--   // 5. A cambia il suo nome → funziona
--   await supabase.from('profiles').update({ nome: 'Giulia' }).eq('id', '<id di A>')
--
-- Per creare la prima admin, a mano dal SQL Editor (non si può fare dall'app, ed è voluto):
--   update public.profiles set ruolo = 'admin' where id = '<id dell'utente>';
-- ============================================================================
