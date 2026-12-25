-- ============================================================================
-- Sec4Her · Fase B7 — Membership: abbonamenti Stripe
-- ============================================================================
-- Come si applica:  npx supabase db push --remote
--
-- IL PROBLEMA DA CUI PARTE TUTTO
--
-- "Sei socia" è la frase che dà accesso a cose che costano. Se a deciderla fosse
-- il browser, chiunque aprisse la console se la direbbe da sola. Se a deciderla
-- fosse una nostra riga di codice che si fida di quello che arriva da internet,
-- basterebbe mandare una richiesta finta "pagamento riuscito".
--
-- Qui la frase la scrive UNA SOLA COSA: il webhook di Stripe, dopo aver
-- verificato la FIRMA del messaggio. Tutto il resto del sito può solo leggerla.
-- La colonna profiles.membership_status era già vietata in scrittura al ruolo
-- del browser dalla migrazione del 13/12 (permessi per colonna): questa
-- migrazione non la apre, aggiunge solo chi ha il diritto di cambiarla.
--
-- DUE COSE CHE SEMBRANO DETTAGLI E NON LO SONO
--
-- 1. STRIPE RIMANDA LO STESSO MESSAGGIO PIÙ VOLTE. È il suo comportamento
--    normale: se la nostra risposta tarda o si perde, riprova. Senza una
--    memoria di quello che abbiamo già elaborato, lo stesso pagamento verrebbe
--    applicato due volte. Per questo c'è stripe_events: una riga per messaggio,
--    chiave primaria sull'id. Il secondo inserimento non fallisce, semplicemente
--    non fa niente — ed è il database a garantirlo, non un "if".
--
-- 2. I MESSAGGI POSSONO ARRIVARE IN DISORDINE. Un "abbonamento aggiornato" del
--    minuto prima può arrivare dopo un "abbonamento disdetto". Per questo ogni
--    riga porta l'istante dell'evento (evento_at) e una scrittura più vecchia di
--    quella già registrata viene ignorata, invece di riportare indietro lo stato.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. Gli abbonamenti
-- ----------------------------------------------------------------------------
-- Una riga per abbonamento Stripe. Non è la fonte della verità sui pagamenti —
-- quella resta Stripe — è la nostra copia, per non dover chiamare Stripe a ogni
-- pagina. Qui NON entra nessun dato di pagamento: niente carte, niente IBAN,
-- niente indirizzi. Solo identificativi che da soli non valgono niente.
create table if not exists public.subscriptions (
  id                     text primary key,                    -- "sub_..." di Stripe
  user_id                uuid not null references public.profiles (id) on delete cascade,
  stripe_customer_id     text not null,
  stato                  text not null check (stato in (
                           'trialing', 'active', 'past_due', 'unpaid',
                           'canceled', 'incomplete', 'incomplete_expired', 'paused'
                         )),
  prezzo_id              text,                                 -- "price_..." : quale piano
  periodo_fine           timestamptz,                          -- fin quando è pagato
  annulla_a_fine_periodo boolean not null default false,       -- disdetta già chiesta
  evento_at              timestamptz not null default now(),   -- quando è successo, secondo Stripe
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index if not exists abbonamenti_utente_idx on public.subscriptions (user_id);
create index if not exists abbonamenti_cliente_idx on public.subscriptions (stripe_customer_id);

comment on table public.subscriptions is
  'Copia locale degli abbonamenti Stripe. La scrive solo il webhook firmato; il browser può solo leggere i propri.';


-- ----------------------------------------------------------------------------
-- 2. La memoria dei messaggi già visti
-- ----------------------------------------------------------------------------
-- Stripe rimanda lo stesso evento finché non gli rispondiamo 2xx. Questa tabella
-- è la differenza fra "pagamento applicato" e "pagamento applicato tre volte".
-- Nessun ruolo del browser la vede: non c'è niente da mostrare a nessuna.
create table if not exists public.stripe_events (
  id          text primary key,            -- "evt_..." : l'id che manda Stripe
  tipo        text not null,
  ricevuto_at timestamptz not null default now()
);

comment on table public.stripe_events is
  'Gli eventi Stripe già elaborati. Esiste solo per non applicare due volte lo stesso messaggio.';


-- ----------------------------------------------------------------------------
-- 3. Collegare l'utente al cliente Stripe
-- ----------------------------------------------------------------------------
-- Serve prima del pagamento: quando apriamo il Checkout creiamo (o ritroviamo)
-- un "customer" su Stripe e ne scriviamo qui l'id. Senza, quando più tardi
-- arriva un messaggio che parla solo di "cus_...", non sapremmo di chi parla.
create or replace function public.collega_cliente_stripe(p_user uuid, p_customer text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  update public.profiles set stripe_customer_id = p_customer, updated_at = now()
  where id = p_user;
end;
$$;


-- ----------------------------------------------------------------------------
-- 4. Registrare un evento, una volta sola
-- ----------------------------------------------------------------------------
-- Risponde true la PRIMA volta che vede quell'id, false tutte le altre.
-- Non è un controllo scritto da noi: è la chiave primaria che rifiuta il
-- doppione, e "on conflict do nothing" trasforma il rifiuto in un "no".
create or replace function public.evento_stripe_nuovo(p_id text, p_tipo text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_inserito int;
begin
  insert into public.stripe_events (id, tipo) values (p_id, p_tipo)
  on conflict (id) do nothing;
  get diagnostics v_inserito = row_count;
  return v_inserito = 1;
end;
$$;


-- ----------------------------------------------------------------------------
-- 5. Applicare un abbonamento
-- ----------------------------------------------------------------------------
-- L'unica porta per cambiare membership_status. Fa due cose insieme — scrive
-- l'abbonamento e aggiorna il profilo — e le fa dentro una transazione sola:
-- non può succedere che resti scritto l'abbonamento e non il profilo.
--
-- "security definer" qui NON è una difesa in più, e sarebbe disonesto scriverlo:
-- chi la chiama è il webhook con la chiave segreta, che nel database può già
-- tutto. Serve a tenere la regola in UN SOLO POSTO. Se la traduzione
-- "stato Stripe → stato nostro" vivesse nel codice dell'app, fra sei mesi
-- esisterebbe in due versioni diverse e nessuna saprebbe quale vale.
create or replace function public.applica_abbonamento(
  p_subscription  text,
  p_customer      text,
  p_stato         text,
  p_prezzo        text,
  p_periodo_fine  timestamptz,
  p_annulla       boolean,
  p_evento_at     timestamptz
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user       uuid;
  v_membership text;
  v_esistente  timestamptz;
begin
  -- Di chi è questo cliente? Lo sappiamo perché l'abbiamo scritto noi al Checkout.
  select id into v_user from public.profiles where stripe_customer_id = p_customer;
  if v_user is null then
    -- Non si inventa niente: meglio un evento non applicato e visibile nei log di
    -- Stripe che una membership assegnata alla persona sbagliata.
    return jsonb_build_object('errore', 'cliente_sconosciuto');
  end if;

  -- Fuori ordine: se abbiamo già registrato qualcosa di più recente, questo
  -- messaggio è vecchio e non deve riportare indietro lo stato.
  select evento_at into v_esistente from public.subscriptions where id = p_subscription;
  if v_esistente is not null and v_esistente > p_evento_at then
    return jsonb_build_object('ignorato', 'evento_piu_vecchio');
  end if;

  insert into public.subscriptions
    (id, user_id, stripe_customer_id, stato, prezzo_id, periodo_fine, annulla_a_fine_periodo, evento_at)
  values
    (p_subscription, v_user, p_customer, p_stato, p_prezzo, p_periodo_fine, coalesce(p_annulla, false), p_evento_at)
  on conflict (id) do update set
    stato                  = excluded.stato,
    prezzo_id              = excluded.prezzo_id,
    periodo_fine           = excluded.periodo_fine,
    annulla_a_fine_periodo = excluded.annulla_a_fine_periodo,
    evento_at              = excluded.evento_at,
    updated_at             = now();

  -- La traduzione fra il vocabolario di Stripe e il nostro. "trialing" vale come
  -- attiva: durante la prova la persona è socia a tutti gli effetti.
  v_membership := case p_stato
    when 'active'   then 'active'
    when 'trialing' then 'active'
    when 'past_due' then 'past_due'
    when 'unpaid'   then 'past_due'
    when 'canceled' then 'canceled'
    when 'incomplete_expired' then 'canceled'
    else 'none'   -- incomplete, paused: non ha ancora (o non ha più) diritto a niente
  end;

  update public.profiles set membership_status = v_membership, updated_at = now()
  where id = v_user;

  return jsonb_build_object('applicato', true, 'membership', v_membership);
end;
$$;


-- ============================================================================
-- 6. Row Level Security
-- ============================================================================
alter table public.subscriptions enable row level security;
alter table public.stripe_events enable row level security;

alter table public.subscriptions force row level security;
alter table public.stripe_events force row level security;

-- Ognuna vede il proprio abbonamento, e basta. Nessuna policy di scrittura:
-- dal browser non si scrive, punto. Non è una dimenticanza, è la regola.
drop policy if exists "abbonamenti: solo il mio" on public.subscriptions;
create policy "abbonamenti: solo il mio" on public.subscriptions
  for select to authenticated using ((select auth.uid()) = user_id or public.is_admin());

-- stripe_events: nessuna policy, quindi nessuna riga visibile a nessuno.
-- Ci arriva solo la chiave segreta del server, che salta l'RLS per sua natura.


-- ============================================================================
-- 7. Permessi
-- ============================================================================
revoke all on public.subscriptions from anon, authenticated;
revoke all on public.stripe_events from anon, authenticated;

grant select on public.subscriptions to authenticated;   -- filtrato dalla policy

-- Il webhook scrive con la chiave segreta, che salta l'RLS ma ha comunque bisogno dei
-- privilegi sulle tabelle. Scritti a mano invece di contare sui valori predefiniti: un
-- permesso implicito è un permesso che nessuno rilegge.
grant select, insert, update, delete on public.subscriptions to service_role;
grant select, insert, update, delete on public.stripe_events to service_role;

-- Le funzioni che toccano i soldi NON sono chiamabili dal browser. Nemmeno da
-- un'utente loggata: non c'è nessun caso in cui abbia senso.
revoke all on function public.collega_cliente_stripe(uuid, text) from public, anon, authenticated;
revoke all on function public.evento_stripe_nuovo(text, text)    from public, anon, authenticated;
revoke all on function public.applica_abbonamento(text, text, text, text, timestamptz, boolean, timestamptz)
  from public, anon, authenticated;

grant execute on function public.collega_cliente_stripe(uuid, text) to service_role;
grant execute on function public.evento_stripe_nuovo(text, text)    to service_role;
grant execute on function public.applica_abbonamento(text, text, text, text, timestamptz, boolean, timestamptz)
  to service_role;


-- ============================================================================
-- Come verificare
-- ============================================================================
--   -- 1. Da loggata, posso farmi socia da sola?
--   await supabase.from('profiles').update({ membership_status: 'active' }).eq('id', '<il mio id>')
--   -- atteso: errore di permesso sulla colonna (regola del 13/12, qui non toccata).
--
--   -- 2. Posso chiamare la funzione che assegna la membership?
--   await supabase.rpc('applica_abbonamento', { ... })
--   -- atteso: "permission denied for function applica_abbonamento".
--
--   -- 3. Posso leggere gli abbonamenti delle altre?
--   await supabase.from('subscriptions').select('*')
--   -- atteso: solo le mie righe (zero, finché non mi abbono).
--
--   -- 4. Posso leggere la memoria degli eventi Stripe?
--   await supabase.from('stripe_events').select('*')
--   -- atteso: permission denied. Non c'è nessun motivo per cui il browser la veda.
-- ============================================================================
