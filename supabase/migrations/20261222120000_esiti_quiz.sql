-- ============================================================================
-- Quiz: dire QUALI domande sono sbagliate, senza dire qual era la risposta giusta
-- ============================================================================
-- 22 dicembre 2026.
--
-- Perché. Oggi l'app ha smesso di correggere i quiz nel browser: manda le risposte
-- al server e riceve indietro l'esito. Perché la pagina possa segnare ✓ e ✗ accanto
-- a ogni domanda, però, l'esito deve dire anche DOVE si è sbagliato.
--
-- Il punto delicato è non esagerare. Restituire le risposte giuste renderebbe inutile
-- tutto il lavoro: basterebbe mandare cinque risposte a caso una volta sola per avere
-- la soluzione completa. Si restituisce quindi solo un elenco di vero/falso: impari
-- che la 3 era sbagliata e leggi la sua spiegazione, ma la soluzione non te la dà
-- nessuno. Si impara dalla spiegazione, non dalla soluzione.
--
-- Il resto della funzione è identico alla migrazione del 13 dicembre: soglia, XP
-- assegnati una volta sola, freno a 10 tentativi al minuto, spiegazioni solo dopo
-- aver risposto. Una migrazione già applicata non si modifica: si scrive quella dopo.
-- I permessi restano quelli di prima (create or replace non li tocca).
-- ============================================================================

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
  v_esiti      jsonb := '[]'::jsonb;
  v_giusta     boolean;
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
    v_giusta := coalesce(p_risposte[i + 1], -1) = (v_seg.risposte_corrette ->> i)::int;
    if v_giusta then
      v_giuste := v_giuste + 1;
    end if;
    -- Solo vero/falso: la risposta giusta non entra mai nell'esito.
    v_esiti := v_esiti || to_jsonb(v_giusta);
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
    'superato',    v_superato,
    'punteggio',   v_punteggio,
    'giuste',      v_giuste,
    'totale',      v_totale,
    'esiti',       v_esiti,
    -- Le spiegazioni arrivano solo DOPO aver risposto, mai prima.
    'spiegazioni', coalesce(v_seg.spiegazioni, '[]'::jsonb)
  );
end;
$$;

comment on function public.verifica_quiz(uuid, int[]) is
  'Corregge un quiz nel database. Restituisce punteggio, quali domande sono sbagliate e le spiegazioni. Non restituisce mai le risposte giuste.';
