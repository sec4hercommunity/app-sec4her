/* ============================================================================
   SEC4HER · TRACKER — LA FONTE DI VERITÀ
   ============================================================================
   Questo è l'UNICO file da modificare quando il progetto cambia.
   Tutto il resto (la scena 3D, i conteggi, le percentuali, i pannelli) si
   ricalcola da solo da qui.

   STATI POSSIBILI, solo questi tre:
     'fatto'  ✓  finito e verificato
     'corso'  ◐  iniziato, non finito
     'manca'  ✕  non ancora iniziato

   Per aggiungere una voce: copia una riga, cambia i campi. Non serve toccare
   nient'altro. Vedi LEGGIMI.md.
   ========================================================================= */

window.PROGETTO = {
  nome: 'Sec4Her',
  slogan: 'HACK THE FUTURE',
  aggiornato: '2026-12-25',
  scadenza: '2026-12-31',

  // Il motore: cosa è, in una frase.
  motore: {
    titolo: 'La piattaforma',
    sottotitolo: 'Next.js 16 · Supabase · Vercel',
    descrizione:
      'Il sito è la porta e la scuola: brand, lezioni e membership. La community vive su Discord. ' +
      'Il browser mostra, il server decide: tutto ciò che dà un vantaggio (XP, sblocchi, posti, ruoli) si decide sul server.',
  },

  /* --------------------------------------------------------------------------
     CARBURANTE — cosa serve al motore per girare davvero.
     Senza questi, l'applicazione non funziona o funziona a metà.
     -------------------------------------------------------------------------- */
  carburante: [
    {
      nome: 'Progetto Supabase',
      stato: 'fatto',
      nota: 'Progetto "sec4her", regione eu-west-1 (Irlanda, UE → GDPR ok), Postgres 17. RIATTIVATO il 23/12 e verificato (DNS e REST rispondono). Era andato in pausa il 22/12: sul piano gratuito i progetti si fermano dopo ~7 giorni senza traffico, e l’indirizzo del database smette proprio di esistere nel DNS — sembra un guasto, è solo risparmio. Si riattiva dal pannello in un clic. Da ricordare per il lancio: un sito pubblicato che resta fermo una settimana si sveglia col database spento.',
    },
    {
      nome: 'Variabili d’ambiente (.env.local)',
      stato: 'fatto',
      nota: 'URL e chiave pubblica inseriti. Verificato che git li ignori: non finiranno mai su GitHub.',
    },
    {
      nome: 'Tabelle del database',
      stato: 'corso',
      nota: '13 tabelle create e protette: profiles, modules, lessons, quiz_questions, lesson_secrets, lesson_progress, lesson_attempts, events, event_private, event_registrations, ctfs, ctf_groups, ctf_group_members. 15 tabelle dal 25/12: aggiunte subscriptions e stripe_events (fase B7, migrazione applicata). Il 23/12 applicata anche la migrazione del 22/12 (esiti_quiz): ora il quiz può dire QUALI domande hai sbagliato senza rivelare la risposta giusta. Nessuna migrazione in sospeso.',
    },
    {
      nome: 'Impostazioni Auth nel pannello',
      stato: 'fatto',
      nota: 'FATTE il 23/12, e da codice invece che a mano: password minima 8, password con lettere e numeri, Redirect URL /auth/conferma. Stanno in supabase/config.jsonc e si applicano con “npx supabase config push”. Il file era pieno di valori di default da sviluppo locale: spingerlo così com’era avrebbe spento il secondo fattore (MFA) e abbassato il freno sulle email da 1 minuto a 1 secondo. Riallineato prima di spingere: 13 differenze diventate 3.',
    },
    {
      nome: 'Template email in italiano',
      stato: 'corso',
      nota: 'SCRITTI e versionati il 23/12 (supabase/templates/), ma Supabase BLOCCA la modifica dei template sul piano gratuito finché si usa il suo servizio email: vale anche dal pannello, non solo da riga di comando. Si sbloccano collegando un SMTP nostro. Cosa cambia davvero: il template standard manda un codice legato al browser da cui ti sei registrata, quindi se apri l’email sul telefono e ti eri registrata dal computer il link non apre la sessione. I nostri usano token_hash e funzionano da qualsiasi dispositivo.',
    },
    {
      nome: 'Servizio email vero (SMTP)',
      stato: 'manca',
      fase: 'sblocca due cose',
      nota: 'NON serve per sviluppare: per 2-3 account di prova le email di cortesia di Supabase bastano. Serve per APRIRE. Sono poche unità all’ora: al lancio, dalla quarta iscritta in poi l’email non arriva, e chi non riceve la conferma non entra mai. Dal 23/12 sappiamo che lo stesso servizio blocca anche i template personalizzati. Resend (3.000 email/mese gratis) risolve volume e template in una mossa, e fa partire le email dal nostro mittente invece che da uno condiviso con migliaia di progetti, quindi finiscono meno in spam. VINCOLO: pretende un dominio nostro verificato, quindi viene DOPO il dominio. Mai provarlo con indirizzi inventati: i rimbalzi bruciano la reputazione del mittente e Resend sospende l’account sopra il 2-3%.',
    },
    {
      nome: 'Sito online (Vercel)',
      stato: 'manca',
      nota: 'Mai pubblicato. Finché resta solo in locale, nessuna può provarlo e i link delle email non funzionano da telefono. Procedura passo-passo scritta il 21/12: docs/PUBBLICARE-ONLINE.md.',
    },
    {
      nome: 'Chiavi Stripe',
      stato: 'manca',
      nota: 'Servono solo alla Fase B7 (membership). Rimandato a gennaio: non serve per andare online.',
    },
    {
      nome: 'Bot e OAuth Discord',
      stato: 'manca',
      nota: 'Fase B8, rimandato a gennaio. I ruoli si assegnano a mano nel frattempo.',
    },
  ],

  /* --------------------------------------------------------------------------
     SISTEMI — i gruppi che orbitano attorno al motore.
     "orbita" = distanza dal centro (1 = più vicino/fondamentale, 3 = più esterno).
     -------------------------------------------------------------------------- */
  sistemi: [
    {
      id: 'fondamenta',
      nome: 'Fondamenta',
      icona: '⚙',
      orbita: 1,
      descrizione: 'Lo scheletro tecnico su cui sta in piedi tutto il resto.',
      nodi: [
        { nome: 'Next.js 16.5.3', stato: 'fatto', nota: 'Aggiornato il 19/12 (16.5.1 \u2192 16.5.3) insieme a Supabase, TypeScript e oxlint. npm audit: 0 vulnerabilit\u00e0.' },
        { nome: 'TypeScript + Tailwind v4', stato: 'fatto', nota: 'Tema del brand in app/globals.css con @theme.' },
        { nome: 'Build e lint puliti', stato: 'fatto', nota: 'npm run build e npm run lint passano entrambi. 41 pagine.' },
        { nome: 'Contenuti MDX', stato: 'fatto', nota: 'Le lezioni sono file MDX letti dal server, con componenti dedicati.' },
        { nome: 'Pubblicazione su Vercel', stato: 'manca', nota: 'Mai fatta. È il modo per smettere di lavorare al buio.' },
        { nome: 'Lavoro unito su main', stato: 'corso', fase: 'urgente', nota: 'main ha 1 solo commit; su backend-auth ce ne sono quasi 60, tutti spinti su GitHub. Testo della pull request pronto da incollare in docs/PR-backend-auth.md, con l\u2019indirizzo per aprirla, l\u2019ordine di lettura per la revisione (6 file bastano, non 199) e l\u2019elenco delle prove che servono DUE account e che quindi deve fare la co-founder. Finch\u00e9 non \u00e8 unita, pubblicare su Vercel metterebbe online la versione vuota.' },
      ],
    },

    {
      id: 'pubblicazione',
      nome: 'Pubblicazione',
      icona: '◉',
      orbita: 1,
      descrizione: 'Come il sito smette di essere localhost e diventa un indirizzo che si può dare a qualcuno. Guida passo-passo in docs/PUBBLICARE-ONLINE.md.',
      nodi: [
        { nome: 'Un solo database, anche in produzione', stato: 'corso', nota: 'Scelta da tenere a mente: non esiste un ambiente di test separato. Il progetto Supabase su cui stiamo sviluppando è lo STESSO che servirà il sito pubblico. Va bene così (un secondo progetto vuol dire due database, due serie di chiavi e migrazioni da applicare due volte), ma ha una conseguenza precisa: gli account di prova di oggi resteranno nel database delle iscritte vere. Prima del lancio vanno cancellati, e vanno svuotate le tabelle con i dati finti di prova. Da mettere nella checklist del pentest.' },
        { nome: 'Guida alla pubblicazione', stato: 'fatto', nota: 'Scritta il 21/12: docs/PUBBLICARE-ONLINE.md. Sette passi, dalla creazione dell’account al dominio, con i tre errori che rompono la registrazione.' },
        { nome: 'Account Vercel', stato: 'fatto', nota: 'FATTO il 23/12, piano Hobby gratuito, entrando con GitHub: nessuna carta, nessun costo. Hobby è identico a Pro per tutto quello che serve ora, HTTPS compreso.' },
        { nome: 'PASSARE A VERCEL PRO', stato: 'manca', fase: 'prima di incassare', nota: 'DA NON DIMENTICARE, scritto qui apposta. Non c’entra niente con HTTPS: il lucchetto nel browser ce l’ha già Hobby, gratis e rinnovato da solo. Pro (20 $/mese) serve per un solo motivo: le condizioni d’uso di Vercel VIETANO l’uso commerciale sul piano Hobby. Il giorno in cui parte il primo abbonamento Stripe, il sito sta fuori dalle regole finché non si passa a Pro. Momento esatto in cui farlo: insieme alla Fase B7 (Stripe), non prima. Prima di allora pagare sarebbe soldi buttati.' },
        { nome: 'Repo collegato a Vercel', stato: 'manca', nota: 'Da quel momento ogni git push ripubblica il sito da solo, e ogni pull request ottiene un indirizzo di anteprima che la co-founder può aprire senza installare niente.' },
        { nome: 'Variabili d’ambiente su Vercel', stato: 'manca', nota: 'Le tre NEXT_PUBLIC_. SITE_URL deve essere l’indirizzo vero: se resta localhost, chi si registra riceve un link rotto e noi non ce ne accorgiamo. Mai la chiave service_role: scavalca RLS e in una NEXT_PUBLIC_ finirebbe nel browser di chiunque.' },
        { nome: 'Site URL e Redirect URL di produzione', stato: 'manca', nota: 'Supabase rifiuta di rimandare l’utente a un indirizzo che non conosce: è una difesa contro gli open redirect. Senza questo passo la registrazione si rompe in produzione.' },
        { nome: 'Landing pubblica', stato: 'fatto', fase: 'Fase 1', nota: 'FATTA il 22/12. La radice non rimanda più al login: è una vetrina vera, con il percorso dei 7 moduli, cosa si trova dentro e il metodo. Nessun link porta a una pagina riservata, così una visitatrice non sbatte contro la schermata di accesso. Il titolo è scritto nell’HTML e non disegnato da JavaScript: è quello che legge Google e quello che finisce nell’anteprima quando si incolla il link in chat.' },
        { nome: 'Dominio sec4her', stato: 'manca', fase: 'sblocca Resend', nota: '10-15 €/anno da un registrar: è l’UNICA spesa obbligatoria di tutto il progetto prima di incassare. HTTPS lo fa Vercel da solo e lo rinnova da solo, anche su Hobby. Da sapere: Resend pretende un dominio tuo per spedire a indirizzi qualsiasi, quindi l’ordine è prima il dominio e poi le email vere. E comunque un indirizzo tipo sec4her-xyz.vercel.app non si mette su un volantino. Cambiando dominio vanno rifatte le variabili e i Redirect URL.' },
      ],
    },

    {
      id: 'accesso',
      nome: 'Accesso e utenti',
      icona: '⚿',
      orbita: 1,
      descrizione: 'Chi entra, come entra, e cosa il server sa di lei. Fasi B1 e B2.',
      nodi: [
        { nome: 'Registrazione + conferma email', stato: 'fatto', fase: 'B1', nota: 'Provata con un account vero il 13/12: la mail arriva.' },
        { nome: 'Login e logout', stato: 'fatto', fase: 'B1', nota: 'Provati dal vivo. I messaggi d’errore non rivelano quali email siano registrate (niente enumerazione account).' },
        { nome: 'Password dimenticata', stato: 'fatto', fase: 'B1', nota: 'Risposta sempre identica, che l’email esista o no.' },
        { nome: 'Sessione verificata sul server', stato: 'fatto', fase: 'B1', nota: 'lib/dal.ts con getClaims(): verifica la FIRMA del token, non si fida del cookie. Doppia difesa con proxy.ts.' },
        { nome: 'Tabella profiles + trigger', stato: 'fatto', fase: 'B2', nota: 'Applicata al database il 13/12. Il profilo nasce da solo a ogni registrazione.' },
        { nome: 'Pagina Il mio profilo', stato: 'fatto', fase: 'B2', nota: 'Cambio di nome e cognome. Verificata dal vivo.' },
        { nome: 'Conferma email da telefono', stato: 'corso', nota: 'Due problemi, non uno. (1) Il link punta a localhost: si risolve pubblicando su Vercel. (2) Anche dopo, il template standard di Supabase manda un codice legato al browser da cui ti sei registrata: se ti iscrivi dal computer e apri l’email dal telefono, la sessione non si apre lo stesso. Lo risolvono solo i nostri template (token_hash), che però il piano gratuito blocca. Regola intanto: registrati e apri il link dallo stesso dispositivo.' },
        { nome: 'Cancellazione account', stato: 'fatto', fase: 'legale', nota: 'FATTA il 25/12. GDPR art. 17: in fondo a Il mio profilo, non nascosta \u2014 andarsene dev\u2019essere facile quanto iscriversi, e renderlo difficile sarebbe un dark pattern oltre che contrario al Regolamento. Chiede la PASSWORD, non una spunta: un computer lasciato aperto e una persona di passaggio basterebbero a cancellare l\u2019account di un\u2019altra. Cancella a cascata profilo, progressi, XP, iscrizioni e appartenenza ai gruppi; restano i CTF e i gruppi creati per le altre, senza pi\u00f9 il nome attaccato. La funzione cancella_il_mio_account non accetta parametri di proposito: non c\u2019\u00e8 nessun id da falsificare. DA PROVARE con un account di prova, non col tuo: non si torna indietro.' },
        { nome: 'Informativa privacy + consenso', stato: 'corso', fase: 'legale', nota: 'PAGINA SCRITTA il 25/12 (/privacy, pubblica, collegata dal footer e sopra il pulsante Crea account: il consenso informato va dato PRIMA, non trovato dopo). Dice quali dati, perch\u00e9, dove stanno (Irlanda, UE), chi altro li vede, per quanto, e i diritti. MANCANO TRE DATI CHE SOLO VOI POTETE DARE, marcati SOSTITUISCI e evidenziati in giallo nella pagina: chi \u00e8 il titolare del trattamento, l\u2019indirizzo, la data di pubblicazione. Non li inventiamo: un\u2019informativa con un nome sbagliato dentro \u00e8 peggio di nessuna informativa, perch\u00e9 dichiara il falso a chi si fida.' },
        { nome: 'Cambio email', stato: 'fatto', nota: 'FATTO il 25/12, in fondo a Il mio profilo. Non \u00e8 un campo come gli altri: l\u2019email \u00e8 la chiave di riserva dell\u2019account, perch\u00e9 chi la controlla pu\u00f2 chiedere \u201cpassword dimenticata\u201d ed entrare \u2014 spostarla \u00e8 pi\u00f9 pericoloso che cancellare l\u2019account. Quindi: sta chiuso dietro un bottone, chiede la PASSWORD, e Supabase manda la conferma a ENTRAMBI gli indirizzi (double_confirm_changes). Finch\u00e9 non si clicca su tutti e due non cambia niente: se qualcuno ci provasse, la proprietaria lo scopre da un\u2019email che non ha chiesto. L\u2019errore non dice mai se quell\u2019indirizzo \u00e8 gi\u00e0 registrato: lo direbbe a chi prova indirizzi a caso per scoprire chi \u00e8 iscritta.' },
      ],
    },

    {
      id: 'database',
      nome: 'Database',
      icona: '▤',
      orbita: 2,
      descrizione: 'Le tabelle e le regole che decidono chi vede cosa. Niente RLS = chiunque legge tutto.',
      nodi: [
        { nome: 'profiles', stato: 'fatto', fase: 'B2', nota: 'Con RLS attiva e forzata.' },
        { nome: 'RLS sui profili', stato: 'fatto', fase: 'B2', nota: 'Verificato dal vivo: un’anonima che prova a leggere i profili riceve permission denied.' },
        { nome: 'Permessi per colonna', stato: 'fatto', fase: 'B2', nota: 'La difesa che conta: le regole RLS proteggono le RIGHE, non le COLONNE. Senza questo, un’utente poteva modificare la propria riga e scriversi ruolo=admin. Verificato dal vivo.' },
        { nome: 'is_admin()', stato: 'fatto', fase: 'B2', nota: 'In uso dal 25/12: la decidono le policy di scrittura su events ed event_private, cio\u00e8 l\u2019area admin. Prima era pronta e non la chiamava nessuno. La prima admin esiste dal 25/12, messa a mano dal Table Editor: nessuna pu\u00f2 promuoversi da sola, ed \u00e8 per questo che la prima si mette cos\u00ec.' },
        { nome: 'Migrazioni versionate (CLI)', stato: 'fatto', nota: 'Supabase CLI collegata: le migrazioni stanno nel repo e si applicano con un comando, invece del copiaincolla nel pannello. Dal 23/12 vale anche per le IMPOSTAZIONI (supabase/config.jsonc, “config push”): il pannello ha decine di interruttori e nessuna memoria di chi li ha mossi, il file sì. Regola: sempre “config diff” prima di “config push”.' },
        { nome: 'Test RLS con due account', stato: 'manca', nota: 'Le due prove che contano — A non legge il profilo di B, A non riesce a farsi admin — vanno fatte con due account veri. Finora verificato solo da anonima.' },
        { nome: 'lessons + progressi + XP', stato: 'fatto', fase: 'B3', nota: 'CHIUSA il 23/12, dopo tabelle (13/12) e verifica delle prove (22/12). Caricati 7 moduli e 8 lezioni con 35 risposte di quiz e 1 flag; nel database la flag \u00e8 solo un hash bcrypt. I progressi si leggono da lesson_progress (lib/progressi.ts). VERIFICATO DAL VIVO il 24/12: quiz superato, F5, e la spunta \u00e8 rimasta con i suoi 50 XP e la lezione successiva sbloccata. Prima di oggi ricaricare la pagina azzerava tutto: per una scuola era il difetto peggiore possibile, perch\u00e9 il percorso \u00e8 tutto il senso del prodotto. Il caricamento non \u00e8 SQL scritto a mano ma generato da \u201cnpm run semina:lezioni\u201d, che legge i file MDX con le stesse funzioni che usa il sito: cos\u00ec la verit\u00e0 resta una sola, i file.' },
        { nome: 'events + iscrizioni', stato: 'fatto', fase: 'B4', nota: 'TABELLE il 13/12, APP COLLEGATA il 24/12. La pagina Eventi legge dal database sul server: iscriversi e annullare passano da iscriviti_evento e annulla_iscrizione, quindi l\u2019ultimo posto lo assegna il database bloccando la riga, non il browser. La modale dice \u201cSei iscritta!\u201d solo DOPO il s\u00ec del server: dirlo prima vorrebbe dire mentire a chi \u00e8 arrivata seconda. Il link della call non \u00e8 pi\u00f9 nascosto nell\u2019HTML: per chi non \u00e8 iscritta non arriva proprio nella pagina, perch\u00e9 lo filtra la policy su event_private. Il primo evento vero \u00e8 stato creato il 25/12 dall\u2019area admin, e l\u2019avviso giallo \u201ceventi finti\u201d \u00e8 sparito da solo: \u00e8 il segnale che la pagina ha smesso di leggere data/eventi-mock.ts. Flusso admin provato dal vivo, esito positivo. Visto l\u2019evento vero in pagina \u00e8 saltata fuori una bruttura: il conto alla rovescia stampava il primo pezzo dell\u2019UUID (\u201ccountdown --evento e379af26\u201d). Coi dati finti era uno slug leggibile e sembrava un nome; ora mostra il tema. Non era un problema di sicurezza \u2014 l\u2019id di un evento pubblico sta gi\u00e0 nell\u2019URL \u2014 solo una cosa brutta che si vede solo con i dati veri.' },
        { nome: 'ctfs + gruppi', stato: 'fatto', fase: 'B5', nota: 'TABELLE il 13/12, APP COLLEGATA il 25/12. I limiti 5 gruppi / 5 membri / un gruppo per CTF stavano in CtfProvider, cio\u00e8 nel browser: bastava la console per scavalcarli. Ora li fa valere il database e la pagina li usa solo per disegnare le barre. Aggiunta la vista ctf_membri: per mostrare chi \u00e8 in un gruppo serve il nome delle altre, ma le regole di profiles lasciano leggere solo la propria riga \u2014 e deve restare cos\u00ec, perch\u00e9 in una community di donne nella sicurezza l\u2019elenco di chi c\u2019\u00e8 dentro \u00e8 a sua volta un dato da proteggere. La vista espone nome e iniziale del cognome, MAI l\u2019email: nel browser l\u2019identit\u00e0 di un membro \u00e8 l\u2019id dell\u2019account. Manca: inserire i CTF veri (tabella vuota, avviso giallo in sviluppo).' },
        { nome: 'Collegare l\u2019app alle tabelle', stato: 'fatto', fase: 'B3-B5', nota: 'CHIUSA il 25/12. Lezioni (23/12), Eventi (24/12) e CTF (25/12) leggono tutti dal database sul server e scrivono tramite le funzioni di Postgres. I dati finti di data/*-mock.ts restano solo come esempio in sviluppo, con un avviso giallo in pagina quando sono loro a comparire. In produzione non si vedono mai: l\u00e0 una tabella vuota resta una pagina vuota.' },
        { nome: 'Caricare i dati veri', stato: 'corso', nota: 'LEZIONI il 23/12: 7 moduli e 8 lezioni nel database, rigenerabili con \u201cnpm run semina:lezioni\u201d. PRIMO EVENTO VERO il 25/12, creato dall\u2019area admin. Restano i CTF (data/ctf-mock.ts) e le sessioni live: da qui in poi non \u00e8 pi\u00f9 lavoro di codice, \u00e8 roba da scrivere dall\u2019area admin quando c\u2019\u00e8 qualcosa di vero da annunciare.' },
        { nome: 'subscriptions', stato: 'fatto', fase: 'B7', nota: 'APPLICATE al database il 25/12 (migrazione 20261225180000) e provate dall’esterno: subscriptions e stripe_events chiuse al browser (401 permission denied), e le tre funzioni che toccano i soldi — applica_abbonamento, collega_cliente_stripe, evento_stripe_nuovo — non sono chiamabili da nessun ruolo del browser (401 permission denied for function). Chiamarle può solo la chiave segreta del server, cioè il webhook, dopo aver verificato la firma. Le scrive solo il webhook firmato; dal browser si legge il proprio abbonamento e basta. stripe_events esiste perch\u00e9 Stripe rimanda lo stesso messaggio finch\u00e9 non riceve un 2xx: senza, un pagamento verrebbe applicato due volte, e a dire di no \u00e8 la chiave primaria, non un if. Ogni riga porta l\u2019istante dell\u2019evento: un messaggio vecchio arrivato in ritardo non riporta indietro lo stato.' },
      ],
    },

    {
      id: 'sicurezza',
      nome: 'Sicurezza',
      icona: '⛨',
      orbita: 1,
      descrizione: 'Siamo un brand di cybersecurity: un breach sarebbe fatale per la credibilità.',
      nodi: [
        { nome: 'Password mai gestite a mano', stato: 'fatto', nota: 'Hashing e sessioni li fa Supabase Auth.' },
        { nome: 'Segreti fuori da GitHub', stato: 'fatto', nota: 'Verificato: .env.local e supabase/.temp/ sono ignorati da git, e nessuna chiave compare nei commit.' },
        { nome: 'Niente open redirect', stato: 'fatto', nota: 'percorsoInterno() in lib/validazione.ts. Il 19/12 la revisione di sicurezza ha trovato un bypass: \u201c/<TAB>//sito.com\u201d passava i controlli, ma i browser cancellano le tabulazioni dagli indirizzi e diventava \u201c//sito.com\u201d, cioè un altro sito. Arrivava come ?da=/%09//sito.com. Corretto togliendo i caratteri di controllo PRIMA dei controlli; 13 varianti d\u2019attacco riprovate, tutte bloccate.' },
        { nome: 'Pagine riservate mai statiche', stato: 'fatto', nota: 'Sono tutte dinamiche: senza login non esiste HTML scaricabile con il contenuto.' },
        { nome: 'Validazione rifatta sul server', stato: 'fatto', nota: 'Le regole del browser si aggirano: le Server Action le rieseguono tutte.' },
        { nome: 'Quiz e flag verificati sul server', stato: 'fatto', fase: 'B3', nota: 'CHIUSO il 22/12, PROVATO CON UN ACCOUNT VERO il 25/12: 11 prove su 11 (npm run prova:lezioni). Prima una sola richiesta a /lezioni consegnava 35 risposte giuste e la flag: misurato con curl, non dedotto. Ora il browser manda le risposte e riceve solo l\u2019esito. Verificato da loggata: le soluzioni restano illeggibili (403) anche con una chiave valida, scriversi XP a mano viene rifiutato (403), e l\u2019esito dice QUALI domande sono sbagliate ma non quale fosse la risposta giusta. La prima versione dello script era difettosa e girava senza sessione: dichiarava \u201cprotetto\u201d perch\u00e9 non era entrata nessuna. Un controllo che si autoassolve \u00e8 peggio che non averlo.' },
        { nome: 'Header di sicurezza (CSP)', stato: 'fatto', fase: 'B9', nota: 'FATTI il 25/12 (lib/intestazioni.ts, applicati da proxy.ts). Sono l\u2019ultima rete: finch\u00e9 il nostro codice \u00e8 corretto non cambiano niente, servono il giorno in cui una riga sbagliata \u2014 nostra o di una libreria aggiornata \u2014 lascia entrare uno script estraneo. Senza, quello script pu\u00f2 fare tutto ci\u00f2 che potrebbe fare l\u2019utente; con, il browser si rifiuta di eseguirlo. Pagine riservate: CSP con nonce diverso a ogni richiesta e strict-dynamic. Il nonce viaggia anche sulla RICHIESTA, non solo sulla risposta: senza quel passaggio Next non lo mette sui propri script e la CSP li blocca tutti, cio\u00e8 si rompe il sito nel tentativo di proteggerlo. VERIFICATO: 22 script con nonce, 0 senza. Pagine pubbliche: niente nonce, perch\u00e9 sono file gi\u00e0 pronti e un nonce per richiesta le renderebbe lente proprio per chi ancora non ci conosce \u2014 l\u00e0 non c\u2019\u00e8 contenuto scritto da utenti, quindi non c\u2019\u00e8 niente da iniettare. Aggiunti anche nosniff, Referrer-Policy, X-Frame-Options DENY (clickjacking), Permissions-Policy e HSTS. CORRETTO lo stesso giorno: in locale la CSP rompeva \u201cnpm run dev\u201d con \u201ceval() is not supported\u201d, perch\u00e9 React in sviluppo usa eval() per ricostruire gli stack degli errori (in produzione non lo fa mai), Turbopack ricarica via websocket e il riquadro rosso degli errori vive in un worker blob. Ora in sviluppo quelle tre cose sono permesse, in produzione no \u2014 e a deciderlo \u00e8 NODE_ENV, cio\u00e8 next build, non una nostra promessa. Verificato su entrambe: in produzione \u201cunsafe-eval\u201d e \u201cws:\u201d non compaiono.' },
        { nome: 'Limiti di frequenza nostri', stato: 'fatto', fase: 'B9', nota: 'ACCESO il 23/12 caricando le lezioni nel database e PROVATO DAL VIVO il 25/12 con un account vero: dopo 10 tentativi in un minuto il server smette di rispondere al quiz. Il freno vive dentro verifica_quiz e verifica_flag, quindi prima, con le tabelle vuote, non frenava niente. Per il login ci si appoggia a Supabase (il 429 \u00e8 gestito).' },
        { nome: 'Pentest interno', stato: 'manca', fase: 'B9', nota: 'Checklist già scritta in docs/TEST-CHECKLIST.md. Da fare prima del lancio.' },
      ],
    },

    {
      id: 'corsi',
      nome: 'Corsi e contenuti',
      icona: '✇',
      orbita: 2,
      descrizione: 'Il percorso in 7 moduli. Le lezioni sono file MDX scritti dalle founder.',
      nodi: [
        { nome: 'Modulo 1 · Basi di rete e web', stato: 'corso', nota: '2 lezioni su 2 scritte: "Networking: le basi" e "Intercettiamo un login". Riviste il 13/12: didatticamente molto buone, tecnicamente corrette. Un solo rilievo: nel quiz 401 e 403 hanno la stessa spiegazione, ma il modulo 2 insegna proprio la differenza (401 = chi sei, 403 = cosa puoi fare).' },
        { nome: 'Modulo 2 · Vulnerabilità web', stato: 'corso', nota: '6 lezioni scritte su ~11 previste. Copre bene la parte attacco; manca la parte difesa e processo. Vedi il sistema OWASP.' },
        { nome: 'Modulo 3 · Lab pratici', stato: 'manca', nota: 'Segnato aperto:false, quindi non si vede nessun buco nel sito.' },
        { nome: 'Modulo 4 · CTF di gruppo', stato: 'manca', nota: 'aperto:false.' },
        { nome: 'Modulo 5 · Bug bounty', stato: 'manca', nota: 'aperto:false.' },
        { nome: 'Modulo 6 · Lab nostro', stato: 'manca', nota: 'aperto:false.' },
        { nome: 'Modulo 7 · Eventi a tema', stato: 'manca', nota: 'aperto:false.' },
        { nome: 'Estratto dei corsi (estratto-corsi/)', stato: 'fatto', nota: 'FATTO il 25/12. \u00ab npm run estrai:corsi \u00bb traduce gli 8 file MDX in Markdown normale, cos\u00ec la parte contenuti si legge e si fa leggere senza avviare il sito. Dentro: RECAP-CORSI.md (il metodo e la forma, scritto a mano), INDICE.md e le lezioni. \u00c8 una COPIA: la fonte resta content/lezioni/, e si rigenera invece di correggerla a mano. Le risposte dei quiz e le flag NON ci finiscono: una soluzione copiata in un secondo posto \u00e8 una soluzione che prima o poi qualcuno gira senza pensarci.' },
        { nome: 'Simulatore proxy', stato: 'fatto', nota: 'Pezzo forte: intercept, forward, drop e flag, tutto nel browser. Simulazione didattica, può restare lato client.' },
        { nome: 'Note · area Rete & Web', stato: 'corso', nota: 'Si alimenta dalle lezioni del modulo 1.' },
        { nome: 'Note · area Vulnerabilità web', stato: 'corso', nota: 'Si alimenta dalle lezioni del modulo 2.' },
        { nome: 'Note · area Linux', stato: 'manca', nota: 'L’area esiste in config/note.ts ma è vuota. Materiale grezzo già pronto: il PDF "Appunti Linux", da convertire in MDX.' },
        { nome: 'Note · area CTF', stato: 'manca', nota: 'Area vuota. Materiale grezzo: il PDF "Introduzione CTF".' },
        { nome: 'Note · area OSINT', stato: 'manca', nota: 'Area vuota, nessun materiale ancora.' },
      ],
    },

    {
      id: 'owasp',
      nome: 'OWASP Top 10:2025',
      icona: '⚑',
      orbita: 3,
      descrizione:
        'ATTENZIONE: il modulo 2 è impostato sulla lista 2021. La Top 10:2025 è uscita a novembre 2025 e finalizzata a gennaio 2026. ' +
        'Due categorie nuove, e SSRF non è più A10: è confluita in A01. Conviene allinearsi ora che il contenuto è ancora da scrivere.',
      nodi: [
        { nome: 'A01 Broken Access Control', stato: 'fatto', nota: 'Coperta dalla lezione 01-controllo-accessi, più il path traversal in 06 e l’SSRF in 04.' },
        { nome: 'A02 Security Misconfiguration', stato: 'corso', nota: 'Coperta solo in parte: c’è "secrets nel codice" dentro la lezione 04. Serve una lezione sua.' },
        { nome: 'A03 Software Supply Chain', stato: 'manca', nota: 'Categoria riscritta nel 2025 (prima: componenti vulnerabili e obsoleti).' },
        { nome: 'A04 Cryptographic Failures', stato: 'corso', nota: 'Coperta solo in parte: HS256 e JWT nella lezione 06.' },
        { nome: 'A05 Injection', stato: 'fatto', nota: 'Copertura forte: tre lezioni (XSS, injection, SSTI).' },
        { nome: 'A06 Insecure Design', stato: 'manca', nota: 'Consigliata come PRIMA lezione nuova da scrivere.' },
        { nome: 'A07 Authentication Failures', stato: 'fatto', nota: 'Lezione 02-autenticazione.' },
        { nome: 'A08 Data Integrity Failures', stato: 'manca', nota: '' },
        { nome: 'A09 Logging & Alerting', stato: 'manca', nota: '' },
        { nome: 'A10 Exceptional Conditions', stato: 'manca', nota: 'Categoria NUOVA nel 2025: gestione sbagliata degli errori e delle condizioni anomale.' },
        { nome: 'Extra · CSRF', stato: 'manca', nota: 'Fuori dalla Top 10 ma una community CTF se l’aspetta. Consigliata tra le prime da scrivere.' },
        { nome: 'Extra · Business logic', stato: 'manca', nota: '' },
        { nome: 'Extra · Race condition', stato: 'manca', nota: '' },
        { nome: 'Extra · File upload', stato: 'manca', nota: '' },
        { nome: 'Extra · CORS', stato: 'manca', nota: '' },
        { nome: 'Extra · Information disclosure', stato: 'manca', nota: '' },
      ],
    },

    {
      id: 'sezioni',
      nome: 'Sezioni del sito',
      icona: '◳',
      orbita: 2,
      descrizione: 'Le pagine. Quasi tutte sono grafica finita con dati finti: belle da vedere, ancora senza database sotto.',
      nodi: [
        { nome: 'Home (scena 3D)', stato: 'fatto', nota: 'Rete della community, orbita dei pilastri, percorso, metodo.' },
        { nome: 'About us', stato: 'fatto', nota: 'Profili del team con ritratti e biografia.' },
        { nome: 'Lezioni', stato: 'fatto', nota: 'CHIUSA il 25/12. Progressi, XP e sblocchi vengono dal database (lesson_progress): non spariscono pi\u00f9 cambiando dispositivo. Moduli, lezioni e sessioni live sono tutti su Supabase; le prove si verificano sul server e le soluzioni non escono mai da l\u00ec.' },
        { nome: 'Note (costellazione 3D)', stato: 'corso', nota: 'Grafica finita, con ricerca e filtri. Tre aree su cinque sono vuote.' },
        { nome: 'CTF Groups', stato: 'fatto', nota: 'CHIUSA il 25/12. Gruppi, limiti e iscrizioni nel database; le email delle altre non arrivano pi\u00f9 nel browser.' },
        { nome: 'Eventi', stato: 'fatto', nota: 'CHIUSA il 25/12. Legge dal database, le iscrizioni si salvano e gli eventi veri si creano da /admin.' },
        { nome: 'Meeting', stato: 'corso', nota: 'Solo grafica. Le prenotazioni vere andranno su Cal.com.' },
        { nome: 'Il mio profilo', stato: 'fatto', nota: 'Collegata al database vero. Da qui si cambiano nome, cognome e indirizzo email, e si cancella l\u2019account.' },
        { nome: 'Landing pubblica', stato: 'fatto', fase: 'Fase 1', nota: 'Decisa e fatta il 22/12: la vetrina si vede prima di chiedere le credenziali. Chi è già entrata non la rivede, proxy.ts la manda alla sua home.' },
        { nome: 'Pagina admin', stato: 'corso', fase: 'B6', nota: 'APERTA il 25/12: /admin pubblica, CORREGGE e toglie EVENTI e SESSIONI LIVE senza passare dal pannello di Supabase. Correggere serve davvero: il link della call si crea quasi sempre dopo aver fissato la data, e senza modifica l\u2019unico modo sarebbe cancellare e rifare \u2014 portandosi via le iscrizioni di chi ci contava. Visibile solo a chi ha ruolo=admin, ma non \u00e8 il men\u00f9 a proteggerla: verificaAdmin() blocca sul server, e anche se qualcuno arrivasse lo stesso le policy RLS di events pretendono is_admin() per scrivere. Il link della call si scrive qui e finisce in event_private, cio\u00e8 lo vedranno solo le iscritte. Lo slug del modulo di una sessione live non \u00e8 testo libero: si sceglie fra i moduli che esistono davvero, riletti dal database anche nella Server Action. Mancano ancora: moduli e lezioni (quelli si caricano con npm run semina:lezioni, perch\u00e9 nascono dai file MDX) e i CTF, che per scelta pu\u00f2 aggiungerli qualunque socia.' },
      ],
    },

    {
      id: 'community',
      nome: 'Community e link',
      icona: '✦',
      orbita: 3,
      descrizione: 'Il sito non costruisce strumenti: prenotazioni su Cal.com, call su Zoom/Meet, community su Discord.',
      nodi: [
        { nome: 'Server Discord', stato: 'fatto', nota: 'Fase 0 del piano: canali, ruoli e onboarding.' },
        { nome: 'Link esterni configurati', stato: 'manca', nota: '7 segnaposto "SOSTITUISCI" ancora in config/links.ts: invito Discord, canale domande, Cal.com, Zoom, Meet.' },
        { nome: 'Ruolo Discord automatico', stato: 'manca', fase: 'B8', nota: 'Rimandato a gennaio: i ruoli si assegnano a mano.' },
      ],
    },

    {
      id: 'soldi',
      nome: 'Membership',
      icona: '◈',
      orbita: 3,
      descrizione: 'Fase 3 del piano originale. Rimandata a gennaio: non serve per andare online.',
      nodi: [
        { nome: 'Stripe Checkout', stato: 'corso', fase: 'B7', nota: 'SCRITTO il 25/12: pagina /membership, Checkout ospitato e portale di gestione. La carta si scrive sulle pagine di Stripe, non sulle nostre: non la vediamo mai, e non serve nemmeno caricare il loro JavaScript (si fa un redirect), quindi la CSP resta stretta com\u2019\u00e8. DA PROVARE con le chiavi di test: senza un account Stripe la pagina lo dice e i pulsanti non fingono.' },
        { nome: 'Webhook firmato', stato: 'fatto', fase: 'B7', nota: 'SCRITTO E PROVATO il 25/12. \u00c8 l\u2019indirizzo pi\u00f9 esposto del sito: chiunque lo conosca pu\u00f2 mandarci \u201cpagamento riuscito\u201d. 7 prove su 7 con \u201cnpm run prova:webhook\u201d: firma mancante, firma inventata, segreto sbagliato, corpo manomesso dopo la firma e messaggio vecchio rigiocato vengono respinti con 400; una firma VALIDA passa \u2014 e senza quest\u2019ultima le altre sei non direbbero niente, perch\u00e9 un endpoint che rifiuta tutto sembra sicuro e invece \u00e8 rotto. Escluso dal matcher di proxy.ts: senza, Stripe (che non \u00e8 loggata) si prenderebbe un redirect ad /accedi e i pagamenti sparirebbero senza nessun errore visibile.' },
        { nome: 'Lezioni riservate alle socie', stato: 'corso', fase: 'B7', nota: 'MECCANISMO SCRITTO il 25/12, MAI PROVATO DAL VIVO: serve un account loggato non socia (prova in \u00a712 della checklist). Il cancello sta sul server e PRIMA della lettura del file: una lezione chiusa non viene nemmeno letta dal disco, quindi nel sorgente della pagina non c\u2019\u00e8 niente da trovare. Chiuse anche le azioni del quiz: una Server Action \u00e8 un indirizzo come un altro, e un cancello che vale solo per chi entra dalla porta principale \u00e8 un arredo. Oggi nessun modulo \u00e8 chiuso (soloSocie: false su tutti e 7): quanto dare prima di chiedere di pagare \u00e8 una decisione vostra, non del codice, e si cambia una parola per modulo in data/lezioni-mock.ts.' },
      ],
    },
  ],

  /* --------------------------------------------------------------------------
     PIANO — le settimane fino alla scadenza.
     -------------------------------------------------------------------------- */
  piano: [
    {
      periodo: '13 → 20 dicembre',
      titolo: 'Fatto: fondamenta e messa in sicurezza',
      voci: [
        { nome: 'Aggiornare le librerie', stato: 'fatto' },
        { nome: 'Creare il progetto Supabase + .env.local', stato: 'fatto' },
        { nome: 'Tredici tabelle con RLS attiva e forzata', stato: 'fatto' },
        { nome: 'Chiuso il bypass dell’open redirect', stato: 'fatto' },
      ],
    },
    {
      periodo: '21 → 23 dicembre',
      titolo: 'Il sito esiste per il mondo',
      voci: [
        { nome: 'Pull request backend-auth → main, revisionata', stato: 'manca' },
        { nome: 'Landing pubblica', stato: 'fatto' },
        { nome: 'Pubblicare su Vercel', stato: 'manca' },
        { nome: 'Impostazioni Supabase da codice (password 8, Redirect URL)', stato: 'fatto' },
        { nome: 'Template email in italiano (scritti, bloccati dal piano gratuito)', stato: 'corso' },
        { nome: 'B3: quiz e flag verificati dal server', stato: 'fatto' },
        { nome: 'B3: moduli e lezioni caricati nelle tabelle', stato: 'fatto' },
      ],
    },
    {
      periodo: '24 → 27 dicembre',
      titolo: 'Il cuore: l’app parla col database',
      voci: [
        { nome: 'B3: progressi, XP e sblocchi dal database', stato: 'fatto' },
        { nome: 'Caricare moduli e lezioni veri (via i dati finti)', stato: 'manca' },
        { nome: 'B4: eventi e iscrizioni collegati', stato: 'fatto' },
        { nome: 'B5: CTF e gruppi collegati', stato: 'fatto' },
      ],
    },
    {
      periodo: '28 → 31 dicembre',
      titolo: 'Legge, difesa, collaudo',
      voci: [
        { nome: 'Cancellazione account (GDPR art. 17)', stato: 'fatto' },
        { nome: 'Pagina privacy e consenso (GDPR art. 13)', stato: 'fatto' },
        { nome: 'Header di sicurezza e limiti di frequenza', stato: 'fatto', nota: 'Header fatti il 25/12. I freni c\u2019erano gi\u00e0: 10 tentativi al minuto sui quiz (nel database) e 30 richieste di accesso o registrazione ogni 5 minuti per indirizzo IP, pi\u00f9 un\u2019email all\u2019ora, impostati in supabase/config.jsonc. Resta facoltativo il CAPTCHA, che per\u00f2 vuole un account da un terzo e uno script esterno in pagina.' },
        { nome: 'Servizio email vero (Resend)', stato: 'manca' },
        { nome: 'Pentest interno con docs/TEST-CHECKLIST.md', stato: 'manca' },
      ],
    },
    {
      periodo: '1 → 6 gennaio',
      titolo: 'Pannello e rifinitura',
      voci: [
        { nome: 'B6: pannello admin, per caricare senza SQL', stato: 'corso', nota: 'Eventi fatti il 25/12, in anticipo: senza, gli eventi veri si inserivano solo dal pannello di Supabase.' },
        { nome: 'Rifinitura frontend, responsive da telefono', stato: 'manca' },
        { nome: 'I 7 link veri in config/links.ts', stato: 'manca' },
      ],
    },
    {
      periodo: '7 → 11 gennaio',
      titolo: 'Contenuti e lancio',
      voci: [
        { nome: 'Lezioni OWASP: A06, A02, CSRF', stato: 'manca' },
        { nome: 'Note Linux e CTF dai PDF', stato: 'manca' },
        { nome: 'Collaudo finale e annuncio su Discord', stato: 'manca' },
      ],
    },
    {
      periodo: 'Dopo l’11 gennaio',
      titolo: 'Rimandato di proposito',
      voci: [
        { nome: 'B8 bot Discord (B7 Stripe: codice e tabelle già pronti, mancano le chiavi)', stato: 'manca' },
        { nome: 'Lezioni OWASP rimanenti (A03, A08, A09, A10)', stato: 'manca' },
        { nome: 'Progetto Supabase di produzione separato', stato: 'manca' },
      ],
    },
  ],

  /* --------------------------------------------------------------------------
     PROSSIMO PASSO — cosa fare adesso, se apri questa pagina e non ricordi.
     -------------------------------------------------------------------------- */
  prossimo: {
    titolo: 'La pull request \u2014 \u00e8 lei il vero blocco, tutto il resto aspetta',
    passi: [
      'DA FARE INSIEME, \u00e8 IL BLOCCO: pull request backend-auth \u2192 main. Oggi main ha 1 commit e backend-auth ne ha oltre 60: pubblicare adesso metterebbe online la versione vuota. Il testo gi\u00e0 scritto sta in docs/PR-backend-auth.md, basta incollarlo.',
      'FATTO il 25/12: la prima admin c\u2019\u00e8 (ruolo cambiato a mano dal Table Editor). Da qui in poi /admin si apre.',
      'FATTO il 25/12: primo evento vero creato da /admin, flusso admin provato dal vivo con esito positivo. L\u2019avviso giallo \u201ceventi finti\u201d \u00e8 sparito da s\u00e9: \u00e8 la prova che la pagina legge il database.',
      'DA FARE TU, con un account di prova e NON col tuo: provare la cancellazione account. Non si torna indietro, quindi va provata una volta sola e su un account che non ti serve.',
      'DA FARE TU: i tre SOSTITUISCI della pagina /privacy (titolare del trattamento, indirizzo, data) e i 7 link veri in config/links.ts. Sono segnaposto gialli: si vedono a occhio.',
      'Sviluppo, prossimo pezzo: la sezione Note \u00e8 l\u2019ultima senza dati veri (tre aree su cinque sono vuote). Di Stripe restano solo le chiavi di test (il codice e le tabelle ci sono dal 25/12); il bot Discord è rimandato a gennaio per scelta.',
      'Contenuti: il recap della parte corsi sta in estratto-corsi/RECAP-CORSI.md (metodo, forma, cosa manca, mappa OWASP 2025, e il rilievo su 401/403 nel quiz del modulo 1). Dopo ogni lezione nuova: \u00ab npm run estrai:corsi \u00bb.',
      'Appena il sito \u00e8 su Vercel: aggiungere l\u2019indirizzo vero nei Redirect URL (una riga in supabase/config.jsonc + config push).',
    ],
  },
}
