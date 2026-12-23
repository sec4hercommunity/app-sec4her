-- ============================================================================
-- Sec4Her · Caricamento di moduli e lezioni nelle tabelle
-- ============================================================================
-- FILE GENERATO: non modificarlo a mano.
--   Si rigenera con:  npm run semina:lezioni
--   La verità sta nei file MDX di content/lezioni/ e nei moduli di data/lezioni-mock.ts.
--
-- Si applica con:  npx supabase db push --remote
-- Riapplicarlo non fa danni: ogni istruzione aggiorna la riga se c'è già (upsert), e i
-- progressi delle utenti non vengono toccati da nessuna parte.
--
-- COSA CAMBIA PER CHI USA IL SITO
-- Finché queste tabelle erano vuote, la verifica delle prove passava dal frontmatter letto
-- sul server: sicura, ma senza freno sui tentativi e senza memoria dei progressi. Da qui in
-- avanti correggono verifica_quiz e verifica_flag dentro Postgres, che frenano a 10 tentativi
-- al minuto e assegnano gli XP una volta sola.
-- ============================================================================

begin;


-- ----------------------------------------------------------------------------
-- Moduli del percorso (la mappa è pubblica: si legge anche senza login)
-- ----------------------------------------------------------------------------

insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values ('01-basi-rete-web', 1, 'Basi di rete e web', null,
        'Come funziona il web: protocolli, richieste e risposte HTTP, infrastruttura.', 'Schemi + esempi pratici. Obiettivo: capire, non memorizzare.', 'Il web è uno scambio di messaggi. Qui impariamo a leggerli: cosa chiede il browser, cosa risponde il server e come ci si mette in mezzo con un proxy. Niente teoria astratta: OSI, TCP/UDP e subnetting arrivano quando servono.', true)
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;

insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values ('02-vulnerabilita-web', 2, 'Vulnerabilità web', 'OWASP Top 10',
        'XSS, SQL injection, IDOR, autenticazione.', 'Lezioni estratte dai lab e dai CTF reali di founder e co-founder, non PDF generici.', 'Le vulnerabilità più comuni del web, viste dal lato di chi attacca: dove nascono, quali domande farsi davanti a un target, come si riconoscono. Il metodo prima della soluzione.', true)
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;

insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values ('03-lab-pratici', 3, 'Lab pratici', null,
        'PortSwigger Web Security Academy.', 'Fatti insieme, guidati step by step.', 'I lab della Web Security Academy di PortSwigger, affrontati insieme e guidati passo per passo.', false)
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;

insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values ('04-ctf-di-gruppo', 4, 'CTF di gruppo', null,
        'Giornate di sfide in team.', 'Si impara 1000x più che da sole.', 'Giornate di Capture The Flag in squadra: si impara mille volte di più che da sole.', false)
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;

insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values ('05-bug-bounty', 5, 'Bug bounty', null,
        'Piccoli team che cacciano vulnerabilità reali.', 'Quando si è pronte, ci si supporta a vicenda.', 'Piccoli team che cercano vulnerabilità reali. I bug trovati restano confidenziali: dall’esperienza estraiamo solo il metodo.', false)
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;

insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values ('06-lab-nostro', 6, 'Lab nostro', null,
        'Ambiente controllato per attacchi simulati, 100% legale.', 'Costruito insieme, come team.', 'Un ambiente controllato per attacchi simulati, 100% legale, costruito insieme come team.', false)
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;

insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values ('07-eventi-a-tema', 7, 'Eventi a tema', null,
        'OSINT, social engineering, privacy.', 'Per allargare l’orizzonte oltre il web hacking.', 'OSINT, social engineering e privacy: per allargare l’orizzonte oltre il web hacking.', false)
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;


-- ----------------------------------------------------------------------------
-- Lezioni: solo i METADATI. Il testo resta nei file MDX, serviti da Next.js.
-- ----------------------------------------------------------------------------

