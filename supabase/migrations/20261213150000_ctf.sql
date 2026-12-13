-- ============================================================================
-- Sec4Her · Fase B5 — CTF Groups
-- ============================================================================
-- Come si applica:  npx supabase db push --remote
--
-- Oggi i limiti (5 gruppi per CTF, 5 membri per gruppo, un solo gruppo a testa)
-- vivono in CtfProvider.tsx, cioè nel browser: basta la console degli strumenti
-- di sviluppo per scavalcarli tutti. Qui diventano regole del database.
--
-- Due difese diverse, e servono entrambe:
--   · i VINCOLI UNICI impediscono il doppione anche a due richieste simultanee;
--   · le FUNZIONI con blocco della riga impediscono di superare un conteggio.
-- Un vincolo unico non sa contare fino a 5; un conteggio da solo perde la corsa
-- tra due clic nello stesso istante.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. I CTF
-- ----------------------------------------------------------------------------
create table if not exists public.ctfs (
  id           uuid primary key default gen_random_uuid(),
  nome         text not null check (char_length(trim(nome)) between 2 and 80),
  link_ctftime text not null,
  inizio       timestamptz not null,
  fine         timestamptz not null,
  formato      text not null check (formato in ('Jeopardy', 'Attack-Defense')),
  livello      text not null check (livello in ('Principiante', 'Intermedio', 'Avanzato')),
  descrizione  text not null default '' check (char_length(descrizione) <= 200),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),

  -- Le stesse regole di lib/ctf.ts, qui perché il modulo si può aggirare.
  constraint fine_dopo_inizio check (fine > inizio),
  constraint link_e_di_ctftime check (link_ctftime like 'https://ctftime.org/_%')
);

create index if not exists ctfs_inizio_idx on public.ctfs (inizio desc);


