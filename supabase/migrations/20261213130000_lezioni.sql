-- ============================================================================
-- Sec4Her · Fase B3 — Lezioni, progressi, quiz e flag
-- ============================================================================
-- Come si applica:  npx supabase db push --remote
-- Scritta per poter essere rieseguita senza danni (if not exists / or replace).
--
-- IL PUNTO DI TUTTA QUESTA MIGRAZIONE:
-- oggi le risposte dei quiz e le flag stanno nel frontmatter dei file MDX, quindi
-- arrivano nel browser: un "curl" sulla lezione restituisce la flag in chiaro.
-- Qui le soluzioni finiscono in una tabella che il browser NON PUÒ LEGGERE, e la
-- verifica la fa il database. Il browser manda la risposta, il server dice sì o no.
--
-- Per una scuola di hacking questa non è una rifinitura: è la differenza tra
-- insegnare la sicurezza e dimostrare di non saperla applicare.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. Moduli del percorso
-- ----------------------------------------------------------------------------
create table if not exists public.modules (
  slug        text primary key,                       -- "01-basi-rete-web", = cartella in content/lezioni/
  numero      int  not null unique check (numero > 0),
  titolo      text not null,
  sottotitolo text,
  contenuto   text not null default '',
  approccio   text not null default '',
  descrizione text not null default '',
  aperto      boolean not null default false,         -- false = 🔒 prossimamente
  created_at  timestamptz not null default now()
);

comment on table public.modules is 'I moduli del percorso formativo. La mappa è pubblica: si legge anche senza login.';


-- ----------------------------------------------------------------------------
-- 2. Lezioni (solo i METADATI: il testo resta nei file MDX)
-- ----------------------------------------------------------------------------
create table if not exists public.lessons (
  id             uuid primary key default gen_random_uuid(),
  module_slug    text not null references public.modules (slug) on delete cascade,
  slug           text not null,                       -- nome del file MDX
  titolo         text not null,
  ordine         int  not null check (ordine > 0),
  durata_minuti  int  not null default 0 check (durata_minuti >= 0),
  xp             int  not null default 0 check (xp >= 0 and xp <= 1000),
  livello        text,
  avanzata       boolean not null default false,      -- si sblocca solo a basi del modulo completate
  prova_tipo     text not null default 'nessuna' check (prova_tipo in ('quiz', 'flag', 'nessuna')),
  prossima_slug  text,
  live_event_id  uuid,                                -- vincolo aggiunto nella migrazione degli eventi
  is_free        boolean not null default true,       -- false = solo per le socie (fase B7)
  published_at   timestamptz,                         -- null = bozza, non visibile
  created_at     timestamptz not null default now(),

  unique (module_slug, slug),
  unique (module_slug, ordine)
);

create index if not exists lessons_modulo_idx on public.lessons (module_slug, ordine);

comment on column public.lessons.live_event_id is 'Sessione live collegata. Il vincolo verso events si aggiunge nella migrazione B4.';


-- ----------------------------------------------------------------------------
-- 3. Domande dei quiz — SENZA la risposta giusta
-- ----------------------------------------------------------------------------
-- Questa tabella è leggibile. Contiene il testo della domanda e le opzioni, cioè
-- esattamente quello che serve per disegnare il quiz. Quale sia l'opzione giusta
-- NON sta qui: sta in lesson_secrets, che nessuno può leggere.
create table if not exists public.quiz_questions (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid not null references public.lessons (id) on delete cascade,
  ordine     int  not null check (ordine >= 0),
  domanda    text not null,
  opzioni    jsonb not null,
  unique (lesson_id, ordine),
  constraint opzioni_e_un_elenco check (jsonb_typeof(opzioni) = 'array')
);

create index if not exists quiz_lezione_idx on public.quiz_questions (lesson_id, ordine);


