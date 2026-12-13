-- ============================================================================
-- Sec4Her · Fase B4 — Eventi, sessioni live e iscrizioni
-- ============================================================================
-- Come si applica:  npx supabase db push --remote
--
-- DUE PROBLEMI CHE QUESTA MIGRAZIONE RISOLVE:
--
-- 1. L'ULTIMO POSTO. Se due persone cliccano "iscrivimi" nello stesso istante su
--    un evento con un posto libero, un controllo fatto leggendo e poi scrivendo
--    le fa entrare entrambe: tra la lettura e la scrittura il mondo cambia.
--    Qui si blocca la riga dell'evento (for update) prima di contare: la seconda
--    aspetta, poi trova zero posti. È l'unico modo che funziona davvero.
--
-- 2. IL LINK DELLA CALL. Oggi è "nascosto" graficamente: chi guarda l'HTML lo
--    trova lo stesso. Qui sta in una tabella separata che il database mostra
--    SOLO a chi è davvero iscritta a quell'evento.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. Eventi (e sessioni live: stessa tabella, "tipo" diverso)
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id            uuid primary key default gen_random_uuid(),
  tipo          text not null default 'evento' check (tipo in ('evento', 'sessione_live')),
  module_slug   text references public.modules (slug) on delete set null,  -- solo per le sessioni live
  titolo        text not null check (char_length(titolo) between 2 and 140),
  tema          text check (tema in ('web','forensics','osint','hardware','social-engineering','privacy')),
  inizio        timestamptz not null,
  durata_minuti int  not null default 60 check (durata_minuti between 5 and 1440),
  modalita      text not null default 'online' check (modalita in ('online', 'presenza')),
  piattaforma   text check (piattaforma in ('zoom', 'meet', 'discord')),
  luogo         text,
  posti_totali  int check (posti_totali is null or posti_totali > 0),  -- null = posti illimitati
  descrizione   text not null default '',
  cosa_portare  jsonb not null default '[]'::jsonb,
  in_evidenza   boolean not null default false,
  pubblicato    boolean not null default true,
  created_at    timestamptz not null default now(),

  constraint cosa_portare_e_un_elenco check (jsonb_typeof(cosa_portare) = 'array'),
  -- Un evento online ha una piattaforma; uno in presenza ha un luogo.
  constraint coerenza_modalita check (
    (modalita = 'online'   and piattaforma is not null) or
    (modalita = 'presenza' and luogo is not null)
  )
);

create index if not exists eventi_inizio_idx on public.events (inizio);

-- Una sessione live appartiene a un modulo: la lezione può puntarle.
alter table public.lessons drop constraint if exists lessons_live_event_fk;
alter table public.lessons
  add constraint lessons_live_event_fk
  foreign key (live_event_id) references public.events (id) on delete set null;


-- ----------------------------------------------------------------------------
-- 2. Il link della call — tabella a parte, di proposito
-- ----------------------------------------------------------------------------
-- Separata da "events" perché così il permesso di leggere il link è indipendente
-- dal permesso di vedere l'evento: chiunque vede che l'evento esiste, solo le
-- iscritte vedono dove ci si collega.
create table if not exists public.event_private (
  event_id  uuid primary key references public.events (id) on delete cascade,
  call_link text not null
);