-- ----------------------------------------------------------------------------
-- 2. I gruppi
-- ----------------------------------------------------------------------------
create table if not exists public.ctf_groups (
  id         uuid primary key default gen_random_uuid(),
  ctf_id     uuid not null references public.ctfs (id) on delete cascade,
  nome       text not null check (char_length(trim(nome)) between 2 and 30),
  nota       text not null default '' check (char_length(nota) <= 120),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Niente due gruppi con lo stesso nome nello stesso CTF, maiuscole a parte:
-- "Le Streghe" e "le streghe" sono lo stesso nome.
create unique index if not exists gruppi_nome_unico_per_ctf
  on public.ctf_groups (ctf_id, lower(trim(nome)));


-- ----------------------------------------------------------------------------
-- 3. Chi sta in quale gruppo
-- ----------------------------------------------------------------------------
-- ctf_id è copiato qui dal gruppo apposta: serve a far rispettare al DATABASE la
-- regola "un solo gruppo per CTF" con un vincolo unico. Senza questa colonna
-- servirebbe una query, e una query si può perdere in una corsa tra due clic.
create table if not exists public.ctf_group_members (
  group_id  uuid not null references public.ctf_groups (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  ctf_id    uuid not null references public.ctfs (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id),
  unique (ctf_id, user_id)   -- ← un solo gruppo per CTF, garantito dal database
);

create index if not exists membri_gruppo_idx on public.ctf_group_members (group_id);
create index if not exists membri_utente_idx on public.ctf_group_members (user_id);


-- ----------------------------------------------------------------------------
-- 4. Aggiungere un CTF
-- ----------------------------------------------------------------------------
create or replace function public.aggiungi_ctf(
  p_nome text, p_link text, p_inizio timestamptz, p_fine timestamptz,
  p_formato text, p_livello text, p_descrizione text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id   uuid;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;
  if p_fine <= p_inizio then
    return jsonb_build_object('errore', 'date_incoerenti');
  end if;
  if coalesce(p_link, '') not like 'https://ctftime.org/_%' then
    return jsonb_build_object('errore', 'link_non_valido');
  end if;

  insert into public.ctfs (nome, link_ctftime, inizio, fine, formato, livello, descrizione, created_by)
  values (trim(p_nome), trim(p_link), p_inizio, p_fine, p_formato, p_livello,
          left(coalesce(trim(p_descrizione), ''), 200), v_user)
  returning id into v_id;

  return jsonb_build_object('id', v_id);
exception
  when check_violation then return jsonb_build_object('errore', 'dati_non_validi');
end;
$$;


-- ----------------------------------------------------------------------------
-- 5. Creare un gruppo — limite 5 per CTF
-- ----------------------------------------------------------------------------
-- Chi crea il gruppo ci entra subito: le due cose avvengono nella stessa
-- transazione, quindi non può esistere un gruppo vuoto per metà operazione.
create or replace function public.crea_gruppo(p_ctf_id uuid, p_nome text, p_nota text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user    uuid := (select auth.uid());
  v_ctf     public.ctfs%rowtype;
  v_quanti  int;
  v_id      uuid;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;

  -- Blocca la riga del CTF: due persone che creano il 5º gruppo insieme si
  -- mettono in coda invece di passare entrambe.
  select * into v_ctf from public.ctfs where id = p_ctf_id for update;
  if not found then
    return jsonb_build_object('errore', 'ctf_inesistente');
  end if;
  if v_ctf.fine <= now() then
    return jsonb_build_object('errore', 'ctf_concluso');
  end if;

  select count(*) into v_quanti from public.ctf_groups where ctf_id = p_ctf_id;
  if v_quanti >= 5 then
    return jsonb_build_object('errore', 'troppi_gruppi');
  end if;

  if exists (select 1 from public.ctf_group_members where ctf_id = p_ctf_id and user_id = v_user) then
    return jsonb_build_object('errore', 'gia_in_un_gruppo');
  end if;

  insert into public.ctf_groups (ctf_id, nome, nota, created_by)
  values (p_ctf_id, trim(p_nome), left(coalesce(trim(p_nota), ''), 120), v_user)
  returning id into v_id;

  insert into public.ctf_group_members (group_id, user_id, ctf_id)
  values (v_id, v_user, p_ctf_id);

  return jsonb_build_object('id', v_id);
exception
  when unique_violation then return jsonb_build_object('errore', 'nome_gia_usato');
  when check_violation  then return jsonb_build_object('errore', 'nome_non_valido');
end;
$$;


-- ----------------------------------------------------------------------------
-- 6. Unirsi a un gruppo — limite 5 membri, uno solo per CTF
-- ----------------------------------------------------------------------------
create or replace function public.unisciti_gruppo(p_group_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user   uuid := (select auth.uid());
  v_gruppo public.ctf_groups%rowtype;
  v_fine   timestamptz;
  v_membri int;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;

  -- Blocca il gruppo: il 6º membro non entra nemmeno se clicca nello stesso istante del 5º.
  select * into v_gruppo from public.ctf_groups where id = p_group_id for update;
  if not found then
    return jsonb_build_object('errore', 'gruppo_inesistente');
  end if;

  select fine into v_fine from public.ctfs where id = v_gruppo.ctf_id;
  if v_fine <= now() then
    return jsonb_build_object('errore', 'ctf_concluso');
  end if;

  select count(*) into v_membri from public.ctf_group_members where group_id = p_group_id;
  if v_membri >= 5 then
    return jsonb_build_object('errore', 'gruppo_pieno');
  end if;

  insert into public.ctf_group_members (group_id, user_id, ctf_id)
  values (p_group_id, v_user, v_gruppo.ctf_id);

  return jsonb_build_object('entrata', true);
exception
  -- Scatta se è già in un altro gruppo dello stesso CTF: il vincolo unico
  -- (ctf_id, user_id) la ferma anche se i controlli sopra fossero aggirati.
  when unique_violation then return jsonb_build_object('errore', 'gia_in_un_gruppo');
end;
$$;


-- ----------------------------------------------------------------------------
-- 7. Uscire da un gruppo — e il gruppo vuoto sparisce
-- ----------------------------------------------------------------------------
create or replace function public.esci_gruppo(p_group_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user   uuid := (select auth.uid());
  v_rimasti int;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;

  delete from public.ctf_group_members
  where group_id = p_group_id and user_id = v_user;

  if not found then
    return jsonb_build_object('errore', 'non_eri_nel_gruppo');
  end if;

  -- Un gruppo senza nessuna dentro non serve a niente e occuperebbe un posto
  -- sui cinque disponibili: si cancella da solo.
  select count(*) into v_rimasti from public.ctf_group_members where group_id = p_group_id;
  if v_rimasti = 0 then
    delete from public.ctf_groups where id = p_group_id;
    return jsonb_build_object('uscita', true, 'gruppo_eliminato', true);
  end if;

  return jsonb_build_object('uscita', true);
end;
$$;


-- ============================================================================
-- 8. Row Level Security
-- ============================================================================
alter table public.ctfs              enable row level security;
alter table public.ctf_groups        enable row level security;
alter table public.ctf_group_members enable row level security;

alter table public.ctfs              force row level security;
alter table public.ctf_groups        force row level security;
alter table public.ctf_group_members force row level security;

drop policy if exists "ctf: li vedono le utenti" on public.ctfs;
create policy "ctf: li vedono le utenti" on public.ctfs
  for select to authenticated using (true);

drop policy if exists "ctf: lo corregge chi l'ha aggiunto" on public.ctfs;
create policy "ctf: lo corregge chi l'ha aggiunto" on public.ctfs
  for update to authenticated
  using ((select auth.uid()) = created_by or public.is_admin())
  with check ((select auth.uid()) = created_by or public.is_admin());

drop policy if exists "ctf: li elimina un'admin" on public.ctfs;
create policy "ctf: li elimina un'admin" on public.ctfs
  for delete to authenticated using (public.is_admin());

drop policy if exists "gruppi: li vedono le utenti" on public.ctf_groups;
create policy "gruppi: li vedono le utenti" on public.ctf_groups
  for select to authenticated using (true);

drop policy if exists "gruppi: nome e nota li cambia chi l'ha creato" on public.ctf_groups;
create policy "gruppi: nome e nota li cambia chi l'ha creato" on public.ctf_groups
  for update to authenticated
  using ((select auth.uid()) = created_by or public.is_admin())
  with check ((select auth.uid()) = created_by or public.is_admin());

drop policy if exists "gruppi: li elimina un'admin" on public.ctf_groups;
create policy "gruppi: li elimina un'admin" on public.ctf_groups
  for delete to authenticated using (public.is_admin());

-- I membri si vedono: servono per mostrare chi è in quale gruppo.
-- ⚠️ Si mostrano nome e iniziali dal profilo, MAI l'email.
drop policy if exists "membri: li vedono le utenti" on public.ctf_group_members;
create policy "membri: li vedono le utenti" on public.ctf_group_members
  for select to authenticated using (true);


-- ============================================================================
-- 9. Permessi
-- ============================================================================
revoke all on public.ctfs              from anon, authenticated;
revoke all on public.ctf_groups        from anon, authenticated;
revoke all on public.ctf_group_members from anon, authenticated;

grant select on public.ctfs              to authenticated;
grant select on public.ctf_groups        to authenticated;
grant select on public.ctf_group_members to authenticated;

-- Correzioni minori sì, ma solo sulle colonne di testo.
grant update (nome, nota) on public.ctf_groups to authenticated;
grant update (nome, descrizione, livello, formato) on public.ctfs to authenticated;
grant delete on public.ctfs, public.ctf_groups to authenticated;  -- filtrato: solo admin dalla policy

-- Creare, entrare e uscire passano SOLO dalle funzioni: è lì che vivono i limiti.
-- Nessun insert diretto, altrimenti i cinque gruppi diventano cinquanta.

revoke all on function public.aggiungi_ctf(text,text,timestamptz,timestamptz,text,text,text) from public, anon;
revoke all on function public.crea_gruppo(uuid, text, text) from public, anon;
revoke all on function public.unisciti_gruppo(uuid)         from public, anon;
revoke all on function public.esci_gruppo(uuid)             from public, anon;

grant execute on function public.aggiungi_ctf(text,text,timestamptz,timestamptz,text,text,text) to authenticated;
grant execute on function public.crea_gruppo(uuid, text, text) to authenticated;
grant execute on function public.unisciti_gruppo(uuid)         to authenticated;
grant execute on function public.esci_gruppo(uuid)             to authenticated;


-- ============================================================================
-- Come verificare (dalla console del browser, da loggata)
-- ============================================================================
--   -- 1. Il 6º gruppo viene rifiutato?
--   await supabase.rpc('crea_gruppo', { p_ctf_id:'<id>', p_nome:'Sesto', p_nota:'' })
--   -- atteso dopo cinque gruppi: { errore: 'troppi_gruppi' }
--
--   -- 2. Due gruppi nello stesso CTF?
--   -- atteso: { errore: 'gia_in_un_gruppo' }
--
--   -- 3. Il 6º membro?
--   await supabase.rpc('unisciti_gruppo', { p_group_id:'<pieno>' })
--   -- atteso: { errore: 'gruppo_pieno' }
--
--   -- 4. Posso saltare la funzione e infilarmi a mano?
--   await supabase.from('ctf_group_members').insert({ group_id:'<id>', user_id:'<mio>', ctf_id:'<id>' })
--   -- atteso: permission denied.
--
--   -- 5. Un CTF con un link che non è di CTFtime?
--   await supabase.rpc('aggiungi_ctf', { p_link:'https://sito-cattivo.it/', ... })
--   -- atteso: { errore: 'link_non_valido' }
-- ============================================================================
