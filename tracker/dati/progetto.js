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
  aggiornato: '2026-12-19',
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
      nota: 'Progetto "sec4her" attivo, regione eu-west-1 (Irlanda, UE → GDPR ok). Postgres 17.',
    },
    {
      nome: 'Variabili d’ambiente (.env.local)',
      stato: 'fatto',
      nota: 'URL e chiave pubblica inseriti. Verificato che git li ignori: non finiranno mai su GitHub.',
    },
    {
      nome: 'Tabelle del database',
      stato: 'corso',
      nota: '13 tabelle create e protette: profiles, modules, lessons, quiz_questions, lesson_secrets, lesson_progress, lesson_attempts, events, event_private, event_registrations, ctfs, ctf_groups, ctf_group_members. Manca solo subscriptions (fase B7, gennaio).',
    },
    {
      nome: 'Impostazioni Auth nel pannello',
      stato: 'corso',
      nota: 'Conferma email già attiva. Da sistemare a mano: password minima 8, Redirect URL /auth/conferma.',
    },
    {
      nome: 'Template email in italiano',
      stato: 'manca',
      nota: 'Non facoltativo: i template standard non passano da /auth/conferma, quindi il link di conferma non apre la sessione. HTML pronto in docs/SUPABASE-SETUP.md §4.',
    },
    {
      nome: 'Servizio email vero (SMTP)',
      stato: 'manca',
      nota: 'Le email gratuite di Supabase sono poche unità all’ora. Al lancio, dalla quarta iscritta in poi l’email non arriva. Serve Resend o Brevo.',
    },
    {
      nome: 'Sito online (Vercel)',
      stato: 'manca',
      nota: 'Mai pubblicato. Finché resta solo in locale, nessuna può provarlo e i link delle email non funzionano da telefono.',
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
        { nome: 'Lavoro unito su main', stato: 'manca', fase: 'urgente', nota: 'main ha 1 solo commit. Tutto il lavoro (42 commit) vive su backend-auth. Spinto su GitHub il 13/12, quindi almeno non è più solo sul portatile, ma non è mai stato revisionato né unito.' },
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
        { nome: 'Conferma email da telefono', stato: 'corso', nota: 'Il link arriva ma punta a localhost, quindi dal telefono non si apre. Si risolve da solo pubblicando su Vercel.' },
        { nome: 'Cancellazione account', stato: 'manca', fase: 'legale', nota: 'GDPR art. 17, diritto all’oblio: oggi un’utente NON può cancellarsi. Si può fare senza la chiave service_role, con una funzione Postgres security definer che elimina solo auth.uid().' },
        { nome: 'Informativa privacy + consenso', stato: 'manca', fase: 'legale', nota: 'GDPR art. 13. Raccogliete nome, cognome ed email senza dire chi tratta i dati, perché e dove stanno. Serve una pagina /privacy e un link nel form di registrazione.' },
        { nome: 'Cambio email', stato: 'manca', nota: 'Minore: per ora si fa a mano dal pannello Supabase.' },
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
        { nome: 'is_admin()', stato: 'fatto', fase: 'B2', nota: 'Pronta ma ancora non usata da nessuna pagina: serve dalla Fase B6. Oggi si diventa admin solo con una riga SQL.' },
        { nome: 'Migrazioni versionate (CLI)', stato: 'fatto', nota: 'Supabase CLI collegata: le migrazioni stanno nel repo e si applicano con un comando, invece del copiaincolla nel pannello.' },
        { nome: 'Test RLS con due account', stato: 'manca', nota: 'Le due prove che contano — A non legge il profilo di B, A non riesce a farsi admin — vanno fatte con due account veri. Finora verificato solo da anonima.' },
        { nome: 'lessons + progressi + XP', stato: 'corso', fase: 'B3', nota: 'TABELLE FATTE il 13/12: modules, lessons, quiz_questions, lesson_secrets, lesson_progress, lesson_attempts, vista user_xp. Pi\u00f9 le funzioni verifica_quiz, verifica_flag e completa_lezione, con freno a 10 tentativi al minuto. Resta da collegare l\u2019app alle tabelle e da caricare i contenuti.' },
        { nome: 'events + iscrizioni', stato: 'corso', fase: 'B4', nota: 'TABELLE FATTE il 13/12: events, event_private, event_registrations, con iscriviti_evento (blocco della riga sull\u2019ultimo posto), annulla_iscrizione, link_call e conteggi_iscrizioni. Resta da collegare l\u2019app e inserire gli eventi veri.' },
        { nome: 'ctfs + gruppi', stato: 'corso', fase: 'B5', nota: 'TABELLE FATTE il 13/12: ctfs, ctf_groups, ctf_group_members con aggiungi_ctf, crea_gruppo, unisciti_gruppo, esci_gruppo. I limiti 5 gruppi / 5 membri / 1 gruppo per CTF ora sono regole del database, non del browser. Resta da collegare l\u2019app.' },
        { nome: 'Collegare l\u2019app alle tabelle', stato: 'manca', fase: 'B3-B5', nota: 'Le tabelle ci sono e sono protette, ma l\u2019app legge ancora da data/*-mock.ts. \u00c8 questo il passo che fa sparire i dati finti.' },
        { nome: 'Caricare i dati veri', stato: 'manca', nota: 'Le tabelle sono vuote: vanno inseriti i 7 moduli, le 8 lezioni con le loro soluzioni, gli eventi e i CTF.' },
        { nome: 'subscriptions', stato: 'manca', fase: 'B7', nota: 'Scritta solo dal webhook Stripe firmato. Rimandato a gennaio.' },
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
        { nome: 'Quiz e flag verificati sul server', stato: 'corso', fase: 'B3', nota: 'DATABASE PRONTO il 13/12: le soluzioni stanno in lesson_secrets, che nessun ruolo del browser pu\u00f2 leggere (verificato dal vivo), e la flag \u00e8 salvata come hash bcrypt, quindi nemmeno dal database si risale alla flag. Manca il passo finale: togliere le soluzioni dal frontmatter MDX e far chiamare all\u2019app le funzioni di verifica.' },
        { nome: 'Header di sicurezza (CSP)', stato: 'manca', fase: 'B9', nota: 'Nessun Content-Security-Policy configurato.' },
        { nome: 'Limiti di frequenza nostri', stato: 'manca', fase: 'B9', nota: 'Oggi ci si appoggia a quelli di Supabase (il 429 è gestito). Serviranno per i tentativi sulle flag.' },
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
        { nome: 'Lezioni', stato: 'corso', nota: 'Grafica finita. Progressi, XP e sblocchi vivono nel browser: spariscono cambiando dispositivo.' },
        { nome: 'Note (costellazione 3D)', stato: 'corso', nota: 'Grafica finita, con ricerca e filtri. Tre aree su cinque sono vuote.' },
        { nome: 'CTF Groups', stato: 'corso', nota: 'Solo grafica, dati finti in data/ctf-mock.ts.' },
        { nome: 'Eventi', stato: 'corso', nota: 'Solo grafica, dati finti. Le iscrizioni non si salvano.' },
        { nome: 'Meeting', stato: 'corso', nota: 'Solo grafica. Le prenotazioni vere andranno su Cal.com.' },
        { nome: 'Il mio profilo', stato: 'fatto', nota: 'Collegata al database vero.' },
        { nome: 'Landing pubblica', stato: 'manca', fase: 'da decidere', nota: 'Oggi la radice fa redirect a /home, che è riservata: chi arriva sul sito senza account vede SOLO il form di login. Ma la Fase 1 prevede "landing + brand + note pubbliche". Una community che vuole attrarre iscritte di solito mostra la vetrina prima di chiedere le credenziali.' },
        { nome: 'Pagina admin', stato: 'manca', fase: 'B6', nota: 'Rimandata a gennaio.' },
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
        { nome: 'Stripe Checkout', stato: 'manca', fase: 'B7', nota: 'Mai toccare dati carta: si usa Checkout ospitato da Stripe.' },
        { nome: 'Webhook firmato', stato: 'manca', fase: 'B7', nota: 'Va verificata la firma, altrimenti chiunque può fingere un pagamento.' },
        { nome: 'Lezioni riservate alle socie', stato: 'manca', fase: 'B7', nota: '' },
      ],
    },
  ],

  /* --------------------------------------------------------------------------
     PIANO — le settimane fino alla scadenza.
     -------------------------------------------------------------------------- */
  piano: [
    {
      periodo: '13 → 20 dicembre',
      titolo: 'Sbloccare e mettere in sicurezza',
      voci: [
        { nome: 'Aggiornare le librerie', stato: 'fatto' },
        { nome: 'Creare il progetto Supabase + .env.local', stato: 'fatto' },
        { nome: 'Salvare il lavoro su GitHub', stato: 'fatto' },
        { nome: 'Applicare la migrazione profiles', stato: 'fatto' },
        { nome: 'Impostazioni Auth + template email', stato: 'corso' },
        { nome: 'Pubblicare su Vercel', stato: 'manca' },
        { nome: 'Cancellazione account + privacy', stato: 'manca' },
      ],
    },
    {
      periodo: '21 → 27 dicembre',
      titolo: 'Il cuore',
      voci: [
        { nome: 'Fase B3: lezioni, quiz e XP sul server', stato: 'corso' },
        { nome: 'Header di sicurezza e limiti di frequenza', stato: 'manca' },
        { nome: '2-3 lezioni OWASP nuove', stato: 'manca' },
      ],
    },
    {
      periodo: '28 → 31 dicembre',
      titolo: 'Chiudere',
      voci: [
        { nome: 'Fase B5 CTF (oppure B4 eventi, non entrambe)', stato: 'corso' },
        { nome: 'Pentest interno con la checklist', stato: 'manca' },
      ],
    },
    {
      periodo: 'Gennaio',
      titolo: 'Rimandato di proposito',
      voci: [
        { nome: 'B6 admin · B7 Stripe · B8 Discord', stato: 'manca' },
        { nome: 'Lezioni OWASP rimanenti', stato: 'manca' },
      ],
    },
  ],

  /* --------------------------------------------------------------------------
     PROSSIMO PASSO — cosa fare adesso, se apri questa pagina e non ricordi.
     -------------------------------------------------------------------------- */
  prossimo: {
    titolo: 'Provare le tabelle appena create, poi collegare l\u2019app',
    passi: [
      'Test RLS con due account A e B: A non deve leggere i dati di B, nessuna deve riuscire a farsi admin.',
      'Provare i limiti: 6\u00ba gruppo CTF rifiutato, 6\u00ba membro rifiutato, ultimo posto evento a due browser insieme.',
      'Restano aperte dal pannello Supabase: password minima 8, Redirect URL /auth/conferma, template email in italiano.',
      'Poi: collegare l\u2019app alle tabelle (oggi legge ancora i dati finti) e caricare moduli e lezioni veri.',
      'Sempre in sospeso, e sono obblighi di legge: cancellazione account e pagina privacy.',
    ],
  },
}