-- ----------------------------------------------------------------------------
-- 4. Le soluzioni — IL FORZIERE
-- ----------------------------------------------------------------------------
-- Nessun ruolo del browser può leggere questa tabella, nemmeno una riga, nemmeno
-- una colonna. Ci arrivano solo le funzioni di verifica qui sotto, che girano nel
-- database e restituiscono "giusto / sbagliato" senza mai rivelare la soluzione.
create table if not exists public.lesson_secrets (
  lesson_id         uuid primary key references public.lessons (id) on delete cascade,
  soglia            int not null default 70 check (soglia between 0 and 100),
  risposte_corrette jsonb,      -- [1, 0, 2, ...] indice dell'opzione giusta per ogni domanda
  spiegazioni       jsonb,      -- ["perché...", ...] mostrate SOLO dopo aver risposto
  flag_hash         text,       -- hash bcrypt della flag: dal database non si risale alla flag
  suggerimento      text
);

comment on table public.lesson_secrets is
  'Soluzioni di quiz e flag. MAI leggibile dal browser: ci accedono solo le funzioni di verifica.';


-- ----------------------------------------------------------------------------
-- 5. Progressi e tentativi
-- ----------------------------------------------------------------------------
create table if not exists public.lesson_progress (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  lesson_id    uuid not null references public.lessons (id) on delete cascade,
  punteggio    int  check (punteggio between 0 and 100),
  xp_assegnati int  not null default 0 check (xp_assegnati >= 0),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create index if not exists progressi_utente_idx on public.lesson_progress (user_id);

-- Serve a rallentare chi prova mille flag di seguito.
create table if not exists public.lesson_attempts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  lesson_id  uuid not null references public.lessons (id) on delete cascade,
  superato   boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists tentativi_utente_idx on public.lesson_attempts (user_id, lesson_id, created_at desc);


-- ----------------------------------------------------------------------------
-- 6. Vista: XP totali
-- ----------------------------------------------------------------------------
-- security_invoker = true è ESSENZIALE: senza, una vista gira con i permessi di
-- chi l'ha creata e scavalca l'RLS della tabella sotto, mostrando a chiunque gli
-- XP di tutte. Con questa opzione la vista rispetta l'RLS di chi la interroga.
create or replace view public.user_xp
with (security_invoker = true) as
  select user_id, coalesce(sum(xp_assegnati), 0)::int as xp, count(*)::int as lezioni_completate
  from public.lesson_progress
  group by user_id;


-- ----------------------------------------------------------------------------
-- 7. Una lezione è sbloccata?
-- ----------------------------------------------------------------------------
-- Le stesse regole di lib/lezioni.ts, qui perché è il server a doverle far valere:
--   · il modulo dev'essere aperto
--   · la prima lezione è sempre libera
--   · le altre si sbloccano quando la precedente (per ordine) è completata
--   · le lezioni avanzate aspettano che tutte le basi del modulo siano fatte
create or replace function public.lezione_sbloccata(p_lesson_id uuid, p_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lezione  public.lessons%rowtype;
  v_aperto   boolean;
  v_prec     uuid;
begin
  select * into v_lezione from public.lessons where id = p_lesson_id;
  if not found or v_lezione.published_at is null then return false; end if;

  select aperto into v_aperto from public.modules where slug = v_lezione.module_slug;
  if not coalesce(v_aperto, false) then return false; end if;

  -- Lezione avanzata: prima tutte le basi del modulo.
  if v_lezione.avanzata then
    if exists (
      select 1 from public.lessons l
      where l.module_slug = v_lezione.module_slug
        and not l.avanzata
        and l.published_at is not null
        and not exists (
          select 1 from public.lesson_progress p where p.lesson_id = l.id and p.user_id = p_user_id
        )
    ) then
      return false;
    end if;
  end if;

  -- La lezione precedente per ordine, se c'è, dev'essere completata.
  select l.id into v_prec
  from public.lessons l
  where l.module_slug = v_lezione.module_slug
    and l.published_at is not null
    and l.ordine < v_lezione.ordine
  order by l.ordine desc
  limit 1;

  if v_prec is null then return true; end if;

  return exists (
    select 1 from public.lesson_progress p where p.lesson_id = v_prec and p.user_id = p_user_id
  );
end;
$$;


-- ----------------------------------------------------------------------------
-- 8. Freno ai tentativi a raffica
-- ----------------------------------------------------------------------------
create or replace function public.troppi_tentativi(p_lesson_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) >= 10
  from public.lesson_attempts
  where user_id = p_user_id
    and lesson_id = p_lesson_id
    and created_at > now() - interval '1 minute';
$$;


-- ----------------------------------------------------------------------------
-- 9. Verifica del QUIZ
-- ----------------------------------------------------------------------------
-- Riceve le risposte, risponde con punteggio e spiegazioni. Le risposte giuste
-- non escono mai da questa funzione.
create or replace function public.verifica_quiz(p_lesson_id uuid, p_risposte int[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user       uuid := (select auth.uid());
  v_seg        public.lesson_secrets%rowtype;
  v_xp         int;
  v_giuste     int := 0;
  v_totale     int;
  v_punteggio  int;
  v_superato   boolean;
  i            int;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;
  if not public.lezione_sbloccata(p_lesson_id, v_user) then
    return jsonb_build_object('errore', 'lezione_bloccata');
  end if;
  if public.troppi_tentativi(p_lesson_id, v_user) then
    return jsonb_build_object('errore', 'troppi_tentativi');
  end if;

  select * into v_seg from public.lesson_secrets where lesson_id = p_lesson_id;
  if not found or v_seg.risposte_corrette is null then
    return jsonb_build_object('errore', 'quiz_non_configurato');
  end if;

  v_totale := jsonb_array_length(v_seg.risposte_corrette);
  if v_totale = 0 then
    return jsonb_build_object('errore', 'quiz_non_configurato');
  end if;

  for i in 0 .. v_totale - 1 loop
    if coalesce(p_risposte[i + 1], -1) = (v_seg.risposte_corrette ->> i)::int then
      v_giuste := v_giuste + 1;
    end if;
  end loop;

  v_punteggio := round((v_giuste::numeric / v_totale) * 100);
  v_superato  := v_punteggio >= v_seg.soglia;

  insert into public.lesson_attempts (user_id, lesson_id, superato)
  values (v_user, p_lesson_id, v_superato);

  if v_superato then
    select xp into v_xp from public.lessons where id = p_lesson_id;
    -- Gli XP si assegnano UNA VOLTA SOLA: rifare il quiz non ne regala altri.
    insert into public.lesson_progress (user_id, lesson_id, punteggio, xp_assegnati)
    values (v_user, p_lesson_id, v_punteggio, coalesce(v_xp, 0))
    on conflict (user_id, lesson_id) do update
      set punteggio = greatest(public.lesson_progress.punteggio, excluded.punteggio);
  end if;

  return jsonb_build_object(
    'superato',   v_superato,
    'punteggio',  v_punteggio,
    'giuste',     v_giuste,
    'totale',     v_totale,
    -- Le spiegazioni arrivano solo DOPO aver risposto, mai prima.
    'spiegazioni', coalesce(v_seg.spiegazioni, '[]'::jsonb)
  );
end;
$$;


-- ----------------------------------------------------------------------------
-- 10. Verifica della FLAG
-- ----------------------------------------------------------------------------
-- Si confronta un hash bcrypt: nel database la flag in chiaro non esiste, quindi
-- nemmeno chi aprisse il database la leggerebbe.
create or replace function public.verifica_flag(p_lesson_id uuid, p_flag text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user     uuid := (select auth.uid());
  v_seg      public.lesson_secrets%rowtype;
  v_xp       int;
  v_superato boolean;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;
  if not public.lezione_sbloccata(p_lesson_id, v_user) then
    return jsonb_build_object('errore', 'lezione_bloccata');
  end if;
  if public.troppi_tentativi(p_lesson_id, v_user) then
    return jsonb_build_object('errore', 'troppi_tentativi');
  end if;

  select * into v_seg from public.lesson_secrets where lesson_id = p_lesson_id;
  if not found or v_seg.flag_hash is null then
    return jsonb_build_object('errore', 'flag_non_configurata');
  end if;

  -- Confronto alla cieca: si ricalcola l'hash della flag inviata con lo stesso sale.
  v_superato := extensions.crypt(coalesce(trim(p_flag), ''), v_seg.flag_hash) = v_seg.flag_hash;

  insert into public.lesson_attempts (user_id, lesson_id, superato)
  values (v_user, p_lesson_id, v_superato);

  if v_superato then
    select xp into v_xp from public.lessons where id = p_lesson_id;
    insert into public.lesson_progress (user_id, lesson_id, punteggio, xp_assegnati)
    values (v_user, p_lesson_id, 100, coalesce(v_xp, 0))
    on conflict (user_id, lesson_id) do nothing;
  end if;

  return jsonb_build_object('superato', v_superato, 'suggerimento',
    case when v_superato then null else v_seg.suggerimento end);
end;
$$;


-- ----------------------------------------------------------------------------
-- 11. Lezione senza prova: "segna come completata"
-- ----------------------------------------------------------------------------
create or replace function public.completa_lezione(p_lesson_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_lez  public.lessons%rowtype;
begin
  if v_user is null then
    return jsonb_build_object('errore', 'non_autenticata');
  end if;

  select * into v_lez from public.lessons where id = p_lesson_id;
  if not found then
    return jsonb_build_object('errore', 'lezione_inesistente');
  end if;

  -- Una lezione CON prova non si può spuntare a mano: va superata la prova.
  if v_lez.prova_tipo <> 'nessuna' then
    return jsonb_build_object('errore', 'serve_la_prova');
  end if;
  if not public.lezione_sbloccata(p_lesson_id, v_user) then
    return jsonb_build_object('errore', 'lezione_bloccata');
  end if;

  insert into public.lesson_progress (user_id, lesson_id, xp_assegnati)
  values (v_user, p_lesson_id, coalesce(v_lez.xp, 0))
  on conflict (user_id, lesson_id) do nothing;

  return jsonb_build_object('superato', true);
end;
$$;


-- ----------------------------------------------------------------------------
-- 12. Hash di una flag (per le admin, quando si prepara una lezione)
-- ----------------------------------------------------------------------------
create or replace function public.hash_flag(p_flag text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'solo le admin';
  end if;
  return extensions.crypt(trim(p_flag), extensions.gen_salt('bf', 10));
end;
$$;


-- ============================================================================
-- 13. Row Level Security
-- ============================================================================
alter table public.modules         enable row level security;
alter table public.lessons         enable row level security;
alter table public.quiz_questions  enable row level security;
alter table public.lesson_secrets  enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.lesson_attempts enable row level security;

alter table public.modules         force row level security;
alter table public.lessons         force row level security;
alter table public.quiz_questions  force row level security;
alter table public.lesson_secrets  force row level security;
alter table public.lesson_progress force row level security;
alter table public.lesson_attempts force row level security;

-- MODULI: la mappa del percorso è pubblica, serve a far venire voglia di iscriversi.
drop policy if exists "moduli: li vedono tutte" on public.modules;
create policy "moduli: li vedono tutte" on public.modules
  for select to anon, authenticated using (true);

drop policy if exists "moduli: li gestiscono le admin" on public.modules;
create policy "moduli: li gestiscono le admin" on public.modules
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- LEZIONI: i metadati delle lezioni pubblicate si vedono (titolo, durata, XP).
-- Il CONTENUTO è un file MDX servito da Next.js, protetto dal controllo di sessione.
drop policy if exists "lezioni: metadati pubblicati" on public.lessons;
create policy "lezioni: metadati pubblicati" on public.lessons
  for select to authenticated using (published_at is not null or public.is_admin());

drop policy if exists "lezioni: le gestiscono le admin" on public.lessons;
create policy "lezioni: le gestiscono le admin" on public.lessons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- DOMANDE: visibili se la lezione è sbloccata per chi guarda.
drop policy if exists "domande: se la lezione è sbloccata" on public.quiz_questions;
create policy "domande: se la lezione è sbloccata" on public.quiz_questions
  for select to authenticated
  using (public.lezione_sbloccata(lesson_id, (select auth.uid())) or public.is_admin());

drop policy if exists "domande: le gestiscono le admin" on public.quiz_questions;
create policy "domande: le gestiscono le admin" on public.quiz_questions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- SOLUZIONI: nessuna policy di lettura. Nessuna. Nemmeno per le admin dal browser:
-- si modificano dal pannello Supabase o con una migrazione.
drop policy if exists "soluzioni: le scrivono le admin" on public.lesson_secrets;
create policy "soluzioni: le scrivono le admin" on public.lesson_secrets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- PROGRESSI: ognuna vede solo i propri. Si scrivono SOLO dalle funzioni di verifica.
drop policy if exists "progressi: solo i miei" on public.lesson_progress;
create policy "progressi: solo i miei" on public.lesson_progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "tentativi: solo i miei" on public.lesson_attempts;
create policy "tentativi: solo i miei" on public.lesson_attempts
  for select to authenticated using ((select auth.uid()) = user_id);


-- ============================================================================
-- 14. Permessi
-- ============================================================================
-- Il forziere: via tutto, da tutti. Ci arrivano solo le funzioni security definer.
revoke all on public.lesson_secrets from anon, authenticated;

-- Progressi e tentativi: in sola lettura. Nessuno si assegna XP da solo scrivendo
-- direttamente nella tabella: si passa dalle funzioni, che prima verificano.
revoke all on public.lesson_progress from anon, authenticated;
revoke all on public.lesson_attempts from anon, authenticated;
grant select on public.lesson_progress to authenticated;
grant select on public.lesson_attempts to authenticated;
grant select on public.user_xp        to authenticated;

revoke all on public.modules        from anon, authenticated;
revoke all on public.lessons        from anon, authenticated;
revoke all on public.quiz_questions from anon, authenticated;

grant select on public.modules to anon, authenticated;
grant select on public.lessons to authenticated;
grant select on public.quiz_questions to authenticated;
-- Scrittura dei contenuti: solo admin, filtrata comunque dalle policy qui sopra.
grant insert, update, delete on public.modules, public.lessons, public.quiz_questions, public.lesson_secrets to authenticated;

-- Le funzioni: eseguibili solo da chi ha fatto il login.
revoke all on function public.verifica_quiz(uuid, int[])   from public, anon;
revoke all on function public.verifica_flag(uuid, text)    from public, anon;
revoke all on function public.completa_lezione(uuid)       from public, anon;
revoke all on function public.hash_flag(text)              from public, anon;
revoke all on function public.lezione_sbloccata(uuid,uuid) from public, anon;
revoke all on function public.troppi_tentativi(uuid,uuid)  from public, anon;

grant execute on function public.verifica_quiz(uuid, int[])   to authenticated;
grant execute on function public.verifica_flag(uuid, text)    to authenticated;
grant execute on function public.completa_lezione(uuid)       to authenticated;
grant execute on function public.hash_flag(text)              to authenticated;
grant execute on function public.lezione_sbloccata(uuid,uuid) to authenticated;


-- ============================================================================
-- Come verificare
-- ============================================================================
--   -- 1. Il forziere è chiuso? (da loggata, nella console del browser)
--   await supabase.from('lesson_secrets').select('*')
--   -- atteso: permission denied. MAI una riga.
--
--   -- 2. Posso regalarmi XP scrivendo nei progressi?
--   await supabase.from('lesson_progress').insert({ lesson_id:'<id>', xp_assegnati:9999 })
--   -- atteso: permission denied.
--
--   -- 3. Una flag sbagliata viene rifiutata?
--   await supabase.rpc('verifica_flag', { p_lesson_id:'<id>', p_flag:'sec4her{sbagliata}' })
--   -- atteso: { superato: false }
--
--   -- 4. Dopo 10 tentativi in un minuto?
--   -- atteso: { errore: 'troppi_tentativi' }
-- ============================================================================