-- ----------------------------------------------------------------------------
-- 3. Iscrizioni
-- ----------------------------------------------------------------------------
-- La chiave primaria (event_id, user_id) rende impossibile iscriversi due volte:
-- non è un controllo del codice, è una legge del database.
create table if not exists public.event_registrations (
  event_id   uuid not null references public.events (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  nome       text not null default '' check (char_length(nome) <= 60),
  cognome    text not null default '' check (char_length(cognome) <= 60),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index if not exists iscrizioni_utente_idx on public.event_registrations (user_id);


-- ----------------------------------------------------------------------------
-- 4. Vista: quante iscritte per evento (il NUMERO, mai i nomi)
-- ----------------------------------------------------------------------------
-- Qui security_invoker resta FALSO di proposito, al contrario di user_xp: la vista
-- deve poter contare TUTTE le iscrizioni, anche quelle che chi guarda non può
-- leggere. È sicuro perché l'unica cosa che esce è un numero: i nomi non compaiono
-- in nessuna colonna, quindi non c'è niente da far trapelare.
create or replace view public.event_counts as
  select event_id, count(*)::int as iscritte
  from public.event_registrations
  group by event_id;


-- ----------------------------------------------------------------------------
-- 5. Iscriversi — con il blocco della riga
-- ----------------------------------------------------------------------------
create or replace function public.iscriviti_evento(p_event_id uuid, p_nome text, p_cognome text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user    uuid := (select auth.uid());
  v_evento  public.events%rowtype;
  v_iscritte int;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;
  if coalesce(trim(p_nome), '') = '' or coalesce(trim(p_cognome), '') = '' then
    return jsonb_build_object('errore', 'dati_mancanti');
  end if;

  -- IL PUNTO CRITICO: "for update" blocca questa riga finché la funzione non
  -- finisce. Chi arriva nello stesso istante si mette in coda e conta DOPO di noi,
  -- quindi vede il posto già occupato invece di vederlo ancora libero.
  select * into v_evento from public.events where id = p_event_id for update;

  if not found or not v_evento.pubblicato then
    return jsonb_build_object('errore', 'evento_inesistente');
  end if;
  if v_evento.inizio <= now() then
    return jsonb_build_object('errore', 'evento_gia_iniziato');
  end if;

  if v_evento.posti_totali is not null then
    select count(*) into v_iscritte
    from public.event_registrations where event_id = p_event_id;

    if v_iscritte >= v_evento.posti_totali then
      return jsonb_build_object('errore', 'posti_esauriti');
    end if;
  end if;

  insert into public.event_registrations (event_id, user_id, nome, cognome)
  values (p_event_id, v_user, left(trim(p_nome), 60), left(trim(p_cognome), 60))
  on conflict (event_id, user_id) do update
    set nome = excluded.nome, cognome = excluded.cognome;

  return jsonb_build_object('iscritta', true);
end;
$$;


-- ----------------------------------------------------------------------------
-- 6. Annullare l'iscrizione
-- ----------------------------------------------------------------------------
create or replace function public.annulla_iscrizione(p_event_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user   uuid := (select auth.uid());
  v_inizio timestamptz;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;

  select inizio into v_inizio from public.events where id = p_event_id;
  if not found then
    return jsonb_build_object('errore', 'evento_inesistente');
  end if;
  -- A evento iniziato non si annulla: la presenza è già storia.
  if v_inizio <= now() then
    return jsonb_build_object('errore', 'evento_gia_iniziato');
  end if;

  delete from public.event_registrations
  where event_id = p_event_id and user_id = v_user;

  return jsonb_build_object('annullata', true);
end;
$$;


-- ----------------------------------------------------------------------------
-- 7. Il link della call, solo alle iscritte
-- ----------------------------------------------------------------------------
create or replace function public.link_call(p_event_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then return null; end if;

  if not exists (
    select 1 from public.event_registrations
    where event_id = p_event_id and user_id = v_user
  ) and not public.is_admin() then
    return null;
  end if;

  return (select call_link from public.event_private where event_id = p_event_id);
end;
$$;


-- ============================================================================
-- 8. Row Level Security
-- ============================================================================
alter table public.events              enable row level security;
alter table public.event_private       enable row level security;
alter table public.event_registrations enable row level security;

alter table public.events              force row level security;
alter table public.event_private       force row level security;
alter table public.event_registrations force row level security;

drop policy if exists "eventi: li vedono le utenti" on public.events;
create policy "eventi: li vedono le utenti" on public.events
  for select to authenticated using (pubblicato or public.is_admin());

drop policy if exists "eventi: li gestiscono le admin" on public.events;
create policy "eventi: li gestiscono le admin" on public.events
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Link della call: visibile SOLO a chi è iscritta a quell'evento.
drop policy if exists "link call: solo alle iscritte" on public.event_private;
create policy "link call: solo alle iscritte" on public.event_private
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.event_registrations r
      where r.event_id = event_private.event_id and r.user_id = (select auth.uid())
    )
  );

drop policy if exists "link call: lo gestiscono le admin" on public.event_private;
create policy "link call: lo gestiscono le admin" on public.event_private
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Iscrizioni: ognuna vede solo le proprie. Le altre si contano con event_counts.
drop policy if exists "iscrizioni: solo le mie" on public.event_registrations;
create policy "iscrizioni: solo le mie" on public.event_registrations
  for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "iscrizioni: correggo le mie" on public.event_registrations;
create policy "iscrizioni: correggo le mie" on public.event_registrations
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);


-- ============================================================================
-- 9. Permessi
-- ============================================================================
revoke all on public.events              from anon, authenticated;
revoke all on public.event_private       from anon, authenticated;
revoke all on public.event_registrations from anon, authenticated;

grant select on public.events        to authenticated;
grant select on public.event_private to authenticated;   -- filtrato dalla policy
grant select on public.event_counts  to authenticated;   -- solo numeri

-- Iscrizione e annullamento passano SOLO dalle funzioni: niente insert diretto,
-- altrimenti si scavalca il controllo dei posti.
grant select on public.event_registrations to authenticated;
grant update (nome, cognome) on public.event_registrations to authenticated;

grant insert, update, delete on public.events, public.event_private to authenticated;

revoke all on function public.iscriviti_evento(uuid, text, text) from public, anon;
revoke all on function public.annulla_iscrizione(uuid)           from public, anon;
revoke all on function public.link_call(uuid)                    from public, anon;

grant execute on function public.iscriviti_evento(uuid, text, text) to authenticated;
grant execute on function public.annulla_iscrizione(uuid)           to authenticated;
grant execute on function public.link_call(uuid)                    to authenticated;


-- ============================================================================
-- Come verificare
-- ============================================================================
--   -- 1. L'ultimo posto, con due browser diversi sullo stesso evento:
--   await supabase.rpc('iscriviti_evento', { p_event_id:'<id>', p_nome:'A', p_cognome:'A' })
--   -- atteso: una { iscritta: true }, l'altra { errore: 'posti_esauriti' }. Mai due sì.
--
--   -- 2. Il link della call senza essere iscritta:
--   await supabase.from('event_private').select('*')
--   -- atteso: zero righe (non un errore: proprio nessuna riga).
--
--   -- 3. Posso iscrivermi saltando la funzione?
--   await supabase.from('event_registrations').insert({ event_id:'<id>', user_id:'<mio>' })
--   -- atteso: permission denied.
--
--   -- 4. Vedo i nomi delle altre iscritte?
--   await supabase.from('event_registrations').select('*')
--   -- atteso: solo le MIE righe.
-- ============================================================================