-- Modulo 1 · Basi di rete e web

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('01-basi-rete-web', '01-networking-le-basi', 'Networking: le basi (quelle che servono davvero)', 1,
   15, 50, 'Da zero', false,
   'quiz', '02-intercettiamo-un-login', now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- 5 domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 0, 'Cos''è un protocollo?', '["Un tipo di cavo di rete","Un accordo su come due sistemi si parlano","Un programma antivirus"]'::jsonb
from public.lessons where module_slug = '01-basi-rete-web' and slug = '01-networking-le-basi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 1, 'Cosa fa il DNS?', '["Cifra i messaggi","Traduce un nome (google.com) in un indirizzo IP","Blocca i siti pericolosi"]'::jsonb
from public.lessons where module_slug = '01-basi-rete-web' and slug = '01-networking-le-basi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 2, 'Vuoi inviare username e password in un login. Quale metodo usa di solito il browser?', '["GET","POST","404"]'::jsonb
from public.lessons where module_slug = '01-basi-rete-web' and slug = '01-networking-le-basi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 3, 'Il server risponde 403. Cosa significa?', '["Tutto ok, ecco la pagina","Pagina non trovata","Non sei autorizzata"]'::jsonb
from public.lessons where module_slug = '01-basi-rete-web' and slug = '01-networking-le-basi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 4, 'Un sito usa HTTPS (lucchetto 🔒). Quindi…', '["È sicuro al 100%, non può avere vulnerabilità","Il messaggio viaggia cifrato, ma il sito può comunque avere vulnerabilità","Usa la porta 80"]'::jsonb
from public.lessons where module_slug = '01-basi-rete-web' and slug = '01-networking-le-basi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = '01-basi-rete-web' and l.slug = '01-networking-le-basi'
  and q.ordine >= 5;

-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, 70, '[1,1,1,2,1]'::jsonb, '["Esatto: un protocollo è solo un insieme di regole condivise per comunicare. HTTP, DNS, TLS… sono tutti accordi.","Il DNS è la rubrica del web: tu scrivi il nome, lui ti dà il numero.","POST = ''ti mando qualcosa''. I dati del login viaggiano nel BODY della richiesta.","401/403 = non autorizzata. 200 = ok, 404 = non trovato, 500 = errore del server.","HTTPS protegge la lettera in viaggio, non rende onesto il destinatario. XSS e SQL injection restano possibili."]'::jsonb
from public.lessons where module_slug = '01-basi-rete-web' and slug = '01-networking-le-basi'
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('01-basi-rete-web', '02-intercettiamo-un-login', 'Intercettiamo un login (simulazione)', 2,
   20, 50, 'Da zero', false,
   'flag', null, now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- La flag NON si salva: si salva il suo hash bcrypt, calcolato qui da Postgres.
-- Dal database non si risale alla flag; il confronto lo fa verifica_flag ricalcolando l'hash.
insert into public.lesson_secrets (lesson_id, flag_hash, suggerimento)
select id, extensions.crypt('sec4her{ho_cambiato_la_lettera}', extensions.gen_salt('bf', 10)), 'La flag compare nella risposta del server quando entri come admin.'
from public.lessons where module_slug = '01-basi-rete-web' and slug = '02-intercettiamo-un-login'
on conflict (lesson_id) do update set
  flag_hash = excluded.flag_hash, suggerimento = excluded.suggerimento,
  risposte_corrette = null, spiegazioni = null;

-- Modulo 2 · Vulnerabilità web

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('02-vulnerabilita-web', '01-controllo-accessi', 'Controllo degli accessi e privilege escalation', 1,
   35, 50, 'Base', false,
   'quiz', '02-autenticazione', now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- 5 domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 0, 'Qual è la differenza tra autenticazione e controllo accessi (autorizzazione)?', '["Sono la stessa cosa con due nomi diversi","Autenticazione = chi sei; controllo accessi = cosa puoi fare","Autenticazione = cosa puoi fare; controllo accessi = chi sei"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '01-controllo-accessi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 1, 'Il link ad /admin non compare nel sito, ma scrivendo l''URL a mano la pagina si apre. Perché è un problema?', '["Perché nascondere un link non è proteggerlo: il controllo dei permessi va fatto sul server","Perché il link andava messo più in basso nella pagina","Perché bastava toglierlo anche da robots.txt"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '01-controllo-accessi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 2, 'In un IDOR cambi id=wiener in id=carlos nell''URL e vedi i dati di Carlos. A cosa doveva fidarsi il server?', '["Al numero scritto nell''URL, perché lo manda il browser","Alla sessione (il cookie), non all''id che scrivi tu nell''URL","A nessuno dei due: doveva usare un GUID casuale"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '01-controllo-accessi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 3, 'Qual è la differenza tra escalation verticale e orizzontale?', '["Verticale = stesso tipo di utente; orizzontale = ruoli diversi","Verticale = sali di potere (utente → admin); orizzontale = resti al tuo livello ma accedi alle risorse di un altro utente","Sono due nomi per lo stesso attacco"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '01-controllo-accessi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 4, 'Un''azione è protetta solo sul metodo POST, ma funziona anche in GET. Cosa insegna questo caso?', '["Che bisogna bloccare solo la GET","Che l''azione va protetta a prescindere dal metodo, negando per default i metodi non previsti","Che il cookie di sessione non conta"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '01-controllo-accessi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = '02-vulnerabilita-web' and l.slug = '01-controllo-accessi'
  and q.ordine >= 5;

-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, 70, '[1,0,1,1,1]'::jsonb, '["Prima l''autenticazione verifica chi sei, poi il controllo accessi decide cosa puoi vedere o fare. L''IDOR e le escalation vivono quasi sempre nel secondo, non nel primo.","Nascondere non è proteggere (security by obscurity). Il controllo dei permessi va fatto sul server a ogni accesso alla funzione, non nascondendo il link nel front-end.","Il server deve fidarsi della sessione, non del valore che scrivi tu. Rendere l''id imprevedibile (GUID) non è un controllo accessi: va verificata la proprietà della risorsa.","Verticale = su/giù, poteri diversi (utente che diventa admin). Orizzontale = di fianco, stesso tipo di utente ma risorse altrui (il classico IDOR).","Proteggere un solo metodo lascia una porta di servizio aperta. Si protegge l''azione a prescindere dal metodo e si nega per default ciò che non è previsto."]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '01-controllo-accessi'
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('02-vulnerabilita-web', '02-autenticazione', 'Vulnerabilità di autenticazione', 2,
   35, 50, 'Base', false,
   'quiz', '03-xss', now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- 5 domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 0, 'Cos''è la «username enumeration»?', '["Provare mille password sullo stesso account","Notare piccole differenze nel comportamento del sito per capire quali username esistono davvero","Indovinare l''email dell''admin"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '02-autenticazione'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 1, 'Il sito blocca l''IP dopo troppi tentativi, ma lo capisce leggendo l''header X-Forwarded-For. Perché è un errore?', '["Perché l''header è scritto dall''utente: se lo scrivi tu, non è una prova","Perché X-Forwarded-For è deprecato","Perché andava usato il cookie al posto dell''header"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '02-autenticazione'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 2, 'In un «simple bypass» della 2FA il codice non serve nemmeno. Qual è il difetto?', '["Il codice era troppo corto","Il server ti considera loggata dopo la password, non dopo il codice: basta navigare all''URL interno","La 2FA era disattivata"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '02-autenticazione'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 3, 'In un cookie trovi la password «protetta» con Base64. Cosa significa?', '["È cifrata in modo sicuro","Base64 non è cifratura: è solo codifica reversibile, si decodifica in un attimo","È stata hashata con salt"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '02-autenticazione'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 4, 'Il token di reset password è valido, ma l''identità di chi resettare arriva da un campo «username» nel secondo POST. Qual è il problema?', '["Il token andava messo nell''email","L''utente da resettare deve derivare dal token, non da un campo modificabile dall''utente","Il reset via email è sempre sicuro"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '02-autenticazione'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = '02-vulnerabilita-web' and l.slug = '02-autenticazione'
  and q.ordine >= 5;

-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, 70, '[1,0,1,1,1]'::jsonb, '["Status code, messaggio d''errore o tempo di risposta leggermente diversi tradiscono se un username è valido. La difesa: stesso codice, stesso messaggio, stesso tempo in tutti i casi.","Regola d''oro: se lo scrivi tu, non è una prova. L''attaccante cambia X-Forwarded-For a ogni richiesta e ogni tentativo sembra da un IP nuovo.","Lo stato «loggato» va dato dopo ENTRAMBI i fattori. Se arriva già dopo la password, il secondo fattore è un cartello, non una serratura: si salta navigando alla pagina interna.","Base64 è un travestimento, non una serratura. Chiunque lo intercetti lo decodifica. E un MD5 senza salt è crackabile: il salt è ciò che spezza il crack offline.","Ogni passo va legato all''identità vera lato server. Se chi resettare lo decide un campo che controlli tu, resetti la password di chiunque: il buono regalo è vero, ma lo intesti a voce."]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '02-autenticazione'
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('02-vulnerabilita-web', '03-xss', 'Cross-Site Scripting (XSS)', 3,
   40, 50, 'Base', false,
   'quiz', '04-injection-ssrf-secrets', now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- 5 domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 0, 'Cos''è davvero una XSS, al di là del payload?', '["Un bug del JavaScript del browser","Un fallimento del confine di fiducia: l''app mette l''input nella pagina e il browser lo tratta come codice invece che come testo","Un attacco che funziona solo sui siti senza HTTPS"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '03-xss'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 1, 'Qual è la vera differenza tra reflected, stored e DOM-based?', '["Il payload usato","DOVE atterra l''input e QUANDO parte","Il browser che si usa"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '03-xss'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 2, 'Qual è LA domanda chiave da farsi su ogni input?', '["Quanto è lungo il mio input?","Dove finisce il mio input nella risposta, e qual è il contesto che lo circonda?","Il sito usa React o no?"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '03-xss'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 3, 'Per cacciare una reflected XSS conviene guardare «View Source» o «Inspect»?', '["Inspect, perché mostra il DOM vivo","View Source, perché mostra l''HTML grezzo che il server ha mandato","Sono equivalenti"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '03-xss'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 4, 'Il tuo input compare in due punti della risposta: uno codificato in modo sicuro, uno no. Cosa insegna?', '["Di fermarsi alla prima occorrenza","Di controllare SEMPRE tutte le occorrenze del marcatore: il primo punto può essere sicuro, il secondo sfruttabile","Che il sito non è vulnerabile"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '03-xss'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = '02-vulnerabilita-web' and l.slug = '03-xss'
  and q.ordine >= 5;

-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, 70, '[1,1,1,1,1]'::jsonb, '["La vulnerabilità non riguarda «il JavaScript»: riguarda il trust boundary. Il browser non distingue il codice dello sviluppatore da quello iniettato dall''attaccante: per lui è tutto uguale.","Reflected vive nel link/richiesta e parte quando la vittima ci clicca; stored è salvato e colpisce ogni visitatore; DOM-based è tutto nel JavaScript lato client.","Il contesto è tutto: lo stesso input richiede payload diversi se atterra nel testo HTML, in un attributo, dentro uno script o in un URL. Il contesto determina il payload, sempre.","View Source mostra l''HTML grezzo del server; Inspect mostra il DOM già modificato dal JavaScript. Per la reflected serve il sorgente grezzo.","Fermarsi alla prima = perdere il bug. E ricorda: non esiste «il payload giusto», conta il concetto (dove atterra + cosa è filtrato). Concetto > payload."]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '03-xss'
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('02-vulnerabilita-web', '04-injection-ssrf-secrets', 'Injection, SSRF e secrets nel codice', 4,
   35, 60, 'Intermedio', false,
   'quiz', '05-parser-differential-ssti', now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- 5 domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 0, 'Qual è il principio unico dietro injection, SSRF e secrets?', '["Usano tutti lo stesso payload","SOURCE → SINK: input non fidato attraversa l''app e raggiunge un''operazione pericolosa; è reale solo se niente in mezzo lo neutralizza","Colpiscono solo i database"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '04-injection-ssrf-secrets'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 1, 'Quando un input è davvero «iniettabile» in una query?', '["Quando è molto lungo","Quando può cambiare ciò che la query FA, non solo ciò che CERCA","Sempre, se contiene un apice"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '04-injection-ssrf-secrets'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 2, 'Cosa decide se un endpoint che scarica una URL è vulnerabile a SSRF?', '["Se l''attaccante può controllare l''HOST di destinazione","Se l''URL è lunga","Se usa HTTP invece di HTTPS"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '04-injection-ssrf-secrets'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 3, 'Hai trovato una password nel codice e l''hai cancellata dal file. Basta?', '["Sì, non è più nel codice","No: Git la ricorda per sempre; va RUOTATA. Spostarla è solo pulizia, la rotazione la neutralizza","Basta aggiungerla a .gitignore"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '04-injection-ssrf-secrets'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 4, 'Perché gli scanner automatici (SAST) danno spesso falsi positivi su questi bug?', '["Perché sono lenti","Perché vedono il flusso source→sink ma spesso non vedono la protezione in mezzo","Perché non leggono il codice"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '04-injection-ssrf-secrets'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = '02-vulnerabilita-web' and l.slug = '04-injection-ssrf-secrets'
  and q.ordine >= 5;

-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, 70, '[1,1,0,1,1]'::jsonb, '["Sono tre istanze della stessa idea: un input non attendibile (source) arriva a un''operazione pericolosa (sink) senza essere neutralizzato.","Dato come VALORE (parametro bound) = sicuro: cerca quella stringa. Dato come SINTASSI = bucato: esegue logica iniettata. Le query parametrizzate separano il dato dal comando.","L''SSRF riguarda la destinazione. Se l''host è fisso e validato e l''input finisce solo nella query string, non è SSRF: non puoi spostare la richiesta.","Non puoi de-pubblicare un segreto: resta in git history, fork, log, backup. La rotazione è il fix; spostarlo fuori dal codice è solo cleanup.","Il giudizio umano serve a verificare COSA c''è tra source e sink: un sanitizer che interrompe il taint rende sicuro un flusso che lo scanner segnala comunque."]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '04-injection-ssrf-secrets'
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('02-vulnerabilita-web', '05-parser-differential-ssti', 'Parser differential + SSTI → RCE', 5,
   30, 80, 'Avanzato', true,
   'quiz', '06-jwt-kid-traversal-lfi', now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- 5 domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 0, 'Cos''è un «parser differential»?', '["Un parser più veloce degli altri","Due pezzi di codice che leggono lo stesso input con regole diverse: sfrutti il loro disaccordo","Un errore di sintassi nel codice"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '05-parser-differential-ssti'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 1, 'Cos''è un''SSTI (Server-Side Template Injection)?', '["Un attacco al browser della vittima","L''input dell''utente finisce nel template come modello/codice invece che come dato, e il motore lo esegue","Un furto di cookie"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '05-parser-differential-ssti'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 2, 'Nell''SSTI si prova prima con qualcosa come «7*7». Perché?', '["Per fare danni subito","Per confermare che l''input viene eseguito (se esce 49, non il testo) prima di tentare qualsiasi cosa seria","Perché è il payload finale"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '05-parser-differential-ssti'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 3, 'Perché questa challenge è pericolosa quanto lo è?', '["Perché usa Ruby","Perché due bug innocui da soli, concatenati, diventano RCE: il bypass arriva all''SSTI che esegue codice","Perché il sito era lento"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '05-parser-differential-ssti'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 4, 'Qual è la difesa corretta contro il parser differential?', '["Scrivere una regex più lunga","Validare con lo STESSO parser con cui l''app poi agisce: un solo parser per input","Bloccare tutte le email con parentesi"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '05-parser-differential-ssti'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = '02-vulnerabilita-web' and l.slug = '05-parser-differential-ssti'
  and q.ordine >= 5;

-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, 70, '[1,1,1,1,1]'::jsonb, '["Validatore vs router, front-end vs back-end: quando due componenti interpretano lo stesso input diversamente, nasce un bypass. È lo stesso DNA dell''X-Original-URL.","Input trattato come dato = sicuro (il motore lo mostra). Input trattato come codice/modello = letale (lo esegue): può portare a RCE, il controllo della macchina.","Prova prima, esegui dopo: il test innocuo dimostra che l''input è valutato come codice. Non si spara il payload finale alla cieca.","I bug gravi spesso sono catene, non falle singole. Un parser differential è «solo» un bypass; un SSTI da solo va raggiunto. Insieme = RCE.","Due interpreti diversi = disaccordo = bug. Si parsa una volta sola, si valida il risultato parsato. Per l''SSTI: template statici, dati in slot definiti (come le prepared statement)."]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '05-parser-differential-ssti'
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;

insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  ('02-vulnerabilita-web', '06-jwt-kid-traversal-lfi', 'JWT kid traversal + lettura file locale', 6,
   30, 80, 'Avanzato', true,
   'quiz', null, now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);

-- 5 domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 0, 'HS256 è un algoritmo simmetrico. Qual è la conseguenza per la sicurezza?', '["Nessuna, è sempre sicuro","La stessa chiave firma e verifica: se conosci (o controlli) la chiave, puoi forgiare token validi a piacere","Serve una chiave diversa per ogni utente"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '06-jwt-kid-traversal-lfi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 1, 'Il campo «kid» del JWT viene usato per aprire un file (es. la chiave). Qual è il difetto?', '["Il kid è troppo corto","Il kid è controllato dall''attaccante e finisce in un percorso file senza sanificazione: path traversal sulla scelta della chiave","Il kid non serve a niente"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '06-jwt-kid-traversal-lfi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 2, 'Cos''è il path traversal?', '["Un modo per velocizzare l''app","Infilare ../ in un percorso per far leggere al programma un file fuori dalla cartella prevista","Un tipo di cifratura"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '06-jwt-kid-traversal-lfi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 3, 'La funzione playlist valida il nome del file ma non il contenuto. Cosa insegna?', '["Che validare il filename basta","Che la protezione parziale è il nemico: se validi solo una parte dell''input, l''altra è la falla","Che le playlist sono sempre sicure"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '06-jwt-kid-traversal-lfi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, 4, 'Qual è il filo che lega kid traversal e playlist abuse?', '["Usano lo stesso linguaggio","Il sistema si fida di qualcosa che il client controlla (il kid, il contenuto della playlist): se lo scrivi tu, non è una prova","Sono entrambi attacchi al browser"]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '06-jwt-kid-traversal-lfi'
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;

delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = '02-vulnerabilita-web' and l.slug = '06-jwt-kid-traversal-lfi'
  and q.ordine >= 5;

-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, 70, '[1,1,1,1,1]'::jsonb, '["Se l''attaccante riesce a far usare al server una chiave che conosce, la firma non garantisce più niente e può fabbricarsi un token da admin.","Non si deve mai far scegliere al client la chiave di verifica. Puntando kid a un file dal contenuto noto/vuoto, l''attaccante conosce la chiave e firma lui stesso un token da admin.","La radice è sempre la stessa: input dell''utente usato in un percorso file senza sanificazione.","Hanno protetto una via d''ingresso (il filename) e lasciato aperta l''altra (il contenuto, con schema file://). Stesso pattern dell''X-Original-URL: la protezione guarda nel posto sbagliato.","È lo stesso principio di Authentication. E i bug gravi sono catene: un file-read e un token-forge, da soli mezze cose, insieme danno compromissione."]'::jsonb
from public.lessons where module_slug = '02-vulnerabilita-web' and slug = '06-jwt-kid-traversal-lfi'
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;


commit;

-- ============================================================================
-- Riepilogo di questo caricamento: 7 moduli, 8 lezioni.
-- ============================================================================